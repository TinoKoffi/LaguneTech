import React, { useMemo, useState } from 'react';
import { Check, PackageSearch, Printer } from 'lucide-react';
import { useStore } from '../../hooks/useStore';
import {
  formatDateTime,
  formatFcfa,
  ORDER_STATUS_LABELS,
  ORDER_STATUS_TONES,
  PAYMENT_STATUS_LABELS,
} from '../../lib/format';
import { Order, OrderStatus } from '../../types';
import { OrderReceiptModal } from '../../components/store/OrderReceiptModal';

const PROGRESS_STEPS: Array<{ key: string; label: string }> = [
  { key: 'pending', label: 'En attente' },
  { key: 'confirmed', label: 'Confirmée' },
  { key: 'preparing', label: 'Préparation' },
  { key: 'transit', label: 'En livraison' },
  { key: 'delivered', label: 'Livrée' },
];

function getProgressIndex(status: OrderStatus): number {
  switch (status) {
    case 'pending_confirmation': return 0;
    case 'confirmed': return 1;
    case 'preparing': return 2;
    case 'shipped':
    case 'out_for_delivery': return 3;
    case 'delivered': return 4;
    default: return -1;
  }
}

function digitsOnly(value: string): string {
  return value.replace(/\D/g, '');
}

export function TrackOrderPage({ initialOrderNumber }: { initialOrderNumber?: string }) {
  const { db } = useStore();
  const [query, setQuery] = useState(initialOrderNumber || '');
  const [submitted, setSubmitted] = useState(initialOrderNumber || '');
  const [selectedOrderNumber, setSelectedOrderNumber] = useState<string | null>(
    initialOrderNumber || null
  );
  const [receiptOrder, setReceiptOrder] = useState<Order | null>(null);

  const matches = useMemo(() => {
    const q = submitted.trim();
    if (!q) return [];
    const lower = q.toLowerCase();
    const qDigits = digitsOnly(q);
    return db.orders.filter((o) => {
      if (o.orderNumber.toLowerCase() === lower) return true;
      if (qDigits.length >= 8) {
        const oDigits = digitsOnly(o.customerPhone);
        const tailQ = qDigits.slice(-8);
        return oDigits.endsWith(tailQ) || oDigits.includes(qDigits);
      }
      return false;
    });
  }, [db.orders, submitted]);

  const found: Order | undefined = useMemo(() => {
    if (matches.length === 0) return undefined;
    if (selectedOrderNumber) {
      const exact = matches.find((o) => o.orderNumber === selectedOrderNumber);
      if (exact) return exact;
    }
    return matches[0];
  }, [matches, selectedOrderNumber]);

  const onSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(query.trim());
    setSelectedOrderNumber(null);
  };

  const progressIdx = found ? getProgressIndex(found.status) : -1;

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="mb-8">
        <h1 className="font-display text-3xl font-bold text-[#0F172A]">Suivi de commande</h1>
        <p className="text-sm text-[#475569] mt-1">
          Saisissez votre numéro de commande (ex. <span className="font-mono-num">LT-2026-1005</span>) ou votre numéro de téléphone (<span className="font-mono-num">+225</span>) pour suivre votre livraison.
        </p>
      </div>

      <form onSubmit={onSearch} className="flex flex-col sm:flex-row gap-3 mb-8">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="LT-2026-1005 ou +225 07 XX XX XX XX"
          className="flex-1 px-4 py-3 text-sm font-mono-num bg-white border border-[#CBD5E1] rounded-lg focus:border-[#1D4ED8] focus:outline-none"
        />
        <button
          type="submit"
          className="px-6 py-3 rounded-lg bg-[#0F172A] hover:bg-[#1E293B] text-white text-sm font-medium whitespace-nowrap cursor-pointer"
        >
          Rechercher
        </button>
      </form>

      {matches.length > 1 && (
        <div className="mb-6 flex flex-wrap gap-2">
          <span className="text-xs text-[#64748B] w-full">
            {matches.length} commandes trouvées pour ce numéro :
          </span>
          {matches.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setSelectedOrderNumber(m.orderNumber)}
              className={`px-3 py-1.5 rounded-lg border text-xs font-mono-num cursor-pointer ${
                found?.id === m.id
                  ? 'border-[#1D4ED8] bg-[#EFF6FF] text-[#1D4ED8] font-semibold'
                  : 'border-[#E2E8F0] bg-white text-[#475569] hover:border-[#CBD5E1]'
              }`}
            >
              {m.orderNumber} · {formatFcfa(m.totalFcfa)}
            </button>
          ))}
        </div>
      )}

      {submitted && !found && (
        <div className="bg-white border border-[#E2E8F0] rounded-[12px] p-8 text-center">
          <PackageSearch className="w-8 h-8 text-[#64748B] mx-auto mb-3" />
          <p className="text-sm font-semibold text-[#0F172A]">Aucune commande trouvée</p>
          <p className="text-xs text-[#64748B] mt-1">
            Vérifiez le numéro saisi (format LT-2026-XXXX ou téléphone +225) ou contactez notre service client.
          </p>
        </div>
      )}

      {found && (
        <div className="bg-white border border-[#E2E8F0] rounded-[12px] p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-[#E2E8F0]">
            <div>
              <div className="text-xs text-[#64748B]">Commande</div>
              <div className="text-xl font-mono-num font-bold text-[#0F172A]">
                {found.orderNumber}
              </div>
              <div className="text-xs text-[#475569] mt-1">
                {found.commune} · {found.quartier}
              </div>
            </div>
            <div className="text-left sm:text-right">
              <div className={`text-sm font-semibold ${ORDER_STATUS_TONES[found.status]}`}>
                {ORDER_STATUS_LABELS[found.status]}
              </div>
              <div className="text-xs text-[#64748B] mt-1">
                Paiement : {PAYMENT_STATUS_LABELS[found.paymentStatus]}
              </div>
            </div>
          </div>

          {/* Horizontal fulfillment stepper */}
          {progressIdx >= 0 ? (
            <div className="py-2">
              <div className="grid grid-cols-5 gap-2">
                {PROGRESS_STEPS.map((step, idx) => {
                  const completed = idx < progressIdx;
                  const active = idx === progressIdx;
                  return (
                    <div key={step.key} className="flex flex-col items-center text-center">
                      <div className="w-full flex items-center">
                        <div
                          className={`h-0.5 flex-1 ${
                            idx === 0
                              ? 'bg-transparent'
                              : completed || active
                                ? 'bg-[#1D4ED8]'
                                : 'bg-[#E2E8F0]'
                          }`}
                        />
                        <div
                          className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-mono-num shrink-0 ${
                            completed
                              ? 'bg-[#1D4ED8] text-white'
                              : active
                                ? 'bg-[#0F172A] text-white'
                                : 'bg-[#F1F5F9] text-[#64748B] border border-[#E2E8F0]'
                          }`}
                        >
                          {completed ? <Check className="w-3.5 h-3.5" /> : idx + 1}
                        </div>
                        <div
                          className={`h-0.5 flex-1 ${
                            idx === PROGRESS_STEPS.length - 1
                              ? 'bg-transparent'
                              : completed
                                ? 'bg-[#1D4ED8]'
                                : 'bg-[#E2E8F0]'
                          }`}
                        />
                      </div>
                      <span
                        className={`text-[11px] mt-2 leading-tight ${
                          active || completed
                            ? 'font-medium text-[#0F172A]'
                            : 'text-[#64748B]'
                        }`}
                      >
                        {step.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg px-4 py-3 text-xs text-[#475569]">
              Statut actuel :{' '}
              <span className={`font-semibold ${ORDER_STATUS_TONES[found.status]}`}>
                {ORDER_STATUS_LABELS[found.status]}
              </span>
              . Pour toute question, contactez notre équipe au{' '}
              <span className="font-mono-num text-[#0F172A]">{db.settings.phone}</span>.
            </div>
          )}

          <div>
            <h2 className="text-sm font-semibold text-[#0F172A] mb-4">Historique des étapes</h2>
            <div className="space-y-4">
              {found.statusHistory.map((step, i) => (
                <div key={step.id} className="flex gap-4">
                  <div className="flex flex-col items-center">
                    <div
                      className={`w-2.5 h-2.5 rounded-full mt-1.5 ${
                        i === found.statusHistory.length - 1 ? 'bg-[#1D4ED8]' : 'bg-[#CBD5E1]'
                      }`}
                    />
                    {i < found.statusHistory.length - 1 && (
                      <div className="w-px flex-1 bg-[#E2E8F0] my-1" />
                    )}
                  </div>
                  <div className="pb-2">
                    <div className="text-sm font-medium text-[#0F172A]">
                      {ORDER_STATUS_LABELS[step.status]}
                    </div>
                    <div className="text-xs text-[#475569] mt-0.5">{step.note}</div>
                    <div className="text-xs text-[#64748B] font-mono-num mt-0.5">
                      {formatDateTime(step.createdAt)}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-[#E2E8F0] flex flex-wrap items-center justify-between gap-3 text-sm">
            <div>
              <span className="text-[#475569] mr-2">Total à la livraison :</span>
              <span className="font-mono-num font-bold text-[#0F172A]">
                {formatFcfa(found.totalFcfa)}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setReceiptOrder(found)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#CBD5E1] hover:bg-[#F8FAFC] text-xs font-medium text-[#0F172A] cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              Bon de livraison / Reçu
            </button>
          </div>
        </div>
      )}

      <OrderReceiptModal
        order={receiptOrder}
        open={Boolean(receiptOrder)}
        onClose={() => setReceiptOrder(null)}
      />
    </div>
  );
}
