// Keeps the version identical in every file that stores it.
// Usage: npm run release:version 0.2.0    (set a new version)
//        npm run release:check            (fail when something does not match, used by CI)
//        npm run release:check v0.2.0     (also compare with a tag)
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

const LOCALES = ['de-DE', 'en-US'];
const LIMITS = { 'title.txt': 30, 'short_description.txt': 80, 'full_description.txt': 4000 };
const STORE = 'fastlane/metadata/android';

const read = (path) => readFileSync(path, 'utf8');
const readVersion = () => JSON.parse(read('package.json')).version;

/** Android needs a number that rises with every release: 1.2.3 becomes 10203. */
function versionCode(version) {
  const match = /^(\d+)\.(\d{1,2})\.(\d{1,2})$/.exec(version);
  if (!match)
    throw new Error(`"${version}" is not a version like 1.2.3 (at most two digits each).`);
  const [major, minor, patch] = match.slice(1).map(Number);
  return major * 10000 + minor * 100 + patch;
}

// F-Droid reads version numbers from build.gradle as plain text, so they must stay literal there.
const fields = (version) => [
  ['android/app/build.gradle', /versionCode (.+)/g, String(versionCode(version))],
  ['android/app/build.gradle', /versionName "(.+)"/g, version],
  ['ios/App/App.xcodeproj/project.pbxproj', /MARKETING_VERSION = (.+);/g, version],
  [
    'ios/App/App.xcodeproj/project.pbxproj',
    /CURRENT_PROJECT_VERSION = (.+);/g,
    String(versionCode(version))
  ]
];

function setVersion(version) {
  const code = versionCode(version);
  if (code <= versionCode(readVersion())) {
    throw new Error(`${version} is not newer than ${readVersion()}.`);
  }
  for (const path of ['package.json', 'package-lock.json']) {
    const json = JSON.parse(read(path));
    json.version = version;
    if (json.packages) json.packages[''].version = version;
    writeFileSync(path, `${JSON.stringify(json, null, 2)}\n`);
  }
  for (const [path, pattern, value] of fields(version)) {
    writeFileSync(
      path,
      read(path).replace(pattern, (line, old) => line.replace(old, () => value))
    );
  }
  console.log(`Version ${version} (${code}) is set. Now describe the changes in:`);
  console.log('  CHANGELOG.md');
  for (const locale of LOCALES) console.log(`  ${STORE}/${locale}/changelogs/${code}.txt`);
}

function check(tag) {
  const version = readVersion();
  const problems = [];
  if (tag && tag !== `v${version}`) problems.push(`Tag ${tag} does not match version ${version}.`);

  const lock = JSON.parse(read('package-lock.json'));
  if (lock.version !== version || lock.packages[''].version !== version) {
    problems.push(`package-lock.json does not contain version ${version}.`);
  }
  for (const [path, pattern, value] of fields(version)) {
    const found = [...read(path).matchAll(pattern)].map((match) => match[1]);
    if (!found.length || found.some((entry) => entry !== value)) {
      problems.push(`${path}: expected ${value} for ${pattern.source}, found ${found.join(', ')}.`);
    }
  }
  if (!read('CHANGELOG.md').includes(`## [${version}]`)) {
    problems.push(`CHANGELOG.md has no section for ${version}.`);
  }
  for (const locale of LOCALES) {
    const limits = { ...LIMITS, [`changelogs/${versionCode(version)}.txt`]: 500 };
    for (const [name, limit] of Object.entries(limits)) {
      const path = `${STORE}/${locale}/${name}`;
      const length = existsSync(path) ? [...read(path).trim()].length : 0;
      if (!length) problems.push(`${path} is missing or empty.`);
      else if (length > limit) problems.push(`${path} has ${length} of ${limit} characters.`);
    }
  }
  if (problems.length) throw new Error(problems.join('\n'));
  console.log(`Version ${version} (${versionCode(version)}) is consistent.`);
}

try {
  const [argument, tag] = process.argv.slice(2);
  if (argument === '--check') check(tag);
  else if (argument) setVersion(argument);
  else throw new Error('Name the new version, for example: npm run release:version 0.2.0');
} catch (error) {
  console.error(error.message);
  process.exit(1);
}
