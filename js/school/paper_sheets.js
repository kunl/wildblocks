// paper_sheets.js: single sheets to print any time: facts, charts, frames, lines, a real ruler, strips, a clock and play money.
//   sheetPages('ruler', { g: 2 })  -> [section, ...]      SHEETS -> [{ id, name, from, to }] which grades they are for
import { t } from '../i18n.js';
import { drawing, face, line, squares, clockFace } from './paper_art.js';
const ps = (slug, en) => t(`paper.sheet.${slug}`, en);
import { factOf, quickFacts } from './paper_pages.js';
import { rng, hashSeed } from './rand.js';

export const SHEETS = [
  { id: 'facts', name: ps('name.facts', 'Fact practice'), from: 0, to: 5 },
  { id: 'hundred', name: ps('name.hundred', 'Hundred chart'), from: 0, to: 5 },
  { id: 'frames', name: ps('name.frames', 'Ten frames'), from: 0, to: 2 },
  { id: 'lines', name: ps('name.lines', 'Number lines'), from: 0, to: 5 },
  { id: 'ruler', name: ps('name.ruler', 'Real ruler'), from: 0, to: 5 },
  { id: 'strips', name: ps('name.strips', 'Fraction strips'), from: 2, to: 5 },
  { id: 'clock', name: ps('name.clock', 'Paper clock'), from: 0, to: 3 },
  { id: 'money', name: ps('name.money', 'Play money'), from: 0, to: 4 },
  { id: 'blocks', name: ps('name.blocks', 'Tens and ones'), from: 0, to: 4 },
  { id: 'times', name: ps('name.times', 'Times table'), from: 3, to: 5 },
  { id: 'angles', name: ps('name.angles', 'Protractor'), from: 4, to: 5 },
  { id: 'grid', name: ps('name.grid', 'Square paper'), from: 0, to: 5 },
  { id: 'write', name: ps('name.write', 'Writing lines'), from: 0, to: 2 },
];
const T = 'font-family="var(--big)" text-anchor="middle" fill="#111"',
  node = (h) => {
    const t = document.createElement('template');
    t.innerHTML = h.trim();
    return t.content.firstChild;
  };
const page = (g, title, note, body, who = 'blip', small = '') =>
  node(
    `<section class="pp sh g${g}"><header>${face(who, 0.62)}<div class="ph"><b>${title}</b><span>${note}</span></div><div
      class="who"><span>${ps('name', 'Name')}<u></u></span></div></header><main>${body}</main>${small ? `<footer><div class="joke"><span>${small}</span></div></footer>` : ''}</section>`,
  );
const span = (n, f) => Array.from({ length: n }, (_, i) => f(i));
const L = (x1, y1, x2, y2, w = 2, more = '') =>
  `<path d="M${x1} ${y1}L${x2} ${y2}" stroke="#111" stroke-width="${w}" fill="none" stroke-linecap="round" ${more}/>`;
const CUT = () => ps('cut', 'Cut along the thick lines. A grown-up can help with the scissors.');

// ---------- facts: the slow ones come back three times, with easy ones in between ----------
export function factList(o, n) {
  const r = rng(hashSeed(`facts/${o.g}/${o.seed || 1}`)),
    slow = (o.facts || []).map(factOf).filter(Boolean).slice(0, 12),
    out = [],
    easy = quickFacts(o.gen, o.g, r, n, new Set(slow.map((f) => f.ask)));
  while (easy.length && easy.length < n) easy.push(...quickFacts(o.gen, o.g, r, n - easy.length)); // few facts in the week: they come again
  const again = slow
    .flatMap((f, i) => [0, 1, 2].map((k) => [k * Math.max(9, slow.length + 4) + i, f]))
    .sort((a, b) => a[0] - b[0])
    .map((x) => x[1]);
  while (out.length < n && (again.length || easy.length)) {
    if (again.length && out.length % 2 === 0) out.push(again.shift());
    else if (easy.length) out.push(easy.shift());
    else out.push(again.shift());
  }
  return out;
}
function facts(o) {
  const n = [24, 30, 48, 52, 52, 52][o.g],
    l = factList(o, n);
  return [
    page(
      o.g,
      ps('facts.title', 'Fact practice'),
      (o.facts || []).length ? ps('facts.noteSlow', 'Made from the facts that still take a while.') : ps('facts.noteOften', 'Little and often. Three minutes a day is plenty.'),
      `<div class="many">${l.map((f, i) => `<span><i>${i + 1}</i>${line(f.ask)}</span>`).join('')}</div>`,
      'prof',
      ps('facts.footer', 'I got ______ right today. Yesterday it was ______. Only race against yourself!'),
    ),
    page(
      o.g,
      ps('facts.answersTitle', 'Fact practice, answers'),
      ps('facts.answersNote', 'For the grown-up.'),
      `<div class="many">${l.map((f, i) => `<span><i>${i + 1}</i>${line(f.ask.replace('?', String(f.ans)))}</span>`).join('')}</div>`,
      'prof',
    ),
  ];
}

