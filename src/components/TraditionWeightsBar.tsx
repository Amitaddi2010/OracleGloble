import React from 'react';
import { getPlanetById, TRADITION_PLANET_MAP } from '../data/planets';
import { MAX_USER_WEIGHT, MIN_USER_WEIGHT, WEIGHT_STEP } from '../engine/astroCalc';
import type { MatchedTraditionResult, TraditionKey } from '../engine/types';

interface TraditionWeightsBarProps {
  matches: MatchedTraditionResult[];
  onAdjustWeight: (key: TraditionKey, delta: number) => void;
  onResetWeights: () => void;
}

export const TraditionWeightsBar: React.FC<TraditionWeightsBarProps> = ({
  matches,
  onAdjustWeight,
  onResetWeights,
}) => {
  const isDefault = matches.every((m) => Math.abs(m.userWeight - 1) < 0.001);

  return (
    <section className="editorial-section traditions-dark" aria-labelledby="traditions-heading">
      <div className="section-head section-head-row">
        <div>
          <h2 id="traditions-heading" className="whisper-heading on-dark">
            Your sign in each tradition
          </h2>
          <p className="section-note on-dark-muted">
            Tap Like on the ones that speak to you, and they count for more in your main themes.
          </p>
        </div>
        <button
          type="button"
          className="ghost-pill ghost-pill-dark"
          onClick={onResetWeights}
          disabled={isDefault}
        >
          Count all equally
        </button>
      </div>

      <div className="traditions-grid">
        {matches.map((m) => {
          const canLess = m.userWeight > MIN_USER_WEIGHT;
          const canLike = m.userWeight < MAX_USER_WEIGHT;
          const planet = getPlanetById(TRADITION_PLANET_MAP[m.tradition.key]);
          return (
            <article
              key={m.tradition.key}
              className={`tradition-row${m.entry.sourceStatus === 'flagged_no_source' ? ' is-flagged' : ''}`}
            >
              <div className="trad-header-split">
                <div className="trad-header-copy">
                  <div className="trad-top">
                    <span className="trad-index">{m.tradition.roman}</span>
                    <span className="trad-name">{m.tradition.shortName}</span>
                    {m.tradition.modernInvention && (
                      <span className="pill-tag pill-tag-solid-white">Invented in 1948</span>
                    )}
                    {m.entry.sourceStatus === 'flagged_no_source' && (
                      <span className="pill-tag pill-tag-dark">No old source found</span>
                    )}
                  </div>
                  <div className="trad-sign">{m.entry.sign}</div>
                </div>
                <img
                  src={planet.image}
                  alt=""
                  aria-hidden="true"
                  className="trad-planet-thumb"
                  loading="lazy"
                />
              </div>
              <p className="trad-interp">{m.entry.interpretation}</p>
              {m.boundaryFlag && (
                <div className="trad-boundary" role="note">
                  {m.boundaryFlag}
                </div>
              )}

              <details className="trad-meta">
                <summary>How this was worked out</summary>
                {m.computedDetail}
              </details>

              <div className="trad-controls">
                <button
                  type="button"
                  className="ghost-pill ghost-pill-dark vote-pill"
                  disabled={!canLess}
                  onClick={() => onAdjustWeight(m.tradition.key, -WEIGHT_STEP)}
                  aria-label={`Give less weight to ${m.tradition.shortName}`}
                >
                  Less
                </button>
                <span className="trad-weight-readout" aria-live="polite">
                  Counts {Number(m.userWeight.toFixed(2))}×
                </span>
                <button
                  type="button"
                  className="ghost-pill ghost-pill-dark vote-pill atlas-btn-like"
                  disabled={!canLike}
                  onClick={() => onAdjustWeight(m.tradition.key, WEIGHT_STEP)}
                  aria-label={`Like and give more weight to ${m.tradition.shortName}`}
                >
                  Like
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
};
