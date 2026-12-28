import React, { useMemo, useState } from 'react';
import { Dasha } from '../components/Dasha';
import { DateFields } from '../components/DateFields';
import { Kundli } from '../components/Kundli';
import { OracleLogo } from '../components/OracleLogo';
import { PlaceSelect } from '../components/PlaceSelect';
import { SkyBackdrop } from '../components/SkyBackdrop';
import { SkyDial } from '../components/SkyDial';
import { SIGNS, signIndex } from '../components/Zodiac';
import { computeSuryaLagnaChart } from '../engine/astroCalc';
import { todayKey } from '../engine/auth';
import { tropicalAscendant } from '../engine/birthTime';
import type { BirthInput } from '../engine/types';
import { signNotes } from '../engine/wheelNotes';
import { drawCard } from './card';
import { GIFT } from './gift';
import { loadReadings, storeReadings, type SkyReading } from './studioStore';
import './gift.css';

interface StudioProps {
  userId: string;
  onReplay: () => void;
  onBack: () => void;
}

const MAX_TEXT = 600;
const START: BirthInput = { year: 2000, month: 1, day: 1 };

export const Studio: React.FC<StudioProps> = ({ userId, onReplay, onBack }) => {
  const [readings, setReadings] = useState(() => loadReadings(userId));
  const [editing, setEditing] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [birth, setBirth] = useState<BirthInput>(START);
  const [text, setText] = useState('');
  const [note, setNote] = useState('');

  const clues = useMemo(() => {
    const rising = tropicalAscendant(birth) !== null;
    const chart = computeSuryaLagnaChart(birth, rising ? 'rising' : 'sun');
    const signs = [
      ...(rising ? [{ title: 'Rising', about: 'how they meet the world', rashi: chart.houses[0].rashi }] : []),
      ...[
        { id: 'moon', title: 'Moon', about: 'feelings and comfort' },
        { id: 'sun', title: 'Sun', about: 'identity and confidence' },
        { id: 'venus', title: 'Venus', about: 'affection and enjoyment' },
        { id: 'mars', title: 'Mars', about: 'energy and courage' },
      ].map(({ id, title, about }) => ({ title, about, rashi: chart.bodies.find((b) => b.id === id)!.rashi })),
    ];
    return signs.map((s) => ({
      ...s,
      heading: `${s.title} in ${s.rashi} (${SIGNS[signIndex(s.rashi)].name})`,
      meaning: signNotes(s.rashi)?.description ?? '',
    }));
  }, [birth]);

  const startNew = () => {
    setEditing(null);
    setName('');
    setBirth(START);
    setText('');
    setNote('');
  };

  const keep = (next: SkyReading[], done: string) => {
    setReadings(next);
    setNote(storeReadings(userId, next) ? done : 'This browser would not save it. Save the card instead.');
  };

  const save = () => {
    const reading: SkyReading = { id: editing ?? crypto.randomUUID(), name: name.trim(), birth, text: text.trim(), savedOn: todayKey() };
    keep([reading, ...readings.filter((r) => r.id !== reading.id)], 'Saved in your book, on this device.');
    setEditing(reading.id);
  };

  const makeCard = async () => {
    try {
      const blob = await drawCard({ name: name.trim(), birth, text }, GIFT.fullName);
      const file = new File([blob], 'sky-reading.png', { type: 'image/png' });
      if (window.matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file] });
        return;
      }
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = file.name;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 10000);
      setNote('Card saved to your downloads.');
    } catch (error) {
      if ((error as { name?: string })?.name !== 'AbortError') setNote('The card could not be made in this browser.');
    }
  };

  const ready = text.trim().length > 0;

  return (
    <div className="studio">
      <section className="studio-top">
        <SkyBackdrop period="night" />
        <header className="land-nav">
          <button type="button" className="brand-mark brand-btn" onClick={onBack} aria-label="Back to Oracle Globe">
            <OracleLogo size={24} showWordmark />
          </button>
          <button type="button" className="sky-btn sky-btn-line" onClick={onBack}>Back to today</button>
        </header>
        <div className="studio-sky">
          <div className="studio-who">
            <h1>{GIFT.name}’s studio</h1>
            <p>Whose sky are you reading?</p>
            <label className="studio-field">
              Their name
              <input type="text" value={name} maxLength={40} autoComplete="off" onChange={(e) => setName(e.target.value)} />
            </label>
            <DateFields value={birth} onChange={setBirth} label="Their birth date" />
            <div className="gift-time-place">
              <label>
                Time, if known
                <input type="time" value={birth.time ?? ''} onChange={(e) => setBirth({ ...birth, time: e.target.value || undefined })} />
              </label>
              <div>
                City
                <PlaceSelect value={birth.place} onSelect={(place) => setBirth({ ...birth, place })} />
              </div>
            </div>
          </div>
          <SkyDial birthInput={birth} />
        </div>
      </section>

      <div className="studio-desk">
        <div className="studio-kundli">
          <Kundli birthInput={birth} title={name.trim() ? `${name.trim()}’s kundli` : 'Their kundli'} />
          <Dasha birthInput={birth} />
        </div>

        <section aria-labelledby="clues-heading">
          <h2 id="clues-heading">What the sky offers</h2>
          <p>Traditional meanings to start from. Pick the ones that feel right, then make them yours.</p>
          <ul className="studio-clues">
            {clues.map((c) => (
              <li key={c.title}>
                <strong>{c.heading}</strong>
                <span>Speaks to {c.about}</span>
                <p>{c.meaning}</p>
                <button
                  type="button"
                  onClick={() => setText((t) => `${t}${t.trim() ? '\n' : ''}${c.heading}: ${c.meaning}`.slice(0, MAX_TEXT))}
                >
                  Add to my reading
                </button>
              </li>
            ))}
          </ul>
        </section>

        <section className="studio-write" aria-labelledby="write-heading">
          <h2 id="write-heading">Your reading</h2>
          <textarea
            aria-labelledby="write-heading"
            rows={11}
            maxLength={MAX_TEXT}
            value={text}
            placeholder="Write what you see, kindly and in your own words."
            onChange={(e) => setText(e.target.value)}
          />
          <p className="studio-sign">Read by {GIFT.fullName}</p>
          <div className="studio-actions">
            <button type="button" className="sky-btn sky-btn-sun" disabled={!ready} onClick={() => void makeCard()}>Make a signed card</button>
            <button type="button" className="sky-btn studio-plain" disabled={!ready} onClick={save}>Save in my book</button>
          </div>
          <p role="status">{note}</p>
        </section>

        <section className="studio-book" aria-labelledby="book-heading">
          <h2 id="book-heading">Your book of skies</h2>
          {readings.length === 0 ? (
            <p>Every sky you save will be kept here, on this device only.</p>
          ) : (
            <ul>
              {readings.map((r) => (
                <li key={r.id}>
                  <button
                    type="button"
                    className="studio-open"
                    onClick={() => {
                      setEditing(r.id);
                      setName(r.name);
                      setBirth(r.birth);
                      setText(r.text);
                      setNote('');
                      window.scrollTo({ top: 0 });
                    }}
                  >
                    <strong>{r.name || 'A friend'}</strong>
                    <span>{r.text}</span>
                  </button>
                  <button
                    type="button"
                    className="studio-remove"
                    aria-label={`Remove ${r.name || 'this reading'}`}
                    onClick={() => {
                      if (!window.confirm('Remove this reading from your book?')) return;
                      keep(readings.filter((x) => x.id !== r.id), 'Removed.');
                      if (editing === r.id) setEditing(null);
                    }}
                  >
                    Remove
                  </button>
                </li>
              ))}
            </ul>
          )}
          <div className="studio-actions">
            <button type="button" className="sky-btn studio-plain" onClick={() => { startNew(); window.scrollTo({ top: 0 }); }}>Read a new sky</button>
            <button type="button" className="sky-btn studio-plain" onClick={onReplay}>See my gift again</button>
          </div>
        </section>
      </div>
    </div>
  );
};
