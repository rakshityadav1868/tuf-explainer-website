/* ---------------------------------------------------------------
   Flat vector cast for the site: the guards, Sly, the vault, keys.
   Every function returns an SVG fragment (a <g>) drawn in its own
   200 x 380 space and placed with `x`, `y`, `s` (scale). Colours
   are flat; nothing is a gradient. Same cast as the storybook.
   --------------------------------------------------------------- */

const DARK = '#0b1218';
const GOLD = '#f0c232';

export const SKIN = ['#f3cba6', '#c98f5f', '#8d5a3b', '#f8dcc3', '#a86f48'];

export const sparkle = (x, y, r = 14, fill = '#fff') =>
  `<path transform="translate(${x} ${y})" fill="${fill}" d="M0 ${-r} Q${r * 0.14} ${-r * 0.14} ${r} 0 Q${r * 0.14} ${r * 0.14} 0 ${r} Q${-r * 0.14} ${r * 0.14} ${-r} 0 Q${-r * 0.14} ${-r * 0.14} 0 ${-r}Z"/>`;

/** A small padlock, on its own, no vault body under it. */
export const padlock = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">
  <rect x="-26" y="0" width="52" height="42" rx="8" fill="${GOLD}"/>
  <path d="M-14 0 V-16 a14 14 0 0 1 28 0 V0" fill="none" stroke="${GOLD}" stroke-width="8"/>
  <circle cx="0" cy="20" r="6" fill="${DARK}"/>
</g>`;

/** A red ring and cross: something refused. */
export const rejectMark = (x, y, r = 22) => `<g transform="translate(${x} ${y})">
  <circle r="${r}" fill="#ffd3d3"/>
  <circle r="${r}" fill="none" stroke="#d75f5f" stroke-width="4"/>
  <path d="M${-r * 0.4} ${-r * 0.4} L${r * 0.4} ${r * 0.4} M${r * 0.4} ${-r * 0.4} L${-r * 0.4} ${r * 0.4}" stroke="#d75f5f" stroke-width="5" stroke-linecap="round"/>
</g>`;

/** A green ring and tick: something accepted. */
export const approveMark = (x, y, r = 22) => `<g transform="translate(${x} ${y})">
  <circle r="${r}" fill="#b9e6cd"/>
  <circle r="${r}" fill="none" stroke="#2e9e6b" stroke-width="4"/>
  <path d="M${-r * 0.45} 0 L${-r * 0.1} ${r * 0.4} L${r * 0.5} ${-r * 0.35}" fill="none" stroke="#2e9e6b" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
</g>`;

export function key(x, y, rot = 0, s = 1) {
  return `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})">
    <circle cx="0" cy="-22" r="12" fill="none" stroke="${GOLD}" stroke-width="6"/>
    <rect x="-3" y="-10" width="6" height="40" rx="3" fill="${GOLD}"/>
    <rect x="3" y="14" width="12" height="5" rx="2" fill="${GOLD}"/>
    <rect x="3" y="24" width="9" height="5" rx="2" fill="${GOLD}"/>
  </g>`;
}

const HAIR = {
  short: (c) => `<path d="M71 60 Q70 29 100 31 Q130 29 129 60 Q120 45 100 45 Q80 45 71 60Z" fill="${c}"/>`,
  bun: (c) => `<circle cx="100" cy="24" r="13" fill="${c}"/><path d="M71 60 Q70 29 100 31 Q130 29 129 60 Q120 45 100 45 Q80 45 71 60Z" fill="${c}"/>`,
  long: (c) => `<path d="M69 64 Q66 28 100 30 Q134 28 131 64 L134 112 Q120 118 118 100 L118 56 Q100 46 82 56 L82 100 Q80 118 66 112Z" fill="${c}"/>`,
  curly: (c) => [[76, 40], [90, 30], [110, 30], [124, 40], [72, 56], [128, 56]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="13" fill="${c}"/>`).join(''),
  fade: (c) => `<path d="M73 56 Q74 33 100 33 Q126 33 127 56 Q118 42 100 42 Q82 42 73 56Z" fill="${c}"/>`,
};

