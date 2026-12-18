// art.js — procedural SVG art: card motifs, foe portraits, realm backdrops.
// No image files anywhere; every picture is drawn by this code.
import { FAMILIES } from './data.js';

function hash(s) { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
export function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

const MOTIFS = {
  sun: (c) => `<circle cx="50" cy="50" r="17" fill="${c}"/><g stroke="${c}" stroke-width="5" stroke-linecap="round">${Array.from({length:8},(_,i)=>{const a=i*Math.PI/4;return `<line x1="${50+Math.cos(a)*24}" y1="${50+Math.sin(a)*24}" x2="${50+Math.cos(a)*36}" y2="${50+Math.sin(a)*36}"/>`}).join('')}</g>`,
  moon: (c) => `<path d="M68 18 A36 36 0 1 0 68 82 A28 28 0 1 1 68 18Z" fill="${c}"/><circle cx="72" cy="30" r="4" fill="${c}"/><circle cx="80" cy="52" r="3" fill="${c}"/>`,
  flame: (c) => `<path d="M50 8 C58 26 76 36 76 58 A26 26 0 1 1 24 58 C24 42 36 34 40 22 C44 30 48 32 50 34 C48 24 48 16 50 8Z" fill="${c}"/><path d="M50 44 C56 52 62 56 62 66 A12 12 0 1 1 38 66 C38 56 46 52 50 44Z" fill="#fff3d6" opacity=".85"/>`,
  wave: (c) => `<path d="M8 62 Q26 40 44 62 T80 62 T116 62" transform="translate(-8 0)" fill="none" stroke="${c}" stroke-width="8" stroke-linecap="round"/><path d="M8 40 Q26 18 44 40 T80 40 T116 40" transform="translate(-8 0)" fill="none" stroke="${c}" stroke-width="8" stroke-linecap="round" opacity=".55"/><circle cx="74" cy="20" r="5" fill="${c}"/>`,
  leaf: (c) => `<path d="M82 18 C40 20 20 42 20 82 C60 80 80 58 82 18Z" fill="${c}"/><path d="M26 76 C42 56 60 38 78 24" stroke="#0d2b14" stroke-width="4" fill="none" opacity=".45"/>`,
  bolt: (c) => `<path d="M56 6 L26 54 L46 54 L38 94 L76 42 L54 42Z" fill="${c}"/>`,
  star: (c) => `<path d="M50 8 L61 38 L93 39 L67 59 L76 91 L50 72 L24 91 L33 59 L7 39 L39 38Z" fill="${c}"/>`,
  eye: (c) => `<path d="M6 50 Q50 12 94 50 Q50 88 6 50Z" fill="none" stroke="${c}" stroke-width="7"/><circle cx="50" cy="50" r="15" fill="${c}"/><circle cx="50" cy="50" r="6" fill="#14081f"/>`,
  sword: (c) => `<path d="M66 8 L78 20 L42 62 L30 50Z" fill="${c}"/><path d="M24 58 L42 76 L34 84 L16 66Z" fill="#e8ddc9"/><path d="M28 72 L14 86" stroke="#8a5a2d" stroke-width="8" stroke-linecap="round"/>`,
  shield: (c) => `<path d="M50 8 L84 20 V48 C84 72 68 86 50 94 C32 86 16 72 16 48 V20Z" fill="${c}"/><path d="M50 20 L72 28 V48 C72 64 62 74 50 80 C38 74 28 64 28 48 V28Z" fill="#ffffff" opacity=".28"/>`,
  wing: (c) => `<path d="M14 84 C20 44 48 18 90 12 C84 34 72 44 58 50 C72 50 80 54 86 60 C66 76 38 86 14 84Z" fill="${c}"/>`,
  flower: (c) => `${Array.from({length:6},(_,i)=>{const a=i*Math.PI/3;return `<ellipse cx="${50+Math.cos(a)*22}" cy="${50+Math.sin(a)*22}" rx="15" ry="10" transform="rotate(${i*60} ${50+Math.cos(a)*22} ${50+Math.sin(a)*22})" fill="${c}"/>`}).join('')}<circle cx="50" cy="50" r="11" fill="#ffe89b"/>`,
  thorn: (c) => `<path d="M50 94 C46 64 46 36 50 10" stroke="${c}" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M50 66 L26 50 L48 44Z" fill="${c}"/><path d="M50 46 L74 30 L52 24Z" fill="${c}"/><path d="M50 84 L30 72 L49 64Z" fill="${c}" opacity=".7"/>`,
  crown: (c) => `<path d="M14 74 L20 34 L38 54 L50 26 L62 54 L80 34 L86 74Z" fill="${c}"/><rect x="14" y="74" width="72" height="9" rx="4" fill="${c}"/><circle cx="50" cy="62" r="6" fill="#ff5c8a"/>`,
};
export function motifSVG(motif, color, size = 64) {
  const fn = MOTIFS[motif] || MOTIFS.star;
  return `<svg viewBox="0 0 100 100" width="${size}" height="${size}" aria-hidden="true">${fn(color)}</svg>`;
}

// Card art window: family gradient sky, motif, stars, horizon silhouette.
export function cardArt(card, face) {
  const fam = FAMILIES[card.family];
  const r = rng(hash(card.name + face));
  const stars = Array.from({ length: 16 }, () => `<circle cx="${(r() * 200).toFixed(0)}" cy="${(r() * 70).toFixed(0)}" r="${(r() * 1.8 + 0.7).toFixed(1)}" fill="#fff" opacity="${(0.35 + r() * 0.6).toFixed(2)}"/>`).join('');
  const hills = `<path d="M0 96 Q50 ${66 + r() * 14} 105 90 T200 84 V120 H0Z" fill="${fam.deep}" opacity=".85"/><path d="M0 108 Q70 ${88 + r() * 10} 140 104 T200 100 V120 H0Z" fill="#12081f" opacity=".8"/>`;
  const orb = face === 'sun'
    ? `<circle cx="164" cy="30" r="15" fill="#ffd23c"/><circle cx="164" cy="30" r="22" fill="#ffd23c" opacity=".25"/>`
    : `<path d="M176 14 A17 17 0 1 0 176 46 A13 13 0 1 1 176 14Z" fill="#e8ddff"/>`;
  const gid = `g${card.id}${face}`;
  return `<svg viewBox="0 0 200 120" preserveAspectRatio="xMidYMid slice" class="card-art-svg">
    <defs><linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${fam.deep}"/><stop offset=".62" stop-color="${fam.color}"/><stop offset="1" stop-color="${fam.glow}"/>
    </linearGradient></defs>
    <rect width="200" height="120" fill="url(#${gid})"/>${stars}${orb}${hills}
    <g transform="translate(62 16) scale(.76)">${(MOTIFS[card.motif] || MOTIFS.star)('#ffffff')}</g>
  </svg>`;
}

export function cardBackSVG() {
  return `<svg viewBox="0 0 100 140" class="card-back-svg">
    <rect x="3" y="3" width="94" height="134" rx="10" fill="#241436" stroke="#c9a84c" stroke-width="3"/>
    <rect x="10" y="10" width="80" height="120" rx="7" fill="none" stroke="#c9a84c" stroke-width="1.4" opacity=".7"/>
    <circle cx="50" cy="62" r="24" fill="#ffd23c"/><path d="M62 40 A24 24 0 1 0 62 84 A19 19 0 1 1 62 40Z" fill="#241436"/>
    <path d="M50 104 l4 9 10 1 -7 7 2 10 -9 -5 -9 5 2 -10 -7 -7 10 -1Z" fill="#c9a84c"/>
  </svg>`;
}

// Foe portrait: a big readable creature built from shape parts.
export function foeSVG(foe, hurt = 0) {
  const [body, belly, accent] = foe.palette;
  const r = rng(hash(foe.name));
  const spots = Array.from({ length: 7 }, () => `<circle cx="${60 + r() * 180}" cy="${90 + r() * 130}" r="${4 + r() * 9}" fill="${accent}" opacity=".28"/>`).join('');
  const eye = (x, y, s = 1) => `<circle cx="${x}" cy="${y}" r="${13 * s}" fill="#fff"/><circle cx="${x}" cy="${y + 2}" r="${7 * s}" fill="#1a0f24"/><circle cx="${x + 3}" cy="${y - 3}" r="${2.6 * s}" fill="#fff"/>`;
  const brow = (x, y, flip) => `<path d="M${x - 16} ${y - (flip ? 2 : 10)} L${x + 16} ${y - (flip ? 10 : 2)}" stroke="#1a0f24" stroke-width="6" stroke-linecap="round"/>`;
  const mouth = hurt
    ? `<ellipse cx="150" cy="196" rx="17" ry="12" fill="#3d0f1d"/><path d="M138 188 l6 9 6-9 6 9 6-9" fill="#fff"/>`
    : `<path d="M122 192 Q150 208 178 192" stroke="#1a0f24" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M132 198 l5 10 6-8M158 200 l6 8 5-10" fill="#fff"/>`;
  const horns = {
    fox: `<path d="M84 84 L66 26 L118 58Z" fill="${body}"/><path d="M216 84 L234 26 L182 58Z" fill="${body}"/><path d="M86 72 L76 42 L104 58Z" fill="${belly}"/><path d="M214 72 L224 42 L196 58Z" fill="${belly}"/>`,
    owl: `<path d="M78 78 L64 30 L112 56Z" fill="${body}"/><path d="M222 78 L236 30 L188 56Z" fill="${body}"/>`,
    stag: `<path d="M92 70 C70 44 58 30 44 14 M84 52 C66 44 54 44 40 48 M208 70 C230 44 242 30 256 14 M216 52 C234 44 246 44 260 48" stroke="${accent}" stroke-width="9" fill="none" stroke-linecap="round"/>`,
    dragon: `<path d="M84 76 L58 18 L116 52Z" fill="${accent}"/><path d="M216 76 L242 18 L184 52Z" fill="${accent}"/><path d="M36 150 C8 118 10 84 30 58 C44 92 60 108 84 118Z" fill="${accent}" opacity=".85"/><path d="M264 150 C292 118 290 84 270 58 C256 92 240 108 216 118Z" fill="${accent}" opacity=".85"/>`,
    moth: `<path d="M88 70 C66 40 48 30 26 34 M212 70 C234 40 252 30 274 34" stroke="${accent}" stroke-width="6" fill="none" stroke-linecap="round"/><circle cx="24" cy="34" r="9" fill="${accent}"/><circle cx="276" cy="34" r="9" fill="${accent}"/><ellipse cx="52" cy="150" rx="42" ry="62" transform="rotate(24 52 150)" fill="${accent}" opacity=".55"/><ellipse cx="248" cy="150" rx="42" ry="62" transform="rotate(-24 248 150)" fill="${accent}" opacity=".55"/>`,
    ram: `<path d="M84 84 C48 74 40 38 66 24 C88 12 104 34 92 52" fill="none" stroke="${accent}" stroke-width="13" stroke-linecap="round"/><path d="M216 84 C252 74 260 38 234 24 C212 12 196 34 208 52" fill="none" stroke="${accent}" stroke-width="13" stroke-linecap="round"/>`,
    crab: `<circle cx="34" cy="128" r="30" fill="${body}"/><circle cx="266" cy="128" r="30" fill="${body}"/><path d="M34 104 L18 78 L48 92Z" fill="${accent}"/><path d="M266 104 L282 78 L252 92Z" fill="${accent}"/>`,
    scorpion: `<path d="M236 210 C282 190 288 130 252 96" fill="none" stroke="${body}" stroke-width="17" stroke-linecap="round"/><path d="M252 96 L232 62 L272 70Z" fill="${accent}"/><circle cx="48" cy="196" r="24" fill="${body}"/>`,
    spider: `${[0,1,2].map(i=>`<path d="M66 ${150+i*30} L14 ${126+i*44}" stroke="${body}" stroke-width="11" stroke-linecap="round"/><path d="M234 ${150+i*30} L286 ${126+i*44}" stroke="${body}" stroke-width="11" stroke-linecap="round"/>`).join('')}`,
    knight: `<path d="M150 18 L162 58 L138 58Z" fill="${accent}"/><rect x="96" y="52" width="108" height="16" rx="8" fill="${accent}"/>`,
    warden: `<circle cx="150" cy="52" r="34" fill="none" stroke="${accent}" stroke-width="7"/><path d="M150 18 A34 34 0 1 0 150 86 A26 26 0 1 1 150 18Z" fill="${accent}"/>`,
    sovereign: `<path d="M104 62 L112 22 L134 48 L150 14 L166 48 L188 22 L196 62Z" fill="${accent}"/>`,
    golem: `<path d="M92 66 L112 30 L136 58Z" fill="${accent}"/><path d="M208 66 L188 30 L164 58Z" fill="${accent}"/>`,
    gargoyle: `<path d="M40 140 C12 108 14 70 36 46 C48 82 64 98 88 108Z" fill="${accent}" opacity=".8"/><path d="M260 140 C288 108 286 70 264 46 C252 82 236 98 212 108Z" fill="${accent}" opacity=".8"/><path d="M92 70 L78 30 L118 54Z" fill="${body}"/><path d="M208 70 L222 30 L182 54Z" fill="${body}"/>`,
    roc: `<path d="M34 156 C6 112 16 66 44 40 C52 84 68 106 92 118Z" fill="${accent}" opacity=".85"/><path d="M266 156 C294 112 284 66 256 40 C248 84 232 106 208 118Z" fill="${accent}" opacity=".85"/>`,
    gull: `<path d="M40 150 C14 118 22 82 46 60 C52 96 66 114 88 124Z" fill="${accent}" opacity=".7"/><path d="M260 150 C286 118 278 82 254 60 C248 96 234 114 212 124Z" fill="${accent}" opacity=".7"/>`,
  };
  const beak = ['owl','roc','gull'].includes(foe.shape)
    ? `<path d="M132 178 L168 178 L150 202Z" fill="#ffb36b"/>` : mouth;
  const extraEyes = ['spider','choir','jelly'].includes(foe.shape)
    ? eye(104, 116, 0.62) + eye(196, 116, 0.62) : '';
  return `<svg viewBox="0 0 300 300" class="foe-svg" aria-label="${foe.name}">
    ${horns[foe.shape] || `<path d="M90 76 L74 34 L120 58Z" fill="${body}"/><path d="M210 76 L226 34 L180 58Z" fill="${body}"/>`}
    <ellipse cx="150" cy="176" rx="96" ry="104" fill="${body}"/>
    <ellipse cx="150" cy="214" rx="58" ry="62" fill="${belly}"/>
    ${spots}
    <path d="M62 196 C34 210 28 240 44 258 C58 240 70 226 84 220Z" fill="${body}"/>
    <path d="M238 196 C266 210 272 240 256 258 C242 240 230 226 216 220Z" fill="${body}"/>
    ${brow(116, 128, false)}${brow(184, 128, true)}
    ${eye(116, 146)}${eye(184, 146)}${extraEyes}
    <ellipse cx="96" cy="182" rx="13" ry="8" fill="${accent}" opacity=".55"/>
    <ellipse cx="204" cy="182" rx="13" ry="8" fill="${accent}" opacity=".55"/>
    ${beak}
    <path d="M108 272 q14 10 28 0 M164 272 q14 10 28 0" stroke="#1a0f24" stroke-width="7" fill="none" stroke-linecap="round" opacity=".5"/>
  </svg>`;
}

export function heroSVG() {
  return `<svg viewBox="0 0 300 300" class="foe-svg" aria-label="The Solstice Duelist">
    <path d="M46 282 C54 204 94 162 150 162 C206 162 246 204 254 282Z" fill="#2d1850"/>
    <path d="M46 282 C54 204 94 162 150 162 C206 162 246 204 254 282 L232 282 C226 220 194 190 150 190 C106 190 74 220 68 282Z" fill="#c9a84c"/>
    <path d="M84 282 C92 228 116 202 150 202 C184 202 208 228 216 282Z" fill="#4a2a72"/>
    <path d="M150 202 L138 282 L162 282Z" fill="#ffd23c" opacity=".85"/>
    <path d="M78 128 C74 58 108 26 150 26 C192 26 226 58 222 128 C214 84 188 62 150 62 C112 62 86 84 78 128Z" fill="#3d2470"/>
    <circle cx="150" cy="116" r="54" fill="#f2c9a0"/>
    <path d="M96 112 C94 62 120 44 150 44 C180 44 206 62 204 112 C196 78 176 66 150 66 C124 66 104 78 96 112Z" fill="#241436"/>
    <path d="M104 92 C118 70 138 62 150 62 C162 62 182 70 196 92 C184 76 168 70 150 70 C132 70 116 76 104 92Z" fill="#4a2a72"/>
    <circle cx="150" cy="40" r="16" fill="#ffd23c"/><path d="M158 26 A16 16 0 1 0 158 54 A12 12 0 1 1 158 26Z" fill="#241436"/>
    <path d="M114 108 q14 -8 28 0 M158 108 q14 -8 28 0" stroke="#241436" stroke-width="5" fill="none" stroke-linecap="round"/>
    <circle cx="128" cy="120" r="6.5" fill="#241436"/><circle cx="172" cy="120" r="6.5" fill="#241436"/>
    <circle cx="130" cy="118" r="2.2" fill="#fff"/><circle cx="174" cy="118" r="2.2" fill="#fff"/>
    <path d="M134 146 Q150 157 166 146" stroke="#8a4a2d" stroke-width="5" fill="none" stroke-linecap="round"/>
    <ellipse cx="106" cy="138" rx="10" ry="6" fill="#ff9a8a" opacity=".65"/>
    <ellipse cx="194" cy="138" rx="10" ry="6" fill="#ff9a8a" opacity=".65"/>
    <path d="M104 176 Q150 196 196 176 L188 202 Q150 218 112 202Z" fill="#e86a3c"/>
    <circle cx="150" cy="196" r="11" fill="#ffd23c"/><path d="M155 187 A11 11 0 1 0 155 205 A8 8 0 1 1 155 187Z" fill="#2d1850"/>
    <g transform="translate(208 206) rotate(16)"><rect x="-27" y="-40" width="54" height="80" rx="7" fill="#fff8ea" stroke="#c9a84c" stroke-width="3"/><circle cx="0" cy="-10" r="13" fill="#ffd23c"/><path d="M-15 20 h30 M-15 29 h21" stroke="#8a7ae8" stroke-width="4" stroke-linecap="round"/></g>
    <g transform="translate(92 206) rotate(-16)"><rect x="-27" y="-40" width="54" height="80" rx="7" fill="#241436" stroke="#c9a84c" stroke-width="3"/><path d="M8 -24 A15 15 0 1 0 8 6 A11 11 0 1 1 8 -24Z" fill="#e8ddff"/><path d="M-15 20 h30 M-15 29 h21" stroke="#c9a84c" stroke-width="4" stroke-linecap="round"/></g>
  </svg>`;
}

// Realm backdrop: eclipse disc, stars, layered ridges, mist.
export function backdropSVG(realm, phase = 'sun') {
  const r = rng(hash(realm.name));
  const stars = Array.from({ length: 90 }, () => `<circle cx="${(r() * 1280).toFixed(0)}" cy="${(r() * 380).toFixed(0)}" r="${(r() * 1.9 + 0.6).toFixed(1)}" fill="#fff" opacity="${(0.25 + r() * 0.7).toFixed(2)}"/>`).join('');
  const ridge = (base, amp, fill, op) => {
    let d = `M0 ${base}`;
    for (let x = 0; x <= 1280; x += 128) d += ` L${x + 64} ${base - amp * (0.4 + r())} L${x + 128} ${base - amp * r() * 0.5}`;
    return `<path d="${d} L1280 720 L0 720Z" fill="${fill}" opacity="${op}"/>`;
  };
  const trees = Array.from({ length: 26 }, () => {
    const x = r() * 1280, y = 560 + r() * 110, s = 0.6 + r();
    return `<path d="M${x} ${y} l${13 * s} ${-42 * s} l${13 * s} ${42 * s}Z" fill="#0a0616" opacity=".85"/>`;
  }).join('');
  return `<svg viewBox="0 0 1280 720" preserveAspectRatio="xMidYMid slice" class="backdrop-svg">
    <defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${realm.sky[0]}"/><stop offset=".55" stop-color="${realm.sky[1]}"/><stop offset="1" stop-color="${realm.sky[2]}"/>
    </linearGradient></defs>
    <rect width="1280" height="720" fill="url(#sky)"/>${stars}
    <circle cx="640" cy="196" r="128" fill="${realm.accent}" opacity=".16"/>
    <circle cx="640" cy="196" r="88" fill="${phase === 'sun' ? '#ffd23c' : '#e8ddff'}"/>
    <circle cx="${phase === 'sun' ? 676 : 604}" cy="178" r="76" fill="${realm.sky[0]}" opacity="${phase === 'sun' ? 0.92 : 0.25}"/>
    <circle cx="640" cy="196" r="88" fill="none" stroke="${realm.accent}" stroke-width="3" opacity=".8"/>
    ${ridge(470, 120, realm.sky[0], 0.55)}${ridge(560, 90, realm.ground, 0.8)}${ridge(650, 55, '#0a0616', 0.95)}
    ${trees}
    <ellipse cx="320" cy="600" rx="420" ry="34" fill="#fff" opacity=".07"/>
    <ellipse cx="960" cy="652" rx="460" ry="30" fill="#fff" opacity=".06"/>
  </svg>`;
}
