// map.js: the year as a climb up a giant tree. 36 weeks, 6 treehouses. Every finished week gives a badge and one more part of a treehouse.
//   treeSvg(list, { state(id) }) -> svg text. list: the 36 weeks. state: 'done' | 'now' | 'open'
import { esc } from '../ui.js';
import { t } from '../i18n.js';
import { thing } from './boards/things.js';
import { blip } from '../teacher/face.js';

const W = 720, STEP = 142, UNIT = STEP * 6 + 60, FOOT = 230, TOP = 190, CX = W / 2;
export const HEIGHT = FOOT + UNIT * 6 + TOP;
const INK = '#1c2340', TRUNK_W = 92;
// One small treasure for each week of the year: his badge.
export const BADGES = ['cookie', 'sock', 'frog', 'star', 'apple', 'gem', 'bug', 'button', 'donut', 'key', 'fish', 'balloon', 'chick', 'shell', 'banana', 'bunny', 'marble', 'cupcake', 'leaf', 'pig',
  'rock', 'pizza', 'mouse', 'acorn', 'cat', 'hat', 'whale', 'sandwich', 'worm', 'book', 'slime', 'crayon', 'dog', 'carrot', 'monster', 'gem'];
export const LOOK = [
  { wall: '#f6bd62', roof: '#e8574a', trim: '#8a5a30' }, { wall: '#8fd3f0', roof: '#2f7fd6', trim: '#6a4024' }, { wall: '#ffd97a', roof: '#3fae63', trim: '#8a5a30' },
  { wall: '#f7aecb', roof: '#8a4dff', trim: '#6a4024' }, { wall: '#bfe695', roof: '#ff8a2f', trim: '#7b4e2c' }, { wall: '#ffe58a', roof: '#d98a00', trim: '#7b4e2c' },
];
const n1 = (v) => Math.round(v * 10) / 10;
const seeded = (a) => () => { a = (a * 16807) % 2147483647; return a / 2147483647; };
// Weeks climb in a zigzag. y grows downward, so week 1 is at the bottom.
export function spot(i) {
  const u = Math.floor(i / 6), k = i % 6, y = HEIGHT - FOOT - u * UNIT - k * STEP;
  return { x: CX + (u % 2 === 0 ? -1 : 1) * [34, 118, 172, 172, 118, 34][k], y, u, k };
}
function path(from = 0, to = 35) {
  const p = Array.from({ length: 36 }, (_, i) => spot(i)), start = from === 0 ? `M${CX} ${HEIGHT - 84}L${p[0].x} ${p[0].y}` : `M${p[from].x} ${p[from].y}`;
  return start + p.slice(from + 1, to + 1).map((q, j) => { const a = p[from + j]; return `C${a.x} ${n1(a.y - STEP * 0.5)} ${q.x} ${n1(q.y + STEP * 0.5)} ${q.x} ${q.y}`; }).join('');
}
const rect = (x, y, w, h, f, r = 6) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}" stroke="${INK}" stroke-width="4"/>`;

