/**
 * Módulo puro de similitud entre textos (sin dependencias de DOM ni de red).
 *
 * Similitud = (1 - distanciaLevenshtein / max(len(a), len(b))) * 100, redondeado.
 * Antes de comparar se normaliza: minúsculas, sin puntuación ni espacios sobrantes.
 * Las letras å, ä, ö, æ, ø se tratan como letras propias (no se quitan acentos).
 */

/** Separa un texto en puntos de código (no en unidades UTF-16). */
function chars(s: string): string[] {
  return Array.from(s);
}

/**
 * Normaliza un texto para compararlo:
 * - Unicode NFC (compone "a" + "◌̊" en "å", sin eliminar diacríticos)
 * - minúsculas
 * - elimina puntuación y símbolos (¡!¿?.,;:"«»()… etc.)
 * - colapsa espacios y recorta extremos
 */
export function normalize(text: string): string {
  return text
    .normalize('NFC')
    .toLowerCase()
    .replace(/[\p{P}\p{S}]+/gu, '')
    .replace(/\s+/gu, ' ')
    .trim();
}

/** Divide un texto normalizado en palabras. */
export function tokenize(text: string): string[] {
  const n = normalize(text);
  return n === '' ? [] : n.split(' ');
}

/** Distancia de Levenshtein (inserción, borrado y sustitución con coste 1). */
export function levenshtein(a: string, b: string): number {
  const x = chars(a);
  const y = chars(b);
  if (x.length === 0) return y.length;
  if (y.length === 0) return x.length;

  let prev = Array.from({ length: y.length + 1 }, (_, j) => j);
  let curr = new Array<number>(y.length + 1);

  for (let i = 1; i <= x.length; i++) {
    curr[0] = i;
    for (let j = 1; j <= y.length; j++) {
      const cost = x[i - 1] === y[j - 1] ? 0 : 1;
      curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
    }
    [prev, curr] = [curr, prev];
  }
  return prev[y.length];
}

/** Similitud sin redondear (0–1) entre dos cadenas YA normalizadas. */
function ratio(a: string, b: string): number {
  const max = Math.max(chars(a).length, chars(b).length);
  if (max === 0) return 1; // dos cadenas vacías son idénticas
  return 1 - levenshtein(a, b) / max;
}

/** Porcentaje de similitud (0–100, entero) entre dos textos. */
export function similarity(a: string, b: string): number {
  return Math.round(ratio(normalize(a), normalize(b)) * 100);
}

// ---------------------------------------------------------------------------
// Alineamiento palabra a palabra
// ---------------------------------------------------------------------------

export interface WordPair {
  /** Palabra del primer texto (null si no tiene pareja). */
  a: string | null;
  /** Palabra del segundo texto (null si no tiene pareja). */
  b: string | null;
  /** Similitud 0–100; 0 si alguna de las dos falta. */
  similarity: number;
}

/**
 * Alinea dos listas de palabras.
 * - Mismo número de palabras → por posición.
 * - Distinto número → alineamiento global de coste mínimo (tipo Needleman–Wunsch):
 *   emparejar dos palabras cuesta (1 - similitud) y dejar una sin pareja cuesta 1.
 *   Las palabras sin pareja aparecen con similitud 0.
 */
export function alignWords(a: string[], b: string[]): WordPair[] {
  if (a.length === b.length) {
    return a.map((w, i) => ({ a: w, b: b[i], similarity: Math.round(ratio(w, b[i]) * 100) }));
  }

  const n = a.length;
  const m = b.length;
  const GAP = 1;
  // cost[i][j] = coste mínimo de alinear a[0..i) con b[0..j)
  const cost: number[][] = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0));
  for (let i = 1; i <= n; i++) cost[i][0] = i * GAP;
  for (let j = 1; j <= m; j++) cost[0][j] = j * GAP;

  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= m; j++) {
      cost[i][j] = Math.min(
        cost[i - 1][j - 1] + (1 - ratio(a[i - 1], b[j - 1])),
        cost[i - 1][j] + GAP,
        cost[i][j - 1] + GAP,
      );
    }
  }

  // Reconstrucción del camino (preferencia: emparejar > hueco en b > hueco en a).
  const out: WordPair[] = [];
  let i = n;
  let j = m;
  const EPS = 1e-9;
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0) {
      const r = ratio(a[i - 1], b[j - 1]);
      if (Math.abs(cost[i][j] - (cost[i - 1][j - 1] + (1 - r))) < EPS) {
        out.push({ a: a[i - 1], b: b[j - 1], similarity: Math.round(r * 100) });
        i--;
        j--;
        continue;
      }
    }
    if (i > 0 && Math.abs(cost[i][j] - (cost[i - 1][j] + GAP)) < EPS) {
      out.push({ a: a[i - 1], b: null, similarity: 0 });
      i--;
    } else {
      out.push({ a: null, b: b[j - 1], similarity: 0 });
      j--;
    }
  }
  return out.reverse();
}

