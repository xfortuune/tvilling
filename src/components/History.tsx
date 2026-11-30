import { LANGUAGES } from '../config/languages';
import type { HistoryEntry } from '../lib/history';
import { HeaderMenu } from './HeaderMenu';
import { similarityColor } from './SimilarityGauge';

interface Props {
  entries: HistoryEntry[];
  onPick: (text: string) => void;
  onClear: () => void;
}

const ClockIcon = (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M3.5 12a8.5 8.5 0 1 0 2.5-6" />
    <path d="M3.5 4v4h4" />
    <path d="M12 7.5V12l3 2" />
  </svg>
);

/** Icono de historial (junto a ajustes) con las últimas búsquedas. */
export function History({ entries, onPick, onClear }: Props) {
  return (
    <HeaderMenu label="Búsquedas recientes" icon={ClockIcon} className="history">
      {(close) => (
        <>
          <div className="menu-head">
            <p className="menu-title">Búsquedas recientes</p>
            {entries.length > 0 && (
              <button type="button" className="link-btn" onClick={onClear}>
                Borrar historial
              </button>
            )}
          </div>
          {entries.length === 0 ? (
            <p className="menu-hint menu-empty">Aún no hay búsquedas. Las últimas 20 aparecerán aquí.</p>
          ) : (
            <ul className="history-list">
              {entries.map((e) => (
                <li key={e.at}>
                  <button
                    type="button"
                    className="history-item"
                    onClick={() => {
                      close();
                      onPick(e.text);
                    }}
                  >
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
          )}
        </>
      )}
    </HeaderMenu>
  );
}
