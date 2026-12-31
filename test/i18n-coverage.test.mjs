// Every t('key', 'en') in scanned UI files must have a zh-CN pack entry (en fallback still works).
import fs from 'node:fs';
import path from 'node:path';
import zh from '../js/i18n/zh-CN.js';

const ROOT = path.resolve(import.meta.dirname, '..');
const TARGETS = [
  'js/screens.js', 'js/ui.js', 'js/hints.js', 'js/foes.js', 'js/stage.js', 'js/math.js',
  'js/school/school.js', 'js/school/report.js', 'js/school/paper.js', 'js/school/paper_practice.js',
  'js/school/paper_pages.js', 'js/school/paper_sheets.js', 'js/school/paper_words.js',
  'js/school/paper_items.js', 'js/school/paper_art.js', 'js/school/map.js', 'js/school/player.js',
  'js/school/field.js', 'js/school/room.js', 'js/school/placement.js', 'js/school/days.js',
  'js/school/ask.js', 'js/teacher/parent.js', 'js/school/pad.js', 'js/teacher/face.js',
];
const RE = /\b(?:t|tr)\s*\(\s*['"]([^'"]+)['"]\s*(?:,|\))/g;

const missing = [];
for (const rel of TARGETS) {
  const p = path.join(ROOT, rel);
  if (!fs.existsSync(p)) continue;
  const src = fs.readFileSync(p, 'utf8');
  let m;
  while ((m = RE.exec(src))) {
    const key = m[1];
    if (!zh.default?.[key] && !zh[key]) missing.push({ key, file: rel });
  }
}

if (missing.length) {
  console.log('Missing zh keys:', missing.length);
  for (const x of missing.slice(0, 30)) console.log(' ', x.key, 'in', x.file);
  if (missing.length > 30) console.log(' ...');
  process.exit(1);
}
console.log('ALL PASS —', TARGETS.length, 'files, all t() keys have zh');