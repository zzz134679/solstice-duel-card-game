// data.js — all content for SOLSTICE DUEL 日月对决.
// Every card is two-faced: a SUN face (offense) and a MOON face (guard /
// heal / draw). Effect shorthand, space-separated tokens:
//   d9 damage · d4x3 three hits · b8 block · h5 heal · dr1 draw · e1 energy
//   burn3 · weak2 · vuln2 · str1 strength · vamp lifesteal · stun · db dmg=block
export const FAMILIES = {
  ember: { name: 'Ember', cn: '余烬', color: '#ff7a3c', deep: '#7a2410', glow: '#ffb36b', icon: 'flame' },
  tide:  { name: 'Tide',  cn: '潮汐', color: '#2ec5d3', deep: '#0b4a63', glow: '#9be9f2', icon: 'wave' },
  thorn: { name: 'Thorn', cn: '荆棘', color: '#5fce62', deep: '#1d5c2a', glow: '#b7f0a8', icon: 'leaf' },
  storm: { name: 'Storm', cn: '雷暴', color: '#ffd23c', deep: '#7a5a08', glow: '#ffe89b', icon: 'bolt' },
  star:  { name: 'Star',  cn: '星辰', color: '#b78cff', deep: '#3d2470', glow: '#ddc9ff', icon: 'star' },
  void:  { name: 'Void',  cn: '虚空', color: '#ff5c8a', deep: '#5c1030', glow: '#ffb3c9', icon: 'eye' },
};

