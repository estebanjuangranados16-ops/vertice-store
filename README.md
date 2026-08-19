# VÉRTICE — Tienda de Ropa Premium

E-commerce de moda con experiencia de compra fluida, panel de administración y pagos integrados.

## Stack

- **Frontend:** React 19 + TypeScript + Vite
- **Estilos:** Tailwind CSS v4
- **Backend/DB:** Supabase (Auth, PostgreSQL, Storage)
- **Pagos:** Wompi
- **Deploy:** Vercel

## Características

- Catálogo con filtros, búsqueda y vista rápida de productos
- Carrito persistente y lista de favoritos
- Autenticación de usuarios (registro, login, recuperación de contraseña)
- Checkout con simulador de pagos (Wompi)
- Panel de administración con gestión de productos, órdenes y cupones
- Seguimiento de pedidos en tiempo real
- Generación de facturas en PDF
- Diseño responsive con animaciones (Motion)
- Notificaciones de escritorio para administradores

## Instalación local

```bash
npm install
```

Crea un archivo `.env` basado en `.env.example` y completa las variables:

```env
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

```bash
npm run dev
```

## Scripts

| Comando | Descripción |
|---|---|
| `npm run dev` | Servidor de desarrollo |
| `npm run build` | Build de producción |
| `npm run preview` | Preview del build |
| `npm run lint` | Verificación de tipos TypeScript |

## Base de datos

Las migraciones de Supabase están en `/supabase/migrations`. Para aplicarlas, usa la CLI de Supabase:

```bash
supabase db push
```
