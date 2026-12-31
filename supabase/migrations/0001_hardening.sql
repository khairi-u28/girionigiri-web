-- 0001_hardening.sql
-- Target state for production (see docs/production/04-implementation-plan.md: P0-3, P1-1, P1-3, P2-1, P2-3).
--
-- READ BEFORE RUNNING
--  * Written against the column names the CODE uses (orders.whatsapp_number, orders.total_price,
--    store_settings.qris_url, inventory_items.stock_qty, recipes.menu_id/inventory_id/qty_needed).
--    docs/specs/03-database.md uses different names in places. Compare with your live schema (task P0-1)
--    and adjust names BEFORE running.
--  * Run in a STAGING project first. Back up first.
--  * After this runs, the anon key can no longer touch orders/inventory/etc. The app must use the
--    service-role key on the server (task P0-3), otherwise the app will stop working.
--  * Tested on PostgreSQL 18 with supabase/tests/ against a schema rebuilt from the code, NOT against the
--    live project (it was paused). Payable amount = total_price - unique_code.
--  * Idempotent where practical (IF NOT EXISTS / DROP ... IF EXISTS).

begin;

-- ---------------------------------------------------------------------------
-- 1. Columns
-- ---------------------------------------------------------------------------
alter table orders add column if not exists source              text not null default 'online';
alter table orders add column if not exists unique_code         integer not null default 0;
alter table orders add column if not exists payment_expires_at  timestamptz;
alter table orders add column if not exists paid_at             timestamptz;
alter table orders add column if not exists payment_proof_path  text;
alter table orders add column if not exists stock_consumed_at   timestamptz;
alter table orders add column if not exists cancelled_reason    text;

alter table inventory_items add column if not exists min_stock numeric not null default 0;

alter table orders drop constraint if exists orders_source_check;
alter table orders add  constraint orders_source_check check (source in ('online','pos'));

alter table orders drop constraint if exists orders_payment_status_check;
alter table orders add  constraint orders_payment_status_check
  check (payment_status in ('pending','claimed','paid','expired','refunded'));

alter table orders drop constraint if exists orders_order_status_check;
alter table orders add  constraint orders_order_status_check
  check (order_status in ('received','processing','delivered','cancelled'));

alter table orders drop constraint if exists orders_unique_code_check;
alter table orders add  constraint orders_unique_code_check check (unique_code between 0 and 99);

alter table order_items drop constraint if exists order_items_quantity_check;
alter table order_items add  constraint order_items_quantity_check check (quantity between 1 and 50);

create index if not exists orders_delivery_date_idx on orders (delivery_date);
create index if not exists orders_open_qris_idx
  on orders (payment_expires_at) where payment_status in ('pending','claimed') and order_status <> 'cancelled';

-- ---------------------------------------------------------------------------
-- 2. Audit, push subscriptions, rate limits
-- ---------------------------------------------------------------------------
create table if not exists payment_events (
  id          bigint generated always as identity primary key,
  order_id    uuid not null references orders(id) on delete cascade,
  from_status text,
  to_status   text not null,
  actor       text not null,          -- 'customer' | 'owner' | 'operator' | 'system'
  note        text,
  created_at  timestamptz not null default now()
);
create index if not exists payment_events_order_idx on payment_events (order_id);

create table if not exists push_subscriptions (
  id         uuid primary key default gen_random_uuid(),
  role       text not null check (role in ('owner','operator')),
  endpoint   text not null unique,
  p256dh     text not null,
  auth       text not null,
  created_at timestamptz not null default now()
);

create table if not exists rate_limits (
  key        text primary key,         -- e.g. 'login:1.2.3.4', 'order:1.2.3.4', 'order:62812...'
  count      integer not null default 0,
  window_end timestamptz not null
);

-- ---------------------------------------------------------------------------
-- 3. Row Level Security: deny by default, public read only for storefront data
-- ---------------------------------------------------------------------------
alter table menu_items         enable row level security;
alter table store_settings     enable row level security;
alter table orders             enable row level security;
alter table order_items        enable row level security;
alter table inventory_items    enable row level security;
alter table recipes            enable row level security;
alter table payment_events     enable row level security;
alter table push_subscriptions enable row level security;
alter table rate_limits        enable row level security;

