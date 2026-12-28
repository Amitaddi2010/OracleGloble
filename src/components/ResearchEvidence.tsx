import React, { useMemo, useState } from 'react';
import researchRaw from '../data/researchNotes.json';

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
  projects: ResearchProject[];
}

const DATA = researchRaw as ResearchData;

type FilterKey = 'all' | 'null' | 'confounded' | 'exploratory';

export const ResearchEvidence: React.FC = () => {
  const [filter, setFilter] = useState<FilterKey>('null');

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
            What the research says
          </h2>
          <p className="section-note">
            Studies have not found that astrology predicts events. That is why this app never does.
          </p>
        </div>
        <a
          href={DATA.repoUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="ghost-pill ghost-pill-light research-ext-link"
        >
          Read the source
        </a>
      </div>

      <p className="research-caveat">
        From <em>{DATA.sourceTitle}</em> by {DATA.author} (public domain). These are one author’s own studies of
        open data. Other scientists have not formally checked them.
      </p>

      <div className="research-filters" role="tablist" aria-label="Filter research findings">
        {(
          [
            ['null', `No link found (${counts.null})`],
            ['confounded', `Other causes (${counts.confounded})`],
            ['exploratory', `Early ideas (${counts.exploratory})`],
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
