import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ChevronDown, Cpu } from 'lucide-react';
import { useStore } from '../../hooks/useStore';
import { formatFcfa } from '../../lib/format';
import { contactSchema, ContactFormValues } from '../../lib/validations';

export function AboutPage() {
  const { db } = useStore();
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-14 space-y-6">
      <h1 className="font-display text-3xl font-bold text-[#0F172A]">À propos de {db.settings.storeName}</h1>
      <p className="text-[15px] text-[#475569] leading-relaxed">{db.settings.aboutText}</p>
      <div className="bg-white border border-[#E2E8F0] rounded-[12px] p-6 grid grid-cols-1 sm:grid-cols-3 gap-6 text-sm">
        <div>
          <div className="text-xs text-[#64748B] mb-1">Showroom</div>
          <div className="font-medium text-[#0F172A]">{db.settings.address}</div>
        </div>
        <div>
          <div className="text-xs text-[#64748B] mb-1">Téléphone</div>
          <div className="font-mono-num font-medium text-[#0F172A]">{db.settings.phone}</div>
        </div>
        <div>
          <div className="text-xs text-[#64748B] mb-1">E-mail</div>
          <div className="font-medium text-[#0F172A]">{db.settings.email}</div>
        </div>
      </div>
    </div>
  );
}

export function ContactPage() {
  const { db, toast, submitContactMessage, navigate } = useStore();
  const [sent, setSent] = useState(false);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ContactFormValues>({ resolver: zodResolver(contactSchema) });

  const onSubmit = (values: ContactFormValues) => {
    submitContactMessage(values);
    setSent(true);
    reset();
    toast('Message transmis à notre équipe.');
  };

  return (
    <div className="max-w-[1100px] mx-auto px-4 sm:px-6 py-14 grid grid-cols-1 lg:grid-cols-12 gap-10">
      <div className="lg:col-span-5 space-y-5">
        <h1 className="font-display text-3xl font-bold text-[#0F172A]">Contact</h1>
        <p className="text-sm text-[#475569] leading-relaxed">
          Besoin d’un conseil matériel, d’un devis entreprise ou d’une information sur une livraison en Côte d’Ivoire ?
        </p>
        <div className="space-y-3 text-sm pt-2">
          <div>
            <div className="text-xs text-[#64748B]">Adresse</div>
            <div className="text-[#0F172A]">{db.settings.address}</div>
          </div>
          <div>
            <div className="text-xs text-[#64748B]">Téléphone</div>
            <div className="font-mono-num text-[#0F172A]">{db.settings.phone}</div>
          </div>
          <div>
            <div className="text-xs text-[#64748B]">E-mail</div>
            <div className="text-[#0F172A]">{db.settings.email}</div>
          </div>
        </div>
        <div className="pt-2">
          <button
            type="button"
            onClick={() => navigate({ page: 'pc-builder' })}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#CBD5E1] hover:border-[#1D4ED8] hover:text-[#1D4ED8] text-xs font-medium text-[#0F172A] bg-white cursor-pointer whitespace-nowrap"
          >
            <Cpu className="w-4 h-4" />
            Créer un devis PC sur mesure PDF
          </button>
        </div>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="lg:col-span-7 bg-white border border-[#E2E8F0] rounded-[12px] p-6 sm:p-8 space-y-4">
        {sent && (
          <div className="text-sm text-[#15803D] pb-2">
            Merci, votre message a bien été enregistré. Un conseiller vous recontactera rapidement.
          </div>
        )}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#475569] mb-1.5">Nom complet</label>
            <input {...register('fullName')} className="w-full px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-lg" />
            {errors.fullName && <p className="text-xs text-[#B91C1C] mt-1">{errors.fullName.message}</p>}
          </div>
          <div>
            <label className="block text-xs font-medium text-[#475569] mb-1.5">Téléphone (+225)</label>
            <input {...register('phone')} className="w-full px-3.5 py-2.5 text-sm font-mono-num border border-[#CBD5E1] rounded-lg" />
            {errors.phone && <p className="text-xs text-[#B91C1C] mt-1">{errors.phone.message}</p>}
          </div>
        </div>
        <div>
          <label className="block text-xs font-medium text-[#475569] mb-1.5">Adresse e-mail</label>
          <input type="email" {...register('email')} className="w-full px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-lg" />
          {errors.email && <p className="text-xs text-[#B91C1C] mt-1">{errors.email.message}</p>}
        </div>
        <div>
          <label className="block text-xs font-medium text-[#475569] mb-1.5">Objet</label>
          <input {...register('subject')} className="w-full px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-lg" />
          {errors.subject && <p className="text-xs text-[#B91C1C] mt-1">{errors.subject.message}</p>}
        </div>
        <div>
          <label className="block text-xs font-medium text-[#475569] mb-1.5">Message</label>
          <textarea rows={4} {...register('message')} className="w-full px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-lg" />
          {errors.message && <p className="text-xs text-[#B91C1C] mt-1">{errors.message.message}</p>}
        </div>
        <button
          type="submit"
          className="px-6 py-2.5 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-sm font-medium cursor-pointer"
        >
          Envoyer le message
        </button>
      </form>
    </div>
  );
}

