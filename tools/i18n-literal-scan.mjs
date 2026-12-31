#!/usr/bin/env node
/** BOT inventory: per TARGET file, count t/tr hooks and likely bare user-visible literals. */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const TARGETS = [
  'js/screens.js', 'js/ui.js', 'js/hints.js', 'js/foes.js', 'js/stage.js', 'js/math.js',
  'js/school/school.js', 'js/school/report.js', 'js/school/paper.js', 'js/school/paper_practice.js',
  'js/school/paper_pages.js', 'js/school/paper_sheets.js', 'js/school/paper_words.js',
  'js/school/paper_items.js', 'js/school/paper_art.js', 'js/school/map.js', 'js/school/player.js',
  'js/school/field.js', 'js/school/room.js', 'js/school/placement.js', 'js/school/days.js',
  'js/school/ask.js', 'js/teacher/parent.js',
];

function stripCalls(src) {
  let s = src;
  for (let i = 0; i < 8; i++) {
    s = s.replace(/\b(?:t|tr)\s*\(\s*(?:'[^']*'|"[^"]*")\s*,[^)]*\)/g, '');
    s = s.replace(/\b(?:t|tr)\s*\(\s*`[^`]*`[^)]*\)/g, '');
  }
  return s;
}

function scanFile(rel) {
  const src = fs.readFileSync(path.join(ROOT, rel), 'utf8');
  const wired = (src.match(/\b(?:t|tr)\s*\(/g) || []).length;
  const bare = [];
  const stripped = stripCalls(src);
  // say/bubble to user (not #id status lines are still UI — but #amsay content is set via t in second arg)
  for (const m of stripped.matchAll(/\bsay(?:Parts)?\s*\(\s*(?!['"]#)(?!null)(['"`])([\s\S]*?)\1/g)) {
    const inner = m[2];
    if (/[A-Za-z]{4,}/.test(inner.replace(/\$\{[^}]+\}/g, ''))) bare.push(`say: ${inner.slice(0, 60)}`);
  }
  // HTML text between tags (coarse)
  for (const m of stripped.matchAll(/>([^<${}][^<]{3,60})</g)) {
    const t = m[1].trim();
    if (/[A-Za-z]{4,}/.test(t) && !/^(var|function|return|else|const)$/.test(t)) bare.push(`html: ${t.slice(0, 60)}`);
  }
  // quoted UI-ish strings (6+ letters)
  for (const m of stripped.matchAll(/'([A-Za-z][^']{5,})'/g)) {
    const q = m[1];
    if (/^(screens|school|parent|stage|foes|mist|off)\./.test(q)) continue;
    if (/\.js$|type:|data-|http|import|export|function|return/.test(q)) continue;
    if (q.length > 80) continue;
    bare.push(`quote: ${q.slice(0, 60)}`);
  }
  const uniq = [...new Set(bare)];
  return { wired, visible: wired, translated: wired, untranslated: uniq.length, samples: uniq.slice(0, 5) };
}

const rows = TARGETS.map((rel) => ({ rel, ...scanFile(rel) }));
const totalBare = rows.reduce((a, r) => a + r.untranslated, 0);
console.log(JSON.stringify({ totalBare, rows }, null, 2));
process.exit(0);