/**
 * One guard. opts: skin, hair, hairStyle, top, bottom, shoe, pose ('stand'|'wave'|'key'),
 * skirt, wide, hijab (colour string), x, y, s.
 */
export function guard({ skin = SKIN[0], hair = '#2b2118', hairStyle = 'short', top = '#e9c8fb', bottom = '#0b1218', shoe = '#fff',
  pose = 'stand', skirt = false, wide = false, hijab = null, x = 0, y = 0, s = 1 } = {}) {
  const legW = wide ? 40 : 32;
  const legs = skirt
    ? `<path d="M62 204 L138 204 L150 290 L50 290Z" fill="${bottom}"/>
       <rect x="70" y="288" width="22" height="46" fill="${skin}"/><rect x="108" y="288" width="22" height="46" fill="${skin}"/>`
    : `<rect x="${100 - legW - 2}" y="200" width="${legW}" height="132" rx="6" fill="${bottom}"/>
       <rect x="102" y="200" width="${legW}" height="132" rx="6" fill="${bottom}"/>`;
  const shoes = `<rect x="52" y="326" width="50" height="22" rx="11" fill="${shoe}"/><rect x="98" y="326" width="50" height="22" rx="11" fill="${shoe}"/>
    <rect x="52" y="342" width="50" height="6" rx="3" fill="#cfd3d8"/><rect x="98" y="342" width="50" height="6" rx="3" fill="#cfd3d8"/>`;
  const up = pose === 'wave' || pose === 'key';
  const arms = `
    <line x1="68" y1="112" x2="52" y2="204" stroke="${top}" stroke-width="24" stroke-linecap="round"/>
    <circle cx="51" cy="212" r="12" fill="${skin}"/>
    ${up
      ? `<line x1="132" y1="112" x2="160" y2="52" stroke="${top}" stroke-width="24" stroke-linecap="round"/><circle cx="162" cy="40" r="12" fill="${skin}"/>`
      : `<line x1="132" y1="112" x2="148" y2="204" stroke="${top}" stroke-width="24" stroke-linecap="round"/><circle cx="149" cy="212" r="12" fill="${skin}"/>`}`;
  const held = pose === 'key' ? key(164, 8, 18, 1.1) : '';
  const head = hijab
    ? `<circle cx="100" cy="62" r="35" fill="${hijab}"/><path d="M66 70 Q100 130 134 70 L140 124 Q100 138 60 124Z" fill="${hijab}"/><ellipse cx="100" cy="64" rx="22" ry="25" fill="${skin}"/>`
    : `<circle cx="100" cy="60" r="27" fill="${skin}"/>${HAIR[hairStyle](hair)}`;
  const face = `<circle cx="91" cy="62" r="6.5" fill="${DARK}"/><circle cx="109" cy="62" r="6.5" fill="${DARK}"/>
    <circle cx="93" cy="60" r="2" fill="#fff"/><circle cx="111" cy="60" r="2" fill="#fff"/>
    <path d="M94 76 Q100 81 106 76" stroke="${DARK}" stroke-width="2.4" fill="none" stroke-linecap="round"/>`;
  return `<g transform="translate(${x} ${y}) scale(${s})">
    ${legs}${shoes}
    <rect x="92" y="84" width="16" height="18" fill="${skin}"/>
    <path d="M62 104 Q100 88 138 104 L144 216 Q100 228 56 216Z" fill="${top}"/>
    ${arms}${head}${face}${held}
  </g>`;
}

