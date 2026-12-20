import { motion } from 'framer-motion';
import { Check, GitCompareArrows, Heart, Plus } from 'lucide-react';
import { useStore } from '../../hooks/useStore';
import { Product } from '../../types';
import { PriceDisplay, SafeImage } from '../ui/Primitives';

export function ProductCard({
  product,
  compareSelected = false,
  onToggleCompare,
}: {
  product: Product;
  compareSelected?: boolean;
  onToggleCompare?: (productId: string) => void;
}) {
  const { db, navigate, addToCart, favorites, toggleFavorite } = useStore();
  const brand = db.brands.find((b) => b.id === product.brandId)?.name ?? '';
  const isFav = favorites.includes(product.id);
  const inStock = product.stockQuantity > 0;

  return (
    <motion.article
      whileHover={{ y: -2 }}
      transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
      className={`group bg-white border rounded-[12px] overflow-hidden flex flex-col hover:shadow-[0_8px_24px_-6px_rgba(15,23,42,0.08)] transition-all ${
        compareSelected ? 'border-[#1D4ED8]' : 'border-[#E2E8F0] hover:border-[#CBD5E1]'
      }`}
    >
      <div className="relative aspect-[4/3] bg-[#F1F5F9] overflow-hidden">
        <button
          type="button"
          onClick={() => navigate({ page: 'product', slug: product.slug })}
          className="w-full h-full block cursor-pointer"
          aria-label={`Voir ${product.name}`}
        >
          <SafeImage
            src={product.images[0] || ''}
            alt={product.name}
            className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
            fallbackTitle={product.name}
          />
        </button>
        <button
          type="button"
          onClick={() => toggleFavorite(product.id)}
          aria-label={isFav ? 'Retirer des favoris' : 'Ajouter aux favoris'}
          className="absolute top-3 right-3 p-2 rounded-full bg-white/90 hover:bg-white text-[#475569] shadow-sm transition-colors cursor-pointer"
        >
          <Heart className={`w-4 h-4 ${isFav ? 'fill-[#B91C1C] text-[#B91C1C]' : ''}`} />
        </button>
      </div>

      <div className="p-5 flex-1 flex flex-col">
        {/* Zero-pill unboxed metadata */}
        <div className="flex items-center justify-between gap-2 text-xs text-[#64748B] mb-1.5">
          <div className="flex items-center gap-1.5 min-w-0 truncate">
            <span>{brand}</span>
            <span aria-hidden="true">·</span>
            <span className={inStock ? 'text-[#15803D]' : 'text-[#B91C1C]'}>
              {inStock ? 'En stock' : 'Rupture'}
            </span>
          </div>
          {onToggleCompare && (
            <button
              type="button"
              onClick={() => onToggleCompare(product.id)}
              className={`inline-flex items-center gap-1 text-[11px] font-medium shrink-0 cursor-pointer transition-colors ${
                compareSelected ? 'text-[#1D4ED8]' : 'text-[#64748B] hover:text-[#0F172A]'
              }`}
              aria-pressed={compareSelected}
            >
              {compareSelected ? (
                <Check className="w-3.5 h-3.5" />
              ) : (
                <GitCompareArrows className="w-3.5 h-3.5" />
              )}
              <span>{compareSelected ? 'Sélectionné' : 'Comparer'}</span>
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={() => navigate({ page: 'product', slug: product.slug })}
          className="text-left text-[15px] font-semibold text-[#0F172A] hover:text-[#1D4ED8] transition-colors line-clamp-2 mb-1.5 cursor-pointer"
        >
          {product.name}
        </button>

        <p className="text-xs text-[#64748B] line-clamp-2 mb-4 leading-relaxed">
          {product.shortDescription}
        </p>

        <div className="mt-auto pt-3 border-t border-[#F1F5F9] flex items-center justify-between gap-3">
          <PriceDisplay priceFcfa={product.priceFcfa} promoPriceFcfa={product.promoPriceFcfa} size="sm" />
          <button
            type="button"
            disabled={!inStock}
            onClick={() => addToCart(product.id, 1)}
            aria-label={`Ajouter ${product.name} au panier`}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#0F172A] hover:bg-[#1D4ED8] disabled:bg-[#E2E8F0] disabled:text-[#64748B] text-white text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Ajouter</span>
          </button>
        </div>
      </div>
    </motion.article>
  );
}
