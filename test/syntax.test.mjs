// Parse every browser/UI module so a syntax error in stage.js/screens.js etc cannot slip past node tests.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const ROOT = path.resolve(import.meta.dirname, '..');
const files = [];
function walk(dir) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, ent.name);
    if (ent.isDirectory()) walk(p);
    else if (ent.isFile() && ent.name.endsWith('.js')) files.push(p);
  }
}
walk(path.join(ROOT, 'js'));
files.sort();
const bad = [];
for (const file of files) {
  const r = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });
  if (r.status !== 0) bad.push({ file: path.relative(ROOT, file), err: (r.stderr || '').trim().split('\n').slice(0, 4).join(' | ') });
}
if (bad.length) {
  console.log('Syntax errors:', bad.length);
  for (const b of bad) console.log(' ', b.file, b.err);
  process.exit(1);
}
console.log('ALL PASS —', files.length, 'js files node --check');