// ---------- six treehouses ----------
// Six parts make one: floor, walls, door and window, roof, lights, and something special.
const SPECIAL = [
  `<path d="M92 0l64 74" stroke="${INK}" stroke-width="22" stroke-linecap="round"/><path d="M92 0l64 74" stroke="#ffc628" stroke-width="13" stroke-linecap="round"/>` +
    `<path d="M95 -3l60 70" stroke="#fff" stroke-opacity=".5" stroke-width="3" stroke-linecap="round"/>`,
  `<g transform="translate(-108 -34)">${rect(-5, 0, 10, 36, '#8a5a30', 3)}<g transform="rotate(-28)">${rect(-26, -13, 52, 22, '#ffc628', 8)}${rect(18, -17, 18, 30, '#e8574a', 6)}</g></g>`,
  `<g transform="translate(118 18)"><path d="M-16 -18v62M16 -18v62" stroke="#8a5a30" stroke-width="5"/>${rect(-24, 40, 48, 13, '#ff8a2f', 5)}</g>`,
  `<g transform="translate(-104 -62)">${rect(-22, 28, 44, 10, '#8a5a30', 3)}<path d="M-18 24c0-34 36-34 36 0z" fill="#ffc628" stroke="${INK}" stroke-width="4"/><circle cy="29" r="6" fill="${INK}"/></g>`,
  `<g transform="translate(112 -30)"><path d="M-17 34V-6c0-20 17-34 17-34s17 14 17 34v40z" fill="#fff" stroke="${INK}" stroke-width="4"/>` +
    `<circle cy="-4" r="8" fill="#2f9bff" stroke="${INK}" stroke-width="3"/><path d="M-17 14l-13 22h13M17 14l13 22H17" fill="#e8574a" stroke="${INK}" stroke-width="4"/></g>`,
  `<g transform="translate(0 -176)"><path d="M-34 24V-14l17 16L0 -24 17 2l17 -16v38z" fill="#ffc628" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><circle cy="8" r="6" fill="#e8574a"/></g>`,
];
function parts(u) {
  const c = LOOK[u], post = 'M-92 56l-18 44M92 56l18 44', bulbs = [-100, -62, -30, 2, 34, 66, 100];
  return [
    `<path d="${post}" stroke="${INK}" stroke-width="15" stroke-linecap="round"/><path d="${post}" stroke="${c.trim}" stroke-width="8" stroke-linecap="round"/>${rect(-130, 34, 260, 22, c.trim,
      8)}<path d="M-122 40H122" stroke="#fff" stroke-opacity=".28" stroke-width="4" stroke-linecap="round"/>`,
    `${rect(-78, -62, 156, 98, c.wall, 8)}<path d="M-74 -30H74M-74 2H74" stroke="${INK}" stroke-opacity=".16" stroke-width="4"/><rect x="-76" y="-60" width="152" height="22" fill="${INK}" opacity=".2"/>`,
    `<path d="M-52 34V-8c0-26 40-26 40 0v42z" fill="${c.trim}" stroke="${INK}" stroke-width="4"/><circle cx="-20" cy="14" r="4" fill="#ffc628"/>${rect(12, -38, 48, 40, '#fff2b0',
      8)}<circle cx="36" cy="-18" r="17" fill="#fff" opacity=".55"/><path d="M36 -38v40M12 -18h48" stroke="${INK}" stroke-width="4"/>`,
    `<path d="M-98 -58L0 -140 98 -58z" fill="${c.roof}" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><path d="M0 -134L92 -60H20z" fill="${INK}" opacity=".16"/>` +
      `<path d="M-62 -76H62M-36 -98H36" stroke="${INK}" stroke-opacity=".25" stroke-width="4"/><path d="M-84 -64L-6 -129" stroke="#fff" stroke-opacity=".4" stroke-width="5" stroke-linecap="round"/>`,
    `<path d="M-126 -52q40 34 62 6 24 30 64 4 40 26 64 -4 22 28 62 -6" fill="none" stroke="${INK}" stroke-width="3"/>${bulbs.map((x, i) => { const y = [-28, -36, -30, -36, -30, -36, -28][i],
      f = ['#ffe27a', '#ff8f7a', '#9fe8ff', '#c9ff9a'][i % 4]; return `<circle cx="${x}" cy="${y}" r="16" fill="${f}" opacity=".35"/>` +
        `<circle cx="${x}" cy="${y}" r="8" fill="${f}" stroke="${INK}" stroke-width="3"/>`; }).join('')}`,
    SPECIAL[u],
  ];
}
function cabin(u, done) {
  const y = HEIGHT - FOOT - u * UNIT - STEP * 2.45, side = u % 2 === 0 ? 1 : -1, p = parts(u), started = done.some(Boolean);
  const branch = `<path d="M${-side * 176} 78Q${-side * 70} 40 ${side * 96} 66" fill="none" stroke="#6b4022" stroke-width="30" stroke-linecap="round"/>` +
    `<path d="M${-side * 170} 72Q${-side * 70} 34 ${side * 92} 60" fill="none" stroke="#a8703f" stroke-width="13" stroke-linecap="round"/>`;
  const plan = done.every(Boolean) ? '' : `<g opacity="${started ? 0.13 : 0.2}" style="filter:grayscale(1) brightness(1.5)">${p.join('')}</g>`;
  return `<g transform="translate(${CX + side * 182} ${y})">${branch}${plan}${p.map((s, i) => (done[i] ? `<g class="tpart" data-part="${u * 6 + i}">${s}</g>` : '')).join('')}</g>`;
}

