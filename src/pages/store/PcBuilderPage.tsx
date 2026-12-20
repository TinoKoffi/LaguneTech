import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Check,
  CheckCircle2,
  FileText,
  GitCompareArrows,
  RotateCcw,
  ShoppingBag,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import { useStore } from '../../hooks/useStore';
import { formatFcfa, formatShortDate, getEffectivePrice } from '../../lib/format';
import {
  checkCandidateCompatibility,
  COMPONENT_STEP_ORDER,
  COMPONENT_STEPS,
  evaluateBuildCompatibility,
  getComponentKeySummary,
  inferComponentType,
  PC_BUILD_PRESETS,
  PcBuildSelection,
} from '../../lib/pcCompatibility';
import { ComponentType, Product } from '../../types';
import { SafeImage } from '../../components/ui/Primitives';
import { SpecsComparatorModal } from '../../components/store/SpecsComparatorModal';
import { OfficialQuoteModal } from '../../components/store/OfficialQuoteModal';
import {
  deleteSavedPcBuild,
  loadSavedPcBuilds,
  rehydratePcBuild,
  SavedPcBuild,
  savePcBuild,
} from '../../lib/savedPcBuilds';

const PC_BUILD_STORAGE_KEY = 'lagunetech_ci_pc_build_v1';

function loadSavedBuildIds(): Partial<Record<ComponentType, string>> {
  try {
    const raw = window.localStorage.getItem(PC_BUILD_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function PcBuilderPage({ preselectProductId }: { preselectProductId?: string }) {
  const { db, addMultipleToCart, setCartOpen, toast, navigate } = useStore();
  const [hideIncompatible, setHideIncompatible] = useState(false);
  const [compareStepProducts, setCompareStepProducts] = useState<Product[] | null>(null);
  const [showQuoteModal, setShowQuoteModal] = useState(false);
  const [savedBuilds, setSavedBuilds] = useState<SavedPcBuild[]>(() => loadSavedPcBuilds());
  const [showSaveForm, setShowSaveForm] = useState(false);
  const [buildNameDraft, setBuildNameDraft] = useState('');
  const preselectedRef = useRef<string | null>(null);

  const handleSaveBuild = (e: React.FormEvent) => {
    e.preventDefault();
    const label = buildNameDraft.trim();
    if (!label || report.selectedCount === 0) return;
    setSavedBuilds(savePcBuild(label, build));
    setBuildNameDraft('');
    setShowSaveForm(false);
    toast(`Configuration « ${label} » sauvegardée.`);
  };

  const handleLoadSavedBuild = (saved: SavedPcBuild) => {
    const next = rehydratePcBuild(saved, publishedProducts);
    setBuild(next);
    toast(`Configuration « ${saved.name} » chargée.`, 'info');
  };

  const publishedProducts = useMemo(
    () => db.products.filter((p) => p.isPublished),
    [db.products]
  );

  const [build, setBuild] = useState<PcBuildSelection>(() => {
    const savedIds = loadSavedBuildIds();
    const initial: PcBuildSelection = {};
    for (const type of COMPONENT_STEP_ORDER) {
      const pid = savedIds[type];
      if (pid) {
        const found = db.products.find((p) => p.id === pid && p.isPublished);
        if (found) initial[type] = found;
      }
    }
    return initial;
  });

  const [activeStep, setActiveStep] = useState<ComponentType>(() => {
    if (preselectProductId) {
      const found = db.products.find((p) => p.id === preselectProductId && p.isPublished);
      const t = found ? inferComponentType(found) : null;
      if (t) return t;
    }
    return 'cpu';
  });

  useEffect(() => {
    try {
      const ids: Partial<Record<ComponentType, string>> = {};
      let count = 0;
      for (const type of COMPONENT_STEP_ORDER) {
        if (build[type]) {
          ids[type] = build[type]!.id;
          count += 1;
        }
      }
      if (count === 0) {
        window.localStorage.removeItem(PC_BUILD_STORAGE_KEY);
      } else {
        window.localStorage.setItem(PC_BUILD_STORAGE_KEY, JSON.stringify(ids));
      }
    } catch {
      // Ignore storage quota / privacy mode errors
    }
  }, [build]);

  useEffect(() => {
    if (!preselectProductId || preselectedRef.current === preselectProductId) return;
    const found = publishedProducts.find((p) => p.id === preselectProductId);
    if (!found) return;
    const type = inferComponentType(found);
    if (!type) return;
    preselectedRef.current = preselectProductId;
    setBuild((prev) => ({ ...prev, [type]: found }));
    setActiveStep(type);
    toast(`« ${found.name} » ajouté à votre configuration.`, 'info');
  }, [preselectProductId, publishedProducts, toast]);

  const productsByType = useMemo(() => {
    const map = new Map<ComponentType, Product[]>();
    for (const type of COMPONENT_STEP_ORDER) {
      map.set(type, []);
    }
    for (const p of publishedProducts) {
      const t = inferComponentType(p);
      if (t) {
        map.get(t)?.push(p);
      }
    }
    for (const list of map.values()) {
      list.sort(
        (a, b) =>
          getEffectivePrice(a.priceFcfa, a.promoPriceFcfa) -
          getEffectivePrice(b.priceFcfa, b.promoPriceFcfa)
      );
    }
    return map;
  }, [publishedProducts]);

  const report = useMemo(() => evaluateBuildCompatibility(build), [build]);

  const totalFcfa = useMemo(() => {
    return COMPONENT_STEP_ORDER.reduce((sum, type) => {
      const p = build[type];
      if (!p) return sum;
      return sum + getEffectivePrice(p.priceFcfa, p.promoPriceFcfa);
    }, 0);
  }, [build]);

  const currentStepIdx = COMPONENT_STEP_ORDER.indexOf(activeStep);
  const currentMeta = COMPONENT_STEPS.find((s) => s.type === activeStep)!;
  const rawOptions = productsByType.get(activeStep) ?? [];

  const evaluatedOptions = useMemo(() => {
    return rawOptions
      .map((product) => ({
        product,
        compat: checkCandidateCompatibility(activeStep, product, build),
      }))
      .filter((entry) => (hideIncompatible ? entry.compat.compatible : true));
  }, [rawOptions, activeStep, build, hideIncompatible]);

  const applyPreset = (presetId: string) => {
    const preset = PC_BUILD_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    const next: PcBuildSelection = {};
    for (const type of COMPONENT_STEP_ORDER) {
      const pid = preset.productIds[type];
      if (pid) {
        const found = publishedProducts.find((p) => p.id === pid);
        if (found) next[type] = found;
      }
    }
    setBuild(next);
    toast(`Configuration « ${preset.name} » chargée.`, 'info');
  };

  const selectComponent = (type: ComponentType, product: Product) => {
    setBuild((prev) => {
      if (prev[type]?.id === product.id) {
        const copy = { ...prev };
        delete copy[type];
        return copy;
      }
      return { ...prev, [type]: product };
    });
  };

  const clearSlot = (type: ComponentType) => {
    setBuild((prev) => {
      const copy = { ...prev };
      delete copy[type];
      return copy;
    });
  };

  const handleAddBuildToCart = () => {
    const items = COMPONENT_STEP_ORDER.map((t) => build[t]).filter(
      (p): p is Product => Boolean(p)
    );
    if (items.length === 0) {
      toast('Sélectionnez au moins un composant.', 'info');
      return;
    }
    const added = addMultipleToCart(items.map((p) => p.id));
    if (added > 0) {
      setCartOpen(true);
    }
  };

  const psuWatts = build.psu?.pcSpecs?.psuWatts ?? 0;
  const wattageScaleMax = Math.max(psuWatts || 0, report.recommendedPsuWatts || 0, 500);
  const wattagePercent = Math.min(100, Math.round((report.estimatedWattage / wattageScaleMax) * 100));

  const stepIssueSeverity = (type: ComponentType): 'error' | 'warning' | null => {
    if (report.issues.some((i) => i.step === type && i.severity === 'error')) return 'error';
    if (report.issues.some((i) => i.step === type && i.severity === 'warning')) return 'warning';
    return null;
  };

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-10">
      {/* Header */}
      <div className="no-print flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
        <div className="max-w-2xl">
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#0F172A] tracking-tight">
            Configurateur de PC sur mesure
          </h1>
          <p className="text-sm text-[#475569] mt-2 leading-relaxed">
            Composez votre unité centrale étape par étape en FCFA. Le moteur vérifie instantanément le socket CPU, la norme DDR4/DDR5, le format boîtier/carte mère, la longueur de la carte graphique et la puissance d’alimentation.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {PC_BUILD_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => applyPreset(preset.id)}
              className="px-3.5 py-2 rounded-lg bg-white border border-[#E2E8F0] hover:border-[#1D4ED8] hover:text-[#1D4ED8] text-left transition-colors cursor-pointer"
            >
              <div className="text-xs font-semibold text-[#0F172A] whitespace-nowrap">
                {preset.name}
              </div>
              <div className="text-[11px] text-[#64748B] whitespace-nowrap">
                {preset.usage}
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Main 2-column grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Step selector + component options */}
        <div className="no-print lg:col-span-8 space-y-6">
          {/* Stepper tabs */}
          <div className="overflow-x-auto pb-1">
            <div className="flex gap-1.5 min-w-max">
              {COMPONENT_STEPS.map((step, idx) => {
                const active = activeStep === step.type;
                const chosen = Boolean(build[step.type]);
                const severity = stepIssueSeverity(step.type);
                return (
                  <button
                    key={step.type}
                    type="button"
                    onClick={() => setActiveStep(step.type)}
                    className={`inline-flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-[#0F172A] border-[#0F172A] text-white'
                        : severity === 'error'
                          ? 'bg-white border-[#FCA5A5] text-[#B91C1C] hover:bg-[#FEF2F2]'
                          : chosen
                            ? 'bg-white border-[#CBD5E1] text-[#0F172A] hover:border-[#1D4ED8]'
                            : 'bg-white border-[#E2E8F0] text-[#475569] hover:border-[#CBD5E1]'
                    }`}
                  >
                    <span className="font-mono-num opacity-75">{idx + 1}.</span>
                    <span>{step.shortLabel}</span>
                    {chosen && !severity && (
                      <Check
                        className={`w-3.5 h-3.5 ${active ? 'text-white' : 'text-[#15803D]'}`}
                      />
                    )}
                    {severity === 'error' && (
                      <XCircle
                        className={`w-3.5 h-3.5 ${active ? 'text-[#FCA5A5]' : 'text-[#B91C1C]'}`}
                      />
                    )}
                    {severity === 'warning' && (
                      <AlertTriangle
                        className={`w-3.5 h-3.5 ${active ? 'text-[#FCD34D]' : 'text-[#B45309]'}`}
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Active step container */}
          <div className="bg-white border border-[#E2E8F0] rounded-[12px] p-6 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-[#E2E8F0]">
              <div>
                <div className="text-xs text-[#64748B]">
                  Étape {currentStepIdx + 1} sur {COMPONENT_STEPS.length} ·{' '}
                  {currentMeta.required ? 'Requis' : 'Optionnel'}
                </div>
                <h2 className="font-display text-xl font-bold text-[#0F172A] mt-0.5">
                  {currentMeta.label}
                </h2>
                <p className="text-xs text-[#475569] mt-1">{currentMeta.description}</p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                {rawOptions.length >= 2 && (
                  <button
                    type="button"
                    onClick={() => setCompareStepProducts(rawOptions.slice(0, 4))}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#CBD5E1] hover:border-[#1D4ED8] hover:text-[#1D4ED8] text-xs font-medium text-[#0F172A] cursor-pointer whitespace-nowrap"
                  >
                    <GitCompareArrows className="w-3.5 h-3.5" />
                    Comparer les options
                  </button>
                )}
                <label className="inline-flex items-center gap-2 text-xs text-[#475569] cursor-pointer whitespace-nowrap">
                  <input
                    type="checkbox"
                    checked={hideIncompatible}
                    onChange={(e) => setHideIncompatible(e.target.checked)}
                    className="accent-[#1D4ED8]"
                  />
                  <span>Masquer les incompatibles</span>
                </label>
              </div>
            </div>

            {evaluatedOptions.length === 0 ? (
              <div className="py-10 text-center space-y-2">
                <p className="text-sm font-medium text-[#0F172A]">
                  Aucun composant compatible avec votre sélection actuelle.
                </p>
                <p className="text-xs text-[#64748B]">
                  Désactivez le filtre « Masquer les incompatibles » ou modifiez un choix précédent.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-[#F1F5F9]">
                {evaluatedOptions.map(({ product, compat }) => {
                  const brand = db.brands.find((b) => b.id === product.brandId)?.name ?? '';
                  const effPrice = getEffectivePrice(product.priceFcfa, product.promoPriceFcfa);
                  const isSelected = build[activeStep]?.id === product.id;
                  const summary = getComponentKeySummary(product);
                  const inStock = product.stockQuantity > 0;

                  return (
                    <motion.div
                      key={product.id}
                      layout="position"
                      className={`py-4 first:pt-1 last:pb-1 flex flex-col sm:flex-row sm:items-center gap-4 ${
                        !compat.compatible && !isSelected ? 'opacity-75' : ''
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => navigate({ page: 'product', slug: product.slug })}
                        className="w-24 h-20 rounded-lg overflow-hidden bg-[#F1F5F9] shrink-0 cursor-pointer"
                      >
                        <SafeImage
                          src={product.images[0] || ''}
                          alt={product.name}
                          className="w-full h-full object-cover"
                          fallbackTitle={product.name}
                        />
                      </button>

                      <div className="flex-1 min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#64748B]">
                          <span>{brand}</span>
                          {summary.length > 0 && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono-num text-[#475569]">
                                {summary.join(' · ')}
                              </span>
                            </>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => navigate({ page: 'product', slug: product.slug })}
                          className="text-left text-sm font-semibold text-[#0F172A] hover:text-[#1D4ED8] cursor-pointer"
                        >
                          {product.name}
                        </button>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                          <span className={inStock ? 'text-[#15803D]' : 'text-[#B91C1C]'}>
                            {inStock ? 'En stock' : 'Rupture'}
                          </span>
                          {compat.compatible ? (
                            <span className="inline-flex items-center gap-1 text-[#15803D]">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Compatible
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[#B91C1C]">
                              <XCircle className="w-3.5 h-3.5 shrink-0" />
                              <span>{compat.reasons[0]}</span>
                            </span>
                          )}
                        </div>
                        {compat.compatible && compat.warnings.length > 0 && (
                          <div className="text-[11px] text-[#B45309] inline-flex items-center gap-1">
                            <AlertTriangle className="w-3 h-3 shrink-0" />
                            <span>{compat.warnings[0]}</span>
                          </div>
                        )}
                      </div>

                      <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0">
                        <div className="text-right">
                          <div className="font-mono-num font-bold text-[#0F172A] text-sm">
                            {formatFcfa(effPrice)}
                          </div>
                          {product.promoPriceFcfa && product.promoPriceFcfa < product.priceFcfa && (
                            <div className="font-mono-num text-[11px] text-[#64748B] line-through">
                              {formatFcfa(product.priceFcfa)}
                            </div>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => selectComponent(activeStep, product)}
                          className={`px-4 py-2 rounded-lg text-xs font-medium cursor-pointer transition-colors whitespace-nowrap ${
                            isSelected
                              ? 'bg-[#EFF6FF] text-[#1D4ED8] border border-[#1D4ED8]'
                              : compat.compatible
                                ? 'bg-[#0F172A] hover:bg-[#1D4ED8] text-white'
                                : 'bg-white border border-[#CBD5E1] text-[#475569] hover:border-[#B91C1C] hover:text-[#B91C1C]'
                          }`}
                        >
                          {isSelected ? 'Retirer' : 'Sélectionner'}
                        </button>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            )}

            {/* Prev / Next step controls */}
            <div className="flex items-center justify-between pt-4 border-t border-[#E2E8F0]">
              <button
                type="button"
                disabled={currentStepIdx === 0}
                onClick={() => setActiveStep(COMPONENT_STEP_ORDER[currentStepIdx - 1])}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[#CBD5E1] disabled:opacity-40 text-xs font-medium text-[#0F172A] cursor-pointer disabled:cursor-not-allowed"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Précédent
              </button>
              <button
                type="button"
                disabled={currentStepIdx === COMPONENT_STEP_ORDER.length - 1}
                onClick={() => setActiveStep(COMPONENT_STEP_ORDER[currentStepIdx + 1])}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0F172A] hover:bg-[#1D4ED8] disabled:opacity-40 text-white text-xs font-medium cursor-pointer disabled:cursor-not-allowed"
              >
                Étape suivante
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {savedBuilds.length > 0 && (
            <div className="bg-white border border-[#E2E8F0] rounded-[12px] p-6 space-y-4">
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#E2E8F0]">
                <h2 className="font-display text-base font-bold text-[#0F172A]">
                  Configurations enregistrées ({savedBuilds.length})
                </h2>
                <span className="text-xs text-[#64748B]">Sauvegardées sur cet appareil</span>
              </div>
              <div className="divide-y divide-[#F1F5F9]">
                {savedBuilds.map((saved) => (
                  <div
                    key={saved.id}
                    className="py-3 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-[#0F172A] truncate">
                        {saved.name}
                      </div>
                      <div className="text-xs text-[#64748B] font-mono-num mt-0.5">
                        {saved.componentCount} composants · {saved.estimatedWattage} W ·{' '}
                        {formatShortDate(saved.createdAt)} ·{' '}
                        <span className={saved.hasErrors ? 'text-[#B91C1C]' : 'text-[#15803D]'}>
                          {saved.hasErrors ? 'À vérifier' : 'Compatible'}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-mono-num text-sm font-semibold text-[#0F172A] mr-1">
                        {formatFcfa(saved.totalFcfa)}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleLoadSavedBuild(saved)}
                        className="px-3 py-1.5 rounded-lg border border-[#CBD5E1] hover:border-[#1D4ED8] hover:text-[#1D4ED8] text-xs font-medium text-[#0F172A] cursor-pointer whitespace-nowrap"
                      >
                        Charger
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setSavedBuilds(deleteSavedPcBuild(saved.id));
                          toast('Configuration supprimée.', 'info');
                        }}
                        aria-label={`Supprimer ${saved.name}`}
                        className="p-1.5 text-[#64748B] hover:text-[#B91C1C] cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right: Sticky Build Summary & Official Quote */}
        <aside className="lg:col-span-4 lg:sticky lg:top-24">
          <div className="bg-white border border-[#E2E8F0] rounded-[12px] p-6 space-y-5">
            <div className="flex items-start justify-between gap-2 pb-4 border-b border-[#E2E8F0]">
              <div>
                <h2 className="font-display text-lg font-bold text-[#0F172A]">
                  Votre configuration
                </h2>
                <p className="text-xs text-[#64748B] mt-0.5 font-mono-num">
                  {report.requiredFilledCount}/{report.requiredCount} requis · {report.selectedCount}/8 composants
                </p>
              </div>
              {report.selectedCount > 0 && (
                <button
                  type="button"
                  onClick={() => setBuild({})}
                  className="no-print inline-flex items-center gap-1 text-xs text-[#64748B] hover:text-[#B91C1C] cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Vider
                </button>
              )}
            </div>

            {/* Compatibility status banner */}
            {report.selectedCount > 0 && (
              <div
                className={`rounded-lg p-3.5 text-xs space-y-2 border ${
                  report.hasErrors
                    ? 'bg-[#FEF2F2] border-[#FECACA] text-[#991B1B]'
                    : report.issues.length > 0
                      ? 'bg-[#FFFBEB] border-[#FDE68A] text-[#92400E]'
                      : 'bg-[#F0FDF4] border-[#BBF7D0] text-[#166534]'
                }`}
              >
                <div className="flex items-center gap-2 font-semibold">
                  {report.hasErrors ? (
                    <>
                      <XCircle className="w-4 h-4 shrink-0" />
                      <span>Incompatibilité détectée</span>
                    </>
                  ) : report.issues.length > 0 ? (
                    <>
                      <AlertTriangle className="w-4 h-4 shrink-0" />
                      <span>Compatibilité avec remarques</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>Tous les composants sont compatibles</span>
                    </>
                  )}
                </div>
                {report.issues.map((issue) => (
                  <button
                    key={issue.id}
                    type="button"
                    onClick={() => setActiveStep(issue.step)}
                    className="block text-left underline decoration-current/40 hover:decoration-current leading-snug cursor-pointer"
                  >
                    {issue.title} : {issue.detail}
                  </button>
                ))}
              </div>
            )}

            {/* Wattage estimator */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#475569]">Consommation estimée</span>
                <span className="font-mono-num font-semibold text-[#0F172A]">
                  {report.estimatedWattage} W
                </span>
              </div>
              <div className="h-2 rounded-full bg-[#F1F5F9] overflow-hidden">
                <div
                  className={`h-full w-full origin-left transition-transform duration-300 ${
                    psuWatts > 0 && psuWatts < report.estimatedWattage
                      ? 'bg-[#B91C1C]'
                      : psuWatts > 0 && psuWatts < report.recommendedPsuWatts
                        ? 'bg-[#B45309]'
                        : 'bg-[#1D4ED8]'
                  }`}
                  style={{ transform: `scaleX(${wattagePercent / 100})` }}
                />
              </div>
              <div className="flex items-center justify-between text-[11px] text-[#64748B] font-mono-num">
                <span>Recommandée : {report.recommendedPsuWatts || '—'} W</span>
                <span>{psuWatts > 0 ? `PSU : ${psuWatts} W` : 'PSU non choisie'}</span>
              </div>
            </div>

            {/* Selected slots list */}
            <div className="divide-y divide-[#F1F5F9] text-xs">
              {COMPONENT_STEPS.map((step) => {
                const chosen = build[step.type];
                const severity = stepIssueSeverity(step.type);
                return (
                  <div key={step.type} className="py-2.5 flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setActiveStep(step.type)}
                      className="text-left min-w-0 flex-1 cursor-pointer group"
                    >
                      <div className="flex items-center gap-1.5 text-[#64748B]">
                        <span className="group-hover:text-[#1D4ED8]">{step.shortLabel}</span>
                        {step.required && !chosen && (
                          <span className="text-[10px] text-[#B45309]">requis</span>
                        )}
                        {severity === 'error' && (
                          <span className="text-[10px] text-[#B91C1C] font-medium">
                            incompatible
                          </span>
                        )}
                      </div>
                      <div
                        className={`mt-0.5 truncate ${
                          chosen ? 'font-medium text-[#0F172A]' : 'text-[#94A3B8]'
                        }`}
                      >
                        {chosen ? chosen.name : 'Non sélectionné'}
                      </div>
                    </button>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {chosen && (
                        <>
                          <span className="font-mono-num text-[#0F172A]">
                            {formatFcfa(getEffectivePrice(chosen.priceFcfa, chosen.promoPriceFcfa))}
                          </span>
                          <button
                            type="button"
                            onClick={() => clearSlot(step.type)}
                            aria-label={`Retirer ${step.shortLabel}`}
                            className="no-print p-0.5 text-[#94A3B8] hover:text-[#B91C1C] cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Total & Actions */}
            <div className="pt-4 border-t border-[#E2E8F0] space-y-3">
              <div className="flex items-baseline justify-between">
                <span className="text-sm font-semibold text-[#0F172A]">Total TTC</span>
                <span className="font-mono-num text-xl font-bold text-[#0F172A]">
                  {formatFcfa(totalFcfa)}
                </span>
              </div>
              <p className="text-[11px] text-[#64748B]">
                Paiement en espèces à la livraison · Montage et vérification de compatibilité inclus sur demande à Marcory Zone 4.
              </p>

              <div className="no-print space-y-2">
                <button
                  type="button"
                  disabled={report.selectedCount === 0}
                  onClick={handleAddBuildToCart}
                  className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] disabled:bg-[#E2E8F0] disabled:text-[#64748B] text-white text-sm font-medium cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
                >
                  <ShoppingBag className="w-4 h-4" />
                  Ajouter la configuration au panier
                </button>
                <button
                  type="button"
                  disabled={report.selectedCount === 0}
                  onClick={() => setShowQuoteModal(true)}
                  className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg border border-[#CBD5E1] hover:bg-[#F8FAFC] disabled:opacity-40 text-[#0F172A] text-xs font-medium cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
                >
                  <FileText className="w-3.5 h-3.5" />
                  Devis officiel PDF / Imprimer
                </button>
                {!showSaveForm ? (
                  <button
                    type="button"
                    disabled={report.selectedCount === 0}
                    onClick={() => setShowSaveForm(true)}
                    className="w-full inline-flex items-center justify-center gap-2 py-2 px-4 rounded-lg border border-[#E2E8F0] hover:border-[#CBD5E1] disabled:opacity-40 text-[#475569] hover:text-[#0F172A] text-xs font-medium cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
                  >
                    <Bookmark className="w-3.5 h-3.5" />
                    Sauvegarder cette configuration
                  </button>
                ) : (
                  <form onSubmit={handleSaveBuild} className="pt-1 space-y-2">
                    <input
                      type="text"
                      required
                      value={buildNameDraft}
                      onChange={(e) => setBuildNameDraft(e.target.value)}
                      placeholder="Ex. Poste Architecture 2026"
                      className="w-full px-3 py-2 text-xs bg-white border border-[#CBD5E1] rounded-lg"
                    />
                    <div className="flex gap-2">
                      <button
                        type="submit"
                        className="flex-1 py-2 rounded-lg bg-[#0F172A] hover:bg-[#1E293B] text-white text-xs font-medium cursor-pointer"
                      >
                        Enregistrer
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setShowSaveForm(false);
                          setBuildNameDraft('');
                        }}
                        className="px-3 py-2 rounded-lg border border-[#CBD5E1] text-xs text-[#475569] cursor-pointer"
                      >
                        Annuler
                      </button>
                    </div>
                  </form>
                )}
              </div>
            </div>
          </div>
        </aside>
      </div>

      <SpecsComparatorModal
        open={Boolean(compareStepProducts)}
        onClose={() => setCompareStepProducts(null)}
        products={compareStepProducts ?? []}
        onRemove={(id) =>
          setCompareStepProducts((prev) => (prev ? prev.filter((p) => p.id !== id) : null))
        }
        onClear={() => setCompareStepProducts(null)}
      />

      {showQuoteModal && (
        <OfficialQuoteModal
          open={showQuoteModal}
          onClose={() => setShowQuoteModal(false)}
          documentType="devis"
          defaultProjectLabel="Configuration PC sur mesure"
          showAssemblyOption={true}
          items={COMPONENT_STEPS.filter((step) => Boolean(build[step.type])).map((step) => {
            const p = build[step.type]!;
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
            psuWatts: psuWatts > 0 ? psuWatts : undefined,
            isComplete: report.isComplete,
            hasErrors: report.hasErrors,
            issues: report.issues.map((i) => ({
              severity: i.severity,
              title: i.title,
              detail: i.detail,
            })),
          }}
        />
      )}
    </div>
  );
}
