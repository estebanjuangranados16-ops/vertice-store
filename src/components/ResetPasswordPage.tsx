import React, { useState } from 'react';
import { supabase } from '../lib/supabase';
import { KeyRound, Eye, EyeOff, CheckCircle, AlertCircle } from 'lucide-react';

interface ResetPasswordPageProps {
  isDarkMode: boolean;
}

export default function ResetPasswordPage({ isDarkMode }: ResetPasswordPageProps) {
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (password.length < 8) {
      setError('La contraseña debe tener al menos 8 caracteres.');
      return;
    }
    if (password !== confirm) {
      setError('Las contraseñas no coinciden.');
      return;
    }

    setLoading(true);
    const { error: supaError } = await supabase.auth.updateUser({ password });
    setLoading(false);

    if (supaError) {
      setError(supaError.message);
    } else {
      setSuccess(true);
    }
  };

  const inputCls = `w-full px-4 py-3 text-sm border focus:outline-none focus:border-orange-electric transition-colors bg-transparent ${
    isDarkMode
      ? 'border-neutral-700 text-white placeholder-neutral-600'
      : 'border-neutral-300 text-neutral-900 placeholder-neutral-400'
  }`;

  return (
    <div
      className={`min-h-screen flex items-center justify-center px-4 ${
        isDarkMode ? 'bg-[#0A0A0A] text-white' : 'bg-white text-neutral-900'
      }`}
    >
      <div
        className={`w-full max-w-md border p-8 space-y-6 ${
          isDarkMode ? 'bg-[#111] border-neutral-800' : 'bg-white border-neutral-200 shadow-lg'
        }`}
      >
        {/* Header */}
        <div className="text-center space-y-2">
          <span className="font-display font-black text-2xl tracking-tighter uppercase">
            VÉRTICE<span className="text-orange-electric text-3xl leading-none">.</span>
          </span>
          <h1 className="text-lg font-display font-extrabold uppercase tracking-wider mt-4">
            Nueva Contraseña
          </h1>
          <p className={`text-xs ${isDarkMode ? 'text-neutral-400' : 'text-neutral-500'}`}>
            Ingresa y confirma tu nueva contraseña de acceso.
          </p>
        </div>

        {success ? (
          <div className="text-center space-y-4 py-4">
            <CheckCircle size={40} className="text-emerald-500 mx-auto" />
            <p className="text-sm font-semibold text-emerald-500">¡Contraseña actualizada con éxito!</p>
            <button
              onClick={() => { window.location.href = '/'; }}
              className="w-full py-3 bg-orange-electric hover:bg-[#e04a00] text-white text-xs font-display font-black uppercase tracking-widest transition-colors"
            >
              Ir al inicio
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-[10px] font-extrabold uppercase tracking-widest text-neutral-400 mb-1">
                Nueva contraseña
              </label>
              <div className="relative">
                <input
                  type={showPwd ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Mínimo 8 caracteres"
                  className={inputCls}
                />
                <button
                  type="button"
                  onClick={() => setShowPwd(!showPwd)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-current"
                >
                  {showPwd ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-extrabold uppercase tracking-widest text-neutral-400 mb-1">
                Confirmar contraseña
              </label>
              <input
                type={showPwd ? 'text' : 'password'}
                required
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                placeholder="Repite la contraseña"
                className={inputCls}
              />
            </div>

            {error && (
              <div className="flex items-center gap-2 text-red-500 text-xs">
                <AlertCircle size={13} />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-orange-electric hover:bg-[#e04a00] disabled:opacity-60 text-white text-xs font-display font-black uppercase tracking-widest flex items-center justify-center gap-2 transition-colors"
            >
              {loading ? (
                <span className="animate-spin border-2 border-white/30 border-t-white rounded-full w-4 h-4" />
              ) : (
                <>
                  <KeyRound size={14} />
                  Actualizar contraseña
                </>
              )}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
