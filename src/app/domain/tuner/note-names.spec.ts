import { describe, expect, it } from 'vitest';
import { noteName } from './note-names';
import { INSTRUMENTS } from './tuning-catalog';

describe('note names', () => {
  it('keeps international names unchanged', () => {
    expect(['B', 'Bb', 'Eb', 'E'].map((note) => noteName(note, 'international'))).toEqual([
      'B',
      'Bb',
      'Eb',
      'E'
    ]);
  });

  it('distinguishes the German H and B', () => {
    expect(['B', 'Bb', 'Eb', 'E'].map((note) => noteName(note, 'german'))).toEqual([
      'H',
      'B',
      'Es',
      'E'
    ]);
  });

  it('has a German name for every flat in the catalog', () => {
    const notes = INSTRUMENTS.flatMap(({ tunings }) =>
      tunings.flatMap(({ strings }) => strings.map(({ note }) => note))
    );
    for (const note of notes) expect(noteName(note, 'german')).not.toMatch(/.b$/);
  });
});
