import { Download, Printer } from 'lucide-react';
import { useStore } from '../../hooks/useStore';
import {
  formatDateTime,
  formatFcfa,
  ORDER_STATUS_LABELS,
  PAYMENT_STATUS_LABELS,
} from '../../lib/format';
import { downloadOfficialQuotePdf } from '../../lib/quotePdf';
import { Order } from '../../types';
import { Modal } from '../ui/Primitives';

export function OrderReceiptModal({
  order,
  open,
  onClose,
}: {
  order: Order | null;
  open: boolean;
  onClose: () => void;
}) {
  const { db, toast } = useStore();

  if (!order) return null;

  const handleDownloadPdf = () => {
    try {
      const filename = downloadOfficialQuotePdf({
        quoteNumber: order.orderNumber,
        documentType: 'proforma',
        issuedAt: order.createdAt,
        validUntilDays: 15,
        projectLabel: 'Commande matériel informatique',
        store: {
          name: db.settings.storeName,
          address: db.settings.address,
          phone: db.settings.phone,
          email: db.settings.email,
        },
        customer: {
          name: order.customerName,
          phone: order.customerPhone,
          email: order.customerEmail || undefined,
          commune: order.commune,
          address: [order.quartier, order.detailedAddress, order.landmark ? `Repère : ${order.landmark}` : '']
            .filter(Boolean)
            .join(' - '),
        },
        items: order.items.map((item) => ({
          name: item.productName,
          sku: item.sku,
          quantity: item.quantity,
          unitPriceFcfa: item.unitPriceFcfa,
          totalPriceFcfa: item.totalPriceFcfa,
        })),
        subtotalFcfa: order.subtotalFcfa,
        assemblyFeeFcfa: 0,
        includeAssemblyLine: false,
        deliveryLabel: order.commune,
        deliveryFeeFcfa: order.deliveryFeeFcfa,
        totalFcfa: order.totalFcfa,
        notes: order.deliveryInstructions || undefined,
        paymentLabel: 'Espèces à la livraison',
        statusLabel: `${ORDER_STATUS_LABELS[order.status]} · ${PAYMENT_STATUS_LABELS[order.paymentStatus]}`,
      });
      toast(`Document PDF téléchargé : ${filename}`);
    } catch {
      toast('Impossible de générer le PDF pour le moment.', 'error');
    }
  };

  return (
    <Modal open={open} onClose={onClose} title={`Bon de livraison — ${order.orderNumber}`} maxWidth="max-w-2xl">
      <div className="space-y-6 text-sm print-receipt">
        <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-[#E2E8F0]">
          <div>
            <div className="font-display text-xl font-bold text-[#0F172A]">
              {db.settings.storeName}
            </div>
            <div className="text-xs text-[#475569] mt-1 max-w-xs">{db.settings.address}</div>
            <div className="text-xs font-mono-num text-[#475569] mt-0.5">
              {db.settings.phone} · {db.settings.email}
            </div>
          </div>
          <div className="text-left sm:text-right">
            <div className="text-xs text-[#64748B]">Bon de commande / Livraison</div>
            <div className="font-mono-num text-lg font-bold text-[#0F172A]">{order.orderNumber}</div>
            <div className="text-xs text-[#64748B] font-mono-num">{formatDateTime(order.createdAt)}</div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs bg-[#F8FAFC] p-4 rounded-lg">
          <div className="space-y-0.5">
            <div className="font-semibold text-[#0F172A] mb-1">Destinataire</div>
            <div className="text-[#0F172A] font-medium">{order.customerName}</div>
            <div className="font-mono-num text-[#475569]">{order.customerPhone}</div>
            {order.customerEmail && <div className="text-[#475569]">{order.customerEmail}</div>}
          </div>
          <div className="space-y-0.5">
            <div className="font-semibold text-[#0F172A] mb-1">Livraison</div>
            <div className="text-[#0F172A]">{order.commune}</div>
            <div className="text-[#475569]">{order.quartier} · {order.detailedAddress}</div>
            <div className="text-[#475569]">Repère : {order.landmark}</div>
          </div>
        </div>

        <table className="w-full text-xs border border-[#E2E8F0] rounded-lg overflow-hidden">
          <thead className="bg-[#F8FAFC] text-[#475569] border-b border-[#E2E8F0]">
            <tr>
              <th className="text-left px-3 py-2.5">Référence / Article</th>
              <th className="text-right px-3 py-2.5">Qté</th>
              <th className="text-right px-3 py-2.5">PU (FCFA)</th>
              <th className="text-right px-3 py-2.5">Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E2E8F0]">
            {order.items.map((item) => (
              <tr key={item.sku}>
                <td className="px-3 py-2.5">
                  <div className="font-medium text-[#0F172A]">{item.productName}</div>
                  <div className="font-mono-num text-[11px] text-[#64748B]">SKU {item.sku}</div>
                </td>
                <td className="px-3 py-2.5 text-right font-mono-num">{item.quantity}</td>
                <td className="px-3 py-2.5 text-right font-mono-num">{formatFcfa(item.unitPriceFcfa)}</td>
                <td className="px-3 py-2.5 text-right font-mono-num font-medium">{formatFcfa(item.totalPriceFcfa)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="space-y-1.5 text-sm max-w-xs ml-auto">
          <div className="flex justify-between text-[#475569]">
            <span>Sous-total</span>
            <span className="font-mono-num">{formatFcfa(order.subtotalFcfa)}</span>
          </div>
          <div className="flex justify-between text-[#475569]">
            <span>Livraison</span>
            <span className="font-mono-num">{formatFcfa(order.deliveryFeeFcfa)}</span>
          </div>
          <div className="flex justify-between font-bold text-[#0F172A] pt-2 border-t border-[#E2E8F0]">
            <span>Total TTC</span>
            <span className="font-mono-num">{formatFcfa(order.totalFcfa)}</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-[#E2E8F0] text-xs text-[#64748B]">
          <div>
            <div>Paiement : <strong className="text-[#0F172A]">Espèces à la livraison</strong></div>
            <div>Statut : {ORDER_STATUS_LABELS[order.status]} · {PAYMENT_STATUS_LABELS[order.paymentStatus]}</div>
          </div>
          <div className="no-print flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadPdf}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-medium cursor-pointer whitespace-nowrap"
            >
              <Download className="w-4 h-4" />
              Télécharger en PDF
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0F172A] hover:bg-[#1E293B] text-white text-xs font-medium cursor-pointer whitespace-nowrap"
            >
              <Printer className="w-4 h-4" />
              Imprimer
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
