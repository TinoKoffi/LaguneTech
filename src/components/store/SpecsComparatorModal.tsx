import { useMemo, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { useStore } from '../../hooks/useStore';
import { formatFcfa, getEffectivePrice } from '../../lib/format';
import { inferComponentType } from '../../lib/pcCompatibility';
import { Product } from '../../types';
import { Modal, SafeImage } from '../ui/Primitives';

interface SpecRow {
  label: string;
  values: string[];
  hasDifference: boolean;
  bestIndex: number | null;
}

function parseLeadingNumber(val: string): number | null {
  const cleaned = val.replace(/\s/g, '').replace(',', '.');
  const match = cleaned.match(/^(\d+(\.\d+)?)/);
  return match ? Number(match[1]) : null;
}

function getBestIndex(label: string, values: string[]): number | null {
  const lower = label.toLowerCase();
  const higherBetter =
    lower.includes('cœurs') ||
    lower.includes('boost') ||
    lower.includes('mémoire vidéo') ||
    lower.includes('capacité') ||
    lower.includes('fréquence') ||
    lower.includes('lecture') ||
    lower.includes('écriture') ||
    lower.includes('puissance') ||
    lower.includes('slots m.2') ||
    lower.includes('cache');
  const lowerBetter = lower.includes('tdp');

  if (!higherBetter && !lowerBetter) return null;

  const nums = values.map((v) => (v === '—' ? null : parseLeadingNumber(v)));
  const valid = nums.filter((n): n is number => n !== null);
  if (valid.length < 2) return null;

  const target = lowerBetter ? Math.min(...valid) : Math.max(...valid);
  const matches = nums.filter((n) => n === target).length;
  if (matches === valid.length) return null; // tie across all items

  return nums.findIndex((n) => n === target);
}

export function SpecsComparatorModal({
  open,
  onClose,
  products,
  onRemove,
  onClear,
}: {
  open: boolean;
  onClose: () => void;
  products: Product[];
  onRemove: (productId: string) => void;
  onClear: () => void;
}) {
  const { db, addToCart, navigate } = useStore();
  const [diffOnly, setDiffOnly] = useState(false);

  const lowestPrice = useMemo(() => {
    if (products.length < 2) return null;
    const prices = products.map((p) => getEffectivePrice(p.priceFcfa, p.promoPriceFcfa));
    const min = Math.min(...prices);
    return prices.every((v) => v === min) ? null : min;
  }, [products]);

  const mixedTypes = useMemo(() => {
    const types = new Set(products.map((p) => inferComponentType(p) ?? 'other'));
    return types.size > 1;
  }, [products]);

  const rows: SpecRow[] = useMemo(() => {
    const orderedLabels: string[] = [];
    const seen = new Set<string>();

    for (const p of products) {
      for (const s of p.specifications) {
        if (!seen.has(s.label)) {
          seen.add(s.label);
          orderedLabels.push(s.label);
        }
      }
    }

    return orderedLabels
      .map((label) => {
        const values = products.map(
          (p) => p.specifications.find((s) => s.label === label)?.value ?? '—'
        );
        const unique = new Set(values.map((v) => v.trim().toLowerCase()));
        const hasDifference = unique.size > 1;
        return {
          label,
          values,
          hasDifference,
          bestIndex: hasDifference ? getBestIndex(label, values) : null,
        };
      })
      .filter((row) => (diffOnly ? row.hasDifference : true));
  }, [products, diffOnly]);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Comparateur de spécifications (${products.length})`}
      maxWidth="max-w-5xl"
    >
      {products.length === 0 ? (
        <p className="text-sm text-[#475569] py-6 text-center">
          Sélectionnez au moins 2 composants dans le catalogue pour comparer leurs fiches techniques.
        </p>
      ) : (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#E2E8F0]">
            <label className="inline-flex items-center gap-2 text-sm text-[#0F172A] cursor-pointer">
              <input
                type="checkbox"
                checked={diffOnly}
                onChange={(e) => setDiffOnly(e.target.checked)}
                className="accent-[#1D4ED8]"
              />
              <span>Afficher uniquement les différences</span>
            </label>
            <div className="flex items-center gap-4 text-xs">
              {mixedTypes && (
                <span className="text-[#B45309]">
                  Types différents sélectionnés : certaines lignes peuvent être absentes.
                </span>
              )}
              <button
                type="button"
                onClick={onClear}
                className="text-[#64748B] hover:text-[#B91C1C] cursor-pointer"
              >
                Tout retirer
              </button>
            </div>
          </div>

          <div className="overflow-x-auto -mx-2 px-2">
            <table className="w-full text-sm border-collapse min-w-[640px]">
              <thead>
                <tr className="border-b border-[#E2E8F0]">
                  <th className="text-left align-top py-4 pr-4 w-44 text-xs font-semibold text-[#64748B] sticky left-0 bg-white z-10">
                    Critère
                  </th>
                  {products.map((p) => {
                    const brand = db.brands.find((b) => b.id === p.brandId)?.name ?? '';
                    const effPrice = getEffectivePrice(p.priceFcfa, p.promoPriceFcfa);
                    const isLowest = lowestPrice !== null && effPrice === lowestPrice;
                    const inStock = p.stockQuantity > 0;
                    return (
                      <th key={p.id} className="text-left align-top py-4 px-3 min-w-[200px] font-normal">
                        <div className="space-y-2.5">
                          <div className="flex items-start justify-between gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                onClose();
                                navigate({ page: 'product', slug: p.slug });
                              }}
                              className="w-24 h-16 rounded-lg overflow-hidden bg-[#F1F5F9] shrink-0 cursor-pointer"
                            >
                              <SafeImage
                                src={p.images[0] || ''}
                                alt={p.name}
                                className="w-full h-full object-cover"
                                fallbackTitle={p.name}
                              />
                            </button>
                            <button
                              type="button"
                              onClick={() => onRemove(p.id)}
                              aria-label={`Retirer ${p.name}`}
                              className="p-1.5 rounded-lg text-[#64748B] hover:text-[#B91C1C] hover:bg-[#F8FAFC] cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                          <div>
                            <div className="text-xs text-[#64748B]">
                              {brand} · <span className="font-mono-num">{p.reference}</span>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                onClose();
                                navigate({ page: 'product', slug: p.slug });
                              }}
                              className="text-left text-sm font-semibold text-[#0F172A] hover:text-[#1D4ED8] mt-0.5 line-clamp-2 cursor-pointer"
                            >
                              {p.name}
                            </button>
                          </div>
                          <div className="pt-1">
                            <div className="font-mono-num font-bold text-[#0F172A]">
                              {formatFcfa(effPrice)}
                            </div>
                            {isLowest && (
                              <div className="text-[11px] font-medium text-[#15803D]">
                                Prix le plus bas
                              </div>
                            )}
                            <div className={`text-[11px] mt-0.5 ${inStock ? 'text-[#475569]' : 'text-[#B91C1C]'}`}>
                              {inStock ? `${p.stockQuantity} en stock` : 'Rupture'}
                            </div>
                          </div>
                          <button
                            type="button"
                            disabled={!inStock}
                            onClick={() => addToCart(p.id, 1)}
                            className="inline-flex items-center justify-center gap-1.5 w-full py-2 px-3 rounded-lg bg-[#0F172A] hover:bg-[#1D4ED8] disabled:bg-[#E2E8F0] disabled:text-[#64748B] text-white text-xs font-medium cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            Ajouter au panier
                          </button>
                        </div>
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9]">
                {rows.length === 0 ? (
                  <tr>
                    <td
                      colSpan={products.length + 1}
                      className="py-8 text-center text-sm text-[#64748B]"
                    >
                      Aucune différence détectée entre ces références.
                    </td>
                  </tr>
                ) : (
                  rows.map((row) => (
                    <tr
                      key={row.label}
                      className={row.hasDifference ? 'bg-[#EFF6FF]/45' : 'bg-white'}
                    >
                      <td className="py-3 pr-4 text-xs font-semibold text-[#475569] sticky left-0 bg-inherit">
                        {row.label}
                      </td>
                      {row.values.map((val, idx) => {
                        const isBest = row.bestIndex === idx;
                        return (
                          <td key={`${row.label}-${idx}`} className="py-3 px-3 text-xs text-[#0F172A]">
                            <span className={isBest ? 'font-semibold text-[#1D4ED8]' : ''}>
                              {val}
                            </span>
                            {isBest && (
                              <span className="block text-[10px] text-[#1D4ED8] mt-0.5">
                                {row.label.toLowerCase().includes('tdp')
                                  ? 'Plus économe'
                                  : 'Plus élevé'}
                              </span>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </Modal>
  );
}
