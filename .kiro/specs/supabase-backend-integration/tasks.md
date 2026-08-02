# Implementation Plan: Supabase Backend Integration

## Overview

Integración de Supabase como backend completo de VÉRTICE. Migra toda la persistencia de `localStorage` a PostgreSQL + Auth + Realtime, en 15 tareas organizadas de menor a mayor dependencia.

## Tasks

- [ ] 1. Instalación y configuración base
  - Instalar `@supabase/supabase-js` como dependencia del proyecto
  - Crear `.env.local` con `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY`
  - Verificar que `.env.local` esté en `.gitignore`
  - Crear `src/lib/supabase.ts` con el cliente singleton y validación de variables de entorno
  - Crear `src/lib/database.types.ts` con todos los tipos del esquema
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 11.1, 11.2, 11.3_

- [ ] 2. Script SQL de migración
  - Crear `supabase/migrations/001_initial_schema.sql` con:
    - Función helper `is_admin()`
    - Trigger `handle_new_user` para crear perfil automático al registrarse
    - Tablas: `profiles`, `products`, `orders`, `coupons`, `cart_items`, `favorites`
    - Restricciones UNIQUE en `cart_items` y `favorites`
    - RLS habilitado en todas las tablas con todas las políticas definidas en el diseño
    - Datos semilla: los 11 productos de `src/data.ts` insertados en `products`
    - Datos semilla: los 3 cupones default (`VERTICE10`, `WELCOME15`, `FREEFLY`) insertados en `coupons`
  - _Requirements: 2.1–2.9, 3.1–3.15_

- [ ] 3. Servicio de autenticación
  - Crear `src/services/authService.ts` con:
    - `signUp(name, email, password)` → llama `supabase.auth.signUp()`, maneja error de email duplicado
    - `signIn(email, password)` → llama `supabase.auth.signInWithPassword()`, maneja credenciales incorrectas
    - `signOut()` → llama `supabase.auth.signOut()`
    - `getSession()` → llama `supabase.auth.getSession()` y retorna perfil si existe sesión
    - `fetchProfile(userId)` → lee `profiles` por `id`
    - `onAuthStateChange(callback)` → suscripción a cambios de sesión
  - _Requirements: 4.1–4.9, 11.4_

- [ ] 4. Servicio de productos
  - Crear `src/services/productService.ts` con:
    - `getProducts()` → SELECT de `products` ordenado por `created_at` DESC, mapea snake_case → camelCase
    - `createProduct(data)` → INSERT en `products`
    - `updateProduct(id, data)` → UPDATE en `products`
    - `deleteProduct(id)` → DELETE en `products`
  - _Requirements: 8.1–8.7, 11.8_

- [ ] 5. Servicio de pedidos
  - Crear `src/services/orderService.ts` con:
    - `createOrder(order, userId)` → INSERT en `orders` con `user_id = userId | null`
    - `getUserOrders(userId)` → SELECT de `orders` WHERE `user_id = userId`
    - `getAllOrders()` → SELECT de todos los `orders`
    - `updateOrderStatus(id, status)` → UPDATE `status` en `orders`
    - `deleteOrder(id)` → DELETE en `orders`
    - `markNotificationsViewed(id)` → UPDATE `notifications_viewed = true`
    - `subscribeToOrders(onInsert, onUpdate)` → `supabase.channel()` para INSERT y UPDATE en tiempo real
    - `unsubscribeFromOrders(channel)` → limpia la suscripción
  - _Requirements: 7.1–7.8, 12.1–12.4, 11.7_

- [ ] 6. Servicio de carrito
  - Crear `src/services/cartService.ts` con:
    - `loadCart(userId)` → SELECT de `cart_items` JOIN `products` WHERE `user_id = userId`
    - `addItem(userId, productId, size, color, qty)` → UPSERT en `cart_items` (incrementa qty si existe)
    - `updateItem(itemId, quantity)` → UPDATE `quantity` en `cart_items`
    - `removeItem(itemId)` → DELETE en `cart_items`
    - `clearCart(userId)` → DELETE todos los `cart_items` WHERE `user_id = userId`
    - `mergeGuestCart(userId, guestCart)` → inserta/incrementa items del carrito guest en DB
  - _Requirements: 5.1–5.8, 11.5_

- [ ] 7. Servicio de favoritos
  - Crear `src/services/favoritesService.ts` con:
    - `loadFavorites(userId)` → SELECT de `favorites` JOIN `products` WHERE `user_id = userId`
    - `addFavorite(userId, productId)` → INSERT en `favorites`
    - `removeFavorite(userId, productId)` → DELETE en `favorites`
    - `mergeGuestFavorites(userId, guestFavorites)` → inserta favoritos guest en DB ignorando duplicados (ON CONFLICT DO NOTHING)
  - _Requirements: 6.1–6.6, 11.6_

- [ ] 8. Servicio de cupones
  - Crear `src/services/couponService.ts` con:
    - `getCoupons()` → SELECT de todos los `coupons` ordenados por `created_at` DESC
    - `validateCoupon(code, subtotal)` → SELECT con filtros `code ILIKE`, `active=true`, `min_order_amount <= subtotal`; verifica `used_count < limit_count`
    - `createCoupon(data)` → INSERT en `coupons`
    - `updateCoupon(id, data)` → UPDATE en `coupons`
    - `deleteCoupon(id)` → DELETE en `coupons`
    - `incrementUsedCount(id)` → UPDATE `used_count = used_count + 1`
  - _Requirements: 9.1–9.8, 11.9_

