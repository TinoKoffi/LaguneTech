import { useState } from 'react';
import { Banknote, Download, Eye, Printer, Search } from 'lucide-react';
import { useStore } from '../../hooks/useStore';
import {
  downloadCsv,
  formatDateTime,
  formatFcfa,
  formatShortDate,
  ORDER_STATUS_LABELS,
  ORDER_STATUS_TONES,
  PAYMENT_STATUS_LABELS,
  PAYMENT_STATUS_TONES,
} from '../../lib/format';
import { Order, OrderStatus, PaymentStatus } from '../../types';
import { Modal } from '../../components/ui/Primitives';
import { OrderReceiptModal } from '../../components/store/OrderReceiptModal';

const STATUS_OPTIONS = Object.keys(ORDER_STATUS_LABELS) as OrderStatus[];

export function AdminOrders() {
  const { db, updateOrder, toast } = useStore();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showReceipt, setShowReceipt] = useState(false);
  const [note, setNote] = useState('');
  const [internalNotesDraft, setInternalNotesDraft] = useState('');

  const selected: Order | undefined = db.orders.find((o) => o.id === selectedId);

  const filtered = db.orders.filter((o) => {
    if (statusFilter !== 'all' && o.status !== statusFilter) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return `${o.orderNumber} ${o.customerName} ${o.customerPhone} ${o.commune}`.toLowerCase().includes(q);
  });

  const openOrder = (o: Order) => {
    setSelectedId(o.id);
    setInternalNotesDraft(o.internalNotes);
    setNote('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#0F172A]">Commandes</h1>
          <p className="text-sm text-[#64748B] mt-0.5">
            Paiement exclusivement en espèces à la livraison. Confirmez manuellement chaque encaissement.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="N°, client, téléphone..."
              className="pl-9 pr-3 py-2 text-sm bg-white border border-[#CBD5E1] rounded-lg w-52"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 text-sm bg-white border border-[#CBD5E1] rounded-lg"
          >
            <option value="all">Tous les statuts</option>
            {STATUS_OPTIONS.map((s) => (
              <option key={s} value={s}>{ORDER_STATUS_LABELS[s]}</option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => {
              downloadCsv(
                `commandes-lagunetech-${new Date().toISOString().slice(0, 10)}.csv`,
                ['N Commande', 'Client', 'Telephone', 'Commune', 'Date', 'Sous-total FCFA', 'Livraison FCFA', 'Total FCFA', 'Paiement', 'Statut'],
                filtered.map((o) => [
                  o.orderNumber,
                  o.customerName,
                  o.customerPhone,
                  o.commune,
                  formatShortDate(o.createdAt),
                  o.subtotalFcfa,
                  o.deliveryFeeFcfa,
                  o.totalFcfa,
                  PAYMENT_STATUS_LABELS[o.paymentStatus],
                  ORDER_STATUS_LABELS[o.status],
                ])
              );
              toast('Export CSV des commandes généré.');
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] text-[#0F172A] text-sm font-medium cursor-pointer whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            CSV
          </button>
        </div>
      </div>

      <div className="bg-white border border-[#E2E8F0] rounded-[12px] overflow-x-auto">
        <table className="w-full text-sm text-left min-w-[880px]">
          <thead className="bg-[#F8FAFC] text-xs font-semibold text-[#475569] border-b border-[#E2E8F0]">
            <tr>
              <th className="px-4 py-3">N° Commande</th>
              <th className="px-4 py-3">Client</th>
              <th className="px-4 py-3">Téléphone</th>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3 text-right">Total</th>
              <th className="px-4 py-3">Paiement</th>
              <th className="px-4 py-3">Livraison</th>
              <th className="px-4 py-3 text-right">Détails</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E2E8F0]">
            {filtered.map((o) => (
              <tr key={o.id} className="hover:bg-[#F8FAFC]">
                <td className="px-4 py-3 font-mono-num font-semibold text-[#0F172A]">{o.orderNumber}</td>
                <td className="px-4 py-3 text-[#0F172A]">{o.customerName}</td>
                <td className="px-4 py-3 font-mono-num text-xs text-[#475569]">{o.customerPhone}</td>
                <td className="px-4 py-3 text-xs text-[#64748B]">{formatShortDate(o.createdAt)}</td>
                <td className="px-4 py-3 text-right font-mono-num font-medium text-[#0F172A]">
                  {formatFcfa(o.totalFcfa)}
                </td>
                <td className={`px-4 py-3 text-xs font-medium ${PAYMENT_STATUS_TONES[o.paymentStatus]}`}>
                  {PAYMENT_STATUS_LABELS[o.paymentStatus]}
                </td>
                <td className={`px-4 py-3 text-xs font-medium ${ORDER_STATUS_TONES[o.status]}`}>
                  {ORDER_STATUS_LABELS[o.status]}
                </td>
                <td className="px-4 py-3 text-right">
                  <button
                    type="button"
                    onClick={() => openOrder(o)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#CBD5E1] text-xs font-medium text-[#0F172A] hover:bg-[#F1F5F9] cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    Gérer
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelectedId(null)}
        title={selected ? `Commande ${selected.orderNumber}` : ''}
        maxWidth="max-w-3xl"
      >
        {selected && (
          <div className="space-y-6 text-sm">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-[#F8FAFC] p-4 rounded-lg">
              <div>
                <div className="text-xs text-[#64748B]">Client</div>
                <div className="font-semibold text-[#0F172A]">{selected.customerName}</div>
                <div className="font-mono-num text-xs text-[#475569]">{selected.customerPhone}</div>
                {selected.customerEmail && <div className="text-xs text-[#475569]">{selected.customerEmail}</div>}
              </div>
              <div>
                <div className="text-xs text-[#64748B]">Adresse de livraison</div>
                <div className="text-[#0F172A]">{selected.commune}</div>
                <div className="text-xs text-[#475569]">{selected.quartier} · {selected.detailedAddress}</div>
                <div className="text-xs text-[#475569]">Repère : {selected.landmark}</div>
              </div>
            </div>

            <div>
              <h3 className="font-semibold text-[#0F172A] mb-2">Articles</h3>
              <div className="border border-[#E2E8F0] rounded-lg divide-y divide-[#E2E8F0]">
                {selected.items.map((item) => (
                  <div key={item.sku} className="px-4 py-2.5 flex justify-between">
                    <span>
                      {item.quantity} × {item.productName}{' '}
                      <span className="text-xs font-mono-num text-[#64748B]">({item.sku})</span>
                    </span>
                    <span className="font-mono-num">{formatFcfa(item.totalPriceFcfa)}</span>
                  </div>
                ))}
                <div className="px-4 py-2.5 flex justify-between text-[#475569]">
                  <span>Livraison</span>
                  <span className="font-mono-num">{formatFcfa(selected.deliveryFeeFcfa)}</span>
                </div>
                <div className="px-4 py-3 flex justify-between font-semibold text-[#0F172A] bg-[#F8FAFC]">
                  <span>Total (Espèces à la livraison)</span>
                  <span className="font-mono-num">{formatFcfa(selected.totalFcfa)}</span>
                </div>
              </div>
            </div>

            {/* Workflow controls */}
            <div className="space-y-3 pt-2 border-t border-[#E2E8F0]">
              <div>
                <label className="block text-xs font-medium text-[#475569] mb-1">
                  Motif / note pour l’historique (facultatif)
                </label>
                <input
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Ex. Client joint par téléphone, colis confié au livreur Moussa..."
                  className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg bg-white"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#475569] mb-1">
                  Statut de livraison
                </label>
                <select
                  value={selected.status}
                  onChange={(e) =>
                    updateOrder(selected.id, {
                      status: e.target.value as OrderStatus,
                      historyNote: note || undefined,
                    })
                  }
                  className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg bg-white"
                >
                  {STATUS_OPTIONS.map((s) => (
                    <option key={s} value={s}>{ORDER_STATUS_LABELS[s]}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#475569] mb-1">
                  Statut du paiement
                </label>
                <select
                  value={selected.paymentStatus}
                  onChange={(e) =>
                    updateOrder(selected.id, {
                      paymentStatus: e.target.value as PaymentStatus,
                      historyNote: note || undefined,
                    })
                  }
                  className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg bg-white"
                >
                  <option value="unpaid">Non payé</option>
                  <option value="paid_on_delivery">Payé à la livraison</option>
                  <option value="refunded">Remboursé</option>
                </select>
              </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              {selected.paymentStatus !== 'paid_on_delivery' && selected.status !== 'cancelled' && (
                <button
                  type="button"
                  onClick={() =>
                    updateOrder(selected.id, {
                      status: 'delivered',
                      paymentStatus: 'paid_on_delivery',
                      historyNote: 'Livraison validée et espèces encaissées.',
                    })
                  }
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#15803D] hover:bg-[#166534] text-white text-sm font-medium cursor-pointer"
                >
                  <Banknote className="w-4 h-4" />
                  Confirmer l’encaissement en espèces ({formatFcfa(selected.totalFcfa)})
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowReceipt(true)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#CBD5E1] hover:bg-[#F8FAFC] text-[#0F172A] text-sm font-medium cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                Bon de livraison / Reçu
              </button>
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-medium text-[#475569]">Notes internes</label>
              <div className="flex gap-2">
                <input
                  value={internalNotesDraft}
                  onChange={(e) => setInternalNotesDraft(e.target.value)}
                  placeholder="Instruction livreur, vérification..."
                  className="flex-1 px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg"
                />
                <button
                  type="button"
                  onClick={() => updateOrder(selected.id, { internalNotes: internalNotesDraft })}
                  className="px-4 py-2 rounded-lg border border-[#CBD5E1] text-xs font-medium cursor-pointer"
                >
                  Sauvegarder
                </button>
              </div>
            </div>

            <div className="pt-2 border-t border-[#E2E8F0]">
              <h3 className="font-semibold text-[#0F172A] mb-3">Historique de la commande</h3>
              <div className="space-y-2.5">
                {selected.statusHistory.map((h) => (
                  <div key={h.id} className="flex justify-between gap-4 text-xs border-b border-[#F1F5F9] pb-2">
                    <div>
                      <span className="font-medium text-[#0F172A]">{ORDER_STATUS_LABELS[h.status]}</span>
                      <span className="text-[#CBD5E1] mx-1.5">·</span>
                      <span className="text-[#64748B]">{PAYMENT_STATUS_LABELS[h.paymentStatus]}</span>
                      <div className="text-[#475569] mt-0.5">{h.note} — {h.actorName}</div>
                    </div>
                    <span className="font-mono-num text-[#64748B] shrink-0">
                      {formatDateTime(h.createdAt)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </Modal>

      <OrderReceiptModal
        order={selected ?? null}
        open={Boolean(selected) && showReceipt}
        onClose={() => setShowReceipt(false)}
      />
    </div>
  );
}
