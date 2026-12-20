import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Cpu, GitCompareArrows, Search, SlidersHorizontal, X } from 'lucide-react';
import { useStore } from '../../hooks/useStore';
import { getEffectivePrice } from '../../lib/format';
import { COMPONENT_STEPS, inferComponentType } from '../../lib/pcCompatibility';
import { ComponentType } from '../../types';
import { ProductCard } from '../../components/store/ProductCard';
import { SpecsComparatorModal } from '../../components/store/SpecsComparatorModal';
import { EmptyState } from '../../components/ui/Primitives';

type SortOption = 'popular' | 'newest' | 'price_asc' | 'price_desc';
const PAGE_SIZE = 9;
const MAX_COMPARE = 4;

export function CatalogPage({
  initialCategorySlug,
  initialSearch,
  initialPromoOnly,
}: {
  initialCategorySlug?: string;
  initialSearch?: string;
  initialPromoOnly?: boolean;
}) {
  const { db, navigate, toast } = useStore();
  const [search, setSearch] = useState(initialSearch || '');
  const [categorySlug, setCategorySlug] = useState(initialCategorySlug || '');
  const [componentFilter, setComponentFilter] = useState<ComponentType | ''>('');
  const [brandId, setBrandId] = useState('');
  const [maxPrice, setMaxPrice] = useState<string>('');
  const [inStockOnly, setInStockOnly] = useState(false);
  const [promoOnly, setPromoOnly] = useState(Boolean(initialPromoOnly));
  const [sortBy, setSortBy] = useState<SortOption>('popular');
  const [page, setPage] = useState(1);

  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [compareOpen, setCompareOpen] = useState(false);

  const activeCategories = db.categories
    .filter((c) => c.isActive)
    .sort((a, b) => a.sortOrder - b.sortOrder);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const cat = activeCategories.find((c) => c.slug === categorySlug);
    const max = maxPrice ? Number(maxPrice) : null;

    let list = db.products.filter((p) => {
      if (!p.isPublished) return false;
      if (cat && p.categoryId !== cat.id) return false;
      if (componentFilter && inferComponentType(p) !== componentFilter) return false;
      if (brandId && p.brandId !== brandId) return false;
      if (inStockOnly && p.stockQuantity <= 0) return false;
      if (promoOnly && !(p.promoPriceFcfa && p.promoPriceFcfa < p.priceFcfa)) return false;
      const eff = getEffectivePrice(p.priceFcfa, p.promoPriceFcfa);
      if (max !== null && max > 0 && eff > max) return false;
      if (q) {
        const brandName = db.brands.find((b) => b.id === p.brandId)?.name.toLowerCase() ?? '';
        const haystack = `${p.name} ${p.shortDescription} ${p.sku} ${p.reference} ${brandName}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    list = [...list].sort((a, b) => {
      if (sortBy === 'price_asc') {
        return getEffectivePrice(a.priceFcfa, a.promoPriceFcfa) - getEffectivePrice(b.priceFcfa, b.promoPriceFcfa);
      }
      if (sortBy === 'price_desc') {
        return getEffectivePrice(b.priceFcfa, b.promoPriceFcfa) - getEffectivePrice(a.priceFcfa, a.promoPriceFcfa);
      }
      if (sortBy === 'newest') {
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      }
      return b.popularityScore - a.popularityScore;
    });

    return list;
  }, [db.products, db.brands, activeCategories, search, categorySlug, componentFilter, brandId, maxPrice, inStockOnly, promoOnly, sortBy]);

  const compareProducts = useMemo(
    () =>
      compareIds
        .map((id) => db.products.find((p) => p.id === id))
        .filter((p): p is (typeof db.products)[number] => Boolean(p)),
    [compareIds, db.products]
  );

  const toggleCompare = (productId: string) => {
    setCompareIds((prev) => {
      if (prev.includes(productId)) {
        return prev.filter((id) => id !== productId);
      }
      if (prev.length >= MAX_COMPARE) {
        toast(`Vous pouvez comparer jusqu’à ${MAX_COMPARE} produits simultanément.`, 'info');
        return prev;
      }
      return [...prev, productId];
    });
  };

  const quickCompareByType = (type: ComponentType) => {
    const candidates = db.products
      .filter((p) => p.isPublished && inferComponentType(p) === type)
      .slice(0, 3);
    if (candidates.length < 2) {
      toast('Pas assez de références dans ce type pour comparer.', 'info');
      return;
    }
    setCompareIds(candidates.map((c) => c.id));
    setCompareOpen(true);
  };

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginated = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const resetFilters = () => {
    setSearch('');
    setCategorySlug('');
    setComponentFilter('');
    setBrandId('');
    setMaxPrice('');
    setInStockOnly(false);
    setPromoOnly(false);
    setPage(1);
    navigate({ page: 'catalog' });
  };

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-10 pb-28">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
        <div>
          <h1 className="font-display text-3xl font-bold text-[#0F172A]">Catalogue</h1>
          <p className="text-sm text-[#475569] mt-1">
            {filtered.length} référence(s) · Prix TTC en FCFA · Paiement en espèces à la livraison
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Rechercher..."
              className="pl-9 pr-3 py-2 text-sm bg-white border border-[#CBD5E1] rounded-lg w-52 focus:border-[#1D4ED8] focus:outline-none"
            />
          </div>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
            aria-label="Trier les produits"
            className="px-3 py-2 text-sm bg-white border border-[#CBD5E1] rounded-lg text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none"
          >
            <option value="popular">Plus populaires</option>
            <option value="newest">Nouveautés</option>
            <option value="price_asc">Prix croissant</option>
            <option value="price_desc">Prix décroissant</option>
          </select>
          <button
            type="button"
            onClick={() => navigate({ page: 'pc-builder' })}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-sm font-medium cursor-pointer whitespace-nowrap"
          >
            <Cpu className="w-4 h-4" />
            Configurer un PC
          </button>
        </div>
      </div>

      {/* Quick comparator toolbar for CPUs & GPUs */}
      <div className="mb-8 flex flex-wrap items-center justify-between gap-3 py-3 px-4 bg-white border border-[#E2E8F0] rounded-[12px]">
        <div className="flex items-center gap-2 text-xs text-[#475569]">
          <GitCompareArrows className="w-4 h-4 text-[#1D4ED8] shrink-0" />
          <span>
            Comparez les fiches techniques côte à côte (jusqu’à 4 références) en cliquant sur « Comparer » sur chaque carte.
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => quickCompareByType('cpu')}
            className="px-3 py-1.5 rounded-lg border border-[#CBD5E1] hover:border-[#1D4ED8] hover:text-[#1D4ED8] text-xs font-medium text-[#0F172A] cursor-pointer whitespace-nowrap"
          >
            Comparer les processeurs
          </button>
          <button
            type="button"
            onClick={() => quickCompareByType('gpu')}
            className="px-3 py-1.5 rounded-lg border border-[#CBD5E1] hover:border-[#1D4ED8] hover:text-[#1D4ED8] text-xs font-medium text-[#0F172A] cursor-pointer whitespace-nowrap"
          >
            Comparer les cartes graphiques
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Filter sidebar */}
        <aside className="lg:col-span-3 bg-white border border-[#E2E8F0] rounded-[12px] p-5 space-y-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#0F172A]">
              <SlidersHorizontal className="w-4 h-4" />
              <span>Filtres</span>
            </div>
            {(search || categorySlug || componentFilter || brandId || maxPrice || inStockOnly || promoOnly) && (
              <button
                type="button"
                onClick={resetFilters}
                className="text-xs text-[#1D4ED8] hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                <X className="w-3 h-3" />
                Réinitialiser
              </button>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#0F172A] mb-2">Catégorie</label>
            <div className="space-y-1">
              <button
                type="button"
                onClick={() => {
                  setCategorySlug('');
                  setComponentFilter('');
                  setPage(1);
                }}
                className={`w-full text-left px-2.5 py-1.5 rounded-md text-sm cursor-pointer ${
                  categorySlug === '' && !componentFilter
                    ? 'bg-[#EFF6FF] text-[#1D4ED8] font-medium'
                    : 'text-[#475569] hover:bg-[#F8FAFC]'
                }`}
              >
                Toutes les catégories
              </button>
              {activeCategories.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    setCategorySlug(c.slug);
                    if (c.slug !== 'composants-pc') setComponentFilter('');
                    setPage(1);
                  }}
                  className={`w-full text-left px-2.5 py-1.5 rounded-md text-sm cursor-pointer ${
                    categorySlug === c.slug
                      ? 'bg-[#EFF6FF] text-[#1D4ED8] font-medium'
                      : 'text-[#475569] hover:bg-[#F8FAFC]'
                  }`}
                >
                  {c.name}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#0F172A] mb-2" htmlFor="filter-component">
              Type de composant PC
            </label>
            <select
              id="filter-component"
              value={componentFilter}
              onChange={(e) => {
                setComponentFilter(e.target.value as ComponentType | '');
                setPage(1);
              }}
              className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg bg-white"
            >
              <option value="">Tous les types</option>
              {COMPONENT_STEPS.map((step) => (
                <option key={step.type} value={step.type}>
                  {step.shortLabel}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#0F172A] mb-2" htmlFor="filter-brand">
              Marque
            </label>
            <select
              id="filter-brand"
              value={brandId}
              onChange={(e) => {
                setBrandId(e.target.value);
                setPage(1);
              }}
              className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg bg-white"
            >
              <option value="">Toutes les marques</option>
              {db.brands.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#0F172A] mb-2" htmlFor="filter-price">
              Budget maximum (FCFA)
            </label>
            <input
              id="filter-price"
              type="number"
              min={0}
              step={25000}
              value={maxPrice}
              onChange={(e) => {
                setMaxPrice(e.target.value);
                setPage(1);
              }}
              placeholder="Ex. 600000"
              className="w-full px-3 py-2 text-sm font-mono-num border border-[#CBD5E1] rounded-lg bg-white"
            />
          </div>

          <div className="space-y-2.5 pt-2 border-t border-[#E2E8F0]">
            <label className="flex items-center gap-2.5 text-sm text-[#0F172A] cursor-pointer">
              <input
                type="checkbox"
                checked={inStockOnly}
                onChange={(e) => {
                  setInStockOnly(e.target.checked);
                  setPage(1);
                }}
                className="accent-[#1D4ED8]"
              />
              <span>En stock uniquement</span>
            </label>
            <label className="flex items-center gap-2.5 text-sm text-[#0F172A] cursor-pointer">
              <input
                type="checkbox"
                checked={promoOnly}
                onChange={(e) => {
                  setPromoOnly(e.target.checked);
                  setPage(1);
                }}
                className="accent-[#1D4ED8]"
              />
              <span>Promotions uniquement</span>
            </label>
          </div>
        </aside>

        {/* Product Grid */}
        <div className="lg:col-span-9">
          {paginated.length === 0 ? (
            <EmptyState
              icon={<Search className="w-5 h-5" />}
              title="Aucun produit trouvé"
              description="Essayez d’élargir vos filtres ou de réinitialiser votre recherche."
              action={
                <button
                  type="button"
                  onClick={resetFilters}
                  className="px-5 py-2.5 rounded-lg bg-[#0F172A] text-white text-sm font-medium cursor-pointer"
                >
                  Afficher tout le catalogue
                </button>
              }
            />
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
                {paginated.map((p) => (
                  <ProductCard
                    key={p.id}
                    product={p}
                    compareSelected={compareIds.includes(p.id)}
                    onToggleCompare={toggleCompare}
                  />
                ))}
              </div>

              {totalPages > 1 && (
                <div className="mt-10 flex items-center justify-center gap-2">
                  {Array.from({ length: totalPages }).map((_, idx) => {
                    const num = idx + 1;
                    return (
                      <button
                        key={num}
                        type="button"
                        onClick={() => setPage(num)}
                        className={`w-9 h-9 rounded-lg text-sm font-mono-num cursor-pointer transition-colors ${
                          safePage === num
                            ? 'bg-[#0F172A] text-white'
                            : 'bg-white border border-[#E2E8F0] text-[#475569] hover:border-[#CBD5E1]'
                        }`}
                      >
                        {num}
                      </button>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Floating Comparison Dock */}
      <AnimatePresence>
        {compareProducts.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 24 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-2rem)] max-w-4xl bg-[#0F172A] text-white rounded-[12px] px-4 py-3 shadow-2xl flex flex-wrap items-center justify-between gap-3"
          >
            <div className="flex items-center gap-3 min-w-0 flex-1">
              <GitCompareArrows className="w-4 h-4 text-[#60A5FA] shrink-0" />
              <div className="min-w-0 text-xs">
                <span className="font-semibold font-mono-num">
                  {compareProducts.length}/{MAX_COMPARE}
                </span>{' '}
                <span className="text-slate-300 truncate">
                  {compareProducts.map((p) => p.name.split(' (')[0]).join(' · ')}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setCompareIds([])}
                className="px-3 py-1.5 rounded-lg text-xs text-slate-300 hover:text-white cursor-pointer"
              >
                Vider
              </button>
              <button
                type="button"
                disabled={compareProducts.length < 2}
                onClick={() => setCompareOpen(true)}
                className="px-4 py-2 rounded-lg bg-[#1D4ED8] hover:bg-[#2563EB] disabled:bg-white/10 disabled:text-slate-400 text-white text-xs font-medium cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
              >
                Comparer ({compareProducts.length})
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <SpecsComparatorModal
        open={compareOpen}
        onClose={() => setCompareOpen(false)}
        products={compareProducts}
        onRemove={(id) => setCompareIds((prev) => prev.filter((item) => item !== id))}
        onClear={() => {
          setCompareIds([]);
          setCompareOpen(false);
        }}
      />
    </div>
  );
}
