# Requirements Document


## Introduction

Este documento especifica los requisitos para integrar Supabase como backend completo del proyecto VÉRTICE, una tienda de streetwear colombiana construida en React 19 + TypeScript + Vite + Tailwind CSS 4. Actualmente toda la persistencia de datos usa `localStorage`; la migración reemplazará esa capa por Supabase (base de datos PostgreSQL, autenticación y Row Level Security), sin modificar la UI, el diseño ni la lógica de filtros.

---

## Glossary

- **Supabase_Client**: Instancia del cliente de `@supabase/supabase-js` configurada con las variables de entorno `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY`.
- **Auth_Service**: Módulo de Supabase que gestiona registro, inicio y cierre de sesión, y persistencia de sesión del usuario.
- **Database**: Instancia de la base de datos PostgreSQL gestionada por Supabase.
- **RLS**: Row Level Security — políticas de seguridad a nivel de fila en PostgreSQL gestionadas por Supabase.
- **Profile**: Registro en la tabla `profiles` que extiende `auth.users` con nombre, rol y avatar.
- **Customer**: Usuario con `profiles.role = 'customer'`.
- **Admin**: Usuario con `profiles.role = 'admin'`.
- **Guest**: Visitante no autenticado (sin sesión activa).
- **Cart_Service**: Capa de acceso a datos que gestiona los ítems del carrito, usando `cart_items` en la base de datos para usuarios autenticados y `localStorage` para invitados.
- **Favorites_Service**: Capa de acceso a datos que gestiona los productos favoritos, usando `favorites` en la base de datos para usuarios autenticados y `localStorage` para invitados.
- **Order_Service**: Capa de acceso a datos que gestiona los pedidos completamente en la base de datos.
- **Product_Service**: Capa de acceso a datos que lee productos de la base de datos y permite escritura solo a administradores.
- **Coupon_Service**: Capa de acceso a datos que gestiona los cupones de descuento en la base de datos.
- **Admin_Guard**: Componente o lógica que verifica `profiles.role === 'admin'` antes de renderizar el `AdminPanel`.
- **Migration_Script**: Script SQL que crea el esquema inicial de tablas, políticas RLS y datos semilla.

---

## Requirements

---

### Requirement 1: Configuración del cliente Supabase

**User Story:** Como desarrollador, quiero que el cliente de Supabase esté centralizado y correctamente configurado, para que todos los servicios del proyecto lo consuman sin duplicar credenciales en el código.

#### Acceptance Criteria

1. THE **Supabase_Client** SHALL ser instanciado en `src/lib/supabase.ts` usando exclusivamente las variables de entorno `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY`.
2. THE **Supabase_Client** SHALL exportar un único objeto singleton reutilizable por todos los servicios de la aplicación.
3. THE `src/lib/database.types.ts` SHALL contener las definiciones de tipos TypeScript correspondientes al esquema completo de la base de datos (tablas `profiles`, `products`, `orders`, `coupons`, `cart_items`, `favorites`).
4. IF la variable de entorno `VITE_SUPABASE_URL` no está definida al iniciar la aplicación, THEN THE **Supabase_Client** SHALL lanzar un error descriptivo en consola indicando exactamente qué variable falta (`VITE_SUPABASE_URL`).
5. IF la variable de entorno `VITE_SUPABASE_ANON_KEY` no está definida al iniciar la aplicación, THEN THE **Supabase_Client** SHALL lanzar un error descriptivo en consola indicando exactamente qué variable falta (`VITE_SUPABASE_ANON_KEY`), de forma independiente al error de `VITE_SUPABASE_URL` y sin detener la verificación de la otra variable.
6. THE `.env.local` SHALL contener las entradas `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` con los valores reales del proyecto, y THE `.gitignore` SHALL incluir `.env.local` para evitar exponer credenciales.

---

### Requirement 2: Esquema de base de datos

