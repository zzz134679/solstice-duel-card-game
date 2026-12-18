// game.js — SOLSTICE DUEL 日月对决
// Core mechanic: every card is two-faced. The eclipse phase decides whether
// your whole hand shows its SUN face (attack) or MOON face (guard/heal/draw).
// Flip the eclipse to change plans; alternate Sun/Moon plays to charge the
// Harmony meter into an Eclipse Burst.
import { CARDS, cardById, effectText, FAMILIES, STARTER_DECK, REALMS, FOES, RELICS, ACHIEVEMENTS, EVENTS } from './data.js';
import { cardArt, cardBackSVG, foeSVG, heroSVG, backdropSVG, motifSVG, rng } from './art.js';
import { sfx, setMuted, isMuted } from './audio.js';

const $app = document.getElementById('app');
const $backdrop = document.getElementById('backdrop');
const $fx = document.getElementById('fx');
const $toast = document.getElementById('toast');
const params = new URLSearchParams(location.search);
let rand = rng(Number(params.get('seed')) || (Date.now() % 2147483647));
const ri = (n) => Math.floor(rand() * n);
const pick = (arr) => arr[ri(arr.length)];
const shuffle = (arr) => { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = ri(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// ---------- persistent profile ----------
const SAVE_KEY = 'solstice-duel-v1';
let profile = { achievements: [], seenCards: [], wins: 0, runs: 0, bestEndless: 0, tutorialDone: false };
try { Object.assign(profile, JSON.parse(localStorage.getItem(SAVE_KEY) || '{}')); } catch { /* fresh */ }
function saveProfile() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(profile)); } catch { /* private mode */ } }
function unlock(id) {
  if (profile.achievements.includes(id)) return;
  profile.achievements.push(id); saveProfile();
  const a = ACHIEVEMENTS[id];
  toast(`🏆 Achievement: ${a.name} ${a.cn} — ${a.desc}`, 3400);
  sfx.coin();
}

// ---------- state ----------
let screen = 'title';       // title|help|collection|trophies|map|battle|reward|relicReward|shop|choice|draft|remove|end
let run = null;             // current run
let battle = null;          // current battle
let paused = false;
let busy = false;
let collectionFace = 'sun';
let lastBackdropKey = '';
let toastTimer = null;

function toast(msg, ms = 2200) {
  $toast.textContent = msg;
  $toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $toast.classList.remove('show'), ms);
}
function flags() {
  const f = {};
  if (run) for (const id of run.relics) for (const [k, v] of Object.entries(RELICS[id].flags)) {
    f[k] = k === 'goldBonus' || k === 'shopDiscount' ? Math.max(f[k] || 0, v) : (f[k] || 0) + v;
  }
  return f;
}
function setBackdrop(realmIdx = 4, phase = 'sun') {
  const key = realmIdx + phase;
  if (key === lastBackdropKey) return;
  lastBackdropKey = key;
  $backdrop.innerHTML = backdropSVG(REALMS[realmIdx], phase);
}
function fitStage() {
  const s = Math.min(innerWidth / 1280, innerHeight / 720);
  document.getElementById('stage').style.transform = `scale(${s})`;
  document.getElementById('stage').style.marginTop = `${Math.max(0, (innerHeight - 720 * s) / 2)}px`;
}
addEventListener('resize', fitStage);

// ---------- card rendering ----------
function upgradedFx(fx, up) {
  if (!up) return fx;
  return fx.replace(/([a-z]+)(\d+)/g, (m, k, n) => {
    const bump = { d: 3, b: 3, h: 3, burn: 1, weak: 1, vuln: 1, str: 1 }[k] || 0;
    return k + (Number(n) + bump);
  });
}
function cardHTML(inst, face, opts = {}) {
  const card = typeof inst === 'number' ? cardById(inst) : cardById(inst.id);
  const up = typeof inst === 'object' && inst.up;
  const fam = FAMILIES[card.family];
  const other = face === 'sun' ? 'moon' : 'sun';
  const fx = upgradedFx(card[face], up);
  const otherFx = upgradedFx(card[other], up);
  const rot = opts.rot ? `transform: rotate(${opts.rot}deg) translateY(${Math.abs(opts.rot) * 1.6}px);` : '';
  return `<div class="card ${card.rarity} ${up ? 'upgraded' : ''} ${opts.cls || ''}" data-card="${card.id}"
      ${opts.index !== undefined ? `data-hand-index="${opts.index}" tabindex="0" role="button" aria-label="Play ${card.name}"` : ''}
      style="--fam:${fam.color}; ${rot}">
    <div class="card-cost">${card.cost}</div>
    <div class="card-face-badge ${face}" title="${face === 'sun' ? 'Sun face' : 'Moon face'}">${face === 'sun' ? '☀️' : '🌙'}</div>
    <div class="card-inner">
      <div class="card-art">${cardArt(card, face)}</div>
      <div class="card-name">${card.name}${up ? ' +' : ''} <span class="cn">${card.cn}</span></div>
      <div class="card-type">${fam.name} ${fam.cn} · ${card.rarity}</div>
      <div class="card-text">${effectText(fx)}</div>
      <div class="card-other">${other === 'sun' ? '☀️' : '🌙'} <b>${other === 'sun' ? 'Sun' : 'Moon'}:</b> ${effectText(otherFx)}</div>
    </div>
  </div>`;
}
function relicIcons() {
  if (!run || !run.relics.length) return '';
  return `<div class="relic-row">${run.relics.map((id) => {
    const r = RELICS[id];
    return `<div class="relic-ico" title="${r.name} ${r.cn} — ${r.desc}">${motifSVG(r.icon, '#ffd23c', 22)}</div>`;
  }).join('')}</div>`;
}
function topBar(extra = '') {
  const realm = run ? REALMS[clamp(Math.floor(run.floor / 3), 0, 4)] : REALMS[4];
  return `<div class="topbar">
    <span class="chip">☀️🌙 <b>SOLSTICE DUEL</b></span>
    ${run ? `<span class="chip">📍 ${realm.name} ${realm.cn}</span>
    <span class="chip">❤️ <b>${Math.max(0, run.hp)}/${run.maxHp}</b></span>
    <span class="chip">🪙 <b>${run.gold}</b></span>
    <span class="chip">🃏 Deck <b>${run.deck.length}</b></span>
    ${relicIcons()}` : ''}
    <span class="spacer"></span>${extra}
    <button class="icon-btn" data-action="mute" title="Mute (M)">${isMuted() ? '🔇' : '🔊'}</button>
    ${run ? '<button class="icon-btn" data-action="pause" title="Pause (P)">⏸</button>' : ''}
  </div>`;
}

