import { LANGUAGES } from '../config/languages';
import type { HistoryEntry } from '../lib/history';
import { similarityColor } from './SimilarityGauge';

interface Props {
  entries: HistoryEntry[];
  onPick: (text: string) => void;
  onClear: () => void;
}

export function History({ entries, onPick, onClear }: Props) {
  if (entries.length === 0) return null;
  return (
    <section className="panel history" aria-labelledby="history-title">
      <div className="panel-head">
        <h2 id="history-title" className="panel-title">
          Búsquedas recientes
        </h2>
        <button type="button" className="link-btn" onClick={onClear}>
          Borrar historial
        </button>
      </div>
      <ul className="history-list">
        {entries.map((e) => (
          <li key={e.at}>
            <button type="button" className="history-item" onClick={() => onPick(e.text)}>
              <span className="history-src">{e.text}</span>
              <span className="history-tr">
                {LANGUAGES.map((l) => e.translations[l.code])
                  .filter(Boolean)
                  .join(' · ')}
              </span>
              <span className="history-pct" style={{ color: similarityColor(e.similarity) }}>
                {e.similarity}%
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
