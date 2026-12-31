// school.js: the way through school. The door, the year map, a school day, tests and prizes.
//   import('./school/school.js').then((m) => m.open(() => map()))
import { sceneOf, together } from './scene.js';
import { G } from '../core.js';
import { ui, $, esc, I } from '../ui.js';
import { t } from '../i18n.js';
import { cur, saveNow, getBrain } from '../save.js';
import { sfx, stopMusic, hush as hushGame } from '../audio.js';
import * as M from '../models.js';
import * as st from './state.js';
import { load, week, weeks, GRADE_NAMES } from './plan.js';
import { dayDots, nowIs, dayPlan, outPlan, extraPlan, puzzlePlan, reteachPlan, lesson } from './days.js';
import { link } from './facts.js';
import { findPuzzles, puzzleOf, puzzleTitle, older } from './extra.js';
import { Player, STOP, hooks, ASK } from './player.js';
import { classroom } from './room.js';
import { cast } from './gen.js';
import { voice, loadVoices, hush } from './voice.js';
import { line } from './lines.js';
import { styles } from './css.js';
import { GEM } from './juice.js';
import { treeSvg, badge, partSvg, partName, spot, HEIGHT, piece, SPROUT } from './map.js';
import { PAY } from './ask.js';
import { guard } from './taps.js';

export const school = { S: null, room: null, pl: null, back: null, at: '' };
const DAY_PAY = 25, PASS_PAY = 30, EXTRA_PAY = 10; // gems for a day of school, for a test he beat, for practice nobody asked for
const save = () => saveNow();
const state = () => st.schoolOf(cur());
const wait = (s) => new Promise((r) => setTimeout(r, s * 1000 * Math.min(1, voice.pace)));

// ---------- the door ----------
export async function open(back, o = {}) {
  school.back = back || school.back;
  ui.fade(true);
  await wait(0.28);
  hushGame();
  stopMusic();
  await styles();
  const s = cur(), S = (school.S = state());
  voice.on = !!s.set.voice;
  link.brain = getBrain(); // one record of number facts for the school and the islands
  cast.hero = s.name || null;
  cast.pet = s.pet ? M.PETS[s.pet]?.name || M.PETS[s.pet]?.n || null : null;
  loadVoices();
  await Promise.all([load(Math.max(0, S.g)), S.g > 0 && load(S.g - 1), findPuzzles()]);
  document.body.classList.add('at-school');
  await teacher();
  school.room = await classroom().catch((e) => { console.warn('no classroom', e.message); return { mood() {}, burp() {}, lookAt() {}, leave() {} }; }); // the lesson works without a stage
  clock(true);
  if (o.trip) tripEnd(o.trip); else if (o.find) startPlacement(); else if (S.g < 0) await firstTime(); else if (o.start && nowIs(S) && !st.gradeProgress(S, S.g).finished) startDay(S.now.id, S.now.d); else home(true);
  ui.fade(false);
}
// The Professor with his brain switched on (js/teacher). Everything works without it: then "Help me" shows our own steps.
async function teacher() {
  try {
    const t = await import('../teacher/talk.js'), about = () => ({ hero: cur()?.name || '', grade: Math.max(0, school.S.g) });
    if (!hooks.help) t.plugInto(hooks, { about, hush });
    t.classroom.now = () => (school.room?.on && document.querySelector('.sc') ? { host: document.querySelector('.sc'), teacher: school.room.guest() } : null);
    hooks.ask = t.canAsk() ? () => askMe(t, about()) : null;
  } catch (e) { console.warn('no talking teacher', e.message); }
}
export const askMe = (t, ctx) => { hush(); G.paused = true; t.openTalk({ mode: 'ask', ctx, onClose: () => { G.paused = false; } }); };
export async function leave() {
  import('../teacher/talk.js').then((t) => { t.classroom.now = null; }).catch(() => {});
  clock(false);
  school.pl?.quit();
  school.pl = null;
  hush();
  school.room?.leave();
  document.body.classList.remove('at-school');
  saveNow(true);
  const b = school.back;
  ui.screen(null);
  b?.();
}
// Counts the minutes he is really doing school: the page is open and he touched something lately.
let tick = 0, touched = 0;
const onTouch = () => (touched = Date.now());
function clock(on) {
  clearInterval(tick);
  removeEventListener('pointerdown', onTouch, true);
  if (!on) return;
  onTouch();
  addEventListener('pointerdown', onTouch, true);
  tick = setInterval(() => { if (!document.hidden && Date.now() - touched < 90000) st.addTime(school.S, 10); }, 10000);
}
const page = (html) => ui.screen(html, 'school');
// A screen with the teacher on the left and a paper card on the right, like a lesson, but for buttons and prizes.
function stand(html, cls = '') {
  page(`<div class="sc ${cls}"><div class="sc-top"><button class="sc-ic" id="out" aria-label="${t('school.back', 'Back')}">${I.left}</button>` +
    `${weekStars()}${hooks.ask ? `<button class="sc-ic sc-askme" id="askme" aria-label="${t('school.askProf', 'Ask the Professor')}">${ASK}</button>` : ''}</div><div class="sc-bub" hidden><p></p>` +
      `</div><main class="sc-card">${/class="fin/.test(html) ? '<div class="sunray"></div>' : ''}${html}</main></div>`);
  $('#out').onclick = () => leave();
  if (hooks.ask) $('#askme').onclick = () => hooks.ask();
  guard($('.sc')).turned(); // the page before turned by itself, maybe under his finger
}
// A star for every school day of this week. It fills when he was here. Nothing to see before the first day.
function weekStars() {
  const S = school.S, l = S.g < 0 ? [] : st.thisWeek(S).filter((d) => d.school || d.secs > 60), n = l.filter((d) => d.secs > 60).length;
  return l.length ? `<div class="sc-days" role="img" aria-label="${t('school.weekStars', `${n} of ${l.length} stars this week`, { n, total: l.length })}">${l.map((d) => `<i class="${d.secs > 60 ? 'did' : ''} ${d.today ? 'today' : ''}">${I.star}</i>`).join(
    '')}</div>` : '';
}
// The teacher says something on a screen that is not a lesson.
async function talk(text, o = {}) {
  const b = document.querySelector('.sc-bub'), who = o.who || 'prof';
  if (!b) return;
  const { speak, wordsOf } = await import('./voice.js');
  b.className = `sc-bub ${who} pop`;
  b.hidden = false;
  const p = b.querySelector('p');
  p.innerHTML = wordsOf(text).map((w) => `<span>${esc(w)}</span>`).join(' ');
  const spans = [...p.children];
  school.room.mood(o.mood || 'talk', who);
  await speak(text, { who, onWord: (i) => spans.forEach((x, k) => x.classList.toggle('now', k === i)) });
  school.room.mood('idle', who);
}

