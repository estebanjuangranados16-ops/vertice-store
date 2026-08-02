import { useEffect, useRef } from 'react';

/**
 * Componente que renderiza el botón de pago de Wompi.
 * Carga el script oficial de forma lazy y lo monta en el contenedor.
 *
 * Docs: https://docs.wompi.co/docs/colombia/widget-checkout-web
 * Modo pruebas: usar pub_test_... como publicKey
 */

interface WompiButtonProps {
  /** Llave pública del comercio (pub_test_... para pruebas, pub_prod_... para producción) */
  publicKey: string;
  /** Monto en centavos COP. Ej: $150.000 COP = 15000000 */
  amountInCents: number;
  /** Referencia única del pago — debe ser única por transacción */
  reference: string;
  /** Moneda. Siempre COP para Colombia */
  currency?: string;
  /** URL de redirección tras el pago (opcional) */
  redirectUrl?: string;
  /** Nombre completo del cliente para prerellenar el formulario */
  customerFullName?: string;
  /** Email del cliente para prerellenar */
  customerEmail?: string;
  /** Teléfono del cliente */
  customerPhoneNumber?: string;
  /** Clase CSS adicional para el contenedor */
  className?: string;
}

export default function WompiButton({
  publicKey,
  amountInCents,
  reference,
  currency = 'COP',
  redirectUrl,
  customerFullName,
  customerEmail,
  customerPhoneNumber,
  className = '',
}: WompiButtonProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // Limpia el contenedor antes de re-montar (útil si cambia la referencia)
    container.innerHTML = '';

    // Crea el script tag con todos los atributos data-* que Wompi espera
    const script = document.createElement('script');
    script.src = 'https://checkout.wompi.co/widget.js';
    script.setAttribute('data-render', 'button');
    script.setAttribute('data-public-key', publicKey);
    script.setAttribute('data-currency', currency);
    script.setAttribute('data-amount-in-cents', String(amountInCents));
    script.setAttribute('data-reference', reference);

    if (redirectUrl) {
      script.setAttribute('data-redirect-url', redirectUrl);
    }
    if (customerFullName) {
      script.setAttribute('data-customer-data:full-name', customerFullName);
    }
    if (customerEmail) {
      script.setAttribute('data-customer-data:email', customerEmail);
    }
    if (customerPhoneNumber) {
      script.setAttribute('data-customer-data:phone-number', customerPhoneNumber);
    }

    container.appendChild(script);

    // Cleanup al desmontar
    return () => {
      container.innerHTML = '';
    };
  }, [publicKey, amountInCents, reference, currency, redirectUrl, customerFullName, customerEmail, customerPhoneNumber]);

  return <div ref={containerRef} className={className} />;
}
