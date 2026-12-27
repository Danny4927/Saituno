// Angular writes the build time into ngsw.json. A fixed value makes two builds of
// the same commit identical, so F-Droid can confirm and ship our signed APK.
import { readFileSync, writeFileSync } from 'node:fs';

const path = 'dist/saituno/browser/ngsw.json';
const manifest = JSON.parse(readFileSync(path, 'utf8'));
manifest.timestamp = 0;
writeFileSync(path, JSON.stringify(manifest, null, 2));
