import { useEffect, useState } from 'react';
import { Session } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import { User as UserType } from '../types';

/**
 * Hook centralizado de autenticación con Supabase.
 * Reemplaza el sistema de localStorage con sesiones JWT reales.
 */
export function useAuth() {
  const [currentUser, setCurrentUser] = useState<UserType | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loadingAuth, setLoadingAuth] = useState(true);
  const [isPasswordRecovery, setIsPasswordRecovery] = useState(false);

  // Convierte un perfil de Supabase al tipo UserType que usa la app
  const mapProfile = (profile: {
    id: string;
    name: string;
    email: string;
    avatar_url: string | null;
    role: 'customer' | 'admin';
    created_at: string;
  }): UserType => ({
    id: profile.id,
    name: profile.name,
    email: profile.email,
    avatar: profile.avatar_url ?? undefined,
    role: profile.role,
    createdAt: profile.created_at,
  });

  // Carga el perfil desde la tabla profiles
  const fetchProfile = async (userId: string): Promise<UserType | null> => {
    const { data, error } = await supabase
      .from('profiles')
      .select('id, name, email, avatar_url, role, created_at')
      .eq('id', userId)
      .single();

    if (error || !data) return null;
    return mapProfile(data);
  };

  useEffect(() => {
    // Sesión activa al montar
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      setSession(session);
      if (session?.user) {
        const profile = await fetchProfile(session.user.id);
        setCurrentUser(profile);
      }
      setLoadingAuth(false);
    });

    // Escucha cambios de sesión en tiempo real (login, logout, refresh de token)
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        setSession(session);
        if (event === 'PASSWORD_RECOVERY') {
          // No cargar perfil aún — la app debe mostrar la página de reset
          setIsPasswordRecovery(true);
          return;
        }
        if (session?.user) {
          const profile = await fetchProfile(session.user.id);
          setCurrentUser(profile);
        } else {
          setCurrentUser(null);
        }
      }
    );

    return () => subscription.unsubscribe();
  }, []);

  const logout = async () => {
    await supabase.auth.signOut();
    setCurrentUser(null);
    setSession(null);
    setIsPasswordRecovery(false);
  };

  return { currentUser, setCurrentUser, session, loadingAuth, logout, isPasswordRecovery };
}
