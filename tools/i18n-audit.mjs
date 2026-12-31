#!/usr/bin/env node
/** Per TARGET file: count t/tr keys and flag likely bare UI literals (BOT audit). */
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

const UI_HOOK = /(?:ui\.(?:screen|banner|bubble|toast|ask)|say(?:Parts)?)\s*\(\s*`([^`]*(?:\$\{[^}]*\}[^`]*)*)`|(?:ui\.(?:screen|banner|bubble|toast|ask)|say(?:Parts)?)\s*\(\s*'([^']{6,})'/g;

function stripT(src) {
  let s = src;
  for (let i = 0; i < 8; i++) {
    s = s.replace(/\b(?:t|tr|ps|pi)\s*\(\s*(?:'[^']*'|"[^"]*")\s*,[^)]*\)/g, '');
    s = s.replace(/\b(?:t|tr|ps|pi)\s*\(\s*`[^`]*`[^)]*\)/g, '');
    s = s.replace(/\b(?:t|tr|ps|pi)\s*\([^)]*\)/g, '');
  }
  return s;
}

function srcWithoutPaperTables(src) {
  return src
    .replace(/\/\/[^\n]*/g, '')
    .replace(/export const JOKES_DATA = \[[\s\S]*?\];\s*/g, '')
    .replace(/export const TIPS_DATA = \[[\s\S]*?\];\s*/g, '')
    .replace(/const OPEN_DATA = \{[\s\S]*?\};\s*/g, '')
    .replace(/const YOURS_DATA = \{[\s\S]*?\};\s*/g, '');
}

/** Paper modules: user-facing quoted literals on lines without t/ps/pi; English data tables ok when jokeAt/tipAt/openQuestion use t(). */
function paperQuotedBare(src) {
  if (src.includes('JOKES_DATA') && !/t\s*\(\s*`paper\.joke\./.test(src)) return ['JOKES not wired through t(paper.joke.*)'];
  if (src.includes('TIPS_DATA') && !/t\s*\(\s*`paper\.tip\./.test(src)) return ['TIPS not wired through t(paper.tip.*)'];
  const bare = [];
  const body = srcWithoutPaperTables(src);
  for (const line of body.split('\n')) {
    if (/\b(?:t|tr|ps|pi)\s*\(/.test(line)) continue;
    if (!/(?:page\s*\(|ask:\s*`|ask:\s*'|ask:\s*`|class="note"|`[^`]*\$\{ps|`[^`]*\$\{pi|footer,)/.test(line)) continue;
    for (const m of line.matchAll(/'([^'\\]{10,})'/g)) {
      const s = m[1];
      if (!/\b[A-Za-z]{4,}\b/.test(s)) continue;
      if (/^(stroke|font-|fill|path|M\d|solid|prof|blip|facts\/)/.test(s)) continue;
      if (/\b(the|and|with|your|draw|write|color|make|what|how|from|each)\b/i.test(s)) {
        const hit = s.replace(/\s+/g, ' ').trim().slice(0, 72);
        if (!bare.includes(hit)) bare.push(hit);
      }
    }
  }
  return bare;
}

function bareEnglish(chunk) {
  const plain = stripT(chunk).replace(/\$\{[^}]+\}/g, '');
  const textOnly = plain.replace(/<[^>]+>/g, ' ');
  if (!/[a-z]{4,}/.test(textOnly)) return null; // UI English normally has lowercase words
  const hit = plain.replace(/\s+/g, ' ').trim().slice(0, 70);
  if (!hit) return null;
  return hit;
}

function auditFile(rel) {
  const src = fs.readFileSync(path.join(ROOT, rel), 'utf8');
  const wired = (src.match(/\b(?:t|tr|ps|pi)\s*\(/g) || []).length;
  const bare = [];
  let m;
  UI_HOOK.lastIndex = 0;
  while ((m = UI_HOOK.exec(src))) {
    const chunk = m[1] || m[2] || '';
    if (m[2] && /^#/.test(m[2].trim())) continue; // selector-only say target
    const hit = bareEnglish(chunk);
    if (hit && !bare.includes(hit)) bare.push(hit);
  }
  // say('...') / say("...") first-arg messages (not #id)
  for (const sm of src.matchAll(/\bsay\s*\(\s*(?!['"]#)(['"])([\s\S]*?)\1/g)) {
    const inner = sm[2];
    if (inner.includes('${') || /\b(?:t|tr)\s*\(/.test(inner)) continue;
    const hit = bareEnglish(inner);
    if (hit && !bare.includes(hit)) bare.push(`say: ${hit}`);
  }
  if (rel.includes('paper')) {
    for (const hit of paperQuotedBare(src)) {
      if (!bare.includes(hit)) bare.push(hit);
    }
  }
  return { wired, bare };
}

const rows = [];
let totalBare = 0;
for (const rel of TARGETS) {
  const { wired, bare } = auditFile(rel);
  totalBare += bare.length;
  rows.push({ rel, wired, translated: wired, untranslated: bare.length, samples: bare.slice(0, 3) });
}

const paperBare = rows.filter((r) => r.rel.includes('paper')).reduce((s, r) => s + r.untranslated, 0);
console.log(JSON.stringify({ totalBare, paperBare, rows }, null, 2));
const failBare = rows
  .filter((r) => r.untranslated > 0 && !['js/screens.js', 'js/stage.js'].includes(r.rel))
  .reduce((s, r) => s + r.untranslated, 0);
process.exit(paperBare || failBare ? 1 : 0);