-- remove every permissive policy that may exist from the original spec
do $$
declare r record;
begin
  for r in
    select schemaname, tablename, policyname from pg_policies
    where schemaname = 'public'
      and tablename in ('menu_items','store_settings','orders','order_items','inventory_items',
                        'recipes','payment_events','push_subscriptions','rate_limits')
  loop
    execute format('drop policy %I on %I.%I', r.policyname, r.schemaname, r.tablename);
  end loop;
end $$;

-- storefront reads (no secrets in these tables/columns; keep it that way)
create policy public_read_active_menu on menu_items     for select to anon, authenticated using (is_active);
create policy public_read_settings    on store_settings for select to anon, authenticated using (true);
-- everything else: no policy = denied for anon/authenticated. service_role bypasses RLS.

-- ---------------------------------------------------------------------------
-- 4. create_order: atomic, server-authoritative
-- ---------------------------------------------------------------------------
create or replace function public.create_order(
  p_customer_name  text,
  p_whatsapp       text,
  p_delivery_type  text,
  p_department     text,
  p_delivery_date  date,
  p_payment_method text,
  p_notes          text,
  p_items          jsonb          -- [{"menu_id": "...", "quantity": 2, "variant": "pedas"|"tidak"|null}, ...]
) returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_settings   store_settings%rowtype;
  v_now_wib    timestamp := (now() at time zone 'Asia/Jakarta');
  v_today      date := (now() at time zone 'Asia/Jakarta')::date;
  v_min_date   date;
  v_qty        integer;
  v_used       integer;
  v_total      numeric;
  v_matched    integer;
  v_count      integer;
  v_code       integer := 0;
  v_try        integer := 0;
  v_expires    timestamptz;
  v_order_id   uuid;
begin
  select * into v_settings from store_settings where id = 1;
  if not found or not coalesce(v_settings.is_open, false) then
    raise exception 'STORE_CLOSED';
  end if;

  if p_delivery_type not in ('auto2000','cipayung_pickup','external') then raise exception 'BAD_DELIVERY'; end if;
  if p_payment_method not in ('qris','cod') then raise exception 'BAD_PAYMENT'; end if;

  -- cut-off: before cut-off -> tomorrow is allowed; after -> earliest is the day after tomorrow
  v_min_date := case when v_now_wib::time > v_settings.cut_off_time::time then v_today + 2 else v_today + 1 end;
  if p_delivery_date < v_min_date then raise exception 'DATE_TOO_EARLY'; end if;
  if p_delivery_date > v_today + 30 then raise exception 'DATE_TOO_FAR'; end if;

  select count(*), coalesce(sum((i->>'quantity')::int), 0)
    into v_count, v_qty
    from jsonb_array_elements(p_items) i;
  if v_count = 0 or v_qty < 1 then raise exception 'EMPTY'; end if;
  if exists (select 1 from jsonb_array_elements(p_items) i
             where (i->>'quantity')::int not between 1 and 50) then
    raise exception 'BAD_QUANTITY';
  end if;

  select count(*), sum(m.price * (i->>'quantity')::int)
    into v_matched, v_total
    from jsonb_array_elements(p_items) i
    join menu_items m on m.id = (i->>'menu_id')::uuid and m.is_active;
  if v_matched <> v_count or v_total is null or v_total <= 0 then raise exception 'BAD_ITEM'; end if;

  -- serialize quota checks per delivery date
  perform pg_advisory_xact_lock(hashtext('quota:' || p_delivery_date::text));

  select coalesce(sum(oi.quantity), 0) into v_used
    from order_items oi join orders o on o.id = oi.order_id
   where o.delivery_date = p_delivery_date and o.order_status <> 'cancelled';
  if v_used + v_qty > v_settings.daily_quota then raise exception 'QUOTA_FULL'; end if;

  if p_payment_method = 'qris' then
    -- unique code (Rp 1-99, a DISCOUNT) so the final amount is unique among open QRIS orders
    perform pg_advisory_xact_lock(hashtext('qris-unique-code'));
    loop
      v_try  := v_try + 1;
      v_code := 1 + floor(random() * 99)::int;
      exit when not exists (
        select 1 from orders
         where payment_method = 'qris'
           and payment_status in ('pending','claimed')
           and order_status <> 'cancelled'
           and total_price - unique_code = v_total - v_code
      );
      if v_try >= 500 then raise exception 'NO_UNIQUE_CODE'; end if;
    end loop;
    -- deadline: the store cut-off (WIB) on the day before delivery, but at least 2 hours from now
    v_expires := greatest(
      ((p_delivery_date - 1)::timestamp + v_settings.cut_off_time::time) at time zone 'Asia/Jakarta',
      now() + interval '2 hours'
    );
  end if;

  insert into orders (customer_name, whatsapp_number, delivery_type, department, delivery_date,
                      payment_method, payment_status, order_status, notes, total_price,
                      source, unique_code, payment_expires_at)
  values (left(trim(p_customer_name), 80), p_whatsapp, p_delivery_type, nullif(trim(p_department), ''),
          p_delivery_date, p_payment_method, 'pending', 'received', nullif(left(trim(p_notes), 500), ''),
          v_total, 'online', v_code, v_expires)
  returning id into v_order_id;

  insert into order_items (order_id, menu_id, menu_name, menu_price, quantity)
  select v_order_id, m.id,
         case i->>'variant'
           when 'pedas' then m.name || ' (Pedas)'
           when 'tidak' then m.name || ' (Tidak Pedas)'
           else m.name end,
         m.price, (i->>'quantity')::int
    from jsonb_array_elements(p_items) i
    join menu_items m on m.id = (i->>'menu_id')::uuid;

  insert into payment_events (order_id, from_status, to_status, actor)
  values (v_order_id, null, 'pending', 'customer');

  return v_order_id;
