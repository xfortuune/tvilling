import { LANGUAGE_CODES } from '../config/languages';

export type Translations = Record<string, string>;

/** Caché en memoria: misma frase → misma respuesta, sin gastar cuota de DeepL. */
const cache = new Map<string, Translations>();

export const cleanText = (text: string) => text.trim().replace(/\s+/g, ' ');
const keyFor = (text: string) => `${LANGUAGE_CODES.join(',')}|${cleanText(text)}`;

export function getCached(text: string): Translations | undefined {
  return cache.get(keyFor(text));
}

/** Rellena la caché (p. ej. desde el historial guardado). */
export function primeCache(text: string, translations: Translations) {
  if (LANGUAGE_CODES.every((c) => typeof translations[c] === 'string')) {
    cache.set(keyFor(text), translations);
  }
}

export class TranslateError extends Error {}

export async function translate(text: string, signal?: AbortSignal): Promise<Translations> {
  const cached = getCached(text);
  if (cached) return cached;

  let res: Response;
  try {
    res = await fetch('/api/translate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: cleanText(text), targets: LANGUAGE_CODES }),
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
  cache.set(keyFor(text), data.translations);
  return data.translations as Translations;
}
