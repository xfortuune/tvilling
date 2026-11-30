import { useEffect, useId, useRef, useState } from 'react';
import { LANGUAGES, MAIN_LANGUAGE } from '../config/languages';

interface Props {
  enabled: string[];
  onToggle: (code: string) => void;
}

/** Icono de ajustes (arriba a la derecha) con el panel para elegir idiomas. */
export function Settings({ enabled, onToggle }: Props) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const panelId = useId();
  const others = enabled.filter((c) => c !== MAIN_LANGUAGE.code);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        btnRef.current?.focus();
      }
    };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div className="settings" ref={rootRef}>
      <button
        ref={btnRef}
        type="button"
        className={`settings-btn${open ? ' is-open' : ''}`}
        aria-label="Ajustes de idiomas"
        aria-expanded={open}
        aria-controls={panelId}
        title="Ajustes"
        onClick={() => setOpen((o) => !o)}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M10.3 3.4a1.8 1.8 0 0 1 3.4 0l.3.9a1.8 1.8 0 0 0 2.5 1l.8-.4a1.8 1.8 0 0 1 2.4 2.4l-.4.8a1.8 1.8 0 0 0 1 2.5l.9.3a1.8 1.8 0 0 1 0 3.4l-.9.3a1.8 1.8 0 0 0-1 2.5l.4.8a1.8 1.8 0 0 1-2.4 2.4l-.8-.4a1.8 1.8 0 0 0-2.5 1l-.3.9a1.8 1.8 0 0 1-3.4 0l-.3-.9a1.8 1.8 0 0 0-2.5-1l-.8.4a1.8 1.8 0 0 1-2.4-2.4l.4-.8a1.8 1.8 0 0 0-1-2.5l-.9-.3a1.8 1.8 0 0 1 0-3.4l.9-.3a1.8 1.8 0 0 0 1-2.5l-.4-.8a1.8 1.8 0 0 1 2.4-2.4l.8.4a1.8 1.8 0 0 0 2.5-1Z" />
          <circle cx="12" cy="12" r="3" />
        </svg>
      </button>

      {open && (
        <div className="settings-panel" id={panelId} role="dialog" aria-label="Idiomas">
          <p className="settings-title">Idiomas</p>
          <p className="settings-hint">Elige a qué idiomas nórdicos traducir. Todos se comparan con el sueco.</p>
          <ul className="settings-list">
            {LANGUAGES.map((l) => {
              const on = enabled.includes(l.code);
              const isMain = l.code === MAIN_LANGUAGE.code;
              const lastOther = on && !isMain && others.length === 1;
              const locked = isMain || lastOther;
              const note = isMain
                ? 'Idioma principal: siempre activo'
                : lastOther
                  ? 'Necesitas al menos un idioma para comparar con el sueco'
                  : undefined;
              return (
                <li key={l.code}>
                  <label className={`lang-row${locked ? ' is-locked' : ''}`} title={note}>
                    <span className="flag" aria-hidden="true">
                      {l.flag}
                    </span>
                    <span className="lang-text">
                      <span className="lang-name">
                        {l.name}
                        {isMain && <span className="badge">Principal</span>}
                      </span>
                      <span className="lang-native">{isMain ? 'Siempre activo' : l.native}</span>
                    </span>
                    {isMain ? (
                      <svg className="lock" viewBox="0 0 24 24" aria-label="Bloqueado">
                        <rect x="5" y="10.5" width="14" height="10" rx="2.5" />
                        <path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" />
                      </svg>
                    ) : (
                      <span className="switch">
                        <input
                          type="checkbox"
                          role="switch"
                          checked={on}
                          disabled={locked}
                          aria-describedby={note ? `${panelId}-${l.code}` : undefined}
                          onChange={() => onToggle(l.code)}
                        />
                        <span className="switch-track" aria-hidden="true" />
                      </span>
                    )}
                  </label>
                  {note && (
                    <span id={`${panelId}-${l.code}`} className="sr-only">
                      {note}
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