**User Story:** Como administrador del sistema, quiero que el esquema de base de datos esté completamente definido en Supabase, para que todos los datos del negocio se almacenen de forma estructurada y relacional.

#### Acceptance Criteria

1. THE **Database** SHALL contener la tabla `profiles` con columnas: `id` (uuid, PK, FK → `auth.users.id`), `name` (text, not null), `role` (text, default `'customer'`, check en `('customer', 'admin')`), `avatar_url` (text, nullable), `created_at` (timestamptz, default `now()`).
2. THE **Database** SHALL contener la tabla `products` con columnas: `id` (uuid, PK, default `gen_random_uuid()`), `name` (text, not null), `category` (text, not null, check en `('Hombre','Mujer','Niños','Calzado','Accesorios')`), `price` (numeric, not null), `previous_price` (numeric, nullable), `rating` (numeric, default 5), `reviews_count` (integer, default 0), `image` (text, not null), `hover_image` (text, nullable), `description` (text, not null), `sizes` (jsonb, not null, default `'[]'`), `colors` (jsonb, not null, default `'[]'`), `tags` (jsonb, not null, default `'[]'`), `created_at` (timestamptz, default `now()`).
3. THE **Database** SHALL contener la tabla `orders` con columnas: `id` (text, PK), `user_id` (uuid, nullable, FK → `auth.users.id`), `customer_name` (text, not null), `customer_email` (text, not null), `customer_phone` (text, not null), `customer_address` (text, not null), `customer_city` (text, not null), `shipping_method` (text, not null, check en `('standard','express')`), `items` (jsonb, not null), `total` (numeric, not null), `status` (text, not null, default `'Pendiente'`, check en `('Pendiente','Preparando','Despachado','Entregado')`), `notifications_viewed` (boolean, default false), `created_at` (timestamptz, default `now()`).
4. THE **Database** SHALL contener la tabla `coupons` con columnas: `id` (uuid, PK, default `gen_random_uuid()`), `code` (text, not null, unique), `discount_percent` (integer, not null, check > 0 y ≤ 100), `description` (text, not null), `min_order_amount` (numeric, default 0), `active` (boolean, default true), `limit_count` (integer, nullable), `used_count` (integer, default 0), `created_at` (timestamptz, default `now()`).
5. THE **Database** SHALL contener la tabla `cart_items` con columnas: `id` (uuid, PK, default `gen_random_uuid()`), `user_id` (uuid, not null, FK → `auth.users.id`), `product_id` (uuid, not null, FK → `products.id`), `selected_size` (text, not null), `selected_color` (text, not null), `quantity` (integer, not null, check ≥ 1), `created_at` (timestamptz, default `now()`).
6. THE **Database** SHALL contener la tabla `favorites` con columnas: `id` (uuid, PK, default `gen_random_uuid()`), `user_id` (uuid, not null, FK → `auth.users.id`), `product_id` (uuid, not null, FK → `products.id`), `created_at` (timestamptz, default `now()`).
7. THE **Database** SHALL aplicar una restricción UNIQUE en `(user_id, product_id)` sobre la tabla `favorites` para evitar duplicados.
8. THE **Database** SHALL aplicar una restricción UNIQUE en `(user_id, product_id, selected_size, selected_color)` sobre la tabla `cart_items` para evitar líneas duplicadas en el carrito.
9. THE **Migration_Script** SHALL incluir un bloque de datos semilla con los productos actualmente definidos en `src/data.ts`, transformados al esquema de la tabla `products`.

---

### Requirement 3: Políticas de Row Level Security (RLS)

**User Story:** Como responsable de seguridad, quiero que las políticas RLS controlen el acceso a cada tabla según el rol del usuario, para que ningún dato sensible quede expuesto sin autorización.

#### Acceptance Criteria

