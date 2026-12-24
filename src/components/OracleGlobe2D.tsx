import React, { useState } from 'react';
import type {
  MatchedTraditionResult,
  RankedThemeResult,
  ThemeKey,
} from '../engine/types';

interface OracleGlobe2DProps {
  rankedThemes: RankedThemeResult[];
  matches: MatchedTraditionResult[];
  selectedTheme: ThemeKey | null;
  onSelectTheme: (key: ThemeKey) => void;
  reason?: string;
}

/**
 * Monochrome SVG planisphere fallback floating over the iridescent dark hero.
 */
export const OracleGlobe2D: React.FC<OracleGlobe2DProps> = ({
  rankedThemes,
  matches,
  selectedTheme,
  onSelectTheme,
  reason,
}) => {
  const [hovered, setHovered] = useState<string | null>(null);

  const cx = 260;
  const cy = 205;
  const radius = 122;

  const tradNodes = matches.map((m, i) => {
    const angle = (-90 + i * 60) * (Math.PI / 180);
    return {
      match: m,
      x: cx + Math.cos(angle) * (radius + 20),
      y: cy + Math.sin(angle) * (radius + 20),
      labelX: cx + Math.cos(angle) * (radius + 62),
      labelY: cy + Math.sin(angle) * (radius + 44),
      angle,
    };
  });

  const themePillars = rankedThemes.map((rt, i) => {
    const x = cx - 104 + i * 52;
    const baseY = cy + 48;
    const height = 18 + (rt.score / 100) * 82;
    return { rt, x, baseY, height, topY: baseY - height };
  });

  return (
    <div className="globe-wrapper">
      <div className="globe-stage globe-2d-stage">
        {reason && <div className="globe-2d-note">{reason}</div>}
        <svg
          viewBox="0 0 520 410"
          className="globe-2d-svg"
          role="img"
          aria-label="2D celestial planisphere fallback showing five theme scores connected to six tradition nodes"
        >
          <circle cx={cx} cy={cy} r={radius + 20} fill="none" stroke="#ffffff" strokeWidth="0.8" strokeOpacity="0.4" />
          <circle cx={cx} cy={cy} r={radius} fill="rgba(0,0,0,0.45)" stroke="#ffffff" strokeWidth="1" strokeOpacity="0.6" />
          <circle cx={cx} cy={cy} r={radius * 0.72} fill="none" stroke="#ffffff" strokeWidth="0.6" strokeOpacity="0.28" strokeDasharray="3 3" />
          <ellipse cx={cx} cy={cy} rx={radius} ry={radius * 0.4} fill="none" stroke="#ffffff" strokeWidth="0.85" strokeOpacity="0.42" transform={`rotate(-18 ${cx} ${cy})`} />
          <line x1={cx - radius} y1={cy} x2={cx + radius} y2={cy} stroke="#ffffff" strokeWidth="0.55" strokeOpacity="0.28" />
          <line x1={cx} y1={cy - radius} x2={cx} y2={cy + radius} stroke="#ffffff" strokeWidth="0.55" strokeOpacity="0.28" />

          {tradNodes.map(({ match, x, y }) => {
            const topTwo = [...Object.entries(match.entry.weights)]
              .sort((a, b) => b[1] - a[1])
              .slice(0, 2);
            return topTwo.map(([themeKey]) => {
              const target = themePillars.find((tp) => tp.rt.theme.key === themeKey);
              if (!target) return null;
              const mx = (x + target.x) * 0.5;
              const my = (y + target.topY) * 0.5 - 18;
              const active = selectedTheme === themeKey;
              return (
                <path
                  key={`${match.tradition.key}-${themeKey}`}
                  d={`M ${x} ${y} Q ${mx} ${my} ${target.x} ${target.topY}`}
                  fill="none"
                  stroke="#ffffff"
                  strokeWidth={active ? 1.4 : 0.7}
                  strokeOpacity={active ? 0.9 : 0.25}
                />
              );
            });
          })}

          {themePillars.map(({ rt, x, baseY, height, topY }) => {
            const active = selectedTheme === rt.theme.key;
            return (
              <g
                key={rt.theme.key}
                className="globe-2d-pillar"
                tabIndex={0}
                role="button"
                aria-label={`${rt.theme.label}, rank ${rt.rank}, agreement score ${rt.score}`}
                onClick={() => onSelectTheme(rt.theme.key)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectTheme(rt.theme.key);
                  }
                }}
                onMouseEnter={() => setHovered(`${rt.theme.label}: ${rt.score} (${rt.agreeingCount}/6 agree)`)}
                onMouseLeave={() => setHovered(null)}
              >
                <rect
                  x={x - 14}
                  y={topY}
                  width={28}
                  height={height}
                  fill={active ? '#ffffff' : 'rgba(255,255,255,0.68)'}
                  stroke={active ? '#ffffff' : 'rgba(0,0,0,0.45)'}
                  strokeWidth={active ? 1.5 : 0.8}
                  style={{ transition: 'y 800ms cubic-bezier(0.19, 1, 0.22, 1), height 800ms cubic-bezier(0.19, 1, 0.22, 1)' }}
                />
                <rect
                  x={x - 14}
                  y={topY - 21}
                  width={28}
                  height={16}
                  fill={active ? '#ffffff' : 'rgba(0,0,0,0.82)'}
                  stroke="rgba(255,255,255,0.35)"
                  strokeWidth="0.6"
                />
                <text
                  x={x}
                  y={topY - 9}
                  textAnchor="middle"
                  fontFamily="'Inter', ui-sans-serif, system-ui, sans-serif"
                  fontSize="10.5"
                  fontWeight={active ? 600 : 400}
                  fill={active ? '#000000' : '#ffffff'}
                >
                  {rt.score}
                </text>
                <rect
                  x={x - Math.max(48, rt.theme.label.length * 5.6 + 10) / 2}
                  y={baseY + 6 + (rankedThemes.indexOf(rt) % 2 === 1 ? 16 : 0)}
                  width={Math.max(48, rt.theme.label.length * 5.6 + 10)}
                  height={15}
                  fill="rgba(0,0,0,0.88)"
                />
                <text
                  x={x}
                  y={baseY + 17 + (rankedThemes.indexOf(rt) % 2 === 1 ? 16 : 0)}
                  textAnchor="middle"
                  fontFamily="'Inter', ui-sans-serif, system-ui, sans-serif"
                  fontSize="8.8"
                  fill="#ffffff"
                  fontWeight={active ? 600 : 400}
                >
                  {rt.theme.label}
                </text>
              </g>
            );
          })}

          {tradNodes.map(({ match, x, y, labelX, labelY }) => {
            const shortSign = match.entry.sign.split(' (')[0];
            const label = match.tradition.modernInvention ? `${shortSign}*` : shortSign;
            return (
              <g
                key={match.tradition.key}
                onMouseEnter={() =>
                  setHovered(`${match.tradition.shortName}: ${match.entry.sign} (${match.userWeight.toFixed(2)}×)`)
                }
                onMouseLeave={() => setHovered(null)}
              >
                <polygon
                  points={`${x},${y - 7} ${x + 7},${y} ${x},${y + 7} ${x - 7},${y}`}
                  fill={match.tradition.modernInvention ? '#000000' : '#ffffff'}
                  stroke="#ffffff"
                  strokeWidth="1.2"
                />
                <text
                  x={labelX}
                  y={labelY - 2}
                  textAnchor="middle"
                  fontFamily="'Inter', ui-sans-serif, system-ui, sans-serif"
                  fontSize="9.5"
                  fill="rgba(255,255,255,0.72)"
                >
                  {match.tradition.shortName}
                </text>
                <text
                  x={labelX}
                  y={labelY + 11}
                  textAnchor="middle"
                  fontFamily="'Inter', ui-sans-serif, system-ui, sans-serif"
                  fontSize="10.5"
                  fontWeight={400}
                  fill="#ffffff"
                >
                  {label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
      <div className="globe-caption-strip" aria-live="polite">
        {hovered ?? '2D Planisphere · Select a theme pillar to inspect · * Modern invention'}
      </div>
    </div>
  );
};
