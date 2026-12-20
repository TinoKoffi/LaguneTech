import { OrderStatus, PaymentStatus } from '../types';

export function formatFcfa(amount: number): string {
  const rounded = Math.round(amount);
  const formatted = rounded
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return `${formatted} FCFA`;
}

export function formatShortDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat('fr-CI', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).format(new Date(iso));
  } catch {
    return iso.slice(0, 10);
  }
}

export function formatDateTime(iso: string): string {
  try {
    return new Intl.DateTimeFormat('fr-CI', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function normalizeIvoryPhone(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.startsWith('225') && digits.length === 13) {
    return `+225 ${digits.slice(3, 5)} ${digits.slice(5, 7)} ${digits.slice(7, 9)} ${digits.slice(9, 11)} ${digits.slice(11, 13)}`;
  }
  if (digits.length === 10) {
    return `+225 ${digits.slice(0, 2)} ${digits.slice(2, 4)} ${digits.slice(4, 6)} ${digits.slice(6, 8)} ${digits.slice(8, 10)}`;
  }
  return raw.trim();
}

export function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export function hashPasswordLocal(password: string): string {
  // Deterministic lightweight hash for client-side local mode only.
  // Production deployments use Supabase Auth / bcrypt/argon2 server-side.
  let hash = 5381;
  const salted = `lagunetech_ci::${password}`;
  for (let i = 0; i < salted.length; i += 1) {
    hash = (hash * 33) ^ salted.charCodeAt(i);
  }
  return `local_${(hash >>> 0).toString(16)}`;
}

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pending_confirmation: 'En attente de confirmation',
  confirmed: 'Confirmée',
  preparing: 'En préparation',
  shipped: 'Expédiée',
  out_for_delivery: 'En cours de livraison',
  delivered: 'Livrée',
  cancelled: 'Annulée',
  delivery_failed: 'Échec de livraison',
  returned: 'Retour',
};

export const ORDER_STATUS_TONES: Record<OrderStatus, string> = {
  pending_confirmation: 'text-amber-700',
  confirmed: 'text-blue-700',
  preparing: 'text-indigo-700',
  shipped: 'text-sky-700',
  out_for_delivery: 'text-cyan-700',
  delivered: 'text-emerald-700',
  cancelled: 'text-rose-700',
  delivery_failed: 'text-red-700',
  returned: 'text-slate-600',
};

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  unpaid: 'Non payé',
  paid_on_delivery: 'Payé à la livraison',
  refunded: 'Remboursé',
};

export const PAYMENT_STATUS_TONES: Record<PaymentStatus, string> = {
  unpaid: 'text-amber-700',
  paid_on_delivery: 'text-emerald-700',
  refunded: 'text-slate-600',
};

export function getEffectivePrice(priceFcfa: number, promoPriceFcfa: number | null): number {
  if (promoPriceFcfa !== null && promoPriceFcfa > 0 && promoPriceFcfa < priceFcfa) {
    return promoPriceFcfa;
  }
  return priceFcfa;
}

export function getDiscountPercent(priceFcfa: number, promoPriceFcfa: number | null): number | null {
  if (promoPriceFcfa === null || promoPriceFcfa <= 0 || promoPriceFcfa >= priceFcfa) {
    return null;
  }
  return Math.round(((priceFcfa - promoPriceFcfa) / priceFcfa) * 100);
}

function escapeCsvCell(value: string | number | null | undefined): string {
  const str = value === null || value === undefined ? '' : String(value);
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function downloadCsv(
  filename: string,
  headers: string[],
  rows: Array<Array<string | number | null | undefined>>
): void {
  const bom = '\uFEFF';
  const csv = [
    headers.map(escapeCsvCell).join(';'),
    ...rows.map((r) => r.map(escapeCsvCell).join(';')),
  ].join('\r\n');
  const blob = new Blob([bom + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
