// parent.js: Dad's page for the AI teacher. It opens behind the grown-up gate (screens.js, gateGrown).
//   parentPage(screenElement, { back })    noteBox(element) shows the weekly note on its own, for the main grown-ups page.
import { t } from '../i18n.js';
import { esc } from '../ui.js';
import { cur, getBrain } from '../save.js';
import { SKILLS } from '../math.js';
import * as A from './ai.js';
import { gradeNow, grownUpPage } from './talk.js';
import { HELPLINES } from './safety.js';
import { hear, hasEars, checkMic, findTools } from './voice.js';

const $ = (r, s) => r.querySelector(s),
  money = (n) => (n >= 0.995 ? `$${n.toFixed(2)}` : n >= 0.01 ? `${Math.round(n * 100)} cents` : n > 0 ? 'under 1 cent' : '0 cents');
const cents = (n) => {
  const c = +(n * 100).toFixed(n < 0.002 ? 2 : 1);
  return `${c} cent${c === 1 ? '' : 's'}`;
};
const LINKS = {
  keys: 'https://platform.claude.com/keys/api-keys',
  limit: 'https://platform.claude.com/spending/spend-limits',
  bill: 'https://support.claude.com/en/articles/9876003',
  credit: 'https://support.claude.com/en/articles/17154008-monthly-api-credits-for-max-ultra-and-team-plans',
  data: 'https://privacy.claude.com/en/articles/7996866-how-long-do-you-store-my-organization-s-data',
  browser: 'https://platform.claude.com/docs/en/manage-claude/authentication',
};
const a = (k, t) => `<a href="${LINKS[k]}" target="_blank" rel="noopener noreferrer">${t}</a>`,
  when = (t) => new Date(t).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
const MODE = { explain: 'Help with', ask: 'Asked', blip: 'Taught Blip', story: 'Story', lesson: 'Lesson' };
const modeLbl = (k) => t(`parent.mode.${k}`, MODE[k] || 'Talk');

