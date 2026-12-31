// pad.js: big friendly keys. A number, a fraction, a time, money, or the boxes of a written sum. One pad for all of them.
//   const a = answerPad(host, p, { board, go(value) });  a.value  a.ready  a.press('7')  a.lock(true)  a.show('65', 'ok')  a.destroy()
import { sfx } from '../audio.js';
import { t } from '../i18n.js';
import { mathHtml } from './boards.js';

const ICON = {
  back: '<svg viewBox="0 0 24 24"><path d="M9 5h11v14H9l-7-7z" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linejoin="round"/><path d="M12.500 9l5 6m0-6l-5 6" stroke="currentColor" stroke-width="2.600" stroke-linecap="round"/></svg>',
  go: '<svg viewBox="0 0 24 24"><path d="M4 13l5.500 5.500L20 6.500" fill="none" stroke="currentColor" stroke-width="4.500" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  next: '<svg viewBox="0 0 24 24"><path d="M4 12h14m-6-7l7 7-7 7" fill="none" stroke="currentColor" stroke-width="3.500" stroke-linecap="round" stroke-linejoin="round"/></svg>',
};
// Which boxes there are for each kind of answer, and what stands around them.
const BOXES = {
  int: { n: 1, max: [9] }, dec: { n: 1, max: [8], dot: true }, money: { n: 1, max: [7], dot: true, pre: '$' }, cents: { n: 1, max: [4], post: '¢' },
  time: { n: 2, max: [2, 2], mid: ':' }, frac: { n: 2, max: [3, 3] }, mixed: { n: 3, max: [3, 3, 3] },
};
const kindOf = (p) => (p.type === 'money' && /¢$/.test(String(p.ans)) ? 'cents' : BOXES[p.type] ? p.type : 'int');
const withCommas = (t) => t.replace(/^(\d+)/, (d) => (d.length > 4 ? d.replace(/\B(?=(\d{3})+$)/g, ',') : d));

