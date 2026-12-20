/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { MotionConfig } from 'framer-motion';
import { Compass } from 'lucide-react';
import { StoreProvider, useStore } from './hooks/useStore';
import { StoreHeader } from './components/layout/StoreHeader';
import { StoreFooter } from './components/layout/StoreFooter';
import { CartDrawer } from './components/store/CartDrawer';
import { SeoMeta } from './components/store/SeoMeta';
import { EmptyState, ToastContainer } from './components/ui/Primitives';
import { HomePage } from './pages/store/HomePage';
import { CatalogPage } from './pages/store/CatalogPage';
import { PcBuilderPage } from './pages/store/PcBuilderPage';
import { ProductDetailPage } from './pages/store/ProductDetailPage';
import { CategoriesPage } from './pages/store/CategoriesPage';
import { CartPage } from './pages/store/CartPage';
import { CheckoutPage } from './pages/store/CheckoutPage';
import { OrderConfirmPage } from './pages/store/OrderConfirmPage';
import { TrackOrderPage } from './pages/store/TrackOrderPage';
import { ForgotPasswordPage, LoginPage, RegisterPage } from './pages/store/AuthPages';
import { AccountPage } from './pages/store/AccountPage';
import { AboutPage, ContactPage, FaqPage, LegalPage } from './pages/store/StaticPages';
import { AdminLayout } from './pages/admin/AdminLayout';
import { AdminDashboard } from './pages/admin/AdminDashboard';
import { AdminProducts } from './pages/admin/AdminProducts';
import { AdminCategories } from './pages/admin/AdminCategories';
import { AdminOrders } from './pages/admin/AdminOrders';
import { AdminCustomers } from './pages/admin/AdminCustomers';
import { AdminMessages } from './pages/admin/AdminMessages';
import { AdminOperations } from './pages/admin/AdminOperations';
import { AdminCms } from './pages/admin/AdminCms';
import { AdminNewsletter } from './pages/admin/AdminNewsletter';
import { AdminSettings } from './pages/admin/AdminSettings';

function AppRouter() {
  const { route, toasts, dismissToast, navigate } = useStore();

  if (route.page === 'superadmin') {
    return (
      <>
        <SeoMeta />
        <AdminLayout section={route.section}>
          {route.section === 'dashboard' && <AdminDashboard />}
          {route.section === 'products' && <AdminProducts />}
          {route.section === 'categories' && <AdminCategories />}
          {route.section === 'orders' && <AdminOrders />}
          {route.section === 'customers' && <AdminCustomers />}
          {route.section === 'messages' && <AdminMessages />}
          {route.section === 'operations' && <AdminOperations />}
          {route.section === 'cms' && <AdminCms />}
          {route.section === 'newsletter' && <AdminNewsletter />}
          {route.section === 'settings' && <AdminSettings />}
        </AdminLayout>
        <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#0F172A]">
      <SeoMeta />
      <StoreHeader />
      <main className="flex-1">
        {route.page === 'home' && <HomePage />}
        {route.page === 'catalog' && (
          <CatalogPage
            key={`${route.categorySlug || ''}-${route.search || ''}-${route.promoOnly ? '1' : '0'}`}
            initialCategorySlug={route.categorySlug}
            initialSearch={route.search}
            initialPromoOnly={route.promoOnly}
          />
        )}
        {route.page === 'pc-builder' && (
          <PcBuilderPage
            key={route.preselectProductId || 'builder'}
            preselectProductId={route.preselectProductId}
          />
        )}
        {route.page === 'product' && <ProductDetailPage key={route.slug} slug={route.slug} />}
        {route.page === 'categories' && <CategoriesPage />}
        {route.page === 'cart' && <CartPage />}
        {route.page === 'checkout' && <CheckoutPage />}
        {route.page === 'order-confirm' && <OrderConfirmPage orderNumber={route.orderNumber} />}
        {route.page === 'track-order' && (
          <TrackOrderPage key={route.orderNumber || ''} initialOrderNumber={route.orderNumber} />
        )}
        {route.page === 'login' && <LoginPage />}
        {route.page === 'register' && <RegisterPage />}
        {route.page === 'forgot-password' && <ForgotPasswordPage />}
        {route.page === 'account' && <AccountPage key={route.tab || 'profile'} initialTab={route.tab} />}
        {route.page === 'about' && <AboutPage />}
        {route.page === 'contact' && <ContactPage />}
        {route.page === 'faq' && <FaqPage />}
        {route.page === 'privacy' && <LegalPage type="privacy" />}
        {route.page === 'terms' && <LegalPage type="terms" />}
        {route.page === 'not-found' && (
          <div className="max-w-2xl mx-auto px-4 py-20">
            <EmptyState
              icon={<Compass className="w-5 h-5" />}
              title="Page introuvable (404)"
              description="L’adresse demandée n’existe pas ou a été déplacée. Revenez à l’accueil ou explorez notre catalogue matériel informatique."
              action={
                <div className="flex flex-wrap justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => navigate({ page: 'home' })}
                    className="px-5 py-2.5 rounded-lg bg-[#0F172A] text-white text-sm font-medium cursor-pointer"
                  >
                    Accueil
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate({ page: 'catalog' })}
                    className="px-5 py-2.5 rounded-lg border border-[#CBD5E1] text-[#0F172A] text-sm font-medium cursor-pointer"
                  >
                    Voir le catalogue
                  </button>
                </div>
              }
            />
          </div>
        )}
      </main>
      <StoreFooter />
      <CartDrawer />
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <StoreProvider>
        <AppRouter />
      </StoreProvider>
    </MotionConfig>
  );
}
