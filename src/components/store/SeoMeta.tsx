import { useEffect } from 'react';
import { useStore } from '../../hooks/useStore';
import { getEffectivePrice } from '../../lib/format';

/**
 * Dynamically synchronizes document <title>, meta description, Open Graph tags,
 * and Schema.org JSON-LD (Store / Product) with the active route and CMS settings.
 */
export function SeoMeta() {
  const { db, route } = useStore();

  useEffect(() => {
    const storeName = db.settings.storeName;
    let title = db.settings.seoTitle || `${storeName} — Matériel Informatique`;
    let description = db.settings.seoDescription || db.settings.description;
    let schema: Record<string, unknown> = {
      '@context': 'https://schema.org',
      '@type': 'ComputerStore',
      name: storeName,
      description: db.settings.description,
      telephone: db.settings.phone,
      email: db.settings.email,
      address: {
        '@type': 'PostalAddress',
        streetAddress: db.settings.address,
        addressLocality: 'Abidjan',
        addressCountry: 'CI',
      },
      currenciesAccepted: 'XOF',
      paymentAccepted: 'Cash on Delivery',
    };

    if (route.page === 'catalog') {
      const cat = route.categorySlug
        ? db.categories.find((c) => c.slug === route.categorySlug)
        : undefined;
      title = cat
        ? `${cat.name} — ${storeName}`
        : `Catalogue matériel informatique — ${storeName}`;
      description = cat ? cat.description : db.settings.seoDescription;
    } else if (route.page === 'product') {
      const product = db.products.find((p) => p.slug === route.slug);
      if (product) {
        const brand = db.brands.find((b) => b.id === product.brandId)?.name || storeName;
        title = `${product.name} — ${storeName}`;
        description = product.shortDescription;
        schema = {
          '@context': 'https://schema.org',
          '@type': 'Product',
          name: product.name,
          description: product.shortDescription,
          sku: product.sku,
          mpn: product.reference,
          brand: { '@type': 'Brand', name: brand },
          offers: {
            '@type': 'Offer',
            priceCurrency: 'XOF',
            price: getEffectivePrice(product.priceFcfa, product.promoPriceFcfa),
            availability:
              product.stockQuantity > 0
                ? 'https://schema.org/InStock'
                : 'https://schema.org/OutOfStock',
          },
        };
      }
    } else if (route.page === 'pc-builder') {
      title = `Configurateur de PC sur mesure — ${storeName}`;
      description = 'Composez votre unité centrale étape par étape en FCFA avec vérification automatique de compatibilité (socket, DDR4/DDR5, format boîtier, longueur GPU, alimentation).';
    } else if (route.page === 'categories') {
      title = `Catégories — ${storeName}`;
    } else if (route.page === 'track-order') {
      title = `Suivi de commande — ${storeName}`;
    } else if (route.page === 'contact') {
      title = `Contact — ${storeName}`;
    } else if (route.page === 'faq') {
      title = `FAQ — ${storeName}`;
    } else if (route.page === 'superadmin') {
      title = `Administration — ${storeName}`;
    }

    document.title = title;

    const setMeta = (selector: string, content: string) => {
      const el = document.querySelector(selector);
      if (el) el.setAttribute('content', content);
    };

    setMeta('meta[name="description"]', description);
    setMeta('meta[property="og:title"]', title);
    setMeta('meta[property="og:description"]', description);

    const scriptId = 'lagunetech-jsonld';
    let script = document.getElementById(scriptId) as HTMLScriptElement | null;
    if (!script) {
      script = document.createElement('script');
      script.id = scriptId;
      script.type = 'application/ld+json';
      document.head.appendChild(script);
    }
    script.textContent = JSON.stringify(schema);
  }, [db, route]);

  return null;
}