// ---------- title / meta screens ----------
function renderTitle() {
  screen = 'title'; run = null; battle = null;
  setBackdrop(4, 'sun');
  const fan = [9, 29, 49, 39, 59].map((id, i) =>
    cardHTML(id, i % 2 ? 'moon' : 'sun', { rot: (i - 2) * 9 })).join('');
  const foes = [FOES[14], FOES[24], FOES[9]].map((f) =>
    `<div class="mini-foe" title="${f.name}">${foeSVG(f)}</div>`).join('');
  $app.innerHTML = `<div class="screen fade-in"><div class="title-wrap">
    <div class="title-left">
      <div class="eyebrow">EVERY CARD HAS TWO FACES</div>
      <h1 class="game-title">SOLSTICE<br>DUEL</h1>
      <div class="title-cn">日 月 对 决</div>
      <p class="title-tag">Your hand shows its <b class="sun-t">☀️ Sun faces</b> to attack or its
        <b class="moon-t">🌙 Moon faces</b> to guard and heal. <b>Flip the eclipse</b> to change plans —
        alternate faces to charge <b>Harmony</b> into an Eclipse Burst.</p>
      <div class="mode-row">
        <button class="btn primary mode-btn" data-action="start" data-mode="campaign">
          <span class="m-name">⚔️ Campaign 战役</span><span class="m-desc">5 realms · 15 floors · 5 bosses</span></button>
        <button class="btn moon mode-btn" data-action="start" data-mode="endless">
          <span class="m-name">♾️ Endless 无尽</span><span class="m-desc">Survive scaling waves, chase score</span></button>
        <button class="btn mode-btn" data-action="start" data-mode="draft">
          <span class="m-name">🎴 Draft 选牌</span><span class="m-desc">Draft 12 cards, win 8 duels</span></button>
      </div>
      <div class="mode-row" style="margin-top:14px">
        <button class="btn small" data-action="help">❓ How to Play</button>
        <button class="btn small" data-action="collection">🃏 Collection · 60</button>
        <button class="btn small" data-action="trophies">🏆 Trophies ${profile.achievements.length}/18</button>
        <button class="btn small" data-action="mute">${isMuted() ? '🔇 Sound Off' : '🔊 Sound On'}</button>
      </div>
      <div class="title-stats">
        <span class="chip"><b>60</b> two-faced cards = 120 faces</span>
        <span class="chip"><b>25</b> foes</span><span class="chip"><b>5</b> realms</span>
        <span class="chip"><b>24</b> relics</span><span class="chip"><b>18</b> achievements</span>
        <span class="chip"><b>3</b> modes</span>
      </div>
    </div>
    <div class="title-right">
      <div class="title-fan">${fan}</div>
      <div class="title-hero">${heroSVG()}</div>
      <div class="title-foes">${foes}</div>
    </div>
  </div>
  <div class="title-foot">Keyboard + mouse · 1–7 play card · F flip eclipse · Space end turn · Progress &amp; trophies saved locally${profile.wins ? ` · Campaign wins: ${profile.wins}` : ''}${profile.bestEndless ? ` · Best Endless: wave ${profile.bestEndless}` : ''}</div>
  </div>`;
  bindCommon();
}
function renderHelp() {
  screen = 'help'; setBackdrop(0, 'moon');
  $app.innerHTML = `<div class="screen fade-in">${topBar()}
    <div class="center-screen" style="padding-top:70px">
      <div class="screen-title">How to Play 玩法</div>
      <div class="panel help-box"><ul>
        <li>Every card has a <b class="sun-t">☀️ Sun face</b> (attack) and a <b class="moon-t">🌙 Moon face</b> (block, heal, draw). The strip at the bottom of each card previews its other face.</li>
        <li>The <b>eclipse phase</b> decides which face your whole hand shows. <b>Flip Eclipse</b> (F) swaps every card at once — first flip each turn is free, extra flips cost 1 Energy.</li>
        <li><b>Harmony:</b> alternate Sun → Moon → Sun plays to fill the pips. A full meter unleashes an <b>Eclipse Burst</b> for heavy damage. Playing the same face twice breaks the chain.</li>
        <li>You have <b>3 Energy</b> and draw 5 cards each turn. Block absorbs damage, then fades at your next turn. Burn ticks, Weak softens attacks, Vulnerable amplifies damage.</li>
        <li>Read the foe's <b>intent</b> and its hand of cards at the top of the table. Win duels to draft new cards, earn gold and relics; rest, shop and explore between fights.</li>
        <li><b>Campaign:</b> cross 5 realms and defeat the Eclipse Warden. <b>Endless:</b> survive scaling waves. <b>Draft:</b> build a 12-card deck from offers, then win 8 duels.</li>
        <li>Keys: <b>1–7</b> play card · <b>F</b> flip · <b>Space</b> end turn · <b>P</b> pause · <b>M</b> mute.</li>
      </ul></div>
      <button class="btn primary" data-action="title" style="margin-top:28px">← Back 返回</button>
    </div></div>`;
  bindCommon();
}
function renderCollection() {
  screen = 'collection'; setBackdrop(3, collectionFace);
  const cards = CARDS.map((c) => cardHTML(c.id, collectionFace)).join('');
  $app.innerHTML = `<div class="screen fade-in">${topBar()}
    <div class="center-screen" style="padding-top:64px">
      <div class="screen-title" style="font-size:38px">Collection 图鉴 — 60 Cards, 120 Faces</div>
      <div style="display:flex;gap:12px;margin-top:16px">
        <button class="btn small ${collectionFace === 'sun' ? 'primary' : ''}" data-action="collection-face" data-face="sun">☀️ Sun Faces</button>
        <button class="btn small ${collectionFace === 'moon' ? 'moon' : ''}" data-action="collection-face" data-face="moon">🌙 Moon Faces</button>
        <button class="btn small" data-action="title">← Back</button>
      </div>
      <div class="collection-grid">${cards}</div>
    </div></div>`;
  bindCommon();
}
function renderTrophies() {
  screen = 'trophies'; setBackdrop(4, 'moon');
  const items = ACHIEVEMENTS.map((a) => {
    const un = profile.achievements.includes(a.id);
    return `<div class="panel ach ${un ? 'unlocked' : ''}"><div class="a-ico">${un ? '🏆' : '🔒'}</div>
      <div><div class="a-name">${a.name} ${a.cn}</div><div class="a-desc">${a.desc}</div></div></div>`;
  }).join('');
  $app.innerHTML = `<div class="screen fade-in">${topBar()}
    <div class="center-screen" style="padding-top:64px">
      <div class="screen-title" style="font-size:38px">Trophies 成就 — ${profile.achievements.length}/18</div>
      <div class="ach-grid">${items}</div>
      <button class="btn primary" data-action="title" style="margin-top:26px">← Back 返回</button>
    </div></div>`;
  bindCommon();
}

// ---------- run setup ----------
function newRun(mode) {
  profile.runs++; saveProfile();
  run = {
    mode, hp: 72, maxHp: 72, gold: 80, floor: 0, wave: 0, draftWins: 0,
    deck: STARTER_DECK.map((id) => ({ id, up: false })),
    relics: [], nodeChoices: [], pendingRelic: false, shop: null, event: null,
    stats: { battlesWon: 0, sunPlayed: 0, moonPlayed: 0, bursts: 0, flips: 0,
      damageDealt: 0, goldEarned: 0, turns: 0, maxBlock: 0, facesBothBattles: 0 },
    draftPicks: 0, revived: false, score: 0,
  };
  sfx.click();
  if (mode === 'draft') { run.deck = []; renderDraft(); }
  else if (mode === 'endless') startBattle(nextFoe());
  else renderMap(true);
}
function realmOfFloor(floor) { return clamp(Math.floor(floor / 3), 0, 4); }
function foeForFloor(floor, elite = false) {
  const realm = realmOfFloor(floor);
  const pool = FOES.filter((f) => f.realm === realm && !f.boss);
  if (floor % 3 === 2) return FOES.find((f) => f.realm === realm && f.boss);
  const foe = pool[(floor + ri(pool.length)) % pool.length];
  return elite ? { ...foe, elite: true } : foe;
}
function nextFoe() {
  if (run.mode === 'endless') {
    const wave = run.wave + 1;
    const realm = clamp(Math.floor((wave - 1) / 3), 0, 4);
    const pool = FOES.filter((f) => f.realm === realm && !f.boss);
    const base = wave % 5 === 0 ? FOES.find((f) => f.realm === realm && f.boss) : pool[ri(pool.length)];
    const scale = 1 + (wave - 1) * 0.14;
    return { ...base, hp: Math.round(base.hp * scale), atk: Math.round(base.atk * (1 + (wave - 1) * 0.07)), elite: wave % 5 === 0 };
  }
  if (run.mode === 'draft') {
    const realm = clamp(Math.floor(run.draftWins / 2), 0, 4);
    const pool = FOES.filter((f) => f.realm === realm && !f.boss);
    const base = run.draftWins === 7 ? FOES[24] : pool[ri(pool.length)];
    const scale = 0.82 + run.draftWins * 0.09;
    return { ...base, hp: Math.round(base.hp * scale), atk: Math.max(5, Math.round(base.atk * scale)) };
  }
  return foeForFloor(run.floor);
}