// ---------- the year map ----------
export function home(first) {
  const S = school.S, id = st.current(S) || S.at, g = S.g, list = weeks(g), prog = st.gradeProgress(S, g);
  school.at = 'home';
  school.room.bossGo?.();
  saveNow();
  const mark = (w) => (st.isDone(S, w) ? 'done' : w === id ? 'now' : st.growing(S, w) ? 'grow' : 'open');
  stand(`<div class="treebox">${treeSvg(list, { state: mark, puzzle: puzzleMark })}</div><div class="today">${todayBar(id)}</div>`, 'sc-home');
  const box = $('.treebox'), i = Math.max(0, list.findIndex((w) => w.id === id)), part = school.newPart?.g === g ? school.newPart.i : null;
  school.newPart = null;
  for (const n of box.querySelectorAll('.tnode')) n.onclick = () => { sfx('click'); weekSheet(n.dataset.w); };
  for (const n of box.querySelectorAll('.tpuz')) n.onclick = () => { sfx('click'); startPuzzle(n.dataset.w); };
  $('#start').onclick = () => { const w = $('#start').dataset; prog.finished ? certificate(g) : startDay(w.w, +w.d); };
  if (part != null) grow(box, part, i); else { box.scrollTop = scrollFor(box, spot(i).y); if (first) talk(line('hello'), { mood: 'cheer' }); }
}
// The Monster Puzzle of a week hangs next to it from day 4 on: gold once it is solved.
const puzzleMark = (id) => { const S = school.S, r = st.peek(S, id); return (r.s >= 2 || r.s === 1 && r.d >= 4) && puzzleOf(id) ? (S.pz?.[id] ? 'done' : 'open') : null; };
const scrollFor = (box, y) => Math.max(0, (y / HEIGHT) * box.querySelector('svg').clientHeight - box.clientHeight * 0.46);
// The part he just won flies in and lands on the treehouse. Then the path leads up to the next idea.
async function grow(box, part, next) {
  const e = box.querySelector(`.tpart[data-part="${part}"]`), full = part % 6 === 5, on = () => document.contains(box);
  box.scrollTop = scrollFor(box, spot(part - (part % 6)).y - 330);
  if (e) {
    e.classList.add('drop');
    await wait(0.75);
    if (!on()) return;
    sfx('crate');
    e.closest('g[transform]').classList.add('shine');
    confetti();
  }
  school.room.burp(full ? 1.6 : 0.9);
  await Promise.all([talk(line(full ? 'cabin' : 'badge'), { mood: 'cheer' }), wait(full ? 2.6 : 1.9)]);
  if (on()) box.scrollTo({ top: scrollFor(box, spot(next).y), behavior: 'smooth' });
}
// Under the tree: which idea it is, how far he is this week, and one big button.
function todayBar(id) {
  const S = school.S, w = week(id), prog = st.gradeProgress(S, w.grade), now = nowIs(S);
  if (prog.finished) return `<div class="tw"><b>${t('school.gradeFinished', `${GRADE_NAMES[w.grade]} is finished!`, { grade: GRADE_NAMES[w.grade] })}</b></div><button class="btn sun" id="start" data-w="${id}" data-d="0">${I.star} ${t('school.myCertificate', 'My certificate')}</button>`;
  return `<div class="tw"><b>${esc(w.title)}</b><div class="dots5" role="img" aria-label="${t('school.dayOf5', `Day ${now.d} of 5`, { d: now.d })}">${dayDots(now, I.check)}</div></div>` +
    `<button class="btn go" id="start" data-w="${id}" data-d="${now.d}">${I.play} ${now.mid ? t('school.goOn', 'Go on') : esc(now.n)}</button>`;
}
// Touching a week on the tree: what it is about, start it, or prove he knows it.
function weekSheet(id) {
  const S = school.S, w = week(id), done = st.isDone(S, id), now = id === st.current(S), old = document.querySelector('.wsheet');
  old?.remove();
  const e = document.createElement('div');
  e.className = 'wsheet';
  const r = st.peek(S, id);
  const btn = (i, cls, name) => `<button class="btn ${cls}" id="${i}">${name}</button>`, puz = puzzleMark(id);
  const more = st.growing(S, id) && !now; // he went on, but he may look at it again whenever he likes
  const list = done ? [btn('wex', 'go', t('school.extraPractice', 'Extra practice')), btn('wgo', 'soft', t('school.playAgain', 'Play it again'))] : more ? [btn('wgo', 'go', t('school.lookAgain', 'Look again'))] : [now ? btn('wgo', 'go', t('school.start', 'Start')) : '', btn('wout', 'soft', t('school.knowAlready', 'I already know this'))];
  e.innerHTML = `<div class="wpaper"><button class="wx" aria-label="${t('school.close', 'Close')}">×</button>${done ? badge(w.week - 1, 104) : more ? `<svg class="wgrow" viewBox="-30 -32 60 60">${SPROUT}</svg>` : `<div class="wnum">${w.week}</div>`}<h2>${esc(w.title)}</h2>` +
    `<p>${esc(w.big)}</p>${more ? `<p class="wsc">${t('school.stillGrowing', 'Still growing. It comes back in warm-ups.')}</p>` : r.sc ? `<p class="wsc">${t('school.bestTest', `Best test: ${r.sc} of 100`, { sc: r.sc })}</p>` : ''}<div class="wbtn">${list.join('')}${puz ? btn('wpz', 'sun', t('school.puzzleBtn', `Puzzle: ${esc(puzzleTitle(id))}`, { title: puzzleTitle(id) })) : ''}</div></div>`;
  $('.sc-card').append(e);
  e.onclick = (ev) => { if (ev.target === e || ev.target.closest('.wx')) e.remove(); };
  const go = e.querySelector('#wgo'), out = e.querySelector('#wout');
  if (go) go.onclick = () => startDay(id, done ? 2 : Math.min(5, r.d));
  if (out) out.onclick = () => testOut(id);
  if (e.querySelector('#wex')) e.querySelector('#wex').onclick = () => extraPractice(id);
  if (e.querySelector('#wpz')) e.querySelector('#wpz').onclick = () => startPuzzle(id);
}

