import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Menu, Search, ShoppingBag, User, X } from 'lucide-react';
import { useStore } from '../../hooks/useStore';

export function StoreHeader() {
  const { db, route, navigate, currentUser, cartCount, setCartOpen } = useStore();
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [query, setQuery] = useState('');

  const submitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    navigate({ page: 'catalog', search: query.trim() || undefined });
    setSearchOpen(false);
    setMobileOpen(false);
  };

  const navItems: Array<{ label: string; active: boolean; onClick: () => void }> = [
    { label: 'Accueil', active: route.page === 'home', onClick: () => navigate({ page: 'home' }) },
    { label: 'Catalogue', active: route.page === 'catalog' || route.page === 'product', onClick: () => navigate({ page: 'catalog' }) },
    { label: 'Catégories', active: route.page === 'categories', onClick: () => navigate({ page: 'categories' }) },
    { label: 'Configurateur', active: route.page === 'pc-builder', onClick: () => navigate({ page: 'pc-builder' }) },
    { label: 'Suivi', active: route.page === 'track-order', onClick: () => navigate({ page: 'track-order' }) },
  ];

  return (
    <header className="no-print sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-[#E2E8F0]">
      {db.settings.announcementEnabled && db.settings.announcementText && (
        <div className="bg-[#0F172A] text-white text-xs text-center py-2 px-4">
          {db.settings.announcementText}
        </div>
      )}

      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-6">
        {/* Zone 1: Single-line brand wordmark */}
        <button
          type="button"
          onClick={() => navigate({ page: 'home' })}
          className="font-display text-lg font-bold tracking-tight text-[#0F172A] whitespace-nowrap shrink-0 cursor-pointer"
        >
          {db.settings.storeName}
        </button>

        {/* Zone 2: Clean single-line nav links */}
        <nav className="hidden md:flex items-center gap-7" aria-label="Navigation principale">
          {navItems.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={item.onClick}
              className={`text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer py-1 border-b-2 ${
                item.active
                  ? 'text-[#0F172A] border-[#1D4ED8]'
                  : 'text-[#475569] border-transparent hover:text-[#0F172A]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>

        {/* Zone 3: Actions */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setSearchOpen((prev) => !prev)}
            aria-label="Rechercher un produit"
            className="p-2.5 rounded-lg text-[#475569] hover:text-[#0F172A] hover:bg-[#F1F5F9] transition-colors cursor-pointer"
          >
            <Search className="w-[18px] h-[18px]" />
          </button>

          <button
            type="button"
            onClick={() =>
              currentUser
                ? navigate(
                    currentUser.role === 'superadmin' || currentUser.role === 'admin'
                      ? { page: 'superadmin', section: 'dashboard' }
                      : { page: 'account', tab: 'profile' }
                  )
                : navigate({ page: 'login' })
            }
            aria-label="Compte client"
            className="hidden sm:inline-flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium text-[#475569] hover:text-[#0F172A] hover:bg-[#F1F5F9] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <User className="w-[18px] h-[18px]" />
            <span className="hidden lg:inline">
              {currentUser
                ? currentUser.role === 'superadmin' || currentUser.role === 'admin'
                  ? 'Admin'
                  : currentUser.fullName.split(' ')[0]
                : 'Compte'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0F172A] hover:bg-[#1E293B] text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ShoppingBag className="w-4 h-4" />
            <span>Panier</span>
            <span className="font-mono-num text-xs opacity-90">({cartCount})</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Ouvrir le menu"
            className="md:hidden p-2.5 rounded-lg text-[#0F172A] hover:bg-[#F1F5F9] cursor-pointer"
          >
            <Menu className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Expandable Search Bar */}
      <AnimatePresence>
        {searchOpen && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.16 }}
            className="border-t border-[#E2E8F0] bg-white"
          >
            <form
              onSubmit={submitSearch}
              className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-3 flex items-center gap-3"
            >
              <Search className="w-4 h-4 text-[#64748B] shrink-0" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                autoFocus
                placeholder="Rechercher un ordinateur, GPU, écran, SSD, routeur..."
                className="flex-1 text-sm bg-transparent text-[#0F172A] placeholder:text-[#64748B] py-1.5 focus:outline-none"
              />
              <button
                type="submit"
                className="px-4 py-1.5 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-sm font-medium whitespace-nowrap cursor-pointer"
              >
                Rechercher
              </button>
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                aria-label="Fermer la recherche"
                className="p-2 text-[#64748B] hover:text-[#0F172A] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-50 md:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
              className="absolute inset-0 bg-[#0F172A]/40"
            />
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
              className="absolute right-0 top-0 bottom-0 w-80 max-w-[85vw] bg-white shadow-xl flex flex-col"
            >
              <div className="flex items-center justify-between px-5 h-16 border-b border-[#E2E8F0]">
                <span className="font-display font-bold text-[#0F172A]">
                  {db.settings.storeName}
                </span>
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  aria-label="Fermer le menu"
                  className="p-2 rounded-lg text-[#475569] hover:bg-[#F1F5F9]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <form onSubmit={submitSearch} className="p-4 border-b border-[#E2E8F0]">
                <div className="flex items-center gap-2 border border-[#CBD5E1] rounded-lg px-3 py-2 bg-[#F8FAFC]">
                  <Search className="w-4 h-4 text-[#64748B]" />
                  <input
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Rechercher..."
                    className="flex-1 text-sm bg-transparent focus:outline-none"
                  />
                </div>
              </form>
              <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-1">
                {navItems.map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => {
                      item.onClick();
                      setMobileOpen(false);
                    }}
                    className={`w-full text-left px-3 py-3 rounded-lg text-sm font-medium ${
                      item.active ? 'bg-[#EFF6FF] text-[#1D4ED8]' : 'text-[#0F172A] hover:bg-[#F1F5F9]'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
                <div className="my-3 border-t border-[#E2E8F0]" />
                <button
                  type="button"
                  onClick={() => {
                    navigate(currentUser ? { page: 'account', tab: 'profile' } : { page: 'login' });
                    setMobileOpen(false);
                  }}
                  className="w-full text-left px-3 py-3 rounded-lg text-sm font-medium text-[#0F172A] hover:bg-[#F1F5F9]"
                >
                  {currentUser ? 'Mon compte' : 'Connexion / Inscription'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    navigate({ page: 'contact' });
                    setMobileOpen(false);
                  }}
                  className="w-full text-left px-3 py-3 rounded-lg text-sm font-medium text-[#475569] hover:bg-[#F1F5F9]"
                >
                  Contact
                </button>
                <button
                  type="button"
                  onClick={() => {
                    navigate({ page: 'superadmin', section: 'dashboard' });
                    setMobileOpen(false);
                  }}
                  className="w-full text-left px-3 py-3 rounded-lg text-sm font-medium text-[#1D4ED8] hover:bg-[#EFF6FF]"
                >
                  Espace Superadmin
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </header>
  );
}