end;
$$;

revoke all on function public.create_order(text,text,text,text,date,text,text,jsonb) from public, anon, authenticated;
grant execute on function public.create_order(text,text,text,text,date,text,text,jsonb) to service_role;

-- ---------------------------------------------------------------------------
-- 5. Expire unpaid QRIS orders (schedule every 15 minutes)
-- ---------------------------------------------------------------------------
create or replace function public.expire_unpaid_orders() returns integer
language plpgsql security definer set search_path = public as $$
declare v_ids uuid[];
begin
  with expired as (
    update orders
       set payment_status = 'expired', order_status = 'cancelled', cancelled_reason = 'Pembayaran melewati batas waktu'
     where payment_method = 'qris'
       and payment_status = 'pending'
       and order_status = 'received'
       and payment_expires_at is not null
       and payment_expires_at < now()
    returning id
  )
  select array_agg(id) into v_ids from expired;

  insert into payment_events (order_id, from_status, to_status, actor, note)
  select unnest(coalesce(v_ids, '{}')), 'pending', 'expired', 'system', 'auto-expire';

  return coalesce(array_length(v_ids, 1), 0);
end;
$$;

revoke all on function public.expire_unpaid_orders() from public, anon, authenticated;
grant execute on function public.expire_unpaid_orders() to service_role;

-- Schedule with pg_cron (enable the extension in Dashboard -> Database -> Extensions), then:
--   select cron.schedule('expire-unpaid-orders', '*/15 * * * *', $$select public.expire_unpaid_orders()$$);

-- ---------------------------------------------------------------------------
-- 6. consume_stock: idempotent decrement when cooking starts
-- ---------------------------------------------------------------------------
create or replace function public.consume_stock(p_order_id uuid) returns boolean
language plpgsql security definer set search_path = public as $$
declare v_done timestamptz;
begin
  select stock_consumed_at into v_done from orders where id = p_order_id for update;
  if not found then raise exception 'ORDER_NOT_FOUND'; end if;
  if v_done is not null then return false; end if;

  update inventory_items ii
     set stock_qty = ii.stock_qty - u.used, updated_at = now()
    from (
      select r.inventory_id, sum(oi.quantity * coalesce(r.qty_needed, 0)) as used
        from order_items oi join recipes r on r.menu_id = oi.menu_id
       where oi.order_id = p_order_id
       group by r.inventory_id
    ) u
   where ii.id = u.inventory_id;

  update orders set stock_consumed_at = now() where id = p_order_id;
  return true;
end;
$$;

revoke all on function public.consume_stock(uuid) from public, anon, authenticated;
grant execute on function public.consume_stock(uuid) to service_role;

commit;
