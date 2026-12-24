import React, { useState } from 'react';
import { TRADITIONS_DB } from '../engine/astroCalc';

export const SourceLedger: React.FC = () => {
  const [open, setOpen] = useState(false);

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
            Provenance
          </h2>
          <p className="section-note">
            {flaggedCount} entries flagged without a verified primary source · {modernCount} tradition labeled a modern invention.
          </p>
        </div>
        <button
          type="button"
          className="ghost-pill ghost-pill-light"
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
        >
          {open ? 'Hide ledger' : 'Inspect sources'}
        </button>
      </div>

      {open && (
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
                    <span className="pill-tag pill-tag-solid-black">Modern invention (1948)</span>
                  )}
                  {noSourceEntries.length > 0 && (
                    <span className="pill-tag pill-tag-light">
                      {noSourceEntries.length} flagged: no source
                    </span>
                  )}
                </div>
                <p className="ledger-line">
                  <span className="micro-inline">Era / Basis — </span>
                  {trad.eraNote}
                </p>
                <p className="ledger-line">
                  <span className="micro-inline">Boundary — </span>
                  {trad.boundaryNote}
                </p>
                <p className="ledger-line">
                  <span className="micro-inline">Citation — </span>
                  {sample.source ? (
                    <span>{sample.source}</span>
                  ) : (
                    <strong className="flag-text">
                      FLAGGED — No primary ancient source verified (never invented). {sample.sourceNote}
                    </strong>
                  )}
                </p>
                <p className="ledger-muted">{trad.weightDisclaimer}</p>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
};