// [name, cn, family, rarity, cost, sun, moon, motif]
const RAW_CARDS = [
  // Ember — burn and burst
  ['Ember Jab','余烬刺','ember','common',1,'d7','b6','flame'],
  ['Cinder Slash','灰烬斩','ember','common',1,'d6 burn2','b5 dr1','sword'],
  ['Flame Lash','焰鞭','ember','common',1,'d4x2','h4','flame'],
  ['Kindle','引火','ember','common',0,'burn3','dr1','flame'],
  ['Forge Guard','炉卫','ember','common',1,'d5','b9','shield'],
  ['Magma Fist','熔岩拳','ember','uncommon',2,'d13','b8 h3','flame'],
  ['Wildfire','野火','ember','uncommon',2,'d8 burn4','b6 burn2','flame'],
  ['Phoenix Wing','凤凰翼','ember','uncommon',2,'d10 vamp','h8','wing'],
  ['Ashen Oath','灰誓','ember','rare',1,'str2','b7 str1','eye'],
  ['Solar Requiem','日蚀安魂','ember','rare',3,'d22 burn5','h14 b10','sun'],
  // Tide — flow, draw, sustain
  ['Tide Slap','潮拍','tide','common',1,'d6','b7','wave'],
  ['Riptide','离岸流','tide','common',1,'d5 dr1','dr2','wave'],
  ['Foam Veil','泡沫幕','tide','common',1,'d4 weak1','b8','wave'],
  ['Deep Breath','深呼吸','tide','common',0,'d3','h4 dr1','moon'],
  ['Coral Spear','珊瑚矛','tide','common',1,'d8','b5','sword'],
  ['Undertow','暗流','tide','uncommon',2,'d11 weak2','b10 dr1','wave'],
  ['Moonlit Spring','月泉','tide','uncommon',1,'d6 vamp','h9','moon'],
  ['Tsunami Call','唤海啸','tide','uncommon',2,'d9x2','b12','wave'],
  ['Abyss Mirror','深渊镜','tide','rare',1,'db','b9 dr2','eye'],
  ['Leviathan Heart','海兽之心','tide','rare',3,'d18 vamp','h16 dr2','wave'],
  // Thorn — growth, thorns, strength
  ['Thorn Flick','荆棘弹','thorn','common',1,'d6','b6','leaf'],
  ['Vine Whip','藤鞭','thorn','common',1,'d7 weak1','b5 h2','leaf'],
  ['Bark Skin','树皮','thorn','common',1,'d4','b10','shield'],
  ['Seed Bomb','种子炸弹','thorn','common',0,'d4','dr1 b3','leaf'],
  ['Bramble Step','荆棘步','thorn','common',1,'d5 dr1','b6 dr1','leaf'],
  ['Ancient Roots','古根','thorn','uncommon',2,'d9 str1','b11 h4','leaf'],
  ['Venom Bloom','毒花','thorn','uncommon',2,'d6 burn5','h7 burn3','flower'],
  ['Grove Titan','林地泰坦','thorn','uncommon',2,'d14','b13','leaf'],
  ['Worldtree Gift','世界树之赠','thorn','rare',2,'str3 d6','h10 str2','flower'],
  ['Thousand Thorns','千棘','thorn','rare',3,'d7x3','b16 h6','thorn'],
  // Storm — multi-hit and energy
  ['Spark Jab','电火花','storm','common',1,'d5x2','b5','bolt'],
  ['Static Veil','静电幕','storm','common',1,'d6','b7 e1','bolt'],
  ['Gust Cut','风切','storm','common',1,'d7 dr1','b6','wing'],
  ['Charge Up','蓄电','storm','common',0,'d3 e1','e1 dr1','bolt'],
  ['Thunder Palm','雷掌','storm','common',1,'d9','b4 h3','bolt'],
  ['Chain Lightning','连锁闪电','storm','uncommon',2,'d6x3','b8 dr1','bolt'],
  ['Cyclone Dance','旋风舞','storm','uncommon',2,'d8 dr2','b9 e1','wing'],
  ['Skyfall Spear','坠天矛','storm','uncommon',2,'d15 vuln1','b10','sword'],
  ['Tempest Crown','风暴冠','storm','rare',1,'e2 d5','e1 dr2','crown'],
  ['Worldstorm','灭世风暴','storm','rare',3,'d9x3 stun','b14 e1','bolt'],
  // Star — harmony, precision, fate
  ['Star Dart','星镖','star','common',1,'d7','b6 dr1','star'],
  ['Comet Tail','彗尾','star','common',1,'d6 vuln1','b7','star'],
  ['Moon Shield','月盾','star','common',1,'d5','b11','moon'],
  ['Wish','许愿','star','common',0,'d4 dr1','h5','star'],
  ['Orbit Blade','轨道刃','star','common',1,'d8','b5 e1','sword'],
  ['Nova Bloom','新星绽放','star','uncommon',2,'d12 vuln2','b9 h4','sun'],
  ['Astral Step','星界步','star','uncommon',1,'d6 dr2','dr3','star'],
  ['Eclipse Edge','蚀刃','star','uncommon',2,'d11 vamp','b10 h5','moon'],
  ['Fate Weaver','织命者','star','rare',2,'d10 dr2 str1','h8 dr2','eye'],
  ['Supernova','超新星','star','rare',3,'d26','b18 h8','sun'],
  // Void — risk, drain, control
  ['Void Tap','虚空触','void','common',1,'d8','b5','eye'],
  ['Gloom Bite','幽暗咬','void','common',1,'d6 vamp','h6','eye'],
  ['Shadow Veil','影幕','void','common',1,'d5 weak1','b9','moon'],
  ['Whisper','低语','void','common',0,'weak2','dr1 h2','eye'],
  ['Rift Slash','裂隙斩','void','common',1,'d9','b4 dr1','sword'],
  ['Soul Drain','汲魂','void','uncommon',2,'d11 vamp','h11','eye'],
  ['Nightmare','梦魇','void','uncommon',2,'d8 weak2 vuln1','b8 weak2','eye'],
  ['Event Horizon','视界','void','uncommon',2,'d13 stun','b12','eye'],
  ['Dark Bargain','黑暗交易','void','rare',1,'str3 d4','h9 e1','crown'],
  ['Entropy','熵','void','rare',3,'d20 weak2','h15 b12','eye'],
];

export const CARDS = RAW_CARDS.map((r, i) => ({
  id: i, name: r[0], cn: r[1], family: r[2], rarity: r[3], cost: r[4],
  sun: r[5], moon: r[6], motif: r[7],
}));
export const cardById = (id) => CARDS[id];

