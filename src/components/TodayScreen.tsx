import React, { useMemo, useState } from 'react';
import { TodayReadingView } from './TodayReadingCard';
import type { DailyHabitState } from '../engine/auth';
import { readCheckins, saveCheckin, type Mood } from '../engine/checkin';
import { computeDailyReading } from '../engine/dailyGuidance';
import type { BirthInput, RankedThemeResult } from '../engine/types';

interface TodayScreenProps {
  birthInput: BirthInput;
  rankedBlueprint: RankedThemeResult[];
  habits: DailyHabitState;
  onToggleHabit: (key: keyof DailyHabitState) => void;
  /** Saved check-ins for an account; guests keep theirs on this device */
  checkins?: Record<string, Mood>;
  onSaveCheckin?: (dateKey: string, mood: Mood) => void;
}

const MOODS: Array<{ id: Mood; label: string }> = [
  { id: 'heavy', label: 'Heavy' },
  { id: 'okay', label: 'Okay' },
  { id: 'good', label: 'Good' },
];

export const TodayScreen: React.FC<TodayScreenProps> = ({
  birthInput,
  rankedBlueprint,
  habits,
  onToggleHabit,
  checkins,
  onSaveCheckin,
}) => {
  const reading = useMemo(
    () => computeDailyReading(birthInput, rankedBlueprint),
    [birthInput, rankedBlueprint],
  );
  const [guestCheckins, setGuestCheckins] = useState(() => readCheckins('guest'));
  const mood = (checkins ?? guestCheckins)[reading.dateKey];
  const anyDone = reading.actions.some((a) => habits[a.habit]);

  return (
    <>
      <TodayReadingView reading={reading} />

      <section className="dash-block" aria-labelledby="actions-heading">
        <h2 id="actions-heading" className="whisper-heading">
          Pick one thing to do
        </h2>
        <ul className="habit-list">
          {reading.actions.map((action) => {
            const done = habits[action.habit];
            return (
              <li key={action.habit} className={`habit-row${done ? ' is-done' : ''}`}>
                <label className="habit-label">
                  <input
                    type="checkbox"
                    className="habit-checkbox"
                    checked={done}
                    onChange={() => onToggleHabit(action.habit)}
                  />
                  <span className="habit-copy">
                    <span className="habit-title">{action.text}</span>
                  </span>
                </label>
              </li>
            );
          })}
        </ul>
        <p className="section-note" role="status">
          {anyDone ? 'Done. That is enough for today.' : 'One is enough. Tick it when you have done it.'}
        </p>
      </section>

      <section className="dash-block" aria-labelledby="checkin-heading">
        <h2 id="checkin-heading" className="whisper-heading">
          Evening check-in: how was your day?
        </h2>
        <div className="today-moods">
          {MOODS.map((m) => (
            <button
              key={m.id}
              type="button"
              className="ghost-pill today-mood"
              aria-pressed={mood === m.id}
              onClick={() => {
                if (onSaveCheckin) {
                  onSaveCheckin(reading.dateKey, m.id);
                } else {
                  saveCheckin('guest', reading.dateKey, m.id);
                  setGuestCheckins(readCheckins('guest'));
                }
              }}
            >
              {m.label}
            </button>
          ))}
        </div>
        <p className="section-note" role="status">
          {mood === 'heavy'
            ? 'Thank you for saying so. Be gentle with yourself. If it stays heavy, talk to someone you trust or a helpline: Tele-MANAS 14416 in India, findahelpline.com elsewhere.'
            : mood
              ? 'Noted. See you tomorrow.'
              : checkins
                ? 'Saved to your account.'
                : 'Saved on this device only.'}
        </p>
      </section>
    </>
  );
};
