import React, { useRef, useState } from 'react';

interface YearDialProps {
  year: number;
  min?: number;
  max?: number;
  onChange: (year: number) => void;
}

export const YearDial: React.FC<YearDialProps> = ({
  year,
  min = 1950,
  max = 2030,
  onChange,
}) => {
  const dragStartRef = useRef<{ x: number; startYear: number } | null>(null);
  const [dragging, setDragging] = useState(false);

  const ticks: number[] = [];
  for (let offset = -6; offset <= 6; offset++) {
    ticks.push(year + offset);
  }

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    dragStartRef.current = { x: e.clientX, startYear: year };
    setDragging(true);
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStartRef.current) return;
    const dx = e.clientX - dragStartRef.current.x;
    const deltaYears = Math.round(-dx / 22);
    const next = Math.min(max, Math.max(min, dragStartRef.current.startYear + deltaYears));
    if (next !== year) {
      onChange(next);
    }
  };

  const handlePointerUp = () => {
    dragStartRef.current = null;
    setDragging(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
      e.preventDefault();
      onChange(Math.max(min, year - 1));
    } else if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
      e.preventDefault();
      onChange(Math.min(max, year + 1));
    } else if (e.key === 'PageDown') {
      e.preventDefault();
      onChange(Math.max(min, year - 5));
    } else if (e.key === 'PageUp') {
      e.preventDefault();
      onChange(Math.min(max, year + 5));
    }
  };

  return (
    <div className="year-dial-wrap">
      <div className="year-dial-header">
        <span className="micro-label">Year Dial (Scrub Live)</span>
        <span className="year-dial-readout" aria-live="polite">
          {year}
        </span>
      </div>
      <div className="year-dial-row">
        <button
          type="button"
          className="ghost-pill ghost-pill-light dial-step-pill"
          onClick={() => onChange(Math.max(min, year - 1))}
          disabled={year <= min}
          aria-label="Decrease year by 1"
        >
          −
        </button>
        <div
          className={`year-dial-track${dragging ? ' is-dragging' : ''}`}
          role="slider"
          tabIndex={0}
          aria-label="Scrub birth year"
          aria-valuemin={min}
          aria-valuemax={max}
          aria-valuenow={year}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onKeyDown={handleKeyDown}
        >
          <div className="year-dial-pointer" aria-hidden="true" />
          <div className="year-dial-ticks" aria-hidden="true">
            {ticks.map((t) => {
              const outOfRange = t < min || t > max;
              const isMajor = t % 5 === 0;
              const isCenter = t === year;
              return (
                <div
                  key={t}
                  className={`year-dial-tick${isMajor ? ' is-major' : ''}${isCenter ? ' is-center' : ''}${outOfRange ? ' is-out' : ''}`}
                >
                  <span className="tick-mark" />
                  {(isMajor || isCenter) && !outOfRange && (
                    <span className="tick-label">{String(t).slice(-2)}</span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
        <button
          type="button"
          className="ghost-pill ghost-pill-light dial-step-pill"
          onClick={() => onChange(Math.min(max, year + 1))}
          disabled={year >= max}
          aria-label="Increase year by 1"
        >
          +
        </button>
      </div>
      <p className="year-dial-hint">
        Drag ruler or use arrow keys ({min}–{max} verified lunar-new-year span)
      </p>
    </div>
  );
};
