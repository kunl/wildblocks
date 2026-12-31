// report.js: what grown-ups see. School settings, this week, the year, every standard, last tests with the real questions, a report card to print.
//   schoolSection(save) -> html for the grown-ups page      wireSchool(element, save, redraw)
import { t, isZh } from '../i18n.js';
import { esc } from '../ui.js';
import * as st from './state.js';
import { weeks, week, load, STANDARDS, GRADES, GRADE_NAMES } from './plan.js';
import { SLIPS } from './gen/kit.js';
import { badge } from './map.js';
import { styles } from './css.js';
import { look, stateOf, link, shaky } from './facts.js';
import { paperDoor, openPaper } from './extra.js';
import { getBrain } from '../save.js';

const loc = () => (isZh() ? 'zh-CN' : 'en-US');
const day = (n) => st.dateOf(n).toLocaleDateString(loc(), { month: 'short', day: 'numeric' });
const standLbl = (k) => t(`school.standing.${k}`, st.STANDING[k]);
const strandLbl = (n) => t(`school.strand.${n}`, STRAND[n] || n);
const opt = (k, list, on) => `<div class="opt" data-school="${k}">${list.map(([v, lbl]) => `<button data-v="${v}" class="${on(v) ? 'on' : ''}">${lbl}</button>`).join('')}</div>`;
const pct = (r, n) => (n ? `${Math.round((r / n) * 100)}%` : t('school.report.noneYet', 'none yet'));
const minutes = (S, days) => { const t = st.dayNo(); return Math.round(Object.entries(S.time).filter(([d]) => t - d < days).reduce((a, [, s]) => a + s, 0) / 60); };

const box = (n, t) => `<div><b>${n}</b>${t}</div>`;
// "5 of 5", and a day more than planned is a day more, never "6 of 5".
function daysBox(S, wk) {
  const did = wk.filter((d) => d.secs > 60).length, plan = S.set.days.length, more = Math.max(0, did - plan);
  return plan ? box(t('school.report.daysOfPlan', '{did} of {plan}', { did: did - more, plan }), t('school.report.daysThisWeekExtra', 'school days this week{extra}', { extra: more ? t('school.report.andExtra', ', and {n} extra', { n: more }) : '' })) : box(did, t('school.report.daysThisWeek', 'school days this week'));
}
const fold = (title, body, open) => `<details class="fold" ${open ? 'open' : ''}><summary>${title}</summary>${body}</details>`;