// ---------- the tree and the sky around it ----------
const DEFS = `<defs>
  <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3f8fe6"/><stop offset=".45" stop-color="#7cc4fa"/><stop offset=".85" stop-color="#cdeeff"/>` +
    `<stop offset="1" stop-color="#fff1cf"/></linearGradient>
  <linearGradient id="bark" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8a5a30"/><stop offset=".28" stop-color="#c08a52"/><stop offset=".6" stop-color="#a06a3a"/>` +
    `<stop offset="1" stop-color="#5f3a1e"/></linearGradient>
  <radialGradient id="lf0" cx=".38" cy=".25" r=".9"><stop offset="0" stop-color="#a5e86a"/><stop offset=".55" stop-color="#55b848"/><stop offset="1" stop-color="#24803a"/></radialGradient>
  <radialGradient id="lf1" cx=".38" cy=".25" r=".9"><stop offset="0" stop-color="#c9f07a"/><stop offset=".55" stop-color="#78c94c"/><stop offset="1" stop-color="#37923c"/></radialGradient>
  <radialGradient id="lf2" cx=".38" cy=".25" r=".9"><stop offset="0" stop-color="#7fd86a"/><stop offset=".55" stop-color="#3aa04a"/><stop offset="1" stop-color="#1b6a38"/></radialGradient>
  <linearGradient id="hill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fdb58"/><stop offset="1" stop-color="#3f9a3c"/></linearGradient>
  <radialGradient id="paper" cx=".4" cy=".3" r=".8"><stop offset="0" stop-color="#fffdf5"/><stop offset="1" stop-color="#f1e3c0"/></radialGradient>
  <radialGradient id="gold" cx=".4" cy=".3" r=".8"><stop offset="0" stop-color="#fff8d8"/><stop offset="1" stop-color="#ffd766"/></radialGradient>
  <radialGradient id="hot" cx=".4" cy=".3" r=".8"><stop offset="0" stop-color="#ff9a6b"/><stop offset="1" stop-color="#f0402a"/></radialGradient>
  <radialGradient id="sun" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff7c9"/><stop offset=".35" stop-color="#ffe58a" stop-opacity=".8"/>` +
    `<stop offset="1" stop-color="#ffe58a" stop-opacity="0"/></radialGradient></defs>`;
// A bunch of leaves: five round puffs, darker below, with a few bright single leaves on top.
function bunch(x, y, r, k, rnd) {
  const puff = (dx, dy, s) => `<ellipse cx="${n1(dx * r)}" cy="${n1(dy * r)}" rx="${n1(s * r)}" ry="${n1(s * r * 0.8)}" fill="url(#lf${k})"/>`;
  const tips = Array.from({ length: 6 }, () => { const a = rnd() * 360, dx = (rnd() - 0.5) * r * 1.5, dy = -rnd() * r * 0.45;
    return `<path transform="translate(${n1(dx)} ${n1(dy)}) rotate(${n1(a)})" d="M-9 0Q0 -8 9 0 0 8 -9 0z" fill="#d6f78f" opacity=".75"/>`; }).join('');
  return `<g transform="translate(${n1(x)} ${n1(y)})"><ellipse cy="${n1(r * 0.42)}" rx="${n1(r * 0.95)}" ry="${n1(r * 0.36)}" fill="#1d5f33" opacity=".45"/>${puff(-0.55, 0.1, 0.52)}${puff(0.55, 0.12,
    0.54)}${puff(0, 0.2, 0.6)}${puff(-0.24, -0.24, 0.5)}${puff(0.28, -0.2, 0.48)}${tips}</g>`;
}
const cloud = (x, y, s, o) => `<g transform="translate(${n1(x)} ${n1(y)}) scale(${s})" opacity="${o}"><ellipse cx="0" cy="12" rx="78" ry="20" fill="#d6ebfb"/><g fill="#fff"><ellipse rx="72" ry="20"/>` +
  `<circle cx="-26" cy="-14" r="25"/><circle cx="14" cy="-24" r="34"/><circle cx="46" cy="-8" r="21"/></g></g>`;
