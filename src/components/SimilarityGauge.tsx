import { useEffect, useState } from 'react';

/** Color según el valor: bajo → cálido (coral), alto → frío (verde azulado). */
const STOPS: [number, number, number][] = [
  // [valor, tono, saturación]
  [0, 10, 74], // coral
  [45, 34, 82], // ámbar
  [75, 120, 52], // verde
  [100, 172, 58], // verde azulado
];

export function similarityColor(value: number): string {
  const v = Math.max(0, Math.min(100, value));
  let i = 0;
  while (i < STOPS.length - 2 && v > STOPS[i + 1][0]) i++;
  const [v0, h0, s0] = STOPS[i];
  const [v1, h1, s1] = STOPS[i + 1];
  const t = (v - v0) / (v1 - v0);
  return `hsl(${(h0 + (h1 - h0) * t).toFixed(0)} ${(s0 + (s1 - s0) * t).toFixed(0)}% 46%)`;
}

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** Número que cuenta hasta el valor final. */
function useCountUp(target: number, ms = 900) {
  const [v, setV] = useState(prefersReducedMotion() ? target : 0);
  useEffect(() => {
    if (prefersReducedMotion()) {
      setV(target);
      return;
    }
    let raf = 0;
    const start = performance.now();
    const from = 0;
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / ms);
      const eased = 1 - Math.pow(1 - p, 3);
      setV(Math.round(from + (target - from) * eased));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, ms]);
  return v;
}

interface Props {
  value: number;
  label: string;
}

const R = 54;
const C = 2 * Math.PI * R;

export function SimilarityGauge({ value, label }: Props) {
  const shown = useCountUp(value);
  const [drawn, setDrawn] = useState(0);
  useEffect(() => {
    // Un frame a 0 y luego al valor para que la transición CSS se vea.
    setDrawn(0);
    const id = requestAnimationFrame(() => requestAnimationFrame(() => setDrawn(value)));
    return () => cancelAnimationFrame(id);
  }, [value]);

  const color = similarityColor(value);
  return (
    <figure className="gauge" style={{ ['--gauge' as string]: color }} aria-label={`${label}: ${value}%`}>
      <svg viewBox="0 0 128 128" role="img" aria-hidden="true">
        <circle className="gauge-track" cx="64" cy="64" r={R} />
        <circle
          className="gauge-value"
          cx="64"
          cy="64"
          r={R}
          strokeDasharray={C}
          strokeDashoffset={C * (1 - drawn / 100)}
        />
      </svg>
      <div className="gauge-center">
        <span className="gauge-number">
          {shown}
          <span className="gauge-pct">%</span>
        </span>
      </div>
      <figcaption>{label}</figcaption>
    </figure>
  );
}

/** Barra horizontal pequeña (pares y desglose por palabras). */
export function SimilarityBar({ value }: { value: number }) {
  const [w, setW] = useState(0);
  useEffect(() => {
    const id = requestAnimationFrame(() => setW(value));
    return () => cancelAnimationFrame(id);
  }, [value]);
  return (
    <span className="bar" aria-hidden="true">
      <span className="bar-fill" style={{ width: `${w}%`, background: similarityColor(value) }} />
    </span>
  );
}
