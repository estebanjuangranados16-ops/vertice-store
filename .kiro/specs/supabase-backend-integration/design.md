# Design Document — Supabase Backend Integration

## Architecture

Migración de la capa de persistencia de VÉRTICE de `localStorage` a Supabase (PostgreSQL + Auth + Realtime). La UI, el diseño y la lógica de filtros no se modifican. Solo se reemplaza la capa de datos.

## Overview

```
┌─────────────────────────────────────────┐
│              UI Components              │  ← Sin cambios (ProductCard, CartDrawer, etc.)
├─────────────────────────────────────────┤
│              App.tsx (state)            │  ← Reemplaza useEffect de localStorage
├─────────────────────────────────────────┤
│            src/services/               │  ← NUEVO: 6 servicios
│  authService  cartService  orderService │
│  favoritesService  productService       │
│  couponService                          │
├─────────────────────────────────────────┤
│              src/lib/                   │  ← NUEVO
│  supabase.ts (cliente singleton)        │
│  database.types.ts (tipos generados)    │
├─────────────────────────────────────────┤
│         Supabase (PostgreSQL)           │  ← DB + Auth + Realtime + RLS
└─────────────────────────────────────────┘
```

### Estructura de archivos nuevos

```
src/
├── lib/
│   ├── supabase.ts            ← Cliente singleton
│   └── database.types.ts      ← Tipos del esquema
├── services/
│   ├── authService.ts
│   ├── cartService.ts
│   ├── favoritesService.ts
│   ├── orderService.ts
│   ├── productService.ts
│   └── couponService.ts
supabase/
└── migrations/
    └── 001_initial_schema.sql  ← Script completo SQL
.env.local                      ← Variables de entorno (nunca comitear)
```

---

## Components and Interfaces

### src/lib/supabase.ts
```typescript
import { createClient } from '@supabase/supabase-js'
import type { Database } from './database.types'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!url) console.error('[Supabase] Falta VITE_SUPABASE_URL en .env.local')
if (!key) console.error('[Supabase] Falta VITE_SUPABASE_ANON_KEY en .env.local')

export const supabase = createClient<Database>(url, key)
```

### src/services/authService.ts
```typescript
export interface AuthService {
  signUp(name: string, email: string, password: string): Promise<{ user: UserType | null; error: string | null }>
  signIn(email: string, password: string): Promise<{ user: UserType | null; error: string | null }>
  signOut(): Promise<void>
  getSession(): Promise<UserType | null>
  fetchProfile(userId: string): Promise<UserType | null>
  onAuthStateChange(callback: (user: UserType | null) => void): () => void
}
```

### src/services/cartService.ts
```typescript
export interface CartService {
  loadCart(userId: string): Promise<CartItem[]>
  addItem(userId: string, productId: string, size: string, color: string, qty?: number): Promise<void>
  updateItem(itemId: string, quantity: number): Promise<void>
  removeItem(itemId: string): Promise<void>
  clearCart(userId: string): Promise<void>
  mergeGuestCart(userId: string, guestCart: CartItem[]): Promise<void>
}
```

### src/services/favoritesService.ts
```typescript
export interface FavoritesService {
  loadFavorites(userId: string): Promise<Product[]>
  addFavorite(userId: string, productId: string): Promise<void>
  removeFavorite(userId: string, productId: string): Promise<void>
  mergeGuestFavorites(userId: string, guestFavorites: Product[]): Promise<void>
}
```

### src/services/orderService.ts
```typescript
export interface OrderService {
  createOrder(order: Order, userId: string | null): Promise<void>
  getUserOrders(userId: string): Promise<Order[]>
  getAllOrders(): Promise<Order[]>
  updateOrderStatus(id: string, status: Order['status']): Promise<void>
  deleteOrder(id: string): Promise<void>
  markNotificationsViewed(id: string): Promise<void>
  subscribeToOrders(
    onInsert: (order: Order) => void,
    onUpdate: (order: Order) => void
  ): ReturnType<typeof supabase.channel>
  unsubscribeFromOrders(channel: ReturnType<typeof supabase.channel>): void
}
```

### src/services/productService.ts
```typescript
export interface ProductService {
  getProducts(): Promise<Product[]>
  createProduct(data: Omit<Product, 'id'>): Promise<Product>
  updateProduct(id: string, data: Partial<Product>): Promise<void>
  deleteProduct(id: string): Promise<void>
}
```