// The order is what a busy parent wants: how it stands, paper to print, the grade, this week, how it goes. The long lists are folded.
export function schoolSection(save) {
  const S = st.schoolOf(save), name = esc(save.name);
  if (S.g < 0) return before(S, name);
  const id = st.current(S) || S.at, w = week(id), r = st.peek(S, id), g = w.grade, prog = st.gradeProgress(S, g), wk = st.thisWeek(S), today = minutes(S, 1);
  return `<div class="sr"><h1>${t('m.school.f2f3d66a79', 'School')}: ${GRADE_NAMES[g]}</h1>
  <div class="stats">${daysBox(S, wk)}${box(today ? t('school.report.todayMins', '{n} min', { n: today }) : t('school.report.notYet', 'not yet'), t('school.report.today', 'today'))}` +
    `${box(st.streak(S), t('school.report.streak', 'school days in a row'))}${box(minutes(S, 7), t('school.report.mins7', 'minutes, last 7 days'))}</div>
  <div class="opt doors"><button class="big" data-paper="week">${t('school.report.printWeek', "Print this week's pages")}</button><button data-print="card" data-g="${g}">${t('school.report.reportCard', 'Report card')}</button></div>
  <h2>${t('school.report.grade', 'Grade')}</h2>${gradePick(S)}<p>${t('school.report.gradeNote', 'The program moves on by itself when an idea is there. You can jump to another grade; nothing gets lost.')}</p>
  <h2>${t('m.working_on_now.b1ed0f1903', 'Working on now')}</h2><p>${t('school.report.weekLine', 'Week {w}: {title}, day {d} of 5. {big}', { w: w.week, title: esc(w.title), d: Math.min(5, r.d), big: esc(w.big) })}</p>${advice(S, id)}${w.life ? `<p><b>${t('school.report.awayLabel', 'Away from the screen:')}</b> ${esc(w.life)}</p>` : ''}
  <h2>${t('school.report.howGoing', 'How it is going')}</h2><p>${t('school.report.progress', '{name} has finished <b>{done} of {all}</b> weeks of this grade{skipped}. {weekPct}', { name, done: prog.done - prog.placed, all: prog.all, skipped: prog.placed ? t('school.report.skippedFeed', ', skipped {n} with Feed Blip', { n: prog.placed }) : '', weekPct: r.n ? t('school.report.weekIdeaPct', "This week's idea: <b>{p}</b> right the first time.", { p: pct(r.r, r.n) }) : '' })}</p>
  ${stillGrowing(S, prog.growing, name)}${amount(S)}${slips(S, name)}${tests(S, name)}
  <h2>${t('m.school.f2f3d66a79', 'School')} days</h2>${opt('days', [['1', t('school.report.dayMon', 'Mon')], ['2', t('school.report.dayTue', 'Tue')], ['3', t('school.report.dayWed', 'Wed')], ['4', t('school.report.dayThu', 'Thu')], ['5', t('school.report.dayFri', 'Fri')], ['6', t('school.report.daySat', 'Sat')], ['0', t('school.report.daySun', 'Sun')]], (v) => S.set.days.includes(+v))}
  <h2>${t('school.report.minsDay', 'Minutes a day')}</h2>${opt('mins', [[10, t('school.report.mins10', 'About 10, one school day')], [20, t('school.report.mins20', 'About 20, with a Field Trip')], [30, t('school.report.mins30', 'About 30, two school days')]], (v) => S.set.mins === v)}
  <h2>${t('school.report.longLists', 'The long lists')}</h2>
  ${fold(t('school.report.yearFold', 'The year, week by week: {done} of {all}', { done: prog.done, all: prog.all }), year(S, g, id))}
  ${factGrid(S)}
  ${fold(t('school.report.standardsFold', 'Every skill of {grade}, by the Common Core standards: {got}', { grade: GRADE_NAMES[g], got: known(S, g) }), `<p>${t('school.report.standardsIntro', 'Got it means…')}</p>${standards(S, g)}`)}
  ${papers(S, g)}</div>`;
}
// Nothing played yet: what this is, paper for every grade, and where to start.
const before = (S, name) => `<div class="sr"><h1>${t('School', 'School')}</h1>
  <p>${t('school.report.beforeIntro', 'A full math program…', { name })}</p>
  <h2>${t('school.report.gradeHeading', 'Grade')}</h2>${gradePick(S)}
  <h2>${t('school.report.paperPages', 'Paper pages')}</h2><p>${t('school.report.paperIntro', 'Every week also comes on paper…')}</p>
  <div class="opt doors">${GRADE_NAMES.map((n, i) => `<button data-paper="${i}">${n}</button>`).join('')}</div>
  ${factGrid(S)}</div>`;
const year = (S, g, id) => `<div class="wk">${weeks(g).map((q) => { const p = st.peek(S, q.id); return `<div class="${p.s >= 2 ? 'done2' : q.id === id ? 'now2' : ''}">` +
  `<b>${t('school.report.weekLabel', 'Week {n}', { n: q.week })}${p.pl ? t('school.report.tagSkipped', ', skipped') : st.growing(S, q.id) ? t('school.report.tagGrowing', ', still growing') : p.sc ? t('school.report.tagPct', ', {p}%', { p: p.sc }) : ''}</b>${esc(q.title)}</div>`; }).join('')}</div>`;