export function effectText(fx) {
  const parts = [];
  for (const tok of fx.split(' ')) {
    let m;
    if ((m = tok.match(/^d(\d+)x(\d+)$/))) parts.push(`Deal ${m[1]} × ${m[2]} damage`);
    else if ((m = tok.match(/^d(\d+)$/))) parts.push(`Deal ${m[1]} damage`);
    else if ((m = tok.match(/^b(\d+)$/))) parts.push(`Gain ${m[1]} Block`);
    else if ((m = tok.match(/^h(\d+)$/))) parts.push(`Heal ${m[1]}`);
    else if ((m = tok.match(/^dr(\d+)$/))) parts.push(`Draw ${m[1]}`);
    else if ((m = tok.match(/^e(\d+)$/))) parts.push(`Gain ${m[1]} Energy`);
    else if ((m = tok.match(/^burn(\d+)$/))) parts.push(`Apply ${m[1]} Burn`);
    else if ((m = tok.match(/^weak(\d+)$/))) parts.push(`Apply ${m[1]} Weak`);
    else if ((m = tok.match(/^vuln(\d+)$/))) parts.push(`Apply ${m[1]} Vulnerable`);
    else if ((m = tok.match(/^str(\d+)$/))) parts.push(`Gain ${m[1]} Strength`);
    else if (tok === 'vamp') parts.push('Lifesteal');
    else if (tok === 'stun') parts.push('Stun the foe');
    else if (tok === 'db') parts.push('Deal damage = your Block');
  }
  return parts.join('. ') + '.';
}

// Starter deck: 12 cards, ids into CARDS.
export const STARTER_DECK = [0, 0, 10, 20, 30, 40, 4, 12, 22, 32, 42, 3];

export const REALMS = [
  { name: 'Dawnwood', cn: '晨木林', sky: ['#2b1a4d', '#7a3a6d', '#e88a5a'], ground: '#241436', accent: '#ffb36b' },
  { name: 'Tideglass Coast', cn: '潮玻璃海岸', sky: ['#06283d', '#0b5a72', '#3fb8a8'], ground: '#07222e', accent: '#9be9f2' },
  { name: 'Ember Wastes', cn: '余烬荒原', sky: ['#2d0a12', '#7a1f1f', '#e86a3c'], ground: '#200a0a', accent: '#ff9a5c' },
  { name: 'Stormspire Peaks', cn: '雷尖峰', sky: ['#141b3d', '#3a3f7a', '#8a7ae8'], ground: '#10142e', accent: '#ffe89b' },
  { name: 'Eclipse Throne', cn: '日蚀王座', sky: ['#0a0618', '#2d1450', '#6d2a7a'], ground: '#0d0820', accent: '#ff5c8a' },
];

