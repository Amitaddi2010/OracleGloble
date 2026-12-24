import React, { useMemo, useState } from 'react';
import { Body, Ecliptic, EclipticGeoMoon, GeoVector, SunPosition } from 'astronomy-engine';
import researchRaw from '../data/researchNotes.json';
import type { BirthInput } from '../engine/types';
import { SuryaLagnaWheel } from './SuryaLagnaWheel';

interface ResearchProject {
  id: string;
  title: string;
  category: 'null' | 'confounded' | 'exploratory';
  verdict: string;
  sample: string;
  finding: string;
}

interface ResearchData {
  sourceTitle: string;
  author: string;
  license: string;
  repoUrl: string;
  caveat: string;
  projects: ResearchProject[];
}

const DATA = researchRaw as ResearchData;

interface ResearchEvidenceProps {
  birthInput: BirthInput;
}

function toUtcDate(input: BirthInput): Date {
  let hh = 12;
  let mm = 0;
  if (input.time && /^\d{1,2}:\d{2}$/.test(input.time)) {
    const [h, m] = input.time.split(':').map(Number);
    if (h >= 0 && h <= 23 && m >= 0 && m <= 59) {
      hh = h;
      mm = m;
    }
  }
  return new Date(Date.UTC(input.year, input.month - 1, input.day, hh, mm, 0));
}

function angularCosine(lonA: number, lonB: number): { deg: number; cos: number } {
  const diff = Math.abs((((lonA - lonB) % 360) + 540) % 360 - 180);
  const cos = Math.cos((diff * Math.PI) / 180);
  return { deg: diff, cos };
}

type FilterKey = 'all' | 'null' | 'confounded' | 'exploratory';

export const ResearchEvidence: React.FC<ResearchEvidenceProps> = ({ birthInput }) => {
  const [filter, setFilter] = useState<FilterKey>('null');

  const pairs = useMemo(() => {
    const dt = toUtcDate(birthInput);
    const sunLon = SunPosition(dt).elon;
    const moonLon = EclipticGeoMoon(dt).lon;
    const jupLon = Ecliptic(GeoVector(Body.Jupiter, dt, true)).elon;
    const satLon = Ecliptic(GeoVector(Body.Saturn, dt, true)).elon;

    return [
      { label: 'Sun — Moon', ...angularCosine(sunLon, moonLon) },
      { label: 'Sun — Jupiter', ...angularCosine(sunLon, jupLon) },
      { label: 'Jupiter — Saturn', ...angularCosine(jupLon, satLon) },
    ];
  }, [birthInput]);

  const counts = useMemo(() => ({
    all: DATA.projects.length,
    null: DATA.projects.filter((p) => p.category === 'null').length,
    confounded: DATA.projects.filter((p) => p.category === 'confounded').length,
    exploratory: DATA.projects.filter((p) => p.category === 'exploratory').length,
  }), []);

  const visible = filter === 'all' ? DATA.projects : DATA.projects.filter((p) => p.category === filter);

  return (
    <section className="editorial-section research-section" aria-labelledby="evidence-heading">
      <div className="section-head section-head-row">
        <div>
          <h2 id="evidence-heading" className="whisper-heading">
            Empirical Notes
          </h2>
          <p className="section-note">
            Why Oracle Globe never predicts health, wealth, lifespan, or compatibility — grounded in open empirical testing.
          </p>
        </div>
        <a
          href={DATA.repoUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="ghost-pill ghost-pill-light research-ext-link"
        >
          Source · CC0-1.0
        </a>
      </div>

      {/* Live geometric cosine readout (continuous metric from Oshop's methodology) */}
      <div className="cosine-strip">
        <div className="cosine-head">
          <span className="micro-label">
            Continuous Cosine Aspect Metric ({birthInput.year}-{String(birthInput.month).padStart(2, '0')}-{String(birthInput.day).padStart(2, '0')})
          </span>
          <span className="cosine-legend">+1 conjunction · 0 square · −1 opposition</span>
        </div>
        <div className="cosine-grid">
          {pairs.map((p) => (
            <div key={p.label} className="cosine-cell">
              <div className="cosine-pair">{p.label}</div>
              <div className="cosine-val">{p.cos >= 0 ? `+${p.cos.toFixed(2)}` : p.cos.toFixed(2)}</div>
              <div className="cosine-deg">{p.deg.toFixed(1)}° separation</div>
            </div>
          ))}
        </div>
      </div>

      {/* Surya Lagna (Solar House) whole-sign wheel + Generational Confound toggle */}
      <SuryaLagnaWheel birthInput={birthInput} />

      <p className="research-caveat">
        Attributed to <strong>{DATA.author}</strong>, <em>{DATA.sourceTitle}</em> ({DATA.license}).{' '}
        {DATA.caveat}
      </p>

      <div className="research-filters" role="tablist" aria-label="Filter research findings">
        {(
          [
            ['null', `Null results (${counts.null})`],
            ['confounded', `Confounded (${counts.confounded})`],
            ['exploratory', `Exploratory (${counts.exploratory})`],
            ['all', `All (${counts.all})`],
          ] as Array<[FilterKey, string]>
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={filter === key}
            className={`ghost-pill ghost-pill-light filter-pill${filter === key ? ' is-selected' : ''}`}
            onClick={() => setFilter(key)}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="research-list" role="list">
        {visible.map((p) => (
          <article key={p.id} role="listitem" className="research-row">
            <div className="research-id">P{p.id}</div>
            <div className="research-main">
              <div className="research-title-line">
                <h3 className="research-title">{p.title}</h3>
                <span className={`pill-tag ${p.category === 'null' ? 'pill-tag-light' : 'pill-tag-solid-black'}`}>
                  {p.verdict}
                </span>
              </div>
              <p className="research-finding">{p.finding}</p>
            </div>
            <div className="research-sample">{p.sample}</div>
          </article>
        ))}
      </div>
    </section>
  );
};