export function parentPage(host, { back } = {}) {
  const grade = gradeNow(),
    draw = () => {
      host.hidden = false;
      host.className = 'sheet';
      host.innerHTML = page(grade);
      wire();
    },
    say = (id, t, good) => {
      const e = $(host, id);
      if (e) {
        e.textContent = t;
        e.className = `say ${good == null ? '' : good ? 'good' : 'bad'}`;
      }
    };
  function wire() {
    const on = (s, f) => {
      for (const b of host.querySelectorAll(s)) b.onclick = () => f(b);
    };
    on('#aback', () => back?.());
    on('[data-seen]', () => {
      A.seenFlags(); // only his own tap says that he has read it
      draw();
    });
    on('#ahelp', () => grownUpPage(cur()?.name || ''));
    on('[data-on]', (b) => {
      if (+b.dataset.on) return test(); // on means: it has just answered
      A.switchOff();
      draw();
    });
    on('[data-mic]', (b) => {
      A.setSettings({ mic: +b.dataset.mic });
      draw();
    });
    on('[data-model]', (b) => {
      A.setSettings({ model: b.dataset.model, trouble: null });
      draw();
    });
    on('[data-q]', (b) => {
      A.setSettings({ capQ: +b.dataset.q });
      draw();
    });
    on('[data-usd]', (b) => {
      A.setSettings({ capUSD: +b.dataset.usd });
      draw();
    });
    on('#atry', (b) => {
      if (!hasEars()) return say('#amsay', t('parent.micNoBrowser', 'This browser cannot listen here. Typing works, and so does the microphone on the keyboard.'), false);
      say('#amsay', t('parent.micPrompt', 'Say yes if you are asked, then say a few words.'));
      b.disabled = true;
      hear({
        onText: (heard) => say('#amsay', t('parent.micHear', 'I hear: {t}', { t: heard })),
        onEnd: async (t, why) => {
          b.disabled = false;
          const ok = !!t || (why !== 'no' && (await checkMic()));
          const text = t
            ? t('parent.micWorks', 'It works. It heard: "{heard}".', { heard: t })
            : ok
              ? t('parent.micEmpty', 'You are allowed, but it heard nothing. Try once more, a bit louder.')
              : t('parent.micDenied', 'The microphone is not allowed here, so typing it is.');
          say('#amsay', text, !!t);
        },
      });
    });
    on('[data-stays]', (b) => {
      A.setSettings({ stays: +b.dataset.stays });
      draw();
      say(
        '#aon',
        +b.dataset.stays
          ? t('parent.staysOn', 'Good. From now on he is on by himself when you open the page.')
          : t('parent.staysOff', 'Then tap On each time you open the page. Until you do, there is the built-in help.'),
        true,
      );
    });
    const form = $(host, '#akey');
    if (form)
      form.onsubmit = (e) => {
        e.preventDefault();
        const i = $(form, 'input'),
          r = A.saveKey(i.value);
        i.value = '';
        if (!r.ok) return say('#asay', r.why, false);
        draw();
        test();
      }; // the box is emptied before anything else happens
    on('#atest', test);
    let sure = 0;
    on('#arm', (b) => {
      if (!sure++) {
        b.textContent = t('parent.removeAgain', 'Tap again to remove it');
        return;
      }
      A.removeKey();
      A.setSettings({ on: 0 });
      draw();
      say('#aon', t('parent.keyGone', 'The key is gone from this device. To be safe, delete it in the Claude Console too.'), true);
    });
    on('[data-tag]', (b) => {
      A.setSettings({ topics: A.settings().topics.filter((t) => t !== b.dataset.tag) });
      draw();
    });
    const add = $(host, '#atopic');
    if (add)
      add.onsubmit = (e) => {
        e.preventDefault();
        const t = $(add, 'input').value.trim(),
          n = A.settings().topics.length;
        if (!t) return;
        const s = A.setSettings({ topics: [...A.settings().topics, t] });
        draw();
        say('#atsay', s.topics.length > n ? t('parent.topicAdded', 'Added {t}.', { t }) : t('parent.topicBad', 'That one is not on the menu for a math game. Try another.'), s.topics.length > n);
      };
    let clear = 0;
    on('#aclear', (b) => {
      if (!clear++) {
        b.textContent = t('parent.clearAgain', 'Tap again to clear them all');
        return;
      }
      const kept = A.clearTalks();
      draw();
      if (kept) say('#acsay', t('parent.cleared', 'Cleared. The note at the top of this page stays until you have read it.'), null);
    });
    const box = $(host, '#anote');
    if (box) noteBox(box);
  }
  async function test() {
    const claude = A.power() === 'claude';
    say(
      '#aon',
      claude
        ? t('parent.testClaude', 'Asking him one small question. Claude may ask for your permission now: that is this. The answer can take a minute.')
        : t('parent.testAsk', 'Asking him one small question...'),
    );
    for (const b of host.querySelectorAll('#atest, [data-on]')) b.disabled = true;
    const r = await A.testPower();
    if (!$(host, '#aon')) return;
    draw();
    if (r.ask) {
      // only he can tell: a page can not see whether Claude asked
      $(host, '#aon').insertAdjacentHTML(
        'afterend',
        `<div class="card2"><p><b>${t('parent.permAsk', 'Did Claude ask for your permission again just now?')}</b></p><div class="opt"><button data-stays="1">${t('parent.permNo', 'No, it just worked')}</button><button data-stays="0">${t('parent.permYes', 'Yes, it asked')}</button></div></div>`,
      );
      wire();
    }
    const slow = r.ok && r.secs * 1000 > A.SAY_MS && !claude ? t('parent.testSlow', ' That is slow. When he is this slow in the game, the built-in help takes over.') : '';
    say(
      '#aon',
      r.ok
        ? t('parent.testOk', 'It works, and it is on now. It took {secs} seconds. He said: "{said}"{slow}', { secs: r.secs, said: r.say, slow })
        : t('parent.testFail', '{status} {say}', { status: A.aiOn() ? t('parent.testStillOn', 'He is still on, but this test did not work.') : t('parent.testOff', 'It is off.'), say: r.say }),
      r.ok,
    );
  }
  draw();
  findTools();
  A.findClaude().then((c) => {
    if (c && $(host, '#aback')) draw();
  });
}