// ---------- map / choices ----------
const NODE_TYPES = {
  battle: { ico: '⚔️', name: 'Duel 对决', desc: 'Fight a foe of this realm. Win gold and draft a new card.' },
  elite: { ico: '👑', name: 'Elite 精英', desc: 'A stronger foe (+45% HP, +3 ATK). Win a relic.' },
  shop: { ico: '🛒', name: 'Eclipse Shop 商店', desc: 'Buy cards and a relic, remove a card, or heal.' },
  rest: { ico: '🔥', name: 'Campfire 营地', desc: 'Heal, upgrade a card, or meditate for gold.' },
  event: { ico: '❓', name: 'Strange Encounter 奇遇', desc: 'Something glitters between sun and moon…' },
  boss: { ico: '🌑', name: 'BOSS 首领', desc: 'The realm guardian. Win a relic and move on.' },
};
function genNodeChoices() {
  if (run.floor % 3 === 2) return ['boss'];
  if (run.floor === 0) return ['battle'];
  const bag = ['battle', 'battle', 'elite', 'shop', 'rest', 'event'];
  const out = [];
  while (out.length < 3) { const t = pick(bag); if (!out.includes(t)) out.push(t); }
  if (!out.includes('battle') && !out.includes('elite')) out[0] = 'battle';
  return out;
}
function renderMap(first = false) {
  screen = 'map';
  const realm = REALMS[realmOfFloor(run.floor)];
  setBackdrop(realmOfFloor(run.floor), run.floor % 2 ? 'moon' : 'sun');
  if (first || !run.nodeChoices.length) run.nodeChoices = genNodeChoices();
  const track = Array.from({ length: 15 }, (_, i) => {
    const r = REALMS[realmOfFloor(i)];
    const ico = i % 3 === 2 ? '👑' : i < run.floor ? '✅' : '⚔️';
    return `<div class="map-node ${i < run.floor ? 'done' : ''} ${i === run.floor ? 'current' : ''}">
      <div class="node-dot">${ico}</div>
      <div class="node-label">${i % 3 === 0 ? `${r.name}<br>${r.cn}` : `Floor ${i + 1}`}</div></div>`;
  }).join('');
  const choices = run.nodeChoices.map((t) => {
    const n = NODE_TYPES[t];
    const foeHint = t === 'boss' ? `<div class="choice-desc" style="color:#ffd23c;font-weight:900">${foeForFloor(run.floor).name} ${foeForFloor(run.floor).cn} · HP ${foeForFloor(run.floor).hp}</div>` : '';
    return `<button class="panel choice-card" data-action="node" data-node="${t}">
      <div class="choice-ico">${n.ico}</div><div class="choice-name">${n.name}</div>
      <div class="choice-desc">${n.desc}</div>${foeHint}</button>`;
  }).join('');
  $app.innerHTML = `<div class="screen fade-in">${topBar()}
    <div class="center-screen" style="padding-top:72px">
      <div class="screen-title">${realm.name} ${realm.cn}</div>
      <div class="screen-sub">Floor ${run.floor + 1} of 15 — choose your path. ${run.floor % 3 === 2 ? 'The guardian awaits.' : 'Every duel drafts your deck stronger.'}</div>
      <div class="map-track" style="transform:scale(.86);margin-top:26px">${track}</div>
      <div class="choice-row" style="margin-top:30px">${choices}</div>
    </div></div>`;
  bindCommon();
}
function chooseNode(type) {
  sfx.click();
  run.nodeChoices = [];
  if (type === 'battle') startBattle(foeForFloor(run.floor));
  else if (type === 'elite') { const f = foeForFloor(run.floor, true); startBattle({ ...f, hp: Math.round(f.hp * 1.45), atk: f.atk + 3 }); }
  else if (type === 'boss') startBattle(foeForFloor(run.floor));
  else if (type === 'shop') renderShop();
  else if (type === 'rest') renderChoice('rest');
  else if (type === 'event') { run.event = pick(EVENTS); renderChoice('event'); }
}
function advanceFloor() {
  if (run.mode !== 'campaign') return;
  run.floor++;
  if (run.floor >= 15) { endRun(true); return; }
  if (run.floor >= 6) unlock(5);
  renderMap(true);
}

// ---------- battle ----------
const INTENT_CYCLE = ['attack', 'attack', 'guard', 'attack', 'charge', 'attack', 'hex', 'attack', 'guard', 'attack'];
function startBattle(foe) {
  screen = 'battle'; busy = false;
  const f = flags();
  battle = {
    foe, foeHp: foe.hp, foeMaxHp: foe.hp, foeBlock: 0, burn: 0,
    weak: f.foeWeak || 0, vuln: f.foeVuln || 0, charge: 0, stunned: false,
    intentIdx: ri(3), foeHand: 5, foePlayedName: '',
    block: f.startBlock || 0, energy: 3 + (f.firstEnergy || 0), maxEnergy: 3,
    str: f.startStr || 0, playerWeak: 0,
    hand: [], drawPile: shuffle(run.deck.map((c) => ({ ...c }))), discard: [],
    phase: run.stats.battlesWon % 2 ? 'moon' : 'sun',
    flipsUsed: 0, harmony: Array(f.startHarmony || 0).fill('sun'), lastFace: null,
    turn: 1, dmgThisTurn: 0, playedSun: false, playedMoon: false,
    tutorial: !profile.tutorialDone && run.mode === 'campaign' && run.stats.battlesWon === 0 ? 0 : -1,
    log: '',
  };
  drawCards(5 + (f.firstDraw || 0));
  setBackdrop(foe.realm, battle.phase);
  renderBattle();
  toast(`${foe.boss ? '🌑 BOSS' : foe.elite ? '👑 Elite' : '⚔️'} ${foe.name} ${foe.cn} — ${foe.title}`, 2600);
}
function drawCards(n) {
  for (let i = 0; i < n; i++) {
    if (!battle.drawPile.length) {
      if (!battle.discard.length) return;
      battle.drawPile = shuffle(battle.discard); battle.discard = [];
    }
    if (battle.hand.length < 8) battle.hand.push(battle.drawPile.pop());
  }
}
function intent() {
  if (battle.stunned) return { type: 'stunned', main: '💫 Stunned', sub: 'The foe skips its turn.' };
  const type = INTENT_CYCLE[(battle.intentIdx + battle.foe.id) % INTENT_CYCLE.length];
  const atk = Math.round((battle.foe.atk + battle.charge) * (battle.weak > 0 ? 0.75 : 1));
  if (type === 'attack') return { type, dmg: atk, main: `⚔️ Attack ${atk}`, sub: `Hits you for ${atk}. Block with 🌙 Moon faces.` };
  if (type === 'guard') return { type, main: '🛡️ Guard', sub: 'Gains 12 Block. Burn and Vulnerable help.' };
  if (type === 'charge') return { type, main: '🔥 Charge', sub: 'Gains +3 Attack for the rest of the duel.' };
  return { type, main: '🌀 Hex', sub: 'Your attacks deal 25% less for 2 turns.' };
}
function harmonyNeed() { return 3 + (flags().burstNeed || 0); }

