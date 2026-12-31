// player.js: plays a school day, one step at a time. The AI teacher uses the same player.
//   const pl = new Player(host, { room, week, on: { answer(result), step(i, n) } });
//   await pl.run(plan)      -> { asked, right, unstuck, results, sprint, left }  left: true when he went home early
//   await pl.play(step)     one step ({ t: 'say', say, b } and friends, see days.js)
//   await pl.problem(p, { help, quiet })   -> { ok, first, tries, given }
//   pl.show(spec)  pl.say(text, { who })  pl.next(label)  pl.quit()
import { sfx } from '../audio.js';
import { t } from '../i18n.js';
import { esc } from '../ui.js';
import { board, mathHtml, fits, boardSound } from './boards.js';
import { path } from './show.js';
import { spoken, same as SAME } from './gen/kit.js';
import { speak, hush, voice, prepare, wordsOf, wake } from './voice.js';
import { answerPad, choicePad } from './pad.js';
import { line, wordLine } from './lines.js';
import { problem } from './ask.js';
import { together, apart } from './scene.js';
import { sprint } from './sprint.js';
import { fly, gemsTo, middle, GEM } from './juice.js';
import { guard, wobble } from './taps.js';
import { thing } from './boards/things.js';
import { BADGES } from './map.js';

// Where something lies on the card, whatever little slide or shake is going on.
const placeIn = (e, card) => {
  let x = 0, y = 0;
  for (let q = e; q && q !== card; q = q.offsetParent) { x += q.offsetLeft; y += q.offsetTop; }
  return { x, y, w: e.offsetWidth, h: e.offsetHeight };
};
boardSound.play = sfx;
export const STOP = Symbol('left the lesson');
// The teacher who can talk plugs in here: help(player, p, given), blip(player, question). ask() is there only while a real AI is switched on.
export const hooks = { help: null, blip: null, ask: null };
const EAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9v6h4l6 5V4L7 9z" fill="currentColor"/><path d="M16 8.500a5 5 0 0 1 0 7M18.800 5.500a9 9 0 0 1 0 13" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round"/></svg>';
const BULB = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a7 7 0 0 1 4 12.700V17H8v-2.300A7 7 0 0 1 12 2z" fill="#ffd23f" stroke="#1c2340" stroke-width="1.600"/><path d="M8.500 19h7M10 21.500h4" stroke="#1c2340" stroke-width="2" stroke-linecap="round"/></svg>';
export const ASK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 4h18v13H11l-5 5v-5H3z" fill="#fff" stroke="#1c2340" stroke-width="2" stroke-linejoin="round"/><path d="M9 8.600c.300-3 6-3 6 .200 0 2-3 2-3 3.700" fill="none" stroke="#ff5a3c" stroke-width="2.200" stroke-linecap="round"/><circle cx="12" cy="14.700" r="1.300" fill="#ff5a3c"/></svg>';
const HOME = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 11.500L12 4l9 7.500V21h-6v-6H9v6H3z" fill="currentColor"/></svg>';

// After a quick flick of the finger some browsers swallow the next tap. When no click follows a touch, the button acts by itself.
// may: the button only works when this says yes, else it wobbles and nope() tells why.
function sureTap(b, act, { may, nope } = {}) {
  let late = 0;
  b.onclick = () => {
    clearTimeout(late);
    if (may && !may()) { wobble(b); nope?.(); return; }
    b.onclick = null;
    act();
  };
  b.onpointerup = () => { late = setTimeout(() => { if (b.isConnected) b.onclick?.(); }, 70); };
}

