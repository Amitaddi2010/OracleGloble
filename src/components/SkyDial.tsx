import React, { useEffect, useMemo, useState } from 'react';
import jupiter from '../assets/sky/jupiter.webp';
import mars from '../assets/sky/mars.webp';
import mercury from '../assets/sky/mercury.webp';
import moon from '../assets/sky/moon.webp';
import saturn from '../assets/sky/saturn.webp';
import sun from '../assets/sky/sun.webp';
import venus from '../assets/sky/venus.webp';
import { computeSuryaLagnaChart } from '../engine/astroCalc';
import { shortestTurn } from '../engine/sky';
import type { BirthInput } from '../engine/types';
import { SIGNS } from './Zodiac';

// In the old geocentric order, nearest first
export const PLANETS = [
  { id: 'moon', image: moon, orbit: 62, size: 22 },
  { id: 'mercury', image: mercury, orbit: 75, size: 16 },
  { id: 'venus', image: venus, orbit: 87, size: 21 },
  { id: 'sun', image: sun, orbit: 101, size: 40 },
  { id: 'mars', image: mars, orbit: 114, size: 18 },
  { id: 'jupiter', image: jupiter, orbit: 126, size: 28 },
  { id: 'saturn', image: saturn, orbit: 140, size: 42 },
] as const;

const C = 200;
/** Zodiac longitude to a point: 0 degrees at the left, running anticlockwise. */
const at = (lon: number, r: number) => {
  const a = (lon * Math.PI) / 180;
  return [C - r * Math.cos(a), C + r * Math.sin(a)] as const;
};

/** The birth sky as a dial. Planets travel to their real positions when the date changes. */
export const SkyDial: React.FC<{ birthInput: BirthInput }> = ({ birthInput }) => {
  const [picked, setPicked] = useState('moon');
  const bodies = useMemo(() => {
    const all = computeSuryaLagnaChart(birthInput).bodies;
    return PLANETS.map((p) => all.find((b) => b.id === p.id)!);
  }, [birthInput]);

  // Kept unwrapped, so a planet crossing 360 degrees does not spin all the way back
  const [angles, setAngles] = useState(() => bodies.map((b, i) => b.siderealLon - 90 - i * 12));
  useEffect(() => {
    setAngles((prev) => prev.map((a, i) => a + shortestTurn(a, bodies[i].siderealLon)));
  }, [bodies]);

  const place = (rashiIndex: number) => `${SIGNS[rashiIndex].rashi} (${SIGNS[rashiIndex].name})`;
  const moonSign = bodies[0].rashiIndex;
  const chosen = bodies.find((b) => b.id === picked) ?? bodies[0];

  const [x1, y1] = at(moonSign * 30, 192);
  const [x2, y2] = at(moonSign * 30 + 30, 192);
  const [x3, y3] = at(moonSign * 30 + 30, 154);
  const [x4, y4] = at(moonSign * 30, 154);

  return (
    <figure className="sky-dial">
      <svg
        viewBox="0 0 400 400"
        role="img"
        aria-label={`Planets on the birth date: ${bodies.map((b) => `${b.name} in ${place(b.rashiIndex)}`).join(', ')}`}
      >
        <circle cx={C} cy={C} r="192" className="dial-face" />
        <path className="dial-mine" d={`M${x1} ${y1}A192 192 0 0 0 ${x2} ${y2}L${x3} ${y3}A154 154 0 0 1 ${x4} ${y4}Z`} />
        <circle cx={C} cy={C} r="192" className="dial-line" />
        <circle cx={C} cy={C} r="154" className="dial-line" />
        {PLANETS.map((p) => <circle key={p.id} cx={C} cy={C} r={p.orbit} className="dial-orbit" />)}
        {Array.from({ length: 72 }, (_, i) => {
          const [ax, ay] = at(i * 5, 154);
          const [bx, by] = at(i * 5, i % 6 === 0 ? 192 : 158);
          return <line key={i} x1={ax} y1={ay} x2={bx} y2={by} className="dial-line" />;
        })}
        {SIGNS.map((sign, i) => {
          const [x, y] = at(i * 30 + 15, 174);
          return (
            <path
              key={sign.name}
              className={`dial-glyph${i === moonSign ? ' is-mine' : ''}`}
              transform={`translate(${x - 11} ${y - 11}) scale(0.92)`}
              d={sign.d}
            />
          );
        })}

        <circle cx={C} cy={C} r="46" className="dial-heart" />
        <path key={moonSign} className="dial-heart-glyph" transform={`translate(${C - 21} ${C - 21}) scale(1.75)`} d={SIGNS[moonSign].d} />

        {PLANETS.map((p, i) => {
          const travel = { transitionDuration: `${1.3 + i * 0.12}s` };
          return (
            <g
              key={p.id}
              className={`dial-planet${picked === p.id ? ' is-picked' : ''}`}
              style={{ ...travel, transform: `rotate(${-angles[i]}deg)` }}
              onClick={() => setPicked(p.id)}
            >
              <circle cx={C - p.orbit} cy={C} r="17" className="dial-hit" />
              <image
                href={p.image}
                x={C - p.orbit - p.size / 2}
                y={C - p.size / 2}
                width={p.size}
                height={p.size}
                style={{ ...travel, transformOrigin: `${C - p.orbit}px ${C}px`, transform: `rotate(${angles[i]}deg)` }}
              />
            </g>
          );
        })}
      </svg>
      <figcaption>
        <strong>{chosen.name} in {place(chosen.rashiIndex)}</strong>
        <span>Vedic positions. Tap a planet to name it.</span>
      </figcaption>
    </figure>
  );
};