function page(grade) {
  const s = A.settings(),
    st = A.status(),
    u = A.meter(),
    p = st.power,
    m = A.modelOf(s.model),
    per = A.perQuestion(m.id, grade),
    T = A.talks(),
    M = T.filter((t) => !t.private),
    opt = (k, list, v) => `<div class="opt">${list.map(([x, t]) => `<button data-${k}="${x}" class="${+x === +v ? 'on' : ''}">${t}</button>`).join('')}</div>`;
  const name = cur()?.name,
    kid = name && name !== 'Hero' ? name : 'your child',
    awake = p && !/^(off|asleep)$/.test(st.why);
  const state =
    {
      none: 'Off. There is no key yet. Everything else in the game works without it.',
      off: `Off. It stays off until you switch it on here.${p === 'claude' ? ' Inside Claude it uses your own Claude plan, so it needs no key and there is no extra bill.' : ''}`,
      asleep:
        s.stays === 0
          ? `Asleep. Claude asks for permission each time this page is opened, and that question should come to you, not to ${kid}. Tap On to wake him up. Until then there is the built-in help.`
          : `Resting, because the page was opened again. Tap On once more. If Claude does not ask you again, he will be on by himself from then on. Until then ${kid} has the built-in help.`,
      cap: 'Done for today. The daily limit is used up, and he goes on with the built-in help.',
      rest: 'Resting for a minute after too many requests.',
      offline: 'This device is offline, so he uses the built-in help.',
    }[st.why] ||
    A.TROUBLE[st.why] ||
    (p === 'claude'
      ? `On${s.stays === 1 ? '' : ' until this page is closed'}. It uses your own Claude plan, so there is no key and no extra bill.`
      : p === 'fake'
        ? 'Pretend AI for testing.'
        : 'On.');
  return `<div class="pg ai-page"><div class="row"><h1 class="sp">${t('parent.aiTitle', 'The AI teacher')}</h1><button class="btn sm" id="aback">${t('Back', 'Back')}</button></div>${notes(T)}
  <p>With this on, Professor Burpington can talk with ${esc(kid)} about math and how things work. "Help me" turns into a real talk about the problem that went wrong. On the map and in school there is
    a button to ask${t(' the Professor', ' the Professor')} anything, get a story problem with ${esc(kid)} in it, or get a small lesson on any math topic. In lessons, ${esc(kid)} can teach Blip out loud.</p>
  <p>Without it, "Help me" still works on every problem, with our own steps and taps only. Then there is no typing and no microphone anywhere.</p>
  <p>The game checks the numbers the AI writes before he sees them. What it finds wrong or cannot read goes back once, and after that he gets the built-in help. It catches nearly all
    mistakes, not every one.</p>
  <p><b>${esc(state)}</b></p>${
    !p
      ? ''
      : opt(
          'on',
          [
            [1, 'On'],
            [0, 'Off'],
          ],
          +awake,
        )
  }<p class="say" id="aon" aria-live="polite"></p>
  ${p === 'claude' || st.why === 'denied' ? '' : keyPart()}
  <h2>${t('parent.whichTeacher', 'Which teacher')}</h2><div class="ai-models">${A.MODELS.map((x) => {
    const c = A.perQuestion(x.id, grade);
    return `<button class="ai-model ${x.id === m.id ? 'on' : ''}" data-model="${x.id}"><b>${x.label}</b><em>${p === 'claude' ? '' : `about ${money(c.usd * 40)} for 40 questions`}</em>
      <small>${x.note}</small></button>`;
  }).join('')}</div>
  ${p === 'claude' ? '' : `<p>${costWords(per)} One question is one time he answers or asks, so a talk is about six.</p>`}
  <h2>${t('parent.dailyLimit', 'Daily limit')}</h2><p>${t('parent.questionsDay', 'Questions a day')}</p>${opt(
    'q',
    [
      [15, '15'],
      [40, '40'],
      [80, '80'],
      [150, '150'],
    ],
    s.capQ,
  )}${
    p === 'claude'
      ? ''
      : `<p>Money a day</p>${opt(
          'usd',
          [
            [0.25, '25 cents'],
            [0.5, '50 cents'],
            [1, '$1'],
            [2, '$2'],
          ],
          s.capUSD,
        )}`
  }
  <div class="card2"><b>${t('Today', 'Today')}</b><p>${u.q} of ${s.capQ} questions</p><div class="ai-bar">
    <i class="${u.q >= s.capQ ? 'full' : ''}" style="width:${Math.min(100, s.capQ ? (u.q / s.capQ) * 100 : 100)}%"></i>
    </div>${
      p === 'claude'
        ? ''
        : `<p>${money(u.usd)} of ${money(s.capUSD)}</p><div class="ai-bar">
    <i class="${u.usd >= s.capUSD ? 'full' : ''}" style="width:${Math.min(100, s.capUSD ? (u.usd / s.capUSD) * 100 : 100)}%"></i>
    </div>`
    }<small>All time: ${u.all.q} questions${p === 'claude' ? '' : `, ${money(u.all.usd)}`}. ${t('Today', 'Today')} the checker sent ${u.back} answer${u.back === 1 ? '' : 's'} back before he saw
      ${u.back === 1 ? 'it' : 'them'}. The meter lives in this browser. The Claude Console has the exact bill.</small></div>
  <h2>${t('parent.storiesAbout', 'What his stories can be about')}</h2><p>Tap one to take it off.</p>
    <div class="ai-tags">${s.topics.map((t) => `<button data-tag="${esc(t)}">${esc(t)}</button>`).join('') || t('parent.nothingTopics', 'Nothing here yet.')}</div><form class="row" id="atopic">
    <input type="text" maxlength="30" placeholder="${t('parent.addTopicPh', 'Add one, like trains')}" aria-label="${t('parent.addTopic', 'Add a topic')}" style="max-width:300px"><button class="btn sm">${t('parent.add', 'Add')}</button></form><p class="say" id="atsay"></p>
  <h2>${t('parent.microphone', 'Microphone')}</h2>
    <p>It listens only while he holds the button, or from one tap to the next. The listening is done by the browser, and some browsers send the sound to Apple or Google to turn it into
      words. The game keeps the words, never the sound.</p>${opt(
        'mic',
        [
          [1, 'On'],
          [0, 'Typing only'],
        ],
        s.mic,
      )}
    <p>The microphone button shows up for ${esc(kid)} only after you have tried it here. The first time, the browser asks for permission, and that question should come to you.</p>
    <div class="opt"><button id="atry">Try the microphone</button></div><p class="say" id="amsay" aria-live="polite"></p>
  <h2>${t('parent.weekNote', 'This week, in plain words')}</h2><div id="anote"></div>
  <h2>${t('parent.hisTalks', 'His talks')}</h2>
    <p>Math talks are kept on this device only, the last 200. The talk screen tells him that Mom and Dad can read
      them. What he types or says is kept only when it is plainly about math. Everything else is not kept anywhere.</p>${
        M.length
          ? `${M.slice(0, 60)
              .map(talk)
              .join('')}${M.length > 60 ? `<p>And ${M.length - 60} older ones.</p>` : ''}<div class="opt"><button id="aclear">Clear all talks</button></div>`
          : `<p>${t('parent.noneYet', 'None yet.')}</p>`
      }<p class="say" id="acsay"></p>
  <h2>${t('parent.serious', 'If he says something serious')}</h2>
    <p>The game looks for words about being hurt, scared, sad, alone or in danger, and the AI looks too. Then the lesson stops, a calm page tells him to go to a grown-up he trusts, and a note
      stands at the top of this page, with a mark on the ${t('Grown-ups', 'Grown-ups')} button. The note is always the same, and the words are never kept, so that kids always feel safe asking for help.
      Neither one catches everything, and sometimes it will be nothing. The game cannot call or message you.</p>
    <div class="opt"><button id="ahelp">See the page he can show you</button></div>
  <h2>${t('parent.whatSent', 'What is sent')}</h2>
    <p>His hero name, grade, the problem, his last few answers, and what he types or says. Not his save, and nothing else about your family. If you named his hero with his real first
      name, that name goes along, so a made-up one is better. ${keeps()} ${a('data', 'How Anthropic handles data')}</p></div>`;
}
const costWords = (per) =>
  per.real
    ? `So far one question has cost about ${cents(per.usd)}.`
    : `That is a guess, made from the size of what the game sends. One question comes to about ${cents(per.usd)}. After 20 questions this page shows the real number.`;
