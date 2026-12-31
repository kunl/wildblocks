// Locale layer, week overlays, and zh voice selection (no browser, no npm).
import zhDefault from '../js/i18n/zh-CN.js';
import { pickZhVoice } from '../js/audio.js';
import {
  mergeWeekLesson,
  resolveLocale,
  setLocale,
  t,
  tr,
  _testSetLocale,
  _testSetZhPack,
} from '../js/i18n.js';

let fails = 0;
const check = (ok, msg) => {
  if (!ok) { fails++; console.log('FAIL', msg); } else console.log('ok  ', msg);
};

const store = {};
globalThis.localStorage = {
  getItem: (k) => (k in store ? store[k] : null),
  setItem: (k, v) => { store[k] = String(v); },
  removeItem: (k) => { delete store[k]; },
};

{ // resolveLocale + persistence key
  delete store['wb.lang'];
  const nav = globalThis.navigator;
  Object.defineProperty(globalThis, 'navigator', { value: { language: 'en-US' }, configurable: true });
  check(resolveLocale() === 'en', 'navigator en-US → en');
  Object.defineProperty(globalThis, 'navigator', { value: { language: 'zh-Hans-CN' }, configurable: true });
  check(resolveLocale() === 'zh-CN', 'navigator zh* → zh-CN');
  store['wb.lang'] = 'zh-CN';
  check(resolveLocale() === 'zh-CN', 'localStorage wb.lang wins');
  store['wb.lang'] = 'en';
  check(resolveLocale() === 'en', 'stored en');
  Object.defineProperty(globalThis, 'navigator', { value: nav, configurable: true });
}

{ // setLocale persists wb.lang and updates html lang
  const prevDoc = globalThis.document;
  globalThis.document = { documentElement: { lang: '' } };
  _testSetLocale('en');
  store['wb.lang'] = 'en';
  check(setLocale('zh-CN', { reload: false }) === true, 'setLocale changes locale');
  check(store['wb.lang'] === 'zh-CN', 'setLocale writes wb.lang');
  check(globalThis.document.documentElement.lang === 'zh-CN', 'setLocale sets html lang');
  _testSetLocale('en');
  store['wb.lang'] = 'en';
  if (prevDoc === undefined) delete globalThis.document; else globalThis.document = prevDoc;
}

{ // t / tr keyed fallback
  _testSetLocale('en');
  _testSetZhPack(null);
  check(t('k', 'Hello') === 'Hello', 'en mode t() returns English');
  check(tr('Pause') === 'Pause', 'en mode tr() unchanged');
  _testSetLocale('zh-CN');
  _testSetZhPack(zhDefault);
  check(t('title.play', 'PLAY') === '开始玩', 'zh t by stable key');
  check(t('hud.pause', 'Pause') === '暂停', 'zh hud.pause');
  check(t('missing.key', 'Fallback') === 'Fallback', 'zh missing key uses en fallback');
}

{ // week overlay merge
  const base = {
    id: '0-01',
    title: 'Sock sort',
    hook: 'English hook',
    learn: [{ say: 'step one' }, { say: 'step two', do: { ask: 'pick' } }],
    again: [{ say: 'review' }],
  };
  const patch = { title: '傻傻袜子分类', learn: [{ say: '第一步' }] };
  const m = mergeWeekLesson(base, patch);
  check(m.title === '傻傻袜子分类', 'overlay title');
  check(m.hook === 'English hook', 'missing overlay field keeps English');
  check(m.learn[0].say === '第一步', 'overlay learn[0]');
  check(mergeWeekLesson(base, null) === base, 'null patch is no-op');
}

{ // plan.load merges zh overlay for g0 weeks 0-01..0-04 when locale is zh-CN
  _testSetLocale('zh-CN');
  const plan = await import(`../js/school/plan.js?i18n=${Date.now()}`);
  const ok = await plan.load(0);
  check(ok, 'g0 lessons load');
  const w1 = plan.week('0-01');
  const w5 = plan.week('0-05');
  check(w1?.title === '傻傻袜子分类', '0-01 Chinese title from overlay');
  check(w5?.title && w5.title !== '傻傻袜子分类', '0-05 still English (no overlay)');
}

{ // zh voice pick
  check(pickZhVoice([{ lang: 'en-US', name: 'Alex' }]) == null, 'no zh voice → null');
  const cn = pickZhVoice([{ lang: 'en-US' }, { lang: 'zh-CN', name: 'Ting-Ting' }]);
  check(cn?.lang === 'zh-CN', 'prefers zh-CN');
}

console.log(fails ? `${fails} FAILED` : 'ALL PASS');
process.exit(fails ? 1 : 0);