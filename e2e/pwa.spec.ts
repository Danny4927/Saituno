import { readFile } from 'node:fs/promises';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { extname, join, normalize } from 'node:path';
import { expect, test } from '@playwright/test';

const ROOT = 'dist/saituno/browser';
const BASE = '/Saituno/';
const TYPES: Record<string, string> = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.txt': 'text/plain; charset=utf-8',
  '.webmanifest': 'application/manifest+json'
};

let server: Server;
let url: string;

/** Serves the build below the GitHub Pages path. */
test.beforeAll(async () => {
  server = createServer(async (request, response) => {
    const { pathname } = new URL(request.url ?? '/', 'http://localhost');
    try {
      if (!pathname.startsWith(BASE)) throw new Error('outside the app');
      const file = normalize(pathname.slice(BASE.length)) || 'index.html';
      const path = file === '.' ? 'index.html' : file;
      const body = await readFile(join(ROOT, path));
      response.writeHead(200, { 'Content-Type': TYPES[extname(path)] ?? 'text/plain' }).end(body);
    } catch {
      response.writeHead(404).end();
    }
  });
  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
  url = `http://127.0.0.1:${(server.address() as AddressInfo).port}${BASE}`;
});

function stopServer(): void {
  server.close();
  server.closeAllConnections();
}
test.afterAll(stopServer);

test('starts and tunes offline after the first visit', async ({ page }) => {
  await page.goto(url);
  await expect(page.getByTestId('tuner-panel')).toBeVisible();

  // The last file of the asset group shows that the service worker cached everything.
  await expect
    .poll(
      () =>
        page.evaluate(async () => {
          const paths: string[] = [];
          for (const name of await caches.keys()) {
            for (const request of await (await caches.open(name)).keys()) {
              paths.push(new URL(request.url).pathname);
            }
          }
          return ['index.html', 'worklets/yin-processor.js', 'third-party-licenses.txt'].filter(
            (file) => !paths.includes(`/Saituno/${file}`)
          );
        }),
      { timeout: 45_000 }
    )
    .toEqual([]);

  // Really unreachable, not only emulated: the server is gone.
  stopServer();
  await expect(fetch(url)).rejects.toThrow();
  await page.reload();

  await expect(page.getByTestId('tuner-panel')).toBeVisible();
  await expect(page.getByTestId('tuner-toggle')).toContainText('Mikrofon aktivieren');
  await page.getByTestId('tuner-toggle').click();
  await expect(page.locator('.frequency-value')).toContainText(/44[0-9]\.\d Hz/, {
    timeout: 10_000
  });

  await page.getByTestId('settings').locator('> summary').click();
  await page.getByTestId('licenses').locator('summary').click();
  await expect(page.getByTestId('licenses')).toContainText('@angular/core');
});
