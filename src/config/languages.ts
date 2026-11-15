/**
 * Idiomas destino de Tvilling. La UI y el backend se generan a partir de esta lista.
 *
 * Para añadir un idioma basta con añadir una entrada. Por ejemplo, danés:
 *   { code: 'DA', name: 'Danés', native: 'dansk', flag: '🇩🇰', voice: 'da-DK' },
 * Con 3 o más idiomas la UI muestra la similitud de cada par.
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
}

/** Idioma de origen (source_lang de DeepL). */
export const SOURCE_LANG = 'ES';

export const LANGUAGES: readonly TargetLanguage[] = [
  { code: 'SV', name: 'Sueco', native: 'svenska', flag: '🇸🇪', voice: 'sv-SE' },
  { code: 'NB', name: 'Noruego (bokmål)', native: 'norsk bokmål', flag: '🇳🇴', voice: 'nb-NO' },
];

/** Longitud máxima del texto a traducir. */
export const MAX_TEXT_LENGTH = 300;

export const LANGUAGE_CODES = LANGUAGES.map((l) => l.code);
