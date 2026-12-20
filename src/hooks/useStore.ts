import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { downloadCsv, generateId, getEffectivePrice } from '../lib/format';
import { StoreRepository } from '../services/storeRepository';
import {
  AppRoute,
  Brand,
  CartItem,
  Category,
  CmsDraftSnapshot,
  ContactMessage,
  DeliveryZone,
  FeatureItem,
  FooterLink,
  HeroContent,
  HomepageSectionConfig,
  NewsletterConfig,
  Order,
  OrderStatus,
  PaymentStatus,
  Product,
  SiteSettings,
  StoreDatabase,
  Testimonial,
  UserAddress,
  UserProfile,
  UserRole,
} from '../types';

const CART_KEY = 'lagunetech_ci_cart_v1';
const SESSION_KEY = 'lagunetech_ci_session_v1';
const GUEST_FAV_KEY = 'lagunetech_ci_favs_v1';

export interface ToastItem {
  id: string;
  title: string;
  tone: 'success' | 'error' | 'info';
}

interface StoreContextValue {
  db: StoreDatabase;
  route: AppRoute;
  navigate: (next: AppRoute) => void;
  currentUser: UserProfile | null;
  cart: CartItem[];
  cartCount: number;
  cartSubtotal: number;
  cartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  favorites: string[];
  toasts: ToastItem[];
  toast: (title: string, tone?: ToastItem['tone']) => void;
  dismissToast: (id: string) => void;
  addToCart: (productId: string, quantity?: number) => void;
  addMultipleToCart: (productIds: string[]) => number;
  updateCartQty: (productId: string, quantity: number) => void;
  removeFromCart: (productId: string) => void;
  clearCart: () => void;
  toggleFavorite: (productId: string) => void;
  login: (email: string, password: string) => UserProfile;
  loginAsDemoSuperadmin: () => UserProfile;
  register: (payload: { fullName: string; phone: string; email: string; password: string }) => UserProfile;
  logout: () => void;
  placeOrder: (payload: {
    customerName: string;
    customerPhone: string;
    customerEmail: string;
    deliveryZoneId: string;
    quartier: string;
    detailedAddress: string;
    landmark: string;
    deliveryInstructions: string;
  }) => Order;
  updateOrder: (
    orderId: string,
    patch: { status?: OrderStatus; paymentStatus?: PaymentStatus; internalNotes?: string; historyNote?: string }
  ) => void;
  upsertProduct: (product: Product) => void;
  deleteProduct: (productId: string) => void;
  upsertCategory: (category: Category) => void;
  deleteCategory: (categoryId: string) => void;
  subscribeNewsletter: (email: string) => void;
  toggleSubscriberStatus: (id: string) => void;
  deleteSubscriber: (id: string) => void;
  exportSubscribersCsv: () => void;
  saveCmsDraft: (snapshot: CmsDraftSnapshot) => void;
  publishCms: (snapshot: {
    sections: HomepageSectionConfig[];
    hero: HeroContent;
    features: FeatureItem[];
    newsletterConfig: NewsletterConfig;
    footerLinks: FooterLink[];
  }) => void;
  upsertTestimonial: (item: Testimonial) => void;
  deleteTestimonial: (id: string) => void;
  updateSettings: (settings: SiteSettings, deliveryZones: DeliveryZone[]) => void;
  updateProfile: (patch: { fullName?: string; phone?: string; addresses?: UserAddress[] }) => void;
  toggleUserActive: (userId: string) => void;
  updateUserRole: (userId: string, role: UserRole) => void;
  adjustProductStock: (productId: string, delta: number, note: string) => void;
  upsertBrand: (brand: Brand) => void;
  deleteBrand: (brandId: string) => void;
  submitContactMessage: (msg: Omit<ContactMessage, 'id' | 'createdAt' | 'status'>) => void;
  setContactMessageStatus: (id: string, status: ContactMessage['status']) => void;
  deleteContactMessage: (id: string) => void;
  resetDemoData: () => StoreDatabase;
  importDatabase: (snapshot: StoreDatabase) => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

function parseHashToRoute(): AppRoute {
  const raw = window.location.hash.replace(/^#/, '') || '/';
  const [pathPart, queryPart] = raw.split('?');
  const params = new URLSearchParams(queryPart || '');
  const path = pathPart.replace(/\/+$/, '') || '/';

  if (path === '/') return { page: 'home' };
  if (path === '/catalogue') {
    return {
      page: 'catalog',
      categorySlug: params.get('categorie') || undefined,
      search: params.get('q') || undefined,
      promoOnly: params.get('promo') === '1',
    };
  }
  if (path === '/configurateur') {
    return {
      page: 'pc-builder',
      preselectProductId: params.get('ajout') || undefined,
    };
  }
  if (path.startsWith('/produit/')) {
    return { page: 'product', slug: path.slice('/produit/'.length) };
  }
  if (path === '/categories') return { page: 'categories' };
  if (path === '/panier') return { page: 'cart' };
  if (path === '/commande') return { page: 'checkout' };
  if (path.startsWith('/confirmation/')) {
    return { page: 'order-confirm', orderNumber: path.slice('/confirmation/'.length) };
  }
  if (path === '/suivi') {
    return { page: 'track-order', orderNumber: params.get('num') || undefined };
  }
  if (path === '/connexion') return { page: 'login' };
  if (path === '/inscription') return { page: 'register' };
  if (path === '/mot-de-passe-oublie') return { page: 'forgot-password' };
  if (path === '/compte') {
    const t = params.get('tab');
    return {
      page: 'account',
      tab: t === 'addresses' || t === 'orders' || t === 'favorites' || t === 'builds' ? t : 'profile',
    };
  }
  if (path === '/a-propos') return { page: 'about' };
  if (path === '/contact') return { page: 'contact' };
  if (path === '/faq') return { page: 'faq' };
  if (path === '/confidentialite') return { page: 'privacy' };
  if (path === '/cgv') return { page: 'terms' };
  if (path.startsWith('/superadmin')) {
    const seg = path.slice('/superadmin'.length).replace(/^\//, '');
    const allowed = [
      'dashboard',
      'products',
      'categories',
      'orders',
      'customers',
      'cms',
      'newsletter',
      'messages',
      'operations',
      'settings',
    ] as const;
    const section = (allowed as readonly string[]).includes(seg)
      ? (seg as (typeof allowed)[number])
      : 'dashboard';
    return { page: 'superadmin', section };
  }
  return { page: 'not-found' };
}

export function routeToHash(route: AppRoute): string {
  switch (route.page) {
    case 'home': return '#/';
    case 'catalog': {
      const p = new URLSearchParams();
      if (route.categorySlug) p.set('categorie', route.categorySlug);
      if (route.search) p.set('q', route.search);
      if (route.promoOnly) p.set('promo', '1');
      const qs = p.toString();
      return qs ? `#/catalogue?${qs}` : '#/catalogue';
    }
    case 'pc-builder':
      return route.preselectProductId
        ? `#/configurateur?ajout=${encodeURIComponent(route.preselectProductId)}`
        : '#/configurateur';
    case 'product': return `#/produit/${route.slug}`;
    case 'categories': return '#/categories';
    case 'cart': return '#/panier';
    case 'checkout': return '#/commande';
    case 'order-confirm': return `#/confirmation/${route.orderNumber}`;
    case 'track-order': return route.orderNumber ? `#/suivi?num=${encodeURIComponent(route.orderNumber)}` : '#/suivi';
    case 'login': return '#/connexion';
    case 'register': return '#/inscription';
    case 'forgot-password': return '#/mot-de-passe-oublie';
    case 'account': return route.tab ? `#/compte?tab=${route.tab}` : '#/compte';
    case 'about': return '#/a-propos';
    case 'contact': return '#/contact';
    case 'faq': return '#/faq';
    case 'privacy': return '#/confidentialite';
    case 'terms': return '#/cgv';
    case 'not-found': return '#/404';
    case 'superadmin': return `#/superadmin/${route.section}`;
  }
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [db, setDb] = useState<StoreDatabase>(() => StoreRepository.load());
  const [route, setRoute] = useState<AppRoute>(() => parseHashToRoute());
  const [cartOpen, setCartOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const raw = localStorage.getItem(CART_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const [guestFavs, setGuestFavs] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(GUEST_FAV_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const [sessionUserId, setSessionUserId] = useState<string | null>(() => {
    try {
      return localStorage.getItem(SESSION_KEY);
    } catch {
      return null;
    }
  });

  useEffect(() => {
    const onHashChange = () => {
      setRoute(parseHashToRoute());
      window.scrollTo({ top: 0, behavior: 'auto' });
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(cart));
    } catch {
      // noop
    }
  }, [cart]);

  useEffect(() => {
    try {
      localStorage.setItem(GUEST_FAV_KEY, JSON.stringify(guestFavs));
    } catch {
      // noop
    }
  }, [guestFavs]);

  useEffect(() => {
    document.title = db.settings.seoTitle || `${db.settings.storeName} — Matériel Informatique`;
  }, [db.settings.seoTitle, db.settings.storeName]);

  const currentUser = useMemo(
    () => db.users.find((u) => u.id === sessionUserId && u.isActive) ?? null,
    [db.users, sessionUserId]
  );

  const favorites = currentUser ? currentUser.favoriteProductIds : guestFavs;

  const toast = useCallback((title: string, tone: ToastItem['tone'] = 'success') => {
    const id = generateId();
    setToasts((prev) => [...prev, { id, title, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const navigate = useCallback((next: AppRoute) => {
    const targetHash = routeToHash(next);
    if (window.location.hash !== targetHash) {
      window.location.hash = targetHash;
    } else {
      setRoute(next);
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
    setCartOpen(false);
  }, []);

  const addToCart = useCallback(
    (productId: string, quantity = 1) => {
      const product = db.products.find((p) => p.id === productId && p.isPublished);
      if (!product) {
        toast('Produit introuvable.', 'error');
        return;
      }
      if (product.stockQuantity <= 0) {
        toast('Ce produit est actuellement en rupture de stock.', 'error');
        return;
      }
      setCart((prev) => {
        const existing = prev.find((i) => i.productId === productId);
        const nextQty = (existing?.quantity ?? 0) + quantity;
        if (nextQty > product.stockQuantity) {
          toast(`Stock maximum atteint (${product.stockQuantity} disponible).`, 'info');
          return prev;
        }
        toast(`Ajouté au panier : ${product.name}`);
        if (existing) {
          return prev.map((i) => (i.productId === productId ? { ...i, quantity: nextQty } : i));
        }
        return [...prev, { productId, quantity }];
      });
    },
    [db.products, toast]
  );

  const addMultipleToCart = useCallback(
    (productIds: string[]) => {
      let addedCount = 0;
      let skippedOos = 0;
      setCart((prev) => {
        const next = [...prev];
        for (const pid of productIds) {
          const product = db.products.find((p) => p.id === pid && p.isPublished);
          if (!product || product.stockQuantity <= 0) {
            skippedOos += 1;
            continue;
          }
          const idx = next.findIndex((i) => i.productId === pid);
          if (idx >= 0) {
            if (next[idx].quantity < product.stockQuantity) {
              next[idx] = { ...next[idx], quantity: next[idx].quantity + 1 };
              addedCount += 1;
            }
          } else {
            next.push({ productId: pid, quantity: 1 });
            addedCount += 1;
          }
        }
        return next;
      });
      if (addedCount > 0) {
        toast(
          skippedOos > 0
            ? `${addedCount} composant(s) ajouté(s) au panier (${skippedOos} en rupture ignoré(s)).`
            : `Configuration ajoutée au panier (${addedCount} composants).`
        );
      } else {
        toast('Aucun composant disponible en stock à ajouter.', 'error');
      }
      return addedCount;
    },
    [db.products, toast]
  );

  const updateCartQty = useCallback(
    (productId: string, quantity: number) => {
      if (quantity <= 0) {
        setCart((prev) => prev.filter((i) => i.productId !== productId));
        return;
      }
      const product = db.products.find((p) => p.id === productId);
      if (product && quantity > product.stockQuantity) {
        toast(`Stock limité à ${product.stockQuantity} unité(s).`, 'info');
        return;
      }
      setCart((prev) => prev.map((i) => (i.productId === productId ? { ...i, quantity } : i)));
    },
    [db.products, toast]
  );

  const removeFromCart = useCallback((productId: string) => {
    setCart((prev) => prev.filter((i) => i.productId !== productId));
  }, []);

  const clearCart = useCallback(() => setCart([]), []);

  const toggleFavorite = useCallback(
    (productId: string) => {
      if (currentUser) {
        const exists = currentUser.favoriteProductIds.includes(productId);
        const nextFavs = exists
          ? currentUser.favoriteProductIds.filter((id) => id !== productId)
          : [...currentUser.favoriteProductIds, productId];
        setDb((prev) => StoreRepository.updateProfile(prev, currentUser.id, { favoriteProductIds: nextFavs }));
        toast(exists ? 'Retiré des favoris' : 'Ajouté aux favoris', 'info');
      } else {
        setGuestFavs((prev) => {
          const exists = prev.includes(productId);
          toast(exists ? 'Retiré des favoris' : 'Ajouté aux favoris', 'info');
          return exists ? prev.filter((id) => id !== productId) : [...prev, productId];
        });
      }
    },
    [currentUser, toast]
  );

  const requireAdmin = useCallback((): UserProfile => {
    if (!currentUser || (currentUser.role !== 'admin' && currentUser.role !== 'superadmin')) {
      throw new Error('Action refusée : droits administrateur requis.');
    }
    return currentUser;
  }, [currentUser]);

  const login = useCallback(
    (email: string, password: string) => {
      const user = StoreRepository.authenticate(db, email, password);
      setSessionUserId(user.id);
      localStorage.setItem(SESSION_KEY, user.id);
      toast(`Bienvenue, ${user.fullName}`);
      return user;
    },
    [db, toast]
  );

  const loginAsDemoSuperadmin = useCallback(() => {
    const admin = db.users.find((u) => u.role === 'superadmin');
    if (!admin) throw new Error('Compte superadmin introuvable.');
    setSessionUserId(admin.id);
    localStorage.setItem(SESSION_KEY, admin.id);
    toast(`Connecté en tant que Superadmin (${admin.fullName})`);
    return admin;
  }, [db.users, toast]);

  const register = useCallback(
    (payload: { fullName: string; phone: string; email: string; password: string }) => {
      const res = StoreRepository.registerUser(db, payload);
      setDb(res.db);
      setSessionUserId(res.user.id);
      localStorage.setItem(SESSION_KEY, res.user.id);
      toast('Votre compte client a été créé.');
      return res.user;
    },
    [db, toast]
  );

  const logout = useCallback(() => {
    setSessionUserId(null);
    localStorage.removeItem(SESSION_KEY);
    toast('Vous êtes déconnecté.', 'info');
    if (route.page === 'superadmin' || route.page === 'account') {
      navigate({ page: 'home' });
    }
  }, [navigate, route.page, toast]);

  const placeOrder = useCallback(
    (payload: {
      customerName: string;
      customerPhone: string;
      customerEmail: string;
      deliveryZoneId: string;
      quartier: string;
      detailedAddress: string;
      landmark: string;
      deliveryInstructions: string;
    }) => {
      const res = StoreRepository.createOrder(db, {
        ...payload,
        userId: currentUser?.id ?? null,
        items: cart,
      });
      setDb(res.db);
      setCart([]);
      toast(`Commande ${res.order.orderNumber} confirmée.`);
      return res.order;
    },
    [cart, currentUser?.id, db, toast]
  );

  const cartCount = useMemo(() => cart.reduce((sum, i) => sum + i.quantity, 0), [cart]);
  const cartSubtotal = useMemo(() => {
    return cart.reduce((sum, i) => {
      const p = db.products.find((prod) => prod.id === i.productId);
      if (!p) return sum;
      return sum + getEffectivePrice(p.priceFcfa, p.promoPriceFcfa) * i.quantity;
    }, 0);
  }, [cart, db.products]);

  const value: StoreContextValue = {
    db,
    route,
    navigate,
    currentUser,
    cart,
    cartCount,
    cartSubtotal,
    cartOpen,
    setCartOpen,
    favorites,
    toasts,
    toast,
    dismissToast,
    addToCart,
    addMultipleToCart,
    updateCartQty,
    removeFromCart,
    clearCart,
    toggleFavorite,
    login,
    loginAsDemoSuperadmin,
    register,
    logout,
    placeOrder,
    updateOrder: (orderId, patch) => {
      const actor = requireAdmin();
      setDb((prev) => StoreRepository.updateOrder(prev, actor, orderId, patch));
      toast('Commande mise à jour.');
    },
    upsertProduct: (product) => {
      const actor = requireAdmin();
      setDb((prev) => StoreRepository.upsertProduct(prev, actor, product));
      toast('Produit enregistré.');
    },
    deleteProduct: (productId) => {
      const actor = requireAdmin();
      setDb((prev) => StoreRepository.deleteProduct(prev, actor, productId));
      toast('Produit supprimé.', 'info');
    },
    upsertCategory: (category) => {
      const actor = requireAdmin();
      setDb((prev) => StoreRepository.upsertCategory(prev, actor, category));
      toast('Catégorie enregistrée.');
    },
    deleteCategory: (categoryId) => {
      const actor = requireAdmin();
      setDb((prev) => StoreRepository.deleteCategory(prev, actor, categoryId));
      toast('Catégorie supprimée.', 'info');
    },
    subscribeNewsletter: (email) => {
      setDb((prev) => StoreRepository.subscribeNewsletter(prev, email));
      toast(db.newsletterConfig.successMessage);
    },
    toggleSubscriberStatus: (id) => {
      const actor = requireAdmin();
      setDb((prev) => StoreRepository.toggleSubscriberStatus(prev, actor, id));
      toast('Statut de l’abonné mis à jour.');
    },
    deleteSubscriber: (id) => {
      const actor = requireAdmin();
      setDb((prev) => StoreRepository.deleteSubscriber(prev, actor, id));
      toast('Abonné supprimé.', 'info');
    },
    exportSubscribersCsv: () => {
      requireAdmin();
      downloadCsv(
        `abonnes-lagunetech-${new Date().toISOString().slice(0, 10)}.csv`,
        ['E-mail', 'Statut', 'Consentement', 'Date inscription', 'Date désinscription'],
        db.newsletterSubscribers.map((s) => [
          s.email,
          s.status === 'active' ? 'Actif' : 'Désinscrit',
          s.consented ? 'Oui' : 'Non',
          s.subscribedAt,
          s.unsubscribedAt ?? '',
        ])
      );
      toast('Export CSV généré.');
    },
    saveCmsDraft: (snapshot) => {
      requireAdmin();
      setDb((prev) => StoreRepository.saveCmsDraft(prev, snapshot));
      toast('Brouillon CMS enregistré.', 'info');
    },
    publishCms: (snapshot) => {
      const actor = requireAdmin();
      setDb((prev) => StoreRepository.publishCms(prev, actor, snapshot));
      toast('Modifications CMS publiées sur la boutique.');
    },
    upsertTestimonial: (item) => {
      const actor = requireAdmin();
      setDb((prev) => StoreRepository.upsertTestimonial(prev, actor, item));
      toast('Témoignage enregistré.');
    },
    deleteTestimonial: (id) => {
      const actor = requireAdmin();
      setDb((prev) => StoreRepository.deleteTestimonial(prev, actor, id));
      toast('Témoignage supprimé.', 'info');
    },
    updateSettings: (settings, deliveryZones) => {
      const actor = requireAdmin();
      setDb((prev) => StoreRepository.updateSettings(prev, actor, settings, deliveryZones));
      toast('Paramètres enregistrés.');
    },
    updateProfile: (patch) => {
      if (!currentUser) return;
      setDb((prev) => StoreRepository.updateProfile(prev, currentUser.id, patch));
      toast('Profil mis à jour.');
    },
    toggleUserActive: (userId) => {
      const actor = requireAdmin();
      setDb((prev) => StoreRepository.toggleUserActive(prev, actor, userId));
      toast('Statut du compte client mis à jour.');
    },
    updateUserRole: (userId, role) => {
      const actor = requireAdmin();
      setDb((prev) => StoreRepository.updateUserRole(prev, actor, userId, role));
      toast('Rôle utilisateur mis à jour.');
    },
    adjustProductStock: (productId, delta, note) => {
      const actor = requireAdmin();
      setDb((prev) => StoreRepository.adjustProductStock(prev, actor, productId, delta, note));
      toast('Stock ajusté et journalisé.');
    },
    upsertBrand: (brand) => {
      const actor = requireAdmin();
      setDb((prev) => StoreRepository.upsertBrand(prev, actor, brand));
      toast('Marque enregistrée.');
    },
    deleteBrand: (brandId) => {
      const actor = requireAdmin();
      setDb((prev) => StoreRepository.deleteBrand(prev, actor, brandId));
      toast('Marque supprimée.', 'info');
    },
    submitContactMessage: (msg) => {
      setDb((prev) => StoreRepository.submitContactMessage(prev, msg));
      toast('Message transmis à notre équipe.');
    },
    setContactMessageStatus: (id, status) => {
      const actor = requireAdmin();
      setDb((prev) => StoreRepository.setContactMessageStatus(prev, actor, id, status));
      toast('Statut du message mis à jour.', 'info');
    },
    deleteContactMessage: (id) => {
      const actor = requireAdmin();
      setDb((prev) => StoreRepository.deleteContactMessage(prev, actor, id));
      toast('Message supprimé.', 'info');
    },
    resetDemoData: () => {
      const seeded = StoreRepository.resetToSeed();
      setDb(seeded);
      toast('Données initiales restaurées.', 'info');
      return seeded;
    },
    importDatabase: (snapshot) => {
      requireAdmin();
      StoreRepository.save(snapshot);
      setDb(snapshot);
      toast('Sauvegarde JSON importée avec succès.');
    },
  };

  return React.createElement(StoreContext.Provider, { value }, children);
}

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
