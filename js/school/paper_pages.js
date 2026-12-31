// paper_pages.js: one week on paper. Four pages of about 15 minutes, from 2nd grade on a fifth one with long written work, and an answer page.
//   const pages = await weekPages('2-13', { host, S, name, seed })   -> [{ id: 'd1', title, el }, ..., { id: 'd5' }, { id: 'key' }]
// host must be in the document: a page is filled until it is full, so somebody has to measure it.
import { t, tr, isZh } from '../i18n.js';
import { fresh, lesson } from './days.js';
import { load, week as planWeek, weeks, GRADE_NAMES } from './plan.js';
import { reviewList } from './state.js';
import { rng, hashSeed } from './rand.js';
import { OOPS } from './gen/whys.js';
import { puzzleFor, puzzleName, make } from './puzzles.js';
import { paperItem, text } from './paper_items.js';
import { picture, fitPictures, face, traceRow, writingLine, line, esc, BLANK } from './paper_art.js';
import { jokeAt, tipAt, named, openQuestion } from './paper_words.js';
import { practiceGens, workCard, practiceTip } from './paper_practice.js';

const DAY_EN = { 1: 'New Idea', 2: 'Draw It', 3: 'Story Day', 4: 'Mix and Puzzle', 5: 'Pencil Power' };
const dayTitle = (i) => t(`paper.dayTitle${i}`, DAY_EN[i] || '');
const COUNT = [[0], [0, 4, 4, 3, 2], [0, 5, 4, 3, 3], [0, 8, 6, 4, 4], [0, 8, 6, 4, 4], [0, 8, 6, 4, 4], [0, 8, 6, 4, 4]]; // [grade + 1][day]: most problems on a page
const FACTS = [9, 12, 20, 20, 20, 20];
// Numbers to trace, week by week, in kindergarten and in 1st grade: they belong to what the week is about.
const TRACE = [
  [
    [1],
    [2, 3],
    [4, 5],
    [0],
    [3],
    [5],
    [6, 7],
    [8, 9],
    [10],
    [2],
    [4],
    [8],
    [5],
    [7],
    [6],
    [9],
    [3],
    [4],
    [21],
    [7],
    [8],
    [10],
    [9],
    [6],
    [10],
    [5],
    [40],
    [14],
    [17],
    [25],
    [12],
    [6],
    [8],
    [100],
    [5],
    [20],
  ],
  [20, 10, 9, 12, 8, 6, 7, 5, 11, 16, 4, 3, 13, 19, 14, 15, 13, 12, 18, 17, 120, 47, 36, 30, 58, 64, 70, 24, 75, 15, 82, 29, 56, 93, 18, 100].map(
    (n) => [n],
  ),
];
const node = (html) => {
  const t = document.createElement('template');
  t.innerHTML = html.trim();
  return t.content.firstChild;
};

export async function weekPages(id, o) {
  const w = planWeek(id);
  await Promise.all([load(w.grade), w.grade > 0 && load(w.grade - 1), document.fonts?.load?.("20px 'Lilita One'")]);
  const c = {
    o,
    id,
    w: lesson(id),
    g: w.grade,
    r: rng(hashSeed(`${id}/paper/${o.seed || 1}`)),
    seen: new Set(),
    host: o.host,
    n: (w.grade * 36 + w.week) * 4,
  };
  const pages = [dayOne, dayTwo, dayThree, dayFour, ...(c.g > 1 ? [dayFive] : [])].map((f, i) => {
    const p = sheet(c, i + 1);
    f(c, p);
    finish(c, p);
    return p;
  });
  return [
    ...pages.map((p) => ({ id: 'd' + p.day, title: t('paper.dayLabel', 'Day {n}', { n: p.day }), el: p.el, key: p.key })),
    { id: 'key', title: 'Answers', el: keyPage(c, pages) },
  ];
}

