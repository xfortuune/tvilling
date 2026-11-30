export type Translations = Record<string, string>;

/**
 * Caché en memoria por frase y por idioma: si activas un idioma nuevo en Ajustes,
 * solo se pide a DeepL ese idioma; el resto sale de la caché y no gasta cuota.
 */
const cache = new Map<string, Translations>();

export const cleanText = (text: string) => text.trim().replace(/\s+/g, ' ');

/** Traducciones ya conocidas de un texto para los idiomas pedidos (o undefined si falta alguno). */
export function getCached(text: string, codes: readonly string[]): Translations | undefined {
  const known = cache.get(cleanText(text));
  if (!known || !codes.every((c) => typeof known[c] === 'string')) return undefined;
  return Object.fromEntries(codes.map((c) => [c, known[c]]));
}

/** Añade traducciones a la caché (p. ej. desde el historial guardado). */
export function primeCache(text: string, translations: Translations) {
  const key = cleanText(text);
  const valid = Object.fromEntries(Object.entries(translations).filter(([, v]) => typeof v === 'string'));
  cache.set(key, { ...cache.get(key), ...valid });
}

export class TranslateError extends Error {}

export async function translate(text: string, codes: readonly string[], signal?: AbortSignal): Promise<Translations> {
  const key = cleanText(text);
  const known = cache.get(key) ?? {};
  const missing = codes.filter((c) => typeof known[c] !== 'string');
  if (missing.length === 0) return Object.fromEntries(codes.map((c) => [c, known[c]]));

  let res: Response;
  try {
    res = await fetch('/api/translate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: key, targets: missing }),
      signal,
    });
  } catch (e) {
    if ((e as Error).name === 'AbortError') throw e;
    throw new TranslateError('No hay conexión con el servidor. Comprueba tu conexión a internet.');
  }

  const data = await res.json().catch(() => null);
  if (!res.ok || !data?.translations) {
    throw new TranslateError(data?.error ?? `Error inesperado del servidor (${res.status}).`);
  }
  primeCache(key, data.translations);
  const all = cache.get(key)!;
  return Object.fromEntries(codes.map((c) => [c, all[c]]));
}
