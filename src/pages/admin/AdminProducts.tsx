import { useState } from 'react';
import { Download, Eye, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { useStore } from '../../hooks/useStore';
import { downloadCsv, formatFcfa, generateId, slugify } from '../../lib/format';
import { COMPONENT_STEPS } from '../../lib/pcCompatibility';
import { ComponentType, PcComponentSpecs, Product, ProductSpec } from '../../types';
import { Modal, SafeImage } from '../../components/ui/Primitives';
import { MEDIA } from '../../lib/seedData';

function createEmptyProduct(categoryId: string, brandId: string): Product {
  return {
    id: generateId(),
    name: '',
    slug: '',
    shortDescription: '',
    description: '',
    priceFcfa: 0,
    promoPriceFcfa: null,
    images: [MEDIA.laptops],
    categoryId,
    brandId,
    reference: '',
    sku: `LT-${Math.floor(1000 + Math.random() * 9000)}`,
    stockQuantity: 1,
    lowStockThreshold: 2,
    specifications: [
      { id: generateId(), label: 'Garantie', value: '12 mois atelier Abidjan' },
    ],
    isPublished: true,
    isFeatured: false,
    popularityScore: 50,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

export function AdminProducts() {
  const { db, upsertProduct, deleteProduct, toast } = useStore();
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'low' | 'draft'>('all');
  const [editing, setEditing] = useState<Product | null>(null);
  const [imageInput, setImageInput] = useState('');

  const filtered = db.products.filter((p) => {
    if (catFilter && p.categoryId !== catFilter) return false;
    if (statusFilter === 'low' && p.stockQuantity > p.lowStockThreshold) return false;
    if (statusFilter === 'draft' && p.isPublished) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return `${p.name} ${p.sku} ${p.reference}`.toLowerCase().includes(q);
  });

  const handleExportCsv = () => {
    downloadCsv(
      `catalogue-lagunetech-${new Date().toISOString().slice(0, 10)}.csv`,
      ['SKU', 'Reference', 'Nom', 'Categorie', 'Marque', 'Type PC', 'Prix FCFA', 'Promo FCFA', 'Stock', 'Publie'],
      filtered.map((p) => [
        p.sku,
        p.reference,
        p.name,
        db.categories.find((c) => c.id === p.categoryId)?.name ?? '',
        db.brands.find((b) => b.id === p.brandId)?.name ?? '',
        p.componentType ?? '',
        p.priceFcfa,
        p.promoPriceFcfa ?? '',
        p.stockQuantity,
        p.isPublished ? 'Oui' : 'Non',
      ])
    );
    toast('Export CSV du catalogue généré.');
  };

  const patchPcSpecs = (patch: Partial<PcComponentSpecs>) => {
    if (!editing) return;
    setEditing({
      ...editing,
      pcSpecs: { ...(editing.pcSpecs ?? {}), ...patch },
    });
  };

  const openEdit = (p: Product) => {
    setEditing({ ...p, specifications: p.specifications.map((s) => ({ ...s })) });
    setImageInput(p.images.join('\n'));
  };

  const openNew = () => {
    const fresh = createEmptyProduct(db.categories[0]?.id || '', db.brands[0]?.id || '');
    setEditing(fresh);
    setImageInput(fresh.images.join('\n'));
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    if (!editing.name.trim() || editing.priceFcfa <= 0) {
      toast('Nom et prix FCFA valides requis.', 'error');
      return;
    }
    try {
      const images = imageInput
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean);
      upsertProduct({
        ...editing,
        slug: editing.slug.trim() || slugify(editing.name),
        images: images.length > 0 ? images : [MEDIA.laptops],
        promoPriceFcfa:
          editing.promoPriceFcfa && editing.promoPriceFcfa > 0 ? editing.promoPriceFcfa : null,
      });
      setEditing(null);
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Erreur lors de la sauvegarde.', 'error');
    }
  };

  const addSpec = () => {
    if (!editing) return;
    setEditing({
      ...editing,
      specifications: [...editing.specifications, { id: generateId(), label: '', value: '' }],
    });
  };

  const updateSpec = (idx: number, patch: Partial<ProductSpec>) => {
    if (!editing) return;
    const next = editing.specifications.map((s, i) => (i === idx ? { ...s, ...patch } : s));
    setEditing({ ...editing, specifications: next });
  };

  const removeSpec = (idx: number) => {
    if (!editing) return;
    setEditing({ ...editing, specifications: editing.specifications.filter((_, i) => i !== idx) });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#0F172A]">Produits</h1>
          <p className="text-sm text-[#64748B] mt-0.5">
            {db.products.length} référence(s) en base de données.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Nom, SKU, réf..."
              className="pl-9 pr-3 py-2 text-sm bg-white border border-[#CBD5E1] rounded-lg w-44"
            />
          </div>
          <select
            value={catFilter}
            onChange={(e) => setCatFilter(e.target.value)}
            className="px-3 py-2 text-sm bg-white border border-[#CBD5E1] rounded-lg"
          >
            <option value="">Toutes catégories</option>
            {db.categories.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | 'low' | 'draft')}
            className="px-3 py-2 text-sm bg-white border border-[#CBD5E1] rounded-lg"
          >
            <option value="all">Tous statuts</option>
            <option value="low">Stock faible / rupture</option>
            <option value="draft">Brouillons</option>
          </select>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] text-[#0F172A] text-sm font-medium cursor-pointer whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            CSV
          </button>
          <button
            type="button"
            onClick={openNew}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-sm font-medium cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>Ajouter un produit</span>
          </button>
        </div>
      </div>

      <div className="bg-white border border-[#E2E8F0] rounded-[12px] overflow-x-auto">
        <table className="w-full text-sm text-left min-w-[820px]">
          <thead className="bg-[#F8FAFC] text-xs font-semibold text-[#475569] border-b border-[#E2E8F0]">
            <tr>
              <th className="px-4 py-3">Produit</th>
              <th className="px-4 py-3">Catégorie</th>
              <th className="px-4 py-3">SKU</th>
              <th className="px-4 py-3 text-right">Prix FCFA</th>
              <th className="px-4 py-3 text-right">Stock</th>
              <th className="px-4 py-3">Statut</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E2E8F0]">
            {filtered.map((p) => {
              const cat = db.categories.find((c) => c.id === p.categoryId)?.name ?? '—';
              const low = p.stockQuantity <= p.lowStockThreshold;
              return (
                <tr key={p.id} className="hover:bg-[#F8FAFC]">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-9 rounded bg-[#F1F5F9] overflow-hidden shrink-0">
                        <SafeImage src={p.images[0] || ''} alt={p.name} className="w-full h-full object-cover" />
                      </div>
                      <div className="min-w-0">
                        <div className="font-medium text-[#0F172A] truncate max-w-[240px]">{p.name}</div>
                        <div className="text-xs text-[#64748B]">
                          {p.isFeatured ? 'Mis en avant · ' : ''}{p.reference}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-[#475569]">{cat}</td>
                  <td className="px-4 py-3 font-mono-num text-xs text-[#475569]">{p.sku}</td>
                  <td className="px-4 py-3 text-right font-mono-num">
                    <div className="text-[#0F172A] font-medium">{formatFcfa(p.promoPriceFcfa ?? p.priceFcfa)}</div>
                    {p.promoPriceFcfa && (
                      <div className="text-[11px] text-[#64748B] line-through">{formatFcfa(p.priceFcfa)}</div>
                    )}
                  </td>
                  <td className={`px-4 py-3 text-right font-mono-num font-medium ${low ? 'text-[#B91C1C]' : 'text-[#0F172A]'}`}>
                    {p.stockQuantity}
                  </td>
                  <td className="px-4 py-3">
                    <span className={p.isPublished ? 'text-[#15803D] text-xs font-medium' : 'text-[#64748B] text-xs'}>
                      {p.isPublished ? 'Publié' : 'Brouillon'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => upsertProduct({ ...p, isPublished: !p.isPublished })}
                      title="Publier / Dépublier"
                      className="p-1.5 text-[#475569] hover:text-[#1D4ED8] cursor-pointer"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => openEdit(p)}
                      title="Modifier"
                      className="p-1.5 text-[#475569] hover:text-[#0F172A] cursor-pointer"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteProduct(p.id)}
                      title="Supprimer"
                      className="p-1.5 text-[#475569] hover:text-[#B91C1C] cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <Modal
        open={editing !== null}
        onClose={() => setEditing(null)}
        title={editing && db.products.some((p) => p.id === editing.id) ? 'Modifier le produit' : 'Nouveau produit'}
        maxWidth="max-w-3xl"
      >
        {editing && (
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#475569] mb-1">Nom *</label>
                <input
                  required
                  value={editing.name}
                  onChange={(e) => setEditing({ ...editing, name: e.target.value, slug: slugify(e.target.value) })}
                  className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#475569] mb-1">Slug SEO</label>
                <input
                  value={editing.slug}
                  onChange={(e) => setEditing({ ...editing, slug: e.target.value })}
                  className="w-full px-3 py-2 text-sm font-mono-num border border-[#CBD5E1] rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#475569] mb-1">Catégorie</label>
                <select
                  value={editing.categoryId}
                  onChange={(e) => setEditing({ ...editing, categoryId: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg bg-white"
                >
                  {db.categories.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#475569] mb-1">Marque</label>
                <select
                  value={editing.brandId}
                  onChange={(e) => setEditing({ ...editing, brandId: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg bg-white"
                >
                  {db.brands.map((b) => (
                    <option key={b.id} value={b.id}>{b.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#475569] mb-1">Prix (FCFA) *</label>
                <input
                  type="number"
                  required
                  min={1}
                  value={editing.priceFcfa}
                  onChange={(e) => setEditing({ ...editing, priceFcfa: Math.round(Number(e.target.value)) })}
                  className="w-full px-3 py-2 text-sm font-mono-num border border-[#CBD5E1] rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#475569] mb-1">Prix promo (FCFA, optionnel)</label>
                <input
                  type="number"
                  min={0}
                  value={editing.promoPriceFcfa ?? ''}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      promoPriceFcfa: e.target.value ? Math.round(Number(e.target.value)) : null,
                    })
                  }
                  className="w-full px-3 py-2 text-sm font-mono-num border border-[#CBD5E1] rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#475569] mb-1">SKU unique *</label>
                <input
                  required
                  value={editing.sku}
                  onChange={(e) => setEditing({ ...editing, sku: e.target.value })}
                  className="w-full px-3 py-2 text-sm font-mono-num border border-[#CBD5E1] rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#475569] mb-1">Référence constructeur</label>
                <input
                  value={editing.reference}
                  onChange={(e) => setEditing({ ...editing, reference: e.target.value })}
                  className="w-full px-3 py-2 text-sm font-mono-num border border-[#CBD5E1] rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#475569] mb-1">Stock disponible</label>
                <input
                  type="number"
                  min={0}
                  value={editing.stockQuantity}
                  onChange={(e) => setEditing({ ...editing, stockQuantity: Math.round(Number(e.target.value)) })}
                  className="w-full px-3 py-2 text-sm font-mono-num border border-[#CBD5E1] rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#475569] mb-1">Seuil alerte stock</label>
                <input
                  type="number"
                  min={0}
                  value={editing.lowStockThreshold}
                  onChange={(e) => setEditing({ ...editing, lowStockThreshold: Math.round(Number(e.target.value)) })}
                  className="w-full px-3 py-2 text-sm font-mono-num border border-[#CBD5E1] rounded-lg"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#475569] mb-1">Description courte</label>
              <input
                required
                value={editing.shortDescription}
                onChange={(e) => setEditing({ ...editing, shortDescription: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#475569] mb-1">Description détaillée</label>
              <textarea
                rows={3}
                required
                value={editing.description}
                onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#475569] mb-1">URLs des images (une par ligne)</label>
              <textarea
                rows={2}
                value={imageInput}
                onChange={(e) => setImageInput(e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono-num border border-[#CBD5E1] rounded-lg"
              />
            </div>

            {/* Structured PC Configurator Compatibility */}
            <div className="space-y-3 pt-3 border-t border-[#E2E8F0]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#0F172A]">
                  Compatibilité Configurateur PC (optionnel)
                </span>
                <select
                  value={editing.componentType ?? ''}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      componentType: (e.target.value || undefined) as ComponentType | undefined,
                      pcSpecs: e.target.value ? editing.pcSpecs ?? {} : undefined,
                    })
                  }
                  className="px-3 py-1.5 text-xs border border-[#CBD5E1] rounded-lg bg-white"
                >
                  <option value="">Non éligible au configurateur</option>
                  {COMPONENT_STEPS.map((s) => (
                    <option key={s.type} value={s.type}>{s.shortLabel}</option>
                  ))}
                </select>
              </div>

              {editing.componentType && (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 bg-[#F8FAFC] p-3 rounded-lg text-xs">
                  {(editing.componentType === 'cpu' || editing.componentType === 'motherboard') && (
                    <label className="space-y-1">
                      <span className="text-[#475569]">Socket</span>
                      <input
                        value={editing.pcSpecs?.socket ?? ''}
                        onChange={(e) => patchPcSpecs({ socket: e.target.value.trim() || undefined })}
                        placeholder="AM5 / LGA1700"
                        className="w-full px-2.5 py-1.5 bg-white border border-[#CBD5E1] rounded font-mono-num"
                      />
                    </label>
                  )}
                  {(editing.componentType === 'motherboard' || editing.componentType === 'ram') && (
                    <label className="space-y-1">
                      <span className="text-[#475569]">Norme RAM</span>
                      <select
                        value={editing.pcSpecs?.ramType ?? ''}
                        onChange={(e) =>
                          patchPcSpecs({ ramType: (e.target.value || undefined) as 'DDR4' | 'DDR5' | undefined })
                        }
                        className="w-full px-2.5 py-1.5 bg-white border border-[#CBD5E1] rounded"
                      >
                        <option value="">—</option>
                        <option value="DDR4">DDR4</option>
                        <option value="DDR5">DDR5</option>
                      </select>
                    </label>
                  )}
                  {editing.componentType === 'motherboard' && (
                    <label className="space-y-1">
                      <span className="text-[#475569]">Format</span>
                      <select
                        value={editing.pcSpecs?.formFactor ?? ''}
                        onChange={(e) =>
                          patchPcSpecs({ formFactor: (e.target.value || undefined) as 'ATX' | 'mATX' | 'ITX' | undefined })
                        }
                        className="w-full px-2.5 py-1.5 bg-white border border-[#CBD5E1] rounded"
                      >
                        <option value="">—</option>
                        <option value="ATX">ATX</option>
                        <option value="mATX">mATX</option>
                        <option value="ITX">ITX</option>
                      </select>
                    </label>
                  )}
                  {(editing.componentType === 'cpu' || editing.componentType === 'gpu' || editing.componentType === 'cooler') && (
                    <label className="space-y-1">
                      <span className="text-[#475569]">TDP (W)</span>
                      <input
                        type="number"
                        min={0}
                        value={editing.pcSpecs?.tdpWatts ?? ''}
                        onChange={(e) =>
                          patchPcSpecs({ tdpWatts: e.target.value ? Math.round(Number(e.target.value)) : undefined })
                        }
                        className="w-full px-2.5 py-1.5 bg-white border border-[#CBD5E1] rounded font-mono-num"
                      />
                    </label>
                  )}
                  {editing.componentType === 'gpu' && (
                    <>
                      <label className="space-y-1">
                        <span className="text-[#475569]">Longueur GPU (mm)</span>
                        <input
                          type="number"
                          min={0}
                          value={editing.pcSpecs?.gpuLengthMm ?? ''}
                          onChange={(e) =>
                            patchPcSpecs({ gpuLengthMm: e.target.value ? Math.round(Number(e.target.value)) : undefined })
                          }
                          className="w-full px-2.5 py-1.5 bg-white border border-[#CBD5E1] rounded font-mono-num"
                        />
                      </label>
                      <label className="space-y-1">
                        <span className="text-[#475569]">PSU conseillée (W)</span>
                        <input
                          type="number"
                          min={0}
                          value={editing.pcSpecs?.recommendedPsuWatts ?? ''}
                          onChange={(e) =>
                            patchPcSpecs({ recommendedPsuWatts: e.target.value ? Math.round(Number(e.target.value)) : undefined })
                          }
                          className="w-full px-2.5 py-1.5 bg-white border border-[#CBD5E1] rounded font-mono-num"
                        />
                      </label>
                    </>
                  )}
                  {editing.componentType === 'psu' && (
                    <label className="space-y-1">
                      <span className="text-[#475569]">Puissance PSU (W)</span>
                      <input
                        type="number"
                        min={0}
                        value={editing.pcSpecs?.psuWatts ?? ''}
                        onChange={(e) =>
                          patchPcSpecs({ psuWatts: e.target.value ? Math.round(Number(e.target.value)) : undefined })
                        }
                        className="w-full px-2.5 py-1.5 bg-white border border-[#CBD5E1] rounded font-mono-num"
                      />
                    </label>
                  )}
                  {editing.componentType === 'case' && (
                    <>
                      <label className="space-y-1">
                        <span className="text-[#475569]">GPU max (mm)</span>
                        <input
                          type="number"
                          min={0}
                          value={editing.pcSpecs?.maxGpuLengthMm ?? ''}
                          onChange={(e) =>
                            patchPcSpecs({ maxGpuLengthMm: e.target.value ? Math.round(Number(e.target.value)) : undefined })
                          }
                          className="w-full px-2.5 py-1.5 bg-white border border-[#CBD5E1] rounded font-mono-num"
                        />
                      </label>
                      <label className="space-y-1">
                        <span className="text-[#475569]">Ventirad max (mm)</span>
                        <input
                          type="number"
                          min={0}
                          value={editing.pcSpecs?.maxCoolerHeightMm ?? ''}
                          onChange={(e) =>
                            patchPcSpecs({ maxCoolerHeightMm: e.target.value ? Math.round(Number(e.target.value)) : undefined })
                          }
                          className="w-full px-2.5 py-1.5 bg-white border border-[#CBD5E1] rounded font-mono-num"
                        />
                      </label>
                    </>
                  )}
                  {editing.componentType === 'cooler' && (
                    <label className="space-y-1">
                      <span className="text-[#475569]">Hauteur (mm)</span>
                      <input
                        type="number"
                        min={0}
                        value={editing.pcSpecs?.coolerHeightMm ?? ''}
                        onChange={(e) =>
                          patchPcSpecs({ coolerHeightMm: e.target.value ? Math.round(Number(e.target.value)) : undefined })
                        }
                        className="w-full px-2.5 py-1.5 bg-white border border-[#CBD5E1] rounded font-mono-num"
                      />
                    </label>
                  )}
                  {editing.componentType === 'cpu' && (
                    <label className="flex items-center gap-2 pt-4 col-span-2">
                      <input
                        type="checkbox"
                        checked={Boolean(editing.pcSpecs?.integratedGraphics)}
                        onChange={(e) => patchPcSpecs({ integratedGraphics: e.target.checked })}
                        className="accent-[#1D4ED8]"
                      />
                      <span className="text-[#0F172A]">Puce graphique intégrée (iGPU)</span>
                    </label>
                  )}
                </div>
              )}
            </div>

            <div className="space-y-2 pt-2 border-t border-[#E2E8F0]">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#0F172A]">Caractéristiques techniques</span>
                <button type="button" onClick={addSpec} className="text-xs text-[#1D4ED8] hover:underline cursor-pointer">
                  + Ajouter une ligne
                </button>
              </div>
              {editing.specifications.map((spec, idx) => (
                <div key={spec.id} className="flex gap-2">
                  <input
                    value={spec.label}
                    onChange={(e) => updateSpec(idx, { label: e.target.value })}
                    placeholder="Ex. Processeur"
                    className="w-2/5 px-3 py-1.5 text-xs border border-[#CBD5E1] rounded-lg"
                  />
                  <input
                    value={spec.value}
                    onChange={(e) => updateSpec(idx, { value: e.target.value })}
                    placeholder="Ex. Intel Core i7-13700H"
                    className="flex-1 px-3 py-1.5 text-xs border border-[#CBD5E1] rounded-lg"
                  />
                  <button
                    type="button"
                    onClick={() => removeSpec(idx)}
                    className="p-1.5 text-[#64748B] hover:text-[#B91C1C] cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>

            <div className="flex items-center gap-6 pt-2">
              <label className="flex items-center gap-2 text-sm text-[#0F172A] cursor-pointer">
                <input
                  type="checkbox"
                  checked={editing.isPublished}
                  onChange={(e) => setEditing({ ...editing, isPublished: e.target.checked })}
                  className="accent-[#1D4ED8]"
                />
                Publié sur la boutique
              </label>
              <label className="flex items-center gap-2 text-sm text-[#0F172A] cursor-pointer">
                <input
                  type="checkbox"
                  checked={editing.isFeatured}
                  onChange={(e) => setEditing({ ...editing, isFeatured: e.target.checked })}
                  className="accent-[#1D4ED8]"
                />
                Produit mis en avant
              </label>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-[#E2E8F0]">
              <button type="button" onClick={() => setEditing(null)} className="px-4 py-2 rounded-lg border border-[#CBD5E1] text-sm cursor-pointer">
                Annuler
              </button>
              <button type="submit" className="px-5 py-2 rounded-lg bg-[#1D4ED8] text-white text-sm font-medium cursor-pointer">
                Enregistrer
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
