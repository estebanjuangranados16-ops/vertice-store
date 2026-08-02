import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '../lib/supabase';
import { Product, Order, Review } from '../types';
import { products as initialProducts, reviews as initialReviews } from '../data';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface Coupon {
  id?: string;
  code: string;
  discountPercent: number;
  description: string;
  minOrderAmount: number;
  active: boolean;
  limit?: number;
  usedCount: number;
}

export interface CompanyConfig {
  address: string;
  whatsapp: string;
  terms: string;
  mapsUrl: string;
}

const DEFAULT_COMPANY: CompanyConfig = {
  address: 'Calle 85 # 11-53, Bogotá, Colombia',
  whatsapp: '+57 300 123 4567',
  terms: 'VÉRTICE S.A.S. Nit: 901.432.781-5. Todos los envíos nacionales se realizan bajo verificación de pago y cobertura de Servientrega o Coordinadora. Cambios autorizados hasta 30 días después de la compra presentando factura digital.',
  mapsUrl: 'https://maps.google.com/?q=Calle+85+%23+11-53%2C+Bogot%C3%A1%2C+Colombia',
};

const DEFAULT_COUPONS: Coupon[] = [
  { code: 'VERTICE10', discountPercent: 10, description: 'Cupón general de temporada', minOrderAmount: 0, active: true, usedCount: 14, limit: 100 },
  { code: 'WELCOME15', discountPercent: 15, description: 'Cupón de bienvenida para nuevos clientes', minOrderAmount: 120000, active: true, usedCount: 42, limit: 200 },
  { code: 'FREEFLY', discountPercent: 20, description: 'Cupón exclusivo Hypebeast', minOrderAmount: 300000, active: true, usedCount: 8, limit: 50 },
];

// ─── Hook ─────────────────────────────────────────────────────────────────────

