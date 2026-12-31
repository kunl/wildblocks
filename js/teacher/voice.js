// voice.js: reading out loud, with each word lighting up as it is said, and listening while he holds or taps the microphone.
import { audio, hush, say as clip, voiceFiles } from '../audio.js';
import { getLocale } from '../i18n.js';

/* ---------- words the voice can say ---------- */
const PART = {
  2: ['half', 'halves'],
  3: ['third', 'thirds'],
  4: ['fourth', 'fourths'],
  5: ['fifth', 'fifths'],
  6: ['sixth', 'sixths'],
  7: ['seventh', 'sevenths'],
  8: ['eighth', 'eighths'],
  9: ['ninth', 'ninths'],
  10: ['tenth', 'tenths'],
  12: ['twelfth', 'twelfths'],
  100: ['hundredth', 'hundredths'],
};
const SIGN = {
  '+': 'plus',
  '-': 'minus',
  '×': 'times',
  '÷': 'divided by',
  '=': 'is',
  '<': 'is less than',
  '>': 'is bigger than',
  '?': 'what',
  '□': 'what',
  _: 'what',
};
export function sayable(text) {
  // { out: what the voice says, at: where each written word starts in it }
  const words = String(text).split(/\s+/).filter(Boolean),
    at = [];
  let out = '';
  words.forEach((w, i) => {
    at.push(out.length);
    const m = /^(\W*)(.*?)([.,!?]*)$/.exec(w),
      end = m[3],
      c = w.replace(/[.,!?]+$/, ''),
      f = /^(\d+)\/(\d+)$/.exec(c),
      d = /^\$(\d+)(?:\.(\d\d))?$/.exec(c),
      t = /^(\d{1,2}):(\d\d)$/.exec(c);
    let s = w;
    if (SIGN[w]) s = SIGN[w];
    else if (f) {
      const p = PART[f[2]],
        n = +f[1];
      s = `${/^\d+$/.test(words[i - 1] || '') ? 'and ' : ''}${n === 1 && p ? 'one' : n} ${p ? p[n === 1 ? 0 : 1] : `over ${f[2]}`}${end}`;
    } else if (d) s = `${+d[1] ? `${d[1]} dollar${d[1] === '1' ? '' : 's'}` : ''}${+d[1] && +d[2] ? ' and ' : ''}${+d[2] ? `${+d[2]} cents` : ''}${end}`;
    else if (t) s = `${t[1]} ${t[2] === '00' ? "o'clock" : t[2][0] === '0' ? `oh ${t[2][1]}` : t[2]}${end}`;
    out += (out && i ? '' : '') + s + ' ';
  });
  return { out: out.trim(), at, words };
}
const pace = (w) => 130 + w.length * 58; // about how long a word takes, for voices that do not tell us where they are

/* ---------- choosing a voice ---------- */
const JOKE =
  /albert|bad news|bahh|bells|boing|bubbles|cellos|good news|jester|organ|superstar|trinoids|whisper|wobble|zarvox|fred|junior|ralph|kathy|eddy|flo|grandma|grandpa|reed|rocko|sandy|shelley|espeak/i;
let picked = null;
export function bestVoice(list) {
  const score = (v) =>
    (/^en/i.test(v.lang) ? 10 : -99) +
    (/en[-_]US/i.test(v.lang) ? 6 : 0) +
    (/premium|enhanced|natural|neural|siri/i.test(`${v.name} ${v.voiceURI}`) ? 12 : 0) +
    (/ava|samantha|allison|zoe|evan|nathan|aaron|google us english|aria|jenny|guy|christopher/i.test(v.name) ? 5 : 0) +
    (v.localService ? 1 : 0) -
    (JOKE.test(v.name) ? 40 : 0);
  return [...list].sort((a, b) => score(b) - score(a)).find((v) => score(v) > 0) || null;
}
let tts, ears;
const tool = async (n) => {
  try {
    return (await window.claude?.use?.(n)) || null;
  } catch {
    return null;
  }
};
export function findTools() {
  if (tts === undefined) {
    tts = null;
    ears = null;
    tool('tts').then((t) => {
      tts = t;
    });
    tool('dictation').then((d) => {
      ears = d;
    });
    checkMic();
  }
  try {
    window.speechSynthesis?.getVoices();
  } catch {}
}

/* ---------- speaking ---------- */
let run = 0;
const jobs = new Set(),
  later = (f, ms) => {
    const t = setTimeout(() => {
      jobs.delete(t);
      f();
    }, ms);
    jobs.add(t);
  };
