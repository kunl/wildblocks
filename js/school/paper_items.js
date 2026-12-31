// paper_items.js: turns a school problem (see gen.js) into something to do with a pencil.
//   paperItem(p) -> { html, key, wide, kind } or null when it only makes sense on a screen (dragging, colours, sound)
import { t } from '../i18n.js';
const pi = (slug, en, vars) => t(`paper.item.${slug}`, en, vars);
import { picture, emptyClock, squares, line, esc, BLANK, writingLine } from './paper_art.js';

const ABC = 'ABCDEFGHIJ',
  nth = (i) => ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th'][i];
const first = (a) => (a?.any ? a.any[0] : a);
const show = (v) => (v == null ? '' : typeof v === 'number' ? v.toLocaleString('en-US', { maximumFractionDigits: 4 }) : String(v));
export const text = (t) =>
  line(
    esc(t)
      .replace(/&#39;/g, "'")
      .replace(/&quot;/g, '"')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&amp;/g, '&'),
  );
const bare = ({ hands, fill, at, peek, pin, pinText, tools, flag, tray, chips, ...b }) => b;
const box = (tall, words2 = '') => `<div class="p-draw" style="min-height:${tall}in">${words2 ? `<small>${words2}</small>` : ''}</div>`;
const answer = (unit = '', how = '') => `<div class="ans">${how}${BLANK}${unit ? ` ${esc(unit)}` : ''}</div>`;
const pair = (a, b) => `<div class="pair">${a}${b}</div>`;

// What a written sum comes to, with its leftover.
function columnValue({ op, a, b, c = 0 }) {
  if (op === '/') return a % b ? `${show(Math.floor(a / b))} R ${a % b}` : show(a / b);
  const d = 10 ** Math.max(...[a, b, c].map((v) => (String(v).split('.')[1] || '').length)),
    r = op === '+' ? a * d + b * d + c * d : op === '-' ? a * d - b * d : (Math.round(a * d) * Math.round(b * d)) / d;
  return show(Math.round(r) / d);
}
const FAR = ['line', 'chart']; // these need the whole width of the page
let grade = 2; // small children get bigger pictures
const isWide = (b) =>
  (grade < 1 && b.k === 'pic' && b.sets.reduce((a, q) => a + q.n, 0) > 5) ||
  FAR.includes(b.k) ||
  (b.k === 'ruler' && b.len > 6) ||
  (b.k === 'graph' && b.type === 'plot') ||
  (b.k === 'table' && b.rows[0].length > 5) ||
  (b.k === 'place' && (b.cols > 4 || String(b.n || '').length > 5)) ||
  (b.k === 'blocks' && b.rows);
const pic = (b, o = {}) =>
  picture(
    b,
    isWide(b)
      ? { k: 0.0105, max: 7, high: b.k === 'chart' ? 4.2 : b.k === 'ruler' ? 1.7 : b.k === 'graph' ? 1.95 : 2.6, ...o }
      : { k: 0.0066, max: 3.2, high: 2.4, ...o },
  );
const hasColor = (b) => b?.k === 'bins' && [...b.list, ...(b.bins || [])].some((q) => q.c);