function tree() {
  const rnd = seeded(77), H = HEIGHT;
  let o = `<rect width="${W}" height="${H}" fill="url(#sky)"/><circle cx="120" cy="150" r="230" fill="url(#sun)"/>`;
  for (let i = 0; i < 16; i++) o += cloud(40 + rnd() * (W - 80), 260 + i * ((H - 700) / 16), 0.6 + rnd() * 0.7, 0.55 + rnd() * 0.35);
  for (let i = 0; i < 9; i++) { const x = 60 + rnd() * 600, y = 500 + rnd() * (H - 1300);
    o += `<path d="M${n1(x)} ${n1(y)}q9 -12 18 0q9 -12 18 0" fill="none" stroke="#2f5f94" stroke-width="4" stroke-linecap="round" opacity=".6"/>`; }
  o += `<path d="M0 ${H - 250}Q180 ${H - 330} 360 ${H - 236}T${W} ${H - 270}V${H}H0z" fill="#a8dfa0" opacity=".75"/>` +
    `<path d="M0 ${H - 190}Q220 ${H - 250} 420 ${H - 180}T${W} ${H - 206}V${H}H0z" fill="#7fce74" opacity=".85"/>`;
  const back = [], front = [];
  for (let i = 0; i < 34; i++) { const s = i % 2 ? 1 : -1, y = 120 + i * ((H - 560) / 34) + rnd() * 40, x = CX + s * (232 + rnd() * 130), y0 = y + 46 + rnd() * 34;
    o += `<path d="M${CX + s * 38} ${n1(y0 + 26)}Q${n1(CX + s * 130)} ${n1(y0)} ${n1(x)} ${n1(y + 12)}" fill="none" stroke="#7a4a26" stroke-width="${n1(11 + rnd() * 6)}" stroke-linecap="round"/>`;
    (rnd() < 0.62 ? back : front).push(bunch(x, y, 78 + rnd() * 52, Math.floor(rnd() * 3), rnd)); }
  o += back.join('');
  const w0 = TRUNK_W, w1 = 30;
  o += `<path d="M${CX - w0 - 74} ${H - 60}Q${CX - w0 + 4} ${H - 120} ${CX - w0 + 8} ${H - 330}C${CX - 66} ${H - 1100} ${CX - 64} ${H * 0.4} ${CX - w1} 90H${CX + w1}C${CX + 64} ${H * 0.4} ${CX +
    66} ${H - 1100} ${CX + w0 - 8} ${H - 330}Q${CX + w0 - 4} ${H - 120} ${CX + w0 + 78} ${H - 60}z" fill="url(#bark)" stroke="#4b2d16" stroke-width="5"/>`;
  for (let i = 0; i < 70; i++) { const y = 170 + i * ((H - 420) / 70), half = w1 + (w0 - w1 - 24) * (y / H), x = CX + (rnd() * 2 - 1) * half;
    o += `<path d="M${n1(x)} ${n1(y)}q${n1((rnd() - 0.5) * 16)} 30 ${n1((rnd() - 0.5) * 8)} ${n1(40 +
      rnd() * 36)}" stroke="${rnd() < 0.5 ? '#6b4022' : '#d3a068'}" stroke-opacity=".6" stroke-width="${n1(4 + rnd() * 3)}" stroke-linecap="round" fill="none"/>`; }
  for (const k of [0.18, 0.43, 0.7]) o += `<g transform="translate(${CX + (k > 0.4 ? -16 : 14)} ${n1(H * k)})"><ellipse rx="19" ry="25" fill="#3c2410"/>` +
    `<ellipse rx="26" ry="32" fill="none" stroke="#7a4a26" stroke-width="6"/><circle cx="-6" cy="-4" r="5" fill="#ffe27a"/><circle cx="7" cy="-4" r="5" fill="#ffe27a"/></g>`; // somebody lives in there
  for (let i = 0; i < 9; i++) o += bunch(CX - 250 + i * 62, 96 + (i % 3) * 30, 92, (i + 1) % 3, rnd);
  o += front.join('');
  o += `<path d="M0 ${H - 92}Q${CX} ${H - 158} ${W} ${H - 92}V${H}H0z" fill="url(#hill)"/>`;
  for (let i = 0; i < 40; i++) { const x = rnd() * W, y = H - 100 + rnd() * 80;
    o += `<path d="M${n1(x)} ${n1(y)}q-3 -13 -8 -17M${n1(x)} ${n1(y)}q1 -14 4 -20" stroke="#2f8236" stroke-width="3.500" stroke-linecap="round" fill="none"/>`; }
  for (const [x, f] of [[70, '#ff8fb8'], [150, '#ffd23f'], [560, '#ffffff'], [650, '#ff8fb8'], [604, '#ffd23f']]) o += `<g transform="translate(${x} ${H - 72 - (x % 3) * 9})">${[0, 72, 144, 216,
    288].map((a) => `<ellipse transform="rotate(${a}) translate(0 -8)" rx="5" ry="8" fill="${f}"/>`).join('')}<circle r="5" fill="#ff9f1c"/></g>`;
  return o;
}
// Wooden steps with a rope on each side. The part he has climbed is gold.
const steps = (d, on) => `<path d="${d}" fill="none" stroke="${INK}" stroke-opacity=".28" stroke-width="34" stroke-linecap="round" transform="translate(0 7)"/>` +
  `<path d="${d}" fill="none" stroke="${on ? '#b87400' : '#6b4022'}" stroke-width="30" stroke-linecap="round"/>` +
    `<path d="${d}" fill="none" stroke="${on ? '#ffd766' : '#d9a868'}" stroke-width="22" stroke-dasharray="11 7"/>`;