function renderBattle() {
  const b = battle, foe = b.foe, it = intent();
  setBackdrop(foe.realm, b.phase);
  const handCards = b.hand.map((inst, i) => {
    const card = cardById(inst.id);
    const rot = (i - (b.hand.length - 1) / 2) * 4.5;
    return cardHTML(inst, b.phase, { index: i, rot, cls: card.cost > b.energy ? 'unplayable' : '' });
  }).join('');
  const foeHand = Array.from({ length: b.foeHand }, (_, i) =>
    `<div class="card-back" style="transform:rotate(${(i - (b.foeHand - 1) / 2) * 7}deg)">${cardBackSVG()}</div>`).join('');
  const pips = Array.from({ length: harmonyNeed() }, (_, i) =>
    `<div class="pip ${b.harmony[i] ? b.harmony[i] + '-on' : ''}"></div>`).join('');
  const statuses = [
    b.foeBlock > 0 ? `<span class="status-pill" style="border-color:#2ec5d3;color:#9be9f2">🛡️ Block ${b.foeBlock}</span>` : '',
    b.burn > 0 ? `<span class="status-pill" style="border-color:#ff7a3c;color:#ffb36b">🔥 Burn ${b.burn}</span>` : '',
    b.weak > 0 ? `<span class="status-pill" style="border-color:#b78cff;color:#ddc9ff">🌀 Weak ${b.weak}</span>` : '',
    b.vuln > 0 ? `<span class="status-pill" style="border-color:#ff5c8a;color:#ffb3c9">💢 Vulnerable ${b.vuln}</span>` : '',
    b.charge > 0 ? `<span class="status-pill" style="border-color:#ffd23c;color:#ffe89b">🔥 ATK +${b.charge}</span>` : '',
  ].join('');
  const freeFlips = 1 + (flags().freeFlips ? flags().freeFlips - 1 : 0);
  const flipCost = b.flipsUsed < freeFlips ? 'FREE' : '1 Energy';
  const tutorialText = [
    '👉 <b>Step 1:</b> Click a ☀️ Sun card (or press 1–5) to attack.',
    '👉 <b>Step 2:</b> Press <b>Flip Eclipse</b> (F) — your whole hand becomes 🌙 Moon faces.',
    '👉 <b>Step 3:</b> Play a Moon card. Alternating faces fills <b>Harmony</b>!',
    '👉 <b>Step 4:</b> End your turn (Space) and watch the foe\'s intent.',
  ][b.tutorial] || '';
  const phaseInfo = b.tutorial >= 0
    ? `<div class="p-main">🎓 First Duel</div><div class="p-sub">${tutorialText}</div>`
    : `<div class="p-main">${b.phase === 'sun' ? '☀️ SUN PHASE' : '🌙 MOON PHASE'}</div>
       <div class="p-sub">${b.phase === 'sun' ? 'Your hand attacks. Flip to guard, heal and draw.' : 'Your hand guards and heals. Flip to attack.'}
       ${b.lastFace ? ` Last played: ${b.lastFace === 'sun' ? '☀️' : '🌙'} — play the other face for Harmony.` : ''}</div>`;
  $app.innerHTML = `<div class="screen"><div class="battle" id="battle-root">
    ${topBar(`<span class="chip">⚔️ Turn <b>${b.turn}</b></span>${run.mode === 'endless' ? `<span class="chip">🌊 Wave <b>${run.wave + 1}</b></span>` : ''}${run.mode === 'draft' ? `<span class="chip">🎴 Duels won <b>${run.draftWins}/8</b></span>` : ''}`)}
    <div class="foe-hand" title="The foe's hand">${foeHand}</div>
    <div class="panel phase-banner">${phaseInfo}</div>
    <div class="foe-zone">
      <div class="foe-arch" id="foe-arch">${foeSVG(foe)}</div>
      <div class="foe-name">${foe.name}<span class="cn">${foe.cn}</span></div>
      <div class="foe-title">${foe.title}</div>
      <div class="hp-bar"><div class="hp-fill" style="width:${clamp(b.foeHp / b.foeMaxHp * 100, 0, 100)}%"></div>
        <div class="hp-text">❤️ ${Math.max(0, b.foeHp)} / ${b.foeMaxHp}</div></div>
      <div class="status-row">${statuses}</div>
      <div class="panel intent"><div class="i-label">Foe intent 意图</div>
        <div class="i-main">${it.main}</div><div class="i-sub">${it.sub}</div></div>
    </div>
    <div class="player-zone">
      <div class="player-arch" id="player-arch">${heroSVG()}</div>
      <div class="player-name">Solstice Duelist 日月决斗者</div>
      <div class="hp-bar"><div class="hp-fill player" style="width:${clamp(run.hp / run.maxHp * 100, 0, 100)}%"></div>
        <div class="hp-text">❤️ ${Math.max(0, run.hp)} / ${run.maxHp}</div></div>
      ${b.block > 0 ? `<div class="block-badge">🛡️ Block ${b.block}</div>` : ''}
      ${b.str > 0 ? `<div class="block-badge" style="background:linear-gradient(180deg,#ffb36b,#e86a3c)">💪 Strength +${b.str}</div>` : ''}
      ${b.playerWeak > 0 ? `<div class="block-badge" style="background:linear-gradient(180deg,#8a7ae8,#4a3a9e)">🌀 Weak ${b.playerWeak}</div>` : ''}
      <div class="energy-row">${Array.from({ length: Math.max(b.maxEnergy, b.energy) }, (_, i) =>
        `<div class="energy-orb ${i < b.energy ? '' : 'spent'}"></div>`).join('')}
        <span class="energy-label">Energy ${b.energy}/${b.maxEnergy}</span></div>
    </div>
    <div class="panel harmony"><span class="h-label">✨ Harmony 和谐</span>
      <div class="pips">${pips}</div>
      <span class="h-next">${b.harmony.length >= harmonyNeed() ? 'BURST!' : `Alternate faces → Eclipse Burst ${10 + (flags().burstBonus || 0)} dmg`}</span></div>
    <div class="battle-actions">
      <button class="btn ${b.phase === 'sun' ? 'moon' : 'primary'} flip-btn" data-action="flip">
        <span>${b.phase === 'sun' ? '🌙 Flip to Moon' : '☀️ Flip to Sun'}
        <span class="flip-sub">Flip Eclipse · ${flipCost} · key F</span></span></button>
      <button class="btn primary end-btn" data-action="end-turn">End Turn ▶</button>
    </div>
    <div class="pile draw-pile"><div class="card-back">${cardBackSVG()}</div>
      <div class="pile-count">Draw ${b.drawPile.length}</div></div>
    <div class="pile discard-pile"><div class="card-back" style="filter:grayscale(.55) brightness(.8)">${cardBackSVG()}</div>
      <div class="pile-count">Discard ${b.discard.length}</div></div>
    <div class="hand" id="hand">${handCards}</div>
  </div></div>`;
  bindCommon();
  document.querySelectorAll('[data-hand-index]').forEach((el) => {
    el.addEventListener('click', () => playCard(Number(el.dataset.handIndex), el));
    el.addEventListener('keydown', (e) => { if (e.key === 'Enter') playCard(Number(el.dataset.handIndex), el); });
  });
}
function floatNum(x, y, text, color) {
  const el = document.createElement('div');
  el.className = 'float-num'; el.textContent = text;
  el.style.left = `${x}px`; el.style.top = `${y}px`; el.style.color = color;
  $fx.appendChild(el); setTimeout(() => el.remove(), 1200);
}
function particles(x, y, color, n = 22) {
  for (let i = 0; i < n; i++) {
    const el = document.createElement('div');
    el.className = 'particle';
    const s = 5 + Math.random() * 9;
    el.style.cssText = `left:${x}px;top:${y}px;width:${s}px;height:${s}px;background:${color};
      --dx:${(Math.random() - 0.5) * 320}px;--dy:${(Math.random() - 0.7) * 300}px`;
    $fx.appendChild(el); setTimeout(() => el.remove(), 900);
  }
}
function damageFoe(amount, opts = {}) {
  const b = battle;
  let dmg = amount;
  if (!opts.raw) {
    dmg += b.str;
    if (b.playerWeak > 0) dmg = Math.floor(dmg * 0.75);
    if (b.vuln > 0) dmg = Math.floor(dmg * 1.5);
  }
  const blocked = Math.min(b.foeBlock, dmg);
  b.foeBlock -= blocked;
  const dealt = dmg - blocked;
  b.foeHp -= dealt;
  b.dmgThisTurn += dealt;
  run.stats.damageDealt += dealt;
  if (b.dmgThisTurn >= 40) unlock(11);
  floatNum(600 + Math.random() * 90, 210, dealt > 0 ? `-${dealt}` : '🛡️ BLOCKED', dealt > 0 ? '#ffd23c' : '#9be9f2');
  particles(640, 260, '#ffb36b', dealt > 0 ? 20 : 8);
  const arch = document.getElementById('foe-arch');
  if (arch) { arch.classList.remove('hurt'); void arch.offsetWidth; arch.classList.add('hurt'); }
  sfx.hit();
  return dealt;
}
function damagePlayer(amount) {
  const b = battle;
  const blocked = Math.min(b.block, amount);
  b.block -= blocked;
  const dealt = amount - blocked;
  run.hp -= dealt;
  floatNum(140 + Math.random() * 70, 330, dealt > 0 ? `-${dealt}` : '🛡️ BLOCKED', dealt > 0 ? '#ff7a8a' : '#9be9f2');
  particles(160, 380, '#ff5c8a', dealt > 0 ? 18 : 8);
  const arch = document.getElementById('player-arch');
  if (arch) { arch.classList.remove('hurt'); void arch.offsetWidth; arch.classList.add('hurt'); }
  document.getElementById('battle-root')?.classList.add('shake');
  sfx.hurt();
  return dealt;
}
function applyEffect(fx, face) {
  const b = battle;
  let lifesteal = false, totalDealt = 0;
  for (const tok of fx.split(' ')) {
    let m;
    if ((m = tok.match(/^d(\d+)x(\d+)$/))) for (let i = 0; i < Number(m[2]); i++) totalDealt += damageFoe(Number(m[1]));
    else if ((m = tok.match(/^d(\d+)$/))) totalDealt += damageFoe(Number(m[1]));
    else if (tok === 'db') totalDealt += damageFoe(b.block, { raw: true });
    else if ((m = tok.match(/^b(\d+)$/))) {
      b.block += Number(m[1]); run.stats.maxBlock = Math.max(run.stats.maxBlock, b.block);
      if (b.block >= 30) unlock(12);
      floatNum(150, 300, `🛡️ +${m[1]}`, '#9be9f2'); sfx.block();
    }
    else if ((m = tok.match(/^h(\d+)$/))) {
      run.hp = Math.min(run.maxHp, run.hp + Number(m[1]));
      floatNum(150, 300, `💚 +${m[1]}`, '#8ae86d'); particles(160, 380, '#8ae86d', 14); sfx.heal();
    }
    else if ((m = tok.match(/^dr(\d+)$/))) { drawCards(Number(m[1])); sfx.draw(); }
    else if ((m = tok.match(/^e(\d+)$/))) { b.energy += Number(m[1]); floatNum(150, 340, `⚡ +${m[1]}`, '#ffe89b'); }
    else if ((m = tok.match(/^burn(\d+)$/))) { b.burn += Number(m[1]); floatNum(640, 170, `🔥 Burn ${b.burn}`, '#ffb36b'); }
    else if ((m = tok.match(/^weak(\d+)$/))) { b.weak += Number(m[1]); floatNum(640, 170, `🌀 Weak`, '#ddc9ff'); }
    else if ((m = tok.match(/^vuln(\d+)$/))) { b.vuln += Number(m[1]); floatNum(640, 170, `💢 Vulnerable`, '#ffb3c9'); }
    else if ((m = tok.match(/^str(\d+)$/))) { b.str += Number(m[1]); floatNum(150, 300, `💪 +${m[1]} Str`, '#ffb36b'); }
    else if (tok === 'vamp') lifesteal = true;
    else if (tok === 'stun') { b.stunned = true; floatNum(640, 170, '💫 STUNNED', '#ffe89b'); }
  }
  if (lifesteal && totalDealt > 0) {
    const heal = Math.ceil(totalDealt / 2) * (flags().vampDouble ? 2 : 1);
    run.hp = Math.min(run.maxHp, run.hp + heal);
    floatNum(150, 270, `🩸 +${heal}`, '#ff9ab3');
  }
}
function playCard(index, el) {
  if (busy || paused || screen !== 'battle') return;
  const b = battle;
  const inst = b.hand[index];
  if (!inst) return;
  const card = cardById(inst.id);
  if (card.cost > b.energy) { toast(`⚡ Not enough Energy — ${card.name} costs ${card.cost}.`); sfx.error(); return; }
  busy = true;
  const face = b.phase;
  b.energy -= card.cost;
  b.hand.splice(index, 1);
  b.discard.push(inst);
  if (!profile.seenCards.includes(card.id)) { profile.seenCards.push(card.id); saveProfile(); }
  if (face === 'sun') { b.playedSun = true; run.stats.sunPlayed++; if (run.stats.sunPlayed >= 10) unlock(1); sfx.playSun(); }
  else { b.playedMoon = true; run.stats.moonPlayed++; if (run.stats.moonPlayed >= 10) unlock(2); sfx.playMoon(); }
  if (el) el.classList.add('playing');
  if (b.tutorial === 0 && face === 'sun') b.tutorial = 1;
  else if (b.tutorial === 2 && face === 'moon') b.tutorial = 3;
  setTimeout(() => {
    applyEffect(upgradedFx(card[face], inst.up), face);
    // Harmony: alternating faces charge the meter, repeating breaks the chain.
    if (b.lastFace && b.lastFace !== face) {
      b.harmony.push(face);
      if (b.harmony.length >= harmonyNeed()) {
        const burst = 10 + (flags().burstBonus || 0);
        b.harmony = [];
        run.stats.bursts++;
        toast(`✨ ECLIPSE BURST! ${burst} damage${flags().burstHeal ? ` and heal ${flags().burstHeal}` : ''}`, 2400);
        particles(640, 300, '#ffd23c', 46); particles(640, 300, '#b78cff', 30);
        sfx.burst();
        damageFoe(burst, { raw: true });
        if (flags().burstHeal) run.hp = Math.min(run.maxHp, run.hp + flags().burstHeal);
        unlock(3);
        if (run.stats.bursts >= 5) unlock(4);
      }
    } else if (b.lastFace === face && b.harmony.length) {
      b.harmony.pop();
      toast('💔 Same face twice — Harmony chain slips.', 1500);
    }
    b.lastFace = face;
    busy = false;
    if (checkBattleEnd()) return;
    renderBattle();
  }, 330);
}
function flipEclipse() {
  if (busy || paused || screen !== 'battle') return;
  const b = battle;
  const freeFlips = 1 + (flags().freeFlips ? flags().freeFlips - 1 : 0);
  if (b.flipsUsed >= freeFlips) {
    if (b.energy < 1) { toast('⚡ Extra flips cost 1 Energy.'); sfx.error(); return; }
    b.energy -= 1;
  }
  b.flipsUsed++;
  run.stats.flips++;
  if (run.stats.flips >= 20) unlock(16);
  b.phase = b.phase === 'sun' ? 'moon' : 'sun';
  if (b.tutorial === 1) b.tutorial = 2;
  sfx.flip();
  particles(640, 480, b.phase === 'sun' ? '#ffd23c' : '#b78cff', 26);
  renderBattle();
}
function endTurn() {
  if (busy || paused || screen !== 'battle') return;
  busy = true;
  const b = battle;
  if (b.tutorial === 3) { b.tutorial = -1; profile.tutorialDone = true; saveProfile(); }
  b.discard.push(...b.hand); b.hand = [];
  renderBattle();
  setTimeout(() => {
    // Burn ticks at the start of the foe's turn.
    if (b.burn > 0) {
      b.foeHp -= b.burn;
      floatNum(640, 200, `🔥 -${b.burn}`, '#ffb36b');
      b.burn = Math.max(0, b.burn - 1);
      renderBattle();
      if (checkBattleEnd()) { busy = false; return; }
    }
    setTimeout(foeAct, 520);
  }, 420);
}
function foeAct() {
  const b = battle, it = intent();
  b.foeHand = Math.max(0, b.foeHand - 1);
  const arch = document.getElementById('foe-arch');
  if (it.type === 'attack') {
    if (arch) arch.classList.add('attacking');
    b.foePlayedName = 'Strike';
    setTimeout(() => { damagePlayer(it.dmg); renderBattle(); setTimeout(afterFoeAct, 620); }, 300);
  } else if (it.type === 'guard') {
    b.foeBlock += 12; b.foePlayedName = 'Guard';
    floatNum(640, 190, '🛡️ +12 Block', '#9be9f2'); sfx.block();
    renderBattle(); setTimeout(afterFoeAct, 620);
  } else if (it.type === 'charge') {
    b.charge += 3; b.foePlayedName = 'Charge';
    floatNum(640, 190, '🔥 ATK +3', '#ffb36b'); sfx.playSun();
    renderBattle(); setTimeout(afterFoeAct, 620);
  } else if (it.type === 'hex') {
    b.playerWeak += 2; b.foePlayedName = 'Hex';
    floatNum(150, 300, '🌀 Weakened', '#ddc9ff'); sfx.playMoon();
    renderBattle(); setTimeout(afterFoeAct, 620);
  } else {
    b.foePlayedName = 'Stunned';
    toast(`💫 ${b.foe.name} is stunned and skips its turn!`);
    setTimeout(afterFoeAct, 620);
  }
  if (b.foePlayedName && it.type !== 'stunned') toast(`${b.foe.name} plays ${b.foePlayedName}.`, 1400);
}
function afterFoeAct() {
  const b = battle;
  busy = false;
  if (checkBattleEnd()) return;
  b.intentIdx++;
  b.stunned = false;
  if (b.weak > 0) b.weak--;
  if (b.vuln > 0) b.vuln--;
  if (b.playerWeak > 0) b.playerWeak--;
  b.foeHand = 5;
  b.turn++;
  run.stats.turns++;
  b.block = 0;
  b.energy = b.maxEnergy;
  b.flipsUsed = 0;
  b.dmgThisTurn = 0;
  if (flags().regen) run.hp = Math.min(run.maxHp, run.hp + flags().regen);
  drawCards(5 + (flags().drawPerTurn || 0));
  sfx.draw();
  renderBattle();
}
function checkBattleEnd() {
  const b = battle;
  if (b.foeHp <= 0) { winBattle(); return true; }
  if (run.hp <= 0) {
    if (flags().revive && !run.revived) {
      run.revived = true;
      run.hp = Math.ceil(run.maxHp * 0.3);
      toast('🪶 Phoenix Feather! You rise again at 30% HP.', 3000);
      sfx.heal(); renderBattle();
      return false;
    }
    endRun(false);
    return true;
  }
  return false;
}
function winBattle() {
  const b = battle, foe = b.foe;
  run.stats.battlesWon++;
  if (b.playedSun && b.playedMoon) run.stats.facesBothBattles++;
  unlock(0);
  if (foe.boss) unlock(6);
  if (run.hp >= run.maxHp) unlock(10);
  const f = flags();
  if (f.healAfter) run.hp = Math.min(run.maxHp, run.hp + f.healAfter);
  const baseGold = foe.boss ? 90 : foe.elite ? 65 : 38 + ri(18);
  const gold = Math.round(baseGold * (1 + (f.goldBonus || 0)));
  run.gold += gold; run.stats.goldEarned += gold; run.score += gold + foe.hp;
  if (run.gold >= 300) unlock(15);
  run.pendingRelic = !!(foe.boss || foe.elite) || (run.mode === 'endless' && (run.wave + 1) % 3 === 0);
  run.lastGold = gold;
  sfx.win();
  particles(640, 300, '#ffd23c', 50);
  if (run.mode === 'draft') {
    run.draftWins++;
    run.hp = Math.min(run.maxHp, run.hp + 10);
    if (run.draftWins >= 8) { unlock(14); endRun(true); return; }
    toast(`🎴 Duel won ${run.draftWins}/8 · +${gold} gold · healed 10`, 2600);
    setTimeout(() => startBattle(nextFoe()), 900);
    renderBattle();
    return;
  }
  if (run.mode === 'endless') {
    run.wave++;
    if (run.wave >= 8) unlock(13);
    profile.bestEndless = Math.max(profile.bestEndless, run.wave); saveProfile();
  }
  renderReward();
}

