-- ═══════════════════════════════════════════════════════════════
-- Migración: Agrega columna cart a profiles para persistencia
-- del carrito entre dispositivos para usuarios autenticados.
-- ═══════════════════════════════════════════════════════════════

-- Agrega columna cart como JSONB (array de CartItem serializado)
alter table public.profiles
  add column if not exists cart jsonb not null default '[]';

-- Política RLS: el usuario solo puede leer/editar su propio cart
-- (ya existen políticas de select/update para profiles, así que
--  el cart queda automáticamente cubierto por las mismas políticas)
