import { useState } from 'react';
import { CheckCircle2, ArrowRight, Printer } from 'lucide-react';
import { useStore } from '../../hooks/useStore';
import { formatDateTime, formatFcfa } from '../../lib/format';
import { EmptyState } from '../../components/ui/Primitives';
import { OrderReceiptModal } from '../../components/store/OrderReceiptModal';

export function OrderConfirmPage({ orderNumber }: { orderNumber: string }) {
  const { db, navigate } = useStore();
  const [showReceipt, setShowReceipt] = useState(false);
  const order = db.orders.find((o) => o.orderNumber === orderNumber);

  if (!order) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16">
        <EmptyState
          icon={<CheckCircle2 className="w-5 h-5" />}
          title="Commande introuvable"
          description="Impossible de retrouver ce numéro de commande."
          action={
            <button
              type="button"
              onClick={() => navigate({ page: 'home' })}
              className="px-5 py-2.5 rounded-lg bg-[#0F172A] text-white text-sm font-medium cursor-pointer"
            >
              Retour à l’accueil
            </button>
          }
        />
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12">
      <div className="bg-white border border-[#E2E8F0] rounded-[14px] p-8 sm:p-10 space-y-8">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 text-sm font-medium text-[#15803D]">
            <CheckCircle2 className="w-5 h-5" />
            <span>Commande enregistrée</span>
          </div>
          <h1 className="font-display text-3xl font-bold text-[#0F172A]">
            Merci, {order.customerName}
          </h1>
          <p className="text-sm text-[#475569]">
            Notre équipe va vous appeler au{' '}
            <span className="font-mono-num text-[#0F172A]">{order.customerPhone}</span> pour confirmer le créneau de livraison.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 py-5 border-y border-[#E2E8F0] text-sm">
          <div>
            <div className="text-xs text-[#64748B] mb-1">Numéro de commande</div>
            <div className="font-mono-num font-semibold text-[#0F172A]">{order.orderNumber}</div>
          </div>
          <div>
            <div className="text-xs text-[#64748B] mb-1">Date</div>
            <div className="text-[#0F172A]">{formatDateTime(order.createdAt)}</div>
          </div>
          <div>
            <div className="text-xs text-[#64748B] mb-1">Mode de paiement</div>
            <div className="text-[#0F172A]">Espèces à la livraison</div>
          </div>
        </div>

        <div className="space-y-3">
          <h2 className="text-sm font-semibold text-[#0F172A]">Articles commandés</h2>
          <div className="divide-y divide-[#F1F5F9]">
            {order.items.map((item) => (
              <div key={item.sku} className="py-2.5 flex justify-between text-sm">
                <span className="text-[#475569]">
                  {item.quantity} × {item.productName}
                </span>
                <span className="font-mono-num text-[#0F172A]">
                  {formatFcfa(item.totalPriceFcfa)}
                </span>
              </div>
            ))}
          </div>
          <div className="pt-3 border-t border-[#E2E8F0] space-y-1.5 text-sm">
            <div className="flex justify-between text-[#475569]">
              <span>Livraison ({order.commune})</span>
              <span className="font-mono-num">{formatFcfa(order.deliveryFeeFcfa)}</span>
            </div>
            <div className="flex justify-between font-semibold text-[#0F172A] text-base pt-2">
              <span>Montant à régler au livreur</span>
              <span className="font-mono-num">{formatFcfa(order.totalFcfa)}</span>
            </div>
          </div>
        </div>

        <div className="text-xs text-[#475569] bg-[#F8FAFC] p-4 rounded-lg">
          <div className="font-semibold text-[#0F172A] mb-1">Adresse de livraison</div>
          <div>
            {order.commune} — {order.quartier} · {order.detailedAddress}
          </div>
          <div>Repère : {order.landmark}</div>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => navigate({ page: 'track-order', orderNumber: order.orderNumber })}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#1D4ED8] text-white text-sm font-medium cursor-pointer"
          >
            <span>Suivre cette commande</span>
            <ArrowRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setShowReceipt(true)}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border border-[#CBD5E1] hover:bg-[#F8FAFC] text-sm font-medium text-[#0F172A] cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>Imprimer le reçu</span>
          </button>
          <button
            type="button"
            onClick={() => navigate({ page: 'catalog' })}
            className="px-5 py-2.5 rounded-lg border border-[#CBD5E1] text-sm font-medium text-[#0F172A] cursor-pointer"
          >
            Retour au catalogue
          </button>
        </div>
      </div>

      <OrderReceiptModal
        order={order}
        open={showReceipt}
        onClose={() => setShowReceipt(false)}
      />
    </div>
  );
}
