-- ═══════════════════════════════════════════════════════════════
-- VÉRTICE — Schema SQL para Supabase
-- Ejecutar en: Supabase Dashboard → SQL Editor → New Query
-- ═══════════════════════════════════════════════════════════════

-- ─── Extensiones ──────────────────────────────────────────────
create extension if not exists "uuid-ossp";

-- ─── ENUM types ───────────────────────────────────────────────
create type user_role       as enum ('customer', 'admin');
create type product_category as enum ('Hombre', 'Mujer', 'Niños', 'Calzado', 'Accesorios');
create type order_status    as enum ('Pendiente', 'Preparando', 'Despachado', 'Entregado');
create type shipping_method as enum ('standard', 'express');
create type chat_sender     as enum ('user', 'admin', 'ai');

-- ─── PROFILES ─────────────────────────────────────────────────
-- Extiende auth.users con datos adicionales del usuario
create table public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  name        text        not null,
  email       text        not null,
  avatar_url  text,
  role        user_role   not null default 'customer',
  created_at  timestamptz not null default now()
);

-- Se crea automáticamente cuando un usuario se registra en Supabase Auth
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer as $$
begin
  insert into public.profiles (id, name, email, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'name', split_part(new.email, '@', 1)),
    new.email,
    -- El rol siempre es 'customer' desde el registro público.
    -- Para crear admins usa: UPDATE public.profiles SET role = 'admin' WHERE email = '...';
    'customer'
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ─── PRODUCTS ─────────────────────────────────────────────────
create table public.products (
  id             uuid           primary key default uuid_generate_v4(),
  name           text           not null,
  category       product_category not null,
  price          integer        not null check (price > 0),        -- COP en enteros
  previous_price integer        check (previous_price > 0),
  rating         numeric(2,1)   not null default 0 check (rating between 0 and 5),
  reviews_count  integer        not null default 0,
  image          text           not null,
  hover_image    text,
  images         text[]         not null default '{}',             -- galería de imágenes adicionales
  description    text           not null,
  sizes          text[]         not null default '{}',
  colors         jsonb          not null default '[]',             -- [{name, class}]
  tags           text[]         not null default '{}',
  created_at     timestamptz    not null default now()
);

-- ─── ORDERS ───────────────────────────────────────────────────
create table public.orders (
  id                 text           primary key,                   -- 'VT-XXXXXX'
  user_id            uuid           references public.profiles(id) on delete set null,
  customer_name      text           not null,
  customer_email     text           not null,
  customer_phone     text           not null,
  customer_address   text           not null,
  customer_city      text           not null,
  shipping_method    shipping_method not null default 'standard',
  items              jsonb          not null,                      -- CartItem[]
  total              integer        not null check (total > 0),    -- COP
  status             order_status   not null default 'Pendiente',
  coupon_code        text,
  discount_percent   integer        not null default 0,
  payment_reference  text,                                         -- referencia Wompi
  created_at         timestamptz    not null default now()
);

-- ─── COUPONS ──────────────────────────────────────────────────
create table public.coupons (
  id               uuid    primary key default uuid_generate_v4(),
  code             text    not null unique,
  discount_percent integer not null check (discount_percent between 1 and 100),
  description      text    not null default '',
  min_order_amount integer not null default 0,
  active           boolean not null default true,
  usage_limit      integer,                                        -- null = sin límite
  used_count       integer not null default 0,
  created_at       timestamptz not null default now()
);

-- ─── CHAT MESSAGES ────────────────────────────────────────────
create table public.chat_messages (
  id          uuid        primary key default uuid_generate_v4(),
  session_id  text        not null,                               -- cliente anónimo o user_id
  sender      chat_sender not null,
  content     text        not null,
  read        boolean     not null default false,
  created_at  timestamptz not null default now()
);

create index idx_chat_messages_session on public.chat_messages(session_id);

-- ─── COMPANY CONFIG ───────────────────────────────────────────
create table public.company_config (
  id         integer     primary key default 1 check (id = 1),   -- singleton
  address    text        not null default 'Calle 72 # 13-23, Bogotá',
  whatsapp   text        not null default '+573001234567',
  terms      text        not null default '',
  maps_url   text        not null default '',
  updated_at timestamptz not null default now()
);

-- Insertar fila inicial
insert into public.company_config (id) values (1)
  on conflict (id) do nothing;

