import React from 'react';
import { TRADITIONS_DB } from '../engine/astroCalc';

export const SourceLedger: React.FC = () => {
  const flaggedCount = TRADITIONS_DB.traditions.reduce(
    (sum, t) => sum + t.entries.filter((e) => !e.source || e.sourceStatus === 'flagged_no_source').length,
    0,
  );
  const modernCount = TRADITIONS_DB.traditions.filter((t) => t.modernInvention).length;

  return (
    <section className="editorial-section source-ledger" aria-labelledby="sources-heading">
      <div className="section-head section-head-row">
        <div>
          <h2 id="sources-heading" className="whisper-heading">
            Where the meanings come from
          </h2>
          <p className="section-note">
            We found no old source for {flaggedCount} of the meanings, and {modernCount} of the six traditions is a modern invention. Both are marked.
          </p>
        </div>
      </div>

      <div className="ledger-body">
          <p className="ledger-disclaimer">{TRADITIONS_DB.editorialDisclaimer}</p>
          {TRADITIONS_DB.traditions.map((trad) => {
            const sample = trad.entries[0];
            const noSourceEntries = trad.entries.filter((e) => e.source === null);
            return (
              <article key={trad.key} className="ledger-trad">
                <div className="ledger-trad-head">
                  <h3>
                    {trad.roman}. {trad.name}
                  </h3>
                  {trad.modernInvention && (
                    <span className="pill-tag pill-tag-solid-black">Invented in 1948</span>
                  )}
                  {noSourceEntries.length > 0 && (
                    <span className="pill-tag pill-tag-light">
                      {noSourceEntries.length} with no source
                    </span>
                  )}
                </div>
                <p className="ledger-line">
                  <span className="micro-inline">Background: </span>
                  {trad.eraNote}
                </p>
                <p className="ledger-line">
                  <span className="micro-inline">How dates are matched: </span>
                  {trad.boundaryNote}
                </p>
                <p className="ledger-line">
                  <span className="micro-inline">Source: </span>
                  {sample.source ? (
                    <span>{sample.source}</span>
                  ) : (
                    <strong className="flag-text">
                      No old source found. {sample.sourceNote}
                    </strong>
                  )}
                </p>
                <p className="ledger-muted">{trad.weightDisclaimer}</p>
              </article>
            );
          })}
      </div>
    </section>
  );
};
