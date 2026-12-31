// paper.js: paper work for every school day. A grown-up looks at the pages and prints them.
//   openPaper('2-13', { S, name })          one week: 4 day pages, from 2nd grade on a page of written work, the answers, and all the single sheets
//   openPaper(2, { S, name })               a grade: the week he is in now
//   openPaper('2-13', { show: 'd1' })       starts with one page: d1 d2 d3 d4 d5, key, or a sheet like 'ruler' or 'facts'
//   opts: S school save (review and slow facts), name for the name line, facts ['8 + 5', '7 × 6'], seed, onClose
// It resolves when the grown-up closes it.
import { weekPages, factOf } from './paper_pages.js';
import { SHEETS, sheetPages } from './paper_sheets.js';
import { fitPictures } from './paper_art.js';
import { t, getLocale } from '../i18n.js';
import { load, week as planWeek, weeks, gradeNo, GRADE_NAMES } from './plan.js';

const CSS = new URL('../../css/paper.css', import.meta.url).href;
const FONT = new URL('../../fonts/lilita-one-latin-400-normal.woff2', import.meta.url).href;
const h = (html) => {
  const t = document.createElement('template');
  t.innerHTML = html.trim();
  return t.content.firstChild;
};
const framed = () => {
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
};
const DAYS = [
  ['d1', t('paper.day1', 'Day 1')],
  ['d2', t('paper.day2', 'Day 2')],
  ['d3', t('paper.day3', 'Day 3')],
  ['d4', t('paper.day4', 'Day 4')],
  ['d5', t('paper.day5', 'Pencil Power')],
  ['key', t('paper.answers', 'Answers')],
];
const TIP = () =>
  t(
    'paper.tip',
    'Print at 100%, on letter paper. To save it: Print, then "Save as PDF" (on an iPad: Print, then Share).',
  );
const BLOCKED = () =>
  t('paper.blocked', 'Printing is blocked here. Tap "Get the file", open it, and print it from there.');

// The facts he slipped on lately, the most stubborn ones first.
export function slowFacts(S) {
  const n = {};
  (S?.log || []).forEach((l, i) => {
    const f = factOf(l[3]);
    if (f) n[f.ask] = (n[f.ask] || 0) + 1 + i / 1e4;
  });
  return Object.keys(n)
    .sort((a, b) => n[b] - n[a])
    .slice(0, 12);
}

// The week to start with: the one asked for, or for a grade the one he works on now.
function startWeek(what, S) {
  if (typeof what === 'string' && what.includes('-') && planWeek(what)) return planWeek(what).id;
  const g = Math.max(0, Math.min(5, gradeNo(what) || 0));
  return S?.at && planWeek(S.at)?.grade === g ? S.at : weeks(g)[0].id;
}
function styles() {
  if ([...document.styleSheets].some((s) => s.href === CSS)) return null;
  const l = h(`<link rel="stylesheet" href="${CSS}">`);
  const ready = new Promise((ok) => {
    l.onload = l.onerror = ok;
  });
  document.head.append(l);
  return ready;
}

export async function openPaper(what, o = {}) {
  await styles();
  const st = { id: startWeek(what, o.S), show: o.show || 'week', seed: o.seed || 1, o, pages: {}, busy: 0 };
  const el = h(`<div class="pu" role="dialog" aria-label="${t('paper.title', 'Paper pages')}"><div class="pubar">
    <button class="x" data-do="close">${t('school.back', 'Back')}</button><h2></h2><button data-do="prev" aria-label="${t('paper.weekBefore', 'week before')}">&lt;</button><button data-do="next" aria-label="${t('paper.weekNext', 'next week')}">&gt;</button>
    <button data-do="again">${t('paper.newNumbers', 'New numbers')}</button><button data-do="file">${t('paper.getFile', 'Get the file')}</button><button class="go" data-do="print">${t('paper.print', 'Print')}</button>
    <div class="puwhich"></div><p class="putip"></p></div><div class="sheets"></div><div class="meas" aria-hidden="true"></div></div>`);
  st.el = el;
  document.body.append(el);
  document.documentElement.classList.add('papering');
  const size = () => zoom(st);
  window.addEventListener('resize', size);
  tell(st, framed() ? `${TIP()} ${t('paper.tipFramed', 'If nothing happens, tap "Get the file".')}` : TIP());
  const closed = new Promise((done) => {
    const act = {
      close: done,
      print: () => printNow(st),
      file: () => saveFile(st),
      again: () => {
        st.seed++;
        st.pages = {};
        return draw(st);
      },
      prev: () => step(st, -1),
      next: () => step(st, 1),
    };
    el.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.do) act[b.dataset.do]();
      else if (b.dataset.show) {
        st.show = b.dataset.show;
        draw(st);
      }
    });
  });
  await draw(st);
  o.ready?.(st);
  await closed;
  window.removeEventListener('resize', size);
  document.documentElement.classList.remove('papering');
  el.remove();
  o.onClose?.();
}

function step(st, by) {
  const g = planWeek(st.id).grade,
    all = weeks(g).map((w) => w.id),
    to = all[all.indexOf(st.id) + by] || (by > 0 ? weeks(g + 1)?.[0]?.id : g && weeks(g - 1).at(-1).id);
  if (!to) return null;
  st.id = to;
  st.pages = {};
  return draw(st);
}
const tell = (st, t, now) => {
  const e = st.el.querySelector('.putip');
  e.textContent = t;
  e.classList.toggle('now', !!now);
};

