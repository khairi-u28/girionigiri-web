-- LOCAL TESTS ONLY. Never run on Supabase.
-- Schema rebuilt from src/types/index.ts, plus Supabase's roles and default grants.
create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;

create table menu_items (id uuid primary key default gen_random_uuid(), name text not null, description text,
  price numeric not null, category text not null default 'onigiri', is_active boolean default true,
  is_highlighted boolean default false, image_url text);
create table inventory_items (id uuid primary key default gen_random_uuid(), name text not null unique, unit text,
  stock_qty numeric default 0, updated_at timestamptz default now());
create table recipes (id uuid primary key default gen_random_uuid(),
  menu_id uuid references menu_items(id) on delete cascade, inventory_id uuid references inventory_items(id), qty_needed numeric);
create table orders (id uuid primary key default gen_random_uuid(), customer_name text not null, whatsapp_number text not null,
  delivery_type text not null, department text, delivery_date date not null, total_price numeric not null,
  payment_method text not null, payment_status text default 'pending', order_status text default 'received',
  notes text, created_at timestamptz default now());
create table order_items (id uuid primary key default gen_random_uuid(), order_id uuid references orders(id) on delete cascade,
  menu_id uuid references menu_items(id), menu_name text not null, menu_price numeric not null, quantity int not null default 1);
create table store_settings (id int primary key default 1, is_open boolean default true, cut_off_time time default '21:00',
  daily_quota int default 50, marquee_text text default '', announcement_active boolean default false,
  announcement_title text default '', announcement_body text default '', qris_url text default '');

grant usage on schema public to anon, authenticated, service_role;
grant all on all tables in schema public to anon, authenticated, service_role;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
create policy public_read_orders on orders for select using (true);

insert into store_settings (id) values (1);
insert into menu_items (id, name, price, category) values
  ('11111111-1111-4111-8111-111111111111', 'Sapi Lada Hitam', 12000, 'onigiri'),
  ('22222222-2222-4222-8222-222222222222', 'Tongkol Mayo', 10000, 'onigiri'),
  ('33333333-3333-4333-8333-333333333333', 'Ocha Dingin', 5000, 'drink');
insert into inventory_items (id, name, unit, stock_qty) values ('44444444-4444-4444-8444-444444444444', 'Beras', 'g', 1000);
insert into recipes (menu_id, inventory_id, qty_needed)
  values ('11111111-1111-4111-8111-111111111111', '44444444-4444-4444-8444-444444444444', 85);