// ---------- a school day ----------
function player(w, o = {}) {
  const S = school.S;
  const host = page('<div class="host"></div>').querySelector('.host');
  host.style.cssText = 'position:absolute;inset:0';
  const got = { gems: 0 }; // what he won in this lesson, for the page at the end
  const pl = (school.pl = new Player(host, {
    room: school.room, week: w,
    ...(o.silent ? {} : { gems: () => cur().gems, earn: (n) => { got.gems += n; cur().gems += n; return cur().gems; } }),
    best: (id) => st.sprintBest(S, id), sprintDone: (id, n) => { const r = st.sprintDone(S, id, n); save(); return r; },
    facts: () => S, raced: (n) => { for (let i = 0; i < n; i++) st.counted(S, 3); save(); },
    on: { home: () => stopHere(pl), answer: (r) => { if (!o.silent) record(r); o.answer?.(r); }, step: (i) => o.step?.(i) },
  }));
  pl.got = got;
  return pl;
}
function record(r) {
  const S = school.S;
  if (!r.week) return;
  st.answered(S, r.week, r.first, r.first ? null : { why: r.why, ask: r.p.ask, given: r.given, ans: typeof r.p.ans === 'object' ? t('school.thePicture', 'the picture') : r.p.ans }, Date.now(), r.part === 'extra' ? 2 : 0);
  if (st.growing(S, r.week)) { if (r.part === 'warm' || r.part === 'review') st.growAnswer(S, r.week, r.first && !r.helped); } // on day 4 the review is the warm-up
  else if (r.part === 'review' || r.part === 'extra') st.reviewed(S, r.week, r.first && !r.helped);
  save();
}
// The house button in a lesson: ask first, a small finger lands anywhere.
function stopHere(pl) {
  if (document.querySelector('.wsheet')) return;
  const e = document.createElement('div');
  e.className = 'wsheet';
  e.innerHTML = `<div class="wpaper"><h2>${t('school.stopTitle', 'Stop for now?')}</h2><p>${t('school.stopBody', 'Next time we go on right here.')}</p><div class="wbtn"><button class="btn go">${t('school.keepGoing', 'Keep going')}</button><button class="btn soft">${t('school.stop', 'Stop')}</button></div></div>`;
  pl.card.append(e);
  const [a, b] = e.querySelectorAll('.btn');
  a.onclick = () => e.remove();
  b.onclick = () => pl.quit();
}
export async function startDay(id, day) {
  hush();
  sfx('gem');
  const S = school.S, need = day === 1 && !st.isDone(S, id) ? st.needFirst(S, id) : [];
  if (need.length) { offerNeed(id, need[0]); return; }
  const w = lesson(id), mid = st.midOf(S, id, day), plan = dayPlan(S, id, day, mid?.seed ?? `${st.dayNo()}-${st.peek(S, id).k || 0}-${st.peek(S, id).n}`, mid || {});
  const from = mid && mid.at < plan.steps.length && mid.res.every(([i]) => plan.steps[i]?.p) ? { at: mid.at, results: mid.res.map((q) => unpack(plan, q)) } : {};
  const now = (S.mid = { id, day, ...plan.made, at: from.at || 0, res: from.at ? mid.res : [], t: Math.floor(Date.now() / 1000) });
  const pl = player(w, {
    step: (i) => { now.at = i; now.t = Math.floor(Date.now() / 1000); save(); },
    answer: (r) => { now.res.push([r.step, r.ok ? 1 : 0, r.first ? 1 : 0, r.tries, st.short(r.given, 40), r.why]); now.at = r.step + 1; save(); },
  });
  school.at = `day${day}`;
  if (day === 5) school.room.boss?.(w.week);
  if (from.at) pl.say(line('resume')).catch(() => {});
  const res = await pl.run(plan, from);
  if (res.left) { home(); return; }
  S.dn = [st.dayNo(), (S.dn?.[0] === st.dayNo() ? S.dn[1] : 0) + 1];
  if (day === 5) { await testEnd(pl, w, res, 'boss'); return; }
  st.finishDay(S, id, day);
  const own = st.growDay(S, plan.made.grow);
  nowIs(S);
  pay(pl, DAY_PAY);
  warmEgg(2);
  saveNow(true);
  await dayEnd(pl, w, res, { title: plan.title, egg: 2, own });
}
// An answer from before the break, with its problem again.
const unpack = (plan, [i, ok, first, tries, given, why]) => { const s = plan.steps[i]; return { ok: !!ok, first: !!first, tries, given, why, helped: false, twin: null, p: s.p, week: s.week,
  part: s.part, own: s.own, step: i }; };
