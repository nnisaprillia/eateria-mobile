-- =====================================================================
-- SUPABASE SCHEMA — Food Ordering App (Admin & Customer)
-- Jalankan file ini di Supabase Dashboard > SQL Editor
-- Urutan eksekusi sudah diatur, jalankan dari atas ke bawah (bisa sekaligus)
-- =====================================================================

-- ---------------------------------------------------------------------
-- 0. EXTENSIONS
-- ---------------------------------------------------------------------
create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------
-- 1. ENUM TYPES
-- ---------------------------------------------------------------------
create type public.user_role as enum ('admin', 'customer');

create type public.order_status as enum (
  'pending_payment',
  'paid',
  'processing',
  'on_delivery',
  'delivered',
  'cancelled'
);

create type public.payment_status as enum ('unpaid', 'paid', 'expired');

-- ---------------------------------------------------------------------
-- 2. TABLES
-- ---------------------------------------------------------------------

-- 2.1 profiles (ekstensi dari auth.users)
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role public.user_role not null default 'customer',
  full_name text,
  phone text,
  address text,
  latitude double precision,
  longitude double precision,
  avatar_url text,
  created_at timestamptz not null default now()
);

-- 2.2 categories
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  icon text,
  created_at timestamptz not null default now()
);

-- 2.3 menu_items
create table public.menu_items (
  id uuid primary key default gen_random_uuid(),
  category_id uuid references public.categories(id) on delete set null,
  name text not null,
  description text,
  price numeric(12, 2) not null check (price >= 0),
  image_url text,
  is_available boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2.4 cart_items
create table public.cart_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  menu_item_id uuid not null references public.menu_items(id) on delete cascade,
  quantity int not null default 1 check (quantity > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, menu_item_id)
);

-- 2.5 orders
create table public.orders (
  id uuid primary key default gen_random_uuid(),
  order_code text not null unique,
  user_id uuid not null references public.profiles(id) on delete cascade,
  status public.order_status not null default 'pending_payment',
  total_price numeric(12, 2) not null default 0,
  delivery_address text not null,
  delivery_latitude double precision,
  delivery_longitude double precision,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2.6 order_items (snapshot harga & nama saat transaksi)
create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  menu_item_id uuid references public.menu_items(id) on delete set null,
  item_name text not null,
  item_price numeric(12, 2) not null,
  quantity int not null check (quantity > 0),
  subtotal numeric(12, 2) not null
);

-- 2.7 payments
create table public.payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null unique references public.orders(id) on delete cascade,
  method text not null default 'QRIS',
  amount numeric(12, 2) not null,
  status public.payment_status not null default 'unpaid',
  qris_image_url text,
  paid_at timestamptz,
  created_at timestamptz not null default now()
);

-- 2.8 delivery_proofs
create table public.delivery_proofs (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null unique references public.orders(id) on delete cascade,
  photo_url text not null,
  latitude double precision,
  longitude double precision,
  notes text,
  created_at timestamptz not null default now()
);

-- 2.9 outlet_settings (single-row config)
create table public.outlet_settings (
  id uuid primary key default gen_random_uuid(),
  outlet_name text not null,
  address text,
  latitude double precision not null,
  longitude double precision not null,
  qris_image_url text
);

-- ---------------------------------------------------------------------
-- 3. INDEXES TAMBAHAN (mempercepat query yang sering dipakai)
-- ---------------------------------------------------------------------
create index idx_menu_items_category on public.menu_items(category_id);
create index idx_cart_items_user on public.cart_items(user_id);
create index idx_orders_user on public.orders(user_id);
create index idx_orders_status on public.orders(status);
create index idx_order_items_order on public.order_items(order_id);

-- ---------------------------------------------------------------------
-- 4. HELPER FUNCTION: cek apakah user saat ini admin
-- (security definer supaya bisa dipakai aman di dalam RLS policy)
-- ---------------------------------------------------------------------
create function public.is_admin()
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

-- ---------------------------------------------------------------------
-- 5. TRIGGER: auto-insert ke profiles saat user baru mendaftar
-- ---------------------------------------------------------------------
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, role, full_name, phone, address)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'role', 'customer')::public.user_role,
    new.raw_user_meta_data ->> 'full_name',
    new.raw_user_meta_data ->> 'phone',
    new.raw_user_meta_data ->> 'address'
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ---------------------------------------------------------------------
-- 6. TRIGGER: auto-update kolom updated_at
-- ---------------------------------------------------------------------
create function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger set_updated_at_menu_items
  before update on public.menu_items
  for each row execute procedure public.set_updated_at();

create trigger set_updated_at_cart_items
  before update on public.cart_items
  for each row execute procedure public.set_updated_at();

create trigger set_updated_at_orders
  before update on public.orders
  for each row execute procedure public.set_updated_at();

-- ---------------------------------------------------------------------
-- 7. ROW LEVEL SECURITY (RLS)
-- ---------------------------------------------------------------------

-- Aktifkan RLS di semua tabel
alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.menu_items enable row level security;
alter table public.cart_items enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.payments enable row level security;
alter table public.delivery_proofs enable row level security;
alter table public.outlet_settings enable row level security;

-- 7.1 profiles
create policy "profiles_select_own_or_admin"
  on public.profiles for select
  using (auth.uid() = id or public.is_admin());

