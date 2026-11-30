import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { LANGUAGES, MAIN_LANGUAGE, MAX_TEXT_LENGTH, type TargetLanguage } from './config/languages';
import { cleanText, getCached, primeCache, translate, TranslateError, type Translations } from './lib/api';
import { addEntry, clearHistory, loadHistory, saveHistory, type HistoryEntry } from './lib/history';
import { loadEnabled, saveEnabled, toggleLanguage } from './lib/settings';
import { compareTexts, diffChars, similarity } from './lib/similarity';
import { useVoices } from './lib/speech';
import { CardSkeleton, LanguageCard } from './components/LanguageCard';
import { SimilarityBar, SimilarityGauge, similarityColor } from './components/SimilarityGauge';
import { WordBreakdown } from './components/WordBreakdown';
import { History } from './components/History';
import { Settings } from './components/Settings';

type State =
  | { status: 'idle' }
  | { status: 'loading'; text: string }
  | { status: 'error'; text: string; message: string }
  | { status: 'done'; text: string; translations: Translations };

type Pair = [TargetLanguage, TargetLanguage];

const shortName = (l: TargetLanguage) => l.name.split(' ')[0].toLowerCase();
const pairLabel = ([a, b]: Pair) => `${shortName(a)} – ${shortName(b)}`;
const listFormat = new Intl.ListFormat('es', { type: 'conjunction' });

const EXAMPLES = ['hola', 'invierno', 'Me llamo Ana y vivo en el norte.'];

