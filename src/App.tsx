import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Product, CartItem, Review, Order, User as UserType } from './types';
import { products as initialProducts } from './data';
import { useAuth } from './hooks/useAuth';
import { useSupabaseData } from './hooks/useSupabaseData';
import { useCartPersistence } from './hooks/useCartPersistence';
import { formatCurrency, playSuccessChime, playAlertChime } from './utils';
import { useMetaTags } from './hooks/useMetaTags';
import { supabase } from './lib/supabase';
import ProductCard from './components/ProductCard';
import CartDrawer from './components/CartDrawer';
import FavoritesDrawer from './components/FavoritesDrawer';
import QuickViewModal from './components/QuickViewModal';
import CheckoutSimulator from './components/CheckoutSimulator';
import FloatingChat from './components/FloatingChat';
const AdminPanel = React.lazy(() => import('./components/AdminPanel'));
import OrderTrackingModal from './components/OrderTrackingModal';
import ConfettiEffect from './components/ConfettiEffect';
import AdminDesktopNotification, { type AdminNotification } from './components/AdminDesktopNotification';
import MegaMenu from './components/MegaMenu';
import MobileMenuDrawer from './components/MobileMenuDrawer';
import AuthModal from './components/AuthModal';
import AdminLoginModal from './components/AdminLoginModal';
import FilterSidebar, { FilterState, defaultFilters, applyFilters } from './components/FilterSidebar';
import ProductDetailPage from './components/ProductDetailPage';
import OrderConfirmationPage from './components/OrderConfirmationPage';
import BackToTop from './components/BackToTop';
import UserDropdown from './components/UserDropdown';
import LocationMap from './components/LocationMap';
import ResetPasswordPage from './components/ResetPasswordPage';


