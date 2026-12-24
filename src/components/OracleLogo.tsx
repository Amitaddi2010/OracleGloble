import React from 'react';

interface OracleLogoProps {
  size?: number;
  className?: string;
  showWordmark?: boolean;
}

/**
 * Minimal monochrome armillary sphere logo mark for Oracle Globe.
 * Hairline geometric strokes — engineered to scale from 16px favicon to monumental mark.
 */
export const OracleLogo: React.FC<OracleLogoProps> = ({
  size = 24,
  className = '',
  showWordmark = false,
}) => {
  return (
    <span className={`oracle-logo ${className}`.trim()}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="oracle-logo-mark"
      >
        <circle cx="18" cy="18" r="14" stroke="currentColor" strokeWidth="1.25" />
        <ellipse
          cx="18"
          cy="18"
          rx="14"
          ry="5.4"
          transform="rotate(-24 18 18)"
          stroke="currentColor"
          strokeWidth="1.15"
        />
        <ellipse
          cx="18"
          cy="18"
          rx="5.4"
          ry="14"
          stroke="currentColor"
          strokeWidth="0.9"
          strokeOpacity="0.65"
        />
        <line
          x1="18"
          y1="2"
          x2="18"
          y2="34"
          stroke="currentColor"
          strokeWidth="0.9"
          strokeOpacity="0.7"
        />
        <circle cx="18" cy="18" r="2.2" fill="currentColor" />
      </svg>
      {showWordmark && <span className="oracle-logo-text">oracle globe</span>}
    </span>
  );
};
