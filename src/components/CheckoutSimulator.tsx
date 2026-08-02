import React, { useState } from 'react';
import { CartItem } from '../types';
import { X, Check, CreditCard, Truck, Receipt, ArrowRight, ShieldCheck, ShoppingBag, FlaskConical } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { formatCurrency } from '../utils';

// Tarjeta de demo — datos ficticios para pruebas visuales
const DEMO_CARD = {
  number: '4242 4242 4242 4242',
  name: 'TITULAR DE PRUEBA',
  expiry: '12/26',
  cvv: '123',
};

interface CheckoutSimulatorProps {
  isOpen: boolean;
  onClose: () => void;
  cartItems: CartItem[];
  discountPercent: number;
  couponCode: string;
  onCheckoutSuccess: (orderDetails: {
    id: string;
    customerName: string;
    customerEmail: string;
    customerPhone: string;
    customerAddress: string;
    customerCity: string;
    shippingMethod: 'standard' | 'express';
    total: number;
  }) => void;
  isDarkMode: boolean;
  onOpenTracking?: (orderId: string) => void;
}

export default function CheckoutSimulator({
  isOpen,
  onClose,
  cartItems,
  discountPercent,
  couponCode,
  onCheckoutSuccess,
  isDarkMode,
  onOpenTracking,
}: CheckoutSimulatorProps) {
  const [step, setStep] = useState<1 | 2 | 3>(1);

  // Paso 1 — datos de envío
  const [nombre, setNombre] = useState('');
  const [correo, setCorreo] = useState('');
  const [direccion, setDireccion] = useState('');
  const [ciudad, setCiudad] = useState('');
  const [telefono, setTelefono] = useState('');
  const [shippingMethod, setShippingMethod] = useState<'standard' | 'express'>('standard');

  // Paso 2 — tarjeta demo (editable pero pre-rellenada)
  const [cardNumber, setCardNumber] = useState(DEMO_CARD.number);
  const [cardName, setCardName] = useState(DEMO_CARD.name);
  const [cardExpiry, setCardExpiry] = useState(DEMO_CARD.expiry);
  const [cardCvv, setCardCvv] = useState(DEMO_CARD.cvv);
  const [procesando, setProcesando] = useState(false);

  const [orderId, setOrderId] = useState('');

  // Cálculos
  const subtotal = cartItems.reduce((acc, item) => acc + item.product.price * item.quantity, 0);
  const discountAmount = subtotal * (discountPercent / 100);
  const shippingCost = subtotal >= 350000 ? 0 : (shippingMethod === 'standard' ? 12000 : 25000);
  const total = subtotal - discountAmount + shippingCost;

  const handleStep1 = (e: React.FormEvent) => {
    e.preventDefault();
    const id = 'VT-' + Math.floor(100000 + Math.random() * 900000);
    setOrderId(id);
    setStep(2);
  };

  const handleStep2 = (e: React.FormEvent) => {
    e.preventDefault();
    setProcesando(true);
    // Simula delay de procesamiento de 1.5s
    setTimeout(() => {
      setProcesando(false);
      setStep(3);
    }, 1500);
  };

  const handleCompleteOrder = () => {
    onCheckoutSuccess({
      id: orderId,
      customerName: nombre,
      customerEmail: correo,
      customerPhone: telefono,
      customerAddress: direccion,
      customerCity: ciudad,
      shippingMethod,
      total,
    });
    onClose();
    setStep(1);
    setNombre(''); setCorreo(''); setDireccion(''); setCiudad(''); setTelefono('');
    setCardNumber(DEMO_CARD.number); setCardName(DEMO_CARD.name);
    setCardExpiry(DEMO_CARD.expiry); setCardCvv(DEMO_CARD.cvv);
  };

  const formatCardNumber = (val: string) => {
    const n = val.replace(/\D/g, '');
    const chunks = n.match(/.{1,4}/g);
    return chunks ? chunks.slice(0, 4).join(' ') : '';
  };

  const formatExpiry = (val: string) => {
    const n = val.replace(/\D/g, '').slice(0, 4);
    return n.length > 2 ? `${n.slice(0, 2)}/${n.slice(2)}` : n;
  };

  const inputCls = `w-full p-2.5 text-xs border focus:outline-none focus:border-orange-electric bg-transparent transition-colors ${
    isDarkMode ? 'border-neutral-700 text-white placeholder-neutral-600' : 'border-neutral-300 text-neutral-900 placeholder-neutral-400'
  }`;


  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-start md:items-center justify-center p-4 overflow-y-auto"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={step !== 3 ? onClose : undefined}
          >
            <motion.div
              className={`relative my-auto w-full max-w-4xl shadow-2xl overflow-hidden flex flex-col md:flex-row border ${
                isDarkMode ? 'bg-[#0E0E0E] text-white border-neutral-800' : 'bg-white text-neutral-900 border-neutral-200'
              }`}
              initial={{ scale: 0.95, opacity: 0, y: 30 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 30 }}
              onClick={(e) => e.stopPropagation()}
            >
              {step !== 3 && (
                <button onClick={onClose} className={`absolute top-4 right-4 z-10 p-2 transition-colors ${isDarkMode ? 'text-neutral-400 hover:text-white' : 'text-neutral-500 hover:text-neutral-900'}`}>
                  <X size={18} />
                </button>
              )}

              {/* ── LEFT: formularios ── */}
              <div className={`w-full md:w-3/5 p-6 md:p-8 border-r ${isDarkMode ? 'border-neutral-800' : 'border-neutral-100'}`}>

                {/* Stepper */}
                <div className="flex items-center gap-2 mb-7 text-xs font-display">
                  {[{n:1,label:'Envío'},{n:2,label:'Pago'},{n:3,label:'Listo'}].map(({n,label},i) => (
                    <React.Fragment key={n}>
                      {i > 0 && <div className={`flex-1 h-px ${step > i ? 'bg-orange-electric' : isDarkMode ? 'bg-neutral-800' : 'bg-neutral-200'}`} />}
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className={`w-5 h-5 flex items-center justify-center rounded-full text-[10px] font-bold ${
                          step === n && n === 3 ? 'bg-emerald-500 text-white' :
                          step >= n ? 'bg-orange-electric text-white' :
                          isDarkMode ? 'bg-neutral-800 text-neutral-500' : 'bg-neutral-200 text-neutral-400'
                        }`}>{n}</span>
                        <span className={`hidden sm:block ${step === n ? 'font-black text-orange-electric' : isDarkMode ? 'text-neutral-500' : 'text-neutral-400'}`}>{label}</span>
                      </div>
                    </React.Fragment>
                  ))}
                </div>


                {/* ── PASO 1: Envío ── */}
                {step === 1 && (
                  <form onSubmit={handleStep1} className="space-y-4">
                    <h2 className="text-lg font-display font-extrabold tracking-wider uppercase flex items-center gap-2">
                      <Truck size={18} className="text-orange-electric" /> Datos de Envío
                    </h2>
                    <div>
                      <label className="block text-[10px] font-extrabold uppercase tracking-widest text-neutral-400 mb-1">Nombre Completo *</label>
                      <input type="text" required value={nombre} onChange={e => setNombre(e.target.value)} placeholder="Tu nombre completo" className={inputCls} />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[10px] font-extrabold uppercase tracking-widest text-neutral-400 mb-1">Correo *</label>
                        <input type="email" required value={correo} onChange={e => setCorreo(e.target.value)} placeholder="tu@correo.com" className={inputCls} />
                      </div>
                      <div>
                        <label className="block text-[10px] font-extrabold uppercase tracking-widest text-neutral-400 mb-1">Teléfono *</label>
                        <input type="tel" required value={telefono} onChange={e => setTelefono(e.target.value)} placeholder="+57 300..." className={inputCls} />
                      </div>
                    </div>
                    <div className="grid grid-cols-3 gap-3">
                      <div className="col-span-2">
                        <label className="block text-[10px] font-extrabold uppercase tracking-widest text-neutral-400 mb-1">Dirección *</label>
                        <input type="text" required value={direccion} onChange={e => setDireccion(e.target.value)} placeholder="Calle 100 #15-30 Apto 402" className={inputCls} />
                      </div>
                      <div>
                        <label className="block text-[10px] font-extrabold uppercase tracking-widest text-neutral-400 mb-1">Ciudad *</label>
                        <input type="text" required value={ciudad} onChange={e => setCiudad(e.target.value)} placeholder="Bogotá" className={inputCls} />
                      </div>
                    </div>
                    <div className="pt-2">
                      <span className="block text-[10px] font-extrabold uppercase tracking-widest text-neutral-400 mb-2">Método de Envío</span>
                      <div className="grid grid-cols-2 gap-3">
                        {([['standard','Envío Estándar','3 a 5 días hábiles',12000],['express','Express Prioritario','24-48 horas',25000]] as const).map(([val,title,desc,cost]) => (
                          <label key={val} className={`p-3 border flex items-start gap-2.5 cursor-pointer transition-all ${shippingMethod === val ? 'border-orange-electric bg-orange-electric/5' : isDarkMode ? 'border-neutral-800' : 'border-neutral-200'}`}>
                            <input type="radio" name="shipping" checked={shippingMethod === val} onChange={() => setShippingMethod(val)} className="mt-0.5 accent-orange-electric" />
                            <div>
                              <span className="block text-xs font-bold uppercase">{title}</span>
                              <span className={`block text-[10px] mt-0.5 ${isDarkMode ? 'text-neutral-500' : 'text-neutral-400'}`}>{desc}</span>
                              <span className="block text-[11px] font-bold text-orange-electric mt-1">
                                {subtotal >= 350000 ? 'Gratuito' : formatCurrency(cost)}
                              </span>
                            </div>
                          </label>
                        ))}
                      </div>
                    </div>
                    <button type="submit" className="w-full h-12 bg-orange-electric hover:bg-[#e04a00] text-white text-xs font-display font-extrabold uppercase tracking-widest flex items-center justify-center gap-2 transition-colors mt-4">
                      Continuar al Pago <ArrowRight size={13} />
                    </button>
                  </form>
                )}


                {/* ── PASO 2: Pago demo ── */}
                {step === 2 && (
                  <form onSubmit={handleStep2} className="space-y-4">
                    <h2 className="text-lg font-display font-extrabold tracking-wider uppercase flex items-center gap-2">
                      <CreditCard size={18} className="text-orange-electric" /> Pago Demo
                    </h2>

                    {/* Banner modo demo */}
                    <div className="flex items-start gap-2.5 p-3 bg-amber-500/10 border border-amber-500/30 text-amber-500 text-[11px] font-mono">
                      <FlaskConical size={14} className="shrink-0 mt-0.5" />
                      <span>
                        <strong>Modo demo activo.</strong> Los datos de tarjeta están prellenados con valores de prueba. Ningún cargo real será realizado.
                        Cuando actives Wompi, este paso se reemplazará con el pago real.
                      </span>
                    </div>

                    {/* Tarjeta animada */}
                    <div className="relative w-full aspect-[1.58/1] max-w-[320px] mx-auto rounded-xl p-5 bg-gradient-to-br from-[#1a1a1a] via-[#FF5500] to-[#0d0d0d] text-white shadow-xl flex flex-col justify-between overflow-hidden">
                      <div className="absolute -right-8 -top-8 w-24 h-24 rounded-full bg-orange-electric/30 blur-2xl" />
                      <div className="flex justify-between items-center z-10">
                        <span className="text-xs font-display font-black tracking-widest">VÉRTICE</span>
                        <div className="bg-yellow-400 w-8 h-5 rounded opacity-80" />
                      </div>
                      <div className="space-y-1 z-10">
                        <span className="block text-xs font-mono tracking-widest">{cardNumber || '•••• •••• •••• ••••'}</span>
                        <div className="flex justify-between text-[9px] font-mono tracking-wider text-white/70">
                          <span>{cardName || 'TITULAR'}</span>
                          <span>{cardExpiry || 'MM/AA'}</span>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-3">
                      <div>
                        <label className="block text-[10px] font-extrabold uppercase tracking-widest text-neutral-400 mb-1">Titular de la tarjeta</label>
                        <input type="text" value={cardName} onChange={e => setCardName(e.target.value.toUpperCase())} className={inputCls} />
                      </div>
                      <div>
                        <label className="block text-[10px] font-extrabold uppercase tracking-widest text-neutral-400 mb-1">Número de tarjeta</label>
                        <input type="text" maxLength={19} value={cardNumber} onChange={e => setCardNumber(formatCardNumber(e.target.value))} className={inputCls} />
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[10px] font-extrabold uppercase tracking-widest text-neutral-400 mb-1">Vencimiento</label>
                          <input type="text" maxLength={5} placeholder="MM/AA" value={cardExpiry} onChange={e => setCardExpiry(formatExpiry(e.target.value))} className={inputCls} />
                        </div>
                        <div>
                          <label className="block text-[10px] font-extrabold uppercase tracking-widest text-neutral-400 mb-1">CVV</label>
                          <input type="password" maxLength={4} value={cardCvv} onChange={e => setCardCvv(e.target.value.replace(/\D/g,''))} className={inputCls} />
                        </div>
                      </div>
                    </div>

                    <button type="submit" disabled={procesando} className="w-full h-12 bg-orange-electric hover:bg-[#e04a00] disabled:opacity-60 text-white text-xs font-display font-extrabold uppercase tracking-widest flex items-center justify-center gap-2 transition-colors">
                      {procesando ? (
                        <><span className="animate-spin border-2 border-white/30 border-t-white rounded-full w-4 h-4" /> Procesando...</>
                      ) : (
                        <><ShieldCheck size={14} /> Confirmar pago {formatCurrency(total)}</>
                      )}
                    </button>

                    <button type="button" onClick={() => setStep(1)} className={`text-[11px] transition-colors ${isDarkMode ? 'text-neutral-500 hover:text-white' : 'text-neutral-400 hover:text-neutral-700'}`}>
                      ← Volver a datos de envío
                    </button>
                  </form>
                )}


                {/* ── PASO 3: Confirmación ── */}
                {step === 3 && (
                  <div className="text-center py-6 space-y-5">
                    <div className="w-16 h-16 bg-emerald-500 rounded-full mx-auto flex items-center justify-center shadow-lg">
                      <Check size={30} className="text-white" />
                    </div>
                    <div>
                      <h2 className="text-xl font-display font-black uppercase text-emerald-500 tracking-wider">¡Pedido Confirmado!</h2>
                      <p className={`text-xs mt-1 ${isDarkMode ? 'text-neutral-400' : 'text-neutral-500'}`}>
                        Gracias, <strong>{nombre}</strong>. Tu pedido fue registrado exitosamente.
                      </p>
                    </div>

                    {/* Resumen completo */}
                    <div className={`p-4 text-left text-xs space-y-2 border ${isDarkMode ? 'bg-[#121212] border-neutral-800' : 'bg-neutral-50 border-neutral-200'}`}>
                      <div className={`flex justify-between pb-2 border-b font-bold ${isDarkMode ? 'border-neutral-700' : 'border-neutral-200'}`}>
                        <span className={isDarkMode ? 'text-neutral-400' : 'text-neutral-500'}>Código de pedido</span>
                        <span className="font-mono text-orange-electric">{orderId}</span>
                      </div>
                      {[
                        ['Nombre', nombre],
                        ['Correo', correo],
                        ['Teléfono', telefono],
                        ['Dirección', `${direccion}, ${ciudad}`],
                        ['Envío', shippingMethod === 'standard' ? 'Estándar (3-5 días)' : 'Express (24-48h)'],
                      ].map(([label, val]) => (
                        <div key={label} className="flex justify-between gap-4">
                          <span className={isDarkMode ? 'text-neutral-500' : 'text-neutral-400'}>{label}</span>
                          <span className={`text-right font-medium max-w-[60%] ${isDarkMode ? 'text-white' : 'text-neutral-900'}`}>{val}</span>
                        </div>
                      ))}
                      <div className={`flex justify-between pt-2 border-t font-black text-sm ${isDarkMode ? 'border-neutral-700' : 'border-neutral-200'}`}>
                        <span>Total</span>
                        <span className="text-orange-electric">{formatCurrency(total)}</span>
                      </div>
                    </div>

                    <p className={`text-[10px] ${isDarkMode ? 'text-neutral-600' : 'text-neutral-400'}`}>
                      Se envió confirmación a <strong>{correo}</strong>
                    </p>

                    <div className="flex flex-col sm:flex-row gap-3 justify-center pt-1">
                      <button
                        onClick={() => { handleCompleteOrder(); if (onOpenTracking) onOpenTracking(orderId); }}
                        className="flex items-center justify-center gap-2 px-5 py-2.5 border-2 border-orange-electric text-orange-electric text-xs font-display font-black uppercase tracking-widest hover:bg-orange-electric hover:text-white transition-all"
                      >
                        <Truck size={14} /> Rastrear Pedido
                      </button>
                      <button
                        onClick={handleCompleteOrder}
                        className="flex items-center justify-center gap-2 px-5 py-2.5 bg-orange-electric hover:bg-[#e04a00] text-white text-xs font-display font-black uppercase tracking-widest transition-colors"
                      >
                        <ShoppingBag size={14} /> Seguir Comprando
                      </button>
                    </div>
                  </div>
                )}
              </div>


              {/* ── RIGHT: Resumen del pedido ── */}
              {step !== 3 && (
                <div className={`w-full md:w-2/5 p-6 md:p-8 flex flex-col justify-between ${isDarkMode ? 'bg-[#121212]' : 'bg-neutral-50'}`}>
                  <div>
                    <h3 className="font-display font-bold text-xs uppercase tracking-widest mb-4 flex items-center gap-2">
                      <Receipt size={14} className="text-orange-electric" /> Resumen del Pedido
                    </h3>
                    <div className="space-y-3.5 max-h-[240px] overflow-y-auto pr-1">
                      {cartItems.map((item, idx) => (
                        <div key={idx} className="flex gap-3 text-xs">
                          <img src={item.product.image} alt={item.product.name} className={`w-12 h-16 object-cover flex-shrink-0 ${isDarkMode ? 'bg-neutral-900' : 'bg-neutral-100'}`} referrerPolicy="no-referrer" />
                          <div className="flex-1 min-w-0">
                            <h4 className="font-bold line-clamp-1 text-[11px]">{item.product.name}</h4>
                            <p className={`text-[10px] mt-0.5 ${isDarkMode ? 'text-neutral-500' : 'text-neutral-400'}`}>Talla {item.selectedSize} · {item.selectedColor}</p>
                            <p className={`text-[10px] mt-0.5 ${isDarkMode ? 'text-neutral-500' : 'text-neutral-400'}`}>Cant: {item.quantity} × {formatCurrency(item.product.price)}</p>
                          </div>
                          <span className="font-bold text-[11px] font-mono shrink-0">{formatCurrency(item.product.price * item.quantity)}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className={`pt-5 border-t space-y-2 mt-5 ${isDarkMode ? 'border-neutral-800' : 'border-neutral-200'}`}>
                    <div className={`flex justify-between text-xs ${isDarkMode ? 'text-neutral-400' : 'text-neutral-500'}`}>
                      <span>Subtotal</span><span>{formatCurrency(subtotal)}</span>
                    </div>
                    {discountPercent > 0 && (
                      <div className="flex justify-between text-xs text-emerald-500 font-semibold">
                        <span>Descuento {discountPercent}%{couponCode ? ` "${couponCode}"` : ''}</span>
                        <span>−{formatCurrency(discountAmount)}</span>
                      </div>
                    )}
                    <div className={`flex justify-between text-xs ${isDarkMode ? 'text-neutral-400' : 'text-neutral-500'}`}>
                      <span>Envío</span><span>{shippingCost === 0 ? 'GRATIS' : formatCurrency(shippingCost)}</span>
                    </div>
                    <div className={`flex justify-between text-sm font-display font-black pt-2 border-t ${isDarkMode ? 'border-neutral-800' : 'border-neutral-200'}`}>
                      <span>TOTAL</span><span className="text-orange-electric text-base">{formatCurrency(total)}</span>
                    </div>
                    <div className={`flex items-start gap-2 p-3 border text-[10px] mt-3 ${isDarkMode ? 'bg-orange-electric/5 border-orange-electric/20 text-neutral-400' : 'bg-orange-50 border-orange-100 text-neutral-500'}`}>
                      <ShieldCheck size={13} className="text-orange-electric shrink-0 mt-0.5" />
                      <span>Entorno de demostración. Ningún cobro real será procesado.</span>
                    </div>
                  </div>
                </div>
              )}
            </motion.div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
