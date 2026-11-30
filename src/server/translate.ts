/**
 * Lógica del endpoint /api/translate, independiente de Vercel para poder
 * probarla con Vitest y reutilizarla en el servidor de desarrollo de Vite.
 */
// Extensión .js obligatoria: este módulo lo importa la función de Vercel (ESM en Node).
import { LANGUAGE_CODES, MAX_TEXT_LENGTH, SOURCE_LANG } from '../config/languages.js';

export const DEEPL_FREE_URL = 'https://api-free.deepl.com/v2/translate';
export const DEEPL_PRO_URL = 'https://api.deepl.com/v2/translate';

export interface TranslateSuccess {
  translations: Record<string, string>;
}
export interface TranslateError {
  error: string;
  code: string;
}
export interface HandlerResult {
  status: number;
  body: TranslateSuccess | TranslateError;
}

class HttpError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
  ) {
    super(message);
  }
}

const fail = (status: number, code: string, error: string): HandlerResult => ({
  status,
  body: { error, code },
});

/** Las claves de DeepL Free terminan en ":fx"; el resto usan el endpoint Pro. */
export function deeplUrl(apiKey: string): string {
  return apiKey.trim().endsWith(':fx') ? DEEPL_FREE_URL : DEEPL_PRO_URL;
}

/** Traduce el texto a un idioma. Lanza HttpError con mensajes en español. */
async function translateOne(
  text: string,
  target: string,
  apiKey: string,
  fetchImpl: typeof fetch,
): Promise<string> {
  let res: Response;
  try {
    res = await fetchImpl(deeplUrl(apiKey), {
      method: 'POST',
      headers: {
        Authorization: `DeepL-Auth-Key ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ text: [text], source_lang: SOURCE_LANG, target_lang: target }),
    });
  } catch {
    throw new HttpError(502, 'NETWORK', 'No se pudo conectar con DeepL. Inténtalo de nuevo en unos segundos.');
  }

  if (!res.ok) {
    switch (res.status) {
      case 456:
        throw new HttpError(
          503,
          'QUOTA_EXCEEDED',
          'Se ha agotado la cuota mensual de caracteres de DeepL. Vuelve a intentarlo cuando se renueve.',
        );
      case 403:
        throw new HttpError(
          500,
          'INVALID_KEY',
          'La clave de DeepL no es válida o no tiene permisos. Revisa la variable DEEPL_API_KEY.',
        );
      case 429:
        throw new HttpError(
          429,
          'TOO_MANY_REQUESTS',
          'Demasiadas peticiones a DeepL en poco tiempo. Espera un momento y vuelve a intentarlo.',
        );
      default:
        throw new HttpError(502, 'DEEPL_ERROR', `DeepL respondió con un error (${res.status}). Inténtalo de nuevo.`);
    }
  }

  const data = (await res.json().catch(() => null)) as { translations?: { text?: string }[] } | null;
  const out = data?.translations?.[0]?.text;
  if (typeof out !== 'string') {
    throw new HttpError(502, 'DEEPL_ERROR', 'DeepL devolvió una respuesta inesperada.');
  }
  return out;
}

/**
 * Valida la petición { text, targets } y traduce en paralelo a todos los idiomas.
 */
export async function handleTranslate(
  body: unknown,
  apiKey: string | undefined,
  fetchImpl: typeof fetch = fetch,
): Promise<HandlerResult> {
  if (!body || typeof body !== 'object') {
    return fail(400, 'BAD_REQUEST', 'La petición no es válida.');
  }
  const { text, targets } = body as { text?: unknown; targets?: unknown };

  if (typeof text !== 'string' || text.trim() === '') {
    return fail(400, 'EMPTY_TEXT', 'Escribe una palabra o frase para traducir.');
  }
  const clean = text.trim().replace(/\s+/g, ' ');
  if (Array.from(clean).length > MAX_TEXT_LENGTH) {
    return fail(400, 'TEXT_TOO_LONG', `El texto no puede superar los ${MAX_TEXT_LENGTH} caracteres.`);
  }

  if (!Array.isArray(targets) || targets.length === 0) {
    return fail(400, 'BAD_TARGETS', 'Indica al menos un idioma de destino.');
  }
  const unique = [...new Set(targets)];
  const invalid = unique.filter((t) => typeof t !== 'string' || !LANGUAGE_CODES.includes(t));
  if (invalid.length > 0) {
    return fail(400, 'BAD_TARGETS', `Idioma de destino no admitido: ${invalid.join(', ')}.`);
  }

  if (!apiKey) {
    return fail(500, 'MISSING_KEY', 'El servidor no tiene configurada la variable DEEPL_API_KEY.');
  }

  try {
    const results = await Promise.all(
      (unique as string[]).map((t) => translateOne(clean, t, apiKey, fetchImpl)),
    );
    const translations: Record<string, string> = {};
    (unique as string[]).forEach((t, i) => (translations[t] = results[i]));
    return { status: 200, body: { translations } };
  } catch (e) {
    if (e instanceof HttpError) return fail(e.status, e.code, e.message);
    return fail(500, 'UNKNOWN', 'Error inesperado al traducir.');
  }
}