// ---------- rewards / shop / choices ----------
function rewardCardPool() {
  const owned = new Set(run.deck.map((c) => c.id));
  const weighted = [];
  for (const c of CARDS) {
    const w = c.rarity === 'rare' ? 2 : c.rarity === 'uncommon' ? 5 : 8;
    for (let i = 0; i < w; i++) weighted.push(c.id);
  }
  const out = [];
  let guard = 0;
  while (out.length < (flags().rewardChoices || 3) && guard++ < 200) {
    const id = pick(weighted);
    if (!out.includes(id)) out.push(id);
  }
  return out;
}
function renderReward() {
  screen = 'reward';
  const realm = battle ? battle.foe.realm : 0;
  setBackdrop(realm, 'sun');
  const offers = rewardCardPool();
  run.rewardOffers = offers;
  const cards = offers.map((id, i) =>
    `<div data-reward-index="${i}" role="button" tabindex="0" aria-label="Take ${cardById(id).name}">${cardHTML(id, i % 2 ? 'moon' : 'sun')}</div>`).join('');
  $app.innerHTML = `<div class="screen fade-in">${topBar()}
    <div class="center-screen" style="padding-top:70px">
      <div class="screen-title">🏆 Victory! 胜利</div>
      <div class="screen-sub">${battle.foe.name} ${battle.foe.cn} falls. <b style="color:#ffd23c">+${run.lastGold} gold</b>${flags().healAfter ? ` · healed ${flags().healAfter}` : ''}. Draft one card into your deck — check both faces!</div>
      <div class="reward-row">${cards}</div>
      <button class="btn" data-action="skip-reward" style="margin-top:32px">Skip — heal 6 HP instead</button>
    </div></div>`;
  bindCommon();
  document.querySelectorAll('[data-reward-index]').forEach((el) => {
    el.addEventListener('click', () => takeReward(Number(el.dataset.rewardIndex)));
  });
}
function takeReward(index) {
  if (index >= 0) {
    const id = run.rewardOffers[index];
    run.deck.push({ id, up: false });
    if (!profile.seenCards.includes(id)) { profile.seenCards.push(id); saveProfile(); }
    if (new Set(run.deck.map((c) => c.id)).size >= 20) unlock(8);
    toast(`🃏 Added ${cardById(id).name} ${cardById(id).cn} to your deck (${run.deck.length} cards).`);
    sfx.coin();
  } else {
    run.hp = Math.min(run.maxHp, run.hp + 6);
    toast('💚 Healed 6 HP.');
  }
  afterReward();
}
function afterReward() {
  if (run.pendingRelic) { run.pendingRelic = false; renderRelicReward(); return; }
  if (run.mode === 'endless') { startBattle(nextFoe()); return; }
  advanceFloor();
}
function renderRelicReward() {
  screen = 'relicReward';
  setBackdrop(battle ? battle.foe.realm : 4, 'moon');
  const pool = RELICS.filter((r) => !run.relics.includes(r.id));
  run.relicOffers = shuffle(pool).slice(0, 3).map((r) => r.id);
  const cards = run.relicOffers.map((id, i) => {
    const r = RELICS[id];
    return `<button class="panel choice-card" data-relic-index="${i}">
      <div class="choice-ico">${motifSVG(r.icon, '#ffd23c', 62)}</div>
      <div class="choice-name">${r.name}<br><span style="font-size:16px;color:#ffd23c">${r.cn}</span></div>
      <div class="choice-desc">${r.desc}</div></button>`;
  }).join('');
  $app.innerHTML = `<div class="screen fade-in">${topBar()}
    <div class="center-screen" style="padding-top:80px">
      <div class="screen-title">✨ Choose a Relic 选择遗物</div>
      <div class="screen-sub">24 relics exist; you hold ${run.relics.length}. They stack for the whole run.</div>
      <div class="choice-row">${cards}</div>
    </div></div>`;
  bindCommon();
  document.querySelectorAll('[data-relic-index]').forEach((el) => {
    el.addEventListener('click', () => gainRelic(run.relicOffers[Number(el.dataset.relicIndex)]));
  });
}
function gainRelic(id) {
  run.relics.push(id);
  const r = RELICS[id];
  if (r.flags.maxHp) { run.maxHp += r.flags.maxHp; run.hp += r.flags.maxHp; }
  if (r.flags.goldNow) { run.gold += r.flags.goldNow; run.stats.goldEarned += r.flags.goldNow; }
  if (run.relics.length >= 5) unlock(9);
  toast(`✨ Relic gained: ${r.name} ${r.cn} — ${r.desc}`, 3000);
  sfx.coin();
  if (run.mode === 'endless') startBattle(nextFoe());
  else advanceFloor();
}
function renderShop() {
  screen = 'shop';
  setBackdrop(realmOfFloor(run.floor), 'moon');
  if (!run.shop) {
    const discount = 1 - (flags().shopDiscount || 0);
    run.shop = {
      cards: rewardCardPool().concat(pick(CARDS).id).slice(0, 4).map((id) => ({
        id, price: Math.round(({ common: 55, uncommon: 85, rare: 130 })[cardById(id).rarity] * discount), sold: false })),
      relic: (() => { const pool = RELICS.filter((r) => !run.relics.includes(r.id));
        return pool.length ? { id: pick(pool).id, price: Math.round(150 * discount), sold: false } : null; })(),
      healPrice: Math.round(60 * discount), removePrice: Math.round(75 * discount),
    };
  }
  const s = run.shop;
  const items = s.cards.map((item, i) => `<div class="shop-item">
      <div data-shop-index="${i}" role="button" tabindex="0">${cardHTML(item.id, i % 2 ? 'moon' : 'sun', { cls: item.sold ? 'unplayable' : '' })}</div>
      <span class="price-tag ${item.sold || run.gold < item.price ? 'cant' : ''}">${item.sold ? 'SOLD' : `🪙 ${item.price}`}</span></div>`).join('');
  const relicItem = s.relic ? `<div class="shop-item"><button class="panel choice-card" style="width:210px;padding:20px 16px" data-action="shop-relic">
      <div class="choice-ico">${motifSVG(RELICS[s.relic.id].icon, '#ffd23c', 54)}</div>
      <div class="choice-name" style="font-size:20px">${RELICS[s.relic.id].name}<br><span style="font-size:14px;color:#ffd23c">${RELICS[s.relic.id].cn}</span></div>
      <div class="choice-desc" style="font-size:14px">${RELICS[s.relic.id].desc}</div></button>
      <br><span class="price-tag ${s.relic.sold || run.gold < s.relic.price ? 'cant' : ''}">${s.relic.sold ? 'SOLD' : `🪙 ${s.relic.price}`}</span></div>` : '';
  $app.innerHTML = `<div class="screen fade-in">${topBar()}
    <div class="center-screen" style="padding-top:66px">
      <div class="screen-title" style="font-size:40px">🛒 Eclipse Shop 日蚀商店</div>
      <div class="screen-sub">You hold 🪙 ${run.gold}. Cards show one face — the strip previews the other.</div>
      <div class="shop-grid">${items}${relicItem}</div>
      <div style="display:flex;gap:14px;margin-top:30px">
        <button class="btn small" data-action="shop-heal">💚 Heal 25 HP · 🪙 ${s.healPrice}</button>
        <button class="btn small" data-action="shop-remove">🗑️ Remove a card · 🪙 ${s.removePrice}</button>
        <button class="btn primary small" data-action="leave-shop">Leave shop ▶</button>
      </div>
    </div></div>`;
  bindCommon();
  document.querySelectorAll('[data-shop-index]').forEach((el) => {
    el.addEventListener('click', () => buyShopCard(Number(el.dataset.shopIndex)));
  });
}
function buyShopCard(i) {
  const item = run.shop.cards[i];
  if (item.sold) return;
  if (run.gold < item.price) { toast('🪙 Not enough gold.'); sfx.error(); return; }
  run.gold -= item.price; item.sold = true;
  run.deck.push({ id: item.id, up: false });
  toast(`🃏 Bought ${cardById(item.id).name}. Deck: ${run.deck.length} cards.`);
  sfx.coin(); renderShop();
}
function renderChoice(kind) {
  screen = 'choice';
  const realm = realmOfFloor(run.floor);
  setBackdrop(realm, kind === 'rest' ? 'moon' : 'sun');
  let title, sub, choices;
  if (kind === 'rest') {
    title = '🔥 Campfire 营地';
    sub = 'The eclipse hangs still. Rest, sharpen, or meditate.';
    choices = [
      { ico: '💚', name: 'Rest 休息', desc: `Heal ${Math.round(run.maxHp * 0.3)} HP (30% of max).`, act: 'restHeal' },
      { ico: '⬆️', name: 'Upgrade 升级', desc: 'Upgrade a random card: both faces gain stronger numbers.', act: 'upgrade' },
      { ico: '🧘', name: 'Meditate 冥想', desc: 'Gain 60 gold from a passing merchant\'s gratitude.', act: 'gold60' },
    ];
  } else {
    const ev = run.event;
    title = `❓ ${ev.name} ${ev.cn}`;
    sub = ev.text;
    choices = ev.choices.map((c) => ({ ico: '✨', name: c.label, desc: '', act: c.act }));
  }
  const cards = choices.map((c) => `<button class="panel choice-card" data-choice="${c.act}">
    <div class="choice-ico">${c.ico}</div><div class="choice-name" style="font-size:21px">${c.name}</div>
    <div class="choice-desc">${c.desc}</div></button>`).join('');
  $app.innerHTML = `<div class="screen fade-in">${topBar()}
    <div class="center-screen" style="padding-top:90px">
      <div class="screen-title">${title}</div><div class="screen-sub">${sub}</div>
      <div class="choice-row">${cards}</div>
    </div></div>`;
  bindCommon();
  document.querySelectorAll('[data-choice]').forEach((el) => {
    el.addEventListener('click', () => doChoice(el.dataset.choice));
  });
}
function randomRelic() {
  const pool = RELICS.filter((r) => !run.relics.includes(r.id));
  if (!pool.length) { run.gold += 100; toast('✨ No relics left — +100 gold instead.'); return; }
  const r = pick(pool);
  run.relics.push(r.id);
  if (r.flags.maxHp) { run.maxHp += r.flags.maxHp; run.hp += r.flags.maxHp; }
  if (r.flags.goldNow) run.gold += r.flags.goldNow;
  if (run.relics.length >= 5) unlock(9);
  toast(`✨ Relic gained: ${r.name} ${r.cn} — ${r.desc}`, 3200);
}
function doChoice(act) {
  sfx.click();
  const need = { shrineRelic: 40, buyRelic: 90 }[act];
  if (need && run.gold < need) { toast(`🪙 Needs ${need} gold — you hold ${run.gold}.`); sfx.error(); return; }
  if (act === 'restHeal') { const h = Math.round(run.maxHp * 0.3); run.hp = Math.min(run.maxHp, run.hp + h); toast(`💚 Healed ${h} HP.`); }
  else if (act === 'heal18') { run.hp = Math.min(run.maxHp, run.hp + 18); toast('💚 Healed 18 HP.'); }
  else if (act === 'upgrade') {
    const cands = run.deck.filter((c) => !c.up);
    if (cands.length) { const c = pick(cands); c.up = true; toast(`⬆️ Upgraded ${cardById(c.id).name} ${cardById(c.id).cn} — both faces stronger!`, 3000); }
    else toast('⬆️ Every card is already upgraded.');
  }
  else if (act === 'gold60') { run.gold += 60; run.stats.goldEarned += 60; toast('🪙 +60 gold.'); }
  else if (act === 'gold70') { run.gold += 70; run.stats.goldEarned += 70; toast('🪙 +70 gold.'); }
  else if (act === 'gold50') { run.gold += 50; run.stats.goldEarned += 50; toast('🪙 +50 gold.'); }
  else if (act === 'shrineRelic') { run.gold -= 40; randomRelic(); }
  else if (act === 'buyRelic') { run.gold -= 90; randomRelic(); }
  else if (act === 'rareHurt') {
    const rares = CARDS.filter((c) => c.rarity === 'rare');
    const c = pick(rares);
    run.deck.push({ id: c.id, up: false }); run.hp -= 8;
    toast(`🎴 Gained rare ${c.name} ${c.cn}, lost 8 HP.`, 3000);
    if (run.hp <= 0) { endRun(false); return; }
  }
  else if (act === 'removeCard') { renderRemove(() => advanceFloor()); return; }
  sfx.coin();
  advanceFloor();
}
function renderRemove(onDone) {
  screen = 'remove';
  run.removeDone = onDone;
  setBackdrop(4, 'moon');
  const cards = run.deck.map((inst, i) =>
    `<div data-remove-index="${i}" role="button" tabindex="0" title="Remove ${cardById(inst.id).name}">${cardHTML(inst, 'sun')}</div>`).join('');
  $app.innerHTML = `<div class="screen fade-in">${topBar()}
    <div class="center-screen" style="padding-top:64px">
      <div class="screen-title" style="font-size:38px">🗑️ Remove a Card 移除卡牌</div>
      <div class="screen-sub">Click a card to remove it from your deck (${run.deck.length} cards). A leaner deck draws its best faces more often.</div>
      <div class="collection-grid" style="grid-template-columns:repeat(8,1fr);width:1000px">${cards}</div>
      <button class="btn" data-action="cancel-remove" style="margin-top:18px">Cancel</button>
    </div></div>`;
  bindCommon();
  document.querySelectorAll('[data-remove-index]').forEach((el) => {
    el.addEventListener('click', () => {
      const [removed] = run.deck.splice(Number(el.dataset.removeIndex), 1);
      if (run.pendingRemovePrice) { run.gold -= run.pendingRemovePrice; run.pendingRemovePrice = 0; }
      toast(`🗑️ Removed ${cardById(removed.id).name}. Deck: ${run.deck.length} cards.`);
      sfx.click();
      const done = run.removeDone; run.removeDone = null;
      if (done) done();
    });
  });
}
function renderDraft() {
  screen = 'draft';
  setBackdrop(3, run.draftPicks % 2 ? 'moon' : 'sun');
  if (run.draftPicks >= 12) {
    toast('🎴 Draft complete — 12 cards. Win 8 duels!', 3000);
    startBattle(nextFoe());
    return;
  }
  const offers = [];
  while (offers.length < 3) { const id = pick(CARDS).id; if (!offers.includes(id)) offers.push(id); }
  run.draftOffers = offers;
  const cards = offers.map((id, i) =>
    `<div data-draft-index="${i}" role="button" tabindex="0">${cardHTML(id, i % 2 ? 'moon' : 'sun')}</div>`).join('');
  $app.innerHTML = `<div class="screen fade-in">${topBar()}
    <div class="center-screen" style="padding-top:70px">
      <div class="screen-title">🎴 Draft Pick ${run.draftPicks + 1} / 12</div>
      <div class="screen-sub">Build your deck from the 60-card pool. Every pick brings both a ☀️ Sun and a 🌙 Moon face. Deck so far: ${run.deck.length} cards.</div>
      <div class="reward-row">${cards}</div>
    </div></div>`;
  bindCommon();
  document.querySelectorAll('[data-draft-index]').forEach((el) => {
    el.addEventListener('click', () => {
      const id = run.draftOffers[Number(el.dataset.draftIndex)];
      run.deck.push({ id, up: false });
      run.draftPicks++;
      sfx.coin();
      renderDraft();
    });
  });
}