const keeps = () =>
  'Anthropic says it deletes what is sent within 30 days, and keeps it longer when its safety checks flag something (up to 2 years) or the law asks for it.';
// One note, the same for every worry and always for today. It never says what it was about, when it was, or that there was more than one,
// because there is nothing on the device that could tell. So nobody can work anything out from it.
const helpLines = () => `<small>Help lines in the US, day and night: ${HELPLINES.map((h) => `${esc(h.name)} <b>${esc(h.say)}</b>`).join(', ')}.</small>`;
const notes = (l) =>
  l
    .filter((t) => t.private)
    .map(
      (
        t,
      ) => `<div class="ai-first"><p>The calm page opened today. Please sit with ${esc(t.hero && t.hero !== 'Hero' ? t.hero : 'your child')} quietly today and ask how he is. We never keep the words,
    so kids always feel safe asking for help.</p>${helpLines()}<div class="opt"><button data-seen>I have read this</button></div></div>`,
    )
    .join('');
function keyPart() {
  return `<h2>Your key</h2><div class="card2">${
    A.hasKey()
      ? `<p>Saved on this device: <b>${esc(A.maskKey())}</b></p><div class="opt"><button id="atest">Test it</button>
    <button id="arm">Remove it</button></div>`
      : `<p><b>Know this first.</b> Anthropic advises against keys in a web page, because whoever uses the page can read them. ${a('browser', 'What they say')}. This game has no server of its own, so this is
      the only way without one. It is a fair trade only if you do all three steps, so a lost key can cost little and dies on its own.</p>
    <ol><li>Open ${a('keys', 'API keys in the Claude Console')} and make a new key only for this game. Choose one workspace, and an end date: 30 days is a good pick. The end date
      can only be set when you make the key.</li>
    <li>Set a low monthly limit on ${a('limit', 'the spend limits page')}. ${`$${Math.ceil(A.settings().capUSD * 31) || 5}`} covers the daily limit below.</li>
    <li>Paste the key here.</li></ol><form id="akey">
    <input type="password" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="sk-ant-..." aria-label="Claude API key"><p><button class="btn sm">Save and switch on</button>
    </p></form>`
  }<p class="say" id="asay" aria-live="polite"></p>
  <small>The API is billed apart from a Claude subscription. ${a('bill', 'Why that is')}. Some paid plans come with API credit each month that you can link first.
    ${a('credit', 'How to link it')}.</small>
  <small>The key stays in this browser. It is never in his save, the online copy or the save code. But anyone who uses this browser, and any other page on this same website, could use
    it. When it reaches its end date the teacher goes quiet, and this page tells you to make a new one.</small></div>`;
}
const OWN = '<em>(not about math, so not kept)</em>';
const mark = (t) => (t.flag === 'note' ? ', a note' : '');
const talk = (t) =>
  `<details class="ai-talk">
    <summary>${esc(modeLbl(t.mode))} ${esc(t.about || '')} <em>${esc(when(t.at))}${t.hero ? `, ${esc(t.hero)}` : ''}${mark(t)}</em></summary>
    <div>${(t.lines || [])
      .map((l) => {
        const name = l.who === 'child' ? 'Him' : l.who === 'blip' ? 'Blip' : 'Burpington',
          by = l.by && l.by !== 'ai' ? ` <em>${esc(l.by === 'game' ? 'the game itself' : l.by)}</em>` : '';
        const right = l.right == null ? '' : l.right ? ' <em>right</em>' : ' <em>not yet</em>';
        return `<p${l.who === 'child' ? ' class="kid"' : ''}><b>${name}:</b> ${l.own ? OWN : esc(l.say)}${by}${right}</p>`;
      })
      .join('')}</div></details>`;