const pay = (pl, n) => { cur().gems += n; pl.got.gems += n; };
const warmEgg = (n) => { const e = cur().egg; e.warm = Math.min(30, (e.warm || 0) + n); };
// What he won just now: gems, and how warm the egg got. more: how much warmer the egg is than before.
function haul(gems, more) {
  const w = cur().egg.warm || 0;
  return `<div class="haul"><div>${GEM}+${gems}</div><div class="egg ${w >= 30 ? 'full' : ''}">${I.egg}<div class="bar" role="img" aria-label="${t('school.eggPercent', `Egg is ${Math.round((w / 30) * 100)} percent ready`, { pct: Math.round((w / 30) * 100) })}">` +
    `<i data-to="${(w / 30) * 100}" style="width:${(Math.max(0, w - more) / 30) * 100}%"></i></div></div></div>`;
}
const fillEgg = () => requestAnimationFrame(() => requestAnimationFrame(() => { for (const i of document.querySelectorAll('.haul .bar i')) i.style.width = `${i.dataset.to}%`; }));
// title: the name of what he finished. own: ideas that were growing and are his now.
async function dayEnd(pl, w, res, { title, egg = 0, own = [] }) {
  school.at = 'end';
  const minutes = Math.max(1, Math.round(res.secs / 60)), stats = [[res.asked, t(res.asked === 1 ? 'school.stat.problem' : 'school.stat.problems', res.asked === 1 ? 'problem' : 'problems')], ...(res.unstuck ? [[res.unstuck,
    t(res.unstuck === 1 ? 'school.stat.timeUnstuck' : 'school.stat.timesUnstuck', res.unstuck === 1 ? 'time unstuck' : 'times unstuck')]] : []), ...(res.sprint ? [[res.sprint.n, t(res.sprint.n === 1 ? 'school.stat.zoomSnack' : 'school.stat.zoomSnacks', res.sprint.n === 1 ? 'zoom snack' : 'zoom snacks')]] : []), [minutes, t(minutes === 1 ? 'school.stat.minute' : 'school.stat.minutes', minutes === 1 ? 'minute' : 'minutes')]];
  sfx('win');
  school.room.burp(1.3);
  stand(`<div class="fin"><h2>${t('school.doneTitle', `${title}: done!`, { title })}</h2>${own.map((id) => `<div class="ripe"><svg viewBox="-30 -32 60 60">${SPROUT}</svg><b>${esc(week(id).title)}</b> ${t('school.isYoursNow', 'is yours now!')}</div>`).join('')}<div class="nums">${stats.map(([n, lbl]) => `<div>` +
    `<b>${n}</b>${lbl}</div>`).join('')}</div>${haul(pl.got.gems, egg)}<div class="wbtn"><button class="btn go huge2" id="trip">${I.play} ${t('school.fieldTrip', 'Field Trip!')}</button>` +
      `<button class="btn soft sm" id="ok">${t('school.toTree', 'To the tree')}</button></div></div>`);
  fillEgg();
  $('#ok').onclick = () => home();
  $('#trip').onclick = () => fieldTrip(w.id);
  if (own.length) school.newPart = { g: week(own[0]).grade, i: week(own[0]).week - 1 }; // its piece of the treehouse, too
  await wait(1.6);
  await talk(line(own.length ? 'grown' : 'dayend'), { mood: 'cheer' });
}
// Ten fresh problems from a week he finished. No test, just more of it.
export async function extraPractice(id) {
  hush();
  await load(week(id).grade);
  const w = lesson(id), pl = player(w);
  school.at = 'day0';
  const res = await pl.run(extraPlan(school.S, id));
  if (res.left) { home(); return; }
  pay(pl, EXTRA_PAY);
  saveNow(true);
  await dayEnd(pl, w, res, { title: t('school.extraPracticeTitle', 'Extra practice') });
}
export async function startPuzzle(id) {
  hush();
  await load(week(id).grade);
  const S = school.S, w = lesson(id), pl = player(w, { silent: true });
  school.at = 'day0';
  const res = await pl.run(puzzlePlan(w, puzzleOf(id, S.pz?.[id] || 0), puzzleTitle(id), S.pz?.[id] || 0));
  if (res.left) { home(); return; }
  const won = res.results.some((r) => r.ok), first = won && !S.pz?.[id];
  if (won) S.pz = { ...(S.pz || {}), [id]: (S.pz?.[id] || 0) + 1 };
  const gems = first ? 15 : won ? 6 : 2;
  cur().gems += gems;
  saveNow(true);
  puzzleEnd(id, won, gems);
}
// After a puzzle: one size up for a child who wants more, or another kind he knows from earlier weeks.
function puzzleEnd(id, won, gems) {
  const list = older(id, 3);
  school.at = 'end';
  stand(`<div class="fin"><h2>${won ? t('school.crackedIt', 'You cracked it!') : t('school.toughOne', 'Tough one!')}</h2><svg class="pzl" viewBox="-36 -36 72 72">${piece(won ? 'done' : '')}</svg>${haul(gems, 0)}<div class="wbtn">` +
    `<button class="btn go huge2" id="up">${won ? t('school.oneMoreHarder', 'One more, harder!') : t('school.tryAnother', 'Try another one')}</button><button class="btn soft sm" id="ok">${t('school.toTree', 'To the tree')}</button>` +
      `</div>${list.length ? `<div class="wbtn more"><p>${t('school.or', 'or')}</p>${list.map((q) => `<button class="btn soft sm" data-pz="${q.week}">${esc(q.name)}</button>`).join('')}</div>` : ''}</div>`);
  $('#up').onclick = () => startPuzzle(id);
  $('#ok').onclick = () => home();
  for (const b of document.querySelectorAll('[data-pz]')) b.onclick = () => startPuzzle(b.dataset.pz);
  if (won) { sfx('win'); confetti(); school.room.burp(1.2); }
  talk(line(won ? 'puzzle' : 'puzzleno'), { mood: won ? 'cheer' : 'comfort' });
}
export async function fieldTrip(id) {
  hush();
  const f = await import('./field.js');
  school.room?.leave();
  document.body.classList.remove('at-school');
  clock(false);
  f.start(id, (score) => open(school.back, { trip: score && { ...score, id } }));
}