// ---------- charts, frames, lines ----------
function chart(from, holes) {
  const u = 70;
  return drawing(
    span(100, (i) => {
      const x = (i % 10) * u,
        y = Math.floor(i / 10) * u,
        v = from + i;
      return `<rect x="${x + 1}" y="${y + 1}" width="${u}" height="${u}" fill="${v % 10 === 0 ? '#eee' : '#fff'}" stroke="#111" stroke-width="2"/>${
        holes && !holes(v)
          ? ''
          : `<text x="${x + u / 2}"
        y="${y + 46}" font-size="30" ${T}>${v}</text>`
      }`;
    }).join(''),
    u * 10 + 2,
    u * 10 + 2,
    7.3,
  );
}
const hundred = (o) => [
  page(
    o.g,
    ps('hundred.title', 'Hundred chart'),
    ps('hundred.note', 'One box right is 1 more. One box down is 10 more.'),
    chart(1) + `<p class="note">${ps('hundred.try', 'Try this: color every number you say when you count by 5s. What do you see?')}</p>`,
    'prof',
  ),
  page(
    o.g,
    ps('hundred.holesTitle', 'Hundred chart with holes'),
    ps('hundred.holesNote', 'Somebody was hungry. Write the missing numbers.'),
    chart(1, (v) => (v * 7 + (v >> 2)) % 5 < 2 || v === 1 || v === 100),
    'blip',
  ),
  ...(o.g
    ? [
        page(
          o.g,
          ps('hundred.emptyTitle', 'Empty chart'),
          ps('hundred.emptyNote', 'Start at any number you like. Then fill it in.'),
          chart(1, () => false),
          'blip',
        ),
      ]
    : []),
];
const frame = (u = 60) =>
  `<rect x="2" y="2" width="${u * 5}" height="${u * 2}" rx="8" fill="#fff" stroke="#111"
    stroke-width="4"/>${span(4, (i) => L(2 + (i + 1) * u, 2, 2 + (i + 1) * u, 2 + u * 2, 2)).join('')}${L(2, 2 + u, 2 + u * 5, 2 + u, 2)}`;
const frames = (o) => [
  page(
    o.g,
    ps('frames.title', 'Ten frames'),
    ps('frames.note', 'Use beans, coins or dots. Fill the top row first.'),
    `<div style="display:grid;grid-template-columns:1fr 1fr;gap:0.32in 0.4in">${span(8, () => drawing(frame(), 304, 124, 3.45)).join('')}</div>`,
    'blip',
    ps('frames.game', 'Game: roll two dice. Put that many beans in. How many more to make ten?'),
  ),
];
function numberLine(from, to, step, label, frac) {
  const n = Math.round((to - from) / step),
    W = 1000,
    x = (i) => 30 + (i * 940) / n;
  return drawing(
    `${L(8, 40, 992, 40, 4)}<path d="M8 40l16-10v20zM992 40l-16-10v20z" fill="#111"/>${span(n + 1, (i) => {
      const big = i % label === 0,
        v = from + i * step,
        whole = frac && i % frac === 0;
      return (
        L(x(i), big ? 24 : 31, x(i), big ? 56 : 49, big ? 4 : 2.5) +
        (!big
          ? ''
          : frac && !whole
            ? `<text x="${x(i)}" y="82" font-size="20" ${T}>${i}</text>${L(x(i) - 12, 88, x(i) + 12, 88, 2)}<text x="${x(i)}" y="108" font-size="20" ${T}>${frac}</text>`
            : `<text x="${x(i)}" y="88" font-size="${n > 30 ? 24 : 28}" ${T}>${label < 0 ? '' : Math.round(v * 100) / 100}</text>`)
      );
    }).join('')}`,
    W,
    frac ? 114 : 96,
    7.35,
  );
}
const blankLine = (n) =>
  drawing(
    `${L(8, 30, 992, 30, 4)}<path d="M8 30l16-10v20zM992 30l-16-10v20z" fill="#111"/>${span(n + 1, (i) => L(30 + (i * 940) / n, 16, 30 + (i * 940) / n, 44, 3)).join('')}`,
    1000,
    76,
    7.35,
  );