// ---------- an empty page ----------
function sheet(c, day) {
  const { w, g } = c,
    el = node(
      `<section class="pp g${g}" data-day="${day}"><header>${face(day % 2 ? 'prof' : 'blip', 0.72)}<div
        class="ph"><b>${esc(w.title)}</b><span>${t('paper.headerLine', '{grade}, week {week}. Day {day}: {title}', { grade: GRADE_NAMES[g], week: w.week, day, title: dayTitle(day) })}</span></div><div
          class="who"><span>${t('paper.name', 'Name')}<u>${esc(c.o.name || '')}</u></span><span>${t('paper.date', 'Date')}<u></u></span></div></header><main></main><footer></footer></section>`,
    );
  const [who, say] = day === 3 && w.joke ? ['p', tr(w.joke)] : jokeAt(c.n + day); // the bottom comes first, so that the middle knows its room
  el.querySelector('footer').append(
    node(`<div class="joke">${face(who === 'b' ? 'blip' : 'prof', 0.42)}<span>${esc(say)}</span><em>wk ${c.id}</em></div>`),
  );
  c.host.append(el);
  return { el, day, main: el.querySelector('main'), foot: el.querySelector('footer'), key: [], halves: 0 };
}
const over = (p) => p.main.scrollHeight > p.main.clientHeight + 1;
// Puts a block on the page. When the page is full it is taken off again.
function put(p, html) {
  const e = node(html);
  p.main.append(e);
  fitPictures(e);
  if (over(p)) {
    e.remove();
    return null;
  }
  return e;
}
const problem = (it, n) =>
  `<div class="it ${it.wide ? 'full' : 'half'}${it.sum ? ' p-stack' : ''}"><b class="no">${n}</b><div class="in">${it.html}</div></div>`;
// Fills a page (or a part of it) with up to n problems. Small ones go side by side; a wide one waits until there is no hole beside a small one.
function fillUp(c, p, gens, n, ok) {
  const box = p.box || p.main,
    wait = [];
  let miss = 0;
  const add = (it) => {
    const e = node(problem(it, p.key.length + 1));
    box.append(e);
    fitPictures(e);
    if (over(p)) {
      e.remove();
      miss++;
      return;
    }
    p.key.push(it);
    if (!it.wide) p.halves++;
  };
  for (const g of gens) {
    if (p.key.length >= n || miss > 4) return;
    const it = item(c, g, { ok });
    if (!it) continue;
    if (it.wide && p.halves % 2) {
      wait.push(it);
      continue;
    }
    add(it);
    while (wait.length && !(p.halves % 2) && p.key.length < n) add(wait.shift());
  }
}
// A new problem for paper from one maker. A few tries, because some of its problems only work on a screen.
function item(c, g, o = {}) {
  for (let i = 0; i < 5; i++) {
    const q = fresh(g, c.r, c.seen),
      it = q && paperItem(q, c.g);
    if (it && (!o.ok || o.ok(it, q))) return { ...it, p: q };
  }
  return null;
}
const again = (l, n) => Array.from({ length: n }, () => l).flat();
// Every kind of problem once before any kind comes a second time.
function mixed(l) {
  const seen = {},
    turn = l.map((g) => (seen[g[0]] = (seen[g[0]] || 0) + 1));
  return l
    .map((g, i) => [turn[i], i, g])
    .sort((a, b) => a[0] - b[0] || a[1] - b[1])
    .map((x) => x[2]);
}