// Makes the pages that are not made yet and shows the chosen ones. What you see is what prints.
async function draw(st) {
  const turn = ++st.busy,
    w = planWeek(st.id),
    view = st.el.querySelector('.sheets'),
    g = w.grade;
  const chips = [
    ['week', t('paper.wholeWeek', 'Whole week')],
    ...DAYS.filter(([id]) => id !== 'd5' || g > 1),
    ...SHEETS.filter((s) => g >= s.from && g <= s.to).map((s) => [s.id, s.name]),
  ];
  if (!chips.some(([id]) => id === st.show)) st.show = 'week';
  st.el.querySelector('h2').textContent = `${GRADE_NAMES[g]}, week ${w.week}: ${w.title}`;
  const pick = st.el.querySelector('.puwhich'),
    left = pick.scrollLeft;
  pick.innerHTML = chips.map(([id, t]) => `<button data-show="${id}" aria-pressed="${id === st.show}">${t}</button>`).join('');
  pick.scrollLeft = left;
  const day = st.show === 'week' || DAYS.some(([id]) => id === st.show),
    need = day ? 'days' : st.show;
  if (!st.pages[need]) {
    view.innerHTML = `<div class="busy">${t('paper.busy', 'Sharpening the pencils...')}</div>`;
    await new Promise((ok) => setTimeout(ok, 30)); // lets the words appear first
    const made = await (day ? makeWeek(st) : makeSheet(st, g));
    if (turn !== st.busy) return;
    st.pages[need] = made;
  }
  view.replaceChildren(...st.pages[need].filter((p) => !day || st.show === 'week' || p.id === st.show).map((p) => p.el));
  view.scrollTop = 0;
  zoom(st);
}
async function makeWeek(st) {
  const host = st.el.querySelector('.meas'),
    o = st.o;
  host.replaceChildren();
  const l = await weekPages(st.id, { host, S: o.S, name: o.name, seed: st.seed, facts: o.facts || slowFacts(o.S) });
  return l.map((p) => ({ id: p.id, el: p.el }));
}
async function makeSheet(st, g) {
  await load(g);
  const o = st.o,
    w = planWeek(st.id),
    l = sheetPages(st.show, { g, seed: st.seed, facts: o.facts || slowFacts(o.S), gen: w.sprint || undefined });
  const host = st.el.querySelector('.meas');
  host.replaceChildren(...l);
  host.querySelectorAll('.who u').forEach((u) => {
    u.textContent = o.name || '';
  });
  fitPictures(host);
  return l.map((el) => ({ id: st.show, el }));
}
// A letter page is 816 px wide: on a small screen it is shown smaller, on paper never.
function zoom(st) {
  const v = st.el.querySelector('.sheets');
  v.style.setProperty('--z', Math.min(1.15, Math.max(0.3, (v.clientWidth - 28) / 816)).toFixed(3));
}

// ---------- printing ----------
// Inside another page the print window can be forbidden, without any error. Then no 'beforeprint' comes, and we offer the file.
async function printNow(st) {
  let came = false;
  const yes = () => {
    came = true;
  };
  window.addEventListener('beforeprint', yes, { once: true });
  try {
    window.print();
  } catch {
    /* blocked: handled below */
  }
  await new Promise((ok) => setTimeout(ok, 900));
  window.removeEventListener('beforeprint', yes);
  if (came) return true;
  tell(st, BLOCKED, true);
  return false;
}
async function base64(url) {
  const b = await (await fetch(url)).blob();
  return new Promise((ok) => {
    const r = new FileReader();
    r.onload = () => ok(r.result);
    r.readAsDataURL(b);
  });
}
// The pages on the screen as one file that needs nothing else, not even the internet.
export async function paperHtml(st) {
  const [css, font] = await Promise.all([fetch(CSS).then((r) => r.text()), base64(FONT)]),
    w = planWeek(st.id);
  const pages = [...st.el.querySelectorAll('.sheets .pp')].map((e) => e.outerHTML).join('\n');
  const lang = getLocale() === 'zh-CN' ? 'zh-CN' : 'en';
  return `<!DOCTYPE html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=816"><title>${fileName(st)}</title>
<style>@font-face { font-family: 'Lilita One'; src: url(${font}) format('woff2'); }
${css}
html { background: #dfe8f5; } body { margin: 0; } .pp { margin: 16px auto; }
.go { position: fixed; right: 16px; top: 16px; min-height: 52px; padding: 0 26px; border: 0; border-radius: 16px; background: #2cc36b; color: #fff; font: 22px 'Lilita One', sans-serif; }
@media print { html { background: #fff; } .pp { margin: 0; } .go { display: none; } }</style></head>
<body><button class="go" onclick="print()">${t('paper.print', 'Print')}</button><!-- week ${w.id} -->${pages}</body></html>`;
}
const fileName = (st) => `wildblocks-week-${st.id}-${st.show}`;
async function saveFile(st) {
  // Inside Claude a page may not download by itself: it asks, and Dad says yes.
  const dl = await Promise.race([window.claude?.use?.('downloads').catch(() => null), new Promise((ok) => setTimeout(ok, 2500, null))]),
    data = await paperHtml(st);
  if (dl) {
    try {
      await dl.save({ filename: `${fileName(st)}.html`, data });
      return tell(st, t('paper.fileReady', 'Your file is ready. Open it and tap Print.'), true);
    } catch (e) {
      if (e?.code === 'declined' || e?.code === 'rate_limited') return tell(st, t('paper.fileNo', 'No file this time. Tap again if you want it.'), true);
    }
  }
  const url = URL.createObjectURL(new Blob([data], { type: 'text/html' })),
    a = h(`<a download="${fileName(st)}.html" href="${url}"></a>`);
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
  const tip = st.el.querySelector('.putip');
  tell(st, t('paper.fileReady', 'Your file is ready. Open it and tap Print. '), true);
  tip.append(h(`<a href="${url}" target="_blank" rel="noopener">${t('paper.fileOpenTab', 'Nothing came? Open it in a new tab.')}</a>`));
}
