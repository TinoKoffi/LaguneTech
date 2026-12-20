-- Lagune Tech — Schéma PostgreSQL complet (compatible Supabase)
-- Devise: FCFA (stockée en entiers BIGINT sans flottants)
-- Paiement: Espèces à la livraison uniquement (cash_on_delivery)

create extension if not exists "pgcrypto";

-- =============================================================================
-- RÔLES & ÉNUMÉRATIONS
-- =============================================================================
create type user_role as enum ('customer', 'admin', 'superadmin');

create type order_status as enum (
  'pending_confirmation',
  'confirmed',
  'preparing',
  'shipped',
  'out_for_delivery',
  'delivered',
  'cancelled',
  'delivery_failed',
  'returned'
);

create type payment_status as enum ('unpaid', 'paid_on_delivery', 'refunded');
create type publication_status as enum ('draft', 'published');

-- =============================================================================
-- UTILISATEURS
-- =============================================================================
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  phone text not null,
  email text not null unique,
  role user_role not null default 'customer',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.user_addresses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  label text not null,
  commune text not null,
  quartier text not null,
  detailed_address text not null,
  landmark text not null,
  is_default boolean not null default false,
  created_at timestamptz not null default now()
);

-- =============================================================================
-- CATALOGUE
-- =============================================================================
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  description text not null default '',
  image_url text not null default '',
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.brands (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  slug text not null unique,
  created_at timestamptz not null default now()
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.categories(id) on delete restrict,
  brand_id uuid not null references public.brands(id) on delete restrict,
  name text not null,
  slug text not null unique,
  short_description text not null,
  description text not null,
  price_fcfa bigint not null check (price_fcfa > 0),
  promo_price_fcfa bigint check (promo_price_fcfa is null or promo_price_fcfa > 0),
  reference text not null,
  sku text not null unique,
  stock_quantity integer not null default 0 check (stock_quantity >= 0),
  low_stock_threshold integer not null default 3 check (low_stock_threshold >= 0),
  is_published boolean not null default true,
  is_featured boolean not null default false,
  popularity_score integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  image_url text not null,
  alt_text text not null default '',
  sort_order integer not null default 0
);

create table if not exists public.product_specifications (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  spec_label text not null,
  spec_value text not null,
  sort_order integer not null default 0
);

create table if not exists public.product_favorites (
  user_id uuid not null references public.profiles(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, product_id)
);

-- =============================================================================
-- COMMERCE
-- =============================================================================
create table if not exists public.delivery_zones (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  region text not null default 'Abidjan',
  fee_fcfa bigint not null check (fee_fcfa >= 0),
  estimated_delay text not null,
  is_active boolean not null default true
);