1. THE **Database** SHALL tener RLS habilitado en todas las tablas: `profiles`, `products`, `orders`, `coupons`, `cart_items` y `favorites`.
2. WHEN un **Guest** o un **Customer** realiza una consulta SELECT sobre `products`, THE **Database** SHALL permitir la lectura sin restricción de autenticación.
3. WHEN un **Customer** intenta INSERT, UPDATE o DELETE sobre `products`, THE **Database** SHALL denegar la operación.
4. WHEN un **Admin** realiza INSERT, UPDATE o DELETE sobre `products`, THE **Database** SHALL permitir la operación, verificando `profiles.role = 'admin'` para el `auth.uid()` activo.
5. WHEN un **Customer** realiza una consulta SELECT sobre `orders`, THE **Database** SHALL retornar únicamente los pedidos donde `orders.user_id = auth.uid()`.
6. WHEN un **Admin** realiza una consulta SELECT sobre `orders`, THE **Database** SHALL retornar todos los pedidos existentes.
7. WHEN un usuario autenticado realiza INSERT sobre `orders`, THE **Database** SHALL permitir la operación únicamente si `orders.user_id = auth.uid()` (comparación directa) o si `orders.user_id` es null para pedidos de invitados.
8. WHEN un **Admin** realiza UPDATE sobre `orders`, THE **Database** SHALL permitir la operación para actualizar el campo `status`.
9. WHEN un usuario autenticado accede a `cart_items`, THE **Database** SHALL permitir SELECT, INSERT, UPDATE y DELETE únicamente sobre filas donde `cart_items.user_id = auth.uid()`.
10. WHEN un usuario autenticado accede a `favorites`, THE **Database** SHALL permitir SELECT, INSERT y DELETE únicamente sobre filas donde `favorites.user_id = auth.uid()`.
11. WHEN un **Customer** consulta su propio perfil en `profiles`, THE **Database** SHALL retornar únicamente la fila donde `profiles.id = auth.uid()`.
12. WHEN un **Admin** consulta `profiles`, THE **Database** SHALL retornar todos los perfiles.
13. WHEN un usuario autenticado realiza SELECT sobre `coupons`, THE **Database** SHALL permitir la lectura de todos los cupones activos.
14. WHEN un **Customer** intenta INSERT, UPDATE o DELETE sobre `coupons`, THE **Database** SHALL denegar la operación.
15. WHEN un **Admin** realiza INSERT, UPDATE o DELETE sobre `coupons`, THE **Database** SHALL permitir la operación.

---

### Requirement 4: Autenticación de usuarios

**User Story:** Como visitante de VÉRTICE, quiero poder registrarme e iniciar sesión con correo y contraseña, para que mi carrito, favoritos y pedidos queden asociados a mi cuenta de forma persistente.

#### Acceptance Criteria

1. WHEN un visitante envía el formulario de registro con nombre, correo válido y contraseña de mínimo 6 caracteres, THE **Auth_Service** SHALL crear una nueva cuenta de usuario en `auth.users` usando `supabase.auth.signUp()`.
2. WHEN el registro es exitoso, THE **Auth_Service** SHALL insertar automáticamente un registro en `profiles` con `id = auth.uid()`, `name` igual al nombre provisto y `role = 'customer'` mediante un trigger en base de datos o una llamada al servicio inmediatamente después del signup. IF la inserción del perfil falla mientras la cuenta en `auth.users` se creó correctamente, THEN THE **Auth_Service** SHALL mantener las credenciales del usuario sin perfil y permitirle completar la configuración del perfil en un paso posterior, sin revertir el registro.
3. IF un visitante intenta registrarse con un correo que ya existe en `auth.users`, THEN THE **Auth_Service** SHALL retornar un error y THE `AuthModal` SHALL mostrar el mensaje "Ya existe una cuenta con ese correo electrónico.".
4. WHEN un usuario registrado envía el formulario de login con correo y contraseña correctos, THE **Auth_Service** SHALL iniciar sesión usando `supabase.auth.signInWithPassword()` y retornar una sesión válida.
5. IF un usuario envía credenciales incorrectas en el login, THEN THE **Auth_Service** SHALL retornar un error y THE `AuthModal` SHALL mostrar el mensaje "Correo o contraseña incorrectos.".
6. WHEN un usuario hace clic en el botón de cerrar sesión, THE **Auth_Service** SHALL llamar a `supabase.auth.signOut()` y THE `App` SHALL limpiar el estado `currentUser`.
7. WHEN la aplicación carga o recarga la página, THE **Auth_Service** SHALL restaurar automáticamente la sesión activa usando `supabase.auth.getSession()` y THE `App` SHALL inicializar `currentUser` con los datos del perfil si existe sesión.
8. WHEN el token de sesión expira, THE **Auth_Service** SHALL refrescarlo automáticamente usando el mecanismo de refresh token de Supabase, sin requerir que el usuario vuelva a autenticarse.
9. THE **Auth_Service** SHALL suscribirse al evento `onAuthStateChange` de Supabase para mantener sincronizado el estado `currentUser` ante cualquier cambio de sesión.

