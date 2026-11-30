import type { TargetLanguage } from '../config/languages';
import type { Segment } from '../lib/similarity';
import { findVoice, speak } from '../lib/speech';

interface Props {
  lang: TargetLanguage;
  text: string;
  /** Fragmentos con diff; si falta, se muestra el texto sin resaltar. */
  segments?: Segment[];
  voices: SpeechSynthesisVoice[];
  /** Idioma principal (referencia de las comparaciones). */
  main?: boolean;
}

export function LanguageCard({ lang, text, segments, voices, main }: Props) {
  const voice = findVoice(voices, lang.voice);
  const tip = voice
    ? `Escuchar en ${lang.name.toLowerCase()}`
    : `Tu navegador no tiene voz para ${lang.name.toLowerCase()}`;
  const long = Array.from(text).length > 60;

  return (
    <article className={`card${main ? ' is-main' : ''}`}>
      <header className="card-head">
        <span className="flag" aria-hidden="true">
          {lang.flag}
        </span>
        <div className="card-lang">
          <span className="card-name">
            {lang.name}
            {main && <span className="badge">Principal</span>}
          </span>
          <span className="card-native">{lang.native}</span>
        </div>
        <span className="speak-wrap" title={tip} data-tip={tip}>
          <button
            type="button"
            className="speak"
            disabled={!voice}
            aria-label={tip}
            onClick={() => voice && speak(text, voice)}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5H4Z" />
              <path className="wave" d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" />
            </svg>
          </button>
        </span>
      </header>
      <p className={`translation${long ? ' is-long' : ''}`} lang={lang.voice}>
        {segments
          ? segments.map((s, i) =>
              s.same ? (
                <span key={i}>{s.text}</span>
              ) : (
                <mark key={i} className="diff">
                  {s.text}
                </mark>
              ),
            )
          : text}
      </p>
    </article>
  );
}

export function CardSkeleton({ lang }: { lang: TargetLanguage }) {
  return (
    <article className="card is-loading" aria-hidden="true">
      <header className="card-head">
        <span className="flag">{lang.flag}</span>
        <div className="card-lang">
          <span className="card-name">{lang.name}</span>
          <span className="card-native">{lang.native}</span>
        </div>
      </header>
      <span className="skeleton skeleton-text" />
      <span className="skeleton skeleton-text short" />
    </article>
  );
}