const lines = (o) => {
  const l = [
      [0, 10, 1, 1],
      [0, 20, 1, 1],
      ...(o.g > 0
        ? [
            [0, 100, 1, 10],
            [0, 100, 10, 1],
          ]
        : [
            [0, 10, 1, 1],
            [0, 20, 1, 5],
          ]),
      ...(o.g > 1 ? [[0, 1000, 100, 1]] : []),
    ].map((a) => numberLine(...a)),
    f = o.g > 2 ? [2, 3, 4, 6, 8].map((d) => numberLine(0, 2, 1 / d, 1, d)) : [];
  return [
    page(
      o.g,
      ps('lines.title', 'Number lines'),
      ps('lines.note', 'Draw hops, mark numbers, or fill in the empty ones.'),
      `<div style="flex:1;display:flex;flex-direction:column;justify-content:space-between">${[...l, blankLine(10), blankLine(10), blankLine(20), ...(o.g < 2 ? [blankLine(20)] : [])].join('')}</div>`,
      'blip',
    ),
    ...(f.length
      ? [
          page(
            o.g,
            ps('lines.fracTitle', 'Fraction lines'),
            ps('lines.fracNote', 'Every line goes from 0 to 2. Only the size of the pieces changes.'),
            `<div style="flex:1;display:flex;flex-direction:column;justify-content:space-between">${[...f, blankLine(12), blankLine(10)].join('')}</div>`,
            'prof',
          ),
        ]
      : []),
  ];
};

// ---------- things with a real size ----------
const inchRuler = (n) =>
  `<svg width="${n + 0.3}in" height="1.1in" viewBox="-150 0 ${(n + 0.3) * 1000} 1100"><rect x="-140" y="20" width="${n * 1000 + 280}" height="1040" rx="60" fill="#fff" stroke="#111"
    stroke-width="24"/>${span(
      n * 8 + 1,
      (i) => `<path d="M${i * 125} 20V${i % 8 === 0 ? 560 : i % 4 === 0 ? 420 : i % 2 === 0 ? 310 : 210}" stroke="#111"
      stroke-width="${i % 8 === 0 ? 20 : 12}"/>`,
    ).join('')}${span(n + 1, (i) => `<text x="${i * 1000 + (i === n ? -110 : i ? 0 : 60)}" y="830" font-size="260" ${T}>${i}</text>`).join('')}<text
        x="${n * 500}" y="980" font-size="130" ${T}>${ps('inches', 'inches')}</text></svg>`;
const cmRuler = (n) =>
  `<svg width="${n * 10 + 8}mm" height="28mm" viewBox="-40 0 ${n * 100 + 80} 280"><rect x="-36" y="5" width="${n * 100 + 72}" height="264" rx="16" fill="#fff" stroke="#111"
    stroke-width="6"/>${span(
      n * 10 + 1,
      (i) => `<path d="M${i * 10} 5V${i % 10 === 0 ? 120 : i % 5 === 0 ? 90 : 60}" stroke="#111"
      stroke-width="${i % 10 === 0 ? 4 : 2}"/>`,
    ).join('')}${span(n + 1, (i) => `<text x="${i * 100 + (i === n ? -26 : i ? 0 : 16)}" y="190" font-size="58" ${T}>${i}</text>`).join('')}<text
        x="${n * 50}" y="238" font-size="34" ${T}>${ps('centimeters', 'centimeters')}</text></svg>`;
