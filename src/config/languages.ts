/**
 * Idiomas destino de Tvilling. La UI y el backend se generan a partir de esta lista.
 *
 * - `main: true` marca el idioma principal (sueco): siempre está activo, no se puede
 *   quitar en Ajustes y todos los demás se comparan contra él.
 * - `defaultEnabled` indica si el idioma aparece activado la primera vez.
 *
 * Para añadir otro idioma basta con añadir una entrada (código de DeepL, nombre,
 * bandera y código de voz BCP-47).
 */

export interface TargetLanguage {
  /** Código de idioma destino de DeepL (target_lang). */
  code: string;
  /** Nombre en español. */
  name: string;
  /** Nombre en el propio idioma. */
  native: string;
  /** Bandera (emoji). */
  flag: string;
  /** Código BCP-47 para la Web Speech API. */
  voice: string;
  /** Idioma principal: siempre activo y referencia de las comparaciones. */
  main?: boolean;
  /** Activado por defecto la primera vez que se abre la app. */
  defaultEnabled?: boolean;
}

/** Idioma de origen (source_lang de DeepL). */
export const SOURCE_LANG = 'ES';

export const LANGUAGES: readonly TargetLanguage[] = [
  { code: 'SV', name: 'Sueco', native: 'svenska', flag: '🇸🇪', voice: 'sv-SE', main: true, defaultEnabled: true },
  { code: 'NB', name: 'Noruego (bokmål)', native: 'norsk bokmål', flag: '🇳🇴', voice: 'nb-NO', defaultEnabled: true },
  { code: 'DA', name: 'Danés', native: 'dansk', flag: '🇩🇰', voice: 'da-DK', defaultEnabled: true },
  { code: 'FI', name: 'Finlandés', native: 'suomi', flag: '🇫🇮', voice: 'fi-FI', defaultEnabled: true },
];

/** El idioma principal (el primero marcado con `main`, o el primero de la lista). */
export const MAIN_LANGUAGE: TargetLanguage = LANGUAGES.find((l) => l.main) ?? LANGUAGES[0];

/** Longitud máxima del texto a traducir. */
export const MAX_TEXT_LENGTH = 300;

export const LANGUAGE_CODES = LANGUAGES.map((l) => l.code);
