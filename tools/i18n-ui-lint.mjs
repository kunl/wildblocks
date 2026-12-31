#!/usr/bin/env node
/** Literal user-visible English in TARGET UI files. Fails if any remain (BOT: 未翻译=0). */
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

const ALLOW = new Set([
  'BOSS', 'OK', 'Back', 'PLAY', 'HERO', 'WILDBLOCKS', 'GOAL', 'TNT', 'GPU', 'FPS', 'JSON', 'SVG',
  'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun',
]);
const TECH = /^(aria-|data-|http|#[0-9a-f]{3,8}|rgba?\(|var\(--|min\(|max\(|Math\.|\.mjs|\.js|v_[a-z]|p_[a-z]|tut_|mist\.|off\.|world\.|school\.|screens\.|stage\.|foes\.|m\.)/i;

function stripCalls(src) {
  let out = '';
  let i = 0;
  while (i < src.length) {
    const m = src.slice(i).match(/^\b(?:t|tr)\s*\(/);
    if (m) {
      let j = i + m[0].length;
      let depth = 1;
      while (j < src.length && depth) {
        const c = src[j];
        if (c === '(') depth++;
        else if (c === ')') depth--;
        else if ((c === "'" || c === '"' || c === '`') && depth) {
          const q = c;
          j++;
          while (j < src.length) {
            if (src[j] === '\\') { j += 2; continue; }
            if (src[j] === q) { j++; break; }
            j++;
          }
          continue;
        }
        j++;
      }
      out += ' ';
      i = j;
      continue;
    }
    out += src[i];
    i++;
  }
  return out;
}

function scanFile(rel) {
  const src = fs.readFileSync(path.join(ROOT, rel), 'utf8');
  const stripped = stripCalls(src.replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, ''));
  const hits = [];
  // Quoted UI-ish strings (4+ chars, has space or starts uppercase word)
  const re = /(['"`])((?:\\.|(?!\1)[^\\]){4,})\1/g;
  let m;
  while ((m = re.exec(stripped))) {
    const s = m[2].replace(/\\n/g, '\n');
    if (!/[A-Za-z]{3,}/.test(s)) continue;
    if (s.includes('${')) continue;
    if (/^[a-z][a-z0-9_-]*$/.test(s)) continue;
    if (/^[\d\s%.,:;!?\-+*/=<>()[\]{}]+$/.test(s)) continue;
    if (ALLOW.has(s.trim())) continue;
    if (TECH.test(s.trim())) continue;
    if (/^(btn|panel|row|plain|sm|dim|clear|sheet|gold|blue|sun|grape|style|class|width|height|margin|padding|display|flex|grid|center|hidden|disabled|solid|absolute|relative)$/i.test(s)) continue;
    if (/^M[\d.]+ /.test(s)) continue; // svg path
    if (s.length > 120 && !/\s/.test(s.slice(0, 40))) continue;
    if (/^[A-Z0-9_!?. -]{2,}$/.test(s) && !/\s/.test(s)) continue;
    hits.push(s.slice(0, 90).replace(/\n/g, ' '));
  }
  // bare HTML text segments in templates (heuristic)
  for (const hm of stripped.matchAll(/>([^<>]{5,})</g)) {
    const t = hm[1].trim();
    if (!/[A-Za-z]{4,}/.test(t)) continue;
    if (t.includes('${')) continue;
    if (/^\{/.test(t)) continue;
    if (ALLOW.has(t)) continue;
    hits.push('>' + t.slice(0, 80));
  }
  return [...new Set(hits)];
}

const report = {};
let total = 0;
for (const rel of TARGETS) {
  const hits = scanFile(rel);
  if (hits.length) {
    report[rel] = hits;
    total += hits.length;
  }
}

if (process.argv.includes('--json')) {
  console.log(JSON.stringify({ total, report }, null, 2));
  process.exit(total ? 1 : 0);
}

console.log('Literal UI English hits:', total);
for (const [rel, hits] of Object.entries(report)) {
  console.log('\n', rel, hits.length);
  for (const h of hits.slice(0, 15)) console.log('  -', h);
  if (hits.length > 15) console.log('  ...', hits.length - 15, 'more');
}
process.exit(total ? 1 : 0);