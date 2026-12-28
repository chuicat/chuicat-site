/* ==========================================================================
   ⚔️ 《勇者奶黃包傳說》 — 經典 DQ 風 2D 像素回合制 RPG（多人組隊版）
   Pure HTML5 Canvas + JS · Zero Dependencies · Original Cat Heroes & Monsters
   Playable & Recruitable Cat Heroes (Max 3 in Active Party):
     1. 勇者奶黃包（像素貓劍士）
     2. 隨貓隨影（像素貓格鬥家）
     3. 賓士法師「墨墨」（像素貓魔導師）
     4. 三花僧侶「花花」（像素貓聖職者）
   ========================================================================== */
(function () {
  'use strict';

  var SAVE_KEY = 'chuicat_dq_rpg_save_v1';
  var TILE = 16;
  var VIEW_W = 240; // 15 tiles
  var VIEW_H = 176; // 11 tiles
  var MAX_PARTY = 3;

  /* ------------------------------------------------------------------------
     DOM Elements
     ------------------------------------------------------------------------ */
  var canvas = document.getElementById('gameCanvas');
  var ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  var locTagEl = document.getElementById('locTag');
  var statGoldEl = document.getElementById('statGold');
  var saveToastEl = document.getElementById('saveToast');
  var titleBtn = document.getElementById('titleBtn');
  var soundBtn = document.getElementById('soundBtn');

  var statusBarEl = document.getElementById('statusBar');
  var statEquipEl = document.getElementById('statEquip');

  var msgBoxEl = document.getElementById('msgBox');
  var msgTextEl = document.getElementById('msgText');
  var msgCaretEl = document.getElementById('msgCaret');
  var padDeckEl = document.getElementById('padDeck');
  var cmdDeckEl = document.getElementById('cmdDeck');
  var btnA = document.getElementById('btnA');
  var btnB = document.getElementById('btnB');

  /* ------------------------------------------------------------------------
     8-Bit Web Audio API Chiptune Synthesizer (Unlocks on First Tap)
     ------------------------------------------------------------------------ */
  var audioCtx = null;
  var muted = false;

  function unlockAudio() {
    if (muted) return null;
    try {
      if (!audioCtx) {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (AC) audioCtx = new AC();
      }
      if (audioCtx && audioCtx.state === 'suspended') {
        audioCtx.resume().catch(function () {});
      }
    } catch (_) {
      return null;
    }
    return audioCtx;
  }

  function chipTone(freq, dur, type, vol, delay, endFreq) {
    var ac = unlockAudio();
    if (!ac) return;
    try {
      var t0 = Math.max(ac.currentTime, ac.currentTime + (delay || 0));
      var osc = ac.createOscillator();
      var g = ac.createGain();
      osc.type = type || 'square';
      osc.frequency.setValueAtTime(freq, t0);
      if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, t0 + dur);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(vol || 0.06, t0 + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + Math.max(0.02, dur));
      osc.connect(g);
      g.connect(ac.destination);
      osc.start(t0);
      osc.stop(t0 + Math.max(0.02, dur) + 0.02);
    } catch (_) {}
  }

  var sfx = {
    step: function () { chipTone(160, 0.025, 'triangle', 0.035, 0, 110); },
    cursor: function () { chipTone(740, 0.04, 'square', 0.04, 0); },
    confirm: function () { chipTone(660, 0.05, 'square', 0.045, 0); chipTone(990, 0.07, 'square', 0.045, 0.045); },
    cancel: function () { chipTone(360, 0.07, 'square', 0.04, 0, 220); },
    recruit: function () {
      [523, 659, 784, 1046, 1318].forEach(function (f, i) {
        chipTone(f, 0.13, 'square', 0.055, i * 0.07);
      });
    },
    encounter: function () {
      [523, 659, 587, 740, 659, 880].forEach(function (f, i) {
        chipTone(f, 0.07, 'square', 0.055, i * 0.055);
      });
    },
    slash: function () {
      chipTone(520, 0.08, 'sawtooth', 0.075, 0, 140);
      chipTone(240, 0.07, 'square', 0.055, 0.04, 90);
    },
    crit: function () {
      chipTone(880, 0.08, 'square', 0.08, 0, 1320);
      chipTone(220, 0.14, 'sawtooth', 0.09, 0.05, 80);
    },
    spell: function () {
      [440, 587, 784, 1046, 1318].forEach(function (f, i) {
        chipTone(f, 0.09, 'triangle', 0.07, i * 0.04);
      });
    },
    heal: function () {
      [523, 659, 784, 1046].forEach(function (f, i) {
        chipTone(f, 0.12, 'triangle', 0.07, i * 0.065);
      });
    },
    hurt: function () {
      chipTone(180, 0.16, 'sawtooth', 0.085, 0, 65);
    },
    flee: function () {
      [660, 520, 420, 320].forEach(function (f, i) {
        chipTone(f, 0.055, 'square', 0.045, i * 0.045);
      });
    },
    inn: function () {
      [523, 659, 784, 659, 784, 1046].forEach(function (f, i) {
        chipTone(f, 0.18, 'triangle', 0.075, i * 0.13);
      });
    },
    levelUp: function () {
      [523, 659, 784, 1046, 880, 1046, 1318].forEach(function (f, i) {
        chipTone(f, 0.16, 'square', 0.06, i * 0.085);
      });
    },
    victory: function () {
      [523, 523, 523, 659, 784, 659, 1046].forEach(function (f, i) {
        chipTone(f, 0.18, 'square', 0.065, i * 0.1);
      });
    },
    defeat: function () {
      [392, 349, 311, 261].forEach(function (f, i) {
        chipTone(f, 0.24, 'sawtooth', 0.065, i * 0.16);
      });
    }
  };

  /* ------------------------------------------------------------------------
     4 Original Cat Hero Classes (2 Starters + 2 Tavern Specialists!)
     ------------------------------------------------------------------------ */
  var HERO_ORDER = ['swordsman', 'fighter', 'mage', 'cleric'];

  var HERO_CLASSES = {
    swordsman: {
      id: 'swordsman',
      name: '勇者奶黃包',
      shortName: '⚔ 奶黃包',
      jobTitle: '像素貓劍士',
      recruitCost: 0,
      desc: '攻守平衡嘅白貓勇者，擅長劍術同回復／火焰／雷擊咒文。',
      skillLabel: '✨ 咒文',
      baseHp: 30,
      baseMp: 14,
      baseAtk: 8,
      baseDef: 5,
      critRate: 0.12,
      hpGain: 9,
      mpGain: 4,
      atkGain: 3,
      defGain: 2,
      weapons: [
        { id: 0, name: '木劍', atk: 2, price: 0 },
        { id: 1, name: '銅劍', atk: 6, price: 35 },
        { id: 2, name: '白銀長劍', atk: 12, price: 90 },
        { id: 3, name: '勇者魚骨大劍', atk: 20, price: 180 }
      ],
      skills: [
        { id: 'heal', name: '回復術', mp: 4, unlockLv: 1, type: 'heal', power: 28, fx: 'heal' },
        { id: 'fire', name: '火球術', mp: 5, unlockLv: 1, type: 'dmg', power: 20, fx: 'fire' },
        { id: 'bolt', name: '雷擊術', mp: 8, unlockLv: 4, type: 'dmg', power: 40, fx: 'bolt' }
      ]
    },
    fighter: {
      id: 'fighter',
      name: '隨貓隨影',
      shortName: '🥊 隨貓隨影',
      jobTitle: '像素貓格鬥家',
      recruitCost: 0,
      desc: '招牌粗眉黃色毛氈格鬥貓！高速高會心，擅長貓爪連擊同金光氣功波！',
      skillLabel: '🥊 武技',
      baseHp: 28,
      baseMp: 12,
      baseAtk: 10,
      baseDef: 4,
      critRate: 0.26,
      hpGain: 8,
      mpGain: 3,
      atkGain: 4,
      defGain: 2,
      weapons: [
        { id: 0, name: '布拳套', atk: 2, price: 0 },
        { id: 1, name: '鐵指虎', atk: 7, price: 35 },
        { id: 2, name: '龍爪拳套', atk: 13, price: 90 },
        { id: 3, name: '隨影神拳', atk: 22, price: 180 }
      ],
      skills: [
        { id: 'meditate', name: '調息回氣', mp: 4, unlockLv: 1, type: 'heal', power: 26, fx: 'heal' },
        { id: 'flurry', name: '貓爪連擊', mp: 5, unlockLv: 1, type: 'dmg', power: 23, fx: 'slash' },
        { id: 'ki', name: '閃光氣功波', mp: 8, unlockLv: 4, type: 'dmg', power: 44, fx: 'bolt' }
      ]
    },
    mage: {
      id: 'mage',
      name: '賓士法師墨墨',
      shortName: '🧙 墨墨',
      jobTitle: '像素貓魔導師',
      recruitCost: 25,
      desc: '高魔力賓士貓法師，專攻爆炎、冰錐同高傷雷暴魔法！',
      skillLabel: '🔮 魔法',
      baseHp: 22,
      baseMp: 22,
      baseAtk: 5,
      baseDef: 3,
      critRate: 0.08,
      hpGain: 6,
      mpGain: 7,
      atkGain: 2,
      defGain: 1,
      weapons: [
        { id: 0, name: '木魔杖', atk: 2, price: 0 },
        { id: 1, name: '水晶杖', atk: 5, price: 35 },
        { id: 2, name: '星辰法杖', atk: 10, price: 90 },
        { id: 3, name: '賢者魔導杖', atk: 16, price: 180 }
      ],
      skills: [
        { id: 'blaze', name: '爆炎術', mp: 5, unlockLv: 1, type: 'dmg', power: 24, fx: 'fire' },
        { id: 'frost', name: '冰錐術', mp: 6, unlockLv: 1, type: 'dmg', power: 28, fx: 'bolt' },
        { id: 'storm', name: '雷暴術', mp: 9, unlockLv: 3, type: 'dmg', power: 48, fx: 'bolt' }
      ]
    },
    cleric: {
      id: 'cleric',
      name: '三花僧侶花花',
      shortName: '💖 花花',
      jobTitle: '像素貓聖職者',
      recruitCost: 25,
      desc: '溫柔可靠嘅三花貓聖職者，識全體回血同全隊減傷護盾！',
      skillLabel: '💖 聖術',
      baseHp: 26,
      baseMp: 20,
      baseAtk: 6,
      baseDef: 5,
      critRate: 0.1,
      hpGain: 8,
      mpGain: 6,
      atkGain: 2,
      defGain: 2,
      weapons: [
        { id: 0, name: '聖木棍', atk: 2, price: 0 },
        { id: 1, name: '祈禱權杖', atk: 5, price: 35 },
        { id: 2, name: '白銀聖杖', atk: 10, price: 90 },
        { id: 3, name: '奇蹟聖杖', atk: 15, price: 180 }
      ],
      skills: [
        { id: 'allHeal', name: '全體回復', mp: 6, unlockLv: 1, type: 'allHeal', power: 24, fx: 'heal' },
        { id: 'shield', name: '聖光護盾', mp: 5, unlockLv: 1, type: 'shield', power: 3, fx: 'heal' },
        { id: 'holy', name: '聖光彈', mp: 4, unlockLv: 1, type: 'dmg', power: 19, fx: 'bolt' }
      ]
    }
  };

  /* ------------------------------------------------------------------------
     Original Monsters (3 Field Monsters + 1 Final Boss)
     ------------------------------------------------------------------------ */
  var MONSTERS = {
    slime: {
      id: 'slime',
      name: '果凍水滴怪',
      hp: 18,
      atk: 7,
      def: 2,
      exp: 6,
      gold: 9,
      boss: false,
      specialChance: 0,
      bg: '#163b24'
    },
    ratKnight: {
      id: 'ratKnight',
      name: '鐵盔老鼠兵',
      hp: 36,
      atk: 11,
      def: 4,
      exp: 14,
      gold: 18,
      boss: false,
      specialChance: 0.2,
      specialName: '長槍突刺',
      specialMult: 1.35,
      bg: '#1d3228'
    },
    fireBat: {
      id: 'fireBat',
      name: '炎尾暗影蝠',
      hp: 54,
      atk: 15,
      def: 5,
      exp: 24,
      gold: 30,
      boss: false,
      specialChance: 0.3,
      specialName: '炎尾火彈',
      specialMult: 1.4,
      bg: '#2c1830'
    },
    boss: {
      id: 'boss',
      name: '暗黑大鼠王「巴爾莫斯」',
      hp: 165,
      atk: 21,
      def: 7,
      exp: 120,
      gold: 250,
      boss: true,
      specialChance: 0.35,
      specialName: '暗影衝擊波',
      specialMult: 1.15,
      aoeSpecial: true,
      bg: '#2a0d16'
    }
  };

  var EXP_TABLE = [0, 0, 12, 32, 65, 115, 185, 280, 400, 560, 760];

  function expNeededFor(lv) {
    if (lv >= EXP_TABLE.length - 1) return 9999;
    return EXP_TABLE[lv + 1];
  }

  /* ------------------------------------------------------------------------
     16x16 & Monster Pixel Sprite Builder (Cached Offscreen Canvases)
     ------------------------------------------------------------------------ */
  function makeSprite(rows, palette, scale) {
    var s = scale || 1;
    var h = rows.length;
    var w = rows[0].length;
    var off = document.createElement('canvas');
    off.width = w * s;
    off.height = h * s;
    var c = off.getContext('2d');
    for (var y = 0; y < h; y++) {
      var row = rows[y];
      for (var x = 0; x < w; x++) {
        var ch = row[x];
        var col = palette[ch];
        if (col) {
          c.fillStyle = col;
          c.fillRect(x * s, y * s, s, s);
        }
      }
    }
    return off;
  }

  var PAL = {
    '.': null,
    'k': '#111318',
    'w': '#fffdf7',
    's': '#d6dce6',
    'g': '#2c9e4b',
    'G': '#1a6e32',
    'l': '#5fd16e',
    'd': '#144d24',
    'p': '#d7c39a',
    'P': '#b39a6e',
    'b': '#8b5a2b',
    'B': '#5e3a1a',
    'r': '#d92b3a',
    'R': '#8f1824',
    'y': '#ffd84d',
    'o': '#f97316',
    'c': '#38bdf8',
    'C': '#0284c7',
    'u': '#1d4ed8',
    'U': '#1e3a8a',
    'm': '#9333ea',
    'M': '#581c87',
    'n': '#f472b6',
    'a': '#64748b',
    'A': '#334155',
    'z': '#1e2433',
    'Y': '#f5c137',
    'e': '#d99a16',
    'E': '#65a30d'
  };

  var SPRITES = {};

  function buildSprites() {
    // 1. Hero 1: 勇者奶黃包（純白貓劍士 - 粉紅內耳、綠金眼、藍勇者裝＋紅披風＋寶劍）
    SPRITES.hero_swordsman_down_0 = makeSprite([
      '....kk....kk....',
      '...kwwk..kwwk...',
      '...kwnk..knwk...',
      '..kwwwwwwwwwwk..',
      '..kwEkwwwwkEwk..',
      '..kwwwwnnwwwwk.s',
      '..kwwwwwwwwwwk.s',
      '...kwwwwwwwwk.ks',
      '..krrruuuurrrkys',
      '.krrruwwwwurrk..',
      '.kr..kuuuuk.....',
      '.....kwwwwk.....',
      '.....kwwkkwk....',
      '.....kwwk.kwk...',
      '.....kkk..kkk...',
      '................'
    ], PAL);

    SPRITES.hero_swordsman_down_1 = makeSprite([
      '....kk....kk....',
      '...kwwk..kwwk...',
      '...kwnk..knwk...',
      '..kwwwwwwwwwwk..',
      '..kwEkwwwwkEwk.s',
      '..kwwwwnnwwwwk.s',
      '..kwwwwwwwwwwkks',
      '...kwwwwwwwwk.y.',
      '..krrruuuurrrkk.',
      '.krrruwwwwurrrk.',
      '.....kuuuuk.....',
      '....kwwwwwwk....',
      '....kwwkkwwk....',
      '....kkk..kkk....',
      '................',
      '................'
    ], PAL);

    SPRITES.hero_swordsman_up_0 = makeSprite([
      '....kk....kk....',
      '...kwwk..kwwk...',
      '...kwwk..kwwk...',
      '..kwwwwwwwwwwk..',
      '..kwwwwwwwwwwk..',
      '..kwwwwwwwwwwk..',
      '...kwwwwwwwwk...',
      '..krrrrrrrrrrk..',
      '.krrrrrrrrrrrrk.',
      '.krrrrrrrrrrrrk.',
      '.krrrrrrrrrrrrk.',
      '..krrkwwwwkrrk..',
      '...kk.kwwk.kwwk.',
      '......kwwk.kwk..',
      '......kkk..kkk..',
      '................'
    ], PAL);

    SPRITES.hero_swordsman_up_1 = makeSprite([
      '....kk....kk....',
      '...kwwk..kwwk...',
      '...kwwk..kwwk...',
      '..kwwwwwwwwwwk..',
      '..kwwwwwwwwwwk..',
      '..kwwwwwwwwwwk..',
      '...kwwwwwwwwk...',
      '..krrrrrrrrrrk..',
      '.krrrrrrrrrrrrk.',
      '.krrrrrrrrrrrrk.',
      '..krrrrrrrrrrk..',
      '..kwwkrrrrkwwk..',
      '..kwwk.kk..kkk..',
      '..kkk...........',
      '................',
      '................'
    ], PAL);

    SPRITES.hero_swordsman_side_0 = makeSprite([
      '.....kk..kk.....',
      '....kwwkkwwk....',
      '....kwnkkwwk....',
      '...kwwwwwwwwk...',
      '...kEwkwwwwwwk..',
      '..knwwwwwwwwwk..',
      '...kwwwwwwwwk...',
      '....krrruuuk....',
      '...krrrruuuuk.ss',
      '..krrrrruuwwkys.',
      '..krr..kuuuuk...',
      '..kw...kwwwwk...',
      '.kwwk..kwwkwk...',
      '..kk...kkk.kk...',
      '................',
      '................'
    ], PAL);

    SPRITES.hero_swordsman_side_1 = makeSprite([
      '.....kk..kk.....',
      '....kwwkkwwk....',
      '....kwnkkwwk....',
      '...kwwwwwwwwk...',
      '...kEwkwwwwwwk..',
      '..knwwwwwwwwwk..',
      '...kwwwwwwwwk...',
      '....krrruuuk.ss.',
      '...krrrruuuukys.',
      '..krrrrruuwwkk..',
      '..krr..kuuuuk...',
      '.kwwk.kwwkkwwk..',
      '..kk..kkk..kkk..',
      '................',
      '................',
      '................'
    ], PAL);

    // 2. Hero 2: 隨貓隨影（招牌鮮黃色毛氈貓格鬥家 - 黑耳背、粗直黑眉、點點眼、ω嘴、黑鬍鬚、紅格鬥帶）
    SPRITES.hero_fighter_down_0 = makeSprite([
      '...kk......kk...',
      '..kYk......kYk..',
      '..kYYkkkkkkYYk..',
      '.kYYYYYYYYYYYYk.',
      '.kYkkkYYYYkkkYk.',
      'kkYYkYYYYYYkYYkk',
      '.kYYYYkYYkYYYYk.',
      'kkYYYYYkkYYYYYkk',
      '..kYYYYYYYYYYk..',
      '..krrYYYYYYrrk..',
      '.kYYkrrYYrrkYYk.',
      '.kYYkYYYYYYkYYk.',
      '..kk.kYYYYk.kk..',
      '.....kYkkYk.....',
      '....kYYkkYYk....',
      '....kkk..kkk....'
    ], PAL);

    SPRITES.hero_fighter_down_1 = makeSprite([
      '...kk......kk...',
      '..kYk......kYk..',
      '..kYYkkkkkkYYk..',
      '.kYYYYYYYYYYYYk.',
      '.kYkkkYYYYkkkYk.',
      'kkYYkYYYYYYkYYkk',
      '.kYYYYkYYkYYYYk.',
      'kkYYYYYkkYYYYYkk',
      '..kYYYYYYYYYYk..',
      '.kYYkrrYYrrkYYk.',
      '.kYY.krrrrk.YYk.',
      '.....kYYYYk.....',
      '....kYYkkYYk....',
      '....kYk..kYk....',
      '....kkk..kkk....',
      '................'
    ], PAL);

    SPRITES.hero_fighter_up_0 = makeSprite([
      '...kk......kk...',
      '..kkk......kkk..',
      '..kkkkYYYYkkkk..',
      '.kYYYYYYYYYYYYk.',
      '.kYYYYYYYYYYYYk.',
      'kkYYYYYYYYYYYYkk',
      '.kYYYYYYYYYYYYk.',
      'kkYYYYYYYYYYYYkk',
      '..kYYYYYYYYYYk..',
      '..krrrrrrrrrrk..',
      '.kYYkYYYYYYkYYk.',
      '.kYYkYYeeYYkYYk.',
      '..kk.kYYYYk.kk..',
      '.....kYeYk......',
      '....kYYkkYYk....',
      '....kkk..kkk....'
    ], PAL);

    SPRITES.hero_fighter_up_1 = makeSprite([
      '...kk......kk...',
      '..kkk......kkk..',
      '..kkkkYYYYkkkk..',
      '.kYYYYYYYYYYYYk.',
      '.kYYYYYYYYYYYYk.',
      'kkYYYYYYYYYYYYkk',
      '.kYYYYYYYYYYYYk.',
      'kkYYYYYYYYYYYYkk',
      '..kYYYYYYYYYYk..',
      '..krrrrrrrrrrk..',
      '.kYYkYYYYYYkYYk.',
      '.....kYYYYk.....',
      '....kYYeeYYk....',
      '....kYk..kYk....',
      '....kkk..kkk....',
      '................'
    ], PAL);

    SPRITES.hero_fighter_side_0 = makeSprite([
      '....kk...kk.....',
      '...kYkk.kYkk....',
      '...kYYkkkYYk....',
      '..kYYYYYYYYYk...',
      '..kkkYYYYYYYYk..',
      '.kkYkYYYYYYYYk..',
      '..kYYYYYYYYYYk..',
      '.kkYYYYYYYYYk...',
      '...kYYYYYYYYk...',
      '...krrYYYYrk....',
      '..kYYkYYYYk.kk..',
      '..kYYkYYYYkkYYk.',
      '...kk.kYYk..kk..',
      '......kYYk......',
      '.....kYkkYk.....',
      '.....kk..kk.....'
    ], PAL);

    SPRITES.hero_fighter_side_1 = makeSprite([
      '....kk...kk.....',
      '...kYkk.kYkk....',
      '...kYYkkkYYk....',
      '..kYYYYYYYYYk...',
      '..kkkYYYYYYYYk..',
      '.kkYkYYYYYYYYk..',
      '..kYYYYYYYYYYk..',
      '.kkYYYYYYYYYk...',
      '...kYYYYYYYYk...',
      '..kYYkrrYYrk....',
      '..kYY.kYYYk.kk..',
      '......kYYYkkYYk.',
      '.....kYkkYk.kk..',
      '....kYk..kYk....',
      '....kk....kk....',
      '................'
    ], PAL);

    // 3. Hero 3: 賓士法師墨墨（黑白賓士貓 + 紫法師帽 + 魔杖）
    SPRITES.hero_mage_down_0 = makeSprite([
      '......kkkk......',
      '.....kmmmmk.....',
      '....kmmymmmk....',
      '..kkmmmmmmmmkk..',
      '..kzzzzzzzzzzk.c',
      '..kzyzzzzzzyzk.b',
      '..kzzzwwwwzzzk.b',
      '...kzzwwwwzzk.kb',
      '..kmmmwwwwmmmkb.',
      '.kmmmmmmmmmmmmk.',
      '.km.kmmmmmmk.mk.',
      '....kmmymmmk....',
      '....kmmmmmmk....',
      '....kwwkkwwk....',
      '....kkk..kkk....',
      '................'
    ], PAL);

    SPRITES.hero_mage_down_1 = makeSprite([
      '......kkkk......',
      '.....kmmmmk.....',
      '....kmmymmmk....',
      '..kkmmmmmmmmkk.c',
      '..kzzzzzzzzzzk.b',
      '..kzyzzzzzzyzk.b',
      '..kzzzwwwwzzzkb.',
      '...kzzwwwwzzk.b.',
      '..kmmmwwwwmmmk..',
      '.kmmmmmmmmmmmmk.',
      '....kmmmmmmk....',
      '....kmmymmmk....',
      '...kwwk..kwwk...',
      '...kkk....kkk...',
      '................',
      '................'
    ], PAL);

    SPRITES.hero_mage_up_0 = makeSprite([
      '......kkkk......',
      '.....kmmmmk.....',
      '....kmmmmmmk....',
      '..kkmmmmmmmmkk..',
      '..kzzzzzzzzzzk..',
      '..kzzzzzzzzzzk..',
      '...kzzzzzzzzk...',
      '..kmmmmmmmmmmk..',
      '.kmmmmmmmmmmmmk.',
      '.kmmmmmmmmmmmmk.',
      '..kmmmmmmmmmmk..',
      '...kmmkzzkmmk...',
      '....kk.kwwk.....',
      '.......kwwk.....',
      '.......kkk......',
      '................'
    ], PAL);

    SPRITES.hero_mage_up_1 = SPRITES.hero_mage_up_0;
    SPRITES.hero_mage_side_0 = SPRITES.hero_mage_down_0;
    SPRITES.hero_mage_side_1 = SPRITES.hero_mage_down_1;

    // 4. Hero 4: 三花僧侶花花（三花貓 + 金光環 + 白金聖職袍）
    SPRITES.hero_cleric_down_0 = makeSprite([
      '....kyyyyyyk....',
      '...kk......kk...',
      '..kookk..kkzzk..',
      '..koowwwwwzzzk..',
      '..kwwkwwwwkwwk.y',
      '..kwwwnwwnwwwk.b',
      '...kwwwwwwwwk.kb',
      '..kwwyyyyyywwkb.',
      '.kwwyywwwwyywwk.',
      '.kw.kwwwwwwk.wk.',
      '....kwwyywwk....',
      '....kwwwwwwk....',
      '....kookkzzk....',
      '....kkk..kkk....',
      '................',
      '................'
    ], PAL);

    SPRITES.hero_cleric_down_1 = makeSprite([
      '....kyyyyyyk....',
      '...kk......kk...',
      '..kookk..kkzzk..',
      '..koowwwwwzzzk.y',
      '..kwwkwwwwkwwk.b',
      '..kwwwnwwnwwwkb.',
      '...kwwwwwwwwk.b.',
      '..kwwyyyyyywwk..',
      '.kwwyywwwwyywwk.',
      '....kwwwwwwk....',
      '....kwwyywwk....',
      '...kook..kzzk...',
      '...kkk....kkk...',
      '................',
      '................',
      '................'
    ], PAL);

    SPRITES.hero_cleric_up_0 = makeSprite([
      '....kyyyyyyk....',
      '...kk......kk...',
      '..kookk..kkzzk..',
      '..koowwwwwzzzk..',
      '..koowwwwwzzzk..',
      '...kwwwwwwwwk...',
      '..kwwyyyyyywwk..',
      '.kwwwwwwwwwwwwk.',
      '.kwwwwwwwwwwwwk.',
      '..kwwwwyywwwwk..',
      '...kwwwwwwwwk...',
      '....kookkzzk....',
      '....kkk..kkk....',
      '................',
      '................',
      '................'
    ], PAL);

    SPRITES.hero_cleric_up_1 = SPRITES.hero_cleric_up_0;
    SPRITES.hero_cleric_side_0 = SPRITES.hero_cleric_down_0;
    SPRITES.hero_cleric_side_1 = SPRITES.hero_cleric_down_1;

    // Convenience front aliases
    ['swordsman', 'fighter', 'mage', 'cleric'].forEach(function (cid) {
      SPRITES['hero_' + cid + '_0'] = SPRITES['hero_' + cid + '_down_0'];
      SPRITES['hero_' + cid + '_1'] = SPRITES['hero_' + cid + '_down_1'];
    });

    // NPCs (Innkeeper, Blacksmith, Priest, Village Elder, Tavern Keeper 啤啤)
    SPRITES.npc_inn = makeSprite([
      '....kk....kk....',
      '...kwwk..kwwk...',
      '...knnk..knnk...',
      '..kwwwwwwwwwwk..',
      '..kwkwwwwwwkwk..',
      '..kwwnwwwwnwwk..',
      '...kwwwwwwwwk...',
      '..knnnnnnnnnnk..',
      '.knnnwwwwwwnnnk.',
      '.kn.knnnnnnk.nk.',
      '....knnnnnnk....',
      '....knnnnnnk....',
      '....kwwkkwwk....',
      '....kkk..kkk....',
      '................',
      '................'
    ], PAL);

    SPRITES.npc_shop = makeSprite([
      '....kk....kk....',
      '...kaak..kaak...',
      '...kank..knak...',
      '..kaaaaaaaaaak..',
      '..kakaaaaaakak..',
      '..kaanaaaanaak..',
      '...kaaaaaaaak...',
      '..kbbbbbbbbbbk..',
      '.kbbbaaaaaabbbk.',
      '.kb.kbbbbbbk.bk.',
      '....kbbbybbk....',
      '....kbbbbbbk....',
      '....kAAkkAAk....',
      '....kkk..kkk....',
      '................',
      '................'
    ], PAL);

    SPRITES.npc_priest = makeSprite([
      '......kyyk......',
      '....kkkyykkk....',
      '...kwwk..kwwk...',
      '..kwwwwwwwwwwk..',
      '..kwkwwwwwwkwk..',
      '..kwwnwwwwnwwk..',
      '...kwwwwwwwwk...',
      '..kuuuyyyuuuuk..',
      '.kuuukuyukkuuuk.',
      '.ku.kuuyuuuk.uk.',
      '....kuuuuuuk....',
      '....kuuuuuuk....',
      '....kwwkkwwk....',
      '....kkk..kkk....',
      '................',
      '................'
    ], PAL);

    SPRITES.npc_elder = makeSprite([
      '....kk....kk....',
      '...kssk..kssk...',
      '...ksnk..knsk...',
      '..kssssssssssk..',
      '..kskssssssksk..',
      '..ksswwsswwssk..',
      '...kwwwwwwwwk...',
      '..kggggggggggk..',
      '.kgggyyyyyygggk.',
      '.kg.kggggggk.gk.',
      '....kggggggk....',
      '....kggggggk....',
      '....kbbkkbbk....',
      '....kkk..kkk....',
      '................',
      '................'
    ], PAL);

    SPRITES.npc_guild = makeSprite([
      '....kk....kk....',
      '...kook..kook...',
      '...koyk..kyok...',
      '..koooooooooook.',
      '..kokooooookok..',
      '..koowwwwwwoook.',
      '...koorrrroook..',
      '..kggyyyyyyggk..',
      '.kgggywwwwygggk.',
      '.kg.kggggggk.gk.',
      '....kggyyggk....',
      '....kggggggk....',
      '....kookkook....',
      '....kkk..kkk....',
      '................',
      '................'
    ], PAL);

    // Map Boss Sprite
    SPRITES.npc_boss = makeSprite([
      '..ky..kyyk..ky..',
      '..kyyyyyyyyyyk..',
      '.kAAkAAkkAAkAAk.',
      '.kAAAAAAAAAAAAk.',
      '..kArAAkkAArAk..',
      '..kAAAAwwAAAAk..',
      '...kAAkwwkAAk...',
      '.kRRkkkkkkkkRRk.',
      'kRRRkmymymykRRRk',
      'kRR.kmmmmmmk.RRk',
      'kR..kmmmmmmk..Rk',
      '....kmmkkmmk....',
      '....kAAkkAAk....',
      '....kkk..kkk....',
      '................',
      '................'
    ], PAL);

    // Battle First-Person Pixel Monsters
    SPRITES.mon_slime = makeSprite([
      '.......kk.......',
      '......kcck......',
      '.....kcccck.....',
      '....kccwwcck....',
      '...kccwccccck...',
      '..kccccccccCCk..',
      '.kccccccccCCCck.',
      '.kcckwwcckwwCCk.',
      '.kcckckcckckCCk.',
      '.kccccccccccCCk.',
      '.kccckrrrrkCCCk.',
      '.kcccckkkkCCCCk.',
      '..kccCCCCCCCCk..',
      '...kCCCCCCCCk...',
      '....kkkkkkkk....',
      '................'
    ], PAL, 4);

    SPRITES.mon_ratKnight = makeSprite([
      '..kk........kk..',
      '.kssk..kk..kssk.',
      '.ksnkkaaaakknsk.',
      '..kkkaaaaaakkk..',
      '...kaaawwaaaak..',
      '..kAAkaAAakAAk..',
      '..kAAarAArAAAk.s',
      '...kAAAnnnAAAk.s',
      '..kAAAAkkAAAAk.s',
      '.krrrAAAAAArrkys',
      'krrkAAAAAAAAkks.',
      'krrkAAyAAyAAk...',
      '.kk.kAAAAAAk....',
      '....kAAkkAAk....',
      '...kAAk..kAAk...',
      '...kkk....kkk...'
    ], PAL, 4);

    SPRITES.mon_fireBat = makeSprite([
      '....k......k....',
      '...kmk....kmk...',
      'k..kmmkkkkmmk..k',
      'kk.kmmmmmmmmk.kk',
      'kmkkmmrmmrmmkkkm',
      'kmmkmmwmmwmmkmmk',
      'kmmmkmmmmmmkmmmk',
      '.kmmkmwkkwmkmk..',
      '..kk.kmmmmk.k...',
      '.....kMMMMk..ko.',
      '....kMMkkMMkkyo.',
      '...kMMk..kMkyok.',
      '...kkk....krok..',
      '...........kk...',
      '................',
      '................'
    ], PAL, 4);

    SPRITES.mon_boss = makeSprite([
      '..ky..kyyk..ky..',
      '.kkyyyyyyyyyykk.',
      'kAAkAAkAAkAAkAAk',
      'kAAAkAAAAAAkAAAk',
      '.kAAArAAAAArAAk.',
      '.kAAArwAAwrAAAk.',
      '..kAAAAkkAAAAk..',
      '..kAAwkkkkwAAk..',
      '.kRRkkkkkkkkRRk.',
      'kRRRkmyyymykRRRk',
      'kRRkmmmyymmmkRRk',
      'kRRkmmmmmmmmkRRk',
      'kR.kmmkmmkmmk.Rk',
      '...kAAk..kAAk...',
      '..kAAk....kAAk..',
      '..kkk......kkk..'
    ], PAL, 5);
  }

  /* ------------------------------------------------------------------------
     3 Seamless Maps: Village (喵喵村 with Inn/Church/Shop/Tavern), Field, Castle
     L = Tavern Sign
     ------------------------------------------------------------------------ */
  var MAPS = {
    village: {
      id: 'village',
      name: '🏘 喵喵村',
      encounterRate: 0,
      rows: [
        'TTTTTTPPPTTTTTT',
        'T.RRR.PPP.RRR.T',
        'T.HIH.PPP.HCH.T',
        'T..P..PPP..P..T',
        'T..PPPPPPPPP..T',
        'T.fP..PPP..Pf.T',
        'T.RRR.PPP.RRR.T',
        'T.HWH.PPP.HLH.T',
        'T..P..PPP..P..T',
        'T..PPPPPPPPP..T',
        'TTTTTTTTTTTTTTT'
      ],
      npcs: [
        { id: 'inn', x: 3, y: 3, sprite: 'npc_inn', name: '宿屋老闆娘' },
        { id: 'priest', x: 11, y: 3, sprite: 'npc_priest', name: '存檔神父' },
        { id: 'shop', x: 3, y: 8, sprite: 'npc_shop', name: '武器店鐵匠' },
        { id: 'guild', x: 11, y: 8, sprite: 'npc_guild', name: '酒場看板娘「啤啤」' },
        { id: 'elder', x: 9, y: 5, sprite: 'npc_elder', name: '喵喵村長' }
      ],
      warps: [
        { x: 6, y: 0, to: 'field', tx: 6, ty: 13 },
        { x: 7, y: 0, to: 'field', tx: 7, ty: 13 },
        { x: 8, y: 0, to: 'field', tx: 8, ty: 13 }
      ]
    },
    field: {
      id: 'field',
      name: '🌿 翡翠原野',
      encounterRate: 0.24,
      rows: [
        '#####DDDDD#####',
        'TGGGG.PPP.GGGGT',
        'TGGGG.PPP.GGGGT',
        'TGGf..PPP..fGGT',
        'TGGGG.PPP.GGGGT',
        'T..PP.PPP.PP..T',
        '~~~~~~BBB~~~~~~',
        '~~~~~~BBB~~~~~~',
        'T..f..PPP..f..T',
        'TGGGG.PPP.GGGGT',
        'TGGGG.PPP.GGGGT',
        'TGGGG.PPP.GGGGT',
        'T..f..PPP..f..T',
        'T.....PPP.....T',
        'TTTTTTPPPTTTTTT'
      ],
      npcs: [],
      warps: [
        { x: 6, y: 14, to: 'village', tx: 6, ty: 1 },
        { x: 7, y: 14, to: 'village', tx: 7, ty: 1 },
        { x: 8, y: 14, to: 'village', tx: 8, ty: 1 },
        { x: 5, y: 0, to: 'castle', tx: 7, ty: 9 },
        { x: 6, y: 0, to: 'castle', tx: 6, ty: 9 },
        { x: 7, y: 0, to: 'castle', tx: 7, ty: 9 },
        { x: 8, y: 0, to: 'castle', tx: 8, ty: 9 },
        { x: 9, y: 0, to: 'castle', tx: 7, ty: 9 }
      ]
    },
    castle: {
      id: 'castle',
      name: '🏰 魔王城',
      encounterRate: 0,
      rows: [
        '###############',
        '#**#..KKK..#**#',
        '#..#..KKK..#..#',
        '#.....KKK.....#',
        '#.*...KKK...*.#',
        '#.....KKK.....#',
        '#.*...KKK...*.#',
        '#.....KKK.....#',
        '#.*...KKK...*.#',
        '#.....KKK.....#',
        '######KKK######'
      ],
      npcs: [
        { id: 'boss', x: 7, y: 2, sprite: 'npc_boss', name: '暗黑大鼠王「巴爾莫斯」' }
      ],
      warps: [
        { x: 6, y: 10, to: 'field', tx: 6, ty: 1 },
        { x: 7, y: 10, to: 'field', tx: 7, ty: 1 },
        { x: 8, y: 10, to: 'field', tx: 8, ty: 1 }
      ]
    }
  };

  var SOLID_TILES = { T: 1, R: 1, H: 1, I: 1, W: 1, C: 1, L: 1, '~': 1, '#': 1, '*': 1 };

  /* ------------------------------------------------------------------------
     Party & World State
     ------------------------------------------------------------------------ */
  var screenMode = 'title'; // 'title' | 'explore' | 'dialog' | 'battle' | 'ending'
  var animTick = 0;
  var flashTimer = 0;
  var flashColor = '#ffffff';
  var shakeTimer = 0;
  var spellFx = null;

  var party = [createHeroUnit('swordsman', 1)];
  var roster = {}; // benched hero units keyed by classId (preserves LV/EXP/weapon!)
  var hired = { swordsman: true, fighter: true }; // starter cats are always free to recruit!
  var bag = { gold: 30, herbs: 2, mpPotions: 1, bossDefeated: false };

  var mapId = 'village';
  var px = 7;
  var py = 6;
  var dir = 'down';
  var trail = []; // caterpillar follower positions [{ x, y, dir }]
  var walkFrame = 0;
  var moveCooldown = 0;
  var stepCounter = 0;
  var heldDir = null;

  var battle = null; // { mon, hp, maxHp, hitFlash, busy, actorIdx, shieldTurns }

  // Message Typewriter
  var msgFull = '';
  var msgShown = 0;
  var msgDoneCb = null;

  function createHeroUnit(classId, startLv) {
    var cls = HERO_CLASSES[classId] || HERO_CLASSES.swordsman;
    var lv = Math.max(1, startLv || 1);
    var extra = lv - 1;
    var maxHp = cls.baseHp + extra * cls.hpGain;
    var maxMp = cls.baseMp + extra * cls.mpGain;
    return {
      classId: cls.id,
      lv: lv,
      exp: EXP_TABLE[lv] || 0,
      hp: maxHp,
      maxHp: maxHp,
      mp: maxMp,
      maxMp: maxMp,
      baseAtk: cls.baseAtk + extra * cls.atkGain,
      baseDef: cls.baseDef + extra * cls.defGain,
      weaponId: 0
    };
  }

  function unitCls(u) {
    return HERO_CLASSES[u.classId] || HERO_CLASSES.swordsman;
  }

  function unitWeapon(u) {
    var ws = unitCls(u).weapons;
    return ws[u.weaponId] || ws[0];
  }

  function unitTotalAtk(u) {
    return u.baseAtk + unitWeapon(u).atk;
  }

  function leader() {
    return party[0];
  }

  function isInParty(classId) {
    for (var i = 0; i < party.length; i++) {
      if (party[i].classId === classId) return true;
    }
    return false;
  }

  function livingMembers() {
    return party.filter(function (u) { return u.hp > 0; });
  }

  /* ------------------------------------------------------------------------
     Save & Load (localStorage Manual + Auto Save, Backwards-Compatible v1 -> v2)
     ------------------------------------------------------------------------ */
  var saveToastTimer = null;

  function hasSaveData() {
    try { return !!localStorage.getItem(SAVE_KEY); } catch (_) { return false; }
  }

  function saveGame(showToast) {
    try {
      var data = {
        v: 2,
        party: party,
        roster: roster,
        hired: hired,
        bag: bag,
        mapId: mapId,
        px: px,
        py: py,
        dir: dir
      };
      localStorage.setItem(SAVE_KEY, JSON.stringify(data));
      if (showToast) {
        saveToastEl.classList.add('is-show');
        if (saveToastTimer) clearTimeout(saveToastTimer);
        saveToastTimer = setTimeout(function () {
          saveToastEl.classList.remove('is-show');
        }, 1600);
      }
      return true;
    } catch (_) {
      return false;
    }
  }

  function loadGame() {
    try {
      var raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return false;
      var data = JSON.parse(raw);
      if (!data) return false;

      if (data.v === 2 && Array.isArray(data.party) && data.party.length > 0) {
        party = data.party.filter(function (u) { return u && HERO_CLASSES[u.classId]; });
        if (!party.length) return false;
        roster = (data.roster && typeof data.roster === 'object') ? data.roster : {};
        hired = (data.hired && typeof data.hired === 'object') ? data.hired : { swordsman: true, fighter: true };
        hired.swordsman = true;
        hired.fighter = true;
        bag = (data.bag && typeof data.bag === 'object') ? data.bag : { gold: 30, herbs: 2, mpPotions: 1, bossDefeated: false };
      } else if (data.v === 1 && data.player && HERO_CLASSES[data.player.classId]) {
        // Seamless upgrade from v1 single-hero save!
        var p = data.player;
        party = [{
          classId: p.classId,
          lv: p.lv || 1,
          exp: p.exp || 0,
          hp: p.hp || 28,
          maxHp: p.maxHp || 28,
          mp: p.mp || 12,
          maxMp: p.maxMp || 12,
          baseAtk: p.baseAtk || 8,
          baseDef: p.baseDef || 5,
          weaponId: p.weaponId || 0
        }];
        roster = {};
        hired = { swordsman: true, fighter: true };
        bag = {
          gold: typeof p.gold === 'number' ? p.gold : 30,
          herbs: typeof p.herbs === 'number' ? p.herbs : 2,
          mpPotions: typeof p.mpPotions === 'number' ? p.mpPotions : 1,
          bossDefeated: !!p.bossDefeated
        };
      } else {
        return false;
      }

      mapId = MAPS[data.mapId] ? data.mapId : 'village';
      px = typeof data.px === 'number' ? data.px : 7;
      py = typeof data.py === 'number' ? data.py : 6;
      dir = data.dir || 'down';
      resetTrail();
      return true;
    } catch (_) {
      return false;
    }
  }

  function resetTrail() {
    trail = [
      { x: px, y: py, dir: dir },
      { x: px, y: py, dir: dir }
    ];
  }

  /* ------------------------------------------------------------------------
     HUD, Multi-Hero Status Strip, Message Box & Command Deck
     ------------------------------------------------------------------------ */
  function syncHud() {
    if (screenMode === 'title') {
      locTagEl.textContent = '⚔ 勇者奶黃包傳說';
    } else if (screenMode === 'battle' && battle) {
      locTagEl.textContent = battle.mon.boss ? '👑 最終決戰' : '⚔ 遇敵戰鬥中';
    } else if (screenMode === 'ending') {
      locTagEl.textContent = '🏆 凱旋通關！';
    } else {
      locTagEl.textContent = MAPS[mapId].name + (bag.bossDefeated ? ' ★' : '');
    }

    statGoldEl.textContent = String(bag.gold);
    statEquipEl.textContent = unitWeapon(leader()).name + (party.length > 1 ? (' · ' + party.length + '貓隊') : '');

    // Render 1..3 classic DQ Party Status Cards
    statusBarEl.innerHTML = '';
    for (var i = 0; i < party.length; i++) {
      var u = party[i];
      var cls = unitCls(u);
      var isActive = (screenMode === 'battle' && battle && !battle.busy && battle.actorIdx === i);
      var isKo = u.hp <= 0;
      var isLow = !isKo && u.hp <= Math.ceil(u.maxHp * 0.3);

      var slot = document.createElement('div');
      slot.className = 'party-slot' + (isActive ? ' is-active' : '') + (isKo ? ' is-ko' : '');
      slot.innerHTML =
        '<div class="ps-top">' +
          '<span class="ps-name">' + cls.shortName + '</span>' +
          '<span class="ps-lv">LV' + u.lv + '</span>' +
        '</div>' +
        '<div class="ps-bars">' +
          '<span class="ps-hp' + (isLow || isKo ? ' is-low' : '') + '">HP ' + u.hp + '/' + u.maxHp + '</span>' +
          '<span class="ps-mp">MP ' + u.mp + '</span>' +
        '</div>';
      statusBarEl.appendChild(slot);
    }
  }

  function setMsg(text, onDone) {
    msgFull = text;
    msgShown = 0;
    msgDoneCb = onDone || null;
    msgTextEl.textContent = '';
    msgCaretEl.hidden = true;
  }

  function finishMsgInstant() {
    if (msgShown < msgFull.length) {
      msgShown = msgFull.length;
      msgTextEl.textContent = msgFull;
      msgCaretEl.hidden = !msgDoneCb;
      return true;
    }
    if (msgDoneCb) {
      var cb = msgDoneCb;
      msgDoneCb = null;
      msgCaretEl.hidden = true;
      sfx.cursor();
      cb();
      return true;
    }
    return false;
  }

  function showPadMode() {
    padDeckEl.hidden = false;
    cmdDeckEl.hidden = true;
    cmdDeckEl.innerHTML = '';
    syncHud();
  }

  function showCommands(buttons, singleCol) {
    padDeckEl.hidden = true;
    cmdDeckEl.hidden = false;
    cmdDeckEl.classList.toggle('is-single-col', !!singleCol);
    cmdDeckEl.innerHTML = '';
    buttons.forEach(function (b) {
      var el = document.createElement('button');
      el.type = 'button';
      el.className = 'cmd-btn' + (b.accent ? ' cmd-btn--accent' : '') + (b.full ? ' cmd-btn--full' : '');
      el.disabled = !!b.disabled;
      el.innerHTML = '<span>' + b.label + '</span>' + (b.sub ? '<span class="cmd-sub">' + b.sub + '</span>' : '');
      el.addEventListener('click', function () {
        unlockAudio();
        if (b.disabled) return;
        sfx.confirm();
        b.fn();
      });
      cmdDeckEl.appendChild(el);
    });
    syncHud();
  }

  /* ------------------------------------------------------------------------
     Title Screen & Starter Hero Selection
     ------------------------------------------------------------------------ */
  function openTitleScreen() {
    screenMode = 'title';
    battle = null;
    heldDir = null;
    var hasSave = hasSaveData();
    setMsg('歡迎來到《勇者奶黃包傳說》！\n開局先揀隊長，之後仲可以去主城「🍺 酒場」申請其他貓咪夥伴一齊戰鬥！');
    var btns = [];
    if (hasSave) {
      btns.push({
        label: '▶ 繼續上次冒險',
        sub: '讀取存檔',
        accent: true,
        full: true,
        fn: function () {
          if (loadGame()) {
            enterExplore('歡迎返嚟！' + unitCls(leader()).name + (party.length > 1 ? ' 小隊' : '') + ' 繼續踏上征途！');
          } else {
            openHeroSelect();
          }
        }
      });
    }
    btns.push({
      label: '✨ 開始新冒險（選擇隊長）',
      sub: '可再招夥伴',
      accent: !hasSave,
      full: true,
      fn: openHeroSelect
    });
    showCommands(btns, true);
  }

  function openHeroSelect() {
    screenMode = 'title';
    setMsg('請揀你嘅初始隊長（另一位同其他法師／僧侶都可以去主城酒場招募入隊！）：');
    showCommands([
      {
        label: '⚔ 勇者奶黃包',
        sub: '像素貓劍士',
        accent: true,
        full: true,
        fn: function () { startNewAdventure('swordsman'); }
      },
      {
        label: '🥊 隨貓隨影',
        sub: '像素貓格鬥家',
        accent: true,
        full: true,
        fn: function () { startNewAdventure('fighter'); }
      },
      {
        label: '← 返回標題',
        full: true,
        fn: openTitleScreen
      }
    ], true);
  }

  function startNewAdventure(classId) {
    party = [createHeroUnit(classId, 1)];
    roster = {};
    hired = { swordsman: true, fighter: true };
    bag = { gold: 30, herbs: 2, mpPotions: 1, bossDefeated: false };
    mapId = 'village';
    px = 7;
    py = 6;
    dir = 'down';
    resetTrail();
    stepCounter = 0;
    saveGame(true);
    enterExplore(
      unitCls(leader()).name + ' 誕生！\n去右下角【🍺 酒場】即可申請其他貓咪夥伴加入戰鬥！'
    );
  }

  function enterExplore(message) {
    screenMode = 'explore';
    battle = null;
    heldDir = null;
    showPadMode();
    if (message) setMsg(message);
  }

  /* ------------------------------------------------------------------------
     Exploration, Map Warps, NPCs (Inn / Shop / Church / Tavern Guild / Boss)
     ------------------------------------------------------------------------ */
  function getNpcAt(x, y) {
    var list = MAPS[mapId].npcs;
    for (var i = 0; i < list.length; i++) {
      if (list[i].x === x && list[i].y === y) return list[i];
    }
    return null;
  }

  function tryMove(d) {
    if (screenMode !== 'explore') return;
    dir = d;
    var dx = d === 'left' ? -1 : (d === 'right' ? 1 : 0);
    var dy = d === 'up' ? -1 : (d === 'down' ? 1 : 0);
    var nx = px + dx;
    var ny = py + dy;
    var map = MAPS[mapId];

    if (ny < 0 || ny >= map.rows.length || nx < 0 || nx >= map.rows[0].length) return;

    var npc = getNpcAt(nx, ny);
    if (npc) {
      interactNpc(npc);
      return;
    }

    var ch = map.rows[ny][nx];
    if (SOLID_TILES[ch]) return;

    // Update caterpillar trail for companions!
    trail.unshift({ x: px, y: py, dir: dir });
    if (trail.length > 3) trail.length = 3;

    px = nx;
    py = ny;
    walkFrame = 1 - walkFrame;
    stepCounter++;
    sfx.step();

    // Check map warp
    for (var w = 0; w < map.warps.length; w++) {
      var wp = map.warps[w];
      if (wp.x === px && wp.y === py) {
        mapId = wp.to;
        px = wp.tx;
        py = wp.ty;
        resetTrail();
        stepCounter = 0;
        flashScreen('#ffffff', 0.2);
        saveGame(false);
        enterExplore('到達【' + MAPS[mapId].name + '】！');
        return;
      }
    }

    // Random encounter in tall grass ('G')
    if (ch === 'G' && map.encounterRate > 0 && stepCounter >= 2) {
      if (Math.random() < map.encounterRate) {
        stepCounter = 0;
        var monId = 'slime';
        if (py <= 5) {
          monId = Math.random() < 0.55 ? 'fireBat' : 'ratKnight';
        } else {
          monId = Math.random() < 0.65 ? 'slime' : 'ratKnight';
        }
        startBattle(monId);
      }
    }
  }

  function interactFront() {
    if (screenMode === 'dialog' || screenMode === 'battle') {
      finishMsgInstant();
      return;
    }
    if (screenMode !== 'explore') return;
    var dx = dir === 'left' ? -1 : (dir === 'right' ? 1 : 0);
    var dy = dir === 'up' ? -1 : (dir === 'down' ? 1 : 0);
    var npc = getNpcAt(px + dx, py + dy);
    if (npc) {
      interactNpc(npc);
      return;
    }
    var adj = [[0, -1], [0, 1], [-1, 0], [1, 0]];
    for (var i = 0; i < adj.length; i++) {
      var near = getNpcAt(px + adj[i][0], py + adj[i][1]);
      if (near) {
        interactNpc(near);
        return;
      }
    }
    sfx.cursor();
    setMsg('四周好平靜…（去右下【🍺 酒場】可招夥伴、左上【宿屋】回血、右上【教會】存檔！）');
  }

  function interactNpc(npc) {
    heldDir = null;
    screenMode = 'dialog';
    sfx.confirm();

    if (npc.id === 'guild') {
      openGuildMenu();
    } else if (npc.id === 'inn') {
      setMsg('🏨 宿屋老闆娘：「歡迎光臨！全隊住一晚只需 10G，幫全部隊員復活兼回滿血魔呀！」');
      showCommands([
        {
          label: '🛏 全隊住一晚（復活＋回滿）',
          sub: '10G',
          accent: true,
          disabled: bag.gold < 10,
          fn: function () {
            bag.gold -= 10;
            party.forEach(function (u) {
              u.hp = u.maxHp;
              u.mp = u.maxMp;
            });
            flashScreen('#000000', 0.45);
            sfx.inn();
            saveGame(true);
            enterExplore('🎵 全隊瞓咗個靚覺！所有貓咪 HP 同 MP 全部回滿喇！');
          }
        },
        { label: '離開宿屋', fn: function () { enterExplore('老闆娘：「路上小心呀喵！」'); } }
      ], true);
    } else if (npc.id === 'shop') {
      openShopMenu();
    } else if (npc.id === 'priest') {
      var need = Math.max(0, expNeededFor(leader().lv) - leader().exp);
      setMsg('⛪ 存檔神父：「願星光保佑你哋小隊（' + party.length + '/3人）。隊長仲差 ' + need + ' EXP 升級，要存檔嗎？」');
      showCommands([
        {
          label: '💾 記錄冒險日誌（手動存檔）',
          sub: 'localStorage',
          accent: true,
          fn: function () {
            saveGame(true);
            sfx.heal();
            enterExplore('⛪ 神父：「已妥善記錄全隊冒險進度！隨時返嚟都可以繼續！」');
          }
        },
        { label: '離開教會', fn: function () { enterExplore('⛪ 神父：「願勇氣常伴你哋左右。」'); } }
      ], true);
    } else if (npc.id === 'elder') {
      setMsg('👴 喵喵村長：「先去右下角【🍺 酒場】申請夥伴入隊（最多 3 隻貓並肩作戰！），再向北行入【翡翠原野】練功挑戰【魔王城】！」');
      showCommands([
        { label: '明白，出發！', accent: true, fn: function () { enterExplore('提示：右下角【🍺 酒場】可以免費招另一位貓主角入隊！'); } }
      ], true);
    } else if (npc.id === 'boss') {
      setMsg('👑 暗黑大鼠王「巴爾莫斯」：「哼！帶埋 ' + party.length + ' 隻貓嚟挑戰魔王城？準備好最終決戰未？！」');
      showCommands([
        {
          label: '⚔ 全隊挑戰最終魔王！',
          sub: '無法逃走',
          accent: true,
          fn: function () { startBattle('boss'); }
        },
        { label: '先返主城招夥伴整裝', fn: function () { enterExplore('大鼠王：「哈哈，招夠人手再嚟啦！」'); } }
      ], true);
    }
  }

  /* ------------------------------------------------------------------------
     🍺 Main Town Tavern / Party Recruitment System (申請其他角色加入戰鬥!)
     ------------------------------------------------------------------------ */
  function openGuildMenu(notice) {
    setMsg(
      notice ||
      ('🍺 酒場看板娘「啤啤」：「歡迎來到冒險者酒場！目前隊伍 ' + party.length + '/' + MAX_PARTY + ' 隻貓，想申請邊位夥伴加入戰鬥？」')
    );

    var btns = [];
    var leaderId = leader().classId;

    HERO_ORDER.forEach(function (cid) {
      if (cid === leaderId) return; // Leader is always in slot 0
      var cls = HERO_CLASSES[cid];
      var inTeam = isInParty(cid);
      var alreadyHired = !!hired[cid];
      var cost = alreadyHired ? 0 : cls.recruitCost;

      if (inTeam) {
        btns.push({
          label: '✅ ' + cls.shortName + '（已出戰・撳休息）',
          sub: cls.jobTitle,
          fn: function () {
            // Remove from active party and save stats into roster!
            for (var i = 1; i < party.length; i++) {
              if (party[i].classId === cid) {
                roster[cid] = party.splice(i, 1)[0];
                break;
              }
            }
            sfx.cancel();
            saveGame(true);
            openGuildMenu('🛌 ' + cls.name + ' 暫時留喺酒場休息（等級裝備會保留），隨時可以再叫佢歸隊！');
          }
        });
      } else {
        var full = party.length >= MAX_PARTY;
        var cantAfford = bag.gold < cost;
        btns.push({
          label: '➕ 申請 ' + cls.shortName + ' 加入',
          sub: full ? '隊伍已滿' : (cost > 0 ? (cost + 'G · ' + cls.jobTitle) : ('免費 · ' + cls.jobTitle)),
          accent: !full && !cantAfford,
          disabled: full || cantAfford,
          fn: function () {
            if (cost > 0) bag.gold -= cost;
            hired[cid] = true;
            var member = roster[cid] ? roster[cid] : createHeroUnit(cid, Math.max(1, leader().lv));
            if (member.hp <= 0) member.hp = member.maxHp;
            delete roster[cid];
            party.push(member);
            resetTrail();
            sfx.recruit();
            saveGame(true);
            openGuildMenu('🎉 【' + cls.name + '（' + cls.jobTitle + '）】加入戰鬥隊伍！\n' + cls.desc);
          }
        });
      }
    });

    btns.push({
      label: '← 帶隊出發！',
      fn: function () {
        enterExplore('🍺 啤啤：「祝你哋 ' + party.length + ' 隻貓咪武運昌隆！向北行去翡翠原野啦！」');
      }
    });

    showCommands(btns, true);
  }

  function openShopMenu(notice) {
    setMsg(notice || ('⚔ 鐵匠：「歡迎！你有 ' + bag.gold + 'G，要幫邊位隊員升級武器定買補給品？」'));
    var btns = [];

    party.forEach(function (u) {
      var cls = unitCls(u);
      var nextW = cls.weapons[u.weaponId + 1];
      if (nextW) {
        btns.push({
          label: '🗡 ' + cls.shortName + '→' + nextW.name + '(+' + nextW.atk + ')',
          sub: nextW.price + 'G',
          accent: bag.gold >= nextW.price,
          disabled: bag.gold < nextW.price,
          fn: function () {
            bag.gold -= nextW.price;
            u.weaponId = nextW.id;
            sfx.levelUp();
            saveGame(true);
            openShopMenu(cls.name + ' 裝備咗【' + nextW.name + '】！攻擊力升至 ' + unitTotalAtk(u) + '！');
          }
        });
      }
    });

    btns.push({
      label: '🌿 買藥草 (+35HP)',
      sub: '12G (持' + bag.herbs + ')',
      disabled: bag.gold < 12,
      fn: function () {
        bag.gold -= 12;
        bag.herbs++;
        saveGame(false);
        openShopMenu('買咗 1 份藥草！（現持有 ' + bag.herbs + ' 份）');
      }
    });
    btns.push({
      label: '🧪 買魔力水 (+15MP)',
      sub: '20G (持' + bag.mpPotions + ')',
      disabled: bag.gold < 20,
      fn: function () {
        bag.gold -= 20;
        bag.mpPotions++;
        saveGame(false);
        openShopMenu('買咗 1 樽魔力水！（現持有 ' + bag.mpPotions + ' 樽）');
      }
    });
    btns.push({
      label: '← 離開商店',
      fn: function () { enterExplore('鐵匠：「多謝惠顧，全隊打怪加油呀！」'); }
    });
    showCommands(btns, true);
  }

  function openStatusMenu() {
    if (screenMode !== 'explore') return;
    screenMode = 'dialog';
    heldDir = null;
    var summary = party.map(function (u) {
      return unitCls(u).shortName + ' LV.' + u.lv + '(攻' + unitTotalAtk(u) + '/防' + u.baseDef + ')';
    }).join(' ｜ ');
    setMsg(summary + '\n背包：藥草 ' + bag.herbs + ' · 魔力水 ' + bag.mpPotions + ' · 金幣 ' + bag.gold + 'G');

    var hurtMember = findMostHurtLiving();
    showCommands([
      {
        label: '🌿 用藥草 (+35HP)',
        sub: '餘 ' + bag.herbs,
        disabled: bag.herbs <= 0 || !hurtMember,
        fn: function () {
          bag.herbs--;
          var heal = Math.min(hurtMember.maxHp - hurtMember.hp, 35);
          hurtMember.hp += heal;
          sfx.heal();
          saveGame(false);
          openStatusMenu();
          setMsg('幫 ' + unitCls(hurtMember).name + ' 使用藥草，回復 ' + heal + ' HP！');
        }
      },
      {
        label: '💾 即時手動存檔',
        sub: 'localStorage',
        accent: true,
        fn: function () {
          saveGame(true);
          sfx.confirm();
          enterExplore('💾 已保存全隊冒險進度！');
        }
      },
      {
        label: '← 返回地圖',
        full: true,
        fn: function () { enterExplore('繼續探索【' + MAPS[mapId].name + '】！'); }
      }
    ], false);
  }

  function findMostHurtLiving() {
    var best = null;
    var lowestRatio = 1;
    for (var i = 0; i < party.length; i++) {
      var u = party[i];
      if (u.hp > 0 && u.hp < u.maxHp) {
        var r = u.hp / u.maxHp;
        if (r < lowestRatio) {
          lowestRatio = r;
          best = u;
        }
      }
    }
    return best;
  }

  /* ------------------------------------------------------------------------
     Classic First-Person Multi-Hero Party Turn-Based Battle Engine
     ------------------------------------------------------------------------ */
  function findNextLivingIdx(fromIdx) {
    for (var i = fromIdx; i < party.length; i++) {
      if (party[i].hp > 0) return i;
    }
    return -1;
  }

  function startBattle(monId) {
    var tpl = MONSTERS[monId] || MONSTERS.slime;
    screenMode = 'battle';
    heldDir = null;
    battle = {
      mon: tpl,
      hp: tpl.hp,
      maxHp: tpl.hp,
      hitFlash: 0,
      busy: false,
      actorIdx: findNextLivingIdx(0),
      shieldTurns: 0
    };
    flashScreen('#ffffff', 0.35);
    sfx.encounter();
    promptActiveHeroTurn('野生的【' + tpl.name + '】跳咗出嚟！');
  }

  function activeHero() {
    return battle && party[battle.actorIdx] ? party[battle.actorIdx] : leader();
  }

  function promptActiveHeroTurn(prefixMsg) {
    if (!battle || screenMode !== 'battle') return;
    var u = activeHero();
    var cls = unitCls(u);
    battle.busy = false;
    setMsg((prefixMsg ? prefixMsg + '\n' : '') + '▶ 輪到【' + cls.name + '】行動！要揀邊招？');
    showBattleMainCommands();
  }

  function showBattleMainCommands() {
    if (!battle || screenMode !== 'battle') return;
    var u = activeHero();
    var cls = unitCls(u);
    battle.busy = false;
    showCommands([
      { label: '⚔ 攻擊', sub: '普攻', accent: true, fn: battleAttack },
      { label: cls.skillLabel, sub: 'MP ' + u.mp, fn: showBattleSkillCommands },
      { label: '🌿 道具', sub: '藥' + bag.herbs + '/水' + bag.mpPotions, fn: showBattleItemCommands },
      { label: '💨 逃走', sub: battle.mon.boss ? '不可' : '撤退', disabled: battle.mon.boss, fn: battleFlee }
    ], false);
  }

  function showBattleSkillCommands() {
    var u = activeHero();
    var skills = unitCls(u).skills;
    var btns = skills.map(function (sk) {
      var locked = u.lv < sk.unlockLv;
      return {
        label: (locked ? '🔒 ' : '✨ ') + sk.name,
        sub: locked ? ('Lv.' + sk.unlockLv) : (sk.mp + 'MP'),
        disabled: locked || u.mp < sk.mp,
        fn: function () { battleUseSkill(sk); }
      };
    });
    btns.push({ label: '← 返回', fn: showBattleMainCommands });
    showCommands(btns, false);
  }

  function showBattleItemCommands() {
    var u = activeHero();
    showCommands([
      {
        label: '🌿 藥草 (+35HP)',
        sub: '餘 ' + bag.herbs,
        disabled: bag.herbs <= 0,
        fn: function () {
          battle.busy = true;
          bag.herbs--;
          var target = findMostHurtLiving() || u;
          var heal = Math.min(target.maxHp - target.hp, 35);
          target.hp += heal;
          sfx.heal();
          triggerSpellFx('heal');
          syncHud();
          setMsg(unitCls(u).name + ' 遞出藥草，幫 ' + unitCls(target).name + ' 回復 ' + heal + ' HP！');
          setTimeout(advancePartyOrEnemyTurn, 760);
        }
      },
      {
        label: '🧪 魔力水 (+15MP)',
        sub: '餘 ' + bag.mpPotions,
        disabled: bag.mpPotions <= 0,
        fn: function () {
          battle.busy = true;
          bag.mpPotions--;
          var gain = Math.min(u.maxMp - u.mp, 15);
          u.mp += gain;
          sfx.heal();
          triggerSpellFx('heal');
          syncHud();
          setMsg(unitCls(u).name + ' 飲咗魔力水，回復 ' + gain + ' 點 MP！');
          setTimeout(advancePartyOrEnemyTurn, 760);
        }
      },
      { label: '← 返回', full: true, fn: showBattleMainCommands }
    ], false);
  }

  function calcPhysicalDamage(atk, def, critRate) {
    var isCrit = Math.random() < (critRate || 0.1);
    var base = Math.max(2, atk - Math.floor(def * 0.5) + Math.floor(Math.random() * 4) - 1);
    if (isCrit) base = Math.round(base * 1.75) + 3;
    return { dmg: base, isCrit: isCrit };
  }

  function battleAttack() {
    if (!battle || battle.busy) return;
    battle.busy = true;
    var u = activeHero();
    var cls = unitCls(u);
    var res = calcPhysicalDamage(unitTotalAtk(u), battle.mon.def, cls.critRate);
    battle.hp = Math.max(0, battle.hp - res.dmg);
    battle.hitFlash = 0.35;
    triggerSpellFx('slash');
    if (res.isCrit) sfx.crit(); else sfx.slash();
    setMsg(
      (res.isCrit ? '💥 ' + cls.name + ' 會心一擊！' : cls.name + ' 嘅攻擊！') +
      '\n對 ' + battle.mon.name + ' 造成 ' + res.dmg + ' 點傷害！'
    );
    afterHeroAction();
  }

  function battleUseSkill(sk) {
    if (!battle || battle.busy) return;
    battle.busy = true;
    var u = activeHero();
    var cls = unitCls(u);
    u.mp = Math.max(0, u.mp - sk.mp);
    syncHud();
    triggerSpellFx(sk.fx);

    if (sk.type === 'heal') {
      var target = findMostHurtLiving() || u;
      var heal = Math.min(target.maxHp - target.hp, sk.power + u.lv * 3);
      target.hp += heal;
      sfx.heal();
      syncHud();
      setMsg(cls.name + ' 發動【' + sk.name + '】！\n幫 ' + unitCls(target).name + ' 回復 ' + heal + ' 點 HP！');
      setTimeout(advancePartyOrEnemyTurn, 780);
      return;
    }

    if (sk.type === 'allHeal') {
      var amt = sk.power + u.lv * 3;
      party.forEach(function (m) {
        if (m.hp > 0) m.hp = Math.min(m.maxHp, m.hp + amt);
      });
      sfx.heal();
      syncHud();
      setMsg(cls.name + ' 詠唱【' + sk.name + '】！\n全體隊員各回復最多 ' + amt + ' 點 HP！');
      setTimeout(advancePartyOrEnemyTurn, 800);
      return;
    }

    if (sk.type === 'shield') {
      battle.shieldTurns = sk.power;
      sfx.heal();
      syncHud();
      setMsg(cls.name + ' 展開【' + sk.name + '】！\n未來 ' + sk.power + ' 回合全隊所受傷害大幅減輕！');
      setTimeout(advancePartyOrEnemyTurn, 800);
      return;
    }

    var dmg = Math.max(4, sk.power + u.lv * 3 + Math.floor(Math.random() * 6) - Math.floor(battle.mon.def * 0.25));
    battle.hp = Math.max(0, battle.hp - dmg);
    battle.hitFlash = 0.42;
    sfx.spell();
    setMsg(cls.name + ' 使出【' + sk.name + '】！\n對 ' + battle.mon.name + ' 轟出 ' + dmg + ' 點傷害！');
    afterHeroAction();
  }

  function battleFlee() {
    if (!battle || battle.busy || battle.mon.boss) return;
    battle.busy = true;
    if (Math.random() < 0.72) {
      sfx.flee();
      setMsg('全隊拔足狂奔，成功逃走！');
      setTimeout(function () {
        enterExplore('成功擺脫敵人，返到【' + MAPS[mapId].name + '】！');
      }, 650);
    } else {
      sfx.cancel();
      setMsg('哎呀！畀 ' + battle.mon.name + ' 攔住逃走失敗！');
      setTimeout(enemyTurn, 760);
    }
  }

  function afterHeroAction() {
    syncHud();
    if (battle.hp <= 0) {
      setTimeout(handleBattleVictory, 760);
    } else {
      setTimeout(advancePartyOrEnemyTurn, 780);
    }
  }

  function advancePartyOrEnemyTurn() {
    if (!battle || screenMode !== 'battle') return;
    var nextIdx = findNextLivingIdx(battle.actorIdx + 1);
    if (nextIdx !== -1) {
      battle.actorIdx = nextIdx;
      promptActiveHeroTurn('');
    } else {
      enemyTurn();
    }
  }

  function enemyTurn() {
    if (!battle || screenMode !== 'battle') return;
    var mon = battle.mon;
    var alive = livingMembers();
    if (!alive.length) {
      handleBattleDefeat();
      return;
    }

    var useSp = mon.specialChance && Math.random() < mon.specialChance;
    var shieldMult = battle.shieldTurns > 0 ? 0.6 : 1;
    if (battle.shieldTurns > 0) battle.shieldTurns--;

    sfx.hurt();
    flashScreen('#ef4444', 0.26);
    shakeTimer = 0.28;

    if (useSp && mon.aoeSpecial && alive.length > 1) {
      var hits = [];
      alive.forEach(function (t) {
        var raw = Math.round(mon.atk * (mon.specialMult || 1.15));
        var d = Math.max(1, Math.round((raw - Math.floor(t.baseDef * 0.55) + Math.floor(Math.random() * 3) - 1) * shieldMult));
        t.hp = Math.max(0, t.hp - d);
        hits.push(unitCls(t).shortName + '-' + d);
      });
      syncHud();
      setMsg(mon.name + ' 釋放全體【' + mon.specialName + '】！\n' + hits.join(' · '));
    } else {
      var target = alive[Math.floor(Math.random() * alive.length)];
      var rawAtk = useSp ? Math.round(mon.atk * (mon.specialMult || 1.35)) : mon.atk;
      var dmg = Math.max(1, Math.round((rawAtk - Math.floor(target.baseDef * 0.55) + Math.floor(Math.random() * 3) - 1) * shieldMult));
      target.hp = Math.max(0, target.hp - dmg);
      syncHud();
      setMsg(
        mon.name + (useSp ? ' 發動【' + mon.specialName + '】！' : ' 嘅攻擊！') +
        '\n' + unitCls(target).name + ' 受到 ' + dmg + ' 點傷害！' +
        (target.hp <= 0 ? '（倒下！）' : '')
      );
    }

    if (livingMembers().length === 0) {
      setTimeout(handleBattleDefeat, 920);
    } else {
      setTimeout(function () {
        if (!battle || screenMode !== 'battle') return;
        battle.actorIdx = findNextLivingIdx(0);
        promptActiveHeroTurn('');
      }, 820);
    }
  }

  function handleBattleVictory() {
    var mon = battle.mon;
    bag.gold += mon.gold;

    // Award EXP to all living party members & level up individually!
    var lvNotes = [];
    party.forEach(function (u) {
      if (u.hp <= 0) return;
      u.exp += mon.exp;
      var cls = unitCls(u);
      var didLv = false;
      var newSkill = '';
      while (u.lv < EXP_TABLE.length - 1 && u.exp >= expNeededFor(u.lv)) {
        u.lv++;
        u.maxHp += cls.hpGain;
        u.maxMp += cls.mpGain;
        u.baseAtk += cls.atkGain;
        u.baseDef += cls.defGain;
        u.hp = u.maxHp;
        u.mp = u.maxMp;
        didLv = true;
        for (var i = 0; i < cls.skills.length; i++) {
          if (cls.skills[i].unlockLv === u.lv) newSkill = cls.skills[i].name;
        }
      }
      if (didLv) {
        lvNotes.push(cls.shortName + '→LV.' + u.lv + (newSkill ? '(學' + newSkill + ')' : ''));
      }
    });

    if (mon.boss) {
      bag.bossDefeated = true;
      saveGame(true);
      sfx.victory();
      screenMode = 'ending';
      battle = null;
      setMsg(
        '🏆 全隊齊心擊敗最終魔王「巴爾莫斯」！\n' +
        party.map(function (u) { return unitCls(u).shortName; }).join('＋') + ' 拯救咗貓咪王國！'
      );
      showCommands([
        {
          label: '🏘 凱旋返喵喵村繼續探索',
          accent: true,
          full: true,
          fn: function () {
            mapId = 'village';
            px = 7;
            py = 6;
            resetTrail();
            party.forEach(function (u) { u.hp = u.maxHp; u.mp = u.maxMp; });
            saveGame(true);
            enterExplore('🎉 恭喜通關！村民夾道歡迎凱旋歸來嘅英雄小隊！');
          }
        },
        {
          label: '✨ 用另一位貓隊長重開新冒險',
          full: true,
          fn: openHeroSelect
        }
      ], true);
      return;
    }

    saveGame(true);
    if (lvNotes.length > 0) {
      sfx.levelUp();
      setMsg(
        '🎉 擊敗 ' + mon.name + '！每人獲 ' + mon.exp + ' EXP · ' + mon.gold + 'G！\n' +
        '⭐ 升級：' + lvNotes.join('、') + '！'
      );
    } else {
      sfx.victory();
      setMsg('擊敗 ' + mon.name + '！獲得 ' + mon.exp + ' EXP、' + mon.gold + ' 金幣！');
    }

    showCommands([
      { label: '▶ 繼續探索', accent: true, full: true, fn: function () { enterExplore('繼續探索【' + MAPS[mapId].name + '】！'); } }
    ], true);
  }

  function handleBattleDefeat() {
    sfx.defeat();
    var lostGold = Math.floor(bag.gold * 0.5);
    bag.gold -= lostGold;
    party.forEach(function (u) {
      u.hp = u.maxHp;
      u.mp = u.maxMp;
    });
    mapId = 'village';
    px = 11;
    py = 4;
    dir = 'down';
    resetTrail();
    saveGame(true);
    setMsg('😵 全隊眼前一黑… 存檔神父救返你哋去喵喵村（跌咗 ' + lostGold + 'G，等級同夥伴保留）。');
    showCommands([
      { label: '⛪ 喺教會醒返重新出發', accent: true, full: true, fn: function () { enterExplore('⛪ 神父：「去酒場招多啲夥伴或者練下級再戰啦！」'); } }
    ], true);
  }

  function flashScreen(color, dur) {
    flashColor = color;
    flashTimer = dur;
  }

  function triggerSpellFx(type) {
    spellFx = { type: type, timer: 0.45, maxTimer: 0.45 };
  }

  /* ------------------------------------------------------------------------
     Crisp 16x16 Pixel Tile, Caterpillar Party & Battle Renderer
     ------------------------------------------------------------------------ */
  function drawTile(ch, x, y) {
    if (ch === 'P' || ch === 'D') {
      ctx.fillStyle = '#d7c39a';
      ctx.fillRect(x, y, 16, 16);
      ctx.fillStyle = '#b39a6e';
      ctx.fillRect(x + 2, y + 3, 4, 3);
      ctx.fillRect(x + 10, y + 10, 4, 3);
      if (ch === 'D') {
        ctx.fillStyle = '#1f1626';
        ctx.fillRect(x + 2, y, 12, 12);
        ctx.fillStyle = '#ffd84d';
        ctx.fillRect(x + 2, y, 12, 2);
      }
      return;
    }
    if (ch === '~') {
      ctx.fillStyle = '#0284c7';
      ctx.fillRect(x, y, 16, 16);
      var off = Math.floor(animTick * 4) % 4;
      ctx.fillStyle = '#7dd3fc';
      ctx.fillRect(x + 2 + off, y + 4, 5, 2);
      ctx.fillRect(x + 8 - off, y + 11, 5, 2);
      return;
    }
    if (ch === 'B') {
      ctx.fillStyle = '#8b5a2b';
      ctx.fillRect(x, y, 16, 16);
      ctx.fillStyle = '#5e3a1a';
      ctx.fillRect(x, y + 4, 16, 1);
      ctx.fillRect(x, y + 9, 16, 1);
      ctx.fillRect(x, y + 14, 16, 1);
      ctx.fillStyle = '#d49a62';
      ctx.fillRect(x, y, 2, 16);
      ctx.fillRect(x + 14, y, 2, 16);
      return;
    }
    if (ch === '#' || ch === '*') {
      ctx.fillStyle = '#1e2433';
      ctx.fillRect(x, y, 16, 16);
      ctx.fillStyle = '#334155';
      ctx.fillRect(x + 1, y + 1, 6, 6);
      ctx.fillRect(x + 9, y + 1, 6, 6);
      ctx.fillRect(x + 5, y + 9, 6, 6);
      if (ch === '*') {
        ctx.fillStyle = '#8b5a2b';
        ctx.fillRect(x + 7, y + 8, 2, 6);
        ctx.fillStyle = Math.floor(animTick * 8) % 2 === 0 ? '#ffd84d' : '#f97316';
        ctx.fillRect(x + 6, y + 3, 4, 5);
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(x + 7, y + 2, 2, 3);
      }
      return;
    }
    if (ch === 'K') {
      ctx.fillStyle = '#8f1824';
      ctx.fillRect(x, y, 16, 16);
      ctx.fillStyle = '#d92b3a';
      ctx.fillRect(x + 2, y, 12, 16);
      ctx.fillStyle = '#ffd84d';
      ctx.fillRect(x + 2, y, 1, 16);
      ctx.fillRect(x + 13, y, 1, 16);
      return;
    }
    if (mapId === 'castle' && ch === '.') {
      ctx.fillStyle = '#141824';
      ctx.fillRect(x, y, 16, 16);
      ctx.fillStyle = '#1f2638';
      ctx.fillRect(x + 1, y + 1, 14, 14);
      return;
    }

    ctx.fillStyle = '#2c9e4b';
    ctx.fillRect(x, y, 16, 16);
    ctx.fillStyle = '#5fd16e';
    ctx.fillRect(x + 3, y + 4, 2, 2);
    ctx.fillRect(x + 11, y + 11, 2, 2);

    if (ch === 'f') {
      ctx.fillStyle = '#ffd84d';
      ctx.fillRect(x + 4, y + 5, 3, 3);
      ctx.fillStyle = '#f472b6';
      ctx.fillRect(x + 10, y + 9, 3, 3);
    } else if (ch === 'G') {
      ctx.fillStyle = '#145a28';
      ctx.fillRect(x + 1, y + 2, 14, 12);
      ctx.fillStyle = '#1f873c';
      for (var gx = 2; gx <= 12; gx += 4) {
        ctx.fillRect(x + gx, y + 3, 2, 6);
        ctx.fillRect(x + gx + 1, y + 8, 2, 5);
      }
    } else if (ch === 'T') {
      ctx.fillStyle = '#5e3a1a';
      ctx.fillRect(x + 6, y + 11, 4, 5);
      ctx.fillStyle = '#144d24';
      ctx.fillRect(x + 2, y + 6, 12, 6);
      ctx.fillRect(x + 4, y + 2, 8, 5);
      ctx.fillStyle = '#2c9e4b';
      ctx.fillRect(x + 4, y + 3, 6, 4);
    } else if (ch === 'R') {
      ctx.fillStyle = '#b91c1c';
      ctx.fillRect(x, y + 2, 16, 14);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(x + 1, y + 4, 14, 4);
      ctx.fillRect(x + 1, y + 10, 14, 4);
    } else if (ch === 'H' || ch === 'I' || ch === 'W' || ch === 'C' || ch === 'L') {
      ctx.fillStyle = '#f1e5c9';
      ctx.fillRect(x, y, 16, 16);
      ctx.fillStyle = '#8b5a2b';
      ctx.fillRect(x, y + 14, 16, 2);
      if (ch === 'H') {
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(x + 5, y + 4, 6, 6);
        ctx.fillStyle = '#5e3a1a';
        ctx.fillRect(x + 4, y + 3, 8, 1);
      } else if (ch === 'I') {
        ctx.fillStyle = '#5e3a1a';
        ctx.fillRect(x + 4, y + 6, 8, 10);
        ctx.fillStyle = '#f472b6';
        ctx.fillRect(x + 2, y + 1, 12, 5);
        ctx.fillStyle = '#fff';
        ctx.fillRect(x + 6, y + 2, 4, 3);
      } else if (ch === 'W') {
        ctx.fillStyle = '#5e3a1a';
        ctx.fillRect(x + 4, y + 6, 8, 10);
        ctx.fillStyle = '#f59e0b';
        ctx.fillRect(x + 2, y + 1, 12, 5);
        ctx.fillStyle = '#111';
        ctx.fillRect(x + 4, y + 3, 8, 1);
      } else if (ch === 'C') {
        ctx.fillStyle = '#1e3a8a';
        ctx.fillRect(x + 4, y + 7, 8, 9);
        ctx.fillStyle = '#ffd84d';
        ctx.fillRect(x + 7, y + 1, 2, 6);
        ctx.fillRect(x + 5, y + 3, 6, 2);
      } else if (ch === 'L') {
        // Tavern Door + Golden Mug/Star Banner!
        ctx.fillStyle = '#5e3a1a';
        ctx.fillRect(x + 4, y + 6, 8, 10);
        ctx.fillStyle = '#16a34a';
        ctx.fillRect(x + 2, y + 1, 12, 5);
        ctx.fillStyle = '#ffd84d';
        ctx.fillRect(x + 6, y + 2, 4, 3);
      }
    }
  }

  function drawHeroSpriteAt(classId, d, frame, sx, sy) {
    var dirKey = (d === 'up') ? 'up' : ((d === 'left' || d === 'right') ? 'side' : 'down');
    var sp = SPRITES['hero_' + classId + '_' + dirKey + '_' + frame] || SPRITES['hero_' + classId + '_0'];
    if (d === 'right') {
      ctx.save();
      ctx.translate(sx + 16, sy);
      ctx.scale(-1, 1);
      ctx.drawImage(sp, 0, 0, 16, 16);
      ctx.restore();
    } else {
      ctx.drawImage(sp, sx, sy, 16, 16);
    }
  }

  function renderTitleCanvas() {
    ctx.fillStyle = '#070b18';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);

    for (var i = 0; i < 24; i++) {
      var sx = (i * 47 + 13) % VIEW_W;
      var sy = (i * 29 + 9) % 92;
      ctx.fillStyle = Math.floor(animTick * 4 + i) % 3 === 0 ? '#ffd84d' : '#ffffff';
      ctx.fillRect(sx, sy, 2, 2);
    }

    ctx.fillStyle = '#13203d';
    ctx.fillRect(92, 64, 56, 46);
    ctx.fillRect(84, 54, 14, 56);
    ctx.fillRect(142, 54, 14, 56);
    ctx.fillRect(112, 42, 16, 68);
    ctx.fillStyle = '#ffd84d';
    ctx.fillRect(118, 52, 4, 6);

    ctx.fillStyle = '#1a6e32';
    ctx.fillRect(0, 108, VIEW_W, 68);
    ctx.fillStyle = '#2c9e4b';
    ctx.fillRect(0, 114, VIEW_W, 62);

    // Showcase all 4 Cat Heroes! (Two Starters Big in Center + Mage & Cleric on Sides!)
    var bob = Math.floor(animTick * 4) % 2;
    ctx.drawImage(SPRITES['hero_mage_' + (1 - bob)], 14, 106, 36, 36);
    ctx.drawImage(SPRITES['hero_swordsman_' + bob], 64, 96, 48, 48);
    ctx.drawImage(SPRITES['hero_fighter_' + (1 - bob)], 128, 96, 48, 48);
    ctx.drawImage(SPRITES['hero_cleric_' + bob], 190, 106, 36, 36);

    ctx.fillStyle = 'rgba(5, 7, 12, 0.85)';
    ctx.fillRect(16, 12, VIEW_W - 32, 34);
    ctx.strokeStyle = '#ffd84d';
    ctx.lineWidth = 2;
    ctx.strokeRect(16, 12, VIEW_W - 32, 34);

    ctx.fillStyle = '#ffd84d';
    ctx.font = 'bold 14px monospace, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('⚔ 勇者奶黃包傳說 🥊', VIEW_W / 2, 30);
    ctx.fillStyle = '#93c5fd';
    ctx.font = 'bold 9px monospace, sans-serif';
    ctx.fillText('CHUICAT RETRO PARTY RPG', VIEW_W / 2, 42);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 8px sans-serif';
    ctx.fillText('墨墨', 32, 154);
    ctx.fillText('奶黃包', 88, 156);
    ctx.fillText('隨貓隨影', 152, 156);
    ctx.fillText('花花', 208, 154);
  }

  function renderMapCanvas() {
    var map = MAPS[mapId];
    var mapW = map.rows[0].length * TILE;
    var mapH = map.rows.length * TILE;
    var camX = Math.max(0, Math.min(mapW - VIEW_W, px * TILE - Math.floor(VIEW_W / 2) + 8));
    var camY = Math.max(0, Math.min(mapH - VIEW_H, py * TILE - Math.floor(VIEW_H / 2) + 8));

    ctx.fillStyle = '#070a10';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);

    for (var y = 0; y < map.rows.length; y++) {
      var row = map.rows[y];
      for (var x = 0; x < row.length; x++) {
        var sx = x * TILE - camX;
        var sy = y * TILE - camY;
        if (sx < -TILE || sy < -TILE || sx >= VIEW_W || sy >= VIEW_H) continue;
        drawTile(row[x], sx, sy);
      }
    }

    // Draw NPCs
    var npcBob = Math.floor(animTick * 2.5) % 2;
    for (var n = 0; n < map.npcs.length; n++) {
      var npc = map.npcs[n];
      ctx.drawImage(SPRITES[npc.sprite], npc.x * TILE - camX, npc.y * TILE - camY - npcBob, 16, 16);
    }

    // Draw Caterpillar Followers behind the leader (back-to-front)!
    for (var f = party.length - 1; f >= 1; f--) {
      var tPos = trail[f - 1];
      if (!tPos) continue;
      if (tPos.x === px && tPos.y === py) continue;
      drawHeroSpriteAt(party[f].classId, tPos.dir, (walkFrame + f) % 2, tPos.x * TILE - camX, tPos.y * TILE - camY);
    }

    // Draw Party Leader
    drawHeroSpriteAt(leader().classId, dir, walkFrame, px * TILE - camX, py * TILE - camY);

    // Village Facility Signposts (宿屋 / 教會 / 武器店 / 酒場招募!)
    if (mapId === 'village') {
      ctx.font = 'bold 8px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#05070c';
      ctx.fillRect(36 - camX, 2 - camY, 26, 11);
      ctx.fillRect(164 - camX, 2 - camY, 26, 11);
      ctx.fillRect(32 - camX, 82 - camY, 34, 11);
      ctx.fillRect(158 - camX, 82 - camY, 38, 11);
      ctx.fillStyle = '#ffd84d';
      ctx.fillText('宿屋', 49 - camX, 10 - camY);
      ctx.fillText('教會', 177 - camX, 10 - camY);
      ctx.fillText('武器店', 49 - camX, 90 - camY);
      ctx.fillStyle = '#4ade80';
      ctx.fillText('酒場招募', 177 - camX, 90 - camY);
    }
  }

  function renderBattleCanvas() {
    var mon = battle.mon;
    ctx.fillStyle = '#06080f';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);

    ctx.fillStyle = mon.bg;
    ctx.fillRect(8, 8, VIEW_W - 16, VIEW_H - 16);

    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fillRect(8, 118, VIEW_W - 16, VIEW_H - 126);
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(8, 118, VIEW_W - 16, 2);

    for (var i = 0; i < 12; i++) {
      ctx.fillStyle = mon.boss ? '#fb7185' : 'rgba(255,255,255,0.45)';
      ctx.fillRect(18 + (i * 19) % (VIEW_W - 36), 16 + (i * 13) % 52, 2, 2);
    }

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.strokeRect(8, 8, VIEW_W - 16, VIEW_H - 16);

    // Monster Sprite
    var sp = SPRITES['mon_' + mon.id];
    var drawVisible = !(battle.hitFlash > 0 && Math.floor(battle.hitFlash * 28) % 2 === 0);
    if (sp && drawVisible && battle.hp > 0) {
      var bounce = Math.round(Math.sin(animTick * 4.5) * 3);
      var mx = Math.floor((VIEW_W - sp.width) / 2);
      var my = Math.floor(114 - sp.height) + bounce;
      ctx.fillStyle = 'rgba(0,0,0,0.42)';
      ctx.fillRect(mx + 8, 118, sp.width - 16, 6);
      ctx.drawImage(sp, mx, my);
    }

    // Monster HP Bar
    ctx.fillStyle = 'rgba(5, 7, 12, 0.85)';
    ctx.fillRect(22, 16, VIEW_W - 44, 24);
    ctx.strokeStyle = '#ffd84d';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(22, 16, VIEW_W - 44, 24);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 9px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(mon.name, 28, 27);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffd84d';
    ctx.fillText('HP ' + battle.hp + '/' + battle.maxHp, VIEW_W - 28, 27);

    var barW = VIEW_W - 56;
    var pct = Math.max(0, battle.hp / battle.maxHp);
    ctx.fillStyle = '#1f2937';
    ctx.fillRect(28, 31, barW, 5);
    ctx.fillStyle = pct > 0.35 ? '#4ade80' : '#fb7185';
    ctx.fillRect(28, 31, Math.round(barW * pct), 5);

    // Party Portraits Strip at Bottom of Battle Scene!
    var slotW = 28;
    var gap = 6;
    var totalW = party.length * slotW + (party.length - 1) * gap;
    var startX = Math.floor((VIEW_W - totalW) / 2);
    for (var pi = 0; pi < party.length; pi++) {
      var u = party[pi];
      var bx = startX + pi * (slotW + gap);
      var by = 132;
      var active = (!battle.busy && battle.actorIdx === pi && u.hp > 0);
      ctx.fillStyle = u.hp <= 0 ? 'rgba(60,12,18,0.85)' : 'rgba(5,7,12,0.82)';
      ctx.fillRect(bx, by, slotW, 28);
      ctx.strokeStyle = active ? '#ffd84d' : (u.hp <= 0 ? '#ef4444' : '#ffffff');
      ctx.lineWidth = active ? 2 : 1.2;
      ctx.strokeRect(bx, by, slotW, 28);
      var hSp = SPRITES['hero_' + u.classId + '_0'];
      if (hSp) {
        ctx.globalAlpha = u.hp <= 0 ? 0.35 : 1;
        ctx.drawImage(hSp, bx + 2, by + 2, 24, 24);
        ctx.globalAlpha = 1;
      }
    }

    if (battle.shieldTurns > 0) {
      ctx.fillStyle = '#67e8f9';
      ctx.font = 'bold 8px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('🛡護盾 ' + battle.shieldTurns + 'T', 14, 158);
    }

    // Spell / Attack VFX
    if (spellFx && spellFx.timer > 0) {
      var p = 1 - (spellFx.timer / spellFx.maxTimer);
      if (spellFx.type === 'slash') {
        ctx.strokeStyle = '#ffd84d';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(86, 54);
        ctx.lineTo(86 + p * 74, 54 + p * 56);
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(154, 54);
        ctx.lineTo(154 - p * 68, 54 + p * 54);
        ctx.stroke();
      } else if (spellFx.type === 'fire') {
        for (var f = 0; f < 10; f++) {
          var fa = (Math.PI * 2 * f) / 10 + p * 4;
          var fr = 8 + p * 36;
          ctx.fillStyle = f % 2 === 0 ? '#f97316' : '#ffd84d';
          ctx.fillRect(VIEW_W / 2 + Math.cos(fa) * fr - 4, 82 + Math.sin(fa) * fr - 4, 8, 8);
        }
      } else if (spellFx.type === 'bolt') {
        ctx.strokeStyle = '#ffd84d';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(120, 12);
        ctx.lineTo(106, 48);
        ctx.lineTo(132, 66);
        ctx.lineTo(116, 118);
        ctx.stroke();
      } else if (spellFx.type === 'heal') {
        for (var h = 0; h < 10; h++) {
          ctx.fillStyle = h % 2 === 0 ? '#4ade80' : '#ffffff';
          ctx.fillRect(startX + (h * 9) % Math.max(24, totalW), 154 - p * 28 - (h % 3) * 5, 4, 4);
        }
      }
    }
  }

  function renderEndingCanvas() {
    renderTitleCanvas();
    ctx.fillStyle = 'rgba(5, 7, 12, 0.78)';
    ctx.fillRect(20, 56, VIEW_W - 40, 34);
    ctx.strokeStyle = '#4ade80';
    ctx.lineWidth = 2;
    ctx.strokeRect(20, 56, VIEW_W - 40, 34);
    ctx.fillStyle = '#4ade80';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('🏆 王國和平！通關達成！', VIEW_W / 2, 77);
  }

  /* ------------------------------------------------------------------------
     Main Loop
     ------------------------------------------------------------------------ */
  var lastTs = performance.now();

  function tick(ts) {
    var dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
    lastTs = ts;
    animTick += dt;

    if (msgShown < msgFull.length) {
      msgShown = Math.min(msgFull.length, msgShown + dt * 56);
      msgTextEl.textContent = msgFull.slice(0, Math.floor(msgShown));
      if (msgShown >= msgFull.length && msgDoneCb) {
        msgCaretEl.hidden = false;
      }
    }

    if (flashTimer > 0) flashTimer = Math.max(0, flashTimer - dt);
    if (shakeTimer > 0) shakeTimer = Math.max(0, shakeTimer - dt);
    if (battle && battle.hitFlash > 0) battle.hitFlash = Math.max(0, battle.hitFlash - dt);
    if (spellFx && spellFx.timer > 0) spellFx.timer = Math.max(0, spellFx.timer - dt);

    if (moveCooldown > 0) moveCooldown -= dt;
    if (heldDir && screenMode === 'explore' && moveCooldown <= 0) {
      tryMove(heldDir);
      moveCooldown = 0.165;
    }

    ctx.save();
    if (shakeTimer > 0) {
      ctx.translate(Math.round((Math.random() - 0.5) * 6), Math.round((Math.random() - 0.5) * 6));
    }
    if (screenMode === 'title') renderTitleCanvas();
    else if (screenMode === 'battle' && battle) renderBattleCanvas();
    else if (screenMode === 'ending') renderEndingCanvas();
    else renderMapCanvas();

    if (flashTimer > 0) {
      ctx.fillStyle = flashColor;
      ctx.globalAlpha = Math.min(0.75, flashTimer * 2.4);
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
      ctx.globalAlpha = 1;
    }
    ctx.restore();

    requestAnimationFrame(tick);
  }

  /* ------------------------------------------------------------------------
     Virtual D-Pad, A/B Buttons, Keyboard & Anti-Zoom Event Wiring
     ------------------------------------------------------------------------ */
  var dpadBtns = document.querySelectorAll('.dpad-btn');
  for (var d = 0; d < dpadBtns.length; d++) {
    (function (btn) {
      var dirName = btn.getAttribute('data-dir');
      function press(e) {
        if (e && e.cancelable) e.preventDefault();
        unlockAudio();
        btn.classList.add('is-pressed');
        heldDir = dirName;
        if (screenMode === 'explore' && moveCooldown <= 0) {
          tryMove(dirName);
          moveCooldown = 0.19;
        }
      }
      function release() {
        btn.classList.remove('is-pressed');
        if (heldDir === dirName) heldDir = null;
      }
      btn.addEventListener('pointerdown', press, { passive: false });
      btn.addEventListener('pointerup', release);
      btn.addEventListener('pointercancel', release);
      btn.addEventListener('pointerleave', release);
    })(dpadBtns[d]);
  }

  btnA.addEventListener('click', function () {
    unlockAudio();
    interactFront();
  });

  btnB.addEventListener('click', function () {
    unlockAudio();
    openStatusMenu();
  });

  msgBoxEl.addEventListener('click', function () {
    unlockAudio();
    finishMsgInstant();
  });

  soundBtn.addEventListener('click', function () {
    muted = !muted;
    soundBtn.textContent = muted ? '🔇' : '🔊';
    if (!muted) {
      unlockAudio();
      sfx.confirm();
    }
  });

  titleBtn.addEventListener('click', function () {
    unlockAudio();
    if (screenMode === 'explore') saveGame(false);
    openTitleScreen();
  });

  var keyToDir = {
    ArrowUp: 'up', w: 'up', W: 'up',
    ArrowDown: 'down', s: 'down', S: 'down',
    ArrowLeft: 'left', a: 'left', A: 'left',
    ArrowRight: 'right', d: 'right', D: 'right'
  };
  window.addEventListener('keydown', function (e) {
    var kd = keyToDir[e.key];
    if (kd) {
      e.preventDefault();
      unlockAudio();
      heldDir = kd;
      if (screenMode === 'explore' && moveCooldown <= 0) {
        tryMove(kd);
        moveCooldown = 0.18;
      }
      return;
    }
    if (e.key === 'z' || e.key === 'Z' || e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      unlockAudio();
      interactFront();
    } else if (e.key === 'x' || e.key === 'X' || e.key === 'Escape') {
      e.preventDefault();
      unlockAudio();
      if (screenMode === 'explore') openStatusMenu();
      else if (screenMode === 'dialog') enterExplore('返回地圖。');
    }
  });
  window.addEventListener('keyup', function (e) {
    var kd = keyToDir[e.key];
    if (kd && heldDir === kd) heldDir = null;
  });

  var lastTouchEnd = 0;
  document.addEventListener('touchend', function (e) {
    var now = Date.now();
    if (now - lastTouchEnd <= 320 && e.cancelable && !(e.target && e.target.closest && e.target.closest('button'))) {
      e.preventDefault();
    }
    lastTouchEnd = now;
  }, { passive: false });
  document.addEventListener('gesturestart', function (e) { e.preventDefault(); });
  document.addEventListener('gesturechange', function (e) { e.preventDefault(); });

  buildSprites();
  resetTrail();
  openTitleScreen();
  requestAnimationFrame(tick);
})();
