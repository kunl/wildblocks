// i18n.js: zero-dependency locale layer (en + zh-CN).
const LANG_KEY = 'wb.lang';
const SUPPORTED = new Set(['en', 'zh-CN']);

let locale = resolveLocale();
let zhPack = null;
let zhLoading = null;

function normalizeLocale(raw) {
  if (!raw) return 'en';
  const s = String(raw).trim();
  if (s === 'zh' || /^zh[-_]/i.test(s)) return 'zh-CN';
  if (SUPPORTED.has(s)) return s;
  return 'en';
}

export function resolveLocale() {
  try {
    const stored = localStorage.getItem(LANG_KEY);
    if (stored) return normalizeLocale(stored);
  } catch { /* private mode */ }
  if (typeof navigator !== 'undefined') return normalizeLocale(navigator.language);
  return 'en';
}

export function getLocale() {
  return locale;
}

export function isZh() {
  return locale === 'zh-CN';
}

async function loadZh() {
  if (zhPack) return zhPack;
  if (!zhLoading) {
    zhLoading = import('./i18n/zh-CN.js').then((m) => {
      zhPack = m.default || m.zh || {};
      return zhPack;
    }).catch(() => { zhPack = {}; return zhPack; });
  }
  return zhLoading;
}

export async function initI18n() {
  locale = resolveLocale();
  document.documentElement.lang = locale === 'zh-CN' ? 'zh-CN' : 'en';
  if (locale === 'zh-CN') await loadZh();
  applyDom(document);
  const appTitle = document.querySelector('meta[name="apple-mobile-web-app-title"]');
  if (appTitle) appTitle.content = t('page.title', 'Wildblocks');
  try {
    const link = document.querySelector('link[rel="manifest"]');
    if (link && locale === 'zh-CN') {
      const res = await fetch(link.href);
      const j = await res.json();
      j.name = t('manifest.name', j.name || 'Wildblocks');
      j.short_name = t('manifest.short_name', j.short_name || 'Wildblocks');
      link.href = URL.createObjectURL(new Blob([JSON.stringify(j)], { type: 'application/manifest+json' }));
    }
  } catch { /* offline file:// */ }
}

function subst(s, vars) {
  if (!vars || !s) return s;
  return String(s).replace(/\{(\w+)\}/g, (_, k) => (vars[k] != null ? String(vars[k]) : `{${k}}`));
}

/** @param {string} key stable id @param {string} en English fallback (required for user-visible copy) */
export function t(key, en, vars) {
  const fb = en !== undefined ? en : key;
  if (locale !== 'zh-CN') return subst(fb, vars);
  const hit = zhPack?.[key];
  return subst(hit ?? fb, vars);
}

/** @deprecated use t(key, en, vars) */
export function tr(en, vars) {
  return t(en, en, vars);
}

export function setLocale(next, { reload = true } = {}) {
  const n = normalizeLocale(next);
  if (n === locale) return false;
  try { localStorage.setItem(LANG_KEY, n); } catch { }
  locale = n;
  if (typeof document !== 'undefined') document.documentElement.lang = n === 'zh-CN' ? 'zh-CN' : 'en';
  if (reload && typeof location !== 'undefined') location.reload();
  return true;
}

export function applyDom(root = document) {
  root.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.getAttribute('data-i18n');
    const fb = el.getAttribute('data-i18n-fb') || el.textContent || el.getAttribute('aria-label') || '';
    const v = t(key, fb);
    if (el.hasAttribute('data-i18n-placeholder')) el.placeholder = v;
    else if (el.hasAttribute('data-i18n-aria')) el.setAttribute('aria-label', v);
    else if (el.hasAttribute('data-i18n-title')) el.title = v;
    else if (el.tagName === 'TITLE') { el.textContent = v; if (typeof document !== 'undefined') document.title = v; }
    else el.textContent = v;
  });
  root.querySelectorAll('meta[data-i18n-content]').forEach((el) => {
    const key = el.getAttribute('data-i18n-content');
    const fb = el.getAttribute('data-i18n-fb') || el.getAttribute('content') || '';
    el.setAttribute('content', t(key, fb));
  });
}

// ---------- weeks overlay (zh-CN only; English weeks files untouched) ----------
const WEEK_TEXT_KEYS = new Set(['title', 'big', 'hook', 'life', 'explain', 'joke', 'say', 'ask']);
const overlayCache = new Map();

function deepMergeWeek(base, patch) {
  if (!patch) return base;
  const out = { ...base, ...patch };
  if (patch.build?.say && base.build) out.build = { ...base.build, say: patch.build.say };
  if (patch.words) out.words = patch.words;
  for (const arrKey of ['learn', 'again']) {
    if (!patch[arrKey]) continue;
    out[arrKey] = (base[arrKey] || []).map((step, i) => {
      const p = patch[arrKey][i];
      if (!p) return step;
      const s = { ...step, ...p };
      if (p.do && step.do) s.do = { ...step.do, ...p.do };
      return s;
    });
  }
  if (patch.why && base.why) {
    out.why = { ...base.why };
    for (const k of Object.keys(patch.why)) {
      out.why[k] = { ...base.why[k], ...patch.why[k] };
    }
  }
  return out;
}

export async function loadWeekOverlay(grade) {
  const g = grade === 'K' || grade === 'k' ? 0 : Number(grade);
  if (locale !== 'zh-CN') return null;
  if (overlayCache.has(g)) return overlayCache.get(g);
  const p = import(`./school/weeks/zh-CN/g${g}.js`).then((m) => m.default || {}).catch(() => ({}));
  overlayCache.set(g, p);
  return p;
}

export async function applyWeekOverlay(weekObj, grade) {
  if (!weekObj || locale !== 'zh-CN') return weekObj;
  const map = await loadWeekOverlay(grade);
  const patch = map?.[weekObj.id];
  return patch ? deepMergeWeek(weekObj, patch) : weekObj;
}

export function mergeWeekLesson(base, patch) {
  return deepMergeWeek(base, patch);
}

// for tests
export function _testSetLocale(loc) {
  locale = normalizeLocale(loc);
}
export function _testSetZhPack(pack) {
  zhPack = pack;
}