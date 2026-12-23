import { describe, expect, it } from 'vitest';
import { isInstalledApp } from './display-mode';

const browserTab = { isNativePlatform: false, matchesAppWindow: false, iosStandalone: false };

describe('isInstalledApp', () => {
  it('keeps the website in a normal browser tab', () => {
    expect(isInstalledApp(browserTab)).toBe(false);
  });

  it.each(['isNativePlatform', 'matchesAppWindow', 'iosStandalone'] as const)(
    'uses the app screen when %s is set',
    (flag) => {
      expect(isInstalledApp({ ...browserTab, [flag]: true })).toBe(true);
    }
  );
});
