import React from 'react';
import moonUrl from '../assets/sky/moon.webp';
import { moonShadowPath } from '../engine/sky';

/** The Moon in its real phase. */
export const MoonDisc: React.FC<{ phaseDeg: number; label: string }> = ({ phaseDeg, label }) => (
  <svg className="moon-disc" viewBox="-60 -60 120 120" role="img" aria-label={label}>
    <image href={moonUrl} x="-50" y="-50" width="100" height="100" />
    <path d={moonShadowPath(phaseDeg, 50.4)} />
  </svg>
);
