import type { Translations } from './api';

export interface HistoryEntry {
  text: string;
  translations: Translations;
  /** Similitud del primer par de idiomas. */
  similarity: number;
  at: number;
}

const KEY = 'tvilling:history:v1';
export const HISTORY_LIMIT = 20;

export function loadHistory(): HistoryEntry[] {
  try {
    const raw = localStorage.getItem(KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed)
      ? parsed.filter((e) => e && typeof e.text === 'string' && e.translations).slice(0, HISTORY_LIMIT)
      : [];
  } catch {
    return [];
  }
}

export function saveHistory(entries: HistoryEntry[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(entries.slice(0, HISTORY_LIMIT)));
  } catch {
    /* almacenamiento no disponible (modo privado, cuota…): se ignora */
  }
}

export function clearHistory() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* idem */
  }
}

/** Añade una entrada al principio, sin duplicados (ignora mayúsculas). */
export function addEntry(list: HistoryEntry[], entry: HistoryEntry): HistoryEntry[] {
  const k = entry.text.toLowerCase();
  return [entry, ...list.filter((e) => e.text.toLowerCase() !== k)].slice(0, HISTORY_LIMIT);
}
