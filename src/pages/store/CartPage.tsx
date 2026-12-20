import { useState } from 'react';
import { FileText, Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { useStore } from '../../hooks/useStore';
import { formatFcfa, getEffectivePrice } from '../../lib/format';
import { getComponentKeySummary, inferComponentType } from '../../lib/pcCompatibility';
import { EmptyState, SafeImage } from '../../components/ui/Primitives';
import { OfficialQuoteModal } from '../../components/store/OfficialQuoteModal';

export function CartPage() {
  const { db, cart, cartSubtotal, updateCartQty, removeFromCart, navigate } = useStore();
  const [showQuoteModal, setShowQuoteModal] = useState(false);

  const items = cart
    .map((line) => {
      const product = db.products.find((p) => p.id === line.productId);
      return product ? { ...line, product } : null;
    })
    .filter((x): x is { productId: string; quantity: number; product: NonNullable<typeof x>['product'] } => x !== null);

  if (items.length === 0) {
    return (
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <EmptyState
          icon={<ShoppingBag className="w-5 h-5" />}
          title="Votre panier est vide"
          description="Découvrez nos ordinateurs, composants PC, écrans et accessoires disponibles en Côte d’Ivoire."
          action={
            <button
              type="button"
              onClick={() => navigate({ page: 'catalog' })}
              className="px-6 py-2.5 rounded-lg bg-[#1D4ED8] text-white text-sm font-medium cursor-pointer"
            >
              Explorer le catalogue
            </button>
          }
        />
      </div>
    );
  }

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <h1 className="font-display text-3xl font-bold text-[#0F172A] mb-8">Votre panier</h1>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-8 bg-white border border-[#E2E8F0] rounded-[12px] divide-y divide-[#E2E8F0]">
          {items.map(({ product, quantity }) => {
            const unit = getEffectivePrice(product.priceFcfa, product.promoPriceFcfa);
            return (
              <div key={product.id} className="p-5 flex flex-col sm:flex-row gap-5">
                <div className="w-full sm:w-28 aspect-[4/3] bg-[#F1F5F9] rounded-lg overflow-hidden shrink-0">
                  <SafeImage
                    src={product.images[0] || ''}
                    alt={product.name}
                    className="w-full h-full object-cover"
                    fallbackTitle={product.name}
                  />
                </div>
                <div className="flex-1 flex flex-col justify-between gap-3">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <button
                        type="button"
                        onClick={() => navigate({ page: 'product', slug: product.slug })}
                        className="text-base font-semibold text-[#0F172A] hover:text-[#1D4ED8] text-left cursor-pointer"
                      >
                        {product.name}
                      </button>
                      <div className="text-xs text-[#64748B] font-mono-num mt-0.5">
                        SKU {product.sku} · {formatFcfa(unit)} / unité
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeFromCart(product.id)}
                      aria-label="Retirer"
                      className="p-2 text-[#64748B] hover:text-[#B91C1C] cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="inline-flex items-center border border-[#CBD5E1] rounded-lg">
                      <button
                        type="button"
                        onClick={() => updateCartQty(product.id, quantity - 1)}
                        className="p-2 text-[#475569] hover:text-[#0F172A] cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="px-3 text-sm font-mono-num">{quantity}</span>
                      <button
                        type="button"
                        onClick={() => updateCartQty(product.id, quantity + 1)}
                        className="p-2 text-[#475569] hover:text-[#0F172A] cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="font-mono-num font-semibold text-[#0F172A]">
                      {formatFcfa(unit * quantity)}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="lg:col-span-4 bg-white border border-[#E2E8F0] rounded-[12px] p-6 space-y-5">
          <h2 className="text-base font-semibold text-[#0F172A]">Résumé</h2>
          <div className="space-y-2.5 text-sm">
            <div className="flex justify-between text-[#475569]">
              <span>Sous-total</span>
              <span className="font-mono-num text-[#0F172A]">{formatFcfa(cartSubtotal)}</span>
            </div>
            <div className="flex justify-between text-[#475569]">
              <span>Livraison</span>
              <span className="text-xs text-[#64748B]">Calculée à l’étape suivante</span>
            </div>
            <div className="flex justify-between text-[#475569]">
              <span>Paiement</span>
              <span className="text-[#0F172A]">Espèces à la livraison</span>
            </div>
          </div>
          <div className="pt-4 border-t border-[#E2E8F0] flex justify-between font-semibold text-[#0F172A]">
            <span>Sous-total TTC</span>
            <span className="font-mono-num">{formatFcfa(cartSubtotal)}</span>
          </div>
          <button
            type="button"
            onClick={() => navigate({ page: 'checkout' })}
            className="w-full py-3 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-sm font-medium cursor-pointer"
          >
            Passer la commande
          </button>
          <button
            type="button"
            onClick={() => setShowQuoteModal(true)}
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-lg border border-[#CBD5E1] text-sm font-medium text-[#0F172A] hover:bg-[#F8FAFC] cursor-pointer"
          >
            <FileText className="w-4 h-4" />
            Générer un devis PDF
          </button>
          <button
            type="button"
            onClick={() => navigate({ page: 'catalog' })}
            className="w-full py-2.5 rounded-lg border border-[#E2E8F0] text-sm font-medium text-[#475569] hover:text-[#0F172A] hover:bg-[#F8FAFC] cursor-pointer"
          >
            Continuer mes achats
          </button>
        </div>
      </div>

      {showQuoteModal && (
        <OfficialQuoteModal
          open={showQuoteModal}
          onClose={() => setShowQuoteModal(false)}
          documentType="devis"
          defaultProjectLabel={
            items.some(({ product }) => Boolean(inferComponentType(product)))
              ? 'Commande ordinateur / composants sur mesure'
              : 'Devis matériel informatique'
          }
          showAssemblyOption={items.some(({ product }) => Boolean(inferComponentType(product)))}
          items={items.map(({ product, quantity }) => {
            const unit = getEffectivePrice(product.priceFcfa, product.promoPriceFcfa);
            const summary = inferComponentType(product)
              ? getComponentKeySummary(product).join(' · ')
              : undefined;
            return {
              category: db.categories.find((c) => c.id === product.categoryId)?.name,
              name: product.name,
              sku: product.sku,
              specsSummary: summary || undefined,
              quantity,
              unitPriceFcfa: unit,
              totalPriceFcfa: unit * quantity,
            };
          })}
        />
      )}
    </div>
  );
}
