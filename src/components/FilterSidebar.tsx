import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, ChevronDown, SlidersHorizontal, RotateCcw } from 'lucide-react';
import { Product } from '../types';
import { formatCurrency } from '../utils';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface FilterState {
  categories: string[];
  sizes: string[];
  colors: string[];
  tags: string[];
  minPrice: number;
  maxPrice: number;
  minRating: number;
  sortBy: 'relevance' | 'price-asc' | 'price-desc' | 'rating' | 'newest';
}

interface FilterSidebarProps {
  isOpen: boolean;
  onClose: () => void;
  isDarkMode: boolean;
  products: Product[];
  filters: FilterState;
  onFiltersChange: (filters: FilterState) => void;
  totalResults: number;
  /** 'inline' renders without overlay/animation — for the static desktop panel */
  variant?: 'overlay' | 'inline';
}

// ─── Default filters ──────────────────────────────────────────────────────────

export function defaultFilters(products: Product[]): FilterState {
  const maxP = products.reduce((m, p) => (p.price > m ? p.price : m), 0);
  return {
    categories: [],
    sizes: [],
    colors: [],
    tags: [],
    minPrice: 0,
    maxPrice: maxP || 900000,
    minRating: 0,
    sortBy: 'relevance',
  };
}

// ─── Apply filters ────────────────────────────────────────────────────────────

export function applyFilters(products: Product[], filters: FilterState): Product[] {
  let result = [...products];

  if (filters.categories.length > 0) {
    result = result.filter((p) => filters.categories.includes(p.category));
  }
  if (filters.sizes.length > 0) {
    result = result.filter((p) => p.sizes.some((s) => filters.sizes.includes(s)));
  }
  if (filters.colors.length > 0) {
    result = result.filter((p) => p.colors.some((c) => filters.colors.includes(c.name)));
  }
  if (filters.tags.length > 0) {
    result = result.filter((p) => p.tags.some((t) => filters.tags.includes(t)));
  }
  result = result.filter((p) => p.price >= filters.minPrice && p.price <= filters.maxPrice);
  if (filters.minRating > 0) {
    result = result.filter((p) => p.rating >= filters.minRating);
  }

  switch (filters.sortBy) {
    case 'price-asc':
      result.sort((a, b) => a.price - b.price);
      break;
    case 'price-desc':
      result.sort((a, b) => b.price - a.price);
      break;
    case 'rating':
      result.sort((a, b) => b.rating - a.rating);
      break;
    case 'newest':
      result.sort((a, b) => (b.tags.includes('NUEVOS') ? 1 : 0) - (a.tags.includes('NUEVOS') ? 1 : 0));
      break;
    default:
      break;
  }

  return result;
}

// ─── AccordionSection ─────────────────────────────────────────────────────────

