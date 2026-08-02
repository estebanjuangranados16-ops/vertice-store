import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Lock, Mail, Eye, EyeOff, ShieldCheck, AlertCircle } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { User as UserType } from '../types';

interface AdminLoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  isDarkMode: boolean;
  onAuthSuccess: (user: UserType) => void;
}

function translateError(msg: string): string {
  if (msg.includes('Invalid login credentials')) return 'Credenciales incorrectas.';
  if (msg.includes('Email not confirmed')) return 'Confirma tu correo antes de continuar.';
  if (msg.includes('rate limit')) return 'Demasiados intentos. Espera unos minutos.';
  return 'Error de acceso. Verifica tus credenciales.';
}

export default function AdminLoginModal({
  isOpen,
  onClose,
  isDarkMode,
  onAuthSuccess,
}: AdminLoginModalProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Prevent body scroll
  useEffect(() => {
    document.body.style.overflow = isOpen ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [isOpen]);

  // Reset on close
  useEffect(() => {
    if (!isOpen) {
      setEmail('');
      setPassword('');
      setError('');
      setShowPassword(false);
    }
  }, [isOpen]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const { data, error: authError } = await supabase.auth.signInWithPassword({ email, password });
      if (authError) throw new Error(translateError(authError.message));

      // Verificar que sea admin — no basta con autenticarse
      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('id, name, email, avatar_url, role, created_at')
        .eq('id', data.user.id)
        .single();

      if (profileError || !profile) throw new Error('No se encontró el perfil.');

      if (profile.role !== 'admin') {
        // Cierra la sesión inmediatamente — no permitir acceso
        await supabase.auth.signOut();
        throw new Error('Este correo no tiene permisos de administrador.');
      }

      const user: UserType = {
        id: profile.id,
        name: profile.name,
        email: profile.email,
        avatar: profile.avatar_url ?? undefined,
        role: profile.role,
        createdAt: profile.created_at,
      };

      onAuthSuccess(user);
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error inesperado.');
    } finally {
      setLoading(false);
    }
  };

  const inputCls = `w-full py-2.5 pl-10 pr-4 text-xs border focus:outline-none focus:border-orange-electric transition-colors bg-transparent ${
    isDarkMode
      ? 'border-white/10 text-white placeholder-neutral-600'
      : 'border-neutral-200 text-neutral-900 placeholder-neutral-400'
  }`;

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-[70] bg-black/85 backdrop-blur-sm"
            onClick={onClose}
          />

          {/* Modal */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 16 }}
            transition={{ type: 'spring', stiffness: 320, damping: 28 }}
            className="fixed inset-0 z-[71] flex items-center justify-center p-4 pointer-events-none"
          >
            <div
              className={`relative w-full max-w-sm pointer-events-auto shadow-2xl border overflow-hidden ${
                isDarkMode ? 'bg-[#0D0D0D] border-white/8 text-white' : 'bg-white border-neutral-100 text-neutral-900'
              }`}
              onClick={e => e.stopPropagation()}
            >
              {/* Barra naranja superior */}
              <div className="h-1 w-full bg-orange-electric" />

              {/* Botón cerrar */}
              <button
                onClick={onClose}
                className={`absolute top-4 right-4 p-1.5 transition-colors z-10 ${
                  isDarkMode ? 'text-neutral-500 hover:text-white' : 'text-neutral-400 hover:text-neutral-900'
                }`}
                aria-label="Cerrar"
              >
                <X size={16} />
              </button>

              <div className="px-8 py-7 space-y-6">
                {/* Header */}
                <div className="text-center space-y-1">
                  <div className="flex items-center justify-center gap-2 mb-3">
                    <div className="p-2 bg-orange-electric/10 text-orange-electric">
                      <ShieldCheck size={20} />
                    </div>
                  </div>
                  <h2 className="font-display font-black text-lg uppercase tracking-tight">
                    Panel Administrativo
                  </h2>
                  <p className={`text-[11px] font-mono uppercase tracking-widest ${
                    isDarkMode ? 'text-neutral-500' : 'text-neutral-400'
                  }`}>
                    Acceso restringido · Solo administradores
                  </p>
                </div>

                {/* Formulario */}
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="relative">
                    <Mail size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
                    <input
                      type="email"
                      placeholder="Correo de administrador"
                      value={email}
                      onChange={e => setEmail(e.target.value)}
                      required
                      autoComplete="email"
                      className={inputCls}
                    />
                  </div>

                  <div className="relative">
                    <Lock size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      placeholder="Contraseña"
                      value={password}
                      onChange={e => setPassword(e.target.value)}
                      required
                      autoComplete="current-password"
                      className={inputCls}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(v => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-orange-electric transition-colors"
                      tabIndex={-1}
                      aria-label={showPassword ? 'Ocultar' : 'Mostrar'}
                    >
                      {showPassword ? <EyeOff size={13} /> : <Eye size={13} />}
                    </button>
                  </div>

                  {error && (
                    <div className="flex items-center gap-2 text-red-400 text-xs py-2 px-3 bg-red-500/10 border border-red-500/20">
                      <AlertCircle size={13} className="shrink-0" />
                      {error}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-3 bg-orange-electric hover:bg-[#e05e00] text-white text-xs font-display font-black uppercase tracking-widest transition-colors flex items-center justify-center gap-2 disabled:opacity-60"
                  >
                    {loading ? (
                      <span className="animate-spin border-2 border-white/30 border-t-white rounded-full w-4 h-4" />
                    ) : (
                      <><ShieldCheck size={14} /> Ingresar al panel</>
                    )}
                  </button>
                </form>

                <p className={`text-center text-[10px] font-mono ${isDarkMode ? 'text-neutral-700' : 'text-neutral-300'}`}>
                  Este acceso es exclusivo para el equipo de VÉRTICE.
                </p>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
