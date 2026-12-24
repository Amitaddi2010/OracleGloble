import React from 'react';

interface ScrollIndicatorProps {
  reducedMotion: boolean;
  onClick: () => void;
}

/**
 * Rotating circular typographic scroll badge (monopo saigon signature mark).
 */
export const ScrollIndicator: React.FC<ScrollIndicatorProps> = ({ reducedMotion, onClick }) => {
  return (
    <button
      type="button"
      className={`scroll-badge${reducedMotion ? ' is-static' : ''}`}
      onClick={onClick}
      aria-label="Scroll down to ephemeris input and rankings"
    >
      <svg viewBox="0 0 120 120" className="scroll-badge-svg" aria-hidden="true">
        <defs>
          <path
            id="scrollCirclePath"
            d="M 60, 60 m -42, 0 a 42,42 0 1,1 84,0 a 42,42 0 1,1 -84,0"
          />
        </defs>
        <text className="scroll-badge-text" textLength="256" lengthAdjust="spacing">
          <textPath href="#scrollCirclePath" startOffset="0%">
            SCROLL DOWN · EXPLORE ATLAS ·
          </textPath>
        </text>
      </svg>
      <span className="scroll-badge-arrow" aria-hidden="true">
        ↓
      </span>
    </button>
  );
};
