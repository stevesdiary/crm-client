export const money = (v: unknown, currency = 'USD') => {
  const n = Number(v ?? 0);
  return new Intl.NumberFormat(undefined, { style: 'currency', currency, maximumFractionDigits: n % 1 === 0 ? 0 : 2 }).format(Number.isFinite(n) ? n : 0);
};
export const compactMoney = (v: unknown) =>
  new Intl.NumberFormat(undefined, { style: 'currency', currency: 'USD', notation: 'compact', maximumFractionDigits: 1 }).format(Number(v ?? 0));

export const dateOnly = (v?: string | Date | null) => (v ? new Date(v).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : '-');
export const dateTime = (v?: string | Date | null) =>
  v ? new Date(v).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : '-';

export function timeAgo(v?: string | Date | null): string {
  if (!v) return '-';
  const s = Math.round((Date.now() - new Date(v).getTime()) / 1000);
  const abs = Math.abs(s);
  const fmt = (n: number, u: string) => (s >= 0 ? `${n}${u} ago` : `in ${n}${u}`);
  if (abs < 60) return 'just now';
  if (abs < 3600) return fmt(Math.round(abs / 60), 'm');
  if (abs < 86400) return fmt(Math.round(abs / 3600), 'h');
  return fmt(Math.round(abs / 86400), 'd');
}

export const fullName = (p?: { firstName?: string; lastName?: string } | null) => (p ? `${p.firstName ?? ''} ${p.lastName ?? ''}`.trim() : '');
export const initials = (name = '') => name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase()).join('') || '?';

/** Pulls the API's validation message out of an axios error in a friendly form. */
export function errorMessage(err: any, fallback = 'Something went wrong. Please try again.'): string {
  const m = err?.response?.data?.message;
  const msg = Array.isArray(m) ? m.join(', ') : typeof m === 'object' && m ? (Array.isArray(m.message) ? m.message.join(', ') : m.message) : m;
  return (typeof msg === 'string' && msg) || fallback;
}
