import { describe, expect, it } from 'vitest';
import { INSTRUMENTS } from '../../domain/tuner/tuning-catalog';
import { MESSAGES, resolveLanguage } from './messages';

describe('messages', () => {
  it.each([
    ['system', 'de-AT', 'de'],
    ['system', 'de', 'de'],
    ['system', 'en-US', 'en'],
    ['system', 'den', 'en'],
    ['system', undefined, 'en'],
    ['de', 'en-US', 'de'],
    ['en', 'de-DE', 'en']
  ] as const)('resolves %s with system language %s to %s', (preference, system, expected) => {
    expect(resolveLanguage(preference, system)).toBe(expected);
  });

  it.each(['de', 'en'] as const)(
    'names every instrument and leaves no text empty in %s',
    (lang) => {
      const messages = MESSAGES[lang];
      for (const { id } of INSTRUMENTS) expect(messages.instruments[id]).toBeTruthy();
      for (const value of [...Object.values(messages), ...Object.values(messages.audioErrors)]) {
        expect(value).not.toBe('');
      }
    }
  );

  it('only overrides names of tunings that exist', () => {
    const ids = INSTRUMENTS.flatMap(({ tunings }) => tunings.map(({ id }) => id));
    expect(ids).toEqual(expect.arrayContaining(Object.keys(MESSAGES.en.tunings)));
  });
});
