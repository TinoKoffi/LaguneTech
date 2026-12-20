import React, { useState } from 'react';
import {
  LayoutDashboard,
  Package,
  FolderTree,
  ShoppingCart,
  Users,
  PanelsTopLeft,
  Mail,
  Settings,
  ExternalLink,
  LogOut,
  Menu,
  X,
  Shield,
  MessageSquare,
  Boxes,
} from 'lucide-react';
import { useStore } from '../../hooks/useStore';

type AdminSection =
  | 'dashboard'
  | 'products'
  | 'categories'
  | 'orders'
  | 'customers'
  | 'messages'
  | 'operations'
  | 'cms'
  | 'newsletter'
  | 'settings';

const NAV_ITEMS: Array<{ key: AdminSection; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { key: 'dashboard', label: 'Tableau de bord', icon: LayoutDashboard },
  { key: 'orders', label: 'Commandes', icon: ShoppingCart },
  { key: 'products', label: 'Produits', icon: Package },
  { key: 'categories', label: 'Catégories', icon: FolderTree },
  { key: 'operations', label: 'Stocks & Rôles', icon: Boxes },
  { key: 'customers', label: 'Clients', icon: Users },
  { key: 'messages', label: 'Messages', icon: MessageSquare },
  { key: 'cms', label: 'CMS Accueil', icon: PanelsTopLeft },
  { key: 'newsletter', label: 'Newsletter', icon: Mail },
  { key: 'settings', label: 'Paramètres', icon: Settings },
];

export function AdminLayout({
  section,
  children,
}: {
  section: AdminSection;
  children: React.ReactNode;
}) {
  const { db, currentUser, navigate, logout, loginAsDemoSuperadmin } = useStore();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const isAuthorized =
    currentUser && (currentUser.role === 'superadmin' || currentUser.role === 'admin');

  if (!isAuthorized) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white border border-[#E2E8F0] rounded-[14px] p-8 space-y-5 text-center">
          <div className="w-12 h-12 rounded-full bg-[#EFF6FF] text-[#1D4ED8] flex items-center justify-center mx-auto">
            <Shield className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-display text-xl font-bold text-[#0F172A]">
              Accès Superadmin protégé
            </h1>
            <p className="text-sm text-[#475569] mt-1.5 leading-relaxed">
              Cet espace d’administration est réservé aux rôles autorisés (<span className="font-mono-num">admin</span> / <span className="font-mono-num">superadmin</span>). En production, la vérification s’effectue côté serveur via RLS et JWT.
            </p>
          </div>
          <button
            type="button"
            onClick={() => loginAsDemoSuperadmin()}
            className="w-full py-2.5 px-4 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-sm font-medium cursor-pointer"
          >
            Ouvrir la session Superadmin locale
          </button>
          <button
            type="button"
            onClick={() => navigate({ page: 'home' })}
            className="w-full py-2.5 px-4 rounded-lg border border-[#CBD5E1] text-sm font-medium text-[#0F172A] hover:bg-[#F8FAFC] cursor-pointer"
          >
            Retour à la boutique
          </button>
        </div>
      </div>
    );
  }

  const currentLabel = NAV_ITEMS.find((i) => i.key === section)?.label ?? 'Tableau de bord';
  const pendingOrdersCount = db.orders.filter((o) => o.status === 'pending_confirmation').length;
  const unreadMessagesCount = db.contactMessages.filter((m) => m.status === 'unread').length;

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#0F172A] text-slate-300">
      <div className="h-16 px-5 flex items-center justify-between border-b border-white/10">
        <button
          type="button"
          onClick={() => navigate({ page: 'superadmin', section: 'dashboard' })}
          className="font-display font-bold text-white text-base tracking-tight whitespace-nowrap cursor-pointer"
        >
          {db.settings.storeName}
        </button>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden p-1.5 text-slate-400 hover:text-white"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = section === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => {
                navigate({ page: 'superadmin', section: item.key });
                setSidebarOpen(false);
              }}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                active
                  ? 'bg-[#1D4ED8] text-white'
                  : 'text-slate-300 hover:bg-white/10 hover:text-white'
              }`}
            >
              <span className="flex items-center gap-3">
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </span>
              {item.key === 'orders' && pendingOrdersCount > 0 && (
                <span className="text-xs font-mono-num opacity-90">{pendingOrdersCount}</span>
              )}
              {item.key === 'messages' && unreadMessagesCount > 0 && (
                <span className="text-xs font-mono-num opacity-90">{unreadMessagesCount}</span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="p-3 border-t border-white/10 space-y-1">
        <button
          type="button"
          onClick={() => navigate({ page: 'home' })}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-slate-300 hover:bg-white/10 hover:text-white cursor-pointer"
        >
          <ExternalLink className="w-4 h-4" />
          <span>Voir la boutique</span>
        </button>
        <button
          type="button"
          onClick={logout}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-slate-300 hover:bg-white/10 hover:text-white cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          <span>Déconnexion</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex">
      {/* Desktop sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile sidebar */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-[#0F172A]/40" onClick={() => setSidebarOpen(false)} />
          <aside className="relative z-10 w-64 h-full">{sidebarContent}</aside>
        </div>
      )}

      {/* Main area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 bg-white border-b border-[#E2E8F0] px-4 sm:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Ouvrir le menu d’administration"
              className="lg:hidden p-2 -ml-2 rounded-lg text-[#475569] hover:bg-[#F1F5F9]"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="text-sm text-[#64748B] truncate">
              <span>Superadmin</span>
              <span className="mx-2">/</span>
              <span className="font-semibold text-[#0F172A]">{currentLabel}</span>
            </div>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <span className="hidden sm:inline text-xs text-[#64748B]">
              {currentUser.fullName} · {currentUser.role}
            </span>
            <button
              type="button"
              onClick={() => navigate({ page: 'home' })}
              className="px-3.5 py-2 rounded-lg border border-[#CBD5E1] text-xs font-medium text-[#0F172A] hover:bg-[#F8FAFC] whitespace-nowrap cursor-pointer"
            >
              Boutique publique
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-8 max-w-[1440px] w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
