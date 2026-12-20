import { useStore } from '../../hooks/useStore';
import { MotionReveal, SafeImage } from '../../components/ui/Primitives';

export function CategoriesPage() {
  const { db, navigate } = useStore();
  const categories = db.categories
    .filter((c) => c.isActive)
    .sort((a, b) => a.sortOrder - b.sortOrder);

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="max-w-2xl mb-10">
        <h1 className="font-display text-3xl font-bold text-[#0F172A]">Catégories</h1>
        <p className="text-sm text-[#475569] mt-2">
          Parcourez l’ensemble de nos rayons informatiques disponibles en stock ou sur commande rapide à Abidjan.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {categories.map((cat, idx) => {
          const count = db.products.filter(
            (p) => p.isPublished && p.categoryId === cat.id
          ).length;
          return (
            <MotionReveal key={cat.id} delay={idx * 0.04}>
              <button
                type="button"
                onClick={() => navigate({ page: 'catalog', categorySlug: cat.slug })}
                className="group w-full h-full text-left bg-white border border-[#E2E8F0] hover:border-[#CBD5E1] rounded-[12px] overflow-hidden flex flex-col cursor-pointer transition-all"
              >
                <div className="aspect-[16/10] bg-[#F1F5F9] overflow-hidden">
                  <SafeImage
                    src={cat.image}
                    alt={cat.name}
                    className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                    fallbackTitle={cat.name}
                  />
                </div>
                <div className="p-6 flex-1 flex flex-col">
                  <div className="flex items-baseline justify-between gap-2 mb-2">
                    <h2 className="text-lg font-semibold text-[#0F172A] group-hover:text-[#1D4ED8] transition-colors">
                      {cat.name}
                    </h2>
                    <span className="text-xs font-mono-num text-[#64748B]">
                      {count} produit(s)
                    </span>
                  </div>
                  <p className="text-sm text-[#475569] leading-relaxed">{cat.description}</p>
                </div>
              </button>
            </MotionReveal>
          );
        })}
      </div>
    </div>
  );
}