create policy "profiles_update_own_or_admin"
  on public.profiles for update
  using (auth.uid() = id or public.is_admin());

-- 7.2 categories (read semua user login, write admin only)
create policy "categories_select_authenticated"
  on public.categories for select
  using (auth.role() = 'authenticated');

create policy "categories_write_admin"
  on public.categories for all
  using (public.is_admin())
  with check (public.is_admin());

-- 7.3 menu_items
create policy "menu_items_select_authenticated"
  on public.menu_items for select
  using (auth.role() = 'authenticated');

create policy "menu_items_write_admin"
  on public.menu_items for all
  using (public.is_admin())
  with check (public.is_admin());

-- 7.4 cart_items (hanya milik sendiri)
create policy "cart_items_owner_all"
  on public.cart_items for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 7.5 orders
create policy "orders_select_own_or_admin"
  on public.orders for select
  using (auth.uid() = user_id or public.is_admin());

create policy "orders_insert_own"
  on public.orders for insert
  with check (auth.uid() = user_id);

create policy "orders_update_own_or_admin"
  on public.orders for update
  using (auth.uid() = user_id or public.is_admin());

-- 7.6 order_items (ikut akses induk order-nya)
create policy "order_items_select_own_or_admin"
  on public.order_items for select
  using (
    public.is_admin()
    or exists (
      select 1 from public.orders o
      where o.id = order_items.order_id and o.user_id = auth.uid()
    )
  );

create policy "order_items_insert_own"
  on public.order_items for insert
  with check (
    exists (
      select 1 from public.orders o
      where o.id = order_items.order_id and o.user_id = auth.uid()
    )
  );

-- 7.7 payments
create policy "payments_select_own_or_admin"
  on public.payments for select
  using (
    public.is_admin()
    or exists (
      select 1 from public.orders o
      where o.id = payments.order_id and o.user_id = auth.uid()
    )
  );

create policy "payments_insert_own"
  on public.payments for insert
  with check (
    exists (
      select 1 from public.orders o
      where o.id = payments.order_id and o.user_id = auth.uid()
    )
  );

create policy "payments_update_admin"
  on public.payments for update
  using (public.is_admin());

-- 7.8 delivery_proofs
create policy "delivery_proofs_select_own_or_admin"
  on public.delivery_proofs for select
  using (
    public.is_admin()
    or exists (
      select 1 from public.orders o
      where o.id = delivery_proofs.order_id and o.user_id = auth.uid()
    )
  );

create policy "delivery_proofs_insert_own"
  on public.delivery_proofs for insert
  with check (
    exists (
      select 1 from public.orders o
      where o.id = delivery_proofs.order_id and o.user_id = auth.uid()
    )
  );

-- 7.9 outlet_settings (read semua user login, write admin only)
create policy "outlet_settings_select_authenticated"
  on public.outlet_settings for select
  using (auth.role() = 'authenticated');

create policy "outlet_settings_write_admin"
  on public.outlet_settings for all
  using (public.is_admin())
  with check (public.is_admin());

-- ---------------------------------------------------------------------
-- 8. STORAGE BUCKETS
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values
  ('menu-images', 'menu-images', true),
  ('payment-proofs', 'payment-proofs', false),
  ('qris', 'qris', true)
on conflict (id) do nothing;

-- Policy storage: semua user authenticated boleh upload,
-- read menu-images & qris public, payment-proofs hanya owner & admin.
create policy "menu_images_public_read"
  on storage.objects for select
  using (bucket_id = 'menu-images');

create policy "qris_public_read"
  on storage.objects for select
  using (bucket_id = 'qris');

create policy "menu_images_admin_write"
  on storage.objects for insert
  with check (bucket_id = 'menu-images' and public.is_admin());

create policy "qris_admin_write"
  on storage.objects for insert
  with check (bucket_id = 'qris' and public.is_admin());

create policy "payment_proofs_owner_insert"
  on storage.objects for insert
  with check (bucket_id = 'payment-proofs' and auth.role() = 'authenticated');

create policy "payment_proofs_owner_or_admin_read"
  on storage.objects for select
  using (
    bucket_id = 'payment-proofs'
    and (owner = auth.uid() or public.is_admin())
  );

-- ---------------------------------------------------------------------
-- 9. SEED DATA — Outlet Settings (Romaveza House)
-- ---------------------------------------------------------------------
insert into public.outlet_settings (outlet_name, address, latitude, longitude, qris_image_url)
values (
  'Romaveza House',
  'Isi alamat lengkap outlet di sini',
  -6.4331392,
  106.7775768,
  null -- ganti dengan URL gambar QRIS setelah diupload ke bucket 'qris'
);

-- ---------------------------------------------------------------------
-- 10. (OPSIONAL) SEED DATA — Kategori & Menu untuk testing
-- ---------------------------------------------------------------------
-- insert into public.categories (name) values ('Makanan Utama'), ('Minuman'), ('Snack');
--
-- insert into public.menu_items (category_id, name, description, price)
-- select id, 'Contoh Menu', 'Deskripsi contoh menu', 25000
-- from public.categories where name = 'Makanan Utama';

-- =====================================================================
-- SELESAI. Setelah dijalankan, cek di Table Editor Supabase apakah
-- semua tabel & policy sudah muncul dengan benar.
-- =====================================================================
