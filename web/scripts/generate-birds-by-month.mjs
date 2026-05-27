import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..', '..');
const mdPath = path.join(repoRoot, 'Birdnames', 'birds_by_month.md');
const outPath = path.join(__dirname, '..', 'data', 'birds-by-month.json');

const content = fs.readFileSync(mdPath, 'utf-8');
const months = {};
const monthOrder = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

let currentMonthIndex = -1;

for (const line of content.split('\n')) {
  const monthMatch = line.match(/^##\s+(\w+)/);
  if (monthMatch) {
    const name = monthMatch[1];
    currentMonthIndex = monthOrder.indexOf(name);
    if (currentMonthIndex >= 0) {
      months[String(currentMonthIndex)] = [];
    }
    continue;
  }

  const birdMatch = line.match(/^-\s+(.+)$/);
  if (birdMatch && currentMonthIndex >= 0) {
    months[String(currentMonthIndex)].push(birdMatch[1].trim());
  }
}

fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, JSON.stringify(months, null, 2) + '\n');
console.log(`Wrote ${outPath} (${Object.keys(months).length} months)`);
