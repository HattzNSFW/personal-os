export type Id = string;

export interface EntityBase {
  id: Id;
  createdAt: number;
  updatedAt: number;
  rev: number;
  deletedAt: number | null;
  deviceId: string;
}

export type Money = { amountMinor: number; currency: string };

export function uid(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function now(): number {
  return Date.now();
}

const DEVICE_KEY = 'personal-os:device';

export function deviceId(): string {
  try {
    const existing = localStorage.getItem(DEVICE_KEY);
    if (existing) return existing;
    const id = uid();
    localStorage.setItem(DEVICE_KEY, id);
    return id;
  } catch {
    return 'device-unknown';
  }
}

export function newBase(): EntityBase {
  const t = now();
  return { id: uid(), createdAt: t, updatedAt: t, rev: 1, deletedAt: null, deviceId: deviceId() };
}

/** Ordem simples: sufixo numérico de 6 dígitos, estável para listas pessoais. */
export function nextOrder(last: string | undefined): string {
  const n = last ? Number.parseInt(last, 10) : 0;
  return String(Number.isFinite(n) ? n + 1000 : 1000).padStart(6, '0');
}

export function reorder<T extends { id: string; orderIndex: string }>(items: T[]): T[] {
  return items.map((item, index) => ({ ...item, orderIndex: String((index + 1) * 1000).padStart(6, '0') }));
}

export function cx(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(' ');
}

/* ---------- Datas ---------- */

export function dateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseDateKey(key: string): Date {
  const [y = 1970, m = 1, d = 1] = key.split('-').map(Number);
  return new Date(y, m - 1, d, 12, 0, 0, 0);
}

export function addDays(key: string, days: number): string {
  const d = parseDateKey(key);
  d.setDate(d.getDate() + days);
  return dateKey(d);
}

export function weekdayShort(key: string): string {
  return new Intl.DateTimeFormat('pt-BR', { weekday: 'short' }).format(parseDateKey(key)).replace('.', '');
}

export function formatDate(key: string | null | undefined, opts?: Intl.DateTimeFormatOptions): string {
  if (!key) return '—';
  return new Intl.DateTimeFormat('pt-BR', opts ?? { day: '2-digit', month: 'short' }).format(parseDateKey(key));
}

export function formatDateLong(key: string): string {
  return new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: '2-digit', month: 'long' }).format(parseDateKey(key));
}

export function monthKey(key: string = dateKey()): string {
  return key.slice(0, 7);
}

export function monthStart(date: Date = new Date()): Date {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

export function daysInMonth(year: number, month: number): number {
  return new Date(year, month + 1, 0).getDate();
}

/** Semana ISO: segunda a domingo. */
export function isoWeek(date: Date = new Date()): { year: number; week: number; id: string; start: string; end: string } {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12);
  const day = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - day + 3);
  const firstThursday = new Date(d.getFullYear(), 0, 4, 12);
  const firstDay = (firstThursday.getDay() + 6) % 7;
  firstThursday.setDate(firstThursday.getDate() - firstDay + 3);
  const week = 1 + Math.round((d.getTime() - firstThursday.getTime()) / (7 * 86400000));
  const monday = new Date(d);
  monday.setDate(monday.getDate() - 3);
  const sunday = new Date(monday);
  sunday.setDate(sunday.getDate() + 6);
  return {
    year: d.getFullYear(),
    week,
    id: `${d.getFullYear()}-W${String(week).padStart(2, '0')}`,
    start: dateKey(monday),
    end: dateKey(sunday),
  };
}

export function startOfWeekKey(key: string = dateKey()): string {
  const d = parseDateKey(key);
  const day = (d.getDay() + 6) % 7;
  return addDays(key, -day);
}

/* ---------- Dinheiro ---------- */

/** Converte texto em reais para centavos, aceitando 1.234,56 e 1234.56. */
function normalizeMoney(input: string): number | null {
  const clean = input.replace(/\s/g, '').replace(/R\$/gi, '').trim();
  if (!clean) return null;
  if (!/^-?\d[\d.,]*$/.test(clean)) return null;

  const negative = clean.startsWith('-');
  let abs = negative ? clean.slice(1) : clean;
  if (!abs) return null;

  if (abs.includes(',')) {
    abs = abs.replace(/\./g, '').replace(',', '.');
  } else if ((abs.match(/\./g)?.length ?? 0) > 1 || /\.\d{3}$/.test(abs)) {
    // Pontos usados como separador de milhar: 1.234 / 12.345.678.
    abs = abs.replace(/\./g, '');
  }

  if (!/^\d+(\.\d{1,2})?$/.test(abs)) return null;
  const value = Number(abs);
  if (!Number.isFinite(value)) return null;
  const minor = Math.round(value * 100);
  return negative ? -minor : minor;
}

export function parseMinor(input: string): number {
  return normalizeMoney(input) ?? 0;
}

export function parseMoneyToMinor(input: string): number | null {
  return normalizeMoney(input);
}

export function formatMinor(amountMinor: number, currency = 'BRL'): string {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency }).format(amountMinor / 100);
}

export function formatMinutes(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  if (h === 0) return `${m} min`;
  return m === 0 ? `${h}h` : `${h}h ${m}min`;
}

/* ---------- Texto ---------- */

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

export function truncate(text: string, max = 120): string {
  if (text.length <= max) return text;
  return `${text.slice(0, max - 1).trimEnd()}…`;
}

export function slug(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

export function downloadText(filename: string, content: string, mime = 'application/json'): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function downloadBlob(filename: string, blob: Blob): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function greeting(): string {
  const h = new Date().getHours();
  if (h < 6) return 'Boa madrugada';
  if (h < 12) return 'Bom dia';
  if (h < 18) return 'Boa tarde';
  return 'Boa noite';
}
