import { expect, test } from '@playwright/test';
import { fakeMicrophone, installApp, lowE, playPitch } from './fake-tuner';

for (const surface of ['website', 'app'] as const) {
  test.describe(surface, () => {
    test.beforeEach(async ({ page }) => {
      if (surface === 'app') await installApp(page);
      await fakeMicrophone(page);
      await page.goto('/');
      await page.getByTestId('tuner-toggle').click();
      await expect(page.getByTestId('tuner-toggle')).toContainText('Stimmgerät stoppen');
    });

    test('asks for the string instead of pointing the wrong way', async ({ page }) => {
      const status = page.getByTestId('tuner-status');
      // The B string (H in German), 2.2 semitones flat, is closer to the G string.
      await playPitch(page, 246.9417 * 2 ** (-220 / 1200));
      await expect(status).toContainText('Saite unklar');
      await expect(page.locator('[data-testid^="string-"][aria-pressed="true"]')).toHaveCount(0);
      if (surface === 'website') {
        await expect(page.locator('.meter-needle')).toHaveCSS('opacity', '0');
      }
      await page.getByTestId('string-B3').click();
      await expect(status).toContainText('Zu tief');
    });

    test('greys out the last reading before removing it', async ({ page }) => {
      await playPitch(page, lowE());
      await playPitch(page, null);
      const reading = page.getByText('82.4 Hz');
      await expect(page.locator('.is-held')).toContainText('82.4 Hz');
      await expect(reading).toHaveCount(0);
      await expect(page.locator('.is-held')).toHaveCount(0);
    });
  });
}
