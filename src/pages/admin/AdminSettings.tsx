import { ChangeEvent, useMemo, useRef, useState } from 'react';
import { Download, Plus, RotateCcw, Search, Trash2, Upload } from 'lucide-react';
import { useStore } from '../../hooks/useStore';
import { downloadCsv, formatDateTime, generateId } from '../../lib/format';
import { Modal } from '../../components/ui/Primitives';
import { DeliveryZone, SiteSettings, StoreDatabase } from '../../types';

export function AdminSettings() {
  const { db, updateSettings, resetDemoData, importDatabase, toast } = useStore();
  const [tab, setTab] = useState<'general' | 'delivery' | 'legal' | 'logs'>('general');
  const [settings, setSettings] = useState<SiteSettings>({ ...db.settings });
  const [zones, setZones] = useState<DeliveryZone[]>(() => db.deliveryZones.map((z) => ({ ...z })));
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [logSearch, setLogSearch] = useState('');
  const [logActionFilter, setLogActionFilter] = useState('all');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const uniqueLogActions = useMemo(
    () => Array.from(new Set(db.activityLogs.map((l) => l.action))).sort(),
    [db.activityLogs]
  );

  const filteredLogs = useMemo(() => {
    const q = logSearch.trim().toLowerCase();
    return db.activityLogs.filter((log) => {
      if (logActionFilter !== 'all' && log.action !== logActionFilter) return false;
      if (
        q &&
        !`${log.actorName} ${log.action} ${log.entityType} ${log.entityLabel} ${log.details}`
          .toLowerCase()
          .includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [db.activityLogs, logSearch, logActionFilter]);

  const handleConfirmReset = () => {
    const seeded = resetDemoData();
    setSettings({ ...seeded.settings });
    setZones(seeded.deliveryZones.map((z) => ({ ...z })));
    setConfirmResetOpen(false);
  };

  const handleExportLogsCsv = () => {
    downloadCsv(
      `journal-activite-lagunetech-${new Date().toISOString().slice(0, 10)}.csv`,
      ['Date', 'Acteur', 'Rôle', 'Action', 'Type entité', 'Entité', 'Détails'],
      filteredLogs.map((l) => [
        formatDateTime(l.createdAt),
        l.actorName,
        l.actorRole,
        l.action,
        l.entityType,
        l.entityLabel,
        l.details,
      ])
    );
    toast('Journal d’activité exporté en CSV.');
  };

  const saveAll = () => {
    updateSettings(settings, zones);
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(db, null, 2)], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `lagunetech-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast('Sauvegarde JSON exportée.');
  };

  const handleImportJson = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as Partial<StoreDatabase>;
      if (
        !parsed ||
        typeof parsed !== 'object' ||
        !Array.isArray(parsed.products) ||
        !Array.isArray(parsed.orders) ||
        !parsed.settings ||
        typeof parsed.settings !== 'object'
      ) {
        toast('Fichier de sauvegarde JSON invalide ou incomplet.', 'error');
        return;
      }
      const nextZones = Array.isArray(parsed.deliveryZones)
        ? parsed.deliveryZones
        : db.deliveryZones;
      const merged: StoreDatabase = {
        ...db,
        ...parsed,
        deliveryZones: nextZones,
      } as StoreDatabase;
      importDatabase(merged);
      setSettings({ ...merged.settings });
      setZones(nextZones.map((z) => ({ ...z })));
    } catch {
      toast('Impossible de lire ce fichier JSON.', 'error');
    }
  };

  const addZone = () => {
    setZones((prev) => [
      ...prev,
      {
        id: generateId(),
        name: 'Nouvelle commune / ville',
        region: 'Intérieur',
        feeFcfa: 4000,
        estimatedDelay: '48 à 72 h',
        isActive: true,
      },
    ]);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#0F172A]">Paramètres généraux</h1>
          <p className="text-sm text-[#64748B] mt-0.5">
            Coordonnées boutique, zones de livraison FCFA, sauvegardes JSON, textes légaux et journal d’activité.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleImportJson}
            className="hidden"
          />
          <button
            type="button"
            onClick={handleExportJson}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] text-xs font-medium text-[#0F172A] cursor-pointer whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            Exporter JSON
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] text-xs font-medium text-[#0F172A] cursor-pointer whitespace-nowrap shrink-0"
          >
            <Upload className="w-3.5 h-3.5" />
            Importer JSON
          </button>
          <button
            type="button"
            onClick={() => setConfirmResetOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] text-xs font-medium text-[#475569] cursor-pointer whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Réinitialiser
          </button>
          <button
            type="button"
            onClick={saveAll}
            className="px-4 py-2 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-medium cursor-pointer whitespace-nowrap shrink-0"
          >
            Enregistrer
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-1 p-1 bg-white border border-[#E2E8F0] rounded-lg w-fit">
        {([
          ['general', 'Boutique & SEO'],
          ['delivery', 'Zones de livraison'],
          ['legal', 'Pages légales'],
          ['logs', `Journal (${db.activityLogs.length})`],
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

      {tab === 'general' && (
        <div className="bg-white border border-[#E2E8F0] rounded-[12px] p-6 space-y-4 max-w-3xl">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#475569] mb-1">Nom de la boutique</label>
              <input value={settings.storeName} onChange={(e) => setSettings({ ...settings, storeName: e.target.value })} className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#475569] mb-1">Devise</label>
              <input value={settings.currency} disabled className="w-full px-3 py-2 text-sm font-mono-num border border-[#E2E8F0] bg-[#F8FAFC] rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#475569] mb-1">Téléphone (+225)</label>
              <input value={settings.phone} onChange={(e) => setSettings({ ...settings, phone: e.target.value })} className="w-full px-3 py-2 text-sm font-mono-num border border-[#CBD5E1] rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#475569] mb-1">E-mail de contact</label>
              <input value={settings.email} onChange={(e) => setSettings({ ...settings, email: e.target.value })} className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-[#475569] mb-1">Adresse physique</label>
            <input value={settings.address} onChange={(e) => setSettings({ ...settings, address: e.target.value })} className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg" />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#475569] mb-1">Description boutique</label>
            <textarea rows={2} value={settings.description} onChange={(e) => setSettings({ ...settings, description: e.target.value })} className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg" />
          </div>
          <div className="pt-3 border-t border-[#E2E8F0] space-y-3">
            <label className="flex items-center gap-2 text-sm cursor-pointer">
              <input
                type="checkbox"
                checked={settings.announcementEnabled}
                onChange={(e) => setSettings({ ...settings, announcementEnabled: e.target.checked })}
                className="accent-[#1D4ED8]"
              />
              Afficher le bandeau d’annonce en haut du site
            </label>
            <input
              value={settings.announcementText}
              onChange={(e) => setSettings({ ...settings, announcementText: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg"
            />
          </div>
          <div className="pt-3 border-t border-[#E2E8F0] grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#475569] mb-1">Titre SEO</label>
              <input value={settings.seoTitle} onChange={(e) => setSettings({ ...settings, seoTitle: e.target.value })} className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#475569] mb-1">Meta description SEO</label>
              <input value={settings.seoDescription} onChange={(e) => setSettings({ ...settings, seoDescription: e.target.value })} className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg" />
            </div>
          </div>
        </div>
      )}

      {tab === 'delivery' && (
        <div className="space-y-4">
          <button type="button" onClick={addZone} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0F172A] text-white text-xs font-medium cursor-pointer">
            <Plus className="w-3.5 h-3.5" />
            Ajouter une zone
          </button>
          <div className="bg-white border border-[#E2E8F0] rounded-[12px] overflow-x-auto">
            <table className="w-full text-sm text-left min-w-[720px]">
              <thead className="bg-[#F8FAFC] text-xs font-semibold text-[#475569] border-b border-[#E2E8F0]">
                <tr>
                  <th className="px-4 py-3">Commune / Ville</th>
                  <th className="px-4 py-3">Région</th>
                  <th className="px-4 py-3">Tarif (FCFA)</th>
                  <th className="px-4 py-3">Délai</th>
                  <th className="px-4 py-3">Active</th>
                  <th className="px-4 py-3 text-right">Suppr.</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {zones.map((z) => (
                  <tr key={z.id}>
                    <td className="px-4 py-2.5">
                      <input value={z.name} onChange={(e) => setZones((prev) => prev.map((x) => (x.id === z.id ? { ...x, name: e.target.value } : x)))} className="w-full px-2.5 py-1.5 text-xs border border-[#CBD5E1] rounded" />
                    </td>
                    <td className="px-4 py-2.5">
                      <input value={z.region} onChange={(e) => setZones((prev) => prev.map((x) => (x.id === z.id ? { ...x, region: e.target.value } : x)))} className="w-28 px-2.5 py-1.5 text-xs border border-[#CBD5E1] rounded" />
                    </td>
                    <td className="px-4 py-2.5">
                      <input type="number" min={0} value={z.feeFcfa} onChange={(e) => setZones((prev) => prev.map((x) => (x.id === z.id ? { ...x, feeFcfa: Math.round(Number(e.target.value)) } : x)))} className="w-24 px-2.5 py-1.5 text-xs font-mono-num border border-[#CBD5E1] rounded" />
                    </td>
                    <td className="px-4 py-2.5">
                      <input value={z.estimatedDelay} onChange={(e) => setZones((prev) => prev.map((x) => (x.id === z.id ? { ...x, estimatedDelay: e.target.value } : x)))} className="w-32 px-2.5 py-1.5 text-xs border border-[#CBD5E1] rounded" />
                    </td>
                    <td className="px-4 py-2.5">
                      <input type="checkbox" checked={z.isActive} onChange={(e) => setZones((prev) => prev.map((x) => (x.id === z.id ? { ...x, isActive: e.target.checked } : x)))} className="accent-[#1D4ED8]" />
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      <button type="button" onClick={() => setZones((prev) => prev.filter((x) => x.id !== z.id))} className="p-1 text-[#64748B] hover:text-[#B91C1C] cursor-pointer">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'legal' && (
        <div className="bg-white border border-[#E2E8F0] rounded-[12px] p-6 space-y-5 max-w-3xl">
          <div>
            <label className="block text-xs font-medium text-[#475569] mb-1">Texte À propos</label>
            <textarea rows={4} value={settings.aboutText} onChange={(e) => setSettings({ ...settings, aboutText: e.target.value })} className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg" />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#475569] mb-1">Conditions générales de vente (CGV)</label>
            <textarea rows={4} value={settings.termsText} onChange={(e) => setSettings({ ...settings, termsText: e.target.value })} className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg" />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#475569] mb-1">Politique de confidentialité</label>
            <textarea rows={4} value={settings.privacyText} onChange={(e) => setSettings({ ...settings, privacyText: e.target.value })} className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg" />
          </div>
        </div>
      )}

      {tab === 'logs' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
            <div className="flex flex-col sm:flex-row gap-2 flex-1">
              <div className="relative flex-1 max-w-sm">
                <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={logSearch}
                  onChange={(e) => setLogSearch(e.target.value)}
                  placeholder="Rechercher un acteur, une entité..."
                  className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-[#CBD5E1] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20 focus:border-[#1D4ED8]"
                />
              </div>
              <select
                value={logActionFilter}
                onChange={(e) => setLogActionFilter(e.target.value)}
                className="px-3 py-2 text-xs bg-white border border-[#CBD5E1] rounded-lg text-[#0F172A]"
              >
                <option value="all">Toutes les actions ({db.activityLogs.length})</option>
                {uniqueLogActions.map((act) => (
                  <option key={act} value={act}>
                    {act}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="button"
              onClick={handleExportLogsCsv}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0F172A] hover:bg-[#1E293B] text-white text-xs font-medium cursor-pointer self-start whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              Exporter CSV
            </button>
          </div>
          <div className="bg-white border border-[#E2E8F0] rounded-[12px] overflow-x-auto">
            <table className="w-full text-xs text-left min-w-[680px]">
              <thead className="bg-[#F8FAFC] font-semibold text-[#475569] border-b border-[#E2E8F0]">
                <tr>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Acteur</th>
                  <th className="px-4 py-3">Action</th>
                  <th className="px-4 py-3">Entité</th>
                  <th className="px-4 py-3">Détails</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {filteredLogs.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-[#64748B]">
                      Aucune entrée ne correspond aux filtres sélectionnés.
                    </td>
                  </tr>
                ) : (
                  filteredLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-[#F8FAFC]">
                      <td className="px-4 py-2.5 font-mono-num text-[#64748B] whitespace-nowrap">{formatDateTime(log.createdAt)}</td>
                      <td className="px-4 py-2.5 text-[#0F172A]">{log.actorName} ({log.actorRole})</td>
                      <td className="px-4 py-2.5 font-mono-num text-[#1D4ED8]">{log.action}</td>
                      <td className="px-4 py-2.5 text-[#475569]">{log.entityType} · {log.entityLabel}</td>
                      <td className="px-4 py-2.5 text-[#64748B]">{log.details}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal
        open={confirmResetOpen}
        onClose={() => setConfirmResetOpen(false)}
        title="Réinitialiser les données de la boutique"
      >
        <div className="space-y-4">
          <p className="text-sm text-[#475569] leading-relaxed">
            Cette action restaure l’ensemble du catalogue, des commandes, des paramètres et du CMS à leur état initial. Pensez à exporter une sauvegarde JSON avant de continuer si vous souhaitez conserver vos modifications.
          </p>
          <div className="flex flex-wrap justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setConfirmResetOpen(false)}
              className="px-4 py-2 rounded-lg border border-[#CBD5E1] text-xs font-medium text-[#475569] hover:bg-[#F8FAFC] cursor-pointer"
            >
              Annuler
            </button>
            <button
              type="button"
              onClick={handleConfirmReset}
              className="px-4 py-2 rounded-lg bg-[#B91C1C] hover:bg-[#991B1B] text-white text-xs font-medium cursor-pointer"
            >
              Confirmer la réinitialisation
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
