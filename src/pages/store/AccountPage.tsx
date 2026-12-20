import React, { useState } from 'react';
import { Cpu, FileText, LogOut, Plus, Printer, ShoppingBag, Trash2 } from 'lucide-react';
import { useStore } from '../../hooks/useStore';
import {
  formatFcfa,
  formatShortDate,
  generateId,
  getEffectivePrice,
  ORDER_STATUS_LABELS,
  ORDER_STATUS_TONES,
  PAYMENT_STATUS_LABELS,
} from '../../lib/format';
import {
  COMPONENT_STEPS,
  evaluateBuildCompatibility,
  getComponentKeySummary,
} from '../../lib/pcCompatibility';
import {
  deleteSavedPcBuild,
  loadSavedPcBuilds,
  rehydratePcBuild,
  SavedPcBuild,
  savePendingBuildToLocalStorage,
} from '../../lib/savedPcBuilds';
import { ProductCard } from '../../components/store/ProductCard';
import { OrderReceiptModal } from '../../components/store/OrderReceiptModal';
import { OfficialQuoteModal } from '../../components/store/OfficialQuoteModal';
import { EmptyState } from '../../components/ui/Primitives';
import { Order } from '../../types';

export function AccountPage({
  initialTab = 'profile',
}: {
  initialTab?: 'profile' | 'addresses' | 'orders' | 'favorites' | 'builds';
}) {
  const { db, currentUser, navigate, logout, updateProfile, favorites, addMultipleToCart, setCartOpen, toast } = useStore();
  const [tab, setTab] = useState<'profile' | 'addresses' | 'orders' | 'favorites' | 'builds'>(initialTab);
  const [fullName, setFullName] = useState(currentUser?.fullName || '');
  const [phone, setPhone] = useState(currentUser?.phone || '');
  const [newLabel, setNewLabel] = useState('');
  const [newCommune, setNewCommune] = useState(db.deliveryZones[0]?.name || '');
  const [newQuartier, setNewQuartier] = useState('');
  const [newAddr, setNewAddr] = useState('');
  const [newLandmark, setNewLandmark] = useState('');
  const [receiptOrder, setReceiptOrder] = useState<Order | null>(null);
  const [savedBuilds, setSavedBuilds] = useState<SavedPcBuild[]>(() => loadSavedPcBuilds());
  const [quoteBuild, setQuoteBuild] = useState<SavedPcBuild | null>(null);

  if (!currentUser) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16">
        <EmptyState
          icon={<LogOut className="w-5 h-5" />}
          title="Connexion requise"
          description="Connectez-vous pour consulter vos commandes, votre profil et vos adresses."
          action={
            <button
              type="button"
              onClick={() => navigate({ page: 'login' })}
              className="px-5 py-2.5 rounded-lg bg-[#0F172A] text-white text-sm font-medium cursor-pointer"
            >
              Se connecter
            </button>
          }
        />
      </div>
    );
  }

  const myOrders = db.orders.filter(
    (o) => o.userId === currentUser.id || (o.customerEmail && o.customerEmail.toLowerCase() === currentUser.email.toLowerCase())
  );

  const favProducts = db.products.filter((p) => p.isPublished && favorites.includes(p.id));

  const saveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfile({ fullName, phone });
  };

  const addAddress = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLabel || !newQuartier || !newAddr) return;
    updateProfile({
      addresses: [
        ...currentUser.addresses,
        {
          id: generateId(),
          label: newLabel,
          commune: newCommune,
          quartier: newQuartier,
          detailedAddress: newAddr,
          landmark: newLandmark,
          isDefault: currentUser.addresses.length === 0,
        },
      ],
    });
    setNewLabel('');
    setNewQuartier('');
    setNewAddr('');
    setNewLandmark('');
  };

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
        <div>
          <h1 className="font-display text-3xl font-bold text-[#0F172A]">{currentUser.fullName}</h1>
          <p className="text-sm text-[#64748B] mt-1">
            {currentUser.email} · {currentUser.phone}
          </p>
        </div>
        <button
          type="button"
          onClick={logout}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#CBD5E1] text-sm font-medium text-[#0F172A] hover:bg-[#F8FAFC] cursor-pointer self-start"
        >
          <LogOut className="w-4 h-4" />
          Déconnexion
        </button>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-1 p-1 bg-[#F1F5F9] rounded-lg mb-8 w-fit">
        {([
          ['profile', 'Profil'],
          ['orders', `Commandes (${myOrders.length})`],
          ['builds', `Configurations PC (${savedBuilds.length})`],
          ['addresses', 'Adresses'],
          ['favorites', `Favoris (${favProducts.length})`],
        ] as const).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`px-4 py-2 rounded-md text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
              tab === key ? 'bg-white text-[#0F172A] shadow-sm' : 'text-[#475569] hover:text-[#0F172A]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'profile' && (
        <form onSubmit={saveProfile} className="max-w-lg bg-white border border-[#E2E8F0] rounded-[12px] p-6 space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#475569] mb-1.5">Nom complet</label>
            <input
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#475569] mb-1.5">Téléphone (+225)</label>
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm font-mono-num border border-[#CBD5E1] rounded-lg"
            />
          </div>
          <button
            type="submit"
            className="px-5 py-2.5 rounded-lg bg-[#1D4ED8] text-white text-sm font-medium cursor-pointer"
          >
            Enregistrer les modifications
          </button>
        </form>
      )}

      {tab === 'orders' && (
        <div className="space-y-4">
          {myOrders.length === 0 ? (
            <div className="bg-white border border-[#E2E8F0] rounded-[12px] p-8 text-sm text-[#475569]">
              Vous n’avez pas encore passé de commande.
            </div>
          ) : (
            myOrders.map((o) => (
              <div key={o.id} className="bg-white border border-[#E2E8F0] rounded-[12px] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-sm">
                    <span className="font-mono-num font-semibold text-[#0F172A]">{o.orderNumber}</span>
                    <span className="text-[#CBD5E1]">·</span>
                    <span className="text-[#64748B]">{formatShortDate(o.createdAt)}</span>
                  </div>
                  <div className="text-xs text-[#475569] mt-1">
                    {o.items.map((i) => `${i.quantity}× ${i.productName}`).join(', ')}
                  </div>
                  <div className="text-xs mt-1.5 flex flex-wrap gap-2">
                    <span className={`font-medium ${ORDER_STATUS_TONES[o.status]}`}>
                      {ORDER_STATUS_LABELS[o.status]}
                    </span>
                    <span className="text-[#CBD5E1]">·</span>
                    <span className="text-[#64748B]">{PAYMENT_STATUS_LABELS[o.paymentStatus]}</span>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
                  <span className="font-mono-num font-semibold text-[#0F172A] mr-1">
                    {formatFcfa(o.totalFcfa)}
                  </span>
                  <button
                    type="button"
                    onClick={() => setReceiptOrder(o)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#CBD5E1] text-xs font-medium text-[#0F172A] hover:bg-[#F8FAFC] cursor-pointer whitespace-nowrap"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    Reçu
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate({ page: 'track-order', orderNumber: o.orderNumber })}
                    className="px-3.5 py-2 rounded-lg border border-[#CBD5E1] text-xs font-medium text-[#0F172A] hover:bg-[#F8FAFC] cursor-pointer whitespace-nowrap"
                  >
                    Suivre
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'addresses' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-6 space-y-4">
            {currentUser.addresses.map((addr) => (
              <div key={addr.id} className="bg-white border border-[#E2E8F0] rounded-[12px] p-5 flex justify-between gap-4">
                <div className="text-sm">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-[#0F172A]">{addr.label}</span>
                    {addr.isDefault && (
                      <>
                        <span className="text-[#CBD5E1]" aria-hidden="true">·</span>
                        <span className="text-xs font-medium text-[#1D4ED8]">
                          Adresse par défaut
                        </span>
                      </>
                    )}
                  </div>
                  <div className="text-[#475569] mt-1">
                    {addr.commune} — {addr.quartier}
                  </div>
                  <div className="text-xs text-[#64748B] mt-0.5">{addr.detailedAddress}</div>
                  {addr.landmark && <div className="text-xs text-[#64748B]">Repère : {addr.landmark}</div>}
                  {!addr.isDefault && (
                    <button
                      type="button"
                      onClick={() =>
                        updateProfile({
                          addresses: currentUser.addresses.map((a) => ({
                            ...a,
                            isDefault: a.id === addr.id,
                          })),
                        })
                      }
                      className="mt-2.5 text-xs font-medium text-[#1D4ED8] hover:underline cursor-pointer"
                    >
                      Définir par défaut
                    </button>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const remaining = currentUser.addresses.filter((a) => a.id !== addr.id);
                    if (addr.isDefault && remaining.length > 0 && !remaining.some((a) => a.isDefault)) {
                      remaining[0] = { ...remaining[0], isDefault: true };
                    }
                    updateProfile({ addresses: remaining });
                  }}
                  className="text-[#64748B] hover:text-[#B91C1C] cursor-pointer self-start"
                  aria-label="Supprimer l’adresse"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>

          <form onSubmit={addAddress} className="lg:col-span-6 bg-white border border-[#E2E8F0] rounded-[12px] p-6 space-y-4">
            <h2 className="text-base font-semibold text-[#0F172A]">Ajouter une adresse</h2>
            <input
              required
              value={newLabel}
              onChange={(e) => setNewLabel(e.target.value)}
              placeholder="Libellé (ex. Domicile, Bureau)"
              className="w-full px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-lg"
            />
            <select
              value={newCommune}
              onChange={(e) => setNewCommune(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-lg bg-white"
            >
              {db.deliveryZones.map((z) => (
                <option key={z.id} value={z.name}>
                  {z.name}
                </option>
              ))}
            </select>
            <input
              required
              value={newQuartier}
              onChange={(e) => setNewQuartier(e.target.value)}
              placeholder="Quartier"
              className="w-full px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-lg"
            />
            <input
              required
              value={newAddr}
              onChange={(e) => setNewAddr(e.target.value)}
              placeholder="Adresse détaillée"
              className="w-full px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-lg"
            />
            <input
              value={newLandmark}
              onChange={(e) => setNewLandmark(e.target.value)}
              placeholder="Point de repère"
              className="w-full px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-lg"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#0F172A] text-white text-sm font-medium cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Ajouter l’adresse
            </button>
          </form>
        </div>
      )}

      {tab === 'favorites' && (
        favProducts.length === 0 ? (
          <div className="bg-white border border-[#E2E8F0] rounded-[12px] p-8 text-sm text-[#475569]">
            Aucun produit dans vos favoris pour le moment.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {favProducts.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )
      )}

      {tab === 'builds' && (
        savedBuilds.length === 0 ? (
          <div className="bg-white border border-[#E2E8F0] rounded-[12px] p-8 space-y-4">
            <p className="text-sm text-[#475569]">
              Vous n’avez pas encore sauvegardé de configuration PC sur mesure.
            </p>
            <button
              type="button"
              onClick={() => navigate({ page: 'pc-builder' })}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0F172A] hover:bg-[#1D4ED8] text-white text-xs font-medium cursor-pointer"
            >
              <Cpu className="w-4 h-4" />
              Ouvrir le configurateur
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {savedBuilds.map((bld) => {
              const selection = rehydratePcBuild(bld, db.products);
              const ids = Object.values(selection).map((p) => p.id);
              return (
                <div
                  key={bld.id}
                  className="bg-white border border-[#E2E8F0] rounded-[12px] p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-sm">
                      <span className="font-semibold text-[#0F172A]">{bld.name}</span>
                      <span className="text-[#CBD5E1]">·</span>
                      <span className="text-xs text-[#64748B] font-mono-num">
                        {formatShortDate(bld.createdAt)}
                      </span>
                    </div>
                    <div className="text-xs text-[#475569] mt-1 font-mono-num">
                      {bld.componentCount} composant(s) · {bld.estimatedWattage} W estimés ·{' '}
                      <span className={bld.hasErrors ? 'text-[#B91C1C] font-medium' : 'text-[#15803D] font-medium'}>
                        {bld.hasErrors ? 'Incompatibilité à vérifier' : 'Compatible'}
                      </span>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono-num font-semibold text-[#0F172A] mr-2">
                      {formatFcfa(bld.totalFcfa)}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        savePendingBuildToLocalStorage(bld.productIds);
                        navigate({ page: 'pc-builder' });
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#CBD5E1] hover:border-[#1D4ED8] text-xs font-medium text-[#0F172A] cursor-pointer whitespace-nowrap"
                    >
                      <Cpu className="w-3.5 h-3.5" />
                      Charger
                    </button>
                    <button
                      type="button"
                      onClick={() => setQuoteBuild(bld)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#CBD5E1] hover:border-[#1D4ED8] text-xs font-medium text-[#0F172A] cursor-pointer whitespace-nowrap"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      Devis PDF
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (ids.length === 0) return;
                        addMultipleToCart(ids);
                        setCartOpen(true);
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-medium cursor-pointer whitespace-nowrap"
                    >
                      <ShoppingBag className="w-3.5 h-3.5" />
                      Ajouter
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSavedBuilds(deleteSavedPcBuild(bld.id));
                        toast('Configuration supprimée.', 'info');
                      }}
                      aria-label="Supprimer la configuration"
                      className="p-2 text-[#64748B] hover:text-[#B91C1C] cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )
      )}

      <OrderReceiptModal
        order={receiptOrder}
        open={Boolean(receiptOrder)}
        onClose={() => setReceiptOrder(null)}
      />

      {quoteBuild && (() => {
        const selection = rehydratePcBuild(quoteBuild, db.products);
        const report = evaluateBuildCompatibility(selection);
        const psuWatts = selection.psu?.pcSpecs?.psuWatts;
        return (
          <OfficialQuoteModal
            open={Boolean(quoteBuild)}
            onClose={() => setQuoteBuild(null)}
            documentType="devis"
            defaultProjectLabel={quoteBuild.name}
            showAssemblyOption={true}
            items={COMPONENT_STEPS.filter((step) => Boolean(selection[step.type])).map((step) => {
              const p = selection[step.type]!;
              const unit = getEffectivePrice(p.priceFcfa, p.promoPriceFcfa);
              const summary = getComponentKeySummary(p).join(' · ');
              return {
                category: step.shortLabel,
                name: p.name,
                sku: p.sku,
                specsSummary: summary || undefined,
                quantity: 1,
                unitPriceFcfa: unit,
                totalPriceFcfa: unit,
              };
            })}
            technicalSummary={{
              estimatedWattage: report.estimatedWattage,
              recommendedPsuWatts: report.recommendedPsuWatts,
              psuWatts,
              isComplete: report.isComplete,
              hasErrors: report.hasErrors,
              issues: report.issues.map((i) => ({
                severity: i.severity,
                title: i.title,
                detail: i.detail,
              })),
            }}
          />
        );
      })()}
    </div>
  );
}
