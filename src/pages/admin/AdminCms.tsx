import { useState } from 'react';
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import { useStore } from '../../hooks/useStore';
import { generateId } from '../../lib/format';
import {
  FeatureItem,
  FooterLink,
  HeroContent,
  HomepageSectionConfig,
  NewsletterConfig,
  Testimonial,
} from '../../types';

type CmsTab = 'sections' | 'hero' | 'features' | 'testimonials' | 'newsletter' | 'footer';

export function AdminCms() {
  const {
    db,
    navigate,
    saveCmsDraft,
    publishCms,
    upsertTestimonial,
    deleteTestimonial,
  } = useStore();

  const initial = db.cmsDraft ?? {
    sections: db.sections,
    hero: db.hero,
    features: db.features,
    newsletterConfig: db.newsletterConfig,
    footerLinks: db.footerLinks,
  };

  const [tab, setTab] = useState<CmsTab>('sections');
  const [sections, setSections] = useState<HomepageSectionConfig[]>(() =>
    [...initial.sections].sort((a, b) => a.sortOrder - b.sortOrder)
  );
  const [hero, setHero] = useState<HeroContent>(initial.hero);
  const [features, setFeatures] = useState<FeatureItem[]>(() =>
    [...initial.features].sort((a, b) => a.sortOrder - b.sortOrder)
  );
  const [newsletterConfig, setNewsletterConfig] = useState<NewsletterConfig>(initial.newsletterConfig);
  const [footerLinks, setFooterLinks] = useState<FooterLink[]>(initial.footerLinks);

  const [newTestName, setNewTestName] = useState('');
  const [newTestRole, setNewTestRole] = useState('');
  const [newTestMsg, setNewTestMsg] = useState('');
  const [newTestRating, setNewTestRating] = useState(5);

  const moveSection = (idx: number, dir: -1 | 1) => {
    const next = [...sections];
    const swapIdx = idx + dir;
    if (swapIdx < 0 || swapIdx >= next.length) return;
    [next[idx], next[swapIdx]] = [next[swapIdx], next[idx]];
    setSections(next.map((s, i) => ({ ...s, sortOrder: i + 1 })));
  };

  const moveFeature = (idx: number, dir: -1 | 1) => {
    const next = [...features];
    const swapIdx = idx + dir;
    if (swapIdx < 0 || swapIdx >= next.length) return;
    [next[idx], next[swapIdx]] = [next[swapIdx], next[idx]];
    setFeatures(next.map((f, i) => ({ ...f, sortOrder: i + 1 })));
  };

  const addFeature = () => {
    setFeatures((prev) => [
      ...prev,
      {
        id: generateId(),
        icon: 'check',
        title: 'Nouvel avantage',
        description: 'Décrivez l’engagement boutique ici.',
        isVisible: true,
        sortOrder: prev.length + 1,
      },
    ]);
  };

  const addFooterLink = (group: FooterLink['group']) => {
    setFooterLinks((prev) => [
      ...prev,
      {
        id: generateId(),
        group,
        label: 'Nouveau lien',
        href: '/catalogue',
        sortOrder: prev.filter((l) => l.group === group).length + 1,
      },
    ]);
  };

  const addTestimonial = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTestName.trim() || !newTestMsg.trim()) return;
    const item: Testimonial = {
      id: generateId(),
      customerName: newTestName.trim(),
      roleOrLocation: newTestRole.trim() || 'Client Abidjan',
      message: newTestMsg.trim(),
      rating: newTestRating,
      createdAt: new Date().toISOString(),
      isApproved: false,
      isPublished: false,
    };
    upsertTestimonial(item);
    setNewTestName('');
    setNewTestRole('');
    setNewTestMsg('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#0F172A]">CMS Page d’accueil</h1>
          <p className="text-sm text-[#64748B] mt-0.5">
            Administrez les 5 sections principales et le footer. Toute publication met immédiatement à jour la boutique publique.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => navigate({ page: 'home' })}
            className="px-3.5 py-2 rounded-lg border border-[#CBD5E1] bg-white text-xs font-medium text-[#0F172A] cursor-pointer"
          >
            Prévisualiser
          </button>
          <button
            type="button"
            onClick={() => saveCmsDraft({ sections, hero, features, newsletterConfig, footerLinks })}
            className="px-3.5 py-2 rounded-lg border border-[#CBD5E1] bg-white text-xs font-medium text-[#0F172A] cursor-pointer"
          >
            Enregistrer brouillon
          </button>
          <button
            type="button"
            onClick={() => publishCms({ sections, hero, features, newsletterConfig, footerLinks })}
            className="px-4 py-2 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-medium cursor-pointer"
          >
            Publier sur la boutique
          </button>
        </div>
      </div>

      {db.cmsDraft && (
        <div className="text-xs text-[#B45309] bg-amber-50 border border-amber-200 rounded-lg px-4 py-2.5">
          Un brouillon non publié est en cours d’édition. Cliquez sur « Publier sur la boutique » pour appliquer les changements.
        </div>
      )}

      <div className="flex flex-wrap gap-1 p-1 bg-white border border-[#E2E8F0] rounded-lg w-fit">
        {([
          ['sections', 'Ordre & visibilité'],
          ['hero', 'Hero'],
          ['features', 'Features'],
          ['testimonials', 'Témoignages'],
          ['newsletter', 'Newsletter'],
          ['footer', 'Footer'],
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

      {tab === 'sections' && (
        <div className="bg-white border border-[#E2E8F0] rounded-[12px] divide-y divide-[#E2E8F0]">
          {sections.map((s, idx) => (
            <div key={s.key} className="p-4 flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="font-semibold text-sm text-[#0F172A]">
                  {idx + 1}. {s.title}
                </div>
                <div className="text-xs text-[#64748B] font-mono-num">section: {s.key}</div>
              </div>
              <div className="flex items-center gap-4">
                <label className="flex items-center gap-2 text-xs text-[#0F172A] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={s.isEnabled}
                    onChange={(e) =>
                      setSections((prev) =>
                        prev.map((item) =>
                          item.key === s.key ? { ...item, isEnabled: e.target.checked } : item
                        )
                      )
                    }
                    className="accent-[#1D4ED8]"
                  />
                  Visible
                </label>
                <div className="flex items-center gap-1">
                  <button type="button" onClick={() => moveSection(idx, -1)} disabled={idx === 0} className="p-1.5 rounded border border-[#E2E8F0] disabled:opacity-30 cursor-pointer">
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button type="button" onClick={() => moveSection(idx, 1)} disabled={idx === sections.length - 1} className="p-1.5 rounded border border-[#E2E8F0] disabled:opacity-30 cursor-pointer">
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'hero' && (
        <div className="bg-white border border-[#E2E8F0] rounded-[12px] p-6 space-y-4 max-w-3xl">
          <div>
            <label className="block text-xs font-medium text-[#475569] mb-1">Mention supérieure</label>
            <input value={hero.eyebrow} onChange={(e) => setHero({ ...hero, eyebrow: e.target.value })} className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg" />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#475569] mb-1">Titre principal</label>
            <input value={hero.title} onChange={(e) => setHero({ ...hero, title: e.target.value })} className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg" />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#475569] mb-1">Sous-titre</label>
            <input value={hero.subtitle} onChange={(e) => setHero({ ...hero, subtitle: e.target.value })} className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg" />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#475569] mb-1">Description commerciale</label>
            <textarea rows={3} value={hero.description} onChange={(e) => setHero({ ...hero, description: e.target.value })} className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg" />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#475569] mb-1">Image principale (URL)</label>
            <input value={hero.imageUrl} onChange={(e) => setHero({ ...hero, imageUrl: e.target.value })} className="w-full px-3 py-2 text-xs font-mono-num border border-[#CBD5E1] rounded-lg" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#475569] mb-1">Bouton principal — Libellé</label>
              <input value={hero.primaryCtaLabel} onChange={(e) => setHero({ ...hero, primaryCtaLabel: e.target.value })} className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#475569] mb-1">Bouton principal — Lien</label>
              <input value={hero.primaryCtaLink} onChange={(e) => setHero({ ...hero, primaryCtaLink: e.target.value })} className="w-full px-3 py-2 text-sm font-mono-num border border-[#CBD5E1] rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#475569] mb-1">Bouton secondaire — Libellé</label>
              <input value={hero.secondaryCtaLabel} onChange={(e) => setHero({ ...hero, secondaryCtaLabel: e.target.value })} className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#475569] mb-1">Bouton secondaire — Lien</label>
              <input value={hero.secondaryCtaLink} onChange={(e) => setHero({ ...hero, secondaryCtaLink: e.target.value })} className="w-full px-3 py-2 text-sm font-mono-num border border-[#CBD5E1] rounded-lg" />
            </div>
          </div>
        </div>
      )}

      {tab === 'features' && (
        <div className="space-y-4">
          <button
            type="button"
            onClick={addFeature}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0F172A] text-white text-xs font-medium cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Ajouter un avantage
          </button>
          <div className="space-y-3">
            {features.map((f, idx) => (
              <div key={f.id} className="bg-white border border-[#E2E8F0] rounded-[12px] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <select
                      value={f.icon}
                      onChange={(e) =>
                        setFeatures((prev) =>
                          prev.map((item) =>
                            item.id === f.id ? { ...item, icon: e.target.value as FeatureItem['icon'] } : item
                          )
                        )
                      }
                      className="px-2.5 py-1.5 text-xs border border-[#CBD5E1] rounded-md bg-white"
                    >
                      <option value="banknote">Espèces</option>
                      <option value="truck">Livraison</option>
                      <option value="shield">Garantie</option>
                      <option value="headphones">Support</option>
                      <option value="clock">Délai</option>
                      <option value="check">Validation</option>
                    </select>
                    <label className="flex items-center gap-1.5 text-xs cursor-pointer">
                      <input
                        type="checkbox"
                        checked={f.isVisible}
                        onChange={(e) =>
                          setFeatures((prev) =>
                            prev.map((item) =>
                              item.id === f.id ? { ...item, isVisible: e.target.checked } : item
                            )
                          )
                        }
                        className="accent-[#1D4ED8]"
                      />
                      Visible
                    </label>
                  </div>
                  <div className="flex items-center gap-1">
                    <button type="button" onClick={() => moveFeature(idx, -1)} disabled={idx === 0} className="p-1.5 border border-[#E2E8F0] rounded disabled:opacity-30 cursor-pointer"><ArrowUp className="w-3.5 h-3.5" /></button>
                    <button type="button" onClick={() => moveFeature(idx, 1)} disabled={idx === features.length - 1} className="p-1.5 border border-[#E2E8F0] rounded disabled:opacity-30 cursor-pointer"><ArrowDown className="w-3.5 h-3.5" /></button>
                    <button type="button" onClick={() => setFeatures((prev) => prev.filter((item) => item.id !== f.id))} className="p-1.5 text-[#64748B] hover:text-[#B91C1C] cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    value={f.title}
                    onChange={(e) => setFeatures((prev) => prev.map((item) => (item.id === f.id ? { ...item, title: e.target.value } : item)))}
                    className="px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg"
                  />
                  <input
                    value={f.description}
                    onChange={(e) => setFeatures((prev) => prev.map((item) => (item.id === f.id ? { ...item, description: e.target.value } : item)))}
                    className="px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'testimonials' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 space-y-3">
            {db.testimonials.map((t) => (
              <div key={t.id} className="bg-white border border-[#E2E8F0] rounded-[12px] p-5 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="font-semibold text-sm text-[#0F172A]">{t.customerName}</div>
                    <div className="text-xs text-[#64748B]">
                      {t.roleOrLocation} · Note {t.rating}/5
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => deleteTestimonial(t.id)}
                    className="text-[#64748B] hover:text-[#B91C1C] cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <p className="text-sm text-[#475569]">« {t.message} »</p>
                <div className="flex flex-wrap items-center gap-4 pt-2 border-t border-[#F1F5F9] text-xs">
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={t.isApproved}
                      onChange={(e) => upsertTestimonial({ ...t, isApproved: e.target.checked })}
                      className="accent-[#15803D]"
                    />
                    Avis approuvé
                  </label>
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={t.isPublished}
                      onChange={(e) => upsertTestimonial({ ...t, isPublished: e.target.checked })}
                      className="accent-[#1D4ED8]"
                    />
                    Publié sur l’accueil
                  </label>
                </div>
              </div>
            ))}
          </div>

          <form onSubmit={addTestimonial} className="lg:col-span-5 bg-white border border-[#E2E8F0] rounded-[12px] p-5 space-y-3 h-fit">
            <h2 className="text-sm font-semibold text-[#0F172A]">Ajouter un avis vérifié</h2>
            <input required value={newTestName} onChange={(e) => setNewTestName(e.target.value)} placeholder="Nom du client" className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg" />
            <input value={newTestRole} onChange={(e) => setNewTestRole(e.target.value)} placeholder="Fonction / Commune" className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg" />
            <select value={newTestRating} onChange={(e) => setNewTestRating(Number(e.target.value))} className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg bg-white">
              <option value={5}>5 / 5</option>
              <option value={4}>4 / 5</option>
              <option value={3}>3 / 5</option>
            </select>
            <textarea required rows={3} value={newTestMsg} onChange={(e) => setNewTestMsg(e.target.value)} placeholder="Message client authentique..." className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg" />
            <p className="text-[11px] text-[#64748B]">Créé en attente de validation avant publication.</p>
            <button type="submit" className="w-full py-2.5 rounded-lg bg-[#0F172A] text-white text-sm font-medium cursor-pointer">
              Enregistrer l’avis
            </button>
          </form>
        </div>
      )}

      {tab === 'newsletter' && (
        <div className="bg-white border border-[#E2E8F0] rounded-[12px] p-6 space-y-4 max-w-2xl">
          <div>
            <label className="block text-xs font-medium text-[#475569] mb-1">Titre</label>
            <input value={newsletterConfig.title} onChange={(e) => setNewsletterConfig({ ...newsletterConfig, title: e.target.value })} className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg" />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#475569] mb-1">Description</label>
            <textarea rows={2} value={newsletterConfig.description} onChange={(e) => setNewsletterConfig({ ...newsletterConfig, description: e.target.value })} className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#475569] mb-1">Bouton</label>
              <input value={newsletterConfig.buttonLabel} onChange={(e) => setNewsletterConfig({ ...newsletterConfig, buttonLabel: e.target.value })} className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#475569] mb-1">Placeholder champ</label>
              <input value={newsletterConfig.placeholder} onChange={(e) => setNewsletterConfig({ ...newsletterConfig, placeholder: e.target.value })} className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-[#475569] mb-1">Texte de consentement</label>
            <input value={newsletterConfig.consentText} onChange={(e) => setNewsletterConfig({ ...newsletterConfig, consentText: e.target.value })} className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg" />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#475569] mb-1">Message de confirmation</label>
            <input value={newsletterConfig.successMessage} onChange={(e) => setNewsletterConfig({ ...newsletterConfig, successMessage: e.target.value })} className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg" />
          </div>
        </div>
      )}

      {tab === 'footer' && (
        <div className="bg-white border border-[#E2E8F0] rounded-[12px] p-6 space-y-5 max-w-3xl">
          <div className="flex items-center gap-3">
            <button type="button" onClick={() => addFooterLink('navigation')} className="px-3 py-1.5 rounded-lg border border-[#CBD5E1] text-xs font-medium cursor-pointer">
              + Lien navigation
            </button>
            <button type="button" onClick={() => addFooterLink('legal')} className="px-3 py-1.5 rounded-lg border border-[#CBD5E1] text-xs font-medium cursor-pointer">
              + Lien légal
            </button>
          </div>
          <div className="space-y-2.5">
            {footerLinks.map((link) => (
              <div key={link.id} className="flex flex-wrap sm:flex-nowrap gap-2 items-center">
                <select
                  value={link.group}
                  onChange={(e) =>
                    setFooterLinks((prev) =>
                      prev.map((l) => (l.id === link.id ? { ...l, group: e.target.value as FooterLink['group'] } : l))
                    )
                  }
                  className="px-2.5 py-2 text-xs border border-[#CBD5E1] rounded-lg bg-white"
                >
                  <option value="navigation">Navigation</option>
                  <option value="legal">Légal</option>
                </select>
                <input
                  value={link.label}
                  onChange={(e) => setFooterLinks((prev) => prev.map((l) => (l.id === link.id ? { ...l, label: e.target.value } : l)))}
                  className="flex-1 px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg"
                />
                <input
                  value={link.href}
                  onChange={(e) => setFooterLinks((prev) => prev.map((l) => (l.id === link.id ? { ...l, href: e.target.value } : l)))}
                  className="w-40 px-3 py-2 text-xs font-mono-num border border-[#CBD5E1] rounded-lg"
                />
                <button
                  type="button"
                  onClick={() => setFooterLinks((prev) => prev.filter((l) => l.id !== link.id))}
                  className="p-2 text-[#64748B] hover:text-[#B91C1C] cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
