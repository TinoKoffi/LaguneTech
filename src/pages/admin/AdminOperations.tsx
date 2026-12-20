import React, { useState } from 'react';
import { Download, Plus, Search, Trash2 } from 'lucide-react';
import { useStore } from '../../hooks/useStore';
import { downloadCsv, formatDateTime, generateId, slugify } from '../../lib/format';
import { InventoryMovement, UserRole } from '../../types';

const REASON_LABELS: Record<InventoryMovement['reason'], string> = {
  order_created: 'Commande client',
  order_cancelled: 'Annulation / Retour',
  manual_adjustment: 'Ajustement manuel',
  restock: 'Réapprovisionnement',
};

const PERMISSION_MATRIX: Array<{ module: string; customer: boolean; admin: boolean; superadmin: boolean }> = [
  { module: 'Consulter catalogue & commander', customer: true, admin: true, superadmin: true },
  { module: 'Gérer son profil & ses commandes', customer: true, admin: true, superadmin: true },
  { module: 'Gérer produits, catégories & stocks', customer: false, admin: true, superadmin: true },
  { module: 'Traiter commandes & confirmer encaissement', customer: false, admin: true, superadmin: true },
  { module: 'Modérer avis, newsletter & messages', customer: false, admin: true, superadmin: true },
  { module: 'Publier CMS Accueil & paramètres', customer: false, admin: true, superadmin: true },
  { module: 'Attribuer / révoquer les rôles RBAC', customer: false, admin: false, superadmin: true },
];

