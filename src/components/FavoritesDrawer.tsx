import React, { useState, useEffect, useRef } from 'react';
import { Product } from '../types';
import { X, Heart, ShoppingBag, Trash2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { formatCurrency } from '../utils';

interface FavoritesDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  favorites: Product[];
  onToggleFavorite: (product: Product) => void;
  onAddToCart: (product: Product, size: string, color: string) => void;
  isDarkMode: boolean;
}

export default function FavoritesDrawer({
  isOpen,
  onClose,
  favorites,
  onToggleFavorite,
  onAddToCart,
  isDarkMode,
}: FavoritesDrawerProps) {
  const drawerRef = useRef<HTMLDivElement>(null);

  // Scroll lock + focus management
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      const firstFocusable = drawerRef.current?.querySelector<HTMLElement>(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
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

          {/* Favorites Drawer Panel */}
          <motion.div
            ref={drawerRef}
            role="dialog"
            aria-modal="true"
            aria-label="Lista de favoritos"
            className={`fixed right-0 top-0 bottom-0 z-50 w-full sm:max-w-md shadow-none flex flex-col justify-between ${
              isDarkMode ? 'bg-[#0E0E0E] text-white border-l border-white/10' : 'bg-white text-neutral-900 border-l border-neutral-200'
            }`}
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
          >
            {/* Header */}
            <div className={`p-5 flex items-center justify-between border-b ${
              isDarkMode ? 'border-white/10' : 'border-neutral-200'
            }`}>
              <div className="flex items-center gap-2.5">
                <Heart className="text-orange-electric fill-orange-electric" size={20} />
                <h2 className="text-sm font-display font-black tracking-[0.2em] uppercase">Mis Favoritos</h2>
                <span className="px-2 py-0.5 text-[10px] bg-orange-electric text-white font-mono rounded-none">
                  {favorites.length}
                </span>
              </div>
              <button
                onClick={onClose}
                className={`p-1.5 rounded-none transition-colors ${
                  isDarkMode ? 'hover:bg-neutral-900 text-neutral-400 hover:text-white' : 'hover:bg-neutral-100 text-neutral-600 hover:text-black'
                }`}
                id="close-favs-drawer"
                aria-label="Cerrar favoritos"
              >
                <X size={20} />
              </button>
            </div>

            {/* Content Body */}
            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {favorites.length === 0 ? (
                <div className="h-4/5 flex flex-col items-center justify-center text-center space-y-4">
                  <div className={`p-6 rounded-none border border-white/5 ${isDarkMode ? 'bg-neutral-900 text-neutral-500' : 'bg-neutral-100 text-neutral-400'}`}>
                    <Heart size={40} />
                  </div>
                  <h3 className="font-display font-black uppercase tracking-[0.2em] text-sm">Tu Wishlist está vacía</h3>
                  <p className="text-xs text-neutral-505 dark:text-neutral-400 max-w-xs mx-auto leading-relaxed">
                    Guarda tus prendas favoritas aquí para tenerlas listas para tu próximo outfit.
                  </p>
                  <button
                    onClick={onClose}
                    className="px-8 py-4 bg-orange-electric hover:bg-[#e05e00] text-white text-[11px] font-display font-black tracking-[0.2em] uppercase rounded-none transition-colors duration-205"
                  >
                    Ver el Catálogo
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  {favorites.map((product) => (
                    <motion.div
                      key={product.id}
                      layout
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className={`flex gap-4 p-3 rounded-none border text-left ${
                        isDarkMode ? 'bg-[#0F0F0F] border-white/5' : 'bg-white border-neutral-150 shadow-none'
                      }`}
                    >
                      <img
                        src={product.image}
                        alt={product.name}
                        className="w-16 h-20 object-cover rounded-none bg-neutral-900"
                        referrerPolicy="no-referrer"
                      />
                      <div className="flex-1 flex flex-col justify-between">
                        <div>
                          <div className="flex justify-between items-start">
                            <h4 className="text-xs font-black uppercase tracking-wider line-clamp-1 pr-2">{product.name}</h4>
                            <button
                              onClick={() => onToggleFavorite(product)}
                              className="text-neutral-500 hover:text-orange-electric transition-colors"
                              title="Remover de favoritos"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                          <span className="text-[10px] uppercase font-mono text-neutral-500 block text-left mt-0.5">{product.category}</span>
                        </div>

                        <div className="flex items-center justify-between mt-2">
                          <span className="text-xs font-black font-mono">
                            {formatCurrency(product.price)}
                          </span>
                          <button
                            onClick={() => {
                              onAddToCart(product, product.sizes[0] || 'M', product.colors[0]?.name || 'Default');
                              onToggleFavorite(product);
                            }}
                            className="py-1.5 px-3 bg-[#1A1A1A] hover:bg-orange-electric border border-white/10 hover:border-transparent text-white text-[10px] font-display font-black uppercase tracking-wider rounded-none transition-colors duration-200 flex items-center gap-1"
                          >
                            <ShoppingBag size={10} />
                            Mover al Carro
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}
            </div>

            {/* Footer */}
            <div className={`p-4 border-t text-center ${isDarkMode ? 'bg-[#0A0A0A] border-white/10' : 'bg-neutral-50 border-neutral-200'}`}>
              <p className="text-[9px] text-neutral-400 uppercase tracking-widest font-mono">
                Guarda tus artículos favoritos y agrégalos a tu orden cuando estés listo.
              </p>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