---

### Requirement 5: Gestión del carrito de compras

**User Story:** Como comprador, quiero que mi carrito persista entre sesiones cuando estoy autenticado, para que no pierda los productos que seleccioné al cerrar el navegador.

#### Acceptance Criteria

1. WHILE un **Customer** tiene sesión activa, THE **Cart_Service** SHALL leer los ítems del carrito desde la tabla `cart_items` al iniciar la sesión, usando un JOIN con `products` para obtener los datos completos del producto.
2. WHEN un **Customer** agrega un producto al carrito, THE **Cart_Service** SHALL insertar una fila en `cart_items` o incrementar `quantity` si ya existe una fila con el mismo `(user_id, product_id, selected_size, selected_color)`.
3. WHEN un **Customer** actualiza la cantidad de un ítem del carrito, THE **Cart_Service** SHALL ejecutar un UPDATE sobre la fila correspondiente en `cart_items`.
4. WHEN un **Customer** elimina un ítem del carrito, THE **Cart_Service** SHALL ejecutar un DELETE sobre la fila correspondiente en `cart_items`.
5. WHILE un **Guest** navega la tienda, THE **Cart_Service** SHALL almacenar el carrito en `localStorage` con la clave `vertice_cart`, manteniendo el comportamiento actual.
6. WHEN un **Guest** inicia sesión, THE **Cart_Service** SHALL fusionar el carrito de `localStorage` con los ítems existentes en `cart_items` en la base de datos, incrementando cantidades para ítems duplicados.
7. WHEN un **Customer** finaliza una compra exitosa, THE **Cart_Service** SHALL eliminar todas las filas de `cart_items` asociadas a ese `user_id`.
8. IF una operación de escritura sobre `cart_items` falla, THEN THE **Cart_Service** SHALL mostrar un toast de error indicando "Error al actualizar el carrito. Intenta nuevamente." y mantener el estado local del carrito sin cambios.

---

### Requirement 6: Gestión de favoritos

**User Story:** Como comprador, quiero que mis productos favoritos se guarden en mi cuenta, para que estén disponibles desde cualquier dispositivo cuando inicio sesión.

#### Acceptance Criteria

1. WHILE un **Customer** tiene sesión activa, THE **Favorites_Service** SHALL leer los favoritos desde la tabla `favorites` al iniciar la sesión, usando un JOIN con `products` para obtener los datos completos del producto.
2. WHEN un **Customer** agrega un producto a favoritos, THE **Favorites_Service** SHALL insertar una fila en `favorites` con `(user_id, product_id)`.
3. WHEN un **Customer** elimina un producto de favoritos, THE **Favorites_Service** SHALL ejecutar un DELETE sobre la fila correspondiente en `favorites`.
4. WHILE un **Guest** navega la tienda, THE **Favorites_Service** SHALL almacenar los favoritos en `localStorage` con la clave `vertice_favorites`, manteniendo el comportamiento actual. WHILE un **Customer** autenticado navega la tienda, THE **Favorites_Service** SHALL usar la base de datos en lugar de `localStorage`, independientemente del comportamiento de navegación.
5. WHEN un **Guest** inicia sesión, THE **Favorites_Service** SHALL fusionar los favoritos de `localStorage` con los existentes en la tabla `favorites`, ignorando duplicados gracias a la restricción UNIQUE.
6. IF una operación de escritura sobre `favorites` falla, THEN THE **Favorites_Service** SHALL mostrar un toast de error indicando "Error al actualizar favoritos. Intenta nuevamente." y revertir el cambio en el estado local.

