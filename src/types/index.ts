export type UserRole = 'customer' | 'admin' | 'superadmin';

export type OrderStatus =
  | 'pending_confirmation'
  | 'confirmed'
  | 'preparing'
  | 'shipped'
  | 'out_for_delivery'
  | 'delivered'
  | 'cancelled'
  | 'delivery_failed'
  | 'returned';

export type PaymentStatus = 'unpaid' | 'paid_on_delivery' | 'refunded';

export type PublicationStatus = 'draft' | 'published';

export type SectionKey =
  | 'hero'
  | 'features'
  | 'categories'
  | 'testimonials'
  | 'newsletter';

export interface ProductSpec {
  id: string;
  label: string;
  value: string;
}

export type ComponentType =
  | 'cpu'
  | 'gpu'
  | 'motherboard'
  | 'ram'
  | 'storage'
  | 'psu'
  | 'case'
  | 'cooler';

export interface PcComponentSpecs {
  socket?: string;
  supportedSockets?: string[];
  ramType?: 'DDR4' | 'DDR5';
  ramCapacityGb?: number;
  formFactor?: 'ATX' | 'mATX' | 'ITX';
  supportedFormFactors?: Array<'ATX' | 'mATX' | 'ITX'>;
  tdpWatts?: number;
  psuWatts?: number;
  recommendedPsuWatts?: number;
  gpuLengthMm?: number;
  maxGpuLengthMm?: number;
  coolerHeightMm?: number;
  maxCoolerHeightMm?: number;
  integratedGraphics?: boolean;
  m2Slots?: number;
  cores?: number;
  threads?: number;
  boostGhz?: number;
  vramGb?: number;
  efficiency?: string;
  speedMts?: number;
  readMbs?: number;
  writeMbs?: number;
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  shortDescription: string;
  description: string;
  priceFcfa: number;
  promoPriceFcfa: number | null;
  images: string[];
  categoryId: string;
  brandId: string;
  reference: string;
  sku: string;
  stockQuantity: number;
  lowStockThreshold: number;
  specifications: ProductSpec[];
  componentType?: ComponentType;
  pcSpecs?: PcComponentSpecs;
  isPublished: boolean;
  isFeatured: boolean;
  popularityScore: number;
  createdAt: string;
  updatedAt: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  image: string;
  isActive: boolean;
  sortOrder: number;
}

export interface Brand {
  id: string;
  name: string;
  slug: string;
}

export interface DeliveryZone {
  id: string;
  name: string;
  region: string;
  feeFcfa: number;
  estimatedDelay: string;
  isActive: boolean;
}

export interface UserAddress {
  id: string;
  label: string;
  commune: string;
  quartier: string;
  detailedAddress: string;
  landmark: string;
  isDefault: boolean;
}

export interface UserProfile {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  role: UserRole;
  isActive: boolean;
  addresses: UserAddress[];
  favoriteProductIds: string[];
  createdAt: string;
  passwordHash: string;
}

export interface CartItem {
  productId: string;
  quantity: number;
}

export interface OrderItem {
  productId: string;
  productName: string;
  sku: string;
  unitPriceFcfa: number;
  quantity: number;
  totalPriceFcfa: number;
  image: string;
}

export interface OrderStatusHistoryEntry {
  id: string;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  note: string;
  actorName: string;
  createdAt: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  userId: string | null;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  deliveryZoneId: string;
  commune: string;
  quartier: string;
  detailedAddress: string;
  landmark: string;
  deliveryInstructions: string;
  items: OrderItem[];
  subtotalFcfa: number;
  deliveryFeeFcfa: number;
  totalFcfa: number;
  paymentMethod: 'cash_on_delivery';
  paymentStatus: PaymentStatus;
  status: OrderStatus;
  internalNotes: string;
  statusHistory: OrderStatusHistoryEntry[];
  createdAt: string;
  updatedAt: string;
  deliveredAt: string | null;
  paidAt: string | null;
}

export interface HomepageSectionConfig {
  key: SectionKey;
  title: string;
  isEnabled: boolean;
  sortOrder: number;
  publicationStatus: PublicationStatus;
  scheduleStart?: string;
  scheduleEnd?: string;
}

