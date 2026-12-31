-- Rolls everything back. Any failed check aborts with an error.
\set ON_ERROR_STOP on
begin;
create function pg_temp.order_for(d date, items jsonb, pay text default 'qris') returns uuid language sql as
  $$ select create_order('Tes', '62812345678', 'auto2000', 'IT', d, pay, null, items) $$;
create function pg_temp.fails_with(want text, d date, items jsonb) returns void language plpgsql as $$
begin
  begin
    perform pg_temp.order_for(d, items);
  exception when others then
    if sqlerrm = want then return; end if;
    raise exception 'expected %, got %', want, sqlerrm;
  end;
  raise exception 'expected %, but the order was accepted', want;
end $$;

do $$
declare
  d date := (now() at time zone 'Asia/Jakarta')::date + 5;
  sapi text := '11111111-1111-4111-8111-111111111111';
  one jsonb := jsonb_build_array(jsonb_build_object('menu_id', sapi, 'quantity', 1, 'variant', 'pedas'));
  o orders; id1 uuid; n int;
begin
  -- happy path: price from the database, unique code is a small discount
  id1 := pg_temp.order_for(d, one);
  select * into o from orders where id = id1;
  assert o.total_price = 12000 and o.unique_code between 1 and 99, 'price/unique code';
  assert o.payment_expires_at = ((d - 1) + time '21:00') at time zone 'Asia/Jakarta', 'deadline = cut-off';
  assert (select menu_name from order_items where order_id = id1) = 'Sapi Lada Hitam (Pedas)', 'variant';

  -- 30 open QRIS orders of the same price never share a payable amount
  for i in 1..30 loop perform pg_temp.order_for(d + i % 5, one); end loop;
  select count(*) - count(distinct total_price - unique_code) into n from orders;
  assert n = 0, 'payable amounts must be unique';

  -- rules
  perform pg_temp.fails_with('DATE_TOO_EARLY', d - 5, one);
  perform pg_temp.fails_with('DATE_TOO_FAR', d + 60, one);
  perform pg_temp.fails_with('EMPTY', d, '[]');
  perform pg_temp.fails_with('BAD_QUANTITY', d, jsonb_set(one, '{0,quantity}', '51'));
  perform pg_temp.fails_with('BAD_ITEM', d, jsonb_set(one, '{0,menu_id}', to_jsonb(gen_random_uuid()::text)));
  perform pg_temp.fails_with('QUOTA_FULL', d, jsonb_set(one, '{0,quantity}', '50'));
  update store_settings set is_open = false;
  perform pg_temp.fails_with('STORE_CLOSED', d, one);
  update store_settings set is_open = true;

  -- expiry: only overdue, unclaimed QRIS orders
  update orders set payment_expires_at = now() - interval '1 minute' where id = id1;
  assert expire_unpaid_orders() = 1, 'expires one';
  assert (select payment_status = 'expired' and order_status = 'cancelled' from orders where id = id1), 'expired state';
  assert expire_unpaid_orders() = 0, 'expiry is idempotent';

  -- stock is consumed once
  assert consume_stock(id1) and not consume_stock(id1), 'consume once';
  assert (select stock_qty from inventory_items) = 915, 'stock 1000 - 85';
end $$;

-- the public anon key sees the storefront and nothing else
set local role anon;
do $$
declare t text; n int;
begin
  foreach t in array array['orders','order_items','inventory_items','recipes','payment_events','push_subscriptions','rate_limits'] loop
    execute format('select count(*) from %I', t) into n;
    assert n = 0, t || ' readable by anon';
  end loop;
  assert (select count(*) from menu_items) = 3, 'menu readable';
  begin insert into orders (customer_name, whatsapp_number, delivery_type, delivery_date, total_price, payment_method)
    values ('x','x','x',current_date,1,'cod'); raise exception 'anon insert allowed';
  exception when insufficient_privilege then null; end;
  update store_settings set is_open = false; get diagnostics n = row_count; assert n = 0, 'anon can edit settings';
  begin perform create_order('x','x','auto2000','x',current_date,'cod',null,'[]'); raise exception 'anon can call create_order';
  exception when insufficient_privilege then null; end;
end $$;
rollback;
\echo 'hardening tests passed'
