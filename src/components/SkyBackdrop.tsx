import React from 'react';
import { skyPeriod, type SkyPeriod } from '../engine/sky';

// Fixed scatter, so the stars never jump between renders
const STARS = Array.from({ length: 90 }, (_, i) => ({
  x: ((i + 1) * 75.48777) % 100,
  y: (((i + 1) * 56.98403) % 100) * 0.72,
  size: i % 11 === 0 ? 3 : i % 4 === 0 ? 2 : 1.3,
  delay: (i % 9) * 0.7,
}));

export const SkyHorizon: React.FC = () => (
  <svg className="sky-horizon" aria-hidden="true" viewBox="0 0 1200 200" preserveAspectRatio="none">
    <path className="far" d="M0 90C120 60 210 40 330 74S560 118 700 66s260-52 500 22v112H0Z" />
    <path className="near" d="M0 130c160-34 300 12 460 2s250-58 410-30 200 44 330 18v80H0Z" />
  </svg>
);

/** A sky in the colours of the reader's hour, with a dark horizon to stand on. */
export const SkyBackdrop: React.FC<{ period?: SkyPeriod; horizon?: boolean }> = ({
  period = skyPeriod(new Date().getHours()),
  horizon = true,
}) => (
  <div className={`sky sky-${period}`} aria-hidden="true">
    <div className="sky-stars">
      {STARS.map((s, i) => (
        <i key={i} style={{ left: `${s.x}%`, top: `${s.y}%`, width: s.size, height: s.size, animationDelay: `${s.delay}s` }} />
      ))}
    </div>
    {horizon && <SkyHorizon />}
  </div>
);
