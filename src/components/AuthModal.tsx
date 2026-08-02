import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  Mail,
  Lock,
  User,
  Eye,
  EyeOff,
  ArrowRight,
  Sparkles,
  CheckCircle,
  AlertCircle,
  LogIn,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { User as UserType } from '../types';

// ─── Types ────────────────────────────────────────────────────────────────────

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  isDarkMode: boolean;
  onAuthSuccess: (user: UserType) => void;
  initialMode?: 'login' | 'register';
}

type AuthMode = 'login' | 'register' | 'forgot';

// Mensajes de error de Supabase Auth → español
function translateAuthError(message: string): string {
  if (message.includes('Invalid login credentials'))
    return 'Correo o contraseña incorrectos.';
  if (message.includes('Email not confirmed'))
    return 'Debes confirmar tu correo antes de iniciar sesión. Revisa tu bandeja de entrada.';
  if (message.includes('User already registered'))
    return 'Ya existe una cuenta con ese correo.';
  if (message.includes('Password should be at least'))
    return 'La contraseña debe tener al menos 6 caracteres.';
  if (message.includes('rate limit'))
    return 'Demasiados intentos. Espera unos minutos e intenta de nuevo.';
  if (message.includes('network'))
    return 'Error de conexión. Verifica tu internet e intenta de nuevo.';
  return message;
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function AuthModal({
  isOpen,
  onClose,
  isDarkMode,
  onAuthSuccess,
  initialMode = 'login',
}: AuthModalProps) {
  const [mode, setMode] = useState<AuthMode>(initialMode);

  // Form state
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // UI state
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [forgotSent, setForgotSent] = useState(false);

  // Reset on open/mode change
  useEffect(() => {
    if (isOpen) {
      setMode(initialMode);
      resetForm();
    }
  }, [isOpen, initialMode]);

  // Prevent body scroll
  useEffect(() => {
    document.body.style.overflow = isOpen ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [isOpen]);

  const resetForm = () => {
    setName('');
    setEmail('');
    setPassword('');
    setConfirmPassword('');
    setError('');
    setForgotSent(false);
    setShowPassword(false);
  };

  const handleSwitchMode = (next: AuthMode) => {
    setMode(next);
    resetForm();
  };

  // ── LOGIN ──────────────────────────────────────────────────────────────────
  const handleLogin = async () => {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw new Error(translateAuthError(error.message));

    // Obtener perfil completo (incluye role)
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('id, name, email, avatar_url, role, created_at')
      .eq('id', data.user.id)
      .single();

    if (profileError || !profile) throw new Error('No se pudo cargar el perfil. Intenta de nuevo.');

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
  };

  // ── REGISTER ──────────────────────────────────────────────────────────────
  const handleRegister = async () => {
    if (!name.trim()) throw new Error('Ingresa tu nombre completo.');
    if (password.length < 6) throw new Error('La contraseña debe tener al menos 6 caracteres.');
    if (password !== confirmPassword) throw new Error('Las contraseñas no coinciden.');

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        // role siempre 'customer' — los admins se crean manualmente vía SQL
        data: { name: name.trim(), role: 'customer' },
      },
    });

    if (error) throw new Error(translateAuthError(error.message));

    // Si Supabase requiere verificación de email, data.session será null
    if (!data.session) {
      // Mostrar mensaje de confirmación y cambiar a forgot para reutilizar el UI
      setForgotSent(true);
      setMode('forgot');
      return;
    }

    // Si el proyecto tiene confirmación de email desactivada (útil en dev),
    // la sesión ya está activa y podemos obtener el perfil
    const { data: profile } = await supabase
      .from('profiles')
      .select('id, name, email, avatar_url, role, created_at')
      .eq('id', data.user!.id)
      .single();

    if (profile) {
      const user: UserType = {
        id: profile.id,
        name: profile.name,
        email: profile.email,
        avatar: profile.avatar_url ?? undefined,
        role: profile.role,
        createdAt: profile.created_at,
      };
      onAuthSuccess(user);
    }
    onClose();
  };

  // ── FORGOT PASSWORD ────────────────────────────────────────────────────────
  const handleForgot = async () => {
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    if (error) throw new Error(translateAuthError(error.message));
    setForgotSent(true);
  };

  // ── SUBMIT DISPATCHER ─────────────────────────────────────────────────────
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (mode === 'login') await handleLogin();
      else if (mode === 'register') await handleRegister();
      else if (mode === 'forgot') await handleForgot();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Ocurrió un error inesperado.');
    } finally {
      setLoading(false);
    }
  };

  const inputCls = `w-full py-2.5 pl-10 pr-4 text-xs rounded-none border focus:outline-none focus:border-orange-electric transition-colors duration-200 ${
    isDarkMode
      ? 'bg-[#121212] text-white border-white/10 placeholder-neutral-600 focus:bg-[#161616]'
      : 'bg-neutral-50 text-neutral-900 border-neutral-200 placeholder-neutral-400 focus:bg-white'
  }`;

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[70] bg-black/75 backdrop-blur-sm"
            onClick={onClose}
          />

          {/* Modal */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 20 }}
            transition={{ type: 'spring', stiffness: 300, damping: 28 }}
            className="fixed inset-0 z-[71] flex items-center justify-center p-4 pointer-events-none"
          >
            <div
              className={`relative w-full max-w-md pointer-events-auto overflow-hidden shadow-2xl ${
                isDarkMode
                  ? 'bg-[#0D0D0D] border border-white/8 text-white'
                  : 'bg-white border border-neutral-100 text-neutral-900'
              }`}
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header accent bar */}
              <div className="h-1 w-full bg-orange-electric" />

              {/* Close button */}
              <button
                onClick={onClose}
                className={`absolute top-4 right-4 p-1.5 transition-colors z-10 ${
                  isDarkMode ? 'text-neutral-500 hover:text-white' : 'text-neutral-400 hover:text-neutral-900'
                }`}
                aria-label="Cerrar"
              >
                <X size={18} />
              </button>

              <div className="px-8 py-7">
                {/* Brand */}
                <div className="mb-6 text-center">
                  <span className="font-display font-black text-xl tracking-tighter uppercase">
                    VÉRTICE<span className="text-orange-electric text-2xl leading-none">.</span>
                  </span>
                  <p className={`mt-1 text-[11px] font-mono uppercase tracking-widest ${
                    isDarkMode ? 'text-neutral-500' : 'text-neutral-400'
                  }`}>
                    {mode === 'login' && 'Acceso a tu cuenta premium'}
                    {mode === 'register' && 'Únete a la comunidad VIP'}
                    {mode === 'forgot' && 'Recuperar contraseña'}
                  </p>
                </div>

                {/* ── LOGIN ── */}
                {mode === 'login' && (
                  <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="relative">
                      <Mail size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
                      <input
                        type="email"
                        placeholder="tu@correo.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                        className={inputCls}
                        autoComplete="email"
                      />
                    </div>

                    <div className="relative">
                      <Lock size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
                      <input
                        type={showPassword ? 'text' : 'password'}
                        placeholder="Contraseña"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                        className={inputCls}
                        autoComplete="current-password"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-orange-electric transition-colors"
                        tabIndex={-1}
                        aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                      >
                        {showPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                      </button>
                    </div>

                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() => handleSwitchMode('forgot')}
                        className="text-[11px] text-orange-electric hover:underline"
                      >
                        ¿Olvidaste tu contraseña?
                      </button>
                    </div>

                    {error && (
                      <div className="flex items-center gap-2 text-red-400 text-xs py-2 px-3 bg-red-500/10 border border-red-500/20">
                        <AlertCircle size={13} className="flex-shrink-0" />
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
                        <>
                          <LogIn size={14} />
                          Iniciar Sesión
                        </>
                      )}
                    </button>

                    <p className={`text-center text-[11px] ${isDarkMode ? 'text-neutral-500' : 'text-neutral-400'}`}>
                      ¿No tienes cuenta?{' '}
                      <button
                        type="button"
                        onClick={() => handleSwitchMode('register')}
                        className="text-orange-electric font-black hover:underline"
                      >
                        Registrarse
                      </button>
                    </p>
                  </form>
                )}

                {/* ── REGISTER ── */}
                {mode === 'register' && (
                  <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="relative">
                      <User size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
                      <input
                        type="text"
                        placeholder="Nombre completo"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        required
                        className={inputCls}
                        autoComplete="name"
                      />
                    </div>

                    <div className="relative">
                      <Mail size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
                      <input
                        type="email"
                        placeholder="tu@correo.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                        className={inputCls}
                        autoComplete="email"
                      />
                    </div>

                    <div className="relative">
                      <Lock size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
                      <input
                        type={showPassword ? 'text' : 'password'}
                        placeholder="Contraseña (mín. 6 caracteres)"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                        minLength={6}
                        className={inputCls}
                        autoComplete="new-password"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-orange-electric transition-colors"
                        tabIndex={-1}
                        aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                      >
                        {showPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                      </button>
                    </div>

                    <div className="relative">
                      <Lock size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
                      <input
                        type="password"
                        placeholder="Confirmar contraseña"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        required
                        className={inputCls}
                        autoComplete="new-password"
                      />
                    </div>

                    {/* Password strength indicator */}
                    {password.length > 0 && (
                      <div className="space-y-1">
                        <div className="flex gap-1">
                          {[1, 2, 3, 4].map((level) => (
                            <div
                              key={level}
                              className={`flex-1 h-1 transition-colors duration-300 ${
                                password.length >= level * 3
                                  ? level <= 2 ? 'bg-red-500' : level === 3 ? 'bg-amber-500' : 'bg-emerald-500'
                                  : isDarkMode ? 'bg-neutral-800' : 'bg-neutral-200'
                              }`}
                            />
                          ))}
                        </div>
                        <p className={`text-[10px] font-mono ${
                          password.length < 6 ? 'text-red-400' : password.length < 9 ? 'text-amber-400' : 'text-emerald-400'
                        }`}>
                          {password.length < 6 ? 'Muy débil' : password.length < 9 ? 'Moderada' : 'Segura'}
                        </p>
                      </div>
                    )}

                    {error && (
                      <div className="flex items-center gap-2 text-red-400 text-xs py-2 px-3 bg-red-500/10 border border-red-500/20">
                        <AlertCircle size={13} className="flex-shrink-0" />
                        {error}
                      </div>
                    )}

                    <p className={`text-[10px] leading-relaxed ${isDarkMode ? 'text-neutral-600' : 'text-neutral-400'}`}>
                      Al registrarte aceptas nuestros{' '}
                      <span className="text-orange-electric underline cursor-pointer">Términos de Servicio</span> y{' '}
                      <span className="text-orange-electric underline cursor-pointer">Política de Privacidad</span>.
                    </p>

                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full py-3 bg-orange-electric hover:bg-[#e05e00] text-white text-xs font-display font-black uppercase tracking-widest transition-colors flex items-center justify-center gap-2 disabled:opacity-60"
                    >
                      {loading ? (
                        <span className="animate-spin border-2 border-white/30 border-t-white rounded-full w-4 h-4" />
                      ) : (
                        <>
                          <Sparkles size={14} />
                          Crear cuenta VIP
                        </>
                      )}
                    </button>

                    <p className={`text-center text-[11px] ${isDarkMode ? 'text-neutral-500' : 'text-neutral-400'}`}>
                      ¿Ya tienes cuenta?{' '}
                      <button
                        type="button"
                        onClick={() => handleSwitchMode('login')}
                        className="text-orange-electric font-black hover:underline"
                      >
                        Iniciar sesión
                      </button>
                    </p>
                  </form>
                )}

                {/* ── FORGOT PASSWORD ── */}
                {mode === 'forgot' && (
                  <div>
                    {forgotSent ? (
                      <div className="text-center space-y-4 py-4">
                        <CheckCircle size={44} className="text-emerald-500 mx-auto" />
                        <div>
                          <h3 className="font-display font-black text-base uppercase tracking-wide">¡Correo enviado!</h3>
                          <p className={`text-xs mt-2 ${isDarkMode ? 'text-neutral-400' : 'text-neutral-500'}`}>
                            Revisa tu bandeja de entrada en <strong>{email}</strong>. Si no lo ves, revisa el spam.
                          </p>
                        </div>
                        <button
                          onClick={() => handleSwitchMode('login')}
                          className="text-xs text-orange-electric font-black hover:underline"
                        >
                          Volver al inicio de sesión
                        </button>
                      </div>
                    ) : (
                      <form onSubmit={handleSubmit} className="space-y-4">
                        <p className={`text-xs mb-2 ${isDarkMode ? 'text-neutral-400' : 'text-neutral-500'}`}>
                          Ingresa tu correo y te enviaremos instrucciones para restablecer tu contraseña.
                        </p>

                        <div className="relative">
                          <Mail size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
                          <input
                            type="email"
                            placeholder="tu@correo.com"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            required
                            className={inputCls}
                          />
                        </div>

                        {error && (
                          <div className="flex items-center gap-2 text-red-400 text-xs py-2 px-3 bg-red-500/10 border border-red-500/20">
                            <AlertCircle size={13} className="flex-shrink-0" />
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
                            <>
                              <ArrowRight size={14} />
                              Enviar instrucciones
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => handleSwitchMode('login')}
                          className={`w-full text-center text-[11px] ${isDarkMode ? 'text-neutral-500 hover:text-white' : 'text-neutral-400 hover:text-neutral-700'} transition-colors`}
                        >
                          ← Volver al inicio de sesión
                        </button>
                      </form>
                    )}
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