export function answerPad(host, p, o = {}) {
  const fill = p.mode === 'fill' ? o.board : null, kind = fill ? 'fill' : kindOf(p), K = BOXES[kind] || { n: 1, max: [6] };
  const v = Array(K.n).fill('');
  let at = kind === 'mixed' ? 0 : 0, locked = false, dead = false;
  const el = document.createElement('div');
  el.className = `pad pad-${kind}`;
  const extra = fill ? (fill.blanks > 1 ? 'next' : fillDot(p) ? '.' : '') : K.dot ? '.' : K.n > 1 ? 'next' : '';
  const more = fill && fill.blanks > 1 && fillDot(p) ? '.' : '';
  el.innerHTML = `${fill ? '' : `<div class="abox">${boxes()}</div>`}<div class="keys${more ? ' more' : ''}">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((d) => key(d, d)).join('')}${key('back', ICON.back,
    t('pad.rubOut', 'Rub out'))}${extra ? key(extra, extra === '.' ? '.' : ICON.next, extra === '.' ? t('pad.point', 'Point') : t('pad.nextBox', 'Next box')) : '<i class="gap"></i>'}${more ? key('.', '.', t('pad.point', 'Point')) : ''}${o.noGo ? '' : key('go', ICON.go, t('pad.check', 'Check'))}</div>`;
  host.append(el);

  function boxes() {
    const b = (i) => `<b class="slot" data-i="${i}"></b>`, u = p.unit ? `<em>${p.unit}</em>` : '';
    if (kind === 'frac') return `<span class="stack">${b(0)}<s></s>${b(1)}</span>${u}`;
    if (kind === 'mixed') return `${b(0)}<span class="stack">${b(1)}<s></s>${b(2)}</span>${u}`;
    if (kind === 'time') return `${b(0)}<span>:</span>${b(1)}`;
    return `${K.pre ? `<span>${K.pre}</span>` : ''}${b(0)}${K.post ? `<span>${K.post}</span>` : ''}${u}`;
  }
  // He typed 1 0 5 and means 1:05, but the boxes read 10:5. Then the digits move over.
  const short = () => v[0].length === 2 && v[1].length === 1;
  const tidy = () => { if (kind === 'time' && short()) { v[1] = v[0][1] + v[1]; v[0] = v[0][0]; } };
  const ready = () => {
    if (fill) return fill.full;
    if (kind === 'frac') return !!v[0];
    if (kind === 'mixed') return !!v[0] && !v[1] && !v[2] || !!v[1] && !!v[2];
    if (kind === 'time') return !!v[0] && (v[1].length === 2 || short());
    return /\d/.test(v[0]);
  };
  const value = () => {
    if (fill) return fill.read();
    if (kind === 'frac') return v[1] ? `${+v[0]}/${+v[1]}` : +v[0];
    if (kind === 'mixed') return [v[0], v[1] && `${+v[1]}/${+v[2]}`].filter(Boolean).join(' ');
    if (kind === 'time') return `${+v[0]}:${v[1]}`;
    if (kind === 'money') return '$' + (/^\./.test(v[0]) ? '0' : '') + v[0];
    if (kind === 'cents') return +v[0] + '¢';
    return +v[0];
  };
  function paint() {
    el.querySelectorAll('.slot').forEach((s, i) => { s.textContent = kind === 'int' ? withCommas(v[i]) : v[i]; s.classList.toggle('on', i === at && !locked); s.classList.toggle('full', !!v[i]); });
    el.querySelector('[data-k=go]')?.classList.toggle('ready', ready() && !locked);
    o.change?.(value, ready());
  }
  function press(k) {
    if (locked || dead) return;
    if (k === 'go') { if (ready()) { tidy(); paint(); o.go?.(value()); } else { sfx('wob'); el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); } return; }
    if (fill) { fill.type(k); paint(); return; }
    sfx('click');
    if (k === 'next') at = (at + 1) % K.n;
    else if (k === 'back') { if (!v[at] && at) at--; v[at] = v[at].slice(0, -1); }
    else if (k === '.') { if (K.dot && !v[at].includes('.')) v[at] += '.'; }
    else if (kind === 'time' && at === 0 && v[0] === '1' && +k > 2) { at = 1; v[1] = k; } // nobody has a 13 on the clock
    else if (v[at].length < K.max[at] && !(K.dot && /\.\d{3}$/.test(v[at])) && !(kind === 'money' && /\.\d\d$/.test(v[at]))) {
      v[at] = v[at] === '0' && kind !== 'time' ? k : v[at] + k;
      if (kind === 'time' && at === 0 && (v[0].length === 2 || +v[0] > 1)) at = 1;
    }
    paint();
  }
  el.addEventListener('pointerdown', (e) => {
    const b = e.target.closest('[data-k]'), s = e.target.closest('.slot');
    if (!b && !s) return;
    e.preventDefault();
    if (s && !locked) { at = +s.dataset.i; sfx('click'); paint(); return; }
    b?.classList.remove('hit'); void b?.offsetWidth; b?.classList.add('hit');
    if (b) press(b.dataset.k);
  });
  const typed = (e) => {
    if (e.metaKey || e.ctrlKey || e.target.closest?.('input,textarea')) return;
    const k = /^\d$/.test(e.key) ? e.key : { Backspace: 'back', Enter: 'go', '.': '.', '/': 'next', ':': 'next', Tab: 'next', ' ': 'next', ArrowRight: 'next', ArrowDown: 'next' }[e.key];
    if (k) { e.preventDefault(); press(k); }
  };
  addEventListener('keydown', typed);
  paint();
  return {
    el, press, get value() { return value(); }, get ready() { return ready(); }, lock(on = true) { locked = on; el.classList.toggle('locked', on); paint(); }, clear() { v.fill(''); at = 0; paint(); }, refresh: paint,
    // Shows an answer in the box itself: green for right, soft orange for "not yet".
    show(text, how) {
      const a = el.querySelector('.abox');
      if (!a) return;
      Object.assign(a.style, { minWidth: `${a.offsetWidth}px`, minHeight: `${a.offsetHeight}px` }); // the box never shrinks, or the picture above would jump
      if (text != null) a.innerHTML = `<span>${mathHtml(String(text))}</span>`;
      a.classList.add(how);
    },
    mark(how) { const a = el.querySelector('.abox'); a?.classList.remove('ok', 'no'); void a?.offsetWidth; if (how) a?.classList.add(how); },
    destroy() { dead = true; removeEventListener('keydown', typed); el.remove(); },
  };
}
const key = (k, html, label) => `<button class="key k-${k === '.' ? 'dot' : k}" data-k="${k}" data-quiet="1"${label ? ` aria-label="${label}"` : ''}>${html}</button>`;
const fillDot = (p) => JSON.stringify(p.ans).includes('.') || /\.\d/.test(JSON.stringify(p.b?.t || p.b?.lines || ''));

// Tap the right one. Long reasons go under each other, short ones side by side, pictures get big cards.
export function choicePad(host, p, o = {}) {
  const el = document.createElement('div'), long = Math.max(...p.opts.map((c) => String(c.t ?? c.v).length)), pics = p.opts.some((c) => c.b);
  el.className = `picks ${pics ? 'pics' : long > 16 ? 'long' : 'short'} n${p.opts.length}`;
  el.innerHTML = p.opts.map((c, i) => `<button class="pick" data-i="${i}">${c.b ? `<div class="pickpic">` +
    `</div>${c.t ? `<span>${mathHtml(String(c.t))}</span>` : ''}` : `<span>${mathHtml(String(c.t ?? c.v))}</span>${c.sub ? `<small>${c.sub}</small>` : ''}`}</button>`).join('');
  host.append(el);
  let locked = false;
  const btn = [...el.querySelectorAll('.pick')], boards = [];
  btn.forEach((b, i) => {
    if (p.opts[i].b && o.draw) boards.push(o.draw(b.querySelector('.pickpic'), p.opts[i].b));
    b.onclick = () => { if (!locked) o.go?.(p.opts[i].v, i); };
  });
  return {
    el, press: (i) => btn[i]?.click(), lock(on = true) { locked = on; el.classList.toggle('locked', on); }, get ready() { return true; },
    mark(v, how) { btn.forEach((b, i) => { if (JSON.stringify(p.opts[i].v) === JSON.stringify(v)) b.classList.add(how); }); },
    destroy() { boards.forEach((b) => b.destroy()); el.remove(); },
  };
}
