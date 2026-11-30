import { useEffect, useId, useRef, useState, type ReactNode } from 'react';

interface Props {
  /** Texto accesible del botón. */
  label: string;
  /** Icono (SVG) del botón. */
  icon: ReactNode;
  /** Contenido del panel; recibe `close` para cerrarlo desde dentro. */
  children: (close: () => void) => ReactNode;
  className?: string;
}

/** Botón pequeño con icono en la cabecera que abre un panel flotante. */
export function HeaderMenu({ label, icon, children, className = '' }: Props) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const panelId = useId();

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
    <div className={`menu ${className}`} ref={rootRef}>
      <button
        ref={btnRef}
        type="button"
        className={`menu-btn${open ? ' is-open' : ''}`}
        aria-label={label}
        aria-expanded={open}
        aria-controls={panelId}
        title={label}
        onClick={() => setOpen((o) => !o)}
      >
        {icon}
      </button>
      {open && (
        <div className="menu-panel" id={panelId} role="dialog" aria-label={label}>
          {children(() => setOpen(false))}
        </div>
      )}
    </div>
  );
}