export function AdminOperations() {
  const {
    db,
    currentUser,
    adjustProductStock,
    upsertBrand,
    deleteBrand,
    updateUserRole,
    toast,
  } = useStore();
  const [tab, setTab] = useState<'inventory' | 'brands' | 'rbac'>('inventory');

  // Stock adjustment form state
  const [productId, setProductId] = useState(db.products[0]?.id || '');
  const [delta, setDelta] = useState('5');
  const [note, setNote] = useState('');
  const [mvSearch, setMvSearch] = useState('');
  const [mvReason, setMvReason] = useState<string>('all');

  const filteredMovements = db.inventoryMovements.filter((m) => {
    if (mvReason !== 'all' && m.reason !== mvReason) return false;
    const q = mvSearch.trim().toLowerCase();
    if (!q) return true;
    return `${m.productName} ${m.sku} ${m.note} ${m.actorName} ${m.orderNumber || ''}`
      .toLowerCase()
      .includes(q);
  });

  // Brand form state
  const [brandName, setBrandName] = useState('');

  const submitStock = (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = Math.round(Number(delta));
    if (!productId || !Number.isFinite(numeric) || numeric === 0) {
      toast('Indiquez une quantité non nulle (ex. +5 ou -2).', 'error');
      return;
    }
    try {
      adjustProductStock(productId, numeric, note);
      setNote('');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Erreur', 'error');
    }
  };

  const submitBrand = (e: React.FormEvent) => {
    e.preventDefault();
    if (!brandName.trim()) return;
    try {
      upsertBrand({
        id: generateId(),
        name: brandName.trim(),
        slug: slugify(brandName),
      });
      setBrandName('');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Erreur', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#0F172A]">
          Stocks, marques et droits d’accès
        </h1>
        <p className="text-sm text-[#64748B] mt-0.5">
          Traçabilité complète des mouvements d’inventaire, gestion des marques et matrice RBAC.
        </p>
      </div>

      <div className="flex flex-wrap gap-1 p-1 bg-white border border-[#E2E8F0] rounded-lg w-fit">
        {([
          ['inventory', `Mouvements de stock (${db.inventoryMovements.length})`],
          ['brands', `Marques (${db.brands.length})`],
          ['rbac', 'Rôles & Permissions'],
        ] as const).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`px-3.5 py-2 rounded-md text-xs font-medium cursor-pointer whitespace-nowrap ${
              tab === key ? 'bg-[#0F172A] text-white' : 'text-[#475569] hover:text-[#0F172A]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'inventory' && (
        <div className="space-y-6">
          <form
            onSubmit={submitStock}
            className="bg-white border border-[#E2E8F0] rounded-[12px] p-5 grid grid-cols-1 md:grid-cols-12 gap-3 items-end"
          >
            <div className="md:col-span-5">
              <label className="block text-xs font-medium text-[#475569] mb-1">Produit</label>
              <select
                value={productId}
                onChange={(e) => setProductId(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg bg-white"
              >
                {db.products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} (Stock actuel : {p.stockQuantity})
                  </option>
                ))}
              </select>
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-[#475569] mb-1">Variation (+/-)</label>
              <input
                type="number"
                value={delta}
                onChange={(e) => setDelta(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono-num border border-[#CBD5E1] rounded-lg"
              />
            </div>
            <div className="md:col-span-3">
              <label className="block text-xs font-medium text-[#475569] mb-1">Motif</label>
              <input
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Ex. Réception fournisseur Abidjan"
                className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg"
              />
            </div>
            <div className="md:col-span-2">
              <button
                type="submit"
                className="w-full py-2 px-4 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-sm font-medium cursor-pointer"
              >
                Appliquer
              </button>
            </div>
          </form>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative">
                <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={mvSearch}
                  onChange={(e) => setMvSearch(e.target.value)}
                  placeholder="Produit, SKU, commande..."
                  className="pl-9 pr-3 py-2 text-sm bg-white border border-[#CBD5E1] rounded-lg w-56"
                />
              </div>
              <select
                value={mvReason}
                onChange={(e) => setMvReason(e.target.value)}
                className="px-3 py-2 text-sm bg-white border border-[#CBD5E1] rounded-lg"
              >
                <option value="all">Tous les motifs</option>
                <option value="order_created">Commande client</option>
                <option value="order_cancelled">Annulation / Retour</option>
                <option value="manual_adjustment">Ajustement manuel</option>
                <option value="restock">Réapprovisionnement</option>
              </select>
            </div>
            <button
              type="button"
              onClick={() => {
                downloadCsv(
                  `mouvements-stock-lagunetech-${new Date().toISOString().slice(0, 10)}.csv`,
                  ['Date', 'Produit', 'SKU', 'Motif', 'Commande', 'Variation', 'Stock apres', 'Note', 'Acteur'],
                  filteredMovements.map((m) => [
                    formatDateTime(m.createdAt),
                    m.productName,
                    m.sku,
                    REASON_LABELS[m.reason],
                    m.orderNumber || '',
                    m.delta,
                    m.resultingStock,
                    m.note,
                    m.actorName,
                  ])
                );
                toast('Export CSV des mouvements de stock généré.');
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] text-[#0F172A] text-sm font-medium cursor-pointer whitespace-nowrap"
            >
              <Download className="w-4 h-4" />
              Exporter CSV
            </button>
          </div>

          <div className="bg-white border border-[#E2E8F0] rounded-[12px] overflow-x-auto">
            <table className="w-full text-sm text-left min-w-[780px]">
              <thead className="bg-[#F8FAFC] text-xs font-semibold text-[#475569] border-b border-[#E2E8F0]">
                <tr>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Produit</th>
                  <th className="px-4 py-3">Motif</th>
                  <th className="px-4 py-3 text-right">Variation</th>
                  <th className="px-4 py-3 text-right">Stock après</th>
                  <th className="px-4 py-3">Acteur</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {filteredMovements.map((m) => (
                  <tr key={m.id} className="hover:bg-[#F8FAFC]">
                    <td className="px-4 py-3 text-xs font-mono-num text-[#64748B] whitespace-nowrap">
                      {formatDateTime(m.createdAt)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-[#0F172A]">{m.productName}</div>
                      <div className="text-xs font-mono-num text-[#64748B]">
                        {m.sku}
                        {m.orderNumber ? ` · ${m.orderNumber}` : ''}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-[#475569]">
                      <div>{REASON_LABELS[m.reason]}</div>
                      <div className="text-[#64748B]">{m.note}</div>
                    </td>
                    <td
                      className={`px-4 py-3 text-right font-mono-num font-semibold ${
                        m.delta > 0 ? 'text-[#15803D]' : 'text-[#B91C1C]'
                      }`}
                    >
                      {m.delta > 0 ? `+${m.delta}` : m.delta}
                    </td>
                    <td className="px-4 py-3 text-right font-mono-num text-[#0F172A]">
                      {m.resultingStock}
                    </td>
                    <td className="px-4 py-3 text-xs text-[#475569]">{m.actorName}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'brands' && (
        <div className="space-y-5 max-w-2xl">
          <form onSubmit={submitBrand} className="flex gap-3">
            <input
              required
              value={brandName}
              onChange={(e) => setBrandName(e.target.value)}
              placeholder="Ajouter une marque (ex. MSI, Apple, Acer...)"
              className="flex-1 px-3.5 py-2.5 text-sm bg-white border border-[#CBD5E1] rounded-lg"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#0F172A] text-white text-sm font-medium cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Ajouter
            </button>
          </form>

          <div className="bg-white border border-[#E2E8F0] rounded-[12px] divide-y divide-[#E2E8F0]">
            {db.brands.map((b) => {
              const count = db.products.filter((p) => p.brandId === b.id).length;
              return (
                <div key={b.id} className="px-5 py-3.5 flex items-center justify-between gap-4 text-sm">
                  <div>
                    <span className="font-medium text-[#0F172A]">{b.name}</span>
                    <span className="text-xs font-mono-num text-[#64748B] ml-2">
                      {b.slug} · {count} produit(s)
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      try {
                        deleteBrand(b.id);
                      } catch (err) {
                        toast(err instanceof Error ? err.message : 'Erreur', 'error');
                      }
                    }}
                    className="p-1.5 text-[#64748B] hover:text-[#B91C1C] cursor-pointer"
                    aria-label={`Supprimer ${b.name}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {tab === 'rbac' && (
        <div className="space-y-6">
          <div className="bg-white border border-[#E2E8F0] rounded-[12px] overflow-x-auto">
            <table className="w-full text-sm text-left min-w-[600px]">
              <thead className="bg-[#F8FAFC] text-xs font-semibold text-[#475569] border-b border-[#E2E8F0]">
                <tr>
                  <th className="px-5 py-3">Permission / Opération</th>
                  <th className="px-5 py-3 text-center">Customer</th>
                  <th className="px-5 py-3 text-center">Admin</th>
                  <th className="px-5 py-3 text-center">Superadmin</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {PERMISSION_MATRIX.map((row) => (
                  <tr key={row.module}>
                    <td className="px-5 py-3 text-[#0F172A]">{row.module}</td>
                    <td className="px-5 py-3 text-center text-xs font-medium text-[#64748B]">
                      {row.customer ? 'Autorisé' : 'Refusé'}
                    </td>
                    <td className="px-5 py-3 text-center text-xs font-medium text-[#1D4ED8]">
                      {row.admin ? 'Autorisé' : 'Refusé'}
                    </td>
                    <td className="px-5 py-3 text-center text-xs font-medium text-[#15803D]">
                      {row.superadmin ? 'Autorisé' : 'Refusé'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="bg-white border border-[#E2E8F0] rounded-[12px] overflow-x-auto">
            <table className="w-full text-sm text-left min-w-[620px]">
              <thead className="bg-[#F8FAFC] text-xs font-semibold text-[#475569] border-b border-[#E2E8F0]">
                <tr>
                  <th className="px-5 py-3">Compte</th>
                  <th className="px-5 py-3">E-mail</th>
                  <th className="px-5 py-3">Rôle actuel</th>
                  <th className="px-5 py-3 text-right">Attribution</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {db.users.map((u) => (
                  <tr key={u.id}>
                    <td className="px-5 py-3 font-medium text-[#0F172A]">{u.fullName}</td>
                    <td className="px-5 py-3 text-xs text-[#64748B]">{u.email}</td>
                    <td className="px-5 py-3 font-mono-num text-xs text-[#0F172A]">{u.role}</td>
                    <td className="px-5 py-3 text-right">
                      <select
                        value={u.role}
                        disabled={currentUser?.role !== 'superadmin'}
                        onChange={(e) => {
                          try {
                            updateUserRole(u.id, e.target.value as UserRole);
                          } catch (err) {
                            toast(err instanceof Error ? err.message : 'Erreur', 'error');
                          }
                        }}
                        className="px-2.5 py-1.5 text-xs border border-[#CBD5E1] rounded-lg bg-white disabled:opacity-50"
                      >
                        <option value="customer">customer</option>
                        <option value="admin">admin</option>
                        <option value="superadmin">superadmin</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
