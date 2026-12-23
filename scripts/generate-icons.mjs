// Renders all PNG app icons and splash screens from the Saituno mark.
// Usage: npm run icons (needs a Playwright Chromium)
import { readFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const GREEN = '#b8f36b';
const DARK = '#0d1118';
const glyph = readFileSync('public/icons/saituno.svg', 'utf8').match(/<path d="([^"]+)"/)[1];

const mark = (scale, fill = '#172014') =>
  `<path transform="translate(256 256) scale(${scale}) translate(-261 -264)" d="${glyph}" fill="${fill}"/>`;
const square = (inner) => `<rect width="512" height="512" fill="${GREEN}"/>${inner}`;
const rounded = `<rect width="512" height="512" rx="132" fill="${GREEN}"/>${mark(1)}`;
const round = `<circle cx="256" cy="256" r="256" fill="${GREEN}"/>${mark(0.84)}`;

const jobs = [
  ['public/icons/icon-192.png', 192, 192, rounded],
  ['public/icons/icon-512.png', 512, 512, rounded],
  ['public/icons/icon-maskable-512.png', 512, 512, square(mark(0.84)), GREEN],
  ['public/icons/apple-touch-icon.png', 180, 180, square(mark(0.9)), GREEN],
  [
    'ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png',
    1024,
    1024,
    square(mark(0.9)),
    GREEN
  ]
];

// Splash: small rounded mark centred on the app background.
const splash = (width, height) => {
  const size = Math.min(width, height) * 0.24;
  return `<svg x="${(width - size) / 2}" y="${(height - size) / 2}" width="${size}" height="${size}" viewBox="0 0 512 512">${rounded}</svg>`;
};
const addSplash = (path, width, height) =>
  jobs.push([path, width, height, splash(width, height), DARK, true]);

const res = 'android/app/src/main/res';
for (const [density, icon, short, long] of [
  ['mdpi', 48, 320, 480],
  ['hdpi', 72, 480, 800],
  ['xhdpi', 96, 720, 1280],
  ['xxhdpi', 144, 960, 1600],
  ['xxxhdpi', 192, 1280, 1920]
]) {
  jobs.push([`${res}/mipmap-${density}/ic_launcher.png`, icon, icon, rounded]);
  jobs.push([`${res}/mipmap-${density}/ic_launcher_round.png`, icon, icon, round]);
  // Adaptive icons only guarantee the inner 66 of 108 dp.
  jobs.push([
    `${res}/mipmap-${density}/ic_launcher_foreground.png`,
    icon * 2.25,
    icon * 2.25,
    mark(0.6)
  ]);
  addSplash(`${res}/drawable-port-${density}/splash.png`, short, long);
  addSplash(`${res}/drawable-land-${density}/splash.png`, long, short);
}
addSplash(`${res}/drawable/splash.png`, 480, 320);
for (const suffix of ['', '-1', '-2']) {
  // iOS crops this square to the screen (aspect fill), so the mark stays visible.
  addSplash(`ios/App/App/Assets.xcassets/Splash.imageset/splash-2732x2732${suffix}.png`, 2732, 2732);
}

const browser = await chromium.launch();
const page = await browser.newPage();
for (const [path, width, height, inner, background, isSplash] of jobs) {
  await page.setViewportSize({ width, height });
  const viewBox = isSplash ? `0 0 ${width} ${height}` : '0 0 512 512';
  await page.setContent(
    `<body style="margin:0;background:${background ?? 'transparent'}"><svg xmlns="http://www.w3.org/2000/svg" style="display:block" width="${width}" height="${height}" viewBox="${viewBox}">${inner}</svg></body>`
  );
  await page.screenshot({ path, omitBackground: !background });
}
await browser.close();
console.log(`Generated ${jobs.length} images.`);
