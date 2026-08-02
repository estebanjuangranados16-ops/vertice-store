import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowLeft,
  Star,
  ShoppingBag,
  Heart,
  Share2,
  Shield,
  Truck,
  RefreshCw,
  ChevronRight,
  ZoomIn,
  Minus,
  Plus,
  CheckCircle,
  X,
  Ruler,
} from 'lucide-react';
import { Product, Review, User as UserType } from '../types';
import { formatCurrency } from '../utils';
import { useMetaTags } from '../hooks/useMetaTags';

// ─── Types ────────────────────────────────────────────────────────────────────

interface ProductDetailPageProps {
  product: Product;
  relatedProducts: Product[];
  reviews: Review[];
  isDarkMode: boolean;
  isFavorite: boolean;
  onBack: () => void;
  onAddToCart: (product: Product, size: string, color: string, qty: number) => void;
  onToggleFavorite: (product: Product) => void;
  onOpenProduct: (product: Product) => void;
  showToast: (message: string, type: 'success' | 'info' | 'error') => void;
  cartCount: number;
  favoritesCount: number;
  currentUser: UserType | null;
  onOpenCart: () => void;
  onOpenFavorites: () => void;
  onOpenAuth: (mode: 'login' | 'register') => void;
  onOpenAdmin: () => void;
  onLogout: () => void;
  onToggleDarkMode: () => void;
  onOpenTracking: () => void;
  allProducts: Product[];
  // Navbar externo — cuando se pasa, no se renderiza el navbar interno
  externalNavbar?: React.ReactNode;
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function ProductDetailPage({
  product,
  relatedProducts,
  reviews,
  isDarkMode,
  isFavorite,
  onBack,
  onAddToCart,
  onToggleFavorite,
  onOpenProduct,
  showToast,
  cartCount,
  favoritesCount,
  currentUser,
  onOpenCart,
  onOpenFavorites,
  onOpenAuth,
  onOpenAdmin,
  onLogout,
  onToggleDarkMode,
  onOpenTracking,
  allProducts,
  externalNavbar,
}: ProductDetailPageProps) {
  const [selectedSize, setSelectedSize] = useState(product.sizes[0] ?? '');
  const [selectedColor, setSelectedColor] = useState(product.colors[0]?.name ?? '');
  const [quantity, setQuantity] = useState(1);
  const [activeTab, setActiveTab] = useState<'descripcion' | 'materiales' | 'envio' | 'reseñas'>('descripcion');
  const [activeImage, setActiveImage] = useState(product.image);
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [addedToCart, setAddedToCart] = useState(false);
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);