// ---------- end screens ----------
function endRun(won) {
  screen = 'end'; busy = false;
  const s = run.stats;
  if (won && run.mode === 'campaign') { profile.wins++; unlock(7); }
  if (won && s.facesBothBattles >= Math.max(1, s.battlesWon)) unlock(17);
  saveProfile();
  setBackdrop(won ? 0 : 4, won ? 'sun' : 'moon');
  const modeName = { campaign: 'Campaign 战役', endless: 'Endless 无尽', draft: 'Draft 选牌' }[run.mode];
  const headline = won
    ? (run.mode === 'campaign' ? 'ECLIPSE<br>CHAMPION' : run.mode === 'draft' ? 'DRAFT<br>CHAMPION' : 'VICTORY')
    : 'THE MOON<br>TAKES YOU';
  const quote = won
    ? 'Sun and moon bow to the same hand. The Eclipse Warden\'s throne stands empty — and dawn breaks over all five realms.'
    : run.mode === 'endless'
      ? `Wave ${run.wave + 1} was one tide too many. The eclipse remembers your ${s.bursts} bursts — flip earlier, alternate faces, and dive again.`
      : 'Your cards scatter like startled birds. But every duel taught the deck a new face — shuffle, and duel again.';
  const stats = [
    [s.battlesWon, 'Duels won'], [run.mode === 'endless' ? run.wave : Math.min(15, run.floor + 1), run.mode === 'endless' ? 'Waves survived' : 'Floor reached'],
    [s.bursts, 'Eclipse Bursts'], [s.sunPlayed + s.moonPlayed, 'Cards played'],
    [`☀️${s.sunPlayed} 🌙${s.moonPlayed}`, 'Sun / Moon faces'], [s.flips, 'Eclipse flips'],
    [run.deck.length, 'Deck size'], [run.relics.length, 'Relics held'], [s.goldEarned, 'Gold earned'],
  ].map(([n, l]) => `<div class="panel stat-box"><div class="s-num">${n}</div><div class="s-label">${l}</div></div>`).join('');
  const relics = run.relics.map((id) =>
    `<div class="relic-ico" title="${RELICS[id].name} — ${RELICS[id].desc}">${motifSVG(RELICS[id].icon, '#ffd23c', 22)}</div>`).join('');
  const portrait = won ? heroSVG() : foeSVG(battle ? battle.foe : FOES[24]);
  $app.innerHTML = `<div class="screen fade-in">${topBar()}
    <div class="end-wrap">
      <div class="end-left">
        <div class="eyebrow">${won ? '🏆 VICTORY' : '🌑 DEFEAT'} · ${modeName.toUpperCase()}</div>
        <div class="end-title ${won ? 'win' : 'lose'}">${headline}</div>
        <div class="end-cn">${won ? '日 月 冠 军' : '月 影 吞 没'}</div>
        <p class="end-quote">${quote}</p>
        <div class="end-stats">${stats}</div>
        <div class="end-actions">
          <button class="btn primary" data-action="start" data-mode="${run.mode}">↻ Play Again 再来一局</button>
          <button class="btn" data-action="title">Title Screen 主页</button>
        </div>
      </div>
      <div class="end-right">
        ${portrait}
        <div style="font-size:19px;font-weight:950;margin-top:10px;text-shadow:0 2px 10px rgba(0,0,0,.8)">${won ? 'The Solstice Duelist 日月决斗者' : `${battle ? battle.foe.name : 'The Eclipse Warden'} ${battle ? battle.foe.cn : ''}`}</div>
        ${relics ? `<div class="end-relics">${relics}</div>` : ''}
        <div style="margin-top:16px"><span class="chip">🏆 Trophies <b>${profile.achievements.length}/18</b></span>
        <span class="chip">🃏 Cards seen <b>${profile.seenCards.length}/60</b></span></div>
      </div>
    </div></div>`;
  bindCommon();
  if (won) { sfx.win(); particles(640, 260, '#ffd23c', 60); } else sfx.lose();
}

