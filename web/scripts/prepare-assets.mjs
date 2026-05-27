import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { execSync } from 'child_process';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const webRoot = path.resolve(__dirname, '..');
const repoRoot = path.resolve(webRoot, '..');
const srcProcessed = path.join(repoRoot, 'data', 'processed');
const destProcessed = path.join(webRoot, 'public', 'audio', 'processed');

if (!fs.existsSync(srcProcessed)) {
  console.error(`Source not found: ${srcProcessed}`);
  console.error('Run the Python audio_processor first to build processed samples.');
  process.exit(1);
}

function copyDir(src, dest) {
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      copyDir(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

console.log(`Copying ${srcProcessed} → ${destProcessed}`);
if (fs.existsSync(destProcessed)) {
  fs.rmSync(destProcessed, { recursive: true });
}
copyDir(srcProcessed, destProcessed);

const scripts = ['generate-birds-by-month.mjs', 'build-manifest.mjs'];
for (const script of scripts) {
  console.log(`Running ${script}…`);
  execSync(`node ${path.join(__dirname, script)}`, { stdio: 'inherit', cwd: webRoot });
}

console.log('Assets ready.');