/** Sly: dark hoodie, mask band, holding a fake update. */
export function thief({ x = 0, y = 0, s = 1 } = {}) {
  return `<g transform="translate(${x} ${y}) scale(${s})">
    <rect x="64" y="200" width="32" height="132" rx="6" fill="#1b2630"/><rect x="104" y="200" width="32" height="132" rx="6" fill="#1b2630"/>
    <rect x="52" y="326" width="50" height="22" rx="11" fill="#d9503a"/><rect x="98" y="326" width="50" height="22" rx="11" fill="#d9503a"/>
    <path d="M60 104 Q100 86 140 104 L146 218 Q100 230 54 218Z" fill="#2c3a47"/>
    <line x1="66" y1="112" x2="52" y2="204" stroke="#2c3a47" stroke-width="24" stroke-linecap="round"/><circle cx="51" cy="212" r="12" fill="#8d5a3b"/>
    <line x1="134" y1="112" x2="150" y2="190" stroke="#2c3a47" stroke-width="24" stroke-linecap="round"/><circle cx="150" cy="198" r="12" fill="#8d5a3b"/>
    <g transform="translate(150 150) rotate(8)"><rect x="-4" y="-20" width="44" height="54" rx="4" fill="#fff"/><path d="M6 -6 H30 M6 6 H30" stroke="#cfd3d8" stroke-width="3"/><path d="M12 14 L28 28 M28 14 L12 28" stroke="#d9503a" stroke-width="4" stroke-linecap="round"/></g>
    <path d="M68 62 Q64 26 100 26 Q136 26 132 62 L132 72 Q100 84 68 72Z" fill="#2c3a47"/>
    <ellipse cx="100" cy="62" rx="22" ry="17" fill="#8d5a3b"/>
    <rect x="76" y="54" width="48" height="13" rx="6" fill="${DARK}"/>
    <circle cx="90" cy="60" r="3.5" fill="#fff"/><circle cx="110" cy="60" r="3.5" fill="#fff"/>
    <path d="M94 80 Q100 77 106 80" stroke="${DARK}" stroke-width="2.4" fill="none" stroke-linecap="round"/>
  </g>`;
}

/** The vault: a flat safe with a wheel, rivets and (optionally) stamps. */
export function vault({ x = 0, y = 0, s = 1, body = '#2c3a47', door = '#3b4c5b', stamps = 0, lock = false } = {}) {
  const stampsAt = [[-46, -46], [46, -46], [0, 56]].slice(0, stamps)
    .map(([sx, sy]) => `<g transform="translate(${190 + sx} ${170 + sy}) rotate(-8)"><circle r="22" fill="none" stroke="#d9503a" stroke-width="5"/><circle r="14" fill="none" stroke="#d9503a" stroke-width="3"/><path d="M-8 1 l6 7 12-14" stroke="#d9503a" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>`).join('');
  return `<g transform="translate(${x} ${y}) scale(${s})">
    <rect x="20" y="20" width="340" height="300" rx="26" fill="${body}"/>
    <rect x="40" y="40" width="300" height="260" rx="18" fill="${door}"/>
    ${[[60, 60], [320, 60], [60, 280], [320, 280]].map(([a, b]) => `<circle cx="${a}" cy="${b}" r="6" fill="${body}"/>`).join('')}
    <circle cx="190" cy="170" r="84" fill="${body}"/><circle cx="190" cy="170" r="68" fill="none" stroke="${door}" stroke-width="6" stroke-dasharray="4 12" stroke-linecap="round"/>
    <g stroke="${GOLD}" stroke-width="9" stroke-linecap="round"><line x1="190" y1="130" x2="190" y2="210"/><line x1="150" y1="170" x2="230" y2="170"/><line x1="162" y1="142" x2="218" y2="198"/><line x1="218" y1="142" x2="162" y2="198"/></g>
    <circle cx="190" cy="170" r="14" fill="${GOLD}"/>
    ${stampsAt}
    ${lock ? `<g transform="translate(300 250)"><rect x="-26" y="0" width="52" height="42" rx="8" fill="${GOLD}"/><path d="M-14 0 V-16 a14 14 0 0 1 28 0 V0" fill="none" stroke="${GOLD}" stroke-width="8"/><circle cx="0" cy="20" r="6" fill="${DARK}"/></g>` : ''}
  </g>`;
}

