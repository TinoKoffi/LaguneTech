import { AnimatePresence, motion } from 'framer-motion';
import { Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { useStore } from '../../hooks/useStore';
import { formatFcfa, getEffectivePrice } from '../../lib/format';
import { SafeImage } from '../ui/Primitives';

export function CartDrawer() {
  const {
    db,
    cart,
    cartOpen,
    setCartOpen,
    cartSubtotal,
    updateCartQty,
    removeFromCart,
    navigate,
  } = useStore();

  const items = cart
    .map((line) => {
      const product = db.products.find((p) => p.id === line.productId);
      return product ? { ...line, product } : null;
    })
    .filter((x): x is { productId: string; quantity: number; product: NonNullable<typeof x>['product'] } => x !== null);

  return (
    <AnimatePresence>
      {cartOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => setCartOpen(false)}
            className="absolute inset-0 bg-[#0F172A]/40 backdrop-blur-[2px]"
          />
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
            aria-label="Votre panier"
            className="relative z-10 w-full max-w-md bg-white h-full shadow-2xl flex flex-col"
          >
            <div className="flex items-center justify-between px-6 h-16 border-b border-[#E2E8F0]">
              <div className="flex items-center gap-2.5">
                <ShoppingBag className="w-4 h-4 text-[#0F172A]" />
                <h2 className="text-base font-semibold text-[#0F172A]">Votre panier</h2>
              </div>
              <button
                type="button"
                onClick={() => setCartOpen(false)}
                aria-label="Fermer le panier"
                className="p-2 -mr-2 rounded-lg text-[#475569] hover:text-[#0F172A] hover:bg-[#F1F5F9] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {items.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
                <div className="w-12 h-12 rounded-full bg-[#F1F5F9] flex items-center justify-center text-[#64748B] mb-4">
                  <ShoppingBag className="w-5 h-5" />
                </div>
                <p className="text-sm font-medium text-[#0F172A] mb-1">Votre panier est vide</p>
                <p className="text-xs text-[#64748B] mb-6">
                  Ajoutez des produits du catalogue pour passer votre commande.
                </p>
                <button
                  type="button"
                  onClick={() => navigate({ page: 'catalog' })}
                  className="px-5 py-2.5 rounded-lg bg-[#0F172A] text-white text-sm font-medium hover:bg-[#1E293B] cursor-pointer"
                >
                  Parcourir le catalogue
                </button>
              </div>
            ) : (
              <>
                <div className="flex-1 overflow-y-auto px-6 py-4 divide-y divide-[#E2E8F0]">
                  {items.map(({ product, quantity }) => {
                    const unit = getEffectivePrice(product.priceFcfa, product.promoPriceFcfa);
                    return (
                      <div key={product.id} className="py-4 flex gap-4">
                        <div className="w-20 h-20 rounded-lg bg-[#F1F5F9] overflow-hidden shrink-0">
                          <SafeImage
                            src={product.images[0] || ''}
                            alt={product.name}
                            className="w-full h-full object-cover"
                            fallbackTitle={product.name}
                          />
                        </div>
                        <div className="flex-1 min-w-0">
                          <button
                            type="button"
                            onClick={() => navigate({ page: 'product', slug: product.slug })}
                            className="text-sm font-medium text-[#0F172A] hover:text-[#1D4ED8] text-left line-clamp-2 cursor-pointer"
                          >
                            {product.name}
                          </button>
                          <div className="text-xs font-mono-num text-[#475569] mt-1">
                            {formatFcfa(unit)}
                          </div>
                          <div className="flex items-center justify-between mt-3">
                            <div className="inline-flex items-center border border-[#E2E8F0] rounded-lg">
                              <button
                                type="button"
                                onClick={() => updateCartQty(product.id, quantity - 1)}
                                aria-label="Diminuer la quantité"
                                className="p-1.5 text-[#475569] hover:text-[#0F172A] cursor-pointer"
                              >
                                <Minus className="w-3.5 h-3.5" />
                              </button>
                              <span className="px-2.5 text-xs font-mono-num text-[#0F172A]">
                                {quantity}
                              </span>
                              <button
                                type="button"
                                onClick={() => updateCartQty(product.id, quantity + 1)}
                                aria-label="Augmenter la quantité"
                                className="p-1.5 text-[#475569] hover:text-[#0F172A] cursor-pointer"
                              >
                                <Plus className="w-3.5 h-3.5" />
                              </button>
                            </div>
                            <button
                              type="button"
                              onClick={() => removeFromCart(product.id)}
                              aria-label="Retirer du panier"
                              className="p-1.5 text-[#64748B] hover:text-[#B91C1C] cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="border-t border-[#E2E8F0] px-6 py-5 space-y-4 bg-[#F8FAFC]">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-[#475569]">Sous-total</span>
                    <span className="font-mono-num font-semibold text-[#0F172A]">
                      {formatFcfa(cartSubtotal)}
                    </span>
                  </div>
                  <p className="text-xs text-[#64748B]">
                    Frais de livraison calculés selon votre commune. Paiement en espèces à la réception uniquement.
                  </p>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => navigate({ page: 'cart' })}
                      className="px-4 py-2.5 rounded-lg border border-[#CBD5E1] bg-white text-sm font-medium text-[#0F172A] hover:bg-[#F1F5F9] cursor-pointer whitespace-nowrap"
                    >
                      Voir le panier
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate({ page: 'checkout' })}
                      className="px-4 py-2.5 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-sm font-medium cursor-pointer whitespace-nowrap"
                    >
                      Commander
                    </button>
                  </div>
                </div>
              </>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