// Back from a Field Trip: what it brought home. When the egg is full, that comes first.
function tripEnd({ r, n, gems = 0, warm = 0, id }) {
  const S = school.S, next = st.current(S), full = (cur().egg.warm || 0) >= 30;
  const more = S.set.mins >= 30 && next && !(S.dn?.[0] === st.dayNo() && S.dn[1] >= 2); // Dad asked for about two school days a day
  school.at = 'tripend';
  const list = [full ? `<button class="btn go huge2" id="egg">${t('school.hatchEgg', 'Hatch the egg!')}</button>` : '', `<button class="btn ${full ? 'soft sm' : more ? 'soft' : 'go huge2'}" id="ok">${t('school.toTree', 'To the tree')}</button>`,
    more && !full ? `<button class="btn go" id="more">${t('school.oneMoreDay', 'One more school day')}</button>` : ''];
  stand(`<div class="fin"><h2>${t('school.whatATrip', 'What a trip!')}</h2><div class="nums"><div><b>${n}</b>${t('school.monsterQuestions', 'monster questions')}</div><div><b>${r}</b>${t('school.rightFirstTime', 'right the first time')}</div></div>${haul(gems, warm)}<div class="wbtn">${list.join('')}</div></div>`);
  fillEgg();
  $('#ok').onclick = () => home();
  if (full) $('#egg').onclick = () => leave(); // the map hatches a full egg by itself
  if ($('#more')) $('#more').onclick = () => startDay(next, Math.min(5, st.peek(S, next).d));
  sfx('win');
  talk(line('tripend'), { mood: 'cheer' });
}