export class Player {
  constructor(host, o = {}) {
    Object.assign(this, { host, o, room: o.room || dumbRoom, week: o.week || null, dead: false, waiting: new Set(), results: [], unstuck: 0, extra: 0 });
    host.innerHTML = `<div class="sc">
      <div class="sc-top"><button class="sc-ic" data-a="home" aria-label="${t('player.leaveSchool', 'Leave school')}">${HOME}</button><div class="sc-prog"><i></i>` +
        `</div>${o.gems ? `<div class="sc-gems" aria-label="${t('player.gems', 'Gems')}">${GEM}<b>${o.gems()}</b>` +
          `</div>` : ''}${hooks.ask ? `<button class="sc-ic sc-askme" data-a="ask" aria-label="${t('player.askProfessor', 'Ask the Professor')}">${ASK}</button>` : ''}</div>
      <div class="sc-bub" hidden><p></p><button class="sc-ear" data-a="again" aria-label="${t('player.sayAgain', 'Say it again')}">${EAR}</button></div>
      <main class="sc-card"><div class="sc-ask" hidden><button class="sc-ear" data-a="again" aria-label="${t('player.sayAgain', 'Say it again')}">${EAR}</button><p></p>` +
        `<button class="sc-bulb" data-a="bulb" aria-label="${t('player.hint', 'Hint')}" hidden>${BULB}</button></div>
        <div class="sc-mid"><div class="sc-pic"></div><div class="sc-ans"></div></div><div class="sc-foot"></div></main></div>`;
    const q = (s) => host.querySelector(s);
    Object.assign(this, { root: q('.sc'), bub: q('.sc-bub'), card: q('.sc-card'), ask: q('.sc-ask'), pic: q('.sc-pic'), ans: q('.sc-ans'), foot: q('.sc-foot'), bar: q('.sc-prog i'),
      bulb: q('.sc-bulb'), gems: q('.sc-gems') });
    this.root.addEventListener('pointerdown', (e) => {
      wake();
      this.touched = performance.now();
      if (this.holding && voice.busy && !e.target.closest('button')) hush(); // a touch on the card is enough to go on
    }, true);
    this.taps = guard(this.root);
    this.root.addEventListener('click', (e) => { const a = e.target.closest('[data-a]')?.dataset.a; if (a) this.tap(a); });
  }
  tap(a) {
    if (a === 'home') this.o.on?.home ? this.o.on.home() : this.quit();
    if (a === 'again') this.again();
    if (a === 'bulb') this.onBulb?.();
    if (a === 'ask') { hush(); hooks.ask?.(); }
  }

  // ---------- waiting: every wait ends at once when he leaves ----------
  guard(promise) {
    if (this.dead) return Promise.reject(STOP);
    return new Promise((res, rej) => {
      const w = { rej };
      this.waiting.add(w);
      promise.then((v) => { this.waiting.delete(w); this.dead ? rej(STOP) : res(v); }, (e) => { this.waiting.delete(w); rej(e); });
    });
  }
  sleep(s) { return this.guard(new Promise((r) => setTimeout(r, s * 1000 * Math.min(1, voice.pace)))); }
  quit() {
    this.dead = true;
    hush();
    this.clear();
    for (const w of this.waiting) w.rej(STOP);
    this.waiting.clear();
  }

  // ---------- rewards, and mouths to feed ----------
  // n gems fly from the answer to the counter. Never waited for.
  earn(n) {
    if (!this.gems || !this.o.earn || !n) return;
    const from = middle(this.answerSpot() || this.card);
    gemsTo(this.root, this.gems, n, from, this.o.earn(n)).catch(() => {});
  }
  answerSpot() { return this.ans.querySelector('.abox, .pick.ok, .pick.no') || (this.bd && this.pic.querySelector('.bd-svg')) || null; }
  // His answer flies into somebody's mouth: the boss on a test day, Blip in the guessing game. Right or wrong, it tastes the same.
  async feed(who, text) {
    const spot = this.answerSpot(), to = this.room.mouth?.(who, true);
    if (!spot || !to) return this.sleep(0.4);
    const pic = text == null && this.pic.querySelector('.bd-svg')?.cloneNode(true);
    if (pic) { pic.removeAttribute('class'); pic.setAttribute('width', 130); pic.setAttribute('height', 80); }
    await this.guard(fly(this.root, pic ? pic.outerHTML : mathHtml(String(text)), middle(spot), to, { cls: 'food', sizes: [1, 1.12, 0.34], ms: 700 }));
    this.room.gulp(who);
    return this.sleep(0.32);
  }

  // ---------- talking ----------
  // where: 'bubble' (over the teacher) or 'ask' (the question line on the board card lights up)
  async say(text, o = {}) {
    if (!text || this.dead) return;
    const who = o.who || 'prof', at = o.where || 'bubble';
    this.said = { text, o };
    for (const w of this.root.querySelectorAll('.now')) w.classList.remove('now');
    const words = at === 'ask' ? this.askWords : this.bubble(o.print || text, who);
    if (at === 'ask') this.bub.hidden = true;
    this.room.mood(who === 'blip' ? 'listen' : o.mood || 'talk', who);
    const onWord = (i) => words?.forEach((w, k) => w.classList.toggle('now', k === i));
    await this.guard(speak(text, { who, onWord, show: at === 'ask' ? this.askText : o.print }));
    if (!o.keep) this.room.mood(o.after || 'idle', who);
  }
  // For lines the lesson waits for: praise, a first word of help. He never has to sit them out.
  async hold(text, o) {
    this.holding = true;
    try { await this.say(text, o); } finally { this.holding = false; }
  }
  bubble(text, who) {
    const p = this.bub.querySelector('p');
    this.bub.className = `sc-bub ${who}`;
    p.innerHTML = wordsOf(text).map((w) => `<span>${mathHtml(w)}</span>`).join(' ');
    this.bub.hidden = false;
    this.bub.classList.remove('pop'); void this.bub.offsetWidth; this.bub.classList.add('pop');
    return [...p.children];
  }
  async again() {
    const s = this.said;
    if (s) this.say(s.text, s.o).catch(() => {});
  }
  hushed() { this.bub.hidden = true; }