/* ── Ready-made groups ─────────────────────────────────────── */

export const CAST = [
  { skin: SKIN[0], hairStyle: 'bun', hair: '#2b2118', top: '#e9c8fb', bottom: '#f6f0ff', hijab: null },
  { skin: SKIN[3], hairStyle: 'curly', hair: '#d9503a', top: '#f0c232', bottom: '#0b1218' },
  { skin: SKIN[2], hairStyle: 'long', hair: '#1a1410', top: '#f7f2a6', bottom: '#d9503a', skirt: true },
  { skin: SKIN[1], hairStyle: 'fade', hair: '#1a1410', top: '#5aa7e0', bottom: '#f4f6f8', wide: true },
  { skin: SKIN[4], hijab: '#6fb4e8', top: '#f1c9c4', bottom: '#1f3a8a' },
];

/** The five guards in a row, overlapping a little, Sly at the far end. */
export function crowd({ withThief = true } = {}) {
  const poses = ['key', 'stand', 'wave', 'stand', 'key'];
  const xs = [-30, 70, 170, 280, 380];
  const g = CAST.map((c, i) => guard({ ...c, pose: poses[i], x: xs[i], y: i % 2 ? 6 : 0, s: 1 })).join('');
  return `<svg viewBox="-40 -40 700 400" role="img" aria-label="Five guards, each holding a key, and a thief with a fake update">
    ${sparkle(30, 50, 16)}${sparkle(330, 10, 12)}${sparkle(610, 80, 18)}
    ${g}${withThief ? thief({ x: 470, y: 4, s: 0.96 }) : ''}
  </svg>`;
}

export const svg = (inner, w = 400, h = 360, label = '') =>
  `<svg viewBox="0 0 ${w} ${h}" ${label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"'}>${inner}</svg>`;

/* ── Scenes for the storybook plates and the landing cards ──── */

export function plateFor(name) {
  const spark = sparkle(40, 50, 14) + sparkle(470, 40, 10) + sparkle(500, 120, 16);
  const scenes = {
    sly: svg(thief({ x: 280, y: -10, s: 0.9 }) + rejectMark(430, 100, 26) + spark, 560, 340, 'Sly, holding a stolen key that gets refused'),
    board: svg(CAST.map((c, i) => guard({ ...c, pose: i % 2 ? 'stand' : 'key', x: 10 + i * 105, y: 0, s: 0.74 })).join('') + spark, 560, 340, 'Five trusted guards, each with a key'),
    keys3: svg([CAST[1], CAST[3], CAST[4]].map((c, i) => guard({ ...c, pose: 'key', x: [10, 220, 400][i], y: 10, s: 0.82 })).join('') + approveMark(260, 110, 30) + spark, 560, 340, 'Three guards each with their own key, and the update accepted'),
    locked: svg(guard({ ...CAST[2], pose: 'stand', x: 60, y: 10, s: 0.9 }) + padlock(380, 130, 1.7) + spark, 560, 340, 'A guard on duty, and the rule board kept padlocked'),
    targets: svg(guard({ ...CAST[0], pose: 'key', x: 20, y: 10, s: 0.78 }) + guard({ ...CAST[2], pose: 'key', x: 300, y: 20, s: 0.78 }) + thief({ x: 480, y: 0, s: 0.8 }) + spark, 560, 340, 'Two guards, each checking their own kind of file, and Sly with a fake one'),
    timestamp: svg(guard({ ...CAST[1], pose: 'wave', x: 200, y: 0, s: 0.9 }) + spark, 560, 340, 'A guard checking that things are still current'),
    snapshot: svg(CAST.slice(0, 3).map((c, i) => guard({ ...c, pose: 'stand', x: 60 + i * 160, y: 0, s: 0.8 })).join('') + spark, 560, 340, 'Three files checked together as one set'),
  };
  return scenes[name] ?? '';
}
