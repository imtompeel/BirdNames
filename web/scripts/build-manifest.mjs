import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const processedDir = path.join(__dirname, '..', 'public', 'audio', 'processed');
const outPath = path.join(__dirname, '..', 'data', 'species-manifest.json');

if (!fs.existsSync(processedDir)) {
  console.error(
    `Processed audio not found at ${processedDir}. Run: npm run prepare-assets`,
  );
  process.exit(1);
}

/** @type {Record<string, { short: string[], long: string[] }>} */
const manifest = {};

const speciesDirs = fs
  .readdirSync(processedDir, { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .map((d) => d.name)
  .sort();

for (const speciesId of speciesDirs) {
  const dir = path.join(processedDir, speciesId);
  const files = fs.readdirSync(dir).filter((f) => f.endsWith('.wav'));

  const short = [];
  const long = [];

  for (const file of files.sort()) {
    if (!file.startsWith(speciesId)) continue;
    const url = `/audio/processed/${speciesId}/${file}`;
    if (file.includes('short')) short.push(url);
    else if (file.includes('long')) long.push(url);
  }

  if (short.length || long.length) {
    manifest[speciesId] = { short, long };
  }
}

fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, JSON.stringify(manifest, null, 2) + '\n');
console.log(
  `Wrote ${outPath} (${speciesDirs.length} species, ${Object.values(manifest).reduce((n, s) => n + s.short.length + s.long.length, 0)} files)`,
);