const ruler = (o) => [
  page(
    o.g,
    ps('ruler.title', 'A real ruler'),
    ps('ruler.note', 'Print this page at 100%, not "fit to page". Then it is exactly right.'),
    `<div><p class="note"><b>${ps('ruler.check', 'Check it first: this line must be just as long as a bank card. If it is not, print again at 100%.')}</b></p><svg width="3.37in" height="0.3in" viewBox="0 0 3370 300"><path
      d="M8 150H3362M8 20V280M3362 20V280" stroke="#111" stroke-width="16"/></svg></div>
  ${inchRuler(6)}${inchRuler(6)}${cmRuler(15)}${cmRuler(15)}<p class="note">${CUT()} ${ps('ruler.glue', 'Glue it on a strip of cardboard and it lasts all year. Start measuring at the 0, not at the edge.')}</p>
  <p class="note"><b>${ps('ruler.hunt', 'Monster hunt. Find something that is about: 1 inch __________ 6 inches __________ 1 centimeter __________ 10 centimeters __________')}</b></p>`,
    'prof',
  ),
];
function strips(o) {
  const W = 700,
    h = 62,
    rows = [1, 2, 3, 4, 5, 6, 8, 10, 12];
  const row = (d, y) =>
    span(d, (i) => {
      const w = W / d,
        x = i * w + 3,
        m = x + w / 2;
      return `<rect x="${x}" y="${y + 3}" width="${w}" height="${h}" fill="#fff" stroke="#111" stroke-width="4"/>${
        d === 1
          ? `<text x="${m}" y="${y + 44}" font-size="28" ${T}>${ps('whole', '1 whole')}</text>`
          : `<text
        x="${m}" y="${y + 28}" font-size="${d > 9 ? 19 : 23}" ${T}>1</text><path d="M${m - 12} ${y + 34}h24" stroke="#111" stroke-width="2.500"/><text x="${m}" y="${y + 55}"
          font-size="${d > 9 ? 19 : 23}" ${T}>${d}</text>`
      }`;
    }).join('');
  return [
    page(
      o.g,
      ps('strips.title', 'Fraction strips'),
      ps('strips.note', 'Color every row in its own color, then cut the strips.'),
      drawing(rows.map((d, i) => row(d, i * (h + 12))).join(''), W + 6, rows.length * (h + 12) + 4, 7.3) +
        `<p class="note">${ps('strips.try', 'Try this: how many 1/8 strips are as long as one 1/2 strip? Which strips can make a whole together?')}</p>`.replace(
          /1\/(\d)/g,
          (_, d) => `<span class="fr"><i>1</i><i>${d}</i></span>`,
        ),
      'prof',
      CUT(),
    ),
  ];
}
const clock = (o) => [
  page(
    o.g,
    ps('clock.title', 'A paper clock'),
    ps('clock.note', 'Cut out the clock and the two hands. Push a paper fastener through the dots.'),
    `<div style="display:flex;flex-direction:column;align-items:center;gap:0.2in">${drawing(
      `<circle cx="100" cy="100" r="99" fill="#fff" stroke="#111" stroke-width="1.500"/>` +
        clockFace() +
        span(12, (i) => {
          const a = ((i + 1) * Math.PI) / 6;
          return `<text x="${(100 + 57 * Math.sin(a)).toFixed(1)}" y="${(102.5 - 57 * Math.cos(a)).toFixed(1)}" font-size="7.500" ${T}>${String(((i + 1) * 5) % 60).padStart(2, '0')}</text>`;
        }).join(''),
      200,
      200,
      6,
    )}
  ${drawing(
    `<path d="M20 40H200L236 60 200 80H20A20 20 0 0 1 20 40z" fill="#fff" stroke="#111" stroke-width="4"/><circle cx="24" cy="60" r="5" fill="#111"/><text x="112" y="68"
    font-size="22" ${T}>${ps('clock.hourHand', 'hour (short)')}</text><path d="M300 44H600L640 60 600 76H300A16 16 0 0 1 300 44z" fill="#fff" stroke="#111" stroke-width="4"/><circle cx="304" cy="60" r="5" fill="#111"/><text
      x="452" y="68" font-size="22" ${T}>${ps('clock.minHand', 'minutes (long)')}</text>`,
    660,
    120,
    7.2,
  )}</div>`,
    'blip',
    ps('clock.footer', 'The small numbers inside are the minutes. The short hand moves a little, too, when the long one goes around!'),
  ),
];
const COINS = [
  ['1¢', 'penny', 0.75, 10],
  ['5¢', 'nickel', 0.835, 6],
  ['10¢', 'dime', 0.705, 10],
  ['25¢', 'quarter', 0.955, 8],
];
const coin = ([t, name, size]) =>
  `<svg width="${size}in" height="${size}in" viewBox="0 0 100 100"><circle cx="50" cy="50" r="48" fill="#fff" stroke="#111" stroke-width="3"/><circle cx="50" cy="50" r="42" fill="none" stroke="#999"
    stroke-width="1.500"/><text x="50" y="57" font-size="30" ${T}>${t}</text><text x="50" y="76" font-size="13" ${T}>${name}</text></svg>`;