// ---------- global actions / keys ----------
function bindCommon() {
  document.querySelectorAll('[data-action]').forEach((el) => {
    el.addEventListener('click', () => handleAction(el.dataset.action, el));
  });
}
function handleAction(action, el) {
  if (action === 'start') newRun(el.dataset.mode);
  else if (action === 'title') { paused = false; document.querySelector('.pause-overlay')?.remove(); renderTitle(); }
  else if (action === 'help') { paused = false; document.querySelector('.pause-overlay')?.remove(); renderHelp(); }
  else if (action === 'collection') renderCollection();
  else if (action === 'collection-face') { collectionFace = el.dataset.face; renderCollection(); }
  else if (action === 'trophies') renderTrophies();
  else if (action === 'mute') {
    setMuted(!isMuted());
    toast(isMuted() ? '🔇 Sound off' : '🔊 Sound on');
    if (screen === 'title') renderTitle(); else if (screen === 'battle') renderBattle();
  }
  else if (action === 'pause') togglePause();
  else if (action === 'resume') togglePause();
  else if (action === 'node') chooseNode(el.dataset.node);
  else if (action === 'flip') flipEclipse();
  else if (action === 'end-turn') endTurn();
  else if (action === 'skip-reward') takeReward(-1);
  else if (action === 'leave-shop') { run.shop = null; advanceFloor(); }
  else if (action === 'shop-heal') {
    if (run.gold < run.shop.healPrice) { toast('🪙 Not enough gold.'); sfx.error(); return; }
    run.gold -= run.shop.healPrice;
    run.hp = Math.min(run.maxHp, run.hp + 25);
    toast('💚 Healed 25 HP.'); sfx.heal(); renderShop();
  }
  else if (action === 'shop-remove') {
    if (run.gold < run.shop.removePrice) { toast('🪙 Not enough gold.'); sfx.error(); return; }
    run.pendingRemovePrice = run.shop.removePrice;
    renderRemove(() => renderShop());
  }
  else if (action === 'shop-relic') {
    const item = run.shop.relic;
    if (!item || item.sold) return;
    if (run.gold < item.price) { toast('🪙 Not enough gold.'); sfx.error(); return; }
    run.gold -= item.price; item.sold = true;
    run.relics.push(item.id);
    const r = RELICS[item.id];
    if (r.flags.maxHp) { run.maxHp += r.flags.maxHp; run.hp += r.flags.maxHp; }
    if (r.flags.goldNow) run.gold += r.flags.goldNow;
    if (run.relics.length >= 5) unlock(9);
    toast(`✨ Bought relic ${r.name} ${r.cn}.`, 3000); sfx.coin(); renderShop();
  }
  else if (action === 'cancel-remove') {
    run.pendingRemovePrice = 0;
    const done = run.removeDone; run.removeDone = null;
    if (screen === 'remove' && run.shop) renderShop();
    else if (done) done();
  }
}
function togglePause() {
  if (!run) return;
  paused = !paused;
  document.querySelector('.pause-overlay')?.remove();
  if (paused) {
    const div = document.createElement('div');
    div.className = 'pause-overlay';
    div.innerHTML = `<div class="panel pause-box"><h2>⏸ Paused 暂停</h2>
      <button class="btn primary" data-action="resume">▶ Resume 继续</button>
      <button class="btn" data-action="help">❓ How to Play</button>
      <button class="btn" data-action="title">🏠 Abandon Run — Title</button></div>`;
    document.getElementById('stage').appendChild(div);
    div.querySelectorAll('[data-action]').forEach((el) =>
      el.addEventListener('click', () => handleAction(el.dataset.action, el)));
  }
}
addEventListener('keydown', (e) => {
  if (e.key === 'm' || e.key === 'M') { handleAction('mute', document.body); return; }
  if ((e.key === 'p' || e.key === 'P' || e.key === 'Escape') && run) { togglePause(); return; }
  if (paused || screen !== 'battle') return;
  if (e.key >= '1' && e.key <= '8') {
    const idx = Number(e.key) - 1;
    playCard(idx, document.querySelector(`[data-hand-index="${idx}"]`));
  } else if (e.key === 'f' || e.key === 'F') flipEclipse();
  else if (e.key === ' ' || e.key === 'e' || e.key === 'E') { e.preventDefault(); endTurn(); }
});