export function useSupabaseData(onNewOrder?: (order: Order) => void, userId?: string | null) {
  const [products, setProductsState] = useState<Product[]>(initialProducts);
  const [orders, setOrdersState] = useState<Order[]>([]);
  const [coupons, setCouponsState] = useState<Coupon[]>(DEFAULT_COUPONS);
  const [companyConfig, setCompanyConfigState] = useState<CompanyConfig>(DEFAULT_COMPANY);
  const [reviews, setReviewsState] = useState<Review[]>(initialReviews);
  const [loading, setLoading] = useState(true);

  // ── Carga inicial ──────────────────────────────────────────────────────────

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [productsRes, ordersRes, couponsRes, configRes, reviewsRes] = await Promise.all([
        supabase.from('products').select('*').order('created_at', { ascending: false }),
        supabase.from('orders').select('*').order('created_at', { ascending: false }),
        supabase.from('coupons').select('*').order('created_at', { ascending: true }),
        supabase.from('company_config').select('*').eq('id', 1).single(),
        supabase.from('reviews').select('*').order('created_at', { ascending: false }),
      ]);

      if (productsRes.data && productsRes.data.length > 0) {
        setProductsState(mapProducts(productsRes.data));
      }
      if (ordersRes.data) {
        setOrdersState(mapOrders(ordersRes.data));
      }
      if (couponsRes.data && couponsRes.data.length > 0) {
        setCouponsState(mapCoupons(couponsRes.data));
      } else {
        await seedDefaultCoupons();
      }
      if (configRes.data) {
        setCompanyConfigState(mapConfig(configRes.data));
      }
      // Si hay reseñas en Supabase las usamos; si no, mantenemos las de data.ts como seed visual
      if (reviewsRes.data && reviewsRes.data.length > 0) {
        setReviewsState(reviewsRes.data.map(mapReview));
      }
    } catch (err) {
      console.warn('useSupabaseData: error cargando datos, usando fallback', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadAll(); }, [loadAll]);

  // ── Realtime — canal estable con ref para evitar re-suscripciones ──────────
  // La ref siempre apunta al callback más reciente sin que el canal
  // se destruya y recree en cada render (fix notificaciones en tiempo real).
  const onNewOrderRef = useRef(onNewOrder);
  useEffect(() => { onNewOrderRef.current = onNewOrder; }, [onNewOrder]);

  useEffect(() => {
    const channel = supabase
      .channel('orders-realtime')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'orders' },
        (payload) => {
          const newOrder = mapOrder(payload.new);
          setOrdersState((prev) => {
            if (prev.find((o) => o.id === newOrder.id)) return prev;
            return [newOrder, ...prev];
          });
          onNewOrderRef.current?.(newOrder);
        }
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'orders' },
        (payload) => {
          const updated = mapOrder(payload.new);
          setOrdersState((prev) =>
            prev.map((o) => (o.id === updated.id ? { ...o, status: updated.status } : o))
          );
        }
      )
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, []); // sin dependencias: el canal se crea una sola vez

  // ── PRODUCTS ──────────────────────────────────────────────────────────────

  const setProducts = useCallback(
    async (updater: Product[] | ((prev: Product[]) => Product[])) => {
      setProductsState((prev) => {
        const next = typeof updater === 'function' ? updater(prev) : updater;
        return next;
      });
    },
    []
  );

  const addProduct = useCallback(async (product: Omit<Product, 'id'>) => {
    const { data, error } = await supabase.from('products').insert({
      name: product.name,
      category: product.category,
      price: product.price,
      previous_price: product.previousPrice ?? null,
      rating: product.rating ?? 5,
      reviews_count: product.reviewsCount ?? 0,
      image: product.image,
      hover_image: product.hoverImage ?? null,
      images: product.images ?? [],
      description: product.description,
      sizes: product.sizes,
      colors: product.colors,
      tags: product.tags ?? [],
    }).select().single();

    if (error) throw new Error(error.message);
    const mapped = mapProduct(data);
    setProductsState((prev) => [mapped, ...prev]);
    return mapped;
  }, []);

  const updateProductPrice = useCallback(async (productId: string, price: number) => {
    const { error } = await supabase.from('products').update({ price }).eq('id', productId);
    if (error) throw new Error(error.message);
    setProductsState((prev) => prev.map((p) => (p.id === productId ? { ...p, price } : p)));
  }, []);

  const updateProduct = useCallback(async (productId: string, fields: Partial<Omit<Product, 'id'>>) => {
    const dbFields: Record<string, unknown> = {};
    if (fields.name !== undefined) dbFields.name = fields.name;
    if (fields.category !== undefined) dbFields.category = fields.category;
    if (fields.price !== undefined) dbFields.price = fields.price;
    if (fields.previousPrice !== undefined) dbFields.previous_price = fields.previousPrice ?? null;
    if (fields.description !== undefined) dbFields.description = fields.description;
    if (fields.image !== undefined) dbFields.image = fields.image;
    if (fields.hoverImage !== undefined) dbFields.hover_image = fields.hoverImage ?? null;
    if (fields.images !== undefined) dbFields.images = fields.images ?? [];
    if (fields.sizes !== undefined) dbFields.sizes = fields.sizes;
    if (fields.colors !== undefined) dbFields.colors = fields.colors;
    if (fields.tags !== undefined) dbFields.tags = fields.tags;
    const { error } = await supabase.from('products').update(dbFields).eq('id', productId);
    if (error) throw new Error(error.message);
    setProductsState((prev) => prev.map((p) => (p.id === productId ? { ...p, ...fields } : p)));
  }, []);

  const deleteProduct = useCallback(async (productId: string) => {
    const { error } = await supabase.from('products').delete().eq('id', productId);
    if (error) throw new Error(error.message);
    setProductsState((prev) => prev.filter((p) => p.id !== productId));
  }, []);

  // ── ORDERS ────────────────────────────────────────────────────────────────

  const setOrders = useCallback(
    (updater: Order[] | ((prev: Order[]) => Order[])) => {
      setOrdersState(typeof updater === 'function' ? updater : () => updater);
    },
    []
  );

  const insertOrder = useCallback(async (order: Order) => {
    const { error } = await supabase.from('orders').insert({
      id: order.id,
      user_id: userId ?? null,
      customer_name: order.customerName,
      customer_email: order.customerEmail,
      customer_phone: order.customerPhone,
      customer_address: order.customerAddress,
      customer_city: order.customerCity,
      shipping_method: order.shippingMethod,
      items: order.items as unknown as Record<string, unknown>[],
      total: order.total,
      status: order.status,
      coupon_code: order.couponCode ?? null,
      discount_percent: order.discountPercent ?? 0,
      created_at: order.createdAt,
    });
    if (error) console.warn('insertOrder error:', error.message);
    setOrdersState((prev) => [order, ...prev]);
  }, [userId]);

  const updateOrderStatus = useCallback(async (orderId: string, status: Order['status']) => {
    const { error } = await supabase.from('orders').update({ status }).eq('id', orderId);
    if (error) console.warn('updateOrderStatus error:', error.message);
    setOrdersState((prev) => prev.map((o) => (o.id === orderId ? { ...o, status } : o)));
  }, []);

  const deleteOrder = useCallback(async (orderId: string) => {
    const { error } = await supabase.from('orders').delete().eq('id', orderId);
    if (error) console.warn('deleteOrder error:', error.message);
    setOrdersState((prev) => prev.filter((o) => o.id !== orderId));
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setOrdersState((prev) => prev.map((o) => ({ ...o, notificationsViewed: true })));
  }, []);

  // ── COUPONS ───────────────────────────────────────────────────────────────

  const setCoupons = useCallback(
    (updater: Coupon[] | ((prev: Coupon[]) => Coupon[])) => {
      setCouponsState(typeof updater === 'function' ? updater : () => updater);
    },
    []
  );

  const addCoupon = useCallback(async (coupon: Omit<Coupon, 'id' | 'usedCount'>) => {
    const { data, error } = await supabase.from('coupons').insert({
      code: coupon.code.toUpperCase(),
      discount_percent: coupon.discountPercent,
      description: coupon.description,
      min_order_amount: coupon.minOrderAmount,
      active: coupon.active,
      usage_limit: coupon.limit ?? null,
    }).select().single();
    if (error) throw new Error(error.message);
    const mapped = mapCoupon(data);
    setCouponsState((prev) => [...prev, mapped]);
    return mapped;
  }, []);

  const toggleCoupon = useCallback(async (couponCode: string, active: boolean) => {
    const { error } = await supabase.from('coupons').update({ active }).eq('code', couponCode);
    if (error) console.warn('toggleCoupon error:', error.message);
    setCouponsState((prev) => prev.map((c) => (c.code === couponCode ? { ...c, active } : c)));
  }, []);

  const deleteCoupon = useCallback(async (couponCode: string) => {
    const { error } = await supabase.from('coupons').delete().eq('code', couponCode);
    if (error) console.warn('deleteCoupon error:', error.message);
    setCouponsState((prev) => prev.filter((c) => c.code !== couponCode));
  }, []);

  const incrementCouponUsage = useCallback(async (couponCode: string) => {
    if (!couponCode) return;
    // Incrementa used_count en Supabase con un UPDATE atómico
    const { error } = await supabase.rpc('increment_coupon_usage', { p_code: couponCode });
    if (error) {
      // Fallback: leer el valor actual y sumar 1
      const { data } = await supabase.from('coupons').select('used_count').eq('code', couponCode).single();
      if (data) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        await (supabase.from('coupons') as any).update({ used_count: (data as any).used_count + 1 }).eq('code', couponCode);
      }
    }
    setCouponsState((prev) =>
      prev.map((c) => c.code === couponCode ? { ...c, usedCount: c.usedCount + 1 } : c)
    );
  }, []);

  // ── REVIEWS ───────────────────────────────────────────────────────────────

  const insertReview = useCallback(async (review: Omit<Review, 'id'>) => {
    const { data, error } = await supabase.from('reviews').insert({
      author: review.author,
      comment: review.comment,
      rating: review.rating,
      avatar: review.avatar,
      role: review.role,
      date: review.date,
    }).select().single();

    if (error) {
      console.warn('insertReview error:', error.message);
      // Fallback: añadir solo en estado local con id temporal
      const localReview: Review = { ...review, id: `local-${Date.now()}` };
      setReviewsState((prev) => [localReview, ...prev]);
      return localReview;
    }
    const mapped = mapReview(data);
    setReviewsState((prev) => [mapped, ...prev]);
    return mapped;
  }, []);

  const deleteReview = useCallback(async (reviewId: string) => {
    const { error } = await supabase.from('reviews').delete().eq('id', reviewId);
    if (error) console.warn('deleteReview error:', error.message);
    setReviewsState((prev) => prev.filter((r) => r.id !== reviewId));
  }, []);

  // ── COMPANY CONFIG ────────────────────────────────────────────────────────

  const updateCompanyConfig = useCallback(async (config: CompanyConfig) => {
    const { error } = await supabase.from('company_config').update({
      address: config.address,
      whatsapp: config.whatsapp,
      terms: config.terms,
      maps_url: config.mapsUrl,
    }).eq('id', 1);
    if (error) console.warn('updateCompanyConfig error:', error.message);
    setCompanyConfigState(config);
  }, []);

  // ── Helpers internos ──────────────────────────────────────────────────────

  const seedDefaultCoupons = async () => {
    const rows = DEFAULT_COUPONS.map((c) => ({
      code: c.code,
      discount_percent: c.discountPercent,
      description: c.description,
      min_order_amount: c.minOrderAmount,
      active: c.active,
      usage_limit: c.limit ?? null,
      used_count: c.usedCount,
    }));
    const { data } = await supabase.from('coupons').insert(rows).select();
    if (data) setCouponsState(mapCoupons(data));
  };

  return {
    products, orders, coupons, companyConfig, reviews, loading,
    setProducts, setOrders, setCoupons,
    addProduct, updateProductPrice, updateProduct, deleteProduct,
    insertOrder, updateOrderStatus, deleteOrder, markAllNotificationsRead,
    addCoupon, toggleCoupon, deleteCoupon, incrementCouponUsage,
    insertReview, deleteReview,
    updateCompanyConfig,
    reload: loadAll,
  };
}