import {
  ShoppingBag,
  Heart,
  Search,
  User as UserIcon,
  Clock,
  ArrowRight,
  TrendingUp,
  Truck,
  Instagram,
  Facebook,
  Twitter,
  Mail,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  Sun,
  Moon,
  MessageSquare,
  Star,
  CheckCircle,
  Play,
  ArrowUpRight,
  Menu,
  X,
  SlidersHorizontal,
  Settings,
  Filter,
  LogOut,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

// Reusable navbar icon button with custom tooltip
function NavIconButton({
  children,
  onClick,
  tooltip,
  isDarkMode,
  active = false,
  highlight = false,
  id,
  className = '',
}: {
  children: React.ReactNode;
  onClick: () => void;
  tooltip: string;
  isDarkMode: boolean;
  active?: boolean;
  highlight?: boolean;
  id?: string;
  className?: string;
}) {
  const [show, setShow] = useState(false);
  return (
    <div className={`relative inline-flex ${className}`} onMouseEnter={() => setShow(true)} onMouseLeave={() => setShow(false)}>
      <button
        onClick={onClick}
        id={id}
        className={`relative p-2 cursor-pointer transition-all duration-150 ${
          active
            ? 'bg-orange-electric text-white'
            : highlight
              ? isDarkMode
                ? 'text-white hover:bg-neutral-800 hover:text-orange-electric'
                : 'text-neutral-900 hover:bg-neutral-100 hover:text-orange-electric'
              : isDarkMode
                ? 'text-neutral-400 hover:bg-neutral-800 hover:text-white'
                : 'text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900'
        }`}
      >
        {children}
      </button>
      <AnimatePresence>
        {show && (
          <motion.div
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 4 }}
            transition={{ duration: 0.12 }}
            className="absolute top-full left-1/2 -translate-x-1/2 mt-2 px-2 py-1 text-[10px] font-mono font-bold uppercase tracking-wider whitespace-nowrap pointer-events-none z-50 bg-neutral-900 text-white"
          >
            {tooltip}
            <div className="absolute -top-1 left-1/2 -translate-x-1/2 w-2 h-2 bg-neutral-900 rotate-45" />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function App() {
  // ── Ref para notificación realtime — se asigna después de declarar el estado ──
  const notifyAdminRef = useRef<null | ((order: Order) => void)>(null);

  // ── Auth state — Supabase Auth ─────────────────────────────────────────────
  // Debe declararse ANTES de useSupabaseData para poder pasar el userId.
  const { currentUser, setCurrentUser, loadingAuth, logout, isPasswordRecovery } = useAuth();
  const [isAdminOpen, setIsAdminOpen] = useState(false);
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [isAdminLoginOpen, setIsAdminLoginOpen] = useState(false);

  // ── Supabase data — productos, órdenes, cupones, config ─────────────────────
  // El callback onNewOrder dispara la notificación de escritorio al admin
  // cuando llega una orden nueva por Realtime (otro dispositivo/pestaña).
  const handleNewOrderRealtime = useCallback((order: Order) => {
    notifyAdminRef.current?.(order);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // dependencia vacía intencional: la ref siempre apunta al handler más reciente

  const {
    products, setProducts,
    orders, setOrders, insertOrder, updateOrderStatus, deleteOrder, markAllNotificationsRead,
    coupons, setCoupons,
    companyConfig, updateCompanyConfig,
    addProduct, updateProductPrice, updateProduct, deleteProduct,
    addCoupon, toggleCoupon, deleteCoupon, incrementCouponUsage,
    reviews, insertReview,
  } = useSupabaseData(handleNewOrderRealtime, currentUser?.id ?? null);

  // Cuando Supabase resuelve el link de recovery desde el email, redirigir
  // automáticamente a la página de reset aunque la URL inicial sea "/".
  useEffect(() => {
    if (isPasswordRecovery) {
      setCurrentPath('/reset-password');
      window.history.replaceState({}, '', '/reset-password');
    }
  }, [isPasswordRecovery]);

  // Cart y favoritos — localStorage como fuente inicial, Supabase como sync remoto
  const [cart, setCart] = useState<CartItem[]>(() => {
    const saved = localStorage.getItem('vertice_cart');
    return saved ? JSON.parse(saved) : [];
  });
  const [favorites, setFavorites] = useState<Product[]>(() => {
    const saved = localStorage.getItem('vertice_favorites');
    return saved ? JSON.parse(saved) : [];
  });

  // Sincroniza el carrito con Supabase cuando el usuario está autenticado
  useCartPersistence(currentUser, cart, setCart);

  const handleLogout = async () => {
    await logout();
    showToast('Sesión cerrada correctamente.', 'info');
  };

  // ── Product detail page state ───────────────────────────────────────────────
  const [detailProduct, setDetailProduct] = useState<Product | null>(null);

  // ── Order confirmation page state ───────────────────────────────────────────
  const [confirmationOrder, setConfirmationOrder] = useState<Order | null>(null);

  // ── Filter sidebar state ────────────────────────────────────────────────────
  const [isFilterSidebarOpen, setIsFilterSidebarOpen] = useState(false);
  const [sidebarFilters, setSidebarFilters] = useState<FilterState>(() => defaultFilters(initialProducts));

  // Routing State: supporting both pathname and hash fallbacks for iframe compatibility
  const [currentPath, setCurrentPath] = useState(() => {
    const path = window.location.pathname;
    const hash = window.location.hash;
    if (hash === '#/admin' || hash === '#/dashboard' || hash === '#admin' || hash === '#dashboard' || path === '/admin' || path === '/dashboard') {
      return '/admin';
    }
    // Detectar ruta de reset de contraseña (desde email de Supabase)
    // El link de Supabase llega como /#/reset-password o /reset-password con
    // el token de sesión en los parámetros de búsqueda o fragmento de hash.
    if (path === '/reset-password' || hash.startsWith('#/reset-password') || hash.startsWith('#reset-password')) {
      return '/reset-password';
    }
    return path;
  });

  useEffect(() => {
    const handlePopState = () => {
      const path = window.location.pathname;
      const hash = window.location.hash;
      if (hash === '#/admin' || hash === '#/dashboard' || hash === '#admin' || hash === '#dashboard' || path === '/admin' || path === '/dashboard') {
        setCurrentPath('/admin');
      } else if (path === '/reset-password' || hash.startsWith('#/reset-password') || hash.startsWith('#reset-password')) {
        setCurrentPath('/reset-password');
      } else if (path.startsWith('/product/')) {
        const productId = path.replace('/product/', '');
        const found = products.find((p) => p.id === productId);
        if (found) setDetailProduct(found);
        setCurrentPath(path);
      } else {
        setDetailProduct(null);
        setConfirmationOrder(null);
        setCurrentPath(path);
      }
    };
    window.addEventListener('popstate', handlePopState);
    window.addEventListener('hashchange', handlePopState);
    return () => {
      window.removeEventListener('popstate', handlePopState);
      window.removeEventListener('hashchange', handlePopState);
    };
  }, [products]);

  const navigate = (to: string) => {
    window.history.pushState({}, '', to);
    if (to === '/admin' || to === '/dashboard') {
      window.location.hash = '/admin';
    } else if (to.startsWith('/product/')) {
      // product detail — no hash change needed
      setCurrentPath(to);
      return;
    } else {
      window.history.pushState({}, '', '/');
      window.location.hash = '';
    }
    setCurrentPath(to);
  };

  const openProductDetail = (product: Product) => {
    setDetailProduct(product);
    window.history.pushState({}, '', `/product/${product.id}`);
    setCurrentPath(`/product/${product.id}`);
  };

  const closeProductDetail = () => {
    setDetailProduct(null);
    window.history.pushState({}, '', '/');
    setCurrentPath('/');
  };

  // UI Visibility States
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [selectedNavCategory, setSelectedNavCategory] = useState<string>('Inicio');
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchVisible, setIsSearchVisible] = useState(false);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isFavoritesOpen, setIsFavoritesOpen] = useState(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isReviewModalOpen, setIsReviewModalOpen] = useState(false);
  const [isTrackingOpen, setIsTrackingOpen] = useState(false);
  const [trackingOrderId, setTrackingOrderId] = useState<string | undefined>(undefined);

  const openTracking = (orderId?: string) => {
    setTrackingOrderId(orderId);
    setIsTrackingOpen(true);
  };

  // checkout calculation parameters
  const [discountPercent, setDiscountPercent] = useState(0);
  const [appliedCoupon, setAppliedCoupon] = useState('');

  // Live reviews creation form
  const [newReviewAuthor, setNewReviewAuthor] = useState('');
  const [newReviewRating, setNewReviewRating] = useState(5);
  const [newReviewComment, setNewReviewComment] = useState('');
  const [newReviewRole, setNewReviewRole] = useState('');

  // Toast alert notify state
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'info' | 'error'; orderId?: string; showCartCta?: boolean } | null>(null);

  // Active admin desktop notification state
  const [activeAdminNotification, setActiveAdminNotification] = useState<{
    id: string;
    orderId: string;
    time: string;
    customerName: string;
    total: number;
    timestamp: string;
    items?: { name: string; qty: number }[];
    city?: string;
  } | null>(null);

  // Conectar la ref al setter real — permite que handleNewOrderRealtime funcione
  // aunque se definió antes que el useState anterior.
  // Solo muestra la notificación si el usuario activo en esta pestaña es admin.
  notifyAdminRef.current = (order: Order) => {
    if (currentUser?.role !== 'admin') return;
    const nowTime = new Date();
    const timeStr = nowTime.toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' });
    const dateStr = nowTime.toLocaleDateString('es-CO', { day: '2-digit', month: 'short' });
    setActiveAdminNotification({
      id: Math.random().toString(),
      orderId: order.id,
      time: timeStr,
      customerName: order.customerName,
      total: order.total,
      timestamp: dateStr,
      items: order.items?.map(i => ({ name: i.product?.name ?? 'Producto', qty: i.quantity })) ?? [],
      city: order.customerCity,
    });
    setTimeout(() => playAlertChime(), 300);
  };

  // Confetti triggering state
  const [isConfettiActive, setIsConfettiActive] = useState(false);

  // Countdown timer state
  const [timerDays, setTimerDays] = useState('02');
  const [timerHours, setTimerHours] = useState('14');
  const [timerMinutes, setTimerMinutes] = useState('45');
  const [timerSeconds, setTimerSeconds] = useState('32');

  // Newsletter subscription
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterSubscribed, setNewsletterSubscribed] = useState(false);

  // Company Information Config for Colombia
  const handleUpdateCompanyConfig = async (newConfig: { address: string; whatsapp: string; terms: string; mapsUrl: string }) => {
    await updateCompanyConfig(newConfig);
  };

  // Dynamic navbar shadow on scroll
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 10) {
        setIsScrolled(true);
      } else {
        setIsScrolled(false);
      }
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Filter tag selections for products stage
  const [activeSegmentFilter, setActiveSegmentFilter] = useState<'TODOS' | 'NUEVOS' | 'OFERTA' | 'BEST SELLER'>('TODOS');

  // Price Range Filtering States
  const maxProductPrice = Math.ceil(products.reduce((max, p) => p.price > max ? p.price : max, 300));
  const minProductPrice = Math.floor(products.reduce((min, p) => p.price < min ? p.price : min, 0));
  const [maxPriceFilter, setMaxPriceFilter] = useState<number>(maxProductPrice || 300);
  const [selectedSizeFilter, setSelectedSizeFilter] = useState<string | null>(null);

  // Hero section active background image indexing
  const [activeHeroSlide, setActiveHeroSlide] = useState(0);
  const [loadedSlides, setLoadedSlides] = useState<Set<number>>(new Set([0]));
  const heroSlides = [
    {
      title: 'ROPA QUE HABLA POR TI',
      subtitle: 'NUEVA ERA DE STREETWEAR',
      paragraph: 'Inspirado en la rebeldía urbana y confeccionado bajo estándares de sastre premium. Siluetas de alta costura listas para domar el asfalto.',
      cta: 'Explorar Colección',
      image: 'https://images.unsplash.com/photo-1469334031218-e382a71b716b?auto=format&fit=crop&q=80&w=1600'
    },
    {
      title: 'ELEVA TU ESTILO DIARIO',
      subtitle: 'COLECCIÓN MINIMAL VÉRTICE',
      paragraph: 'La mezcla perfecta entre la pureza minimalista de Zara y el rendimiento deportivo moderno de Adidas. Elección sin límites de género.',
      cta: 'Ver Best Sellers',
      image: 'https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&q=80&w=1600'
    }
  ];
  const heroTotal = heroSlides.length;
  const [heroAutoPaused, setHeroAutoPaused] = useState(false);
  const heroResumeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Precache all hero images on mount
  useEffect(() => {
    heroSlides.forEach((slide, i) => {
      const img = new Image();
      img.src = slide.image;
      img.onload = () => setLoadedSlides(prev => new Set(prev).add(i));
    });
  }, []);

  // Pause auto-advance for 6s after any manual interaction, then resume
  const heroGoTo = (index: number) => {
    setActiveHeroSlide(index);
    setHeroAutoPaused(true);
    if (heroResumeTimer.current) clearTimeout(heroResumeTimer.current);
    heroResumeTimer.current = setTimeout(() => setHeroAutoPaused(false), 6000);
  };

  // Auto-advance hero every 5s, pause on hover
  useEffect(() => {
    if (heroAutoPaused) return;
    const t = setTimeout(() => setActiveHeroSlide((s) => (s + 1) % heroTotal), 5000);
    return () => clearTimeout(t);
  }, [activeHeroSlide, heroAutoPaused, heroTotal]);

  // Ref to catalog search point
  const productsSectionRef = useRef<HTMLDivElement>(null);

  // Cart y favoritos: siempre se sincronizan en localStorage (funciona para guests
  // y como cache local). Para usuarios autenticados, useCartPersistence también
  // los sincroniza en Supabase.
  useEffect(() => {
    localStorage.setItem('vertice_cart', JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    localStorage.setItem('vertice_favorites', JSON.stringify(favorites));
  }, [favorites]);

  // Scroll to the very top of the window when the selected navigation category changes
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [selectedNavCategory]);

  // Show customized action toast
  const showToast = (message: string, type: 'success' | 'info' | 'error' = 'success', orderId?: string, showCartCta?: boolean) => {
    setToast({ message, type, orderId, showCartCta });
    setTimeout(() => {
      setToast((prev) => {
        // Only clear if the current toast matches the same ID / message to prevent clearing subsequent toasts early
        if (prev && prev.message === message) return null;
        return prev;
      });
    }, orderId ? 9000 : 4000);
  };

  // Timer Countdown Logic — date persisted in localStorage so it doesn't reset on refresh
  useEffect(() => {
    const STORAGE_KEY = 'vertice_sale_end';
    let targetDate: Date;
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      targetDate = new Date(stored);
      // If the stored date has already passed, set a new one
      if (targetDate.getTime() <= Date.now()) {
        targetDate = new Date(Date.now() + 1000 * 60 * 60 * 24 * 3);
        localStorage.setItem(STORAGE_KEY, targetDate.toISOString());
      }
    } else {
      targetDate = new Date(Date.now() + 1000 * 60 * 60 * 24 * 3);
      localStorage.setItem(STORAGE_KEY, targetDate.toISOString());
    }

    const interval = setInterval(() => {
      const diff = targetDate.getTime() - Date.now();
      if (diff <= 0) {
        clearInterval(interval);
        setTimerDays('00'); setTimerHours('00'); setTimerMinutes('00'); setTimerSeconds('00');
        return;
      }
      const d = Math.floor(diff / (1000 * 60 * 60 * 24));
      const h = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const m = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      const s = Math.floor((diff % (1000 * 60)) / 1000);
      setTimerDays(String(d).padStart(2, '0'));
      setTimerHours(String(h).padStart(2, '0'));
      setTimerMinutes(String(m).padStart(2, '0'));
      setTimerSeconds(String(s).padStart(2, '0'));
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  // Cart Handlers
  const handleAddToCart = (product: Product, size: string, color: string, qty: number = 1) => {
    const existingIndex = cart.findIndex(
      (item) =>
        item.product.id === product.id &&
        item.selectedSize === size &&
        item.selectedColor === color
    );

    if (existingIndex > -1) {
      const updated = [...cart];
      updated[existingIndex].quantity += qty;
      setCart(updated);
    } else {
      setCart([...cart, { product, selectedSize: size, selectedColor: color, quantity: qty }]);
    }
    showToast(`¡Añadido "${product.name}" al carrito! (${size} / ${color})`, 'success', undefined, true);
  };

  const handleUpdateQuantity = (index: number, newQty: number) => {
    if (newQty <= 0) {
      handleRemoveCartItem(index);
      return;
    }
    const updated = [...cart];
    updated[index].quantity = newQty;
    setCart(updated);
  };

  const handleRemoveCartItem = (index: number) => {
    const deletedName = cart[index].product.name;
    const filtered = cart.filter((_, i) => i !== index);
    setCart(filtered);
    showToast(`Removido "${deletedName}" del carrito`, 'info');
  };

  // Wishes / Favorites Handlers
  const handleToggleFavorite = (product: Product) => {
    const exists = favorites.some((item) => item.id === product.id);
    if (exists) {
      setFavorites(favorites.filter((item) => item.id !== product.id));
      showToast(`Quitado de favoritos: "${product.name}"`, 'info');
    } else {
      setFavorites([...favorites, product]);
      showToast(`¡Agregado a favoritos! "${product.name}"`, 'success');
    }
  };

  const handleApplyCheckoutCodeInfo = (disc: number, code: string) => {
    setDiscountPercent(disc);
    setAppliedCoupon(code);
    setIsCartOpen(false);
    setIsCheckoutOpen(true);
  };

  // Checkout successful simulation
  const handleCheckoutSuccess = (orderDetails: {
    id: string;
    customerName: string;
    customerEmail: string;
    customerPhone: string;
    customerAddress: string;
    customerCity: string;
    shippingMethod: 'standard' | 'express';
    total: number;
  }) => {
    const newOrder: Order = {
      ...orderDetails,
      items: [...cart],
      status: 'Pendiente',
      couponCode: appliedCoupon || undefined,
      discountPercent: discountPercent || undefined,
      createdAt: new Date().toISOString(),
      notificationsViewed: false
    };

    // Persiste en Supabase y actualiza estado local
    insertOrder(newOrder);
    // Incrementa el contador del cupón si se aplicó uno
    if (appliedCoupon) incrementCouponUsage(appliedCoupon);
    setCart([]);
    setDiscountPercent(0);
    setAppliedCoupon('');
    
    // Show order confirmation page
    setConfirmationOrder(newOrder);
    window.history.pushState({}, '', `/order/${newOrder.id}`);
    setCurrentPath(`/order/${newOrder.id}`);
    
    // Play premium synthesized audio cue for customer
    playSuccessChime();
    
    // Trigger festive falling confetti
    setIsConfettiActive(true);
    setTimeout(() => {
      setIsConfettiActive(false);
    }, 6000);

    // Call interactive toast with order ID for direct live tracking
    showToast(
      `¡Pedido ${orderDetails.id} generado con éxito! El correo con la guía de tracking llegará pronto.`, 
      'success', 
      orderDetails.id
    );

    // --- Notificación de escritorio para el Admin ---
    // Solo se muestra si quien está logueado es un admin (ej: el admin está
    // probando el flujo de compra desde su propia sesión).
    // En el caso normal, el admin recibe la notificación vía Realtime en su panel.
    if (currentUser?.role === 'admin') {
      const nowTime = new Date();
      const timeStr = nowTime.toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' });
      const dateStr = nowTime.toLocaleDateString('es-CO', { day: '2-digit', month: 'short' });

      // 1. Notificación nativa del navegador
      if ('Notification' in window && Notification.permission === 'granted') {
        try {
          new Notification('📦 Nuevo Pedido en VÉRTICE', {
            body: `Orden #${orderDetails.id} recibida a las ${timeStr}.\nCliente: ${orderDetails.customerName}\nTotal: $${Math.round(orderDetails.total).toLocaleString('es-CO')} COP`,
            requireInteraction: false
          });
        } catch (err) {
          console.warn('Silent fallback: Native Notification rejected', err);
        }
      }

      // 2. Banner emergente de escritorio
      setActiveAdminNotification({
        id: Math.random().toString(),
        orderId: orderDetails.id,
        time: timeStr,
        customerName: orderDetails.customerName,
        total: orderDetails.total,
        timestamp: dateStr,
        items: cart.map(i => ({ name: i.product.name, qty: i.quantity })),
        city: orderDetails.customerCity,
      });

      // Sonido de alerta para admin
      setTimeout(() => {
        playAlertChime();
      }, 400);
    }
  };

  // Handle addition of custom reviews
  const handleCreateReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newReviewAuthor || !newReviewComment) {
      showToast('Por favor completa todos los campos del testimonio', 'error');
      return;
    }

    const reviewData: Omit<Review, 'id'> = {
      author: newReviewAuthor,
      comment: newReviewComment,
      rating: newReviewRating,
      avatar: `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(newReviewAuthor)}&backgroundColor=FF6B00&textColor=ffffff`,
      role: newReviewRole || 'Cliente de VÉRTICE',
      date: 'Hoy mismo',
    };

    await insertReview(reviewData);
    setIsReviewModalOpen(false);
    setNewReviewAuthor('');
    setNewReviewComment('');
    setNewReviewRole('');
    setNewReviewRating(5);
    showToast('⭐ ¡Gracias por tu opinión premium! Tu reseña ha sido añadida.', 'success');
  };

  const handleNewsletterSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsletterEmail || !newsletterEmail.includes('@')) {
      showToast('Ingrese un formato de correo electrónico corporativo válido', 'error');
      return;
    }
    // Persistir en Supabase — tabla newsletter_subscribers (upsert para evitar duplicados)
    const { error } = await supabase
      .from('newsletter_subscribers')
      .upsert({ email: newsletterEmail.toLowerCase().trim() }, { onConflict: 'email' });
    if (error) {
      console.warn('newsletter upsert error:', error.message);
      // No bloqueamos al usuario si falla — el estado local igual se actualiza
    }
    setNewsletterSubscribed(true);
    setNewsletterEmail('');
    showToast('⚡ ¡Suscripción confirmada! Te enviaremos accesos exclusivos VIP VÉRTICE.', 'success');
  };

  // Scroll smooth anchor
  const scrollSection = (ref: React.RefObject<HTMLDivElement | null>) => {
    if (ref && ref.current) {
      ref.current.scrollIntoView({ behavior: 'smooth' });
    }
  };

  // Computed lists corresponding to filter states:
  // selectedNavCategory can be: 'Inicio', 'Hombre', 'Mujer', 'Niños', 'Nuevos', 'Ofertas', 'Colecciones'
  const filteredProductsBySubcategory = products.filter((item) => {
    // 1. Navbar filter matches
    if (selectedNavCategory === 'Hombre' && item.category !== 'Hombre') return false;
    if (selectedNavCategory === 'Mujer' && item.category !== 'Mujer') return false;
    if (selectedNavCategory === 'Niños' && item.category !== 'Niños') return false;
    if (selectedNavCategory === 'Calzado' && item.category !== 'Calzado') return false;
    if (selectedNavCategory === 'Accesorios' && item.category !== 'Accesorios') return false;
    
    // Virtual folders in nav:
    if (selectedNavCategory === 'Nuevos' && !item.tags.includes('NUEVOS')) return false;
    if (selectedNavCategory === 'Ofertas' && !item.tags.includes('OFERTA')) return false;
    if (selectedNavCategory === 'Colecciones' && !item.tags.includes('BEST SELLER')) return false;

    // 2. Search constraint matching — now includes tags, colors and sizes
    if (searchQuery.trim() !== '') {
      const term = searchQuery.toLowerCase();
      const matchName = item.name.toLowerCase().includes(term);
      const matchDesc = item.description.toLowerCase().includes(term);
      const matchCat = item.category.toLowerCase().includes(term);
      const matchTag = item.tags.some((t) => t.toLowerCase().includes(term));
      const matchColor = item.colors.some((c) => c.name.toLowerCase().includes(term));
      const matchSize = item.sizes.some((s) => s.toLowerCase().includes(term));
      if (!matchName && !matchDesc && !matchCat && !matchTag && !matchColor && !matchSize) return false;
    }

    // 3. Segment selector of the Grid
    if (activeSegmentFilter === 'NUEVOS' && !item.tags.includes('NUEVOS')) return false;
    if (activeSegmentFilter === 'OFERTA' && !item.tags.includes('OFERTA')) return false;
    if (activeSegmentFilter === 'BEST SELLER' && !item.tags.includes('BEST SELLER')) return false;

    // 4. Price range limit
    if (item.price > maxPriceFilter) return false;

    // 5. Size availability limit
    if (selectedSizeFilter && !item.sizes.includes(selectedSizeFilter)) return false;

    return true;
  });

  // Apply sidebar filters on top of nav/search filtering
  const finalFilteredProducts = applyFilters(filteredProductsBySubcategory, sidebarFilters);

  // ── SEO meta tags — must be called unconditionally before any early returns ──
  useMetaTags({
    title: selectedNavCategory !== 'Inicio' ? selectedNavCategory : undefined,
    description:
      selectedNavCategory !== 'Inicio'
        ? `Explora la colección ${selectedNavCategory} de VÉRTICE — streetwear premium hecho en Colombia.`
        : undefined,
  });

  // ── Route: Reset Password (desde email de Supabase) ──────────────────────
  if (currentPath === '/reset-password') {
    return <ResetPasswordPage isDarkMode={isDarkMode} />;
  }

  // ── Route: Product Detail Page ─────────────────────────────────────────────
  if (detailProduct && currentPath.startsWith('/product/')) {
    const relatedProducts = products.filter(
      (p) => p.id !== detailProduct.id && p.category === detailProduct.category
    );
    // Navbar principal reutilizado — todos los modales siguen montados en App
    const sharedNavbar = (
      <>
        <div className="bg-orange-electric text-white text-[10px] py-2 overflow-hidden relative z-40 select-none" aria-hidden="true">
          <motion.div
            className="flex items-center gap-8 whitespace-nowrap font-display font-black tracking-widest uppercase"
            animate={{ x: [0, '-50%'] }}
            transition={{ duration: 28, ease: 'linear', repeat: Infinity }}
          >
            {[...Array(2)].map((_, i) => (
              <span key={i} className="flex items-center gap-8 flex-shrink-0">
                <span className="flex items-center gap-2"><Sparkles size={10} /> ENVÍO GRATIS EN COLOMBIA POR COMPRAS &gt; $350.000 COP</span>
                <span className="text-white/50">•</span>
                <span>USA EL CÓDIGO <span className="bg-white text-orange-electric px-1.5 py-0.5 mx-1">WELCOME15</span> Y OBTÉN 15% OFF</span>
                <span className="text-white/50">•</span>
                <span className="flex items-center gap-2"><Truck size={10} /> DESPACHO EN 24H PARA PEDIDOS EXPRESS</span>
                <span className="text-white/50">•</span>
              </span>
            ))}
          </motion.div>
        </div>
        <motion.nav
          animate={{ boxShadow: isScrolled ? (isDarkMode ? '0 10px 25px -5px rgba(0,0,0,0.6)' : '0 10px 25px -5px rgba(0,0,0,0.08)') : '0 0px 0px rgba(0,0,0,0)' }}
          transition={{ duration: 0.35, ease: 'easeInOut' }}
          className={`sticky top-0 z-50 border-b transition-colors duration-300 backdrop-blur-md overflow-visible ${
            isDarkMode ? 'bg-[#0A0A0A]/90 text-white border-neutral-900/60' : 'bg-white/95 text-neutral-950 border-neutral-100'
          }`}
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
            <button onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)} className="lg:hidden p-2 cursor-pointer hover:text-orange-electric transition-colors" aria-label="Abrir menú">
              {isMobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
            </button>
            <button onClick={() => { closeProductDetail(); setSelectedNavCategory('Inicio'); setSearchQuery(''); }} className="flex items-center gap-2 cursor-pointer z-10 focus:outline-none" aria-label="VÉRTICE — Ir al inicio">
              <span className="font-display font-black text-2xl tracking-tighter hover:text-orange-electric transition-colors uppercase">VÉRTICE<span className="text-orange-electric text-3xl leading-none">.</span></span>
            </button>
            <div className="hidden lg:flex items-center gap-5 xl:gap-7 text-xs font-display font-bold uppercase tracking-widest">
              <button onClick={() => { closeProductDetail(); setSelectedNavCategory('Inicio'); }} className={`transition-all duration-200 relative py-2 ${isDarkMode ? 'text-neutral-400 hover:text-white' : 'text-neutral-600 hover:text-black'}`}>Inicio</button>
              <MegaMenu isDarkMode={isDarkMode} selectedNavCategory={selectedNavCategory} onSelectCategory={(cat) => { closeProductDetail(); setSelectedNavCategory(cat); }} />
              {['Nuevos', 'Ofertas', 'Colecciones'].map((cat) => (
                <button key={cat} onClick={() => { closeProductDetail(); setSelectedNavCategory(cat); }} className={`transition-all duration-200 relative py-2 ${isDarkMode ? 'text-neutral-400 hover:text-white' : 'text-neutral-600 hover:text-black'}`}>{cat}</button>
              ))}
            </div>
            <div className="flex items-center gap-1">
              <NavIconButton onClick={() => setIsDarkMode(!isDarkMode)} tooltip={isDarkMode ? 'Modo claro' : 'Modo oscuro'} isDarkMode={isDarkMode}>
                {isDarkMode ? <Sun size={17} className="text-amber-400" /> : <Moon size={17} />}
              </NavIconButton>
              <NavIconButton onClick={() => setIsTrackingOpen(true)} tooltip="Rastrear pedido" isDarkMode={isDarkMode}><Truck size={17} /></NavIconButton>
              <NavIconButton onClick={() => setIsFavoritesOpen(true)} tooltip="Favoritos" isDarkMode={isDarkMode} className="hidden lg:flex">
                <Heart size={17} className={favorites.length > 0 ? 'fill-orange-electric text-orange-electric' : ''} />
                {favorites.length > 0 && <span className="absolute -top-0.5 -right-0.5 bg-orange-electric text-white font-black text-[8px] h-3.5 w-3.5 flex items-center justify-center">{favorites.length}</span>}
              </NavIconButton>
              <NavIconButton onClick={() => setIsCartOpen(true)} tooltip="Mi bolsa" isDarkMode={isDarkMode} highlight={cart.length > 0}>
                <ShoppingBag size={17} />
                {cart.length > 0 && <span className="absolute -top-0.5 -right-0.5 bg-orange-electric text-white font-black text-[8px] h-3.5 w-3.5 flex items-center justify-center">{cart.reduce((a, v) => a + v.quantity, 0)}</span>}
              </NavIconButton>
              <div className="hidden lg:flex items-center gap-1">
                {currentUser ? (
                  <UserDropdown user={currentUser} isDarkMode={isDarkMode} onLogout={handleLogout} onOpenAuth={() => { setAuthMode('login'); setIsAuthOpen(true); }} onOpenAdmin={currentUser.role === 'admin' ? () => navigate('/admin') : undefined} />
                ) : (
                  <NavIconButton onClick={() => { setAuthMode('login'); setIsAuthOpen(true); }} tooltip="Mi cuenta" isDarkMode={isDarkMode}><UserIcon size={17} /></NavIconButton>
                )}
                <NavIconButton onClick={() => { if (!currentUser) { setIsAdminLoginOpen(true); return; } if (currentUser.role !== 'admin') { showToast('Acceso denegado.', 'error'); return; } navigate('/admin'); }} tooltip="Admin" isDarkMode={isDarkMode}>
                  <Settings size={17} />
                </NavIconButton>
              </div>
            </div>
          </div>
        </motion.nav>
        <MobileMenuDrawer isOpen={isMobileMenuOpen} onClose={() => setIsMobileMenuOpen(false)} isDarkMode={isDarkMode} setIsDarkMode={setIsDarkMode} selectedNavCategory={selectedNavCategory}
          onSelectCategory={(cat) => { closeProductDetail(); setSelectedNavCategory(cat); }}
          onNavigate={navigate} onOpenTracking={() => setIsTrackingOpen(true)} onOpenCart={() => setIsCartOpen(true)} onOpenFavorites={() => setIsFavoritesOpen(true)}
          onOpenAuth={() => { setAuthMode('login'); setIsAuthOpen(true); }} cart={cart} favorites={favorites} currentUserName={currentUser?.name}
        />
      </>
    );
    return (
      <>
        <ProductDetailPage
          product={detailProduct}
          relatedProducts={relatedProducts}
          reviews={reviews}
          isDarkMode={isDarkMode}
          isFavorite={favorites.some((f) => f.id === detailProduct.id)}
          onBack={() => { closeProductDetail(); setSelectedNavCategory(detailProduct.category); }}
          onAddToCart={handleAddToCart}
          onToggleFavorite={handleToggleFavorite}
          onOpenProduct={(p) => openProductDetail(p)}
          showToast={showToast}
          cartCount={cart.reduce((a, v) => a + v.quantity, 0)}
          favoritesCount={favorites.length}
          currentUser={currentUser}
          onOpenCart={() => setIsCartOpen(true)}
          onOpenFavorites={() => setIsFavoritesOpen(true)}
          onOpenAuth={(mode) => { setAuthMode(mode); setIsAuthOpen(true); }}
          onOpenAdmin={() => navigate('/admin')}
          onLogout={handleLogout}
          onToggleDarkMode={() => setIsDarkMode(!isDarkMode)}
          onOpenTracking={() => setIsTrackingOpen(true)}
          allProducts={products}
          externalNavbar={sharedNavbar}
        />
        <CartDrawer
          isOpen={isCartOpen}
          onClose={() => setIsCartOpen(false)}
          cartItems={cart}
          onUpdateQuantity={handleUpdateQuantity}
          onRemoveItem={handleRemoveCartItem}
          onCheckout={handleApplyCheckoutCodeInfo}
          isDarkMode={isDarkMode}
          coupons={coupons}
        />
        <FavoritesDrawer
          isOpen={isFavoritesOpen}
          onClose={() => setIsFavoritesOpen(false)}
          favorites={favorites}
          onToggleFavorite={handleToggleFavorite}
          onAddToCart={(product, size, color) => handleAddToCart(product, size, color, 1)}
          isDarkMode={isDarkMode}
        />
        <CheckoutSimulator
          isOpen={isCheckoutOpen}
          onClose={() => setIsCheckoutOpen(false)}
          cartItems={cart}
          discountPercent={discountPercent}
          couponCode={appliedCoupon}
          onCheckoutSuccess={handleCheckoutSuccess}
          isDarkMode={isDarkMode}
          onOpenTracking={(id) => openTracking(id)}
        />
        <OrderTrackingModal
          isOpen={isTrackingOpen}
          onClose={() => { setIsTrackingOpen(false); setTrackingOrderId(undefined); }}
          orders={orders}
          isDarkMode={isDarkMode}
          showToast={showToast}
          initialOrderId={trackingOrderId}
        />
        <AnimatePresence>
          {toast && (
            <motion.div
              className={`fixed bottom-6 left-6 z-[99] rounded-none shadow-2xl border text-xs font-semibold ${
                toast.type === 'success' ? 'bg-[#121212] border-emerald-500 text-emerald-400'
                : toast.type === 'error' ? 'bg-[#121212] border-red-500 text-red-400'
                : 'bg-[#121212] border-orange-electric text-white'
              } ${toast.showCartCta ? 'flex flex-col' : 'flex items-center gap-3.5 px-5 py-3.5'}`}
              initial={{ opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 20 }}
            >
              {toast.showCartCta ? (
                <div className="p-3.5 space-y-2.5">
                  <div className="flex items-center gap-3">
                    <CheckCircle size={16} className="text-emerald-500 flex-shrink-0" />
                    <span>{toast.message}</span>
                  </div>
                  <div className="flex gap-2 pt-0.5">
                    <button
                      onClick={() => { setIsCartOpen(true); setToast(null); }}
                      className="flex-1 py-1.5 px-3 bg-white/10 hover:bg-white/20 text-white text-[10px] font-display font-black uppercase tracking-wider border border-white/20 transition-colors"
                    >
                      Ver carrito
                    </button>
                    <button
                      onClick={() => { setIsCartOpen(false); setIsCheckoutOpen(true); setToast(null); }}
                      className="flex-1 py-1.5 px-3 bg-orange-electric hover:bg-orange-600 text-white text-[10px] font-display font-black uppercase tracking-wider transition-colors"
                    >
                      Comprar ahora
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <CheckCircle size={16} />
                  <span>{toast.message}</span>
                </>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </>
    );
  }

  // ── Route: Order Confirmation Page ────────────────────────────────────────
  if (confirmationOrder && currentPath.startsWith('/order/')) {
    return (
      <>
        <OrderConfirmationPage
          order={confirmationOrder}
          isDarkMode={isDarkMode}
          onContinueShopping={() => {
            setConfirmationOrder(null);
            setDetailProduct(null);
            window.history.pushState({}, '', '/');
            setCurrentPath('/');
            setSelectedNavCategory('Inicio');
          }}
          onOpenTracking={() => setIsTrackingOpen(true)}
          showToast={showToast}
        />
        <OrderTrackingModal
          isOpen={isTrackingOpen}
          onClose={() => setIsTrackingOpen(false)}
          orders={orders}
          isDarkMode={isDarkMode}
          showToast={showToast}
        />
        <AnimatePresence>
          {toast && (
            <motion.div
              className={`fixed bottom-6 left-6 z-[99] rounded-none shadow-2xl border text-xs font-semibold ${
                toast.type === 'success' ? 'bg-[#121212] border-emerald-500 text-emerald-400'
                : toast.type === 'error' ? 'bg-[#121212] border-red-500 text-red-400'
                : 'bg-[#121212] border-orange-electric text-white'
              } ${toast.showCartCta ? 'flex flex-col' : 'flex items-center gap-3.5 px-5 py-3.5'}`}
              initial={{ opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 20 }}
            >
              {toast.showCartCta ? (
                <div className="p-3.5 space-y-2.5">
                  <div className="flex items-center gap-3">
                    <CheckCircle size={16} className="text-emerald-500 flex-shrink-0" />
                    <span>{toast.message}</span>
                  </div>
                  <div className="flex gap-2 pt-0.5">
                    <button
                      onClick={() => { setIsCartOpen(true); setToast(null); }}
                      className="flex-1 py-1.5 px-3 bg-white/10 hover:bg-white/20 text-white text-[10px] font-display font-black uppercase tracking-wider border border-white/20 transition-colors"
                    >
                      Ver carrito
                    </button>
                    <button
                      onClick={() => { setIsCartOpen(false); setIsCheckoutOpen(true); setToast(null); }}
                      className="flex-1 py-1.5 px-3 bg-orange-electric hover:bg-orange-600 text-white text-[10px] font-display font-black uppercase tracking-wider transition-colors"
                    >
                      Comprar ahora
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <CheckCircle size={16} />
                  <span>{toast.message}</span>
                </>
              )}
            </motion.div>
          )}
        </AnimatePresence>
        <ConfettiEffect active={isConfettiActive} />
      </>
    );
  }

  // Render stand-alone admin dashboard page directly if the URL path matches /admin or /dashboard
  if (currentPath === '/admin' || currentPath === '/dashboard') {
    // ── Protección de ruta: solo admins ──────────────────────────────────────
    if (loadingAuth) {
      // Espera a que Supabase resuelva la sesión antes de decidir
      return (
        <div className={`min-h-screen flex items-center justify-center ${isDarkMode ? 'bg-[#0B0B0B]' : 'bg-white'}`}>
          <span className="animate-spin border-2 border-neutral-300 border-t-orange-electric rounded-full w-8 h-8" />
        </div>
      );
    }

    if (!currentUser || currentUser.role !== 'admin') {
      // Redirige al inicio y muestra un toast si alguien intentó acceder directamente
      navigate('/');
      if (currentUser) showToast('Acceso denegado. Se requieren permisos de administrador.', 'error');
      return null;
    }

    return (
      <div className={`min-h-screen ${isDarkMode ? 'bg-[#0B0B0B]' : 'bg-white'}`}>
        <React.Suspense fallback={<div className="flex items-center justify-center min-h-screen text-orange-electric text-xs font-mono">Cargando panel…</div>}>
          <AdminPanel
            isOpen={true}
            onClose={() => navigate('/')}
            products={products}
            setProducts={setProducts}
            orders={orders}
            setOrders={setOrders}
            isDarkMode={isDarkMode}
            showToast={showToast}
            isStandalone={true}
            companyConfig={companyConfig}
            onUpdateCompanyConfig={handleUpdateCompanyConfig}
            onAddProduct={addProduct}
            onUpdateProductPrice={updateProductPrice}
            onUpdateProduct={updateProduct}
            onDeleteProduct={deleteProduct}
            onUpdateOrderStatus={updateOrderStatus}
            onDeleteOrder={deleteOrder}
            onMarkAllNotificationsRead={markAllNotificationsRead}
            coupons={coupons}
            setCoupons={setCoupons}
            onAddCoupon={addCoupon}
            onToggleCoupon={toggleCoupon}
            onDeleteCoupon={deleteCoupon}
          />
        </React.Suspense>
        {/* Toast Alert Widget Notification for admin panel */}
        <AnimatePresence>
          {toast && (
            <motion.div
              className={`fixed bottom-6 left-6 z-[99] rounded-none shadow-2xl flex flex-col border text-xs ${
                toast.orderId
                  ? (isDarkMode ? 'bg-[#0E0E0E] border-orange-electric text-white w-80 sm:w-96' : 'bg-white border-orange-electric text-neutral-900 w-80 sm:w-96')
                  : toast.showCartCta
                    ? (isDarkMode ? 'bg-[#121212] border-emerald-500 text-emerald-400 w-72 sm:w-80' : 'bg-[#121212] border-emerald-500 text-emerald-400 w-72 sm:w-80')
                    : (toast.type === 'success'
                      ? 'bg-[#121212] border-emerald-500 text-emerald-400'
                      : toast.type === 'error'
                        ? 'bg-[#121212] border-red-500 text-red-400'
                        : 'bg-[#121212] border-orange-electric text-white')
              }`}
              initial={{ opacity: 0, y: 40, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              id="admin-toast"
            >
              {toast.orderId ? (
                <div className="p-4 space-y-3 text-left">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="relative flex h-2 w-2">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                      </span>
                      <span className="text-[9px] uppercase font-mono tracking-widest text-orange-electric font-black text-left">VÉRTICE LOGÍSTICA</span>
                    </div>
                    <button 
                      onClick={() => setToast(null)}
                      className="text-neutral-400 hover:text-orange-electric transition-colors p-1"
                    >
                      <X size={14} />
                    </button>
                  </div>
                  
                  <div className="space-y-1">
                    <h4 className="font-display font-black text-xs tracking-wider uppercase text-emerald-500">¡NUEVA COMPRA EN EL SISTEMA!</h4>
                    <p className="text-[11px] text-neutral-400 font-medium leading-normal">
                      La orden <strong className="font-mono text-orange-electric bg-orange-electric/5 px-1 py-0.5 border border-orange-electric/15">#{toast.orderId}</strong> ha sido validada y está lista para despacho.
                    </p>
                  </div>

                  <div className="pt-2 flex items-center justify-between border-t border-dashed border-neutral-200 dark:border-neutral-800">
                    <span className="text-[10px] text-neutral-500 font-mono">Simulador de entrega activo:</span>
                    <button
                      onClick={() => {
                        setIsTrackingOpen(true);
                        setToast(null);
                      }}
                      className="flex items-center gap-1.5 px-3 py-1.5 bg-orange-electric text-white text-[10px] font-display font-black uppercase tracking-wider hover:bg-orange-600 transition-colors cursor-pointer"
                    >
                      <Truck size={12} className="animate-bounce" />
                      <span>Rastrear Envío</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className={`${toast.showCartCta ? 'p-3.5 space-y-2.5' : 'px-5 py-3.5 flex items-center gap-3.5'}`}>
                  <div className="flex items-center gap-3">
                    <CheckCircle size={16} className={`flex-shrink-0 ${toast.type === 'success' ? 'text-emerald-500' : toast.type === 'error' ? 'text-red-400' : 'text-orange-electric'}`} />
                    <span>{toast.message}</span>
                  </div>
                  {toast.showCartCta && (
                    <div className="flex gap-2 pt-0.5">
                      <button
                        onClick={() => { setIsCartOpen(true); setToast(null); }}
                        className="flex-1 py-1.5 px-3 bg-white/10 hover:bg-white/20 text-white text-[10px] font-display font-black uppercase tracking-wider border border-white/20 transition-colors"
                      >
                        Ver carrito
                      </button>
                      <button
                        onClick={() => { setIsCartOpen(false); setIsCheckoutOpen(true); setToast(null); }}
                        className="flex-1 py-1.5 px-3 bg-orange-electric hover:bg-orange-600 text-white text-[10px] font-display font-black uppercase tracking-wider transition-colors"
                      >
                        Comprar ahora
                      </button>
                    </div>
                  )}
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Notificación emergente de nuevo pedido — solo visible aquí en el panel admin */}
        <AdminDesktopNotification
          notification={activeAdminNotification}
          onClose={() => setActiveAdminNotification(null)}
          onAction={() => setActiveAdminNotification(null)}
          isDarkMode={isDarkMode}
        />
      </div>
    );
  }

  return (
    <div className={`min-h-screen transition-colors duration-500 overflow-x-clip relative ${
      isDarkMode ? 'bg-[#0A0A0A] text-white' : 'bg-white text-neutral-900'
    }`} id="vertice-storefront">
      
      {/* Toast Alert Widget Notification */}
      <AnimatePresence>
        {toast && (
          <motion.div
            className={`fixed bottom-6 left-6 z-[99] rounded-none shadow-2xl flex flex-col border text-xs ${
              toast.orderId
                ? (isDarkMode ? 'bg-[#0E0E0E] border-orange-electric text-white w-80 sm:w-96' : 'bg-white border-orange-electric text-neutral-900 w-80 sm:w-96')
                : toast.showCartCta
                  ? 'bg-[#121212] border-emerald-500 text-emerald-400 w-72 sm:w-80'
                  : (toast.type === 'success'
                    ? 'bg-[#121212] border-emerald-500 text-emerald-400'
                    : toast.type === 'error'
                      ? 'bg-[#121212] border-red-500 text-red-400'
                      : 'bg-[#121212] border-orange-electric text-white')
            }`}
            initial={{ opacity: 0, y: 40, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            id="global-toast"
          >
            {toast.orderId ? (
              <div className="p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="relative flex h-2 w-2">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                    </span>
                    <span className="text-[9px] uppercase font-mono tracking-widest text-orange-electric font-black">VÉRTICE LOGÍSTICA</span>
                  </div>
                  <button 
                    onClick={() => setToast(null)}
                    className="text-neutral-400 hover:text-orange-electric transition-colors p-1"
                  >
                    <X size={14} />
                  </button>
                </div>
                
                <div className="space-y-1">
                  <h4 className="font-display font-black text-xs tracking-wider uppercase text-emerald-500">¡COMPRA PROCESADA CON ÉXITO!</h4>
                  <p className="text-[11px] text-neutral-400 font-medium leading-normal">
                    La orden <strong className="font-mono text-orange-electric bg-orange-electric/5 px-1 py-0.5 border border-orange-electric/15">#{toast.orderId}</strong> ha sido validada en nuestra central de despachos.
                  </p>
                </div>

                <div className="pt-2 flex items-center justify-between border-t border-dashed border-neutral-200 dark:border-neutral-800">
                  <span className="text-[10px] text-neutral-500 font-mono">Simulador de entrega activo:</span>
                  <button
                    onClick={() => {
                      setIsTrackingOpen(true);
                      setToast(null);
                    }}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-orange-electric text-white text-[10px] font-display font-black uppercase tracking-wider hover:bg-orange-600 transition-colors cursor-pointer"
                  >
                    <Truck size={12} className="animate-bounce" />
                    <span>Rastrear Envío</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className={`${toast.showCartCta ? 'p-3.5 space-y-2.5' : 'px-5 py-3.5 flex items-center gap-3.5'}`}>
                <div className="flex items-center gap-3">
                  <CheckCircle size={16} className={`flex-shrink-0 ${toast.type === 'success' ? 'text-emerald-500' : toast.type === 'error' ? 'text-red-400' : 'text-orange-electric'}`} />
                  <span>{toast.message}</span>
                </div>
                {toast.showCartCta && (
                  <div className="flex gap-2 pt-0.5">
                    <button
                      onClick={() => { setIsCartOpen(true); setToast(null); }}
                      className="flex-1 py-1.5 px-3 bg-white/10 hover:bg-white/20 text-white text-[10px] font-display font-black uppercase tracking-wider border border-white/20 transition-colors"
                    >
                      Ver carrito
                    </button>
                    <button
                      onClick={() => { setIsCartOpen(false); setIsCheckoutOpen(true); setToast(null); }}
                      className="flex-1 py-1.5 px-3 bg-orange-electric hover:bg-orange-600 text-white text-[10px] font-display font-black uppercase tracking-wider transition-colors"
                    >
                      Comprar ahora
                    </button>
                  </div>
                )}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* TOP HEADER TICKER TAPE */}
      <div className="bg-orange-electric text-white text-[10px] py-2 overflow-hidden relative z-40 select-none" aria-hidden="true">
        <motion.div
          className="flex items-center gap-8 whitespace-nowrap font-display font-black tracking-widest uppercase"
          animate={{ x: [0, '-50%'] }}
          transition={{ duration: 28, ease: 'linear', repeat: Infinity }}
        >
          {[...Array(2)].map((_, i) => (
            <span key={i} className="flex items-center gap-8 flex-shrink-0">
              <span className="flex items-center gap-2"><Sparkles size={10} /> ENVÍO GRATIS EN COLOMBIA POR COMPRAS &gt; $350.000 COP</span>
              <span className="text-white/50">•</span>
              <span>USA EL CÓDIGO <span className="bg-white text-orange-electric px-1.5 py-0.5 mx-1">WELCOME15</span> Y OBTÉN 15% OFF</span>
              <span className="text-white/50">•</span>
              <span className="flex items-center gap-2"><Truck size={10} /> DESPACHO EN 24H PARA PEDIDOS EXPRESS</span>
              <span className="text-white/50">•</span>
              <span>COLECCIÓN 2026 YA DISPONIBLE</span>
              <span className="text-white/50">•</span>
              <span>DEVOLUCIONES GRATUITAS POR 30 DÍAS</span>
              <span className="text-white/50">•</span>
            </span>
          ))}
        </motion.div>
      </div>

      {/* FIXED NAVBAR */}
      <motion.nav
        animate={{
          boxShadow: isScrolled 
            ? isDarkMode 
              ? '0 10px 25px -5px rgba(0, 0, 0, 0.6)'
              : '0 10px 25px -5px rgba(0, 0, 0, 0.08)'
            : '0 0px 0px rgba(0, 0, 0, 0)'
        }}
        transition={{ duration: 0.35, ease: 'easeInOut' }}
        className={`sticky top-0 z-50 border-b transition-colors duration-300 overflow-visible ${
          isDarkMode 
            ? 'bg-[#0A0A0A]/90 text-white border-neutral-900/60' 
            : 'bg-white/95 text-neutral-950 border-neutral-100'
        } backdrop-blur-md`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
          
          {/* Mobile hamburger menu */}
          <button
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className="lg:hidden p-2 text-current cursor-pointer hover:text-orange-electric transition-colors"
            id="mobile-hamburger"
            aria-label="Abrir menú"
            aria-expanded={isMobileMenuOpen}
          >
            {isMobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>

          {/* Leftside Branding Logo */}
          <button
            onClick={() => { setSelectedNavCategory('Inicio'); setSearchQuery(''); }}
            className="flex items-center gap-2 cursor-pointer z-10 focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-electric"
            aria-label="VÉRTICE — Ir al inicio"
            id="branding-logo"
          >
            <span className="font-display font-black text-2xl tracking-tighter hover:text-orange-electric transition-colors uppercase">
              VÉRTICE<span className="text-orange-electric text-3xl leading-none">.</span>
            </span>
          </button>

          {/* Center Links (Desktop Layout) */}
          <div className="hidden lg:flex items-center gap-5 xl:gap-7 text-xs font-display font-bold uppercase tracking-widest">
            
            {/* Inicio */}
            <button
              onClick={() => { setSelectedNavCategory('Inicio'); setSearchQuery(''); }}
              className={`transition-all duration-200 relative py-2 ${
                selectedNavCategory === 'Inicio'
                  ? 'text-orange-electric font-black'
                  : isDarkMode ? 'text-neutral-400 hover:text-white' : 'text-neutral-600 hover:text-black'
              }`}
            >
              Inicio
              {selectedNavCategory === 'Inicio' && (
                <motion.div layoutId="activeNavIndicator" className="absolute bottom-0 left-0 right-0 h-0.5 bg-orange-electric" transition={{ type: 'spring', stiffness: 380, damping: 30 }} />
              )}
            </button>

            {/* Categorías Mega-Menú */}
            <MegaMenu
              isDarkMode={isDarkMode}
              selectedNavCategory={selectedNavCategory}
              onSelectCategory={(cat) => {
                setSelectedNavCategory(cat);
                setSearchQuery('');
                scrollSection(productsSectionRef);
              }}
            />

            {/* Nuevos, Ofertas, Colecciones */}
            {['Nuevos', 'Ofertas', 'Colecciones'].map((category) => (
              <button
                key={category}
                onClick={() => {
                  setSelectedNavCategory(category);
                  setSearchQuery('');
                  scrollSection(productsSectionRef);
                }}
                className={`transition-all duration-200 relative py-2 ${
                  selectedNavCategory === category
                    ? 'text-orange-electric font-black'
                    : isDarkMode ? 'text-neutral-400 hover:text-white' : 'text-neutral-600 hover:text-black'
                }`}
              >
                {category === 'Nuevos' && <span className="absolute -top-1 -right-3 text-[8px] bg-orange-electric text-white px-1 font-black leading-tight">NEW</span>}
                {category}
                {selectedNavCategory === category && (
                  <motion.div layoutId="activeNavIndicator" className="absolute bottom-0 left-0 right-0 h-0.5 bg-orange-electric" transition={{ type: 'spring', stiffness: 380, damping: 30 }} />
                )}
              </button>
            ))}
          </div>

          {/* Right Action Icons */}
          <div className="flex items-center">

            {/* GROUP 1: Search */}
            <div className="flex items-center pr-3 mr-3 border-r border-neutral-200 dark:border-neutral-800">
              <div className="relative flex items-center">
                <AnimatePresence>
                  {isSearchVisible && (
                    <div className="absolute right-full mr-2 flex items-center">
                      <motion.div
                        initial={{ width: 0, opacity: 0 }}
                        animate={{ width: 260, opacity: 1 }}
                        exit={{ width: 0, opacity: 0 }}
                        transition={{ type: 'spring', damping: 25, stiffness: 350 }}
                        className="relative flex items-center h-9"
                      >
                        <input
                          type="text"
                          placeholder="Buscar producto..."
                          value={searchQuery}
                          onChange={(e) => {
                            setSearchQuery(e.target.value);
                            if (selectedNavCategory === 'Inicio' && e.target.value) {
                              setSelectedNavCategory('Colecciones');
                            }
                          }}
                          className={`w-full h-full py-2 pl-3 pr-8 text-[11px] font-mono uppercase tracking-wider rounded-none border focus:outline-none focus:border-orange-electric transition-colors duration-200 ${
                            isDarkMode
                              ? 'bg-[#121212] text-white border-white/15 placeholder-neutral-500'
                              : 'bg-neutral-50 text-neutral-900 border-neutral-300 placeholder-neutral-400'
                          }`}
                          autoFocus
                        />
                        {searchQuery && (
                          <button
                            type="button"
                            onClick={() => setSearchQuery('')}
                            className="absolute right-2.5 p-1 text-neutral-400 hover:text-orange-electric transition-colors cursor-pointer"
                          >
                            <X size={12} />
                          </button>
                        )}

                        {/* Suggestions dropdown */}
                        <AnimatePresence>
                          {searchQuery.trim().length >= 2 && (
                            <motion.div
                              initial={{ opacity: 0, y: 6 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, y: 6 }}
                              transition={{ duration: 0.15 }}
                              className={`absolute top-full left-0 right-0 mt-1 border shadow-2xl z-[60] overflow-hidden ${
                                isDarkMode
                                  ? 'bg-[#111] border-white/10'
                                  : 'bg-white border-neutral-200'
                              }`}
                            >
                              {(() => {
                                const term = searchQuery.toLowerCase();
                                const matches = products
                                  .filter(p =>
                                    p.name.toLowerCase().includes(term) ||
                                    p.category.toLowerCase().includes(term) ||
                                    p.description.toLowerCase().includes(term) ||
                                    p.tags.some(t => t.toLowerCase().includes(term)) ||
                                    p.colors.some(c => c.name.toLowerCase().includes(term)) ||
                                    p.sizes.some(s => s.toLowerCase().includes(term))
                                  )
                                  .slice(0, 5);

                                if (matches.length === 0) return (
                                  <div className={`px-4 py-3 text-[11px] font-mono ${ isDarkMode ? 'text-neutral-500' : 'text-neutral-400' }`}>
                                    Sin resultados para &quot;{searchQuery}&quot;
                                  </div>
                                );

                                return (
                                  <>
                                    <div className={`px-3 py-1.5 text-[9px] font-black uppercase tracking-widest font-mono border-b ${ isDarkMode ? 'text-neutral-500 border-white/5' : 'text-neutral-400 border-neutral-100' }`}>
                                      {matches.length} resultado{matches.length > 1 ? 's' : ''}
                                    </div>
                                    {matches.map((p) => (
                                      <button
                                        key={p.id}
                                        onClick={() => {
                                          openProductDetail(p);
                                          setIsSearchVisible(false);
                                          setSearchQuery('');
                                        }}
                                        className={`w-full flex items-center gap-3 px-3 py-2.5 transition-colors text-left border-b last:border-0 ${
                                          isDarkMode
                                            ? 'border-white/5 hover:bg-white/5'
                                            : 'border-neutral-50 hover:bg-neutral-50'
                                        }`}
                                      >
                                        <img
                                          src={p.image}
                                          alt={p.name}
                                          className="w-9 h-9 object-cover flex-shrink-0"
                                          referrerPolicy="no-referrer"
                                        />
                                        <div className="flex-1 min-w-0">
                                          <p className={`text-[11px] font-bold uppercase truncate ${ isDarkMode ? 'text-white' : 'text-neutral-900' }`}>
                                            {p.name}
                                          </p>
                                          <p className="text-[10px] text-neutral-500 font-mono">
                                            {p.category} &bull; {formatCurrency(p.price)}
                                          </p>
                                        </div>
                                        {p.tags.includes('OFERTA') && (
                                          <span className="text-[8px] bg-orange-electric text-white px-1.5 py-0.5 font-black flex-shrink-0">%</span>
                                        )}
                                      </button>
                                    ))}
                                    <button
                                      onClick={() => {
                                        setSelectedNavCategory('Colecciones');
                                        setIsSearchVisible(false);
                                        scrollSection(productsSectionRef);
                                      }}
                                      className={`w-full px-3 py-2 text-[10px] font-black uppercase tracking-wider text-orange-electric flex items-center justify-between transition-colors ${
                                        isDarkMode ? 'hover:bg-white/5' : 'hover:bg-orange-electric/5'
                                      }`}
                                    >
                                      <span>Ver todos los resultados</span>
                                      <ArrowRight size={11} />
                                    </button>
                                  </>
                                );
                              })()}
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </motion.div>
                    </div>
                  )}
                </AnimatePresence>
                <NavIconButton
                  onClick={() => { setIsSearchVisible(!isSearchVisible); if (isSearchVisible) setSearchQuery(''); }}
                  tooltip="Buscar"
                  active={isSearchVisible}
                  isDarkMode={isDarkMode}
                  id="search-toggle-btn"
                >
                  {isSearchVisible ? <X size={17} /> : <Search size={17} />}
                </NavIconButton>
              </div>
            </div>

            {/* GROUP 2: Theme + Tracking (desktop only) */}
            <div className="hidden lg:flex items-center gap-1 pr-3 mr-3 border-r border-neutral-200 dark:border-neutral-800">
              <NavIconButton
                onClick={() => setIsDarkMode(!isDarkMode)}
                tooltip={isDarkMode ? 'Modo claro' : 'Modo oscuro'}
                isDarkMode={isDarkMode}
                id="theme-toggle-btn"
              >
                {isDarkMode
                  ? <Sun size={17} className="text-amber-400" />
                  : <Moon size={17} />}
              </NavIconButton>
              <NavIconButton
                onClick={() => setIsTrackingOpen(true)}
                tooltip="Rastrear pedido"
                isDarkMode={isDarkMode}
                id="tracking-toggle-btn"
              >
                <Truck size={17} />
              </NavIconButton>
            </div>

            {/* GROUP 3: Favorites + Cart */}
            <div className="flex items-center gap-1 pr-3 mr-3 border-r border-neutral-200 dark:border-neutral-800">
              <NavIconButton
                onClick={() => setIsFavoritesOpen(true)}
                tooltip={favorites.length > 0 ? `${favorites.length} favorito${favorites.length > 1 ? 's' : ''}` : 'Favoritos'}
                isDarkMode={isDarkMode}
                id="favorites-toggle-btn"
                className="hidden lg:flex"
              >
                <Heart size={17} className={favorites.length > 0 ? 'fill-orange-electric text-orange-electric' : ''} />
                {favorites.length > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 bg-orange-electric text-white font-black text-[8px] h-3.5 w-3.5 flex items-center justify-center font-mono">
                    {favorites.length}
                  </span>
                )}
              </NavIconButton>

              <NavIconButton
                onClick={() => setIsCartOpen(true)}
                tooltip={cart.length > 0 ? `${cart.reduce((a, v) => a + v.quantity, 0)} producto${cart.reduce((a, v) => a + v.quantity, 0) > 1 ? 's' : ''}` : 'Mi bolsa'}
                isDarkMode={isDarkMode}
                id="cart-toggle-btn"
                highlight={cart.length > 0}
              >
                <ShoppingBag size={17} />
                {cart.length > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 bg-orange-electric text-white font-black text-[8px] h-3.5 w-3.5 flex items-center justify-center font-mono">
                    {cart.reduce((acc, v) => acc + v.quantity, 0)}
                  </span>
                )}
              </NavIconButton>
            </div>

            {/* GROUP 4: User + Admin (desktop only) */}
            <div className="hidden lg:flex items-center gap-1">
              {currentUser ? (
                <UserDropdown
                  user={currentUser}
                  isDarkMode={isDarkMode}
                  onLogout={handleLogout}
                  onOpenAuth={() => { setAuthMode('login'); setIsAuthOpen(true); }}
                  onOpenAdmin={currentUser.role === 'admin' ? () => navigate('/admin') : undefined}
                />
              ) : (
                <NavIconButton
                  onClick={() => { setAuthMode('login'); setIsAuthOpen(true); }}
                  tooltip="Mi cuenta"
                  isDarkMode={isDarkMode}
                  id="user-profile-btn"
                >
                  <UserIcon size={17} />
                </NavIconButton>
              )}
              <NavIconButton
                onClick={() => {
                  if (!currentUser) {
                    // Sin sesión → abre el login exclusivo de admin
                    setIsAdminLoginOpen(true);
                    return;
                  }
                  if (currentUser.role !== 'admin') {
                    showToast('Acceso denegado. Se requieren permisos de administrador.', 'error');
                    return;
                  }
                  navigate('/admin');
                }}
                tooltip={currentUser?.role === 'admin' ? 'Panel admin' : 'Admin'}
                isDarkMode={isDarkMode}
                id="admin-panel-btn"
              >
                <Settings size={17} className={currentUser?.role === 'admin' && orders.some(o => !o.notificationsViewed) ? 'text-orange-electric' : ''} />
                {currentUser?.role === 'admin' && orders.some(o => !o.notificationsViewed) && (
                  <span className="absolute top-1 right-1 h-1.5 w-1.5 rounded-full bg-red-500 animate-ping" />
                )}
              </NavIconButton>
            </div>
          </div>
        </div>

        {/* MOBILE MENU DRAWER — replaced by MobileMenuDrawer component */}
      </motion.nav>

      {/* New full-screen mobile drawer (outside nav to avoid clipping) */}
      <MobileMenuDrawer
        isOpen={isMobileMenuOpen}
        onClose={() => setIsMobileMenuOpen(false)}
        isDarkMode={isDarkMode}
        setIsDarkMode={setIsDarkMode}
        selectedNavCategory={selectedNavCategory}
        onSelectCategory={(cat) => {
          setSelectedNavCategory(cat);
          setSearchQuery('');
          scrollSection(productsSectionRef);
        }}
        onNavigate={navigate}
        onOpenTracking={() => setIsTrackingOpen(true)}
        onOpenCart={() => setIsCartOpen(true)}
        onOpenFavorites={() => setIsFavoritesOpen(true)}
        onOpenAuth={() => { setAuthMode('login'); setIsAuthOpen(true); }}
        cart={cart}
        favorites={favorites}
        currentUserName={currentUser?.name}
      />

      {/* HOMEPAGE WRAPPER */}
      <AnimatePresence mode="wait">
        <motion.div
          key={selectedNavCategory + (searchQuery ? 'search' : '')}
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.22, ease: 'easeOut' }}
        >
      {selectedNavCategory === 'Inicio' && searchQuery === '' ? (
        <>
          {/* HERO BANNER SLIDER STYLE */}
          <section
            className="relative overflow-hidden w-full h-[85vh] bg-[#0A0A0A]"
            onMouseEnter={() => setHeroAutoPaused(true)}
            onMouseLeave={() => setHeroAutoPaused(false)}
            aria-label="Slider principal de colecciones"
          >
            {/* Background images */}
            <div className="absolute inset-0 z-0">
              <div className="absolute inset-0 bg-black/50 z-10" />

              {/* Skeleton — visible while first image loads */}
              {!loadedSlides.has(activeHeroSlide) && (
                <div className="absolute inset-0 bg-neutral-900 animate-pulse z-0" />
              )}

              {/* Render all slides stacked, show only the active one */}
              {heroSlides.map((slide, i) => (
                <motion.img
                  key={i}
                  src={slide.image}
                  alt={slide.subtitle}
                  onLoad={() => setLoadedSlides(prev => new Set(prev).add(i))}
                  animate={{ opacity: i === activeHeroSlide && loadedSlides.has(i) ? 1 : 0 }}
                  transition={{ duration: 0.8, ease: 'easeInOut' }}
                  className="absolute inset-0 w-full h-full object-cover select-none pointer-events-none"
                  referrerPolicy="no-referrer"
                />
              ))}
            </div>

            {/* Content Foreground */}
            <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-full flex flex-col justify-center text-white">
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeHeroSlide}
                  initial={{ opacity: 0, y: 24 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -16 }}
                  transition={{ duration: 0.5, ease: 'easeOut' }}
                  className="max-w-2xl space-y-6"
                >
                  {/* Visual Label */}
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-orange-electric text-white text-[10px] font-display font-black tracking-widest uppercase">
                    <TrendingUp size={11} />
                    {heroSlides[activeHeroSlide].subtitle}
                  </span>

                  {/* Headline */}
                  <h1 className="text-4xl sm:text-6xl font-display font-black tracking-tight leading-none uppercase">
                    {heroSlides[activeHeroSlide].title}
                  </h1>

                  {/* Paragraph */}
                  <p className="text-sm border-l-2 border-orange-electric pl-4 text-neutral-300 leading-relaxed max-w-lg">
                    {heroSlides[activeHeroSlide].paragraph}
                  </p>

                  {/* CTAs */}
                  <div className="pt-4 flex flex-wrap gap-4">
                    <button
                      onClick={() => { setSelectedNavCategory('Colecciones'); scrollSection(productsSectionRef); }}
                      className="px-8 py-4 bg-orange-electric hover:bg-[#e05e00] text-white text-xs font-display font-black tracking-widest uppercase transition-colors duration-300 flex items-center gap-2 group"
                      id="hero-cta-btn"
                    >
                      <span>{heroSlides[activeHeroSlide].cta}</span>
                      <ArrowRight size={14} className="group-hover:translate-x-1.5 transition-transform" />
                    </button>
                    <button
                      onClick={() => setSelectedNavCategory('Ofertas')}
                      className="px-8 py-4 bg-transparent hover:bg-white hover:text-black text-white text-xs font-display font-black tracking-widest uppercase border border-neutral-500 transition-colors duration-200"
                    >
                      Ver Descuentos
                    </button>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Slide controls — bottom right */}
            <div className="absolute bottom-8 right-4 sm:right-12 z-20 flex items-center gap-3">
              <button
                onClick={() => heroGoTo((activeHeroSlide - 1 + heroTotal) % heroTotal)}
                aria-label="Diapositiva anterior"
                className="p-3 bg-black/80 hover:bg-orange-electric border border-white/10 text-white transition-colors"
              >
                <ChevronLeft size={16} />
              </button>

              {/* Dot indicators */}
              <div className="flex items-center gap-1.5">
                {heroSlides.map((_, i) => (
                  <button
                    key={i}
                    onClick={() => heroGoTo(i)}
                    aria-label={`Ir a diapositiva ${i + 1}`}
                    className={`transition-all duration-300 rounded-full ${
                      i === activeHeroSlide
                        ? 'w-6 h-1.5 bg-orange-electric'
                        : 'w-1.5 h-1.5 bg-white/40 hover:bg-white/70'
                    }`}
                  />
                ))}
              </div>

              <button
                onClick={() => heroGoTo((activeHeroSlide + 1) % heroTotal)}
                aria-label="Siguiente diapositiva"
                className="p-3 bg-black/80 hover:bg-orange-electric border border-white/10 text-white transition-colors"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </section>

          {/* BRANDS BANNER LOGOS (adidas, nike, koaj, zara spirit labels) */}
          <section className={`py-8 text-center text-xs font-display tracking-widest border-y border-neutral-900/40 uppercase font-black ${
            isDarkMode ? 'bg-[#0E0E0E] text-neutral-500' : 'bg-neutral-50 text-neutral-400'
          }`}>
            <div className="max-w-7xl mx-auto px-4 flex flex-wrap justify-between items-center gap-6">
              <span className="hover:text-orange-electric transition-colors">VÉRTICE STUDIO</span>
              <span className="text-orange-electric font-black">•</span>
              <span className={`transition-colors cursor-default ${isDarkMode ? 'hover:text-white' : 'hover:text-black'}`}>INSPIRADO EN NIKE SPORT</span>
              <span className="text-orange-electric font-black">•</span>
              <span className={`transition-colors cursor-default ${isDarkMode ? 'hover:text-white' : 'hover:text-black'}`}>ALTA MODERACIÓN ZARA STYLE</span>
              <span className="text-orange-electric font-black">•</span>
              <span className={`transition-colors cursor-default ${isDarkMode ? 'hover:text-white' : 'hover:text-black'}`}>URBAN VIBE KOAJ</span>
              <span className="text-orange-electric font-black">•</span>
              <span className={`transition-colors cursor-default ${isDarkMode ? 'hover:text-white' : 'hover:text-black'}`}>STREETWEAR ADIDAS HYPES</span>
            </div>
          </section>

          {/* DYNAMIC CATEGORIES GRID */}
          <section className="py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center space-y-2 mb-12">
              <span className="text-[10px] font-display font-black tracking-widest text-[#ff5500] uppercase">
                Gama De Estilos VÉRTICE
              </span>
              <h2 className="text-3xl font-display font-extrabold tracking-tight uppercase">
                Explorar Por Categorías
              </h2>
              <div className="w-12 h-1 bg-orange-electric mx-auto mt-2" />
            </div>

            {/* Grid display cards */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 sm:gap-6">
              {[
                { name: 'Hombre', tag: 'STREET WEAR', image: 'https://images.unsplash.com/photo-1544161515-4ab6ce6db874?auto=format&fit=crop&q=80&w=400' },
                { name: 'Mujer', tag: 'EDICIÓN LIMITADA', image: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&q=80&w=400' },
                { name: 'Calzado', tag: 'HYPE SNEAKERS', image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&q=80&w=400' },
                { name: 'Niños', tag: 'KIDS LINE', image: 'https://images.unsplash.com/photo-1519457431-44ccd64a579b?auto=format&fit=crop&q=80&w=400' },
                { name: 'Accesorios', tag: 'ESSENTIALS', image: 'https://images.unsplash.com/photo-1572635196237-14b3f281503f?auto=format&fit=crop&q=80&w=400' },
              ].map((cat) => {
                const count = products.filter((p) => p.category === cat.name).length;
                return (
                  <button
                    key={cat.name}
                    onClick={() => { setSelectedNavCategory(cat.name); scrollSection(productsSectionRef); }}
                    aria-label={`${cat.name} — ${count} producto${count !== 1 ? 's' : ''}`}
                    className="group relative h-80 sm:h-96 overflow-hidden border border-white/5 flex flex-col justify-end p-5 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-electric"
                  >
                    <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent z-10" />
                    <img
                      src={cat.image}
                      alt=""
                      aria-hidden="true"
                      loading="lazy"
                      className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                      referrerPolicy="no-referrer"
                    />
                    <div className="relative z-20 space-y-1.5 translate-y-2 group-hover:translate-y-0 transition-transform duration-300">
                      <span className="text-[9px] font-display font-black tracking-widest text-orange-electric block">
                        {cat.tag}
                      </span>
                      <div className="flex items-center justify-between">
                        <span className="text-xl font-display font-extrabold text-white uppercase tracking-wider">
                          {cat.name}
                        </span>
                        <ArrowUpRight size={14} className="text-white opacity-0 group-hover:opacity-100 transition-opacity" aria-hidden="true" />
                      </div>
                      <span className="text-[10px] text-neutral-400 uppercase font-mono">
                        {count} producto{count !== 1 ? 's' : ''}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* DYNAMIC PRODUCTS STAGE - NEW ARRIVALS & BEST SELLERS WRAPPER */}
          <section ref={productsSectionRef} className={`py-16 ${isDarkMode ? 'bg-[#0E0E0E]' : 'bg-neutral-50'}`}>
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

              {/* ── Section header ── */}
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
                <div className="space-y-1.5">
                  <span className="text-[10px] font-display font-black tracking-widest text-orange-electric uppercase">
                    Catálogo Curado VÉRTICE
                  </span>
                  <h2 className="text-3xl font-display font-extrabold uppercase">
                    {selectedNavCategory === 'Inicio' ? 'Colección Destacada' : selectedNavCategory}
                  </h2>
                  <div className="w-16 h-1 bg-orange-electric" />
                </div>

                {/* Segment chips + filter toggle */}
                <div className="flex flex-wrap items-center gap-2">
                  {(['TODOS', 'NUEVOS', 'OFERTA', 'BEST SELLER'] as const).map((seg) => (
                    <button
                      key={seg}
                      onClick={() => setActiveSegmentFilter(seg)}
                      className={`px-3.5 py-2 text-[11px] font-display font-bold uppercase tracking-wider transition-colors ${
                        activeSegmentFilter === seg
                          ? 'bg-orange-electric text-white font-black'
                          : isDarkMode
                          ? 'bg-[#181818] hover:bg-neutral-800 text-neutral-400 border border-white/5'
                          : 'bg-white hover:bg-neutral-100 text-neutral-800 border border-neutral-200'
                      }`}
                    >
                      {seg}
                    </button>
                  ))}
                  <button
                    onClick={() => setIsFilterSidebarOpen(true)}
                    className={`flex items-center gap-1.5 px-3.5 py-2 border text-[11px] font-display font-black uppercase tracking-wider transition-all ${
                      (sidebarFilters.categories.length + sidebarFilters.sizes.length + sidebarFilters.colors.length + sidebarFilters.tags.length) > 0
                        ? 'bg-orange-electric border-orange-electric text-white'
                        : isDarkMode
                        ? 'border-white/10 text-neutral-400 hover:border-orange-electric hover:text-orange-electric'
                        : 'border-neutral-300 text-neutral-600 hover:border-orange-electric hover:text-orange-electric'
                    }`}
                  >
                    <Filter size={13} />
                    Filtros
                    {(sidebarFilters.categories.length + sidebarFilters.sizes.length + sidebarFilters.colors.length + sidebarFilters.tags.length) > 0 && (
                      <span className="bg-white text-orange-electric text-[9px] font-black px-1 leading-tight rounded-full min-w-[16px] text-center">
                        {sidebarFilters.categories.length + sidebarFilters.sizes.length + sidebarFilters.colors.length + sidebarFilters.tags.length}
                      </span>
                    )}
                  </button>
                </div>
              </div>

              {/* ── Layout: Sidebar + Grid ── */}
              <div className="flex gap-6 items-start">

                {/* Sidebar — static panel on desktop lg+ */}
                <div className="hidden lg:block flex-shrink-0 w-64">
                  <div className={`sticky top-28 border overflow-hidden ${isDarkMode ? 'border-white/6' : 'border-neutral-100'}`}>
                    <FilterSidebar
                      variant="inline"
                      isOpen={true}
                      onClose={() => {}}
                      isDarkMode={isDarkMode}
                      products={products}
                      filters={sidebarFilters}
                      onFiltersChange={setSidebarFilters}
                      totalResults={finalFilteredProducts.length}
                    />
                  </div>
                </div>

                {/* Mobile slide-in overlay sidebar */}
                <div className="lg:hidden">
                  <FilterSidebar
                    isOpen={isFilterSidebarOpen}
                    onClose={() => setIsFilterSidebarOpen(false)}
                    isDarkMode={isDarkMode}
                    products={products}
                    filters={sidebarFilters}
                    onFiltersChange={setSidebarFilters}
                    totalResults={finalFilteredProducts.length}
                  />
                </div>

                {/* ── Product grid ── */}
                <div className="flex-1 min-w-0">
                  {/* Result info bar */}
                  <div className={`flex items-center justify-between mb-5 pb-3 border-b text-[11px] font-mono ${isDarkMode ? 'border-white/5 text-neutral-500' : 'border-neutral-100 text-neutral-400'}`}>
                    <span>
                      <strong className={isDarkMode ? 'text-white' : 'text-neutral-900'}>{finalFilteredProducts.length}</strong>
                      {' '}producto{finalFilteredProducts.length !== 1 ? 's' : ''}
                      {searchQuery && <span className="ml-1">para "<strong className="text-orange-electric">{searchQuery}</strong>"</span>}
                    </span>
                    {sidebarFilters.sortBy !== 'relevance' && (
                      <span className="text-orange-electric font-bold uppercase tracking-wider">
                        {{ 'price-asc': 'Precio ↑', 'price-desc': 'Precio ↓', 'rating': '★ Valoración', 'newest': 'Nuevos primero' }[sidebarFilters.sortBy as string] ?? ''}
                      </span>
                    )}
                  </div>

                  {finalFilteredProducts.length === 0 ? (
                    <div className="text-center py-20 space-y-4">
                      <p className={`font-display font-bold text-sm uppercase tracking-wider ${isDarkMode ? 'text-neutral-500' : 'text-neutral-400'}`}>
                        Sin resultados para estos filtros.
                      </p>
                      <button
                        onClick={() => {
                          setActiveSegmentFilter('TODOS');
                          setSelectedNavCategory('Inicio');
                          setSelectedSizeFilter(null);
                          setSidebarFilters(defaultFilters(products));
                        }}
                        className="px-6 py-3 bg-orange-electric text-white text-xs font-black uppercase tracking-widest"
                      >
                        Limpiar todos los filtros
                      </button>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-5">
                      {finalFilteredProducts.map((product) => (
                        <ProductCard
                          key={product.id}
                          product={product}
                          onAddToCart={(prod, size, col) => handleAddToCart(prod, size, col, 1)}
                          onQuickBuy={(prod, size, col) => {
                            handleAddToCart(prod, size, col, 1);
                            setIsCartOpen(true);
                          }}
                          onToggleFavorite={handleToggleFavorite}
                          isFavorite={favorites.some((f) => f.id === product.id)}
                          onOpenQuickView={(prod) => openProductDetail(prod)}
                          isDarkMode={isDarkMode}
                        />
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </section>

          {/* SPECIAL Drops & DISCOUNTS INTERACTIVE CORNER: ELECTRIC TIMER SCREEN */}
          <section className="relative overflow-hidden bg-black text-white py-16 px-4 sm:px-6 lg:px-8">
            {/* Visual gradient backdrop */}
            <div className="absolute inset-0 bg-radial-gradient from-orange-electric/20 via-transparent to-transparent opacity-80" />
            
            <div className="relative z-10 max-w-7xl mx-auto flex flex-col lg:flex-row items-center justify-between gap-12">
              
              {/* Promo details */}
              <div className="space-y-6 max-w-xl text-left">
                <span className="px-3 py-1 bg-orange-electric text-[#0a0a0a] text-xs font-display font-black tracking-widest uppercase rounded-none inline-flex items-center gap-1.5 animate-bounce">
                  <Clock size={12} />
                  Súper Oferta Exclusiva De Lanzamiento
                </span>
                <h2 className="text-3xl sm:text-5xl font-display font-black uppercase tracking-tight leading-none">
                  OBTÉN UN <span className="text-orange-electric text-neon-glow">15% DE DESCUENTO</span> EXTRA DE BIENVENIDA
                </h2>
                <p className="text-xs sm:text-sm text-neutral-400 leading-relaxed">
                  Utiliza el cupón <strong className="text-[#ff5500] font-black font-mono">&quot;WELCOME15&quot;</strong> en tu bolsa de pagos. Válido para hoodies premium, botas de cuero balístico, cargo pants urbanos y chaquetas de costura asimétrica selectas.
                </p>

                {/* Real-time beautiful interactive Countdown blocks */}
                <div className="flex items-center gap-4 text-center">
                  <div>
                    <div className="w-14 sm:w-20 h-14 sm:h-20 bg-neutral-900 border border-white/10 rounded-none flex items-center justify-center text-xl sm:text-3xl font-black font-display text-orange-electric text-neon-glow">
                      {timerDays}
                    </div>
                    <span className="block text-[9px] uppercase tracking-widest text-neutral-500 mt-1 font-mono">Días</span>
                  </div>
                  <span className="text-orange-electric font-black text-xl">:</span>
                  <div>
                    <div className="w-14 sm:w-20 h-14 sm:h-20 bg-neutral-900 border border-white/10 rounded-none flex items-center justify-center text-xl sm:text-3xl font-black font-display text-[#fff]">
                      {timerHours}
                    </div>
                    <span className="block text-[9px] uppercase tracking-widest text-neutral-500 mt-1 font-mono">Horas</span>
                  </div>
                  <span className="text-orange-electric font-black text-xl">:</span>
                  <div>
                    <div className="w-14 sm:w-20 h-14 sm:h-20 bg-neutral-900 border border-white/10 rounded-none flex items-center justify-center text-xl sm:text-3xl font-black font-display text-[#fff]">
                      {timerMinutes}
                    </div>
                    <span className="block text-[9px] uppercase tracking-widest text-neutral-500 mt-1 font-mono">Min</span>
                  </div>
                  <span className="text-orange-electric font-black text-xl">:</span>
                  <div>
                    <div className="w-14 sm:w-20 h-14 sm:h-20 bg-neutral-900 border border-white/10 rounded-none flex items-center justify-center text-xl sm:text-3xl font-black font-display text-orange-electric">
                      {timerSeconds}
                    </div>
                    <span className="block text-[9px] uppercase tracking-widest text-neutral-500 mt-1 font-mono">Seg</span>
                  </div>
                </div>

                <div className="pt-2">
                  <button
                    onClick={() => {
                      setSelectedNavCategory('Ofertas');
                      scrollSection(productsSectionRef);
                    }}
                    className="px-6 py-3.5 bg-white text-black font-display font-extrabold text-xs uppercase tracking-widest hover:bg-orange-electric hover:text-white rounded-none transition-colors duration-200"
                  >
                    Comprar Con Descuento
                  </button>
                </div>
              </div>

              {/* Right side teaser design graphics */}
              <div className="relative w-full max-w-sm aspect-square bg-[#0f0f0f] border border-white/5 rounded-none p-6 overflow-hidden flex flex-col justify-between">
                <div className="absolute top-0 right-0 p-3 bg-orange-electric text-black text-[9px] font-display font-black rotate-12 translate-x-2 -translate-y-1 select-none">
                  SPECIAL VIP DROP
                </div>
                <div className="z-10 text-left space-y-1">
                  <span className="text-[9px] text-neutral-500 uppercase font-mono">DROP #09</span>
                  <h4 className="text-lg font-display font-black text-[#fff] uppercase">ORION-X90 VOLT FLUO</h4>
                  <p className="text-[11px] text-neutral-400">Sneakers técnicos con microgeles reactivos de neón.</p>
                </div>

                {/* Sneaker image on drops */}
                <img
                  src="https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&q=80&w=400"
                  alt="Sneaker Volt"
                  className="w-full h-40 object-contain hover:scale-110 transition-transform duration-500"
                  referrerPolicy="no-referrer"
                />

                <div className="flex justify-between items-center bg-[#1F1F1F] rounded-none border border-white/5 p-3.5 z-10">
                  <div className="text-left">
                    <span className="block text-[8px] text-neutral-500 font-mono">PRECIO EXCLUSIVO</span>
                    <strong className="text-white text-sm font-display">{formatCurrency(719000)}</strong>
                  </div>
                  <button
                    onClick={() => {
                      const sneaker = products.find((f) => f.category === 'Calzado') || products[0];
                      if (sneaker) handleAddToCart(sneaker, sneaker.sizes[0] || '40', sneaker.colors[0]?.name || 'Default');
                    }}
                    aria-label="Añadir sneaker al carrito"
                    className="p-2.5 bg-orange-electric hover:bg-white hover:text-black rounded-none text-white transition-colors cursor-pointer"
                  >
                    <ShoppingBag size={14} />
                  </button>
                </div>
              </div>
            </div>
          </section>

          {/* CLIENT REVIEWS / TESTIMONIOS INTERACTIVE CORNER */}
          <section className="py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center bg-transparent">
            
            <div className="space-y-2 mb-12">
              <span className="text-[10px] font-display font-black tracking-widest text-orange-electric uppercase">
                Voz De Nuestra Comunidad VÉRTICE
              </span>
              <h2 className="text-3xl font-display font-extrabold uppercase">
                ¿Qué Dicen Nuestros Socios?
              </h2>
              <div className="w-12 h-1 bg-[#ff5500] mx-auto mt-2" />
            </div>

            {/* Reviews display layout */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {reviews.map((rev) => (
                <div
                  key={rev.id}
                  className={`p-6 rounded-none border text-left flex flex-col justify-between ${
                    isDarkMode ? 'bg-[#0F0F0F] border-white/5' : 'bg-white border-neutral-150 shadow-none'
                  }`}
                >
                  <div className="space-y-4">
                    {/* Stars bar */}
                    <div className="flex items-center text-orange-electric gap-1">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                          key={i}
                          size={11}
                          className={i < rev.rating ? 'fill-orange-electric text-orange-electric' : 'text-neutral-700'}
                        />
                      ))}
                    </div>
                    {/* Opinion paragraph */}
                    <p className={`text-xs leading-relaxed ${isDarkMode ? 'text-neutral-300' : 'text-neutral-600'}`}>
                      &quot;{rev.comment}&quot;
                    </p>
                  </div>

                  {/* Profile info footer */}
                  <div className="flex items-center gap-3 pt-6 border-t border-neutral-205 dark:border-white/5 mt-6">
                    <img
                      src={rev.avatar}
                      alt={rev.author}
                      className="w-10 h-10 rounded-none object-cover border border-orange-electric bg-[#101010]"
                      referrerPolicy="no-referrer"
                    />
                    <div>
                      <h4 className="text-xs font-black uppercase font-display tracking-wider text-current">{rev.author}</h4>
                      <span className="text-[9px] text-neutral-500 font-mono uppercase block mt-0.5">
                        {rev.role} • <strong className="font-mono">{rev.date}</strong>
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Action trigger to leave premium review! */}
            <div className="pt-10">
              <button
                onClick={() => setIsReviewModalOpen(true)}
                className="px-6 py-3 bg-[#161616] hover:bg-orange-electric border border-white/10 hover:border-transparent text-white text-xs font-display font-black uppercase tracking-widest rounded-none transition-colors duration-200 flex items-center gap-2 mx-auto"
                id="leave-review-modal-btn"
              >
                <MessageSquare size={13} />
                Agregar mi opinión
              </button>
            </div>
          </section>

          {/* PREMIUM DESIGN STORY / OUR BACKGROUND */}
          <section className={`py-16 ${
            isDarkMode ? 'bg-[#0E0E0E]' : 'bg-neutral-100'
          }`}>
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="flex flex-col lg:flex-row items-center gap-12">
                
                {/* Visual image layout */}
                <div className="w-full lg:w-1/2 relative h-[450px] rounded-xs overflow-hidden border border-neutral-900 shadow-2xl">
                  <img
                    src="https://images.unsplash.com/photo-1554412933-514a83d2f3c8?auto=format&fit=crop&q=80&w=800"
                    alt="Vértice Design Atelier"
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                  <div className="absolute inset-0 bg-black/40" />
                  
                  {/* Floating badge branding process */}
                  <div className="absolute bottom-6 left-6 p-5 bg-black/85 backdrop-blur-md rounded-none border border-orange-electric/40 max-w-xs text-left">
                    <span className="text-orange-electric text-xs font-bold block mb-1">PROCESO VÉRTICE</span>
                    <p className="text-[10px] text-neutral-350 leading-relaxed">
                      Cada hilado ha sido hilvanado bajo metodologías de confección de residuo nulo y control climático de huella de carbono.
                    </p>
                  </div>
                </div>

                {/* About copy details */}
                <div className="w-full lg:w-1/2 text-left space-y-6">
                  <span className="text-[10px] font-display font-black tracking-widest text-orange-electric uppercase">
                    Manifiesto De Confección
                  </span>
                  <h2 className="text-3xl sm:text-4xl font-display font-extrabold uppercase tracking-tight leading-none text-current">
                    NUESTRA HISTORIA: <br />ALTA COSTURA SIN FECHA DE CONDUCIR
                  </h2>
                  <div className="w-12 h-1 bg-orange-electric" />
                  
                  <p className="text-xs sm:text-xs text-neutral-405 dark:text-neutral-400 leading-relaxed space-y-3">
                    Establecido en 2026, **VÉRTICE** nació como un colectivo rebelde enfocado en fusionar las culturas más trascendentes de la moda comercial del planeta.
                    Inspirados en la robustez técnica atlética de Nike y Adidas, sumados al lenguaje de vanguardia sastre impecable de las vitrinas de Zara, confeccionamos streetwear premium para aquellos que buscan vestir con autoridad sin sacrificar elasticidad.
                  </p>
                  <p className="text-xs sm:text-xs text-neutral-405 dark:text-neutral-400 leading-relaxed">
                    No creemos en colecciones estacionarias desechables tipo fast-fashion. Diseñamos drops curados limitados y durables de alta densidad textural. VÉRTICE habla por ti allí donde vayas.
                  </p>

                  <div className="grid grid-cols-2 gap-4 text-xs font-display font-extrabold pt-2">
                    <div className="p-3 border border-white/5 text-left rounded-none">
                      <span className="block text-xl font-black text-[#ff5500] font-mono">100%</span>
                      <span className="text-[10px] text-neutral-500 tracking-wider font-mono">LINO & COOPER ORGANICS</span>
                    </div>
                    <div className="p-3 border border-white/5 text-left rounded-none">
                      <span className="block text-xl font-black text-[#ff5500] font-mono">24 HORAS</span>
                      <span className="text-[10px] text-neutral-500 tracking-wider font-mono">ENTREGA COURIER RÁPIDA</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>
        </>
      ) : (
        /* INNER PAGE CATALOG VIEW */
        <div className="min-h-[70vh]">

          {/* ── Category hero banner ── */}
          {(() => {
            const CATEGORY_BANNERS: Record<string, { image: string; subtitle: string }> = {
              Hombre:      { image: 'https://images.unsplash.com/photo-1617137968427-85924c800a22?auto=format&fit=crop&q=80&w=1600', subtitle: 'Streetwear urbano de nueva generación' },
              Mujer:       { image: 'https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&q=80&w=1600', subtitle: 'Alta costura con actitud propia' },
              Niños:       { image: 'https://images.unsplash.com/photo-1519457431-44ccd64a579b?auto=format&fit=crop&q=80&w=1600', subtitle: 'Moda infantil con carácter' },
              Calzado:     { image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&q=80&w=1600', subtitle: 'Suela reactiva, diseño único' },
              Accesorios:  { image: 'https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&q=80&w=1600', subtitle: 'El detalle que define tu look' },
              Nuevos:      { image: 'https://images.unsplash.com/photo-1469334031218-e382a71b716b?auto=format&fit=crop&q=80&w=1600', subtitle: 'Recién llegados a la colección' },
              Ofertas:     { image: 'https://images.unsplash.com/photo-1607082348824-0a96f2a4b9da?auto=format&fit=crop&q=80&w=1600', subtitle: 'Precios especiales por tiempo limitado' },
              Colecciones: { image: 'https://images.unsplash.com/photo-1445205170230-053b83016050?auto=format&fit=crop&q=80&w=1600', subtitle: 'Nuestros best sellers curados' },
            };
            const banner = CATEGORY_BANNERS[selectedNavCategory];
            if (!banner) return null;
            return (
              <div className="relative w-full h-52 sm:h-72 overflow-hidden bg-neutral-900">
                <img
                  src={banner.image}
                  alt={selectedNavCategory}
                  className="w-full h-full object-cover"
                  loading="lazy"
                  referrerPolicy="no-referrer"
                />
                <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/40 to-transparent" />
                <div className="absolute inset-0 flex flex-col justify-center px-6 sm:px-12 lg:px-20 max-w-7xl mx-auto">
                  {/* Breadcrumb */}
                  <div className="flex items-center gap-2 text-[10px] font-mono text-white/50 mb-3">
                    <button
                      onClick={() => setSelectedNavCategory('Inicio')}
                      className="hover:text-white transition-colors uppercase"
                    >
                      Inicio
                    </button>
                    <span>/</span>
                    <span className="text-white uppercase">{selectedNavCategory}</span>
                  </div>
                  <h1 className="text-3xl sm:text-5xl font-display font-black uppercase tracking-tight text-white leading-none">
                    {selectedNavCategory}
                  </h1>
                  <p className="text-xs text-white/60 mt-2 font-mono uppercase tracking-wider">
                    {banner.subtitle} · <strong className="text-white">{finalFilteredProducts.length} producto{finalFilteredProducts.length !== 1 ? 's' : ''}</strong>
                  </p>
                </div>
              </div>
            );
          })()}

          {/* ── Content ── */}
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">

            {/* Top bar: back + filter toggle */}
            <div className="flex items-center justify-between mb-6">
              <button
                onClick={() => { setSelectedNavCategory('Inicio'); setSearchQuery(''); setSidebarFilters(defaultFilters(products)); }}
                className={`flex items-center gap-1.5 text-xs font-display font-bold uppercase tracking-wider transition-colors ${
                  isDarkMode ? 'text-neutral-400 hover:text-white' : 'text-neutral-500 hover:text-neutral-900'
                }`}
              >
                <ChevronLeft size={14} />
                Volver
              </button>

              <div className="flex items-center gap-2">
                {/* Segment quick filters */}
                <div className="hidden sm:flex items-center gap-1.5">
                  {(['TODOS', 'NUEVOS', 'OFERTA', 'BEST SELLER'] as const).map((seg) => (
                    <button
                      key={seg}
                      onClick={() => setActiveSegmentFilter(seg)}
                      className={`px-3 py-1.5 text-[10px] font-display font-bold uppercase tracking-wider transition-colors ${
                        activeSegmentFilter === seg
                          ? 'bg-orange-electric text-white'
                          : isDarkMode ? 'bg-[#181818] text-neutral-400 border border-white/5 hover:text-white' : 'bg-white text-neutral-600 border border-neutral-200 hover:text-neutral-900'
                      }`}
                    >
                      {seg}
                    </button>
                  ))}
                </div>

                {/* Filter sidebar toggle */}
                <button
                  onClick={() => setIsFilterSidebarOpen(true)}
                  className={`flex items-center gap-1.5 px-3.5 py-2 border text-[11px] font-display font-black uppercase tracking-wider transition-all ${
                    (sidebarFilters.categories.length + sidebarFilters.sizes.length + sidebarFilters.colors.length + sidebarFilters.tags.length) > 0
                      ? 'bg-orange-electric border-orange-electric text-white'
                      : isDarkMode ? 'border-white/10 text-neutral-400 hover:border-orange-electric hover:text-orange-electric' : 'border-neutral-300 text-neutral-600 hover:border-orange-electric hover:text-orange-electric'
                  }`}
                >
                  <Filter size={13} />
                  Filtros
                  {(sidebarFilters.categories.length + sidebarFilters.sizes.length + sidebarFilters.colors.length + sidebarFilters.tags.length) > 0 && (
                    <span className="bg-white text-orange-electric text-[9px] font-black px-1 leading-tight rounded-full min-w-[16px] text-center">
                      {sidebarFilters.categories.length + sidebarFilters.sizes.length + sidebarFilters.colors.length + sidebarFilters.tags.length}
                    </span>
                  )}
                </button>
              </div>
            </div>

            {/* Layout: sidebar + grid */}
            <div className="flex gap-6 items-start">

              {/* Sidebar — desktop static */}
              <div className="hidden lg:block flex-shrink-0 w-64">
                <div className={`sticky top-28 border overflow-hidden ${isDarkMode ? 'border-white/6' : 'border-neutral-100'}`}>
                  <FilterSidebar
                    variant="inline"
                    isOpen={true}
                    onClose={() => {}}
                    isDarkMode={isDarkMode}
                    products={products}
                    filters={sidebarFilters}
                    onFiltersChange={setSidebarFilters}
                    totalResults={finalFilteredProducts.length}
                  />
                </div>
              </div>

              {/* Mobile slide-in sidebar */}
              <div className="lg:hidden">
                <FilterSidebar
                  isOpen={isFilterSidebarOpen}
                  onClose={() => setIsFilterSidebarOpen(false)}
                  isDarkMode={isDarkMode}
                  products={products}
                  filters={sidebarFilters}
                  onFiltersChange={setSidebarFilters}
                  totalResults={finalFilteredProducts.length}
                />
              </div>

              {/* Product grid */}
              <div className="flex-1 min-w-0">
                {/* Result bar */}
                <div className={`flex items-center justify-between mb-5 pb-3 border-b text-[11px] font-mono ${isDarkMode ? 'border-white/5 text-neutral-500' : 'border-neutral-100 text-neutral-400'}`}>
                  <span>
                    <strong className={isDarkMode ? 'text-white' : 'text-neutral-900'}>{finalFilteredProducts.length}</strong>
                    {' '}producto{finalFilteredProducts.length !== 1 ? 's' : ''}
                    {searchQuery && <span className="ml-1">para "<strong className="text-orange-electric">{searchQuery}</strong>"</span>}
                  </span>
                  {sidebarFilters.sortBy !== 'relevance' && (
                    <span className="text-orange-electric font-bold uppercase tracking-wider">
                      {{ 'price-asc': 'Precio ↑', 'price-desc': 'Precio ↓', 'rating': '★ Valoración', 'newest': 'Nuevos primero' }[sidebarFilters.sortBy as string] ?? ''}
                    </span>
                  )}
                </div>

                {finalFilteredProducts.length === 0 ? (
                  <div className="text-center py-20 space-y-4">
                    <p className={`font-display font-bold text-sm uppercase tracking-wider ${isDarkMode ? 'text-neutral-500' : 'text-neutral-400'}`}>
                      Sin resultados para estos filtros.
                    </p>
                    <button
                      onClick={() => { setSidebarFilters(defaultFilters(products)); setActiveSegmentFilter('TODOS'); setSelectedSizeFilter(null); }}
                      className="px-6 py-3 bg-orange-electric text-white text-xs font-black uppercase tracking-widest"
                    >
                      Limpiar filtros
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-5">
                    {finalFilteredProducts.map((product) => (
                      <ProductCard
                        key={product.id}
                        product={product}
                        onAddToCart={(prod, size, col) => handleAddToCart(prod, size, col, 1)}
                        onQuickBuy={(prod, size, col) => { handleAddToCart(prod, size, col, 1); setIsCartOpen(true); }}
                        onToggleFavorite={handleToggleFavorite}
                        isFavorite={favorites.some((f) => f.id === product.id)}
                        onOpenQuickView={(prod) => openProductDetail(prod)}
                        isDarkMode={isDarkMode}
                      />
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

        </motion.div>
      </AnimatePresence>

      {/* LOCATION MAP */}
      <LocationMap
        address={companyConfig.address}
        mapsUrl={companyConfig.mapsUrl}
        isDarkMode={isDarkMode}
      />

      {/* FOOTER & NEWSLETTER SECTION */}
      <footer className={`pt-16 pb-8 border-t ${
        isDarkMode ? 'bg-[#050505] text-white border-neutral-900' : 'bg-neutral-950 text-white'
      }`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          
          <div className="grid grid-cols-1 md:grid-cols-4 gap-10">
            
            {/* Column 1: Brand pitch */}
            <div className="space-y-4 text-left">
              <span className="font-display font-black text-2xl tracking-tighter uppercase text-white">
                VÉRTICE<span className="text-[#ff5500]">.</span>
              </span>
              <p className="text-xs text-neutral-400 leading-relaxed">
                Estilo urbano de nivel sastre premium. Inspirado en colosos globales, forjado bajo autonomía textural y con entregas seguras express directas a tu casillero residencial.
              </p>

              {/* Physical store location and WhatsApp business contact */}
              <div className="pt-2 text-xs font-mono space-y-1 bg-neutral-900/40 p-3 border border-white/5">
                <p className="text-neutral-450 text-[10px] uppercase font-bold tracking-widest text-neutral-400">Información de Tienda</p>
                <p className="text-[11px] text-neutral-300 flex items-center gap-1.5">
                  <span className="text-orange-electric font-black">📍</span> 
                  <a 
                    href={companyConfig.mapsUrl} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="hover:text-orange-electric underline decoration-dotted decoration-1"
                  >
                    {companyConfig.address}
                  </a>
                </p>
                <p className="text-[11px] text-neutral-300 flex items-center gap-1.5">
                  <span className="text-orange-electric font-black">💬</span> 
                  <span className="text-neutral-400">WA:</span>
                  <a 
                    href={`https://wa.me/${companyConfig.whatsapp.replace(/[^0-9+]/g, '')}`} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="font-bold text-white hover:text-orange-electric underline decoration-dotted decoration-1"
                  >
                    {companyConfig.whatsapp}
                  </a>
                </p>
              </div>
              
              {/* Payment Trust badget icons list */}
              <div className="pt-2">
                <span className="block text-[8px] text-neutral-500 font-mono uppercase tracking-widest mb-2">PAGOS PROTEGIDOS</span>
                <div className="flex gap-2.5 filter grayscale hover:grayscale-0 transition-all">
                  <div className="px-2 py-1 bg-[#121212] rounded-xs text-[10px] uppercase font-bold text-neutral-400 border border-neutral-800">Visa</div>
                  <div className="px-2 py-1 bg-[#121212] rounded-xs text-[10px] uppercase font-bold text-neutral-400 border border-neutral-800">Master</div>
                  <div className="px-2 py-1 bg-[#121212] rounded-xs text-[10px] uppercase font-bold text-neutral-400 border border-neutral-800">Amex</div>
                  <div className="px-2 py-1 bg-[#121212] rounded-xs text-[10px] uppercase font-bold text-neutral-400 border border-neutral-800">ApplePay</div>
                </div>
              </div>
            </div>

            {/* Column 2: Quick catalog links */}
            <div className="text-left space-y-4">
              <h3 className="text-xs font-display font-black tracking-widest uppercase">Colecciones</h3>
              <ul className="text-xs text-neutral-400 space-y-2 font-medium">
                <li>
                  <button onClick={() => { setSelectedNavCategory('Hombre'); scrollSection(productsSectionRef); }} className="hover:text-orange-electric transition-colors">
                    Línea Street Hombre
                  </button>
                </li>
                <li>
                  <button onClick={() => { setSelectedNavCategory('Mujer'); scrollSection(productsSectionRef); }} className="hover:text-orange-electric transition-colors">
                    Dresses & Tops Mujer
                  </button>
                </li>
                <li>
                  <button onClick={() => { setSelectedNavCategory('Calzado'); scrollSection(productsSectionRef); }} className="hover:text-orange-electric transition-colors">
                    Hype Sneakers
                  </button>
                </li>
                <li>
                  <button onClick={() => { setSelectedNavCategory('Niños'); scrollSection(productsSectionRef); }} className="hover:text-orange-electric transition-colors">
                    Moda Infantil Retro
                  </button>
                </li>
                <li>
                  <button onClick={() => { setSelectedNavCategory('Ofertas'); scrollSection(productsSectionRef); }} className="hover:text-orange-electric transition-colors">
                    Descuentos Especiales
                  </button>
                </li>
              </ul>
            </div>

            {/* Column 3: Corporate Client Services */}
            <div className="text-left space-y-4">
              <h3 className="text-xs font-display font-black tracking-widest uppercase">Soporte VIP</h3>
              <ul className="text-xs text-neutral-400 space-y-2 font-medium">
                <li className="hover:text-orange-electric cursor-pointer" onClick={() => showToast('Seguimiento de pedidos en tu correo.', 'info')}>Rastrear Pedido</li>
                <li className="hover:text-orange-electric cursor-pointer" onClick={() => showToast('Costes de envío: Gratuito >$350.000, Estándar $12.000, Express $25.000.', 'info')}>Políticas de Envío</li>
                <li className="hover:text-orange-electric cursor-pointer" onClick={() => showToast('Cambios gratis en 30 días.', 'info')}>Centro de Cambios</li>
                <li className="hover:text-orange-electric cursor-pointer" onClick={() => showToast('Garantía Vértice activa.', 'info')}>Términos de Garantía</li>
                <li className="hover:text-orange-electric cursor-pointer" onClick={() => showToast('Contacto al: hola@vertice.premium', 'info')}>Preguntas Frecuentes FAQ</li>
              </ul>
            </div>

            {/* Column 4: Newsletter sign-up form */}
            <div className="text-left space-y-3">
              <h3 className="text-xs font-display font-black tracking-widest uppercase">Boletín Exclusivo VIP</h3>
              <p className="text-[11px] text-neutral-450 leading-relaxed">
                Únete a la hermandad premium VÉRTICE. Recibe cupones secretos y alertas VIP de lanzamientos estrictamente limitados.
              </p>

              {newsletterSubscribed ? (
                <div className="p-3.5 bg-orange-electric/5 border border-orange-electric/40 text-[11px] text-orange-electric font-black uppercase tracking-wider rounded-none">
                  ✓ Te has suscrito con éxito al boletín VIP.
                </div>
              ) : (
                <form onSubmit={handleNewsletterSubscribe} className="flex gap-1.5 pt-1">
                  <input
                    type="email"
                    required
                    placeholder="Socio@correo.com"
                    value={newsletterEmail}
                    onChange={(e) => setNewsletterEmail(e.target.value)}
                    className="flex-1 py-2 px-3 text-xs bg-neutral-900 border border-white/5 rounded-none text-white focus:outline-none focus:border-orange-electric uppercase font-medium font-mono"
                  />
                  <button
                    type="submit"
                    className="p-2.5 bg-orange-electric hover:bg-white text-white hover:text-black rounded-none transition-all duration-300 flex items-center justify-center cursor-pointer"
                    id="newsletter-btn"
                  >
                    <Mail size={14} />
                  </button>
                </form>
              )}

              {/* Social networks linkage icons */}
              <div className="flex gap-3 pt-3">
                <button onClick={() => showToast('Síguenos en Instagram @vertice.premium', 'info')} className="p-2 bg-neutral-900 border border-white/5 rounded-none hover:bg-orange-electric text-white transition-colors cursor-pointer" title="Instagram VÉRTICE">
                  <Instagram size={13} />
                </button>
                <button onClick={() => showToast('Síguenos en Facebook @vertice.premium', 'info')} className="p-2 bg-neutral-900 border border-white/5 rounded-none hover:bg-orange-electric text-white transition-colors cursor-pointer" title="Facebook VÉRTICE">
                  <Facebook size={13} />
                </button>
                <button onClick={() => showToast('Síguenos en Twitter/X @vertice_store', 'info')} className="p-2 bg-neutral-900 border border-white/5 rounded-none hover:bg-orange-electric text-white transition-colors cursor-pointer" title="X VÉRTICE">
                  <Twitter size={13} />
                </button>
              </div>
            </div>
          </div>

          {/* Legal notes */}
          <div className="pt-10 border-t border-neutral-900 text-center text-[10px] text-neutral-500 flex flex-col sm:flex-row items-center justify-between gap-4 font-mono">
            <span>© {new Date().getFullYear()} VÉRTICE S.A.S. todos los derechos reservados. Desarrollado con esmero premium.</span>
            <div className="flex gap-4">
              <span className="hover:underline cursor-pointer">Seguridad SSL</span>
              <span className="hover:underline cursor-pointer">Política de Privacidad</span>
              <span className="hover:underline cursor-pointer">Términos de servicio</span>
            </div>
          </div>

          {/* Términos y Condiciones específicos para Colombia */}
          <div className="pt-6 border-t border-neutral-900 text-left text-[9px] text-neutral-500 font-mono leading-relaxed space-y-1">
            <span className="font-bold text-neutral-400 uppercase tracking-wider block">Términos, Condiciones y Estatuto del Consumidor para Colombia:</span>
            <p className="text-neutral-550">{companyConfig.terms}</p>
          </div>
        </div>
      </footer>

      {/* DRAWERS & MODALS MOUNTS */}
      
      {/* Side Basket Cart Drawer */}
      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        cartItems={cart}
        onUpdateQuantity={handleUpdateQuantity}
        onRemoveItem={handleRemoveCartItem}
        onCheckout={handleApplyCheckoutCodeInfo}
        isDarkMode={isDarkMode}
        coupons={coupons}
      />

      {/* Side Wishlist Favorites Drawer */}
      <FavoritesDrawer
        isOpen={isFavoritesOpen}
        onClose={() => setIsFavoritesOpen(false)}
        favorites={favorites}
        onToggleFavorite={handleToggleFavorite}
        onAddToCart={(prod, size, col) => handleAddToCart(prod, size, col, 1)}
        isDarkMode={isDarkMode}
      />

      {/* Product Quick View Inspection Popup Modal */}
      <QuickViewModal
        isOpen={quickViewProduct !== null}
        onClose={() => setQuickViewProduct(null)}
        product={quickViewProduct}
        onAddToCart={(prod, size, col, qty) => handleAddToCart(prod, size, col, qty)}
        onToggleFavorite={handleToggleFavorite}
        isFavorite={quickViewProduct ? favorites.some((f) => f.id === quickViewProduct.id) : false}
        isDarkMode={isDarkMode}
      />

      {/* Purchasing Step-by-Step Simulator Modal */}
      <CheckoutSimulator
        isOpen={isCheckoutOpen}
        onClose={() => setIsCheckoutOpen(false)}
        cartItems={cart}
        discountPercent={discountPercent}
        couponCode={appliedCoupon}
        onCheckoutSuccess={handleCheckoutSuccess}
        isDarkMode={isDarkMode}
        onOpenTracking={(id) => openTracking(id)}
      />

      {/* Admin Panel Drawer Overlay — solo accesible para role === 'admin' */}
      <AnimatePresence>
        {isAdminOpen && currentUser?.role === 'admin' && (
          <React.Suspense fallback={null}>
            <AdminPanel
              isOpen={isAdminOpen}
              onClose={() => setIsAdminOpen(false)}
            products={products}
            setProducts={setProducts}
            orders={orders}
            setOrders={setOrders}
            isDarkMode={isDarkMode}
            showToast={showToast}
            companyConfig={companyConfig}
            onUpdateCompanyConfig={handleUpdateCompanyConfig}
            onAddProduct={addProduct}
            onUpdateProductPrice={updateProductPrice}
            onUpdateProduct={updateProduct}
            onDeleteProduct={deleteProduct}
            onUpdateOrderStatus={updateOrderStatus}
            onDeleteOrder={deleteOrder}
            onMarkAllNotificationsRead={markAllNotificationsRead}
            coupons={coupons}
            setCoupons={setCoupons}
            onAddCoupon={addCoupon}
            onToggleCoupon={toggleCoupon}
            onDeleteCoupon={deleteCoupon}
            onNewOrderNotification={(order: { id: string; customerName: string; total: number; items?: { name: string; qty: number }[]; city?: string }) => {
              const nowTime = new Date();
              const timeStr = nowTime.toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' });
              const dateStr = nowTime.toLocaleDateString('es-CO', { day: '2-digit', month: 'short' });

              // 1. HTML5 System Notification
              if ('Notification' in window && Notification.permission === 'granted') {
                try {
                  new Notification('📦 Nuevo Pedido Simulado', {
                    body: `Orden #${order.id} recibida a las ${timeStr}.\nCliente: ${order.customerName}\nTotal: $${Math.round(order.total).toLocaleString('es-CO')} COP`,
                    requireInteraction: false
                  });
                } catch (err) {
                  console.warn('Native notification error:', err);
                }
              }

              // 2. Simulated Desktop Banner
              setActiveAdminNotification({
                id: Math.random().toString(),
                orderId: order.id,
                time: timeStr,
                customerName: order.customerName,
                total: order.total,
                timestamp: dateStr,
                items: order.items,
                city: order.city,
              });

              // Play system alert sound
              setTimeout(() => {
                playAlertChime();
              }, 300);
            }}
          />
          </React.Suspense>
        )}
      </AnimatePresence>

      {/* Interactive Review addition modal */}
      <AnimatePresence>
        {isReviewModalOpen && (
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-start md:items-center justify-center p-4 overflow-y-auto">
            <motion.div
              className={`my-auto p-6 rounded-none shadow-none max-w-md w-full relative border text-left ${
                isDarkMode ? 'bg-[#0E0E0E] text-white border-white/10' : 'bg-white text-neutral-900 border-neutral-200'
              }`}
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
            >
              <button
                onClick={() => setIsReviewModalOpen(false)}
                className="absolute top-4 right-4 text-neutral-500 hover:text-white transition-colors"
              >
                <X size={16} />
              </button>

              <h3 className="text-lg font-display font-black uppercase mb-4 flex items-center gap-2 tracking-wider">
                <MessageSquare className="text-orange-electric" size={18} />
                Agregar Testimonio VIP
              </h3>

              <form onSubmit={handleCreateReview} className="space-y-4">
                <div>
                  <label className="block text-[10px] font-black uppercase tracking-widest text-neutral-400 mb-1">Nombre Completo *</label>
                  <input
                    type="text"
                    required
                    placeholder="p. ej. Mateo Fernández"
                    value={newReviewAuthor}
                    onChange={(e) => setNewReviewAuthor(e.target.value)}
                    className="w-full p-2.5 text-xs bg-transparent border border-white/10 focus:outline-none focus:border-orange-electric rounded-none text-current"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-black uppercase tracking-widest text-[#999] mb-1">Cargo o Rol Personalizado</label>
                  <input
                    type="text"
                    placeholder="p. ej. Estudiante de Arquitectura / Fan de Sneakers"
                    value={newReviewRole}
                    onChange={(e) => setNewReviewRole(e.target.value)}
                    className="w-full p-2.5 text-xs bg-transparent border border-white/10 focus:outline-none focus:border-orange-electric rounded-none text-current"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-black uppercase tracking-widest text-[#999] mb-1">Puntuación de estrellas</label>
                  <div className="flex gap-1 items-center py-1">
                    {[1, 2, 3, 4, 5].map((idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setNewReviewRating(idx)}
                        className="text-orange-electric hover:scale-110 transition-transform"
                      >
                        <Star size={20} fill={idx <= newReviewRating ? 'currentColor' : 'none'} />
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-black uppercase tracking-widest text-[#999] mb-1">Comentario *</label>
                  <textarea
                    required
                    rows={3}
                    placeholder="Cuéntanos tu experiencia premium con las prendas VÉRTICE..."
                    value={newReviewComment}
                    onChange={(e) => setNewReviewComment(e.target.value)}
                    className="w-full p-2.5 text-xs bg-transparent border border-white/10 focus:outline-none focus:border-orange-electric rounded-none text-current"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-3 bg-orange-electric hover:bg-[#e15e00] text-white text-xs font-display font-black uppercase tracking-widest rounded-none transition-colors duration-200"
                >
                  Publicar Comentario
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Client-side Order Tracking Modal Overlay */}
      <OrderTrackingModal
        isOpen={isTrackingOpen}
        onClose={() => { setIsTrackingOpen(false); setTrackingOrderId(undefined); }}
        orders={orders}
        isDarkMode={isDarkMode}
        showToast={showToast}
        initialOrderId={trackingOrderId}
      />

      {/* Falling Confetti shower on order success */}
      <ConfettiEffect active={isConfettiActive} />

      {/* Auth Modal — clientes */}
      <AuthModal
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
        isDarkMode={isDarkMode}
        onAuthSuccess={(user: UserType) => {
          setCurrentUser(user);
          showToast(`¡Bienvenido, ${user.name.split(' ')[0]}! 🎉`, 'success');
        }}
        initialMode={authMode}
      />

      {/* Admin Login Modal — acceso exclusivo al panel */}
      <AdminLoginModal
        isOpen={isAdminLoginOpen}
        onClose={() => setIsAdminLoginOpen(false)}
        isDarkMode={isDarkMode}
        onAuthSuccess={(user: UserType) => {
          setCurrentUser(user);
          showToast(`Bienvenido al panel, ${user.name.split(' ')[0]}.`, 'success');
          navigate('/admin');
        }}
      />

      {/* Admin Desktop-Simulated Notification Toast Popup — solo visible para admins */}
      {currentUser?.role === 'admin' && (
        <AdminDesktopNotification
          notification={activeAdminNotification}
          onClose={() => setActiveAdminNotification(null)}
          onAction={() => {
            if (currentUser?.role === 'admin') setIsAdminOpen(true);
          }}
          isDarkMode={isDarkMode}
        />
      )}

      {/* Floating Customer Support Channel Chat Widget */}
      <FloatingChat isDarkMode={isDarkMode} />

      {/* Back to top button */}
      <BackToTop isDarkMode={isDarkMode} />
    </div>
  );
}
