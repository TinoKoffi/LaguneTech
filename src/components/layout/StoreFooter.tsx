import { useStore } from '../../hooks/useStore';
import { AppRoute } from '../../types';

function mapHrefToRoute(href: string): AppRoute {
  switch (href) {
    case '/': return { page: 'home' };
    case '/catalogue': return { page: 'catalog' };
    case '/categories': return { page: 'categories' };
    case '/configurateur': return { page: 'pc-builder' };
    case '/suivi': return { page: 'track-order' };
    case '/a-propos': return { page: 'about' };
    case '/contact': return { page: 'contact' };
    case '/faq': return { page: 'faq' };
    case '/cgv': return { page: 'terms' };
    case '/confidentialite': return { page: 'privacy' };
    default: return { page: 'home' };
  }
}

export function StoreFooter() {
  const { db, navigate } = useStore();
  const activeCategories = db.categories
    .filter((c) => c.isActive)
    .sort((a, b) => a.sortOrder - b.sortOrder);

  const navLinks = db.footerLinks
    .filter((l) => l.group === 'navigation')
    .sort((a, b) => a.sortOrder - b.sortOrder);

  const legalLinks = db.footerLinks
    .filter((l) => l.group === 'legal')
    .sort((a, b) => a.sortOrder - b.sortOrder);

  return (
    <footer className="no-print bg-white border-t border-[#E2E8F0] mt-20">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-14 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
        {/* Brand */}
        <div className="space-y-3">
          <div className="font-display text-lg font-bold text-[#0F172A]">
            {db.settings.storeName}
          </div>
          <p className="text-sm text-[#475569] leading-relaxed">
            {db.settings.description}
          </p>
          <p className="text-xs text-[#64748B]">
            Paiement exclusivement en espèces à la livraison ({db.settings.currency}).
          </p>
        </div>

        {/* Navigation */}
        <div>
          <h3 className="text-sm font-semibold text-[#0F172A] mb-4">Navigation</h3>
          <ul className="space-y-2.5 text-sm text-[#475569]">
            {navLinks.map((link) => (
              <li key={link.id}>
                <button
                  type="button"
                  onClick={() => navigate(mapHrefToRoute(link.href))}
                  className="hover:text-[#0F172A] transition-colors cursor-pointer"
                >
                  {link.label}
                </button>
              </li>
            ))}
          </ul>
        </div>

        {/* Categories */}
        <div>
          <h3 className="text-sm font-semibold text-[#0F172A] mb-4">Catégories</h3>
          <ul className="space-y-2.5 text-sm text-[#475569]">
            {activeCategories.map((cat) => (
              <li key={cat.id}>
                <button
                  type="button"
                  onClick={() => navigate({ page: 'catalog', categorySlug: cat.slug })}
                  className="hover:text-[#0F172A] transition-colors cursor-pointer"
                >
                  {cat.name}
                </button>
              </li>
            ))}
          </ul>
        </div>

        {/* Contact */}
        <div className="space-y-3 text-sm text-[#475569]">
          <h3 className="text-sm font-semibold text-[#0F172A] mb-4">Contact</h3>
          <p className="leading-relaxed">{db.settings.address}</p>
          <p className="font-mono-num text-[#0F172A]">{db.settings.phone}</p>
          <p>
            <a
              href={`mailto:${db.settings.email}`}
              className="hover:text-[#1D4ED8] transition-colors"
            >
              {db.settings.email}
            </a>
          </p>
          <div className="flex items-center gap-4 pt-2 text-xs font-medium text-[#475569]">
            {db.settings.socialFacebook && (
              <a href={db.settings.socialFacebook} target="_blank" rel="noreferrer" className="hover:text-[#0F172A]">
                Facebook
              </a>
            )}
            {db.settings.socialInstagram && (
              <a href={db.settings.socialInstagram} target="_blank" rel="noreferrer" className="hover:text-[#0F172A]">
                Instagram
              </a>
            )}
            {db.settings.socialLinkedin && (
              <a href={db.settings.socialLinkedin} target="_blank" rel="noreferrer" className="hover:text-[#0F172A]">
                LinkedIn
              </a>
            )}
          </div>
        </div>
      </div>

      <div className="border-t border-[#E2E8F0]">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#64748B]">
          <span>
            © {new Date().getFullYear()} {db.settings.storeName}. Tous droits réservés.
          </span>
          <div className="flex flex-wrap items-center gap-5">
            {legalLinks.map((link) => (
              <button
                key={link.id}
                type="button"
                onClick={() => navigate(mapHrefToRoute(link.href))}
                className="hover:text-[#0F172A] transition-colors cursor-pointer"
              >
                {link.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => navigate({ page: 'superadmin', section: 'dashboard' })}
              className="text-[#1D4ED8] hover:underline cursor-pointer"
            >
              Superadmin
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
