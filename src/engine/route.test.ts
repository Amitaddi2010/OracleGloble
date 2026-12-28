import { describe, expect, it } from 'vitest';
import { parseRoute, routeHash, routeTitle, type Route } from './route';

describe('screen addresses', () => {
  it('returns to the same screen from its address', () => {
    const screens: Route[] = [
      ...(['today', 'atlas', 'traditions', 'research', 'tools'] as const).map((tab) => ({ view: 'dashboard' as const, tab })),
      { view: 'auth', mode: 'signin' },
      { view: 'auth', mode: 'signup' },
      { view: 'studio' },
    ];
    screens.forEach((s) => {
      expect(parseRoute(routeHash(s))).toEqual(s);
      expect(routeTitle(s)).toBeTruthy();
    });
    expect(new Set(screens.map(routeHash)).size).toBe(screens.length);
  });

  it('leaves shared links, page sections and unknown addresses alone', () => {
    ['', '#', '#today', '#globe', '#d=1990-01-02&t=10:30', '#/nothing-here'].forEach((h) => expect(parseRoute(h)).toBeNull());
    expect(routeHash({ view: 'landing' })).toBe('');
  });
});
