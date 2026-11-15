import { describe, expect, it } from 'vitest';
import {
  alignWords,
  compareTexts,
  diffChars,
  levenshtein,
  normalize,
  pairs,
  similarity,
  tokenize,
} from './similarity';

describe('normalize', () => {
  it('pasa a minúsculas y quita puntuación', () => {
    expect(normalize('Hej!')).toBe('hej');
    expect(normalize('¿Hola, qué tal?')).toBe('hola qué tal');
    expect(normalize('«Hei» – sa han.')).toBe('hei sa han');
  });

  it('colapsa espacios sobrantes', () => {
    expect(normalize('  god   morgen \n ')).toBe('god morgen');
  });

  it('no elimina å, ä, ö, æ, ø', () => {
    expect(normalize('Ål Ära Över Ærlig Ørret')).toBe('ål ära över ærlig ørret');
  });

  it('compone caracteres descompuestos (NFC)', () => {
    expect(normalize('å')).toBe('å');
  });
});

describe('levenshtein', () => {
  it('casos básicos', () => {
    expect(levenshtein('', '')).toBe(0);
    expect(levenshtein('abc', '')).toBe(3);
    expect(levenshtein('', 'abc')).toBe(3);
    expect(levenshtein('kitten', 'sitting')).toBe(3);
    expect(levenshtein('hej', 'hei')).toBe(1);
  });

  it('cuenta å, ä, ö, æ, ø como un único carácter distinto', () => {
    expect(levenshtein('ö', 'ø')).toBe(1);
    expect(levenshtein('ä', 'æ')).toBe(1);
    expect(levenshtein('ö', 'o')).toBe(1);
  });
});

describe('similarity', () => {
  it('ejemplos del enunciado', () => {
    expect(similarity('hej', 'hei')).toBe(67);
    expect(similarity('vinter', 'vinter')).toBe(100);
  });

  it('ignora mayúsculas y puntuación que añade DeepL', () => {
    expect(similarity('Hej!', 'hei')).toBe(67);
    expect(similarity('Vinter.', 'vinter')).toBe(100);
  });

  it('trata las letras nórdicas como distintas', () => {
    // söt vs søt: 1 sustitución sobre 3 letras
    expect(similarity('söt', 'søt')).toBe(67);
    expect(similarity('här', 'her')).toBe(67);
  });

  it('cadenas vacías', () => {
    expect(similarity('', '')).toBe(100);
    expect(similarity('', 'hej')).toBe(0);
    expect(similarity('hej', '')).toBe(0);
    expect(similarity('!!!', '...')).toBe(100); // solo puntuación → vacías tras normalizar
  });

  it('palabras totalmente distintas', () => {
    expect(similarity('abc', 'xyz')).toBe(0);
  });

  it('frases completas', () => {
    expect(similarity('Jag heter Anna.', 'Jeg heter Anna.')).toBe(93); // 1/14
    expect(similarity('God morgon!', 'God morgen!')).toBe(90); // 1/10
  });
});

describe('tokenize', () => {
  it('divide en palabras normalizadas', () => {
    expect(tokenize('Jag talar svenska!')).toEqual(['jag', 'talar', 'svenska']);
    expect(tokenize('   ')).toEqual([]);
  });
});

describe('alignWords', () => {
  it('mismo número de palabras → por posición', () => {
    expect(alignWords(['jag', 'heter', 'anna'], ['jeg', 'heter', 'anna'])).toEqual([
      { a: 'jag', b: 'jeg', similarity: 67 },
      { a: 'heter', b: 'heter', similarity: 100 },
      { a: 'anna', b: 'anna', similarity: 100 },
    ]);
  });

  it('distinto número → alineamiento por distancia mínima, huecos al 0%', () => {
    // sueco "jag har en hund" / noruego "jeg har hund" (ficticio, falta "en")
    expect(alignWords(['jag', 'har', 'en', 'hund'], ['jeg', 'har', 'hund'])).toEqual([
      { a: 'jag', b: 'jeg', similarity: 67 },
      { a: 'har', b: 'har', similarity: 100 },
      { a: 'en', b: null, similarity: 0 },
      { a: 'hund', b: 'hund', similarity: 100 },
    ]);
  });

  it('palabra extra en el segundo texto', () => {
    expect(alignWords(['huset'], ['det', 'huset'])).toEqual([
      { a: null, b: 'det', similarity: 0 },
      { a: 'huset', b: 'huset', similarity: 100 },
    ]);
  });

  it('listas vacías', () => {
    expect(alignWords([], [])).toEqual([]);
    expect(alignWords(['hej'], [])).toEqual([{ a: 'hej', b: null, similarity: 0 }]);
  });
});

describe('compareTexts', () => {
  it('palabra suelta: sin desglose', () => {
    expect(compareTexts('Hej!', 'Hei!')).toEqual({ similarity: 67, words: [] });
  });

  it('frase: similitud global + desglose', () => {
    const r = compareTexts('Jag heter Anna.', 'Jeg heter Anna.');
    expect(r.similarity).toBe(93);
    expect(r.words.map((w) => w.similarity)).toEqual([67, 100, 100]);
  });
});

describe('diffChars', () => {
  it('marca las letras distintas', () => {
    expect(diffChars('Hej!', 'Hei!')).toEqual({
      a: [
        { text: 'He', same: true },
        { text: 'j', same: false },
        { text: '!', same: true },
      ],
      b: [
        { text: 'He', same: true },
        { text: 'i', same: false },
        { text: '!', same: true },
      ],
    });
  });

  it('textos idénticos (ignorando mayúsculas) → todo igual', () => {
    expect(diffChars('Vinter', 'vinter')).toEqual({
      a: [{ text: 'Vinter', same: true }],
      b: [{ text: 'vinter', same: true }],
    });
  });

  it('inserciones y cadenas vacías', () => {
    expect(diffChars('', 'ab')).toEqual({ a: [], b: [{ text: 'ab', same: false }] });
    const r = diffChars('morgon', 'morgen');
    expect(r.a).toEqual([
      { text: 'morg', same: true },
      { text: 'o', same: false },
      { text: 'n', same: true },
    ]);
  });
});

describe('pairs', () => {
  it('genera todas las parejas', () => {
    expect(pairs(['SV', 'NB'])).toEqual([['SV', 'NB']]);
    expect(pairs(['SV', 'NB', 'DA'])).toEqual([
      ['SV', 'NB'],
      ['SV', 'DA'],
      ['NB', 'DA'],
    ]);
  });
});
