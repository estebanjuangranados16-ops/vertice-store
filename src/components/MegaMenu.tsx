import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ChevronDown, ArrowRight, Tag, Flame, Sparkles } from 'lucide-react';

// ─── Types ───────────────────────────────────────────────────────────────────

interface SubItem {
  label: string;
  badge?: string;
  badgeColor?: string;
}

interface Category {
  label: string;
  tag: string;
  image: string;
  description: string;
  count?: number;
  sub: SubItem[];
}

interface MegaMenuProps {
  isDarkMode: boolean;
  selectedNavCategory: string;
  onSelectCategory: (cat: string) => void;
}

// ─── Category Data ────────────────────────────────────────────────────────────

const CATEGORIES: Category[] = [
  {
    label: 'Hombre',
    tag: 'Streetwear',
    image: 'https://images.unsplash.com/photo-1544161515-4ab6ce6db874?auto=format&fit=crop&q=80&w=600',
    description: 'Siluetas urbanas para el hombre que define su propio estilo.',
    sub: [
      { label: 'Chaquetas', badge: 'HOT', badgeColor: 'bg-orange-electric' },
      { label: 'Hoodies' },
      { label: 'Camisetas' },
      { label: 'Pantalones' },
      { label: 'Cargo & Utilitario', badge: 'OFERTA', badgeColor: 'bg-emerald-500' },
    ],
  },
  {
    label: 'Mujer',
    tag: 'Edición Limitada',
    image: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&q=80&w=600',
    description: 'Alta costura y vanguardia urbana fusionadas en cada prenda.',
    sub: [
      { label: 'Trench & Abrigos', badge: 'NEW', badgeColor: 'bg-orange-electric' },
      { label: 'Tops & Blusas' },
      { label: 'Camisas de Lino' },
      { label: 'Vestidos' },
      { label: 'Sets & Conjuntos' },
    ],
  },
  {
    label: 'Niños',
    tag: 'Kids Line',
    image: 'https://images.unsplash.com/photo-1519457431-44ccd64a579b?auto=format&fit=crop&q=80&w=600',
    description: 'La moda urbana más cómoda pensada para los pequeños exploradores.',
    sub: [
      { label: 'Chaquetas Infantiles' },
      { label: 'Conjuntos Jogging' },
      { label: 'Polos & Camisetas' },
      { label: 'Temporada Escolar', badge: 'NEW', badgeColor: 'bg-orange-electric' },
    ],
  },
  {
    label: 'Calzado',
    tag: 'Hype Sneakers',
    image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&q=80&w=600',
    description: 'Suela reactiva, diseño único. El hype que mereces a diario.',
    sub: [
      { label: 'Sneakers', badge: 'HOT', badgeColor: 'bg-orange-electric' },
      { label: 'Botas Urbanas' },
      { label: 'Slides & Sandalias' },
      { label: 'Running Tech' },
    ],
  },
  {
    label: 'Accesorios',
    tag: 'Essentials',
    image: 'https://images.unsplash.com/photo-1572635196237-14b3f281503f?auto=format&fit=crop&q=80&w=600',
    description: 'El detalle final que transforma cada look en un statement.',
    sub: [
      { label: 'Gafas de Sol', badge: 'BEST SELLER', badgeColor: 'bg-orange-electric' },
      { label: 'Bolsos & Mochilas' },
      { label: 'Gorras & Sombreros' },
      { label: 'Cinturones' },
      { label: 'Joyería Urbana' },
    ],
  },
];

// ─── Component ────────────────────────────────────────────────────────────────