export interface Comparison {
  /** Similitud global (0–100) del texto completo normalizado. */
  similarity: number;
  /** Desglose palabra a palabra (vacío si ambos textos son de una sola palabra o menos). */
  words: WordPair[];
}

/** Compara dos textos: similitud global y, si son frases, desglose por palabras. */
export function compareTexts(a: string, b: string): Comparison {
  const ta = tokenize(a);
  const tb = tokenize(b);
  const isPhrase = ta.length > 1 || tb.length > 1;
  return {
    similarity: similarity(a, b),
    words: isPhrase ? alignWords(ta, tb) : [],
  };
}

// ---------------------------------------------------------------------------
// Diff carácter a carácter (para resaltar visualmente)
// ---------------------------------------------------------------------------

export interface Segment {
  text: string;
  /** true si el fragmento coincide con el otro texto. */
  same: boolean;
}

function pushSeg(list: Segment[], ch: string, same: boolean) {
  const last = list[list.length - 1];
  if (last && last.same === same) last.text += ch;
  else list.push({ text: ch, same });
}

/**
 * Diff carácter a carácter sobre los textos ORIGINALES (los que se muestran).
 * La comparación ignora mayúsculas; la puntuación cuenta como carácter normal.
 * Devuelve, para cada texto, sus fragmentos marcados como iguales o distintos.
 */
export function diffChars(a: string, b: string): { a: Segment[]; b: Segment[] } {
  const x = chars(a.normalize('NFC'));
  const y = chars(b.normalize('NFC'));
  const eq = (p: string, q: string) => p.toLowerCase() === q.toLowerCase();

  // Matriz de distancias de edición completa para poder reconstruir el camino.
  const d: number[][] = Array.from({ length: x.length + 1 }, (_, i) => {
    const row = new Array<number>(y.length + 1).fill(0);
    row[0] = i;
    return row;
  });
  for (let j = 0; j <= y.length; j++) d[0][j] = j;
  for (let i = 1; i <= x.length; i++) {
    for (let j = 1; j <= y.length; j++) {
      d[i][j] = Math.min(
        d[i - 1][j] + 1,
        d[i][j - 1] + 1,
        d[i - 1][j - 1] + (eq(x[i - 1], y[j - 1]) ? 0 : 1),
      );
    }
  }

  const sa: Segment[] = [];
  const sb: Segment[] = [];
  let i = x.length;
  let j = y.length;
  const ra: [string, boolean][] = [];
  const rb: [string, boolean][] = [];
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && d[i][j] === d[i - 1][j - 1] + (eq(x[i - 1], y[j - 1]) ? 0 : 1)) {
      const same = eq(x[i - 1], y[j - 1]);
      ra.push([x[i - 1], same]);
      rb.push([y[j - 1], same]);
      i--;
      j--;
    } else if (i > 0 && d[i][j] === d[i - 1][j] + 1) {
      ra.push([x[i - 1], false]);
      i--;
    } else {
      rb.push([y[j - 1], false]);
      j--;
    }
  }
  for (let k = ra.length - 1; k >= 0; k--) pushSeg(sa, ra[k][0], ra[k][1]);
  for (let k = rb.length - 1; k >= 0; k--) pushSeg(sb, rb[k][0], rb[k][1]);
  return { a: sa, b: sb };
}

/** Todas las parejas (i, j) con i < j de una lista de n elementos. */
export function pairs<T>(items: readonly T[]): [T, T][] {
  const out: [T, T][] = [];
  for (let i = 0; i < items.length; i++) {
    for (let j = i + 1; j < items.length; j++) out.push([items[i], items[j]]);
  }
  return out;
}