// ---------- things he touches on the screen, and what he does on paper ----------
const bills = (p) => (p.b.tray || []).some((k) => /^b\d/.test(k)); // money with paper dollars in it
const HANDS = {
  'array size': (p) => {
    const a = first(p.ans);
    return {
      ask: p.ask.replace(/^(Make|Build)/, 'Draw').replace('. Build', '. Draw'),
      body: squares(12, 8, 2.9),
      key: a.r ? `${a.r} rows of ${a.c}` : `any rectangle with ${a.total} squares`,
    };
  },
  'balance even': (p) => {
    const l = p.b.left,
      r = p.b.right,
      s = (q) => q.reduce((x, y) => x + y, 0),
      flip = p.b.side === 'left';
    const [x, y] = flip ? [r, l] : [l, r];
    return (
      s(x) > s(y) && {
        ask: pi('balance.ask', 'Make both sides the same.'),
        body: `<div class="big">${text(`${x.join(' + ')} = ${y.join(' + ')} + ?`)}</div>`,
        key: show(s(x) - s(y)),
      }
    );
  },
  'bar fit': (p) => ({
    ask: p.ask,
    body: `<small>${pi('bar.small', 'Write the numbers of the story in the bar, and a ? for the one we do not know.')}</small>${pic({ ...bare(p.b) })}`,
    key: `Bar: ${barWords(p)}`,
    wide: true,
  }),
  'blocks build': (p) =>
    !p.b.dec && {
      ask: `Draw ${show(+/[\d,]+/.exec(p.ask)[0].replace(/,/g, ''))}.`,
      body: box(0.9, /\d{3}/.test(p.ask) ? pi('blocks.hint.big', 'square = hundred, stick = ten, dot = one') : pi('blocks.hint.small', 'stick = ten, dot = one')),
      key: [
        [p.ans.h, 'square'],
        [p.ans.t, 'stick'],
        [p.ans.o, 'dot'],
      ]
        .filter(([n]) => n != null)
        .map(([n, w]) => `${n} ${w}${n === 1 ? '' : 's'}`)
        .join(', '),
    },
  'blocks sign': (p) => ({
    ask: pi('blocks.sign', 'Write <, > or = between them.'),
    body: `<div class="big">${show(p.b.rows[0])} <u class="ring"></u> ${show(p.b.rows[1])}</div>`,
    key: `${show(p.b.rows[0])} ${p.ans.sign} ${show(p.b.rows[1])}`,
  }),
  'blocks take': (p) => ({
    ask: `Cross out ${p.ans.taken}. How many are left?`,
    body: pic({ k: 'blocks', n: p.b.n ?? (p.b.t || 0) * 10 + (p.b.o || 0) }) + answer(),
    key: show(p.ans.total),
  }),
  'blocks trade': (p) => {
    const [a, b] = /(\d+) \+ (\d+)/.exec(p.ask).slice(1).map(Number);
    return {
      ask: pi('blocks.trade', 'Put a ring around ten ones. Then add.'),
      body: pic({ k: 'blocks', t: p.b.t, o: p.b.o }) + `<div class="big">${text(`${a} + ${b} = ?`)}</div>`,
      key: show(a + b),
    };
  },
  'coins pay': (p) => {
    const few = p.ans.count;
    return {
      ask: `${p.ask
        .replace(/^Put down/, bills(p) ? 'Draw money that makes' : 'Draw coins that make')
        .replace(/\. Pay for it!$/, bills(p) ? '. Draw the money.' : '. Draw the coins.')
        .replace(/^Make/, 'Draw')}`,
      body: box(0.8, bills(p) ? pi('coins.billsHint', 'Draw bills: $1, $5, $10, $20') : pi('coins.coinsHint', 'P = 1¢, N = 5¢, D = 10¢, Q = 25¢')),
      key: few ? `${few} ${bills(p) ? 'pieces of money' : 'coins'}` : `anything that makes ${/\$?[\d.]+¢?/.exec(p.ask)[0].replace(/\.$/, '')}`,
    };
  },
  'cubes build': (p) =>
    p.ans.vol && {
      ask: `A box holds ${p.ans.vol} cubes. How long, wide and tall can it be?`,
      body: `<div class="big">${text('? × ? × ?')}</div>`,
      key: `any three numbers that multiply to ${p.ans.vol}`,
    },
  'cut cut': (p) => {
    const a = first(p.ans),
      n = a.parts || a.r * a.c;
    return (
      n && {
        ask: p.ask.replace('Cut yours', 'Cut the empty one'),
        body: pic({ ...bare(p.b), list: p.b.list.map(({ t, ...q }) => q) }),
        key: `${n} equal parts`,
      }
    );
  },
  'eq tiles': (p) => ({
    ask: p.ask.replace('Which sign goes in the box?', 'Which sign fits?').replace('Pick', 'Write'),
    body: `<div class="big">${text(p.b.t || p.b.lines[0])}</div><small>${pi('eq.use', 'Use:')} ${p.b.tiles.map((t) => `<b class="tile">${text(t)}</b>`).join(' ')}</small>`,
    key: first(p.ans)
      .fill.map((v) => (typeof v === 'object' && v ? v.any?.[0] : v))
      .join(', '),
  }),
  'fbar shade': (p) => ({
    ask: p.ask.replace(/^Show (.+)\.$/, 'Color $1 of the bar.').replace('Make the second bar just as long.', 'Color the second bar just as far.'),
    body: pic(bare(p.b)),
    key: `${p.ans.n}/${p.ans.d}`,
  }),
  'fbar both': (p) => {
    const m = /(\d+)\/(\d+)/.exec(p.ask);
    return m && { ask: `Cut the bar and color ${m[0]}.`, body: pic({ ...bare(p.b), nolab: true }), key: `${m[2]} equal parts, ${m[1]} colored` };
  },
  'fcircle shade': (p) => ({ ask: p.ask.replace(/^Show/, 'Color'), body: pic(bare(p.b)), key: `${p.ans.n} of ${p.ans.d} parts` }),
  'graph set': (p) =>
    p.b.type !== 'tally' && {
      ask: `${p.ask}${/[.]$/.test(p.ask) ? '' : '.'} ${p.b.type === 'bar' ? pi('graph.bars', 'Color the bars.') : p.b.type === 'plot' ? pi('graph.plot', 'Make an X for each one.') : pi('graph.pics', 'Draw the pictures.')}`,
      body: pic({ ...bare(p.b) }, { high: 2.2 }),
      key: pi('graph.key', 'see the numbers in the question'),
      wide: p.b.type === 'plot',
    },
  'groups share': (p) => {
    const n = Math.floor(p.b.pile / p.b.g);
    return { ask: `${p.ask} Draw them.`, body: pic(bare(p.b)), key: `${n} each${p.b.pile % p.b.g ? `, ${p.b.pile % p.b.g} left over` : ''}` };
  },
  'jugs pour': (p) => ({
    ask: p.ask.replace('Fill it', 'Color the jug up'),
    body: pic(bare(p.b), { high: 1.7 }),
    key: p.ask.replace('Fill it to ', 'up to '),
  }),
  'mirror paint': (p) => ({
    ask: pi('mirror.ask', 'Color the other half so that both sides match.'),
    body: pic(bare(p.b), { high: 1.9 }),
    key: pi('mirror.key', 'both sides match when you fold it'),
  }),
  'pic count': (p) => ({
    ask: p.ask.replace('Tap every', 'Cross out every').replace('one time.', 'as you count. How many?'),
    body: pic(bare(p.b)) + answer(),
    key: show(p.ans.count),
  }),
  'place cards': (p) => ({
    ask: `${p.ask.replace(/\.$/, '')} ${pi('place.suffix', 'with these digits.')}`,
    body: `<div class="big">${p.b.tray.map((d) => `<b class="tile">${d}</b>`).join(' ')}</div>${answer()}`,
    key: show(p.ans.n),
  }),
  'ruler draw': (p) => ({
    ask: pi('ruler.ask', 'Use a real ruler. Draw a line {size} {unit} long.', {
      size: show(p.ans.size),
      unit: p.b.unit === 'in' ? pi('ruler.unit.in', 'inches') : pi('ruler.unit.cm', 'centimeters'),
    }),
    body: box(0.55),
    key: pi('ruler.key', 'measure it with him'),
    wide: (p.b.unit === 'in' ? p.ans.size : p.ans.size / 2.54) > 3,
  }),
  'tens fill': (p) => {
    const [a, b] = /(\d+) \+ (\d+)/.exec(p.ask).slice(1).map(Number);
    return {
      ask: pi('tens.fill', 'Draw arrows to fill the ten. Then add.'),
      body: pic(bare(p.b)) + `<div class="big">${text(`${a} + ${b} = ?`)}</div>`,
      key: show(a + b),
    };
  },
  'tens make': (p) => ({
    ask: p.ask.replace('Put in', 'Draw').replace('blocks', 'dots').replace('block', 'dot'),
    body: pic(bare(p.b)),
    key: `${p.ans.n} dots`,
  }),
  'where put': (p) => ({ ask: p.ask.replace(/^Put the/, 'Draw this'), body: pic(bare(p.b), { high: 1.8 }), key: p.ans.rel }),
  'chart mark': (p) => ({
    ask: p.ask.replace('Color every', 'Color every'),
    body: pic({ ...bare(p.b) }),
    key: `${p.ans.mark.slice(0, 5).join(', ')}${p.ans.mark.length > 5 ? ' ... ' + p.ans.mark.at(-1) : ''}`,
    wide: true,
  }),
  'cut pick': (p) => ({
    ask: p.ask.replace('Tap every', 'Put a ring around every'),
    body: pic(bare(p.b)),
    key: `the ${p.ans.on.map(nth).join(', ')}`,
  }),
  'grid move': (p) => p.ans.x != null && { ask: p.ask, body: pic(bare(p.b), { k: 0.0062, high: 2.3 }), key: `${p.ans.x} across, ${p.ans.y} up` },
  'line hop': (p) => {
    const s = /(\d+) \+ (\d+)/.exec(p.ask);
    return {
      ask: `${pi('line.hops', 'Draw the hops on the line.')} ${s ? `${s[0]} = ?` : ''}`,
      body: pic({ ...bare(p.b), marks: [p.b.pin] }),
      key: show(p.ans.at),
      wide: true,
    };
  },
  'line pin': (p) => {
    const m = /pin on (.+)\.$/.exec(p.ask);
    return m && { ask: pi('line.mark', 'Mark {n} on the line.', { n: m[1] }), body: pic(bare(p.b)), key: pi('line.dot', 'a dot at {n}', { n: m[1] }), wide: true };
  },
  'ruler flag': (p) => ({
    ask: `How long is the ${p.b.thing}?`,
    body: pic(bare(p.b)) + answer(p.b.unit === 'in' ? 'inches' : p.b.unit === 'cm' ? 'cm' : 'blocks'),
    key: `${mixed(p.ans.at)} ${p.b.unit === 'block' ? 'blocks' : p.b.unit}`,
  }),
  'shapes pick': (p) => ({
    ask: p.ask
      .replace(/Tap every/, 'Put a ring around every')
      .replace(/^Tap the/, 'Put a ring around the')
      .replace(/(Who am I|What am I|Who are we|What are we)\?/, '$1? Put a ring around it.'),
    body: pic(bare(p.b)),
    key: `the ${p.ans.on.map(nth).join(', ')}`,
  }),
  'clock set': (p) => ({
    ask: p.ask.replace('Set the clock to', 'Draw the hands. Show').replace(/^Set the clock/, 'Draw the hands'),
    body: emptyClock(1.75),
    key: `${p.ans.h}:${String(p.ans.m).padStart(2, '0')}`,
  }),
  'bonds split': (p) => {
    const part = p.ans.parts[1];
    return {
      ask: `Break ${p.b.whole} into two parts. One part is ${part}.`,
      body: pic({ k: 'bonds', whole: p.b.whole, parts: [null, part], hands: 'fill', at: -1 }, { high: 1.7 }),
      key: show(p.b.whole - part),
    };
  },
  'cards sort': (p) => ({
    ask: p.ask === 'Sort the cards.' ? 'Write each number in the right box.' : `${p.ask} Write them in.`,
    body: `<div class="p-row">${p.b.list.map((t) => `<b class="tile">${text(t)}</b>`).join('')}</div>${bins(p.b.bins)}`,
    key: p.b.bins.map((n) => `${n}: ${p.ans.bins[n].join(', ')}`).join('. '),
  }),
  'shapes sort': (p) => ({
    ask: pi('letters.box', 'Write the letters in the right box.'),
    body: pic({ ...bare(p.b), bins: undefined, list: p.b.list.map((q, i) => ({ ...q, t: ABC[i] })) }) + bins(p.b.bins),
    key: p.b.bins
      .map(
        (n, b) =>
          `${n}: ${p.b.list
            .map((_, i) => i)
            .filter((i) => p.ans.put[i] === b)
            .map((i) => ABC[i])
            .join(', ')}`,
      )
      .join('. '),
  }),
  'bins sort': (p) => !hasColor(p.b) && { ask: pi('bins.line', 'Draw a line from each one to its box.'), body: pic(bare(p.b)), key: pi('bins.key', 'look at them together') },
};
HANDS['cards move'] = (p) =>
  p.b.mode === 'sort'
    ? HANDS['cards sort'](p)
    : {
        ask: p.ask,
        body: `${/tail|than/.test(p.ask) ? '' : `<div class="p-row">${p.b.list.map((t) => `<b class="tile">${text(t)}</b>`).join('')}</div>`}<div
          class="order">${p.b.ends ? `<small>${esc(p.b.ends[0])}</small>` : ''}${p.b.list.map(() => BLANK).join('<i>,</i>')}${p.b.ends ? `<small>${esc(p.b.ends[1])}</small>` : ''}</div>`,
        key: first(p.ans).order.join(', '),
      };