export default function MegaMenu({ isDarkMode, selectedNavCategory, onSelectCategory }: MegaMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [hoveredCat, setHoveredCat] = useState<Category>(CATEGORIES[0]);
  const containerRef = useRef<HTMLDivElement>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const isCategoryActive = CATEGORIES.some((c) => c.label === selectedNavCategory);

  // Close on outside click
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  // Close on ESC
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, []);

  const handleMouseEnterMenu = () => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
  };

  const handleMouseLeaveMenu = () => {
    closeTimer.current = setTimeout(() => setIsOpen(false), 180);
  };

  return (
    <div
      ref={containerRef}
      className="relative"
      onMouseEnter={() => {
        if (closeTimer.current) clearTimeout(closeTimer.current);
        setIsOpen(true);
      }}
      onMouseLeave={handleMouseLeaveMenu}
    >
      {/* Trigger Button */}
      <button
        onClick={() => setIsOpen((v) => !v)}
        aria-haspopup="true"
        aria-expanded={isOpen}
        className={`flex items-center gap-1.5 transition-all duration-200 relative py-2 text-xs font-display font-bold uppercase tracking-widest ${
          isCategoryActive
            ? 'text-orange-electric font-black'
            : isDarkMode
            ? 'text-neutral-400 hover:text-white'
            : 'text-neutral-600 hover:text-black'
        }`}
      >
        Categorías
        <ChevronDown
          size={12}
          className={`transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`}
        />
        {isCategoryActive && (
          <motion.div
            layoutId="activeNavIndicator"
            className="absolute bottom-0 left-0 right-0 h-0.5 bg-orange-electric"
            transition={{ type: 'spring', stiffness: 380, damping: 30 }}
          />
        )}
      </button>

      {/* Mega Panel */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.98 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            onMouseEnter={handleMouseEnterMenu}
            onMouseLeave={handleMouseLeaveMenu}
            className={`absolute top-full left-1/2 -translate-x-1/2 mt-0 w-[min(960px,calc(100vw-1rem))] border shadow-[0_24px_48px_-8px_rgba(0,0,0,0.22)] z-[60] overflow-hidden ${
              isDarkMode
                ? 'bg-[#0D0D0D] border-white/8 text-white'
                : 'bg-white border-neutral-200 text-neutral-900'
            }`}
            role="navigation"
            aria-label="Menú de categorías"
          >
            <div className="flex h-auto min-h-[320px] xl:h-[420px]">

              {/* Left: Category List Sidebar */}
              <div className={`w-44 xl:w-52 flex-shrink-0 border-r flex flex-col py-3 ${
                isDarkMode ? 'border-white/6 bg-[#0A0A0A]' : 'border-neutral-100 bg-neutral-50'
              }`}>
                <p className={`px-5 pb-3 pt-1 text-[9px] font-black uppercase tracking-[0.2em] font-mono ${
                  isDarkMode ? 'text-neutral-600' : 'text-neutral-400'
                }`}>
                  Categorías
                </p>
                {CATEGORIES.map((cat) => {
                  const isActive = selectedNavCategory === cat.label;
                  const isHovered = hoveredCat.label === cat.label;
                  return (
                    <button
                      key={cat.label}
                      onMouseEnter={() => setHoveredCat(cat)}
                      onClick={() => {
                        onSelectCategory(cat.label);
                        setIsOpen(false);
                      }}
                      className={`group relative text-left px-5 py-3 text-[11px] font-display font-bold uppercase tracking-widest flex items-center justify-between transition-all duration-150 ${
                        isHovered || isActive
                          ? isDarkMode
                            ? 'bg-white/5 text-orange-electric'
                            : 'bg-orange-electric/5 text-orange-electric'
                          : isDarkMode
                          ? 'text-neutral-400 hover:text-white'
                          : 'text-neutral-600 hover:text-neutral-900'
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        {isActive && (
                          <span className="w-1 h-1 rounded-full bg-orange-electric flex-shrink-0" />
                        )}
                        {!isActive && (
                          <span className={`w-1 h-1 rounded-full flex-shrink-0 transition-colors ${
                            isHovered ? 'bg-orange-electric' : isDarkMode ? 'bg-neutral-700' : 'bg-neutral-300'
                          }`} />
                        )}
                        {cat.label}
                      </span>
                      {(isHovered || isActive) && (
                        <ArrowRight size={11} className="text-orange-electric flex-shrink-0" />
                      )}
                      {/* Active left accent bar */}
                      {(isHovered || isActive) && (
                        <span className="absolute left-0 top-0 bottom-0 w-0.5 bg-orange-electric" />
                      )}
                    </button>
                  );
                })}

                {/* Footer CTA in sidebar */}
                <div className="mt-auto px-5 py-4">
                  <button
                    onClick={() => {
                      onSelectCategory('Ofertas');
                      setIsOpen(false);
                    }}
                    className="w-full flex items-center gap-2 text-[10px] font-black uppercase tracking-wider text-emerald-500 hover:text-emerald-400 transition-colors"
                  >
                    <Tag size={11} />
                    Ver Ofertas
                  </button>
                  <button
                    onClick={() => {
                      onSelectCategory('Nuevos');
                      setIsOpen(false);
                    }}
                    className="w-full flex items-center gap-2 mt-2 text-[10px] font-black uppercase tracking-wider text-orange-electric hover:text-orange-400 transition-colors"
                  >
                    <Sparkles size={11} />
                    Nuevos Ingresos
                  </button>
                </div>
              </div>

              {/* Right: Category Detail Panel */}
              <AnimatePresence mode="wait">
                <motion.div
                  key={hoveredCat.label}
                  initial={{ opacity: 0, x: 12 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -12 }}
                  transition={{ duration: 0.18, ease: 'easeOut' }}
                  className="flex-1 flex overflow-hidden"
                >
                  {/* Center: Hero Image — oculta en tablets medianas */}
                  <div className="hidden lg:block w-48 xl:w-56 flex-shrink-0 relative overflow-hidden">
                    <img
                      src={hoveredCat.image}
                      alt={hoveredCat.label}
                      className="w-full h-full object-cover"
                      loading="lazy"
                      referrerPolicy="no-referrer"
                    />
                    {/* Gradient overlay */}
                    <div className="absolute inset-0 bg-gradient-to-r from-black/60 via-black/20 to-transparent" />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />

                    {/* Active ring */}
                    {selectedNavCategory === hoveredCat.label && (
                      <div className="absolute inset-0 ring-2 ring-orange-electric ring-inset pointer-events-none" />
                    )}

                    {/* Category label on image */}
                    <div className="absolute bottom-0 left-0 right-0 p-4 space-y-0.5">
                      <span className="block text-[9px] font-mono font-black uppercase tracking-widest text-orange-electric">
                        {hoveredCat.tag}
                      </span>
                      <span className="block text-xl font-display font-black uppercase text-white leading-tight">
                        {hoveredCat.label}
                      </span>
                    </div>
                  </div>

                  {/* Subcategories + Description */}
                  <div className="flex-1 px-8 py-6 flex flex-col justify-between">
                    {/* Description */}
                    <div className="space-y-1 mb-5">
                      <p className={`text-[9px] font-mono uppercase tracking-[0.2em] ${
                        isDarkMode ? 'text-neutral-500' : 'text-neutral-400'
                      }`}>
                        Explorar
                      </p>
                      <p className={`text-sm leading-relaxed max-w-xs ${
                        isDarkMode ? 'text-neutral-300' : 'text-neutral-600'
                      }`}>
                        {hoveredCat.description}
                      </p>
                    </div>

                    {/* Sub-items grid */}
                    <div className="grid grid-cols-2 gap-1.5 mb-5">
                      {hoveredCat.sub.map((sub) => (
                        <button
                          key={sub.label}
                          onClick={() => {
                            onSelectCategory(hoveredCat.label);
                            setIsOpen(false);
                          }}
                          className={`group text-left px-3 py-2 text-[11px] font-medium flex items-center justify-between gap-2 transition-all duration-150 border ${
                            isDarkMode
                              ? 'border-white/5 text-neutral-300 hover:border-orange-electric/40 hover:text-white hover:bg-white/4'
                              : 'border-neutral-100 text-neutral-700 hover:border-orange-electric/50 hover:text-neutral-900 hover:bg-orange-electric/3'
                          }`}
                        >
                          <span className="truncate">{sub.label}</span>
                          <div className="flex items-center gap-1 flex-shrink-0">
                            {sub.badge && (
                              <span className={`${sub.badgeColor} text-white text-[8px] px-1.5 py-0.5 font-black leading-tight`}>
                                {sub.badge}
                              </span>
                            )}
                            <ArrowRight
                              size={10}
                              className="opacity-0 group-hover:opacity-100 text-orange-electric transition-opacity"
                            />
                          </div>
                        </button>
                      ))}
                    </div>

                    {/* CTA Button */}
                    <button
                      onClick={() => {
                        onSelectCategory(hoveredCat.label);
                        setIsOpen(false);
                      }}
                      className="self-start flex items-center gap-2 px-5 py-2.5 bg-orange-electric text-white text-[10px] font-display font-black uppercase tracking-widest hover:bg-[#e05e00] transition-colors group"
                    >
                      Ver toda la colección {hoveredCat.label}
                      <ArrowRight size={12} className="group-hover:translate-x-1 transition-transform" />
                    </button>
                  </div>

                  {/* Far right: Trending column — oculta en tablets */}
                  <div className={`hidden xl:flex w-40 flex-shrink-0 border-l px-5 py-6 flex-col gap-4 ${
                    isDarkMode ? 'border-white/5' : 'border-neutral-100'
                  }`}>
                    <div className="flex items-center gap-1.5">
                      <Flame size={11} className="text-orange-electric" />
                      <span className={`text-[9px] font-mono font-black uppercase tracking-widest ${
                        isDarkMode ? 'text-neutral-500' : 'text-neutral-400'
                      }`}>
                        Tendencias
                      </span>
                    </div>
                    <div className="space-y-3">
                      {['Best Sellers', 'Novedades 2026', 'Más Valorados', 'Colecciones VIP', 'Outlet −30%'].map((trend) => (
                        <button
                          key={trend}
                          onClick={() => {
                            onSelectCategory('Colecciones');
                            setIsOpen(false);
                          }}
                          className={`block text-left text-[11px] transition-colors leading-tight ${
                            isDarkMode
                              ? 'text-neutral-400 hover:text-orange-electric'
                              : 'text-neutral-500 hover:text-orange-electric'
                          }`}
                        >
                          {trend}
                        </button>
                      ))}
                    </div>

                    {/* Season badge */}
                    <div className={`mt-auto pt-4 border-t ${isDarkMode ? 'border-white/5' : 'border-neutral-100'}`}>
                      <span className={`text-[9px] font-mono uppercase tracking-widest leading-relaxed ${
                        isDarkMode ? 'text-neutral-600' : 'text-neutral-400'
                      }`}>
                        Colección<br />
                        <span className="text-orange-electric font-black">2026</span>
                      </span>
                    </div>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Bottom status bar */}
            <div className={`px-8 py-3 flex items-center justify-between border-t text-[10px] font-mono ${
              isDarkMode
                ? 'bg-[#080808] border-white/5 text-neutral-600'
                : 'bg-neutral-50 border-neutral-100 text-neutral-400'
            }`}>
              <span className="uppercase tracking-wider">
                VÉRTICE Studio — Colección 2026
              </span>
              <button
                onClick={() => {
                  onSelectCategory('Colecciones');
                  setIsOpen(false);
                }}
                className="flex items-center gap-1.5 text-orange-electric font-black uppercase tracking-wider hover:gap-2.5 transition-all duration-200"
              >
                Ver catálogo completo <ArrowRight size={11} />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
