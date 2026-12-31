// face.js: Professor Burpington and Blip as flat drawings, matching the 3D cast (cast.js): teal, gold glasses, white hair, red bow tie; and orange with a propeller cap.
// A lesson that already shows the 3D teacher passes its own `teacher` to the talk screen and these stay hidden.
// Moods: happy, think, wow, burp, kind, silly. css/teacher.css moves the parts.
import { t } from '../i18n.js';
const INK = '#1c2340',
  TEAL = '#12a594',
  DEEP = '#0b7d72',
  GOLD = '#ffc628';
const line = (d, w = 6, c = INK) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const box = (x, y, w, h, r, c) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`;
const eye = (x, y, r, iris) => `<g class="fc-eye"><circle cx="${x}" cy="${y}" r="${r}" fill="#fdfcf6"/>
  <g class="fc-pupil"><circle cx="${x}" cy="${y}" r="${r * 0.66}" fill="${iris}"/><circle cx="${x}" cy="${y}" r="${r * 0.4}" fill="#1a1420"/>
    <circle cx="${x + r * 0.22}" cy="${y - r * 0.24}" r="${r * 0.17}" fill="#fff"/></g></g>`;
// One drawing for each mouth. Only the one for the mood is shown.
function mouths(x, y, w, teeth) {
  const hole = (h) => `${box(-w, -8, w * 2, h, Math.min(h / 2, 17), '#7a1836')}${box(-w * 0.55, h - 24, w * 1.1, 13, 6, '#ff7a9c')}`;
  return `<g transform="translate(${x} ${y})">
  <g class="m m-happy">${line(`M${-w} -6Q0 ${w * 0.5} ${w} -6`)}</g>
  <g class="m m-kind">${line(`M${-w * 0.7} 0Q0 ${w * 0.36} ${w * 0.7} 0`)}</g>
  <g class="m m-think">${line(`M${-w * 0.8} 4q${w * 0.2} -14 ${w * 0.4} 0t${w * 0.4} 0t${w * 0.4} 0t${w * 0.4} 0`)}</g>
  <g class="m m-silly">${line(`M${-w} -6Q0 ${w * 0.5} ${w} -6`)}<path d="M4 8h24v14a12 12 0 0 1-24 0z" fill="#ff7a9c"/></g>
  <g class="m m-open">${hole(34)}</g><g class="m m-burp">${hole(52)}</g>${teeth}</g>`;
}
const spikes = 'M96 46l-10 -26 22 12 8 -26 18 20 16 -26 16 26 18 -20 8 26 22 -12 -10 26z';
export const professor = () => `<svg class="fc fc-prof" viewBox="0 0 300 312" role="img" aria-label="${t('face.professor', 'Professor Burpington')}">
  <ellipse cx="150" cy="300" rx="100" ry="9" fill="${INK}" opacity=".16"/><g class="fc-body">
  ${box(92, 262, 48, 36, 14, TEAL)}${box(160, 262, 48, 36, 14, TEAL)}${box(78, 236, 144, 40, 18, '#33458f')}
  <g class="fc-armL">${box(38, 180, 42, 50, 20, '#fff4e0')}${box(42, 216, 34, 34, 16, TEAL)}</g><g class="fc-armR">${box(220, 180, 42, 50, 20, '#fff4e0')}${box(224, 216, 34, 34, 16, TEAL)}</g>
  ${box(66, 166, 168, 96, 38, '#fff4e0')}<g class="fc-belly">
    <path d="M66 204a38 38 0 0 1 38 -38l28 0 -14 96h-14a38 38 0 0 1 -38 -38zM234 204a38 38 0 0 0 -38 -38l-28 0 14 96h14a38 38 0 0 0 38 -38z" fill="#b9793f"/>
  <circle cx="150" cy="218" r="4.500" fill="#d8c6a2"/><circle cx="150" cy="238" r="4.500" fill="#d8c6a2"/></g>
  <g class="fc-face"><path d="M44 74q-24 6 -18 34q6 20 28 12zM256 74q24 6 18 34q-6 20 -28 12z" fill="#eef1f7"/>
    <path d="M${spikes.slice(1)}" fill="#eef1f7" stroke="#cfd6e6" stroke-width="3" stroke-linejoin="round"/>
  <path d="M78 52l-14 -38q30 4 36 32zM222 52l14 -38q-30 4 -36 32z" fill="#f4dba4" stroke="#c99a4b" stroke-width="3" stroke-linejoin="round"/>
  ${box(30, 78, 30, 40, 15, DEEP)}${box(240, 78, 30, 40, 15, DEEP)}${box(48, 36, 204, 140, 50, TEAL)}<path d="M48 126q102 34 204 0a50 50 0 0 1 -50 50h-104a50 50 0 0 1 -50 -50z" fill="${DEEP}"/>
  <circle cx="76" cy="128" r="11" fill="#f0808c" opacity=".9"/><circle cx="224" cy="128" r="11" fill="#f0808c" opacity=".9"/>
  <path class="fc-brow fc-browL" d="M74 58q26 -22 56 -4q-28 0 -52 14z" fill="#fff"/><path class="fc-brow fc-browR" d="M226 58q-26 -22 -56 -4q28 0 52 14z" fill="#fff"/>
  ${eye(108, 92, 27, '#9a5a34')}${eye(192, 92, 27, '#9a5a34')}<g fill="none" stroke="${GOLD}" stroke-width="7"><circle cx="108" cy="92" r="31"/><circle cx="192" cy="92" r="31"/>
    <path d="M139 88q11 -8 22 0M77 86l-26 -6M223 86l26 -6" stroke-linecap="round"/></g>
  ${mouths(150, 144, 46, '<path d="M-40 -12h15v18a7.500 7.500 0 0 1-15 0zM25 -12h15v18a7.500 7.500 0 0 1-15 0z" fill="#fffbe6" stroke="#d9ccb0" stroke-width="2"/>')}</g>
  <g class="fc-tie"><path d="M150 184l-34 -17v34zM150 184l34 -17v34z" fill="#e5303f" stroke="#a81d2c" stroke-width="4" stroke-linejoin="round"/>
    <circle cx="150" cy="184" r="9" fill="#e5303f" stroke="#a81d2c" stroke-width="3"/>
  <g fill="#fff"><circle cx="126" cy="184" r="3"/><circle cx="133" cy="176" r="2.500"/><circle cx="174" cy="184" r="3"/><circle cx="167" cy="192" r="2.500"/></g></g></g>
  <g class="fc-rings" fill="none" stroke="#7ddc4a" stroke-width="7" stroke-linecap="round"><path d="M262 128q16 18 0 38M280 116q26 32 0 62M38 128q-16 18 0 38M20 116q-26 32 0 62"/></g></svg>`;

export const blip =
  () => `<svg class="fc fc-blip" viewBox="0 0 160 172" role="img" aria-label="${t('face.blip', 'Blip')}"><ellipse cx="80" cy="164" rx="46" ry="6" fill="${INK}" opacity=".16"/><g class="fc-body">
  ${box(48, 144, 27, 18, 8, TEAL)}${box(85, 144, 27, 18, 8, TEAL)}${box(44, 112, 72, 40, 17, '#f4f6fb')}<path d="M44 124h72M44 138h72" stroke="#2f7de0" stroke-width="7"/>
  <g class="fc-face"><path d="M26 66q-18 -4 -14 -24q16 4 20 14zM134 66q18 -4 14 -24q-16 4 -20 14z" fill="#e8cf9c"/>${box(22, 38, 116, 88, 34, '#f08a2c')}
  ${eye(56, 78, 20, '#3a86e8')}${eye(104, 78, 20, '#3a86e8')}<ellipse cx="80" cy="92" rx="8" ry="6" fill="#c9481d"/><circle cx="33" cy="98" r="7" fill="#e5532f" opacity=".6"/>
    <circle cx="127" cy="98" r="7" fill="#e5532f" opacity=".6"/>
  ${mouths(80, 108, 26, '<path d="M4 -4h13v12a4 4 0 0 1-4 4h-5a4 4 0 0 1-4 -4z" fill="#fff" stroke="#d9ccb0" stroke-width="1.500"/>')}
  <path d="M28 48a52 34 0 0 1 104 0z" fill="#2f7de0"/><path d="M62 17a52 34 0 0 1 36 0l-6 31h-24z" fill="${GOLD}"/>
    <path d="M98 17a52 34 0 0 1 34 31h-40z" fill="#e5303f"/>${box(32, 44, 96, 11, 5.5, '#e5303f')}
  <g class="fc-prop"><path d="M80 10l-26 -5q-6 5 0 9zM80 10l26 -5q6 5 0 9z" fill="${GOLD}"/><circle cx="80" cy="10" r="5" fill="#e5303f"/></g></g></g></svg>`;
