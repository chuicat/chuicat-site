/* ==========================================================================
   ⚔️ 《勇者奶黃包傳說》 — 經典 DQ 風 2D 像素回合制 RPG 引擎
   Pure HTML5 Canvas + JS · Zero Dependencies · Original Cat Heroes & Monsters
   Playable Heroes:
     1. 勇者奶黃包（像素貓劍士）
     2. 隨貓隨影（像素貓格鬥家）
   ========================================================================== */
(function () {
  'use strict';

  var SAVE_KEY = 'chuicat_dq_rpg_save_v1';
  var TILE = 16;
  var VIEW_W = 240; // 15 tiles
  var VIEW_H = 176; // 11 tiles

  /* ------------------------------------------------------------------------
     DOM Elements
     ------------------------------------------------------------------------ */
  var canvas = document.getElementById('gameCanvas');
  var ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  var locTagEl = document.getElementById('locTag');
  var saveToastEl = document.getElementById('saveToast');
  var titleBtn = document.getElementById('titleBtn');
  var soundBtn = document.getElementById('soundBtn');

  var statHeroEl = document.getElementById('statHero');
  var statLvEl = document.getElementById('statLv');
  var statHpEl = document.getElementById('statHp');
  var statMpEl = document.getElementById('statMp');
  var statGoldEl = document.getElementById('statGold');
  var statEquipEl = document.getElementById('statEquip');
  var statHpWrap = statHpEl.parentElement;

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
     Hero Classes (Two Selectable Original Cat Heroes!)
     ------------------------------------------------------------------------ */
  var HERO_CLASSES = {
    swordsman: {
      id: 'swordsman',
      name: '勇者奶黃包',
      shortName: '⚔ 奶黃包',
      jobTitle: '像素貓劍士',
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
        { id: 'heal', name: '回復術', mp: 4, unlockLv: 1, type: 'heal', power: 28, fx: 'heal', desc: '回復大量 HP' },
        { id: 'fire', name: '火球術', mp: 5, unlockLv: 1, type: 'dmg', power: 20, fx: 'fire', desc: '灼熱火球攻擊' },
        { id: 'bolt', name: '雷擊術', mp: 8, unlockLv: 4, type: 'dmg', power: 40, fx: 'bolt', desc: '召喚落雷重擊' }
      ]
    },
    fighter: {
      id: 'fighter',
      name: '隨貓隨影',
      shortName: '🥊 隨貓隨影',
      jobTitle: '像素貓格鬥家',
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
        { id: 'meditate', name: '調息回氣', mp: 4, unlockLv: 1, type: 'heal', power: 26, fx: 'heal', desc: '凝氣回復 HP' },
        { id: 'flurry', name: '貓爪連擊', mp: 5, unlockLv: 1, type: 'combo', power: 23, fx: 'slash', desc: '高速二連爪擊' },
        { id: 'ki', name: '閃光氣功波', mp: 8, unlockLv: 4, type: 'dmg', power: 44, fx: 'bolt', desc: '爆發金色氣功波' }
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
      hp: 34,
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
      hp: 50,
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
      hp: 125,
      atk: 21,
      def: 7,
      exp: 100,
      gold: 200,
      boss: true,
      specialChance: 0.35,
      specialName: '暗影裂空斬',
      specialMult: 1.45,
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

    // Convenience aliases for title / battle avatar (front facing)
    SPRITES.hero_swordsman_0 = SPRITES.hero_swordsman_down_0;
    SPRITES.hero_swordsman_1 = SPRITES.hero_swordsman_down_1;
    SPRITES.hero_fighter_0 = SPRITES.hero_fighter_down_0;
    SPRITES.hero_fighter_1 = SPRITES.hero_fighter_down_1;

    // NPCs (Innkeeper Pink Cat, Blacksmith Grey Cat, Priest White-Gold Cat, Village Elder)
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

    // Map Boss Sprite (Overworld Throne)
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

    // Battle First-Person Pixel Monsters (Crisp 16x16 scaled up x4 / x5!)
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
     3 Seamless Maps: Village (喵喵村), Overworld (翡翠原野), Boss Castle (魔王城)
     Tile legend:
       . = grass, f = flowers, G = tall wild grass (random encounter!),
       P = stone path, ~ = water, B = wood bridge, T = tree,
       R = village roof, H = house wall, I = inn sign, W = weapon sign, C = church cross,
       # = castle dark brick, * = castle torch, K = royal red carpet, D = castle gate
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
        'T.RRR.PPP.....T',
        'T.HWH.PPP..f..T',
        'T..P..PPP.....T',
        'T..PPPPPPPPP..T',
        'TTTTTTTTTTTTTTT'
      ],
      npcs: [
        { id: 'inn', x: 3, y: 3, sprite: 'npc_inn', name: '宿屋老闆娘' },
        { id: 'priest', x: 11, y: 3, sprite: 'npc_priest', name: '存檔神父' },
        { id: 'shop', x: 3, y: 8, sprite: 'npc_shop', name: '武器店鐵匠' },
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

  var SOLID_TILES = { T: 1, R: 1, H: 1, I: 1, W: 1, C: 1, '~': 1, '#': 1, '*': 1 };

  /* ------------------------------------------------------------------------
     Game State
     ------------------------------------------------------------------------ */
  var screenMode = 'title'; // 'title' | 'explore' | 'dialog' | 'battle' | 'ending'
  var animTick = 0;
  var flashTimer = 0;
  var flashColor = '#ffffff';
  var shakeTimer = 0;
  var spellFx = null; // { type, timer, maxTimer }

  var player = createFreshHero('swordsman');
  var mapId = 'village';
  var px = 7;
  var py = 6;
  var dir = 'down';
  var walkFrame = 0;
  var moveCooldown = 0;
  var stepCounter = 0;
  var heldDir = null;

  var battle = null; // { mon, hp, maxHp, busy, hitFlash, turn }

  // Message Typewriter Queue
  var msgFull = '';
  var msgShown = 0;
  var msgDoneCb = null;

  function createFreshHero(classId) {
    var cls = HERO_CLASSES[classId] || HERO_CLASSES.swordsman;
    return {
      classId: cls.id,
      lv: 1,
      exp: 0,
      hp: cls.baseHp,
      maxHp: cls.baseHp,
      mp: cls.baseMp,
      maxMp: cls.baseMp,
      baseAtk: cls.baseAtk,
      baseDef: cls.baseDef,
      gold: 30,
      weaponId: 0,
      herbs: 2,
      mpPotions: 1,
      bossDefeated: false
    };
  }

  function heroCls() {
    return HERO_CLASSES[player.classId] || HERO_CLASSES.swordsman;
  }

  function heroWeapon() {
    var ws = heroCls().weapons;
    return ws[player.weaponId] || ws[0];
  }

  function heroTotalAtk() {
    return player.baseAtk + heroWeapon().atk;
  }

  /* ------------------------------------------------------------------------
     Save & Load (localStorage Manual + Auto Save)
     ------------------------------------------------------------------------ */
  var saveToastTimer = null;

  function hasSaveData() {
    try {
      return !!localStorage.getItem(SAVE_KEY);
    } catch (_) {
      return false;
    }
  }

  function saveGame(showToast) {
    try {
      var data = {
        v: 1,
        player: player,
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
      if (!data || data.v !== 1 || !data.player || !HERO_CLASSES[data.player.classId]) return false;
      player = data.player;
      mapId = MAPS[data.mapId] ? data.mapId : 'village';
      px = typeof data.px === 'number' ? data.px : 7;
      py = typeof data.py === 'number' ? data.py : 6;
      dir = data.dir || 'down';
      return true;
    } catch (_) {
      return false;
    }
  }

  /* ------------------------------------------------------------------------
     HUD, Message Box & Command Deck Helpers
     ------------------------------------------------------------------------ */
  function syncHud() {
    var cls = heroCls();
    if (screenMode === 'title') {
      locTagEl.textContent = '⚔ 勇者奶黃包傳說';
    } else if (screenMode === 'battle' && battle) {
      locTagEl.textContent = battle.mon.boss ? '👑 最終決戰' : '⚔ 遇敵戰鬥中';
    } else if (screenMode === 'ending') {
      locTagEl.textContent = '🏆 凱旋通關！';
    } else {
      locTagEl.textContent = MAPS[mapId].name + (player.bossDefeated ? ' ★' : '');
    }

    statHeroEl.textContent = cls.shortName;
    statLvEl.textContent = String(player.lv);
    statHpEl.textContent = player.hp + '/' + player.maxHp;
    statMpEl.textContent = player.mp + '/' + player.maxMp;
    statGoldEl.textContent = String(player.gold);
    statEquipEl.textContent = heroWeapon().name;
    statHpWrap.classList.toggle('is-low', player.hp <= Math.ceil(player.maxHp * 0.3));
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
     Title Screen & Hero Selection (勇者奶黃包 vs 隨貓隨影)
     ------------------------------------------------------------------------ */
  function openTitleScreen() {
    screenMode = 'title';
    battle = null;
    heldDir = null;
    var hasSave = hasSaveData();
    setMsg('歡迎來到《勇者奶黃包傳說》！\n請揀「繼續冒險」或者選擇原創貓勇者開新旅程。');
    var btns = [];
    if (hasSave) {
      btns.push({
        label: '▶ 繼續上次冒險',
        sub: '讀取存檔',
        accent: true,
        full: true,
        fn: function () {
          if (loadGame()) {
            enterExplore('歡迎返嚟！' + heroCls().name + ' 繼續踏上征途！');
          } else {
            openHeroSelect();
          }
        }
      });
    }
    btns.push({
      label: '✨ 開始新冒險（選擇角色）',
      sub: '2位貓勇者',
      accent: !hasSave,
      full: true,
      fn: openHeroSelect
    });
    showCommands(btns, true);
  }

  function openHeroSelect() {
    screenMode = 'title';
    setMsg('請選擇你嘅原創像素貓主角：\n劍士攻守均衡；格鬥家高速高會心！');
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
    player = createFreshHero(classId);
    mapId = 'village';
    px = 7;
    py = 6;
    dir = 'down';
    stepCounter = 0;
    saveGame(true);
    enterExplore(heroCls().name + '（' + heroCls().jobTitle + '）誕生！\n喺喵喵村整裝完，向北行入翡翠原野練功啦！');
  }

  function enterExplore(message) {
    screenMode = 'explore';
    battle = null;
    heldDir = null;
    showPadMode();
    if (message) setMsg(message);
  }

  /* ------------------------------------------------------------------------
     Exploration, Map Warps, NPCs (Inn / Shop / Church / Elder / Boss)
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

    // Check NPC bump -> interact cleanly!
    var npc = getNpcAt(nx, ny);
    if (npc) {
      interactNpc(npc);
      return;
    }

    var ch = map.rows[ny][nx];
    if (SOLID_TILES[ch]) return;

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
        stepCounter = 0;
        flashScreen('#ffffff', 0.2);
        saveGame(false);
        enterExplore('到達【' + MAPS[mapId].name + '】！');
        return;
      }
    }

    // Check random encounter in tall wild grass ('G')!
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
    // Check adjacent tiles just in case mobile player faces slightly off
    var adj = [[0, -1], [0, 1], [-1, 0], [1, 0]];
    for (var i = 0; i < adj.length; i++) {
      var near = getNpcAt(px + adj[i][0], py + adj[i][1]);
      if (near) {
        interactNpc(near);
        return;
      }
    }
    sfx.cursor();
    setMsg('四周好平靜…（向北行可去翡翠原野，去宿屋／商店／教會可準備冒險）');
  }

  function interactNpc(npc) {
    heldDir = null;
    screenMode = 'dialog';
    sfx.confirm();

    if (npc.id === 'inn') {
      setMsg('🏨 宿屋老闆娘：「歡迎光臨！住一晚 10G，幫你回復全部 HP 同 MP 呀！」');
      showCommands([
        {
          label: '🛏 住一晚（回滿血魔）',
          sub: '10G',
          accent: true,
          disabled: player.gold < 10,
          fn: function () {
            player.gold -= 10;
            player.hp = player.maxHp;
            player.mp = player.maxMp;
            flashScreen('#000000', 0.45);
            sfx.inn();
            saveGame(true);
            enterExplore('🎵 瞓咗個靚覺！HP 同 MP 全部回滿喇！');
          }
        },
        { label: '離開宿屋', fn: function () { enterExplore('老闆娘：「路上小心呀喵！」'); } }
      ], true);
    } else if (npc.id === 'shop') {
      openShopMenu();
    } else if (npc.id === 'priest') {
      var need = Math.max(0, expNeededFor(player.lv) - player.exp);
      setMsg('⛪ 存檔神父：「願星光保佑你。距離下一級仲差 ' + need + ' EXP，要記錄冒險日誌嗎？」');
      showCommands([
        {
          label: '💾 記錄冒險日誌（存檔）',
          sub: '手動存檔',
          accent: true,
          fn: function () {
            saveGame(true);
            sfx.heal();
            enterExplore('⛪ 神父：「已妥善記錄你嘅冒險進度！隨時返嚟都可以繼續！」');
          }
        },
        { label: '離開教會', fn: function () { enterExplore('⛪ 神父：「願勇氣常伴你左右。」'); } }
      ], true);
    } else if (npc.id === 'elder') {
      setMsg('👴 喵喵村長：「向北行出村就係【翡翠原野】！先喺南邊草叢練到 Lv.3–4、買把勁武器，再過橋挑戰北方【魔王城】嘅暗黑大鼠王！」');
      showCommands([
        { label: '明白，出發！', accent: true, fn: function () { enterExplore('記住：血唔夠隨時返宿屋 10G 回滿！'); } }
      ], true);
    } else if (npc.id === 'boss') {
      setMsg('👑 暗黑大鼠王「巴爾莫斯」：「哼！區區小貓竟然敢踏入魔王城…準備好接受最終決戰未？！」');
      showCommands([
        {
          label: '⚔ 挑戰最終魔王！',
          sub: '無法逃走',
          accent: true,
          fn: function () { startBattle('boss'); }
        },
        { label: '先返去練功整裝', fn: function () { enterExplore('大鼠王：「哈哈，練夠級再嚟送死啦！」'); } }
      ], true);
    }
  }

  function openShopMenu() {
    var ws = heroCls().weapons;
    var nextW = ws[player.weaponId + 1];
    setMsg('⚔ 鐵匠：「歡迎！你有 ' + player.gold + 'G，要買武器定補給品？」');
    var btns = [];
    if (nextW) {
      btns.push({
        label: '🗡 買 ' + nextW.name + ' (+' + nextW.atk + '攻)',
        sub: nextW.price + 'G',
        accent: true,
        disabled: player.gold < nextW.price,
        fn: function () {
          player.gold -= nextW.price;
          player.weaponId = nextW.id;
          sfx.levelUp();
          saveGame(true);
          openShopMenu();
          setMsg('裝備咗【' + nextW.name + '】！總攻擊力提升至 ' + heroTotalAtk() + '！');
        }
      });
    } else {
      btns.push({ label: '✨ 已擁有最強傳說裝備', sub: 'MAX', disabled: true, fn: function () {} });
    }
    btns.push({
      label: '🌿 買藥草 (+35HP)',
      sub: '12G (持' + player.herbs + ')',
      disabled: player.gold < 12,
      fn: function () {
        player.gold -= 12;
        player.herbs++;
        saveGame(false);
        openShopMenu();
        setMsg('買咗 1 份藥草！（現持有 ' + player.herbs + ' 份）');
      }
    });
    btns.push({
      label: '🧪 買魔力水 (+15MP)',
      sub: '20G (持' + player.mpPotions + ')',
      disabled: player.gold < 20,
      fn: function () {
        player.gold -= 20;
        player.mpPotions++;
        saveGame(false);
        openShopMenu();
        setMsg('買咗 1 樽魔力水！（現持有 ' + player.mpPotions + ' 樽）');
      }
    });
    btns.push({
      label: '← 離開商店',
      fn: function () { enterExplore('鐵匠：「多謝惠顧，打怪加油呀！」'); }
    });
    showCommands(btns, true);
  }

  function openStatusMenu() {
    if (screenMode !== 'explore') return;
    screenMode = 'dialog';
    heldDir = null;
    var cls = heroCls();
    var need = Math.max(0, expNeededFor(player.lv) - player.exp);
    setMsg(
      cls.name + '（' + cls.jobTitle + '）LV.' + player.lv +
      ' ｜ 攻 ' + heroTotalAtk() + ' · 防 ' + player.baseDef +
      '\nEXP ' + player.exp + '（差 ' + need + ' 升級）｜ 藥草 ' + player.herbs + ' · 魔水 ' + player.mpPotions
    );
    showCommands([
      {
        label: '🌿 用藥草 (+35HP)',
        sub: '餘 ' + player.herbs,
        disabled: player.herbs <= 0 || player.hp >= player.maxHp,
        fn: function () {
          player.herbs--;
          var heal = Math.min(player.maxHp - player.hp, 35);
          player.hp += heal;
          sfx.heal();
          saveGame(false);
          openStatusMenu();
          setMsg('使用藥草回復咗 ' + heal + ' 點 HP！');
        }
      },
      {
        label: '✨ 施放回復技 (4MP)',
        sub: 'MP ' + player.mp,
        disabled: player.mp < 4 || player.hp >= player.maxHp,
        fn: function () {
          player.mp -= 4;
          var heal = Math.min(player.maxHp - player.hp, 28 + player.lv * 3);
          player.hp += heal;
          sfx.heal();
          saveGame(false);
          openStatusMenu();
          setMsg('回復咗 ' + heal + ' 點 HP！');
        }
      },
      {
        label: '💾 即時手動存檔',
        sub: 'localStorage',
        accent: true,
        fn: function () {
          saveGame(true);
          sfx.confirm();
          enterExplore('💾 已保存最新冒險進度！');
        }
      },
      {
        label: '← 返回地圖',
        fn: function () { enterExplore('繼續探索【' + MAPS[mapId].name + '】！'); }
      }
    ], false);
  }

  /* ------------------------------------------------------------------------
     Classic First-Person Turn-Based Battle System
     ------------------------------------------------------------------------ */
  function startBattle(monId) {
    var tpl = MONSTERS[monId] || MONSTERS.slime;
    screenMode = 'battle';
    heldDir = null;
    battle = {
      mon: tpl,
      hp: tpl.hp,
      maxHp: tpl.hp,
      hitFlash: 0,
      busy: false
    };
    flashScreen('#ffffff', 0.35);
    sfx.encounter();
    setMsg('野生的【' + tpl.name + '】跳咗出嚟！\n要採取咩行動？');
    showBattleMainCommands();
  }

  function showBattleMainCommands() {
    if (!battle || screenMode !== 'battle') return;
    battle.busy = false;
    showCommands([
      { label: '⚔ 攻擊', sub: '普攻', accent: true, fn: battleAttack },
      { label: heroCls().skillLabel, sub: 'MP ' + player.mp, fn: showBattleSkillCommands },
      { label: '🌿 道具', sub: '藥' + player.herbs + '/水' + player.mpPotions, fn: showBattleItemCommands },
      { label: '💨 逃走', sub: battle.mon.boss ? '不可' : '撤退', disabled: battle.mon.boss, fn: battleFlee }
    ], false);
  }

  function showBattleSkillCommands() {
    var skills = heroCls().skills;
    var btns = skills.map(function (sk) {
      var locked = player.lv < sk.unlockLv;
      return {
        label: (locked ? '🔒 ' : '✨ ') + sk.name,
        sub: locked ? ('Lv.' + sk.unlockLv) : (sk.mp + 'MP'),
        disabled: locked || player.mp < sk.mp,
        fn: function () { battleUseSkill(sk); }
      };
    });
    btns.push({ label: '← 返回', fn: showBattleMainCommands });
    showCommands(btns, false);
  }

  function showBattleItemCommands() {
    showCommands([
      {
        label: '🌿 藥草 (+35HP)',
        sub: '餘 ' + player.herbs,
        disabled: player.herbs <= 0,
        fn: function () {
          battle.busy = true;
          player.herbs--;
          var heal = Math.min(player.maxHp - player.hp, 35);
          player.hp += heal;
          sfx.heal();
          triggerSpellFx('heal');
          syncHud();
          setMsg(heroCls().name + ' 使用藥草，回復咗 ' + heal + ' 點 HP！');
          setTimeout(enemyTurn, 780);
        }
      },
      {
        label: '🧪 魔力水 (+15MP)',
        sub: '餘 ' + player.mpPotions,
        disabled: player.mpPotions <= 0,
        fn: function () {
          battle.busy = true;
          player.mpPotions--;
          var gain = Math.min(player.maxMp - player.mp, 15);
          player.mp += gain;
          sfx.heal();
          triggerSpellFx('heal');
          syncHud();
          setMsg(heroCls().name + ' 飲咗魔力水，回復咗 ' + gain + ' 點 MP！');
          setTimeout(enemyTurn, 780);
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
    var res = calcPhysicalDamage(heroTotalAtk(), battle.mon.def, heroCls().critRate);
    battle.hp = Math.max(0, battle.hp - res.dmg);
    battle.hitFlash = 0.35;
    triggerSpellFx('slash');
    if (res.isCrit) sfx.crit(); else sfx.slash();
    setMsg(
      (res.isCrit ? '💥 會心一擊！' : heroCls().name + ' 嘅攻擊！') +
      '\n對 ' + battle.mon.name + ' 造成 ' + res.dmg + ' 點傷害！'
    );
    afterPlayerAction();
  }

  function battleUseSkill(sk) {
    if (!battle || battle.busy) return;
    battle.busy = true;
    player.mp = Math.max(0, player.mp - sk.mp);
    syncHud();
    triggerSpellFx(sk.fx);

    if (sk.type === 'heal') {
      var heal = Math.min(player.maxHp - player.hp, sk.power + player.lv * 3);
      player.hp += heal;
      sfx.heal();
      syncHud();
      setMsg(heroCls().name + ' 發動【' + sk.name + '】！\n回復咗 ' + heal + ' 點 HP！');
      setTimeout(enemyTurn, 800);
      return;
    }

    var dmg = Math.max(4, sk.power + player.lv * 3 + Math.floor(Math.random() * 6) - Math.floor(battle.mon.def * 0.25));
    battle.hp = Math.max(0, battle.hp - dmg);
    battle.hitFlash = 0.42;
    sfx.spell();
    setMsg(
      heroCls().name + ' 使出【' + sk.name + '】！\n對 ' + battle.mon.name + ' 轟出 ' + dmg + ' 點傷害！'
    );
    afterPlayerAction();
  }

  function battleFlee() {
    if (!battle || battle.busy || battle.mon.boss) return;
    battle.busy = true;
    if (Math.random() < 0.72) {
      sfx.flee();
      setMsg(heroCls().name + ' 拔足狂奔，成功逃走！');
      setTimeout(function () {
        enterExplore('成功擺脫敵人，返到【' + MAPS[mapId].name + '】！');
      }, 650);
    } else {
      sfx.cancel();
      setMsg('哎呀！畀 ' + battle.mon.name + ' 攔住逃走失敗！');
      setTimeout(enemyTurn, 760);
    }
  }

  function afterPlayerAction() {
    syncHud();
    if (battle.hp <= 0) {
      setTimeout(handleBattleVictory, 760);
    } else {
      setTimeout(enemyTurn, 820);
    }
  }

  function enemyTurn() {
    if (!battle || screenMode !== 'battle') return;
    var mon = battle.mon;
    var useSp = mon.specialChance && Math.random() < mon.specialChance;
    var rawAtk = useSp ? Math.round(mon.atk * (mon.specialMult || 1.35)) : mon.atk;
    var dmg = Math.max(1, rawAtk - Math.floor(player.baseDef * 0.55) + Math.floor(Math.random() * 3) - 1);

    player.hp = Math.max(0, player.hp - dmg);
    sfx.hurt();
    flashScreen('#ef4444', 0.26);
    shakeTimer = 0.28;
    syncHud();

    setMsg(
      mon.name + (useSp ? ' 發動【' + mon.specialName + '】！' : ' 嘅攻擊！') +
      '\n' + heroCls().name + ' 受到 ' + dmg + ' 點傷害！'
    );

    if (player.hp <= 0) {
      setTimeout(handleBattleDefeat, 920);
    } else {
      setTimeout(showBattleMainCommands, 780);
    }
  }

  function handleBattleVictory() {
    var mon = battle.mon;
    player.exp += mon.exp;
    player.gold += mon.gold;

    // Check Level Up(s)!
    var leveledUp = false;
    var unlockedSkillName = '';
    var cls = heroCls();
    while (player.lv < EXP_TABLE.length - 1 && player.exp >= expNeededFor(player.lv)) {
      player.lv++;
      player.maxHp += cls.hpGain;
      player.maxMp += cls.mpGain;
      player.baseAtk += cls.atkGain;
      player.baseDef += cls.defGain;
      player.hp = player.maxHp;
      player.mp = player.maxMp;
      leveledUp = true;
      for (var i = 0; i < cls.skills.length; i++) {
        if (cls.skills[i].unlockLv === player.lv) unlockedSkillName = cls.skills[i].name;
      }
    }

    if (mon.boss) {
      player.bossDefeated = true;
      saveGame(true);
      sfx.victory();
      screenMode = 'ending';
      battle = null;
      setMsg(
        '🏆 擊敗最終魔王「巴爾莫斯」！\n' +
        cls.name + ' 拯救咗成個貓咪王國！（等級 LV.' + player.lv + '）'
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
            player.hp = player.maxHp;
            player.mp = player.maxMp;
            saveGame(true);
            enterExplore('🎉 恭喜通關！村民夾道歡迎凱旋歸來嘅 ' + cls.name + '！');
          }
        },
        {
          label: '✨ 用另一位貓勇者重開新冒險',
          full: true,
          fn: openHeroSelect
        }
      ], true);
      return;
    }

    saveGame(true);
    if (leveledUp) {
      sfx.levelUp();
      setMsg(
        '🎉 擊敗 ' + mon.name + '！獲 ' + mon.exp + ' EXP · ' + mon.gold + 'G！\n' +
        '⭐ 升級至 LV.' + player.lv + '！血魔回滿' +
        (unlockedSkillName ? '，學會【' + unlockedSkillName + '】！' : '，能力大幅提升！')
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
    var lostGold = Math.floor(player.gold * 0.5);
    player.gold -= lostGold;
    player.hp = player.maxHp;
    player.mp = player.maxMp;
    mapId = 'village';
    px = 11;
    py = 4;
    dir = 'down';
    saveGame(true);
    setMsg('😵 眼前一黑… 存檔神父救咗你返喵喵村（跌咗 ' + lostGold + 'G，等級同裝備保留）。');
    showCommands([
      { label: '⛪ 喺教會醒返重新出發', accent: true, full: true, fn: function () { enterExplore('⛪ 神父：「唞夠就再去翡翠原野練功啦！」'); } }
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
     Crisp 16x16 Pixel Tile & Battle Renderer
     ------------------------------------------------------------------------ */
  function drawTile(ch, x, y) {
    // Base ground fill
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

    // Castle dark stone floor for castle '.'
    if (mapId === 'castle' && ch === '.') {
      ctx.fillStyle = '#141824';
      ctx.fillRect(x, y, 16, 16);
      ctx.fillStyle = '#1f2638';
      ctx.fillRect(x + 1, y + 1, 14, 14);
      return;
    }

    // Standard green meadow grass base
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
      // Wild Tall Grass (Encounter Zone!)
      ctx.fillStyle = '#145a28';
      ctx.fillRect(x + 1, y + 2, 14, 12);
      ctx.fillStyle = '#1f873c';
      for (var gx = 2; gx <= 12; gx += 4) {
        ctx.fillRect(x + gx, y + 3, 2, 6);
        ctx.fillRect(x + gx + 1, y + 8, 2, 5);
      }
    } else if (ch === 'T') {
      // Pine Tree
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
    } else if (ch === 'H' || ch === 'I' || ch === 'W' || ch === 'C') {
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
        // Inn Door + Gold INN badge
        ctx.fillStyle = '#5e3a1a';
        ctx.fillRect(x + 4, y + 6, 8, 10);
        ctx.fillStyle = '#f472b6';
        ctx.fillRect(x + 2, y + 1, 12, 5);
        ctx.fillStyle = '#fff';
        ctx.fillRect(x + 6, y + 2, 4, 3);
      } else if (ch === 'W') {
        // Weapon Shop Door + Sword Sign
        ctx.fillStyle = '#5e3a1a';
        ctx.fillRect(x + 4, y + 6, 8, 10);
        ctx.fillStyle = '#f59e0b';
        ctx.fillRect(x + 2, y + 1, 12, 5);
        ctx.fillStyle = '#111';
        ctx.fillRect(x + 4, y + 3, 8, 1);
      } else if (ch === 'C') {
        // Church Door + Golden Cross
        ctx.fillStyle = '#1e3a8a';
        ctx.fillRect(x + 4, y + 7, 8, 9);
        ctx.fillStyle = '#ffd84d';
        ctx.fillRect(x + 7, y + 1, 2, 6);
        ctx.fillRect(x + 5, y + 3, 6, 2);
      }
    }
  }

  function renderTitleCanvas() {
    // Classic starry night over silhouette castle + both cat heroes!
    ctx.fillStyle = '#070b18';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);

    // Twinkling stars
    for (var i = 0; i < 24; i++) {
      var sx = (i * 47 + 13) % VIEW_W;
      var sy = (i * 29 + 9) % 92;
      ctx.fillStyle = Math.floor(animTick * 4 + i) % 3 === 0 ? '#ffd84d' : '#ffffff';
      ctx.fillRect(sx, sy, 2, 2);
    }

    // Horizon meadow & distant castle silhouette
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

    // Draw both original cat heroes side-by-side in crisp 3x pixel scale!
    var bob = Math.floor(animTick * 4) % 2;
    ctx.drawImage(SPRITES['hero_swordsman_' + bob], 54, 96, 48, 48);
    ctx.drawImage(SPRITES['hero_fighter_' + (1 - bob)], 138, 96, 48, 48);

    // Pixel Title Banner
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
    ctx.fillText('CHUICAT RETRO PIXEL RPG', VIEW_W / 2, 42);

    // Hero Name Labels
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 9px monospace, sans-serif';
    ctx.fillText('奶黃包 (劍士)', 78, 158);
    ctx.fillText('隨貓隨影 (格鬥)', 162, 158);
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

    // Draw NPCs with subtle idle bob
    var npcBob = Math.floor(animTick * 2.5) % 2;
    for (var n = 0; n < map.npcs.length; n++) {
      var npc = map.npcs[n];
      ctx.drawImage(SPRITES[npc.sprite], npc.x * TILE - camX, npc.y * TILE - camY - npcBob, 16, 16);
    }

    // Draw 4-Direction Player Hero Sprite (matching 6-view turnaround sheets!)
    var dirKey = (dir === 'up') ? 'up' : ((dir === 'left' || dir === 'right') ? 'side' : 'down');
    var hSp = SPRITES['hero_' + player.classId + '_' + dirKey + '_' + walkFrame] || SPRITES['hero_' + player.classId + '_0'];
    var hx = px * TILE - camX;
    var hy = py * TILE - camY;
    if (dir === 'right') {
      ctx.save();
      ctx.translate(hx + 16, hy);
      ctx.scale(-1, 1);
      ctx.drawImage(hSp, 0, 0, 16, 16);
      ctx.restore();
    } else {
      ctx.drawImage(hSp, hx, hy, 16, 16);
    }

    // Signpost hints in village so player spots Inn / Shop / Church / North Exit immediately
    if (mapId === 'village') {
      ctx.font = 'bold 8px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#05070c';
      ctx.fillRect(28 - camX, 2 - camY, 32, 11);
      ctx.fillRect(156 - camX, 2 - camY, 32, 11);
      ctx.fillRect(28 - camX, 82 - camY, 32, 11);
      ctx.fillStyle = '#ffd84d';
      ctx.fillText('宿屋', 44 - camX, 10 - camY);
      ctx.fillText('教會', 172 - camX, 10 - camY);
      ctx.fillText('武器店', 44 - camX, 90 - camY);
    }
  }

  function renderBattleCanvas() {
    var mon = battle.mon;
    ctx.fillStyle = '#06080f';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);

    // Classic DQ First-Person Battle Scenic Backdrop Window
    ctx.fillStyle = mon.bg;
    ctx.fillRect(8, 8, VIEW_W - 16, VIEW_H - 16);

    // Retro horizon floor stripes
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fillRect(8, 118, VIEW_W - 16, VIEW_H - 126);
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(8, 118, VIEW_W - 16, 2);

    // Stars or Castle Torches in battle backdrop
    for (var i = 0; i < 12; i++) {
      ctx.fillStyle = mon.boss ? '#fb7185' : 'rgba(255,255,255,0.45)';
      ctx.fillRect(18 + (i * 19) % (VIEW_W - 36), 16 + (i * 13) % 52, 2, 2);
    }

    // White retro frame around battle viewport
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.strokeRect(8, 8, VIEW_W - 16, VIEW_H - 16);

    // Monster Sprite with Breathing Bounce + Hit Flash
    var sp = SPRITES['mon_' + mon.id];
    var drawVisible = !(battle.hitFlash > 0 && Math.floor(battle.hitFlash * 28) % 2 === 0);
    if (sp && drawVisible && battle.hp > 0) {
      var bounce = Math.round(Math.sin(animTick * 4.5) * 3);
      var mx = Math.floor((VIEW_W - sp.width) / 2);
      var my = Math.floor(114 - sp.height) + bounce;
      // Ground shadow
      ctx.fillStyle = 'rgba(0,0,0,0.42)';
      ctx.fillRect(mx + 8, 118, sp.width - 16, 6);
      ctx.drawImage(sp, mx, my);
    }

    // Monster Name + Crisp Pixel HP Bar at top of battle screen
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

    // Mini Hero Avatar Badge in bottom-left corner of battle scene
    var hSp = SPRITES['hero_' + player.classId + '_0'];
    if (hSp) {
      ctx.fillStyle = 'rgba(5,7,12,0.75)';
      ctx.fillRect(14, 132, 28, 28);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(14, 132, 28, 28);
      ctx.drawImage(hSp, 16, 134, 24, 24);
    }

    // Pixel Spell / Slash VFX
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
        for (var h = 0; h < 8; h++) {
          ctx.fillStyle = h % 2 === 0 ? '#4ade80' : '#ffffff';
          ctx.fillRect(16 + (h * 4), 154 - p * 30 - (h % 3) * 6, 4, 4);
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

    // Typewriter progression
    if (msgShown < msgFull.length) {
      msgShown = Math.min(msgFull.length, msgShown + dt * 52);
      msgTextEl.textContent = msgFull.slice(0, Math.floor(msgShown));
      if (msgShown >= msgFull.length && msgDoneCb) {
        msgCaretEl.hidden = false;
      }
    }

    if (flashTimer > 0) flashTimer = Math.max(0, flashTimer - dt);
    if (shakeTimer > 0) shakeTimer = Math.max(0, shakeTimer - dt);
    if (battle && battle.hitFlash > 0) battle.hitFlash = Math.max(0, battle.hitFlash - dt);
    if (spellFx && spellFx.timer > 0) spellFx.timer = Math.max(0, spellFx.timer - dt);

    // Held D-pad / keyboard continuous grid stepping
    if (moveCooldown > 0) moveCooldown -= dt;
    if (heldDir && screenMode === 'explore' && moveCooldown <= 0) {
      tryMove(heldDir);
      moveCooldown = 0.165;
    }

    // Render Upper Pixel Canvas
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

  // Desktop keyboard support (Arrow / WASD / Z / Enter / X / Esc)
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

  // Strict mobile anti-zoom & anti-scroll guards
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
  openTitleScreen();
  requestAnimationFrame(tick);
})();