const known = (S, g) => { const l = STANDARDS.filter((s) => s.grade === GRADES[g]); return t('school.report.gotItCount', '{got} of {all} got it', { got: l.filter((s) => [2, 3].includes(st.standing(S, s.code))).length, all: l.length }); };
// Report cards and certificates of other grades, when there are any.
function papers(S, now) {
  const l = GRADE_NAMES.map((n, i) => { const q = st.gradeProgress(S, i); return (i !== now && q.done ? `<button data-print="card" data-g="${i}">${t('school.report.reportCardBtn', 'Report card, {g}', { g: n })}</button>` : '') +
    (q.finished ? `<button data-print="cert" data-g="${i}">${t('school.report.certBtn', 'Certificate, {g}', { g: n })}</button>` : ''); }).join('');
  return l ? `<h2>${t('school.report.morePrint', 'More to print')}</h2><div class="opt">${l}</div>` : '';
}
// Two tests that did not work out: he went on, and the idea is practiced along the way.
const stillGrowing = (S, ids, name) => (ids.length ? `<p>${t('school.report.stillGrowing', 'Still growing…', { list: ids.map((id) => esc(week(id).title)).join(', '), name, warmups: ids.some((id) => st.peek(S, id).grow) ? t('school.report.warmupsAlso', 'in the warm-ups of the next school days and ') : '' })}</p>` : '');
// Lessons and Field Trips are one program: both count.
function amount(S) {
  const w = st.countOf(S, 7), all = w[0] + w[1] + w[2];
  return `<p>${t('school.report.amount7', 'amount7', { all, l: w[0], f: w[1], e: w[2], q: w[3], tail: all < 90 ? t('school.report.amountTailYear', 'year tail') : t('school.report.amountTailFull', 'full') })}</p>`;
}
// Every small fact and how well he knows it, from the Zoom races and from the islands.
function factGrid(S) {
  link.brain = getBrain();
  const dot = { new: '', again: 'r', slow: 's', near: 'y', sure: 'g' }, cell = (k) => dot[stateOf(look(S, k))], upTo = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
  const tab = (rows, cols, sym, f) => `<div class="facts" style="grid-template-columns:repeat(${cols.length + 1},1fr)">` +
    `<i class="h">${sym}</i>${cols.map((c) => `<i class="h">${c}</i>`).join('')}${rows.map((r) => `<i class="h">${r}</i>` + cols.map((c) => { const q = f(r, c);
      return q ? `<i class="${cell(q[0])}">${q[1]}</i>` : '<i></i>'; }).join('')).join('')}</div>`;
  const ten = upTo(1, 10), two = upTo(2, 10);
  const list = [
    [t('school.report.factAdding', 'Adding'), t('school.report.factAddingHint', ''), ten, ten, '+', (r, c) => [`${Math.min(r, c)}+${Math.max(r, c)}`, r + c]],
    [t('school.report.factSubtract', 'Taking away'), t('school.report.factSubtractHint', ', rows…'), upTo(3, 18), ten, '−', (r, c) => (c < r && r - c <= 10 ? [`${r}-${c}`, r - c] : null)],
    [t('school.report.factTimes', 'Times'), t('school.report.factTimesHint', ''), two, two, '×', (r, c) => [`${Math.min(r, c)}x${Math.max(r, c)}`, r * c]],
    [t('school.report.factDivide', 'Dividing'), t('school.report.factDivideHint', ', columns…'), two, two, '÷', (r, c) => [`${r * c}/${c}`, r * c]],
  ].map((l) => { const all = l[2].flatMap((r) => l[3].map((c) => l[5](r, c))).filter(Boolean).map((q) => cell(q[0])); return { l, met: all.filter(Boolean).length,
    sure: all.filter((q) => q === 'g').length, all: all.length }; });
  const met = list.filter((q) => q.met), not = list.filter((q) => !q.met).map((q) => q.l[0]);
  const body = met.length ? `<p>${t('school.report.factsLegend', 'legend')}</p>` +
    met.map(({ l, sure, all }) => `<p>${t('school.report.factsRow', 'row', { label: l[0], hint: l[1], sure, all })}</p>${tab(l[2], l[3], l[4], l[5])}`).join('') + (not.length ? `<p>${t('school.report.factsNotYet', 'not yet', { list: not.join(', ').toLowerCase() })}</p>` : '')
    : `<p>${t('school.report.factsEmpty', 'empty')}</p>`;
  return fold(t('school.report.factsFold', 'fold', { sure: list.reduce((n, q) => n + q.sure, 0), all: list.reduce((n, q) => n + q.all, 0) }), body, met.length);
}
const gradePick = (S) => opt('grade', [['find', t('school.report.findFeed', 'Find it with Feed Blip')], ...GRADE_NAMES.map((n, i) => [i, n])], (v) => v === S.g);
// One plain sentence about what to do next, only from real numbers.
function advice(S, id) {
  const r = st.peek(S, id), w = week(id), need = st.needFirst(S, id);
  if (r.k >= 2) return `<p>${t('school.report.adviceTogether', 'advice together', { life: esc(w.life || w.big) })}</p>`;
  if (need.length) return `<p>${t('school.report.adviceHard', 'advice hard', { title: esc(week(need[0]).title) })}</p>`;
  if (r.k) return `<p>${t('school.report.adviceRetest', 'advice retest')}</p>`;
  const due = st.dueWeeks(S).length;
  return due > 6 ? `<p>${t('school.report.adviceDue', 'advice due', { n: due })}</p>` : '';
}
function tests(S, name) {
  if (!S.tests.length) return `<p>${t('school.report.testsNone', 'No tests yet')}</p>`;
  const all = testList(S, name), more = all.slice(3);
  return `<p>${t('school.report.testsHead', 'Last tests')}</p>${all.slice(0, 3).join('')}${more.length ? fold(t('school.report.testsOlder', '{n} older', { n: more.length }), more.join('')) : ''}`;
}
function testList(S, name) {
  const kind = (k) => ({ boss: t('school.report.testKindBoss', 'Boss Test'), unit: t('school.report.testKindUnit', 'Unit Test'), out: t('school.report.testKindOut', 'Tested out') })[k] || t('school.report.testKind', 'Test');
  return S.tests.slice().reverse().map((row) => {
    const w = week(row.id), ok = row.ok ?? row.r / row.n >= st.PASS;
    const status = ok ? t('school.report.testPassed', '(passed)') : st.growing(S, row.id) ? t('school.report.testGrowing', '(still growing…)') : t('school.report.testAgain', '(another look…)');
  return `<details class="fold"><summary>${day(st.dayNo(row.t * 1000))}: ${esc(w?.title || row.id)}, ${kind(row.kind)}, ${row.r} of ${row.n}${row.own ? t('school.report.testOwn', ', idea {a} of {b}', { a: row.own[0], b: row.own[1] }) : ''} ${status}</summary>${row.miss.length ? `<table><tr>` +
        `<th>${t('school.report.thQuestion', 'Question')}</th><th>${t('school.report.thSaid', '{name} said', { name })}</th><th>${t('school.report.thAnswer', 'Answer')}</th></tr>${row.miss.map((m) => `<tr><td>${esc(m[0])}</td><td>${esc(m[1])}</td><td>${esc(m[2])}</td>` +
          `</tr>`).join('')}</table>` : `<p>${t('school.report.testNoMiss', 'Nothing missed.')}</p>`}</details>`;
  });
}
function slips(S, name) {
  const c = {};
  for (const l of S.log) if (l[2] && l[2] !== 'not-this') (c[l[2]] ||= []).push(l);
  const top = Object.entries(c).sort((a, b) => b[1].length - a[1].length).slice(0, 4);
  if (!top.length) return '';
  return `<p><b>${t('school.report.slipsTitle', 'What still trips {name} up', { name })}</b></p><table><tr><th>${t('school.report.slipsWhat', 'What happens')}</th><th>${t('school.report.slipsOften', 'How often lately')}</th><th>${t('school.report.slipsLast', 'Last time')}</th></tr>${top.map(([k, l]) => `<tr><td>${esc(t(`slip.${k}`, SLIPS[k] || k))}</td><td>${l.length}</td>` +
    `<td>${esc(l.at(-1)[3])}<br>${t('school.report.slipsSaid', '{name} said {said}, answer {ans}', { name, said: esc(l.at(-1)[4]), ans: esc(l.at(-1)[5]) })}</td></tr>`).join('')}</table>`;
}
const standards = (S, g) => `<table>${STANDARDS.filter((s) => s.grade === GRADES[g]).map((s) => { const k = st.standing(S, s.code); return `<tr><td style="white-space:nowrap"><i class="dot s${k}">` +
  `</i>${s.code}</td><td>${esc(s.plain || s.kid || s.text || s.title || '')}</td><td style="white-space:nowrap">${standLbl(k)}</td></tr>`; }).join('')}</table>`;