### src/services/couponService.ts
```typescript
export interface CouponService {
  getCoupons(): Promise<Coupon[]>
  validateCoupon(code: string, subtotal: number): Promise<{ valid: boolean; coupon?: Coupon; error?: string }>
  createCoupon(data: Omit<Coupon, 'id' | 'usedCount'>): Promise<void>
  updateCoupon(id: string, data: Partial<Coupon>): Promise<void>
  deleteCoupon(id: string): Promise<void>
  incrementUsedCount(id: string): Promise<void>
}
```

### AdminGuard (en App.tsx)
```typescript
// Renderizado condicional antes de AdminPanel
if (currentPath === '/admin') {
  if (!currentUser) return <AccessDenied msg="Acceso restringido. Debes iniciar sesión con una cuenta de administrador." />
  if (currentUser.role !== 'admin') return <AccessDenied msg="No tienes permisos de administrador para acceder a este panel." />
  return <AdminPanel ... />
}
```

---

## Data Models

### Esquema PostgreSQL completo

```sql
-- Tabla: profiles
CREATE TABLE profiles (
  id         uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name       text NOT NULL,
  role       text NOT NULL DEFAULT 'customer' CHECK (role IN ('customer', 'admin')),
  avatar_url text,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Tabla: products
CREATE TABLE products (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name           text NOT NULL,
  category       text NOT NULL CHECK (category IN ('Hombre','Mujer','Niños','Calzado','Accesorios')),
  price          numeric NOT NULL,
  previous_price numeric,
  rating         numeric NOT NULL DEFAULT 5,
  reviews_count  integer NOT NULL DEFAULT 0,
  image          text NOT NULL,
  hover_image    text,
  description    text NOT NULL,
  sizes          jsonb NOT NULL DEFAULT '[]',
  colors         jsonb NOT NULL DEFAULT '[]',
  tags           jsonb NOT NULL DEFAULT '[]',
  created_at     timestamptz NOT NULL DEFAULT now()
);

-- Tabla: orders
CREATE TABLE orders (
  id                   text PRIMARY KEY,
  user_id              uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  customer_name        text NOT NULL,
  customer_email       text NOT NULL,
  customer_phone       text NOT NULL,
  customer_address     text NOT NULL,
  customer_city        text NOT NULL,
  shipping_method      text NOT NULL CHECK (shipping_method IN ('standard', 'express')),
  items                jsonb NOT NULL DEFAULT '[]',
  total                numeric NOT NULL,
  status               text NOT NULL DEFAULT 'Pendiente' CHECK (status IN ('Pendiente','Preparando','Despachado','Entregado')),
  notifications_viewed boolean NOT NULL DEFAULT false,
  created_at           timestamptz NOT NULL DEFAULT now()
);

-- Tabla: coupons
CREATE TABLE coupons (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code             text NOT NULL UNIQUE,
  discount_percent integer NOT NULL CHECK (discount_percent > 0 AND discount_percent <= 100),
  description      text NOT NULL,
  min_order_amount numeric NOT NULL DEFAULT 0,
  active           boolean NOT NULL DEFAULT true,
  limit_count      integer,
  used_count       integer NOT NULL DEFAULT 0,
  created_at       timestamptz NOT NULL DEFAULT now()
);

-- Tabla: cart_items
CREATE TABLE cart_items (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id        uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  product_id     uuid NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  selected_size  text NOT NULL,
  selected_color text NOT NULL,
  quantity       integer NOT NULL CHECK (quantity >= 1),
  created_at     timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, product_id, selected_size, selected_color)
);

-- Tabla: favorites
CREATE TABLE favorites (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  product_id uuid NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, product_id)
);
```

### Mapeo snake_case (DB) → camelCase (TypeScript)

| DB column            | TS property          |
|----------------------|----------------------|
| previous_price       | previousPrice        |
| reviews_count        | reviewsCount         |
| hover_image          | hoverImage           |
| user_id              | userId               |
| customer_name        | customerName         |
| shipping_method      | shippingMethod       |
| notifications_viewed | notificationsViewed  |
| created_at           | createdAt            |
| min_order_amount     | minOrderAmount       |
| discount_percent     | discountPercent      |
| limit_count          | limitCount           |
| used_count           | usedCount            |

### Políticas RLS

