import { useEffect, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  AlertTriangle,
  Banknote,
  CheckCircle2,
  MapPin,
  ShieldCheck,
  ShoppingBag,
  XCircle,
} from 'lucide-react';
import { useStore } from '../../hooks/useStore';
import { checkoutSchema, CheckoutFormValues } from '../../lib/validations';
import { formatFcfa, getEffectivePrice } from '../../lib/format';
import {
  evaluateBuildCompatibility,
  inferComponentType,
  PcBuildSelection,
} from '../../lib/pcCompatibility';
import { EmptyState, SafeImage } from '../../components/ui/Primitives';

export function CheckoutPage() {
  const { db, cart, cartSubtotal, currentUser, placeOrder, navigate, toast } = useStore();
  const activeZones = db.deliveryZones.filter((z) => z.isActive);
  const defaultAddr = currentUser?.addresses.find((a) => a.isDefault) || currentUser?.addresses[0];

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<CheckoutFormValues>({
    resolver: zodResolver(checkoutSchema),
    defaultValues: {
      customerName: currentUser?.fullName || '',
      customerPhone: currentUser?.phone || '+225 ',
      customerEmail: currentUser?.email || '',
      deliveryZoneId: activeZones[0]?.id || '',
      quartier: defaultAddr?.quartier || '',
      detailedAddress: defaultAddr?.detailedAddress || '',
      landmark: defaultAddr?.landmark || '',
      deliveryInstructions: '',
    },
  });

  useEffect(() => {
    if (defaultAddr) {
      const matchedZone = activeZones.find((z) => z.name === defaultAddr.commune);
      if (matchedZone) setValue('deliveryZoneId', matchedZone.id);
    }
  }, [defaultAddr, activeZones, setValue]);

  const selectedZoneId = watch('deliveryZoneId');
  const selectedZone = activeZones.find((z) => z.id === selectedZoneId);
  const deliveryFee = selectedZone?.feeFcfa ?? 0;
  const totalFcfa = cartSubtotal + deliveryFee;

  const cartLines = cart
    .map((line) => {
      const product = db.products.find((p) => p.id === line.productId);
      return product ? { ...line, product } : null;
    })
    .filter((x): x is { productId: string; quantity: number; product: NonNullable<typeof x>['product'] } => x !== null);

  const pcCompatReport = useMemo(() => {
    const selection: PcBuildSelection = {};
    let count = 0;
    for (const line of cartLines) {
      const type = inferComponentType(line.product);
      if (type && !selection[type]) {
        selection[type] = line.product;
        count += 1;
      }
    }
    if (count < 2) return null;
    return evaluateBuildCompatibility(selection);
  }, [cartLines]);

  const applySavedAddress = (addrId: string) => {
    const addr = currentUser?.addresses.find((a) => a.id === addrId);
    if (!addr) return;
    const matchedZone = activeZones.find((z) => z.name === addr.commune);
    if (matchedZone) setValue('deliveryZoneId', matchedZone.id);
    setValue('quartier', addr.quartier);
    setValue('detailedAddress', addr.detailedAddress);
    setValue('landmark', addr.landmark);
  };

  if (cartLines.length === 0) {
    return (
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <EmptyState
          icon={<ShoppingBag className="w-5 h-5" />}
          title="Aucun article à commander"
          description="Ajoutez d’abord des articles à votre panier avant de valider une commande."
          action={
            <button
              type="button"
              onClick={() => navigate({ page: 'catalog' })}
              className="px-5 py-2.5 rounded-lg bg-[#0F172A] text-white text-sm font-medium cursor-pointer"
            >
              Retour au catalogue
            </button>
          }
        />
      </div>
    );
  }

  const onSubmit = (values: CheckoutFormValues) => {
    try {
      const order = placeOrder({
        customerName: values.customerName,
        customerPhone: values.customerPhone,
        customerEmail: values.customerEmail || '',
        deliveryZoneId: values.deliveryZoneId,
        quartier: values.quartier,
        detailedAddress: values.detailedAddress,
        landmark: values.landmark,
        deliveryInstructions: values.deliveryInstructions || '',
      });
      navigate({ page: 'order-confirm', orderNumber: order.orderNumber });
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Erreur lors de la commande.', 'error');
    }
  };

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="mb-8">
        <h1 className="font-display text-3xl font-bold text-[#0F172A]">Validation de commande</h1>
        <p className="text-sm text-[#475569] mt-1">
          Aucun compte obligatoire. Aucun paiement en ligne requis : vous réglez en espèces à la livraison.
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Form column */}
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-white border border-[#E2E8F0] rounded-[12px] p-6 space-y-5">
            <h2 className="text-base font-semibold text-[#0F172A]">1. Coordonnées client</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#475569] mb-1.5" htmlFor="customerName">
                  Nom complet *
                </label>
                <input
                  id="customerName"
                  {...register('customerName')}
                  placeholder="Ex. Kouamé Laurent"
                  className="w-full px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-lg focus:border-[#1D4ED8] focus:outline-none"
                />
                {errors.customerName && (
                  <p className="text-xs text-[#B91C1C] mt-1">{errors.customerName.message}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-[#475569] mb-1.5" htmlFor="customerPhone">
                  Téléphone (+225) *
                </label>
                <input
                  id="customerPhone"
                  {...register('customerPhone')}
                  placeholder="+225 07 00 00 00 00"
                  className="w-full px-3.5 py-2.5 text-sm font-mono-num border border-[#CBD5E1] rounded-lg focus:border-[#1D4ED8] focus:outline-none"
                />
                {errors.customerPhone && (
                  <p className="text-xs text-[#B91C1C] mt-1">{errors.customerPhone.message}</p>
                )}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#475569] mb-1.5" htmlFor="customerEmail">
                Adresse e-mail (facultative)
              </label>
              <input
                id="customerEmail"
                type="email"
                {...register('customerEmail')}
                placeholder="vous@exemple.ci"
                className="w-full px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-lg focus:border-[#1D4ED8] focus:outline-none"
              />
              {errors.customerEmail && (
                <p className="text-xs text-[#B91C1C] mt-1">{errors.customerEmail.message}</p>
              )}
            </div>
          </div>

          <div className="bg-white border border-[#E2E8F0] rounded-[12px] p-6 space-y-5">
            <h2 className="text-base font-semibold text-[#0F172A]">2. Adresse de livraison (Côte d’Ivoire)</h2>

            {currentUser && currentUser.addresses.length > 0 && (
              <div className="space-y-2 pb-3 border-b border-[#E2E8F0]">
                <div className="text-xs font-medium text-[#475569]">
                  Choisir une adresse enregistrée
                </div>
                <div className="flex flex-wrap gap-2">
                  {currentUser.addresses.map((addr) => (
                    <button
                      key={addr.id}
                      type="button"
                      onClick={() => applySavedAddress(addr.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#CBD5E1] hover:border-[#1D4ED8] hover:text-[#1D4ED8] text-xs font-medium text-[#0F172A] bg-[#F8FAFC] cursor-pointer whitespace-nowrap"
                    >
                      <MapPin className="w-3.5 h-3.5 text-[#1D4ED8]" />
                      <span>{addr.label}</span>
                      <span className="text-[#64748B]">· {addr.commune}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-[#475569] mb-1.5" htmlFor="deliveryZoneId">
                Commune / Zone de livraison *
              </label>
              <select
                id="deliveryZoneId"
                {...register('deliveryZoneId')}
                className="w-full px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-lg bg-white focus:border-[#1D4ED8] focus:outline-none"
              >
                {activeZones.map((z) => (
                  <option key={z.id} value={z.id}>
                    {z.name} — {formatFcfa(z.feeFcfa)} ({z.estimatedDelay})
                  </option>
                ))}
              </select>
              {errors.deliveryZoneId && (
                <p className="text-xs text-[#B91C1C] mt-1">{errors.deliveryZoneId.message}</p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#475569] mb-1.5" htmlFor="quartier">
                  Quartier *
                </label>
                <input
                  id="quartier"
                  {...register('quartier')}
                  placeholder="Ex. Riviera Palmeraie, Biétry..."
                  className="w-full px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-lg focus:border-[#1D4ED8] focus:outline-none"
                />
                {errors.quartier && (
                  <p className="text-xs text-[#B91C1C] mt-1">{errors.quartier.message}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-[#475569] mb-1.5" htmlFor="landmark">
                  Point de repère *
                </label>
                <input
                  id="landmark"
                  {...register('landmark')}
                  placeholder="Ex. Près de la pharmacie, carrefour..."
                  className="w-full px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-lg focus:border-[#1D4ED8] focus:outline-none"
                />
                {errors.landmark && (
                  <p className="text-xs text-[#B91C1C] mt-1">{errors.landmark.message}</p>
                )}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#475569] mb-1.5" htmlFor="detailedAddress">
                Adresse détaillée *
              </label>
              <input
                id="detailedAddress"
                {...register('detailedAddress')}
                placeholder="Rue, immeuble, étage, porte ou numéro de villa"
                className="w-full px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-lg focus:border-[#1D4ED8] focus:outline-none"
              />
              {errors.detailedAddress && (
                <p className="text-xs text-[#B91C1C] mt-1">{errors.detailedAddress.message}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-[#475569] mb-1.5" htmlFor="deliveryInstructions">
                Instructions pour le livreur (facultatif)
              </label>
              <textarea
                id="deliveryInstructions"
                rows={2}
                {...register('deliveryInstructions')}
                placeholder="Créneau souhaité, besoin de monnaie, personne à contacter..."
                className="w-full px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-lg focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>
          </div>

          <div className="bg-white border border-[#E2E8F0] rounded-[12px] p-6 space-y-3">
            <div className="flex items-center gap-2.5">
              <Banknote className="w-5 h-5 text-[#1D4ED8]" />
              <h2 className="text-base font-semibold text-[#0F172A]">
                3. Mode de paiement : Espèces à la livraison
              </h2>
            </div>
            <p className="text-sm text-[#475569] leading-relaxed">
              Aucun paiement en ligne n’est demandé sur cette plateforme. Vous réglez la totalité de la commande en espèces (FCFA) directement au livreur lors de la réception et après vérification de votre colis.
            </p>
          </div>
        </div>

        {/* Summary column */}
        <aside className="lg:col-span-5 lg:sticky lg:top-24 bg-white border border-[#E2E8F0] rounded-[12px] p-6 space-y-5">
          <h2 className="text-base font-semibold text-[#0F172A]">Récapitulatif de la commande</h2>

          {pcCompatReport && (
            <div
              className={`rounded-lg p-3.5 text-xs space-y-1.5 border ${
                pcCompatReport.hasErrors
                  ? 'bg-[#FEF2F2] border-[#FECACA] text-[#991B1B]'
                  : pcCompatReport.issues.length > 0
                    ? 'bg-[#FFFBEB] border-[#FDE68A] text-[#92400E]'
                    : 'bg-[#F0FDF4] border-[#BBF7D0] text-[#166534]'
              }`}
            >
              <div className="flex items-center gap-2 font-semibold">
                {pcCompatReport.hasErrors ? (
                  <>
                    <XCircle className="w-4 h-4 shrink-0" />
                    <span>Incompatibilité détectée dans le panier</span>
                  </>
                ) : pcCompatReport.issues.length > 0 ? (
                  <>
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>Remarque de compatibilité PC</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>Composants PC compatibles ({pcCompatReport.estimatedWattage} W estimés)</span>
                  </>
                )}
              </div>
              {pcCompatReport.issues.slice(0, 2).map((issue) => (
                <p key={issue.id} className="leading-snug">
                  {issue.title} : {issue.detail}
                </p>
              ))}
            </div>
          )}

          <div className="divide-y divide-[#E2E8F0]">
            {cartLines.map(({ product, quantity }) => {
              const unit = getEffectivePrice(product.priceFcfa, product.promoPriceFcfa);
              return (
                <div key={product.id} className="py-3 flex gap-3.5">
                  <div className="w-16 h-14 bg-[#F1F5F9] rounded-md overflow-hidden shrink-0">
                    <SafeImage
                      src={product.images[0] || ''}
                      alt={product.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-[#0F172A] truncate">{product.name}</p>
                    <p className="text-xs text-[#64748B] font-mono-num">
                      {quantity} × {formatFcfa(unit)}
                    </p>
                  </div>
                  <div className="text-sm font-mono-num font-medium text-[#0F172A] shrink-0">
                    {formatFcfa(unit * quantity)}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="space-y-2 pt-3 border-t border-[#E2E8F0] text-sm">
            <div className="flex justify-between text-[#475569]">
              <span>Sous-total articles</span>
              <span className="font-mono-num text-[#0F172A]">{formatFcfa(cartSubtotal)}</span>
            </div>
            <div className="flex justify-between text-[#475569]">
              <span>Frais de livraison ({selectedZone?.region || 'Abidjan'})</span>
              <span className="font-mono-num text-[#0F172A]">{formatFcfa(deliveryFee)}</span>
            </div>
          </div>

          <div className="pt-4 border-t border-[#E2E8F0] flex items-baseline justify-between">
            <span className="text-base font-semibold text-[#0F172A]">Total à payer à la livraison</span>
            <span className="text-xl font-mono-num font-bold text-[#0F172A]">
              {formatFcfa(totalFcfa)}
            </span>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-3.5 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-sm font-semibold transition-colors cursor-pointer"
          >
            Confirmer la commande (paiement à la livraison)
          </button>

          <div className="flex items-start gap-2 text-xs text-[#64748B]">
            <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-[#15803D]" />
            <span>
              Les prix et la disponibilité en stock sont revérifiés automatiquement lors de l’enregistrement de votre commande.
            </span>
          </div>
        </aside>
      </form>
    </div>
  );
}