const FAQ_ITEMS = [
  {
    q: 'Acceptez-vous les paiements par carte bancaire ou mobile money ?',
    a: 'Non. Pour le moment, le seul moyen de paiement autorisé est le paiement en espèces à la livraison (Cash on Delivery) en francs CFA (FCFA).',
  },
  {
    q: 'Quels sont les délais de livraison à Abidjan et en régions ?',
    a: 'Comptez 24 h ouvrées à Abidjan (Plateau, Marcory, Cocody, Treichville, Yopougon) et 48 h à 72 h pour Yamoussoukro, Bouaké, San-Pédro, Korhogo et Daloa.',
  },
  {
    q: 'Puis-je commander sans créer de compte client ?',
    a: 'Oui. Le tunnel de commande fonctionne directement sans inscription obligatoire. Vous recevez un numéro de commande unique pour suivre son avancement.',
  },
  {
    q: 'Puis-je vérifier le matériel avant de régler le livreur ?',
    a: 'Oui. Vous vérifiez la référence et l’état général de votre colis devant le livreur avant d’effectuer le règlement en espèces.',
  },
  {
    q: 'Les produits sont-ils garantis ?',
    a: 'Oui, chaque produit vendu est neuf et couvert par une garantie locale de 12 à 24 mois précisée dans sa fiche technique.',
  },
  {
    q: 'Comment obtenir un devis officiel PDF pour un ordinateur sur mesure ?',
    a: 'Utilisez le configurateur de PC sur mesure pour sélectionner vos composants avec vérification automatique de compatibilité (socket, DDR4/DDR5, alimentation et boîtier), puis cliquez sur « Devis officiel PDF / Imprimer » pour télécharger un devis A4 prêt pour votre entreprise.',
  },
  {
    q: 'Proposez-vous le montage des configurations personnalisées ?',
    a: 'Oui. L’assemblage, le câblage soigné, la mise à jour du BIOS et les tests thermiques peuvent être ajoutés sur votre devis et réalisés dans notre atelier à Marcory Zone 4 sous 24 à 48 h ouvrées.',
  },
];

export function FaqPage() {
  const { db } = useStore();
  const [openIdx, setOpenIdx] = useState<number | null>(0);
  const activeZones = db.deliveryZones.filter((z) => z.isActive);

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-14 space-y-10">
      <div className="space-y-6">
        <h1 className="font-display text-3xl font-bold text-[#0F172A]">Questions fréquentes</h1>
        <div className="bg-white border border-[#E2E8F0] rounded-[12px] divide-y divide-[#E2E8F0]">
          {FAQ_ITEMS.map((item, idx) => (
            <div key={item.q}>
              <button
                type="button"
                onClick={() => setOpenIdx(openIdx === idx ? null : idx)}
                className="w-full px-6 py-4 flex items-center justify-between gap-4 text-left text-sm font-semibold text-[#0F172A] cursor-pointer"
              >
                <span>{item.q}</span>
                <ChevronDown
                  className={`w-4 h-4 text-[#64748B] shrink-0 transition-transform ${
                    openIdx === idx ? 'rotate-180' : ''
                  }`}
                />
              </button>
              {openIdx === idx && (
                <div className="px-6 pb-5 text-sm text-[#475569] leading-relaxed">{item.a}</div>
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="space-y-4">
        <div>
          <h2 className="font-display text-xl font-bold text-[#0F172A]">
            Tarifs et délais de livraison en Côte d’Ivoire
          </h2>
          <p className="text-sm text-[#475569] mt-1">
            Frais fixes par zone, réglables en espèces à la réception de votre commande.
          </p>
        </div>
        <div className="bg-white border border-[#E2E8F0] rounded-[12px] overflow-x-auto">
          <table className="w-full text-sm text-left min-w-[480px]">
            <thead className="bg-[#F8FAFC] text-xs font-semibold text-[#475569] border-b border-[#E2E8F0]">
              <tr>
                <th className="px-5 py-3">Commune / Ville</th>
                <th className="px-5 py-3">Zone</th>
                <th className="px-5 py-3">Délai indicatif</th>
                <th className="px-5 py-3 text-right">Tarif (FCFA)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {activeZones.map((z) => (
                <tr key={z.id}>
                  <td className="px-5 py-3 font-medium text-[#0F172A]">{z.name}</td>
                  <td className="px-5 py-3 text-xs text-[#64748B]">{z.region}</td>
                  <td className="px-5 py-3 text-xs text-[#475569]">{z.estimatedDelay}</td>
                  <td className="px-5 py-3 text-right font-mono-num font-medium text-[#0F172A]">
                    {formatFcfa(z.feeFcfa)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function LegalPage({ type }: { type: 'privacy' | 'terms' }) {
  const { db } = useStore();
  const title =
    type === 'privacy' ? 'Politique de confidentialité' : 'Conditions générales de vente';
  const body = type === 'privacy' ? db.settings.privacyText : db.settings.termsText;
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-14 space-y-5">
      <h1 className="font-display text-3xl font-bold text-[#0F172A]">{title}</h1>
      <div className="bg-white border border-[#E2E8F0] rounded-[12px] p-6 sm:p-8 text-[15px] text-[#475569] leading-relaxed whitespace-pre-line">
        {body}
      </div>
    </div>
  );
}