const bins = (l) => `<div class="bins">${l.map((n) => `<div><b>${text(n)}</b></div>`).join('')}</div>`;
const mixed = (v) => {
  const w = Math.floor(v),
    f = v - w;
  if (!f) return show(v);
  for (const d of [2, 4, 8]) if (Math.abs(f * d - Math.round(f * d)) < 1e-6) return `${w || ''} ${Math.round(f * d)}/${d}`.trim();
  return show(v);
};
// The number that belongs where the ? is.
function barAnswer({ total: t, parts: q, rows: l, diff: d, each: e, g }, sizes) {
  const sum = (a) => a.filter((v) => v !== '?').reduce((x, y) => x + +y, 0);
  if (q) return t === '?' ? sum(q) : q.includes('?') ? t - sum(q) : null;
  if (l) return d === '?' ? Math.abs(l[0] - l[1]) : l.includes('?') ? sizes?.[l.indexOf('?')] : null;
  return t === '?' ? e * g : e === '?' ? t / g : g === '?' ? t / e : null;
}
const barWords = (p) => {
  const a = first(p.ans),
    n = barAnswer(a, p.b.sizes);
  return (
    [
      a.total != null && `whole ${a.total}`,
      a.parts && `parts ${a.parts.join(' and ')}`,
      a.rows && `bars ${a.rows.join(' and ')}`,
      a.diff != null && `difference ${a.diff}`,
      a.each != null && `each ${a.each}`,
      a.g != null && `${a.g} parts`,
    ]
      .filter(Boolean)
      .join(', ')
      .replace(/\?/g, '(?)') + (n == null ? '' : `. The answer is ${show(n)}`)
  );
};

