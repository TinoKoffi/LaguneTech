import { useState } from 'react';
import {
  ArrowLeft,
  Banknote,
  Cpu,
  GitCompareArrows,
  Heart,
  Minus,
  Plus,
  ShieldCheck,
  Truck,
} from 'lucide-react';
import { useStore } from '../../hooks/useStore';
import { getComponentKeySummary, inferComponentType } from '../../lib/pcCompatibility';
import { EmptyState, PriceDisplay, SafeImage } from '../../components/ui/Primitives';
import { ProductCard } from '../../components/store/ProductCard';
import { SpecsComparatorModal } from '../../components/store/SpecsComparatorModal';
import { Product } from '../../types';

export function ProductDetailPage({ slug }: { slug: string }) {
  const { db, navigate, addToCart, favorites, toggleFavorite } = useStore();
  const product = db.products.find((p) => p.slug === slug && p.isPublished);
  const [selectedImage, setSelectedImage] = useState(0);
  const [qty, setQty] = useState(1);
  const [compareProducts, setCompareProducts] = useState<Product[] | null>(null);

  if (!product) {
    return (
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <EmptyState
          icon={<ShieldCheck className="w-5 h-5" />}
          title="Produit introuvable"
          description="Cette référence n’est plus disponible ou l’adresse saisie est incorrecte."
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

  const brand = db.brands.find((b) => b.id === product.brandId)?.name ?? '';
  const category = db.categories.find((c) => c.id === product.categoryId);
  const isFav = favorites.includes(product.id);
  const inStock = product.stockQuantity > 0;
  const images = product.images.length > 0 ? product.images : [''];

  const similar = db.products
    .filter((p) => p.isPublished && p.id !== product.id && p.categoryId === product.categoryId)
    .slice(0, 3);

  const complementary = db.products
    .filter((p) => p.isPublished && p.id !== product.id && p.categoryId !== product.categoryId)
    .slice(0, 3);

  const componentType = inferComponentType(product);
  const componentSummary = componentType ? getComponentKeySummary(product) : [];

  const openComparator = () => {
    if (!componentType) return;
    const peers = db.products
      .filter(
        (p) =>
          p.isPublished &&
          p.id !== product.id &&
          inferComponentType(p) === componentType
      )
      .slice(0, 3);
    setCompareProducts([product, ...peers]);
  };

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-12">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-xs text-[#64748B] mb-8">
        <button
          type="button"
          onClick={() => navigate({ page: 'catalog' })}
          className="inline-flex items-center gap-1 hover:text-[#0F172A] cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Catalogue
        </button>
        {category && (
          <>
            <span>/</span>
            <button
              type="button"
              onClick={() => navigate({ page: 'catalog', categorySlug: category.slug })}
              className="hover:text-[#0F172A] cursor-pointer"
            >
              {category.name}
            </button>
          </>
        )}
        <span>/</span>
        <span className="text-[#0F172A] truncate">{product.name}</span>
      </div>

      {/* Contiguous PDP layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
        <div className="lg:col-span-7 space-y-4">
          <div className="aspect-[4/3] bg-white border border-[#E2E8F0] rounded-[14px] overflow-hidden">
            <SafeImage
              src={images[selectedImage] || images[0]}
              alt={product.name}
              className="w-full h-full object-cover"
              fallbackTitle={product.name}
            />
          </div>
          {images.length > 1 && (
            <div className="flex gap-3 overflow-x-auto pb-1">
              {images.map((img, i) => (
                <button
                  key={`${img}-${i}`}
                  type="button"
                  onClick={() => setSelectedImage(i)}
                  className={`w-24 h-20 rounded-lg overflow-hidden border-2 shrink-0 cursor-pointer ${
                    selectedImage === i ? 'border-[#1D4ED8]' : 'border-[#E2E8F0]'
                  }`}
                >
                  <SafeImage src={img} alt={`${product.name} ${i + 1}`} className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 lg:sticky lg:top-24 bg-white border border-[#E2E8F0] rounded-[14px] p-6 sm:p-7 space-y-6">
          <div>
            <div className="text-xs text-[#64748B] flex flex-wrap items-center gap-1.5 mb-2">
              <span>{brand}</span>
              <span>·</span>
              <span className="font-mono-num">Réf. {product.reference}</span>
              <span>·</span>
              <span className="font-mono-num">SKU {product.sku}</span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0F172A] leading-tight">
              {product.name}
            </h1>
          </div>

          <PriceDisplay
            priceFcfa={product.priceFcfa}
            promoPriceFcfa={product.promoPriceFcfa}
            size="lg"
          />

          <p className="text-sm text-[#475569] leading-relaxed">{product.shortDescription}</p>

          {componentType && componentSummary.length > 0 && (
            <p className="text-xs font-mono-num text-[#475569]">
              {componentSummary.join(' · ')}
            </p>
          )}

          <div className="text-sm">
            {inStock ? (
              <span className="text-[#15803D] font-medium">
                En stock — {product.stockQuantity} unité(s) disponible(s) à Abidjan
              </span>
            ) : (
              <span className="text-[#B91C1C] font-medium">Actuellement en rupture de stock</span>
            )}
          </div>

          <div className="flex items-center gap-3 pt-1">
            <div className="inline-flex items-center border border-[#CBD5E1] rounded-lg">
              <button
                type="button"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                aria-label="Diminuer la quantité"
                className="p-3 text-[#475569] hover:text-[#0F172A] cursor-pointer"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="w-10 text-center text-sm font-mono-num text-[#0F172A]">{qty}</span>
              <button
                type="button"
                onClick={() => setQty((q) => Math.min(product.stockQuantity || 1, q + 1))}
                aria-label="Augmenter la quantité"
                className="p-3 text-[#475569] hover:text-[#0F172A] cursor-pointer"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              disabled={!inStock}
              onClick={() => addToCart(product.id, qty)}
              className="flex-1 py-3 px-5 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] disabled:bg-[#E2E8F0] disabled:text-[#64748B] text-white text-sm font-medium transition-colors cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
            >
              {inStock ? 'Ajouter au panier' : 'Indisponible'}
            </button>

            <button
              type="button"
              onClick={() => toggleFavorite(product.id)}
              aria-label="Ajouter aux favoris"
              className="p-3 rounded-lg border border-[#CBD5E1] hover:border-[#94A3B8] text-[#475569] cursor-pointer"
            >
              <Heart className={`w-4 h-4 ${isFav ? 'fill-[#B91C1C] text-[#B91C1C]' : ''}`} />
            </button>
          </div>

          {componentType && (
            <div className="flex flex-col sm:flex-row gap-2">
              <button
                type="button"
                onClick={() =>
                  navigate({ page: 'pc-builder', preselectProductId: product.id })
                }
                className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-3.5 rounded-lg border border-[#CBD5E1] hover:border-[#1D4ED8] hover:text-[#1D4ED8] text-xs font-medium text-[#0F172A] transition-colors cursor-pointer whitespace-nowrap"
              >
                <Cpu className="w-3.5 h-3.5 shrink-0" />
                Configurer un PC avec ce composant
              </button>
              <button
                type="button"
                onClick={openComparator}
                className="inline-flex items-center justify-center gap-2 py-2.5 px-3.5 rounded-lg border border-[#CBD5E1] hover:border-[#1D4ED8] hover:text-[#1D4ED8] text-xs font-medium text-[#0F172A] transition-colors cursor-pointer whitespace-nowrap"
              >
                <GitCompareArrows className="w-3.5 h-3.5 shrink-0" />
                Comparer les modèles
              </button>
            </div>
          )}

          <div className="pt-5 border-t border-[#E2E8F0] space-y-3 text-xs text-[#475569]">
            <div className="flex items-start gap-2.5">
              <Banknote className="w-4 h-4 text-[#1D4ED8] shrink-0 mt-0.5" />
              <span>Paiement exclusivement en espèces lors de la remise du colis.</span>
            </div>
            <div className="flex items-start gap-2.5">
              <Truck className="w-4 h-4 text-[#1D4ED8] shrink-0 mt-0.5" />
              <span>Livraison à Abidjan sous 24 h ouvrées et expédition vers l’intérieur du pays.</span>
            </div>
            <div className="flex items-start gap-2.5">
              <ShieldCheck className="w-4 h-4 text-[#1D4ED8] shrink-0 mt-0.5" />
              <span>Matériel neuf garanti avec assistance locale à Marcory Zone 4.</span>
            </div>
          </div>
        </div>
      </div>

      {/* Description & Technical Specs */}
      <div className="mt-16 grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-6 space-y-4">
          <h2 className="font-display text-xl font-bold text-[#0F172A]">Présentation détaillée</h2>
          <p className="text-[15px] text-[#475569] leading-relaxed">{product.description}</p>
        </div>

        <div className="lg:col-span-6">
          <h2 className="font-display text-xl font-bold text-[#0F172A] mb-4">
            Caractéristiques techniques
          </h2>
          <div className="bg-white border border-[#E2E8F0] rounded-[12px] overflow-hidden">
            <table className="w-full text-sm">
              <tbody className="divide-y divide-[#E2E8F0]">
                {product.specifications.map((spec) => (
                  <tr key={spec.id}>
                    <th className="text-left font-medium text-[#64748B] px-5 py-3.5 w-2/5 bg-[#F8FAFC]">
                      {spec.label}
                    </th>
                    <td className="px-5 py-3.5 text-[#0F172A]">{spec.value}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Similar & Complementary */}
      {similar.length > 0 && (
        <section className="mt-16">
          <h2 className="font-display text-xl font-bold text-[#0F172A] mb-6">Produits similaires</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {similar.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      {complementary.length > 0 && (
        <section className="mt-16">
          <h2 className="font-display text-xl font-bold text-[#0F172A] mb-6">
            Produits complémentaires
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {complementary.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      <SpecsComparatorModal
        open={Boolean(compareProducts)}
        onClose={() => setCompareProducts(null)}
        products={compareProducts ?? []}
        onRemove={(id) =>
          setCompareProducts((prev) => (prev ? prev.filter((p) => p.id !== id) : null))
        }
        onClear={() => setCompareProducts(null)}
      />
    </div>
  );
}
