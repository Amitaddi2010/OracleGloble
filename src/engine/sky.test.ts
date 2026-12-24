import { describe, expect, it } from 'vitest';
import { moonShadowPath, shortestTurn, skyPeriod } from './sky';

describe('sky helpers', () => {
  it('follows the clock', () => {
    expect([4, 5, 8, 17, 20].map(skyPeriod)).toEqual(['night', 'dawn', 'day', 'dusk', 'night']);
  });

  it('always turns the shorter way', () => {
    expect(shortestTurn(350, 10)).toBe(20);
    expect(shortestTurn(10, 350)).toBe(-20);
    expect(shortestTurn(-700, 25)).toBe(5);
  });

  it('covers the whole Moon when new and none of it when full', () => {
    // Same limb out and back leaves no area; opposite limbs enclose the disc
    expect(moonShadowPath(0, 10)).toBe('M0 -10A10 10 0 0 0 0 10A10.00 10 0 0 0 0 -10Z');
    expect(moonShadowPath(180, 10)).toBe('M0 -10A10 10 0 0 0 0 10A10.00 10 0 0 1 0 -10Z');
  });
});
