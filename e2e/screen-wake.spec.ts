import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { fakeMicrophone, installApp } from './fake-tuner';

/** Counts the screen wake locks the page holds; the real one depends on the test machine. */
async function fakeWakeLock(page: Page, delay = 0): Promise<void> {
  await page.addInitScript((requestDelay) => {
    const counter = { held: 0, requests: 0 };
    Object.assign(window, { wakeLocks: counter });
    Object.defineProperty(navigator, 'wakeLock', {
      configurable: true,
      value: {
        request: async () => {
          counter.requests += 1;
          await new Promise((resolve) => setTimeout(resolve, requestDelay));
          counter.held += 1;
          return { release: async () => void (counter.held -= 1) };
        }
      }
    });
  }, delay);
}

const wakeLocks = (page: Page) =>
  page.evaluate(
    () => (window as unknown as { wakeLocks: { held: number; requests: number } }).wakeLocks
  );

for (const installed of [false, true]) {
  test(`keeps the screen on while listening (${installed ? 'app' : 'website'})`, async ({ page }) => {
    if (installed) await installApp(page);
    await fakeMicrophone(page);
    await fakeWakeLock(page);
    await page.goto('/');
    const toggle = page.getByTestId('tuner-toggle');
    await expect(toggle).toBeVisible();
    expect(await wakeLocks(page)).toEqual({ held: 0, requests: 0 });

    await toggle.click();
    await expect.poll(() => wakeLocks(page)).toEqual({ held: 1, requests: 1 });
    await toggle.click();
    await expect.poll(() => wakeLocks(page)).toEqual({ held: 0, requests: 1 });
  });
}

test('lets the screen turn off after the microphone was denied', async ({ page }) => {
  await fakeMicrophone(page, { denied: true });
  await fakeWakeLock(page, 200);
  await page.goto('/');
  await page.getByTestId('tuner-toggle').click();
  await expect(page.getByRole('status')).toContainText('Mikrofonzugriff wurde verweigert');
  await page.waitForTimeout(500);
  expect((await wakeLocks(page)).held).toBe(0);
});

test('releases a lock that was still being requested when the tuner stopped', async ({ page }) => {
  await fakeMicrophone(page);
  await fakeWakeLock(page, 500);
  await page.goto('/');
  const toggle = page.getByTestId('tuner-toggle');
  await toggle.click();
  await expect.poll(async () => (await wakeLocks(page)).requests).toBe(1);
  await toggle.click();
  await expect.poll(() => wakeLocks(page)).toEqual({ held: 0, requests: 1 });
  await page.waitForTimeout(800);
  expect(await wakeLocks(page)).toEqual({ held: 0, requests: 1 });
});