- [ ] 9. Integración en App.tsx — autenticación y sesión
  - Reemplazar el estado `currentUser` inicializado desde `localStorage` por `getSession()` al montar
  - Suscribir `onAuthStateChange` para mantener `currentUser` sincronizado
  - En `SIGNED_IN`: llamar `fetchProfile()`, `mergeGuestCart()`, `mergeGuestFavorites()`
  - En `SIGNED_OUT`: limpiar `currentUser`, devolver carrito/favoritos a localStorage
  - Actualizar `handleLogout` para llamar `authService.signOut()`
  - Cancelar suscripción de `onAuthStateChange` en cleanup del `useEffect`
  - _Requirements: 4.6, 4.7, 4.8, 4.9_

- [ ] 10. Integración en App.tsx — productos
  - Reemplazar `useState` de productos inicializado desde `localStorage` por carga desde `productService.getProducts()` al montar
  - Eliminar el `useEffect` que persiste `products` en `localStorage`
  - Actualizar las funciones del AdminPanel (`setProducts`) para llamar a `productService.createProduct/updateProduct/deleteProduct`
  - _Requirements: 8.1–8.7_

- [ ] 11. Integración en App.tsx — pedidos
  - Reemplazar `useState` de pedidos inicializado desde `localStorage` por carga desde `orderService.getAllOrders()` (admin) o `getUserOrders()` (customer) al autenticarse
  - En `handleCheckoutSuccess`: llamar `orderService.createOrder()` antes de limpiar el carrito; si falla, mostrar toast y no limpiar el carrito
  - Eliminar el `useEffect` que persiste `orders` en `localStorage`
  - Activar suscripción realtime de `orderService.subscribeToOrders()` cuando `currentUser.role === 'admin'`
  - En el handler de INSERT realtime: disparar notificación y chime existentes
  - _Requirements: 7.1–7.8, 12.1–12.4_

- [ ] 12. Integración en App.tsx — carrito y favoritos
  - Reemplazar `handleAddToCart` para usar `cartService.addItem()` si hay sesión, o localStorage si guest
  - Reemplazar `handleUpdateQuantity` para usar `cartService.updateItem()` si hay sesión
  - Reemplazar `handleRemoveCartItem` para usar `cartService.removeItem()` si hay sesión
  - En `handleCheckoutSuccess`: llamar `cartService.clearCart(userId)` si hay sesión
  - Reemplazar `handleToggleFavorite` para usar `favoritesService.addFavorite/removeFavorite()` si hay sesión, o localStorage si guest
  - Eliminar los `useEffect` que persisten carrito y favoritos en `localStorage` para usuarios autenticados
  - _Requirements: 5.1–5.8, 6.1–6.6_

- [ ] 13. Integración en App.tsx — cupones
  - Reemplazar la lógica de validación de cupones en `CartDrawer` para llamar `couponService.validateCoupon()` en lugar de leer de `localStorage`
  - En `handleCheckoutSuccess`: llamar `couponService.incrementUsedCount()` si se aplicó un cupón
  - Pasar funciones de `couponService` al `AdminPanel` para CRUD de cupones
  - _Requirements: 9.1–9.8_

- [ ] 14. Admin Guard
  - Crear componente `AdminGuard` en `App.tsx` (o como componente separado)
  - Verificar `currentUser !== null` y `currentUser.role === 'admin'` antes de renderizar `AdminPanel`
  - Mostrar mensaje de acceso denegado para no autenticados y para customers
  - El rol se lee siempre de `profiles` en DB, no de localStorage
  - _Requirements: 10.1–10.6_

- [ ] 15. Actualización de AuthModal
  - Reemplazar `signUp` fake (localStorage) por `authService.signUp()`
  - Reemplazar `signIn` fake (localStorage) por `authService.signIn()`
  - Mapear errores de Supabase a los mensajes de UI: "Ya existe una cuenta con ese correo electrónico." y "Correo o contraseña incorrectos."
  - Eliminar toda referencia a `vertice_users` en localStorage
  - _Requirements: 4.1–4.5_

## Task Dependency Graph

```json
{
  "wave1": ["1"],
  "wave2": ["2"],
  "wave3": ["3", "4", "5", "6", "7", "8"],
  "wave4": ["9", "14", "15"],
  "wave5": ["10", "11", "12", "13"]
}
```

## Notes

- El script SQL (tarea 2) debe ejecutarse manualmente en el SQL Editor del dashboard de Supabase antes de continuar con las tareas 3–15.
- Las variables de entorno en `.env.local` deben estar configuradas antes de ejecutar el dev server.
- Los productos de `src/data.ts` se migran como datos semilla en el script SQL — después de la migración, el estado inicial de `products` en `App.tsx` debe leer de Supabase en lugar del array local.
- El rol `admin` se asigna manualmente desde el Supabase dashboard: `UPDATE profiles SET role = 'admin' WHERE id = '<uuid>'`.
- No modificar props ni interfaces de componentes hijos (ProductCard, CartDrawer, AdminPanel, etc.) — solo la capa de datos en App.tsx y los servicios.
