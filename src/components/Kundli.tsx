import React, { useId, useMemo, useState } from 'react';
import { computeKundli, type Graha, type KundliAnchor, type KundliHouse } from '../engine/kundli';
import type { BirthInput } from '../engine/types';
import { signNotes } from '../engine/wheelNotes';
import { BODY_THEMES, PlanetInHouseNote } from './SuryaLagnaWheel';
import { SIGNS, ZodiacGlyph } from './Zodiac';
import './kundli.css';

type ChartStyle = 'north' | 'south';
type Point = readonly [number, number];
const STYLE_KEY = 'oracle-globe-kundli-style';

/** North Indian houses 1 to 12 on a 4 by 4 grid. The houses stay put and the signs move. */
const NORTH: ReadonlyArray<readonly Point[]> = [
  [[2, 0], [3, 1], [2, 2], [1, 1]],
  [[0, 0], [2, 0], [1, 1]],
  [[0, 0], [1, 1], [0, 2]],
  [[0, 2], [1, 1], [2, 2], [1, 3]],
  [[0, 2], [1, 3], [0, 4]],
  [[0, 4], [1, 3], [2, 4]],
  [[2, 4], [1, 3], [2, 2], [3, 3]],
  [[2, 4], [3, 3], [4, 4]],
  [[4, 4], [3, 3], [4, 2]],
  [[4, 2], [3, 3], [2, 2], [3, 1]],
  [[4, 2], [3, 1], [4, 0]],
  [[4, 0], [3, 1], [2, 0]],
];

/** South Indian boxes for Mesha to Meena. The signs stay put and the houses move. */
const SOUTH: readonly Point[] = [
  [1, 0], [2, 0], [3, 0], [3, 1], [3, 2], [3, 3], [2, 3], [1, 3], [0, 3], [0, 2], [0, 1], [0, 0],
];

const UNIT = 100;

/** Splits marks into rows of the given sizes and centres each row. */
function rows(count: number, sizes: readonly number[], place: (row: number, offset: number, rowsUsed: number) => Point): Point[] {
  const used: number[] = [];
  for (let left = count, i = 0; left > 0; i++) {
    used.push(Math.min(left, sizes[Math.min(i, sizes.length - 1)]));
    left -= used[i];
  }
  return used.flatMap((n, row) => Array.from({ length: n }, (_, i) => place(row, i - (n - 1) / 2, used.length)));
}

/** Where the marks and the sign number go inside a North Indian house. */
function northLayout(house: number, count: number): { marks: Point[]; number: Point } {
  const i = house - 1;
  if (i % 3 === 0) {
    const cx = [200, 100, 200, 300][i / 3];
    const cy = [100, 200, 300, 200][i / 3];
    // The number sits in the corner nearest the middle of the chart
    return {
      marks: rows(count, [3], (row, offset, used) => [cx + offset * 31, cy + (row - (used - 1) / 2) * 24]),
      number: [cx + Math.sign(200 - cx) * 80, cy + Math.sign(200 - cy) * 80],
    };
  }
  const level = [2, 12, 6, 8].includes(house);
  if (level) {
    const cx = house === 2 || house === 6 ? 100 : 300;
    const from = (d: number) => (house === 2 || house === 12 ? d : 400 - d);
    return { marks: rows(count, [4, 3, 2], (row, offset) => [cx + offset * 31, from(22 + row * 23)]), number: [cx, from(86)] };
  }
  const cy = house === 3 || house === 11 ? 100 : 300;
  const from = (d: number) => (house === 3 || house === 5 ? d : 400 - d);
  return { marks: rows(count, [5, 3], (row, offset) => [from(21 + row * 31), cy + offset * 23]), number: [from(84), cy] };
}

function southLayout(rashiIndex: number, count: number): Point[] {
  const [x, y] = SOUTH[rashiIndex];
  return rows(count, [3], (row, offset) => [x * UNIT + 50 + offset * 31, y * UNIT + 38 + row * 19]);
}

function houseLabel(h: KundliHouse, isRising: boolean): string {
  const list = h.grahas.map((g) => g.name + (g.retrograde ? ' retrograde' : '')).join(', ') || 'none';
  return `House ${h.house}, ${h.rashi}, ${h.domain}.${isRising ? ' Rising sign.' : ''} Planets: ${list}`;
}

const Mark: React.FC<{ at: Point; graha?: Graha }> = ({ at, graha }) => (
  <text className={graha ? 'kundli-mark' : 'kundli-mark is-rising'} x={at[0]} y={at[1] + 5.5}>
    {graha ? graha.short : 'As'}
    {graha?.retrograde && <tspan className="kundli-retro" dy="-5">R</tspan>}
  </text>
);

