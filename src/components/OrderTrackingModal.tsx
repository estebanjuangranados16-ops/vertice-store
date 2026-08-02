import React, { useState, useEffect } from 'react';
import { Order } from '../types';
import { X, Search, Truck, MapPin, Calendar, Clipboard, Check, ChevronRight, Package, Loader2, ArrowRight } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { formatCurrency } from '../utils';

interface OrderTrackingModalProps {
  isOpen: boolean;
  onClose: () => void;
  orders: Order[];
  isDarkMode: boolean;
  showToast: (message: string, type?: 'success' | 'info' | 'error') => void;
  /** ID de pedido para pre-rellenar automáticamente al abrir (ej: tras finalizar compra) */
  initialOrderId?: string;
}

export default function OrderTrackingModal({
  isOpen,
  onClose,
  orders,
  isDarkMode,
  showToast,
  initialOrderId,
}: OrderTrackingModalProps) {
  const [searchId, setSearchId] = useState('');
  const [foundOrder, setFoundOrder] = useState<Order | null>(null);
  const [searchAttempted, setSearchAttempted] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isCopied, setIsCopied] = useState(false);

  // Prevent background scroll when modal is active
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  // Clean state when opening — si hay initialOrderId, pre-rellenar y buscar automáticamente
  useEffect(() => {
    if (isOpen) {
      if (initialOrderId) {
        setSearchId(initialOrderId);
        setFoundOrder(null);
        setSearchAttempted(false);
        setIsLoading(false);
        // Pequeño delay para que el modal se monte antes de buscar
        setTimeout(() => handleSearch(initialOrderId), 300);
      } else {
        setSearchId('');
        setFoundOrder(null);
        setSearchAttempted(false);
        setIsLoading(false);
      }
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, initialOrderId]);

  // Handle Search Execution
  const handleSearch = (targetId?: string) => {
    const term = (targetId || searchId).trim().toUpperCase();
    if (!term) {
      showToast('Por favor ingresa un número de pedido', 'error');
      return;
    }

    setIsLoading(true);
    setSearchAttempted(true);

    // Clean exact ID search (support # prefix)
    const cleanedTerm = term.replace('#', '');

    setTimeout(() => {
      const match = orders.find(
        (o) => o.id.toUpperCase() === cleanedTerm || o.id.toUpperCase().includes(cleanedTerm)
      );
      setFoundOrder(match || null);
      setIsLoading(false);
      if (match) {
        showToast('Pedido localizado con éxito', 'success');
      } else {
        showToast('Pedido no encontrado. Intenta con un código demo.', 'error');
      }
    }, 600); // realistic search effect
  };

  // Helper to copy tracking guide number
  const handleCopyGuide = (guideNum: string) => {
    navigator.clipboard.writeText(guideNum);
    setIsCopied(true);
    showToast('Número de guía copiado al portapapeles', 'success');
    setTimeout(() => setIsCopied(false), 2000);
  };

  // Timeline Step Configurations
  const statusSteps = ['Pendiente', 'Preparando', 'Despachado', 'Entregado'];

  const getStatusIndex = (status: string) => {
    const idx = statusSteps.indexOf(status);
    return idx === -1 ? 0 : idx;
  };

  // Generate deterministic details based on order information
  const getTrackingMetadata = (order: Order) => {
    const creationDate = new Date(order.createdAt);
    
    // Courier Company
    const isExpress = order.shippingMethod === 'express';
    const courier = isExpress ? 'Coordinadora Premium' : 'Servientrega Nacional';
    
    // Guide Number
    const rawDigits = order.id.replace(/[^0-9]/g, '') || '482910';
    const guideNumber = `CO-${rawDigits}928B`;

    // Timeline item dates
    const date1 = creationDate; // Placed
    
    // Step 2: + 2 hours
    const date2 = new Date(creationDate.getTime() + 2 * 3600 * 1000);
    
    // Step 3: + 12 hours
    const date3 = new Date(creationDate.getTime() + 12 * 3600 * 1000);
    
    // Step 4: + 36 hours (express) or + 72 hours (standard)
    const transitHours = isExpress ? 24 : 48;
    const date4 = new Date(creationDate.getTime() + transitHours * 3600 * 1000);

    // Estimated Delivery Display
    let estimatedDelivery = '';
    const options: Intl.DateTimeFormatOptions = { day: '2-digit', month: 'short', year: 'numeric' };
    
    if (order.status === 'Entregado') {
      estimatedDelivery = `Entregado el ${date4.toLocaleDateString('es-CO', options)}`;
    } else {
      estimatedDelivery = `${date4.toLocaleDateString('es-CO', options)} (Aprox.)`;
    }

    // Custom milestone logging depending on actual order status and destination
    const milestones = [];
    const destination = order.customerCity || 'Bogotá';

    if (getStatusIndex(order.status) >= 0) {
      milestones.push({
        time: date1.toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' }),
        date: date1.toLocaleDateString('es-CO', { day: '2-digit', month: 'short' }),
        title: 'Pedido Confirmado',
        desc: 'El pago ha sido validado e ingresado a nuestra cola de corte y confección.',
        done: true
      });
    }

    if (getStatusIndex(order.status) >= 1) {
      milestones.push({
        time: date2.toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' }),
        date: date2.toLocaleDateString('es-CO', { day: '2-digit', month: 'short' }),
        title: 'Prendas Empacadas',
        desc: 'Tu orden fue seleccionada y colocada en la caja ecológica premium en nuestra central de Bogotá.',
        done: true
      });
    }

    if (getStatusIndex(order.status) >= 2) {
      milestones.push({
        time: date3.toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' }),
        date: date3.toLocaleDateString('es-CO', { day: '2-digit', month: 'short' }),
        title: 'Despachado a Transportadora',
        desc: `Entregado a ${courier} en centro de acopio. Guía generada, rumbo a ${destination}.`,
        done: true
      });
    }

    if (getStatusIndex(order.status) >= 3) {
      milestones.push({
        time: date4.toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' }),
        date: date4.toLocaleDateString('es-CO', { day: '2-digit', month: 'short' }),
        title: 'Entregado en Dirección',
        desc: `Envío completado satisfactoriamente en la dirección registrada en ${destination}. ¡Disfruta de VÉRTICE!`,
        done: true
      });
    }

    return {
      courier,
      guideNumber,
      estimatedDelivery,
      milestones: milestones.reverse() // latest event first
    };
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-start md:items-center justify-center p-4 overflow-y-auto"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          >
            {/* Modal Container */}
            <motion.div
              className={`relative w-full max-w-2xl shadow-2xl overflow-hidden flex flex-col my-auto border ${
                isDarkMode 
                  ? 'bg-[#0E0E0E] text-white border-neutral-800' 
                  : 'bg-white text-neutral-900 border-neutral-200'
              }`}
              initial={{ scale: 0.95, y: 30, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.95, y: 30, opacity: 0 }}
              transition={{ type: 'spring', damping: 28, stiffness: 240 }}
              onClick={(e) => e.stopPropagation()}
            >
              {/* Top bar styling */}
              <div className="absolute top-0 left-0 right-0 h-1 bg-orange-electric" />

              {/* Close Button */}
              <button
                onClick={onClose}
                className={`absolute top-5 right-5 p-2 transition-colors z-10 ${
                  isDarkMode 
                    ? 'hover:bg-neutral-900 text-neutral-400 hover:text-white' 
                    : 'hover:bg-neutral-100 text-neutral-500 hover:text-black'
                }`}
                title="Cerrar rastreador"
              >
                <X size={18} />
              </button>

              {/* Content Header */}
              <div className="p-6 sm:p-8 pb-4">
                <div className="flex items-center gap-3 mb-2">
                  <div className="p-2 bg-orange-electric/10 text-orange-electric rounded-none">
                    <Truck size={20} className="animate-pulse" />
                  </div>
                  <div>
                    <span className="text-[9px] uppercase font-mono tracking-widest text-orange-electric font-black block">Logística en Tiempo Real</span>
                    <h2 className="text-xl font-display font-black tracking-tight uppercase">Rastreador de Envíos</h2>
                  </div>
                </div>
                <p className="text-[11px] text-neutral-500 max-w-md">
                  Ingresa tu código de pedido único de VÉRTICE para monitorear el estado exacto de tu despacho, transportadora y ruta asignada en vivo.
                </p>
              </div>

              {/* Search Control Box */}
              <div className={`px-6 sm:px-8 py-4 border-y ${isDarkMode ? 'bg-[#121212] border-neutral-900' : 'bg-neutral-50 border-neutral-150'}`}>
                <form 
                  onSubmit={(e) => { e.preventDefault(); handleSearch(); }}
                  className="flex gap-2"
                >
                  <div className="relative flex-1">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-500 font-mono text-xs font-black">#</span>
                    <input
                      type="text"
                      placeholder="ORDEN EJ. VT-482910"
                      value={searchId}
                      onChange={(e) => setSearchId(e.target.value)}
                      className={`w-full py-3 pl-8 pr-4 text-xs font-mono font-bold tracking-wider rounded-none uppercase transition-all ${
                        isDarkMode
                          ? 'bg-[#0A0A0A] text-white border border-neutral-800 placeholder-neutral-600 focus:border-orange-electric focus:ring-1 focus:ring-orange-electric'
                          : 'bg-white text-neutral-900 border border-neutral-350 placeholder-neutral-400 focus:border-neutral-950 focus:ring-1 focus:ring-neutral-950'
                      }`}
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={isLoading}
                    className="px-6 py-3 bg-orange-electric hover:bg-orange-600 active:scale-95 text-white font-display font-black text-xs uppercase tracking-widest transition-all shrink-0 flex items-center justify-center gap-2"
                  >
                    {isLoading ? <Loader2 size={14} className="animate-spin" /> : <Search size={14} />}
                    <span>Buscar</span>
                  </button>
                </form>

                {/* Quick Auto-Fill Demo Orders for UX simplicity */}
                {!foundOrder && orders.length > 0 && (
                  <div className="mt-3 flex flex-wrap items-center gap-1.5">
                    <span className="text-[9px] font-mono text-neutral-500 uppercase tracking-wider">Códigos Demo de Prueba:</span>
                    {orders.slice(0, 3).map((order) => (
                      <button
                        key={order.id}
                        onClick={() => {
                          setSearchId(order.id);
                          handleSearch(order.id);
                        }}
                        className={`text-[9px] font-mono font-black px-2 py-0.5 border uppercase transition-colors cursor-pointer ${
                          isDarkMode
                            ? 'bg-neutral-900/50 text-neutral-350 border-neutral-800 hover:border-orange-electric hover:text-white'
                            : 'bg-white text-neutral-700 border-neutral-300 hover:border-neutral-950 hover:text-neutral-950'
                        }`}
                      >
                        #{order.id}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Dynamic Panel (Results or State) */}
              <div className="flex-1 overflow-y-auto max-h-[380px] p-6 sm:p-8 pt-4">
                <AnimatePresence mode="wait">
                  {isLoading ? (
                    <motion.div
                      key="loading"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="flex flex-col items-center justify-center py-12 gap-3"
                    >
                      <Loader2 size={32} className="text-orange-electric animate-spin" />
                      <p className="text-xs font-mono tracking-widest text-neutral-400 uppercase">Localizando pedido en servidores logísticos...</p>
                    </motion.div>
                  ) : foundOrder ? (
                    (() => {
                      const meta = getTrackingMetadata(foundOrder);
                      const currentStatusIndex = getStatusIndex(foundOrder.status);

                      return (
                        <motion.div
                          key="results"
                          initial={{ opacity: 0, y: 15 }}
                          animate={{ opacity: 1, y: 0 }}
                          className="space-y-6"
                        >
                          {/* Top Card: Brief details */}
                          <div className={`p-4 border font-mono rounded-none ${
                            isDarkMode ? 'bg-[#111] border-neutral-900' : 'bg-neutral-50 border-neutral-150'
                          }`}>
                            <div className="grid grid-cols-2 gap-4 text-xs">
                              <div>
                                <span className="block text-[8px] text-neutral-500 uppercase font-black">Cliente</span>
                                <span className="font-bold text-neutral-950 dark:text-white line-clamp-1">{foundOrder.customerName}</span>
                              </div>
                              <div>
                                <span className="block text-[8px] text-neutral-500 uppercase font-black">Destino Nacional</span>
                                <span className="font-bold text-neutral-950 dark:text-white">{foundOrder.customerCity}</span>
                              </div>
                              <div className="col-span-2 border-t border-dashed my-1.5 border-neutral-250 dark:border-neutral-850" />
                              <div>
                                <span className="block text-[8px] text-neutral-500 uppercase font-black">Transportadora</span>
                                <div className="flex items-center gap-1.5 mt-0.5">
                                  <span className="font-bold text-neutral-950 dark:text-white">{meta.courier}</span>
                                </div>
                              </div>
                              <div>
                                <span className="block text-[8px] text-neutral-500 uppercase font-black">Guía de Envío</span>
                                <button
                                  onClick={() => handleCopyGuide(meta.guideNumber)}
                                  className="flex items-center gap-1.5 hover:text-orange-electric text-neutral-400 dark:text-neutral-450 transition-colors font-bold mt-0.5 shrink-0"
                                >
                                  <span>{meta.guideNumber}</span>
                                  {isCopied ? <Check size={12} className="text-emerald-500" /> : <Clipboard size={12} />}
                                </button>
                              </div>
                            </div>
                          </div>

                          {/* Dynamic Custom Timeline */}
                          <div>
                            <span className="block text-[10px] uppercase font-mono tracking-widest text-neutral-500 font-black mb-5">
                              Línea de Tiempo del Despacho
                            </span>
                            
                            <div className="relative pl-6 space-y-6 border-l border-neutral-200 dark:border-neutral-800 ml-3">
                              {statusSteps.map((step, idx) => {
                                const isCompleted = idx <= currentStatusIndex;
                                const isActive = idx === currentStatusIndex;
                                
                                // Step labels translations
                                const stepLabels: { [key: string]: { title: string; subtitle: string } } = {
                                  Pendiente: { title: 'Pedido Confirmado', subtitle: 'Validando orden en cola de bodega' },
                                  Preparando: { title: 'En Preparación', subtitle: 'Seleccionando prendas y empaque premium' },
                                  Despachado: { title: 'En Camino / Despachado', subtitle: 'Entregado a ruta de transportación' },
                                  Entregado: { title: 'Entregado', subtitle: 'Pedido arribó con éxito a destino' }
                                };

                                return (
                                  <div key={step} className="relative">
                                    {/* Indicator Dot */}
                                    <div className="absolute -left-[31px] top-0.5 flex items-center justify-center">
                                      {isCompleted ? (
                                        <motion.div 
                                          className={`w-[11px] h-[11px] border flex items-center justify-center ${
                                            isActive 
                                              ? 'bg-orange-electric border-orange-electric shadow-[0_0_10px_rgba(255,107,0,0.5)] scale-125' 
                                              : 'bg-neutral-900 border-neutral-900 dark:bg-white dark:border-white'
                                          }`}
                                          initial={{ scale: 0.5 }}
                                          animate={{ scale: isActive ? 1.25 : 1 }}
                                        >
                                          {isActive && (
                                            <span className="absolute inline-flex h-full w-full bg-orange-electric/40 animate-ping" />
                                          )}
                                          <Check size={6} className={isActive ? 'text-white' : 'text-white dark:text-neutral-950'} />
                                        </motion.div>
                                      ) : (
                                        <div className="w-[9px] h-[9px] bg-neutral-200 border border-neutral-300 dark:bg-neutral-900 dark:border-neutral-800" />
                                      )}
                                    </div>

                                    {/* Text Block */}
                                    <div className="text-left pl-2">
                                      <div className="flex items-center gap-2">
                                        <span className={`text-xs font-display uppercase tracking-wider ${
                                          isActive 
                                            ? 'text-orange-electric font-black' 
                                            : isCompleted 
                                              ? 'text-neutral-950 dark:text-white font-bold' 
                                              : 'text-neutral-400 font-medium'
                                        }`}>
                                          {stepLabels[step].title}
                                        </span>
                                        {isActive && (
                                          <span className="text-[8px] bg-orange-electric/10 text-orange-electric px-1.5 py-0.5 font-mono font-extrabold uppercase animate-pulse">
                                            Estado Actual
                                          </span>
                                        )}
                                      </div>
                                      <p className="text-[10px] text-neutral-500 mt-0.5 max-w-sm leading-relaxed">
                                        {stepLabels[step].subtitle}
                                      </p>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>

                          {/* Order Package Contents Summary */}
                          <div className={`border p-4 rounded-none ${
                            isDarkMode ? 'bg-[#0A0A0A] border-neutral-900' : 'bg-neutral-50 border-neutral-200'
                          }`}>
                            <div className="flex items-center gap-2 mb-3">
                              <Package size={14} className="text-neutral-500" />
                              <span className="text-[9px] font-mono uppercase font-black text-neutral-500 tracking-widest">
                                Contenido de la Caja VÉRTICE ({foundOrder.items.length} {foundOrder.items.length === 1 ? 'ítem' : 'ítems'})
                              </span>
                            </div>
                            <div className="space-y-2 max-h-[140px] overflow-y-auto pr-2">
                              {foundOrder.items.map((item, idx) => (
                                <div key={idx} className="flex gap-3 items-center text-xs">
                                  <img 
                                    src={item.product.image} 
                                    alt={item.product.name} 
                                    className="w-8 h-8 object-cover border border-neutral-200 dark:border-neutral-800" 
                                    referrerPolicy="no-referrer"
                                  />
                                  <div className="flex-1 min-w-0">
                                    <p className="font-bold truncate text-neutral-900 dark:text-white">{item.product.name}</p>
                                    <p className="text-[9px] text-neutral-500 font-mono">
                                      Talla {item.selectedSize} • {item.selectedColor} • Cantidad {item.quantity}
                                    </p>
                                  </div>
                                  <span className="font-mono text-neutral-500 text-[11px]">
                                    {formatCurrency(item.product.price * item.quantity)}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>

                          {/* Delivery info & help notice */}
                          <div className="flex items-center gap-2.5 p-3.5 bg-emerald-500/5 border border-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-mono text-[10px] leading-relaxed">
                            <Calendar size={14} className="shrink-0" />
                            <p>
                              <strong className="uppercase">Entrega Estimada:</strong> {meta.estimatedDelivery}. Despachado por mensajería certificada con sellos premium herméticos.
                            </p>
                          </div>
                        </motion.div>
                      );
                    })()
                  ) : searchAttempted ? (
                    <motion.div
                      key="not-found"
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className="flex flex-col items-center justify-center py-10 text-center gap-4"
                    >
                      <div className="p-4 bg-red-500/5 text-red-500 rounded-none border border-red-500/15">
                        <Package size={36} className="text-red-500" />
                      </div>
                      <div className="space-y-1">
                        <h3 className="text-sm font-display font-black tracking-wider uppercase text-neutral-900 dark:text-white">Pedido no Encontrado</h3>
                        <p className="text-xs text-neutral-500 max-w-sm">
                          No localizamos ningún envío registrado bajo el código <strong className="font-mono text-orange-electric">#{searchId.toUpperCase()}</strong>. Verifica mayúsculas, guiones y números.
                        </p>
                      </div>
                    </motion.div>
                  ) : (
                    <motion.div
                      key="idle"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="flex flex-col items-center justify-center py-12 text-center text-neutral-400 gap-4"
                    >
                      <MapPin size={32} className="text-neutral-500 animate-bounce" />
                      <div>
                        <p className="text-xs font-bold uppercase tracking-wider text-neutral-500">¿Tienes un código de seguimiento?</p>
                        <p className="text-[10px] text-neutral-500 max-w-xs mt-1 leading-normal">
                          Coloca tu código premium de orden (por ejemplo <code className="font-mono bg-neutral-100 dark:bg-neutral-900 px-1 text-orange-electric py-0.5">VT-482910</code>) arriba para iniciar la monitorización remota.
                        </p>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Bottom footer bar */}
              <div className="p-4 border-t border-neutral-150 dark:border-neutral-900 text-center flex items-center justify-between font-mono text-[9px] text-neutral-400">
                <span>VÉRTICE LOGÍSTICA S.A.S</span>
                <span>BOGOTÁ, COLOMBIA</span>
              </div>
            </motion.div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
