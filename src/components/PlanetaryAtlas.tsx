import React from 'react';
import { CLASSICAL_PLANETS } from '../data/planets';

interface PlanetaryAtlasProps {
  activeWeekday: number;
  onSelectWeekday: (weekdayIndex: number) => void;
}

/**
 * Full-bleed gallery strip displaying the Seven Classical Planets of astrology
 * (Western & Vedic Navagraha weekdays). Selecting any plate focuses its daily ritual.
 */
export const PlanetaryAtlas: React.FC<PlanetaryAtlasProps> = ({
  activeWeekday,
  onSelectWeekday,
}) => {
  return (
    <section className="editorial-section planetary-atlas" aria-labelledby="planets-heading">
      <div className="section-head section-head-row">
        <div>
          <h2 id="planets-heading" className="whisper-heading on-dark">
            Seven Planets
          </h2>
          <p className="section-note on-dark-muted">
            Classical rulers shared by Western astrology and Jyotisha. Select any sphere to focus its daily ritual.
          </p>
        </div>
        <span className="pill-tag pill-tag-dark">Navagraha · Classical VII</span>
      </div>

      <div className="planet-gallery" role="list">
        {CLASSICAL_PLANETS.map((planet) => {
          const isSelected = activeWeekday === planet.weekdayIndex;
          return (
            <button
              key={planet.id}
              type="button"
              role="listitem"
              aria-pressed={isSelected}
              className={`planet-plate${isSelected ? ' is-selected' : ''}`}
              onClick={() => onSelectWeekday(planet.weekdayIndex)}
            >
              <div className="planet-img-wrap">
                <img
                  src={planet.image}
                  alt={`${planet.name} (${planet.sanskrit}) — ${planet.weekdayLabel}`}
                  className="planet-img"
                  loading="lazy"
                />
              </div>
              <div className="planet-meta">
                <div className="planet-title-row">
                  <span className="planet-name">
                    {planet.name}
                  </span>
                  <span className="planet-day">{planet.weekdayLabel.slice(0, 3)}</span>
                </div>
                <div className="planet-sanskrit">{planet.sanskrit}</div>
                <div className="planet-motif">{planet.motif}</div>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
};