  // ---------- the board card ----------
  // A big colorful page for a title, a new word, a mission or a joke. things: pictures that tumble around it.
  poster(o) {
    this.show(null);
    const e = document.createElement('div'), n = o.things?.length || 0;
    e.className = `sc-poster ${o.look || ''}`;
    e.innerHTML = `<div class="rays"></div>${(o.things || []).map((t, i) => `<svg class="fly" viewBox="-30 -30 60 60" style="${FLY[(n > 4 ? [0, 1, 2, 3, 4, 5] : [0, 3, 1,
      2])[i % 6]]};animation-delay:${i * 0.09}s">${thing(t, 50)}</svg>`).join('')}<div class="words">` +
        `<b style="--fit:${o.big.length > 26 ? 0.7 : o.big.length > 15 ? 0.84 : 1}">${mathHtml(o.big)}</b>${o.small ? `<p class="${o.small.length > 90 ? 'much' : ''}">${mathHtml(o.small)}</p>` : ''}</div>`;
    this.card.append(e);
    this.post = e;
  }
  // A second picture beside the one he is working on, so his own work is never taken away. brief: gone when the talk is over, or at a touch.
  peek(spec, brief) {
    this.unpeek();
    const e = document.createElement('div');
    e.className = 'sc-peek';
    this.pic.append(e);
    this.side = board(e, { ...spec, hands: undefined }, { quiet: true });
    this.side.lock(true);
    const v = this.side.size, w = this.pic.clientWidth, h = this.pic.clientHeight;
    this.pic.classList.add('two');
    this.pic.classList.toggle('tall', Math.min(w / v.w, h / 2 / v.h) > Math.min(w / 2 / v.w, h / v.h)); // whichever way shows it bigger
    if (!brief) return;
    this.away = (ev) => { ev.stopPropagation(); ev.preventDefault(); this.unpeek(); };
    this.card.addEventListener('pointerdown', this.away, true);
  }
  unpeek() {
    if (this.away) this.card.removeEventListener('pointerdown', this.away, true);
    this.away = null;
    this.side?.destroy();
    this.side = null;
    this.pic.classList.remove('two', 'tall');
    this.pic.querySelector('.sc-peek')?.remove();
  }
  show(spec, o = {}) {
    this.unpeek();
    this.post?.remove();
    this.post = null;
    this.card.classList.toggle('bare', !spec);
    if (!spec) { this.bd?.destroy(); this.bd = null; this.pic.classList.add('none'); return null; }
    this.pic.classList.remove('none');
    if (this.bd) this.bd.set(spec, o.keep); else this.bd = board(this.pic, spec, { quiet: false });
    this.bd.lock(!!o.lock || !spec.hands);
    if (this.scenery) this.sceneFits();
    this.overKeys();
    return this.bd;
  }
  // A little picture of the story over the question. When the board needs that room, it stands left and right of the answer. A touch, and it burps.
  scene(parts) {
    this.scenery?.off?.disconnect();
    this.scenery?.remove();
    this.scenery = null;
    if (!parts) return;
    const e = (this.scenery = document.createElement('div'));
    e.className = 'sc-scene';
    e.parts = parts;
    e.innerHTML = together(parts);
    e.onclick = () => { if (e.classList.contains('burp')) return; e.classList.add('burp'); sfx('burp', 0.5); setTimeout(() => e.classList.remove('burp'), 900); };
    this.ask.before(e);
    this.sceneFits();
  }
  // "Type the number you hear": one big ear to touch, as often as he likes.
  ear() {
    this.scene(null);
    const e = (this.scenery = document.createElement('div'));
    e.className = 'sc-scene listen';
    e.innerHTML = `<button data-a="again" aria-label="${t('player.sayAgain', 'Say it again')}">${EAR}</button>`;
    this.ask.before(e);
  }
  sceneFits() {
    const e = this.scenery, v = this.bd?.size, over = this.card.scrollHeight - this.card.clientHeight;
    if (!e?.parts || e.off || !(over > 2 || (v && this.pic.clientHeight / v.h < (0.97 * this.pic.clientWidth) / v.w))) return;
    if (!v && !e.classList.contains('small')) { e.classList.add('small'); this.sceneFits(); return; }
    e.classList.add('flank');
    e.innerHTML = apart(e.parts).map((q, i) => (q ? `<div class="${i ? 'r' : 'l'}">${q}</div>` : '')).join('');
    e.off = new ResizeObserver(() => { if (!this.sliding && !this.glides?.some((a) => a.playState === 'running')) this.flank(e); });
    e.off.observe(this.pic);
    this.flank(e);
  }
  // In the corners left and right of the number chips and the answer box. No room there: no picture.
  flank(e) {
    const c = this.card.getBoundingClientRect(), a = this.ans.querySelector('.abox')?.getBoundingClientRect(), chip = this.pic.querySelector('[data-k="chip0"]')?.getBoundingClientRect();
    const side = a ? Math.min(a.left, chip?.left ?? a.left) - c.left : 0;
    const high = a && !chip && e.high && this.bd ? e.high : a ? Math.min(136, side - 14, a.bottom - (chip?.top ?? this.pic.getBoundingClientRect().bottom)) : 0;
    if (chip) e.high = high; // when the number cards are gone, the two keep their size
    e.hidden = high < 56;
    if (!e.hidden) Object.assign(e.style, { top: `${a.bottom - c.top - high}px`, height: `${high}px`, padding: `0 ${Math.max(8, (side - high) / 2)}px` });
  }
  setAsk(text, o = {}) {
    this.askText = text;
    this.ask.hidden = !text;
    this.card.classList.toggle('longask', (text || '').length > 60);
    this.bulb.hidden = !o.bulb;
    this.bulb.classList.remove('glow');
    if (!text) { this.askWords = null; return; }
    const p = this.ask.querySelector('p');
    p.innerHTML = wordsOf(text).map((w) => `<span${w === '?' || /^□/.test(w) ? ' class="q"' : ''}>${w === '?' ? '?' : mathHtml(w)}</span>`).join(' ');
    const n = text.length + (/\d\/\d/.test(text) ? 20 : 0); // a fraction stands two lines tall
    p.style.setProperty('--fit', n > 82 ? 0.6 : n > 64 ? 0.72 : n > 34 ? 0.88 : 1);
    this.askWords = [...p.children];
  }
  // When the page makes room for buttons or keys, everything on it slides to its new place instead of jumping.
  spots() {
    const list = [], v = this.bd?.size, add = (e, size) => { const r = e?.getBoundingClientRect(); list.push(r?.width ? { e, x: r.left + r.width / 2, y: r.top + r.height / 2, k: size ? size(r) : r.height } : null); };
    add(this.ask.querySelector('p'), () => 1);
    add(this.pic.querySelector(':scope > .bd svg'), v && ((r) => Math.min(r.width / v.w, r.height / v.h)));
    add(this.ans.querySelector('.abox'));
    if (this.scenery?.off) this.flank(this.scenery);
    for (const e of this.scenery?.off ? this.scenery.children : [this.scenery]) add(e);
    return list;
  }
  glide() {
    if (this.sliding || this.dead || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const from = this.spots();
    this.sliding = true;
    requestAnimationFrame(() => {
      this.sliding = false;
      if (this.dead || this.turned) return;
      for (const a of this.glides || []) a.cancel();
      this.glides = this.spots().map((b, i) => {
        const a = from[i], k = a && b ? a.k / b.k : 1;
        if (!a?.k || !b?.k || a.e !== b.e || (Math.abs(a.x - b.x) < 2 && Math.abs(a.y - b.y) < 2 && Math.abs(k - 1) < 0.02)) return null;
        return b.e.animate([{ transform: `translate(${a.x - b.x}px, ${a.y - b.y}px) scale(${k})` }, { transform: 'none' }], { duration: 280, easing: 'cubic-bezier(.3,.9,.3,1)' });
      }).filter(Boolean);
    });
  }
  // One big button at the bottom. Resolves when it is touched.
  next(label = 'Next', o = {}) {
    return this.buttons([{ t: label, v: true, cls: o.cls || 'go' }], o);
  }
  buttons(list, o = {}) {
    this.glide();
    this.footRoom();
    this.foot.innerHTML = list.map((b, i) => `<button class="btn ${b.cls || ''}" data-n="${i}">${b.icon || ''}${esc(b.t)}</button>`).join('');
    this.card.classList.add('has-foot');
    this.taps.born();
    if (o.calm) this.foot.classList.add('calm'); else this.foot.classList.remove('calm');
    this.sceneFits();
    return this.guard(new Promise((r) => { this.foot.querySelectorAll('button').forEach((b, i) => sureTap(b, () => { this.glide(); this.footGone(); r(list[i].v); }, o)); }));
  }
  // Buttons never move the picture. Where there are keys they stand on the place of the keys, else their row is kept until the next step.
  footRoom() {
    if (this.ans.querySelector('.keys')) { this.foot.classList.add('over'); this.overKeys(); } else this.foot.classList.add('hold');
  }
  overKeys() {
    const keys = this.foot.classList.contains('over') && this.ans.querySelector('.keys');
    if (!keys) return;
    const k = placeIn(keys, this.card);
    Object.assign(this.foot.style, { left: `${k.x}px`, top: `${k.y}px`, width: `${k.w}px`, height: `${k.h}px` });
  }
  // "Try again" may come later under the choices: its row is there from the start, when the page has the room.
  roomForLater() {
    const l = this.bd && this.ans.querySelector('.picks'), v = this.bd?.size;
    if (!l) return;
    this.footRoom();
    const small = this.pic.clientHeight / v.h < Math.min(0.9, (0.75 * this.pic.clientWidth) / v.w); // never at the cost of the picture
    if (small || l.getBoundingClientRect().bottom > this.foot.getBoundingClientRect().top + 1) this.foot.classList.remove('hold');
  }
  footGone(all) {
    this.foot.innerHTML = '';
    this.foot.classList.remove('over', 'asleep');
    this.foot.removeAttribute('style');
    this.card.classList.remove('has-foot');
    if (all) this.foot.classList.remove('hold');
  }
  ready() { this.foot.classList.remove('calm'); }
  clear() {
    this.card.classList.remove('tight');
    this.unpeek();
    this.scene(null);
    this.pad?.destroy();
    this.pad = null;
    this.onBulb = null;
    this.footGone(true);
  }
  // He listens, then taps on. The button is there right away but only calls him when the talking is done.
  async tell(text, o = {}) {
    const go = this.next(o.label || 'Next', { calm: true });
    const talk = this.say(text, o).then(() => this.ready()).then(() => o.auto && this.sleep(0.5)).then(() => {
      if (o.auto && button?.isConnected) { this.taps.left(button); button.onclick?.(); } // it turns by itself, and his finger may be on its way
    });
    const button = this.foot.querySelector('.btn');
    talk.catch(() => {});
    await go;
    hush();
  }

  // ---------- a whole day ----------
  // from: the step to start with and the results so far, when he goes on where he stopped.
  async run(plan, from = {}) {
    this.week = plan.w || this.week;
    this.results = from.results || [];
    const steps = plan.steps.slice(), t0 = performance.now();
    let left = false;
    try {
      for (let i = from.at || 0; i < steps.length; i++) {
        this.at = i;
        this.bar.style.width = `${Math.round((i / steps.length) * 100)}%`;
        this.o.on?.step?.(i, steps.length, steps[i]);
        this.lineup(steps.slice(i, i + 3));
        await this.play(steps[i], plan);
      }
      this.bar.style.width = '100%';
    } catch (e) {
      if (e !== STOP) throw e;
      left = true;
    }
    const own = this.results.filter((r) => r.week);
    return { left, results: this.results, asked: own.length, right: own.filter((r) => r.first).length, unstuck: this.unstuck, sprint: this.zoom || null, secs: (performance.now() - t0) / 1000 };
  }
  lineup(steps) { prepare(steps.flatMap((s) => [s.say && [s.say, s.who || 'prof'], s.do?.ask && [s.do.ask, 'prof'], s.p?.say && [s.p.say, 'prof']].filter(Boolean))); }

  // The next page slides in: question first, then the picture and the keys.
  turn() {
    this.taps.turned();
    this.turned = true;
    requestAnimationFrame(() => { this.turned = false; });
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    [this.ask, this.card.querySelector('.sc-mid')].forEach((e, i) => e.animate([{ opacity: 0, transform: 'translateX(46px)' }, { opacity: 1, transform: 'none' }], { duration: 300, delay: i * 45,
      easing: 'cubic-bezier(.2,.9,.3,1)', fill: 'backwards' }));
  }
  async play(s, plan) {
    this.clear();
    this.turn();
    this.card.querySelector('.sc-tag')?.remove();
    const f = { hook: this.hook, words: this.words, say: this.stepSay, do: this.stepDo, gate: this.gate, build: this.buildSay, ask: this.stepAsk, explain: this.explain, big: this.bigIdea,
      aha: this.aha, life: this.life, joke: this.joke, sprint: this.stepSprint }[s.t];
    if (f) await f.call(this, s, plan);
  }
  async hook(s) {
    this.setAsk(null);
    this.poster({ big: this.week.title, small: '', look: 'hook', things: this.stuff(6) });
    await this.tell(s.say, { mood: 'cheer', label: 'Let us see!' });
  }
  async words(s) {
    for (const [w, means] of s.words) {
      this.setAsk(null);
      this.poster({ big: w, small: means, look: 'word', things: this.stuff(2) });
      await this.tell(wordLine(w, means), { mood: 'point' });
    }
  }
  // The treasures of this week and its neighbours, so every week has its own look.
  stuff(n) { const i = (this.week?.week || 1) * 5; return Array.from({ length: n }, (_, k) => BADGES[(i + k * 7) % BADGES.length]); }
  fx(k) {
    if (k === 'burp') this.room.burp(1);
    else if (k === 'cheer') { sfx('power'); this.room.mood('cheer', 'prof', 1.8); this.room.mood('cheer', 'blip', 1.8); } else if (k === 'surprise') { sfx('boing'); this.room.mood('surprise', 'prof', 1.6); }
  }
  async stepSay(s) {
    this.setAsk(null);
    this.show(s.b ? { ...s.b, hands: undefined } : null);
    const go = this.next('Next', { calm: true }), talk = this.say(s.say, { who: s.who, mood: s.b ? 'point' : 'talk', after: s.fx ? 'cheer' : 'idle' });
    talk.then(() => { if (s.fx) this.fx(s.fx); this.ready(); }).catch(() => {});
    await go;
    hush();
  }
  // He has to do something before it goes on: make it, type it or tap it.
  async stepDo(s) {
    const d = s.do, bd = this.show(s.b);
    this.setAsk(d.ask);
    // he may start at once: the talking goes on beside it and stops when he is done
    this.say(s.say, { who: s.who, mood: 'point' }).then(() => this.sleep(0.25)).then(() => this.say(d.ask, { where: 'ask', mood: 'point', after: 'listen' })).catch(() => {});
    if (!d.want) { if (!(await this.simple(kindOfAsk(d), s))) return; } else if (bd.blanks) { if (!(await this.typeIn(bd, d, s))) return; } else {
      while ((await this.until(bd, d.want, d)) === 'show') {
        await this.showHow(bd, d.want, s);
        const mine = await this.buttons([{ t: 'Let me try', v: true, cls: 'go' }, { t: 'Next', v: false, cls: 'soft' }]);
        hush();
        if (!mine) return;
        this.show(s.b);
        this.say(d.ask, { where: 'ask', mood: 'talk', after: 'listen' }).catch(() => {});
      }
    }
    this.cheerSmall(s.fx);
    await this.sleep(0.8);
  }
  // "Show me": the picture does it, one touch after the other, while the Professor says once more why.
  async showHow(bd, want, s) {
    const way = path(bd.spec, want) || path(s.b, want) || [], pace = way.length > 7 ? 0.3 : 0.65;
    bd.lock(true);
    const talk = this.say(line('watch'), { mood: 'point' }).then(() => this.say(s.say, { who: s.who, mood: 'point' }));
    talk.catch(() => {});
    await this.sleep(0.9);
    for (const q of way) { bd.set(q); bd.lock(true); sfx('plank'); await this.sleep(pace); }
    bd.flash();
    await talk;
  }
  cheerSmall(fx) {
    hush();
    sfx('yes');
    this.flash('ok');
    if (fx) this.fx(fx); else this.room.mood('clap', 'prof', 1.2);
    this.room.mood('cheer', 'blip', 1.2);
  }
  flash(how) { this.card.classList.remove('ok', 'no'); void this.card.offsetWidth; this.card.classList.add(how); }
  // Waits until the picture is the way we want it. After a while the parts that matter jump; later he may ask to be shown.
  until(bd, want, d) {
    this.footRoom(); // "Show me" may come later
    return this.guard(new Promise((res) => {
      let moves = 0, off = null;
      const done = (how) => { off?.(); clearInterval(tm); this.footGone(); bd.lock(true); res(how); };
      const look = () => { if (fits(bd.read(), want)) { done('did'); return true; } return false; };
      const help = () => { if (!this.foot.innerHTML) this.buttons([{ t: 'Show me', v: 1, cls: 'soft' }]).then(() => { hush(); done('show'); }).catch(() => {}); };
      const tm = setInterval(() => { if (this.dead) { clearInterval(tm); off?.(); return; } if (performance.now() - (this.touched || 0) > 9000) { bd.flash(); this.say(d.ask,
        { where: 'ask' }).catch(() => {}); this.touched = performance.now(); help(); } }, 1500);
      this.touched = performance.now();
      off = bd.on(() => { moves++; if (!look() && moves > 14) help(); });
      this.probe = { mode: 'do', want, board: bd, done: look };
    }));
  }
  // Boxes inside the picture, filled with the keys.
  async typeIn(bd, d, s) {
    const p = { mode: 'fill', ans: d.want, b: bd.spec };
    for (let n = 0; ; n++) {
      await this.answer(p);
      this.pad.lock(true);
      if (fits(bd.read(), d.want)) return true;
      sfx('wob');
      this.flash('no');
      if (n >= 1) { // then it is shown, finished
        if (Array.isArray(d.want.fill)) bd.set({ ...bd.spec, fill: d.want.fill.map((v) => String(v ?? '')) }); else bd.set({ ...bd.spec, hands: undefined, fill: undefined });
        bd.lock(true);
        await this.why(line('watch'), s);
        return false;
      }
      await this.hold(line('oops'), { mood: 'comfort' });
      this.say(d.ask, { where: 'ask' }).catch(() => {});
    }
  }
  // The answer, then the reason, and he goes on when he is ready.
  async why(first, s) {
    const go = this.next('Next', { calm: true });
    this.say(first, { mood: 'point' }).then(() => this.say(s.say, { who: s.who, mood: 'point' })).then(() => this.ready()).catch(() => {});
    await go;
    hush();
  }
  // A small question inside the teaching: two tries, then it is told and shown.
  async simple(p, s) {
    for (let n = 0; ; n++) {
      const v = await this.answer(p);
      const ok = p.mode === 'pick' ? v === p.ans : this.same(v, p.ans);
      if (ok) { this.pad.mark?.(p.mode === 'pick' ? v : 'ok', 'ok'); this.pad.lock(true); return true; }
      sfx('wob');
      this.flash('no');
      this.pad.mark?.(p.mode === 'pick' ? v : 'no', 'no');
      if (n >= 1) { if (p.mode === 'pick') this.pad.mark?.(p.ans, 'ok'); else this.pad.show(p.ans, 'ok'); this.pad.lock(true); await this.why(`It is ${spoken(String(p.ans))}.`, s); return false; }
      this.bd?.flash();
      await this.hold(line('oops'), { mood: 'comfort' });
      this.pad.clear?.();
      this.pad.mark?.('');
      this.say(s.do.ask, { where: 'ask' }).catch(() => {});
    }
  }
  same(a, b) { return this.o.same ? this.o.same(a, b) : SAME(a, b); }
  // Puts the right kind of keys on the card and waits for an answer.
  answer(p, o = {}) {
    return this.guard(new Promise((res) => {
      if (!this.pad) {
        const go = (v) => this.answered?.(v);
        this.pad = p.mode === 'pick' || p.mode === 'explain' ? choicePad(this.ans, p, { go, draw: (h, b) => board(h, b, { still: true, quiet: true }) }) : answerPad(this.ans, p, { board: this.bd, go, ...o });
        this.roomForLater();
        this.sceneFits();
        this.card.classList.toggle('tight', this.card.scrollHeight > this.card.clientHeight + 2); // a full page gets smaller keys
      }
      this.pad.lock(false);
      this.probe = { mode: p.mode, p, pad: this.pad, board: this.bd };
      this.answered = (v) => { this.answered = null; res(v); };
    }));
  }
  async stepAsk(s, plan) {
    const r = await problem(this, s.p, { ...s, plan });
    if (r) { this.results.push({ ...r, p: s.p, week: s.week, part: s.part, own: s.own, step: this.at }); this.o.on?.answer?.(this.results.at(-1)); }
  }
  async gate(s) {
    this.setAsk(null);
    this.poster({ big: s.big || GATE[s.part]?.[0] || '', small: GATE[s.part]?.[1] || '', look: s.part, things: this.stuff(4) });
    this.room.mood(s.part === 'blip' ? 'surprise' : 'cheer', 'blip', 1.5);
    await this.tell(line(s.say), { mood: s.part === 'blip' ? 'think' : 'talk', label: 'Go!', auto: true });
  }
  async buildSay(s) {
    this.setAsk(null);
    this.poster({ big: 'Build It', small: this.week.title, look: 'build', things: this.stuff(4) });
    await this.tell(s.say, { mood: 'cheer', label: 'Go!', auto: true });
  }
  async bigIdea(s) {
    this.setAsk(null);
    this.poster({ big: 'The big idea', small: s.say, look: 'big', things: ['star', 'star'] });
    await this.tell(s.say, { mood: 'point' });
  }
  // After a puzzle he solved: why it works.
  async aha() {
    const last = this.results.at(-1), a = last?.ok && last.p.aha;
    if (!a) return;
    this.setAsk('Aha!');
    this.show(a.b ? { ...a.b, hands: undefined } : null, { lock: true });
    await this.tell(a.say, { mood: 'cheer' });
  }
  // He explains it out loud. Saying it is the exercise, so there is nothing to mark.
  async explain(s) {
    this.setAsk(null);
    this.poster({ big: 'Teach Blip!', small: s.q, look: 'blip', things: this.stuff(2) });
    await this.say(line('explain'), { mood: 'point' });
    this.say(s.q, { who: 'blip', mood: 'think' }).catch(() => {});
    if (hooks.blip) { if ((await this.buttons([{ t: 'Talk to Blip', v: 'talk', cls: 'go' }, { t: 'I told him!', v: 'did', cls: 'soft' }])) === 'talk') { hush(); await this.guard(hooks.blip(this,
      s.q)); } } else await this.next('I told him!', { cls: 'go' });
    hush();
    this.room.mood('cheer', 'blip', 2);
    await this.say(line('thanks', 'blip'), { who: 'blip' });
    if (s.big) await this.bigIdea({ say: s.big });
  }
  async life(s) {
    this.setAsk(null);
    this.poster({ big: 'Real world mission', small: s.say, look: 'life', things: ['sock', 'apple', 'key'] });
    const pick = this.buttons([{ t: 'I did it!', v: 1, cls: 'go' }, { t: 'Later', v: 0, cls: 'soft' }], { calm: true });
    (async () => { await this.say(line('life')); await this.say(s.say, { mood: 'point' }); this.ready(); })().catch(() => {});
    const did = await pick;
    this.lifeDone = !!did;
    await this.say(line(did ? 'lifeyes' : 'lifelater'), { mood: did ? 'cheer' : 'talk' });
  }
  async joke(s) {
    this.setAsk(null);
    this.poster({ big: 'Joke time!', small: s.say, look: 'joke', things: ['banana', 'monster', 'sock'] });
    await this.say(line('joke'));
    const go = this.next('Ha!', { calm: true });
    this.say(s.say, { mood: 'talk', after: 'cheer' }).then(() => { this.room.burp(0.6); this.room.mood('cheer', 'blip', 2); this.ready(); }).catch(() => {});
    await go;
    hush();
  }
  async stepSprint(s) { this.zoom = await sprint(this, s); }
}
// What a small question in a lesson wants: a choice, a number, a fraction, a time or money.
function kindOfAsk(d) {
  if (d.pick) return { mode: 'pick', ans: d.ans, opts: d.pick.map((v) => ({ v })) };
  const t = String(d.num), type = typeof d.num === 'number' ? (Number.isInteger(d.num) ? 'int' : 'dec') : /:/.test(t) ? 'time' : / \d+\//.test(t) ? 'mixed' : /\//.test(t) ? 'frac' : /[$¢]/.test(
    t) ? 'money' : /\./.test(t) ? 'dec' : 'int';
  return { mode: 'num', ans: d.num, type };
}
// Where the pictures on a poster sit: around the edge, never on the words.
const FLY = ['left:4%;top:5%;rotate:-14deg', 'right:4%;top:6%;rotate:12deg', 'left:5%;bottom:17%;rotate:10deg', 'right:5%;bottom:17%;rotate:-10deg', 'left:40%;top:3%;rotate:6deg', 'left:43%;bottom:17%;rotate:-7deg'];
const GATE = {
  warm: ['Warm-up', 'An idea that is still growing'],
  together: ['Together', 'I help, you think'], solo: ['Your turn', 'The bulb is there if you need it'], blip: ['Help Blip', 'Find his mix-up'], story: ['Story Day', 'I read, you think'],
    review: ['Old friends', 'Do you still know them?'],
  boss: ['Boss Test', 'Take your time'], unit: ['Unit Test', 'Six weeks of ideas'], test: ['Boss Test', 'Take your time'], out: ['I know this!', 'Five questions'], again: ['One more look',
    'New picture, new try'], other: ['Another way', 'Same idea, new pictures'], extra: ['Extra practice', 'Ten fresh ones'], puzzle: ['Monster Puzzle', 'Take all the time you want'],
      place: ['The Guessing Game', 'What do you know already?'],
};
const dumbRoom = { mood() {}, burp() {}, lookAt() {} };
