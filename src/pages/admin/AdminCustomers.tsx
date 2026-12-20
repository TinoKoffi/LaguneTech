import { useState } from 'react';
import { Download, Eye, Printer, Search } from 'lucide-react';
import { useStore } from '../../hooks/useStore';
import {
  downloadCsv,
  formatFcfa,
  formatShortDate,
  ORDER_STATUS_LABELS,
} from '../../lib/format';
import { Order, UserProfile } from '../../types';
import { Modal } from '../../components/ui/Primitives';
import { OrderReceiptModal } from '../../components/store/OrderReceiptModal';

export function AdminCustomers() {
  const { db, toggleUserActive, toast } = useStore();
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<UserProfile | null>(null);
  const [receiptOrder, setReceiptOrder] = useState<Order | null>(null);

  const customers = db.users
    .filter((u) => u.role === 'customer')
    .filter((u) => {
      const q = search.trim().toLowerCase();
      if (!q) return true;
      return `${u.fullName} ${u.email} ${u.phone}`.toLowerCase().includes(q);
    });

  const customerOrders = (user: UserProfile) =>
    db.orders.filter(
      (o) =>
        o.userId === user.id ||
        (o.customerEmail && o.customerEmail.toLowerCase() === user.email.toLowerCase())
    );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#0F172A]">Clients</h1>
          <p className="text-sm text-[#64748B] mt-0.5">
            {customers.length} compte(s) client inscrit(s). Les mots de passe ne sont jamais exposés.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Nom, e-mail, téléphone..."
              className="pl-9 pr-3 py-2 text-sm bg-white border border-[#CBD5E1] rounded-lg w-60"
            />
          </div>
          <button
            type="button"
            onClick={() => {
              downloadCsv(
                `clients-lagunetech-${new Date().toISOString().slice(0, 10)}.csv`,
                ['Nom complet', 'Email', 'Telephone', 'Inscrit le', 'Commandes', 'Total achats payes FCFA', 'Statut'],
                customers.map((c) => {
                  const orders = customerOrders(c);
                  const spent = orders
                    .filter((o) => o.paymentStatus === 'paid_on_delivery')
                    .reduce((s, o) => s + o.totalFcfa, 0);
                  return [
                    c.fullName,
                    c.email,
                    c.phone,
                    formatShortDate(c.createdAt),
                    orders.length,
                    spent,
                    c.isActive ? 'Actif' : 'Désactivé',
                  ];
                })
              );
              toast('Export CSV des clients généré.');
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] text-[#0F172A] text-sm font-medium cursor-pointer whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            CSV
          </button>
        </div>
      </div>

      <div className="bg-white border border-[#E2E8F0] rounded-[12px] overflow-x-auto">
        <table className="w-full text-sm text-left min-w-[760px]">
          <thead className="bg-[#F8FAFC] text-xs font-semibold text-[#475569] border-b border-[#E2E8F0]">
            <tr>
              <th className="px-4 py-3">Client</th>
              <th className="px-4 py-3">Téléphone</th>
              <th className="px-4 py-3">Inscrit le</th>
              <th className="px-4 py-3 text-right">Commandes</th>
              <th className="px-4 py-3 text-right">Total achats payés</th>
              <th className="px-4 py-3">Statut</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E2E8F0]">
            {customers.map((c) => {
              const orders = customerOrders(c);
              const spent = orders
                .filter((o) => o.paymentStatus === 'paid_on_delivery')
                .reduce((s, o) => s + o.totalFcfa, 0);
              return (
                <tr key={c.id} className="hover:bg-[#F8FAFC]">
                  <td className="px-4 py-3">
                    <div className="font-medium text-[#0F172A]">{c.fullName}</div>
                    <div className="text-xs text-[#64748B]">{c.email}</div>
                  </td>
                  <td className="px-4 py-3 font-mono-num text-xs text-[#475569]">{c.phone}</td>
                  <td className="px-4 py-3 text-xs text-[#64748B]">{formatShortDate(c.createdAt)}</td>
                  <td className="px-4 py-3 text-right font-mono-num">{orders.length}</td>
                  <td className="px-4 py-3 text-right font-mono-num font-medium text-[#0F172A]">
                    {formatFcfa(spent)}
                  </td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => toggleUserActive(c.id)}
                      className={`text-xs font-medium cursor-pointer ${
                        c.isActive ? 'text-[#15803D]' : 'text-[#B91C1C]'
                      }`}
                    >
                      {c.isActive ? 'Actif' : 'Désactivé'}
                    </button>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => setSelected(c)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#CBD5E1] text-xs font-medium cursor-pointer hover:bg-[#F1F5F9]"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      Historique
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected ? `Historique — ${selected.fullName}` : ''}
      >
        {selected && (
          <div className="space-y-4 text-sm">
            <div className="bg-[#F8FAFC] p-4 rounded-lg text-xs text-[#475569] space-y-1">
              <div><strong className="text-[#0F172A]">E-mail :</strong> {selected.email}</div>
              <div><strong className="text-[#0F172A]">Téléphone :</strong> {selected.phone}</div>
              {selected.addresses.length > 0 && (
                <div className="pt-1.5">
                  <strong className="text-[#0F172A]">Adresses enregistrées :</strong>{' '}
                  {selected.addresses.map((a) => `${a.label} (${a.commune} — ${a.quartier})`).join(' · ')}
                </div>
              )}
            </div>
            <div className="divide-y divide-[#E2E8F0]">
              {customerOrders(selected).length === 0 ? (
                <p className="text-sm text-[#64748B] py-4">Aucune commande enregistrée.</p>
              ) : (
                customerOrders(selected).map((o) => (
                  <div key={o.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="font-mono-num font-semibold text-[#0F172A]">{o.orderNumber}</div>
                      <div className="text-xs text-[#64748B]">
                        {formatShortDate(o.createdAt)} · {ORDER_STATUS_LABELS[o.status]}
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-mono-num font-medium text-[#0F172A]">{formatFcfa(o.totalFcfa)}</span>
                      <button
                        type="button"
                        onClick={() => setReceiptOrder(o)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] hover:bg-[#F8FAFC] text-xs font-medium text-[#0F172A] cursor-pointer whitespace-nowrap"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        Reçu / PDF
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </Modal>

      <OrderReceiptModal
        order={receiptOrder}
        open={Boolean(receiptOrder)}
        onClose={() => setReceiptOrder(null)}
      />
    </div>
  );
}
