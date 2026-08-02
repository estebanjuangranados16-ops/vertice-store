-- ─── Newsletter Subscribers ───────────────────────────────────────────────────
-- Tabla para almacenar emails del newsletter del footer.
-- El unique constraint en email permite upsert seguro (sin duplicados).

create table if not exists public.newsletter_subscribers (
  id         bigint generated always as identity primary key,
  email      text not null unique,
  created_at timestamptz not null default now()
);

-- Índice para búsquedas por email
create index if not exists newsletter_subscribers_email_idx
  on public.newsletter_subscribers (email);

-- RLS: solo el rol service_role puede leer los suscriptores (protege privacidad).
-- Los usuarios anónimos y autenticados pueden insertar su propio email.
alter table public.newsletter_subscribers enable row level security;

create policy "Cualquiera puede suscribirse"
  on public.newsletter_subscribers
  for insert
  to anon, authenticated
  with check (true);

create policy "Solo admins pueden leer suscriptores"
  on public.newsletter_subscribers
  for select
  to authenticated
  using (
    exists (
      select 1 from public.profiles
      where profiles.id = auth.uid()
        and profiles.role = 'admin'
    )
  );
