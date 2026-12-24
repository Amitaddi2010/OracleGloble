import React, { useState } from 'react';
import type { DailyHabitState } from '../engine/auth';
import { readCheckins, saveCheckin, type Mood } from '../engine/checkin';
import type { DailyReading } from '../engine/dailyGuidance';

interface TodayScreenProps {
  reading: DailyReading;
  habits: DailyHabitState;
  onToggleHabit: (key: keyof DailyHabitState) => void;
  /** Saved check-ins for an account; guests keep theirs on this device */
  checkins?: Record<string, Mood>;
  onSaveCheckin?: (dateKey: string, mood: Mood) => void;
}

const MOODS: Array<{ id: Mood; label: string; icon: string }> = [
  { id: 'heavy', label: 'Heavy', icon: 'M7 18a4.5 4.5 0 0 1 .4-9A6 6 0 0 1 19 10.500a3.800 3.800 0 0 1-.5 7.500ZM9 21v1M13 21v1M17 21v1' },
  { id: 'okay', label: 'Okay', icon: 'M3 17h18M7 17a5 5 0 0 1 10 0M12 5v3M4.500 9.500l2 2M19.500 9.500l-2 2M7 21h10' },
  { id: 'good', label: 'Good', icon: 'M12 7.500a4.500 4.500 0 1 0 0 9 4.500 4.500 0 0 0 0-9ZM12 2v2.500M12 19.500V22M2 12h2.500M19.500 12H22M5 5l1.700 1.700M17.300 17.300 19 19M19 5l-1.700 1.700M6.700 17.300 5 19' },
];

export const TodayScreen: React.FC<TodayScreenProps> = ({
  reading,
  habits,
  onToggleHabit,
  checkins,
  onSaveCheckin,
}) => {
  const [guestCheckins, setGuestCheckins] = useState(() => readCheckins('guest'));
  const mood = (checkins ?? guestCheckins)[reading.dateKey];
  const anyDone = reading.actions.some((a) => habits[a.habit]);

  return (
    <>
      <section className="today-notes" aria-label="More about today">
        <div>
          <h2>You might notice</h2>
          <p>{reading.expect}</p>
        </div>
        <div>
          <h2>What could help</h2>
          <p>{reading.gentleNudge}</p>
        </div>
        <details>
          <summary>Why am I seeing this?</summary>
          <p>{reading.why}</p>
          {reading.birthTimeNote && <p>{reading.birthTimeNote}</p>}
          <p>This is a reflection drawn from Vedic astrology, not a factual forecast.</p>
        </details>
      </section>

      <section aria-labelledby="actions-heading">
        <h2 id="actions-heading" className="app-heading">Pick one thing to do</h2>
        <ul className="action-list">
          {reading.actions.map((action) => (
            <li key={action.habit}>
              <label className="action-row">
                <input
                  type="checkbox"
                  checked={habits[action.habit]}
                  onChange={() => onToggleHabit(action.habit)}
                />
                <span>{action.text}</span>
              </label>
            </li>
          ))}
        </ul>
        <p className="app-note" role="status">
          {anyDone ? 'Done. That is enough for today.' : 'One is enough. Tick it when you have done it.'}
        </p>
      </section>

      <section aria-labelledby="checkin-heading">
        <h2 id="checkin-heading" className="app-heading">How was your day?</h2>
        <div className="mood-row">
          {MOODS.map((m) => (
            <button
              key={m.id}
              type="button"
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
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d={m.icon} /></svg>
              {m.label}
            </button>
          ))}
        </div>
        <p className="app-note" role="status">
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
