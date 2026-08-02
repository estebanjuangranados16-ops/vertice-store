import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Bell, X, Package, ExternalLink, ShoppingBag, MapPin } from 'lucide-react';
import { formatCurrency } from '../utils';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface AdminNotification {
  id: string;
  orderId: string;
  time: string;
  customerName: string;
  total: number;
  timestamp: string;
  items?: { name: string; qty: number }[];
  city?: string;
}

interface AdminDesktopNotificationProps {
  notification: AdminNotification | null;
  onClose: () => void;
  onAction: () => void;
  isDarkMode: boolean;
}

// ─── Progress bar for auto-close timing ──────────────────────────────────────

function ProgressBar({ duration, isDarkMode }: { duration: number; isDarkMode: boolean }) {
  const [width, setWidth] = useState(100);

  useEffect(() => {
    setWidth(100);
    const start = Date.now();
    const tick = () => {
      const elapsed = Date.now() - start;
      const remaining = Math.max(0, 100 - (elapsed / duration) * 100);
      setWidth(remaining);
      if (remaining > 0) requestAnimationFrame(tick);
    };
    const raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [duration]);

  return (
    <div className={`h-0.5 w-full ${isDarkMode ? 'bg-white/5' : 'bg-neutral-100'}`}>
      <div
        className="h-full bg-orange-electric transition-none"
        style={{ width: `${width}%` }}
      />
    </div>
  );
}

// ─── Component ────────────────────────────────────────────────────────────────

const AUTO_CLOSE_MS = 10000;

export default function AdminDesktopNotification({
  notification,
  onClose,
  onAction,
  isDarkMode,
}: AdminDesktopNotificationProps) {
  // Auto-close timer
  useEffect(() => {
    if (!notification) return;
    const t = setTimeout(onClose, AUTO_CLOSE_MS);
    return () => clearTimeout(t);
  }, [notification, onClose]);

  return (
    <AnimatePresence>
      {notification && (
        <motion.div
          key={notification.id}
          className="fixed top-5 right-5 z-[300] pointer-events-auto w-[340px] sm:w-[380px]"
          initial={{ opacity: 0, x: 80, scale: 0.92 }}
          animate={{ opacity: 1, x: 0, scale: 1 }}
          exit={{ opacity: 0, x: 80, scale: 0.92 }}
          transition={{ type: 'spring', damping: 22, stiffness: 260 }}
        >
          <div
            className={`shadow-2xl overflow-hidden border select-none ${
              isDarkMode
                ? 'bg-[#111]/98 border-white/8 text-white'
                : 'bg-white/98 border-neutral-200 text-neutral-900'
            }`}
            style={{ borderRadius: '10px', backdropFilter: 'blur(12px)' }}
          >
            {/* ── Barra de progreso auto-close ── */}
            <ProgressBar duration={AUTO_CLOSE_MS} isDarkMode={isDarkMode} />

            {/* ── App header ── */}
            <div className={`flex items-center justify-between px-4 py-2.5 ${
              isDarkMode ? 'bg-white/3 border-b border-white/5' : 'bg-neutral-50 border-b border-neutral-100'
            }`}>
              <div className="flex items-center gap-2">
                <div className="w-5 h-5 bg-orange-electric text-white flex items-center justify-center text-[10px] font-black rounded-sm">
                  V
                </div>
                <span className={`text-[10px] font-mono tracking-wider font-bold uppercase ${isDarkMode ? 'text-neutral-500' : 'text-neutral-400'}`}>
                  VÉRTICE · Nueva Orden
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className={`text-[9px] font-mono font-bold ${isDarkMode ? 'text-neutral-600' : 'text-neutral-400'}`}>
                  {notification.time}
                </span>
                <button
                  onClick={onClose}
                  className={`p-1 rounded-full transition-colors cursor-pointer ${
                    isDarkMode ? 'hover:bg-white/10 text-neutral-500 hover:text-white' : 'hover:bg-neutral-100 text-neutral-400 hover:text-neutral-700'
                  }`}
                  aria-label="Cerrar notificación"
                >
                  <X size={12} />
                </button>
              </div>
            </div>

            {/* ── Body ── */}
            <div className="p-4 flex gap-3.5">
              {/* Ícono animado */}
              <div className="relative shrink-0">
                <div className="w-11 h-11 bg-orange-electric/10 border border-orange-electric/20 flex items-center justify-center"
                     style={{ borderRadius: '8px' }}>
                  <Package size={20} className="text-orange-electric" />
                </div>
                {/* Ping badge */}
                <span className="absolute -top-1 -right-1 flex h-3.5 w-3.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-orange-electric opacity-60" />
                  <span className="relative inline-flex rounded-full h-3.5 w-3.5 bg-orange-electric" />
                </span>
              </div>

              {/* Texto */}
              <div className="flex-1 min-w-0 space-y-1.5">
                <div className="flex items-center gap-1.5">
                  <Bell size={11} className="text-orange-electric shrink-0" />
                  <h4 className="text-[11px] font-display font-black uppercase tracking-wider text-orange-electric">
                    ¡Nuevo Pedido!
                  </h4>
                </div>

                {/* Cliente y total */}
                <p className={`text-xs leading-snug ${isDarkMode ? 'text-neutral-300' : 'text-neutral-700'}`}>
                  <span className={`font-bold ${isDarkMode ? 'text-white' : 'text-neutral-900'}`}>
                    {notification.customerName}
                  </span>{' '}
                  realizó una compra de{' '}
                  <span className="font-black text-orange-electric font-mono">
                    {formatCurrency(notification.total)}
                  </span>
                </p>

                {/* Productos del pedido (si se pasan) */}
                {notification.items && notification.items.length > 0 && (
                  <div className={`text-[10px] font-mono space-y-0.5 ${isDarkMode ? 'text-neutral-500' : 'text-neutral-400'}`}>
                    {notification.items.slice(0, 2).map((item, i) => (
                      <div key={i} className="flex items-center gap-1">
                        <ShoppingBag size={9} className="shrink-0" />
                        <span className="truncate">{item.qty}× {item.name}</span>
                      </div>
                    ))}
                    {notification.items.length > 2 && (
                      <span className="text-neutral-500">+{notification.items.length - 2} más...</span>
                    )}
                  </div>
                )}

                {/* Meta: ID + ciudad */}
                <div className="flex items-center gap-3 pt-0.5">
                  <span className={`text-[9px] font-mono font-bold px-1.5 py-0.5 border ${
                    isDarkMode ? 'bg-white/4 border-white/10 text-neutral-400' : 'bg-neutral-50 border-neutral-200 text-neutral-500'
                  }`}>
                    #{notification.orderId}
                  </span>
                  {notification.city && (
                    <span className={`text-[9px] font-mono flex items-center gap-1 ${isDarkMode ? 'text-neutral-600' : 'text-neutral-400'}`}>
                      <MapPin size={8} />
                      {notification.city}
                    </span>
                  )}
                  <span className={`text-[9px] font-mono ml-auto ${isDarkMode ? 'text-neutral-700' : 'text-neutral-300'}`}>
                    {notification.timestamp}
                  </span>
                </div>
              </div>
            </div>

            {/* ── Acciones ── */}
            <div className={`flex border-t text-[11px] font-bold ${
              isDarkMode ? 'border-white/6' : 'border-neutral-100'
            }`}>
              <button
                onClick={onClose}
                className={`flex-1 py-2.5 text-center transition-colors cursor-pointer ${
                  isDarkMode
                    ? 'hover:bg-white/4 text-neutral-500 hover:text-white border-r border-white/6'
                    : 'hover:bg-neutral-50 text-neutral-400 hover:text-neutral-700 border-r border-neutral-100'
                }`}
              >
                Ignorar
              </button>
              <button
                onClick={() => { onAction(); onClose(); }}
                className="flex-1 py-2.5 text-center text-orange-electric hover:bg-orange-electric/6 transition-colors cursor-pointer flex items-center justify-center gap-1.5"
              >
                Ver en panel
                <ExternalLink size={11} />
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