// ---------- the four big ways to answer ----------
// "38 + 27 = ?" is written big, everything else gets its own line for the answer.
function num(p) {
  if (p.listen || p.gen === 'hear_num' || hasColor(p.b)) return null;
  const sum = !p.story && p.ask.length < 34 && (p.ask.match(/(^| )\?(,? |$)/g) || []).length === 1 && !/[a-z]{3}/i.test(p.ask),
    unit = p.unit && p.unit !== '°' ? p.unit : '',
    key = `${show(p.ans)}${unit ? ' ' + unit : ''}`;
  if (p.blip)
    return p.blip.v
      ? {
          ask: `Blip wrote: ${sum || /\?$/.test(p.ask) ? p.ask.replace(/ = \?$/, ` = ${p.blip.v}`) : p.ask}${/ = \?$/.test(p.ask) ? '' : ` ${p.blip.v}`}. That is not right! Fix it.`,
          body: (p.b ? pic(bare(p.b)) : '') + answer(unit),
          key: `${key} (${WHAT[p.blip.why] || 'he slipped'})`,
        }
      : null;
  const bareAsk = !/[?.!]/.test(p.ask) && !sum;
  return {
    ask: sum ? '' : bareAsk ? `Write it with numbers: ${p.ask}` : p.ask,
    body: (p.b ? pic(bare(p.b)) : '') + (sum ? `<div class="big">${text(p.ask)}</div>` : / \?($|,? )/.test(p.ask) ? '' : answer(unit)),
    key,
    wide: !!p.b && isWide(p.b),
    plain: !p.b && !p.story,
  };
}
const WHAT = {
  'forgot-ten': 'he forgot the new ten',
  'off-by-one': 'he was one off',
  'small-from-big': 'he took the small digit from the big one',
  'kept-ten': 'he kept the ten he broke',
  'tops-and-bottoms': 'he added the bottoms too',
  added: 'he added',
  subtracted: 'he took away',
  'flip-digits': 'he swapped the digits',
};
function fill(p) {
  if (p.blip || hasColor(p.b)) return null;
  const { step, ...b } = bare(p.b),
    a = first(p.ans);
  if (b.k === 'column')
    return {
      ask: '',
      body: `${pic({ ...b, step: 0 }, { k: 0.0062, high: 1.5 })}<div class="work" style="min-height:${b.op === '/' ? 1.3 : b.op === 'x' && b.b > 9 ? 0.8 : 0.25}in"></div>`,
      key: columnValue(b),
      sum: true,
    };
  const twice = b.k === 'eq' && String(b.t || b.lines?.[0]).startsWith(p.ask); // the sum is in the picture already
  return {
    ask: twice
      ? ''
      : p.ask
          .replace('Fill in the holes.', 'Fill in the missing ones.')
          .replace('Same number in both boxes!', 'Write the same number in both boxes.'),
    body: pic({ ...b, hands: 'fill', at: -1, fill: [] }),
    key: (a.fill || []).map((v) => show(v?.any ? v.any[0] : v)).join(/□ R □/.test(b.t) ? ' R ' : ', '), // leftovers: 496 R 3
    wide: isWide(b),
  };
}
function choose(p) {
  if (p.gen === 'explain' || p.mode === 'explain')
    return { ask: p.ask, body: (p.b ? pic(bare(p.b), { high: 1.4 }) : '') + writingLine() + writingLine(), key: show(p.ans), wide: !p.b, tell: true };
  if (p.blip || hasColor(p.b)) return null;
  const pics = p.opts.some((o) => o.b),
    key = pics ? `the ${nth(p.opts.findIndex((o) => JSON.stringify(o.v) === JSON.stringify(p.ans)))}` : show(p.ans);
  return {
    ask: `${p.ask}${pics ? ' Put a ring around it.' : ''}`,
    body:
      (p.b ? pic(bare(p.b), { high: 1.6 }) : '') +
      `<div class="opts">${p.opts.map((o) => `<span>${o.b ? picture(bare(o.b), { k: 0.0042, max: 1.4, high: 1.1 }) : text(String(o.t ?? o.v))}</span>`).join('')}</div>`,
    key,
  };
}
export function paperItem(p, g = 2) {
  let q;
  grade = g;
  try {
    if (p.puzzle) q = puzzleItem(p);
    else if (p.mode === 'num' || p.mode === 'blip') q = num(p);
    else if (p.mode === 'fill') q = fill(p);
    else if (p.mode === 'pick' || p.mode === 'explain') q = choose(p);
    else {
      const h = p.b?.hands,
        f = HANDS[`${p.b?.k} ${h === true ? '' : h}`];
      q = f && !p.blip ? f(p) : null;
    }
  } catch (e) {
    console.warn('not for paper', p.gen, e.message);
    return null;
  }
  if (!q || !q.key) return null;
  return {
    ...q,
    wide: q.wide || (!!p.b && !p.puzzle && isWide(p.b) && /class="pic"/.test(q.body)),
    gen: p.gen,
    story: !!p.story,
    unit: p.unit,
    html: `${q.ask ? `<div class="p-q">${text(q.ask)}</div>` : ''}${q.body}`,
  };
}