export default function App() {
  const [input, setInput] = useState('');
  const [state, setState] = useState<State>({ status: 'idle' });
  const [enabled, setEnabled] = useState<string[]>(loadEnabled);
  const [history, setHistory] = useState<HistoryEntry[]>(() => {
    const h = loadHistory();
    h.forEach((e) => primeCache(e.text, e.translations));
    return h;
  });
  const [pairIdx, setPairIdx] = useState(0);
  const voices = useVoices();
  const abortRef = useRef<AbortController | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Idiomas activos (en el orden de la config) y pares "sueco – otro".
  const active = useMemo(() => LANGUAGES.filter((l) => enabled.includes(l.code)), [enabled]);
  const pairs = useMemo<Pair[]>(
    () => active.filter((l) => l.code !== MAIN_LANGUAGE.code).map((l) => [MAIN_LANGUAGE, l]),
    [active],
  );

  useEffect(() => saveHistory(history), [history]);
  useEffect(() => saveEnabled(enabled), [enabled]);

  async function run(raw: string, codes: string[] = enabled) {
    const text = cleanText(raw);
    if (!text) {
      setState({ status: 'error', text: '', message: 'Escribe una palabra o frase para traducir.' });
      inputRef.current?.focus();
      return;
    }
    if (Array.from(text).length > MAX_TEXT_LENGTH) {
      setState({ status: 'error', text, message: `El texto no puede superar los ${MAX_TEXT_LENGTH} caracteres.` });
      return;
    }
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    // Si todo está en caché no se muestra el skeleton.
    if (!getCached(text, codes)) setState({ status: 'loading', text });
    try {
      const translations = await translate(text, codes, ctrl.signal);
      if (ctrl.signal.aborted) return;
      setState({ status: 'done', text, translations });
      const other = codes.find((c) => c !== MAIN_LANGUAGE.code);
      const sim = other ? similarity(translations[MAIN_LANGUAGE.code], translations[other]) : 100;
      setHistory((h) => {
        // Conserva traducciones de idiomas que ahora están desactivados.
        const prev = h.find((e) => e.text.toLowerCase() === text.toLowerCase());
        return addEntry(h, {
          text,
          translations: { ...prev?.translations, ...translations },
          similarity: sim,
          at: Date.now(),
        });
      });
    } catch (e) {
      if ((e as Error).name === 'AbortError') return;
      const message = e instanceof TranslateError ? e.message : 'Algo ha fallado al traducir. Inténtalo de nuevo.';
      setState({ status: 'error', text, message });
    }
  }

  function onToggleLanguage(code: string) {
    const next = toggleLanguage(enabled, code);
    if (next === enabled) return;
    setEnabled(next);
    setPairIdx(0);
    // Si hay un resultado en pantalla, se completa con el idioma nuevo (solo se pide el que falta).
    if (state.status === 'done') run(state.text, next);
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    run(input);
  }

  function pick(text: string) {
    setInput(text);
    run(text);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  const pair = pairs[Math.min(pairIdx, pairs.length - 1)];

  const result = useMemo(() => {
    if (state.status !== 'done' || !pair) return null;
    const [a, b] = pair;
    const ta = state.translations[a.code] ?? '';
    const tb = state.translations[b.code] ?? '';
    return {
      cmp: compareTexts(ta, tb),
      diff: diffChars(ta, tb),
      all: pairs.map(([x, y]) => similarity(state.translations[x.code] ?? '', state.translations[y.code] ?? '')),
    };
  }, [state, pair, pairs]);

  const cols = active.length === 4 ? 2 : Math.min(active.length, 3);
  const rows = Math.ceil(active.length / cols);
  const count = Array.from(input).length;

  return (
    <div className="app">
      <header className="masthead">
        <div className="masthead-row">
          <h1 className="wordmark">
            <svg viewBox="0 0 32 32" aria-hidden="true" className="logo">
              <circle cx="12.5" cy="16" r="7.5" />
              <circle cx="19.5" cy="16" r="7.5" />
            </svg>
            Tvilling
          </h1>
          <div className="header-actions">
            <History
              entries={history}
              onPick={pick}
              onClear={() => {
                clearHistory();
                setHistory([]);
              }}
            />
            <Settings enabled={enabled} onToggle={onToggleLanguage} />
          </div>
        </div>
        <p className="tagline">
          Del español {listFormat.format(active.map((l) => `al ${shortName(l)}`))}, a la vez. ¿Cuánto se parecen?
        </p>
      </header>

      <form className="search" onSubmit={onSubmit} role="search">
        <label htmlFor="q" className="sr-only">
          Palabra o frase en español
        </label>
        <div className="search-box">
          <input
            id="q"
            ref={inputRef}
            type="text"
            inputMode="text"
            autoComplete="off"
            autoCapitalize="none"
            spellCheck
            placeholder="Escribe en español…"
            value={input}
            maxLength={MAX_TEXT_LENGTH}
            onChange={(e) => setInput(e.target.value)}
            aria-describedby="q-count"
          />
          <button type="submit" className="primary" disabled={state.status === 'loading'}>
            {state.status === 'loading' ? <span className="spinner" aria-hidden="true" /> : null}
            Traducir
          </button>
        </div>
        <div className="search-meta">
          {state.status === 'idle' ? (
            <span className="examples">
              Prueba:{' '}
              {EXAMPLES.map((ex) => (
                <button key={ex} type="button" className="chip" onClick={() => pick(ex)}>
                  {ex}
                </button>
              ))}
            </span>
          ) : (
            <span />
          )}
          <span id="q-count" className={`count${count > MAX_TEXT_LENGTH * 0.9 ? ' warn' : ''}`}>
            {count}/{MAX_TEXT_LENGTH}
          </span>
        </div>
      </form>

      <main aria-live="polite" aria-busy={state.status === 'loading'}>
        {state.status === 'error' && (
          <div className="alert" role="alert">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="12" cy="12" r="9.5" />
              <path d="M12 7.5v5.5M12 16.2v.3" />
            </svg>
            <div>
              <p className="alert-title">No se ha podido traducir</p>
              <p>{state.message}</p>
            </div>
            {state.text && (
              <button type="button" className="ghost" onClick={() => run(state.text)}>
                Reintentar
              </button>
            )}
          </div>
        )}

        {state.status === 'idle' && (
          <div className="empty" aria-hidden="true">
            <div className="empty-flags">
              {active.map((l) => (
                <span key={l.code} className="flag">
                  {l.flag}
                </span>
              ))}
            </div>
            <p>Escribe una palabra o frase en español y descubre cuánto se parece cada idioma al sueco.</p>
          </div>
        )}

        {state.status === 'loading' && (
          <section className="results">
            <div className="summary">
              <p className="source">
                <span className="source-label">Español</span>
                <span className="source-text">{state.text}</span>
              </p>
              <div className="gauge-skeleton" aria-hidden="true">
                <span className="skeleton circle" />
                <span className="skeleton skeleton-line" />
              </div>
            </div>
            <div className="cards" style={{ ['--cols' as string]: cols, ['--rows' as string]: rows }}>
              {active.map((l) => (
                <CardSkeleton key={l.code} lang={l} />
              ))}
            </div>
            <span className="sr-only">Traduciendo…</span>
          </section>
        )}

        {state.status === 'done' && result && pair && (
          <section className="results is-ready">
            <div className="summary">
              <p className="source">
                <span className="source-label">Español</span>
                <span className="source-text">{state.text}</span>
              </p>

              <SimilarityGauge value={result.cmp.similarity} label={`Similitud ${pairLabel(pair)}`} />

              {pairs.length > 1 && (
                <ul className="pairs" aria-label="Similitud de cada idioma con el sueco">
                  {pairs.map((p, i) => (
                    <li key={pairLabel(p)}>
                      <button
                        type="button"
                        className={`pair${i === pairIdx ? ' active' : ''}`}
                        aria-pressed={i === pairIdx}
                        onClick={() => setPairIdx(i)}
                      >
                        <span className="pair-flags" aria-hidden="true">
                          {p[0].flag}
                          {p[1].flag}
                        </span>
                        <span className="pair-name">{pairLabel(p)}</span>
                        <SimilarityBar value={result.all[i]} />
                        <span className="num" style={{ color: similarityColor(result.all[i]) }}>
                          {result.all[i]}%
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}

              <p className="legend">
                <mark className="diff">abc</mark> letras que cambian entre {pairLabel(pair).replace(' – ', ' y ')}
              </p>
            </div>

            <div className="stage">
              <div className="cards" style={{ ['--cols' as string]: cols, ['--rows' as string]: rows }}>
                {active.map((l) => (
                  <LanguageCard
                    key={l.code}
                    lang={l}
                    main={l.code === MAIN_LANGUAGE.code}
                    text={state.translations[l.code] ?? ''}
                    segments={
                      l.code === pair[0].code ? result.diff.a : l.code === pair[1].code ? result.diff.b : undefined
                    }
                    voices={voices}
                  />
                ))}
              </div>

              {result.cmp.words.length > 0 && <WordBreakdown words={result.cmp.words} a={pair[0]} b={pair[1]} />}
            </div>
          </section>
        )}
      </main>

      <footer className="foot">
        Traducciones por{' '}
        <a href="https://www.deepl.com" target="_blank" rel="noreferrer">
          DeepL
        </a>{' '}
        · Similitud por distancia de Levenshtein
      </footer>
    </div>
  );
}