// ---------- the four days ----------
function dayOne(c, p) {
  const { w, g } = c;
  put(p, ideaBox(w));
  if (g < 2)
    put(
      p,
      `<div class="it full trace"><small>${t('paper.traceHint', 'Trace it. Then write it alone.')}</small>${TRACE[g][w.week - 1].map((n) => traceRow(n, 7.4, g ? 0.6 : 0.8, String(n).length > 2 ? 2 : 3)).join('')}</div>`,
    );
  fillUp(c, p, mixed([...w.together, ...w.solo, ...w.test.slice(0, 6), ...again(w.solo, 2)]), COUNT[g + 1][1]);
}
function dayTwo(c, p) {
  const { w, g } = c,
    own = (w.week + w.grade) % 2, // one week an open question, the next week the big idea
    lines = Array.from({ length: Math.min(4, g < 3 ? g + 1 : g) }, () => writingLine(g < 2 ? 0.44 : 0.36)).join(''),
    todo = own ? openQuestion(w) : t('paper.drawWeekIdea', "Draw a picture of this week's idea, so that even Blip gets it."),
    last = `<div class="it full p-open"><b>${own ? t('paper.yourTurn', 'Your turn') : t('paper.drawBigIdea', 'Draw the big idea')}.</b> ${text(todo)}<div class="p-draw"></div></div>`,
    blip = `<div class="tell">${face('blip', 0.62)}<div><b>${t('paper.blipAsks', 'Blip asks:')}</b> ${text(w.explain)}</div></div>`,
    teach = `<div class="it full p-open">${blip}${lines}</div>`;
  const keep = [put(p, teach), put(p, last)].filter(Boolean);
  keep.forEach((e) => {
    if (e.querySelector('.p-draw')) e.querySelector('.p-draw').style.minHeight = g < 2 ? '1.5in' : own && g > 2 ? '1.7in' : '1.25in';
  });
  halve(p, keep);
  fillUp(c, p, mixed([...w.build.items, ...w.solo, ...w.together, ...again(w.build.items, 2), ...w.test]), COUNT[g + 1][2]);
}
// Splits a page: problems in front, and something that must be there behind them.
function halve(p, last) {
  p.box = node('<div class="part"></div>');
  const tail = node('<div class="tail"></div>');
  tail.append(...last);
  p.main.append(p.box, tail);
}
function dayThree(c, p) {
  const { w, g } = c,
    most = COUNT[g + 1][3],
    life = w.life && node(`<div class="life"><i></i><div><b>${t('paper.realWorld', 'Real world mission.')}</b> ${text(w.life)}</div></div>`);
  if (life) p.foot.prepend(life);
  const gens = [...w.story, ...again(w.story, 2), ...w.solo];
  for (const q of gens) {
    if (p.key.length >= most) break;
    const it = item(c, q, { ok: (x, y) => g < 1 || (y.mode === 'num' ? !y.b || y.story : x.story || x.wide || y.mode === 'fill') });
    if (!it) continue;
    const plain = it.p.mode === 'num' && !it.p.b,
      unit = it.p.unit && it.p.unit !== '°' ? ` ${esc(it.p.unit)}` : '';
    const html = plain
      ? `<div class="it full p-story"><b class="no">${p.key.length + 1}</b><div class="in"><div class="p-q">${text(it.p.ask)}</div><div class="p-draw"><small>${t('paper.drawIt', 'Draw it.')}</small></div><div
        class="ans">${g > 0 ? `<span>${g > 2 ? t('paper.work', 'Work') : t('paper.numberSentence', 'Number sentence')}${BLANK.replace('p-gap', 'p-gap long')}</span>` : ''}<span>${t('paper.answer', 'Answer')}${BLANK}${unit}</span></div></div></div>`
      : problem({ ...it, wide: true }, p.key.length + 1);
    if (!put(p, html)) break;
    p.key.push(it);
  }
}
function dayFour(c, p) {
  const { w, g } = c;
  let gen = puzzleFor(c.id);
  if (gen[0] === 'suspect') gen = ['snack_sudoku', { n: 3, give: 5 }]; // that one is about colours, and paper has none
  const q = make(...gen, c.r),
    it = paperItem(q, g),
    list = facts(c, FACTS[g]);
  if (list.length) {
    put(
      p,
      `<div class="it full qf"><b>${t('paper.quickFacts', 'Quick facts.')}</b> <small>${g < 2 ? '' : t('paper.justKnow', 'How many do you just know? ')}${t('paper.dotCounted', 'Put a dot next to the ones you had to count.')}</small><div
        class="p-grid">${list.map((f, i) => `<span><i>${ABC[i] || ''}</i>${line(f.ask)}</span>`).join('')}</div></div>`,
    );
    p.facts = list;
  }
  const who = face(['frog', 'whale', 'slime', 'burp'][w.week % 4], 0.6),
    top = `<div class="pt">${who}<div><b>${t('paper.monsterPuzzle', 'Monster Puzzle')}: ${puzzleName(gen[0])}</b><div>${text(q.tale)}</div></div></div>`,
    hint = `<div class="hint"><span>${t('paper.hint', 'Hint')}: ${text(q.steps[0].say)}</span></div>`,
    pz = node(`<div class="it full puzzle">${top}<div class="in">${it.html}</div>${hint}</div>`);
  halve(p, [pz]);
  p.main.classList.add('puzzled');
  fitPictures(pz);
  const old = earlier(c),
    pick = (n) => old.flatMap((id) => shuffled(c.r, lesson(id).test.slice(0, 8)).slice(0, n)),
    short = (it) => !it.wide && !p.key.some((x) => x.gen === it.gen) && (it.plain || it.sum || !/class="pic"/.test(it.html));
  p.box.append(node('<div class="cap full"><b>Do you still know these?</b></div>'));
  if (!over(p)) {
    fillUp(c, p, pick(3), COUNT[g + 1][4], short);
    if (p.key.length < 2) fillUp(c, p, pick(4), COUNT[g + 1][4]);
  }
  p.grow = () => roomy(pz);
  p.puzzle = { it, q, name: puzzleName(gen[0]) };
}
// Long written work on squared paper: as many as fit, side by side.
function dayFive(c, p) {
  const { w, g } = c;
  put(p, `<div class="cap full"><b>${t('paper.pencilPower', 'Pencil Power!')}</b> <small>${practiceTip(w)}</small></div>`);
  let miss = 0,
    left = null; // a card that waits for its neighbour
  const add = (it) => {
    const e = node(`<div class="it half p-work"><b class="no">${p.key.length + 1}</b><div class="in">${it.card.html}</div></div>`);
    p.main.append(e);
    if (over(p)) {
      e.remove();
      miss++;
    } else p.key.push(it);
  };
  for (const gen of practiceGens(w)) {
    if (miss > 1 || p.key.length > 7) break;
    const q = fresh(gen, c.r, c.seen),
      it = q && paperItem(q, g);
    if (!it) continue;
    const one = { ...it, wide: false, p: q, card: workCard(q) };
    if (!left) left = one;
    else {
      const n = p.key.length;
      [left, one].forEach(add);
      if (p.key.length === n + 1) {
        p.key.pop(); // no lonely card at the bottom
        p.main.lastElementChild.remove();
      }
      left = null;
    }
  }
}
// The puzzle picture takes the room that is left in its box, up to half as big again.
function roomy(pz) {
  const box = pz.querySelector('.in'),
    pic = box.querySelector(':scope > .pic'),
    all = [...box.children];
  if (!pic) return;
  const used = all.reduce((n, e) => n + e.offsetHeight, 0) + (all.length - 1) * 8,
    w = pic.offsetWidth,
    h = pic.offsetHeight;
  const by = Math.min(1.5, (h + (box.clientHeight - used) * 0.75) / h, (box.clientWidth - 40) / w);
  if (by > 1.05) Object.assign(pic.style, { width: `${((w * by) / 96).toFixed(3)}in`, height: `${((h * by) / 96).toFixed(3)}in` });
}
const ABC = 'abcdefghijklmnopqrstuvwxyz';
const shuffled = (r, l) =>
  l
    .map((x) => [r(), x])
    .sort((a, b) => a[0] - b[0])
    .map((x) => x[1]);