// ---------- tests ----------
async function testEnd(pl, w, res, kind) {
  const S = school.S, right = res.results.filter((r) => r.ok).length, misses = res.results.filter((r) => !r.ok), n = res.results.length;
  const out = st.testDone(S, w.id, { r: right, n, kind: kind === 'boss' && st.isUnit(w) ? 'unit' : kind, ...st.tally(res.results, w.id), misses: misses.map((m) => ({ ask: m.p.ask, given: m.given,
    ans: typeof m.p.ans === 'object' ? t('school.thePicture', 'the picture') : m.p.ans })) });
  nowIs(S);
  if (school.room.hasBoss) { // the boss burps as big as the score
    pl.hushed();
    await finale(right, n);
  }
  school.at = out.pass ? 'passed' : 'notyet';
  if (out.pass) school.newPart = { g: w.grade, i: w.week - 1 };
  const gems = right * PAY + (kind === 'out' ? (out.pass ? 10 : 0) : DAY_PAY + (out.pass ? PASS_PAY : 0));
  cur().gems += gems;
  warmEgg(out.pass ? 6 : 2);
  saveNow(true);
  if (out.pass) { await prize(w, right, n, kind, gems); return; }
  if (kind === 'out') {
    stand(`<div class="fin"><h2>${esc(w.title)}</h2><p>${t('school.knowOf', `You know ${right} of ${n} already. The rest will be fun to learn.`, { right, n })}</p>${haul(gems, 2)}<div class="wbtn"><button class="btn go" id="ok">${t('school.toTree', 'To the tree')}</button></div></div>`);
    fillEgg();
    $('#ok').onclick = () => home();
    await talk(line('outno'));
    return;
  }
  if (out.grow) { await goOn(w, right, n, misses, gems); return; }
  const low = right / n < 0.5;
  stand(`<div class="fin"><h2>${soFar(right, n)}</h2>${meter(right, n)}<p>${out.ownIdea &&
    right / n >= st.PASS ? t('school.stillKnowOld', 'You still know the older ideas. The new one wants one more look.') : `${t('school.monsterHungry', 'The monster is still hungry!')} ${low ? t('school.lookTogether', 'Let us look at these together.') : t('school.fewMoreLook', 'A few of these want one more look.')}`}</p>${haul(gems, 2)}` +
      `<div class="wbtn"><button class="btn go huge2" id="ok">${t('school.showMe', 'Show me')}</button></div></div>`);
  fillEgg();
  $('#ok').onclick = () => reteach(w, misses);
  school.room.mood('clap', 'prof', 2);
  await talk(line(low ? 'tough' : 'notyet'), { mood: 'comfort' });
}
const soFar = (right, n) => (right > 2 ? t('school.ofNAlready', `${right} of ${n} already!`, { right, n }) : t('school.toughOneShort', 'That was a tough one!'));
// The second time around he goes on with the next idea. This one keeps growing in the warm-ups.
async function goOn(w, right, n, misses, gems) {
  const year = st.gradeProgress(school.S, w.grade).finished;
  stand(`<div class="fin"><h2>${soFar(right, n)}</h2>${meter(right, n)}<div class="ripe"><svg viewBox="-30 -32 60 60">${SPROUT}</svg><b>${esc(w.title)}</b> ${t('school.stillGrowingSuffix', 'is still growing.')}</div>` +
    `<p>${t('school.keepInWarmups', 'We will keep practicing this one in warm-ups.')}</p>${haul(gems, 2)}<div class="wbtn"><button class="btn go huge2" id="ok">${t('school.onWeGo', 'On we go!')}</button><button class="btn soft sm" id="see">${t('school.showMeFirst', 'Show me first')}</button></div></div>`);
  fillEgg();
  $('#ok').onclick = () => (year ? certificate(w.grade) : home());
  $('#see').onclick = () => reteach(w, misses);
  school.room.mood('clap', 'prof', 2);
  await talk(line('grow'), { mood: 'cheer' });
}
// The paper drops away, the camera goes to the monster, and out comes one big burp with the score in it.
async function finale(right, n) {
  const box = document.querySelector('.sc'), b = document.createElement('div');
  box.classList.add('star');
  school.room.closeUp(true);
  await wait(0.75);
  school.room.bossBurp(right / n);
  b.className = 'sc-score';
  b.innerHTML = right ? `<b>${right}</b> ${t('school.rightExclaim', 'right!')}` : t('school.burp', 'BURP!');
  box.append(b);
  await Promise.race([wait(1.7 + right / n), new Promise((ok) => { box.onclick = ok; })]); // a tap goes on
  school.room.closeUp(false);
}
const meter = (r, n) => `<div class="meter">${Array.from({ length: n }, (_, i) => `<i class="${i < r ? 'on' : ''}"></i>`).join('')}</div>`;
async function reteach(w, misses) {
  hush();
  school.at = 'reteach';
  const pl = player(w);
  const plan = reteachPlan(w, misses);
  await pl.say(line('again')).catch(() => {});
  const res = await pl.run(plan);
  saveNow(true);
  if (res.left) { home(); return; }
  const on = st.growing(school.S, w.id) ? t('school.warmupReturns', 'This idea will be back in your warm-ups.') : t('school.weekOnceMore', 'Next time we do this week once more, with new numbers. Then you beat the test.');
  stand(`<div class="fin"><h2>${t('school.wentBetter', 'That went better!')}</h2><p>${on}</p>${pl.got.gems ? haul(pl.got.gems, 0) : ''}<div class="wbtn">` +
    `<button class="btn sun" id="trip">${I.play} ${t('school.fieldTrip', 'Field Trip!')}</button><button class="btn soft" id="ok">${t('school.backToTree', 'Back to the tree')}</button></div></div>`);
  $('#ok').onclick = () => home();
  $('#trip').onclick = () => fieldTrip(w.id);
  await talk(line('dayend'), { mood: 'cheer' });
}
async function prize(w, right, n, kind, gems) {
  const S = school.S, i = w.week - 1, prog = st.gradeProgress(S, w.grade);
  sfx('win');
  school.room.burp(1.6);
  const testLbl = kind === 'out' ? t('school.youKnowIt', 'You know it!') : `${st.isUnit(w) ? t('school.unitTest', 'Unit Test') : t('school.bossTest', 'Boss Test')} ${t('school.beaten', 'beaten!')}`;
  stand(`<div class="fin prize"><h2>${testLbl}</h2>${meter(right, n)}<div class="sc-won"><div class="b1">${badge(i,
    150)}<small>${esc(w.title)}</small></div><div class="b2">${partSvg(i, 190)}<small>${esc(partName(i))} ${t('school.treehousePart', 'for your treehouse')}</small></div></div>${haul(gems, kind === 'out' ? 0 : 6)}<div class="wbtn">` +
      `<button class="btn go huge2" id="ok">${prog.finished ? t('school.wow', 'Wow!') : t('school.upTree', 'Up the tree!')}</button>${kind === 'out' ? '' : `<button class="btn sun" id="trip">${I.play} ${t('school.fieldTrip', 'Field Trip!')}</button>`}</div></div>`);
  fillEgg();
  confetti();
  $('#ok').onclick = () => (prog.finished ? certificate(w.grade) : home());
  const t = $('#trip');
  if (t) t.onclick = () => fieldTrip(w.id);
  await wait(1.8);
  await talk(line(kind === 'out' ? 'outyes' : 'passed'), { mood: 'cheer' });
}
export function confetti() {
  const e = document.createElement('div');
  e.className = 'conf';
  e.innerHTML = Array.from({ length: 36 }, (_, i) => `<i style="left:${(i * 37) % 100}%;background:${['#ff5a3c', '#ffc628', '#2cc36b', '#2f9bff',
    '#8a5cff'][i % 5]};animation-delay:${(i % 9) * 0.09}s;animation-duration:${1.7 + (i % 5) * 0.25}s"></i>`).join('');
  document.querySelector('.sc')?.append(e);
  setTimeout(() => e.remove(), 4200);
}
export async function testOut(id) {
  hush();
  const w = lesson(id), pl = player(w);
  school.at = 'out';
  const res = await pl.run(outPlan(school.S, id));
  if (res.left) { home(); return; }
  await testEnd(pl, w, res, 'out');
}
// A week that went badly twice: firm up what it stands on first.
function offerNeed(id, need) {
  const w = week(need);
  school.at = 'need';
  stand(`<div class="fin"><h2>${t('school.warmUpFirst', 'Warm up first?')}</h2><p>${esc(week(id).title)} ${t('school.warmUpHintRest', 'gets much easier after a quick look at')} <b>${esc(w.title)}</b>.</p><div class="wbtn">` +
    `<button class="btn go" id="ok">${t('school.warmUp', 'Warm up')}</button><button class="btn soft" id="no">${t('school.noGoOn', 'No, go on')}</button></div></div>`);
  $('#ok').onclick = () => startWarm(id, need);
  $('#no').onclick = () => { for (const n of st.needFirst(school.S, id)) st.warmed(school.S, id, n); startDay(id, 1); };
  talk(line('need'));
}
async function startWarm(id, need) {
  hush();
  await load(week(need).grade);
  const S = school.S, w = lesson(need), pl = player(w), plan = dayPlan(S, need, 1);
  school.at = 'warm';
  const res = await pl.run({ ...plan, steps: plan.steps.filter((s) => s.t !== 'explain') });
  if (res.left) { home(); return; }
  const r = st.rec(S, need), good = res.asked && res.right / res.asked >= 0.7;
  if (good) st.grown(S, need); else r.s = Math.max(r.s, st.LEARNING);
  st.warmed(S, id, need);
  st.goTo(S, id);
  pay(pl, EXTRA_PAY);
  saveNow(true);
  await dayEnd(pl, w, res, { title: t('school.warmUpTitle', 'Warm-up') });
}
export async function certificate(g) {
  const { certificateHtml, printNow } = await import('./report.js');
  school.at = 'certificate';
  stand(`<div class="fin">${certificateHtml(cur().name, g, school.S)}<div class="wbtn">${g < 5 ? `<button class="btn go" id="ok">${t('school.onToGrade', `On to ${GRADE_NAMES[g + 1]}!`, { grade: GRADE_NAMES[g + 1] })}</button>` : `<button class="btn go" id="ok">${t('school.backToTree', 'Back to the tree')}</button>`}<button class="btn soft" id="pr">${t('school.print', 'Print')}</button></div></div>`);
  confetti();
  $('#pr').onclick = () => printNow(certificateHtml(cur().name, g, school.S));
  $('#ok').onclick = async () => { if (g < 5) { ui.fade(true); await load(g + 1); st.pickGrade(school.S, g + 1); ui.fade(false); } home(true); };
  school.room.burp(1.6);
  await wait(1.4);
  await talk(line('grade'), { mood: 'cheer' });
}