// [name, cn, realm, hp, atk, shape, palette(body, belly, accent), title]
// pattern is derived: attack / guard / charge / hex cycle by seed.
const RAW_FOES = [
  ['Dawn Fox','晨狐',0,42,7,'fox',['#e88a4d','#ffe3c2','#7a3a1d'],'Keeper of First Light'],
  ['Mossback Boar','苔背野猪',0,55,8,'boar',['#5c7a3d','#cfe3a8','#2d4a1d'],'The Forest That Walks'],
  ['Lantern Owl','灯笼鸮',0,46,9,'owl',['#8a6dd8','#e8ddff','#ffd23c'],'It Watches the Path'],
  ['Thorn Sprite','荆棘精灵',0,38,8,'sprite',['#5fce62','#eaffdd','#ff5c8a'],'Small, Sharp, Smiling'],
  ['Elder Stag of Dawn','晨光古鹿',0,88,12,'stag',['#c98a4d','#fff0d6','#ffd23c'],'BOSS · Antlers of Sunrise'],
  ['Coral Crab','珊瑚蟹',1,52,8,'crab',['#ff7a6d','#ffd9d2','#2ec5d3'],'Snap First, Ask Never'],
  ['Tide Serpent','潮汐海蛇',1,58,10,'serpent',['#2ec5d3','#d2f6fa','#0b4a63'],'The Current Has Teeth'],
  ['Pearl Jelly','珍珠水母',1,44,9,'jelly',['#b78cff','#f2e8ff','#ff5c8a'],'Drifts, Stings, Glows'],
  ['Glass Gull','玻璃鸥',1,47,10,'gull',['#e8f4fa','#ffffff','#ffb36b'],'It Steals the Shine'],
  ['Leviathan Matriarch','海兽主母',1,104,14,'leviathan',['#0b6a8a','#bdeef7','#ffd23c'],'BOSS · Mother of Tides'],
  ['Ash Hound','灰烬猎犬',2,60,11,'hound',['#5a4a4a','#d8c8c0','#ff7a3c'],'It Smells Your Fear'],
  ['Magma Golem','熔岩魔像',2,78,12,'golem',['#7a3a2d','#ffb36b','#ff5c3c'],'A Mountain, Angry'],
  ['Cinder Moth','灰烬蛾',2,50,12,'moth',['#c96d8a','#ffe0ea','#ffd23c'],'Drawn to Your Flame'],
  ['Obsidian Scorpion','黑曜蝎',2,64,13,'scorpion',['#2d2438','#8a7ae8','#ff5c8a'],'One Sting Is Enough'],
  ['Forgeheart Dragon','炉心巨龙',2,122,16,'dragon',['#a83a2d','#ffd9a8','#ffd23c'],'BOSS · The Living Forge'],
  ['Storm Roc','风暴大鹏',3,70,13,'roc',['#5a6dd8','#dbe4ff','#ffd23c'],'Wings Like Weather'],
  ['Thunder Ram','雷霆公羊',3,76,14,'ram',['#8a8aa8','#f0f0fa','#ffe89b'],'It Charges the Sky'],
  ['Mist Wraith','雾之幽灵',3,62,14,'wraith',['#9ad8e8','#ffffff','#b78cff'],'Cold Hands, Colder Heart'],
  ['Crystal Gargoyle','水晶石像鬼',3,84,13,'gargoyle',['#6d5aa8','#e0d6ff','#2ec5d3'],'It Was a Statue. Was.'],
  ['Tempest Sovereign','风暴君主',3,138,18,'sovereign',['#3a3f7a','#c9d2ff','#ffd23c'],'BOSS · Crown of Lightning'],
  ['Umbral Knight','暗影骑士',4,88,15,'knight',['#2d2438','#8a7ae8','#ff5c8a'],'It Swore an Eclipse Oath'],
  ['Void Weaver','虚空织者',4,80,16,'spider',['#3d1450','#c9a8ff','#ff5c8a'],'It Weaves Your Ending'],
  ['Mirror Revenant','镜中亡魂',4,84,16,'revenant',['#7a8aa8','#eaf2fa','#b78cff'],'It Wears Your Face'],
  ['Starless Choir','无星合唱团',4,92,15,'choir',['#241436','#a88ad8','#ffd23c'],'They Sing the Dark'],
  ['The Eclipse Warden','日蚀守望者',4,168,20,'warden',['#160a2d','#6d2a7a','#ffb36b'],'FINAL BOSS · Keeper of Both Skies'],
];
export const FOES = RAW_FOES.map((r, i) => ({
  id: i, name: r[0], cn: r[1], realm: r[2], hp: r[3], atk: r[4],
  shape: r[5], palette: r[6], title: r[7], boss: r[7].includes('BOSS'),
}));

// [name, cn, icon, description, hook flags]
export const RELICS = [
  ['Dawn Charm','晨光护符','sun','Start each battle with 6 Block.',{startBlock:6}],
  ['Moon Pearl','月珍珠','moon','Heal 4 after every battle.',{healAfter:4}],
  ['Harmony Bell','和谐铃','star','Eclipse Burst deals +6 damage.',{burstBonus:6}],
  ['Twin Hourglass','双生沙漏','eye','Your first flip each turn is free — and so is the second.',{freeFlips:2}],
  ['Ember Heart','余烬之心','flame','+10 Max HP.',{maxHp:10}],
  ['Tide Compass','潮汐罗盘','wave','Draw +1 card on turn 1.',{firstDraw:1}],
  ['Gilded Quill','鎏金羽笔','wing','Gain 25% more gold.',{goldBonus:0.25}],
  ['Storm Battery','风暴电池','bolt','+1 Energy on turn 1.',{firstEnergy:1}],
  ['Thorn Crown','荆棘冠','thorn','Start each battle with 1 Strength.',{startStr:1}],
  ['Void Lens','虚空透镜','eye','Foes start with 2 Weak.',{foeWeak:2}],
  ['Phoenix Feather','凤凰羽','wing','Revive once at 30% HP.',{revive:1}],
  ['Star Map','星图','star','Card rewards offer 4 choices.',{rewardChoices:4}],
  ['Iron Petal','铁花瓣','flower','Start each battle with 10 Block.',{startBlock:10}],
  ['Lunar Flask','月光瓶','moon','Heal 8 after every battle.',{healAfter:8}],
  ['Solar Core','太阳核心','sun','Eclipse Burst also heals +6.',{burstHeal:6}],
  ['Echo Stone','回声石','eye','Harmony needs one less pip to burst.',{burstNeed:-1}],
  ['Wind Boots','风之靴','wing','Draw +1 card every turn.',{drawPerTurn:1}],
  ['Dragon Scale','龙鳞','shield','+16 Max HP.',{maxHp:16}],
  ['Merchant Seal','商人印章','crown','Shop prices are 30% lower.',{shopDiscount:0.3}],
  ['Blood Ruby','血红宝石','flame','Lifesteal heals double.',{vampDouble:1}],
  ['Frost Sigil','霜冻印记','star','Foes start with 2 Vulnerable.',{foeVuln:2}],
  ['Golden Astrolabe','金星盘','crown','Gain 150 gold now.',{goldNow:150}],
  ['Eclipse Idol','日蚀神像','sun','Start each battle in Harmony +2 pips.',{startHarmony:2}],
  ['Worldtree Seed','世界树种','leaf','Heal 2 at the start of your turn.',{regen:2}],
].map((r, i) => ({ id: i, name: r[0], cn: r[1], icon: r[2], desc: r[3], flags: r[4] }));