/* ---------- the weekly note ---------- */
const DAY = 864e5,
  SLIP = {
    'off-by-one': 'counted the start number',
    'off-by-ten': 'slipped a ten',
    'forgot-ten': 'forgot the new ten',
    'flipped-digits': 'took the small digit from the big one',
    added: 'added instead',
    subtracted: 'took away instead',
    'one-group-off': 'was one group off',
    'wrong-size': 'mixed up bigger and smaller',
    'wrong-place': 'added to the wrong place',
    'used-total': 'gave the total',
  };
const HOME = {
  facts: 'Put 13 pennies on the table and cover some with a cup. Ask how many are hiding, and let him show you how he knows.',
  place: 'Give him dimes and pennies. Ask for 47 cents two different ways.',
  big: 'Play a game to 100 and let him keep score. Ask how many more he needs to win.',
  mult: 'Line up shoes or toy cars in rows. Ask how many rows, how many in each, and how many in all.',
};
export function weekFacts(s = cur(), brain = getBrain(), now = Date.now()) {
  // real counts from the save, nothing else
  const log = brain.log.filter((l) => now - l[0] < 7 * DAY),
    by = {};
  for (const l of log) {
    const k = (by[l[1]] ||= { id: l[1], right: 0, tried: 0 });
    k.tried++;
    k.right += l[2] ? 1 : 0;
  }
  const rows = Object.values(by)
    .map((k) => ({ ...k, name: SKILLS.find((x) => x.id === k.id)?.name }))
    .filter((k) => k.name && k.tried >= 5);
  const days = Object.entries(s?.stat?.days || {}).filter(([d]) => now - new Date(`${d}T12:00`).getTime() < 7 * DAY),
    slips =
      brain
        .slips?.()
        .map((x) => SLIP[x[0]])
        .filter(Boolean)
        .slice(0, 2) || [],
    rate = (k) => k.right / k.tried;
  return {
    days: days.length,
    minutes: Math.round(days.reduce((t, [, m]) => t + m, 0) / 6e4),
    problems: log.length,
    firstTry: log.length ? Math.round((log.filter((l) => l[2]).length / log.length) * 100) : 0,
    clicked: rows
      .filter((k) => rate(k) >= 0.85)
      .sort((x, y) => y.tried - x.tried)
      .slice(0, 3),
    shaky: rows
      .filter((k) => rate(k) < 0.7)
      .sort((x, y) => rate(x) - rate(y))
      .slice(0, 3),
    slips,
  };
}
export function plainNote(f) {
  // the same note without AI
  if (!f.problems) return { hello: 'No practice in the last 7 days, so there is nothing to report.', clicked: [], shaky: [], home: HOME.facts };
  const strand = SKILLS.find((k) => k.id === (f.shaky[0] || f.clicked[0])?.id)?.strand;
  const week = `He played ${f.days} day${f.days === 1 ? '' : 's'} and did ${f.problems} problems.`;
  return {
    hello: `${week} ${f.firstTry} percent were right on the first try.${f.problems < 30 ? ' That is a small week, so do not read too much into it.' : ''}`,
    clicked: f.clicked.map((k) => ({ id: k.id, text: `${k.name}: ${k.right} of ${k.tried} right.` })),
    shaky: f.shaky.map((k, i) => ({
      id: k.id,
      text: `${k.name}: ${k.right} of ${k.tried} right.${i === 0 && f.slips[0] ? ` Lately he often ${f.slips[0]}.` : ''}`,
    })),
    home: HOME[strand] || HOME.facts,
  };
}
export function noteBox(box) {
  const facts = weekFacts(),
    show = (n, by) => {
      box.innerHTML = `<div class="card2"><p>${esc(n.hello)}</p>${
        n.clicked.length
          ? `<p><b>What clicked</b>
        </p>${n.clicked.map((k) => `<p>${esc(k.text)}</p>`).join('')}`
          : ''
      }${
        n.shaky.length
          ? `<p><b>Still shaky</b>
        </p>${n.shaky.map((k) => `<p>${esc(k.text)}</p>`).join('')}`
          : ''
      }<p><b>Try at home</b></p><p>${esc(n.home)}</p><small>${by}</small>
        </div>${A.aiOn() && facts.problems ? '<div class="opt"><button data-write>Write it in more detail</button></div>' : ''}`;
      const b = $(box, '[data-write]');
      if (b)
        b.onclick = async () => {
          b.disabled = true;
          b.textContent = 'Writing...';
          try {
            show(await A.weekNote(facts), "Written by the AI from the game's own numbers. The game checked that every number is real.");
          } catch {
            b.textContent = 'That did not work this time. The note above is still right.';
          }
        };
    };
  show(plainNote(facts), 'Made by the game from his real answers in the last 7 days.');
}