function AccordionSection({
  title,
  children,
  isDarkMode,
  defaultOpen = true,
}: {
  title: string;
  children: React.ReactNode;
  isDarkMode: boolean;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className={`border-b ${isDarkMode ? 'border-white/6' : 'border-neutral-100'}`}>
      <button
        onClick={() => setOpen((v) => !v)}
        className={`w-full flex items-center justify-between py-3.5 px-5 text-[11px] font-display font-black uppercase tracking-widest transition-colors ${
          isDarkMode ? 'text-neutral-300 hover:text-white' : 'text-neutral-700 hover:text-neutral-900'
        }`}
      >
        {title}
        <ChevronDown
          size={13}
          className={`transition-transform duration-200 ${open ? 'rotate-180 text-orange-electric' : ''}`}
        />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2, ease: 'easeInOut' }}
            className="overflow-hidden"
          >
            <div className="pb-4 px-5">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function FilterSidebar({
  isOpen,
  onClose,
  isDarkMode,
  products,
  filters,
  onFiltersChange,
  totalResults,
  variant = 'overlay',
}: FilterSidebarProps) {
  // Compute available options from products
  const allCategories = Array.from(new Set(products.map((p) => p.category))).sort();
  const allSizes = Array.from(new Set(products.flatMap((p) => p.sizes))).sort();
  const allColors = Array.from(new Set(products.flatMap((p) => p.colors.map((c) => c.name)))).sort();
  const allTags = Array.from(new Set(products.flatMap((p) => p.tags))).sort();
  const absMin = 0;
  const absMax = products.reduce((m, p) => (p.price > m ? p.price : m), 0) || 900000;

  const hasActiveFilters =
    filters.categories.length > 0 ||
    filters.sizes.length > 0 ||
    filters.colors.length > 0 ||
    filters.tags.length > 0 ||
    filters.minRating > 0 ||
    filters.maxPrice < absMax ||
    filters.minPrice > 0;

  const toggle = <K extends 'categories' | 'sizes' | 'colors' | 'tags'>(
    key: K,
    value: string
  ) => {
    const arr = filters[key] as string[];
    const updated = arr.includes(value) ? arr.filter((v) => v !== value) : [...arr, value];
    onFiltersChange({ ...filters, [key]: updated });
  };

  const resetAll = () => onFiltersChange(defaultFilters(products));

  const chipCls = (active: boolean) =>
    `px-2.5 py-1 text-[10px] font-display font-bold uppercase tracking-wider border transition-all cursor-pointer select-none ${
      active
        ? 'bg-orange-electric border-orange-electric text-white'
        : isDarkMode
        ? 'border-white/8 text-neutral-400 hover:border-white/20 hover:text-white bg-transparent'
        : 'border-neutral-200 text-neutral-600 hover:border-neutral-400 hover:text-neutral-900 bg-white'
    }`;

  // ─── Shared filter sections (used by both variants) ───────────────────────
  const renderSections = () => (
    <>
      {/* Sort by */}
      <AccordionSection title="Ordenar por" isDarkMode={isDarkMode}>
        <div className="space-y-1">
          {[
            { value: 'relevance', label: 'Relevancia' },
            { value: 'price-asc', label: 'Precio: Menor a mayor' },
            { value: 'price-desc', label: 'Precio: Mayor a menor' },
            { value: 'rating', label: 'Mejor calificados' },
            { value: 'newest', label: 'Nuevos ingresos' },
          ].map(({ value, label }) => (
            <label
              key={value}
              className={`flex items-center gap-2.5 py-1.5 cursor-pointer group ${
                isDarkMode ? 'text-neutral-400 hover:text-white' : 'text-neutral-600 hover:text-neutral-900'
              }`}
            >
              <div
                className={`w-3.5 h-3.5 rounded-full border-2 flex-shrink-0 transition-colors ${
                  filters.sortBy === value
                    ? 'border-orange-electric bg-orange-electric'
                    : isDarkMode
                    ? 'border-neutral-600 group-hover:border-neutral-400'
                    : 'border-neutral-300 group-hover:border-neutral-500'
                }`}
              >
                {filters.sortBy === value && (
                  <div className="w-full h-full rounded-full bg-white scale-[0.45]" />
                )}
              </div>
              <input
                type="radio"
                name="sortBy"
                value={value}
                checked={filters.sortBy === value}
                onChange={() => onFiltersChange({ ...filters, sortBy: value as FilterState['sortBy'] })}
                className="sr-only"
              />
              <span className={`text-[11px] font-medium ${filters.sortBy === value ? 'text-orange-electric font-bold' : ''}`}>
                {label}
              </span>
            </label>
          ))}
        </div>
      </AccordionSection>

      {/* Categories */}
      <AccordionSection title="Categoría" isDarkMode={isDarkMode}>
        <div className="flex flex-wrap gap-1.5">
          {allCategories.map((cat) => (
            <button
              key={cat}
              onClick={() => toggle('categories', cat)}
              className={chipCls(filters.categories.includes(cat))}
            >
              {cat}
            </button>
          ))}
        </div>
      </AccordionSection>

      {/* Price range */}
      <AccordionSection title="Precio" isDarkMode={isDarkMode}>
        <div className="space-y-4">
          {/* Min / Max labels */}
          <div className="flex items-center justify-between text-[10px] font-mono">
            <span className={`font-black ${isDarkMode ? 'text-neutral-300' : 'text-neutral-700'}`}>
              {formatCurrency(filters.minPrice)}
            </span>
            <span className="text-orange-electric font-black">
              {formatCurrency(filters.maxPrice)}
            </span>
          </div>

          {/* Dual-range track */}
          <div className="relative h-5 flex items-center">
            {/* Base track */}
            <div className={`absolute inset-x-0 h-1 rounded-full ${isDarkMode ? 'bg-neutral-700' : 'bg-neutral-200'}`} />

            {/* Active track segment */}
            <div
              className="absolute h-1 bg-orange-electric rounded-full pointer-events-none"
              style={{
                left: `${((filters.minPrice - absMin) / (absMax - absMin)) * 100}%`,
                right: `${100 - ((filters.maxPrice - absMin) / (absMax - absMin)) * 100}%`,
              }}
            />

            {/* Min handle */}
            <input
              type="range"
              min={absMin}
              max={absMax}
              step={10000}
              value={filters.minPrice}
              onChange={(e) => {
                const val = Math.min(Number(e.target.value), filters.maxPrice - 10000);
                onFiltersChange({ ...filters, minPrice: val });
              }}
              aria-label="Precio mínimo"
              className="absolute inset-x-0 w-full h-1 appearance-none bg-transparent cursor-pointer accent-orange-electric [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-orange-electric [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-white [&::-webkit-slider-thumb]:shadow-md [&::-moz-range-thumb]:w-4 [&::-moz-range-thumb]:h-4 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:bg-orange-electric [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-white [&::-moz-range-thumb]:shadow-md"
              style={{ zIndex: filters.minPrice >= filters.maxPrice - 10000 ? 5 : 3 }}
            />

            {/* Max handle */}
            <input
              type="range"
              min={absMin}
              max={absMax}
              step={10000}
              value={filters.maxPrice}
              onChange={(e) => {
                const val = Math.max(Number(e.target.value), filters.minPrice + 10000);
                onFiltersChange({ ...filters, maxPrice: val });
              }}
              aria-label="Precio máximo"
              className="absolute inset-x-0 w-full h-1 appearance-none bg-transparent cursor-pointer accent-orange-electric [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-orange-electric [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-white [&::-webkit-slider-thumb]:shadow-md [&::-moz-range-thumb]:w-4 [&::-moz-range-thumb]:h-4 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:bg-orange-electric [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-white [&::-moz-range-thumb]:shadow-md"
              style={{ zIndex: 4 }}
            />
          </div>

          {/* Quick presets */}
          <div className="flex flex-wrap gap-1.5 pt-1">
            {[
              { label: '< 250k', min: 0,      max: 250000 },
              { label: '< 400k', min: 0,      max: 400000 },
              { label: '< 600k', min: 0,      max: 600000 },
              { label: 'Todos',  min: absMin, max: absMax  },
            ].map(({ label, min, max }) => (
              <button
                key={label}
                onClick={() => onFiltersChange({ ...filters, minPrice: min, maxPrice: max })}
                className={chipCls(filters.minPrice === min && filters.maxPrice === max)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </AccordionSection>

      {/* Sizes */}
      <AccordionSection title="Talla" isDarkMode={isDarkMode}>
        <div className="flex flex-wrap gap-1.5">
          {allSizes.map((size) => (
            <button
              key={size}
              onClick={() => toggle('sizes', size)}
              className={`w-10 h-9 flex items-center justify-center text-[11px] font-mono border transition-all cursor-pointer ${
                filters.sizes.includes(size)
                  ? 'bg-orange-electric border-orange-electric text-white font-black'
                  : isDarkMode
                  ? 'border-white/8 text-neutral-400 hover:border-white/20 hover:text-white'
                  : 'border-neutral-200 text-neutral-600 hover:border-neutral-400'
              }`}
            >
              {size}
            </button>
          ))}
        </div>
      </AccordionSection>

      {/* Colors */}
      <AccordionSection title="Color" isDarkMode={isDarkMode} defaultOpen={false}>
        <div className="space-y-1.5">
          {allColors.map((color) => {
            const colorData = products
              .flatMap((p) => p.colors)
              .find((c) => c.name === color);
            const active = filters.colors.includes(color);
            return (
              <button
                key={color}
                onClick={() => toggle('colors', color)}
                className={`w-full flex items-center gap-3 py-1.5 px-2 transition-colors text-left text-[11px] ${
                  active
                    ? 'text-orange-electric font-bold'
                    : isDarkMode
                    ? 'text-neutral-400 hover:text-white'
                    : 'text-neutral-600 hover:text-neutral-900'
                }`}
              >
                <div
                  className={`w-4 h-4 rounded-full border-2 flex-shrink-0 ${
                    active ? 'ring-2 ring-orange-electric ring-offset-1 ring-offset-transparent' : 'border-transparent'
                  } ${colorData?.class ?? 'bg-neutral-400'}`}
                />
                {color}
                {active && <span className="ml-auto text-orange-electric">✓</span>}
              </button>
            );
          })}
        </div>
      </AccordionSection>

      {/* Tags */}
      <AccordionSection title="Colección" isDarkMode={isDarkMode} defaultOpen={false}>
        <div className="flex flex-wrap gap-1.5">
          {allTags.map((tag) => (
            <button
              key={tag}
              onClick={() => toggle('tags', tag)}
              className={chipCls(filters.tags.includes(tag))}
            >
              {tag}
            </button>
          ))}
        </div>
      </AccordionSection>

      {/* Rating */}
      <AccordionSection title="Calificación mínima" isDarkMode={isDarkMode} defaultOpen={false}>
        <div className="space-y-1">
          {[4.5, 4.0, 3.5, 0].map((rating) => (
            <button
              key={rating}
              onClick={() => onFiltersChange({ ...filters, minRating: rating })}
              className={`w-full flex items-center gap-2 py-1.5 px-2 transition-colors ${
                filters.minRating === rating
                  ? 'text-orange-electric font-bold'
                  : isDarkMode
                  ? 'text-neutral-400 hover:text-white'
                  : 'text-neutral-600 hover:text-neutral-900'
              }`}
            >
              <div
                className={`w-3 h-3 rounded-full border flex-shrink-0 ${
                  filters.minRating === rating
                    ? 'bg-orange-electric border-orange-electric'
                    : isDarkMode
                    ? 'border-neutral-600'
                    : 'border-neutral-300'
                }`}
              />
              <span className="text-[11px]">
                {rating === 0 ? 'Todos' : `${rating}+ ★`}
              </span>
            </button>
          ))}
        </div>
      </AccordionSection>
    </>
  );

  // ─── Shared footer ────────────────────────────────────────────────────────
  const renderFooter = () => (
    <div className={`px-5 py-4 border-t flex-shrink-0 ${isDarkMode ? 'border-white/6' : 'border-neutral-100'}`}>
      <p className={`text-[10px] font-mono uppercase tracking-widest ${isDarkMode ? 'text-neutral-500' : 'text-neutral-400'}`}>
        {totalResults} producto{totalResults !== 1 ? 's' : ''} encontrado{totalResults !== 1 ? 's' : ''}
      </p>
      {hasActiveFilters && (
        <button
          onClick={resetAll}
          className="mt-2 w-full py-2 text-[10px] font-black uppercase tracking-wider border border-orange-electric text-orange-electric hover:bg-orange-electric hover:text-white transition-colors"
        >
          Limpiar todos los filtros
        </button>
      )}
    </div>
  );

  // ─── Inline variant — desktop static panel (no animation, no overlay) ────
  if (variant === 'inline') {
    return (
      <aside
        className={`w-full flex flex-col overflow-hidden ${
          isDarkMode ? 'bg-[#0A0A0A] text-white' : 'bg-white text-neutral-900'
        }`}
      >
        {/* Header */}
        <div className={`flex items-center justify-between px-5 py-4 border-b flex-shrink-0 ${
          isDarkMode ? 'border-white/6' : 'border-neutral-100'
        }`}>
          <div className="flex items-center gap-2">
            <SlidersHorizontal size={15} className="text-orange-electric" />
            <span className="text-[11px] font-display font-black uppercase tracking-widest">Filtros</span>
            {hasActiveFilters && (
              <span className="bg-orange-electric text-white text-[9px] font-black px-1.5 py-0.5 leading-tight">
                ON
              </span>
            )}
          </div>
          {hasActiveFilters && (
            <button
              onClick={resetAll}
              className={`flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider transition-colors ${
                isDarkMode ? 'text-neutral-500 hover:text-orange-electric' : 'text-neutral-400 hover:text-orange-electric'
              }`}
            >
              <RotateCcw size={11} />
              Limpiar
            </button>
          )}
        </div>

        {/* Sections */}
        <div className="flex-1 overflow-y-auto">
          {renderSections()}
        </div>

        {/* Footer */}
        {renderFooter()}
      </aside>
    );
  }

  // ─── Overlay variant — mobile slide-in ────────────────────────────────────
  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-40 bg-black/50"
            onClick={onClose}
          />

          {/* Drawer panel */}
          <motion.aside
            initial={{ x: '-100%' }}
            animate={{ x: 0 }}
            exit={{ x: '-100%' }}
            transition={{ type: 'spring', stiffness: 280, damping: 30 }}
            className={`fixed left-0 top-0 bottom-0 z-50 w-72 flex flex-col shadow-2xl overflow-hidden ${
              isDarkMode
                ? 'bg-[#0A0A0A] border-r border-white/6 text-white'
                : 'bg-white border-r border-neutral-100 text-neutral-900'
            }`}
          >
            {/* Header */}
            <div className={`flex items-center justify-between px-5 py-4 border-b flex-shrink-0 ${
              isDarkMode ? 'border-white/6' : 'border-neutral-100'
            }`}>
              <div className="flex items-center gap-2">
                <SlidersHorizontal size={15} className="text-orange-electric" />
                <span className="text-[11px] font-display font-black uppercase tracking-widest">Filtros</span>
                {hasActiveFilters && (
                  <span className="bg-orange-electric text-white text-[9px] font-black px-1.5 py-0.5 leading-tight">
                    ON
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2">
                {hasActiveFilters && (
                  <button
                    onClick={resetAll}
                    className={`flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider transition-colors ${
                      isDarkMode ? 'text-neutral-500 hover:text-orange-electric' : 'text-neutral-400 hover:text-orange-electric'
                    }`}
                  >
                    <RotateCcw size={11} />
                    Limpiar
                  </button>
                )}
                <button
                  onClick={onClose}
                  className={`p-1.5 transition-colors ${isDarkMode ? 'text-neutral-500 hover:text-white' : 'text-neutral-400 hover:text-neutral-900'}`}
                  aria-label="Cerrar filtros"
                >
                  <X size={16} />
                </button>
              </div>
            </div>

            {/* Sections */}
            <div className="flex-1 overflow-y-auto">
              {renderSections()}
            </div>

            {/* Footer */}
            {renderFooter()}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