create table if not exists public.carts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete cascade,
  session_token text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.cart_items (
  id uuid primary key default gen_random_uuid(),
  cart_id uuid not null references public.carts(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  quantity integer not null check (quantity > 0),
  unique (cart_id, product_id)
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  user_id uuid references public.profiles(id) on delete set null,
  customer_name text not null,
  customer_phone text not null,
  customer_email text,
  delivery_zone_id uuid references public.delivery_zones(id) on delete set null,
  commune text not null,
  quartier text not null,
  detailed_address text not null,
  landmark text not null,
  delivery_instructions text,
  subtotal_fcfa bigint not null check (subtotal_fcfa >= 0),
  delivery_fee_fcfa bigint not null check (delivery_fee_fcfa >= 0),
  total_fcfa bigint not null check (total_fcfa >= 0),
  payment_method text not null default 'cash_on_delivery' check (payment_method = 'cash_on_delivery'),
  payment_status payment_status not null default 'unpaid',
  status order_status not null default 'pending_confirmation',
  internal_notes text not null default '',
  delivered_at timestamptz,
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  product_name text not null,
  sku text not null,
  unit_price_fcfa bigint not null check (unit_price_fcfa >= 0),
  quantity integer not null check (quantity > 0),
  total_price_fcfa bigint not null check (total_price_fcfa >= 0)
);

create table if not exists public.order_status_history (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  status order_status not null,
  payment_status payment_status not null,
  note text not null default '',
  actor_id uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.inventory_movements (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  delta integer not null,
  reason text not null,
  order_id uuid references public.orders(id) on delete set null,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

-- =============================================================================
-- CMS
-- =============================================================================
create table if not exists public.site_settings (
  id uuid primary key default gen_random_uuid(),
  store_name text not null,
  description text not null default '',
  phone text not null,
  email text not null,
  address text not null,
  currency text not null default 'FCFA',
  social_facebook text not null default '',
  social_instagram text not null default '',
  social_linkedin text not null default '',
  seo_title text not null default '',
  seo_description text not null default '',
  terms_text text not null default '',
  privacy_text text not null default '',
  about_text text not null default '',
  updated_at timestamptz not null default now()
);

create table if not exists public.homepage_sections (
  id uuid primary key default gen_random_uuid(),
  section_key text not null unique,
  title text not null,
  is_enabled boolean not null default true,
  sort_order integer not null default 0,
  publication_status publication_status not null default 'published',
  schedule_start timestamptz,
  schedule_end timestamptz,
  updated_at timestamptz not null default now()
);

create table if not exists public.hero_contents (
  id uuid primary key default gen_random_uuid(),
  eyebrow text not null default '',
  title text not null,
  subtitle text not null default '',
  description text not null default '',
  image_url text not null default '',
  primary_cta_label text not null,
  primary_cta_link text not null,
  secondary_cta_label text not null default '',
  secondary_cta_link text not null default '',
  publication_status publication_status not null default 'published',
  updated_at timestamptz not null default now()
);

create table if not exists public.features (
  id uuid primary key default gen_random_uuid(),
  icon text not null,
  title text not null,
  description text not null,
  is_visible boolean not null default true,
  sort_order integer not null default 0
);

create table if not exists public.testimonials (
  id uuid primary key default gen_random_uuid(),
  customer_name text not null,
  role_or_location text not null default '',
  message text not null,
  rating integer not null check (rating between 1 and 5),
  is_approved boolean not null default false,
  is_published boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.newsletter_subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  status text not null default 'active' check (status in ('active', 'unsubscribed')),
  consented boolean not null default true,
  subscribed_at timestamptz not null default now(),
  unsubscribed_at timestamptz
);

create table if not exists public.footer_links (
  id uuid primary key default gen_random_uuid(),
  link_group text not null check (link_group in ('navigation', 'legal')),
  label text not null,
  href text not null,
  sort_order integer not null default 0
);

-- =============================================================================
-- ADMINISTRATION & RBAC
-- =============================================================================
create table if not exists public.admin_roles (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  description text not null default ''
);

create table if not exists public.admin_permissions (
  id uuid primary key default gen_random_uuid(),
  role_id uuid not null references public.admin_roles(id) on delete cascade,
  permission_key text not null,
  unique (role_id, permission_key)
);

create table if not exists public.admin_activity_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id) on delete set null,
  actor_name text not null,
  actor_role user_role not null,
  action text not null,
  entity_type text not null,
  entity_label text not null,
  details text not null default '',
  created_at timestamptz not null default now()
);

-- =============================================================================
-- INDEXES
-- =============================================================================
create index if not exists idx_products_category on public.products(category_id);
create index if not exists idx_products_brand on public.products(brand_id);
create index if not exists idx_products_slug on public.products(slug);
create index if not exists idx_orders_user on public.orders(user_id);
create index if not exists idx_orders_status on public.orders(status);
create index if not exists idx_orders_created_at on public.orders(created_at desc);
create index if not exists idx_order_items_order on public.order_items(order_id);

-- =============================================================================
-- ROW LEVEL SECURITY (RLS)
-- =============================================================================
alter table public.profiles enable row level security;
alter table public.user_addresses enable row level security;
alter table public.categories enable row level security;
alter table public.brands enable row level security;
alter table public.products enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.order_status_history enable row level security;
alter table public.delivery_zones enable row level security;
alter table public.site_settings enable row level security;
alter table public.homepage_sections enable row level security;
alter table public.hero_contents enable row level security;
alter table public.features enable row level security;
alter table public.testimonials enable row level security;
alter table public.newsletter_subscribers enable row level security;
alter table public.footer_links enable row level security;
alter table public.admin_activity_logs enable row level security;

create or replace function public.is_admin()
returns boolean language sql security definer stable as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role in ('admin', 'superadmin') and is_active = true
  );
$$;

create policy "Public read published categories" on public.categories
  for select using (is_active = true or public.is_admin());

create policy "Admin manage categories" on public.categories
  for all using (public.is_admin()) with check (public.is_admin());

create policy "Public read published products" on public.products
  for select using (is_published = true or public.is_admin());

create policy "Admin manage products" on public.products
  for all using (public.is_admin()) with check (public.is_admin());

create policy "Public read active delivery zones" on public.delivery_zones
  for select using (is_active = true or public.is_admin());

create policy "Public read published testimonials" on public.testimonials
  for select using ((is_approved = true and is_published = true) or public.is_admin());

create policy "Public insert newsletter" on public.newsletter_subscribers
  for insert with check (consented = true);

create policy "Admin manage newsletter" on public.newsletter_subscribers
  for all using (public.is_admin()) with check (public.is_admin());

create policy "Users view own profile" on public.profiles
  for select using (id = auth.uid() or public.is_admin());

create policy "Users update own profile" on public.profiles
  for update using (id = auth.uid()) with check (id = auth.uid() and role = 'customer');

create policy "Users manage own addresses" on public.user_addresses
  for all using (user_id = auth.uid() or public.is_admin()) with check (user_id = auth.uid());

create policy "Users read own orders" on public.orders
  for select using (user_id = auth.uid() or public.is_admin());

create policy "Admin manage orders" on public.orders
  for all using (public.is_admin()) with check (public.is_admin());

create policy "Admin read activity logs" on public.admin_activity_logs
  for select using (public.is_admin());