// ---------- one week ----------
function sign(w, r) { // its name on a paper label, in one or two lines
  const long = w.title.length > 19, half = Math.ceil(w.title.length / 2);
  const lines = long ? w.title.split(' ').reduce((a, q) => (a[0].length + q.length < half + 4 && !a[1] ? [`${a[0]} ${q}`.trim(), ''] : [a[0], `${a[1]} ${q}`.trim()]), ['', '']) : [w.title];
  const wide = Math.max(...lines.map((l) => l.length)) * 10.4 + 24, h = lines.length * 21 + 7;
  return `<g transform="translate(0 ${r + 2})"><rect x="${-wide / 2}" y="4" width="${wide}" height="${h}" rx="11" fill="${INK}" opacity=".22"/>` +
    `<rect x="${-wide / 2}" width="${wide}" height="${h}" rx="11" fill="#fffaf0"/>${lines.map((l, k) => `<text y="${20 + k * 21}" text-anchor="middle" font-size="19" fill="${INK}">${esc(l)}</text>`).join('')}</g>`;
}
const CHECK = '<circle r="15" fill="#2cc36b" stroke="#fff" stroke-width="3"/><path d="M-7 0l5 5 9-10" stroke="#fff" stroke-width="4.500" fill="none" stroke-linecap="round" stroke-linejoin="round"/>';
// An idea that is still growing: a little plant.
export const SPROUT = `<g stroke="${INK}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"><path d="M0 14C0 4 1 0 0 -6" fill="none" stroke="#3f8f2f" stroke-width="5"/>` +
  '<path d="M0 -4C-4 -18 -18 -20 -23 -18c1 11 11 17 23 14z" fill="#8be04a"/><path d="M0 -6C2 -22 15 -27 22 -25c1 12 -8 21 -22 19z" fill="#5fcf52"/><path d="M-17 14c4-6 30-6 34 0 1 6-3 9-8 9h-18c-5 0-9-3-8-9z" fill="#b9793f"/></g>';
