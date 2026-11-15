import type { TargetLanguage } from '../config/languages';
import type { WordPair } from '../lib/similarity';
import { SimilarityBar, similarityColor } from './SimilarityGauge';

interface Props {
  words: WordPair[];
  a: TargetLanguage;
  b: TargetLanguage;
}

export function WordBreakdown({ words, a, b }: Props) {
  return (
    <section className="panel" aria-labelledby="words-title">
      <h2 id="words-title" className="panel-title">
        Palabra a palabra
      </h2>
      <div className="words" role="table" aria-label={`Comparación por palabras entre ${a.name} y ${b.name}`}>
        <div className="words-row words-head" role="row">
          <span role="columnheader">
            <span aria-hidden="true">{a.flag}</span> {a.name}
          </span>
          <span role="columnheader">
            <span aria-hidden="true">{b.flag}</span> {b.name}
          </span>
          <span role="columnheader" className="words-pct-h">
            Similitud
          </span>
        </div>
        {words.map((w, i) => (
          <div className="words-row" role="row" key={i}>
            <span role="cell" className={w.a ? 'word' : 'word missing'}>
              {w.a ?? '—'}
            </span>
            <span role="cell" className={w.b ? 'word' : 'word missing'}>
              {w.b ?? '—'}
            </span>
            <span role="cell" className="words-pct">
              <SimilarityBar value={w.similarity} />
              <span className="num" style={{ color: similarityColor(w.similarity) }}>
                {w.similarity}%
              </span>
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}
