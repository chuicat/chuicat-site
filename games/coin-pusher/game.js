/* ==========================================================================
   🪙 《奶黃包推銀機》 — 3D 立體透視物理引擎
   Pure HTML5 Canvas + Vanilla JS · Zero Dependencies
   ========================================================================== */

(function () {
  'use strict';

  var STORAGE_BEST = 'chuicat_coinpusher_best';
  var STORAGE_HOLD = 'chuicat_coinpusher_hold_v1';

  var DEFAULT_HOLD_SEC = {
    coin: 0.4,
    catcoin: 1.6,
    can: 3.0,
    orb: 6.0,
  };

  var HOLD_PRESETS = {
    fast:    { coin: 0.2, catcoin: 0.8, can: 1.5, orb: 2.5 },
    classic: { coin: 0.4, catcoin: 1.6, can: 3.0, orb: 6.0 },
    tease:   { coin: 0.8, catcoin: 3.0, can: 5.5, orb: 12.0 },
  };

  var holdSec = {
    coin: DEFAULT_HOLD_SEC.coin,
    catcoin: DEFAULT_HOLD_SEC.catcoin,
    can: DEFAULT_HOLD_SEC.can,
    orb: DEFAULT_HOLD_SEC.orb,
  };

  function clampHoldVal(v, max) {
    var n = parseFloat(v);
    if (!isFinite(n) || n < 0) return 0;
    return Math.round(Math.min(max, n) * 10) / 10;
  }

  function loadHoldSettings() {
    try {
      var raw = localStorage.getItem(STORAGE_HOLD);
      if (!raw) return;
      var parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return;
      if (parsed.coin != null) holdSec.coin = clampHoldVal(parsed.coin, 6);
      if (parsed.catcoin != null) holdSec.catcoin = clampHoldVal(parsed.catcoin, 10);
      if (parsed.can != null) holdSec.can = clampHoldVal(parsed.can, 12);
      if (parsed.orb != null) holdSec.orb = clampHoldVal(parsed.orb, 20);
    } catch (_) {}
  }

  function saveHoldSettings() {
    try {
      localStorage.setItem(STORAGE_HOLD, JSON.stringify(holdSec));
    } catch (_) {}
  }

  function getHoldSeconds(kind) {
    if (kind === 'orb') return holdSec.orb;
    if (kind === 'can') return holdSec.can;
    if (kind === 'star') return Math.max(holdSec.catcoin, Math.round(holdSec.can * 0.85 * 10) / 10);
    if (kind === 'catcoin') return holdSec.catcoin;
    return holdSec.coin;
  }

  loadHoldSettings();

  /* ------------------------------------------------------------------------
     DOM References
     ------------------------------------------------------------------------ */
  var canvas = document.getElementById('pusherCanvas');
  var ctx = canvas.getContext('2d');
  var coinsVal = document.getElementById('coinsVal');
  var scoreVal = document.getElementById('scoreVal');
  var bestVal = document.getElementById('bestVal');
  var cansVal = document.getElementById('cansVal');
  var starsVal = document.getElementById('starsVal');
  var feverFill = document.getElementById('feverFill');
  var feverTag = document.getElementById('feverTag');
  var statusLine = document.getElementById('statusLine');
  var tapHint = document.getElementById('tapHint');
  var refillBanner = document.getElementById('refillBanner');
  var refillBtn = document.getElementById('refillBtn');
  var modalRefillBtn = document.getElementById('modalRefillBtn');
  var modalLbBtn = document.getElementById('modalLbBtn');
  var refillTitle = document.getElementById('refillTitle');
  var refillDesc = document.getElementById('refillDesc');
  var soundBtn = document.getElementById('soundBtn');
  var jackpotStrip = document.getElementById('jackpotStrip');
  var jpPoolVal = document.getElementById('jpPoolVal');
  var jpReels = document.getElementById('jpReels');
  var reelEls = [
    document.getElementById('reel0'),
    document.getElementById('reel1'),
    document.getElementById('reel2'),
  ];
  var orbDotEls = [
    document.getElementById('orbDot0'),
    document.getElementById('orbDot1'),
    document.getElementById('orbDot2'),
  ];
  var orbCountTxt = document.getElementById('orbCountTxt');
  var jackpotBanner = document.getElementById('jackpotBanner');
  var jpBannerSub = document.getElementById('jpBannerSub');
  var lotteryOverlay = document.getElementById('lotteryOverlay');
  var lotteryDisc = document.getElementById('lotteryDisc');
  var lotteryResult = document.getElementById('lotteryResult');

  /* Load ChuiCat logo & Nai Wong Bao portrait for realistic backlit arcade backboard */
  var catImg = new Image();
  catImg.src = '../../assets/chuicat-logo.webp';
  catImg.onerror = function () { catImg.src = '../../assets/chuicat-logo.png'; };

  var mascotPhoto = new Image();
  mascotPhoto.src = '../../assets/nai-wong-bao.webp';
  mascotPhoto.onerror = function () { mascotPhoto.src = '../../assets/nai-wong-bao.jpg'; };

  /* Load Photorealistic Unbranded Cat Food Tin Can & Nai Wong Bao JP Plushie */
  var canImg = new Image();
  canImg.src = 'assets/cat-can-real.webp';
  canImg.onerror = function () { canImg.src = 'assets/cat-can-real.png'; };

  var jpPlushImg = new Image();
  jpPlushImg.src = 'assets/jp-plush-real.webp';
  jpPlushImg.onerror = function () { jpPlushImg.src = 'assets/jp-plush-real.png'; };

  /* ------------------------------------------------------------------------
     Web Audio Arcade Coin Clink & Chime Synthesizer (crash-safe on iOS)
     ------------------------------------------------------------------------ */
  var audioCtx = null;
  var soundEnabled = true;

  function ensureAudio() {
    if (!soundEnabled) return null;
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

  function playTone(freq, dur, type, vol, delay) {
    var ac = ensureAudio();
    if (!ac) return;
    try {
      var t = Math.max(ac.currentTime, ac.currentTime + (delay || 0));
      var osc = ac.createOscillator();
      var gain = ac.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(Math.max(0.001, vol || 0.1), t + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(0.02, dur));
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(t);
      osc.stop(t + Math.max(0.02, dur) + 0.02);
    } catch (_) {
      // Never allow audio scheduling quirks to halt animation loop
    }
  }

  function sfxClink() {
    var base = 1750 + Math.random() * 420;
    playTone(base, 0.075, 'triangle', 0.07, 0);
    playTone(base * 1.48, 0.06, 'sine', 0.05, 0.015);
  }

  function sfxWinCoin() {
    playTone(987.77, 0.1, 'triangle', 0.09, 0);
    playTone(1318.5, 0.14, 'sine', 0.09, 0.055);
  }

  function sfxWinPrize() {
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach(function (f, i) {
      playTone(f, 0.2, 'triangle', 0.11, i * 0.06);
    });
  }

  function sfxFever() {
    [587.33, 739.99, 880, 1174.66, 1479.98].forEach(function (f, i) {
      playTone(f, 0.24, 'square', 0.06, i * 0.07);
    });
  }

  function sfxSlotTick() {
    playTone(860 + Math.random() * 180, 0.035, 'triangle', 0.045, 0);
  }

  function sfxOrbCollect() {
    [659.25, 880, 1174.66, 1567.98].forEach(function (f, i) {
      playTone(f, 0.18, 'sine', 0.1, i * 0.055);
    });
  }

  function sfxJackpot() {
    var notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5, 1318.5, 1567.98];
    notes.forEach(function (f, i) {
      playTone(f, 0.26, 'triangle', 0.12, i * 0.075);
      playTone(f * 0.5, 0.22, 'sawtooth', 0.045, i * 0.075);
    });
  }

  /* ------------------------------------------------------------------------
     3D Perspective Camera & Cabinet Constants
     World space:
       x in [-1.0, 1.0] (playfield width)
       y in [0.0, 1.0]  (0 = back wall, 1.0 = front prize drop lip)
       z >= 0           (0 = lower deck, PUSHER_H = upper pusher shelf)
     ------------------------------------------------------------------------ */
  var PUSHER_MIN_Y = 0.23;
  var PUSHER_MAX_Y = 0.49;
  var PUSHER_H = 0.135;
  var DECK_HALF_W = 0.94;
  var RAIL_OUTER_W = 1.13;
  var MIRROR_X = 1.07;
  var DECK_FRONT_Y = 1.0;

  var BACKBOARD_TOP_Z = 1.32;
  var RAIL_Z = 1.18;
  var WHEEL_Z = 0.78;
  var RING_Z = 0.38;

  var W = 500;
  var H = 556;

  function resizeCanvas() {
    var rect = canvas.getBoundingClientRect();
    if (!rect || rect.width < 10 || rect.height < 10) return;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = Math.max(300, Math.round(rect.width));
    H = Math.max(340, Math.round(rect.height));
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function project(x, y, z) {
    // Balanced arcade 3D perspective: wide natural backboard + generous left/right mirror side walls
    var cy = Math.max(-0.2, Math.min(1.42, y));
    var depth = Math.max(0.56, 1.85 - cy * 0.56);
    var scale = 1.0 / depth;
    var sx = W * 0.5 + x * (W * 0.50) * scale;
    var sy = H * 0.365 + (cy * 0.515) * H * (0.76 + cy * 0.19) - z * (H * 0.42) * scale;
    return { x: sx, y: sy, s: scale };
  }

  /* ------------------------------------------------------------------------
     Game State
     ------------------------------------------------------------------------ */
  var bodies = [];
  var particles = [];
  var floaters = [];

  var MAX_FREE_REFILLS = 30;
  var freeRefillsUsed = 0;
  var coinsLeft = 30;
  var score = 0;
  var bestScore = 0;
  var cansWon = 0;
  var starsWon = 0;
  var fever = 0; // 0..100
  var feverTimer = 0;
  var feverDropAccum = 0;

  // Progressive JACKPOT + 3 Coin-Triggered Directional Wheels + Lucky Lottery + Rainbow Orbs
  var WHEEL_XS = [-0.56, 0, 0.56];
  var DIR_ARROWS = ['⬆️', '➡️', '⬇️', '⬅️'];
  var LOTTERY_PRIZES = [
    { key: 'jackpot', label: '🎰 SUPER JACKPOT 大獎!!', color: '#dc2626' },
    { key: 'cans3',   label: '🥫 魚罐罐 ×3 空投＋80分！', color: '#ea580c' },
    { key: 'fever',   label: '🌟 FEVER 狂派銀＋金星！', color: '#ca8a04' },
    { key: 'coins25', label: '🪙 免費 +25 銀仔＋120分！', color: '#16a34a' },
    { key: 'orbs2',   label: '🧸 雙奶黃包 JP 毛公仔空投！', color: '#9333ea' },
    { key: 'catrain', label: '🐱 奶黃包大金幣雨 ×6！', color: '#0284c7' },
  ];
  var jackpotPool = 500;
  var jackpotOrbs = 0; // 0..3 -> 3 orbs guarantees SUPER JACKPOT!
  var jackpotsWon = 0;
  var jackpotTimer = 0;
  var jackpotDropAccum = 0;
  var jackpotPrizesDropped = 0;

  var wheelStates = [
    { dir: 0, angle: 0, startAngle: 0, targetAngle: 0, spinning: false, progress: 1, duration: 1.0, hitFlash: 0, lastQuarter: 0 },
    { dir: 1, angle: Math.PI * 0.5, startAngle: Math.PI * 0.5, targetAngle: Math.PI * 0.5, spinning: false, progress: 1, duration: 1.0, hitFlash: 0, lastQuarter: 1 },
    { dir: 2, angle: Math.PI, startAngle: Math.PI, targetAngle: Math.PI, spinning: false, progress: 1, duration: 1.0, hitFlash: 0, lastQuarter: 2 },
  ];
  var alignWinFlash = 0;
  var lotteryActive = false;
  var lotteryDeg = 0;
  var lotterySpinTimer = null;
  var lotteryCloseTimer = null;
  var lotteryTickInterval = null;

  var pusherPhase = 0;
  var pusherY = PUSHER_MIN_Y;
  var prevPusherY = PUSHER_MIN_Y;
  var aimX = 0;
  var lastDropAt = 0;
  var hasTapped = false;
  var nextId = 1;
  var clock = 0;
  var chuteGlow = 0;

  try {
    bestScore = parseInt(localStorage.getItem(STORAGE_BEST) || '0', 10) || 0;
  } catch (_) {}

  /* ------------------------------------------------------------------------
     Entity Creation
     ------------------------------------------------------------------------ */
  var COIN_Y_ASPECT = 0.48; // Matches 3D perspective ellipse footprint so coins touch rim-to-rim!

  function isCoinLike(b) {
    return b.kind === 'coin' || b.kind === 'catcoin';
  }

  function ryWorld(b) {
    return b.r * COIN_Y_ASPECT;
  }

  function createBody(kind, x, y, z, vz) {
    var spec = {
      coin:    { r: 0.098, h: 0.030, mass: 1.0, points: 10,  bonusCoins: 1 },
      catcoin: { r: 0.132, h: 0.038, mass: 1.9, points: 80,  bonusCoins: 3 },
      can:     { r: 0.145, h: 0.115, mass: 2.6, points: 50,  bonusCoins: 4 },
      star:    { r: 0.148, h: 0.055, mass: 2.3, points: 120, bonusCoins: 5 },
      orb:     { r: 0.142, h: 0.145, mass: 3.2, points: 100, bonusCoins: 3 },
    }[kind];

    return {
      id: nextId++,
      kind: kind,
      x: x,
      y: y,
      z: z,
      vx: (Math.random() - 0.5) * 0.04,
      vy: 0,
      vz: vz || 0,
      r: spec.r,
      h: spec.h,
      mass: spec.mass,
      points: spec.points,
      bonusCoins: spec.bonusCoins,
      rot: Math.random() * Math.PI * 2,
      fallingOff: false,
      gutter: false,
      dead: false,
      clinked: z === 0 || z === PUSHER_H || z === 0.030 || z === PUSHER_H + 0.030,
      droppingFromChute: false,
      hitWheel: true,
      lipHold: 0,
      lipClinging: false,
    };
  }

  function setStatus(text) {
    statusLine.textContent = text;
  }

  function updateHUD() {
    coinsVal.textContent = String(coinsLeft);
    coinsVal.classList.toggle('is-empty', coinsLeft <= 0);
    scoreVal.textContent = String(score);
    if (score > bestScore) {
      bestScore = score;
      try { localStorage.setItem(STORAGE_BEST, String(bestScore)); } catch (_) {}
    }
    bestVal.textContent = String(bestScore);
    cansVal.textContent = '🥫 ' + cansWon;
    starsVal.textContent = '⭐ ' + starsWon;
    feverFill.style.width = Math.min(100, Math.round(fever)) + '%';
    feverTag.classList.toggle('is-active', feverTimer > 0 || jackpotTimer > 0);
    feverTag.textContent = jackpotTimer > 0 ? 'JACKPOT 🎰' : feverTimer > 0 ? 'FEVER 🔥' : 'FEVER';

    if (jpPoolVal) jpPoolVal.textContent = jackpotPool.toLocaleString();
    if (jackpotStrip) jackpotStrip.classList.toggle('is-jackpot', jackpotTimer > 0);
    if (orbCountTxt) orbCountTxt.textContent = jackpotOrbs + '/3';
    for (var o = 0; o < 3; o++) {
      if (orbDotEls[o]) orbDotEls[o].classList.toggle('is-lit', o < jackpotOrbs || jackpotTimer > 0);
    }
    if (jackpotBanner) {
      var showJp = jackpotTimer > 0;
      jackpotBanner.classList.toggle('is-active', showJp);
      jackpotBanner.setAttribute('aria-hidden', String(!showJp));
    }

    var refillsLeft = Math.max(0, MAX_FREE_REFILLS - freeRefillsUsed);
    if (refillBtn) {
      refillBtn.textContent = refillsLeft > 0
        ? '🎁 補幣 (' + refillsLeft + '/' + MAX_FREE_REFILLS + ')'
        : '🚫 補幣已滿 (0/' + MAX_FREE_REFILLS + ')';
      refillBtn.classList.toggle('is-exhausted', refillsLeft <= 0);
    }
    if (refillTitle && refillDesc && modalRefillBtn) {
      if (refillsLeft > 0) {
        refillTitle.textContent = '冇幣唔使驚！🐱';
        refillDesc.textContent = '奶黃包話罐罐仲喺台上等緊你，免費補 20 個銀仔繼續推！（本局剩餘 ' + refillsLeft + ' / ' + MAX_FREE_REFILLS + ' 次）';
        modalRefillBtn.textContent = '🪙 免費領取 +20 銀仔（剩 ' + refillsLeft + ' 次）';
        modalRefillBtn.classList.remove('is-exhausted');
        if (modalLbBtn) modalLbBtn.hidden = true;
      } else {
        refillTitle.textContent = '免費補幣 30 次已用完！🏁';
        refillDesc.textContent = '今局共獲得 ' + score.toLocaleString() + ' 分！可以去前 3 名排行榜登榜，或者重新開局再挑戰！';
        modalRefillBtn.textContent = '🔄 重新開局（重設 30 次補幣）';
        modalRefillBtn.classList.remove('is-exhausted');
        if (modalLbBtn) modalLbBtn.hidden = false;
      }
    }

    var showEmpty = coinsLeft <= 0 && feverTimer <= 0 && jackpotTimer <= 0;
    refillBanner.classList.toggle('is-open', showEmpty);
    refillBanner.setAttribute('aria-hidden', String(!showEmpty));
  }

  function spawnFloater(x, y, z, text, color, big) {
    var pt = project(x, y, z);
    floaters.push({
      x: pt.x,
      y: pt.y,
      text: text,
      color: color || '#ffd400',
      big: !!big,
      life: 1.0,
    });
  }

  function spawnConfetti(x, y, z, count, colors) {
    var pt = project(x, y, z);
    var palette = colors || ['#ffd400', '#fffdf4', '#fb923c', '#38bdf8', '#ef4444'];
    for (var i = 0; i < count; i++) {
      var ang = -Math.PI * (0.15 + Math.random() * 0.7);
      var spd = 75 + Math.random() * 145;
      particles.push({
        x: pt.x,
        y: pt.y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 35,
        size: 3.5 + Math.random() * 4,
        color: palette[Math.floor(Math.random() * palette.length)],
        life: 0.9 + Math.random() * 0.4,
      });
    }
  }

  /* ------------------------------------------------------------------------
     Initialize Rich Pre-Stacked Coin Mountain
     ------------------------------------------------------------------------ */
  function initMachine() {
    bodies = [];
    particles = [];
    floaters = [];
    freeRefillsUsed = 0;
    coinsLeft = 30;
    score = 0;
    cansWon = 0;
    starsWon = 0;
    fever = 0;
    feverTimer = 0;
    jackpotPool = 500;
    jackpotOrbs = 0;
    jackpotsWon = 0;
    jackpotTimer = 0;
    jackpotDropAccum = 0;
    jackpotPrizesDropped = 0;
    alignWinFlash = 0;
    clearLotteryTimers();
    lotteryActive = false;
    if (lotteryOverlay) {
      lotteryOverlay.classList.remove('is-open');
      lotteryOverlay.setAttribute('aria-hidden', 'true');
    }
    resetWheelDirections();

    pusherPhase = Math.PI * 0.5;
    pusherY = PUSHER_MAX_Y;
    prevPusherY = PUSHER_MAX_Y;

    // 1. Dense base carpet of silver coins tightly packed rim-to-rim across lower deck (4 staggered rows!)
    var baseCoins = [];
    for (var row = 0; row < 4; row++) {
      var cols = row % 2 === 0 ? 8 : 7;
      var rowY = 0.565 + row * 0.095;
      for (var col = 0; col < cols; col++) {
        var span = (DECK_HALF_W - 0.13) * 2;
        var baseX = -(DECK_HALF_W - 0.13) + ((col + (row % 2 === 0 ? 0.5 : 1.0)) / 8) * span;
        var cx = baseX + (Math.random() - 0.5) * 0.04;
        var cy = rowY + (Math.random() - 0.5) * 0.025;
        var cBody = createBody('coin', cx, cy, 0, 0);
        bodies.push(cBody);
        baseCoins.push(cBody);
      }
    }

    // 2. Authentic 2nd-layer stacked coins resting naturally on top of the base silver carpet!
    for (var st = 0; st < 12; st++) {
      var host = baseCoins[(st * 2 + (st % 3)) % baseCoins.length];
      var sx = Math.max(-(DECK_HALF_W - 0.13), Math.min(DECK_HALF_W - 0.13, host.x + (Math.random() - 0.5) * 0.075));
      var sy = Math.min(0.87, Math.max(0.57, host.y + (Math.random() - 0.5) * 0.032));
      bodies.push(createBody('coin', sx, sy, 0.030, 0));
    }

    // 3. Upper pusher shelf: tightly packed base row + partial 2nd-layer stacked coins!
    var pusherCoins = [];
    for (var j = 0; j < 14; j++) {
      var uRow = j < 7 ? 0 : 1;
      var uCol = j % 7;
      var ux = -0.74 + uCol * 0.24 + (uRow === 1 ? 0.08 : 0) + (Math.random() - 0.5) * 0.03;
      var uy = 0.095 + uRow * 0.105 + (Math.random() - 0.5) * 0.02;
      var pCoin = createBody('coin', ux, uy, PUSHER_H, 0);
      bodies.push(pCoin);
      pusherCoins.push(pCoin);
    }
    for (var ps = 0; ps < 5; ps++) {
      var pHost = pusherCoins[(ps * 3) % pusherCoins.length];
      bodies.push(createBody('coin', pHost.x + (Math.random() - 0.5) * 0.06, pHost.y + (Math.random() - 0.5) * 0.025, PUSHER_H + 0.030, 0));
    }

    // 4. Featured prizes + glowing Rainbow JACKPOT Orb resting on/among the stacked silver carpet!
    bodies.push(createBody('can', -0.46, 0.74, 0.030, 0));
    bodies.push(createBody('can', 0.48, 0.70, 0.030, 0));
    bodies.push(createBody('star', -0.02, 0.68, 0.030, 0));
    bodies.push(createBody('orb', 0.28, 0.74, 0.030, 0));
    bodies.push(createBody('catcoin', -0.18, 0.63, 0.030, 0));

    // Settle initial overlaps cleanly within each layer (without collapsing pre-stacked layers!)
    for (var pass = 0; pass < 14; pass++) {
      resolveCollisions(0.016, false);
    }
    for (var sIdx = 0; sIdx < bodies.length; sIdx++) {
      if (bodies[sIdx].z < PUSHER_H * 0.85 && bodies[sIdx].y > 0.885) {
        bodies[sIdx].y = 0.885;
      }
    }

    setStatus('投幣經過 3 個轉輪即撞轉，3 支箭咀指住同一個方向即開大抽獎！');
    updateHUD();
  }

  function clearLotteryTimers() {
    if (lotterySpinTimer) { clearTimeout(lotterySpinTimer); lotterySpinTimer = null; }
    if (lotteryCloseTimer) { clearTimeout(lotteryCloseTimer); lotteryCloseTimer = null; }
    if (lotteryTickInterval) { clearInterval(lotteryTickInterval); lotteryTickInterval = null; }
  }

  function resetWheelDirections() {
    var base = Math.floor(Math.random() * 4);
    var dirs = [base, (base + 1) % 4, (base + 2) % 4];
    for (var i = 0; i < 3; i++) {
      var a = dirs[i] * (Math.PI * 0.5);
      wheelStates[i] = {
        dir: dirs[i],
        angle: a,
        startAngle: a,
        targetAngle: a,
        spinning: false,
        progress: 1,
        duration: 1.0,
        hitFlash: 0,
        lastQuarter: dirs[i],
      };
    }
    syncWheelHUD();
  }

  function syncWheelHUD() {
    var anySpin = false;
    for (var i = 0; i < 3; i++) {
      var w = wheelStates[i];
      if (w.spinning) anySpin = true;
      var q = ((Math.round(w.angle / (Math.PI * 0.5)) % 4) + 4) % 4;
      if (reelEls[i]) reelEls[i].textContent = DIR_ARROWS[q];
    }
    var aligned = !anySpin && wheelStates[0].dir === wheelStates[1].dir && wheelStates[1].dir === wheelStates[2].dir;
    if (jpReels) {
      jpReels.classList.toggle('is-spinning', anySpin);
      jpReels.classList.toggle('is-win', aligned || alignWinFlash > 0);
    }
  }

  function spinWheel(idx) {
    if (lotteryActive) return;
    var w = wheelStates[idx];
    if (!w) return;

    // Pick new direction (always changes by at least 90deg; gentle lucky assist if the other 2 already match!)
    var others = [];
    for (var k = 0; k < 3; k++) {
      if (k !== idx) others.push(wheelStates[k].dir);
    }
    var nextDir;
    if (others[0] === others[1] && others[0] !== w.dir && Math.random() < 0.42) {
      nextDir = others[0];
    } else {
      var step = 1 + Math.floor(Math.random() * 3); // 1, 2, or 3 quarter-turns
      nextDir = (w.dir + step) % 4;
    }

    var currentNorm = ((w.angle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
    var targetNorm = nextDir * (Math.PI * 0.5);
    var delta = targetNorm - currentNorm;
    if (delta <= 0.1) delta += Math.PI * 2;
    var extraTurns = (1 + (Math.random() < 0.5 ? 1 : 0)) * Math.PI * 2;

    w.dir = nextDir;
    w.startAngle = w.angle;
    w.targetAngle = w.angle + extraTurns + delta;
    w.spinning = true;
    w.progress = 0;
    w.duration = 0.85 + Math.random() * 0.35;
    w.hitFlash = 1.0;
    w.lastQuarter = Math.floor(w.angle / (Math.PI * 0.5));

    sfxSlotTick();
    spawnConfetti(WHEEL_XS[idx], 0.04, WHEEL_Z, 9, ['#fef08a', '#38bdf8', '#ffffff']);
    syncWheelHUD();
  }

  function checkWheelsAligned() {
    if (lotteryActive) return;
    if (wheelStates[0].spinning || wheelStates[1].spinning || wheelStates[2].spinning) return;

    if (wheelStates[0].dir === wheelStates[1].dir && wheelStates[1].dir === wheelStates[2].dir) {
      alignWinFlash = 2.4;
      for (var i = 0; i < 3; i++) wheelStates[i].hitFlash = 1.0;
      syncWheelHUD();
      sfxWinPrize();
      spawnFloater(0, 0.12, 0.72, '✨ 三環同方向！開大抽獎！', '#fef08a', true);
      setStatus('🎯 三個轉輪全部指住 ' + DIR_ARROWS[wheelStates[0].dir] + ' ！啟動奶黃包幸運大抽獎！');
      startLuckyLottery();
    } else {
      // Helpful nudge when 2 out of 3 already match!
      var d0 = wheelStates[0].dir, d1 = wheelStates[1].dir, d2 = wheelStates[2].dir;
      if (d0 === d1 || d1 === d2 || d0 === d2) {
        var oddIdx = d0 === d1 ? 2 : d1 === d2 ? 0 : 1;
        var posLabel = oddIdx === 0 ? '左邊' : oddIdx === 1 ? '中間' : '右邊';
        setStatus('🔥 已經 2 個同向！瞄準「' + posLabel + '」轉輪投幣對齊開抽獎！');
      }
    }
  }

  function startLuckyLottery() {
    if (lotteryActive || !lotteryOverlay || !lotteryDisc) return;
    lotteryActive = true;
    clearLotteryTimers();

    lotteryOverlay.classList.add('is-open');
    lotteryOverlay.setAttribute('aria-hidden', 'false');
    if (lotteryResult) lotteryResult.textContent = '🎁 幸運轉盤轉動中…';

    // Weighted juicy prize selection (0..5)
    var r = Math.random();
    var pickIdx = r < 0.22 ? 0 : r < 0.40 ? 1 : r < 0.56 ? 2 : r < 0.72 ? 3 : r < 0.86 ? 4 : 5;
    var prize = LOTTERY_PRIZES[pickIdx];

    // Rotate 5 full turns + exact slice center under top pointer (slice i center = i*60+30)
    var baseMod = ((lotteryDeg % 360) + 360) % 360;
    var sliceTarget = (360 - (pickIdx * 60 + 30)) % 360;
    var jitter = (Math.random() - 0.5) * 26;
    var targetMod = (sliceTarget + jitter + 360) % 360;
    var delta = (targetMod - baseMod + 360) % 360;
    lotteryDeg += 360 * 5 + delta;

    // Trigger CSS transition on next frame so opening animates smoothly
    requestAnimationFrame(function () {
      if (lotteryDisc) lotteryDisc.style.transform = 'rotate(' + lotteryDeg.toFixed(1) + 'deg)';
    });

    var tickCount = 0;
    lotteryTickInterval = setInterval(function () {
      tickCount++;
      if (tickCount <= 15) sfxSlotTick();
    }, 130);

    lotterySpinTimer = setTimeout(function () {
      if (lotteryTickInterval) { clearInterval(lotteryTickInterval); lotteryTickInterval = null; }
      if (lotteryResult) lotteryResult.textContent = '🎉 抽中：' + prize.label;
      applyLotteryPrize(prize);

      lotteryCloseTimer = setTimeout(function () {
        lotteryActive = false;
        if (lotteryOverlay) {
          lotteryOverlay.classList.remove('is-open');
          lotteryOverlay.setAttribute('aria-hidden', 'true');
        }
        resetWheelDirections();
      }, 1350);
    }, 2250);
  }

  function applyLotteryPrize(prize) {
    if (prize.key === 'jackpot') {
      triggerJackpot('🎁 三環同向抽獎中頭獎！');
    } else if (prize.key === 'cans3') {
      score += 80;
      sfxWinPrize();
      setStatus('🥫 幸運抽獎空投 3 個魚罐罐＋80 分！');
      spawnFloater(0, 0.45, 0.35, '🥫 魚罐罐 ×3 空投！', '#fb923c', true);
      bodies.push(createBody('can', -0.45, 0.14, 0.62, -0.4));
      bodies.push(createBody('can', 0.0, 0.16, 0.68, -0.4));
      bodies.push(createBody('can', 0.45, 0.14, 0.64, -0.4));
      updateHUD();
    } else if (prize.key === 'fever') {
      bodies.push(createBody('star', (Math.random() - 0.5) * 0.5, 0.15, 0.64, -0.4));
      triggerFever();
    } else if (prize.key === 'coins25') {
      coinsLeft += 25;
      score += 120;
      sfxWinPrize();
      setStatus('🪙 幸運抽獎贏得 +25 銀仔＋120 分！');
      spawnFloater(0, 0.48, 0.35, '🪙 +25 銀仔！', '#4ade80', true);
      spawnConfetti(0, 0.5, 0.3, 24);
      updateHUD();
    } else if (prize.key === 'orbs2') {
      score += 100;
      sfxOrbCollect();
      setStatus('🧸 幸運抽獎空投 2 隻奶黃包 JP 毛公仔！快啲推跌爆大獎！');
      spawnFloater(0, 0.48, 0.35, '🧸 雙奶黃包 JP 公仔！', '#f472b6', true);
      bodies.push(createBody('orb', -0.32, 0.15, 0.64, -0.4));
      bodies.push(createBody('orb', 0.32, 0.15, 0.68, -0.4));
      updateHUD();
    } else {
      score += 100;
      sfxWinPrize();
      setStatus('🐱 幸運抽獎空投 6 個奶黃包大金幣！');
      spawnFloater(0, 0.48, 0.35, '🐱 奶黃包金幣雨！', '#ffd400', true);
      for (var c = 0; c < 6; c++) {
        var cx = -0.62 + c * 0.25;
        bodies.push(createBody('catcoin', cx, 0.12 + (c % 2) * 0.05, 0.62 + c * 0.04, -0.4));
      }
      updateHUD();
    }
  }

  function ensurePrizesOnDeck() {
    var prizeCount = 0;
    var orbCount = 0;
    for (var i = 0; i < bodies.length; i++) {
      if (!bodies[i].fallingOff && bodies[i].kind !== 'coin') {
        prizeCount++;
        if (bodies[i].kind === 'orb') orbCount++;
      }
    }
    if (orbCount < 1) {
      var ox = (Math.random() * 2 - 1) * (DECK_HALF_W - 0.26);
      bodies.push(createBody('orb', ox, 0.14 + Math.random() * 0.1, 0.56, -0.4));
      prizeCount++;
    }
    if (prizeCount < 4) {
      var kinds = ['can', 'can', 'star', 'catcoin'];
      var pick = kinds[Math.floor(Math.random() * kinds.length)];
      var rx = (Math.random() * 2 - 1) * (DECK_HALF_W - 0.24);
      var ry = 0.12 + Math.random() * 0.12;
      bodies.push(createBody(pick, rx, ry, 0.52, -0.4));
    }
  }

  function triggerJackpot(reasonText) {
    var payout = jackpotPool;
    score += payout;
    coinsLeft += 15;
    jackpotsWon++;
    jackpotOrbs = 0;
    jackpotPool = 500; // Reset seed for next progressive jackpot!
    jackpotTimer = 6.2;
    jackpotDropAccum = 0;
    jackpotPrizesDropped = 0;
    chuteGlow = 1;

    sfxJackpot();
    if (jpBannerSub) {
      jpBannerSub.textContent = '+' + payout.toLocaleString() + ' 分 ＋ 15 幣 · 金幣瀑布狂派中！';
    }
    setStatus('🎰 ' + reasonText + ' 贏得 ' + payout.toLocaleString() + ' 分 JACKPOT 大獎！！');
    spawnFloater(0, 0.5, 0.42, '🎰 JACKPOT +' + payout + '!!', '#fef08a', true);
    spawnConfetti(-0.45, 0.55, 0.3, 28, ['#fef08a', '#f472b6', '#38bdf8', '#fb923c', '#ffffff']);
    spawnConfetti(0.45, 0.55, 0.3, 28, ['#fef08a', '#f472b6', '#38bdf8', '#fb923c', '#ffffff']);
    updateHUD();
  }

  function dropCoinAt(targetX, freeDrop) {
    var now = performance.now();
    if (!freeDrop && now - lastDropAt < 115) return false;
    if (!freeDrop) {
      if (coinsLeft <= 0) {
        updateHUD();
        return false;
      }
      coinsLeft--;
      lastDropAt = now;
      // Progressive JACKPOT pool grows with every dropped coin!
      jackpotPool = Math.min(2500, jackpotPool + 5);
    }

    if (!hasTapped) {
      hasTapped = true;
      tapHint.classList.add('is-hidden');
    }

    ensureAudio();
    var clampedX = Math.max(-(DECK_HALF_W - 0.12), Math.min(DECK_HALF_W - 0.12, targetX));

    // Drop straight down the vertical backboard chute right past the 3 wheels!
    var kind = freeDrop && Math.random() < (jackpotTimer > 0 ? 0.42 : 0.18) ? 'catcoin' : 'coin';
    var coin = createBody(kind, clampedX, 0.035, RAIL_Z, -0.22);
    coin.droppingFromChute = true;
    coin.hitWheel = false;
    coin.vx = (Math.random() - 0.5) * 0.05;
    coin.vy = 0;
    bodies.push(coin);
    updateHUD();
    return true;
  }

  function triggerFever() {
    fever = 0;
    feverTimer = 4.2;
    feverDropAccum = 0;
    chuteGlow = 1;
    sfxFever();
    setStatus('🌟 奶黃包 FEVER 派銀時刻！！免費金幣雨落緊嚟！');
    spawnFloater(0, 0.45, 0.35, '🌟 FEVER 派銀時刻！', '#ffd400', true);
    // Drop a bonus cat food can right away!
    bodies.push(createBody('can', (Math.random() - 0.5) * 0.9, 0.15, 0.62, -0.4));
    updateHUD();
  }

  /* ------------------------------------------------------------------------
     Rigid-Body Physics & Pusher Solver
     ------------------------------------------------------------------------ */
  function getBaseFloorZ(b) {
    return b.y < pusherY - ryWorld(b) * 0.2 ? PUSHER_H : 0;
  }

  function resolveCollisions(dt, allowClimb) {
    var n = bodies.length;
    var canClimb = allowClimb !== false;
    for (var i = 0; i < n; i++) {
      var a = bodies[i];
      if (a.fallingOff || a.dead || a.droppingFromChute) continue;

      for (var j = i + 1; j < n; j++) {
        var b = bodies[j];
        if (b.fallingOff || b.dead || b.droppingFromChute) continue;

        // Only collide bodies whose vertical Z intervals actually intersect (stacked layers freely overlap!)
        if (a.z >= b.z + b.h * 0.82 || b.z >= a.z + a.h * 0.82) continue;

        var dx = b.x - a.x;
        var dy = b.y - a.y;
        // Perspective-accurate elliptical contact footprint so coins pack tightly rim-to-rim!
        var minX = (a.r + b.r) * 0.96;
        var minY = minX * COIN_Y_ASPECT;
        var ex = dx / minX;
        var ey = dy / minY;
        var eDistSq = ex * ex + ey * ey;

        if (eDistSq < 1.0) {
          // Real coin-pusher physics: when two coins are squeezed hard together, one climbs onto the other!
          if (canClimb && isCoinLike(a) && isCoinLike(b) && eDistSq < 0.56) {
            var upper = (a.z > b.z || (a.z === b.z && a.y < b.y)) ? a : b;
            var lower = upper === a ? b : a;
            var maxStackZ = getBaseFloorZ(lower) + 0.064; // Up to 3 stacked coin layers!
            if (lower.z + lower.h <= maxStackZ) {
              upper.z = lower.z + lower.h;
              upper.vz = Math.max(upper.vz, 0.04);
              continue;
            }
          }

          var eDist = Math.sqrt(eDistSq) || 0.0001;
          var pen = 1.0 - eDist;
          var ux = ex / eDist;
          var uy = ey / eDist;
          var sepX = ux * pen * minX;
          var sepY = uy * pen * minY;

          var totalMass = a.mass + b.mass;
          var ratioA = b.mass / totalMass;
          var ratioB = a.mass / totalMass;

          a.x -= sepX * ratioA;
          a.y -= sepY * ratioA;
          b.x += sepX * ratioB;
          b.y += sepY * ratioB;

          // Subtle momentum transfer along contact normal
          var rvx = b.vx - a.vx;
          var rvy = b.vy - a.vy;
          var velAlongNormal = rvx * ux + rvy * uy;
          if (velAlongNormal < 0) {
            var impulse = -(1.08 * velAlongNormal) / (1 / a.mass + 1 / b.mass);
            a.vx -= (impulse / a.mass) * ux * 0.52;
            a.vy -= (impulse / a.mass) * uy * 0.52 * COIN_Y_ASPECT;
            b.vx += (impulse / b.mass) * ux * 0.52;
            b.vy += (impulse / b.mass) * uy * 0.52 * COIN_Y_ASPECT;
          }
        }
      }
    }

    // Wall & Pusher Constraints
    for (var k = 0; k < n; k++) {
      var body = bodies[k];
      if (body.fallingOff || body.dead || body.droppingFromChute) continue;
      var brY = ryWorld(body);

      // Back wall
      if (body.y - brY < 0.025) {
        body.y = 0.025 + brY;
        if (body.vy < 0) body.vy = 0;
      }

      // Side walls
      var wallLimit = DECK_HALF_W - body.r;
      if (body.x < -wallLimit) {
        body.x = -wallLimit;
        if (body.vx < 0) body.vx *= -0.3;
      } else if (body.x > wallLimit) {
        body.x = wallLimit;
        if (body.vx > 0) body.vx *= -0.3;
      }

      // Pusher leading edge pushes lower-deck coins (including 2nd/3rd stacked layers!) forward
      if (body.z < PUSHER_H * 0.78 && body.y - brY < pusherY) {
        body.y = pusherY + brY;
        var pVel = (pusherY - prevPusherY) / Math.max(dt, 0.008);
        if (pVel > 0) {
          body.vy = Math.max(body.vy, pVel * 0.92);
        }
      }

      // Front-lip edge-hold clamp: prevent chain-pushes from skipping an item's stay time!
      if (body.z < PUSHER_H * 0.85 && body.y >= pusherY) {
        var hTarget = getHoldSeconds(body.kind);
        if (hTarget > 0 && body.lipHold < hTarget) {
          var lipCap = DECK_FRONT_Y + brY * 0.30;
          if (body.y > lipCap) {
            body.y = lipCap;
            if (body.vy > 0.12) body.vy = 0.12;
          }
        }
      }
    }
  }

  function stepPhysics(dt) {
    // 1. Oscillate 3D Pusher Shelf (turbo speed during Fever or Jackpot!)
    prevPusherY = pusherY;
    var speed = jackpotTimer > 0 ? 3.1 : feverTimer > 0 ? 2.55 : 1.78;
    pusherPhase += dt * speed;
    var mid = (PUSHER_MIN_Y + PUSHER_MAX_Y) * 0.5;
    var amp = (PUSHER_MAX_Y - PUSHER_MIN_Y) * 0.5;
    pusherY = mid + Math.sin(pusherPhase) * amp;
    var pusherDelta = pusherY - prevPusherY;

    // 1b. Update 3 Coin-Triggered Directional Pointer Wheels
    if (alignWinFlash > 0) {
      alignWinFlash = Math.max(0, alignWinFlash - dt);
      if (alignWinFlash === 0) syncWheelHUD();
    }
    var wheelJustStopped = false;
    for (var wi = 0; wi < 3; wi++) {
      var ws = wheelStates[wi];
      if (ws.hitFlash > 0) ws.hitFlash = Math.max(0, ws.hitFlash - dt * 2.4);
      if (ws.spinning) {
        ws.progress = Math.min(1, ws.progress + dt / ws.duration);
        var ease = 1 - Math.pow(1 - ws.progress, 3);
        ws.angle = ws.startAngle + (ws.targetAngle - ws.startAngle) * ease;
        var curQ = Math.floor(ws.angle / (Math.PI * 0.5));
        if (curQ !== ws.lastQuarter) {
          ws.lastQuarter = curQ;
          sfxSlotTick();
          syncWheelHUD();
        }
        if (ws.progress >= 1) {
          ws.spinning = false;
          ws.angle = ws.dir * (Math.PI * 0.5);
          wheelJustStopped = true;
          syncWheelHUD();
        }
      }
    }
    if (wheelJustStopped) {
      checkWheelsAligned();
    }

    // 2. Super JACKPOT Coin & Prize Waterfall!
    if (jackpotTimer > 0) {
      jackpotTimer -= dt;
      jackpotDropAccum += dt;
      chuteGlow = Math.max(chuteGlow, 0.72);
      if (jackpotDropAccum >= 0.16) {
        jackpotDropAccum = 0;
        var jx = (Math.random() * 2 - 1) * (DECK_HALF_W - 0.16);
        dropCoinAt(jx, true);
        if (Math.random() < 0.45) {
          spawnConfetti(jx, 0.5, 0.25, 4, ['#fef08a', '#f472b6', '#38bdf8', '#fb923c']);
        }
      }
      if (jackpotPrizesDropped === 0 && jackpotTimer < 5.0) {
        jackpotPrizesDropped = 1;
        bodies.push(createBody('can', -0.42, 0.15, 0.65, -0.4));
      } else if (jackpotPrizesDropped === 1 && jackpotTimer < 3.4) {
        jackpotPrizesDropped = 2;
        bodies.push(createBody('star', 0.04, 0.14, 0.68, -0.4));
      } else if (jackpotPrizesDropped === 2 && jackpotTimer < 1.8) {
        jackpotPrizesDropped = 3;
        bodies.push(createBody('can', 0.42, 0.15, 0.65, -0.4));
      }
      if (jackpotTimer <= 0) {
        jackpotTimer = 0;
        setStatus('🎰 JACKPOT 派銀完畢！繼續撞轉 3 個圈對齊同方向開抽獎！');
        updateHUD();
      }
    }

    // 2b. Fever Coin Shower
    if (feverTimer > 0) {
      feverTimer -= dt;
      feverDropAccum += dt;
      if (feverDropAccum >= 0.44) {
        feverDropAccum = 0;
        var fx = (Math.random() * 2 - 1) * (DECK_HALF_W - 0.16);
        dropCoinAt(fx, true);
      }
      if (feverTimer <= 0) {
        feverTimer = 0;
        setStatus('FEVER 結束！繼續瞄準 3 個轉輪同推跌罐罐！');
        updateHUD();
      }
    }

    // 3. Integrate Bodies (with True 3D Multi-Layer Coin Support!)
    var gravity = 3.2;
    for (var i = 0; i < bodies.length; i++) {
      var b = bodies[i];
      if (b.dead) continue;

      if (b.fallingOff) {
        b.vx = Math.max(-0.6, Math.min(0.6, b.vx));
        b.vy = Math.max(-0.2, Math.min(0.75, b.vy));
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.vz -= gravity * dt;
        b.z += b.vz * dt;
        b.rot += 6.5 * dt;
        if (b.z < -0.52 || b.y > 1.38 || !isFinite(b.x) || !isFinite(b.y) || !isFinite(b.z)) {
          b.dead = true;
        }
        continue;
      }

      // Coin actively falling down the vertical backboard chute
      if (b.droppingFromChute) {
        b.vz -= 1.78 * dt;
        b.z += b.vz * dt;
        b.x = Math.max(-(DECK_HALF_W - b.r), Math.min(DECK_HALF_W - b.r, b.x + b.vx * dt));
        b.y = 0.035;
        b.rot += 7.5 * dt;

        // STRICT CIRCLE HIT: Only spin a wheel when the falling coin physically passes into its circle!
        if (!b.hitWheel && b.z <= WHEEL_Z + 0.08 && b.z >= WHEEL_Z - 0.15) {
          for (var wIdx = 0; wIdx < 3; wIdx++) {
            if (Math.abs(b.x - WHEEL_XS[wIdx]) <= 0.22) {
              b.hitWheel = true;
              b.vx += (b.x - WHEEL_XS[wIdx]) * 0.7 + (Math.random() - 0.5) * 0.14;
              b.vz = Math.max(b.vz, -0.42);
              spinWheel(wIdx);
              break;
            }
          }
        }

        // Exit bottom chrome roller bar onto moving pusher shelf (may land on top of existing coins!)
        if (b.z <= PUSHER_H + 0.095) {
          b.droppingFromChute = false;
          b.y = Math.max(0.08, Math.min(pusherY - 0.04, 0.11));
          b.vy = 0.34 + Math.random() * 0.22;
        }
        continue;
      }

      // Compute true 3D support surface: base deck/pusher OR any flat coin underneath!
      var baseFloorZ = getBaseFloorZ(b);
      var floorZ = baseFloorZ;
      var supporter = null;
      var maxSupportZ = baseFloorZ + 0.092;
      for (var s = 0; s < bodies.length; s++) {
        var o = bodies[s];
        if (o === b || o.dead || o.fallingOff || o.droppingFromChute) continue;
        if (!isCoinLike(o)) continue;
        var oTop = o.z + o.h;
        if (oTop <= floorZ || oTop > maxSupportZ) continue;
        if (b.z < o.z + o.h * 0.42 || oTop > b.z + 0.025) continue;
        var sRx = (b.r + o.r) * 0.72;
        var sRy = sRx * COIN_Y_ASPECT;
        var sdx = (b.x - o.x) / sRx;
        var sdy = (b.y - o.y) / sRy;
        if (sdx * sdx + sdy * sdy < 1.0) {
          floorZ = oTop;
          supporter = o;
        }
      }

      // Ride friction with pusher shelf (whether directly on pusher or stacked on a pusher coin!)
      if (baseFloorZ === PUSHER_H && b.z <= floorZ + 0.015) {
        b.y += pusherDelta * 0.84;
      }
      // Piggyback friction when resting on top of a sliding lower coin!
      if (supporter && Math.abs(b.z - floorZ) < 0.014) {
        b.x += supporter.vx * dt * 0.45;
        b.y += supporter.vy * dt * 0.55;
      }

      // Vertical gravity onto deck or stacked coin surface
      if (b.z > floorZ) {
        b.vz -= gravity * dt;
        b.z += b.vz * dt;
        if (b.z <= floorZ) {
          b.z = floorZ;
          if (!b.clinked || Math.abs(b.vz) > 0.38) {
            b.clinked = true;
            sfxClink();
          }
          if (Math.abs(b.vz) > 0.45) {
            b.vz = -b.vz * 0.22;
          } else {
            b.vz = 0;
          }
        }
      } else {
        b.z = floorZ;
        b.vz = 0;
      }

      // Horizontal velocity + arcade metal friction (plus front-lip bevel braking for heavy/JP prizes!)
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      var drag = Math.pow(0.06, dt);
      b.vx *= drag;
      if (b.z < PUSHER_H * 0.85 && b.y >= 0.84) {
        var bHold = getHoldSeconds(b.kind);
        var lipDrag = bHold > 0 ? Math.pow(Math.max(0.008, 0.06 / (1 + bHold * 0.55)), dt) : drag;
        b.vy *= lipDrag;
      } else {
        b.vy *= drag;
      }
    }

    // 4. Multi-pass collision, chain-pushing & natural coin-stacking solver
    for (var pass = 0; pass < 6; pass++) {
      resolveCollisions(dt, pass === 0);
    }

    // 5. Check Front Edge Hold Timers & Prize Drops (PRIZE WIN!)
    var scoredAny = false;
    for (var m = 0; m < bodies.length; m++) {
      var item = bodies[m];
      if (item.dead) continue;
      if (!isFinite(item.x) || !isFinite(item.y) || !isFinite(item.z)) {
        item.dead = true;
        continue;
      }
      if (item.fallingOff || item.droppingFromChute) continue;

      var holdTarget = getHoldSeconds(item.kind);
      var irY = ryWorld(item);
      var lipStartY = DECK_FRONT_Y - irY * 0.45;
      var lipCapY = DECK_FRONT_Y + irY * 0.30;
      var dropThresholdY = DECK_FRONT_Y + irY * 0.38;

      if (item.z < PUSHER_H * 0.85 && item.y >= lipStartY) {
        if (holdTarget > 0 && item.lipHold < holdTarget) {
          item.lipClinging = true;
          // Active coin pressure behind it speeds up tipping slightly (+25%), while respecting stay time!
          item.lipHold += dt * (item.vy > 0.04 ? 1.25 : 1.0);
          if (item.y > lipCapY) {
            item.y = lipCapY;
            item.vy *= 0.22;
          }
        } else {
          item.lipClinging = false;
          if (item.lipHold >= holdTarget && item.y >= DECK_FRONT_Y - irY * 0.12) {
            item.y = Math.max(item.y, dropThresholdY + 0.01);
          }
        }
      } else {
        item.lipClinging = false;
      }

      if (item.y > dropThresholdY && (!item.lipClinging || holdTarget <= 0)) {
        item.lipClinging = false;
        item.fallingOff = true;
        item.vy = Math.min(0.65, Math.max(item.vy, 0.38));
        item.vz = -0.18;

        // Award points & bonus coins!
        score += item.points;
        coinsLeft += item.bonusCoins;
        chuteGlow = Math.min(1, chuteGlow + (item.kind === 'coin' ? 0.35 : 0.95));
        scoredAny = true;

        if (item.kind === 'coin') {
          fever = Math.min(100, fever + 7);
          sfxWinCoin();
          spawnFloater(item.x, DECK_FRONT_Y, 0.08, '+10', '#ffd400', false);
          spawnConfetti(item.x, DECK_FRONT_Y, 0.05, 5, ['#e2e8f0', '#38bdf8', '#ffd400']);
        } else if (item.kind === 'can') {
          cansWon++;
          fever = Math.min(100, fever + 24);
          sfxWinPrize();
          setStatus('🥫 推跌魚罐罐！+50 分再送 4 個銀仔！');
          spawnFloater(item.x, DECK_FRONT_Y, 0.14, '🥫 魚罐罐 +50!', '#fb923c', true);
          spawnConfetti(item.x, DECK_FRONT_Y, 0.1, 18);
        } else if (item.kind === 'catcoin') {
          fever = Math.min(100, fever + 20);
          sfxWinPrize();
          setStatus('🐱 推跌奶黃包大金幣！+80 分送 3 幣！');
          spawnFloater(item.x, DECK_FRONT_Y, 0.14, '🐱 奶黃包 +80!', '#ffd400', true);
          spawnConfetti(item.x, DECK_FRONT_Y, 0.1, 16);
        } else if (item.kind === 'star') {
          starsWon++;
          fever = 100;
          sfxWinPrize();
          spawnFloater(item.x, DECK_FRONT_Y, 0.16, '⭐ 星星大獎 +120!', '#fffdf4', true);
          spawnConfetti(item.x, DECK_FRONT_Y, 0.12, 26);
        } else if (item.kind === 'orb') {
          jackpotOrbs++;
          fever = Math.min(100, fever + 25);
          sfxOrbCollect();
          spawnConfetti(item.x, DECK_FRONT_Y, 0.14, 24, ['#f472b6', '#a855f7', '#38bdf8', '#fef08a', '#ffffff']);
          if (jackpotOrbs >= 3) {
            spawnFloater(item.x, DECK_FRONT_Y, 0.18, '🧸 奶黃包公仔 3/3 集齊！', '#f9a8d4', true);
            triggerJackpot('🧸 集齊 3 隻奶黃包 JP 毛公仔！');
          } else {
            setStatus('🧸 推跌奶黃包 JP 毛公仔（' + jackpotOrbs + '/3）！再推 ' + (3 - jackpotOrbs) + ' 隻必爆 JACKPOT！');
            spawnFloater(item.x, DECK_FRONT_Y, 0.16, '🧸 JP 公仔 ' + jackpotOrbs + '/3 (+100)', '#f472b6', true);
          }
        }
      }
    }

    // Cleanup dead bodies & cap total coins gracefully for silky 60fps
    if (bodies.length > 0) {
      bodies = bodies.filter(function (b) { return !b.dead; });
    }
    if (bodies.length > 155) {
      // Remove oldest ordinary coin far in the back if pile gets massive
      for (var r = 0; r < bodies.length; r++) {
        if (bodies[r].kind === 'coin' && !bodies[r].fallingOff) {
          bodies.splice(r, 1);
          break;
        }
      }
    }

    if (scoredAny) {
      ensurePrizesOnDeck();
      if (fever >= 100 && feverTimer <= 0) {
        triggerFever();
      } else {
        updateHUD();
      }
    }

    // Update particles & floaters
    for (var p = particles.length - 1; p >= 0; p--) {
      var pt = particles[p];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += 320 * dt;
      pt.life -= dt;
      if (pt.life <= 0) particles.splice(p, 1);
    }

    for (var f = floaters.length - 1; f >= 0; f--) {
      var fl = floaters[f];
      fl.y -= 48 * dt;
      fl.life -= dt;
      if (fl.life <= 0) floaters.splice(f, 1);
    }
  }

  /* ------------------------------------------------------------------------
     3D Perspective Canvas Renderer
     ------------------------------------------------------------------------ */
  function drawQuad(p1, p2, p3, p4, fillStyle, strokeStyle, lineWidth) {
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.lineTo(p3.x, p3.y);
    ctx.lineTo(p4.x, p4.y);
    ctx.closePath();
    if (fillStyle) {
      ctx.fillStyle = fillStyle;
      ctx.fill();
    }
    if (strokeStyle) {
      ctx.strokeStyle = strokeStyle;
      ctx.lineWidth = lineWidth || 1.5;
      ctx.stroke();
    }
  }

  function drawRouletteWheel(cx, cy, r, primary, bright, dark, wState, withMascot) {
    if (r < 4) return;
    ctx.save();

    var angle = wState ? wState.angle : 0;
    var flash = wState ? wState.hitFlash : 0;
    var isSpinning = wState ? wState.spinning : false;

    // Ornate 24K Golden Wings behind Center Nai Wong Bao Medallion (matching concept art!)
    if (withMascot) {
      ctx.save();
      var wingGrad = ctx.createLinearGradient(cx - r * 1.55, cy - r * 0.4, cx + r * 1.55, cy + r * 0.5);
      wingGrad.addColorStop(0, '#b45309');
      wingGrad.addColorStop(0.5, '#fef08a');
      wingGrad.addColorStop(1, '#b45309');
      ctx.fillStyle = wingGrad;
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 1.2;
      for (var wSide = -1; wSide <= 1; wSide += 2) {
        for (var feather = 0; feather < 3; feather++) {
          ctx.beginPath();
          var fy = cy - r * 0.15 + feather * r * 0.34;
          var fw = r * (1.48 - feather * 0.16);
          ctx.moveTo(cx + wSide * r * 0.65, fy - r * 0.14);
          ctx.quadraticCurveTo(cx + wSide * fw, fy - r * 0.24, cx + wSide * (fw + r * 0.12), fy + r * 0.05);
          ctx.quadraticCurveTo(cx + wSide * (fw * 0.85), fy + r * 0.22, cx + wSide * r * 0.65, fy + r * 0.14);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    // Outer ambient glow (flashes intensely when struck by a falling coin!)
    var glowR = r * (1.48 + flash * 0.42);
    var glow = ctx.createRadialGradient(cx, cy, r * 0.35, cx, cy, glowR);
    glow.addColorStop(0, flash > 0.2 ? '#ffffff' : bright);
    glow.addColorStop(0.6, primary);
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = Math.min(0.95, (feverTimer > 0 || jackpotTimer > 0 ? 0.52 : 0.34) + flash * 0.55);
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(cx, cy, glowR, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    // Outer beveled chrome/gold bezel ring
    var rimGrad = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
    if (withMascot || flash > 0.25 || alignWinFlash > 0) {
      rimGrad.addColorStop(0, '#fffbeb');
      rimGrad.addColorStop(0.45, '#fbbf24');
      rimGrad.addColorStop(1, '#92400e');
    } else {
      rimGrad.addColorStop(0, '#f8fafc');
      rimGrad.addColorStop(0.5, '#94a3b8');
      rimGrad.addColorStop(1, '#334155');
    }
    ctx.fillStyle = rimGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 1.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // 4 Cardinal direction notch markers (Top / Right / Bottom / Left) on rim
    ctx.fillStyle = '#fef08a';
    for (var notch = 0; notch < 4; notch++) {
      var na = notch * (Math.PI * 0.5) - Math.PI * 0.5;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(na) * r * 1.02, cy + Math.sin(na) * r * 1.02, Math.max(1.5, r * 0.08), 0, Math.PI * 2);
      ctx.fill();
    }

    // Backlit rotating wheel disc (rotates dynamically with angle!)
    var segCount = 8;
    for (var s = 0; s < segCount; s++) {
      var a0 = angle + (s * Math.PI * 2) / segCount;
      var a1 = a0 + (Math.PI * 2) / segCount;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, r * 0.92, a0, a1);
      ctx.closePath();
      ctx.fillStyle = s % 2 === 0 ? primary : dark;
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.36)';
      ctx.lineWidth = 0.8;
      ctx.stroke();
    }

    // Concentric backlit radar rings (matching concept art!)
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.66, 0, Math.PI * 2);
    ctx.stroke();

    // Center hub (Nai Wong Bao portrait on center wheel, glowing core on side wheels)
    if (withMascot && mascotPhoto.complete && mascotPhoto.naturalWidth > 0) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.48, 0, Math.PI * 2);
      ctx.clip();
      ctx.drawImage(mascotPhoto, cx - r * 0.5, cy - r * 0.5, r, r);
      ctx.restore();
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.48, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      var hubGrad = ctx.createRadialGradient(cx - r * 0.1, cy - r * 0.1, 1, cx, cy, r * 0.36);
      hubGrad.addColorStop(0, '#ffffff');
      hubGrad.addColorStop(0.55, bright);
      hubGrad.addColorStop(1, dark);
      ctx.fillStyle = hubGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.35, 0, Math.PI * 2);
      ctx.fill();
    }

    // BOLD GLEAMING DIRECTIONAL POINTER ARROW (angle 0 = UP ⬆️, PI/2 = RIGHT ➡️, PI = DOWN ⬇️, 3PI/2 = LEFT ⬅️)
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);

    // Glowing arrow shaft + crisp triangular arrowhead extending to rim
    ctx.shadowColor = isSpinning || alignWinFlash > 0 ? '#fef08a' : '#0f172a';
    ctx.shadowBlur = isSpinning || alignWinFlash > 0 ? 10 : 4;
    ctx.fillStyle = alignWinFlash > 0 ? '#ffffff' : '#fef08a';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.96);           // Sharp arrow tip at outer rim!
    ctx.lineTo(r * 0.34, -r * 0.44);    // Right wing of arrowhead
    ctx.lineTo(r * 0.13, -r * 0.44);    // Right shaft notch
    ctx.lineTo(r * 0.11, -r * 0.12);    // Base near hub
    ctx.lineTo(-r * 0.11, -r * 0.12);
    ctx.lineTo(-r * 0.13, -r * 0.44);   // Left shaft notch
    ctx.lineTo(-r * 0.34, -r * 0.44);   // Left wing of arrowhead
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Glossy dome highlight
    ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.beginPath();
    ctx.ellipse(cx - r * 0.2, cy - r * 0.34, r * 0.36, r * 0.18, -0.35, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawElectricRing(cx, cy, r, pulse, isGold777, hitFlash) {
    if (r < 3) return;
    ctx.save();
    var isGold = !!isGold777;
    var flash = hitFlash || 0;
    var outerR = (isGold || flash > 0.05) ? r * (1.46 + pulse * 0.16 + flash * 0.25) : r * 1.32;
    var g = ctx.createRadialGradient(cx, cy, r * 0.2, cx, cy, outerR);
    if (isGold) {
      g.addColorStop(0, flash > 0.1 ? 'rgba(255, 255, 255, 0.95)' : 'rgba(254, 240, 138, ' + (0.62 + pulse * 0.28) + ')');
      g.addColorStop(0.55, 'rgba(245, 158, 11, ' + (0.42 + pulse * 0.22) + ')');
      g.addColorStop(1, 'rgba(0,0,0,0)');
    } else {
      g.addColorStop(0, flash > 0.1 ? 'rgba(255, 255, 255, 0.92)' : 'rgba(56, 189, 248, ' + (0.44 + pulse * 0.28) + ')');
      g.addColorStop(0.6, 'rgba(37, 99, 235, ' + (0.35 + pulse * 0.22) + ')');
      g.addColorStop(1, 'rgba(0,0,0,0)');
    }
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, outerR, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = isGold ? '#78350f' : '#172554';
    ctx.strokeStyle = isGold ? '#fef08a' : flash > 0.1 ? '#ffffff' : '#60a5fa';
    ctx.lineWidth = isGold ? 2.4 : 1.9;
    ctx.beginPath();
    ctx.arc(cx, cy, r * (isGold ? 1.08 : 1.0), 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = isGold ? '#f59e0b' : '#38bdf8';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.72, 0, Math.PI * 2);
    ctx.stroke();

    if (isGold) {
      ctx.fillStyle = '#fffbeb';
      ctx.font = '900 ' + Math.max(8, Math.round(r * 0.74)) + 'px "Noto Sans TC", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('777', cx, cy + 0.5);
    } else {
      ctx.fillStyle = (pulse > 0.55 || flash > 0.1) ? '#ffffff' : '#7dd3fc';
      ctx.beginPath();
      ctx.moveTo(cx + r * 0.14, cy - r * 0.46);
      ctx.lineTo(cx - r * 0.28, cy + r * 0.04);
      ctx.lineTo(cx - r * 0.02, cy + r * 0.04);
      ctx.lineTo(cx - r * 0.16, cy + r * 0.48);
      ctx.lineTo(cx + r * 0.28, cy - r * 0.06);
      ctx.lineTo(cx + r * 0.02, cy - r * 0.06);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  function drawMirroredBody(b, side) {
    if (b.fallingOff || b.droppingFromChute) return;
    // Only reflect bodies visible within the mirror's reflection range on that side
    var distFromWall = Math.abs(b.x - side * DECK_HALF_W);
    if (distFromWall > 1.38) return;

    var mx = side * 2 * MIRROR_X - b.x;
    var base = project(mx, b.y, b.z);
    var top = project(mx, b.y, b.z + b.h);
    if (!isFinite(base.x) || !isFinite(base.y) || !isFinite(top.x) || !isFinite(top.y)) return;
    if (base.x < -40 || base.x > W + 40) return;

    var rx = Math.max(2.5, Math.min(W * 0.18, b.r * (W * 0.495) * base.s));
    var ry = Math.max(1.8, Math.min(H * 0.13, rx * (0.54 + Math.min(0.16, Math.max(0, b.y) * 0.14))));
    var alpha = Math.max(0.14, 0.72 - distFromWall * 0.42);

    ctx.save();
    ctx.globalAlpha = alpha;

    if (b.kind === 'orb') {
      if (jpPlushImg.complete && jpPlushImg.naturalWidth > 0) {
        var mpW = rx * 2.15;
        var mpH = mpW * (jpPlushImg.naturalHeight / jpPlushImg.naturalWidth);
        ctx.save();
        ctx.translate(base.x, base.y + ry * 0.72);
        ctx.scale(-1, 1);
        ctx.drawImage(jpPlushImg, -mpW * 0.5, -mpH, mpW, mpH);
        ctx.restore();
      } else {
        var ocx = (base.x + top.x) * 0.5;
        var ocy = (base.y + top.y) * 0.5;
        var or = Math.max(4, rx * 0.92);
        var og = ctx.createRadialGradient(ocx, ocy, 1, ocx, ocy, or * 1.6);
        og.addColorStop(0, '#fef08a');
        og.addColorStop(0.42, '#f472b6');
        og.addColorStop(0.75, 'rgba(147, 51, 234, 0.65)');
        og.addColorStop(1, 'rgba(56, 189, 248, 0)');
        ctx.fillStyle = og;
        ctx.beginPath();
        ctx.arc(ocx, ocy, or * 1.6, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (b.kind === 'can') {
      if (canImg.complete && canImg.naturalWidth > 0) {
        var mcW = rx * 2.25;
        var mcH = mcW * (canImg.naturalHeight / canImg.naturalWidth);
        ctx.drawImage(canImg, base.x - mcW * 0.5, base.y + ry * 0.85 - mcH, mcW, mcH);
      } else {
        ctx.fillStyle = '#ea580c';
        ctx.beginPath();
        ctx.ellipse(base.x, base.y, rx, ry, 0, 0, Math.PI);
        ctx.lineTo(top.x - rx, top.y);
        ctx.ellipse(top.x, top.y, rx, ry, 0, Math.PI, 0, true);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#e2e8f0';
        ctx.beginPath();
        ctx.ellipse(top.x, top.y, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (b.kind === 'catcoin' || b.kind === 'star') {
      ctx.fillStyle = '#b45309';
      ctx.beginPath();
      ctx.ellipse(base.x, base.y, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.ellipse(top.x, top.y, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Crisp silver coin twin inside the smoked side mirror (just like real mirrored coin stacks!)
      ctx.fillStyle = '#475569';
      ctx.beginPath();
      ctx.ellipse(base.x, base.y, rx, ry, 0, 0, Math.PI);
      ctx.lineTo(top.x - rx, top.y);
      ctx.ellipse(top.x, top.y, rx, ry, 0, Math.PI, 0, true);
      ctx.closePath();
      ctx.fill();

      var cg = ctx.createRadialGradient(top.x - rx * 0.25, top.y - ry * 0.25, 0.5, top.x, top.y, rx);
      cg.addColorStop(0, '#f8fafc');
      cg.addColorStop(0.55, '#cbd5e1');
      cg.addColorStop(1, '#64748b');
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.ellipse(top.x, top.y, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.55)';
      ctx.lineWidth = 0.85;
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawSideMirrors(sortedBodies) {
    var isFever = feverTimer > 0 || jackpotTimer > 0;
    var bTL = project(-DECK_HALF_W, 0, BACKBOARD_TOP_Z);
    var canopyH = Math.max(15, bTL.y + 2);

    for (var side = -1; side <= 1; side += 2) {
      var isLeft = side < 0;
      var outerX = isLeft ? 5 : W - 5;
      var railBackTop = project(side * RAIL_OUTER_W, 0, BACKBOARD_TOP_Z);
      var railBackMid = project(side * RAIL_OUTER_W, 0, 0.40);
      var railFrontBot = project(side * RAIL_OUTER_W, DECK_FRONT_Y, 0.23);

      ctx.save();
      // Clip strictly to the left or right smoked-mirror side wall panel hugging the outer steel rail
      ctx.beginPath();
      ctx.moveTo(outerX, canopyH * 0.55);
      ctx.lineTo(railBackTop.x, canopyH * 0.55);
      ctx.lineTo(railBackMid.x, railBackMid.y);
      ctx.lineTo(railFrontBot.x, H - 4);
      ctx.lineTo(outerX, H - 4);
      ctx.closePath();
      ctx.clip();

      // 1. Deep Smoked-Mirror Glass Base Gradient
      var mirBase = ctx.createLinearGradient(outerX, 0, railBackTop.x, 0);
      mirBase.addColorStop(0, '#070d1b');
      mirBase.addColorStop(0.55, '#132138');
      mirBase.addColorStop(1, '#1d3252');
      ctx.fillStyle = mirBase;
      ctx.fillRect(0, 0, W, H);

      // 2. Reflected Backboard Edge positioned cleanly beyond the reflected vertical cyan tube (matches photo-1.jpg!)
      var mWallNear = project(side * (RAIL_OUTER_W + 0.11), 0, BACKBOARD_TOP_Z);
      var mWallFar = project(side * (RAIL_OUTER_W + 1.05), 0, BACKBOARD_TOP_Z);
      var mWallNearB = project(side * (RAIL_OUTER_W + 0.11), 0, 0);
      var mWallFarB = project(side * (RAIL_OUTER_W + 1.05), 0, 0);

      ctx.save();
      ctx.globalAlpha = 0.78;
      var mBackGrad = ctx.createLinearGradient(mWallNear.x, mWallNear.y, mWallFarB.x, mWallFarB.y);
      mBackGrad.addColorStop(0, '#334155');
      mBackGrad.addColorStop(0.55, '#1e293b');
      mBackGrad.addColorStop(1, '#0f172a');
      drawQuad(mWallNear, mWallFar, mWallFarB, mWallNearB, mBackGrad, 'rgba(148, 163, 184, 0.35)', 1);

      // Reflected crimson marquee bulb column right beside the reflected cyan vertical bar
      var colW = Math.max(8, Math.abs(mWallNear.x - mWallFar.x) * 0.19);
      var colX = isLeft ? mWallNear.x - colW : mWallNear.x;
      var colH = mWallNearB.y - mWallNear.y;
      var mColGrad = ctx.createLinearGradient(0, mWallNear.y, 0, mWallNearB.y);
      mColGrad.addColorStop(0, '#b91c1c');
      mColGrad.addColorStop(1, '#7f1d1d');
      ctx.fillStyle = mColGrad;
      ctx.fillRect(colX, mWallNear.y, colW, colH);

      var mBulbs = 6;
      for (var mbi = 0; mbi < mBulbs; mbi++) {
        var mby = mWallNear.y + ((mbi + 0.5) / mBulbs) * (colH - 8);
        var mbx = colX + colW * 0.5;
        var mbOn = Math.floor(clock * (isFever ? 10 : 3.2) + mbi) % 2 === 0;
        var mbg = ctx.createRadialGradient(mbx, mby, 0.5, mbx, mby, colW * 0.9);
        mbg.addColorStop(0, mbOn ? '#ffffff' : '#fde047');
        mbg.addColorStop(0.5, 'rgba(251, 191, 36, 0.72)');
        mbg.addColorStop(1, 'rgba(251, 191, 36, 0)');
        ctx.fillStyle = mbg;
        ctx.beginPath();
        ctx.arc(mbx, mby, colW * 0.9, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = mbOn ? '#fffbeb' : '#facc15';
        ctx.beginPath();
        ctx.arc(mbx, mby, Math.max(1.8, colW * 0.25), 0, Math.PI * 2);
        ctx.fill();
      }

      // Reflected Wheel (Red on left mirror, Green on right mirror) + live hitFlash!
      var wState = isLeft ? wheelStates[0] : wheelStates[2];
      var mWheelX = side * (RAIL_OUTER_W + 0.54);
      var mWheelPt = project(mWheelX, 0, WHEEL_Z);
      var mWheelR = Math.max(10, Math.abs(mWallNear.x - mWallFar.x) * 0.26);
      var mPrimary = isLeft ? '#dc2626' : '#16a34a';
      var mBright = isLeft ? '#fca5a5' : '#86efac';
      var mDark = isLeft ? '#7f1d1d' : '#14532d';
      drawRouletteWheel(mWheelPt.x, mWheelPt.y, mWheelR, mPrimary, mBright, mDark, wState, false);

      // Reflected Blue ⚡ Medallion Ring directly below wheel!
      var mRingPt = project(mWheelX, 0, RING_Z);
      var mPulse = 0.5 + 0.5 * Math.sin(clock * (isFever ? 9 : 3.2) - (isLeft ? 0 : 2.2));
      drawElectricRing(mRingPt.x, mRingPt.y, mWheelR * 0.68, mPulse, false, wState.hitFlash);

      // Reflected Mini Red 7-Segment LED Credit Counter (exact detail from photo-1.jpg!)
      var ledPt = project(mWheelX, 0, 1.07);
      var ledW = Math.max(20, mWheelR * 1.45);
      var ledH = 14;
      ctx.fillStyle = '#09090b';
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 1.4;
      ctx.fillRect(ledPt.x - ledW * 0.5, ledPt.y - ledH * 0.5, ledW, ledH);
      ctx.strokeRect(ledPt.x - ledW * 0.5, ledPt.y - ledH * 0.5, ledW, ledH);
      ctx.fillStyle = '#f87171';
      ctx.font = 'bold 10px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(isLeft ? '08' : '12', ledPt.x, ledPt.y + 0.5);
      ctx.restore();

      // 3. Reflected Stainless-Steel Deck & Moving Pusher Shelf inside Side Mirror!
      var mDeckNearB = project(side * (RAIL_OUTER_W + 0.11), 0, 0);
      var mDeckFarB = project(side * (RAIL_OUTER_W + 1.45), 0, 0);
      var mDeckFarF = project(side * (RAIL_OUTER_W + 1.45), DECK_FRONT_Y, 0);
      var mDeckNearF = project(side * (RAIL_OUTER_W + 0.11), DECK_FRONT_Y, 0);
      var mDeckGrad = ctx.createLinearGradient(0, mDeckNearB.y, 0, mDeckNearF.y);
      mDeckGrad.addColorStop(0, 'rgba(20, 32, 54, 0.72)');
      mDeckGrad.addColorStop(0.55, 'rgba(51, 65, 85, 0.55)');
      mDeckGrad.addColorStop(1, 'rgba(30, 41, 59, 0.65)');
      drawQuad(mDeckNearB, mDeckFarB, mDeckFarF, mDeckNearF, mDeckGrad, null);

      // Reflected moving pusher shelf + glowing 24K gold front edge!
      var mpNearB = project(side * (RAIL_OUTER_W + 0.11), 0.01, PUSHER_H);
      var mpFarB = project(side * (RAIL_OUTER_W + 1.35), 0.01, PUSHER_H);
      var mpFarF = project(side * (RAIL_OUTER_W + 1.35), pusherY, PUSHER_H);
      var mpNearF = project(side * (RAIL_OUTER_W + 0.11), pusherY, PUSHER_H);
      var mpNearBot = project(side * (RAIL_OUTER_W + 0.11), pusherY, 0);
      var mpFarBot = project(side * (RAIL_OUTER_W + 1.35), pusherY, 0);
      drawQuad(mpNearB, mpFarB, mpFarF, mpNearF, 'rgba(100, 116, 139, 0.44)', 'rgba(226, 232, 240, 0.25)', 1);
      drawQuad(mpNearF, mpFarF, mpFarBot, mpNearBot, 'rgba(217, 119, 6, 0.58)', 'rgba(254, 240, 138, 0.35)', 1);

      // 4. LIVE REAL-TIME REFLECTED COINS, CANS, STARS & JP ORBS inside Side Mirror!
      for (var bi = 0; bi < sortedBodies.length; bi++) {
        drawMirroredBody(sortedBodies[bi], side);
      }

      // 5. Reflected Parallel Cyan LED Light Bar & Vertical Corner Tube (signature double-neon look!)
      ctx.save();
      ctx.globalAlpha = 0.78;
      ctx.shadowColor = isFever ? '#fbbf24' : '#38bdf8';
      ctx.shadowBlur = 13;
      var mLedGrad = ctx.createLinearGradient(0, mWallNear.y, 0, mDeckNearF.y);
      mLedGrad.addColorStop(0, isFever ? '#fef08a' : '#e0f2fe');
      mLedGrad.addColorStop(0.5, isFever ? '#f97316' : '#38bdf8');
      mLedGrad.addColorStop(1, isFever ? '#fde047' : '#7dd3fc');
      // Reflected horizontal LED bar running back-to-front right inside the mirror
      drawQuad(
        project(side * (RAIL_OUTER_W + 0.02), 0.04, 0.31),
        project(side * (RAIL_OUTER_W + 0.02), DECK_FRONT_Y - 0.02, 0.16),
        project(side * (RAIL_OUTER_W + 0.10), DECK_FRONT_Y - 0.02, 0.18),
        project(side * (RAIL_OUTER_W + 0.10), 0.04, 0.33),
        mLedGrad,
        'rgba(224, 242, 254, 0.85)',
        1
      );
      // Reflected vertical corner neon tube curving up the mirror back corner!
      drawQuad(
        project(side * (RAIL_OUTER_W + 0.02), 0.02, BACKBOARD_TOP_Z),
        project(side * (RAIL_OUTER_W + 0.09), 0.02, BACKBOARD_TOP_Z),
        project(side * (RAIL_OUTER_W + 0.09), 0.04, 0.31),
        project(side * (RAIL_OUTER_W + 0.02), 0.04, 0.31),
        mLedGrad,
        null
      );
      ctx.restore();

      // 6. Smoked Glass Depth Vignette + Diagonal Glossy Mirror Specular Streaks
      var smokeGrad = ctx.createLinearGradient(outerX, 0, railBackTop.x, 0);
      smokeGrad.addColorStop(0, 'rgba(4, 10, 24, 0.45)');
      smokeGrad.addColorStop(0.45, 'rgba(10, 24, 48, 0.14)');
      smokeGrad.addColorStop(0.92, 'rgba(56, 189, 248, 0.14)');
      smokeGrad.addColorStop(1, 'rgba(224, 242, 254, 0.28)');
      ctx.fillStyle = smokeGrad;
      ctx.fillRect(0, 0, W, H);

      // Diagonal glass mirror sheen streak
      var sheenG = ctx.createLinearGradient(
        isLeft ? 0 : W,
        H * 0.12,
        isLeft ? W * 0.28 : W * 0.72,
        H * 0.68
      );
      sheenG.addColorStop(0, 'rgba(255,255,255,0)');
      sheenG.addColorStop(0.42, 'rgba(224,242,254,0.09)');
      sheenG.addColorStop(0.50, 'rgba(255,255,255,0.16)');
      sheenG.addColorStop(0.58, 'rgba(224,242,254,0.04)');
      sheenG.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = sheenG;
      ctx.fillRect(0, 0, W, H);

      ctx.restore();
    }
  }

  function drawSideRails() {
    var isFever = feverTimer > 0 || jackpotTimer > 0;
    var dTL = project(-DECK_HALF_W, 0, 0);
    var dTR = project(DECK_HALF_W, 0, 0);
    var dFR = project(DECK_HALF_W, DECK_FRONT_Y, 0);
    var dFL = project(-DECK_HALF_W, DECK_FRONT_Y, 0);

    for (var side = -1; side <= 1; side += 2) {
      var innerX = side * DECK_HALF_W;
      var outerX = side * RAIL_OUTER_W;
      var sTB = project(innerX, 0, 0.36);
      var sTF = project(innerX, DECK_FRONT_Y, 0.20);
      var sOB = project(outerX, 0, 0.40);
      var sOF = project(outerX, DECK_FRONT_Y, 0.23);
      var dB = side < 0 ? dTL : dTR;
      var dF = side < 0 ? dFL : dFR;

      // Brushed stainless-steel rail top housing
      var railGrad = ctx.createLinearGradient(sOB.x, sOB.y, sTF.x, sTF.y);
      railGrad.addColorStop(0, '#475569');
      railGrad.addColorStop(0.45, '#94a3b8');
      railGrad.addColorStop(0.85, '#334155');
      railGrad.addColorStop(1, '#1e293b');
      drawQuad(sOB, sOF, sTF, sTB, railGrad, '#cbd5e1', 1.3);

      // Vertical brushed-steel corner column housing (curving up behind backboard corner!)
      var vTopIn = project(innerX, 0, BACKBOARD_TOP_Z);
      var vTopOut = project(outerX, 0, BACKBOARD_TOP_Z);
      drawQuad(vTopOut, vTopIn, sTB, sOB, '#273449', '#64748b', 1.1);

      // Continuous L-shaped Glowing Recessed Cyan LED Light Bar (horizontal + vertical corner rise!)
      ctx.save();
      ctx.shadowColor = isFever ? '#fbbf24' : '#38bdf8';
      ctx.shadowBlur = 15;
      var ledCol = ctx.createLinearGradient(sTB.x, sTB.y, sTF.x, sTF.y);
      ledCol.addColorStop(0, isFever ? '#fffbeb' : '#e0f2fe');
      ledCol.addColorStop(0.5, isFever ? '#f97316' : '#38bdf8');
      ledCol.addColorStop(1, isFever ? '#fef08a' : '#7dd3fc');

      // Horizontal recessed cyan LED strip
      drawQuad(
        project(innerX + side * 0.04, 0.03, 0.34),
        project(innerX + side * 0.04, DECK_FRONT_Y - 0.02, 0.19),
        project(innerX + side * 0.13, DECK_FRONT_Y - 0.02, 0.21),
        project(innerX + side * 0.13, 0.03, 0.36),
        ledCol,
        '#f0f9ff',
        1
      );
      // Vertical cyan LED corner tube curving up along the back edge (exact detail from photo-1.jpg!)
      drawQuad(
        project(innerX + side * 0.04, 0.01, BACKBOARD_TOP_Z),
        project(innerX + side * 0.11, 0.01, BACKBOARD_TOP_Z),
        project(innerX + side * 0.12, 0.03, 0.34),
        project(innerX + side * 0.04, 0.03, 0.34),
        ledCol,
        '#f0f9ff',
        0.9
      );
      ctx.restore();

      // Inner side wall: Metallic Holographic Diamond Prism Strip facing playfield!
      var holoBase = ctx.createLinearGradient(sTB.x, sTB.y, dF.x, dF.y);
      holoBase.addColorStop(0, '#334155');
      holoBase.addColorStop(0.35, '#475569');
      holoBase.addColorStop(0.7, '#64748b');
      holoBase.addColorStop(1, '#334155');
      drawQuad(sTB, sTF, dF, dB, holoBase, 'rgba(248, 250, 252, 0.8)', 1.6);

      // Sharp alternating iridescent diamond prism facets (like photo-1.jpg!)
      var facetCols = [
        'rgba(255, 255, 255, 0.62)',
        'rgba(125, 211, 252, 0.56)',
        'rgba(244, 114, 182, 0.44)',
        'rgba(254, 240, 138, 0.48)',
        'rgba(167, 139, 250, 0.45)',
      ];
      for (var fi = 0; fi < 11; fi++) {
        var fy0 = 0.03 + fi * 0.088;
        var fy1 = fy0 + 0.086;
        var fMid = (fy0 + fy1) * 0.5;
        var topZ0 = 0.34 - fy0 * 0.14;
        var topZ1 = 0.34 - fy1 * 0.14;
        var cIdx = (fi + Math.floor(clock * 2.2)) % facetCols.length;
        // Upper triangle
        var pA = project(innerX, fy0, topZ0);
        var pB = project(innerX, fy1, topZ1);
        var pC = project(innerX, fMid, 0.05);
        ctx.fillStyle = facetCols[cIdx];
        ctx.beginPath();
        ctx.moveTo(pA.x, pA.y);
        ctx.lineTo(pB.x, pB.y);
        ctx.lineTo(pC.x, pC.y);
        ctx.closePath();
        ctx.fill();
        // Lower counter-triangle
        var pD = project(innerX, fy0, 0.03);
        var pE = project(innerX, fy1, 0.03);
        ctx.fillStyle = facetCols[(cIdx + 2) % facetCols.length];
        ctx.beginPath();
        ctx.moveTo(pD.x, pD.y);
        ctx.lineTo(pE.x, pE.y);
        ctx.lineTo(project(innerX, fMid, (topZ0 + topZ1) * 0.42).x, project(innerX, fMid, (topZ0 + topZ1) * 0.42).y);
        ctx.closePath();
        ctx.fill();
      }

      // Machined chrome mounting rivets along inner rail
      [0.24, 0.56, 0.86].forEach(function (ry) {
        var clipPt = project(innerX, ry, 0.12);
        ctx.fillStyle = '#e2e8f0';
        ctx.strokeStyle = '#1e293b';
        ctx.lineWidth = 1;
        ctx.fillRect(clipPt.x - 3, clipPt.y - 4.5, 6, 9);
        ctx.strokeRect(clipPt.x - 3, clipPt.y - 4.5, 6, 9);
      });
    }
  }

  function drawCabinetBackground() {
    var isFever = feverTimer > 0 || jackpotTimer > 0;

    // 1. Deep Dark Steel Arcade Interior Background
    var hallGrad = ctx.createLinearGradient(0, 0, 0, H);
    hallGrad.addColorStop(0, '#070c18');
    hallGrad.addColorStop(0.5, '#111b2e');
    hallGrad.addColorStop(1, '#060a14');
    ctx.fillStyle = hallGrad;
    ctx.fillRect(0, 0, W, H);

    // 2. Rebuilt Wide Industrial Brushed-Steel Backboard (Naturally proportioned, NO CHUICAT banner!)
    var bTL = project(-DECK_HALF_W, 0, BACKBOARD_TOP_Z);
    var bTR = project(DECK_HALF_W, 0, BACKBOARD_TOP_Z);
    var bBR = project(DECK_HALF_W, 0, 0);
    var bBL = project(-DECK_HALF_W, 0, 0);

    var wallGrad = ctx.createLinearGradient(bTL.x, bTL.y, bBR.x, bBR.y);
    if (isFever) {
      wallGrad.addColorStop(0, '#7c2d12');
      wallGrad.addColorStop(0.5, '#991b1b');
      wallGrad.addColorStop(1, '#3b0764');
    } else {
      wallGrad.addColorStop(0, '#475569');
      wallGrad.addColorStop(0.28, '#334155');
      wallGrad.addColorStop(0.68, '#1e293b');
      wallGrad.addColorStop(1, '#0f172a');
    }
    drawQuad(bTL, bTR, bBR, bBL, wallGrad, '#cbd5e1', 1.8);

    // Clip backboard interior details
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(bTL.x, bTL.y);
    ctx.lineTo(bTR.x, bTR.y);
    ctx.lineTo(bBR.x, bBR.y);
    ctx.lineTo(bBL.x, bBL.y);
    ctx.closePath();
    ctx.clip();

    // Brushed horizontal stainless-steel grain across backboard
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
    ctx.lineWidth = 1;
    for (var gy = bTL.y + 4; gy < bBL.y; gy += 5) {
      ctx.beginPath();
      ctx.moveTo(bTL.x, gy);
      ctx.lineTo(bTR.x, gy);
      ctx.stroke();
    }

    // Recessed brushed-steel industrial backing panels + corner rivets (clean, authentic cabinet craft!)
    var stripeW = Math.max(10, (bTR.x - bTL.x) * 0.082);
    var innerL = bTL.x + stripeW + 3;
    var innerR = bTR.x - stripeW - 3;
    var innerH = bBL.y - bTL.y;
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.28)';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(innerL, bTL.y + 4, innerR - innerL, innerH - 22);

    // Subtle colored spotlight haloes behind the 3 wheel stations
    [
      { x: WHEEL_XS[0], col: 'rgba(239, 68, 68, 0.24)' },
      { x: WHEEL_XS[1], col: 'rgba(250, 204, 21, 0.26)' },
      { x: WHEEL_XS[2], col: 'rgba(34, 197, 94, 0.22)' },
    ].forEach(function (sp) {
      var spPt = project(sp.x, 0, WHEEL_Z);
      var spG = ctx.createRadialGradient(spPt.x, spPt.y, 4, spPt.x, spPt.y, (bTR.x - bTL.x) * 0.26);
      spG.addColorStop(0, sp.col);
      spG.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = spG;
      ctx.fillRect(bTL.x, bTL.y, bTR.x - bTL.x, innerH);
    });

    // Left & Right Crimson Marquee Light-Bulb Pillars (6 warm 3D chasing bulbs per side!)
    var colGrad = ctx.createLinearGradient(0, bTL.y, 0, bBL.y);
    colGrad.addColorStop(0, '#dc2626');
    colGrad.addColorStop(0.5, '#991b1b');
    colGrad.addColorStop(1, '#7f1d1d');
    ctx.fillStyle = colGrad;
    ctx.fillRect(bTL.x, bTL.y, stripeW, innerH);
    ctx.fillRect(bTR.x - stripeW, bTR.y, stripeW, innerH);
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(bTL.x, bTL.y, stripeW, innerH);
    ctx.strokeRect(bTR.x - stripeW, bTR.y, stripeW, innerH);

    var bulbCount = 6;
    for (var bi = 0; bi < bulbCount; bi++) {
      var by = bTL.y + ((bi + 0.5) / bulbCount) * (innerH - 14);
      var chaseOn = Math.floor(clock * (isFever ? 10 : 3.2) + bi) % 2 === 0;
      for (var bSide = 0; bSide < 2; bSide++) {
        var bx = bSide === 0 ? bTL.x + stripeW * 0.5 : bTR.x - stripeW * 0.5;
        var bGlow = ctx.createRadialGradient(bx, by, 1, bx, by, stripeW * 0.72);
        bGlow.addColorStop(0, chaseOn ? '#ffffff' : '#fde047');
        bGlow.addColorStop(0.5, chaseOn ? 'rgba(253, 224, 71, 0.88)' : 'rgba(245, 158, 11, 0.42)');
        bGlow.addColorStop(1, 'rgba(245, 158, 11, 0)');
        ctx.fillStyle = bGlow;
        ctx.beginPath();
        ctx.arc(bx, by, stripeW * 0.72, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = chaseOn ? '#fffdf4' : '#facc15';
        ctx.beginPath();
        ctx.arc(bx, by, Math.max(2.3, stripeW * 0.25), 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Brushed-steel rivets in the 4 inner corners of backboard
    [
      [innerL + 6, bTL.y + 10],
      [innerR - 6, bTL.y + 10],
      [innerL + 6, bBL.y - 26],
      [innerR - 6, bBL.y - 26],
    ].forEach(function (rv) {
      ctx.fillStyle = '#cbd5e1';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(rv[0], rv[1], 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });

    // Chrome coin-drop guide pins above the 3 pointer wheels
    ctx.fillStyle = '#f1f5f9';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1;
    [-0.76, -0.28, 0.28, 0.76].forEach(function (px) {
      var peg = project(px, 0, 1.01);
      ctx.beginPath();
      ctx.arc(peg.x, peg.y, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });

    // 3 Interactive Coin-Triggered Pointer Wheels (Red / Winged Gold Nai Wong Bao / Green)
    var wheelR = Math.max(15, (bTR.x - bTL.x) * 0.13);
    var wLeft = project(WHEEL_XS[0], 0, WHEEL_Z);
    var wMid = project(WHEEL_XS[1], 0, WHEEL_Z);
    var wRight = project(WHEEL_XS[2], 0, WHEEL_Z);
    drawRouletteWheel(wLeft.x, wLeft.y, wheelR, '#dc2626', '#fca5a5', '#7f1d1d', wheelStates[0], false);
    drawRouletteWheel(wMid.x, wMid.y, wheelR * 1.14, '#eab308', '#fef08a', '#a16207', wheelStates[1], true);
    drawRouletteWheel(wRight.x, wRight.y, wheelR, '#16a34a', '#86efac', '#14532d', wheelStates[2], false);

    // 3 Illuminated Medallions underneath wheels (Left Blue ⚡ / Center Gold 777 / Right Blue ⚡)
    var ringR = wheelR * 0.62;
    var rLeft = project(WHEEL_XS[0], 0, RING_Z);
    var rMid = project(WHEEL_XS[1], 0, RING_Z);
    var rRight = project(WHEEL_XS[2], 0, RING_Z);
    var p0 = 0.5 + 0.5 * Math.sin(clock * (isFever ? 9 : 3.2));
    var p1 = 0.5 + 0.5 * Math.sin(clock * (isFever ? 9 : 3.2) - 1.1);
    var p2 = 0.5 + 0.5 * Math.sin(clock * (isFever ? 9 : 3.2) - 2.2);
    drawElectricRing(rLeft.x, rLeft.y, ringR, p0, false, wheelStates[0].hitFlash);
    drawElectricRing(rMid.x, rMid.y, ringR * 1.08, p1, true, wheelStates[1].hitFlash);
    drawElectricRing(rRight.x, rRight.y, ringR, p2, false, wheelStates[2].hitFlash);

    // Chrome Horizontal Hinged Mechanical Roller Bar above pusher
    var barTL = project(-DECK_HALF_W, 0, 0.20);
    var barTR = project(DECK_HALF_W, 0, 0.20);
    var barBR = project(DECK_HALF_W, 0, 0.135);
    var barBL = project(-DECK_HALF_W, 0, 0.135);
    var barGrad = ctx.createLinearGradient(0, barTL.y, 0, barBL.y);
    barGrad.addColorStop(0, '#f8fafc');
    barGrad.addColorStop(0.45, '#94a3b8');
    barGrad.addColorStop(1, '#334155');
    drawQuad(barTL, barTR, barBR, barBL, barGrad, '#0f172a', 1);
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.55)';
    ctx.lineWidth = 1.1;
    for (var nx = barTL.x + 8; nx < barTR.x - 6; nx += 10) {
      ctx.beginPath();
      ctx.moveTo(nx, barTL.y);
      ctx.lineTo(nx, barBL.y);
      ctx.stroke();
    }

    ctx.restore(); // end backboard clip

    // 3. Sleek Chrome Overhead Coin-Entry Sliding Rail + Moving Dropper Head
    var railL = project(-DECK_HALF_W + 0.08, 0.035, RAIL_Z);
    var railR = project(DECK_HALF_W - 0.08, 0.035, RAIL_Z);
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.78)';
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(railL.x, railL.y);
    ctx.lineTo(railR.x, railR.y);
    ctx.stroke();

    var aimPt = project(aimX, 0.035, RAIL_Z);
    var aimTarget = project(aimX, 0.035, PUSHER_H + 0.05);
    ctx.save();
    ctx.strokeStyle = isFever ? 'rgba(255, 212, 0, 0.45)' : 'rgba(125, 211, 252, 0.42)';
    ctx.setLineDash([4, 4]);
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(aimPt.x, aimPt.y + 8);
    ctx.lineTo(aimTarget.x, aimTarget.y);
    ctx.stroke();
    ctx.setLineDash([]);

    var dropGrad = ctx.createRadialGradient(aimPt.x - 2.5, aimPt.y - 2.5, 1, aimPt.x, aimPt.y, 8.5);
    dropGrad.addColorStop(0, '#ffffff');
    dropGrad.addColorStop(0.5, '#ffd400');
    dropGrad.addColorStop(1, '#b45309');
    ctx.fillStyle = dropGrad;
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(aimPt.x, aimPt.y, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.moveTo(aimPt.x - 4, aimPt.y + 10);
    ctx.lineTo(aimPt.x + 4, aimPt.y + 10);
    ctx.lineTo(aimPt.x, aimPt.y + 15.5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // 4. Glossy Mirror-Polished Stainless-Steel Lower Deck with Crisp Neon Reflections!
    var dTL = project(-DECK_HALF_W, 0, 0);
    var dTR = project(DECK_HALF_W, 0, 0);
    var dFR = project(DECK_HALF_W, DECK_FRONT_Y, 0);
    var dFL = project(-DECK_HALF_W, DECK_FRONT_Y, 0);

    var deckGrad = ctx.createLinearGradient(0, dTL.y, 0, dFL.y);
    deckGrad.addColorStop(0, '#0f172a');
    deckGrad.addColorStop(0.24, '#1e293b');
    deckGrad.addColorStop(0.58, '#3b4c63');
    deckGrad.addColorStop(0.86, '#64748b');
    deckGrad.addColorStop(1, '#263245');
    drawQuad(dTL, dTR, dFR, dFL, deckGrad, '#cbd5e1', 1.8);

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(dTL.x, dTL.y);
    ctx.lineTo(dTR.x, dTR.y);
    ctx.lineTo(dFR.x, dFR.y);
    ctx.lineTo(dFL.x, dFL.y);
    ctx.closePath();
    ctx.clip();

    // Elongated neon reflections of backboard wheels & bulbs on polished steel deck
    var wheelRefSpecs = [
      { x: -0.84, w: 0.16, c0: 'rgba(248, 113, 113, 0.36)', c1: 'rgba(251, 191, 36, 0.14)' },
      { x: -0.54, w: 0.30, c0: 'rgba(239, 68, 68, ' + (0.30 + wheelStates[0].hitFlash * 0.38) + ')', c1: 'rgba(56, 189, 248, 0.14)' },
      { x:  0.00, w: 0.34, c0: 'rgba(251, 191, 36, ' + (0.36 + wheelStates[1].hitFlash * 0.38) + ')', c1: 'rgba(254, 240, 138, 0.16)' },
      { x:  0.54, w: 0.30, c0: 'rgba(34, 197, 94, ' + (0.28 + wheelStates[2].hitFlash * 0.38) + ')', c1: 'rgba(56, 189, 248, 0.14)' },
      { x:  0.84, w: 0.16, c0: 'rgba(248, 113, 113, 0.36)', c1: 'rgba(251, 191, 36, 0.14)' },
    ];
    for (var wr = 0; wr < wheelRefSpecs.length; wr++) {
      var spec = wheelRefSpecs[wr];
      var rTopL = project(spec.x - spec.w * 0.5, 0.18, 0);
      var rTopR = project(spec.x + spec.w * 0.5, 0.18, 0);
      var rBotR = project(spec.x + spec.w * 0.65, DECK_FRONT_Y, 0);
      var rBotL = project(spec.x - spec.w * 0.65, DECK_FRONT_Y, 0);
      var colRef = ctx.createLinearGradient(0, rTopL.y, 0, rBotL.y);
      colRef.addColorStop(0, spec.c0);
      colRef.addColorStop(0.55, spec.c1);
      colRef.addColorStop(1, 'rgba(0, 0, 0, 0)');
      drawQuad(rTopL, rTopR, rBotR, rBotL, colRef, null);
    }

    // Crisp glowing cyan/gold side LED light-bar reflections spilling across BOTH inner edges of the deck!
    var sideLedRefCol = isFever ? 'rgba(251, 191, 36, 0.44)' : 'rgba(56, 189, 248, 0.44)';
    var sideLedMidCol = isFever ? 'rgba(249, 115, 22, 0.16)' : 'rgba(14, 165, 233, 0.16)';
    var lEdgeGrad = ctx.createLinearGradient(dFL.x, 0, dFL.x + W * 0.22, 0);
    lEdgeGrad.addColorStop(0, sideLedRefCol);
    lEdgeGrad.addColorStop(0.45, sideLedMidCol);
    lEdgeGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = lEdgeGrad;
    ctx.fillRect(dFL.x, dTL.y, W * 0.24, dFL.y - dTL.y);

    var rEdgeGrad = ctx.createLinearGradient(dFR.x, 0, dFR.x - W * 0.22, 0);
    rEdgeGrad.addColorStop(0, sideLedRefCol);
    rEdgeGrad.addColorStop(0.45, sideLedMidCol);
    rEdgeGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = rEdgeGrad;
    ctx.fillRect(dFR.x - W * 0.24, dTL.y, W * 0.24, dFL.y - dTL.y);

    // Anisotropic brushed-steel horizontal sheen lines
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.lineWidth = 1;
    for (var sheenY = dTL.y + 8; sheenY < dFL.y; sheenY += 7) {
      var waveShift = Math.sin(sheenY * 0.11 + clock * 1.4) * 5;
      ctx.beginPath();
      ctx.moveTo(dFL.x + waveShift, sheenY);
      ctx.lineTo(dFR.x + waveShift, sheenY);
      ctx.stroke();
    }

    // Brushed stainless-steel machined longitudinal guide grooves
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.lineWidth = 1.1;
    [-0.6, -0.3, 0, 0.3, 0.6].forEach(function (lx) {
      var a = project(lx, 0.18, 0);
      var b = project(lx, DECK_FRONT_Y, 0);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    });
    ctx.restore();

    // 5. Gleaming Chrome Front Drop Lip (3D beveled edge)
    var lipBL = project(-DECK_HALF_W, DECK_FRONT_Y, -0.065);
    var lipBR = project(DECK_HALF_W, DECK_FRONT_Y, -0.065);
    var lipGrad = ctx.createLinearGradient(0, dFL.y, 0, lipBL.y);
    lipGrad.addColorStop(0, '#f8fafc');
    lipGrad.addColorStop(0.45, '#94a3b8');
    lipGrad.addColorStop(1, '#1e293b');
    drawQuad(dFL, dFR, lipBR, lipBL, lipGrad, '#0f172a', 1.6);

    // 6. Open Illuminated Prize Collector Chute below Front Lip
    var chuteL = project(-DECK_HALF_W * 0.98, DECK_FRONT_Y + 0.06, -0.44);
    var chuteR = project(DECK_HALF_W * 0.98, DECK_FRONT_Y + 0.06, -0.44);
    var chuteGrad = ctx.createLinearGradient(0, lipBL.y, 0, chuteL.y);
    chuteGrad.addColorStop(0, '#070b14');
    chuteGrad.addColorStop(0.55, chuteGlow > 0.05 ? 'rgba(180, 83, 9, ' + (0.35 + chuteGlow * 0.5) + ')' : '#180d20');
    chuteGrad.addColorStop(1, '#05080f');
    drawQuad(lipBL, lipBR, chuteR, chuteL, chuteGrad, 'rgba(148, 163, 184, 0.4)', 1.4);

    [-0.17, -0.29].forEach(function (bz) {
      var rL = project(-DECK_HALF_W * 0.94, DECK_FRONT_Y + 0.02, bz);
      var rR = project(DECK_HALF_W * 0.94, DECK_FRONT_Y + 0.02, bz);
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.6)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(rL.x, rL.y);
      ctx.lineTo(rR.x, rR.y);
      ctx.stroke();
    });

    if (chuteGlow > 0.02) {
      ctx.save();
      ctx.globalAlpha = chuteGlow * 0.55;
      var winGrad = ctx.createRadialGradient(W * 0.5, (lipBL.y + chuteL.y) * 0.5, 8, W * 0.5, (lipBL.y + chuteL.y) * 0.5, W * 0.44);
      winGrad.addColorStop(0, '#fde047');
      winGrad.addColorStop(0.5, '#f97316');
      winGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = winGrad;
      ctx.fillRect(0, lipBL.y, W, H - lipBL.y);
      ctx.restore();
    }
  }

  function drawPusherShelf() {
    var pTL = project(-DECK_HALF_W + 0.01, 0.01, PUSHER_H);
    var pTR = project(DECK_HALF_W - 0.01, 0.01, PUSHER_H);
    var pFR = project(DECK_HALF_W - 0.01, pusherY, PUSHER_H);
    var pFL = project(-DECK_HALF_W + 0.01, pusherY, PUSHER_H);

    var pBL = project(-DECK_HALF_W + 0.01, pusherY, 0);
    var pBR = project(DECK_HALF_W - 0.01, pusherY, 0);

    // Soft ambient shadow cast onto lower stainless-steel deck right in front of pusher
    var shFL = project(-DECK_HALF_W + 0.01, pusherY + 0.055, 0);
    var shFR = project(DECK_HALF_W - 0.01, pusherY + 0.055, 0);
    drawQuad(pBL, pBR, shFR, shFL, 'rgba(2, 6, 23, 0.55)', null);

    // Brushed Stainless-Steel Upper Pusher Slab
    var topGrad = ctx.createLinearGradient(0, pTL.y, 0, pFL.y);
    topGrad.addColorStop(0, feverTimer > 0 || jackpotTimer > 0 ? '#6b2c1a' : '#26344a');
    topGrad.addColorStop(0.5, '#475569');
    topGrad.addColorStop(1, '#94a3b8');
    drawQuad(pTL, pTR, pFR, pFL, topGrad, '#f8fafc', 1.3);

    // Subtle colored reflection pools of the 3 backboard wheels on top of brushed pusher!
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(pTL.x, pTL.y);
    ctx.lineTo(pTR.x, pTR.y);
    ctx.lineTo(pFR.x, pFR.y);
    ctx.lineTo(pFL.x, pFL.y);
    ctx.closePath();
    ctx.clip();
    var refY = (pTL.y + pFL.y) * 0.55;
    [
      { x: -0.54, c: 'rgba(239, 68, 68, 0.28)' },
      { x: 0,     c: 'rgba(250, 204, 21, 0.30)' },
      { x: 0.54,  c: 'rgba(34, 197, 94, 0.26)' },
    ].forEach(function (rp) {
      var pt = project(rp.x, pusherY * 0.45, PUSHER_H);
      var rg = ctx.createRadialGradient(pt.x, refY, 2, pt.x, refY, 40);
      rg.addColorStop(0, rp.c);
      rg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = rg;
      ctx.fillRect(pt.x - 44, pTL.y, 88, pFL.y - pTL.y);
    });
    ctx.restore();

    // Luxury 24K Gold-Trimmed Brushed-Brass Front Pushing Face
    var faceGrad = ctx.createLinearGradient(0, pFL.y, 0, pBL.y);
    faceGrad.addColorStop(0, '#fef08a');
    faceGrad.addColorStop(0.35, '#f59e0b');
    faceGrad.addColorStop(0.75, '#b45309');
    faceGrad.addColorStop(1, '#78350f');
    drawQuad(pFL, pFR, pBR, pBL, faceGrad, '#0f172a', 1.7);

    var midFaceY = (pFL.y + pBL.y) * 0.5;
    ctx.strokeStyle = feverTimer > 0 || jackpotTimer > 0 ? '#ffffff' : '#fef9c3';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(pFL.x + 6, pFL.y + 2.2);
    ctx.lineTo(pFR.x - 6, pFR.y + 2.2);
    ctx.stroke();

    ctx.fillStyle = '#fef3c7';
    ctx.strokeStyle = '#451a03';
    ctx.lineWidth = 1;
    for (var rv = 0; rv < 7; rv++) {
      var t = 0.08 + (rv / 6) * 0.84;
      var rvx = pFL.x + (pFR.x - pFL.x) * t;
      ctx.beginPath();
      ctx.arc(rvx, midFaceY, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  function drawStarPath(cx, cy, spikes, outerRx, outerRy, innerRx, innerRy, rot) {
    ctx.beginPath();
    for (var i = 0; i < spikes * 2; i++) {
      var rx = i % 2 === 0 ? outerRx : innerRx;
      var ry = i % 2 === 0 ? outerRy : innerRy;
      var ang = rot + (i * Math.PI) / spikes - Math.PI / 2;
      var px = cx + Math.cos(ang) * rx;
      var py = cy + Math.sin(ang) * ry;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }

  function drawBody(b) {
    var base = project(b.x, b.y, b.z);
    var top = project(b.x, b.y, b.z + b.h);
    if (!isFinite(base.x) || !isFinite(base.y) || !isFinite(top.x) || !isFinite(top.y)) return;

    var rx = Math.max(3, Math.min(W * 0.22, b.r * (W * 0.505) * base.s));
    var ry = Math.max(2, Math.min(H * 0.16, rx * (0.55 + Math.min(0.16, Math.max(0, b.y) * 0.14))));
    var innerR = Math.max(0.5, Math.min(rx * 0.25, 2));

    // Subtle dramatic edge teeter wobble when clinging on the front chrome lip!
    var holdTarget = b.lipClinging ? getHoldSeconds(b.kind) : 0;
    var holdRatio = holdTarget > 0 ? Math.max(0, Math.min(1, b.lipHold / holdTarget)) : 0;
    if (b.lipClinging && holdTarget >= 0.3 && !b.fallingOff) {
      var wobSpeed = 12 + holdRatio * 18;
      var wobAmp = (b.kind === 'orb' ? 1.65 : 1.15) * (0.45 + holdRatio * 0.85);
      var wx = Math.sin(clock * wobSpeed + b.id * 1.7) * wobAmp;
      var wy = Math.cos(clock * wobSpeed * 1.2 + b.id) * (wobAmp * 0.35);
      base.x += wx;
      base.y += wy;
      top.x += wx * 1.18;
      top.y += wy;
    }

    // Upright gleaming falling coin sliding down the vertical backboard chute!
    if (b.droppingFromChute && (b.kind === 'coin' || b.kind === 'catcoin')) {
      var isBigDrop = b.kind === 'catcoin';
      var cr = Math.max(6.5, rx * 0.92);
      var spinW = Math.max(cr * 0.34, Math.abs(Math.cos(b.rot)) * cr);
      ctx.save();
      // Crisp bright vertical motion trail so players track every falling coin clearly!
      var trailG = ctx.createLinearGradient(base.x, base.y - cr * 3.0, base.x, base.y);
      trailG.addColorStop(0, 'rgba(255, 255, 255, 0)');
      trailG.addColorStop(1, isBigDrop ? 'rgba(254, 240, 138, 0.52)' : 'rgba(224, 242, 254, 0.52)');
      ctx.fillStyle = trailG;
      ctx.fillRect(base.x - spinW * 0.7, base.y - cr * 2.8, spinW * 1.4, cr * 2.8);

      // Upright gleaming coin disc facing camera
      var uGrad = ctx.createRadialGradient(base.x - spinW * 0.25, base.y - cr * 0.28, 1, base.x, base.y, cr);
      if (isBigDrop) {
        uGrad.addColorStop(0, '#fffbeb');
        uGrad.addColorStop(0.45, '#ffd400');
        uGrad.addColorStop(1, '#b45309');
      } else {
        uGrad.addColorStop(0, '#ffffff');
        uGrad.addColorStop(0.45, '#e2e8f0');
        uGrad.addColorStop(0.85, '#94a3b8');
        uGrad.addColorStop(1, '#475569');
      }
      ctx.shadowColor = isBigDrop ? '#fde047' : '#e0f2fe';
      ctx.shadowBlur = 8;
      ctx.fillStyle = uGrad;
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(base.x, base.y, spinW, cr, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.78)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(base.x, base.y, spinW * 0.64, cr * 0.64, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      return;
    }

    // Crisp cast contact shadow (sits directly on lower coin when stacked, making 2nd/3rd layers pop in 3D!)
    if (!b.fallingOff) {
      var baseFloorZ = getBaseFloorZ(b);
      var isStacked = b.z > baseFloorZ + 0.006;
      var shadowZ = isStacked ? Math.max(baseFloorZ, b.z - 0.008) : baseFloorZ;
      var sh = project(b.x, b.y, shadowZ);
      if (isFinite(sh.x) && isFinite(sh.y)) {
        ctx.fillStyle = isStacked ? 'rgba(2, 6, 23, 0.50)' : 'rgba(2, 6, 23, 0.36)';
        ctx.beginPath();
        ctx.ellipse(sh.x + (isStacked ? 1.5 : 2), sh.y + (isStacked ? 2.2 : 2.5), rx * 1.03, ry * 0.96, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    if (b.kind === 'coin' || b.kind === 'catcoin') {
      var isBig = b.kind === 'catcoin';
      ctx.fillStyle = isBig ? '#b45309' : '#64748b';
      ctx.beginPath();
      ctx.ellipse(base.x, base.y, rx, ry, 0, 0, Math.PI);
      ctx.lineTo(top.x - rx, top.y);
      ctx.ellipse(top.x, top.y, rx, ry, 0, Math.PI, 0, true);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = isBig ? '#17150c' : '#1e293b';
      ctx.lineWidth = 1.25;
      ctx.stroke();

      var grad = ctx.createRadialGradient(top.x - rx * 0.32, top.y - ry * 0.32, innerR, top.x, top.y, rx);
      if (isBig) {
        grad.addColorStop(0, '#fffbeb');
        grad.addColorStop(0.42, '#ffd400');
        grad.addColorStop(1, '#b45309');
      } else {
        grad.addColorStop(0, '#ffffff');
        grad.addColorStop(0.42, '#e2e8f0');
        grad.addColorStop(0.78, '#94a3b8');
        grad.addColorStop(1, '#64748b');
      }
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(top.x, top.y, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = isBig ? '#17150c' : '#334155';
      ctx.lineWidth = 1.25;
      ctx.stroke();

      ctx.strokeStyle = isBig ? 'rgba(120, 53, 15, 0.45)' : 'rgba(51, 65, 85, 0.45)';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.ellipse(top.x, top.y, rx * 0.72, ry * 0.72, 0, 0, Math.PI * 2);
      ctx.stroke();

      if (isBig && catImg.complete && catImg.naturalWidth > 0) {
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(top.x, top.y, rx * 0.68, ry * 0.68, 0, 0, Math.PI * 2);
        ctx.clip();
        ctx.drawImage(catImg, top.x - rx * 0.65, top.y - ry * 0.65, rx * 1.3, ry * 1.3);
        ctx.restore();
      } else if (!isBig && rx > 9) {
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.ellipse(top.x, top.y, rx * 0.45, ry * 0.45, 0, Math.PI * 1.1, Math.PI * 1.85);
        ctx.stroke();
      }
    } else if (b.kind === 'can') {
      if (canImg.complete && canImg.naturalWidth > 0) {
        var canW = rx * 2.26;
        var canH = canW * (canImg.naturalHeight / canImg.naturalWidth);
        ctx.drawImage(canImg, base.x - canW * 0.5, base.y + ry * 0.90 - canH, canW, canH);
      } else {
        var bodyGrad = ctx.createLinearGradient(base.x - rx, 0, base.x + rx, 0);
        bodyGrad.addColorStop(0, '#c2410c');
        bodyGrad.addColorStop(0.35, '#fb923c');
        bodyGrad.addColorStop(0.7, '#ea580c');
        bodyGrad.addColorStop(1, '#7c2d12');

        ctx.fillStyle = bodyGrad;
        ctx.beginPath();
        ctx.ellipse(base.x, base.y, rx, ry, 0, 0, Math.PI);
        ctx.lineTo(top.x - rx, top.y);
        ctx.ellipse(top.x, top.y, rx, ry, 0, Math.PI, 0, true);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#17150c';
        ctx.lineWidth = 1.6;
        ctx.stroke();

        var midY = (base.y + top.y) * 0.52;
        ctx.fillStyle = '#fff8dc';
        ctx.beginPath();
        ctx.ellipse(base.x, midY + 5, rx * 0.96, Math.max(1.5, ry * 0.88), 0, 0, Math.PI);
        ctx.lineTo(base.x - rx * 0.96, midY - 6);
        ctx.ellipse(base.x, midY - 6, rx * 0.96, Math.max(1.5, ry * 0.88), 0, Math.PI, 0, true);
        ctx.closePath();
        ctx.fill();

        var lidGrad = ctx.createRadialGradient(top.x - rx * 0.25, top.y - ry * 0.25, innerR, top.x, top.y, rx);
        lidGrad.addColorStop(0, '#ffffff');
        lidGrad.addColorStop(0.6, '#e5e7eb');
        lidGrad.addColorStop(1, '#9ca3af');
        ctx.fillStyle = lidGrad;
        ctx.beginPath();
        ctx.ellipse(top.x, top.y, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#17150c';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    } else if (b.kind === 'star') {
      drawStarPath(base.x, base.y, 5, rx * 1.15, ry * 1.18, rx * 0.52, ry * 0.55, b.rot * 0.15);
      ctx.fillStyle = '#b45309';
      ctx.fill();
      ctx.strokeStyle = '#17150c';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      var starGrad = ctx.createRadialGradient(top.x - rx * 0.2, top.y - ry * 0.2, innerR, top.x, top.y, rx * 1.15);
      starGrad.addColorStop(0, '#ffffff');
      starGrad.addColorStop(0.35, '#fef08a');
      starGrad.addColorStop(0.8, '#ffd400');
      starGrad.addColorStop(1, '#d97706');
      drawStarPath(top.x, top.y, 5, rx * 1.15, ry * 1.18, rx * 0.52, ry * 0.55, b.rot * 0.15);
      ctx.fillStyle = starGrad;
      ctx.fill();
      ctx.strokeStyle = '#17150c';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    } else if (b.kind === 'orb') {
      // Photorealistic Nai Wong Bao JP Plushie (🧸 奶黃包毛公仔!)
      var orbPulse = 0.88 + 0.12 * Math.sin(clock * 5.2 + b.id);
      if (jpPlushImg.complete && jpPlushImg.naturalWidth > 0) {
        var plushW = rx * 2.25;
        var plushH = plushW * (jpPlushImg.naturalHeight / jpPlushImg.naturalWidth);
        var plushCx = base.x;
        var plushBottomY = base.y + ry * 0.78;
        var plushCy = plushBottomY - plushH * 0.48;

        ctx.save();
        // Soft shimmering VIP gold-pink jackpot halo behind the plushie
        var pAura = ctx.createRadialGradient(plushCx, plushCy, plushW * 0.18, plushCx, plushCy, plushW * 0.92 * orbPulse);
        pAura.addColorStop(0, 'rgba(254, 240, 138, 0.55)');
        pAura.addColorStop(0.55, 'rgba(244, 114, 182, 0.30)');
        pAura.addColorStop(1, 'rgba(56, 189, 248, 0)');
        ctx.fillStyle = pAura;
        ctx.beginPath();
        ctx.arc(plushCx, plushCy, plushW * 0.92 * orbPulse, 0, Math.PI * 2);
        ctx.fill();

        ctx.drawImage(jpPlushImg, plushCx - plushW * 0.5, plushBottomY - plushH, plushW, plushH);
        ctx.restore();
      } else {
        var orbCx = (base.x + top.x) * 0.5;
        var orbCy = (base.y + top.y) * 0.5;
        var orbR = Math.max(6, rx * 0.96);

        ctx.save();
        var aura = ctx.createRadialGradient(orbCx, orbCy, orbR * 0.3, orbCx, orbCy, orbR * 1.65 * orbPulse);
        aura.addColorStop(0, 'rgba(244, 114, 182, 0.58)');
        aura.addColorStop(0.55, 'rgba(168, 85, 247, 0.28)');
        aura.addColorStop(1, 'rgba(56, 189, 248, 0)');
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.arc(orbCx, orbCy, orbR * 1.65 * orbPulse, 0, Math.PI * 2);
        ctx.fill();

        var orbGrad = ctx.createRadialGradient(
          orbCx - orbR * 0.34,
          orbCy - orbR * 0.36,
          Math.max(1, orbR * 0.12),
          orbCx,
          orbCy,
          orbR
        );
        orbGrad.addColorStop(0, '#ffffff');
        orbGrad.addColorStop(0.24, '#fef08a');
        orbGrad.addColorStop(0.52, '#f472b6');
        orbGrad.addColorStop(0.8, '#9333ea');
        orbGrad.addColorStop(1, '#1d4ed8');
        ctx.fillStyle = orbGrad;
        ctx.beginPath();
        ctx.arc(orbCx, orbCy, orbR, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 1.6;
        ctx.stroke();

        if (orbR >= 8) {
          ctx.fillStyle = '#fffbeb';
          ctx.font = '900 ' + Math.max(8, Math.round(orbR * 0.72)) + 'px "Noto Sans TC", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('JP', orbCx, orbCy + 0.5);
        }
        ctx.restore();
      }
    }

    // Sleek glowing edge-tension countdown ring when a prize or Nai Wong Bao JP plushie is clinging on the front lip!
    if (b.lipClinging && holdTarget >= 0.8 && !b.fallingOff) {
      var ringCx = base.x;
      var ringCy = b.kind === 'orb' ? base.y - rx * 0.65 : top.y;
      var ringRad = b.kind === 'orb' ? Math.max(9, rx * 1.24) : Math.max(8, rx * 1.08);
      ctx.save();
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.65)';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.arc(ringCx, ringCy, ringRad, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = b.kind === 'orb' ? '#f472b6' : '#fde047';
      ctx.shadowColor = b.kind === 'orb' ? '#f472b6' : '#fbbf24';
      ctx.shadowBlur = 7;
      ctx.lineWidth = 2.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(ringCx, ringCy, ringRad, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * holdRatio);
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawGlassOverlay() {
    var isFever = feverTimer > 0 || jackpotTimer > 0;
    var bTL = project(-DECK_HALF_W, 0, BACKBOARD_TOP_Z);
    var bTR = project(DECK_HALF_W, 0, BACKBOARD_TOP_Z);
    var canopyH = Math.max(16, bTL.y + 4);

    ctx.save();

    // 1. Top Brushed-Steel Arcade Canopy + Warm 24K Gold LED Brow Strip
    var canopyGrad = ctx.createLinearGradient(0, 0, 0, canopyH);
    canopyGrad.addColorStop(0, '#475569');
    canopyGrad.addColorStop(0.55, '#1e293b');
    canopyGrad.addColorStop(1, '#090f1d');
    ctx.fillStyle = canopyGrad;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(W, 0);
    ctx.lineTo(W, canopyH * 0.74);
    ctx.lineTo(bTR.x + 24, canopyH * 0.74);
    ctx.lineTo(bTR.x + 4, canopyH * 0.28);
    ctx.lineTo(bTL.x - 4, canopyH * 0.28);
    ctx.lineTo(bTL.x - 24, canopyH * 0.74);
    ctx.lineTo(0, canopyH * 0.74);
    ctx.closePath();
    ctx.fill();

    // Glowing warm 24K gold LED brow strip + outer vertical gold rim bars (matching photo-1.jpg!)
    ctx.save();
    ctx.strokeStyle = isFever ? '#fffbeb' : '#fbbf24';
    ctx.shadowColor = isFever ? '#f472b6' : '#f59e0b';
    ctx.shadowBlur = 11;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(6, canopyH * 0.76);
    ctx.lineTo(bTL.x - 22, canopyH * 0.76);
    ctx.lineTo(bTL.x - 3, canopyH * 0.34);
    ctx.lineTo(bTR.x + 3, canopyH * 0.34);
    ctx.lineTo(bTR.x + 22, canopyH * 0.76);
    ctx.lineTo(W - 6, canopyH * 0.76);
    ctx.stroke();

    // Outer dark brushed-steel cabinet edge + glowing warm gold vertical trim lines left & right!
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, 6, H);
    ctx.fillRect(W - 6, 0, 6, H);
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(2.5, 6);
    ctx.lineTo(2.5, H - 6);
    ctx.moveTo(W - 2.5, 6);
    ctx.lineTo(W - 2.5, H - 6);
    ctx.stroke();
    ctx.restore();

    // 2. Subtle Diagonal Front Cabinet Glass Glare
    var glare = ctx.createLinearGradient(0, 0, W * 0.72, H * 0.65);
    glare.addColorStop(0, 'rgba(255, 255, 255, 0)');
    glare.addColorStop(0.42, 'rgba(255, 255, 255, 0)');
    glare.addColorStop(0.49, 'rgba(255, 255, 255, 0.075)');
    glare.addColorStop(0.55, 'rgba(255, 255, 255, 0)');
    glare.addColorStop(0.66, 'rgba(255, 255, 255, 0.035)');
    glare.addColorStop(0.71, 'rgba(255, 255, 255, 0)');
    glare.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = glare;
    ctx.fillRect(0, 0, W, H);

    // 3. Subtle Iridescent Corner Prism Accents at Bottom-Left & Bottom-Right
    var holoW = Math.max(32, W * 0.105);
    var holoH = Math.max(44, H * 0.105);
    for (var s = 0; s < 2; s++) {
      var isLeft = s === 0;
      var x0 = isLeft ? 6 : W - 6 - holoW;
      var y0 = H - holoH;
      var hGrad = ctx.createLinearGradient(x0, y0, x0 + holoW, H);
      hGrad.addColorStop(0, 'rgba(56, 189, 248, 0.24)');
      hGrad.addColorStop(0.38, 'rgba(250, 204, 21, 0.20)');
      hGrad.addColorStop(0.72, 'rgba(236, 72, 153, 0.20)');
      hGrad.addColorStop(1, 'rgba(139, 92, 246, 0.26)');
      ctx.fillStyle = hGrad;
      ctx.beginPath();
      if (isLeft) {
        ctx.moveTo(6, y0);
        ctx.lineTo(6 + holoW * 0.68, y0 + 10);
        ctx.lineTo(6 + holoW, H);
        ctx.lineTo(6, H);
      } else {
        ctx.moveTo(W - 6, y0);
        ctx.lineTo(W - 6 - holoW * 0.68, y0 + 10);
        ctx.lineTo(W - 6 - holoW, H);
        ctx.lineTo(W - 6, H);
      }
      ctx.closePath();
      ctx.fill();
    }

    ctx.restore();
  }

  function drawBodyReflection(b) {
    if (b.fallingOff || b.droppingFromChute) return;
    var surfaceZ = getBaseFloorZ(b);
    if (b.z > surfaceZ + 0.045) return; // Only base/near-surface bodies reflect directly on steel deck
    var base = project(b.x, b.y, surfaceZ);
    if (!isFinite(base.x) || !isFinite(base.y)) return;

    var rx = Math.max(3, Math.min(W * 0.22, b.r * (W * 0.505) * base.s));
    var ry = Math.max(2, Math.min(H * 0.16, rx * (0.55 + Math.min(0.16, Math.max(0, b.y) * 0.14))));
    var reflH = b.kind === 'can' ? ry * 2.15 : b.kind === 'orb' ? ry * 2.35 : ry * 1.2;

    ctx.save();
    if (b.kind === 'orb') {
      var og = ctx.createRadialGradient(base.x, base.y + ry * 0.95, 1, base.x, base.y + ry * 1.1, rx * 1.6);
      og.addColorStop(0, 'rgba(244, 114, 182, 0.56)');
      og.addColorStop(0.45, 'rgba(168, 85, 247, 0.34)');
      og.addColorStop(0.8, 'rgba(56, 189, 248, 0.16)');
      og.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = og;
      ctx.beginPath();
      ctx.ellipse(base.x, base.y + ry * 1.05, rx * 1.6, reflH, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (b.kind === 'can') {
      var cg = ctx.createLinearGradient(0, base.y, 0, base.y + reflH * 1.35);
      cg.addColorStop(0, 'rgba(251, 146, 60, 0.38)');
      cg.addColorStop(0.45, 'rgba(255, 248, 220, 0.24)');
      cg.addColorStop(1, 'rgba(234, 88, 12, 0)');
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.ellipse(base.x, base.y + reflH * 0.55, rx * 0.98, reflH * 0.68, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (b.kind === 'catcoin' || b.kind === 'star') {
      var gg = ctx.createRadialGradient(base.x, base.y + ry * 0.7, 1, base.x, base.y + ry * 0.85, rx * 1.3);
      gg.addColorStop(0, 'rgba(254, 240, 138, 0.46)');
      gg.addColorStop(0.55, 'rgba(245, 158, 11, 0.22)');
      gg.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = gg;
      ctx.beginPath();
      ctx.ellipse(base.x, base.y + ry * 0.8, rx * 1.3, reflH * 0.88, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      var sg = ctx.createRadialGradient(base.x, base.y + ry * 0.65, 1, base.x, base.y + ry * 0.65, rx * 1.08);
      sg.addColorStop(0, 'rgba(226, 232, 240, 0.26)');
      sg.addColorStop(1, 'rgba(148, 163, 184, 0)');
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.ellipse(base.x, base.y + ry * 0.68, rx * 1.08, ry * 0.8, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function renderDepthKey(b) {
    if (b.droppingFromChute) return -10 + b.z;
    if (b.fallingOff) return 10 + b.y;
    return b.y + b.z * 1.85;
  }

  function render() {
    // Exact transitive 2.5D painter's sort: stacked upper coins ALWAYS draw cleanly over lower coins!
    var sorted = bodies.slice().sort(function (a, b) {
      return renderDepthKey(a) - renderDepthKey(b);
    });

    // 1. Backboard + Brushed-Steel Deck + Collector Chute
    drawCabinetBackground();

    // 2. TRUE Left & Right Smoked-Mirror Side Walls (live reflected coins, pusher, wheels & double cyan bars!)
    drawSideMirrors(sorted);

    // 3. Physical Brushed-Steel Side Rails + L-Shaped Glowing Cyan LED Bars + Holographic Prism Strips
    drawSideRails();

    // 4. Sliding Stainless-Steel Pusher + 24K Gold Front Bar
    drawPusherShelf();

    // 5. Real-time metallic reflections cast onto brushed stainless-steel deck & pusher
    for (var r = 0; r < sorted.length; r++) {
      drawBodyReflection(sorted[r]);
    }

    // 6. 3D Playfield Bodies & Upright Falling Coins
    for (var i = 0; i < sorted.length; i++) {
      drawBody(sorted[i]);
    }

    // 7. Top Canopy, Gold Outer Cabinet Bezel & Front Glass Specular Sheen
    drawGlassOverlay();

    // 8. Confetti particles
    for (var p = 0; p < particles.length; p++) {
      var pt = particles[p];
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, pt.life));
      ctx.fillStyle = pt.color;
      ctx.strokeStyle = '#17150c';
      ctx.lineWidth = 1;
      ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
      ctx.strokeRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
      ctx.restore();
    }

    // 9. Floating score popups
    for (var f = 0; f < floaters.length; f++) {
      var fl = floaters[f];
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, fl.life * 1.2));
      ctx.font = (fl.big ? '900 18px ' : '900 14px ') + '"Noto Sans TC", sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#0f172a';
      ctx.strokeText(fl.text, fl.x, fl.y);
      ctx.fillStyle = fl.color;
      ctx.fillText(fl.text, fl.x, fl.y);
      ctx.restore();
    }
  }

  /* ------------------------------------------------------------------------
     Main Loop (Freeze-Proof: schedules next frame first & guards exceptions)
     ------------------------------------------------------------------------ */
  var lastTime = performance.now();
  function loop(now) {
    requestAnimationFrame(loop);
    var rawDt = (now - lastTime) / 1000;
    lastTime = now;
    if (!isFinite(rawDt) || rawDt <= 0) rawDt = 0.016;
    var dt = Math.min(0.035, rawDt);
    clock += dt;
    if (chuteGlow > 0) chuteGlow = Math.max(0, chuteGlow - dt * 2.2);
    try {
      stepPhysics(dt);
    } catch (_) {}
    try {
      render();
    } catch (_) {}
  }

  /* ------------------------------------------------------------------------
     Pointer / Touch Aiming & Controls
     ------------------------------------------------------------------------ */
  function xFromCanvasEvent(e) {
    var rect = canvas.getBoundingClientRect();
    var norm = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    return Math.max(-(DECK_HALF_W - 0.12), Math.min(DECK_HALF_W - 0.12, norm * 1.05));
  }

  canvas.addEventListener('pointermove', function (e) {
    aimX = xFromCanvasEvent(e);
  });

  canvas.addEventListener('pointerdown', function (e) {
    aimX = xFromCanvasEvent(e);
    dropCoinAt(aimX, false);
  });

  canvas.addEventListener('touchmove', function (e) {
    if (e.cancelable) e.preventDefault();
  }, { passive: false });

  var lastTouchEndAt = 0;
  document.addEventListener('touchend', function (e) {
    if (e.target && e.target.tagName === 'INPUT') return;
    var now = Date.now();
    if (now - lastTouchEndAt <= 320 && e.cancelable) {
      e.preventDefault();
    }
    lastTouchEndAt = now;
  }, { passive: false });

  function bindArcadeTap(el, fn) {
    if (!el) return;
    el.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    el.addEventListener('selectstart', function (e) { e.preventDefault(); });
    el.addEventListener('dblclick', function (e) { e.preventDefault(); });
    el.addEventListener('pointerdown', function (e) {
      if (e.cancelable) e.preventDefault();
      fn();
    });
  }

  bindArcadeTap(document.getElementById('dropCenterBtn'), function () {
    dropCoinAt(aimX + (Math.random() - 0.5) * 0.16, false);
  });

  bindArcadeTap(document.getElementById('dropBurstBtn'), function () {
    var offsets = [-0.26, 0, 0.26];
    offsets.forEach(function (off, idx) {
      setTimeout(function () {
        dropCoinAt(aimX * 0.5 + off, false);
      }, idx * 145);
    });
  });

  function doFreeRefill(fromModal) {
    ensureAudio();
    if (freeRefillsUsed >= MAX_FREE_REFILLS) {
      if (fromModal) {
        initMachine();
        return;
      }
      playTone(210, 0.14, 'sawtooth', 0.06, 0);
      setStatus('⚠️ 本局免費補幣上限 ' + MAX_FREE_REFILLS + ' 次已用完！冇幣後可重新開局。');
      spawnFloater(0, 0.55, 0.28, '⚠️ 免費補幣上限已滿 (0/30)', '#f87171', true);
      updateHUD();
      return;
    }
    freeRefillsUsed++;
    coinsLeft += 20;
    var left = MAX_FREE_REFILLS - freeRefillsUsed;
    sfxWinCoin();
    setStatus('🎁 奶黃包免費請你 +20 銀仔！（本局剩餘 ' + left + ' / ' + MAX_FREE_REFILLS + ' 次）');
    spawnFloater(0, 0.55, 0.28, '🎁 +20 銀仔（剩 ' + left + ' 次）', '#4ade80', true);
    updateHUD();
  }

  bindArcadeTap(refillBtn, function () { doFreeRefill(false); });
  bindArcadeTap(modalRefillBtn, function () { doFreeRefill(true); });
  if (modalLbBtn) {
    modalLbBtn.addEventListener('click', function () {
      if (typeof openLeaderboardModal === 'function') openLeaderboardModal();
    });
  }

  document.getElementById('resetBtn').addEventListener('click', function () {
    initMachine();
  });

  soundBtn.addEventListener('click', function () {
    soundEnabled = !soundEnabled;
    soundBtn.textContent = soundEnabled ? '🔊' : '🔇';
    if (soundEnabled) sfxClink();
  });

  /* ------------------------------------------------------------------------
     Edge Hold / Stay-Time Control Modal (Silver / Gold / Can / Special JP)
     ------------------------------------------------------------------------ */
  var holdModal = document.getElementById('holdSettingsModal');
  var holdSettingsBtn = document.getElementById('holdSettingsBtn');
  var closeHoldBtn = document.getElementById('closeHoldBtn');
  var resetHoldBtn = document.getElementById('resetHoldBtn');
  var holdCoinRange = document.getElementById('holdCoinRange');
  var holdGoldRange = document.getElementById('holdGoldRange');
  var holdCanRange = document.getElementById('holdCanRange');
  var holdOrbRange = document.getElementById('holdOrbRange');
  var holdCoinVal = document.getElementById('holdCoinVal');
  var holdGoldVal = document.getElementById('holdGoldVal');
  var holdCanVal = document.getElementById('holdCanVal');
  var holdOrbVal = document.getElementById('holdOrbVal');
  var presetBtns = holdModal ? holdModal.querySelectorAll('.hold-preset-btn') : [];

  function fmtSec(v) {
    return Number(v).toFixed(1) + ' 秒';
  }

  function syncHoldUI() {
    if (holdCoinRange) holdCoinRange.value = String(holdSec.coin);
    if (holdGoldRange) holdGoldRange.value = String(holdSec.catcoin);
    if (holdCanRange) holdCanRange.value = String(holdSec.can);
    if (holdOrbRange) holdOrbRange.value = String(holdSec.orb);
    if (holdCoinVal) holdCoinVal.textContent = fmtSec(holdSec.coin);
    if (holdGoldVal) holdGoldVal.textContent = fmtSec(holdSec.catcoin);
    if (holdCanVal) holdCanVal.textContent = fmtSec(holdSec.can);
    if (holdOrbVal) holdOrbVal.textContent = fmtSec(holdSec.orb);

    for (var i = 0; i < presetBtns.length; i++) {
      var pKey = presetBtns[i].getAttribute('data-preset');
      var p = HOLD_PRESETS[pKey];
      var match = !!p &&
        Math.abs(holdSec.coin - p.coin) < 0.05 &&
        Math.abs(holdSec.catcoin - p.catcoin) < 0.05 &&
        Math.abs(holdSec.can - p.can) < 0.05 &&
        Math.abs(holdSec.orb - p.orb) < 0.05;
      presetBtns[i].classList.toggle('is-active', match);
    }
  }

  function openHoldModal() {
    if (!holdModal) return;
    syncHoldUI();
    holdModal.classList.add('is-open');
    holdModal.setAttribute('aria-hidden', 'false');
  }

  function closeHoldModal() {
    if (!holdModal) return;
    holdModal.classList.remove('is-open');
    holdModal.setAttribute('aria-hidden', 'true');
  }

  if (holdSettingsBtn) holdSettingsBtn.addEventListener('click', openHoldModal);
  if (closeHoldBtn) closeHoldBtn.addEventListener('click', closeHoldModal);
  if (holdModal) {
    holdModal.addEventListener('click', function (e) {
      if (e.target === holdModal) closeHoldModal();
    });
  }

  function bindHoldSlider(inputEl, key, maxVal) {
    if (!inputEl) return;
    inputEl.addEventListener('input', function () {
      holdSec[key] = clampHoldVal(inputEl.value, maxVal);
      saveHoldSettings();
      syncHoldUI();
    });
  }

  bindHoldSlider(holdCoinRange, 'coin', 6);
  bindHoldSlider(holdGoldRange, 'catcoin', 10);
  bindHoldSlider(holdCanRange, 'can', 12);
  bindHoldSlider(holdOrbRange, 'orb', 20);

  for (var pi = 0; pi < presetBtns.length; pi++) {
    (function (btn) {
      btn.addEventListener('click', function () {
        var key = btn.getAttribute('data-preset');
        var p = HOLD_PRESETS[key];
        if (!p) return;
        holdSec.coin = p.coin;
        holdSec.catcoin = p.catcoin;
        holdSec.can = p.can;
        holdSec.orb = p.orb;
        saveHoldSettings();
        syncHoldUI();
        sfxSlotTick();
      });
    })(presetBtns[pi]);
  }

  if (resetHoldBtn) {
    resetHoldBtn.addEventListener('click', function () {
      holdSec.coin = DEFAULT_HOLD_SEC.coin;
      holdSec.catcoin = DEFAULT_HOLD_SEC.catcoin;
      holdSec.can = DEFAULT_HOLD_SEC.can;
      holdSec.orb = DEFAULT_HOLD_SEC.orb;
      saveHoldSettings();
      syncHoldUI();
      sfxSlotTick();
    });
  }
  syncHoldUI();

  /* ------------------------------------------------------------------------
     Top-3 High Score Leaderboard Integration
     ------------------------------------------------------------------------ */
  var lbModal = document.getElementById('leaderboardModal');
  var lbModalBody = document.getElementById('lbModalBody');
  var lbSubmitBox = document.getElementById('lbSubmitBox');
  var lbSubmitTitle = document.getElementById('lbSubmitTitle');
  var lbSubmitForm = document.getElementById('lbSubmitForm');
  var lbNameInput = document.getElementById('lbNameInput');
  var lbSubmitBtn = document.getElementById('lbSubmitBtn');
  var lbSubmitMsg = document.getElementById('lbSubmitMsg');
  var champText = document.getElementById('champText');
  var champBar = document.getElementById('champBar');
  var lastSubmittedScore = 0;

  function updateChampionBar(list) {
    if (!champText) return;
    if (list && list.length > 0) {
      var top = list[0];
      champText.textContent = '全網第 1 名：' + top.name + ' · ' + Number(top.score).toLocaleString() + ' 分';
    } else {
      champText.textContent = '全網第 1 名：虛位以待，快啲爭頭位！';
    }
  }

  async function initChampionBar() {
    if (!window.ChuiCatLeaderboard) return;
    var res = await window.ChuiCatLeaderboard.fetchTop3('coin-pusher');
    updateChampionBar(res.top3);
  }

  async function openLeaderboardModal() {
    lbModal.classList.add('is-open');
    lbModal.setAttribute('aria-hidden', 'false');
    lbModalBody.innerHTML = '<p class="lb-empty">載入排行榜中...</p>';
    lbSubmitBox.hidden = true;
    lbSubmitMsg.textContent = '';
    lbSubmitBtn.disabled = false;

    if (!window.ChuiCatLeaderboard) return;
    var res = await window.ChuiCatLeaderboard.fetchTop3('coin-pusher');
    updateChampionBar(res.top3);
    lbModalBody.innerHTML = window.ChuiCatLeaderboard.renderTop3Html(res.top3);

    var candidate = Math.max(score, bestScore);
    if (candidate > lastSubmittedScore && window.ChuiCatLeaderboard.qualifiesForTop3(candidate, res.top3)) {
      lbSubmitTitle.textContent = '🎉 你嘅分數（' + candidate.toLocaleString() + ' 分）夠入前 3 名！輸入暱稱登榜：';
      lbNameInput.value = window.ChuiCatLeaderboard.getSavedName();
      lbSubmitBox.hidden = false;
    }
  }

  function closeLeaderboardModal() {
    lbModal.classList.remove('is-open');
    lbModal.setAttribute('aria-hidden', 'true');
  }

  document.getElementById('openLbBtn').addEventListener('click', openLeaderboardModal);
  if (champBar) champBar.addEventListener('click', openLeaderboardModal);
  document.getElementById('closeLbBtn').addEventListener('click', closeLeaderboardModal);
  lbModal.addEventListener('click', function (e) {
    if (e.target === lbModal) closeLeaderboardModal();
  });

  lbSubmitForm.addEventListener('submit', async function (e) {
    e.preventDefault();
    if (!window.ChuiCatLeaderboard) return;
    var name = lbNameInput.value.trim();
    var candidate = Math.max(score, bestScore);
    if (!name || candidate <= 0) return;
    lbSubmitBtn.disabled = true;
    lbSubmitMsg.textContent = '提交中...';
    var note = (jackpotsWon > 0 ? '🎰 ' + jackpotsWon + ' · ' : '') + '🥫 ' + cansWon + ' · ⭐ ' + starsWon;
    var res = await window.ChuiCatLeaderboard.submitScore('coin-pusher', name, candidate, note);
    if (res.ok) {
      updateChampionBar(res.top3);
      lbModalBody.innerHTML = window.ChuiCatLeaderboard.renderTop3Html(res.top3);
      if (res.madeTop3) {
        lastSubmittedScore = candidate;
        lbSubmitMsg.textContent = '🎉 成功登上第 ' + res.rank + ' 名！';
        setTimeout(function () { lbSubmitBox.hidden = true; }, 1400);
      } else {
        lbSubmitMsg.textContent = '分數已比其他人超越，再推多啲罐罐挑戰！';
        lbSubmitBtn.disabled = false;
      }
    } else {
      lbSubmitMsg.textContent = '提交未成功，請稍後再試。';
      lbSubmitBtn.disabled = false;
    }
  });

  document.addEventListener('gesturestart', function (e) {
    e.preventDefault();
  });

  initChampionBar();
  window.addEventListener('resize', resizeCanvas);
  window.addEventListener('orientationchange', function () {
    setTimeout(resizeCanvas, 120);
  });
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden) {
      lastTime = performance.now();
      resizeCanvas();
    }
  });
  resizeCanvas();
  initMachine();
  requestAnimationFrame(loop);
})();
