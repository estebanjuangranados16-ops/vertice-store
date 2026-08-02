-- ═══════════════════════════════════════════════════════════════
-- Migración: RPC increment_coupon_usage + tabla reviews
-- ═══════════════════════════════════════════════════════════════

-- ─── 1. RPC para incrementar used_count de cupones atómicamente ──────────────
-- Necesaria porque el hook useSupabaseData.ts llama a supabase.rpc('increment_coupon_usage')
-- y sin esta función el fallback UPDATE no actualiza el admin en tiempo real.
create or replace function public.increment_coupon_usage(p_code text)
returns void
language plpgsql
security definer
as $$
begin
  update public.coupons
  set used_count = used_count + 1
  where code = p_code;
end;
$$;

-- ─── 2. Tabla reviews ─────────────────────────────────────────────────────────
create table if not exists public.reviews (
  id          uuid          primary key default uuid_generate_v4(),
  author      text          not null,
  comment     text          not null,
  rating      integer       not null check (rating between 1 and 5),
  avatar      text          not null default '',
  role        text          not null default 'Cliente de VÉRTICE',
  date        text          not null default 'Hoy mismo',
  created_at  timestamptz   not null default now()
);

-- Habilitar RLS
alter table public.reviews enable row level security;

-- Cualquiera puede leer las reseñas (son públicas en el catálogo)
create policy "Reseñas visibles para todos"
  on public.reviews for select
  using (true);

-- Cualquiera puede crear una reseña (clientes anónimos y autenticados)
create policy "Cualquiera puede crear reseñas"
  on public.reviews for insert
  with check (true);

-- Solo admins pueden eliminar reseñas
create policy "Solo admins eliminan reseñas"
  on public.reviews for delete
  using (get_user_role() = 'admin');

-- Publicar en realtime para que el admin vea nuevas reseñas en vivo
alter publication supabase_realtime add table public.reviews;
