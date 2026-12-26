import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { fakeMicrophone, installApp, lowE, playPitch } from './fake-tuner';

async function expectAccessible(page: Page, state: string): Promise<void> {
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'])
    .analyze();
  const summary = violations.map(({ id, nodes }) => `${id}: ${nodes.map((n) => n.target).join(', ')}`);
  expect(summary, state).toEqual([]);
}

for (const surface of ['web', 'app'] as const) {
  for (const colorScheme of ['dark', 'light'] as const) {
    test(`${surface} has no axe violations in any state, ${colorScheme}`, async ({ page }) => {
      test.slow();
      // Fading colors would be measured halfway through a transition.
      await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
      if (surface === 'app') await installApp(page);
      await fakeMicrophone(page);
      await page.goto('/');
      await expect(page.getByTestId('tuner-toggle')).toBeVisible();
      await expectAccessible(page, 'idle');

      await page.getByTestId('tuner-toggle').click();
      for (const cents of [-22, 0, 22]) {
        await playPitch(page, lowE(cents));
        await expect(page.getByTestId('string-E2')).toHaveAttribute('aria-pressed', 'true');
        await expectAccessible(page, `${cents} cents`);
      }

      if (surface === 'web') {
        await page.getByTestId('settings').locator('> summary').click();
      } else {
        await page.getByTestId('open-sheet').click();
        await expect(page.getByTestId('close-sheet')).toBeInViewport({ ratio: 1 });
        await expectAccessible(page, 'selection sheet');
        await page.getByTestId('close-sheet').click();
        await expect(page.getByTestId('selection-sheet')).toBeHidden();
        await page.getByTestId('open-settings').click();
        await expect(page.getByTestId('close-settings')).toBeInViewport({ ratio: 1 });
      }
      await page.getByTestId('reference-increase').click();
      await page.getByTestId('licenses').locator('summary').click();
      await expect(page.getByTestId('licenses')).toContainText('@angular/core');
      await expectAccessible(page, 'settings');
    });
  }

  test(`${surface} does not animate when reduced motion is requested`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    if (surface === 'app') await installApp(page);
    await page.goto('/');
    await expect(page.getByTestId('tuner-toggle')).toBeVisible();
    const longest = await page
      .locator(surface === 'app' ? 'app-tuner-app' : 'app-home-page')
      .evaluate((host) =>
        Math.max(
          ...[...host.querySelectorAll('ion-content, ion-content *')]
            .filter((element) => !element.tagName.startsWith('ION-'))
            .flatMap((element) => {
              const style = getComputedStyle(element);
              return `${style.transitionDuration}, ${style.animationDuration}`
                .split(', ')
                .map(parseFloat);
            })
        )
      );
    expect(longest).toBeLessThan(0.001);
  });
}

test('describes the tuning state in words, not only by color', async ({ page }) => {
  await fakeMicrophone(page);
  await page.goto('/');
  await page.getByTestId('tuner-toggle').click();
  for (const [cents, status, meter] of [
    [-22, 'Zu tief', '22 Cent zu tief'],
    [0, 'gestimmt', 'Saite ist gestimmt.'],
    [22, 'Zu hoch', '22 Cent zu hoch']
  ] as const) {
    await playPitch(page, lowE(cents));
    await expect(page.getByTestId('tuner-status')).toContainText(status);
    await expect(page.getByRole('img', { name: meter })).toBeVisible();
  }
});

test('explains weak input and unclear pitch', async ({ page }) => {
  await fakeMicrophone(page);
  await page.goto('/');
  await page.getByTestId('tuner-toggle').click();
  await playPitch(page, null, 0.001);
  await expect(page.getByTestId('tuner-status')).toContainText('kaum Audiosignal');
  await playPitch(page, null, 0.1);
  await expect(page.getByTestId('tuner-status')).toContainText('keine eindeutige Tonhöhe');
});