-- ═══════════════════════════════════════════════════════════════
-- ROW LEVEL SECURITY (RLS)
-- ═══════════════════════════════════════════════════════════════

alter table public.profiles       enable row level security;
alter table public.products        enable row level security;
alter table public.orders          enable row level security;
alter table public.coupons         enable row level security;
alter table public.chat_messages   enable row level security;
alter table public.company_config  enable row level security;

-- ─── Helpers ──────────────────────────────────────────────────
-- Función para obtener el rol del usuario autenticado sin hacer N+1 queries
create or replace function public.get_user_role()
returns user_role language sql security definer stable as $$
  select role from public.profiles where id = auth.uid();
$$;

-- ─── PROFILES policies ────────────────────────────────────────
create policy "Usuarios ven su propio perfil"
  on public.profiles for select
  using (auth.uid() = id);

create policy "Admins ven todos los perfiles"
  on public.profiles for select
  using (get_user_role() = 'admin');

create policy "Usuarios editan su propio perfil"
  on public.profiles for update
  using (auth.uid() = id);

-- ─── PRODUCTS policies ────────────────────────────────────────
create policy "Productos visibles para todos"
  on public.products for select
  using (true);

create policy "Solo admins crean productos"
  on public.products for insert
  with check (get_user_role() = 'admin');

create policy "Solo admins editan productos"
  on public.products for update
  using (get_user_role() = 'admin');

create policy "Solo admins eliminan productos"
  on public.products for delete
  using (get_user_role() = 'admin');

-- ─── ORDERS policies ──────────────────────────────────────────
create policy "Usuarios ven sus propias órdenes"
  on public.orders for select
  using (auth.uid() = user_id);

create policy "Admins ven todas las órdenes"
  on public.orders for select
  using (get_user_role() = 'admin');

create policy "Cualquiera puede crear una orden (guest checkout)"
  on public.orders for insert
  with check (true);

create policy "Solo admins actualizan estado de órdenes"
  on public.orders for update
  using (get_user_role() = 'admin');

create policy "Solo admins eliminan órdenes"
  on public.orders for delete
  using (get_user_role() = 'admin');

-- ─── COUPONS policies ─────────────────────────────────────────
create policy "Cupones activos visibles para validar en checkout"
  on public.coupons for select
  using (active = true);

create policy "Admins ven todos los cupones"
  on public.coupons for select
  using (get_user_role() = 'admin');

create policy "Solo admins gestionan cupones"
  on public.coupons for all
  using (get_user_role() = 'admin');

-- ─── CHAT MESSAGES policies ───────────────────────────────────
create policy "Usuario ve mensajes de su sesión"
  on public.chat_messages for select
  using (
    session_id = auth.uid()::text
    or session_id = current_setting('request.headers', true)::json->>'x-session-id'
  );

create policy "Admins ven todos los chats"
  on public.chat_messages for select
  using (get_user_role() = 'admin');

create policy "Cualquiera puede escribir mensajes de chat"
  on public.chat_messages for insert
  with check (true);

create policy "Admins responden en chat"
  on public.chat_messages for update
  using (get_user_role() = 'admin');

-- ─── COMPANY CONFIG policies ──────────────────────────────────
create policy "Config visible para todos"
  on public.company_config for select
  using (true);

create policy "Solo admins editan config"
  on public.company_config for update
  using (get_user_role() = 'admin');

-- ═══════════════════════════════════════════════════════════════
-- REALTIME
-- Habilitar Realtime para chat y órdenes (notificaciones en vivo)
-- ═══════════════════════════════════════════════════════════════
alter publication supabase_realtime add table public.chat_messages;
alter publication supabase_realtime add table public.orders;

-- ═══════════════════════════════════════════════════════════════
-- STORAGE — Bucket para imágenes de productos
-- ═══════════════════════════════════════════════════════════════
insert into storage.buckets (id, name, public)
values ('product-images', 'product-images', true)
on conflict (id) do nothing;

-- Cualquiera puede leer las imágenes (son públicas en el catálogo)
create policy "Imágenes de productos públicas"
  on storage.objects for select
  using (bucket_id = 'product-images');

-- Solo admins pueden subir/eliminar imágenes
create policy "Solo admins suben imágenes de productos"
  on storage.objects for insert
  with check (bucket_id = 'product-images' AND get_user_role() = 'admin');

create policy "Solo admins eliminan imágenes de productos"
  on storage.objects for delete
  using (bucket_id = 'product-images' AND get_user_role() = 'admin');