---

### Requirement 7: Gestión de pedidos

**User Story:** Como comprador, quiero que mis pedidos queden registrados en la base de datos con todos sus detalles, para que el administrador pueda gestionarlos y yo pueda consultarlos en cualquier momento.

#### Acceptance Criteria

1. WHEN un usuario (autenticado o invitado) completa el proceso de checkout, THE **Order_Service** SHALL insertar un nuevo pedido en la tabla `orders` con todos los campos requeridos, incluyendo `items` como JSONB con la estructura `CartItem[]` existente.
2. WHEN un **Customer** consulta su historial de pedidos, THE **Order_Service** SHALL leer desde `orders` filtrando por `user_id = auth.uid()`, ordenados por `created_at` descendente.
3. WHEN un **Admin** consulta la lista de pedidos en el `AdminPanel`, THE **Order_Service** SHALL leer todos los pedidos de la tabla `orders` sin filtro de usuario, ordenados por `created_at` descendente.
4. WHEN un **Admin** actualiza el estado de un pedido en el `AdminPanel`, THE **Order_Service** SHALL ejecutar un UPDATE sobre el campo `status` de la fila correspondiente en `orders`.
5. WHEN un **Admin** elimina un pedido desde el `AdminPanel`, THE **Order_Service** SHALL ejecutar un DELETE sobre la fila correspondiente en `orders`.
6. WHEN el campo `notifications_viewed` de un pedido es actualizado, THE **Order_Service** SHALL ejecutar un UPDATE sobre ese campo en la base de datos.
7. IF la inserción de un pedido falla en la base de datos, THEN THE **Order_Service** SHALL mostrar un toast de error al usuario indicando "Error al procesar el pedido. Por favor intenta nuevamente." y no limpiar el carrito. THE **Order_Service** SHALL aplicar este manejo de error únicamente cuando la operación de inserción en la base de datos haya sido intentada y haya fallado.
8. THE **Order_Service** SHALL asignar el campo `user_id` del pedido con `auth.uid()` cuando el usuario está autenticado, y con `null` cuando es un invitado.

---

### Requirement 8: Gestión de productos (Admin)

**User Story:** Como administrador, quiero poder crear, actualizar y eliminar productos directamente en la base de datos, para que el catálogo se mantenga sincronizado para todos los usuarios en tiempo real.

#### Acceptance Criteria

1. WHEN la aplicación inicia, THE **Product_Service** SHALL cargar el catálogo de productos desde la tabla `products` de Supabase, ordenados por `created_at` descendente.
2. WHEN un **Admin** crea un producto nuevo desde el `AdminPanel`, THE **Product_Service** SHALL insertar la fila correspondiente en `products` y reflejar el nuevo producto en el catálogo sin recargar la página.
3. WHEN un **Admin** actualiza el precio de un producto desde el `AdminPanel`, THE **Product_Service** SHALL ejecutar un UPDATE sobre el campo `price` de la fila correspondiente en `products`.
4. WHEN un **Admin** elimina un producto desde el `AdminPanel`, THE **Product_Service** SHALL ejecutar un DELETE sobre la fila correspondiente en `products` y removerlo del estado local de `products`.
5. IF una operación de escritura sobre `products` falla por permisos (Customer o Guest), THEN THE **Product_Service** SHALL retornar un error de autorización sin modificar el estado local.
6. IF una operación de escritura sobre `products` falla por error de red o de base de datos, THEN THE **Product_Service** SHALL mostrar un toast de error al administrador con el mensaje de fallo y revertir el cambio en el estado local. Este manejo de error aplica exclusivamente para fallos de red o de base de datos, no para otros escenarios no cubiertos por este requisito.
7. WHILE los productos se cargan desde Supabase al iniciar la aplicación, THE `App` SHALL mostrar el estado de carga existente sin cambios en la UI.