// ─── Mappers DB → App types ───────────────────────────────────────────────────

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapProduct(row: any): Product {
  return {
    id: row.id,
    name: row.name,
    category: row.category,
    price: row.price,
    previousPrice: row.previous_price ?? undefined,
    rating: Number(row.rating),
    reviewsCount: row.reviews_count,
    image: row.image,
    hoverImage: row.hover_image ?? undefined,
    images: row.images ?? [],
    description: row.description,
    sizes: row.sizes ?? [],
    colors: row.colors ?? [],
    tags: row.tags ?? [],
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapProducts(rows: any[]): Product[] { return rows.map(mapProduct); }

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapOrder(row: any): Order {
  return {
    id: row.id,
    customerName: row.customer_name,
    customerEmail: row.customer_email,
    customerPhone: row.customer_phone,
    customerAddress: row.customer_address,
    customerCity: row.customer_city,
    shippingMethod: row.shipping_method,
    items: row.items ?? [],
    total: row.total,
    couponCode: row.coupon_code ?? undefined,
    discountPercent: row.discount_percent ?? 0,
    status: row.status,
    createdAt: row.created_at,
    notificationsViewed: false,
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapOrders(rows: any[]): Order[] { return rows.map(mapOrder); }

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapCoupon(row: any): Coupon {
  return {
    id: row.id,
    code: row.code,
    discountPercent: row.discount_percent,
    description: row.description ?? '',
    minOrderAmount: row.min_order_amount ?? 0,
    active: row.active,
    limit: row.usage_limit ?? undefined,
    usedCount: row.used_count ?? 0,
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapCoupons(rows: any[]): Coupon[] { return rows.map(mapCoupon); }

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapConfig(row: any): CompanyConfig {
  return {
    address: row.address,
    whatsapp: row.whatsapp,
    terms: row.terms,
    mapsUrl: row.maps_url,
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapReview(row: any): Review {
  return {
    id: row.id,
    author: row.author,
    comment: row.comment,
    rating: row.rating,
    avatar: row.avatar ?? '',
    role: row.role ?? 'Cliente de VÉRTICE',
    date: row.date ?? 'Hoy mismo',
  };
}