const bill = (n) =>
  `<svg width="3.5in" height="1.5in" viewBox="0 0 350 150"><rect x="3" y="3" width="344" height="144" rx="6" fill="#fff" stroke="#111" stroke-width="3"/><rect x="12" y="12" width="326" height="126"
    rx="4" fill="none" stroke="#999" stroke-width="1.500"/><ellipse cx="175" cy="78" rx="48" ry="54" fill="#fff" stroke="#111" stroke-width="2"/><svg x="133" y="34" width="84"
      height="84" viewBox="0 0 120 116">${face(n % 2 ? 'prof' : 'blip').replace(/^<svg[^>]*>|<\/svg>$/g, '')}</svg>${[
        [40, 44],
        [310, 44],
        [40, 128],
        [310, 128],
      ]
        .map(([x, y]) => `<text x="${x}" y="${y}" font-size="32" ${T}>$${n}</text>`)
        .join('')}<text x="75" y="86" font-size="13" ${T}>MONSTER</text><text x="276" y="86" font-size="13" ${T}>${ps('money.playLabel', 'PLAY MONEY')}</text></svg>`;
const money = (o) => [
  page(
    o.g,
    ps('money.coinsTitle', 'Play money: coins'),
    ps('money.coinsNote', 'As big as real coins, when you print at 100%.'),
    COINS.map((c) => `<div style="display:flex;flex-wrap:wrap;gap:0.14in">${span(c[3], () => coin(c)).join('')}</div>`).join('') +
      `<p class="note">${ps('money.coinsColor', 'Color the pennies orange-brown and all the others grey. The dime is the smallest, but it is worth more than a nickel!')}</p><p
        class="note"><b>${ps('money.coinsShop', 'Open a shop. Put price tags on five toys. Take turns: one buys, one gives change.')}</b></p>`,
    'blip',
    CUT(),
  ),
  page(
    o.g,
    ps('money.billsTitle', 'Play money: bills'),
    ps('money.billsNote', 'Only for the monster shop. Real shops will just burp at it.'),
    `<div style="display:grid;grid-template-columns:1fr 1fr;gap:0.14in">${[1, 1, 1, 1, 1, 5, 5, 10, 10, 20].map(bill).join('')}</div>`,
    'prof',
    CUT(),
  ),
];
function blocks(o) {
  const u = 24,
    one = (x, y) => `<rect x="${x}" y="${y}" width="${u}" height="${u}" fill="#fff" stroke="#111" stroke-width="2.500"/>`,
    grid = (w, h) =>
      drawing(
        span(
          w * h,
          (i) =>
            `<rect x="${(i % w) * u + 2}" y="${Math.floor(i / w) * u + 2}" width="${u}" height="${u}" fill="#fff" stroke="#888" stroke-width="1"/>`,
        ).join('') + `<rect x="2" y="2" width="${w * u}" height="${h * u}" fill="none" stroke="#111" stroke-width="4"/>`,
        w * u + 4,
        h * u + 4,
        (w * u + 4) / 96,
      );
  return [
    page(
      o.g,
      ps('blocks.title', 'Tens and ones to cut out'),
      ps('blocks.note', 'A stick is ten. A dot-sized square is one. The big flat is a hundred.'),
      `<div style="display:flex;gap:0.3in;align-items:flex-start;flex-wrap:wrap">${grid(10, 10)}${grid(10, 10)}<div style="display:grid;gap:0.1in">${span(9, () => grid(10, 1)).join('')}</div><div
        style="display:grid;gap:0.1in">${span(9, () => grid(10, 1)).join('')}</div>${drawing(span(20, (i) => one((i % 10) * 34 + 3, Math.floor(i / 10) * 34 + 3)).join(''), 344, 66, 3.58)}</div>`,
      'blip',
      `${CUT()} ${ps('blocks.footer', 'Ten ones make a stick, ten sticks make a flat. Always the same amount, just packed better.')}`,
    ),
  ];
}
function times(o) {
  const u = 54,
    t = (full) =>
      drawing(
        span(169, (i) => {
          const r = Math.floor(i / 13),
            c = i % 13,
            v = r && c ? r * c : r + c || '×',
            head = !r || !c;
          return `<rect x="${c * u + 2}" y="${r * u + 2}" width="${u}" height="${u}" fill="${head ? '#ddd' : r === c ? '#eee' : '#fff'}" stroke="#111" stroke-width="1.500"/>${
            head || full
              ? `<text
            x="${c * u + 2 + u / 2}" y="${r * u + 37}" font-size="24" ${T}>${v}</text>`
              : ''
          }`;
        }).join(''),
        13 * u + 4,
        13 * u + 4,
        7.3,
      );
  return [
    page(o.g, ps('times.title', 'Times table'), ps('times.note', 'Every fact is there two times. 6 × 8 is the same box as 8 × 6, on the other side of the grey line.'), t(true), 'prof'),
    page(o.g, ps('times.emptyTitle', 'Empty times table'), ps('times.emptyNote', 'Fill in the ones you know first. Which ones are left?'), t(false), 'blip'),
  ];
}
function angles(o) {
  const C = [350, 345],
    P = (a, r) => [(C[0] - r * Math.cos((a * Math.PI) / 180)).toFixed(1), (C[1] - r * Math.sin((a * Math.PI) / 180)).toFixed(1)];
  const one = `<path d="M10 345A340 340 0 0 1 690 345V372H10z" fill="#fff" stroke="#111" stroke-width="4"/><path d="M10 345H690" stroke="#111" stroke-width="2.500"/><path d="M350 330V360"
    stroke="#111" stroke-width="2.500"/><circle cx="350" cy="345" r="5" fill="none" stroke="#111" stroke-width="2.500"/>${span(181, (a) => {
      const [x, y] = P(a, 338),
        [u, v] = P(a, a % 10 === 0 ? 312 : a % 5 === 0 ? 320 : 327);
      return `<path d="M${x} ${y}L${u} ${v}" stroke="#111" stroke-width="${a % 10 === 0 ? 2.5 : 1.2}"/>`;
    }).join('')}${span(19, (i) => {
      const a = i * 10,
        [x, y] = P(a, 292),
        [u, v] = P(a, 256);
      return `<text x="${x}" y="${+y + (a % 180 ? 6 : -6)}" font-size="17" ${T}>${a}</text><text x="${u}" y="${+v + (a % 180 ? 6 : -6)}" font-size="17" text-anchor="middle" fill="#666">${180 - a}</text>`;
    }).join('')}`;
  return [
    page(
      o.g,
      ps('angles.title', 'A paper protractor'),
      ps('angles.note', 'Put the little circle on the corner. Put the line along one side. Read where the other side goes.'),
      drawing(one, 700, 380, 6.9) +
        drawing(one, 700, 380, 6.9) +
        `<p class="note">${ps('angles.footer', 'Two rows of numbers? Start with the row that has its 0 on your line. Then ask: is it smaller or bigger than a square corner?')}</p>`,
      'prof',
      CUT(),
    ),
  ];
}
const grid = (o) => [
  page(o.g, ps('grid.title', 'Square paper'), ps('grid.note', 'For rows, areas, graphs and secret maps.'), squares(o.g < 2 ? 15 : 29, o.g < 2 ? 18 : 35, 7.3), 'blip'),
];
const write = (o) => [
  page(
    o.g,
    ps('write.title', 'Writing lines'),
    ps('write.note', 'For big proud numbers.'),
    `<div style="flex:1;display:flex;flex-direction:column;justify-content:space-between">${span(
      o.g ? 13 : 10,
      () => `<i class="wline"
      style="height:${o.g ? 0.48 : 0.62}in;border-top:1.2pt solid #777"></i>`,
    ).join('')}</div>`,
    'blip',
  ),
];

const MAKE = { facts, hundred, frames, lines, ruler, strips, clock, money, blocks, times, angles, grid, write };
export const sheetPages = (id, o) => MAKE[id]({ g: 2, ...o });
