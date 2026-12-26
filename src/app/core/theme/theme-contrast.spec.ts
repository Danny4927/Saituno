import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const styles = readFileSync('src/styles.scss', 'utf8');

function tokens(selector: string): Record<string, string> {
  const start = styles.indexOf(`${selector} {`);
  const block = styles.slice(start, styles.indexOf('\n}', start));
  return Object.fromEntries(
    [...block.matchAll(/--([\w-]+): (#[0-9a-f]{6});/g)].map(([, name, value]) => [name, value])
  );
}

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((index) => {
    const channel = parseInt(hex.slice(index, index + 2), 16) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}

function contrast(first: string, second: string): number {
  const [low, high] = [luminance(first), luminance(second)].sort((a, b) => a - b);
  return (high! + 0.05) / (low! + 0.05);
}

const backgrounds = ['surface', 'card-start', 'card-end', 'sheet', 'raised', 'inset'];

// axe cannot judge text on the card gradient, so WCAG 2.2 AA is checked on the tokens.
describe.each([
  ['dark', ':root'],
  ['light', ":root[data-theme='light']"]
])('%s theme contrast', (_, selector) => {
  const theme = tokens(selector);

  it.each(['text', 'soft', 'muted', 'accent', 'flat', 'sharp'])(
    'keeps %s text at 4.5:1 or better on every background',
    (color) => {
      for (const background of backgrounds) {
        expect(contrast(theme[color]!, theme[background]!), background).toBeGreaterThanOrEqual(4.5);
      }
    }
  );

  it('keeps button labels readable on the accent fill', () => {
    expect(contrast(theme['on-accent']!, theme['accent-fill']!)).toBeGreaterThanOrEqual(4.5);
  });
});
