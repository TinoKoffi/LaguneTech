import { generateId, getEffectivePrice, hashPasswordLocal, normalizeIvoryPhone } from '../lib/format';
import { createInitialSeedDatabase } from '../lib/seedData';
import {
  AdminActivityLog,
  Brand,
  Category,
  CmsDraftSnapshot,
  ContactMessage,
  DeliveryZone,
  FeatureItem,
  FooterLink,
  HeroContent,
  HomepageSectionConfig,
  InventoryMovement,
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

const STORAGE_KEY = 'lagunetech_ci_db_v1';
const MESSAGES_KEY = 'lagunetech_ci_messages_v1';

export class StoreRepository {
  static load(): StoreDatabase {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const seed = createInitialSeedDatabase();
        this.save(seed);
        return seed;
      }
      const parsed = JSON.parse(raw) as Partial<StoreDatabase>;
      if (!parsed || !Array.isArray(parsed.products) || !parsed.settings) {
        const seed = createInitialSeedDatabase();
        this.save(seed);
        return seed;
      }
      const seed = createInitialSeedDatabase();
      const existingBrandIds = new Set((parsed.brands ?? []).map((b) => b.id));
      const mergedBrands = [
        ...(parsed.brands ?? seed.brands),
        ...seed.brands.filter((b) => !existingBrandIds.has(b.id)),
      ];

      const seedProductMap = new Map(seed.products.map((p) => [p.id, p]));
      const existingProducts = (parsed.products ?? []).map((p) => {
        const ref = seedProductMap.get(p.id);
        if (ref && (!p.componentType || !p.pcSpecs) && ref.componentType) {
          return {
            ...p,
            componentType: p.componentType ?? ref.componentType,
            pcSpecs: p.pcSpecs ?? ref.pcSpecs,
            specifications: ref.specifications,
          };
        }
        return p;
      });
      const existingProductIds = new Set(existingProducts.map((p) => p.id));
      const mergedProducts = [
        ...existingProducts,
        ...seed.products.filter((p) => !existingProductIds.has(p.id)),
      ];

      const existingFooter = parsed.footerLinks ?? seed.footerLinks;
      const hasBuilderLink = existingFooter.some((l) => l.href === '/configurateur');
      const mergedFooter = hasBuilderLink
        ? existingFooter
        : [
            ...existingFooter,
            { id: 'fl-pc', group: 'navigation' as const, label: 'Configurateur PC', href: '/configurateur', sortOrder: 4 },
          ];

      return {
        ...seed,
        ...parsed,
        brands: mergedBrands,
        products: mergedProducts,
        footerLinks: mergedFooter,
        inventoryMovements: Array.isArray(parsed.inventoryMovements)
          ? parsed.inventoryMovements
          : seed.inventoryMovements,
        contactMessages: Array.isArray(parsed.contactMessages)
          ? parsed.contactMessages
          : seed.contactMessages,
      } as StoreDatabase;
    } catch {
      const seed = createInitialSeedDatabase();
      this.save(seed);
      return seed;
    }
  }

  static save(db: StoreDatabase): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    } catch {
      // Storage quota fallback silently ignored
    }
  }

  static resetToSeed(): StoreDatabase {
    const seed = createInitialSeedDatabase();
    this.save(seed);
    return seed;
  }

  static appendLog(
    db: StoreDatabase,
    actor: { fullName: string; role: UserProfile['role'] },
    action: string,
    entityType: string,
    entityLabel: string,
    details: string
  ): AdminActivityLog[] {
    const entry: AdminActivityLog = {
      id: generateId(),
      actorName: actor.fullName,
      actorRole: actor.role,
      action,
      entityType,
      entityLabel,
      details,
      createdAt: new Date().toISOString(),
    };
    return [entry, ...db.activityLogs].slice(0, 150);
  }

  static submitContactMessage(
    db: StoreDatabase,
    msg: Omit<ContactMessage, 'id' | 'createdAt' | 'status'>
  ): StoreDatabase {
    const saved: ContactMessage = {
      ...msg,
      id: generateId(),
      status: 'unread',
      createdAt: new Date().toISOString(),
    };
    const nextDb: StoreDatabase = {
      ...db,
      contactMessages: [saved, ...db.contactMessages],
    };
    this.save(nextDb);
    try {
      localStorage.setItem(MESSAGES_KEY, JSON.stringify(nextDb.contactMessages));
    } catch {
      // noop
    }
    return nextDb;
  }

  static setContactMessageStatus(
    db: StoreDatabase,
    actor: UserProfile,
    id: string,
    status: ContactMessage['status']
  ): StoreDatabase {
    const target = db.contactMessages.find((m) => m.id === id);
    if (!target) return db;
    const nextDb: StoreDatabase = {
      ...db,
      contactMessages: db.contactMessages.map((m) =>
        m.id === id ? { ...m, status } : m
      ),
      activityLogs: this.appendLog(
        db,
        actor,
        'TRAITEMENT_MESSAGE',
        'Message',
        target.subject,
        `Statut : ${status}`
      ),
    };
    this.save(nextDb);
    return nextDb;
  }

  static deleteContactMessage(
    db: StoreDatabase,
    actor: UserProfile,
    id: string
  ): StoreDatabase {
    const target = db.contactMessages.find((m) => m.id === id);
    const nextDb: StoreDatabase = {
      ...db,
      contactMessages: db.contactMessages.filter((m) => m.id !== id),
      activityLogs: this.appendLog(
        db,
        actor,
        'SUPPRESSION_MESSAGE',
        'Message',
        target?.subject ?? id,
        ''
      ),
    };
    this.save(nextDb);
    return nextDb;
  }

  static createOrder(
    db: StoreDatabase,
    payload: {
      userId: string | null;
      customerName: string;
      customerPhone: string;
      customerEmail: string;
      deliveryZoneId: string;
      quartier: string;
      detailedAddress: string;
      landmark: string;
      deliveryInstructions: string;
      items: Array<{ productId: string; quantity: number }>;
    }
  ): { db: StoreDatabase; order: Order } {
    const zone = db.deliveryZones.find((z) => z.id === payload.deliveryZoneId && z.isActive);
    if (!zone) {
      throw new Error('La zone de livraison sélectionnée n’est plus disponible.');
    }
    if (payload.items.length === 0) {
      throw new Error('Votre panier est vide.');
    }

    // Recompute prices and validate stock strictly against database source of truth
    const orderItems: Order['items'] = [];
    const updatedProducts = [...db.products];
    let subtotalFcfa = 0;

    for (const line of payload.items) {
      const idx = updatedProducts.findIndex((p) => p.id === line.productId && p.isPublished);
      if (idx === -1) {
        throw new Error('Un produit de votre panier n’est plus disponible.');
      }
      const product = updatedProducts[idx];
      if (line.quantity < 1) {
        throw new Error('Quantité invalide détectée.');
      }
      if (product.stockQuantity < line.quantity) {
        throw new Error(
          `Stock insuffisant pour « ${product.name} » (${product.stockQuantity} disponible).`
        );
      }
      const unitPrice = getEffectivePrice(product.priceFcfa, product.promoPriceFcfa);
      const lineTotal = unitPrice * line.quantity;
      subtotalFcfa += lineTotal;

      orderItems.push({
        productId: product.id,
        productName: product.name,
        sku: product.sku,
        unitPriceFcfa: unitPrice,
        quantity: line.quantity,
        totalPriceFcfa: lineTotal,
        image: product.images[0] ?? '',
      });

      updatedProducts[idx] = {
        ...product,
        stockQuantity: product.stockQuantity - line.quantity,
        popularityScore: product.popularityScore + line.quantity,
        updatedAt: new Date().toISOString(),
      };
    }

    const nextSeq = 1001 + db.orders.length;
    const orderNumber = `LT-${new Date().getFullYear()}-${nextSeq}`;
    const now = new Date().toISOString();

    const order: Order = {
      id: generateId(),
      orderNumber,
      userId: payload.userId,
      customerName: payload.customerName.trim(),
      customerPhone: normalizeIvoryPhone(payload.customerPhone),
      customerEmail: payload.customerEmail.trim(),
      deliveryZoneId: zone.id,
      commune: zone.name,
      quartier: payload.quartier.trim(),
      detailedAddress: payload.detailedAddress.trim(),
      landmark: payload.landmark.trim(),
      deliveryInstructions: payload.deliveryInstructions.trim(),
      items: orderItems,
      subtotalFcfa,
      deliveryFeeFcfa: zone.feeFcfa,
      totalFcfa: subtotalFcfa + zone.feeFcfa,
      paymentMethod: 'cash_on_delivery',
      paymentStatus: 'unpaid',
      status: 'pending_confirmation',
      internalNotes: '',
      statusHistory: [
        {
          id: generateId(),
          status: 'pending_confirmation',
          paymentStatus: 'unpaid',
          note: 'Commande passée en ligne (paiement en espèces à la livraison).',
          actorName: payload.customerName.trim(),
          createdAt: now,
        },
      ],
      createdAt: now,
      updatedAt: now,
      deliveredAt: null,
      paidAt: null,
    };

    const orderMovements: InventoryMovement[] = orderItems.map((item) => {
      const p = updatedProducts.find((prod) => prod.id === item.productId);
      return {
        id: generateId(),
        productId: item.productId,
        productName: item.productName,
        sku: item.sku,
        delta: -item.quantity,
        resultingStock: p?.stockQuantity ?? 0,
        reason: 'order_created',
        orderNumber,
        note: 'Déduction automatique lors de la commande.',
        actorName: payload.customerName.trim(),
        createdAt: now,
      };
    });

    const nextDb: StoreDatabase = {
      ...db,
      products: updatedProducts,
      orders: [order, ...db.orders],
      inventoryMovements: [...orderMovements, ...db.inventoryMovements].slice(0, 200),
    };
    this.save(nextDb);
    return { db: nextDb, order };
  }

  static updateOrder(
    db: StoreDatabase,
    actor: UserProfile,
    orderId: string,
    patch: {
      status?: OrderStatus;
      paymentStatus?: PaymentStatus;
      internalNotes?: string;
      historyNote?: string;
    }
  ): StoreDatabase {
    const existing = db.orders.find((o) => o.id === orderId);
    if (!existing) throw new Error('Commande introuvable.');

    const now = new Date().toISOString();
    const nextStatus = patch.status ?? existing.status;
    const nextPayment = patch.paymentStatus ?? existing.paymentStatus;

    // Restore stock when transitioning from non-cancelled to cancelled/returned
    let updatedProducts = db.products;
    let addedMovements: InventoryMovement[] = [];
    const wasRestocked = existing.status === 'cancelled' || existing.status === 'returned';
    const shouldRestock = nextStatus === 'cancelled' || nextStatus === 'returned';
    if (!wasRestocked && shouldRestock) {
      updatedProducts = db.products.map((p) => {
        const line = existing.items.find((i) => i.productId === p.id);
        if (!line) return p;
        const resultingStock = p.stockQuantity + line.quantity;
        addedMovements.push({
          id: generateId(),
          productId: p.id,
          productName: p.name,
          sku: p.sku,
          delta: line.quantity,
          resultingStock,
          reason: 'order_cancelled',
          orderNumber: existing.orderNumber,
          note: `Réintégration stock (${nextStatus}).`,
          actorName: actor.fullName,
          createdAt: now,
        });
        return { ...p, stockQuantity: resultingStock, updatedAt: now };
      });
    }

    const updatedOrder: Order = {
      ...existing,
      status: nextStatus,
      paymentStatus: nextPayment,
      internalNotes: patch.internalNotes !== undefined ? patch.internalNotes : existing.internalNotes,
      deliveredAt:
        nextStatus === 'delivered' ? existing.deliveredAt ?? now : existing.deliveredAt,
      paidAt:
        nextPayment === 'paid_on_delivery' ? existing.paidAt ?? now : existing.paidAt,
      updatedAt: now,
      statusHistory:
        patch.status !== undefined || patch.paymentStatus !== undefined || patch.historyNote
          ? [
              ...existing.statusHistory,
              {
                id: generateId(),
                status: nextStatus,
                paymentStatus: nextPayment,
                note:
                  patch.historyNote?.trim() ||
                  (patch.paymentStatus === 'paid_on_delivery'
                    ? 'Encaissement en espèces confirmé par l’administration.'
                    : `Mise à jour du statut de la commande.`),
                actorName: actor.fullName,
                createdAt: now,
              },
            ]
          : existing.statusHistory,
    };

    const action =
      patch.paymentStatus === 'paid_on_delivery' && existing.paymentStatus !== 'paid_on_delivery'
        ? 'CONFIRMATION_ENCAISSEMENT'
        : 'MISE_A_JOUR_COMMANDE';

    const nextDb: StoreDatabase = {
      ...db,
      products: updatedProducts,
      orders: db.orders.map((o) => (o.id === orderId ? updatedOrder : o)),
      inventoryMovements: [...addedMovements, ...db.inventoryMovements].slice(0, 200),
      activityLogs: this.appendLog(
        db,
        actor,
        action,
        'Commande',
        existing.orderNumber,
        patch.historyNote || `Statut: ${nextStatus} / Paiement: ${nextPayment}`
      ),
    };
    this.save(nextDb);
    return nextDb;
  }

  static upsertProduct(db: StoreDatabase, actor: UserProfile, product: Product): StoreDatabase {
    const skuConflict = db.products.some(
      (p) => p.sku.toLowerCase() === product.sku.toLowerCase() && p.id !== product.id
    );
    if (skuConflict) throw new Error('Ce SKU est déjà utilisé par un autre produit.');
    const slugConflict = db.products.some(
      (p) => p.slug.toLowerCase() === product.slug.toLowerCase() && p.id !== product.id
    );
    if (slugConflict) throw new Error('Ce slug SEO est déjà utilisé par un autre produit.');

    const exists = db.products.some((p) => p.id === product.id);
    const now = new Date().toISOString();
    const record: Product = { ...product, updatedAt: now, createdAt: exists ? product.createdAt : now };

    const nextDb: StoreDatabase = {
      ...db,
      products: exists
        ? db.products.map((p) => (p.id === product.id ? record : p))
        : [record, ...db.products],
      activityLogs: this.appendLog(
        db,
        actor,
        exists ? 'MODIFICATION_PRODUIT' : 'CREATION_PRODUIT',
        'Produit',
        record.name,
        `Prix: ${record.priceFcfa} FCFA · Stock: ${record.stockQuantity}`
      ),
    };
    this.save(nextDb);
    return nextDb;
  }

  static deleteProduct(db: StoreDatabase, actor: UserProfile, productId: string): StoreDatabase {
    const target = db.products.find((p) => p.id === productId);
    if (!target) return db;
    const nextDb: StoreDatabase = {
      ...db,
      products: db.products.filter((p) => p.id !== productId),
      activityLogs: this.appendLog(db, actor, 'SUPPRESSION_PRODUIT', 'Produit', target.name, `SKU: ${target.sku}`),
    };
    this.save(nextDb);
    return nextDb;
  }

  static upsertCategory(db: StoreDatabase, actor: UserProfile, category: Category): StoreDatabase {
    const exists = db.categories.some((c) => c.id === category.id);
    const nextDb: StoreDatabase = {
      ...db,
      categories: exists
        ? db.categories.map((c) => (c.id === category.id ? category : c))
        : [...db.categories, category],
      activityLogs: this.appendLog(
        db,
        actor,
        exists ? 'MODIFICATION_CATEGORIE' : 'CREATION_CATEGORIE',
        'Catégorie',
        category.name,
        `Slug: ${category.slug}`
      ),
    };
    this.save(nextDb);
    return nextDb;
  }

  static deleteCategory(db: StoreDatabase, actor: UserProfile, categoryId: string): StoreDatabase {
    const used = db.products.some((p) => p.categoryId === categoryId);
    if (used) {
      throw new Error('Impossible de supprimer une catégorie liée à des produits existants.');
    }
    const target = db.categories.find((c) => c.id === categoryId);
    const nextDb: StoreDatabase = {
      ...db,
      categories: db.categories.filter((c) => c.id !== categoryId),
      activityLogs: this.appendLog(db, actor, 'SUPPRESSION_CATEGORIE', 'Catégorie', target?.name ?? categoryId, ''),
    };
    this.save(nextDb);
    return nextDb;
  }

  static subscribeNewsletter(db: StoreDatabase, email: string): StoreDatabase {
    const clean = email.trim().toLowerCase();
    const existing = db.newsletterSubscribers.find((s) => s.email.toLowerCase() === clean);
    if (existing) {
      if (existing.status === 'active') {
        throw new Error('Cette adresse e-mail est déjà inscrite à notre newsletter.');
      }
      const nextDb: StoreDatabase = {
        ...db,
        newsletterSubscribers: db.newsletterSubscribers.map((s) =>
          s.id === existing.id
            ? { ...s, status: 'active', consented: true, unsubscribedAt: null, subscribedAt: new Date().toISOString() }
            : s
        ),
      };
      this.save(nextDb);
      return nextDb;
    }

    const nextDb: StoreDatabase = {
      ...db,
      newsletterSubscribers: [
        {
          id: generateId(),
          email: clean,
          status: 'active',
          consented: true,
          subscribedAt: new Date().toISOString(),
          unsubscribedAt: null,
        },
        ...db.newsletterSubscribers,
      ],
    };
    this.save(nextDb);
    return nextDb;
  }

  static toggleSubscriberStatus(db: StoreDatabase, actor: UserProfile, id: string): StoreDatabase {
    const nextDb: StoreDatabase = {
      ...db,
      newsletterSubscribers: db.newsletterSubscribers.map((s) => {
        if (s.id !== id) return s;
        const nextStatus = s.status === 'active' ? 'unsubscribed' : 'active';
        return {
          ...s,
          status: nextStatus,
          unsubscribedAt: nextStatus === 'unsubscribed' ? new Date().toISOString() : null,
        };
      }),
      activityLogs: this.appendLog(db, actor, 'NEWSLETTER_STATUT', 'Abonné', id, 'Mise à jour du statut'),
    };
    this.save(nextDb);
    return nextDb;
  }

  static deleteSubscriber(db: StoreDatabase, actor: UserProfile, id: string): StoreDatabase {
    const target = db.newsletterSubscribers.find((s) => s.id === id);
    const nextDb: StoreDatabase = {
      ...db,
      newsletterSubscribers: db.newsletterSubscribers.filter((s) => s.id !== id),
      activityLogs: this.appendLog(
        db,
        actor,
        'NEWSLETTER_SUPPRESSION',
        'Abonné',
        target?.email ?? id,
        'Suppression définitive de la liste'
      ),
    };
    this.save(nextDb);
    return nextDb;
  }

  static exportSubscribersCsv(db: StoreDatabase): string {
    const header = 'Email,Statut,Consentement,Date inscription,Date desinscription\n';
    const rows = db.newsletterSubscribers.map(
      (s) =>
        `"${s.email}","${s.status}","${s.consented ? 'Oui' : 'Non'}","${s.subscribedAt}","${s.unsubscribedAt ?? ''}"`
    );
    return header + rows.join('\n');
  }

  static saveCmsDraft(db: StoreDatabase, snapshot: CmsDraftSnapshot): StoreDatabase {
    const nextDb: StoreDatabase = { ...db, cmsDraft: snapshot };
    this.save(nextDb);
    return nextDb;
  }

  static publishCms(
    db: StoreDatabase,
    actor: UserProfile,
    snapshot: {
      sections: HomepageSectionConfig[];
      hero: HeroContent;
      features: FeatureItem[];
      newsletterConfig: NewsletterConfig;
      footerLinks: FooterLink[];
    }
  ): StoreDatabase {
    const nextDb: StoreDatabase = {
      ...db,
      sections: snapshot.sections.map((s) => ({ ...s, publicationStatus: 'published' })),
      hero: { ...snapshot.hero, publicationStatus: 'published' },
      features: snapshot.features,
      newsletterConfig: snapshot.newsletterConfig,
      footerLinks: snapshot.footerLinks,
      cmsDraft: null,
      activityLogs: this.appendLog(db, actor, 'PUBLICATION_CMS', 'CMS Accueil', 'Page d’accueil', 'Contenu publié sur la boutique publique.'),
    };
    this.save(nextDb);
    return nextDb;
  }

  static upsertTestimonial(db: StoreDatabase, actor: UserProfile, item: Testimonial): StoreDatabase {
    const exists = db.testimonials.some((t) => t.id === item.id);
    const nextDb: StoreDatabase = {
      ...db,
      testimonials: exists
        ? db.testimonials.map((t) => (t.id === item.id ? item : t))
        : [item, ...db.testimonials],
      activityLogs: this.appendLog(db, actor, exists ? 'MODIFICATION_AVIS' : 'CREATION_AVIS', 'Témoignage', item.customerName, `Publié: ${item.isPublished ? 'Oui' : 'Non'}`),
    };
    this.save(nextDb);
    return nextDb;
  }

  static deleteTestimonial(db: StoreDatabase, actor: UserProfile, id: string): StoreDatabase {
    const target = db.testimonials.find((t) => t.id === id);
    const nextDb: StoreDatabase = {
      ...db,
      testimonials: db.testimonials.filter((t) => t.id !== id),
      activityLogs: this.appendLog(db, actor, 'SUPPRESSION_AVIS', 'Témoignage', target?.customerName ?? id, ''),
    };
    this.save(nextDb);
    return nextDb;
  }

  static updateSettings(
    db: StoreDatabase,
    actor: UserProfile,
    settings: SiteSettings,
    deliveryZones: DeliveryZone[]
  ): StoreDatabase {
    const nextDb: StoreDatabase = {
      ...db,
      settings,
      deliveryZones,
      activityLogs: this.appendLog(db, actor, 'MISE_A_JOUR_PARAMETRES', 'Paramètres', settings.storeName, 'Paramètres généraux et zones de livraison sauvegardés.'),
    };
    this.save(nextDb);
    return nextDb;
  }

  static registerUser(
    db: StoreDatabase,
    payload: { fullName: string; phone: string; email: string; password: string }
  ): { db: StoreDatabase; user: UserProfile } {
    const cleanEmail = payload.email.trim().toLowerCase();
    if (db.users.some((u) => u.email.toLowerCase() === cleanEmail)) {
      throw new Error('Un compte existe déjà avec cette adresse e-mail.');
    }
    // Public signup always assigns role 'customer' — never admin/superadmin
    const user: UserProfile = {
      id: generateId(),
      fullName: payload.fullName.trim(),
      phone: normalizeIvoryPhone(payload.phone),
      email: cleanEmail,
      role: 'customer',
      isActive: true,
      addresses: [],
      favoriteProductIds: [],
      createdAt: new Date().toISOString(),
      passwordHash: hashPasswordLocal(payload.password),
    };
    const nextDb: StoreDatabase = { ...db, users: [user, ...db.users] };
    this.save(nextDb);
    return { db: nextDb, user };
  }

  static authenticate(db: StoreDatabase, email: string, password: string): UserProfile {
    const clean = email.trim().toLowerCase();
    const user = db.users.find((u) => u.email.toLowerCase() === clean);
    if (!user) throw new Error('Identifiants invalides.');
    if (!user.isActive) throw new Error('Ce compte a été désactivé. Contactez le support.');
    if (user.passwordHash !== hashPasswordLocal(password)) {
      throw new Error('Mot de passe incorrect.');
    }
    return user;
  }

  static updateProfile(
    db: StoreDatabase,
    userId: string,
    patch: { fullName?: string; phone?: string; addresses?: UserAddress[]; favoriteProductIds?: string[] }
  ): StoreDatabase {
    const nextDb: StoreDatabase = {
      ...db,
      users: db.users.map((u) =>
        u.id === userId ? { ...u, ...patch, phone: patch.phone ? normalizeIvoryPhone(patch.phone) : u.phone } : u
      ),
    };
    this.save(nextDb);
    return nextDb;
  }

  static toggleUserActive(db: StoreDatabase, actor: UserProfile, targetUserId: string): StoreDatabase {
    const target = db.users.find((u) => u.id === targetUserId);
    if (!target || target.role === 'superadmin') return db;
    const nextDb: StoreDatabase = {
      ...db,
      users: db.users.map((u) => (u.id === targetUserId ? { ...u, isActive: !u.isActive } : u)),
      activityLogs: this.appendLog(
        db,
        actor,
        'STATUT_CLIENT',
        'Client',
        target.fullName,
        target.isActive ? 'Compte désactivé' : 'Compte réactivé'
      ),
    };
    this.save(nextDb);
    return nextDb;
  }

  static updateUserRole(
    db: StoreDatabase,
    actor: UserProfile,
    targetUserId: string,
    role: UserRole
  ): StoreDatabase {
    if (actor.role !== 'superadmin') {
      throw new Error('Seul un Superadmin peut modifier les rôles.');
    }
    const target = db.users.find((u) => u.id === targetUserId);
    if (!target) throw new Error('Utilisateur introuvable.');
    if (target.role === 'superadmin' && role !== 'superadmin') {
      const superadminCount = db.users.filter((u) => u.role === 'superadmin').length;
      if (superadminCount <= 1) {
        throw new Error('Impossible de rétrograder le dernier Superadmin.');
      }
    }
    const nextDb: StoreDatabase = {
      ...db,
      users: db.users.map((u) => (u.id === targetUserId ? { ...u, role } : u)),
      activityLogs: this.appendLog(
        db,
        actor,
        'MODIFICATION_ROLE',
        'Utilisateur',
        target.fullName,
        `Rôle modifié : ${target.role} → ${role}`
      ),
    };
    this.save(nextDb);
    return nextDb;
  }

  static adjustProductStock(
    db: StoreDatabase,
    actor: UserProfile,
    productId: string,
    delta: number,
    note: string
  ): StoreDatabase {
    const product = db.products.find((p) => p.id === productId);
    if (!product) throw new Error('Produit introuvable.');
    const nextStock = product.stockQuantity + delta;
    if (nextStock < 0) {
      throw new Error('Le stock ne peut pas devenir négatif.');
    }
    const now = new Date().toISOString();
    const movement: InventoryMovement = {
      id: generateId(),
      productId: product.id,
      productName: product.name,
      sku: product.sku,
      delta,
      resultingStock: nextStock,
      reason: delta > 0 ? 'restock' : 'manual_adjustment',
      note: note.trim() || (delta > 0 ? 'Réapprovisionnement manuel.' : 'Ajustement d’inventaire.'),
      actorName: actor.fullName,
      createdAt: now,
    };
    const nextDb: StoreDatabase = {
      ...db,
      products: db.products.map((p) =>
        p.id === productId ? { ...p, stockQuantity: nextStock, updatedAt: now } : p
      ),
      inventoryMovements: [movement, ...db.inventoryMovements].slice(0, 200),
      activityLogs: this.appendLog(
        db,
        actor,
        'AJUSTEMENT_STOCK',
        'Stock',
        product.sku,
        `${delta > 0 ? `+${delta}` : delta} → ${nextStock} (${movement.note})`
      ),
    };
    this.save(nextDb);
    return nextDb;
  }

  static upsertBrand(db: StoreDatabase, actor: UserProfile, brand: Brand): StoreDatabase {
    const conflict = db.brands.some(
      (b) => b.slug.toLowerCase() === brand.slug.toLowerCase() && b.id !== brand.id
    );
    if (conflict) throw new Error('Cette marque existe déjà.');
    const exists = db.brands.some((b) => b.id === brand.id);
    const nextDb: StoreDatabase = {
      ...db,
      brands: exists
        ? db.brands.map((b) => (b.id === brand.id ? brand : b))
        : [...db.brands, brand].sort((a, b) => a.name.localeCompare(b.name)),
      activityLogs: this.appendLog(
        db,
        actor,
        exists ? 'MODIFICATION_MARQUE' : 'CREATION_MARQUE',
        'Marque',
        brand.name,
        ''
      ),
    };
    this.save(nextDb);
    return nextDb;
  }

  static deleteBrand(db: StoreDatabase, actor: UserProfile, brandId: string): StoreDatabase {
    if (db.products.some((p) => p.brandId === brandId)) {
      throw new Error('Impossible de supprimer une marque utilisée par des produits.');
    }
    const target = db.brands.find((b) => b.id === brandId);
    const nextDb: StoreDatabase = {
      ...db,
      brands: db.brands.filter((b) => b.id !== brandId),
      activityLogs: this.appendLog(db, actor, 'SUPPRESSION_MARQUE', 'Marque', target?.name ?? brandId, ''),
    };
    this.save(nextDb);
    return nextDb;
  }
}
