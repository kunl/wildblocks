// paper_practice.js: the page "Pencil Power" for 2nd to 5th grade. Long written work with room for it: stacked sums, long division, fractions, decimals.
//   practiceGens(w)          -> the makers for this week, the week's own idea first
//   workCard(problem)        -> { html, rows } the printed sum on squared paper, or an empty box for fractions
import { t } from '../i18n.js';
import { squaredSum } from './paper_art.js';
import { text } from './paper_items.js';

// Written work he can do by himself, and from which week on. The page mixes the newest of these with the week's own problems.
const SKILLS = {
  2: [
    [1, 'add_2d', { max: 99, regroup: false }],
    [1, 'add_2d', { max: 90, regroup: true }],
    [13, 'add_2d', { max: 99, regroup: true }],
    [14, 'column_add', { digits: 2, max: 99 }],
    [15, 'add_many', { n: 3, max: 120 }],
    [20, 'column_sub', { digits: 2 }],
    [21, 'column_sub', { digits: 2, zeros: true }],
    [29, 'column_add', { digits: 3, max: 999 }],
    [31, 'column_sub', { digits: 3 }],
    [32, 'column_sub', { digits: 3, zeros: true }],
  ],
  3: [
    [1, 'column_add', { digits: 2, max: 150 }],
    [1, 'column_sub', { digits: 2 }],
    [1, 'column_add', { digits: 3, max: 999 }],
    [1, 'column_sub', { digits: 3, trades: 1 }],
    [14, 'add_big', { digits: 3, max: 1000 }],
    [15, 'sub_big', { digits: 3, zeros: true }],
    [28, 'order_ops', { level: 1 }],
    [32, 'mul_tens', { max: 90 }],
  ],
  4: [
    [1, 'column_add', { digits: 3, max: 1000 }],
    [1, 'column_sub', { digits: 3, zeros: true }],
    [7, 'column_add', { digits: 5 }],
    [8, 'column_sub', { digits: 5, zeros: true }],
    [11, 'column_mul', { digits: [3, 1] }],
    [11, 'column_mul', { digits: [4, 1] }],
    [14, 'column_mul', { digits: [2, 2], partial: true }],
    [17, 'column_div', { digits: [3, 1] }],
    [19, 'column_div', { digits: [4, 1] }],
    [23, 'frac_add', { d: [5, 6, 8, 10] }],
    [26, 'mixed_add', { d: [4, 5, 6, 8] }],
    [26, 'mixed_sub', { d: [4, 5, 6, 8] }],
    [27, 'frac_times_whole', { d: [3, 4, 5, 6, 8] }],
  ],
  5: [
    [1, 'column_mul', { digits: [4, 1] }],
    [1, 'column_div', { digits: [4, 1] }],
    [1, 'mixed_add', { d: [4, 5, 6, 8] }],
    [8, 'dec_add', { places: 2, uneven: true, max: 20 }],
    [8, 'dec_sub', { places: 2, uneven: true, max: 20 }],
    [9, 'column_mul', { digits: [2, 2] }],
    [10, 'column_mul', { digits: [3, 2] }],
    [14, 'column_div', { digits: [4, 2] }],
    [15, 'frac_add_unlike', { dens: [2, 3, 4, 5, 6, 8] }],
    [16, 'mixed_sub', { d: [2, 3, 4, 6], unlike: true }],
    [21, 'frac_times_frac', { d: [2, 3, 4, 5, 6] }],
    [27, 'dec_mul', { form: 'big' }],
    [28, 'dec_div', { form: 'whole' }],
    [31, 'mixed_mul', { d: [2, 3, 4], whole: true }],
  ],
};
// Makers of the lessons that are worth a row of written steps.
const WRITTEN = new Set(
  (
    'column_add column_sub column_mul column_div add_2d sub_2d add_2d1d sub_2d1d add_many add_big sub_big mul_big div_big frac_add frac_sub mixed_add mixed_sub ' +
    'frac_add_unlike frac_sub_unlike frac_times_whole frac_times_frac mixed_mul dec_add dec_sub dec_mul dec_div order_ops improper_to_mixed mixed_to_improper unit_div frac_of'
  ).split(' '),
);
const uniq = (l) => [...new Map(l.map((g) => [JSON.stringify(g), g])).values()];
// This week's written work first (at most half of the page), then the newest skills, one after the other.
export function practiceGens(w) {
  const own = uniq([...w.solo, ...w.together, ...w.test].filter((g) => WRITTEN.has(g[0]) && !g[1]?.partial)).slice(0, 4),
    words = w.grade === 5 && w.week > 14 ? { terms: true } : {},
    known = SKILLS[w.grade].filter(([from]) => from <= w.week).map(([, name, args]) => [name, { ...args, ...words }]),
    late = known.slice(-6).reverse();
  const turn = (w.week * 5) % late.length;
  const round = [...late.slice(turn), ...late.slice(0, turn)];
  return [...own, ...round, ...own, ...round, ...round, ...round]; // the page stops when it is full
}

const PLAIN = /^([\d,.]+) ([+−×÷]) ([\d,.]+)(?: = .*)?$/;
const num = (t) => String(t).replace(/,/g, '');
// How many rows of squares the work needs: trades on top, two rows for every digit of a quotient, one for every row of products.
const rowsFor = (op, a, b) => {
  const digits = (v) => num(v).replace('.', '').length;
  if (op === '÷' || op === '/') return 2 + 2 * Math.max(2, digits(a) - digits(b) + 1);
  if (op === '×' || op === 'x') return digits(b) > 1 && digits(a) > 1 ? 4 + digits(b) : 5;
  return 5;
};
export function workCard(p) {
  const b = p.b?.k === 'column' ? p.b : null;
  if (b) {
    const op = { '-': '−', x: '×', '/': '÷' }[b.op] || b.op,
      rows = (b.partial ? 9 : rowsFor(b.op, b.a, b.b)) + (b.c ? 1 : 0);
    return { html: squaredSum({ op, nums: [b.a, b.b, b.c].filter((v) => v != null), rows }), rows };
  }
  const m = PLAIN.exec(p.ask);
  if (m && !/\//.test(p.ask)) {
    const rows = rowsFor(m[2], m[1], m[3]) + (/\./.test(p.ask) ? 1 : 0);
    return { html: `<div class="big">${text(p.ask.replace(/( = .*)?$/, ' ='))}</div>${squaredSum({ rows })}`, rows: rows + 2 };
  }
  // fractions and long lines: the question, room for steps, a line for the answer
  return {
    html: `<div class="big">${text(p.ask.replace(/ = \?$/, ''))}</div><div class="p-draw steps"></div><div class="ans">${t('paper.practice.answerLabel', 'Answer')}<u class="p-gap"></u></div>`,
    rows: 7,
  };
}
export function practiceTip(w) {
  if (w.grade < 3 && w.week < 14) return t('paper.practice.tipK', 'Work it out your own way. Sticks for tens and dots for ones are fine, too.');
  return w.grade < 3
    ? t('paper.practice.tip12', 'One digit in every square. Ones under ones, tens under tens.')
    : t('paper.practice.tip35', 'One digit in every square. Then check one answer in a second way.');
}