export function quiet() {
  run++;
  for (const t of jobs) clearTimeout(t);
  jobs.clear();
  hush();
  try {
    tts?.stop?.();
  } catch {}
}
export const lineId = (t) => {
  let h = 7;
  for (const c of String(t)) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return `tb_${h.toString(36)}`;
}; // our own lines can have a recorded voice under this name
// speak(text, { who: 'burp' | 'blip', onWord(i) }) -> a promise that always settles, even when a browser forgets to say it is done
export function speak(text, { who = 'burp', onWord } = {}) {
  quiet();
  const my = run,
    { out, at, words } = sayable(text);
  if (!out) return Promise.resolve();
  const mine = () => my === run,
    total = words.reduce((t, w) => t + pace(w), 0);
  return new Promise((done) => {
    let over = false;
    const end = () => {
        if (over) return;
        over = true;
        if (mine()) onWord?.(-1);
        done();
      },
      walk = (k = 1) => {
        let t = 0;
        words.forEach((w, i) => {
          later(() => mine() && !over && onWord?.(i), t);
          t += pace(w) * k;
        });
      };
    later(end, total * 2 + 4000);
    if (!audio.st.voice) {
      walk(0.8);
      later(end, total * 0.8);
      return;
    }
    if (voiceFiles[lineId(text)] && audio.on) {
      walk(0.95);
      clip(text, lineId(text), end);
      return;
    }
    if (tts) {
      walk(0.95);
      tts.speak(out, { voice: who === 'blip' ? 'airy' : 'rounded', rate: 0.95, language: getLocale() === 'zh-CN' ? 'zh-CN' : 'en' }).then(end, (e) => {
        if (e?.code === 'not_granted') tts = null;
        end();
      });
      return;
    }
    const S = window.speechSynthesis;
    if (!S || !window.SpeechSynthesisUtterance) {
      walk(0.8);
      later(end, total * 0.8);
      return;
    }
    const u = new SpeechSynthesisUtterance(out);
    const zh = getLocale() === 'zh-CN';
    picked = picked || (zh
      ? (S.getVoices().find(v => /^zh[-_]CN/i.test(v.lang)) || S.getVoices().find(v => /^zh/i.test(v.lang)) || null)
      : bestVoice(S.getVoices()));
    if (picked) u.voice = picked;
    u.lang = picked?.lang || (zh ? 'zh-CN' : 'en-US');
    u.rate = who === 'blip' ? 1 : 0.92;
    u.pitch = who === 'blip' ? 1.6 : 0.85;
    let told = false;
    u.onboundary = (e) => {
      if (!mine() || (e.name && e.name !== 'word')) return;
      told = true;
      let i = at.length - 1;
      while (i > 0 && at[i] > e.charIndex) i--;
      onWord?.(i);
    };
    u.onstart = () =>
      later(() => {
        if (mine() && !told && !over) walk(1.05);
      }, 500);
    u.onend = end;
    u.onerror = () => {
      if (!mine()) return done();
      walk(0.8);
      later(end, total * 0.8);
    };
    S.speak(u);
  });
}

/* ---------- listening: only between his tap and the end of his sentence ---------- */
const SR = () => window.SpeechRecognition || window.webkitSpeechRecognition;
let refused = false;
// The browser asks before it listens for the first time. That question belongs to Dad, so he tries the microphone on his page,
// and the child sees the button only when the browser says that it will not ask, or after Dad's try worked since the page was opened.
let clear = false;
export async function checkMic() {
  if (clear || ears) return clear; // inside Claude nobody can tell beforehand, so there Dad's try counts for this visit
  try {
    const p = await navigator.permissions.query({ name: 'microphone' });
    clear = p.state === 'granted';
  } catch {
    clear = false; // a browser that does not say: better no button than a question
  }
  return clear;
}
export const hasEars = () => !refused && (!!ears || !!SR());
export const canHear = () => clear && hasEars();
export function hear({ onText, onEnd }) {
  // start straight from the tap. -> stop()
  quiet();
  let text = '',
    over = false,
    off = [];
  const end = (why) => {
    if (over) return;
    over = true;
    clearTimeout(cap);
    off.forEach((f) => f?.());
    if (why === 'no') refused = true;
    else if (text) clear = true;
    onEnd(text.trim(), why);
  };
  let stop = () => {};
  const cap = setTimeout(() => stop(), 20000);
  if (ears) {
    let sure = '';
    const go = ears.start();
    off = [
      ears.onPartial?.((e) => {
        text = `${sure} ${e.text}`;
        onText(text.trim());
      }),
      ears.onFinal?.((e) => {
        sure = `${sure} ${e.text}`;
        text = sure;
        onText(text.trim());
      }),
      ears.onState?.((e) => {
        if (e.state === 'idle') end(e.reason);
      }),
    ];
    Promise.resolve(go).catch((e) => end(e?.code === 'not_granted' ? 'no' : 'later'));
    stop = () => {
      Promise.resolve(ears.stop?.()).then(
        () => end('done'),
        () => end('done'),
      );
    };
    return () => stop();
  }
  try {
    const r = new (SR())();
    r.lang = 'en-US';
    r.interimResults = true;
    r.continuous = false;
    r.maxAlternatives = 1;
    r.onresult = (e) => {
      text = [...e.results].map((x) => x[0].transcript).join(' ');
      onText(text.trim());
    };
    r.onerror = (e) => end(/not-allowed|service-not-allowed|audio-capture/.test(e.error) ? 'no' : 'later');
    r.onend = () => end('done');
    r.start();
    stop = () => {
      try {
        r.stop();
      } catch {
        end('done');
      }
    };
  } catch {
    end('later');
  }
  return () => stop();
}