| Tabla      | Operación | Condición                                             |
|------------|-----------|-------------------------------------------------------|
| products   | SELECT    | true (público)                                        |
| products   | INSERT/UPDATE/DELETE | is_admin()                               |
| orders     | SELECT    | user_id = auth.uid() OR is_admin()                    |
| orders     | INSERT    | user_id = auth.uid() OR user_id IS NULL               |
| orders     | UPDATE/DELETE | is_admin()                                        |
| cart_items | ALL       | user_id = auth.uid()                                  |
| favorites  | ALL       | user_id = auth.uid()                                  |
| profiles   | SELECT    | id = auth.uid() OR is_admin()                         |
| profiles   | UPDATE    | id = auth.uid()                                       |
| coupons    | SELECT    | auth.uid() IS NOT NULL                                |
| coupons    | INSERT/UPDATE/DELETE | is_admin()                               |

---

## Error Handling

- **Auth errors**: Los errores de Supabase se mapean a mensajes en español antes de llegar a la UI. `AuthApiError` con código `user_already_exists` → "Ya existe una cuenta con ese correo electrónico." y código `invalid_credentials` → "Correo o contraseña incorrectos."
- **Cart errors**: Si cualquier operación sobre `cart_items` falla, se muestra toast "Error al actualizar el carrito. Intenta nuevamente." y el estado local no se modifica (optimistic update revertido).
- **Favorites errors**: Si falla, toast "Error al actualizar favoritos. Intenta nuevamente." y se revierte el cambio local.
- **Order creation error**: Si falla el INSERT en `orders`, se muestra toast "Error al procesar el pedido. Por favor intenta nuevamente." y el carrito NO se limpia.
- **Product service errors**: Se distinguen errores de permisos (RLS violation) de errores de red. Los primeros no muestran toast; los segundos sí, con el mensaje de error de Supabase.
- **Variables de entorno faltantes**: Errores en consola al inicializar el cliente, independientes entre sí.

---

## Correctness Properties

- Property 1: Un usuario nunca puede ver ni modificar pedidos de otro usuario (garantizado por RLS en `orders`).
- Property 2: Un customer nunca puede escribir en `products` ni en `coupons` (garantizado por RLS + función `is_admin()`).
- Property 3: El carrito de un guest siempre se fusiona (no reemplaza) al iniciar sesión — ningún ítem se pierde.
- Property 4: El perfil siempre se crea antes de que el usuario pueda operar en la tienda (trigger `handle_new_user` en DB).
- Property 5: El AdminGuard verifica el rol desde DB, no desde estado local — no es bypasseable desde DevTools.
- Property 6: Las suscripciones Realtime se cancelan al cerrar sesión para evitar fugas de memoria.

---

## Testing Strategy

- **Smoke test manual**: Registrar un usuario → verificar que `profiles` se creó con `role='customer'` en Supabase dashboard.
- **Admin guard**: Intentar acceder a `/admin` como customer → verificar mensaje de acceso denegado.
- **RLS products**: Intentar hacer un UPDATE en products desde el cliente con sesión de customer → debe rechazarse.
- **Cart merge**: Agregar productos al carrito como guest → iniciar sesión → verificar que el carrito de DB tiene los ítems del guest.
- **Realtime**: Crear un pedido desde una pestaña → verificar que el AdminPanel en otra pestaña lo recibe sin recargar.
- **Coupon limit**: Incrementar `used_count` hasta `limit_count` y verificar que el siguiente intento de validación falla.


---

## Arquitectura de capas

```
┌─────────────────────────────────────────┐
│              UI Components              │  ← Sin cambios (ProductCard, CartDrawer, etc.)
├─────────────────────────────────────────┤
│              App.tsx (state)            │  ← Reemplaza useEffect de localStorage
├─────────────────────────────────────────┤
│            src/services/               │  ← NUEVO: 5 servicios
│  authService  cartService  orderService │
│  favoritesService  productService       │
│  couponService                          │
├─────────────────────────────────────────┤
│              src/lib/                   │  ← NUEVO
│  supabase.ts (cliente)                  │
│  database.types.ts (tipos)              │
├─────────────────────────────────────────┤
│         Supabase (PostgreSQL)           │  ← DB + Auth + Realtime + RLS
└─────────────────────────────────────────┘
```

---

## Estructura de archivos nuevos

```
src/
├── lib/
│   ├── supabase.ts            ← Cliente singleton
│   └── database.types.ts      ← Tipos del esquema
├── services/
│   ├── authService.ts
│   ├── cartService.ts
│   ├── favoritesService.ts
│   ├── orderService.ts
│   ├── productService.ts
│   └── couponService.ts
supabase/
└── migrations/
    └── 001_initial_schema.sql  ← Script completo SQL
.env.local                      ← Variables de entorno (no comitear)
```

---

## Esquema de base de datos