// Debug / playtest hook: lets automated checks read state and drive the game.
window.__solstice = {
  get state() {
    return {
      screen, paused, busy,
      run: run ? { mode: run.mode, hp: run.hp, maxHp: run.maxHp, gold: run.gold, floor: run.floor,
        wave: run.wave, draftWins: run.draftWins, deck: run.deck.length, relics: run.relics.length,
        nodeChoices: run.nodeChoices, stats: run.stats } : null,
      battle: battle ? { foe: battle.foe.name, foeHp: battle.foeHp, foeMaxHp: battle.foeMaxHp,
        phase: battle.phase, energy: battle.energy, block: battle.block, turn: battle.turn,
        harmony: battle.harmony.length, hand: battle.hand.map((c) => cardById(c.id).name),
        handCosts: battle.hand.map((c) => cardById(c.id).cost), intent: intent().main } : null,
      achievements: profile.achievements.length,
    };
  },
  start: (mode) => newRun(mode),
  node: (type) => chooseNode(type),
  play: (i) => playCard(i, document.querySelector(`[data-hand-index="${i}"]`)),
  flip: () => flipEclipse(),
  endTurn: () => endTurn(),
  reward: (i) => takeReward(i),
  relic: (i) => gainRelic(run.relicOffers[i]),
  draft: (i) => document.querySelector(`[data-draft-index="${i}"]`)?.click(),
  // Test-only state setters for reaching end screens in automated checks.
  debugSetFoeHp: (hp) => { if (battle) { battle.foeHp = hp; renderBattle(); } },
  debugSetPlayerHp: (hp) => { if (run) { run.hp = hp; if (screen === 'battle') renderBattle(); } },
  debugWinRun: () => { if (run) { run.floor = 14; } },
};

fitStage();
renderTitle();
