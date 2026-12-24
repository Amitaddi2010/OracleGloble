import React, { useLayoutEffect, useRef } from 'react';
import { getPlanetByWeekday } from '../data/planets';
import { getWeekdayRitual } from '../engine/ranking';
import type { RankedThemeResult, ThemeKey } from '../engine/types';

interface ThemePanelProps {
  rankedThemes: RankedThemeResult[];
  selectedTheme: ThemeKey | null;
  onSelectTheme: (key: ThemeKey) => void;
  reducedMotion: boolean;
  showRanking?: boolean;
  showRitual?: boolean;
  weekdayIdx: number;
  onChangeWeekday: (idx: number) => void;
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export const ThemePanel: React.FC<ThemePanelProps> = ({
  rankedThemes,
  selectedTheme,
  onSelectTheme,
  reducedMotion,
  showRanking = true,
  showRitual = true,
  weekdayIdx,
  onChangeWeekday,
}) => {
  const ritual = getWeekdayRitual(weekdayIdx);
  const planet = getPlanetByWeekday(weekdayIdx);

  const rowRefs = useRef<Map<ThemeKey, HTMLDivElement>>(new Map());
  const prevTopsRef = useRef<Map<ThemeKey, number>>(new Map());
  const orderKey = rankedThemes.map((r) => r.theme.key).join('|');

  useLayoutEffect(() => {
    if (!showRanking) return;
    const newTops = new Map<ThemeKey, number>();
    rowRefs.current.forEach((el, key) => {
      newTops.set(key, el.getBoundingClientRect().top);
    });

    if (!reducedMotion && prevTopsRef.current.size > 0) {
      rowRefs.current.forEach((el, key) => {
        const prevTop = prevTopsRef.current.get(key);
        const currTop = newTops.get(key);
        if (prevTop !== undefined && currTop !== undefined) {
          const dy = prevTop - currTop;
          if (Math.abs(dy) > 2) {
            el.style.transition = 'none';
            el.style.transform = `translateY(${dy}px)`;
            requestAnimationFrame(() => {
              el.style.transition = 'transform 850ms cubic-bezier(0.19, 1, 0.22, 1)';
              el.style.transform = 'translateY(0)';
            });
          }
        }
      });
    }

    prevTopsRef.current = newTops;
  }, [orderKey, reducedMotion, showRanking]);

  const activeKey: ThemeKey = selectedTheme ?? rankedThemes[0].theme.key;

  return (
    <div className="panel-stack">
      {showRanking && (
        <section className="editorial-section" aria-labelledby="ranked-themes-heading">
          <div className="section-head">
            <h2 id="ranked-themes-heading" className="whisper-heading">
              Your Birth Blueprint
            </h2>
            <p className="section-note">
              Your long-term themes across all six traditions — open any row to see why it ranked here and check the exact math.
            </p>
          </div>

          <details className="math-formula-details">
            <summary className="math-formula-summary">How this score is calculated</summary>
            <p className="formula-line">
              <span>Each tradition scores a theme from 1–10. We average those scores using your custom weights (never called accuracy):</span>
              <code>Score = (Σ (entryWeight × userWeight) ÷ Σ (10 × userWeight)) × 100</code>
            </p>
          </details>

          <div className="rank-list" role="list">
            {rankedThemes.map((rt) => {
              const isOpen = activeKey === rt.theme.key;
              return (
                <div
                  key={rt.theme.key}
                  role="listitem"
                  ref={(el) => {
                    if (el) rowRefs.current.set(rt.theme.key, el);
                    else rowRefs.current.delete(rt.theme.key);
                  }}
                  className={`rank-item${isOpen ? ' is-open' : ''}`}
                >
                  <button
                    type="button"
                    className="rank-header"
                    aria-expanded={isOpen}
                    onClick={() => onSelectTheme(rt.theme.key)}
                  >
                    <span className="rank-num">0{rt.rank}</span>
                    <span className="rank-name-block">
                      <span className="rank-title">{rt.theme.label}</span>
                      <span className="rank-meta">
                        {rt.theme.latin} · {rt.agreeingCount}/6 agree (7+)
                      </span>
                    </span>
                    <span className="rank-meter" aria-hidden="true">
                      <span
                        className="rank-meter-fill"
                        style={{ width: `${rt.score}%` }}
                      />
                    </span>
                    <span className="rank-score">{rt.score}</span>
                  </button>

                  {isOpen && (
                    <div className="rank-body">
                      <div className="rank-editorial-cols">
                        <p className="why-block">
                          <span className="micro-label">Why this rank</span>
                          {rt.whyThisRank}
                        </p>
                        <p className="action-block">
                          <span className="micro-label">One positive action</span>
                          {rt.positiveAction}
                        </p>
                      </div>

                      <details className="calc-details">
                        <summary className="math-formula-summary">
                          See exact math for {rt.theme.label}
                        </summary>
                        <div className="calc-wrap">
                          <table className="calc-table">
                            <thead>
                              <tr>
                                <th scope="col">Tradition</th>
                                <th scope="col">Sign</th>
                                <th scope="col" className="num">Entry</th>
                                <th scope="col" className="num">Wt.</th>
                                <th scope="col" className="num">Contrib.</th>
                              </tr>
                            </thead>
                            <tbody>
                              {rt.contributions.map((c) => (
                                <tr key={c.traditionKey}>
                                  <td>
                                    {c.traditionName}
                                    {c.modernInvention ? '*' : ''}
                                    {c.sourceStatus === 'flagged_no_source' ? '†' : ''}
                                  </td>
                                  <td>{c.sign.split(' (')[0]}</td>
                                  <td className="num">{c.entryWeight}</td>
                                  <td className="num">{c.userWeight.toFixed(2)}</td>
                                  <td className="num">{c.contribution.toFixed(2)}</td>
                                </tr>
                              ))}
                            </tbody>
                            <tfoot>
                              <tr>
                                <td colSpan={4}>
                                  ({rt.rawSum.toFixed(2)} ÷ {rt.maxPossible.toFixed(2)}) × 100
                                </td>
                                <td className="num">
                                  <strong>{rt.score}</strong>
                                </td>
                              </tr>
                            </tfoot>
                          </table>
                          <p className="calc-footnotes">
                            * Modern invention (1948) · † No primary ancient source verified
                          </p>
                        </div>
                      </details>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {showRitual && (
        <section className="editorial-section ritual-section" aria-labelledby="ritual-heading">
          <div className="section-head">
            <h2 id="ritual-heading" className="whisper-heading">
              Daily Ritual
            </h2>
            <p className="section-note">
              {ritual.dayName} — {ritual.planetaryRuler}
            </p>
          </div>

          <div className="weekday-tabs" role="tablist" aria-label="Choose weekday ritual">
            {WEEKDAYS.map((label, idx) => (
              <button
                key={label}
                type="button"
                role="tab"
                aria-selected={weekdayIdx === idx}
                className={`ghost-pill ghost-pill-light weekday-pill${weekdayIdx === idx ? ' is-selected' : ''}`}
                onClick={() => onChangeWeekday(idx)}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="ritual-grid">
            <div className="ritual-col">
              <div className="ritual-planet-card">
                <img
                  src={planet.image}
                  alt={`${planet.name} (${planet.sanskrit}) — ruler of ${ritual.dayName}`}
                  className="ritual-planet-img"
                />
                <div className="ritual-planet-caption">
                  <div>
                    <div className="micro-label on-dark-label">Ruling sphere · {ritual.dayName}</div>
                    <div className="ritual-planet-title">
                      {planet.name} <span>({planet.sanskrit})</span>
                    </div>
                  </div>
                  <div className="ritual-planet-motif">{planet.motif}</div>
                </div>
              </div>

              <div className="ritual-color-row">
                <span
                  className="ritual-swatch"
                  style={{ backgroundColor: ritual.colorHex }}
                  aria-hidden="true"
                />
                <div>
                  <div className="micro-label">Weekday colour</div>
                  <div className="ritual-value">
                    {ritual.colorName} ({ritual.colorHex})
                  </div>
                  <div className="ritual-sub">{ritual.colorNote}</div>
                </div>
              </div>

              <div className="ritual-block">
                <div className="micro-label">
                  Meditation · {ritual.meditationMinutes} min
                </div>
                <h3 className="ritual-subheading">{ritual.meditationTitle}</h3>
                <p className="ritual-body">{ritual.meditationPrompt}</p>
              </div>
            </div>

            <div className="ritual-col">
              <div className="micro-label">Surya Namaskar (Gentle Sequence)</div>
              <p className="ritual-sub">{ritual.suryaFocus}</p>
              <ol className="surya-list">
                {ritual.suryaSteps.map((step, i) => (
                  <li key={i}>{step}</li>
                ))}
              </ol>
              <aside className="safety-note" role="note" aria-label="Exercise safety note">
                <strong>Exercise safety note:</strong>{' '}
                {ritual.safetyNote.replace(/^Exercise safety note:\s*/i, '')}
              </aside>
            </div>
          </div>
        </section>
      )}
    </div>
  );
};
