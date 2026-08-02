import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  CheckCircle,
  Package,
  Truck,
  MapPin,
  Clock,
  ArrowRight,
  Download,
  Share2,
  ShoppingBag,
  Star,
  FileText,
} from 'lucide-react';
import { Order } from '../types';
import { formatCurrency } from '../utils';
import { useMetaTags } from '../hooks/useMetaTags';
import InvoiceModal from './InvoiceModal';

// ─── Types ────────────────────────────────────────────────────────────────────

interface OrderConfirmationPageProps {
  order: Order;
  isDarkMode: boolean;
  onContinueShopping: () => void;
  onOpenTracking: () => void;
  showToast: (message: string, type: 'success' | 'info' | 'error') => void;
  companyAddress?: string;
  companyWhatsapp?: string;
}

// ─── Order timeline steps ─────────────────────────────────────────────────────

const TIMELINE_STEPS = [
  { key: 'Pendiente', label: 'Pedido recibido', icon: <CheckCircle size={16} />, desc: 'Tu orden ha sido registrada en el sistema.' },
  { key: 'Preparando', label: 'Preparando', icon: <Package size={16} />, desc: 'Estamos empacando tus productos con cuidado.' },
  { key: 'Despachado', label: 'En camino', icon: <Truck size={16} />, desc: 'Tu pedido está siendo transportado.' },
  { key: 'Entregado', label: 'Entregado', icon: <MapPin size={16} />, desc: '¡Tu pedido ha llegado a su destino!' },
];

// ─── Component ────────────────────────────────────────────────────────────────