```sql
-- profiles (extiende auth.users)
profiles (
  id          uuid PK FK→auth.users.id,
  name        text NOT NULL,
  role        text DEFAULT 'customer' CHECK IN ('customer','admin'),
  avatar_url  text,
  created_at  timestamptz DEFAULT now()
)

-- products
products (
  id             uuid PK DEFAULT gen_random_uuid(),
  name           text NOT NULL,
  category       text NOT NULL CHECK IN ('Hombre','Mujer','Niños','Calzado','Accesorios'),
  price          numeric NOT NULL,
  previous_price numeric,
  rating         numeric DEFAULT 5,
  reviews_count  integer DEFAULT 0,
  image          text NOT NULL,
  hover_image    text,
  description    text NOT NULL,
  sizes          jsonb NOT NULL DEFAULT '[]',
  colors         jsonb NOT NULL DEFAULT '[]',
  tags           jsonb NOT NULL DEFAULT '[]',
  created_at     timestamptz DEFAULT now()
)

-- orders
orders (
  id                   text PK,
  user_id              uuid FK→auth.users.id (nullable para guests),
  customer_name        text NOT NULL,
  customer_email       text NOT NULL,
  customer_phone       text NOT NULL,
  customer_address     text NOT NULL,
  customer_city        text NOT NULL,
  shipping_method      text NOT NULL CHECK IN ('standard','express'),
  items                jsonb NOT NULL,       ← CartItem[] serializado
  total                numeric NOT NULL,
  status               text DEFAULT 'Pendiente' CHECK IN ('Pendiente','Preparando','Despachado','Entregado'),
  notifications_viewed boolean DEFAULT false,
  created_at           timestamptz DEFAULT now()
)

-- coupons
coupons (
  id               uuid PK DEFAULT gen_random_uuid(),
  code             text NOT NULL UNIQUE,
  discount_percent integer NOT NULL CHECK (>0 AND <=100),
  description      text NOT NULL,
  min_order_amount numeric DEFAULT 0,
  active           boolean DEFAULT true,
  limit_count      integer,
  used_count       integer DEFAULT 0,
  created_at       timestamptz DEFAULT now()
)

-- cart_items
cart_items (
  id             uuid PK DEFAULT gen_random_uuid(),
  user_id        uuid NOT NULL FK→auth.users.id,
  product_id     uuid NOT NULL FK→products.id,
  selected_size  text NOT NULL,
  selected_color text NOT NULL,
  quantity       integer NOT NULL CHECK (>=1),
  created_at     timestamptz DEFAULT now(),
  UNIQUE (user_id, product_id, selected_size, selected_color)
)

-- favorites
favorites (
  id         uuid PK DEFAULT gen_random_uuid(),
  user_id    uuid NOT NULL FK→auth.users.id,
  product_id uuid NOT NULL FK→products.id,
  created_at timestamptz DEFAULT now(),
  UNIQUE (user_id, product_id)
)
```

---

## Políticas RLS por tabla

| Tabla        | SELECT                          | INSERT                | UPDATE                | DELETE               |
|--------------|----------------------------------|----------------------|----------------------|----------------------|
| products     | Público (sin auth)               | Solo admin            | Solo admin            | Solo admin           |
| orders       | Propio (customer) / Todo (admin) | user_id=auth.uid() o null | Solo admin        | Solo admin           |
| cart_items   | user_id = auth.uid()             | user_id = auth.uid() | user_id = auth.uid() | user_id = auth.uid() |
| favorites    | user_id = auth.uid()             | user_id = auth.uid() | —                    | user_id = auth.uid() |
| profiles     | Propio (customer) / Todo (admin) | Solo trigger DB       | Solo propio o admin  | —                    |
| coupons      | Autenticados                     | Solo admin            | Solo admin            | Solo admin           |

Helper SQL para verificar admin:
```sql
CREATE OR REPLACE FUNCTION is_admin()
RETURNS boolean AS $$
  SELECT EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid() AND role = 'admin'
  );
$$ LANGUAGE sql SECURITY DEFINER;
```

---

## Flujo de autenticación

```
App monta
  └─ authService.getSession()
       ├─ sesión activa → fetchProfile(uid) → setCurrentUser()
       └─ sin sesión    → setCurrentUser(null)

supabase.auth.onAuthStateChange((event, session))
  ├─ SIGNED_IN  → fetchProfile(session.user.id) → setCurrentUser()
  │               mergeGuestCart() + mergeGuestFavorites()
  ├─ SIGNED_OUT → setCurrentUser(null)
  │               carrito y favoritos vuelven a localStorage
  └─ TOKEN_REFRESHED → sesión se renueva automáticamente (Supabase la maneja)

Registro:
  supabase.auth.signUp({ email, password })
  └─ trigger DB: handle_new_user() → INSERT INTO profiles (id, name, role='customer')
```

