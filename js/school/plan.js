// plan.js: the whole school program in one place. Works in node and in the browser, no build step.
//   weeks(2)          the 36 weeks of 2nd grade (outline, plus the lessons once load(2) has run)
//   week('2-07')      one week            needsOf('2-07')   the earlier weeks it leans on
//   standard(code)    what a standard means and where it is taught
//   coverage()        every standard with its weeks, and any that are missing
//   await load(2)     brings in js/school/weeks/g2.js when it exists
// Ids are grade-week with 0 for kindergarten: '0-01' to '5-36'. 'K-01' works too.
import OUTLINE from './weeks/outline.js';
import { STANDARDS, STANDARD, GRADES } from './standards.js';
import { getLocale, loadWeekOverlay, mergeWeekLesson } from '../i18n.js';

export { STANDARDS, GRADES };
export const GRADE_NAMES = ['Kindergarten', '1st grade', '2nd grade', '3rd grade', '4th grade', '5th grade'];
export const STRANDS = {
  number: 'Counting and place value', facts: 'Number facts', addsub: 'Adding and subtracting', muldiv: 'Multiplying and dividing',
  fractions: 'Fractions', decimals: 'Decimals', measure: 'Measuring', time: 'Time', money: 'Money', geometry: 'Shapes and space',
  data: 'Graphs and data', algebra: 'Patterns and unknowns',
};

const byId = new Map(OUTLINE.map((w) => [w.id, w]));
const lessons = new Map();   // id -> lesson from g0.js to g5.js
const loading = new Map();   // grade -> promise, so a file is only asked for once
const trouble = new Map();   // grade -> why its lesson file could not be used

export const gradeNo = (g) => (g === 'K' || g === 'k' ? 0 : Number(g));
const cleanId = (id) => String(id).replace(/^k/i, '0');
const joined = (w) => (lessons.has(w.id) ? { ...w, ...lessons.get(w.id), id: w.id, grade: w.grade, week: w.week, hasLesson: true } : { ...w, hasLesson: false });

export const weeks = (grade) => OUTLINE.filter((w) => w.grade === gradeNo(grade)).map(joined);
export const allWeeks = () => OUTLINE.map(joined);
export function week(id) { const w = byId.get(cleanId(id)); return w ? joined(w) : null; }

// The weeks this one leans on. deep: all the way down, oldest first, for finding where a gap started.
export function needsOf(id, deep = false) {
  const w = byId.get(cleanId(id)); if (!w) return [];
  if (!deep) return w.needs.slice();
  const seen = new Set(), dig = (x) => byId.get(x)?.needs.forEach((n) => { if (!seen.has(n)) { seen.add(n); dig(n); } });
  dig(w.id); return [...seen].sort();
}
export const usedBy = (id) => OUTLINE.filter((w) => w.needs.includes(cleanId(id))).map((w) => w.id);
export function nextWeek(id) { const i = OUTLINE.findIndex((w) => w.id === cleanId(id)); return i < 0 || !OUTLINE[i + 1] ? null : joined(OUTLINE[i + 1]); }
// The six weeks a unit test looks back over.
export function unitWeeks(id) { const w = byId.get(cleanId(id)); if (!w) return []; const last = Math.ceil(w.week / 6) * 6; return weeks(w.grade).filter((x) => x.week > last - 6 && x.week <= last); }

// A standard is taught in the weeks of its own grade. Review weeks of the next grade show up as `again`.
export function standard(code) {
  const s = STANDARD[code]; if (!s) return null;
  const on = OUTLINE.filter((w) => w.codes.includes(code)), own = (w) => GRADES[w.grade] === s.grade;
  return { ...s, weeks: on.filter(own).map((w) => w.id), again: on.filter((w) => !own(w)).map((w) => w.id) };
}
export function coverage() {
  const all = STANDARDS.map((s) => standard(s.code));
  const byGrade = Object.fromEntries(GRADES.map((g) => [g, all.filter((s) => s.grade === g)]));
  return { all, byGrade, missing: all.filter((s) => !s.weeks.length).map((s) => s.code) };
}

// Brings in the lessons of one grade. Resolves to true when there are lessons, false when the file is not there yet.
export function load(grade) {
  const g = gradeNo(grade);
  if (!loading.has(g)) loading.set(g, import(`./weeks/g${g}.js`).then(async (m) => {
    const ok = take(g, m);
    if (ok && getLocale() === 'zh-CN') {
      const overlay = await loadWeekOverlay(g);
      for (const id of Object.keys(overlay || {})) {
        const base = lessons.get(cleanId(id));
        if (base) lessons.set(cleanId(id), mergeWeekLesson(base, overlay[id]));
      }
    }
    return ok;
  }, (e) => { trouble.set(g, String(e?.message || e)); return false; }));
  return loading.get(g);
}
export const loadTrouble = (grade) => trouble.get(gradeNo(grade)) || null;
function take(g, m) {
  const list = m.default || m.WEEKS || m.weeks || m[`G${g}`];
  if (!Array.isArray(list)) { trouble.set(g, `g${g}.js must export a list of weeks as default`); return false; }
  const odd = list.filter((w) => byId.get(cleanId(w.id))?.grade !== g).map((w) => w.id);
  if (odd.length) trouble.set(g, `g${g}.js has weeks that are not in the plan: ${odd.join(', ')}`);
  for (const w of list) if (!odd.includes(w.id)) lessons.set(cleanId(w.id), w);
  return list.length > odd.length;
}
