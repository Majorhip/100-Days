// Caspar reads slowly: every message has to stay up long enough.
import { describe, it, expect } from 'vitest';
import { readSecs, wordsIn } from '../../src/game/reading.js';

describe('how long a message stays up', () => {
  it('counts words, not pictures or tags', () => { expect(wordsIn('💡 Press <b>E</b> to talk.')).toBe(4); expect(wordsIn('☀️ 🌙')).toBe(0); });
  it('gives at least 4 seconds, and more for more words', () => {
    expect(readSecs('Saved')).toBe(4); expect(readSecs('one two three four five six seven eight nine ten')).toBeCloseTo(8.5); expect(readSecs('Hi', 7)).toBe(7);
    expect(readSecs('one two three four five six seven eight nine ten', 1.5)).toBeCloseTo(8.5);   // a shorter time is never used
  });
});