// ---------- the very first visit ----------
async function firstTime() {
  school.at = 'first';
  stand(`<div class="fin first"><h2>${t('school.treehouseSchool', 'The Treehouse School')}</h2><div class="hungry">` + together(sceneOf({ story: true, ask: 'Blip has a donut.' })) +
    `</div><p>${t('school.placementGame', 'First a little game. It shows the Professor where you start.')}</p><div class="wbtn"><button class="btn go huge2" id="play">${t('school.feedBlip', 'Feed Blip!')}</button></div><div class="gr"><p>${t('school.pickGrade', 'or pick a grade')}</p><div>` + ['K', 1, 2,
      3, 4, 5].map((g, i) => `<button class="btn soft sm" data-g="${i}">${g}</button>`).join('') + '</div></div></div>');
  $('#play').onclick = () => startPlacement();
  for (const b of document.querySelectorAll('[data-g]')) b.onclick = async () => { hush(); await load(+b.dataset.g); st.pickGrade(school.S, +b.dataset.g); home(true); };
  (async () => { await wait(0.9); school.room.burp(0.8); await talk(line('meet'), { mood: 'cheer' }); if (school.at === 'first') await talk(line('meet2'), { mood: 'point' });
    if (school.at === 'first') await talk(line('hi', 'blip'), { who: 'blip', mood: 'cheer' }); })();
}
export async function startPlacement() {
  hush();
  school.at = 'placement';
  const { placement } = await import('./placement.js');
  const pl = player(null, { silent: true }), res = await placement(pl, school.S);
  if (!res) { S_first(); return; }
  await Promise.all([load(res.grade), res.grade > 0 && load(res.grade - 1)]);
  saveNow(true);
  home();
  confetti();
  talk(line('placed'), { mood: 'cheer' });
}
const S_first = () => (school.S.g < 0 ? firstTime() : home());
export { STOP, G };
