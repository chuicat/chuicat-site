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
  var TILE = 48;
  var VIEW_W = 720; // 15 HD tiles
  var VIEW_H = 528; // 11 HD tiles
  var MAX_PARTY = 3;

  /* ------------------------------------------------------------------------
     DOM Elements & Retina HD Canvas Scaling
     ------------------------------------------------------------------------ */
  var canvas = document.getElementById('gameCanvas');
  var ctx = canvas.getContext('2d');
  var canvasDpr = 1;

  function setupRetinaCanvas() {
    canvasDpr = Math.min(window.devicePixelRatio || 1, 2.5);
    canvas.width = Math.round(VIEW_W * canvasDpr);
    canvas.height = Math.round(VIEW_H * canvasDpr);
    ctx.setTransform(canvasDpr, 0, 0, canvasDpr, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
  }
  setupRetinaCanvas();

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
     Retina HD-2D Illustrated Character, NPC & Monster Renderers
     Faithful to both 6-view turnaround sheets (奶黃包 + 隨貓隨影)
     ------------------------------------------------------------------------ */
  function buildSprites() {
    // All characters, NPCs, tiles & monsters are rendered natively at Retina HD!
  }

  function drawRoundedRect(c, x, y, w, h, r) {
    var rad = Math.min(r, w / 2, h / 2);
    c.beginPath();
    c.moveTo(x + rad, y);
    c.lineTo(x + w - rad, y);
    c.quadraticCurveTo(x + w, y, x + w, y + rad);
    c.lineTo(x + w, y + h - rad);
    c.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    c.lineTo(x + rad, y + h);
    c.quadraticCurveTo(x, y + h, x, y + h - rad);
    c.lineTo(x, y + rad);
    c.quadraticCurveTo(x, y, x + rad, y);
    c.closePath();
  }

  function drawHdHero(c, classId, facing, frame, cx, cy, size) {
    var s = size / 48;
    var bob = frame ? -2.2 : 0;
    var legOff = frame ? 2.6 : -1.5;

    c.save();
    c.translate(cx, cy + bob * s);
    c.scale(s, s);
    if (facing === 'right') c.scale(-1, 1);

    // Soft ground shadow
    c.fillStyle = 'rgba(0, 0, 0, 0.34)';
    c.beginPath();
    c.ellipse(0, 19 - bob, 14, 4.5, 0, 0, Math.PI * 2);
    c.fill();

    var isBack = (facing === 'up');
    var isSide = (facing === 'left' || facing === 'right');

    if (classId === 'fighter') {
      // ====== 隨貓隨影：招牌鮮黃色毛氈格鬥貓（跟足6視角設定圖：純黑耳背、粗直黑眉、ω嘴、黑鬍鬚） ======
      // Curly yellow felt tail
      c.strokeStyle = '#19140e';
      c.lineWidth = 6.2;
      c.lineCap = 'round';
      c.beginPath();
      if (isSide) {
        c.moveTo(8, 10); c.quadraticCurveTo(18, 9, 17, 1);
      } else if (isBack) {
        c.moveTo(0, 11); c.quadraticCurveTo(6, 10, 5, 3);
      } else {
        c.moveTo(9, 11); c.quadraticCurveTo(17, 8, 15, 2);
      }
      c.stroke();
      c.strokeStyle = '#f2b824';
      c.lineWidth = 3.6;
      c.stroke();

      // Stubby felt feet
      c.fillStyle = '#e5a71a';
      c.strokeStyle = '#19140e';
      c.lineWidth = 1.9;
      c.beginPath(); c.ellipse(-5.5, 16.5 + legOff * 0.4, 4.2, 3.2, 0, 0, Math.PI * 2); c.fill(); c.stroke();
      c.beginPath(); c.ellipse(5.5, 16.5 - legOff * 0.4, 4.2, 3.2, 0, 0, Math.PI * 2); c.fill(); c.stroke();

      // Plush yellow felt body
      var bodyG = c.createRadialGradient(-3, 4, 2, 0, 9, 14);
      bodyG.addColorStop(0, '#ffe066');
      bodyG.addColorStop(0.65, '#f5bc2c');
      bodyG.addColorStop(1, '#cf8f12');
      c.fillStyle = bodyG;
      drawRoundedRect(c, -9.5, 1, 19, 15.5, 7);
      c.fill();
      c.stroke();

      // Red martial-arts sash & fluttering tie
      c.fillStyle = '#dc2626';
      drawRoundedRect(c, -9.8, 7.5, 19.6, 4.2, 2);
      c.fill();
      c.stroke();
      c.fillStyle = '#ffd84d';
      c.beginPath(); c.arc(0, 9.6, 2, 0, Math.PI * 2); c.fill();

      // Arms with red fighter wraps
      c.fillStyle = '#f5bc2c';
      c.beginPath(); c.ellipse(-11, 7.5 - legOff * 0.4, 3.6, 5.2, 0.25, 0, Math.PI * 2); c.fill(); c.stroke();
      c.beginPath(); c.ellipse(11, 7.5 + legOff * 0.4, 3.6, 5.2, -0.25, 0, Math.PI * 2); c.fill(); c.stroke();
      c.fillStyle = '#ef4444';
      c.beginPath(); c.arc(-11.5, 10.5 - legOff * 0.4, 2.7, 0, Math.PI * 2); c.fill(); c.stroke();
      c.beginPath(); c.arc(11.5, 10.5 + legOff * 0.4, 2.7, 0, Math.PI * 2); c.fill(); c.stroke();

      // Ears (Signature SOLID JET-BLACK ear backs & rims!)
      c.fillStyle = '#19140e';
      c.beginPath(); c.moveTo(-12, -9); c.quadraticCurveTo(-13, -21, -4, -14); c.closePath(); c.fill();
      c.beginPath(); c.moveTo(12, -9); c.quadraticCurveTo(13, -21, 4, -14); c.closePath(); c.fill();
      if (!isBack) {
        c.fillStyle = '#f7c844';
        c.beginPath(); c.moveTo(-10.2, -10.5); c.quadraticCurveTo(-10.5, -17.5, -5.8, -13.5); c.closePath(); c.fill();
        c.beginPath(); c.moveTo(10.2, -10.5); c.quadraticCurveTo(10.5, -17.5, 5.8, -13.5); c.closePath(); c.fill();
      }

      // Big round yellow felt head
      var headG = c.createRadialGradient(-4, -11, 2, 0, -7, 16);
      headG.addColorStop(0, '#ffe478');
      headG.addColorStop(0.7, '#f5bc2c');
      headG.addColorStop(1, '#d19114');
      c.fillStyle = headG;
      c.strokeStyle = '#19140e';
      c.lineWidth = 2;
      c.beginPath();
      c.ellipse(0, -7.5, 14, 11.2, 0, 0, Math.PI * 2);
      c.fill();
      c.stroke();

      // Signature 3 straight black whiskers per cheek!
      c.strokeStyle = '#14110c';
      c.lineWidth = 1.5;
      if (isSide) {
        [-1, 0, 1].forEach(function (w) {
          c.beginPath(); c.moveTo(-6, -4.5 + w * 2.2); c.lineTo(-15.5, -5.2 + w * 3.1); c.stroke();
        });
      } else {
        [-1, 0, 1].forEach(function (w) {
          c.beginPath(); c.moveTo(-10.5, -5 + w * 2.2); c.lineTo(-18.5, -5.8 + w * 3); c.stroke();
          c.beginPath(); c.moveTo(10.5, -5 + w * 2.2); c.lineTo(18.5, -5.8 + w * 3); c.stroke();
        });
      }

      if (!isBack) {
        var fx = isSide ? -4.5 : 0;
        // Signature BOLD STRAIGHT BLACK EYEBROWS!
        c.strokeStyle = '#14110c';
        c.lineWidth = 2.6;
        c.lineCap = 'round';
        if (isSide) {
          c.beginPath(); c.moveTo(-10.5, -11.5); c.lineTo(-4.5, -11.2); c.stroke();
          c.fillStyle = '#14110c';
          c.beginPath(); c.arc(-7.5, -8, 1.8, 0, Math.PI * 2); c.fill();
          c.lineWidth = 1.8;
          c.beginPath(); c.arc(-11, -3.5, 2.2, 0.2, Math.PI - 0.1); c.stroke();
        } else {
          c.beginPath(); c.moveTo(-9.5, -11.2); c.lineTo(-3.2, -10.8); c.stroke();
          c.beginPath(); c.moveTo(3.2, -10.8); c.lineTo(9.5, -11.2); c.stroke();
          // Glossy dot eyes
          c.fillStyle = '#14110c';
          c.beginPath(); c.arc(-5.6 + fx, -7.8, 1.7, 0, Math.PI * 2); c.fill();
          c.beginPath(); c.arc(5.6 + fx, -7.8, 1.7, 0, Math.PI * 2); c.fill();
          // Signature cheeky ω (:3) mouth!
          c.lineWidth = 2.0;
          c.beginPath();
          c.arc(-2.5, -3.8, 2.5, 0.15, Math.PI - 0.1);
          c.arc(2.5, -3.8, 2.5, 0.1, Math.PI - 0.15);
          c.stroke();
        }
      }
    } else if (classId === 'swordsman') {
      // ====== 勇者奶黃包：純白短毛貓劍士（跟足6視角設定圖：雪白毛、粉紅耳、綠金大眼、紅披風、藍勇者裝＋銀寶劍） ======
      // Flowing crimson hero cape behind
      c.fillStyle = '#dc2626';
      c.strokeStyle = '#19140e';
      c.lineWidth = 1.9;
      c.beginPath();
      c.moveTo(-10, 0);
      c.lineTo(10, 0);
      c.lineTo(14.5, 16.5);
      c.quadraticCurveTo(0, 19, -14.5, 16.5);
      c.closePath();
      c.fill();
      c.stroke();

      // White tail peeking
      c.strokeStyle = '#19140e';
      c.lineWidth = 5.4;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(8, 12); c.quadraticCurveTo(17, 10, 16, 3);
      c.stroke();
      c.strokeStyle = '#fffdf7';
      c.lineWidth = 3.2;
      c.stroke();

      // Boots / paws
      c.fillStyle = '#fffdf7';
      c.strokeStyle = '#19140e';
      c.lineWidth = 1.8;
      c.beginPath(); c.ellipse(-5, 16.8 + legOff * 0.4, 3.8, 2.8, 0, 0, Math.PI * 2); c.fill(); c.stroke();
      c.beginPath(); c.ellipse(5, 16.8 - legOff * 0.4, 3.8, 2.8, 0, 0, Math.PI * 2); c.fill(); c.stroke();

      // Royal blue hero tunic
      if (!isBack) {
        var tunG = c.createLinearGradient(0, 1, 0, 16);
        tunG.addColorStop(0, '#3b82f6');
        tunG.addColorStop(1, '#1d4ed8');
        c.fillStyle = tunG;
        drawRoundedRect(c, -8.8, 1.5, 17.6, 14, 5.5);
        c.fill();
        c.stroke();
        // Gold belt + buckle
        c.fillStyle = '#ffd84d';
        c.fillRect(-8.5, 9, 17, 3);
        c.strokeRect(-8.5, 9, 17, 3);
      }

      // Gleaming Hero Sword held at right side!
      c.save();
      c.translate(isBack ? 11 : 13.5, 5 - legOff * 0.35);
      c.rotate(frame ? 0.14 : -0.08);
      var bladeG = c.createLinearGradient(-2, -16, 2, -16);
      bladeG.addColorStop(0, '#ffffff');
      bladeG.addColorStop(0.5, '#cbd5e1');
      bladeG.addColorStop(1, '#64748b');
      c.fillStyle = bladeG;
      c.strokeStyle = '#19140e';
      c.lineWidth = 1.5;
      c.beginPath();
      c.moveTo(0, -18); c.lineTo(2.8, -13); c.lineTo(2.4, 1); c.lineTo(-2.4, 1); c.lineTo(-2.8, -13);
      c.closePath();
      c.fill(); c.stroke();
      // Gold crossguard & pommel
      c.fillStyle = '#ffd84d';
      drawRoundedRect(c, -5, 0, 10, 3, 1.2); c.fill(); c.stroke();
      c.fillStyle = '#92400e';
      c.fillRect(-1.5, 3, 3, 4.5); c.strokeRect(-1.5, 3, 3, 4.5);
      c.restore();

      // Pointed white cat ears + soft pink inner ears
      c.fillStyle = '#fffdf7';
      c.strokeStyle = '#19140e';
      c.lineWidth = 1.9;
      c.beginPath(); c.moveTo(-11, -10); c.lineTo(-13, -22); c.lineTo(-3, -15); c.closePath(); c.fill(); c.stroke();
      c.beginPath(); c.moveTo(11, -10); c.lineTo(13, -22); c.lineTo(3, -15); c.closePath(); c.fill(); c.stroke();
      if (!isBack) {
        c.fillStyle = '#f9a8d4';
        c.beginPath(); c.moveTo(-9.5, -11.5); c.lineTo(-11, -18.5); c.lineTo(-5, -14.2); c.closePath(); c.fill();
        c.beginPath(); c.moveTo(9.5, -11.5); c.lineTo(11, -18.5); c.lineTo(5, -14.2); c.closePath(); c.fill();
      }

      // Silky snow-white head
      var wHead = c.createRadialGradient(-3, -11, 2, 0, -7, 15);
      wHead.addColorStop(0, '#ffffff');
      wHead.addColorStop(0.75, '#fbf9f3');
      wHead.addColorStop(1, '#e2dfd5');
      c.fillStyle = wHead;
      c.beginPath();
      c.ellipse(0, -7.5, 13.2, 10.6, 0, 0, Math.PI * 2);
      c.fill();
      c.stroke();

      if (!isBack) {
        // Luminous yellow-green domestic cat eyes with crisp specular catchlights!
        if (isSide) {
          c.fillStyle = '#a3b820';
          c.beginPath(); c.ellipse(-6.5, -8.2, 2.8, 3.1, 0, 0, Math.PI * 2); c.fill(); c.stroke();
          c.fillStyle = '#111';
          c.beginPath(); c.ellipse(-7, -8.2, 1.3, 2, 0, 0, Math.PI * 2); c.fill();
          c.fillStyle = '#fff';
          c.beginPath(); c.arc(-7.6, -9.3, 1.0, 0, Math.PI * 2); c.fill();
          // Pink nose
          c.fillStyle = '#fb7185';
          c.beginPath(); c.arc(-11.5, -5.2, 1.7, 0, Math.PI * 2); c.fill();
        } else {
          [-5.2, 5.2].forEach(function (ex) {
            c.fillStyle = '#b4c425';
            c.beginPath(); c.ellipse(ex, -8.2, 2.9, 3.1, 0, 0, Math.PI * 2); c.fill();
            c.lineWidth = 1.4; c.stroke();
            c.fillStyle = '#14120d';
            c.beginPath(); c.ellipse(ex, -8.1, 1.4, 2.0, 0, 0, Math.PI * 2); c.fill();
            c.fillStyle = '#ffffff';
            c.beginPath(); c.arc(ex - 0.9, -9.3, 1.0, 0, Math.PI * 2); c.fill();
          });
          // Delicate rosy cheeks & pink nose + smile
          c.fillStyle = 'rgba(249, 168, 212, 0.45)';
          c.beginPath(); c.ellipse(-9.2, -5.2, 2.5, 1.4, 0, 0, Math.PI * 2); c.fill();
          c.beginPath(); c.ellipse(9.2, -5.2, 2.5, 1.4, 0, 0, Math.PI * 2); c.fill();
          c.fillStyle = '#fb7185';
          c.beginPath(); c.moveTo(-2, -5.6); c.lineTo(2, -5.6); c.lineTo(0, -3.6); c.closePath(); c.fill();
          c.strokeStyle = '#19140e'; c.lineWidth = 1.4;
          c.beginPath(); c.moveTo(-3.2, -2.5); c.quadraticCurveTo(0, -0.8, 3.2, -2.5); c.stroke();
        }
      }
    } else if (classId === 'mage') {
      // ====== 賓士法師「墨墨」：黑白賓士貓 + 星空紫尖帽 + 發光水晶魔杖 ======
      c.fillStyle = '#581c87';
      c.strokeStyle = '#141118';
      c.lineWidth = 1.9;
      c.beginPath();
      c.moveTo(-9, 1); c.lineTo(9, 1); c.lineTo(13, 17); c.lineTo(-13, 17); c.closePath();
      c.fill(); c.stroke();
      // Gold robe trim
      c.fillStyle = '#ffd84d';
      c.fillRect(-2, 2, 4, 14);

      // Glowing Cyan Crystal Staff
      c.strokeStyle = '#78350f'; c.lineWidth = 3;
      c.beginPath(); c.moveTo(13, 16); c.lineTo(13, -12); c.stroke();
      c.fillStyle = '#38bdf8'; c.strokeStyle = '#ffffff'; c.lineWidth = 1.4;
      c.beginPath(); c.arc(13, -14, 4.5, 0, Math.PI * 2); c.fill(); c.stroke();

      // Tuxedo Black & White Head
      c.fillStyle = '#1e2433'; c.strokeStyle = '#090b10'; c.lineWidth = 1.9;
      c.beginPath(); c.ellipse(0, -6.5, 12.2, 9.8, 0, 0, Math.PI * 2); c.fill(); c.stroke();
      if (!isBack) {
        c.fillStyle = '#ffffff';
        c.beginPath(); c.ellipse(0, -2.5, 7.5, 5.2, 0, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#ffd84d';
        c.beginPath(); c.arc(-4.6, -7.2, 2.3, 0, Math.PI * 2); c.fill();
        c.beginPath(); c.arc(4.6, -7.2, 2.3, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#111';
        c.beginPath(); c.arc(-4.6, -7.2, 1.1, 0, Math.PI * 2); c.fill();
        c.beginPath(); c.arc(4.6, -7.2, 1.1, 0, Math.PI * 2); c.fill();
      }

      // Starry Purple Wizard Hat!
      c.fillStyle = '#7e22ce'; c.strokeStyle = '#141118'; c.lineWidth = 1.8;
      c.beginPath(); c.ellipse(0, -13.5, 16, 4.2, 0, 0, Math.PI * 2); c.fill(); c.stroke();
      c.beginPath(); c.moveTo(-10, -14); c.lineTo(2, -28); c.lineTo(10, -14); c.closePath(); c.fill(); c.stroke();
      c.fillStyle = '#ffd84d';
      c.beginPath(); c.arc(0, -19, 2.2, 0, Math.PI * 2); c.fill();
    } else {
      // ====== 三花僧侶「花花」：三花貓 + 金色天使光環 + 白金聖職袍 + 聖光杖 ======
      c.fillStyle = '#fff9eb'; c.strokeStyle = '#19140e'; c.lineWidth = 1.9;
      c.beginPath(); c.moveTo(-9, 1); c.lineTo(9, 1); c.lineTo(13, 17); c.lineTo(-13, 17); c.closePath(); c.fill(); c.stroke();
      c.fillStyle = '#f59e0b';
      c.fillRect(-9, 13, 18, 3);
      c.fillStyle = '#fbbf24';
      c.fillRect(-2, 2, 4, 11);

      // Golden Cleric Staff
      c.strokeStyle = '#b45309'; c.lineWidth = 2.8;
      c.beginPath(); c.moveTo(13, 16); c.lineTo(13, -11); c.stroke();
      c.strokeStyle = '#ffd84d'; c.lineWidth = 2.4;
      c.beginPath(); c.arc(13, -14, 4.2, 0, Math.PI * 2); c.stroke();

      // Calico Ears & Head
      c.fillStyle = '#f97316'; c.strokeStyle = '#19140e'; c.lineWidth = 1.8;
      c.beginPath(); c.moveTo(-11, -10); c.lineTo(-13, -21); c.lineTo(-3, -14); c.closePath(); c.fill(); c.stroke();
      c.fillStyle = '#1e2433';
      c.beginPath(); c.moveTo(11, -10); c.lineTo(13, -21); c.lineTo(3, -14); c.closePath(); c.fill(); c.stroke();

      c.fillStyle = '#fffdf7';
      c.beginPath(); c.ellipse(0, -7, 12.6, 10, 0, 0, Math.PI * 2); c.fill(); c.stroke();
      // Calico forehead patches
      c.fillStyle = '#f97316';
      c.beginPath(); c.arc(-7.5, -12, 4.5, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#1e2433';
      c.beginPath(); c.arc(7.5, -12, 4.2, 0, Math.PI * 2); c.fill();

      if (!isBack) {
        c.fillStyle = '#14120d';
        c.beginPath(); c.arc(-4.8, -7, 2.2, 0, Math.PI * 2); c.fill();
        c.beginPath(); c.arc(4.8, -7, 2.2, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#fff';
        c.beginPath(); c.arc(-5.5, -7.8, 0.9, 0, Math.PI * 2); c.fill();
        c.beginPath(); c.arc(4.1, -7.8, 0.9, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#fb7185';
        c.beginPath(); c.arc(0, -4.4, 1.5, 0, Math.PI * 2); c.fill();
      }
      // Floating Golden Halo!
      c.strokeStyle = '#ffd84d';
      c.lineWidth = 2.4;
      c.beginPath(); c.ellipse(0, -22, 9.5, 2.8, 0, 0, Math.PI * 2); c.stroke();
    }

    c.restore();
  }

  function drawHdNpc(c, spriteKey, cx, cy, size) {
    if (spriteKey === 'npc_boss') {
      drawHdMonster(c, 'boss', cx, cy - 4, (size / 48) * 0.34);
      return;
    }
    var s = size / 48;
    var cfgMap = {
      npc_inn:    { fur: '#fffdf7', robe: '#f472b6', trim: '#ffffff', prop: '🛏' },
      npc_shop:   { fur: '#94a3b8', robe: '#92400e', trim: '#ffd84d', prop: '⚒' },
      npc_priest: { fur: '#fffdf7', robe: '#1d4ed8', trim: '#ffd84d', prop: '✝' },
      npc_elder:  { fur: '#e2e8f0', robe: '#15803d', trim: '#fde047', prop: '🌿' },
      npc_guild:  { fur: '#fb923c', robe: '#16a34a', trim: '#ffd84d', prop: '🍺' }
    };
    var cfg = cfgMap[spriteKey] || cfgMap.npc_elder;

    c.save();
    c.translate(cx, cy);
    c.scale(s, s);

    c.fillStyle = 'rgba(0,0,0,0.3)';
    c.beginPath(); c.ellipse(0, 18, 13, 4, 0, 0, Math.PI * 2); c.fill();

    // Robe body
    c.fillStyle = cfg.robe;
    c.strokeStyle = '#181410';
    c.lineWidth = 1.9;
    drawRoundedRect(c, -10, 1, 20, 16, 6); c.fill(); c.stroke();
    c.fillStyle = cfg.trim;
    c.fillRect(-3, 2, 6, 14);

    // Ears + Head
    c.fillStyle = cfg.fur;
    c.beginPath(); c.moveTo(-10, -10); c.lineTo(-12, -20); c.lineTo(-3, -14); c.closePath(); c.fill(); c.stroke();
    c.beginPath(); c.moveTo(10, -10); c.lineTo(12, -20); c.lineTo(3, -14); c.closePath(); c.fill(); c.stroke();
    c.beginPath(); c.ellipse(0, -7, 12, 9.5, 0, 0, Math.PI * 2); c.fill(); c.stroke();

    // Cute Eyes & Smile
    c.fillStyle = '#181410';
    c.beginPath(); c.arc(-4.5, -7.5, 2.1, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.arc(4.5, -7.5, 2.1, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#fff';
    c.beginPath(); c.arc(-5.1, -8.2, 0.8, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.arc(3.9, -8.2, 0.8, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#fb7185';
    c.beginPath(); c.arc(0, -4.6, 1.6, 0, Math.PI * 2); c.fill();

    // Priest golden mitre / Guild ribbon
    if (spriteKey === 'npc_priest') {
      c.fillStyle = '#ffd84d';
      c.beginPath(); c.moveTo(-6, -15); c.lineTo(0, -25); c.lineTo(6, -15); c.closePath(); c.fill(); c.stroke();
    } else if (spriteKey === 'npc_guild') {
      c.fillStyle = '#ffd84d';
      c.beginPath(); c.arc(13, 5, 5, 0, Math.PI * 2); c.fill(); c.stroke();
      c.fillStyle = '#ffffff';
      c.fillRect(10, 0, 6, 3);
    }
    c.restore();
  }

  function drawHdMonster(c, monId, cx, cy, scale) {
    var sc = scale || 1;
    c.save();
    c.translate(cx, cy);
    c.scale(sc, sc);

    if (monId === 'slime') {
      // ====== 果凍水滴怪（高清晶瑩果凍漸層＋高光反光） ======
      c.fillStyle = 'rgba(0, 0, 0, 0.42)';
      c.beginPath(); c.ellipse(0, 64, 62, 16, 0, 0, Math.PI * 2); c.fill();

      var sg = c.createRadialGradient(-22, -16, 8, 0, 14, 78);
      sg.addColorStop(0, '#bae6fd');
      sg.addColorStop(0.45, '#38bdf8');
      sg.addColorStop(0.85, '#0284c7');
      sg.addColorStop(1, '#075985');
      c.fillStyle = sg;
      c.strokeStyle = '#0c1f36';
      c.lineWidth = 4.5;
      c.beginPath();
      c.moveTo(0, -78);
      c.bezierCurveTo(22, -40, 74, -8, 66, 36);
      c.bezierCurveTo(60, 68, -60, 68, -66, 36);
      c.bezierCurveTo(-74, -8, -22, -40, 0, -78);
      c.closePath();
      c.fill(); c.stroke();

      // Glossy gel specular shine
      c.fillStyle = 'rgba(255, 255, 255, 0.55)';
      c.beginPath(); c.ellipse(-26, -12, 12, 22, 0.35, 0, Math.PI * 2); c.fill();
      c.beginPath(); c.arc(-16, -42, 6, 0, Math.PI * 2); c.fill();

      // Big expressive DQ-inspired eyes & cheeky grin
      [-21, 21].forEach(function (ex) {
        c.fillStyle = '#ffffff'; c.strokeStyle = '#0c1f36'; c.lineWidth = 3.2;
        c.beginPath(); c.ellipse(ex, 8, 12, 14, 0, 0, Math.PI * 2); c.fill(); c.stroke();
        c.fillStyle = '#0c1f36';
        c.beginPath(); c.arc(ex, 10, 6.5, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#ffffff';
        c.beginPath(); c.arc(ex - 3, 6, 3, 0, Math.PI * 2); c.fill();
      });
      c.strokeStyle = '#e11d48'; c.lineWidth = 5; c.lineCap = 'round';
      c.beginPath(); c.arc(0, 24, 20, 0.18 * Math.PI, 0.82 * Math.PI); c.stroke();
    } else if (monId === 'ratKnight') {
      // ====== 鐵盔老鼠兵（反光鋼盔＋紅翎＋長矛圓盾） ======
      c.fillStyle = 'rgba(0, 0, 0, 0.45)';
      c.beginPath(); c.ellipse(0, 68, 60, 15, 0, 0, Math.PI * 2); c.fill();

      // Gleaming Spear
      c.strokeStyle = '#78350f'; c.lineWidth = 7;
      c.beginPath(); c.moveTo(58, 64); c.lineTo(58, -74); c.stroke();
      c.fillStyle = '#e2e8f0'; c.strokeStyle = '#1e293b'; c.lineWidth = 3;
      c.beginPath(); c.moveTo(58, -98); c.lineTo(72, -68); c.lineTo(44, -68); c.closePath(); c.fill(); c.stroke();

      // Armored torso
      var armG = c.createLinearGradient(-40, 0, 40, 0);
      armG.addColorStop(0, '#475569'); armG.addColorStop(0.5, '#cbd5e1'); armG.addColorStop(1, '#334155');
      c.fillStyle = armG; c.strokeStyle = '#0f172a'; c.lineWidth = 4;
      drawRoundedRect(c, -40, 0, 80, 62, 18); c.fill(); c.stroke();
      c.fillStyle = '#b91c1c';
      c.fillRect(-10, 6, 20, 50);

      // Round Rat Ears
      c.fillStyle = '#94a3b8';
      c.beginPath(); c.arc(-44, -44, 20, 0, Math.PI * 2); c.fill(); c.stroke();
      c.beginPath(); c.arc(44, -44, 20, 0, Math.PI * 2); c.fill(); c.stroke();
      c.fillStyle = '#fda4af';
      c.beginPath(); c.arc(-44, -44, 11, 0, Math.PI * 2); c.fill();
      c.beginPath(); c.arc(44, -44, 11, 0, Math.PI * 2); c.fill();

      // Head + Steel Helmet + Red Plume
      c.fillStyle = '#94a3b8';
      c.beginPath(); c.ellipse(0, -24, 38, 32, 0, 0, Math.PI * 2); c.fill(); c.stroke();
      c.fillStyle = '#dc2626';
      c.beginPath(); c.moveTo(0, -86); c.quadraticCurveTo(22, -72, 10, -52); c.lineTo(-10, -52); c.quadraticCurveTo(-22, -72, 0, -86); c.fill(); c.stroke();
      c.fillStyle = armG;
      c.beginPath(); c.arc(0, -30, 39, Math.PI, 0); c.closePath(); c.fill(); c.stroke();

      // Fierce red eyes & snout
      c.fillStyle = '#ef4444';
      c.beginPath(); c.arc(-15, -20, 5.5, 0, Math.PI * 2); c.fill();
      c.beginPath(); c.arc(15, -20, 5.5, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#fda4af';
      c.beginPath(); c.ellipse(0, -7, 9, 6, 0, 0, Math.PI * 2); c.fill(); c.stroke();

      // Wooden Round Shield
      c.fillStyle = '#92400e'; c.strokeStyle = '#cbd5e1'; c.lineWidth = 5;
      c.beginPath(); c.arc(-46, 30, 28, 0, Math.PI * 2); c.fill(); c.stroke();
      c.fillStyle = '#ffd84d';
      c.beginPath(); c.arc(-46, 30, 9, 0, Math.PI * 2); c.fill();
    } else if (monId === 'fireBat') {
      // ====== 炎尾暗影蝠（紫翼＋紅眼尖牙＋燃火火焰尾） ======
      var flap = Math.sin(animTick * 10) * 14;
      c.fillStyle = 'rgba(0,0,0,0.35)';
      c.beginPath(); c.ellipse(0, 66, 52, 12, 0, 0, Math.PI * 2); c.fill();

      // Animated Flame Tail
      var flameG = c.createRadialGradient(54, 30, 4, 54, 24, 28);
      flameG.addColorStop(0, '#fffbeb');
      flameG.addColorStop(0.45, '#facc15');
      flameG.addColorStop(0.8, '#f97316');
      flameG.addColorStop(1, 'rgba(239, 68, 68, 0)');
      c.fillStyle = flameG;
      c.beginPath(); c.arc(56, 22 + flap * 0.25, 28, 0, Math.PI * 2); c.fill();

      // Spread Leathery Wings
      var wingG = c.createLinearGradient(0, -45, 0, 35);
      wingG.addColorStop(0, '#7e22ce'); wingG.addColorStop(1, '#2e1065');
      c.fillStyle = wingG; c.strokeStyle = '#0f051d'; c.lineWidth = 4;
      // Left wing
      c.beginPath();
      c.moveTo(-22, -6); c.quadraticCurveTo(-76, -56 + flap, -102, -14 + flap);
      c.quadraticCurveTo(-78, 12 + flap, -64, 26 + flap * 0.5);
      c.quadraticCurveTo(-44, 12, -24, 18); c.closePath(); c.fill(); c.stroke();
      // Right wing
      c.beginPath();
      c.moveTo(22, -6); c.quadraticCurveTo(76, -56 + flap, 102, -14 + flap);
      c.quadraticCurveTo(78, 12 + flap, 64, 26 + flap * 0.5);
      c.quadraticCurveTo(44, 12, 24, 18); c.closePath(); c.fill(); c.stroke();

      // Bat body & pointed ears
      c.fillStyle = '#4c1d95';
      c.beginPath(); c.moveTo(-24, -26); c.lineTo(-34, -64); c.lineTo(-8, -36); c.closePath(); c.fill(); c.stroke();
      c.beginPath(); c.moveTo(24, -26); c.lineTo(34, -64); c.lineTo(8, -36); c.closePath(); c.fill(); c.stroke();
      c.beginPath(); c.ellipse(0, -4, 34, 38, 0, 0, Math.PI * 2); c.fill(); c.stroke();

      // Glowing ruby eyes + white fangs
      c.fillStyle = '#ff2a55';
      c.beginPath(); c.ellipse(-13, -12, 7, 8, -0.2, 0, Math.PI * 2); c.fill();
      c.beginPath(); c.ellipse(13, -12, 7, 8, 0.2, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#ffffff';
      c.beginPath(); c.moveTo(-12, 8); c.lineTo(-7, 22); c.lineTo(-2, 8); c.closePath(); c.fill();
      c.beginPath(); c.moveTo(12, 8); c.lineTo(7, 22); c.lineTo(2, 8); c.closePath(); c.fill();
    } else {
      // ====== 最終魔王：暗黑大鼠王「巴爾莫斯」（暗紫氣場＋寶石金冠＋紅披風＋符文大劍） ======
      var auraR = 92 + Math.sin(animTick * 5) * 6;
      var auraG = c.createRadialGradient(0, 0, 24, 0, 0, auraR);
      auraG.addColorStop(0, 'rgba(220, 38, 38, 0.42)');
      auraG.addColorStop(0.6, 'rgba(147, 51, 234, 0.28)');
      auraG.addColorStop(1, 'rgba(0, 0, 0, 0)');
      c.fillStyle = auraG;
      c.beginPath(); c.arc(0, 0, auraR, 0, Math.PI * 2); c.fill();

      c.fillStyle = 'rgba(0,0,0,0.55)';
      c.beginPath(); c.ellipse(0, 74, 78, 18, 0, 0, Math.PI * 2); c.fill();

      // Tattered Royal Crimson Cape
      c.fillStyle = '#991b1b'; c.strokeStyle = '#18050a'; c.lineWidth = 4.5;
      c.beginPath();
      c.moveTo(-54, -8); c.lineTo(54, -8); c.lineTo(84, 72); c.lineTo(42, 62); c.lineTo(0, 76); c.lineTo(-42, 62); c.lineTo(-84, 72);
      c.closePath(); c.fill(); c.stroke();

      // Runic Obsidian Greatsword
      c.save();
      c.translate(72, 16); c.rotate(0.18);
      c.fillStyle = '#1e293b'; c.strokeStyle = '#c084fc'; c.lineWidth = 3.2;
      c.beginPath(); c.moveTo(0, -96); c.lineTo(13, -72); c.lineTo(10, 12); c.lineTo(-10, 12); c.lineTo(-13, -72); c.closePath(); c.fill(); c.stroke();
      c.fillStyle = '#ffd84d'; c.strokeStyle = '#18050a';
      drawRoundedRect(c, -22, 8, 44, 10, 4); c.fill(); c.stroke();
      c.restore();

      // Obsidian Spiked Armor Body
      var bArm = c.createLinearGradient(-48, 0, 48, 0);
      bArm.addColorStop(0, '#1e1b4b'); bArm.addColorStop(0.5, '#581c87'); bArm.addColorStop(1, '#0f172a');
      c.fillStyle = bArm; c.strokeStyle = '#09070f'; c.lineWidth = 4.2;
      drawRoundedRect(c, -48, -6, 96, 72, 20); c.fill(); c.stroke();
      // Gold chest crest
      c.fillStyle = '#ffd84d';
      c.beginPath(); c.moveTo(0, 4); c.lineTo(18, 24); c.lineTo(0, 44); c.lineTo(-18, 24); c.closePath(); c.fill(); c.stroke();

      // Giant Dark Rat Ears & Head
      c.fillStyle = '#334155';
      c.beginPath(); c.arc(-52, -52, 24, 0, Math.PI * 2); c.fill(); c.stroke();
      c.beginPath(); c.arc(52, -52, 24, 0, Math.PI * 2); c.fill(); c.stroke();
      c.fillStyle = '#7f1d1d';
      c.beginPath(); c.arc(-52, -52, 13, 0, Math.PI * 2); c.fill();
      c.beginPath(); c.arc(52, -52, 13, 0, Math.PI * 2); c.fill();

      c.fillStyle = '#334155';
      c.beginPath(); c.ellipse(0, -32, 46, 36, 0, 0, Math.PI * 2); c.fill(); c.stroke();

      // Jewel-Studded Golden Demon Crown!
      c.fillStyle = '#ffd84d'; c.strokeStyle = '#451a03'; c.lineWidth = 3.5;
      c.beginPath();
      c.moveTo(-36, -56); c.lineTo(-42, -92); c.lineTo(-16, -72); c.lineTo(0, -98);
      c.lineTo(16, -72); c.lineTo(42, -92); c.lineTo(36, -56); c.closePath(); c.fill(); c.stroke();
      c.fillStyle = '#ef4444';
      c.beginPath(); c.arc(0, -72, 6.5, 0, Math.PI * 2); c.fill();

      // Blazing Crimson Eyes & Snarling Fangs
      c.fillStyle = '#ff2a2a';
      c.beginPath(); c.ellipse(-18, -32, 9, 6, 0.25, 0, Math.PI * 2); c.fill();
      c.beginPath(); c.ellipse(18, -32, 9, 6, -0.25, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#fffbeb';
      c.beginPath(); c.arc(-18, -32, 3, 0, Math.PI * 2); c.fill();
      c.beginPath(); c.arc(18, -32, 3, 0, Math.PI * 2); c.fill();
      // Fangs
      c.fillStyle = '#ffffff';
      c.beginPath(); c.moveTo(-16, -12); c.lineTo(-10, 2); c.lineTo(-4, -12); c.closePath(); c.fill();
      c.beginPath(); c.moveTo(16, -12); c.lineTo(10, 2); c.lineTo(4, -12); c.closePath(); c.fill();
    }

    c.restore();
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
     Retina HD-2D Map Tiles (48x48), Caterpillar Party & First-Person Battle
     ------------------------------------------------------------------------ */
  function drawTile(ch, x, y, gx, gy) {
    var T = TILE; // 48
    if (ch === 'P' || ch === 'D') {
      // Warm beveled cobblestone road
      var pg = ctx.createLinearGradient(x, y, x, y + T);
      pg.addColorStop(0, '#e5d4b0');
      pg.addColorStop(1, '#c8b083');
      ctx.fillStyle = pg;
      ctx.fillRect(x, y, T, T);

      ctx.strokeStyle = 'rgba(120, 92, 54, 0.32)';
      ctx.lineWidth = 1.5;
      drawRoundedRect(ctx, x + 3, y + 3, 20, 19, 4); ctx.stroke();
      drawRoundedRect(ctx, x + 25, y + 3, 20, 19, 4); ctx.stroke();
      drawRoundedRect(ctx, x + 10, y + 25, 22, 19, 4); ctx.stroke();
      ctx.fillStyle = 'rgba(255, 252, 240, 0.25)';
      ctx.fillRect(x + 5, y + 5, 14, 3);
      ctx.fillRect(x + 27, y + 5, 14, 3);

      if (ch === 'D') {
        // Grand Obsidian Boss Castle Gate Arch
        ctx.fillStyle = '#181024';
        drawRoundedRect(ctx, x + 4, y + 2, T - 8, T - 8, 12);
        ctx.fill();
        ctx.strokeStyle = '#ffd84d';
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.fillStyle = 'rgba(220, 38, 38, 0.35)';
        ctx.beginPath(); ctx.arc(x + T / 2, y + T / 2, 12, 0, Math.PI * 2); ctx.fill();
      }
      return;
    }

    if (ch === '~') {
      // Shimmering turquoise river water
      var wg = ctx.createLinearGradient(x, y, x, y + T);
      wg.addColorStop(0, '#0ea5e9');
      wg.addColorStop(0.5, '#0284c7');
      wg.addColorStop(1, '#0369a1');
      ctx.fillStyle = wg;
      ctx.fillRect(x, y, T, T);

      var wave = Math.sin(animTick * 3.5 + gx * 0.9 + gy * 0.6) * 5;
      ctx.strokeStyle = 'rgba(224, 242, 254, 0.65)';
      ctx.lineWidth = 2.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x + 6 + wave, y + 14); ctx.quadraticCurveTo(x + 18 + wave, y + 10, x + 30 + wave, y + 14);
      ctx.moveTo(x + 14 - wave, y + 34); ctx.quadraticCurveTo(x + 26 - wave, y + 30, x + 40 - wave, y + 34);
      ctx.stroke();
      return;
    }

    if (ch === 'B') {
      // Detailed planked timber bridge over river
      ctx.fillStyle = '#0369a1';
      ctx.fillRect(x, y, T, T);
      var bg = ctx.createLinearGradient(x, y, x + T, y);
      bg.addColorStop(0, '#784421'); bg.addColorStop(0.5, '#a86535'); bg.addColorStop(1, '#6b3a1a');
      ctx.fillStyle = bg;
      ctx.fillRect(x + 2, y, T - 4, T);
      ctx.strokeStyle = 'rgba(42, 20, 6, 0.55)';
      ctx.lineWidth = 2;
      for (var py = 8; py < T; py += 12) {
        ctx.beginPath(); ctx.moveTo(x + 2, y + py); ctx.lineTo(x + T - 2, y + py); ctx.stroke();
      }
      // Side wooden posts & rails
      ctx.fillStyle = '#d99b62';
      ctx.fillRect(x + 1, y, 5, T);
      ctx.fillRect(x + T - 6, y, 5, T);
      ctx.fillStyle = '#5c3012';
      ctx.fillRect(x + 1, y + 4, 6, 6);
      ctx.fillRect(x + T - 7, y + 4, 6, 6);
      return;
    }

    if (ch === '#' || ch === '*') {
      // Chiseled dark obsidian castle masonry
      ctx.fillStyle = '#141826';
      ctx.fillRect(x, y, T, T);
      var stone = ctx.createLinearGradient(x, y, x, y + T);
      stone.addColorStop(0, '#334155');
      stone.addColorStop(1, '#1e293b');
      ctx.fillStyle = stone;
      drawRoundedRect(ctx, x + 2, y + 2, 21, 20, 3); ctx.fill();
      drawRoundedRect(ctx, x + 25, y + 2, 21, 20, 3); ctx.fill();
      drawRoundedRect(ctx, x + 12, y + 25, 24, 21, 3); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.fillRect(x + 4, y + 4, 17, 3);
      ctx.fillRect(x + 27, y + 4, 17, 3);

      if (ch === '*') {
        // Flickering Wall Torch with Warm Radial Halo!
        var flk = Math.sin(animTick * 16 + gx * 2) * 3;
        var tg = ctx.createRadialGradient(x + 24, y + 18, 2, x + 24, y + 18, 36 + flk);
        tg.addColorStop(0, 'rgba(255, 232, 120, 0.85)');
        tg.addColorStop(0.45, 'rgba(249, 115, 22, 0.35)');
        tg.addColorStop(1, 'rgba(249, 115, 22, 0)');
        ctx.fillStyle = tg;
        ctx.beginPath(); ctx.arc(x + 24, y + 18, 36 + flk, 0, Math.PI * 2); ctx.fill();

        ctx.fillStyle = '#78350f';
        drawRoundedRect(ctx, x + 21, y + 22, 6, 18, 2); ctx.fill();
        ctx.fillStyle = '#f97316';
        ctx.beginPath(); ctx.ellipse(x + 24, y + 16, 7, 10 + flk * 0.4, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fef08a';
        ctx.beginPath(); ctx.ellipse(x + 24, y + 18, 3.8, 6, 0, 0, Math.PI * 2); ctx.fill();
      }
      return;
    }

    if (ch === 'K') {
      // Velvet Crimson Royal Carpet with Gold Filigree Trim
      ctx.fillStyle = '#181d2c';
      ctx.fillRect(x, y, T, T);
      var cg = ctx.createLinearGradient(x, y, x + T, y);
      cg.addColorStop(0, '#7f1d1d');
      cg.addColorStop(0.5, '#dc2626');
      cg.addColorStop(1, '#7f1d1d');
      ctx.fillStyle = cg;
      ctx.fillRect(x + 3, y, T - 6, T);
      ctx.fillStyle = '#ffd84d';
      ctx.fillRect(x + 5, y, 3, T);
      ctx.fillRect(x + T - 8, y, 3, T);
      ctx.fillStyle = 'rgba(255, 216, 77, 0.25)';
      ctx.beginPath(); ctx.moveTo(x + 24, y + 12); ctx.lineTo(x + 32, y + 24); ctx.lineTo(x + 24, y + 36); ctx.lineTo(x + 16, y + 24); ctx.closePath(); ctx.fill();
      return;
    }

    if (mapId === 'castle' && ch === '.') {
      // Polished Castle Flagstone Floor
      ctx.fillStyle = '#111522';
      ctx.fillRect(x, y, T, T);
      ctx.fillStyle = '#1b2236';
      drawRoundedRect(ctx, x + 2, y + 2, T - 4, T - 4, 4);
      ctx.fill();
      return;
    }

    // Lush HD Meadow Grass Base
    var mg = ctx.createLinearGradient(x, y, x, y + T);
    mg.addColorStop(0, '#3ab559');
    mg.addColorStop(1, '#2a9445');
    ctx.fillStyle = mg;
    ctx.fillRect(x, y, T, T);
    ctx.fillStyle = 'rgba(134, 239, 172, 0.38)';
    ctx.beginPath(); ctx.arc(x + 12, y + 14, 3, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x + 36, y + 34, 2.5, 0, Math.PI * 2); ctx.fill();

    if (ch === 'f') {
      // Painted Wildflowers
      [[14, 16, '#ffd84d'], [34, 28, '#f472b6'], [22, 36, '#ffffff']].forEach(function (fl) {
        ctx.fillStyle = fl[2];
        for (var a = 0; a < 5; a++) {
          var rad = (a * Math.PI * 2) / 5;
          ctx.beginPath(); ctx.arc(x + fl[0] + Math.cos(rad) * 3.5, y + fl[1] + Math.sin(rad) * 3.5, 2.4, 0, Math.PI * 2); ctx.fill();
        }
        ctx.fillStyle = '#f59e0b';
        ctx.beginPath(); ctx.arc(x + fl[0], y + fl[1], 2.2, 0, Math.PI * 2); ctx.fill();
      });
    } else if (ch === 'G') {
      // Swaying Deep-Jade Wild Tall Grass (Encounter Zone!)
      var sway = Math.sin(animTick * 3 + gx + gy) * 2.5;
      ctx.fillStyle = '#145a28';
      drawRoundedRect(ctx, x + 3, y + 6, T - 6, T - 10, 10);
      ctx.fill();
      ctx.strokeStyle = '#4ade80';
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      for (var bi = 0; bi < 4; bi++) {
        var bx = x + 10 + bi * 9;
        ctx.beginPath();
        ctx.moveTo(bx, y + 40);
        ctx.quadraticCurveTo(bx + sway, y + 24, bx + sway * 1.5, y + 12 + (bi % 2) * 5);
        ctx.stroke();
      }
    } else if (ch === 'T') {
      // Layered 3-Tier Evergreen Pine Tree with Drop Shadow
      ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
      ctx.beginPath(); ctx.ellipse(x + 24, y + 42, 18, 6, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#6b3e1b';
      drawRoundedRect(ctx, x + 19, y + 31, 10, 13, 3); ctx.fill();
      [
        [34, 21, '#14532d'],
        [24, 18, '#166534'],
        [15, 13, '#22c55e']
      ].forEach(function (tier) {
        ctx.fillStyle = tier[2];
        ctx.beginPath();
        ctx.moveTo(x + 24, y + tier[0] - 14);
        ctx.lineTo(x + 24 + tier[1], y + tier[0] + 5);
        ctx.lineTo(x + 24 - tier[1], y + tier[0] + 5);
        ctx.closePath();
        ctx.fill();
      });
    } else if (ch === 'R') {
      // Crisp Terracotta Village Roof Tiles
      var rg = ctx.createLinearGradient(x, y, x, y + T);
      rg.addColorStop(0, '#ef4444');
      rg.addColorStop(0.55, '#dc2626');
      rg.addColorStop(1, '#991b1b');
      ctx.fillStyle = rg;
      ctx.fillRect(x, y + 4, T, T - 4);
      ctx.strokeStyle = 'rgba(255, 230, 200, 0.3)';
      ctx.lineWidth = 2;
      for (var ry = 14; ry < T; ry += 12) {
        ctx.beginPath(); ctx.moveTo(x, y + ry); ctx.lineTo(x + T, y + ry); ctx.stroke();
      }
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.fillRect(x, y + T - 5, T, 5);
    } else if (ch === 'H' || ch === 'I' || ch === 'W' || ch === 'C' || ch === 'L') {
      // Warm Stucco Village Building Facade
      var hg = ctx.createLinearGradient(x, y, x, y + T);
      hg.addColorStop(0, '#fbf3df');
      hg.addColorStop(1, '#e2d1ae');
      ctx.fillStyle = hg;
      ctx.fillRect(x, y, T, T);
      ctx.fillStyle = '#784421';
      ctx.fillRect(x, y + T - 5, T, 5);
      ctx.fillStyle = 'rgba(0,0,0,0.12)';
      ctx.fillRect(x, y, T, 4);

      if (ch === 'H') {
        // Warm Lit Arched Window
        ctx.fillStyle = '#fde047';
        ctx.strokeStyle = '#6b3e1b';
        ctx.lineWidth = 3;
        drawRoundedRect(ctx, x + 13, y + 11, 22, 22, 6);
        ctx.fill(); ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(x + 24, y + 11); ctx.lineTo(x + 24, y + 33);
        ctx.moveTo(x + 13, y + 22); ctx.lineTo(x + 35, y + 22);
        ctx.stroke();
      } else {
        // Timber Door + Colored Shop Banner Signboard
        ctx.fillStyle = ch === 'C' ? '#1e3a8a' : '#6b3e1b';
        ctx.strokeStyle = '#2e1607';
        ctx.lineWidth = 2.5;
        drawRoundedRect(ctx, x + 12, y + 18, 24, 27, 6);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#ffd84d';
        ctx.beginPath(); ctx.arc(x + 31, y + 32, 2.3, 0, Math.PI * 2); ctx.fill();

        var signColors = { I: '#ec4899', W: '#f59e0b', C: '#2563eb', L: '#16a34a' };
        var signIcons  = { I: '🏨', W: '⚔', C: '✝', L: '🍺' };
        ctx.fillStyle = signColors[ch] || '#f59e0b';
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        drawRoundedRect(ctx, x + 6, y + 2, 36, 15, 5);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 11px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(signIcons[ch] || '★', x + 24, y + 10);
        ctx.textBaseline = 'alphabetic';
      }
    }
  }

  function renderTitleCanvas() {
    // Rich Starry Twilight Sky + Glowing Crescent Moon + Castle Silhouette + All 4 HD Cat Heroes!
    var sky = ctx.createLinearGradient(0, 0, 0, VIEW_H);
    sky.addColorStop(0, '#070e24');
    sky.addColorStop(0.48, '#142b57');
    sky.addColorStop(0.72, '#2d3b6b');
    sky.addColorStop(1, '#14532d');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);

    // Twinkling HD stars
    for (var i = 0; i < 36; i++) {
      var sx = (i * 139 + 31) % VIEW_W;
      var sy = (i * 83 + 22) % 270;
      var a = 0.4 + 0.6 * Math.abs(Math.sin(animTick * 2.4 + i));
      ctx.fillStyle = i % 3 === 0 ? ('rgba(255, 224, 102,' + a.toFixed(2) + ')') : ('rgba(255,255,255,' + a.toFixed(2) + ')');
      ctx.beginPath(); ctx.arc(sx, sy, (i % 3 === 0 ? 2.5 : 1.6), 0, Math.PI * 2); ctx.fill();
    }

    // Luminous Moon behind Castle
    var mg = ctx.createRadialGradient(VIEW_W / 2, 178, 12, VIEW_W / 2, 178, 115);
    mg.addColorStop(0, 'rgba(255, 248, 210, 0.92)');
    mg.addColorStop(0.45, 'rgba(255, 220, 130, 0.25)');
    mg.addColorStop(1, 'rgba(255, 220, 130, 0)');
    ctx.fillStyle = mg;
    ctx.beginPath(); ctx.arc(VIEW_W / 2, 178, 115, 0, Math.PI * 2); ctx.fill();

    // Distant Illustrated Castle Silhouette
    ctx.fillStyle = '#0f1c38';
    ctx.fillRect(272, 188, 176, 140);
    ctx.fillRect(244, 154, 46, 174);
    ctx.fillRect(430, 154, 46, 174);
    ctx.fillRect(334, 122, 52, 206);
    ctx.beginPath(); ctx.moveTo(238, 156); ctx.lineTo(267, 118); ctx.lineTo(296, 156); ctx.fill();
    ctx.beginPath(); ctx.moveTo(424, 156); ctx.lineTo(453, 118); ctx.lineTo(482, 156); ctx.fill();
    ctx.beginPath(); ctx.moveTo(326, 124); ctx.lineTo(360, 80); ctx.lineTo(394, 124); ctx.fill();
    ctx.fillStyle = '#ffd84d';
    drawRoundedRect(ctx, 351, 148, 18, 26, 8); ctx.fill();

    // Rolling Lush Foreground Meadow Hills
    var hillG = ctx.createLinearGradient(0, 320, 0, VIEW_H);
    hillG.addColorStop(0, '#22a048');
    hillG.addColorStop(1, '#124e24');
    ctx.fillStyle = hillG;
    ctx.beginPath();
    ctx.moveTo(0, 344);
    ctx.quadraticCurveTo(VIEW_W * 0.5, 294, VIEW_W, 344);
    ctx.lineTo(VIEW_W, VIEW_H);
    ctx.lineTo(0, VIEW_H);
    ctx.closePath();
    ctx.fill();

    // All 4 HD Illustrated Cat Heroes standing ready!
    var bob = Math.floor(animTick * 3.5) % 2;
    drawHdHero(ctx, 'mage', 'down', 1 - bob, 108, 392, 92);
    drawHdHero(ctx, 'swordsman', 'down', bob, 268, 386, 118);
    drawHdHero(ctx, 'fighter', 'down', 1 - bob, 452, 386, 118);
    drawHdHero(ctx, 'cleric', 'down', bob, 612, 392, 92);

    // Ornate HD RPG Title Banner
    ctx.fillStyle = 'rgba(6, 11, 24, 0.84)';
    ctx.strokeStyle = '#ffd84d';
    ctx.lineWidth = 4;
    drawRoundedRect(ctx, 56, 26, VIEW_W - 112, 104, 18);
    ctx.fill(); ctx.stroke();

    ctx.fillStyle = '#ffd84d';
    ctx.font = '900 40px "PingFang HK", "Noto Sans TC", sans-serif';
    ctx.textAlign = 'center';
    ctx.shadowColor = 'rgba(0,0,0,0.85)';
    ctx.shadowBlur = 10;
    ctx.fillText('⚔ 勇者奶黃包傳說 🥊', VIEW_W / 2, 82);
    ctx.shadowBlur = 0;

    ctx.fillStyle = '#93c5fd';
    ctx.font = '800 18px "PingFang HK", sans-serif';
    ctx.fillText('CHUICAT HD 2D PARTY RPG · 高清多人組隊版', VIEW_W / 2, 114);

    // Hero Name Plates
    ctx.font = '800 20px "PingFang HK", sans-serif';
    ctx.fillStyle = '#fff9eb';
    ctx.shadowColor = '#000';
    ctx.shadowBlur = 6;
    ctx.fillText('🧙 墨墨', 108, 480);
    ctx.fillText('⚔ 勇者奶黃包', 268, 488);
    ctx.fillText('🥊 隨貓隨影', 452, 488);
    ctx.fillText('💖 花花', 612, 480);
    ctx.shadowBlur = 0;
  }

  function renderMapCanvas() {
    var map = MAPS[mapId];
    var mapW = map.rows[0].length * TILE;
    var mapH = map.rows.length * TILE;
    var camX = Math.max(0, Math.min(mapW - VIEW_W, px * TILE - Math.floor(VIEW_W / 2) + TILE / 2));
    var camY = Math.max(0, Math.min(mapH - VIEW_H, py * TILE - Math.floor(VIEW_H / 2) + TILE / 2));

    ctx.fillStyle = '#070a10';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);

    for (var y = 0; y < map.rows.length; y++) {
      var row = map.rows[y];
      for (var x = 0; x < row.length; x++) {
        var sx = x * TILE - camX;
        var sy = y * TILE - camY;
        if (sx < -TILE || sy < -TILE || sx >= VIEW_W || sy >= VIEW_H) continue;
        drawTile(row[x], sx, sy, x, y);
      }
    }

    // Draw HD NPCs with subtle breathing bob
    var npcBob = Math.sin(animTick * 4) * 2;
    for (var n = 0; n < map.npcs.length; n++) {
      var npc = map.npcs[n];
      drawHdNpc(ctx, npc.sprite, npc.x * TILE - camX + TILE / 2, npc.y * TILE - camY + TILE / 2 - npcBob, TILE);
    }

    // Draw Caterpillar HD Followers behind the leader!
    for (var f = party.length - 1; f >= 1; f--) {
      var tPos = trail[f - 1];
      if (!tPos || (tPos.x === px && tPos.y === py)) continue;
      drawHdHero(
        ctx,
        party[f].classId,
        tPos.dir,
        (walkFrame + f) % 2,
        tPos.x * TILE - camX + TILE / 2,
        tPos.y * TILE - camY + TILE / 2,
        TILE
      );
    }

    // Draw HD Party Leader
    drawHdHero(ctx, leader().classId, dir, walkFrame, px * TILE - camX + TILE / 2, py * TILE - camY + TILE / 2, TILE);

    // Crisp HD Floating Village Signposts!
    if (mapId === 'village') {
      var signs = [
        { x: 3.5 * TILE - camX, y: 0.72 * TILE - camY, label: '🏨 宿屋', col: '#ffd84d' },
        { x: 11.5 * TILE - camX, y: 0.72 * TILE - camY, label: '⛪ 教會', col: '#93c5fd' },
        { x: 3.5 * TILE - camX, y: 5.72 * TILE - camY, label: '⚔ 武器店', col: '#fdba74' },
        { x: 11.5 * TILE - camX, y: 5.72 * TILE - camY, label: '🍺 酒場招募', col: '#4ade80' }
      ];
      ctx.font = '900 18px "PingFang HK", "Noto Sans TC", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      signs.forEach(function (sg) {
        var tw = ctx.measureText(sg.label).width + 20;
        ctx.fillStyle = 'rgba(6, 10, 20, 0.86)';
        ctx.strokeStyle = sg.col;
        ctx.lineWidth = 2.2;
        drawRoundedRect(ctx, sg.x - tw / 2, sg.y - 14, tw, 28, 10);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = sg.col;
        ctx.fillText(sg.label, sg.x, sg.y + 1);
      });
      ctx.textBaseline = 'alphabetic';
    }
  }

  function renderBattleCanvas() {
    var mon = battle.mon;
    // Scenic Painted HD First-Person Battle Arena!
    var sky = ctx.createLinearGradient(0, 0, 0, 340);
    if (mon.boss) {
      sky.addColorStop(0, '#12040a'); sky.addColorStop(0.6, '#450a1e'); sky.addColorStop(1, '#7f1d1d');
    } else if (mon.id === 'fireBat') {
      sky.addColorStop(0, '#0f0821'); sky.addColorStop(0.65, '#3b1757'); sky.addColorStop(1, '#6b21a8');
    } else {
      sky.addColorStop(0, '#0d2240'); sky.addColorStop(0.55, '#1e5078'); sky.addColorStop(1, '#3b8270');
    }
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);

    // Scenic distant hills / castle pillars
    ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
    if (mon.boss) {
      for (var pil = 60; pil < VIEW_W; pil += 150) {
        ctx.fillRect(pil, 30, 38, 320);
      }
    } else {
      ctx.beginPath();
      ctx.moveTo(0, 330); ctx.quadraticCurveTo(180, 220, 380, 310);
      ctx.quadraticCurveTo(560, 210, VIEW_W, 330);
      ctx.lineTo(VIEW_W, 350); ctx.lineTo(0, 350); ctx.closePath();
      ctx.fill();
    }

    // Perspective Battle Ground Floor
    var floorG = ctx.createLinearGradient(0, 330, 0, VIEW_H);
    floorG.addColorStop(0, mon.boss ? '#3b0b16' : '#1b5e34');
    floorG.addColorStop(1, mon.boss ? '#140408' : '#0b2b18');
    ctx.fillStyle = floorG;
    ctx.fillRect(0, 330, VIEW_W, VIEW_H - 330);
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, 330); ctx.lineTo(VIEW_W, 330); ctx.stroke();

    // Floating atmospheric fireflies / boss embers
    for (var i = 0; i < 16; i++) {
      var ex = (i * 97 + Math.sin(animTick + i) * 28 + VIEW_W) % VIEW_W;
      var ey = (i * 53 + animTick * (mon.boss ? -22 : 12) + 330) % 330;
      ctx.fillStyle = mon.boss ? 'rgba(251, 113, 133, 0.65)' : 'rgba(255, 245, 180, 0.55)';
      ctx.beginPath(); ctx.arc(ex, ey, 3, 0, Math.PI * 2); ctx.fill();
    }

    // HD Illustrated Monster with Smooth Breathing & Hit Flash!
    var drawVisible = !(battle.hitFlash > 0 && Math.floor(battle.hitFlash * 28) % 2 === 0);
    if (drawVisible && battle.hp > 0) {
      var bounce = Math.sin(animTick * 4.2) * 8;
      var mScale = mon.boss ? 1.48 : 1.35;
      drawHdMonster(ctx, mon.id, VIEW_W / 2, 266 + bounce, mScale);
    }

    // Crisp Dark-Glass Monster HP Banner at Top
    ctx.fillStyle = 'rgba(6, 10, 20, 0.86)';
    ctx.strokeStyle = '#ffd84d';
    ctx.lineWidth = 3;
    drawRoundedRect(ctx, 44, 22, VIEW_W - 88, 66, 14);
    ctx.fill(); ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = '900 24px "PingFang HK", "Noto Sans TC", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(mon.name, 66, 52);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffd84d';
    ctx.fillText('HP ' + battle.hp + ' / ' + battle.maxHp, VIEW_W - 66, 52);

    var barW = VIEW_W - 132;
    var pct = Math.max(0, battle.hp / battle.maxHp);
    ctx.fillStyle = '#1f2937';
    drawRoundedRect(ctx, 66, 62, barW, 14, 7); ctx.fill();
    if (pct > 0) {
      var hpG = ctx.createLinearGradient(66, 62, 66 + barW, 62);
      if (pct > 0.35) { hpG.addColorStop(0, '#22c55e'); hpG.addColorStop(1, '#86efac'); }
      else { hpG.addColorStop(0, '#ef4444'); hpG.addColorStop(1, '#fb7185'); }
      ctx.fillStyle = hpG;
      drawRoundedRect(ctx, 66, 62, Math.max(10, Math.round(barW * pct)), 14, 7); ctx.fill();
    }

    // Active Party HD Portrait Cards along Bottom of Battle Arena!
    var cardW = 92;
    var cardH = 92;
    var gap = 22;
    var totalW = party.length * cardW + (party.length - 1) * gap;
    var startX = Math.floor((VIEW_W - totalW) / 2);
    for (var pi = 0; pi < party.length; pi++) {
      var u = party[pi];
      var bx = startX + pi * (cardW + gap);
      var by = 414;
      var active = (!battle.busy && battle.actorIdx === pi && u.hp > 0);
      ctx.fillStyle = u.hp <= 0 ? 'rgba(65, 12, 20, 0.88)' : (active ? 'rgba(38, 30, 8, 0.92)' : 'rgba(6, 10, 20, 0.84)');
      ctx.strokeStyle = active ? '#ffd84d' : (u.hp <= 0 ? '#ef4444' : 'rgba(255,255,255,0.75)');
      ctx.lineWidth = active ? 4.5 : 2.5;
      drawRoundedRect(ctx, bx, by, cardW, cardH, 14);
      ctx.fill(); ctx.stroke();

      ctx.save();
      ctx.globalAlpha = u.hp <= 0 ? 0.35 : 1;
      drawHdHero(ctx, u.classId, 'down', active ? Math.floor(animTick * 5) % 2 : 0, bx + cardW / 2, by + 54, 74);
      ctx.restore();
    }

    if (battle.shieldTurns > 0) {
      ctx.fillStyle = 'rgba(6, 18, 36, 0.85)';
      ctx.strokeStyle = '#67e8f9';
      ctx.lineWidth = 2.5;
      drawRoundedRect(ctx, 20, 446, 134, 38, 12); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#67e8f9';
      ctx.font = '900 18px "PingFang HK", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('🛡 護盾 ' + battle.shieldTurns + ' 回合', 87, 471);
    }

    // HD Glowing Spell / Slash VFX
    if (spellFx && spellFx.timer > 0) {
      var p = 1 - (spellFx.timer / spellFx.maxTimer);
      ctx.save();
      if (spellFx.type === 'slash') {
        ctx.shadowColor = '#ffd84d'; ctx.shadowBlur = 18;
        ctx.strokeStyle = '#ffd84d'; ctx.lineWidth = 12; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(230, 150); ctx.lineTo(230 + p * 260, 150 + p * 185); ctx.stroke();
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 6;
        ctx.beginPath(); ctx.moveTo(490, 150); ctx.lineTo(490 - p * 250, 150 + p * 180); ctx.stroke();
      } else if (spellFx.type === 'fire') {
        for (var f = 0; f < 14; f++) {
          var fa = (Math.PI * 2 * f) / 14 + p * 4.5;
          var fr = 24 + p * 120;
          var fx = VIEW_W / 2 + Math.cos(fa) * fr;
          var fy = 246 + Math.sin(fa) * fr;
          var fg = ctx.createRadialGradient(fx, fy, 2, fx, fy, 22);
          fg.addColorStop(0, '#fffbeb'); fg.addColorStop(0.5, '#f97316'); fg.addColorStop(1, 'rgba(239,68,68,0)');
          ctx.fillStyle = fg;
          ctx.beginPath(); ctx.arc(fx, fy, 22, 0, Math.PI * 2); ctx.fill();
        }
      } else if (spellFx.type === 'bolt') {
        ctx.shadowColor = '#38bdf8'; ctx.shadowBlur = 24;
        ctx.strokeStyle = '#ffd84d'; ctx.lineWidth = 12; ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(360, 20); ctx.lineTo(318, 130); ctx.lineTo(395, 185); ctx.lineTo(335, 340);
        ctx.stroke();
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 5;
        ctx.stroke();
      } else if (spellFx.type === 'heal') {
        for (var h = 0; h < 16; h++) {
          var hx = startX + (h * 27) % Math.max(80, totalW);
          var hy = 490 - p * 95 - (h % 4) * 18;
          ctx.fillStyle = h % 2 === 0 ? '#4ade80' : '#fef08a';
          ctx.beginPath(); ctx.arc(hx, hy, 7, 0, Math.PI * 2); ctx.fill();
        }
      }
      ctx.restore();
    }
  }

  function renderEndingCanvas() {
    renderTitleCanvas();
    ctx.fillStyle = 'rgba(5, 12, 22, 0.88)';
    ctx.strokeStyle = '#4ade80';
    ctx.lineWidth = 4;
    drawRoundedRect(ctx, 84, 152, VIEW_W - 168, 86, 18);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#4ade80';
    ctx.font = '900 34px "PingFang HK", "Noto Sans TC", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('🏆 王國和平！通關達成！', VIEW_W / 2, 208);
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
      ctx.translate(Math.round((Math.random() - 0.5) * 18), Math.round((Math.random() - 0.5) * 18));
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
  window.addEventListener('resize', setupRetinaCanvas);

  buildSprites();
  resetTrail();
  openTitleScreen();
  requestAnimationFrame(tick);
})();
