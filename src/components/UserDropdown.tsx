import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { LogOut, User, ChevronDown, ShoppingBag, Heart, Settings } from 'lucide-react';
import { User as UserType } from '../types';

interface UserDropdownProps {
  user: UserType;
  isDarkMode: boolean;
  onLogout: () => void;
  onOpenAuth: () => void;
  onOpenAdmin?: () => void;
}

export default function UserDropdown({ user, isDarkMode, onLogout, onOpenAdmin }: UserDropdownProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Close on outside click
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  // Close on Escape
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, []);

  return (
    <div ref={containerRef} className="relative">
      {/* Trigger */}
      <button
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="true"
        aria-expanded={open}
        aria-label={`Cuenta de ${user.name}`}
        className={`flex items-center gap-1.5 px-2 py-1.5 text-[10px] font-display font-bold uppercase tracking-wider transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-electric ${
          isDarkMode ? 'text-neutral-400 hover:text-white' : 'text-neutral-500 hover:text-neutral-900'
        }`}
      >
        {/* Avatar circle */}
        <div className="w-6 h-6 rounded-full bg-orange-electric flex items-center justify-center text-white text-[9px] font-black uppercase flex-shrink-0">
          {user.name.charAt(0)}
        </div>
        <span className="max-w-[80px] truncate hidden lg:block">{user.name.split(' ')[0]}</span>
        <ChevronDown
          size={11}
          className={`transition-transform duration-200 flex-shrink-0 ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {/* Dropdown panel */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.97 }}
            transition={{ duration: 0.15, ease: 'easeOut' }}
            role="menu"
            aria-label="Opciones de cuenta"
            className={`absolute right-0 top-full mt-2 w-52 border shadow-2xl z-50 overflow-hidden ${
              isDarkMode ? 'bg-[#0D0D0D] border-white/8 text-white' : 'bg-white border-neutral-200 text-neutral-900'
            }`}
          >
            {/* User info header */}
            <div className={`px-4 py-3 border-b ${isDarkMode ? 'border-white/6' : 'border-neutral-100'}`}>
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-full bg-orange-electric flex items-center justify-center text-white text-xs font-black uppercase flex-shrink-0">
                  {user.name.charAt(0)}
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] font-black truncate">{user.name}</p>
                  <p className={`text-[10px] font-mono truncate ${isDarkMode ? 'text-neutral-500' : 'text-neutral-400'}`}>
                    {user.email}
                  </p>
                  {user.role === 'admin' && (
                    <span className="inline-block mt-0.5 px-1.5 py-0.5 text-[9px] font-black uppercase tracking-widest bg-orange-electric text-white">
                      Admin
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Menu items */}
            <div className="py-1">
              <button
                role="menuitem"
                onClick={() => setOpen(false)}
                className={`w-full flex items-center gap-2.5 px-4 py-2.5 text-[11px] font-medium transition-colors ${
                  isDarkMode ? 'text-neutral-400 hover:text-white hover:bg-white/5' : 'text-neutral-600 hover:text-neutral-900 hover:bg-neutral-50'
                }`}
              >
                <User size={13} />
                Mi Perfil
              </button>

              <button
                role="menuitem"
                onClick={() => setOpen(false)}
                className={`w-full flex items-center gap-2.5 px-4 py-2.5 text-[11px] font-medium transition-colors ${
                  isDarkMode ? 'text-neutral-400 hover:text-white hover:bg-white/5' : 'text-neutral-600 hover:text-neutral-900 hover:bg-neutral-50'
                }`}
              >
                <ShoppingBag size={13} />
                Mis Pedidos
              </button>

              <button
                role="menuitem"
                onClick={() => setOpen(false)}
                className={`w-full flex items-center gap-2.5 px-4 py-2.5 text-[11px] font-medium transition-colors ${
                  isDarkMode ? 'text-neutral-400 hover:text-white hover:bg-white/5' : 'text-neutral-600 hover:text-neutral-900 hover:bg-neutral-50'
                }`}
              >
                <Heart size={13} />
                Lista de Deseos
              </button>

              {/* Acceso directo al panel admin — solo visible para role === 'admin' */}
              {user.role === 'admin' && onOpenAdmin && (
                <button
                  role="menuitem"
                  onClick={() => { onOpenAdmin(); setOpen(false); }}
                  className={`w-full flex items-center gap-2.5 px-4 py-2.5 text-[11px] font-bold uppercase tracking-wider transition-colors ${
                    isDarkMode
                      ? 'text-orange-electric hover:text-white hover:bg-orange-electric/10'
                      : 'text-orange-electric hover:text-white hover:bg-orange-electric'
                  }`}
                >
                  <Settings size={13} />
                  Panel Admin
                </button>
              )}
            </div>

            {/* Divider + Logout */}
            <div className={`border-t py-1 ${isDarkMode ? 'border-white/6' : 'border-neutral-100'}`}>
              <button
                role="menuitem"
                onClick={() => { onLogout(); setOpen(false); }}
                className={`w-full flex items-center gap-2.5 px-4 py-2.5 text-[11px] font-bold uppercase tracking-wider transition-colors ${
                  isDarkMode ? 'text-neutral-500 hover:text-red-400 hover:bg-red-500/5' : 'text-neutral-500 hover:text-red-500 hover:bg-red-50'
                }`}
              >
                <LogOut size={13} />
                Cerrar Sesión
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
