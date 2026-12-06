import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const ROOT = process.cwd();
const IGNORED_DIRS = new Set(['node_modules', '.git', 'HTML-Fam', 'dist']);

function walk(dir) {
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (IGNORED_DIRS.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walk(full));
    } else {
      results.push(full);
    }
  }
  return results;
}

const files = walk(ROOT);
let hasError = false;

for (const file of files) {
  const rel = path.relative(ROOT, file).replace(/\\/g, '/');
  const ext = path.extname(file);

  if (ext === '.js' || ext === '.mjs') {
    try {
      execFileSync(process.execPath, ['--check', file], { stdio: 'pipe' });
    } catch (err) {
      console.error(`[SYNTAX ERROR] ${rel}:`, err.stderr?.toString() || err.message);
      hasError = true;
    }
  }

  if (ext === '.html' || ext === '.js' || ext === '.mjs') {
    const content = fs.readFileSync(file, 'utf8');

    if (/samarkata/i.test(content) && rel !== 'scripts/lint.mjs') {
      console.error(`[BRAND ERROR] Ditemukan sisa "SamarKata" di ${rel}`);
      hasError = true;
    }

    if (
      rel !== 'src/js/storage.js' &&
      rel !== 'scripts/lint.mjs' &&
      !rel.startsWith('tests/') &&
      /\blocalStorage\b/.test(content)
    ) {
      console.error(`[STORAGE ERROR] Akses langsung localStorage di luar storage.js pada ${rel}`);
      hasError = true;
    }
  }
}

if (hasError) {
  process.exit(1);
}

console.log('Lint lulus: sintaks bersih, tanpa sisa SamarKata, dan akses localStorage terpusat.');
