#!/usr/bin/env node
// Build keyed zh-CN pack + inventory from source t('key', 'en') calls and legacy phrase map.
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const TARGETS = [
  'index.html',
  'js/screens.js', 'js/ui.js', 'js/hints.js', 'js/foes.js', 'js/stage.js', 'js/math.js',
  'js/school/school.js', 'js/school/report.js', 'js/school/paper.js', 'js/school/paper_practice.js',
  'js/school/paper_pages.js', 'js/school/paper_sheets.js', 'js/school/paper_words.js',
  'js/school/paper_items.js', 'js/school/paper_art.js', 'js/school/map.js', 'js/school/player.js',
  'js/school/field.js', 'js/school/room.js', 'js/school/placement.js', 'js/school/days.js',
  'js/school/ask.js', 'js/teacher/parent.js',
];

const T_CALL = /\bt\s*\(\s*['"]([^'"]+)['"]\s*,\s*(['"`])((?:\\.|(?!\2).)*)\2/g;

function loadLegacyPhraseMap() {
  const p = path.join(ROOT, 'js/i18n/zh-CN/strings.js');
  const src = fs.readFileSync(p, 'utf8');
  const out = {};
  const re = /"((?:\\.|[^"\\])*)"\s*:\s*"((?:\\.|[^"\\])*)"/g;
  let m;
  while ((m = re.exec(src))) out[m[1].replace(/\\"/g, '"')] = m[2].replace(/\\"/g, '"');
  return out;
}

function scanFile(rel) {
  const p = path.join(ROOT, rel);
  if (!fs.existsSync(p)) return { file: rel, calls: [], missing: true };
  const src = fs.readFileSync(p, 'utf8');
  const calls = [];
  let m;
  while ((m = T_CALL.exec(src))) {
    const en = m[3].replace(/\\'/g, "'").replace(/\\n/g, '\n');
    calls.push({ key: m[1], en });
  }
  return { file: rel, calls };
}

const legacy = loadLegacyPhraseMap();
const byFile = TARGETS.map(scanFile);
const allCalls = byFile.flatMap((f) => f.calls.map((c) => ({ ...c, file: f.file })));
const byKey = new Map();
for (const c of allCalls) {
  if (!byKey.has(c.key)) byKey.set(c.key, { en: c.en, files: new Set() });
  byKey.get(c.key).files.add(c.file);
}

// Load existing pack keys
let existing = {};
const packPath = path.join(ROOT, 'js/i18n/zh-CN/pack.js');
if (fs.existsSync(packPath)) {
  const mod = await import(packPath + '?v=' + Date.now());
  existing = mod.default || mod;
}

const pack = { ...existing };
for (const [key, { en }] of byKey) {
  if (pack[key]) continue;
  if (legacy[en]) pack[key] = legacy[en];
}

const inventory = {
  generatedAt: new Date().toISOString(),
  files: byFile.map((f) => ({
    file: f.file,
    missing: !!f.missing,
    tCalls: f.calls.length,
    uniqueKeys: [...new Set(f.calls.map((c) => c.key))].length,
  })),
  totalTCalls: allCalls.length,
  uniqueKeys: byKey.size,
  translatedKeys: [...byKey.keys()].filter((k) => pack[k]).length,
  missingZh: [...byKey.entries()].filter(([k]) => !pack[k]).map(([k, v]) => ({ key: k, en: v.en })),
};

fs.mkdirSync(path.join(ROOT, 'tools'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'tools/i18n-inventory.json'), JSON.stringify(inventory, null, 2));

const header = '// Auto-merged zh strings by stable key. Edit via tools/i18n-build.mjs or by hand.\nexport default ';
const body = JSON.stringify(pack, null, 2)
  .replace(/"([^"]+)":/g, (_, k) => `"${k}":`);
fs.writeFileSync(packPath, header + body + ';\n');

console.log('pack keys:', Object.keys(pack).length);
console.log('t() calls:', inventory.totalTCalls, 'unique keys:', inventory.uniqueKeys);
console.log('missing zh for keys:', inventory.missingZh.length);