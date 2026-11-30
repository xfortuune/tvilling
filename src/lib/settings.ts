import { LANGUAGES, MAIN_LANGUAGE, type TargetLanguage } from '../config/languages';

const KEY = 'tvilling:languages:v1';

export const DEFAULT_ENABLED = LANGUAGES.filter((l) => l.main || l.defaultEnabled).map((l) => l.code);

/**
 * Limpia una lista de códigos guardada: solo idiomas existentes, en el orden de la
 * config, siempre con el principal y con al menos otro idioma para comparar.
 */
export function sanitizeEnabled(codes: unknown, languages: readonly TargetLanguage[] = LANGUAGES): string[] {
  const main = languages.find((l) => l.main) ?? languages[0];
  const wanted = new Set(Array.isArray(codes) ? codes.filter((c) => typeof c === 'string') : []);
  wanted.add(main.code);
  const out = languages.filter((l) => wanted.has(l.code)).map((l) => l.code);
  if (out.length < 2) {
    const fallback = languages.filter((l) => l.main || l.defaultEnabled).map((l) => l.code);
    return fallback.length >= 2 ? fallback : languages.slice(0, 2).map((l) => l.code);
  }
  return out;
}

/** Activa o desactiva un idioma respetando las reglas (el principal no se toca). */
export function toggleLanguage(enabled: string[], code: string, languages: readonly TargetLanguage[] = LANGUAGES) {
  const main = languages.find((l) => l.main) ?? languages[0];
  if (code === main.code) return enabled;
  const next = enabled.includes(code) ? enabled.filter((c) => c !== code) : [...enabled, code];
  // No se puede quitar el último idioma con el que comparar.
  if (next.length < 2) return enabled;
  return sanitizeEnabled(next, languages);
}

export function loadEnabled(): string[] {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? sanitizeEnabled(JSON.parse(raw)) : DEFAULT_ENABLED;
  } catch {
    return DEFAULT_ENABLED;
  }
}

export function saveEnabled(codes: string[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(codes));
  } catch {
    /* almacenamiento no disponible: se ignora */
  }
}

export const isMain = (code: string) => code === MAIN_LANGUAGE.code;
