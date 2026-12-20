import { useMemo, useState } from 'react';
import { Download, Search, Trash2 } from 'lucide-react';
import { useStore } from '../../hooks/useStore';
import { formatDateTime } from '../../lib/format';

export function AdminNewsletter() {
  const { db, toggleSubscriberStatus, deleteSubscriber, exportSubscribersCsv } = useStore();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'unsubscribed'>('all');

  const activeCount = db.newsletterSubscribers.filter((s) => s.status === 'active').length;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return db.newsletterSubscribers.filter((sub) => {
      if (statusFilter !== 'all' && sub.status !== statusFilter) return false;
      if (q && !sub.email.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [db.newsletterSubscribers, search, statusFilter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#0F172A]">Newsletter</h1>
          <p className="text-sm text-[#64748B] mt-0.5">
            {activeCount} abonné(s) actif(s) sur {db.newsletterSubscribers.length} enregistré(s).
          </p>
        </div>
        <button
          type="button"
          onClick={exportSubscribersCsv}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0F172A] hover:bg-[#1E293B] text-white text-sm font-medium cursor-pointer self-start whitespace-nowrap shrink-0"
        >
          <Download className="w-4 h-4" />
          Exporter en CSV
        </button>
      </div>

      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher une adresse e-mail..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-[#CBD5E1] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20 focus:border-[#1D4ED8]"
          />
        </div>
        <div className="flex gap-1 p-1 bg-white border border-[#E2E8F0] rounded-lg w-fit">
          {([
            ['all', `Tous (${db.newsletterSubscribers.length})`],
            ['active', `Actifs (${activeCount})`],
            ['unsubscribed', `Désinscrits (${db.newsletterSubscribers.length - activeCount})`],
          ] as const).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setStatusFilter(key)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer whitespace-nowrap ${
                statusFilter === key ? 'bg-[#0F172A] text-white' : 'text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white border border-[#E2E8F0] rounded-[12px] overflow-x-auto">
        <table className="w-full text-sm text-left min-w-[640px]">
          <thead className="bg-[#F8FAFC] text-xs font-semibold text-[#475569] border-b border-[#E2E8F0]">
            <tr>
              <th className="px-4 py-3">Adresse e-mail</th>
              <th className="px-4 py-3">Date d’inscription</th>
              <th className="px-4 py-3">Consentement</th>
              <th className="px-4 py-3">Statut</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E2E8F0]">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-10 text-center text-sm text-[#64748B]">
                  Aucun abonné ne correspond à votre recherche.
                </td>
              </tr>
            ) : (
              filtered.map((sub) => (
                <tr key={sub.id} className="hover:bg-[#F8FAFC]">
                  <td className="px-4 py-3 font-medium text-[#0F172A]">{sub.email}</td>
                  <td className="px-4 py-3 text-xs font-mono-num text-[#64748B]">
                    {formatDateTime(sub.subscribedAt)}
                  </td>
                  <td className="px-4 py-3 text-xs text-[#475569]">
                    {sub.consented ? 'Oui' : 'Non'}
                  </td>
                  <td className="px-4 py-3 text-xs font-medium">
                    <span className={sub.status === 'active' ? 'text-[#15803D]' : 'text-[#64748B]'}>
                      {sub.status === 'active' ? 'Actif' : 'Désinscrit'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => toggleSubscriberStatus(sub.id)}
                        className="px-3 py-1.5 rounded-lg border border-[#CBD5E1] text-xs font-medium text-[#0F172A] hover:bg-[#F1F5F9] cursor-pointer"
                      >
                        {sub.status === 'active' ? 'Désinscrire' : 'Réactiver'}
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteSubscriber(sub.id)}
                        aria-label={`Supprimer ${sub.email}`}
                        className="p-1.5 rounded-lg text-[#64748B] hover:text-[#B91C1C] hover:bg-[#FEF2F2] cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
