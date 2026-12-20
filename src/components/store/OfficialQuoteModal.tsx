import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileText,
  Printer,
  SlidersHorizontal,
  XCircle,
} from 'lucide-react';
import { useStore } from '../../hooks/useStore';
import { formatFcfa, formatShortDate } from '../../lib/format';
import {
  computeValidityDate,
  computeVatBreakdown,
  downloadOfficialQuotePdf,
  generateQuoteNumber,
  OfficialQuoteData,
  QuoteLineItem,
  QuoteTechnicalSummary,
} from '../../lib/quotePdf';
import { Modal } from '../ui/Primitives';

const DEFAULT_VALID_DAYS = 15;
const WORKSHOP_ASSEMBLY_FEE_FCFA = 15000;

export function OfficialQuoteModal({
  open,
  onClose,
  items,
  documentType = 'devis',
  defaultQuoteNumber,
  defaultProjectLabel = 'Configuration PC sur mesure',
  technicalSummary,
  showAssemblyOption = true,
  initialDeliveryZoneId,
  initialNotes = '',
  statusLabel,
  paymentLabel,
  customerOverride,
  deliveryFeeOverride,
  deliveryLabelOverride,
}: {
  open: boolean;
  onClose: () => void;
  items: QuoteLineItem[];
  documentType?: 'devis' | 'proforma';
  defaultQuoteNumber?: string;
  defaultProjectLabel?: string;
  technicalSummary?: QuoteTechnicalSummary;
  showAssemblyOption?: boolean;
  initialDeliveryZoneId?: string;
  initialNotes?: string;
  statusLabel?: string;
  paymentLabel?: string;
  customerOverride?: {
    name: string;
    phone: string;
    email?: string;
    commune?: string;
    address?: string;
  };
  deliveryFeeOverride?: number;
  deliveryLabelOverride?: string;
}) {
  const { db, currentUser, toast } = useStore();
  const [quoteNumber] = useState(
    () => defaultQuoteNumber || generateQuoteNumber(documentType === 'proforma' ? 'PRO' : 'DEV')
  );
  const [issuedAt] = useState(() => new Date().toISOString());
  const [showCustomize, setShowCustomize] = useState(true);

  const [customerName, setCustomerName] = useState(
    customerOverride?.name || currentUser?.fullName || ''
  );
  const [company, setCompany] = useState('');
  const [customerPhone, setCustomerPhone] = useState(
    customerOverride?.phone || currentUser?.phone || ''
  );
  const [customerEmail, setCustomerEmail] = useState(
    customerOverride?.email || currentUser?.email || ''
  );
  const [zoneId, setZoneId] = useState(initialDeliveryZoneId || 'pickup');
  const [address, setAddress] = useState(customerOverride?.address || '');
  const [projectLabel, setProjectLabel] = useState(defaultProjectLabel);
  const [includeAssembly, setIncludeAssembly] = useState(showAssemblyOption);
  const [assemblyPaid, setAssemblyPaid] = useState(false);
  const [notes, setNotes] = useState(initialNotes);

  const activeZones = useMemo(
    () => db.deliveryZones.filter((z) => z.isActive),
    [db.deliveryZones]
  );

  const selectedZone = useMemo(
    () => activeZones.find((z) => z.id === zoneId),
    [activeZones, zoneId]
  );

  const subtotalFcfa = useMemo(
    () => items.reduce((sum, it) => sum + it.totalPriceFcfa, 0),
    [items]
  );

  const assemblyFeeFcfa =
    showAssemblyOption && includeAssembly && assemblyPaid ? WORKSHOP_ASSEMBLY_FEE_FCFA : 0;

  const hasFixedDelivery = typeof deliveryFeeOverride === 'number';
  const deliveryFeeFcfa = hasFixedDelivery
    ? deliveryFeeOverride
    : selectedZone
      ? selectedZone.feeFcfa
      : 0;
  const deliveryLabel = hasFixedDelivery
    ? deliveryLabelOverride || customerOverride?.commune || ''
    : selectedZone
      ? selectedZone.name
      : 'Retrait showroom';

  const totalFcfa = subtotalFcfa + assemblyFeeFcfa + deliveryFeeFcfa;
  const vat = computeVatBreakdown(totalFcfa);
  const validUntilIso = computeValidityDate(issuedAt, DEFAULT_VALID_DAYS);

  const quotePayload: OfficialQuoteData = {
    quoteNumber,
    documentType,
    issuedAt,
    validUntilDays: DEFAULT_VALID_DAYS,
    projectLabel: projectLabel.trim() || undefined,
    store: {
      name: db.settings.storeName,
      address: db.settings.address,
      phone: db.settings.phone,
      email: db.settings.email,
    },
    customer: {
      name: customerName.trim() || customerOverride?.name || 'Client particulier / Entreprise',
      company: company.trim() || undefined,
      phone: customerPhone.trim() || customerOverride?.phone || 'Non renseigné',
      email: customerEmail.trim() || undefined,
      commune: selectedZone?.name || customerOverride?.commune || 'Abidjan',
      address: address.trim() || undefined,
    },
    items,
    subtotalFcfa,
    assemblyFeeFcfa,
    includeAssemblyLine: showAssemblyOption && includeAssembly,
    deliveryLabel,
    deliveryFeeFcfa,
    totalFcfa,
    notes: notes.trim() || undefined,
    technicalSummary,
    paymentLabel: paymentLabel || 'Espèces à la livraison (COD)',
    statusLabel,
  };

  const handleDownloadPdf = () => {
    try {
      const filename = downloadOfficialQuotePdf(quotePayload);
      toast(`Devis PDF téléchargé : ${filename}`);
    } catch {
      toast('Impossible de générer le PDF pour le moment.', 'error');
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={
        documentType === 'proforma'
          ? `Facture pro forma officielle — ${quoteNumber}`
          : `Devis officiel PDF — ${quoteNumber}`
      }
      maxWidth="max-w-5xl"
    >
      <div className="space-y-5">
        {/* Top toolbar */}
        <div className="no-print flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#E2E8F0]">
          <button
            type="button"
            onClick={() => setShowCustomize((v) => !v)}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-[#CBD5E1] hover:border-[#0F172A] text-xs font-medium text-[#0F172A] cursor-pointer whitespace-nowrap"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            {showCustomize ? 'Masquer les options' : 'Personnaliser le devis'}
          </button>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#CBD5E1] hover:bg-[#F8FAFC] text-xs font-medium text-[#0F172A] cursor-pointer whitespace-nowrap"
            >
              <Printer className="w-3.5 h-3.5" />
              Imprimer
            </button>
            <button
              type="button"
              onClick={handleDownloadPdf}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-medium cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              Télécharger en PDF
            </button>
          </div>
        </div>

        {/* Customization panel */}
        {showCustomize && (
          <div className="no-print bg-[#F8FAFC] border border-[#E2E8F0] rounded-[12px] p-4 sm:p-5 space-y-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#0F172A]">
              <FileText className="w-3.5 h-3.5 text-[#1D4ED8]" />
              <span>Informations figurant sur le document officiel</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-medium text-[#475569] mb-1">
                  Nom complet
                </label>
                <input
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Ex. Kouamé Yao"
                  className="w-full px-3 py-2 text-xs bg-white border border-[#CBD5E1] rounded-lg"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-[#475569] mb-1">
                  Entreprise / Organisation (optionnel)
                </label>
                <input
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  placeholder="Ex. Cabinet Ivoire Archi"
                  className="w-full px-3 py-2 text-xs bg-white border border-[#CBD5E1] rounded-lg"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-[#475569] mb-1">
                  Téléphone (+225)
                </label>
                <input
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="+225 07 XX XX XX XX"
                  className="w-full px-3 py-2 text-xs font-mono-num bg-white border border-[#CBD5E1] rounded-lg"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-[#475569] mb-1">
                  E-mail (optionnel)
                </label>
                <input
                  type="email"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  placeholder="client@entreprise.ci"
                  className="w-full px-3 py-2 text-xs bg-white border border-[#CBD5E1] rounded-lg"
                />
              </div>
              {!hasFixedDelivery && (
                <div>
                  <label className="block text-[11px] font-medium text-[#475569] mb-1">
                    Livraison / Commune
                  </label>
                  <select
                    value={zoneId}
                    onChange={(e) => setZoneId(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-white border border-[#CBD5E1] rounded-lg"
                  >
                    <option value="pickup">Retrait showroom Marcory Zone 4 — 0 FCFA</option>
                    {activeZones.map((z) => (
                      <option key={z.id} value={z.id}>
                        {z.name} — {formatFcfa(z.feeFcfa)}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <div>
                <label className="block text-[11px] font-medium text-[#475569] mb-1">
                  Intitulé du projet
                </label>
                <input
                  value={projectLabel}
                  onChange={(e) => setProjectLabel(e.target.value)}
                  placeholder="Ex. Station montage vidéo 4K"
                  className="w-full px-3 py-2 text-xs bg-white border border-[#CBD5E1] rounded-lg"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-medium text-[#475569] mb-1">
                  Adresse / quartier (optionnel)
                </label>
                <input
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Ex. Cocody Riviera Golf, près du rond-point"
                  className="w-full px-3 py-2 text-xs bg-white border border-[#CBD5E1] rounded-lg"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-[#475569] mb-1">
                  Observations / référence bon de commande
                </label>
                <input
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Ex. Besoin de facture avec mention entreprise..."
                  className="w-full px-3 py-2 text-xs bg-white border border-[#CBD5E1] rounded-lg"
                />
              </div>
            </div>

            {showAssemblyOption && (
              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2 border-t border-[#E2E8F0] text-xs">
                <label className="inline-flex items-center gap-2 text-[#0F172A] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeAssembly}
                    onChange={(e) => setIncludeAssembly(e.target.checked)}
                    className="accent-[#1D4ED8]"
                  />
                  <span>Inclure la ligne Montage atelier, câblage & tests</span>
                </label>
                {includeAssembly && (
                  <div className="flex items-center gap-4 text-[#475569]">
                    <label className="inline-flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="radio"
                        name="assemblyPricing"
                        checked={!assemblyPaid}
                        onChange={() => setAssemblyPaid(false)}
                        className="accent-[#1D4ED8]"
                      />
                      <span>Offert (0 FCFA)</span>
                    </label>
                    <label className="inline-flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="radio"
                        name="assemblyPricing"
                        checked={assemblyPaid}
                        onChange={() => setAssemblyPaid(true)}
                        className="accent-[#1D4ED8]"
                      />
                      <span>Forfait atelier ({formatFcfa(WORKSHOP_ASSEMBLY_FEE_FCFA)})</span>
                    </label>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Official A4 Preview Document */}
        <article className="print-receipt bg-white border border-[#E2E8F0] rounded-[12px] overflow-hidden text-[#0F172A]">
          {/* Header band */}
          <div className="bg-[#0F172A] border-t-[3px] border-[#1D4ED8] text-white px-6 sm:px-8 py-6 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div>
              <div className="font-display text-2xl font-bold tracking-tight">
                {db.settings.storeName}
              </div>
              <div className="text-xs text-slate-300 mt-1 max-w-sm">
                {db.settings.address}
              </div>
              <div className="text-xs font-mono-num text-slate-300 mt-0.5">
                {db.settings.phone} · {db.settings.email}
              </div>
            </div>
            <div className="sm:text-right">
              <div className="font-display text-base font-bold tracking-wide">
                {documentType === 'proforma' ? 'FACTURE PRO FORMA' : 'DEVIS OFFICIEL'}
              </div>
              <div className="font-mono-num text-sm text-slate-200 mt-0.5">
                N° {quoteNumber}
              </div>
              <div className="text-[11px] font-mono-num text-slate-300 mt-1">
                Émis le {formatShortDate(issuedAt)} · Valable jusqu’au{' '}
                {formatShortDate(validUntilIso)}
              </div>
            </div>
          </div>

          <div className="p-6 sm:p-8 space-y-6">
            {/* Two-column Sender / Recipient */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg p-4 space-y-1">
                <div className="font-semibold text-[#1D4ED8]">Émetteur & conditions</div>
                <div className="font-semibold text-[#0F172A] text-sm">
                  {db.settings.storeName}
                </div>
                <div className="text-[#475569]">Matériel informatique & PC sur mesure</div>
                <div className="text-[#475569]">
                  Paiement : {quotePayload.paymentLabel}
                </div>
                <div className="text-[#64748B] font-mono-num">
                  Devise : FCFA · Validité : {DEFAULT_VALID_DAYS} jours
                </div>
              </div>
              <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg p-4 space-y-1">
                <div className="font-semibold text-[#1D4ED8]">Destinataire / Client</div>
                <div className="font-semibold text-[#0F172A] text-sm">
                  {quotePayload.customer.company
                    ? `${quotePayload.customer.company} (${quotePayload.customer.name})`
                    : quotePayload.customer.name}
                </div>
                <div className="text-[#475569] font-mono-num">
                  {quotePayload.customer.phone}
                  {quotePayload.customer.email ? ` · ${quotePayload.customer.email}` : ''}
                </div>
                <div className="text-[#475569]">
                  {[quotePayload.customer.commune, quotePayload.customer.address]
                    .filter(Boolean)
                    .join(' — ')}
                </div>
                {quotePayload.projectLabel && (
                  <div className="text-[#64748B]">Projet : {quotePayload.projectLabel}</div>
                )}
                {statusLabel && (
                  <div className="text-[#64748B]">Statut : {statusLabel}</div>
                )}
              </div>
            </div>

            {/* Line items table */}
            <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="bg-[#0F172A] text-white">
                    <th className="text-left font-semibold px-3.5 py-2.5">
                      Désignation & spécifications
                    </th>
                    <th className="text-left font-semibold px-3 py-2.5 whitespace-nowrap">
                      Réf. / SKU
                    </th>
                    <th className="text-right font-semibold px-3 py-2.5 whitespace-nowrap">
                      Qté
                    </th>
                    <th className="text-right font-semibold px-3 py-2.5 whitespace-nowrap">
                      PU TTC
                    </th>
                    <th className="text-right font-semibold px-3.5 py-2.5 whitespace-nowrap">
                      Total TTC
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {items.map((item, idx) => (
                    <tr
                      key={`${item.sku}-${idx}`}
                      className={idx % 2 === 1 ? 'bg-[#F8FAFC]' : 'bg-white'}
                    >
                      <td className="px-3.5 py-2.5">
                        <div className="font-semibold text-[#0F172A]">{item.name}</div>
                        {(item.category || item.specsSummary) && (
                          <div className="text-[11px] text-[#64748B] mt-0.5">
                            {[item.category, item.specsSummary].filter(Boolean).join(' · ')}
                          </div>
                        )}
                      </td>
                      <td className="px-3 py-2.5 font-mono-num text-[11px] text-[#64748B] whitespace-nowrap">
                        {item.sku}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono-num text-[#0F172A]">
                        {item.quantity}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono-num text-[#475569] whitespace-nowrap">
                        {formatFcfa(item.unitPriceFcfa)}
                      </td>
                      <td className="px-3.5 py-2.5 text-right font-mono-num font-semibold text-[#0F172A] whitespace-nowrap">
                        {formatFcfa(item.totalPriceFcfa)}
                      </td>
                    </tr>
                  ))}
                  {quotePayload.includeAssemblyLine && (
                    <tr className="bg-white">
                      <td className="px-3.5 py-2.5">
                        <div className="font-semibold text-[#0F172A]">
                          Montage atelier, câblage soigné, mise à jour BIOS & tests
                        </div>
                        <div className="text-[11px] text-[#64748B] mt-0.5">
                          Service atelier · Marcory Zone 4
                        </div>
                      </td>
                      <td className="px-3 py-2.5 font-mono-num text-[11px] text-[#64748B] whitespace-nowrap">
                        SVC-ASSM-PC
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono-num text-[#0F172A]">1</td>
                      <td className="px-3 py-2.5 text-right font-mono-num text-[#475569] whitespace-nowrap">
                        {formatFcfa(assemblyFeeFcfa)}
                      </td>
                      <td className="px-3.5 py-2.5 text-right font-mono-num font-semibold text-[#0F172A] whitespace-nowrap">
                        {assemblyFeeFcfa > 0 ? formatFcfa(assemblyFeeFcfa) : 'Inclus (Offert)'}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Technical summary & Totals */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              <div className="lg:col-span-7 space-y-3 text-xs">
                {technicalSummary && (
                  <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg p-4 space-y-2">
                    <div
                      className={`inline-flex items-center gap-1.5 font-semibold ${
                        technicalSummary.hasErrors
                          ? 'text-[#B91C1C]'
                          : technicalSummary.issues.length > 0
                            ? 'text-[#B45309]'
                            : 'text-[#15803D]'
                      }`}
                    >
                      {technicalSummary.hasErrors ? (
                        <XCircle className="w-4 h-4 shrink-0" />
                      ) : technicalSummary.issues.length > 0 ? (
                        <AlertTriangle className="w-4 h-4 shrink-0" />
                      ) : (
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                      )}
                      <span>
                        {technicalSummary.hasErrors
                          ? 'Incompatibilité détectée — vérification requise'
                          : technicalSummary.issues.length > 0
                            ? 'Compatibilité validée avec remarques'
                            : 'Compatibilité matérielle vérifiée'}
                      </span>
                    </div>
                    <div className="text-[#475569] font-mono-num">
                      Consommation estimée : {technicalSummary.estimatedWattage} W · PSU recommandée :{' '}
                      {technicalSummary.recommendedPsuWatts || '—'} W
                      {technicalSummary.psuWatts ? ` · Choisie : ${technicalSummary.psuWatts} W` : ''}
                    </div>
                    {technicalSummary.issues.length > 0 && (
                      <ul className="space-y-1 text-[#475569] pt-1">
                        {technicalSummary.issues.slice(0, 3).map((issue, idx) => (
                          <li key={idx}>
                            {issue.title} : {issue.detail}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}

                {quotePayload.notes && (
                  <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg p-4 space-y-1">
                    <div className="font-semibold text-[#0F172A]">
                      Observations / Instructions
                    </div>
                    <p className="text-[#475569] leading-relaxed">{quotePayload.notes}</p>
                  </div>
                )}
              </div>

              <div className="lg:col-span-5 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg overflow-hidden text-xs">
                <div className="p-4 space-y-2">
                  <div className="flex justify-between text-[#475569]">
                    <span>Sous-total matériel TTC</span>
                    <span className="font-mono-num font-medium text-[#0F172A]">
                      {formatFcfa(subtotalFcfa)}
                    </span>
                  </div>
                  {quotePayload.includeAssemblyLine && assemblyFeeFcfa > 0 && (
                    <div className="flex justify-between text-[#475569]">
                      <span>Forfait montage & tests</span>
                      <span className="font-mono-num font-medium text-[#0F172A]">
                        {formatFcfa(assemblyFeeFcfa)}
                      </span>
                    </div>
                  )}
                  {deliveryFeeFcfa > 0 && (
                    <div className="flex justify-between text-[#475569]">
                      <span>Livraison ({deliveryLabel})</span>
                      <span className="font-mono-num font-medium text-[#0F172A]">
                        {formatFcfa(deliveryFeeFcfa)}
                      </span>
                    </div>
                  )}
                  <div className="pt-2 border-t border-[#E2E8F0] space-y-1 text-[11px] text-[#64748B]">
                    <div className="flex justify-between">
                      <span>Dont total HT (indicatif)</span>
                      <span className="font-mono-num">{formatFcfa(vat.ht)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Dont TVA 18% (incluse)</span>
                      <span className="font-mono-num">{formatFcfa(vat.tva)}</span>
                    </div>
                  </div>
                </div>
                <div className="bg-[#0F172A] text-white px-4 py-3 flex items-baseline justify-between">
                  <span className="font-semibold tracking-wide">TOTAL NET TTC</span>
                  <span className="font-mono-num text-lg font-bold">
                    {formatFcfa(totalFcfa)}
                  </span>
                </div>
              </div>
            </div>

            {/* Commercial terms */}
            <div className="pt-4 border-t border-[#E2E8F0] text-[11px] text-[#64748B] space-y-1">
              <div className="font-semibold text-[#0F172A] text-xs mb-1">
                Conditions commerciales & garanties
              </div>
              <p>
                1. Validité : ce devis est valable {DEFAULT_VALID_DAYS} jours à compter de sa date d’émission, sous réserve de disponibilité des stocks à Abidjan.
              </p>
              <p>
                2. Paiement : règlement exclusivement en espèces à la livraison (Cash on Delivery) après vérification visuelle du matériel.
              </p>
              <p>
                3. Garantie : matériel neuf garanti constructeur avec assistance locale au showroom {db.settings.storeName} ({db.settings.address}).
              </p>
              <p>
                4. Montage & livraison : assemblage sur demande sous 24 à 48 h ouvrées ; livraison Abidjan sous 24 h et expédition vers l’intérieur du pays.
              </p>
            </div>

            {/* Signatures */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="border border-[#E2E8F0] rounded-lg p-4 h-24 flex flex-col justify-between">
                <div>
                  <div className="font-semibold text-[#0F172A]">Bon pour accord — Le client</div>
                  <div className="text-[11px] text-[#64748B]">
                    Nom, date, signature & cachet (entreprise)
                  </div>
                </div>
              </div>
              <div className="border border-[#E2E8F0] rounded-lg p-4 h-24 flex flex-col justify-between">
                <div>
                  <div className="font-semibold text-[#0F172A]">Pour {db.settings.storeName}</div>
                  <div className="text-[11px] text-[#64748B]">Service Commercial — Abidjan</div>
                </div>
                <div className="text-[11px] font-mono-num text-[#64748B]">
                  Édité le {formatShortDate(issuedAt)}
                </div>
              </div>
            </div>
          </div>
        </article>
      </div>
    </Modal>
  );
}
