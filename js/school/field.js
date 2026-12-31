// field.js: a Field Trip. One adventure island where the monsters ask this week's math, with a few older ideas mixed in.
//   start('2-13', back)   back({ r, n }) runs when the island is saved.   toQuestion(problem) turns any short problem into a monster question.
// How it works: while the trip is on, the game's Brain hands out school questions instead of its own. Rooms that need their own kind
// of numbers (bridges, rush crowds) still get them. When he leaves the island the Brain is itself again.
import { G } from '../core.js';
import { t } from '../i18n.js';
import { ui, I } from '../ui.js';
import { cur, getBrain, saveNow } from '../save.js';
import { SKILLS } from '../math.js';
import { startStage, stageState, leaveStage } from '../stage.js';
import { hush, music } from '../audio.js';
import { still, mathHtml } from './boards.js';
import { toQuestion, print, blocky } from './question.js';
import { fresh, tripGens } from './days.js';
import { rng, hashSeed } from './rand.js';
import * as st from './state.js';
import { week } from './plan.js';

const CALM = SKILLS.reduce((a, b) => (b.fast > a.fast ? b : a)).id; // the skill with the longest thinking time, so nobody hurries him

// ---------- the question card and the picture that helps ----------
const pic = (b, h) => (b ? `<div class="tripic" style="height:${h}px">${still({ ...b, hands: undefined })}</div>` : '');
function card(p, sub) {
  const long = p.ask.length > 40 || p.story, ask = mathHtml(blocky(p.ask));
  return `<div class="q ${long ? 'tale' : ''}"><button class="say" aria-label="${t('foes.ask.readAloud', 'Read it to me')}">${I.say}</button><div>${long ? `<p>${ask}</p>` : `<b>${ask}</b>`}${pic(p.b,
    innerHeight < 560 ? 62 : 104)}${sub ? `<small>${sub}</small>` : ''}</div><button class="bulb" aria-label="${t('foes.ask.showPicture', 'Show me a picture')}">${I.bulb}</button></div>`;
}
// One tap shows the first step. After two misses the whole answer.
function help(p, all) {
  const s = (all ? p.steps.at(-1) : p.steps[0]) || { say: p.say };
  return { html: pic(s.b || p.b, innerHeight < 560 ? 110 : 190), tip: s.say, v: [] };
}

const dress = (q, p) => Object.assign(q, { skill: CALM, card: (sub) => card(p, sub), help: (all) => help(p, all) });

// ---------- the trip ----------
let on = null;
export function start(id, back) {
  const S = st.schoolOf(cur()), w = week(id), B = getBrain(), r = rng(hashSeed(`${id}/${Date.now()}`)), { own, old } = tripGens(S, id), seen = new Set(), score = { r: 0, n: 0 };
  const lands = [0, 1, 2, 3, 4, 5].filter((k) => k === 0 || cur().stars[`${k - 1}-4`] != null), day = st.dayNo() + Object.values(S.trip || {}).reduce((a, b) => a + b, 0),
    land = lands[day % lands.length]; // another place every day
  let turn = 0;
  const ask = (n) => {
    for (let i = 0; i < 24; i++) {
      const l = old.length && ++turn % 6 === 0 ? old : own, g = l[Math.floor(r() * l.length)], p = g && fresh(g.g, r, seen), q = p && toQuestion(p, g.id, r, n === 3 ? 3 : 4);
      if (q && !(n === 3 && q.choices.length < 3)) return dress(q, p);
    }
    return null;
  };
  stop();
  const purse = cur().gems, nest = cur().egg.warm || 0; // to tell him at the end what the trip brought
  const mine = { next: B.next, record: B.record, ease: B.ease }, live = () => on && G.mode === 'stage' && (on.run == null || on.run === G.run);
  on = { B };
  const only = (o) => o?.fact || o?.skill || (o?.ops && o.ops.length === 1) || (o?.ops && o.ops[0] === 'place'); // rooms with their own numbers
  B.next = function (o = {}) { if (!live()) { stop(); return this.next(o); } return (!only(o) && ask(o.n)) || mine.next.call(this, o); };
  B.ease = function (p) { return p.school ? null : mine.ease.call(this, p); };
  B.record = function (p, res) {
    if (!p.school) return mine.record.call(this, p, res);
    const clean = !!res.ok && (res.tries || 1) === 1 && !res.helped && !res.rush;
    score.n++;
    if (clean) score.r++;
    const said = p.txt[res.picked];
    st.answered(S, p.id, clean, clean ? null : { why: p.school.slips.find((s) => print(s.v) === said)?.why, ask: p.school.ask, given: said, ans: p.txt[p.ans] }, Date.now(), 1);
    if (p.id !== id) st.reviewed(S, p.id, clean);
    return { clean, first: false };
  };
  ui.fade(true);
  setTimeout(() => {
    ui.screen(null);
    hush();
    startStage(land, 2 + (day % 3), { puzzle: ['soccer', 'stones', 'mine'][day % 3], layout: day % 4, trip: 1 });
    G.camera = 1;
    moreMonsters();
    on.run = G.run;
    ui.banner(t('school.fieldTrip', 'FIELD TRIP!'), w.title, 2600, 'gold');
    ui.fade(false);
  }, 280);
  const was = G.onStageDone;
  G.onStageDone = async () => {
    G.onStageDone = was;
    stop();
    S.trip = { ...(S.trip || {}), [id]: (S.trip?.[id] || 0) + 1 };
    cur().gems += 20;
    cur().egg.warm = Math.min(30, (cur().egg.warm || 0) + 5);
    saveNow(true);
    await new Promise((ok) => setTimeout(ok, 1700));
    done();
    back?.({ ...score, gems: Math.max(0, cur().gems - purse), warm: Math.max(0, (cur().egg.warm || 0) - nest) });
  };
  G.tripHome = () => { G.onStageDone = was; stop(); done(); back?.(null); };
}
// A trip is real practice: at least this many monsters, two at a time, in the rooms that have the fewest.
const MONSTERS = 19;
function moreMonsters() {
  const all = (q) => q.waves.reduce((a, b) => a + b, 0), rooms = G.S.R.filter((q) => q.waves?.length && !q.tut), S = stageState();
  let n = rooms.reduce((a, q) => a + all(q), 0);
  while (rooms.length && n < MONSTERS) { rooms.sort((a, b) => all(a) - all(b))[0].waves.push(2); n += 2; }
  if (S) S.total = Math.max(S.total, n);
}
function done() { G.tripHome = null; leaveStage(); music(null); }
// Gives the Brain its own thoughts back.
export function stop() {
  if (!on) return;
  for (const k of ['next', 'record', 'ease']) delete on.B[k];
  on = null;
}
export const onTrip = () => !!on;