// Fills a place on the grown-ups page and keeps it fresh after every tap.
export async function schoolPage(e, save, o = {}) {
  await styles();
  const S = st.schoolOf(save), draw = () => { o.save?.(); e.innerHTML = schoolSection(save); wireSchool(e, save, draw, o); };
  await Promise.all([S.g >= 0 && load(S.g)]);
  draw();
}
export function wireSchool(e, save, redraw, o = {}) {
  const S = st.schoolOf(save);
  for (const b of e.querySelectorAll('[data-school] button')) b.onclick = async () => {
    const k = b.parentNode.dataset.school, v = b.dataset.v;
    if (k === 'days') { const d = +v; S.set.days = S.set.days.includes(d) ? S.set.days.filter((x) => x !== d) : [...S.set.days, d].sort(); S.set.t = Date.now(); }
    if (k === 'mins') { S.set.mins = +v; S.set.t = Date.now(); }
    if (k === 'grade') { if (v === 'find') { o.find?.(); return; } await load(+v); st.pickGrade(S, +v); }
    redraw();
  };
  for (const b of e.querySelectorAll('[data-paper]')) b.onclick = async () => {
    const g = b.dataset.paper;
    await paperDoor();
    if (g !== 'week') await load(+g);
    openPaper(g === 'week' ? st.current(S) || S.at : +g, { S, name: save.name, facts: shaky(S) });
  };
  for (const b of e.querySelectorAll('[data-print]')) b.onclick = () => printNow(b.dataset.print === 'cert' ? certificateHtml(save.name, +b.dataset.g, S) : reportCard(save, +b.dataset.g));
}

