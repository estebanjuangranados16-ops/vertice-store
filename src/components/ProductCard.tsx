import React, { useState } from 'react';
import { Product } from '../types';
import { Star, Eye, ShoppingBag, Heart, Share2, Check } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { formatCurrency } from '../utils';

interface ProductCardProps {
  product: Product;
  onAddToCart: (product: Product, size: string, color: string) => void;
  onQuickBuy?: (product: Product, size: string, color: string) => void;
  onToggleFavorite: (product: Product) => void;
  isFavorite: boolean;
  onOpenQuickView: (product: Product) => void;
  isDarkMode: boolean;
}

export default function ProductCard({
  product,
  onAddToCart,
  onQuickBuy,
  onToggleFavorite,
  isFavorite,
  onOpenQuickView,
  isDarkMode,
}: ProductCardProps) {
  const [copied, setCopied] = useState(false);
  const [imgLoaded, setImgLoaded] = useState(false);
  const [isHovered, setIsHovered] = useState(false);

  // Mini selector state — shown in the hover overlay before adding to cart
  const [selectorOpen, setSelectorOpen] = useState(false);
  const [selectedSize, setSelectedSize] = useState(product.sizes[0] || '');
  const [selectedColor, setSelectedColor] = useState(product.colors[0]?.name || '');

  // Discount badge
  const discountPct = product.previousPrice
    ? Math.round(((product.previousPrice - product.price) / product.previousPrice) * 100)
    : null;

  const handleShare = (e: React.MouseEvent) => {
    e.stopPropagation();
    const shareUrl = `${window.location.origin}/product/${product.id}`;
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(shareUrl)
        .then(() => { setCopied(true); setTimeout(() => setCopied(false), 2000); })
        .catch(() => fallbackCopy(shareUrl));
    } else {
      fallbackCopy(shareUrl);
    }
  };

  const fallbackCopy = (text: string) => {
    const el = document.createElement('textarea');
    el.value = text;
    el.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
    document.body.appendChild(el);
    el.focus();
    el.select();
    try { document.execCommand('copy'); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch {}
    document.body.removeChild(el);
  };

  return (
    <motion.div
      onClick={() => onOpenQuickView(product)}
      role="button"
      tabIndex={0}
      aria-label={`Ver ${product.name}, ${formatCurrency(product.price)}`}
      onKeyDown={(e) => e.key === 'Enter' && onOpenQuickView(product)}
      className={`group relative flex flex-col h-full overflow-hidden transition-all duration-300 border cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-electric ${
        isDarkMode
          ? 'bg-[#0F0F0F] border-white/10 hover:border-orange-electric'
          : 'bg-white border-neutral-200 hover:border-orange-electric'
      }`}
      initial={{ opacity: 0, y: 40 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.5, ease: 'easeOut' }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => { setIsHovered(false); setSelectorOpen(false); }}
    >
      {/* ── Image area ── */}
      <div className="relative aspect-[3/4] overflow-hidden bg-neutral-100 dark:bg-neutral-900">

        {/* Skeleton shimmer while loading */}
        {!imgLoaded && (
          <div className={`absolute inset-0 animate-pulse ${isDarkMode ? 'bg-neutral-800' : 'bg-neutral-200'}`}>
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent -translate-x-full animate-[shimmer_1.4s_infinite]" />
          </div>
        )}

        {/* Tag badges */}
        <div className="absolute top-3 left-3 z-10 flex flex-col gap-1.5 pointer-events-none">
          {product.tags.map((tag) => (
            <span
              key={tag}
              className="px-2 py-0.5 text-[9px] font-display font-black tracking-widest bg-orange-electric text-white uppercase"
            >
              {tag}
            </span>
          ))}
        </div>

        {/* Right column: discount badge + action buttons (stacked, no overlap) */}
        <div className="absolute top-3 right-3 z-10 flex flex-col items-end gap-2">

          {/* Discount badge — always visible when present */}
          {discountPct && (
            <div className="bg-emerald-500 text-white text-[9px] font-black px-1.5 py-0.5 pointer-events-none self-end">
              −{discountPct}%
            </div>
          )}

          {/* Action buttons — slide in from right on desktop hover */}
          <div className="flex flex-col gap-2">
            {/* Favorite */}
            <button
              onClick={(e) => { e.stopPropagation(); onToggleFavorite(product); }}
              aria-label={isFavorite ? 'Quitar de favoritos' : 'Añadir a favoritos'}
              className={`p-2.5 transition-all duration-250 lg:translate-x-3 lg:opacity-0 lg:group-hover:translate-x-0 lg:group-hover:opacity-100 ${
                isFavorite
                  ? 'bg-orange-electric text-white'
                  : isDarkMode
                  ? 'bg-black/90 text-white hover:bg-orange-electric border border-white/10'
                  : 'bg-white text-neutral-900 hover:bg-orange-electric hover:text-white border border-neutral-200'
              }`}
            >
              <Heart size={15} fill={isFavorite ? 'currentColor' : 'none'} />
            </button>

            {/* Quick view */}
            <button
              onClick={(e) => { e.stopPropagation(); onOpenQuickView(product); }}
              aria-label="Vista detallada del producto"
              className={`p-2.5 transition-all duration-250 delay-75 lg:translate-x-3 lg:opacity-0 lg:group-hover:translate-x-0 lg:group-hover:opacity-100 ${
                isDarkMode
                  ? 'bg-black/90 text-white hover:bg-orange-electric border border-white/10'
                  : 'bg-white text-neutral-900 hover:bg-orange-electric hover:text-white border border-neutral-200'
              }`}
            >
              <Eye size={15} />
            </button>

            {/* Share */}
            <div className="relative">
              <AnimatePresence>
                {copied && (
                  <motion.span
                    initial={{ opacity: 0, x: 8 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 8 }}
                    className="absolute right-full mr-2 top-1/2 -translate-y-1/2 px-2 py-1 bg-orange-electric text-white text-[9px] font-mono font-black uppercase whitespace-nowrap pointer-events-none"
                  >
                    ¡Copiado!
                  </motion.span>
                )}
              </AnimatePresence>
              <button
                onClick={handleShare}
                aria-label="Copiar enlace del producto"
                className={`p-2.5 transition-all duration-250 delay-150 lg:translate-x-3 lg:opacity-0 lg:group-hover:translate-x-0 lg:group-hover:opacity-100 ${
                  copied
                    ? 'bg-orange-electric text-white'
                    : isDarkMode
                    ? 'bg-black/90 text-white hover:bg-orange-electric border border-white/10'
                    : 'bg-white text-neutral-900 hover:bg-orange-electric hover:text-white border border-neutral-200'
                }`}
              >
                {copied ? <Check size={15} /> : <Share2 size={15} />}
              </button>
            </div>
          </div>
        </div>

        {/* Product image */}
        <img
          src={product.image}
          alt={product.name}
          loading="lazy"
          onLoad={() => setImgLoaded(true)}
          className={`w-full h-full object-cover transition-all duration-700 group-hover:scale-105 ${imgLoaded ? 'opacity-100' : 'opacity-0'}`}
          referrerPolicy="no-referrer"
        />

        {/* Quick-add bottom overlay — shows mini selector then adds to cart */}
        <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/95 via-black/60 to-transparent translate-y-0 lg:translate-y-full lg:group-hover:translate-y-0 transition-transform duration-300">
          <AnimatePresence mode="wait">
            {selectorOpen ? (
              /* ── Mini selector ── */
              <motion.div
                key="selector"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 8 }}
                transition={{ duration: 0.18 }}
                className="p-2.5 space-y-2"
                onClick={(e) => e.stopPropagation()}
              >
                {/* Sizes */}
                {product.sizes.length > 0 && (
                  <div>
                    <p className="text-[9px] font-mono font-black uppercase tracking-widest text-white/60 mb-1">Talla</p>
                    <div className="flex flex-wrap gap-1">
                      {product.sizes.map((s) => (
                        <button
                          key={s}
                          onClick={() => setSelectedSize(s)}
                          className={`min-w-[28px] h-7 px-1.5 text-[10px] font-bold border transition-all ${
                            selectedSize === s
                              ? 'bg-orange-electric border-orange-electric text-white'
                              : 'bg-white/10 border-white/20 text-white hover:border-white/50'
                          }`}
                        >
                          {s}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                {/* Colors */}
                {product.colors.length > 0 && (
                  <div>
                    <p className="text-[9px] font-mono font-black uppercase tracking-widest text-white/60 mb-1">Color: <span className="text-white">{selectedColor}</span></p>
                    <div className="flex gap-1.5">
                      {product.colors.map((c) => (
                        <button
                          key={c.name}
                          title={c.name}
                          onClick={() => setSelectedColor(c.name)}
                          className={`w-5 h-5 rounded-full border-2 transition-all ${c.class} ${
                            selectedColor === c.name ? 'border-orange-electric scale-110' : 'border-white/30'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                )}
                {/* Confirm buttons */}
                <div className="flex gap-1.5 pt-0.5">
                  <motion.button
                    onClick={(e) => {
                      e.stopPropagation();
                      onAddToCart(product, selectedSize, selectedColor);
                      setSelectorOpen(false);
                    }}
                    whileTap={{ scale: 0.95 }}
                    className="flex-1 py-2 bg-white/10 hover:bg-white/20 text-white backdrop-blur-sm text-[10px] font-display font-black uppercase tracking-wider flex items-center justify-center gap-1.5 border border-white/20 transition-colors"
                  >
                    <ShoppingBag size={11} />
                    Añadir
                  </motion.button>
                  <motion.button
                    onClick={(e) => {
                      e.stopPropagation();
                      onQuickBuy
                        ? onQuickBuy(product, selectedSize, selectedColor)
                        : onAddToCart(product, selectedSize, selectedColor);
                      setSelectorOpen(false);
                    }}
                    whileTap={{ scale: 0.95 }}
                    className="flex-1 py-2 bg-orange-electric hover:bg-white text-white hover:text-black text-[10px] font-display font-black uppercase tracking-wider flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <Check size={11} />
                    Comprar
                  </motion.button>
                </div>
              </motion.div>
            ) : (
              /* ── Default CTA ── */
              <motion.div
                key="cta"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 8 }}
                transition={{ duration: 0.18 }}
                className="p-2.5 flex gap-2"
              >
                <motion.button
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectorOpen(true);
                  }}
                  whileTap={{ scale: 0.95 }}
                  aria-label={`Seleccionar talla y añadir ${product.name} al carrito`}
                  className="flex-1 py-2 bg-white/10 hover:bg-white/20 text-white backdrop-blur-sm text-[10px] font-display font-black uppercase tracking-wider flex items-center justify-center gap-1.5 border border-white/20 transition-colors"
                >
                  <ShoppingBag size={12} />
                  Añadir
                </motion.button>
                <motion.button
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectorOpen(true);
                  }}
                  whileTap={{ scale: 0.95 }}
                  aria-label={`Compra rápida de ${product.name}`}
                  className="flex-1 py-2 bg-orange-electric hover:bg-white text-white hover:text-black text-[10px] font-display font-black uppercase tracking-wider flex items-center justify-center gap-1.5 transition-colors"
                >
                  <Check size={12} />
                  Comprar
                </motion.button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* ── Info body ── */}
      <div className="p-3.5 flex-1 flex flex-col gap-2">
        {/* Category + Rating row */}
        <div className="flex items-center justify-between">
          <span className={`text-[10px] tracking-widest uppercase font-display font-medium ${isDarkMode ? 'text-neutral-500' : 'text-neutral-400'}`}>
            {product.category}
          </span>
          <div className="flex items-center gap-1">
            <Star size={10} className="text-amber-400 fill-amber-400" />
            <span className={`text-[10px] font-semibold tabular-nums ${isDarkMode ? 'text-neutral-400' : 'text-neutral-500'}`}>
              {product.rating.toFixed(1)}
            </span>
            <span className={`text-[10px] ${isDarkMode ? 'text-neutral-600' : 'text-neutral-400'}`}>
              ({product.reviewsCount})
            </span>
          </div>
        </div>

        {/* Name */}
        <h3 className={`font-display text-sm font-semibold leading-snug line-clamp-2 group-hover:text-orange-electric transition-colors duration-200 ${
          isDarkMode ? 'text-white' : 'text-neutral-900'
        }`}>
          {product.name}
        </h3>

        {/* Color swatches */}
        {product.colors.length > 0 && (
          <div className="flex items-center gap-1.5">
            {product.colors.slice(0, 4).map((c) => (
              <div
                key={c.name}
                title={c.name}
                className={`w-3.5 h-3.5 rounded-full border ${c.class} ${isDarkMode ? 'border-white/20' : 'border-neutral-200'}`}
              />
            ))}
            {product.colors.length > 4 && (
              <span className={`text-[9px] font-mono ${isDarkMode ? 'text-neutral-600' : 'text-neutral-400'}`}>
                +{product.colors.length - 4}
              </span>
            )}
          </div>
        )}

        {/* Price row */}
        <div className="flex items-baseline gap-2 mt-auto">
          <span className={`text-sm font-black font-display ${isDarkMode ? 'text-white' : 'text-neutral-950'}`}>
            {formatCurrency(product.price)}
          </span>
          {product.previousPrice && (
            <span className="text-xs text-neutral-400 line-through">
              {formatCurrency(product.previousPrice)}
            </span>
          )}
        </div>
      </div>
    </motion.div>
  );
}