export const Kundli: React.FC<{
  birthInput: BirthInput;
  title: string;
  /** Opens the birth details, where they are not already on the same page */
  onEditBirth?: () => void;
}> = ({ birthInput, title, onEditBirth }) => {
  const headingId = useId();
  const [wanted, setWanted] = useState<KundliAnchor>('rising');
  const [active, setActive] = useState(1);
  const [style, setStyle] = useState<ChartStyle>(() => {
    try {
      return localStorage.getItem(STYLE_KEY) === 'south' ? 'south' : 'north';
    } catch {
      return 'north';
    }
  });
  const kundli = useMemo(() => computeKundli(birthInput, wanted), [birthInput, wanted]);
  const { rising, anchor } = kundli;
  const selected = kundli.houses[active - 1];
  const notes = signNotes(selected.rashi);

  const chooseStyle = (next: ChartStyle) => {
    setStyle(next);
    try {
      localStorage.setItem(STYLE_KEY, next);
    } catch {
      // Not remembered in this browser, which is fine
    }
  };

  return (
    <section className="kundli" aria-labelledby={headingId}>
      <h2 id={headingId}>{title}</h2>
      <p className="kundli-lead">
        {anchor === 'rising'
          ? `Houses are counted from the rising sign, ${rising!.rashi} (${SIGNS[rising!.rashiIndex].name}).`
          : `Houses are counted from the Moon’s sign, ${kundli.houses[0].rashi} (${SIGNS[kundli.houses[0].rashiIndex].name}).`}{' '}
        Tap a house to read about it.
      </p>

      {!rising && (
        <p className="kundli-notice">
          {birthInput.time && birthInput.place
            ? 'The rising sign can’t be worked out this close to the poles, so this is the Moon chart.'
            : 'The rising sign needs a birth time and a city. Until both are added, this is the Moon chart.'}
          {onEditBirth && !(birthInput.time && birthInput.place) && (
            <button type="button" onClick={onEditBirth}>Add time and city</button>
          )}
        </p>
      )}
      {anchor === 'rising' && kundli.risingUnsure && (
        <p className="kundli-notice">
          This birth is close to a change of rising sign. If the time is off by 5 minutes, it could be {kundli.risingUnsure}, which would move every house.
        </p>
      )}
      {anchor === 'moon' && kundli.moonUnsure && (
        <p className="kundli-notice">
          The Moon changed sign on this day. Depending on the birth time, it could be in {kundli.moonUnsure} instead.
        </p>
      )}

      <div className="kundli-options">
        <div className="kundli-switch" role="group" aria-label="Chart style">
          <button type="button" aria-pressed={style === 'north'} onClick={() => chooseStyle('north')}>North Indian</button>
          <button type="button" aria-pressed={style === 'south'} onClick={() => chooseStyle('south')}>South Indian</button>
        </div>
        {rising && (
          <div className="kundli-switch" role="group" aria-label="Count houses from">
            <button type="button" aria-pressed={anchor === 'rising'} onClick={() => setWanted('rising')}>From rising</button>
            <button type="button" aria-pressed={anchor === 'moon'} onClick={() => setWanted('moon')}>From Moon</button>
          </div>
        )}
      </div>

      <div className="kundli-grid">
        <figure className="kundli-figure">
          <svg viewBox="-3 -3 406 406" role="group" aria-label={`${style === 'north' ? 'North' : 'South'} Indian chart`}>
            {kundli.houses.map((h) => {
              const isRising = rising?.rashiIndex === h.rashiIndex;
              const count = h.grahas.length + (isRising ? 1 : 0);
              const north = northLayout(h.house, count);
              const marks = style === 'north' ? north.marks : southLayout(h.rashiIndex, count);
              const [sx, sy] = SOUTH[h.rashiIndex].map((n) => n * UNIT);
              return (
                <g
                  key={h.house}
                  className="kundli-house"
                  role="button"
                  tabIndex={0}
                  aria-pressed={active === h.house}
                  aria-label={houseLabel(h, isRising)}
                  onClick={() => setActive(h.house)}
                  onKeyDown={(e) => {
                    if (e.key !== 'Enter' && e.key !== ' ') return;
                    e.preventDefault();
                    setActive(h.house);
                  }}
                >
                  {style === 'north' ? (
                    <>
                      <polygon points={NORTH[h.house - 1].map(([x, y]) => `${x * UNIT},${y * UNIT}`).join(' ')} />
                      <text className="kundli-number" x={north.number[0]} y={north.number[1] + 4.5}>{h.rashiIndex + 1}</text>
                    </>
                  ) : (
                    <>
                      <rect x={sx} y={sy} width={UNIT} height={UNIT} />
                      {h.house === 1 && <path className="kundli-corner" d={`M${sx} ${sy + 24}L${sx + 24} ${sy}`} />}
                      <text className="kundli-number" x={sx + 50} y={sy + 19}>{h.rashi}</text>
                      <text className="kundli-number" x={sx + 88} y={sy + 94}>{h.house}</text>
                    </>
                  )}
                  {marks.map((at, i) => {
                    const graha = isRising ? h.grahas[i - 1] : h.grahas[i];
                    return <Mark key={graha?.id ?? 'rising'} at={at} graha={graha} />;
                  })}
                </g>
              );
            })}
            {style === 'south' && (
              <g className="kundli-centre" transform="translate(168 146)" aria-hidden="true">
                <ZodiacGlyph index={kundli.houses[0].rashiIndex} size={64} />
                <text x="32" y="92">{kundli.houses[0].rashi}</text>
                <text className="kundli-number" x="32" y="112">{anchor === 'rising' ? 'rising sign' : 'Moon sign'}</text>
              </g>
            )}
          </svg>
          <figcaption>
            {style === 'north'
              ? 'House 1 is the top diamond, then count anticlockwise. The small numbers are the signs, from 1 for Mesha (Aries).'
              : 'The signs stay in place. House 1 has the marked corner, then count clockwise.'}
            {rising && ' The letters As mark the rising degree.'}
            {kundli.grahas.some((g) => g.retrograde) && ' R marks a planet that seemed to move backwards (retrograde).'}
          </figcaption>
        </figure>

        <div className="kundli-detail" aria-live="polite">
          <div className="kundli-detail-head">
            <span className="sign-medallion"><ZodiacGlyph index={selected.rashiIndex} size={28} /></span>
            <div>
              <h3>{selected.domain}</h3>
              <p>House {selected.house} in {selected.rashi} ({SIGNS[selected.rashiIndex].name})</p>
            </div>
          </div>
          {notes && <p>{notes.description}</p>}
          {selected.grahas.length === 0 ? (
            <p>No planet is in this house. That is common, and it does not make this area weak.</p>
          ) : (
            <ul>
              {selected.grahas.map((g) => (
                <li key={g.id}>
                  <strong>{g.name}</strong> speaks to {BODY_THEMES[g.id].theme}.
                  {/* The old text counts houses from the rising sign, so it is not used for the Moon chart */}
                  {anchor === 'rising' && g.id !== 'rahu' && g.id !== 'ketu' && <PlanetInHouseNote bodyId={g.id} house={selected.house} />}
                </li>
              ))}
            </ul>
          )}
          <div className="kundli-step">
            <button type="button" onClick={() => setActive(((active + 10) % 12) + 1)}>Previous house</button>
            <button type="button" onClick={() => setActive((active % 12) + 1)}>Next house</button>
          </div>
        </div>
      </div>

      <details className="kundli-fold">
        <summary>Every placement, with degrees and stars</summary>
      <div className="kundli-table" role="region" aria-label="Every placement" tabIndex={0}>
        <table>
          <thead>
            <tr><th scope="col">Graha</th><th scope="col">Sign</th><th scope="col">Degree</th><th scope="col">House</th><th scope="col">Nakshatra</th></tr>
          </thead>
          <tbody>
            {rising && (
              <tr>
                <th scope="row">Rising<small>Lagna</small></th>
                <td>{rising.rashi}<small>{SIGNS[rising.rashiIndex].name}</small></td>
                <td>{rising.degree}</td>
                <td>{kundli.houses.find((h) => h.rashiIndex === rising.rashiIndex)!.house}</td>
                <td>{rising.nakshatra}<small>Quarter {rising.pada}</small></td>
              </tr>
            )}
            {kundli.grahas.map((g) => (
              <tr key={g.id}>
                <th scope="row">{g.name}<small>{g.sanskrit}</small></th>
                <td>{g.rashi}<small>{SIGNS[g.rashiIndex].name}</small></td>
                <td>{g.degree}{g.retrograde && <small>Retrograde</small>}</td>
                <td>{g.house}</td>
                <td>{g.nakshatra}<small>Quarter {g.pada}</small></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="kundli-method">
        Worked out with the Lahiri ayanamsa, whole-sign houses and the mean lunar nodes. Other software may differ slightly if it uses other settings.
        {!birthInput.time && ' With no birth time, positions are for noon, so the Moon can be up to about 7° away.'}
        {' '}A prompt for reflection, not a forecast.
      </p>
      </details>
    </section>
  );
};
