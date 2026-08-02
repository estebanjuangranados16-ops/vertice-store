import React, { useState, useEffect } from 'react';
import { CartItem } from '../types';
import { X, Plus, Minus, Trash2, ShoppingCart, Percent, ShieldCheck } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { formatCurrency } from '../utils';
import type { Coupon } from '../hooks/useSupabaseData';

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  cartItems: CartItem[];
  onUpdateQuantity: (index: number, newQty: number) => void;
  onRemoveItem: (index: number) => void;
  onCheckout: (appliedDiscount: number, couponCode: string) => void;
  isDarkMode: boolean;
  /** Cupones activos desde Supabase — reemplaza la validación de localStorage */
  coupons?: Coupon[];
}

export default function CartDrawer({
  isOpen,
  onClose,
  cartItems,
  onUpdateQuantity,
  onRemoveItem,
  onCheckout,
  isDarkMode,
  coupons = [],
}: CartDrawerProps) {
  const [coupon, setCoupon] = useState('');
  const [discountPercent, setDiscountPercent] = useState(0);
  const [couponError, setCouponError] = useState('');
  const [couponSuccess, setCouponSuccess] = useState('');
  const drawerRef = React.useRef<HTMLDivElement>(null);

  // Prevent background scroll + Escape close + focus trap
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      // Move focus into drawer
      const firstFocusable = drawerRef.current?.querySelector<HTMLElement>(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
      );
      firstFocusable?.focus();
    } else {
      document.body.style.overflow = '';
    }
    return () => { document.body.style.overflow = ''; };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { onClose(); return; }
      if (e.key !== 'Tab' || !drawerRef.current) return;
      const focusable = Array.from(
        drawerRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])'
        )
      ) as HTMLElement[];
      if (focusable.length === 0) return;
      const first = focusable[0] as HTMLElement;
      const last = focusable[focusable.length - 1] as HTMLElement;
      if (e.shiftKey) {
        if (document.activeElement === first) { e.preventDefault(); last.focus(); }
      } else {
        if (document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const calculateSubtotal = () => {
    return cartItems.reduce((acc, item) => acc + item.product.price * item.quantity, 0);
  };

  const subtotal = calculateSubtotal();
  const freeShippingThreshold = 350000;
  const shippingCost = subtotal >= freeShippingThreshold || subtotal === 0 ? 0 : 12000;
  const discountAmount = subtotal * (discountPercent / 100);
  const total = subtotal - discountAmount + shippingCost;

  const handleApplyCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    setCouponError('');
    setCouponSuccess('');
    
    const cleanCoupon = coupon.trim().toUpperCase();
    if (!cleanCoupon) return;

    // Buscar en cupones de Supabase (pasados como prop)
    if (coupons.length > 0) {
      const matched = coupons.find((c) => c.code.toUpperCase() === cleanCoupon);
      if (matched) {
        if (!matched.active) {
          setCouponError('Este cupón se encuentra inactivo.');
          setDiscountPercent(0);
          return;
        }
        if (subtotal < matched.minOrderAmount) {
          setCouponError(`Monto mínimo para este cupón: ${formatCurrency(matched.minOrderAmount)}.`);
          setDiscountPercent(0);
          return;
        }
        if (matched.limit && matched.usedCount >= matched.limit) {
          setCouponError('Este cupón ha alcanzado el límite máximo de usos.');
          setDiscountPercent(0);
          return;
        }
        setDiscountPercent(matched.discountPercent);
        setCouponSuccess(`¡Cupón aplicado! ${matched.discountPercent}% de descuento — ${matched.description || 'Descuento especial'}`);
        return;
      }
      // Cupón no encontrado en Supabase
      setCouponError('Cupón inválido o inexistente.');
      setDiscountPercent(0);
      return;
    }

    // Fallback legacy si aún no cargaron cupones de Supabase
    if (cleanCoupon === 'VERTICE10') {
      setDiscountPercent(10);
      setCouponSuccess('¡Cupón aplicado! 10% de descuento.');
    } else if (cleanCoupon === 'WELCOME15') {
      setDiscountPercent(15);
      setCouponSuccess('¡Cupón de bienvenida! 15% de descuento.');
    } else if (cleanCoupon === 'FREEFLY') {
      setDiscountPercent(20);
      setCouponSuccess('¡Cupón especial! 20% de descuento.');
    } else {
      setCouponError('Cupón inválido o inexistente.');
      setDiscountPercent(0);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />

          {/* Drawer Panel */}
          <motion.div
            ref={drawerRef}
            role="dialog"
            aria-modal="true"
            aria-label="Carrito de compras"
            className={`fixed right-0 top-0 bottom-0 z-50 w-full sm:max-w-md shadow-none flex flex-col justify-between ${
              isDarkMode ? 'bg-[#0E0E0E] text-white border-l border-white/10' : 'bg-white text-neutral-900 border-l border-neutral-200'
            }`}
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
          >
            {/* Drawer Header */}
            <div className={`p-5 flex items-center justify-between border-b ${
              isDarkMode ? 'border-white/10' : 'border-neutral-205'
            }`}>
              <div className="flex items-center gap-2.5">
                <ShoppingCart className="text-orange-electric" size={20} />
                <h2 className="text-sm font-display font-black tracking-[0.2em] uppercase">Tu Carrito</h2>
                <span className="px-2 py-0.5 text-[10px] font-black bg-orange-electric text-white rounded-none">
                  {cartItems.reduce((acc, v) => acc + v.quantity, 0)}
                </span>
              </div>
              <button
                onClick={onClose}
                className={`p-1.5 rounded-none transition-colors ${
                  isDarkMode ? 'hover:bg-neutral-900 text-neutral-400 hover:text-white' : 'hover:bg-neutral-100 text-neutral-600 hover:text-black'
                }`}
                id="close-cart-drawer"
                aria-label="Cerrar carrito"
              >
                <X size={20} />
              </button>
            </div>

            {/* Drawer Body */}
            <div className="flex-1 overflow-y-auto p-5 space-y-5">
              {/* Shipping Threshold Progress */}
              {subtotal > 0 && (
                <div className={`p-4 rounded-none border text-xs ${
                  isDarkMode ? 'bg-[#161616] border-white/5' : 'bg-neutral-50 border-neutral-200'
                }`}>
                  {subtotal >= freeShippingThreshold ? (
                    <p className="font-bold text-emerald-500 flex items-center gap-1.5 uppercase tracking-wider text-[10px]">
                      🎉 ¡Felicidades! Tienes **Envío Gratis** garantizado.
                    </p>
                  ) : (
                    <div>
                      <p className="mb-2 uppercase tracking-widest text-[10px]">
                        Estás a <strong className="text-orange-electric font-mono">{formatCurrency(freeShippingThreshold - subtotal)}</strong> de obtener <strong>Envío Gratis</strong>.
                      </p>
                      <div className="w-full bg-neutral-800 h-1 rounded-none overflow-hidden">
                        <div
                          className="bg-orange-electric h-full transition-all duration-500"
                          style={{ width: `${Math.min((subtotal / freeShippingThreshold) * 100, 100)}%` }}
                        />
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Items List */}
              {cartItems.length === 0 ? (
                <div className="h-4/5 flex flex-col items-center justify-center text-center space-y-4">
                  <div className={`p-6 rounded-none ${isDarkMode ? 'bg-neutral-900/60 text-neutral-450 border border-white/5' : 'bg-neutral-100 text-neutral-400'}`}>
                    <ShoppingCart size={40} />
                  </div>
                  <h3 className="font-display font-black uppercase tracking-[0.2em] text-sm text-current">Tu carrito está vacío</h3>
                  <p className="text-xs text-neutral-505 dark:text-neutral-400 max-w-xs mx-auto leading-relaxed">
                    ¿No sabes por dónde empezar? Descubre las prendas de nuestra nueva colección.
                  </p>
                  <button
                    onClick={onClose}
                    className="px-8 py-4 bg-orange-electric hover:bg-[#e05e00] text-white text-[11px] font-display font-black tracking-[0.2em] uppercase rounded-none transition-colors duration-200"
                  >
                    Seguir Comprando
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  {cartItems.map((item, idx) => (
                    <motion.div
                      key={`${item.product.id}-${item.selectedSize}-${item.selectedColor}-${idx}`}
                      layout
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className={`flex gap-4 p-3 rounded-none border ${
                        isDarkMode ? 'bg-[#0F0F0F] border-white/5' : 'bg-white border-neutral-150 shadow-none'
                      }`}
                    >
                      <img
                        src={item.product.image}
                        alt={item.product.name}
                        className="w-20 h-24 object-cover rounded-none bg-neutral-900"
                        referrerPolicy="no-referrer"
                      />
                      <div className="flex-1 flex flex-col justify-between">
                        <div>
                          <div className="flex justify-between items-start">
                            <h4 className="text-xs font-bold line-clamp-1 pr-2">{item.product.name}</h4>
                            <button
                              onClick={() => onRemoveItem(idx)}
                              className="text-neutral-500 hover:text-red-500 transition-colors"
                              title="Remover"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                          <div className="flex items-center gap-2 mt-1 text-[10px] text-neutral-550 dark:text-neutral-400">
                            <span>Talla: <strong>{item.selectedSize}</strong></span>
                            <span>•</span>
                            <span className="flex items-center gap-1">
                              Color: <strong>{item.selectedColor}</strong>
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center justify-between mt-3">
                          {/* Quantity selector */}
                           <div className="flex items-center border border-white/10 rounded-none overflow-hidden bg-transparent">
                            <button
                              onClick={() => onUpdateQuantity(idx, item.quantity - 1)}
                              className="p-1 px-2.5 hover:bg-orange-electric hover:text-white transition-colors"
                            >
                              <Minus size={10} />
                            </button>
                            <span className="px-2.5 text-xs font-black font-mono">{item.quantity}</span>
                            <button
                              onClick={() => onUpdateQuantity(idx, item.quantity + 1)}
                              className="p-1 px-2.5 hover:bg-orange-electric hover:text-white transition-colors"
                            >
                              <Plus size={10} />
                            </button>
                          </div>
                          {/* Pricing */}
                          <span className="text-xs font-black font-mono">
                            {formatCurrency(item.product.price * item.quantity)}
                          </span>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}
            </div>

            {/* Drawer Footer Price Summary */}
            {cartItems.length > 0 && (
              <div className={`p-5 space-y-4 border-t ${
                isDarkMode ? 'bg-[#0A0A0A] border-white/10' : 'bg-neutral-50 border-neutral-200'
              }`}>
                {/* Coupon Form */}
                <form onSubmit={handleApplyCoupon} className="flex gap-2">
                  <div className="relative flex-1">
                    <input
                      type="text"
                      placeholder="Código de cupón"
                      value={coupon}
                      onChange={(e) => setCoupon(e.target.value)}
                      className={`w-full py-2.5 pl-8 pr-3 text-[11px] uppercase font-black rounded-none border focus:outline-none focus:border-orange-electric bg-transparent ${
                        isDarkMode ? 'border-white/10 text-white' : 'border-neutral-350 text-neutral-900'
                      }`}
                    />
                    <Percent size={12} className="absolute left-2.5 top-3.5 text-neutral-500" />
                  </div>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-[#1A1A1A] hover:bg-orange-electric border border-white/10 hover:border-transparent text-white text-[11px] font-display font-black uppercase tracking-wider rounded-none transition-colors duration-200"
                  >
                    Aplicar
                  </button>
                </form>

                {couponError && <p className="text-[10px] font-bold text-red-500 uppercase text-left">{couponError}</p>}
                {couponSuccess && <p className="text-[10px] font-bold text-emerald-500 uppercase text-left">{couponSuccess}</p>}

                {/* Totals Breakdown */}
                <div className="text-[11px] space-y-2.5 uppercase tracking-wider text-left">
                  <div className="flex justify-between text-neutral-500">
                    <span>Subtotal</span>
                    <span className="font-mono">{formatCurrency(subtotal)}</span>
                  </div>
                  {discountPercent > 0 && (
                    <div className="flex justify-between text-emerald-500 font-bold">
                      <span>Descuento ({discountPercent}%)</span>
                      <span className="font-mono">-{formatCurrency(discountAmount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-neutral-500">
                    <span>Envío</span>
                    <span className="font-mono">{shippingCost === 0 ? 'GRATIS' : formatCurrency(shippingCost)}</span>
                  </div>
                  <div className={`pt-2 border-t flex justify-between font-display text-xs font-black ${
                    isDarkMode ? 'border-white/10 text-white' : 'border-neutral-200 text-neutral-950'
                  }`}>
                    <span>TOTAL ESTIMADO</span>
                    <span className="text-orange-electric text-sm font-mono">{formatCurrency(total)}</span>
                  </div>
                </div>

                {/* Purchase Button */}
                <button
                  onClick={() => onCheckout(discountPercent, coupon)}
                  className="w-full py-4 bg-orange-electric hover:bg-[#e05e00] text-white text-[11px] font-display font-black uppercase tracking-[0.2em] rounded-none transition-all duration-300 flex items-center justify-center gap-2"
                >
                  <ShieldCheck size={14} />
                  Iniciar Compra Segura
                </button>
                <p className="text-[9px] text-center text-neutral-500 uppercase tracking-widest font-mono">
                  Transacciones protegidas con encriptación SSL de grado militar.
                </p>
              </div>
            )}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
