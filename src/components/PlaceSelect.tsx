import React, { useId, useState } from 'react';
import { loadCities, searchCities } from '../engine/citySearch';
import type { BirthPlace } from '../engine/types';

interface PlaceSelectProps {
  value: BirthPlace | undefined;
  onSelect: (place: BirthPlace | undefined) => void;
  className?: string;
  'aria-label'?: string;
}

/** Type-to-search birth place. Clearing the box removes the place. */
export const PlaceSelect: React.FC<PlaceSelectProps> = ({
  value,
  onSelect,
  className,
  'aria-label': ariaLabel = 'Birth place',
}) => {
  const listId = useId();
  /** Null while not editing, so the chosen place is shown */
  const [draft, setDraft] = useState<string | null>(null);
  const [results, setResults] = useState<BirthPlace[]>([]);
  const [highlight, setHighlight] = useState(0);
  const [failed, setFailed] = useState(false);
  const latest = React.useRef('');

  const search = async (text: string) => {
    setDraft(text);
    latest.current = text;
    if (!text.trim()) onSelect(undefined);
    try {
      const data = await loadCities();
      // A slow first load must not replace results for newer typing
      if (latest.current !== text) return;
      setResults(searchCities(data, text));
      setHighlight(0);
      setFailed(false);
    } catch {
      setFailed(true);
    }
  };

  const close = () => {
    latest.current = '';
    setDraft(null);
    setResults([]);
  };

  const choose = (place: BirthPlace) => {
    onSelect(place);
    close();
  };

  const open = draft !== null && results.length > 0;

  return (
    <div className="place-search">
      <input
        type="text"
        className={className}
        role="combobox"
        aria-label={ariaLabel}
        aria-expanded={open}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={open ? `${listId}-${highlight}` : undefined}
        autoComplete="off"
        placeholder="Type your birth city"
        value={draft ?? value?.name ?? ''}
        onChange={(e) => void search(e.target.value)}
        onBlur={close}
        onKeyDown={(e) => {
          if (!open) return;
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault();
            const by = e.key === 'ArrowDown' ? 1 : -1;
            setHighlight((h) => (h + by + results.length) % results.length);
          } else if (e.key === 'Enter') {
            e.preventDefault();
            choose(results[highlight]);
          } else if (e.key === 'Escape') {
            close();
          }
        }}
      />
      {open && (
        <ul id={listId} role="listbox" className="place-results">
          {results.map((place, i) => (
            <li
              key={place.name}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={i === highlight}
              // Keep focus in the box, or blur would close the list first
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => choose(place)}
            >
              {place.name}
            </li>
          ))}
        </ul>
      )}
      <small className="place-credit">
        {failed
          ? 'The city list could not load. Check your connection and type again.'
          : draft !== null && draft.trim().length >= 2 && results.length === 0
            ? 'No match yet. Try the nearest larger town.'
            : (
              <>
                City data: <a href="https://www.geonames.org" target="_blank" rel="noreferrer">GeoNames</a> (CC BY 4.0)
              </>
            )}
      </small>
    </div>
  );
};