function node(w, i, s) {
  const p = spot(i), boss = i % 6 === 5, r = boss ? 48 : 40, done = s === 'done', now = s === 'now';
  const face = done ? `<g transform="translate(0 -1)">${thing(BADGES[i], boss ? 60 : 50)}</g><g transform="translate(${r - 9} ${-r +
    9})">${CHECK}</g>` : s === 'grow' ? SPROUT : `<text y="13" text-anchor="middle" font-size="${boss ? 42 : 37}" fill="${now ? '#fff' : '#9a855a'}">${i + 1}</text>`;
  const crown = boss && !done ? `<path d="M-20 ${-r - 2}l4-17 10 10 6-15 6 15 10-10 4 17z" fill="#ffc628" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>` : '';
  const guide = now ? `<g class="here" transform="translate(${p.x < CX ? r + 4 : -r - 82} -52)"><svg width="84" height="90" viewBox="0 0 160 172">${blip()}</svg></g>` : '';
  return `<g class="tnode ${s}" data-w="${w.id}" role="button" tabindex="0" aria-label="${esc(t('map.week', 'Week {n}, {title}', { n: i + 1, title: w.title }))}" transform="translate(${p.x} ${p.y})"><circle r="${r +
    16}" fill="transparent"/>${now ? `<circle class="halo" r="${r + 9}" fill="#fff1a8" opacity=".75"/>` : ''}<circle cy="7" r="${r}" fill="${INK}" opacity=".35"/>` +
      `<circle r="${r}" fill="url(#${done ? 'gold' : now ? 'hot' : 'paper'})" stroke="${done ? '#e0a020' : now ? '#fff' : '#b99c66'}" stroke-width="7"/>` +
        `<ellipse cx="${-r * 0.25}" cy="${-r * 0.5}" rx="${r * 0.42}" ry="${r * 0.18}" fill="#fff" opacity=".6"/>${crown}${face}${sign(w, r)}${guide}</g>`;
}
// The Monster Puzzle of a week, on the outer side of its step.
const PIECE = 'M-20 -20H-8c-6 -14 14 -14 8 0H20V-8c14 -6 14 14 0 8V20H8c6 14 -14 14 -8 0H-20V8c-14 6 -14 -14 0 -8z';
function puzzle(w, i, how) {
  const p = spot(i), x = p.x + (p.x < CX ? -92 : 92);
  return `<g class="tpuz ${how}" data-w="${w.id}" role="button" tabindex="0" aria-label="${esc(t('map.monsterPuzzle', 'Monster Puzzle, {title}', { title: w.title }))}" transform="translate(${x} ${p.y})"><circle r="38" fill="transparent"/>${piece(how)}</g>`;
}
export const piece = (how) => `<g transform="rotate(-9) scale(1.15)"><path d="${PIECE}" fill="${INK}" opacity=".25" transform="translate(0 5)"/>` +
  `<path d="${PIECE}" fill="${how === 'done' ? '#ffc628' : '#a06bff'}" stroke="${INK}" stroke-width="3.500" stroke-linejoin="round"/><circle cx="-7" cy="-4" r="4.500" fill="#fff"/>` +
    `<circle cx="8" cy="-4" r="4.500" fill="#fff"/><circle cx="-6" cy="-4" r="2.200" fill="${INK}"/><circle cx="9" cy="-4" r="2.200" fill="${INK}"/>` +
      `<path d="M-7 7q7 7 14 0" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/></g>`;
export function treeSvg(list, o) {
  const st = list.map((w) => o.state(w.id)), done = st.map((s) => s === 'done'), far = Math.max(st.indexOf('now'), done.lastIndexOf(true), st.lastIndexOf('grow'), 0);
  return `<svg viewBox="0 0 ${W} ${HEIGHT}" class="tree" font-family="'Lilita One', sans-serif">${DEFS}${tree()}${[0, 1, 2, 3, 4, 5].map((u) => cabin(u, done.slice(u * 6, u * 6 +
    6))).join('')}${far < 35 ? steps(path(far, 35), false) : ''}${steps(path(0, far), true)}${list.map((w, i) => node(w, i, st[i])).join('')}${o.puzzle ? list.map((w,
      i) => { const how = o.puzzle(w.id); return how ? puzzle(w, i, how) : ''; }).join('') : ''}</svg>`;
}
export const badge = (i, s = 90) => `<svg viewBox="-50 -50 100 100" width="${s}" height="${s}" aria-hidden="true"><circle r="45" fill="#fff6d6" stroke="#ffc628" stroke-width="8"/><g>${thing(BADGES[i], 56)}</g></svg>`;
// The treehouse with the part he just won.
export const partSvg = (i, s = 220) => `<svg viewBox="-150 -200 300 320" width="${s}" height="${s}" aria-hidden="true">${parts(Math.floor(i / 6)).slice(0, (i % 6) + 1).join('')}</svg>`;
const PART_NAMES = ['a floor', 'walls', 'a door and a window', 'a roof', 'party lights'], SPECIALS = ['a slide', 'a telescope', 'a swing', 'a bell', 'a rocket', 'a golden crown'];
export const partName = (i) => (i % 6 === 5 ? SPECIALS[Math.floor(i / 6)] : PART_NAMES[i % 6]);