// ---------- the pieces ----------
const WIDE = new Set(['chart', 'grid', 'graph', 'line', 'place', 'clock', 'ruler']); // pictures with small numbers in them
// The idea of the week in words, with the one picture that shows it (pic, chosen by hand for every week).
export function ideaBox(w) {
  const { cap, title, ...b } = w.pic || {},
    size = WIDE.has(b.k) ? { k: 0.0076, max: 3.9, high: 2.1 } : { k: 0.0062, max: 3, high: 1.35 },
    words = (w.words || []).slice(0, 2).map(([a, m]) => `<b>${esc(a)}</b>: ${esc(m)}`),
    art = b.k ? `<figure>${picture(b, size)}${cap ? `<figcaption>${text(cap)}</figcaption>` : ''}</figure>` : '',
    say = `<b>${t('paper.bigIdea', 'The big idea')}</b><p>${text(w.big)}</p>${words.length ? `<p class="words">${words.join('<br>')}</p>` : ''}`;
  return `<div class="idea full"><div>${say}</div>${art}</div>`;
}
function facts(c, n) {
  const slow = shuffled(c.r, c.o.facts || [])
      .map(factOf)
      .filter(Boolean)
      .slice(0, Math.ceil(n / 3)),
    out = [...slow, ...quickFacts(c.w.sprint, c.g, c.r, n - slow.length, new Set(slow.map((f) => f.ask)), c.g > 0 || c.w.week > 17)];
  return out.length >= 6 ? shuffled(c.r, out.slice(0, out.length - (out.length % (c.g < 2 ? 3 : 4)))) : [];
}
// A fact is something to know by heart: up to 20, or inside the 12 times table. 72 × 79 is work, not a fact.
const isFact = (ask, ans) => {
  const all = [...(ask.match(/\d+/g) || []), ans].map(Number);
  return /[×÷]/.test(ask) ? Math.max(...all) <= 144 && all.filter((v) => v > 12).length < 2 : Math.max(...all) <= 20;
};
const NORMAL = [
  [['add_fact', { max: 5 }]],
  [['add_fact', { max: 10 }]],
  [['add_fact', { max: 20 }]],
  [['mul_fact', {}]],
  [
    ['mul_fact', {}],
    ['div_fact', {}],
  ],
  [
    ['mul_fact', {}],
    ['div_fact', {}],
  ],
];
// Different facts from the quick round of the week. When that round is about something bigger, the facts of the grade.
export function quickFacts(sprint, g, r, n, used = new Set(), spare = true) {
  const out = [],
    take = (gens, tries) => {
      for (let i = 0; i < tries && out.length < n; i++) {
        const q = fresh(gens[i % gens.length], r);
        if (!q || q.mode !== 'num' || q.b || q.ask.length > 18 || used.has(q.ask) || !isFact(q.ask, q.ans)) continue;
        used.add(q.ask);
        out.push({ ask: q.ask, ans: q.ans });
      }
    };
  if (sprint) take([sprint], n * 12);
  if (spare && out.length < Math.min(n, 6)) take(NORMAL[g], n * 20); // spare is off early in kindergarten: no plus sign yet
  return out;
}
// "8 + 5" or "7 x 8" as a fact with its answer.
export function factOf(t) {
  const m = /^(\d+) ?([+\-−x×*÷/]) ?(\d+)/.exec(String(t));
  if (!m) return null;
  const [a, b] = [+m[1], +m[3]],
    o = { '-': '−', x: '×', '*': '×', '/': '÷' }[m[2]] || m[2],
    ans = o === '+' ? a + b : o === '−' ? a - b : o === '×' ? a * b : a / b;
  return Number.isInteger(ans) && ans >= 0 && isFact(`${a} ${o} ${b}`, ans) ? { ask: `${a} ${o} ${b} = ?`, ans } : null;
}
// Ideas to look back at: what the app says is due, or else a few weeks spread over the time before.
function earlier({ id, w, g, o }) {
  const all = [...(g ? weeks(g - 1).slice(-8) : []), ...weeks(g)].map((x) => x.id),
    at = all.indexOf(id),
    mine = o.S ? reviewList(o.S, id, 4).filter((x) => x !== id && all.includes(x)) : [];
  const spread = [1, 2, 4, 7, 11, 16].map((k) => all[at - k]).filter(Boolean);
  return [...new Set([...mine, ...spread])].slice(0, 6).concat(at < 2 ? [id] : []);
}
function finish(c, p) {
  // to be safe: if the page is too full after all, the last problem goes
  for (let k = 0; k < 6 && over(p); k++) {
    const l = [...p.main.querySelectorAll('.it:not(.puzzle):not(.qf):not(.p-open):not(.trace)')].at(-1);
    if (!l) break;
    l.remove();
    p.key.pop();
  }
  if (p.box && !p.key.length) p.box.innerHTML = '';
  p.grow?.();
  const n = p.key.filter((x) => !x.wide).length;
  if (n % 2 && n === p.key.length)
    p.main.querySelectorAll('.it.half').forEach((e, k, all) => {
      if (k === all.length - 1) e.classList.replace('half', 'full');
    });
}