---

### Requirement 9: Gestión de cupones (Admin)

**User Story:** Como administrador, quiero gestionar los cupones de descuento desde la base de datos, para que los cambios sean inmediatos y no dependan del navegador del usuario.

#### Acceptance Criteria

1. WHEN el `AdminPanel` carga la pestaña de cupones, THE **Coupon_Service** SHALL leer todos los cupones desde la tabla `coupons`, ordenados por `created_at` descendente.
2. WHEN un usuario autenticado aplica un código de cupón en el carrito, THE **Coupon_Service** SHALL consultar la tabla `coupons` filtrando por `code` (case-insensitive), `active = true` y `min_order_amount ≤ subtotal_actual`, y SHALL establecer un indicador de éxito (`true`) si se encuentran registros que cumplan todas las condiciones, o (`false`) si no se encuentran.
3. IF el código de cupón no existe, está inactivo, o el subtotal no alcanza el mínimo, THEN THE **Coupon_Service** SHALL establecer el resultado de la operación como fallido, retornar un error descriptivo y THE `CartDrawer` mostrará el mensaje de error al usuario.
4. WHEN un **Admin** crea un cupón desde el `AdminPanel`, THE **Coupon_Service** SHALL insertar la fila correspondiente en `coupons`.
5. WHEN un **Admin** activa o desactiva un cupón desde el `AdminPanel`, THE **Coupon_Service** SHALL ejecutar un UPDATE sobre el campo `active` de la fila correspondiente.
6. WHEN un **Admin** elimina un cupón desde el `AdminPanel`, THE **Coupon_Service** SHALL ejecutar un DELETE sobre la fila correspondiente en `coupons`.
7. WHEN un cupón es aplicado exitosamente en un pedido completado, THE **Coupon_Service** SHALL incrementar `used_count` en 1 para ese cupón mediante un UPDATE.
8. IF el `used_count` de un cupón alcanza su `limit_count`, THEN THE **Coupon_Service** SHALL retornar un error indicando "Este cupón ha alcanzado su límite de usos." al intentar aplicarlo.

---

### Requirement 10: Protección del panel de administrador

**User Story:** Como propietario de la tienda, quiero que el panel de administración solo sea accesible para usuarios con rol 'admin', para que ningún cliente pueda ver ni modificar datos sensibles del negocio.

#### Acceptance Criteria

1. WHEN un usuario navega a la ruta `/admin` o `/dashboard`, THE **Admin_Guard** SHALL verificar que `currentUser` no sea null y que `currentUser.role === 'admin'`.
2. IF el usuario no está autenticado al intentar acceder al panel de administración, THEN THE **Admin_Guard** SHALL renderizar un mensaje de acceso denegado en lugar del `AdminPanel`, con el texto "Acceso restringido. Debes iniciar sesión con una cuenta de administrador.".
3. IF el usuario está autenticado pero su `profiles.role` es `'customer'`, THEN THE **Admin_Guard** SHALL renderizar un mensaje de acceso denegado con el texto "No tienes permisos de administrador para acceder a este panel." en lugar del `AdminPanel`.
4. WHEN un **Admin** accede al panel, THE **Admin_Guard** SHALL verificar el rol leyendo `profiles.role` desde la base de datos para la sesión activa, no únicamente desde el estado local.
5. WHEN el rol del usuario cambia en la base de datos (por ejemplo, un administrador revoca permisos), THE **Admin_Guard** SHALL denegar el acceso automáticamente cuando detecte cualquier cambio de rol, requiriendo re-verificación antes de restaurar el acceso.
6. THE `AdminPanel` SHALL recibir únicamente información de usuario verificada desde la sesión de Supabase, no desde `localStorage`.