export const ACHIEVEMENTS = [
  ['First Light','初光','Win your first battle'],
  ['Sun Dancer','日之舞者','Play 10 Sun faces'],
  ['Moon Keeper','月之守护','Play 10 Moon faces'],
  ['Perfect Harmony','完美和谐','Trigger an Eclipse Burst'],
  ['Eclipse Master','日蚀大师','Trigger 5 Eclipse Bursts in one run'],
  ['Realm Walker','领域行者','Reach realm 3'],
  ['Boss Breaker','首领破局者','Defeat a boss'],
  ['Eclipse Warden Slain','守望者陨落','Win a Campaign'],
  ['Collector','收藏家','Own 20 different cards'],
  ['Relic Hunter','遗物猎人','Hold 5 relics at once'],
  ['Untouchable','毫发无损','Win a battle at full HP'],
  ['Glass Cannon','玻璃大炮','Deal 40+ damage in one turn'],
  ['Iron Wall','铁壁','Reach 30 Block'],
  ['Endless Eight','无尽八波','Survive 8 Endless waves'],
  ['Drafted Destiny','天选牌组','Win a Draft run'],
  ['Rich Duelist','富有的决斗者','Hold 300 gold'],
  ['Flip Artist','翻转艺术家','Flip the eclipse 20 times'],
  ['Two-Faced Legend','双面传说','Win a run playing both faces every battle'],
].map((r, i) => ({ id: i, name: r[0], cn: r[1], desc: r[2] }));

export const EVENTS = [
  { name: 'The Sun Shrine', cn: '太阳神龛', text: 'A shrine of warm stone. Sunlight pools in its bowl like honey.',
    choices: [
      { label: 'Offer 40 gold — gain a random relic', act: 'shrineRelic' },
      { label: 'Bask — heal 18 HP', act: 'heal18' },
      { label: 'Leave quietly', act: 'leave' }] },
  { name: 'Moonwell', cn: '月井', text: 'The well reflects a moon that is not in the sky.',
    choices: [
      { label: 'Drink — upgrade a random card (+values)', act: 'upgrade' },
      { label: 'Toss a coin — gain 70 gold', act: 'gold70' },
      { label: 'Leave quietly', act: 'leave' }] },
  { name: 'Wandering Duelist', cn: '流浪决斗者', text: '“One card, winner takes the purse. Or just take my spare.”',
    choices: [
      { label: 'Take a rare card, lose 8 HP', act: 'rareHurt' },
      { label: 'Take 50 gold', act: 'gold50' },
      { label: 'Leave quietly', act: 'leave' }] },
  { name: 'Eclipse Market Stall', cn: '日蚀市集摊', text: 'Everything is half price, half real, half yours.',
    choices: [
      { label: 'Buy a relic for 90 gold', act: 'buyRelic' },
      { label: 'Remove a card from your deck', act: 'removeCard' },
      { label: 'Leave quietly', act: 'leave' }] },
];