// ---------- the answer page ----------
const isPic = (key) => /class="pic"/.test(key);
const shown = (key) => (isPic(key) ? key : text(key));
function dayKey(p, tip) {
  const small = p.key.every((it) => !isPic(it.key) && it.key.length < 12), // short answers fit side by side
    quick = (p.facts || []).map((f, i) => `<i>${ABC[i]}</i> ${text(String(f.ans))}`).join('  '),
    list = p.key.map((it) => `<li>${shown(it.key)}</li>`).join(''),
    more = p.puzzle ? p.puzzle.q.steps.slice(1, -1).map((s) => `${t('paper.nextHint', 'Next hint:')} ${text(s.say)}`) : [],
    pz = p.puzzle ? `<div class="kp"><b>${p.puzzle.name}</b><div>${shown(p.puzzle.it.key)}</div><small>${more.join(' ')}</small></div>` : '';
  return `<div class="kd"><h3>${t('paper.dayHeading', 'Day {day}: {title}', { day: p.day, title: dayTitle(p.day) })}</h3>${quick ? `<p class="kf">${t('paper.factsLabel', 'Facts:')} ${quick}</p>` : ''}
    <ol${small ? ' class="two"' : ''}>${list}</ol>${pz}<p class="tip"><b>${t('paper.tipLabel', 'Tip:')}</b> ${esc(tip)}</p></div>`;
}
function keyPage(c, pages) {
  const { w, g } = c,
    why = Object.keys(w.why || {})
      .map((k) => OOPS[k])
      .filter(Boolean)
      .slice(0, 2)
      .map((t) => t[0].toLowerCase() + t.slice(1).replace(/\.$/, '')),
    needs = (w.needs || [])
      .slice(0, 2)
      .map((n) => planWeek(n))
      .filter(Boolean)
      .map((n) => t('paper.weekOf', 'week {w}{of} ({title})', {
        w: n.week,
        of: n.grade === g ? '' : t('paper.ofGrade', ' of {g}', { g: GRADE_NAMES[n.grade] }),
        title: n.title,
      }));
  const top = [
      `<b>${t('paper.weekOneLine', 'This week in one line.')}</b> ${text(w.big)}`,
      why.length && `<b>${t('paper.offAnswer', 'If an answer is off, look for this:')}</b> ${why.map(esc).join('; or ')}.`,
      needs.length && `<b>${t('paper.pageHard', 'If the whole page is hard,')}</b> ${t('paper.goBack', 'go back to {list}. No shame in that.', { list: needs.map(esc).join(', or ') })}`,
    ].filter(Boolean),
    name = `<b>${t('paper.answersGrown', 'Answers for the grown-up')}</b><span>${t('paper.keyHeader', '{grade}, week {week}: {title}', { grade: GRADE_NAMES[g], week: w.week, title: esc(w.title) })}</span>`,
    end = esc(isZh() ? t('paper.about15', 'About 15 minutes a day. If he is still happy after that, great. If not, stop. The page will wait.') : named(t('paper.about15', 'About 15 minutes a day. If he is still happy after that, great. If not, stop. The page will wait.'), c.o.name));
  const el = node(`<section class="pp p-key g${g}"><header>${face('prof', 0.62)}<div class="ph">${name}</div></header>
    <main><div class="top">${top.map((t) => `<p>${t}</p>`).join('')}</div><div class="cols"></div></main>
    <footer><div class="joke">${face('blip', 0.42)}<span>${end}</span><em>wk ${c.id}</em></div></footer></section>`);
  const cols = el.querySelector('.cols');
  for (const p of pages) cols.append(node(dayKey(p, tipAt(p.day, w.week + g, c.o.name))));
  c.host.append(el);
  fitPictures(el);
  return el;
}