---

### Requirement 11: Instalación y estructura de archivos

**User Story:** Como desarrollador, quiero que la integración con Supabase esté organizada en archivos dedicados y sea fácilmente mantenible, para que el equipo pueda extenderla sin romper la UI existente.

#### Acceptance Criteria

1. THE proyecto SHALL instalar la dependencia `@supabase/supabase-js` con una versión exacta o compatible.
2. THE archivo `src/lib/supabase.ts` SHALL exportar el **Supabase_Client** singleton configurado con las variables de entorno.
3. THE archivo `src/lib/database.types.ts` SHALL exportar las interfaces `Database`, `Tables` y helpers de tipo para cada tabla del esquema.
4. THE archivo `src/services/authService.ts` SHALL encapsular todas las operaciones del **Auth_Service**: `signUp`, `signIn`, `signOut`, `getSession`, `onAuthStateChange`.
5. THE archivo `src/services/cartService.ts` SHALL encapsular todas las operaciones del **Cart_Service**: `loadCart`, `addItem`, `updateItem`, `removeItem`, `clearCart`, `mergeGuestCart`.
6. THE archivo `src/services/favoritesService.ts` SHALL encapsular todas las operaciones del **Favorites_Service**: `loadFavorites`, `addFavorite`, `removeFavorite`, `mergeGuestFavorites`.
7. THE archivo `src/services/orderService.ts` SHALL encapsular todas las operaciones del **Order_Service**: `createOrder`, `getUserOrders`, `getAllOrders`, `updateOrderStatus`, `deleteOrder`, `markNotificationsViewed`.
8. THE archivo `src/services/productService.ts` SHALL encapsular todas las operaciones del **Product_Service**: `getProducts`, `createProduct`, `updateProduct`, `deleteProduct`.
9. THE archivo `src/services/couponService.ts` SHALL encapsular todas las operaciones del **Coupon_Service**: `getCoupons`, `validateCoupon`, `createCoupon`, `updateCoupon`, `deleteCoupon`, `incrementUsedCount`.
10. THE archivo `supabase/migrations/001_initial_schema.sql` SHALL contener el script SQL completo para crear todas las tablas, restricciones, políticas RLS y datos semilla.
11. THE `App.tsx` SHALL reemplazar todos los `useEffect` que persisten datos en `localStorage` (carrito, favoritos, productos, pedidos) por llamadas a los servicios correspondientes, sin modificar los props ni la interfaz de los componentes hijos.

---

### Requirement 12: Sincronización en tiempo real (Admin)

**User Story:** Como administrador, quiero que los nuevos pedidos aparezcan en el panel sin necesidad de recargar la página, para poder gestionar el negocio en tiempo real.

#### Acceptance Criteria

1. WHEN un nuevo pedido es insertado en la tabla `orders`, THE **Order_Service** SHALL recibir el evento en tiempo real via `supabase.channel()` y THE `AdminPanel` SHALL reflejar el nuevo pedido en la lista sin recargar la página.
2. WHEN el estado de un pedido cambia en la base de datos (por otro administrador u otro dispositivo), THE **Order_Service** SHALL recibir el UPDATE en tiempo real y THE `AdminPanel` SHALL actualizar la fila correspondiente.
3. WHEN un nuevo pedido llega en tiempo real, THE `App` SHALL disparar la notificación de escritorio y el chime de alerta existentes, tal como sucede actualmente con los pedidos simulados.
4. WHEN el **Admin_Guard** detecta que el usuario no tiene sesión activa, THE **Order_Service** SHALL cancelar las suscripciones en tiempo real activas para evitar fugas de memoria.
