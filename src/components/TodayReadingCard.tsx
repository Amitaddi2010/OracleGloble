import React, { useMemo } from 'react';
import { computeDailyReading, type DailyReading } from '../engine/dailyGuidance';
import { useToday } from '../engine/useToday';
import type { BirthInput, RankedThemeResult } from '../engine/types';

interface TodayReadingCardProps {
  birthInput: BirthInput;
  rankedBlueprint: RankedThemeResult[];
  compact?: boolean;
}

export const TodayReadingView: React.FC<{ reading: DailyReading; compact?: boolean }> = ({
  reading,
  compact = false,
}) => (
  <section className="today-reading-card" aria-labelledby="today-reading-heading">
    <div>
      <div className="micro-label">Today, {new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}</div>
      <h2 id="today-reading-heading" className="today-reading-headline">
        {reading.headline}
      </h2>
    </div>

    <dl className="today-parts">
      <div>
        <dt className="micro-inline">What it means</dt>
        <dd>{reading.simpleMeaning}</dd>
      </div>
      {!compact && (
        <div>
          <dt className="micro-inline">Why you are seeing this</dt>
          <dd>{reading.why}</dd>
        </div>
      )}
      <div>
        <dt className="micro-inline">What you might notice</dt>
        <dd>{reading.expect}</dd>
      </div>
      <div>
        <dt className="micro-inline">What could help</dt>
        <dd>{compact ? reading.actions[0].text : reading.gentleNudge}</dd>
      </div>
    </dl>

    {reading.birthTimeNote && !compact && <p className="today-footnote">{reading.birthTimeNote}</p>}
    <p className="today-footnote">
      {reading.moonPhaseName}, {reading.moonIlluminationPct}% lit. A reflection drawn from Vedic
      astrology, not a factual forecast.
    </p>
  </section>
);

export const TodayReadingCard: React.FC<TodayReadingCardProps> = ({
  birthInput,
  rankedBlueprint,
  compact = false,
}) => {
  const today = useToday();
  const reading = useMemo(
    () => computeDailyReading(birthInput, rankedBlueprint),
    // A new day needs a new reading
    [birthInput, rankedBlueprint, today],
  );
  return <TodayReadingView reading={reading} compact={compact} />;
};
