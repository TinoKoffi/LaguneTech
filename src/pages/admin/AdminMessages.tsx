import { useState } from 'react';
import { Archive, Check, CheckCheck, Download, Mail, Search, Trash2 } from 'lucide-react';
import { useStore } from '../../hooks/useStore';
import { downloadCsv, formatDateTime } from '../../lib/format';
import { ContactMessage } from '../../types';
import { EmptyState } from '../../components/ui/Primitives';

export function AdminMessages() {
  const { db, setContactMessageStatus, deleteContactMessage, toast } = useStore();
  const [filter, setFilter] = useState<'all' | ContactMessage['status']>('all');
  const [search, setSearch] = useState('');

  const messages = db.contactMessages.filter((m) => {
    if (filter !== 'all' && m.status !== filter) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return `${m.fullName} ${m.email} ${m.phone} ${m.subject} ${m.message}`
      .toLowerCase()
      .includes(q);
  });
  const unreadCount = db.contactMessages.filter((m) => m.status === 'unread').length;

  const markAllRead = () => {
    db.contactMessages
      .filter((m) => m.status === 'unread')
      .forEach((m) => setContactMessageStatus(m.id, 'read'));
    toast('Tous les messages ont été marqués comme lus.');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#0F172A]">Messages clients</h1>
          <p className="text-sm text-[#64748B] mt-0.5">
            {unreadCount} message(s) non lu(s) · Demandes reçues depuis la page Contact publique.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Rechercher..."
              className="pl-9 pr-3 py-1.5 text-xs bg-white border border-[#CBD5E1] rounded-lg w-44"
            />
          </div>
          <div className="flex flex-wrap gap-1 p-1 bg-white border border-[#E2E8F0] rounded-lg w-fit">
            {([
              ['all', 'Tous'],
              ['unread', `Non lus (${unreadCount})`],
              ['read', 'Lus'],
              ['archived', 'Archivés'],
            ] as const).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer whitespace-nowrap ${
                  filter === key ? 'bg-[#0F172A] text-white' : 'text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={markAllRead}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] text-xs font-medium text-[#0F172A] cursor-pointer whitespace-nowrap"
            >
              <CheckCheck className="w-3.5 h-3.5" />
              Tout lire
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              downloadCsv(
                `messages-lagunetech-${new Date().toISOString().slice(0, 10)}.csv`,
                ['Date', 'Nom', 'Telephone', 'Email', 'Objet', 'Message', 'Statut'],
                messages.map((m) => [
                  formatDateTime(m.createdAt),
                  m.fullName,
                  m.phone,
                  m.email,
                  m.subject,
                  m.message,
                  m.status,
                ])
              );
              toast('Export CSV des messages généré.');
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] text-xs font-medium text-[#0F172A] cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            CSV
          </button>
        </div>
      </div>

      {messages.length === 0 ? (
        <EmptyState
          icon={<Mail className="w-5 h-5" />}
          title="Aucun message dans ce filtre"
          description="Les demandes envoyées par les visiteurs depuis le formulaire Contact s’afficheront ici."
        />
      ) : (
        <div className="space-y-4">
          {messages.map((msg) => (
            <article
              key={msg.id}
              className={`bg-white border rounded-[12px] p-5 space-y-3 ${
                msg.status === 'unread' ? 'border-[#1D4ED8]/40' : 'border-[#E2E8F0]'
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748B] mb-1">
                    <span
                      className={
                        msg.status === 'unread'
                          ? 'text-[#1D4ED8] font-semibold'
                          : 'text-[#64748B]'
                      }
                    >
                      {msg.status === 'unread'
                        ? 'Non lu'
                        : msg.status === 'read'
                        ? 'Lu'
                        : 'Archivé'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-num">{formatDateTime(msg.createdAt)}</span>
                  </div>
                  <h2 className="text-base font-semibold text-[#0F172A]">{msg.subject}</h2>
                  <div className="text-xs text-[#475569] mt-0.5">
                    {msg.fullName} · <span className="font-mono-num">{msg.phone}</span> ·{' '}
                    <a href={`mailto:${msg.email}`} className="text-[#1D4ED8] hover:underline">
                      {msg.email}
                    </a>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {msg.status !== 'read' && (
                    <button
                      type="button"
                      onClick={() => setContactMessageStatus(msg.id, 'read')}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] text-xs font-medium text-[#0F172A] hover:bg-[#F8FAFC] cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" />
                      Lu
                    </button>
                  )}
                  {msg.status !== 'archived' && (
                    <button
                      type="button"
                      onClick={() => setContactMessageStatus(msg.id, 'archived')}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] text-xs font-medium text-[#475569] hover:bg-[#F8FAFC] cursor-pointer"
                    >
                      <Archive className="w-3.5 h-3.5" />
                      Archiver
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => deleteContactMessage(msg.id)}
                    aria-label="Supprimer le message"
                    className="p-1.5 text-[#64748B] hover:text-[#B91C1C] cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <p className="text-sm text-[#475569] leading-relaxed whitespace-pre-line pt-2 border-t border-[#F1F5F9]">
                {msg.message}
              </p>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
