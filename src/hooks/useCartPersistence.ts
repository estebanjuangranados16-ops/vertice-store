import { useEffect, useRef } from 'react';
import { supabase } from '../lib/supabase';
import { CartItem } from '../types';
import { User as UserType } from '../types';

/**
 * Sincroniza el carrito con la columna `cart` de la tabla `profiles`
 * cuando hay un usuario autenticado.
 *
 * - Al hacer login: carga el carrito guardado en Supabase y lo fusiona
 *   con el carrito local (los items del localStorage tienen prioridad
 *   para evitar perder lo que el usuario agregó sin estar logueado).
 * - En cada cambio del carrito: escribe el estado actual en Supabase
 *   con un debounce de 800ms para evitar escrituras excesivas.
 * - Al hacer logout (currentUser pasa a null): no limpia el carrito
 *   local (localStorage) para mantener la experiencia guest.
 */
export function useCartPersistence(
  currentUser: UserType | null,
  cart: CartItem[],
  setCart: React.Dispatch<React.SetStateAction<CartItem[]>>,
) {
  // Controla si ya se hizo la carga inicial para este usuario
  const loadedForUser = useRef<string | null>(null);
  // Debounce timer para escrituras
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Evita guardar mientras se está cargando
  const isLoading = useRef(false);

  // ── Carga el carrito de Supabase al hacer login ──────────────────────────
  useEffect(() => {
    if (!currentUser) {
      loadedForUser.current = null;
      return;
    }

    // Solo carga una vez por sesión de usuario
    if (loadedForUser.current === currentUser.id) return;

    const loadCart = async () => {
      isLoading.current = true;
      try {
        const { data, error } = await supabase
          .from('profiles')
          .select('cart')
          .eq('id', currentUser.id)
          .single();

        if (error || !data) return;

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const row = data as any;
        const remoteCart: CartItem[] = Array.isArray(row.cart) ? row.cart : [];

        if (remoteCart.length > 0) {
          setCart((localCart) => {
            // Fusiona: agrega items remotos que no estén ya en el carrito local
            const merged = [...localCart];
            for (const remoteItem of remoteCart) {
              const exists = merged.findIndex(
                (i) =>
                  i.product.id === remoteItem.product.id &&
                  i.selectedSize === remoteItem.selectedSize &&
                  i.selectedColor === remoteItem.selectedColor,
              );
              if (exists === -1) {
                merged.push(remoteItem);
              }
            }
            return merged;
          });
        }

        loadedForUser.current = currentUser.id;
      } finally {
        isLoading.current = false;
      }
    };

    loadCart();
  }, [currentUser, setCart]);

  // ── Guarda el carrito en Supabase cuando cambia (debounced 800ms) ─────────
  useEffect(() => {
    if (!currentUser || isLoading.current) return;
    // Espera a que se complete la carga inicial antes de escribir
    if (loadedForUser.current !== currentUser.id) return;

    if (saveTimer.current) clearTimeout(saveTimer.current);

    saveTimer.current = setTimeout(async () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const profilesTable = (supabase.from('profiles') as any);
      await profilesTable
        .update({ cart })
        .eq('id', currentUser.id);
    }, 800);

    return () => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
    };
  }, [cart, currentUser]);
}
