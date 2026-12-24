import React, { useEffect, useRef, useState } from 'react';
import sunUrl from '../assets/sky/sun.webp';
import { DateFields } from '../components/DateFields';
import { PlaceSelect } from '../components/PlaceSelect';
import { SkyHorizon } from '../components/SkyBackdrop';
import { SkyDial } from '../components/SkyDial';
import { SIGNS } from '../components/Zodiac';
import { computeSuryaLagnaChart } from '../engine/astroCalc';
import { tropicalAscendant } from '../engine/birthTime';
import type { BirthInput } from '../engine/types';
import { GIFT } from './gift';
import { NameStars } from './NameStars';
import { startSound } from './sound';
import './gift.css';

interface GiftOpeningProps {
  birthInput: BirthInput;
  isPreview: boolean;
  reducedMotion: boolean;
  /** Called with the birth details she confirms. Left out in a preview. */
  onBirth?: (birth: BirthInput) => void;
  onOpenStudio: () => void;
  onClose: () => void;
}

const SCENES = ['touch', 'name', 'east', 'khana', 'sky', 'chair'] as const;

export const GiftOpening: React.FC<GiftOpeningProps> = (props) => {
  const { isPreview, reducedMotion, onClose } = props;
  const [index, setIndex] = useState(0);
  const [birth, setBirth] = useState(props.birthInput);
  const [quiet, setQuiet] = useState(false);
  const sound = useRef<ReturnType<typeof startSound> | null>(null);
  const words = useRef<HTMLDivElement>(null);
  const scene = SCENES[index];

  useEffect(() => {
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
      sound.current?.stop();
      sound.current = null;
    };
  }, [onClose]);

  // Move screen readers and the keyboard on to each new scene
  useEffect(() => words.current?.focus({ preventScroll: true }), [index]);

  const next = () => {
    if (scene === 'touch') {
      try {
        sound.current ??= startSound();
      } catch {
        // No sound on this device: the pictures carry it
      }
    }
    if (scene === 'sky') props.onBirth?.(birth);
    sound.current?.bell();
    setIndex((i) => i + 1);
  };

  const rising = tropicalAscendant(birth) === null ? null : computeSuryaLagnaChart(birth, 'rising').houses[0];
  const morning = scene === 'east' || scene === 'khana' || scene === 'sky' || scene === 'chair';

  return (
    <div className={`gift is-${scene}${morning ? ' is-morning' : ''}`} role="dialog" aria-modal="true" aria-label={`A gift for ${GIFT.name}`}>
      <div className="gift-dawn" />
      <NameStars
        word={scene === 'name' ? GIFT.nameInSanskrit : scene === 'chair' ? GIFT.name : null}
        reducedMotion={reducedMotion}
      />
      <div className="gift-wheel" aria-hidden="true">
        <svg viewBox="-200 -200 400 400">
          <circle r="190" /><circle r="142" />
          {SIGNS.map((sign, i) => (
            <g key={sign.name} transform={`rotate(${i * 30})`}>
              <line y1="-142" y2="-190" />
              <path transform="rotate(15) translate(-14 -180) scale(1.17)" d={sign.d} />
            </g>
          ))}
        </svg>
      </div>
      <div className="gift-sun"><img src={sunUrl} alt="" /></div>
      <SkyHorizon />

      <div className="gift-top">
        {isPreview && <span>Preview for {GIFT.from}</span>}
        {index > 0 && (
          <button type="button" onClick={() => { sound.current?.mute(!quiet); setQuiet(!quiet); }}>
            {quiet ? 'Unmute' : 'Mute'}
          </button>
        )}
        <button type="button" onClick={onClose}>Close</button>
      </div>

      <div className="gift-words" key={scene} ref={words} tabIndex={-1}>
        {scene === 'touch' && (
          <>
            <h1>{GIFT.name}</h1>
            <p>{GIFT.opening}</p>
            <button type="button" className="sky-btn sky-btn-sun" onClick={next}>Touch the sky</button>
          </>
        )}
        {scene === 'name' && (
          <>
            <h1><span className="sr-only">{GIFT.nameInSanskrit}. </span>{GIFT.meaning}</h1>
            <button type="button" className="sky-btn sky-btn-sun" onClick={next}>Look east</button>
          </>
        )}
        {scene === 'east' && (
          <>
            <h1>{GIFT.east.title}</h1>
            <p>{GIFT.east.text}</p>
            <button type="button" className="sky-btn sky-btn-sun" onClick={next}>Go on</button>
          </>
        )}
        {scene === 'khana' && (
          <>
            <h1>{GIFT.khana.title}</h1>
            <p>{GIFT.khana.text}</p>
            <button type="button" className="sky-btn sky-btn-sun" onClick={next}>Now, your sky</button>
          </>
        )}
        {scene === 'sky' && (
          <div className="gift-sky">
            <SkyDial birthInput={birth} />
            <div>
              <h1>
                {rising
                  ? `${rising.rashi} was rising in the east`
                  : 'What was the sky doing when you arrived?'}
              </h1>
              <DateFields value={birth} onChange={setBirth} />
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
              <button type="button" className="sky-btn sky-btn-sun" onClick={next}>This is my sky</button>
            </div>
          </div>
        )}
        {scene === 'chair' && (
          <>
            <h1>{GIFT.finale.title}</h1>
            <p>{GIFT.finale.text}</p>
            <p className="gift-sign">{GIFT.from}</p>
            <button type="button" className="sky-btn sky-btn-sun" onClick={props.onOpenStudio}>Open my studio</button>
          </>
        )}
      </div>
    </div>
  );
};
