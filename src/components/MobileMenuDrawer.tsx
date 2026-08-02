import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  ChevronDown,
  ArrowRight,
  Settings,
  Truck,
  Sun,
  Moon,
  Heart,
  ShoppingBag,
  User,
  Sparkles,
  Tag,
} from 'lucide-react';
import { CartItem, Product } from '../types';

// ─── Types ────────────────────────────────────────────────────────────────────

interface MobileMenuDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  isDarkMode: boolean;
  setIsDarkMode: (v: boolean) => void;
  selectedNavCategory: string;
  onSelectCategory: (cat: string) => void;
  onNavigate: (path: string) => void;
  onOpenTracking: () => void;
  onOpenCart: () => void;
  onOpenFavorites: () => void;
  onOpenAuth: () => void;
  cart: CartItem[];
  favorites: Product[];
  currentUserName?: string;
}

// ─── Category tree ────────────────────────────────────────────────────────────

const CATEGORIES = [
  {
    label: 'Hombre',
    icon: '👔',
    sub: ['Chaquetas', 'Hoodies', 'Camisetas', 'Pantalones', 'Cargo'],
  },
  {
    label: 'Mujer',
    icon: '👗',
    sub: ['Trench & Abrigos', 'Tops & Blusas', 'Camisas de Lino', 'Vestidos', 'Sets'],
  },
  {
    label: 'Niños',
    icon: '🧒',
    sub: ['Chaquetas', 'Conjuntos', 'Camisetas', 'Temporada Escolar'],
  },
  {
    label: 'Calzado',
    icon: '👟',
    sub: ['Sneakers', 'Botas Urbanas', 'Slides', 'Running Tech'],
  },
  {
    label: 'Accesorios',
    icon: '🕶️',
    sub: ['Gafas de Sol', 'Bolsos', 'Gorras', 'Cinturones'],
  },
];

// ─── Component ────────────────────────────────────────────────────────────────

