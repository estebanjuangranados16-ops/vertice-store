import { useEffect } from 'react';

interface MetaTagsOptions {
  title?: string;
  description?: string;
  image?: string;
  url?: string;
  type?: 'website' | 'product' | 'article';
  price?: number;
  currency?: string;
}

const BRAND = 'VÉRTICE';
const DEFAULT_DESCRIPTION =
  'Tienda de streetwear premium colombiana. Ropa, calzado y accesorios de alta costura urbana.';
const DEFAULT_IMAGE =
  'https://images.unsplash.com/photo-1469334031218-e382a71b716b?auto=format&fit=crop&q=80&w=1200';
const SITE_URL = 'https://vertice.premium';

/**
 * Updates document <title> and meta tags for basic SEO / Open Graph / Twitter Card.
 * Works without react-helmet by manipulating the DOM directly.
 */
export function useMetaTags({
  title,
  description = DEFAULT_DESCRIPTION,
  image = DEFAULT_IMAGE,
  url,
  type = 'website',
  price,
  currency = 'COP',
}: MetaTagsOptions = {}) {
  useEffect(() => {
    const fullTitle = title ? `${title} | ${BRAND}` : `${BRAND} — Streetwear Premium Colombia`;
    const fullUrl = url ? `${SITE_URL}${url}` : SITE_URL;

    // ── Document title ─────────────────────────────────────────────────────
    document.title = fullTitle;

    // ── Helper to upsert <meta> tags ───────────────────────────────────────
    const setMeta = (selector: string, content: string) => {
      let el = document.querySelector<HTMLMetaElement>(selector);
      if (!el) {
        el = document.createElement('meta');
        const attr = selector.startsWith('meta[name')
          ? 'name'
          : selector.startsWith('meta[property')
          ? 'property'
          : 'name';
        const val = selector.match(/["'](.+?)["']/)?.[1] ?? '';
        el.setAttribute(attr, val);
        document.head.appendChild(el);
      }
      el.setAttribute('content', content);
    };

    // ── Standard meta ──────────────────────────────────────────────────────
    setMeta('meta[name="description"]', description);
    setMeta('meta[name="robots"]', 'index, follow');
    setMeta('meta[name="theme-color"]', '#FF6B00');

    // ── Open Graph ─────────────────────────────────────────────────────────
    setMeta('meta[property="og:title"]', fullTitle);
    setMeta('meta[property="og:description"]', description);
    setMeta('meta[property="og:image"]', image);
    setMeta('meta[property="og:url"]', fullUrl);
    setMeta('meta[property="og:type"]', type);
    setMeta('meta[property="og:site_name"]', BRAND);
    setMeta('meta[property="og:locale"]', 'es_CO');

    if (type === 'product' && price !== undefined) {
      setMeta('meta[property="product:price:amount"]', String(Math.round(price)));
      setMeta('meta[property="product:price:currency"]', currency);
    }

    // ── Twitter Card ───────────────────────────────────────────────────────
    setMeta('meta[name="twitter:card"]', 'summary_large_image');
    setMeta('meta[name="twitter:title"]', fullTitle);
    setMeta('meta[name="twitter:description"]', description);
    setMeta('meta[name="twitter:image"]', image);
    setMeta('meta[name="twitter:site"]', '@vertice_store');

    // ── Canonical link ─────────────────────────────────────────────────────
    let canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.setAttribute('rel', 'canonical');
      document.head.appendChild(canonical);
    }
    canonical.setAttribute('href', fullUrl);

    // ── JSON-LD structured data for products ──────────────────────────────
    const existingJsonLd = document.querySelector('#vertice-jsonld');
    if (existingJsonLd) existingJsonLd.remove();

    if (type === 'product' && price !== undefined) {
      const script = document.createElement('script');
      script.id = 'vertice-jsonld';
      script.type = 'application/ld+json';
      script.text = JSON.stringify({
        '@context': 'https://schema.org/',
        '@type': 'Product',
        name: title,
        description,
        image,
        offers: {
          '@type': 'Offer',
          priceCurrency: currency,
          price: Math.round(price),
          availability: 'https://schema.org/InStock',
          seller: { '@type': 'Organization', name: BRAND },
        },
      });
      document.head.appendChild(script);
    }

    return () => {
      // Reset to defaults on unmount
      document.title = `${BRAND} — Streetwear Premium Colombia`;
    };
  }, [title, description, image, url, type, price, currency]);
}