export interface HeroContent {
  eyebrow: string;
  title: string;
  subtitle: string;
  description: string;
  imageUrl: string;
  primaryCtaLabel: string;
  primaryCtaLink: string;
  secondaryCtaLabel: string;
  secondaryCtaLink: string;
  publicationStatus: PublicationStatus;
}

export interface FeatureItem {
  id: string;
  icon: 'truck' | 'shield' | 'headphones' | 'banknote' | 'clock' | 'check';
  title: string;
  description: string;
  isVisible: boolean;
  sortOrder: number;
}

export interface Testimonial {
  id: string;
  customerName: string;
  roleOrLocation: string;
  message: string;
  rating: number;
  createdAt: string;
  isApproved: boolean;
  isPublished: boolean;
}

export interface NewsletterConfig {
  title: string;
  description: string;
  buttonLabel: string;
  placeholder: string;
  consentText: string;
  successMessage: string;
}

export interface NewsletterSubscriber {
  id: string;
  email: string;
  status: 'active' | 'unsubscribed';
  consented: boolean;
  subscribedAt: string;
  unsubscribedAt: string | null;
}

export interface FooterLink {
  id: string;
  group: 'navigation' | 'legal';
  label: string;
  href: string;
  sortOrder: number;
}

export interface SiteSettings {
  storeName: string;
  description: string;
  phone: string;
  email: string;
  address: string;
  currency: 'FCFA';
  socialFacebook: string;
  socialInstagram: string;
  socialLinkedin: string;
  seoTitle: string;
  seoDescription: string;
  termsText: string;
  privacyText: string;
  aboutText: string;
  announcementText: string;
  announcementEnabled: boolean;
}

export interface AdminActivityLog {
  id: string;
  actorName: string;
  actorRole: UserRole;
  action: string;
  entityType: string;
  entityLabel: string;
  details: string;
  createdAt: string;
}

export interface CmsDraftSnapshot {
  sections: HomepageSectionConfig[];
  hero: HeroContent;
  features: FeatureItem[];
  newsletterConfig: NewsletterConfig;
  footerLinks: FooterLink[];
}

export interface InventoryMovement {
  id: string;
  productId: string;
  productName: string;
  sku: string;
  delta: number;
  resultingStock: number;
  reason: 'order_created' | 'order_cancelled' | 'manual_adjustment' | 'restock';
  orderNumber?: string;
  note: string;
  actorName: string;
  createdAt: string;
}

export interface StoreDatabase {
  categories: Category[];
  brands: Brand[];
  products: Product[];
  deliveryZones: DeliveryZone[];
  users: UserProfile[];
  orders: Order[];
  inventoryMovements: InventoryMovement[];
  contactMessages: ContactMessage[];
  sections: HomepageSectionConfig[];
  hero: HeroContent;
  features: FeatureItem[];
  testimonials: Testimonial[];
  newsletterConfig: NewsletterConfig;
  newsletterSubscribers: NewsletterSubscriber[];
  footerLinks: FooterLink[];
  settings: SiteSettings;
  activityLogs: AdminActivityLog[];
  cmsDraft: CmsDraftSnapshot | null;
}

export interface ContactMessage {
  id: string;
  fullName: string;
  phone: string;
  email: string;
  subject: string;
  message: string;
  status: 'unread' | 'read' | 'archived';
  createdAt: string;
}

export type AppRoute =
  | { page: 'home' }
  | { page: 'catalog'; categorySlug?: string; search?: string; promoOnly?: boolean }
  | { page: 'pc-builder'; preselectProductId?: string }
  | { page: 'product'; slug: string }
  | { page: 'categories' }
  | { page: 'cart' }
  | { page: 'checkout' }
  | { page: 'order-confirm'; orderNumber: string }
  | { page: 'track-order'; orderNumber?: string }
  | { page: 'login' }
  | { page: 'register' }
  | { page: 'forgot-password' }
  | { page: 'account'; tab?: 'profile' | 'addresses' | 'orders' | 'favorites' | 'builds' }
  | { page: 'about' }
  | { page: 'contact' }
  | { page: 'faq' }
  | { page: 'privacy' }
  | { page: 'terms' }
  | { page: 'not-found' }
  | {
      page: 'superadmin';
      section:
        | 'dashboard'
        | 'products'
        | 'categories'
        | 'orders'
        | 'customers'
        | 'cms'
        | 'newsletter'
        | 'messages'
        | 'operations'
        | 'settings';
    };