export default function MobileMenuDrawer({
  isOpen,
  onClose,
  isDarkMode,
  setIsDarkMode,
  selectedNavCategory,
  onSelectCategory,
  onNavigate,
  onOpenTracking,
  onOpenCart,
  onOpenFavorites,
  onOpenAuth,
  cart,
  favorites,
  currentUserName,
}: MobileMenuDrawerProps) {
  const [expandedCat, setExpandedCat] = useState<string | null>(null);
  const drawerRef = useRef<HTMLDivElement>(null);

  const cartCount = cart.reduce((a, v) => a + v.quantity, 0);

  // Scroll lock + move focus into drawer on open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      const firstFocusable = drawerRef.current?.querySelector<HTMLElement>(
        'button:not([disabled]), [href], input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])'
      );
      firstFocusable?.focus();
    } else {
      document.body.style.overflow = '';
    }
    return () => { document.body.style.overflow = ''; };
  }, [isOpen]);

  // Escape key + focus trap
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { onClose(); return; }
      if (e.key !== 'Tab' || !drawerRef.current) return;
      const focusable = Array.from(
        drawerRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])'
        )
      );
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (e.shiftKey) {
        if (document.activeElement === first) { e.preventDefault(); last.focus(); }
      } else {
        if (document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const handleCategorySelect = (cat: string) => {
    onSelectCategory(cat);
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-[55] bg-black/60 backdrop-blur-sm md:hidden"
            onClick={onClose}
          />

          {/* Drawer panel */}
          <motion.div
            ref={drawerRef}
            role="dialog"
            aria-modal="true"
            aria-label="Menú de navegación"
            initial={{ x: '-100%' }}
            animate={{ x: 0 }}
            exit={{ x: '-100%' }}
            transition={{ type: 'spring', stiffness: 300, damping: 32, mass: 0.8 }}
            className={`fixed left-0 top-0 bottom-0 z-[60] w-[85vw] max-w-[340px] flex flex-col shadow-2xl md:hidden overflow-hidden ${
              isDarkMode ? 'bg-[#0A0A0A] text-white' : 'bg-white text-neutral-900'
            }`}
          >
            {/* ── Header ── */}
            <div className={`flex items-center justify-between px-5 py-4 border-b flex-shrink-0 ${
              isDarkMode ? 'border-white/8' : 'border-neutral-100'
            }`}>
              <span
                className="font-display font-black text-xl tracking-tighter uppercase cursor-pointer"
                onClick={onClose}
              >
                VÉRTICE<span className="text-orange-electric text-2xl leading-none">.</span>
              </span>
              <button
                onClick={onClose}
                className={`p-2 transition-colors ${
                  isDarkMode ? 'text-neutral-400 hover:text-white' : 'text-neutral-500 hover:text-neutral-900'
                }`}
                aria-label="Cerrar menú"
              >
                <X size={20} />
              </button>
            </div>

            {/* ── Quick actions bar ── */}
            <div className={`flex items-center gap-1 px-4 py-3 border-b flex-shrink-0 ${
              isDarkMode ? 'border-white/6 bg-white/2' : 'border-neutral-100 bg-neutral-50'
            }`}>
              <button
                onClick={() => { onOpenCart(); onClose(); }}
                className={`flex items-center gap-1.5 flex-1 justify-center py-2 text-[10px] font-black uppercase tracking-wider transition-colors relative ${
                  isDarkMode ? 'text-neutral-400 hover:text-white' : 'text-neutral-500 hover:text-neutral-900'
                }`}
              >
                <ShoppingBag size={16} />
                Bolsa
                {cartCount > 0 && (
                  <span className="absolute -top-0.5 left-1/2 ml-2 bg-orange-electric text-white text-[8px] font-black h-4 w-4 flex items-center justify-center rounded-full">
                    {cartCount}
                  </span>
                )}
              </button>

              <div className={`w-px h-6 ${isDarkMode ? 'bg-white/10' : 'bg-neutral-200'}`} />

              <button
                onClick={() => { onOpenFavorites(); onClose(); }}
                className={`flex items-center gap-1.5 flex-1 justify-center py-2 text-[10px] font-black uppercase tracking-wider transition-colors ${
                  isDarkMode ? 'text-neutral-400 hover:text-white' : 'text-neutral-500 hover:text-neutral-900'
                }`}
              >
                <Heart size={16} className={favorites.length > 0 ? 'fill-orange-electric text-orange-electric' : ''} />
                Wish
                {favorites.length > 0 && (
                  <span className="text-orange-electric font-black">({favorites.length})</span>
                )}
              </button>

              <div className={`w-px h-6 ${isDarkMode ? 'bg-white/10' : 'bg-neutral-200'}`} />

              <button
                onClick={() => setIsDarkMode(!isDarkMode)}
                className={`flex items-center gap-1.5 flex-1 justify-center py-2 text-[10px] font-black uppercase tracking-wider transition-colors ${
                  isDarkMode ? 'text-neutral-400 hover:text-white' : 'text-neutral-500 hover:text-neutral-900'
                }`}
              >
                {isDarkMode ? <Sun size={16} className="text-amber-400" /> : <Moon size={16} />}
                {isDarkMode ? 'Claro' : 'Oscuro'}
              </button>
            </div>

            {/* ── Scrollable nav content ── */}
            <div className="flex-1 overflow-y-auto">
              {/* Inicio */}
              <button
                onClick={() => { onSelectCategory('Inicio'); onClose(); }}
                className={`w-full text-left flex items-center justify-between px-5 py-4 text-[11px] font-display font-black uppercase tracking-widest border-b transition-colors ${
                  isDarkMode ? 'border-white/5' : 'border-neutral-100'
                } ${selectedNavCategory === 'Inicio' ? 'text-orange-electric' : isDarkMode ? 'text-neutral-300 hover:text-white' : 'text-neutral-700 hover:text-neutral-900'}`}
              >
                Inicio
                {selectedNavCategory === 'Inicio' && (
                  <span className="w-1.5 h-1.5 rounded-full bg-orange-electric flex-shrink-0" />
                )}
              </button>

              {/* ── CATEGORÍAS ACCORDION ── */}
              <div className={`border-b ${isDarkMode ? 'border-white/5' : 'border-neutral-100'}`}>
                <p className={`px-5 py-3 text-[9px] font-black uppercase tracking-[0.2em] font-mono ${
                  isDarkMode ? 'text-neutral-600' : 'text-neutral-400'
                }`}>
                  Categorías
                </p>

                {CATEGORIES.map((cat) => {
                  const isActive = selectedNavCategory === cat.label;
                  const isExpanded = expandedCat === cat.label;

                  return (
                    <div key={cat.label}>
                      {/* Category row */}
                      <div className={`flex items-center border-b ${
                        isDarkMode ? 'border-white/4' : 'border-neutral-50'
                      } ${isActive ? (isDarkMode ? 'bg-orange-electric/8' : 'bg-orange-electric/4') : ''}`}>
                        {/* Select category */}
                        <button
                          onClick={() => handleCategorySelect(cat.label)}
                          className={`flex-1 text-left flex items-center gap-3 px-5 py-3.5 text-[11px] font-display font-bold uppercase tracking-widest transition-colors ${
                            isActive
                              ? 'text-orange-electric'
                              : isDarkMode
                              ? 'text-neutral-300 hover:text-white'
                              : 'text-neutral-700 hover:text-neutral-900'
                          }`}
                        >
                          <span className="text-base leading-none">{cat.icon}</span>
                          {cat.label}
                          {isActive && (
                            <span className="ml-auto w-1.5 h-1.5 rounded-full bg-orange-electric flex-shrink-0" />
                          )}
                        </button>

                        {/* Expand/collapse subcategories */}
                        <button
                          onClick={() => setExpandedCat(isExpanded ? null : cat.label)}
                          className={`px-4 py-3.5 transition-colors flex-shrink-0 ${
                            isDarkMode ? 'text-neutral-500 hover:text-white' : 'text-neutral-400 hover:text-neutral-700'
                          }`}
                          aria-label={`${isExpanded ? 'Ocultar' : 'Mostrar'} subcategorías de ${cat.label}`}
                        >
                          <ChevronDown
                            size={14}
                            className={`transition-transform duration-200 ${isExpanded ? 'rotate-180 text-orange-electric' : ''}`}
                          />
                        </button>
                      </div>

                      {/* Subcategory list */}
                      <AnimatePresence initial={false}>
                        {isExpanded && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.2, ease: 'easeInOut' }}
                            className="overflow-hidden"
                          >
                            <div className={`pl-14 pr-5 py-2 space-y-0.5 ${
                              isDarkMode ? 'bg-white/2' : 'bg-neutral-50/70'
                            }`}>
                              {cat.sub.map((sub) => (
                                <button
                                  key={sub}
                                  onClick={() => handleCategorySelect(cat.label)}
                                  className={`w-full text-left flex items-center gap-2 py-2 px-3 text-[11px] font-medium transition-colors group ${
                                    isDarkMode
                                      ? 'text-neutral-400 hover:text-orange-electric'
                                      : 'text-neutral-500 hover:text-orange-electric'
                                  }`}
                                >
                                  <ArrowRight
                                    size={10}
                                    className="text-neutral-300 group-hover:text-orange-electric transition-colors flex-shrink-0"
                                  />
                                  {sub}
                                </button>
                              ))}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  );
                })}
              </div>

              {/* ── Quick links ── */}
              <div className={`border-b ${isDarkMode ? 'border-white/5' : 'border-neutral-100'}`}>
                <p className={`px-5 py-3 text-[9px] font-black uppercase tracking-[0.2em] font-mono ${
                  isDarkMode ? 'text-neutral-600' : 'text-neutral-400'
                }`}>
                  Colecciones
                </p>
                {[
                  { label: 'Nuevos Ingresos', cat: 'Nuevos', icon: <Sparkles size={14} />, badge: 'NEW', badgeColor: 'bg-orange-electric' },
                  { label: 'Ofertas & Descuentos', cat: 'Ofertas', icon: <Tag size={14} />, badge: '−30%', badgeColor: 'bg-emerald-500' },
                  { label: 'Best Sellers', cat: 'Colecciones', icon: null, badge: null, badgeColor: '' },
                ].map(({ label, cat, icon, badge, badgeColor }) => (
                  <button
                    key={cat}
                    onClick={() => { onSelectCategory(cat); onClose(); }}
                    className={`w-full text-left flex items-center justify-between px-5 py-3.5 text-[11px] font-display font-bold uppercase tracking-widest border-b transition-colors ${
                      isDarkMode ? 'border-white/4' : 'border-neutral-50'
                    } ${
                      selectedNavCategory === cat
                        ? 'text-orange-electric'
                        : isDarkMode
                        ? 'text-neutral-300 hover:text-white'
                        : 'text-neutral-700 hover:text-neutral-900'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      {icon && <span className={selectedNavCategory === cat ? 'text-orange-electric' : isDarkMode ? 'text-neutral-500' : 'text-neutral-400'}>{icon}</span>}
                      {label}
                    </span>
                    {badge && (
                      <span className={`${badgeColor} text-white text-[8px] px-1.5 py-0.5 font-black leading-tight`}>
                        {badge}
                      </span>
                    )}
                  </button>
                ))}
              </div>

              {/* ── Utilities ── */}
              <div className="px-5 py-4 space-y-1">
                <button
                  onClick={() => { onOpenTracking(); onClose(); }}
                  className={`w-full text-left flex items-center gap-3 py-3 px-3 text-[11px] font-bold uppercase tracking-wider transition-colors rounded-sm ${
                    isDarkMode ? 'text-neutral-400 hover:text-white hover:bg-white/5' : 'text-neutral-500 hover:text-neutral-900 hover:bg-neutral-100'
                  }`}
                >
                  <Truck size={15} className="text-orange-electric" />
                  Rastrear Pedido
                </button>
                <button
                  onClick={() => { onOpenAuth(); onClose(); }}
                  className={`w-full text-left flex items-center gap-3 py-3 px-3 text-[11px] font-bold uppercase tracking-wider transition-colors rounded-sm ${
                    isDarkMode ? 'text-neutral-400 hover:text-white hover:bg-white/5' : 'text-neutral-500 hover:text-neutral-900 hover:bg-neutral-100'
                  }`}
                >
                  <User size={15} />
                  {currentUserName ? `Hola, ${currentUserName.split(' ')[0]}` : 'Mi Cuenta'}
                </button>
                <button
                  onClick={() => { onNavigate('/admin'); onClose(); }}
                  className={`w-full text-left flex items-center gap-3 py-3 px-3 text-[11px] font-bold uppercase tracking-wider transition-colors rounded-sm ${
                    isDarkMode ? 'text-neutral-400 hover:text-white hover:bg-white/5' : 'text-neutral-500 hover:text-neutral-900 hover:bg-neutral-100'
                  }`}
                >
                  <Settings size={15} />
                  Panel Admin
                </button>
              </div>
            </div>

            {/* ── Footer ── */}
            <div className={`px-5 py-4 border-t flex-shrink-0 ${
              isDarkMode ? 'border-white/8 bg-white/2' : 'border-neutral-100 bg-neutral-50'
            }`}>
              <p className={`text-[9px] font-mono uppercase tracking-widest ${
                isDarkMode ? 'text-neutral-600' : 'text-neutral-400'
              }`}>
                VÉRTICE Studio © 2026 · Colombia
              </p>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
