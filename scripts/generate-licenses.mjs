// Writes the license notices of everything shipped to users.
// Usage: npm run licenses        (update public/third-party-licenses.txt)
//        npm run licenses:check  (fail when the file is outdated, used by CI)
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';

const OUTPUT = 'public/third-party-licenses.txt';
const { packages } = JSON.parse(readFileSync('package-lock.json', 'utf8'));
const line = '-'.repeat(72);

const entries = Object.entries(packages)
  // Optional packages are platform-specific build binaries, not part of the app.
  .filter(([path, info]) => path && !info.dev && !info.devOptional && !info.optional)
  .map(([path]) => {
    const manifest = JSON.parse(readFileSync(`${path}/package.json`, 'utf8'));
    const files = readdirSync(path).filter((name) => /^(licen[sc]e|notice)/i.test(name));
    const text = files.sort().map((name) => readFileSync(`${path}/${name}`, 'utf8').trim());
    if (!manifest.license) throw new Error(`${path} declares no license; check it manually.`);
    return {
      title: `${manifest.name} ${manifest.version} (${manifest.license})`,
      text: text.join('\n\n') || `No separate license file in the package. See ${manifest.homepage}`
    };
  })
  .sort((a, b) => (a.title < b.title ? -1 : 1));

const content = [
  'Saituno',
  '',
  readFileSync('LICENSE', 'utf8').trim(),
  line,
  'Saituno contains the open-source packages listed below.',
  '',
  'The Android and iOS apps also contain Apache Cordova, and the Android app',
  'contains AndroidX libraries. Both are licensed under Apache-2.0; the full',
  'license text is printed under "rxjs".',
  ...entries.flatMap(({ title, text }) => [line, title, '', text]),
  ''
]
  .join('\n')
  .replace(/\r\n/g, '\n');

if (process.argv.includes('--check')) {
  if (!existsSync(OUTPUT) || readFileSync(OUTPUT, 'utf8') !== content) {
    console.error(`${OUTPUT} is outdated. Run "npm run licenses" and commit the result.`);
    process.exit(1);
  }
} else {
  writeFileSync(OUTPUT, content);
  console.log(`${OUTPUT}: ${entries.length} packages`);
}