  useEffect(() => {
    setSelectedSize(product.sizes[0] ?? '');
    setSelectedColor(product.colors[0]?.name ?? '');
    setQuantity(1);
    setActiveImage(product.image);
    setAddedToCart(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [product.id]);

  // SEO meta tags
  useMetaTags({
    title: product.name,
    description: product.description,
    image: product.image,
    url: `/product/${product.id}`,
    type: 'product',
    price: product.price,
  });

  // Image gallery: main + images[] from DB + hover fallback (deduplicated)
  const images = Array.from(new Set([
    product.image,
    ...(product.images ?? []),
    ...(product.hoverImage ? [product.hoverImage] : []),
  ])).filter(Boolean);

  const handleAddToCart = () => {
    if (!selectedSize) {
      showToast('Selecciona una talla antes de añadir al carrito', 'error');
      return;
    }
    onAddToCart(product, selectedSize, selectedColor, quantity);
    setAddedToCart(true);
    setTimeout(() => setAddedToCart(false), 2500);
  };

  const handleShare = () => {
    if (navigator.share) {
      navigator.share({
        title: product.name,
        text: product.description,
        url: window.location.href,
      }).catch(() => {});
    } else {
      navigator.clipboard.writeText(window.location.href);
      showToast('Enlace copiado al portapapeles', 'success');
    }
  };

  const discountPct = product.previousPrice
    ? Math.round(((product.previousPrice - product.price) / product.previousPrice) * 100)
    : null;

  const productReviews = reviews.slice(0, 3);
  const avgRating = productReviews.length
    ? productReviews.reduce((s, r) => s + r.rating, 0) / productReviews.length
    : product.rating;

  const base = `text-xs rounded-none border focus:outline-none focus:border-orange-electric transition-colors`;
  const tabCls = (t: string) =>
    `pb-2.5 px-1 text-[11px] font-display font-bold uppercase tracking-wider border-b-2 transition-colors whitespace-nowrap ${
      activeTab === t
        ? 'border-orange-electric text-orange-electric'
        : `border-transparent ${isDarkMode ? 'text-neutral-400 hover:text-white' : 'text-neutral-500 hover:text-neutral-900'}`
    }`;

  return (
    <div className={`min-h-screen ${isDarkMode ? 'bg-[#0A0A0A] text-white' : 'bg-white text-neutral-900'}`}>

      {/* Navbar externo (del App) o navbar propio como fallback */}
      {externalNavbar ?? null}

      {/* ── Breadcrumb ── */}
      <div className={`border-b px-4 py-2.5 ${isDarkMode ? 'border-white/6' : 'border-neutral-100'}`}>
        <div className="max-w-7xl mx-auto flex items-center gap-1.5 text-[10px] font-mono">
          <button onClick={onBack} className={`transition-colors ${isDarkMode ? 'text-neutral-500 hover:text-white' : 'text-neutral-400 hover:text-neutral-900'}`}>
            <ArrowLeft size={12} className="inline mr-0.5" />Inicio
          </button>
          <ChevronRight size={9} className={isDarkMode ? 'text-neutral-700' : 'text-neutral-300'} />
          <button onClick={onBack} className={`transition-colors ${isDarkMode ? 'text-neutral-500 hover:text-white' : 'text-neutral-400 hover:text-neutral-900'}`}>
            {product.category}
          </button>
          <ChevronRight size={9} className={isDarkMode ? 'text-neutral-700' : 'text-neutral-300'} />
          <span className={`truncate ${isDarkMode ? 'text-neutral-400' : 'text-neutral-600'}`}>{product.name}</span>
        </div>
      </div>

      {/* ── Main content ── */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-12">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-14">

          {/* ── LEFT: Image Gallery ── */}
          <div className="space-y-3">
            {/* Main image */}
            <div
              className="relative overflow-hidden aspect-[4/5] group cursor-zoom-in bg-neutral-100"
              onClick={() => setLightboxOpen(true)}
            >
              <motion.img
                key={activeImage}
                src={activeImage}
                alt={product.name}
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
                initial={{ opacity: 0, scale: 1.03 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.35 }}
              />

              {/* Gradient overlay */}
              <div className="absolute inset-0 bg-gradient-to-t from-black/20 via-transparent to-transparent" />

              {/* Tags */}
              <div className="absolute top-4 left-4 flex flex-wrap gap-1.5 pointer-events-none">
                {product.tags.map((tag) => (
                  <span key={tag} className="px-2 py-0.5 text-[9px] font-display font-black tracking-widest bg-orange-electric text-white uppercase">
                    {tag}
                  </span>
                ))}
                {discountPct && (
                  <span className="px-2 py-0.5 text-[9px] font-display font-black bg-emerald-500 text-white uppercase">
                    −{discountPct}%
                  </span>
                )}
              </div>

              {/* Zoom hint */}
              <div className="absolute bottom-4 right-4 p-2 bg-black/60 text-white opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
                <ZoomIn size={16} />
              </div>
            </div>

            {/* Thumbnail strip */}
            {images.length > 1 && (
              <div className="flex gap-2">
                {images.map((img, i) => (
                  <button
                    key={i}
                    onClick={() => setActiveImage(img)}
                    className={`w-16 h-20 overflow-hidden flex-shrink-0 border-2 transition-all ${
                      activeImage === img ? 'border-orange-electric' : 'border-transparent opacity-60 hover:opacity-100'
                    }`}
                  >
                    <img src={img} alt="" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* ── RIGHT: Product Info ── */}
          <div className="flex flex-col gap-5">
            {/* Category & rating */}
            <div className="flex items-center justify-between">
              <span className={`text-[10px] uppercase tracking-widest font-display font-bold ${
                isDarkMode ? 'text-neutral-500' : 'text-neutral-400'
              }`}>
                {product.category}
              </span>
              <div className="flex items-center gap-1.5">
                {[1, 2, 3, 4, 5].map((i) => (
                  <Star
                    key={i}
                    size={13}
                    className={i <= Math.floor(avgRating) ? 'fill-amber-400 text-amber-400' : 'text-neutral-300'}
                  />
                ))}
                <span className={`text-xs font-medium ${isDarkMode ? 'text-neutral-400' : 'text-neutral-500'}`}>
                  {avgRating.toFixed(1)} ({product.reviewsCount})
                </span>
              </div>
            </div>

            {/* Name */}
            <h1 className="text-2xl sm:text-3xl font-display font-black tracking-tight leading-tight uppercase">
              {product.name}
            </h1>

            {/* Price */}
            <div className="flex items-center gap-3">
              <span className="text-2xl font-black text-orange-electric font-display">
                {formatCurrency(product.price)}
              </span>
              {product.previousPrice && (
                <>
                  <span className={`text-base line-through ${isDarkMode ? 'text-neutral-600' : 'text-neutral-400'}`}>
                    {formatCurrency(product.previousPrice)}
                  </span>
                  <span className="text-xs font-black text-emerald-500 bg-emerald-500/10 px-2 py-0.5">
                    −{discountPct}% OFF
                  </span>
                </>
              )}
            </div>

            {/* Color selector */}
            <div>
              <span className={`block text-[11px] font-black uppercase tracking-widest mb-2 ${
                isDarkMode ? 'text-neutral-400' : 'text-neutral-500'
              }`}>
                Color: <span className={isDarkMode ? 'text-white' : 'text-neutral-900'}>{selectedColor}</span>
              </span>
              <div className="flex items-center gap-2.5">
                {product.colors.map((c) => (
                  <button
                    key={c.name}
                    title={c.name}
                    onClick={() => setSelectedColor(c.name)}
                    className={`w-7 h-7 rounded-full transition-all duration-200 ${c.class} ${
                      selectedColor === c.name
                        ? 'ring-2 ring-orange-electric ring-offset-2 ring-offset-[var(--bg)] scale-110'
                        : 'opacity-80 hover:opacity-100 hover:scale-105'
                    }`}
                    style={{ '--bg': isDarkMode ? '#0A0A0A' : '#ffffff' } as React.CSSProperties}
                  />
                ))}
              </div>
            </div>

            {/* Size selector */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className={`text-[11px] font-black uppercase tracking-widest ${
                  isDarkMode ? 'text-neutral-400' : 'text-neutral-500'
                }`}>
                  Talla
                </span>
                <button
                  onClick={() => setSizeGuideOpen(true)}
                  className="text-[11px] text-orange-electric underline decoration-dotted flex items-center gap-1"
                >
                  <Ruler size={11} />
                  Guía de tallas
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {product.sizes.map((size) => (
                  <button
                    key={size}
                    onClick={() => setSelectedSize(size)}
                    className={`min-w-[44px] h-11 px-3 flex items-center justify-center text-xs font-bold transition-all duration-200 border ${
                      selectedSize === size
                        ? 'bg-orange-electric border-orange-electric text-white font-black'
                        : isDarkMode
                        ? 'bg-transparent border-white/10 text-neutral-300 hover:border-white/30'
                        : 'bg-white border-neutral-200 text-neutral-700 hover:border-neutral-400'
                    }`}
                  >
                    {size}
                  </button>
                ))}
              </div>
            </div>

            {/* Quantity + Add to cart */}
            <div className="flex items-center gap-3 pt-2">
              {/* Quantity */}
              <div className={`flex items-center border h-12 ${isDarkMode ? 'border-white/10 bg-[#121212]' : 'border-neutral-200 bg-neutral-50'}`}>
                <button
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  className={`w-10 h-full flex items-center justify-center transition-colors ${isDarkMode ? 'text-neutral-400 hover:text-white' : 'text-neutral-500 hover:text-neutral-900'}`}
                >
                  <Minus size={14} />
                </button>
                <span className="w-10 text-center text-sm font-bold">{quantity}</span>
                <button
                  onClick={() => setQuantity(quantity + 1)}
                  className={`w-10 h-full flex items-center justify-center transition-colors ${isDarkMode ? 'text-neutral-400 hover:text-white' : 'text-neutral-500 hover:text-neutral-900'}`}
                >
                  <Plus size={14} />
                </button>
              </div>

              {/* Add to cart */}
              <motion.button
                onClick={handleAddToCart}
                whileTap={{ scale: 0.97 }}
                className={`flex-1 h-12 flex items-center justify-center gap-2 text-xs font-display font-black uppercase tracking-widest transition-all duration-300 ${
                  addedToCart
                    ? 'bg-emerald-500 text-white'
                    : 'bg-orange-electric hover:bg-[#e05e00] text-white'
                }`}
              >
                {addedToCart ? (
                  <>
                    <CheckCircle size={15} />
                    ¡Añadido!
                  </>
                ) : (
                  <>
                    <ShoppingBag size={15} />
                    Añadir al carrito
                  </>
                )}
              </motion.button>

              {/* Favorite */}
              <button
                onClick={() => onToggleFavorite(product)}
                className={`h-12 w-12 flex items-center justify-center border transition-all duration-200 ${
                  isFavorite
                    ? 'bg-orange-electric border-orange-electric text-white'
                    : isDarkMode
                    ? 'border-white/10 text-neutral-400 hover:border-white/30 hover:text-white'
                    : 'border-neutral-200 text-neutral-500 hover:border-neutral-400'
                }`}
                title={isFavorite ? 'Quitar de favoritos' : 'Añadir a favoritos'}
              >
                <Heart size={16} fill={isFavorite ? 'currentColor' : 'none'} />
              </button>

              {/* Share */}
              <button
                onClick={handleShare}
                className={`h-12 w-12 flex items-center justify-center border transition-all duration-200 ${
                  isDarkMode
                    ? 'border-white/10 text-neutral-400 hover:border-white/30 hover:text-white'
                    : 'border-neutral-200 text-neutral-500 hover:border-neutral-400'
                }`}
                title="Compartir"
              >
                <Share2 size={16} />
              </button>
            </div>

            {/* Trust badges */}
            <div className={`grid grid-cols-3 gap-3 p-4 border ${isDarkMode ? 'border-white/6 bg-white/2' : 'border-neutral-100 bg-neutral-50'}`}>
              {[
                { icon: <Truck size={14} />, label: 'Envío express' },
                { icon: <RefreshCw size={14} />, label: 'Cambios 30 días' },
                { icon: <Shield size={14} />, label: 'Garantía VIP' },
              ].map(({ icon, label }) => (
                <div key={label} className={`flex flex-col items-center gap-1.5 text-center ${isDarkMode ? 'text-neutral-400' : 'text-neutral-500'}`}>
                  <span className="text-orange-electric">{icon}</span>
                  <span className="text-[10px] font-medium leading-tight">{label}</span>
                </div>
              ))}
            </div>

            {/* Tabs */}
            <div>
              <div className={`flex items-center gap-5 border-b overflow-x-auto ${isDarkMode ? 'border-white/8' : 'border-neutral-200'}`}>
                {(['descripcion', 'materiales', 'envio', 'reseñas'] as const).map((t) => (
                  <button key={t} onClick={() => setActiveTab(t)} className={tabCls(t)}>
                    {t === 'reseñas' ? `Reseñas (${productReviews.length})` : t.charAt(0).toUpperCase() + t.slice(1)}
                  </button>
                ))}
              </div>

              <AnimatePresence mode="wait">
                <motion.div
                  key={activeTab}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.18 }}
                  className={`pt-4 text-sm leading-relaxed ${isDarkMode ? 'text-neutral-400' : 'text-neutral-600'}`}
                >
                  {activeTab === 'descripcion' && <p>{product.description}</p>}
                  {activeTab === 'materiales' && (
                    <ul className="space-y-2 list-none">
                      {[
                        'Fibras sustentables certificadas (Lino orgánico / Algodón Pima).',
                        'Tratamiento de teñido ecológico libre de carbono pesado.',
                        'Cremalleras reforzadas YKK de acero inoxidable satinado.',
                        'Lavar a mano o máquina ciclo delicado en agua fría.',
                      ].map((item) => (
                        <li key={item} className="flex items-start gap-2.5 text-xs">
                          <span className="text-orange-electric mt-0.5 flex-shrink-0">→</span>
                          {item}
                        </li>
                      ))}
                    </ul>
                  )}
                  {activeTab === 'envio' && (
                    <div className="space-y-3 text-xs">
                      <p>Envío Express Nacional (24-48h) e Internacional (5-7 días). Cambios gratuitos durante los primeros 30 días posteriores a la recepción.</p>
                      <p>VÉRTICE garantiza reembolsos íntegros ante defectos de confección. Despacho vía Servientrega o Coordinadora con guía de seguimiento en tiempo real.</p>
                    </div>
                  )}
                  {activeTab === 'reseñas' && (
                    <div className="space-y-4">
                      {productReviews.length === 0 ? (
                        <p className="text-xs">Aún no hay reseñas para este producto.</p>
                      ) : (
                        productReviews.map((review) => (
                          <div key={review.id} className={`p-4 border ${isDarkMode ? 'border-white/6' : 'border-neutral-100'}`}>
                            <div className="flex items-start gap-3 mb-2">
                              <img
                                src={review.avatar}
                                alt={review.author}
                                className="w-8 h-8 rounded-full object-cover flex-shrink-0"
                                referrerPolicy="no-referrer"
                              />
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-xs font-bold truncate">{review.author}</span>
                                  <div className="flex items-center gap-0.5 flex-shrink-0">
                                    {[1, 2, 3, 4, 5].map((s) => (
                                      <Star key={s} size={10} className={s <= review.rating ? 'fill-amber-400 text-amber-400' : 'text-neutral-300'} />
                                    ))}
                                  </div>
                                </div>
                                <p className={`text-[10px] ${isDarkMode ? 'text-neutral-500' : 'text-neutral-400'}`}>
                                  {review.role} · {review.date}
                                </p>
                              </div>
                            </div>
                            <p className="text-xs leading-relaxed">{review.comment}</p>
                          </div>
                        ))
                      )}
                    </div>
                  )}
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </div>

        {/* ── Related Products ── */}
        {relatedProducts.length > 0 && (
          <section className={`mt-16 pt-12 border-t ${isDarkMode ? 'border-white/6' : 'border-neutral-100'}`}>
            <div className="flex items-center justify-between mb-8">
              <div>
                <span className="block text-[10px] font-mono font-black uppercase tracking-widest text-orange-electric mb-1">
                  También te puede interesar
                </span>
                <h2 className="text-xl font-display font-black uppercase tracking-tight">
                  Productos Relacionados
                </h2>
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
              {relatedProducts.slice(0, 4).map((p) => (
                <button
                  key={p.id}
                  onClick={() => onOpenProduct(p)}
                  className="group text-left"
                >
                  <div className="relative overflow-hidden aspect-[3/4] bg-neutral-100 mb-3">
                    <img
                      src={p.image}
                      alt={p.name}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      referrerPolicy="no-referrer"
                      loading="lazy"
                    />
                    <div className="absolute top-2 left-2 flex flex-wrap gap-1">
                      {p.tags.slice(0, 1).map((tag) => (
                        <span key={tag} className="px-1.5 py-0.5 text-[8px] font-black bg-orange-electric text-white uppercase">
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                  <h3 className={`text-xs font-bold leading-snug mb-1 line-clamp-2 ${isDarkMode ? 'text-white' : 'text-neutral-900'}`}>
                    {p.name}
                  </h3>
                  <span className="text-sm font-black text-orange-electric">{formatCurrency(p.price)}</span>
                </button>
              ))}
            </div>
          </section>
        )}
      </div>

      {/* ── Lightbox ── */}
      <AnimatePresence>
        {lightboxOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[80] bg-black/95 flex items-center justify-center p-4"
            onClick={() => setLightboxOpen(false)}
          >
            <motion.img
              src={activeImage}
              alt={product.name}
              initial={{ scale: 0.9 }}
              animate={{ scale: 1 }}
              className="max-w-full max-h-full object-contain"
              referrerPolicy="no-referrer"
              onClick={(e) => e.stopPropagation()}
            />
            <button
              onClick={() => setLightboxOpen(false)}
              className="absolute top-4 right-4 text-white/70 hover:text-white p-2"
            >
              ✕
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Size Guide Modal ── */}
      <AnimatePresence>
        {sizeGuideOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[90] bg-black/80 flex items-center justify-center p-4"
            onClick={() => setSizeGuideOpen(false)}
          >
            <motion.div
              initial={{ scale: 0.93, y: 20, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.93, y: 20, opacity: 0 }}
              transition={{ type: 'spring', damping: 26, stiffness: 240 }}
              className={`relative w-full max-w-lg border shadow-2xl overflow-hidden ${
                isDarkMode ? 'bg-[#0E0E0E] border-white/10 text-white' : 'bg-white border-neutral-200 text-neutral-900'
              }`}
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header */}
              <div className={`flex items-center justify-between px-6 py-4 border-b ${isDarkMode ? 'border-white/8' : 'border-neutral-100'}`}>
                <div className="flex items-center gap-2">
                  <Ruler size={16} className="text-orange-electric" />
                  <span className="text-sm font-display font-black uppercase tracking-widest">Guía de Tallas</span>
                </div>
                <button
                  onClick={() => setSizeGuideOpen(false)}
                  className={`p-1.5 transition-colors ${isDarkMode ? 'text-neutral-400 hover:text-white' : 'text-neutral-400 hover:text-neutral-900'}`}
                >
                  <X size={16} />
                </button>
              </div>

              {/* Table */}
              <div className="p-6 overflow-x-auto">
                <p className={`text-xs mb-4 ${isDarkMode ? 'text-neutral-400' : 'text-neutral-500'}`}>
                  Medidas en centímetros. Para un ajuste perfecto, toma tus medidas corporales antes de elegir.
                </p>
                <table className="w-full text-xs border-collapse">
                  <thead>
                    <tr className={`${isDarkMode ? 'bg-white/5' : 'bg-neutral-50'}`}>
                      {['Talla', 'Pecho', 'Cintura', 'Cadera', 'Largo'].map((h) => (
                        <th key={h} className={`px-3 py-2.5 text-left font-black uppercase tracking-wider text-[10px] border-b ${
                          isDarkMode ? 'border-white/8 text-neutral-400' : 'border-neutral-200 text-neutral-500'
                        }`}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {[
                      { talla: 'XS', pecho: '82–86', cintura: '62–66', cadera: '88–92', largo: '66' },
                      { talla: 'S',  pecho: '87–91', cintura: '67–71', cadera: '93–97', largo: '68' },
                      { talla: 'M',  pecho: '92–96', cintura: '72–76', cadera: '98–102', largo: '70' },
                      { talla: 'L',  pecho: '97–102', cintura: '77–82', cadera: '103–108', largo: '72' },
                      { talla: 'XL', pecho: '103–108', cintura: '83–88', cadera: '109–114', largo: '74' },
                      { talla: 'XXL', pecho: '109–116', cintura: '89–96', cadera: '115–122', largo: '76' },
                    ].map((row, i) => (
                      <tr key={row.talla} className={`border-b transition-colors ${
                        isDarkMode
                          ? `${i % 2 === 0 ? '' : 'bg-white/2'} border-white/6 hover:bg-white/4`
                          : `${i % 2 === 0 ? '' : 'bg-neutral-50/60'} border-neutral-100 hover:bg-orange-electric/5`
                      }`}>
                        <td className="px-3 py-2.5 font-black text-orange-electric">{row.talla}</td>
                        <td className="px-3 py-2.5">{row.pecho}</td>
                        <td className="px-3 py-2.5">{row.cintura}</td>
                        <td className="px-3 py-2.5">{row.cadera}</td>
                        <td className="px-3 py-2.5">{row.largo}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <p className={`text-[10px] mt-4 leading-relaxed ${isDarkMode ? 'text-neutral-600' : 'text-neutral-400'}`}>
                  ¿Estás entre dos tallas? Elige la mayor para un fit holgado o la menor para un fit ceñido. Consulta al soporte si necesitas asesoría personalizada.
                </p>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