// ---------- paper ----------
export function certificateHtml(name, g, S) {
  const l = weeks(g), best = l.filter((w) => st.isDone(S, w.id)).map((w) => st.peek(S, w.id).sc || 0).filter(Boolean), last = Math.max(0, ...l.map((w) => st.peek(S, w.id).t || 0));
  const avg = best.length ? Math.round(best.reduce((a, b) => a + b, 0) / best.length) : 0;
  const testsLine = best.length
    ? t('school.report.certTestsAvg', '{n} tests beaten, {p}% on average', { n: best.length, p: avg })
    : t('school.report.certTestsNone', '{n} tests beaten', { n: best.length });
  return `<div class="cert"><h1>${t('school.report.certSchool', 'The Treehouse School')}</h1><p>${t('school.report.certLead', 'This is to say, with a loud and proud BURP, that')}</p><div class="who">${esc(name)}</div>` +
    `<p>${t('school.report.certClimbed', 'climbed the whole tree and finished all 36 weeks of')}</p><h1>${t('school.report.certGradeMath', '{g} Math', { g: GRADE_NAMES[g] })}</h1><div class="row9">${[0, 5, 11, 17, 23, 29, 35].map((i) => badge(i, 38)).join('')}</div>` +
      `<p>${testsLine}</p><div class="sig"><span>${t('school.report.certSig', 'Professor Burpington')}</span>` +
        `<span>${last ? new Date(last * 1000).toLocaleDateString(loc(), { year: 'numeric', month: 'long', day: 'numeric' }) : ''}</span></div></div>`;
}
export function reportCard(save, g = Math.max(0, st.schoolOf(save).g)) {
  const S = st.schoolOf(save), list = weeks(g), names = [...new Set(list.map((w) => w.strand))], word = (p) => (p >= 0.9 ? t('school.report.wordStrong', 'Strong') : p >= 0.6 ? t('school.report.wordGrowing', 'Growing well') : p > 0 ? t('school.report.wordStarted', 'Started') : t('school.report.wordNotStarted', 'Not started'));
  const std = STANDARDS.filter((s) => s.grade === GRADES[g]).map((s) => [s, st.standing(S, s.code)]);
  const mean = (l) => { const q = l.filter(Boolean); return q.length ? `${Math.round(q.reduce((a, b) => a + b, 0) / q.length)}%` : '-'; }, prog = st.gradeProgress(S, g);
  const rows = names.map((n) => {
    const l = list.filter((w) => w.strand === n).map((w) => st.peek(S, w.id)), did = l.filter((q) => q.s >= st.PASSED && !q.pl), skipped = l.filter((q) => q.pl).length, grow = l.filter((q) => q.grow != null && q.s < st.PASSED).length;
  const weeksCell = t('school.report.rcWeeksCell', '{did} of {all}{skipped}{grow}', {
      did: did.length, all: l.length,
      skipped: skipped ? t('school.report.rcSkipped', ' ({n} skipped)', { n: skipped }) : '',
      grow: grow ? t('school.report.rcGrowing', ' ({n} still growing)', { n: grow }) : '',
    });
    return `<tr><td>${strandLbl(n)}</td><td>${weeksCell}</td><td>${mean(did.map((q) => q.sc))}</td><td>${mean(did.map((q) => q.ow))}</td>` +
      `<td>${word(did.length / l.length)}</td></tr>`;
  }).join('');
  const intro = t('school.report.rcIntro', 'The Treehouse School, {date}. {done} of 36 weeks finished{skipped}. {mins} minutes of school in the last year.', {
    date: new Date().toLocaleDateString(loc(), { year: 'numeric', month: 'long', day: 'numeric' }),
    done: prog.done - prog.placed,
    skipped: prog.placed ? t('school.report.rcSkippedBlip', ', {n} skipped by the Feed Blip game', { n: prog.placed }) : '',
    mins: minutes(S, 400),
  });
  return `<div class="sr"><h1>${t('school.report.rcTitle', '{name}, {g} math report card', { name: esc(save.name), g: GRADE_NAMES[g] })}</h1><p>${intro}</p>` +
      `<table><tr><th>${t('school.report.rcThPart', 'Part of math')}</th><th>${t('school.report.rcThWeeks', 'Weeks passed')}</th><th>${t('school.report.rcThTests', 'Best tests, average')}</th><th>${t('school.report.rcThIdea', 'On the new idea itself')}</th><th>${t('school.report.rcThWord', 'In a word')}</th></tr>${rows}</table><h2>${t('school.report.rcStandards', 'Standards')}</h2><p>${[3, 2, 4, 5, 1,
        0].map((k) => `${standLbl(k)}: ${std.filter((x) => x[1] === k).length}`).join('. ')}.</p><table>${std.filter((x) => x[1]).map(([s, k]) => `<tr><td>${s.code}</td><td>${esc(s.plain ||
          s.kid || s.text || s.title || '')}</td><td>${standLbl(k)}</td></tr>`).join('') || `<tr><td>${t('school.report.rcNoneYet', 'Nothing finished yet.')}</td></tr>`}</table></div>`;
}
const STRAND = { number: 'Counting and place value', facts: 'Number facts', addsub: 'Adding and subtracting', muldiv: 'Multiplying and dividing', fractions: 'Fractions', decimals: 'Decimals',
  measure: 'Measuring', time: 'Time', money: 'Money', geometry: 'Shapes and space', data: 'Graphs and data', algebra: 'Patterns and unknowns' };
export function printNow(html) {
  let e = document.getElementById('printme');
  if (!e) { e = document.createElement('div'); e.id = 'printme'; document.body.append(e); }
  e.innerHTML = html;
  document.body.classList.add('printing');
  const done = () => { document.body.classList.remove('printing'); removeEventListener('afterprint', done); };
  addEventListener('afterprint', done);
  try { window.print(); } catch { done(); }
  setTimeout(done, 60000);
}
