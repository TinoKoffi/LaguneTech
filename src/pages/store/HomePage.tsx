import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Banknote,
  Check,
  Clock,
  Cpu,
  Headphones,
  ShieldCheck,
  Star,
  Truck,
} from 'lucide-react';
import { useStore } from '../../hooks/useStore';
import { newsletterSchema } from '../../lib/validations';
import { formatShortDate } from '../../lib/format';
import { MotionReveal, SafeImage } from '../../components/ui/Primitives';
import { ProductCard } from '../../components/store/ProductCard';
import { FeatureItem, SectionKey } from '../../types';

function renderFeatureIcon(icon: FeatureItem['icon']) {
  const cls = 'w-5 h-5 text-[#1D4ED8] stroke-[1.75]';
  switch (icon) {
    case 'truck': return <Truck className={cls} />;
    case 'shield': return <ShieldCheck className={cls} />;
    case 'headphones': return <Headphones className={cls} />;
    case 'banknote': return <Banknote className={cls} />;
    case 'clock': return <Clock className={cls} />;
    case 'check': return <Check className={cls} />;
  }
}

export function HomePage() {
  const { db, navigate, subscribeNewsletter, toast } = useStore();
  const [email, setEmail] = useState('');
  const [consented, setConsented] = useState(true);
  const [nlError, setNlError] = useState<string | null>(null);
  const [nlSuccess, setNlSuccess] = useState(false);

  const orderedSections = [...db.sections]
    .filter((s) => s.isEnabled && s.publicationStatus === 'published')
    .sort((a, b) => a.sortOrder - b.sortOrder);

  const featuredProducts = db.products
    .filter((p) => p.isPublished && p.isFeatured)
    .slice(0, 6);

  const activeCategories = db.categories
    .filter((c) => c.isActive)
    .sort((a, b) => a.sortOrder - b.sortOrder);

  const publishedTestimonials = db.testimonials.filter(
    (t) => t.isApproved && t.isPublished
  );

  const handleLink = (link: string) => {
    if (link.startsWith('/configurateur')) navigate({ page: 'pc-builder' });
    else if (link.startsWith('/catalogue')) navigate({ page: 'catalog' });
    else if (link.startsWith('/categories')) navigate({ page: 'categories' });
    else if (link.startsWith('/suivi')) navigate({ page: 'track-order' });
    else if (link.startsWith('/contact')) navigate({ page: 'contact' });
    else navigate({ page: 'catalog' });
  };

  const onSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    setNlError(null);
    setNlSuccess(false);
    const parsed = newsletterSchema.safeParse({ email, consented });
    if (!parsed.success) {
      setNlError(parsed.error.issues[0]?.message || 'Adresse invalide.');
      return;
    }
    try {
      subscribeNewsletter(parsed.data.email);
      setEmail('');
      setNlSuccess(true);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Erreur lors de l’inscription.';
      setNlError(msg);
      toast(msg, 'error');
    }
  };

  const renderSection = (key: SectionKey) => {
    switch (key) {
      case 'hero':
        return (
          <section key="hero" className="bg-white border-b border-[#E2E8F0]">
            <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
              <motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                className="lg:col-span-6 flex flex-col justify-center"
              >
                <p className="text-xs font-medium text-[#1D4ED8] mb-3">
                  {db.hero.eyebrow}
                </p>
                <h1 className="font-display text-[clamp(2.1rem,4vw,3.4rem)] font-bold leading-[1.1] tracking-tight text-[#0F172A] mb-4 max-w-xl">
                  {db.hero.title}
                </h1>
                {db.hero.subtitle && (
                  <p className="text-base font-medium text-[#0F172A] mb-3">
                    {db.hero.subtitle}
                  </p>
                )}
                <p className="text-[15px] text-[#475569] leading-relaxed max-w-xl mb-8">
                  {db.hero.description}
                </p>
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => handleLink(db.hero.primaryCtaLink)}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-sm font-medium transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <span>{db.hero.primaryCtaLabel}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  {db.hero.secondaryCtaLabel && (
                    <button
                      type="button"
                      onClick={() => handleLink(db.hero.secondaryCtaLink)}
                      className="px-6 py-3 rounded-lg border border-[#CBD5E1] hover:border-[#94A3B8] text-[#0F172A] text-sm font-medium transition-colors cursor-pointer whitespace-nowrap"
                    >
                      {db.hero.secondaryCtaLabel}
                    </button>
                  )}
                </div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, scale: 0.985 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.5, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
                className="lg:col-span-6 rounded-[14px] overflow-hidden bg-[#F1F5F9] min-h-[280px] lg:min-h-[400px]"
              >
                <SafeImage
                  src={db.hero.imageUrl}
                  alt={db.hero.title}
                  className="w-full h-full object-cover"
                  fallbackTitle={db.settings.storeName}
                />
              </motion.div>
            </div>
          </section>
        );

      case 'features': {
        const visible = db.features
          .filter((f) => f.isVisible)
          .sort((a, b) => a.sortOrder - b.sortOrder);
        if (visible.length === 0) return null;
        return (
          <section key="features" className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-14">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {visible.map((feat, idx) => (
                <MotionReveal key={feat.id} delay={idx * 0.05}>
                  <div className="h-full bg-white border border-[#E2E8F0] rounded-[12px] p-6">
                    <div className="w-10 h-10 rounded-lg bg-[#EFF6FF] flex items-center justify-center mb-4">
                      {renderFeatureIcon(feat.icon)}
                    </div>
                    <h3 className="text-sm font-semibold text-[#0F172A] mb-1.5">
                      {feat.title}
                    </h3>
                    <p className="text-xs text-[#475569] leading-relaxed">
                      {feat.description}
                    </p>
                  </div>
                </MotionReveal>
              ))}
            </div>
          </section>
        );
      }

      case 'categories':
        return (
          <section key="categories" className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-16">
            <div>
              <div className="flex items-end justify-between gap-4 mb-8">
                <div>
                  <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0F172A]">
                    Catégories
                  </h2>
                  <p className="text-sm text-[#475569] mt-1">
                    Matériel neuf, garanti et disponible à Abidjan.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => navigate({ page: 'categories' })}
                  className="text-sm font-medium text-[#1D4ED8] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Toutes les catégories
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {activeCategories.map((cat, idx) => {
                  const count = db.products.filter(
                    (p) => p.isPublished && p.categoryId === cat.id
                  ).length;
                  return (
                    <MotionReveal key={cat.id} delay={idx * 0.04}>
                      <button
                        type="button"
                        onClick={() => navigate({ page: 'catalog', categorySlug: cat.slug })}
                        className="group w-full text-left bg-white border border-[#E2E8F0] hover:border-[#CBD5E1] rounded-[12px] overflow-hidden transition-all cursor-pointer flex flex-col h-full"
                      >
                        <div className="aspect-[16/10] bg-[#F1F5F9] overflow-hidden">
                          <SafeImage
                            src={cat.image}
                            alt={cat.name}
                            className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                            fallbackTitle={cat.name}
                          />
                        </div>
                        <div className="p-5 flex items-baseline justify-between gap-3">
                          <div>
                            <h3 className="text-base font-semibold text-[#0F172A] group-hover:text-[#1D4ED8] transition-colors">
                              {cat.name}
                            </h3>
                            <p className="text-xs text-[#64748B] mt-1 line-clamp-1">
                              {cat.description}
                            </p>
                          </div>
                          <span className="text-xs font-mono-num text-[#64748B] shrink-0">
                            {count}
                          </span>
                        </div>
                      </button>
                    </MotionReveal>
                  );
                })}
              </div>
            </div>

            {/* Curated featured collection */}
            {featuredProducts.length > 0 && (
              <div>
                <div className="flex items-end justify-between gap-4 mb-8">
                  <div>
                    <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0F172A]">
                      Sélection mise en avant
                    </h2>
                    <p className="text-sm text-[#475569] mt-1">
                      Prix affichés en FCFA TTC · Règlement en espèces à la réception.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate({ page: 'catalog' })}
                    className="text-sm font-medium text-[#1D4ED8] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Voir tout le catalogue
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {featuredProducts.map((product, idx) => (
                    <MotionReveal key={product.id} delay={idx * 0.04}>
                      <ProductCard product={product} />
                    </MotionReveal>
                  ))}
                </div>
              </div>
            )}

            {/* Restrained PC Configurator callout */}
            <MotionReveal>
              <div className="bg-white border border-[#E2E8F0] rounded-[12px] p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                <div className="flex items-start gap-4 max-w-2xl">
                  <div className="w-11 h-11 rounded-lg bg-[#EFF6FF] flex items-center justify-center shrink-0">
                    <Cpu className="w-5 h-5 text-[#1D4ED8] stroke-[1.75]" />
                  </div>
                  <div>
                    <h2 className="font-display text-xl sm:text-2xl font-bold text-[#0F172A]">
                      Configurateur de PC sur mesure
                    </h2>
                    <p className="text-sm text-[#475569] mt-1 leading-relaxed">
                      Composez votre unité centrale étape par étape avec vérification automatique de compatibilité (socket, DDR4/DDR5, alimentation et boîtier). Devis en FCFA et montage disponible à Marcory Zone 4.
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-3 shrink-0">
                  <button
                    type="button"
                    onClick={() => navigate({ page: 'pc-builder' })}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#0F172A] hover:bg-[#1D4ED8] text-white text-sm font-medium transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <span>Lancer le configurateur</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      navigate({ page: 'catalog', categorySlug: 'composants-pc' })
                    }
                    className="px-4 py-2.5 rounded-lg border border-[#CBD5E1] hover:border-[#94A3B8] text-[#0F172A] text-sm font-medium transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Voir les composants
                  </button>
                </div>
              </div>
            </MotionReveal>
          </section>
        );

      case 'testimonials':
        if (publishedTestimonials.length === 0) return null;
        return (
          <section key="testimonials" className="bg-white border-y border-[#E2E8F0] py-16 my-12">
            <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
              <div className="max-w-xl mb-10">
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0F172A]">
                  Retours clients vérifiés
                </h2>
                <p className="text-sm text-[#475569] mt-1">
                  Chaque témoignage est modéré avant publication par notre équipe.
                </p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {publishedTestimonials.map((t, idx) => (
                  <MotionReveal key={t.id} delay={idx * 0.05}>
                    <blockquote className="h-full flex flex-col justify-between p-6 border border-[#E2E8F0] rounded-[12px] bg-[#F8FAFC]">
                      <div>
                        <div className="flex items-center gap-0.5 mb-3" aria-label={`Note ${t.rating} sur 5`}>
                          {Array.from({ length: 5 }).map((_, i) => (
                            <Star
                              key={i}
                              className={`w-3.5 h-3.5 ${
                                i < t.rating ? 'fill-[#0F172A] text-[#0F172A]' : 'text-[#CBD5E1]'
                              }`}
                            />
                          ))}
                        </div>
                        <p className="text-sm text-[#0F172A] leading-relaxed mb-5">
                          « {t.message} »
                        </p>
                      </div>
                      <footer className="text-xs text-[#64748B] border-t border-[#E2E8F0] pt-3">
                        <div className="font-semibold text-[#0F172A]">{t.customerName}</div>
                        <div className="mt-0.5">
                          {t.roleOrLocation} · {formatShortDate(t.createdAt)}
                        </div>
                      </footer>
                    </blockquote>
                  </MotionReveal>
                ))}
              </div>
            </div>
          </section>
        );

      case 'newsletter':
        return (
          <section key="newsletter" className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-10">
            <MotionReveal>
              <div className="bg-[#0F172A] text-white rounded-[16px] px-6 py-12 sm:px-12 lg:py-14 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                <div className="lg:col-span-6">
                  <h2 className="font-display text-2xl sm:text-3xl font-bold leading-tight mb-3">
                    {db.newsletterConfig.title}
                  </h2>
                  <p className="text-sm text-slate-300 leading-relaxed max-w-lg">
                    {db.newsletterConfig.description}
                  </p>
                </div>
                <form onSubmit={onSubscribe} className="lg:col-span-6 space-y-3">
                  <div className="flex flex-col sm:flex-row gap-3">
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder={db.newsletterConfig.placeholder}
                      className="flex-1 px-4 py-3 rounded-lg bg-white/10 border border-white/20 text-white placeholder:text-slate-400 text-sm focus:bg-white/15 focus:outline-none focus:border-white"
                      required
                    />
                    <button
                      type="submit"
                      className="px-6 py-3 rounded-lg bg-[#1D4ED8] hover:bg-[#2563EB] text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {db.newsletterConfig.buttonLabel}
                    </button>
                  </div>
                  <label className="flex items-start gap-2.5 text-xs text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={consented}
                      onChange={(e) => setConsented(e.target.checked)}
                      className="mt-0.5 accent-[#1D4ED8]"
                    />
                    <span>{db.newsletterConfig.consentText}</span>
                  </label>
                  {nlError && <p className="text-xs text-rose-300">{nlError}</p>}
                  {nlSuccess && (
                    <p className="text-xs text-emerald-300">{db.newsletterConfig.successMessage}</p>
                  )}
                </form>
              </div>
            </MotionReveal>
          </section>
        );
    }
  };

  return <div>{orderedSections.map((s) => renderSection(s.key))}</div>;
}