// ---------- Monster Puzzles ----------
const lay = (l, t) =>
  `<small>${t ? 'Use these numbers, each one only once' : 'Use every number once'}: ${l.map((v) => `<b class="tile">${show(v)}</b>`).join(' ')}${t || ''}</small>`;
function puzzleItem(p) {
  const { b } = p,
    big = { k: 0.0086, max: 5.6, high: grade < 1 ? 2.1 : 2.4 },
    s = bare(b),
    k = b.k,
    end = p.steps.at(-1).b;
  if (k === 'bins') return null; // it is about colours
  let ask = p.ask
      .replace('Walk to the flag.', 'Draw the way to the flag.')
      .replace('Hop from', 'Draw the hops from')
      .replace(/^Paint/, 'Color')
      .replace('Lay the cards', 'Write the numbers in')
      .replace(' Tap to change it.', ' Draw the missing ones.')
      .replace('red line', 'dashed line')
      .replace(' Set the clock!', ' Draw the hands.')
      .replace(/^Pay/, 'Draw coins to pay'),
    body;
  if (p.mode === 'fill') body = picture({ ...s, hands: 'fill', at: -1, fill: [] }, big);
  else if (k === 'lines' || k === 'slots')
    body =
      picture(s, big) +
      lay(
        b.cards.filter((_, i) => !(b.put || []).includes(i)),
        k === 'slots' && b.cards.length > b.t.split('□').length - 1 ? ' (some may stay over)' : '',
      );
  else if (k === 'target') body = picture(s, { ...big, high: 1.8 }) + writingLine(0.45) + writingLine(0.45);
  else if (k === 'pour')
    body = picture(s, { ...big, high: 2 }) + '<small>Write down every step: fill, empty or pour.</small>' + writingLine(0.45) + writingLine(0.45);
  else if (k === 'stack')
    body =
      p.mode === 'num'
        ? picture(s, { ...big, high: 2.6 }) + answer('cubes')
        : picture({ ...s, nums: 'blank' }, big) + '<small>Write how many cubes stand on each square.</small>';
  else if (k === 'coins') body = box(1.3, b.tray.map((c) => ({ p: 'P = 1¢', n: 'N = 5¢', d: 'D = 10¢', q: 'Q = 25¢' })[c]).join(', '));
  else if (k === 'clock') body = emptyClock(2.4);
  else body = picture(s, big) + (p.mode === 'num' ? answer(p.unit === '°' ? 'degrees' : '') : '');
  const key =
    p.mode === 'num'
      ? show(p.ans)
      : k === 'coins'
        ? p.steps.at(-1).say.split('. ')[0]
        : k === 'clock'
          ? `${p.ans.h}:${String(p.ans.m).padStart(2, '0')}`
          : k === 'pour'
            ? p.steps.at(-1).say.split('. There')[0]
            : k === 'slots' || k === 'target'
              ? p.steps.at(-1).say.replace(/ Maybe you.*| Any other.*/, '')
              : picture(bare(end), { k: 0.0044, max: 3.2, high: 2.3 });
  return { ask, body, key, wide: true };
}
