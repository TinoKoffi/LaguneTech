import { useState } from 'react';
import { ArrowDown, ArrowUp, Pencil, Plus, Trash2 } from 'lucide-react';
import { useStore } from '../../hooks/useStore';
import { generateId, slugify } from '../../lib/format';
import { Category } from '../../types';
import { Modal, SafeImage } from '../../components/ui/Primitives';
import { MEDIA } from '../../lib/seedData';

export function AdminCategories() {
  const { db, upsertCategory, deleteCategory, toast } = useStore();
  const [editing, setEditing] = useState<Category | null>(null);

  const sorted = [...db.categories].sort((a, b) => a.sortOrder - b.sortOrder);

  const openNew = () =>
    setEditing({
      id: generateId(),
      name: '',
      slug: '',
      description: '',
      image: MEDIA.components,
      isActive: true,
      sortOrder: sorted.length + 1,
    });

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !editing.name.trim()) return;
    upsertCategory({
      ...editing,
      slug: editing.slug.trim() || slugify(editing.name),
    });
    setEditing(null);
  };

  const move = (idx: number, dir: -1 | 1) => {
    const target = sorted[idx + dir];
    const current = sorted[idx];
    if (!target || !current) return;
    upsertCategory({ ...current, sortOrder: target.sortOrder });
    upsertCategory({ ...target, sortOrder: current.sortOrder });
  };

  const handleDelete = (id: string) => {
    try {
      deleteCategory(id);
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Erreur', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#0F172A]">Catégories</h1>
          <p className="text-sm text-[#64748B] mt-0.5">
            Organisez l’arborescence et l’ordre d’affichage sur la boutique publique.
          </p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#1D4ED8] text-white text-sm font-medium cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Nouvelle catégorie
        </button>
      </div>

      <div className="bg-white border border-[#E2E8F0] rounded-[12px] overflow-x-auto">
        <table className="w-full text-sm text-left min-w-[700px]">
          <thead className="bg-[#F8FAFC] text-xs font-semibold text-[#475569] border-b border-[#E2E8F0]">
            <tr>
              <th className="px-4 py-3">Catégorie</th>
              <th className="px-4 py-3">Slug</th>
              <th className="px-4 py-3 text-right">Produits</th>
              <th className="px-4 py-3">Statut</th>
              <th className="px-4 py-3 text-right">Ordre</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E2E8F0]">
            {sorted.map((cat, idx) => {
              const count = db.products.filter((p) => p.categoryId === cat.id).length;
              return (
                <tr key={cat.id} className="hover:bg-[#F8FAFC]">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-9 rounded bg-[#F1F5F9] overflow-hidden shrink-0">
                        <SafeImage src={cat.image} alt={cat.name} className="w-full h-full object-cover" />
                      </div>
                      <div>
                        <div className="font-medium text-[#0F172A]">{cat.name}</div>
                        <div className="text-xs text-[#64748B] line-clamp-1 max-w-xs">{cat.description}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 font-mono-num text-xs text-[#475569]">{cat.slug}</td>
                  <td className="px-4 py-3 text-right font-mono-num">{count}</td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => upsertCategory({ ...cat, isActive: !cat.isActive })}
                      className={`text-xs font-medium cursor-pointer ${cat.isActive ? 'text-[#15803D]' : 'text-[#64748B]'}`}
                    >
                      {cat.isActive ? 'Active' : 'Masquée'}
                    </button>
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <button type="button" onClick={() => move(idx, -1)} disabled={idx === 0} className="p-1 text-[#475569] disabled:opacity-30 cursor-pointer">
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button type="button" onClick={() => move(idx, 1)} disabled={idx === sorted.length - 1} className="p-1 text-[#475569] disabled:opacity-30 cursor-pointer">
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <button type="button" onClick={() => setEditing({ ...cat })} className="p-1.5 text-[#475569] hover:text-[#0F172A] cursor-pointer">
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button type="button" onClick={() => handleDelete(cat.id)} className="p-1.5 text-[#475569] hover:text-[#B91C1C] cursor-pointer">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <Modal open={editing !== null} onClose={() => setEditing(null)} title="Catégorie" maxWidth="max-w-lg">
        {editing && (
          <form onSubmit={handleSave} className="space-y-4">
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
              <label className="block text-xs font-medium text-[#475569] mb-1">Slug</label>
              <input
                value={editing.slug}
                onChange={(e) => setEditing({ ...editing, slug: e.target.value })}
                className="w-full px-3 py-2 text-sm font-mono-num border border-[#CBD5E1] rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#475569] mb-1">Description</label>
              <textarea
                rows={2}
                value={editing.description}
                onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#475569] mb-1">URL image</label>
              <input
                value={editing.image}
                onChange={(e) => setEditing({ ...editing, image: e.target.value })}
                className="w-full px-3 py-2 text-xs font-mono-num border border-[#CBD5E1] rounded-lg"
              />
            </div>
            <label className="flex items-center gap-2 text-sm cursor-pointer">
              <input
                type="checkbox"
                checked={editing.isActive}
                onChange={(e) => setEditing({ ...editing, isActive: e.target.checked })}
                className="accent-[#1D4ED8]"
              />
              Publier cette catégorie
            </label>
            <div className="flex justify-end gap-3 pt-3 border-t border-[#E2E8F0]">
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
