import { describe, expect, it } from 'vitest';
import { CRISIS_SUPPORT_MESSAGE, isCrisisMessage } from './crisis';

describe('crisis message detection', () => {
  it.each([
    'I want to die',
    'i keep thinking about suicide',
    'I am going to kill myself',
    'I’ve been cutting myself',
    'I don’t want to be alive anymore',
    'there is no reason to live',
    'everyone would be better off without me',
    'thinking of self-harm again',
    'mujhe lagta hai main marna chahta hoon',
  ])('flags %s', (text) => {
    expect(isCrisisMessage(text)).toBe(true);
  });

  it.each([
    'This deadline is killing me',
    'I am so tired of work',
    'My diet is not going well',
    'I hurt my knee at the gym',
  ])('does not flag %s', (text) => {
    expect(isCrisisMessage(text)).toBe(false);
  });

  it('points to real helplines', () => {
    expect(CRISIS_SUPPORT_MESSAGE).toContain('14416');
    expect(CRISIS_SUPPORT_MESSAGE).toContain('988');
  });
});