export default function OrderConfirmationPage({
  order,
  isDarkMode,
  onContinueShopping,
  onOpenTracking,
  showToast,
  companyAddress,
  companyWhatsapp,
}: OrderConfirmationPageProps) {
  const [isInvoiceOpen, setIsInvoiceOpen] = useState(false);
  useMetaTags({
    title: `Pedido ${order.id} confirmado`,
    description: `Tu pedido ${order.id} ha sido confirmado en VÉRTICE. Seguimiento en tiempo real.`,
  });

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const currentStepIndex = TIMELINE_STEPS.findIndex((s) => s.key === order.status);
  const estimatedDate = new Date(order.createdAt);
  estimatedDate.setDate(
    estimatedDate.getDate() + (order.shippingMethod === 'express' ? 2 : 5)
  );

  const handleShare = () => {
    if (navigator.share) {
      navigator.share({
        title: `Pedido ${order.id} - VÉRTICE`,
        text: `Hice un pedido en VÉRTICE! Orden #${order.id}`,
        url: window.location.href,
      }).catch(() => {});
    } else {
      navigator.clipboard.writeText(window.location.href);
      showToast('Enlace copiado', 'success');
    }
  };

  const handleDownloadReceipt = () => {
    setIsInvoiceOpen(true);
  };

  const cardCls = `p-5 border ${isDarkMode ? 'border-white/6 bg-white/2' : 'border-neutral-100 bg-neutral-50'}`;

  return (
    <div className={`min-h-screen ${isDarkMode ? 'bg-[#0A0A0A] text-white' : 'bg-neutral-50 text-neutral-900'}`}>
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10 lg:py-16">

        {/* ── Hero success header ── */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="text-center mb-10"
        >
          {/* Animated checkmark */}
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: 'spring', stiffness: 200, damping: 16, delay: 0.1 }}
            className="w-20 h-20 rounded-full bg-emerald-500 mx-auto flex items-center justify-center mb-5 shadow-lg shadow-emerald-500/25"
          >
            <CheckCircle size={38} className="text-white" />
          </motion.div>

          <h1 className="text-2xl sm:text-3xl font-display font-black uppercase tracking-tight mb-2">
            ¡PEDIDO CONFIRMADO!
          </h1>
          <p className={`text-sm ${isDarkMode ? 'text-neutral-400' : 'text-neutral-500'}`}>
            Gracias, <strong className={isDarkMode ? 'text-white' : 'text-neutral-900'}>{order.customerName}</strong>.
            Tu orden ha sido procesada exitosamente.
          </p>

          {/* Order ID badge */}
          <div className="inline-flex items-center gap-2 mt-4 px-4 py-2 border border-orange-electric/30 bg-orange-electric/5">
            <span className={`text-[10px] font-mono uppercase tracking-widest ${isDarkMode ? 'text-neutral-500' : 'text-neutral-400'}`}>
              Número de pedido:
            </span>
            <span className="text-orange-electric font-black font-mono text-sm">{order.id}</span>
          </div>
        </motion.div>

        {/* ── Order timeline ── */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className={`${cardCls} mb-5`}
        >
          <h2 className="text-[11px] font-display font-black uppercase tracking-widest mb-5 flex items-center gap-2">
            <Truck size={14} className="text-orange-electric" />
            Estado de tu pedido
          </h2>

          <div className="relative">
            {/* Connector line */}
            <div className={`absolute left-[18px] top-4 bottom-4 w-0.5 ${isDarkMode ? 'bg-white/8' : 'bg-neutral-200'}`} />

            <div className="space-y-5">
              {TIMELINE_STEPS.map((step, i) => {
                const done = i <= currentStepIndex;
                const current = i === currentStepIndex;
                return (
                  <div key={step.key} className="flex items-start gap-4 relative">
                    {/* Step icon */}
                    <div className={`w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0 border-2 transition-all z-10 ${
                      done
                        ? 'bg-orange-electric border-orange-electric text-white'
                        : isDarkMode
                        ? 'bg-[#0A0A0A] border-white/10 text-neutral-600'
                        : 'bg-white border-neutral-200 text-neutral-400'
                    } ${current ? 'shadow-lg shadow-orange-electric/30 scale-110' : ''}`}>
                      {step.icon}
                    </div>

                    <div className="flex-1 pt-1.5">
                      <p className={`text-xs font-bold uppercase tracking-wider ${
                        done ? (isDarkMode ? 'text-white' : 'text-neutral-900') : (isDarkMode ? 'text-neutral-600' : 'text-neutral-400')
                      } ${current ? 'text-orange-electric!' : ''}`}>
                        {step.label}
                        {current && (
                          <span className="ml-2 text-[9px] bg-orange-electric text-white px-1.5 py-0.5 font-black animate-pulse">
                            ACTUAL
                          </span>
                        )}
                      </p>
                      {done && (
                        <p className={`text-[11px] mt-0.5 ${isDarkMode ? 'text-neutral-500' : 'text-neutral-400'}`}>
                          {step.desc}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Estimated delivery */}
          <div className={`mt-5 pt-4 border-t flex items-center gap-2 text-xs ${isDarkMode ? 'border-white/6' : 'border-neutral-100'}`}>
            <Clock size={13} className="text-orange-electric flex-shrink-0" />
            <span className={isDarkMode ? 'text-neutral-400' : 'text-neutral-500'}>
              Entrega estimada:{' '}
              <strong className={isDarkMode ? 'text-white' : 'text-neutral-900'}>
                {estimatedDate.toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'long' })}
              </strong>
              {' '}·{' '}
              {order.shippingMethod === 'express' ? 'Express prioritario 24-48h' : 'Estándar 3-5 días hábiles'}
            </span>
          </div>
        </motion.div>

        {/* ── Order summary ── */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className={`${cardCls} mb-5`}
        >
          <h2 className="text-[11px] font-display font-black uppercase tracking-widest mb-4 flex items-center gap-2">
            <ShoppingBag size={14} className="text-orange-electric" />
            Resumen del pedido
          </h2>

          {/* Items */}
          <div className="space-y-3 mb-5">
            {order.items.map((item, i) => (
              <div key={i} className="flex gap-3">
                <img
                  src={item.product.image}
                  alt={item.product.name}
                  className="w-14 h-18 object-cover flex-shrink-0"
                  referrerPolicy="no-referrer"
                />
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-bold line-clamp-2">{item.product.name}</p>
                  <p className={`text-[10px] mt-0.5 ${isDarkMode ? 'text-neutral-500' : 'text-neutral-400'}`}>
                    Talla {item.selectedSize} · {item.selectedColor} · ×{item.quantity}
                  </p>
                </div>
                <span className="text-xs font-black font-mono text-right flex-shrink-0">
                  {formatCurrency(item.product.price * item.quantity)}
                </span>
              </div>
            ))}
          </div>

          {/* Totals */}
          <div className={`space-y-2 pt-4 border-t text-xs ${isDarkMode ? 'border-white/6' : 'border-neutral-100'}`}>
            <div className={`flex justify-between ${isDarkMode ? 'text-neutral-400' : 'text-neutral-500'}`}>
              <span>Subtotal</span>
              <span>{formatCurrency(order.items.reduce((s, i) => s + i.product.price * i.quantity, 0))}</span>
            </div>
            <div className={`flex justify-between ${isDarkMode ? 'text-neutral-400' : 'text-neutral-500'}`}>
              <span>Envío</span>
              <span>{order.total >= 350000 ? 'Gratis' : formatCurrency(order.shippingMethod === 'express' ? 25000 : 12000)}</span>
            </div>
            <div className="flex justify-between text-sm font-black pt-1">
              <span>Total pagado</span>
              <span className="text-orange-electric">{formatCurrency(order.total)}</span>
            </div>
          </div>
        </motion.div>

        {/* ── Delivery details ── */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className={`${cardCls} mb-7`}
        >
          <h2 className="text-[11px] font-display font-black uppercase tracking-widest mb-3 flex items-center gap-2">
            <MapPin size={14} className="text-orange-electric" />
            Detalles de entrega
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            {[
              { label: 'Destinatario', value: order.customerName },
              { label: 'Correo', value: order.customerEmail },
              { label: 'Teléfono', value: order.customerPhone },
              { label: 'Ciudad', value: order.customerCity },
              { label: 'Dirección', value: order.customerAddress },
              { label: 'Método de envío', value: order.shippingMethod === 'express' ? 'Express Prioritario' : 'Estándar Premium' },
            ].map(({ label, value }) => (
              <div key={label}>
                <p className={`text-[10px] font-mono uppercase tracking-widest mb-0.5 ${isDarkMode ? 'text-neutral-600' : 'text-neutral-400'}`}>
                  {label}
                </p>
                <p className={`font-medium ${isDarkMode ? 'text-neutral-200' : 'text-neutral-700'}`}>{value}</p>
              </div>
            ))}
          </div>
        </motion.div>

        {/* ── Rating prompt ── */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className={`${cardCls} mb-7 text-center`}
        >
          <Star size={20} className="text-amber-400 mx-auto mb-2" />
          <p className="text-xs font-bold mb-1">¿Cómo fue tu experiencia?</p>
          <p className={`text-[11px] mb-3 ${isDarkMode ? 'text-neutral-500' : 'text-neutral-400'}`}>
            Tu opinión ayuda a otros clientes a tomar decisiones de compra
          </p>
          <div className="flex items-center justify-center gap-2">
            {[1, 2, 3, 4, 5].map((s) => (
              <button
                key={s}
                onClick={() => showToast('¡Gracias por tu calificación!', 'success')}
                className="text-neutral-300 hover:text-amber-400 transition-colors"
              >
                <Star size={24} />
              </button>
            ))}
          </div>
        </motion.div>

        {/* ── Actions ── */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          className="flex flex-col sm:flex-row gap-3"
        >
          <button
            onClick={onContinueShopping}
            className="flex-1 py-3.5 bg-orange-electric hover:bg-[#e05e00] text-white text-xs font-display font-black uppercase tracking-widest transition-colors flex items-center justify-center gap-2"
          >
            <ShoppingBag size={14} />
            Seguir comprando
          </button>
          <button
            onClick={onOpenTracking}
            className={`flex-1 py-3.5 border text-xs font-display font-black uppercase tracking-widest transition-colors flex items-center justify-center gap-2 ${
              isDarkMode
                ? 'border-white/10 text-neutral-300 hover:border-orange-electric hover:text-orange-electric'
                : 'border-neutral-200 text-neutral-700 hover:border-orange-electric hover:text-orange-electric'
            }`}
          >
            <Truck size={14} />
            Rastrear pedido
          </button>
          <button
            onClick={handleDownloadReceipt}
            className={`py-3.5 px-5 border text-xs font-display font-black uppercase tracking-widest transition-colors flex items-center justify-center gap-2 ${
              isDarkMode
                ? 'border-white/10 text-neutral-400 hover:text-white hover:border-white/20'
                : 'border-neutral-200 text-neutral-500 hover:text-neutral-900'
            }`}
          >
            <Download size={14} />
            <span className="hidden sm:inline">Factura</span>
          </button>
          <button
            onClick={handleShare}
            className={`py-3.5 px-5 border text-xs font-display font-black uppercase tracking-widest transition-colors flex items-center justify-center gap-2 ${
              isDarkMode
                ? 'border-white/10 text-neutral-400 hover:text-white hover:border-white/20'
                : 'border-neutral-200 text-neutral-500 hover:text-neutral-900'
            }`}
          >
            <Share2 size={14} />
            <span className="hidden sm:inline">Compartir</span>
          </button>
        </motion.div>

        {/* Confirmation note */}
        <p className={`text-center text-[10px] font-mono mt-5 ${isDarkMode ? 'text-neutral-600' : 'text-neutral-400'}`}>
          Se envió una confirmación a <strong>{order.customerEmail}</strong> · VÉRTICE S.A.S. Colombia
        </p>
      </div>
    </div>
  );
}