---

## Patrón dual Guest/Authenticated

```typescript
// Carrito y favoritos siguen este patrón:

if (currentUser) {
  // Opera sobre Supabase DB
  await cartService.addItem(currentUser.id, product, size, color)
} else {
  // Opera sobre localStorage (comportamiento actual sin cambios)
  const cart = JSON.parse(localStorage.getItem('vertice_cart') || '[]')
  localStorage.setItem('vertice_cart', JSON.stringify([...cart, item]))
}

// Al login: fusión automática
onAuthStateChange SIGNED_IN:
  guestCart = localStorage.getItem('vertice_cart')
  if (guestCart) {
    await cartService.mergeGuestCart(userId, JSON.parse(guestCart))
    localStorage.removeItem('vertice_cart')
  }
```

---

## Admin Guard

```typescript
// En App.tsx, reemplaza el renderizado directo de AdminPanel:

function AdminGuard({ children }: { children: React.ReactNode }) {
  if (currentUser === undefined) return <LoadingSpinner />  // cargando sesión
  if (currentUser === null) return <AccessDenied message="Acceso restringido. Debes iniciar sesión con una cuenta de administrador." />
  if (currentUser.role !== 'admin') return <AccessDenied message="No tienes permisos de administrador para acceder a este panel." />
  return <>{children}</>
}

// Uso:
{currentPath === '/admin' && (
  <AdminGuard>
    <AdminPanel ... />
  </AdminGuard>
)}
```

El rol se verifica desde `profiles` en DB, no desde localStorage.

---

## Realtime (Admin)

```typescript
// En App.tsx, cuando currentUser.role === 'admin':

const channel = supabase
  .channel('orders-realtime')
  .on('postgres_changes', {
    event: 'INSERT',
    schema: 'public',
    table: 'orders'
  }, (payload) => {
    setOrders(prev => [payload.new as Order, ...prev])
    // Disparar notificación + chime existentes
    triggerAdminNotification(payload.new as Order)
  })
  .on('postgres_changes', {
    event: 'UPDATE',
    schema: 'public',
    table: 'orders'
  }, (payload) => {
    setOrders(prev => prev.map(o =>
      o.id === payload.new.id ? { ...o, ...payload.new } : o
    ))
  })
  .subscribe()

// Cleanup al cerrar sesión:
return () => supabase.removeChannel(channel)
```

---

## Variables de entorno

```env
# .env.local (nunca comitear)
VITE_SUPABASE_URL=https://ogebppcuiabflcqryeqx.supabase.co
VITE_SUPABASE_ANON_KEY=sb_publishable_YBXyutSUR0Rm5PvV_1zVjg_cQmgog_t
```

El `.gitignore` ya incluye `.env.local` por defecto en proyectos Vite.

---

## Mapeo de tipos DB → TypeScript

| DB (snake_case)    | TS (camelCase)      |
|--------------------|---------------------|
| previous_price     | previousPrice       |
| reviews_count      | reviewsCount        |
| hover_image        | hoverImage          |
| user_id            | userId              |
| customer_name      | customerName        |
| shipping_method    | shippingMethod      |
| notifications_viewed | notificationsViewed |
| created_at         | createdAt           |

Los servicios hacen la transformación snake_case ↔ camelCase en el boundary.

---

## Decisiones de diseño clave

1. **Trigger DB para profiles**: Se usa un trigger `handle_new_user` en Supabase para crear el perfil automáticamente al registrarse, evitando race conditions si el cliente falla después del signup.

2. **orders.id como text**: Se mantiene el formato `VT-XXXXXX` existente en lugar de UUID, para no romper el OrderTrackingModal ni la lógica de generación de IDs.

3. **items como JSONB**: Los items del pedido se guardan como JSONB (array de CartItem serializado) para no crear una tabla `order_items` separada, dado el scope actual del proyecto.

4. **cart_items usa product_id como FK**: El JOIN con `products` al cargar el carrito garantiza que los datos del producto siempre estén actualizados (precio, imagen, etc.).

5. **Realtime solo para admins**: La suscripción a `orders` solo se activa cuando `currentUser.role === 'admin'`, reduciendo conexiones innecesarias.
