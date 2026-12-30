/* ==========================================================================
   🪙 《奶黃包推銀機》 — 3D 立體透視物理引擎
   Pure HTML5 Canvas + Vanilla JS · Zero Dependencies
   ========================================================================== */

(function () {
  'use strict';

  var STORAGE_BEST = 'chuicat_coinpusher_best';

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
  var DECK_FRONT_Y = 1.0;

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
    // Clamp y/depth so falling bodies never invert perspective or produce negative radii
    var cy = Math.max(-0.2, Math.min(1.42, y));
    var depth = Math.max(0.58, 1.98 - cy * 0.86);
    var scale = 1.0 / depth;
    var sx = W * 0.5 + x * (W * 0.455) * scale;
    var sy = H * 0.435 + (cy * 0.54) * H * (0.67 + cy * 0.22) - z * (H * 0.44) * scale;
    return { x: sx, y: sy, s: scale };
  }

  /* ------------------------------------------------------------------------
     Game State
     ------------------------------------------------------------------------ */
  var bodies = [];
  var particles = [];
  var floaters = [];

  var coinsLeft = 30;
  var score = 0;
  var bestScore = 0;
  var cansWon = 0;
  var starsWon = 0;
  var fever = 0; // 0..100
  var feverTimer = 0;
  var feverDropAccum = 0;

  // Progressive JACKPOT + 3 Coin-Triggered Directional Wheels + Lucky Lottery + Rainbow Orbs
  var WHEEL_XS = [-0.54, 0, 0.54];
  var DIR_ARROWS = ['⬆️', '➡️', '⬇️', '⬅️'];
  var LOTTERY_PRIZES = [
    { key: 'jackpot', label: '🎰 SUPER JACKPOT 大獎!!', color: '#dc2626' },
    { key: 'cans3',   label: '🥫 魚罐罐 ×3 空投＋80分！', color: '#ea580c' },
    { key: 'fever',   label: '🌟 FEVER 狂派銀＋金星！', color: '#ca8a04' },
    { key: 'coins25', label: '🪙 免費 +25 銀仔＋120分！', color: '#16a34a' },
    { key: 'orbs2',   label: '🔮 雙彩虹 JP 球空投！', color: '#9333ea' },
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
  function createBody(kind, x, y, z, vz) {
    var spec = {
      coin:    { r: 0.095, h: 0.026, mass: 1.0, points: 10,  bonusCoins: 1 },
      catcoin: { r: 0.132, h: 0.036, mass: 1.8, points: 80,  bonusCoins: 3 },
      can:     { r: 0.145, h: 0.115, mass: 2.3, points: 50,  bonusCoins: 4 },
      star:    { r: 0.148, h: 0.055, mass: 2.0, points: 120, bonusCoins: 5 },
      orb:     { r: 0.142, h: 0.145, mass: 2.1, points: 100, bonusCoins: 3 },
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
      clinked: z === 0 || z === PUSHER_H,
      hitWheel: z <= 1.04,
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

    pusherPhase = 0;
    pusherY = PUSHER_MIN_Y;
    prevPusherY = PUSHER_MIN_Y;

    // Populate coins across lower deck (lushly packed arcade medal bed!)
    for (var i = 0; i < 46; i++) {
      var cx = (Math.random() * 2 - 1) * (DECK_HALF_W - 0.13);
      var cy = 0.49 + Math.random() * 0.49;
      bodies.push(createBody('coin', cx, cy, 0, 0));
    }

    // Populate coins on upper pusher shelf
    for (var j = 0; j < 14; j++) {
      var ux = (Math.random() * 2 - 1) * (DECK_HALF_W - 0.15);
      var uy = 0.08 + Math.random() * (PUSHER_MIN_Y - 0.11);
      bodies.push(createBody('coin', ux, uy, PUSHER_H, 0));
    }

    // Place featured prizes + glowing Rainbow JACKPOT Orb nicely across the deck
    bodies.push(createBody('can', -0.44, 0.78, 0, 0));
    bodies.push(createBody('can', 0.46, 0.68, 0, 0));
    bodies.push(createBody('star', -0.02, 0.82, 0, 0));
    bodies.push(createBody('orb', 0.28, 0.74, 0, 0));
    bodies.push(createBody('catcoin', -0.18, 0.58, 0, 0));

    // Settle initial overlaps cleanly
    for (var pass = 0; pass < 18; pass++) {
      resolveCollisions(0.016);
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
    spawnConfetti(WHEEL_XS[idx], 0.04, 0.96, 7, ['#fef08a', '#38bdf8', '#ffffff']);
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
      setStatus('🔮 幸運抽獎空投 2 粒彩虹 JP 球！快啲推跌爆大獎！');
      spawnFloater(0, 0.48, 0.35, '🔮 雙彩虹 JP 球！', '#f472b6', true);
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

    // Drop from high upper rail right past the 3 backboard wheels so coin visibly falls and triggers them!
    var dropY = Math.max(0.07, pusherY - 0.13 + (Math.random() - 0.5) * 0.04);
    var kind = freeDrop && Math.random() < (jackpotTimer > 0 ? 0.42 : 0.18) ? 'catcoin' : 'coin';
    bodies.push(createBody(kind, clampedX, dropY, 1.44, -0.35));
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
  function resolveCollisions(dt) {
    var n = bodies.length;
    for (var i = 0; i < n; i++) {
      var a = bodies[i];
      if (a.fallingOff || a.dead) continue;

      for (var j = i + 1; j < n; j++) {
        var b = bodies[j];
        if (b.fallingOff || b.dead) continue;

        // Only collide bodies on roughly the same vertical tier
        if (Math.abs(a.z - b.z) > Math.max(a.h, b.h) * 1.15 + 0.03) continue;

        var dx = b.x - a.x;
        var dy = b.y - a.y;
        var minDist = a.r + b.r;
        var distSq = dx * dx + dy * dy;

        if (distSq < minDist * minDist) {
          var dist = Math.sqrt(distSq) || 0.0001;
          var nx = dx / dist;
          var ny = dy / dist;
          var overlap = minDist - dist;
          var totalMass = a.mass + b.mass;
          var ratioA = b.mass / totalMass;
          var ratioB = a.mass / totalMass;

          a.x -= nx * overlap * ratioA;
          a.y -= ny * overlap * ratioA;
          b.x += nx * overlap * ratioB;
          b.y += ny * overlap * ratioB;

          // Subtle momentum transfer along contact normal
          var rvx = b.vx - a.vx;
          var rvy = b.vy - a.vy;
          var velAlongNormal = rvx * nx + rvy * ny;
          if (velAlongNormal < 0) {
            var impulse = -(1.12 * velAlongNormal) / (1 / a.mass + 1 / b.mass);
            a.vx -= (impulse / a.mass) * nx * 0.55;
            a.vy -= (impulse / a.mass) * ny * 0.55;
            b.vx += (impulse / b.mass) * nx * 0.55;
            b.vy += (impulse / b.mass) * ny * 0.55;
          }
        }
      }
    }

    // Wall & Pusher Constraints
    for (var k = 0; k < n; k++) {
      var body = bodies[k];
      if (body.fallingOff || body.dead) continue;

      // Back wall
      if (body.y - body.r < 0.02) {
        body.y = 0.02 + body.r;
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

      // Pusher leading edge pushes lower-deck coins forward!
      if (body.z < PUSHER_H * 0.65 && body.y - body.r < pusherY) {
        body.y = pusherY + body.r;
        var pVel = (pusherY - prevPusherY) / Math.max(dt, 0.008);
        if (pVel > 0) {
          body.vy = Math.max(body.vy, pVel * 0.92);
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

    // 3. Integrate Bodies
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

      // Surface elevation below body (pusher top vs lower deck)
      var floorZ = b.y < pusherY - b.r * 0.15 ? PUSHER_H : 0;

      // Ride friction with pusher shelf when resting on it
      if (floorZ === PUSHER_H && b.z <= PUSHER_H + 0.015) {
        b.y += pusherDelta * 0.84;
      }

      // Vertical gravity (gentler while visibly dropping down tall backboard)
      if (b.z > floorZ) {
        var dropGrav = b.z > PUSHER_H + 0.05 ? 2.05 : gravity;
        b.vz -= dropGrav * dt;
        b.z += b.vz * dt;

        // Coin passing past one of the 3 backboard circles physically kicks it to spin!
        if (!b.hitWheel && b.z <= 1.00) {
          b.hitWheel = true;
          for (var wIdx = 0; wIdx < 3; wIdx++) {
            if (Math.abs(b.x - WHEEL_XS[wIdx]) <= 0.25) {
              spinWheel(wIdx);
              break;
            }
          }
        }

        if (b.z <= floorZ) {
          b.z = floorZ;
          if (!b.clinked || Math.abs(b.vz) > 0.38) {
            b.clinked = true;
            sfxClink();
          }
          if (Math.abs(b.vz) > 0.45) {
            b.vz = -b.vz * 0.24;
          } else {
            b.vz = 0;
          }
        }
      } else {
        b.z = floorZ;
        b.vz = 0;
      }

      // Horizontal velocity + arcade metal friction
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      var drag = Math.pow(0.06, dt);
      b.vx *= drag;
      b.vy *= drag;
    }

    // 4. Multi-pass collision & chain-pushing solver
    for (var pass = 0; pass < 6; pass++) {
      resolveCollisions(dt);
    }

    // 5. Check Front Edge Drops (PRIZE WIN!)
    var scoredAny = false;
    for (var m = 0; m < bodies.length; m++) {
      var item = bodies[m];
      if (item.dead) continue;
      if (!isFinite(item.x) || !isFinite(item.y) || !isFinite(item.z)) {
        item.dead = true;
        continue;
      }
      if (item.fallingOff) continue;

      if (item.y > DECK_FRONT_Y + item.r * 0.22) {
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
            spawnFloater(item.x, DECK_FRONT_Y, 0.18, '🔮 彩球 3/3 集齊！', '#f9a8d4', true);
            triggerJackpot('🔮 集齊 3 粒彩虹彩球！');
          } else {
            setStatus('🔮 推跌彩虹彩球（' + jackpotOrbs + '/3）！再推 ' + (3 - jackpotOrbs) + ' 粒必爆 JACKPOT！');
            spawnFloater(item.x, DECK_FRONT_Y, 0.16, '🔮 彩球 ' + jackpotOrbs + '/3 (+100)', '#f472b6', true);
          }
        }
      }
    }

    // Cleanup dead bodies & cap total coins gracefully for silky 60fps
    if (bodies.length > 0) {
      bodies = bodies.filter(function (b) { return !b.dead; });
    }
    if (bodies.length > 105) {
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

  function drawCabinetBackground() {
    var isFever = feverTimer > 0 || jackpotTimer > 0;

    // 1. Arcade Hall Ambient Exterior (visible through clear acrylic side walls!)
    var hallGrad = ctx.createLinearGradient(0, 0, 0, H);
    hallGrad.addColorStop(0, '#0a1226');
    hallGrad.addColorStop(0.45, '#192438');
    hallGrad.addColorStop(1, '#080c18');
    ctx.fillStyle = hallGrad;
    ctx.fillRect(0, 0, W, H);

    // Subtle neighboring arcade machines left & right (like concept art!)
    ctx.save();
    for (var side = -1; side <= 1; side += 2) {
      var sx0 = side < 0 ? 0 : W * 0.84;
      var sw = W * 0.16;
      var adjGrad = ctx.createLinearGradient(sx0, 0, sx0 + sw, 0);
      adjGrad.addColorStop(0, side < 0 ? '#0f172a' : '#1e3a5f');
      adjGrad.addColorStop(1, side < 0 ? '#1e3a5f' : '#0f172a');
      ctx.fillStyle = adjGrad;
      ctx.fillRect(sx0, H * 0.06, sw, H * 0.72);

      // Tiny adjacent red 7-segment LED credit display glow
      ctx.fillStyle = '#09090b';
      ctx.fillRect(side < 0 ? 4 : W - 26, H * 0.11, 22, 14);
      ctx.fillStyle = '#ef4444';
      ctx.font = 'bold 10px monospace';
      ctx.fillText(side < 0 ? '08' : '12', side < 0 ? 8 : W - 22, H * 0.11 + 11);

      // Out-of-focus neighboring coin pile shimmer
      ctx.fillStyle = 'rgba(203, 213, 225, 0.20)';
      for (var nc = 0; nc < 9; nc++) {
        var ncx = (side < 0 ? 8 : W - 42) + (nc % 3) * 13;
        var ncy = H * 0.28 + Math.floor(nc / 3) * 14 + (nc % 2) * 4;
        ctx.beginPath();
        ctx.ellipse(ncx, ncy, 8.5, 4, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();

    // 2. Tall Riveted Brushed-Steel Luxury Arcade Backboard (tall drop zone so coins visibly fall!)
    var bTL = project(-DECK_HALF_W, 0, 1.76);
    var bTR = project(DECK_HALF_W, 0, 1.76);
    var bBR = project(DECK_HALF_W, 0, 0);
    var bBL = project(-DECK_HALF_W, 0, 0);

    var wallGrad = ctx.createLinearGradient(bTL.x, bTL.y, bBR.x, bBR.y);
    if (isFever) {
      wallGrad.addColorStop(0, '#7c2d12');
      wallGrad.addColorStop(0.5, '#991b1b');
      wallGrad.addColorStop(1, '#3b0764');
    } else {
      wallGrad.addColorStop(0, '#64748b');
      wallGrad.addColorStop(0.35, '#475569');
      wallGrad.addColorStop(0.75, '#334155');
      wallGrad.addColorStop(1, '#1e293b');
    }
    drawQuad(bTL, bTR, bBR, bBL, wallGrad, '#e2e8f0', 2);

    // Clip backboard interior graphics
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(bTL.x, bTL.y);
    ctx.lineTo(bTR.x, bTR.y);
    ctx.lineTo(bBR.x, bBR.y);
    ctx.lineTo(bBL.x, bBL.y);
    ctx.closePath();
    ctx.clip();

    // Subtle radiant diagonal steel sheen & arcade backlight beams
    var bCenterX = (bTL.x + bTR.x) * 0.5;
    var bCenterY = (bTL.y + bBL.y) * 0.48;
    ctx.fillStyle = isFever ? 'rgba(255, 235, 120, 0.16)' : 'rgba(226, 232, 240, 0.08)';
    for (var ray = 0; ray < 8; ray++) {
      var ra = clock * (isFever ? 0.9 : 0.12) + (ray * Math.PI) / 4;
      ctx.beginPath();
      ctx.moveTo(bCenterX, bCenterY);
      ctx.lineTo(bCenterX + Math.cos(ra) * 280, bCenterY + Math.sin(ra) * 280);
      ctx.lineTo(bCenterX + Math.cos(ra + 0.16) * 280, bCenterY + Math.sin(ra + 0.16) * 280);
      ctx.closePath();
      ctx.fill();
    }

    // Left & Right Crimson Marquee Light-Bulb Columns (8 glowing bulbs along tall backboard!)
    var stripeW = Math.max(10, (bTR.x - bTL.x) * 0.075);
    var colGrad = ctx.createLinearGradient(0, bTL.y, 0, bBL.y);
    colGrad.addColorStop(0, '#dc2626');
    colGrad.addColorStop(0.5, '#991b1b');
    colGrad.addColorStop(1, '#7f1d1d');
    ctx.fillStyle = colGrad;
    ctx.fillRect(bTL.x, bTL.y, stripeW, bBL.y - bTL.y);
    ctx.fillRect(bTR.x - stripeW, bTR.y, stripeW, bBR.y - bTR.y);
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(bTL.x, bTL.y, stripeW, bBL.y - bTL.y);
    ctx.strokeRect(bTR.x - stripeW, bTR.y, stripeW, bBR.y - bTR.y);

    var bulbCount = 8;
    for (var bi = 0; bi < bulbCount; bi++) {
      var by = bTL.y + ((bi + 0.52) / bulbCount) * (bBL.y - bTL.y - 16);
      var chaseOn = Math.floor(clock * (isFever ? 10 : 3.2) + bi) % 2 === 0;
      for (var bSide = 0; bSide < 2; bSide++) {
        var bx = bSide === 0 ? bTL.x + stripeW * 0.5 : bTR.x - stripeW * 0.5;
        var bGlow = ctx.createRadialGradient(bx, by, 1, bx, by, stripeW * 0.65);
        bGlow.addColorStop(0, chaseOn ? '#ffffff' : '#fde047');
        bGlow.addColorStop(0.5, chaseOn ? 'rgba(253, 224, 71, 0.85)' : 'rgba(245, 158, 11, 0.4)');
        bGlow.addColorStop(1, 'rgba(245, 158, 11, 0)');
        ctx.fillStyle = bGlow;
        ctx.beginPath();
        ctx.arc(bx, by, stripeW * 0.65, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = chaseOn ? '#fffdf4' : '#facc15';
        ctx.beginPath();
        ctx.arc(bx, by, Math.max(2.2, stripeW * 0.24), 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Top Crimson & 24K-Gold Trapezoid Emblem ("CHUICAT")
    var crestPt = project(0, 0, 1.62);
    var crestW = (bTR.x - bTL.x) * 0.48;
    var crestH = Math.max(17, (bBL.y - bTL.y) * 0.115);
    var crestGrad = ctx.createLinearGradient(0, crestPt.y - crestH * 0.5, 0, crestPt.y + crestH * 0.5);
    crestGrad.addColorStop(0, '#ef4444');
    crestGrad.addColorStop(0.55, '#b91c1c');
    crestGrad.addColorStop(1, '#7f1d1d');
    ctx.fillStyle = crestGrad;
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(crestPt.x - crestW * 0.55, crestPt.y - crestH * 0.5);
    ctx.lineTo(crestPt.x + crestW * 0.55, crestPt.y - crestH * 0.5);
    ctx.lineTo(crestPt.x + crestW * 0.42, crestPt.y + crestH * 0.5);
    ctx.lineTo(crestPt.x - crestW * 0.42, crestPt.y + crestH * 0.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#fffbeb';
    ctx.font = '900 ' + Math.max(10, Math.round(crestH * 0.66)) + 'px "Noto Sans TC", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('CHUICAT', crestPt.x, crestPt.y + 0.5);

    // Subtle chrome drop-guide pegs between top rail and 3 pointer wheels (gives authentic coin-drop depth!)
    ctx.fillStyle = '#e2e8f0';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1;
    [-0.72, -0.27, 0.27, 0.72].forEach(function (px) {
      var peg = project(px, 0, 1.26);
      ctx.beginPath();
      ctx.arc(peg.x, peg.y, 2.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });

    // 3 Interactive Coin-Triggered Pointer Wheels (Red / Winged Gold Nai Wong Bao / Green)
    var wheelR = Math.max(15, (bTR.x - bTL.x) * 0.13);
    var wLeft = project(-0.54, 0, 0.96);
    var wMid = project(0, 0, 0.96);
    var wRight = project(0.54, 0, 0.96);
    drawRouletteWheel(wLeft.x, wLeft.y, wheelR, '#dc2626', '#fca5a5', '#7f1d1d', wheelStates[0], false);
    drawRouletteWheel(wMid.x, wMid.y, wheelR * 1.14, '#eab308', '#fef08a', '#a16207', wheelStates[1], true);
    drawRouletteWheel(wRight.x, wRight.y, wheelR, '#16a34a', '#86efac', '#14532d', wheelStates[2], false);

    // 3 Illuminated Medallions underneath wheels (Left Blue ⚡ / Center Gold 777 / Right Blue ⚡)
    var ringR = wheelR * 0.62;
    var rLeft = project(-0.54, 0, 0.48);
    var rMid = project(0, 0, 0.48);
    var rRight = project(0.54, 0, 0.48);
    var p0 = 0.5 + 0.5 * Math.sin(clock * (isFever ? 9 : 3.2));
    var p1 = 0.5 + 0.5 * Math.sin(clock * (isFever ? 9 : 3.2) - 1.1);
    var p2 = 0.5 + 0.5 * Math.sin(clock * (isFever ? 9 : 3.2) - 2.2);
    drawElectricRing(rLeft.x, rLeft.y, ringR, p0, false, wheelStates[0].hitFlash);
    drawElectricRing(rMid.x, rMid.y, ringR * 1.08, p1, true, wheelStates[1].hitFlash);
    drawElectricRing(rRight.x, rRight.y, ringR, p2, false, wheelStates[2].hitFlash);

    // Chrome Horizontal Hinged Mechanical Roller Bar (above pusher!)
    var barTL = project(-DECK_HALF_W, 0, 0.21);
    var barTR = project(DECK_HALF_W, 0, 0.21);
    var barBR = project(DECK_HALF_W, 0, 0.14);
    var barBL = project(-DECK_HALF_W, 0, 0.14);
    var barGrad = ctx.createLinearGradient(0, barTL.y, 0, barBL.y);
    barGrad.addColorStop(0, '#f8fafc');
    barGrad.addColorStop(0.45, '#94a3b8');
    barGrad.addColorStop(1, '#334155');
    drawQuad(barTL, barTR, barBR, barBL, barGrad, '#0f172a', 1);
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.55)';
    ctx.lineWidth = 1.2;
    for (var nx = barTL.x + 8; nx < barTR.x - 6; nx += 11) {
      ctx.beginPath();
      ctx.moveTo(nx, barTL.y);
      ctx.lineTo(nx, barBL.y);
      ctx.stroke();
    }

    ctx.restore(); // end backboard clip

    // 3. Top Brushed-Steel Canopy Arch + Warm Golden LED Brow Trim
    var canopyH = Math.max(16, bTL.y + 4);
    var canopyGrad = ctx.createLinearGradient(0, 0, 0, canopyH);
    canopyGrad.addColorStop(0, '#64748b');
    canopyGrad.addColorStop(0.55, '#334155');
    canopyGrad.addColorStop(1, '#0f172a');
    ctx.fillStyle = canopyGrad;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(W, 0);
    ctx.lineTo(W, canopyH * 0.72);
    ctx.lineTo(bTR.x + 28, canopyH * 0.72);
    ctx.lineTo(bTR.x + 4, canopyH * 0.28);
    ctx.lineTo(bTL.x - 4, canopyH * 0.28);
    ctx.lineTo(bTL.x - 28, canopyH * 0.72);
    ctx.lineTo(0, canopyH * 0.72);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Glowing warm 24K gold LED brow strip under canopy
    ctx.save();
    ctx.strokeStyle = isFever ? '#fffbeb' : '#fbbf24';
    ctx.shadowColor = isFever ? '#f472b6' : '#f59e0b';
    ctx.shadowBlur = 12;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(10, canopyH * 0.76);
    ctx.lineTo(bTL.x - 26, canopyH * 0.76);
    ctx.lineTo(bTL.x - 3, canopyH * 0.34);
    ctx.lineTo(bTR.x + 3, canopyH * 0.34);
    ctx.lineTo(bTR.x + 26, canopyH * 0.76);
    ctx.lineTo(W - 10, canopyH * 0.76);
    ctx.stroke();
    ctx.restore();

    // 4. High Chrome Coin-Entry Sliding Rail + Moving Dropper Head (high at z=1.42 so coins visibly drop!)
    var railL = project(-DECK_HALF_W + 0.08, 0.04, 1.42);
    var railR = project(DECK_HALF_W - 0.08, 0.04, 1.42);
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.75)';
    ctx.lineWidth = 3.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(railL.x, railL.y);
    ctx.lineTo(railR.x, railR.y);
    ctx.stroke();

    var aimPt = project(aimX, 0.06, 1.42);
    var aimTarget = project(aimX, Math.max(0.08, pusherY - 0.08), PUSHER_H);
    ctx.save();
    ctx.strokeStyle = isFever ? 'rgba(255, 212, 0, 0.45)' : 'rgba(125, 211, 252, 0.42)';
    ctx.setLineDash([4, 4]);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(aimPt.x, aimPt.y + 9);
    ctx.lineTo(aimTarget.x, aimTarget.y);
    ctx.stroke();
    ctx.setLineDash([]);

    // Metallic coin preview inside high dropper carriage
    var dropGrad = ctx.createRadialGradient(aimPt.x - 3, aimPt.y - 3, 1, aimPt.x, aimPt.y, 9);
    dropGrad.addColorStop(0, '#ffffff');
    dropGrad.addColorStop(0.5, '#ffd400');
    dropGrad.addColorStop(1, '#b45309');
    ctx.fillStyle = dropGrad;
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(aimPt.x, aimPt.y, 8.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.moveTo(aimPt.x - 4.5, aimPt.y + 11);
    ctx.lineTo(aimPt.x + 4.5, aimPt.y + 11);
    ctx.lineTo(aimPt.x, aimPt.y + 17);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // 5. Mirror-Polished Brushed Stainless-Steel Lower Playfield Deck with Live Neon Reflections!
    var dTL = project(-DECK_HALF_W, 0, 0);
    var dTR = project(DECK_HALF_W, 0, 0);
    var dFR = project(DECK_HALF_W, DECK_FRONT_Y, 0);
    var dFL = project(-DECK_HALF_W, DECK_FRONT_Y, 0);

    var deckGrad = ctx.createLinearGradient(0, dTL.y, 0, dFL.y);
    deckGrad.addColorStop(0, '#131b2e');
    deckGrad.addColorStop(0.2, '#222f46');
    deckGrad.addColorStop(0.56, '#475569');
    deckGrad.addColorStop(0.86, '#7c8ea6');
    deckGrad.addColorStop(1, '#334155');
    drawQuad(dTL, dTR, dFR, dFL, deckGrad, '#cbd5e1', 2);

    // Real-time elongated mirror reflections on brushed stainless-steel deck (like wet-road / polished metal refs!)
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(dTL.x, dTL.y);
    ctx.lineTo(dTR.x, dTR.y);
    ctx.lineTo(dFR.x, dFR.y);
    ctx.lineTo(dFL.x, dFL.y);
    ctx.closePath();
    ctx.clip();

    // 5a. Elongated colored reflections of the 3 backboard wheels + chase bulbs stretching down the polished metal!
    var wheelRefSpecs = [
      { x: -0.84, w: 0.18, c0: 'rgba(248, 113, 113, 0.34)', c1: 'rgba(251, 191, 36, 0.14)', boost: 0.15 * Math.sin(clock * 4) },
      { x: -0.52, w: 0.30, c0: 'rgba(239, 68, 68, ' + (0.28 + wheelStates[0].hitFlash * 0.36) + ')', c1: 'rgba(56, 189, 248, 0.12)', boost: wheelStates[0].hitFlash },
      { x:  0.00, w: 0.34, c0: 'rgba(251, 191, 36, ' + (0.34 + wheelStates[1].hitFlash * 0.36) + ')', c1: 'rgba(254, 240, 138, 0.15)', boost: wheelStates[1].hitFlash },
      { x:  0.52, w: 0.30, c0: 'rgba(34, 197, 94, ' + (0.26 + wheelStates[2].hitFlash * 0.36) + ')', c1: 'rgba(56, 189, 248, 0.12)', boost: wheelStates[2].hitFlash },
      { x:  0.84, w: 0.18, c0: 'rgba(248, 113, 113, 0.34)', c1: 'rgba(251, 191, 36, 0.14)', boost: -0.15 * Math.sin(clock * 4) },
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

    // 5b. Strong glowing cyan/gold side LED light-bar reflections hugging BOTH edges of the metal deck!
    var sideLedRefCol = isFever ? 'rgba(251, 191, 36, 0.36)' : 'rgba(56, 189, 248, 0.36)';
    var sideLedFade = 'rgba(56, 189, 248, 0)';
    var lEdgeGrad = ctx.createLinearGradient(dFL.x, 0, dFL.x + W * 0.2, 0);
    lEdgeGrad.addColorStop(0, sideLedRefCol);
    lEdgeGrad.addColorStop(1, sideLedFade);
    ctx.fillStyle = lEdgeGrad;
    ctx.fillRect(dFL.x, dTL.y, W * 0.22, dFL.y - dTL.y);

    var rEdgeGrad = ctx.createLinearGradient(dFR.x, 0, dFR.x - W * 0.2, 0);
    rEdgeGrad.addColorStop(0, sideLedRefCol);
    rEdgeGrad.addColorStop(1, sideLedFade);
    ctx.fillStyle = rEdgeGrad;
    ctx.fillRect(dFR.x - W * 0.22, dTL.y, W * 0.22, dFL.y - dTL.y);

    // 5c. Anisotropic brushed-steel horizontal sheen bands (makes reflections shimmer realistically like wet/polished metal!)
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.085)';
    ctx.lineWidth = 1;
    for (var sheenY = dTL.y + 8; sheenY < dFL.y; sheenY += 7) {
      var waveShift = Math.sin(sheenY * 0.11 + clock * 1.4) * 6;
      ctx.beginPath();
      ctx.moveTo(dFL.x + waveShift, sheenY);
      ctx.lineTo(dFR.x + waveShift, sheenY);
      ctx.stroke();
    }

    // 5d. Brushed stainless-steel machined longitudinal guide lines
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
    ctx.lineWidth = 1.2;
    [-0.6, -0.3, 0, 0.3, 0.6].forEach(function (lx) {
      var a = project(lx, 0.18, 0);
      var b = project(lx, DECK_FRONT_Y, 0);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    });
    ctx.restore();

    // 6. Gleaming Chrome Front Drop Lip (3D beveled edge)
    var lipBL = project(-DECK_HALF_W, DECK_FRONT_Y, -0.065);
    var lipBR = project(DECK_HALF_W, DECK_FRONT_Y, -0.065);
    var lipGrad = ctx.createLinearGradient(0, dFL.y, 0, lipBL.y);
    lipGrad.addColorStop(0, '#f8fafc');
    lipGrad.addColorStop(0.45, '#94a3b8');
    lipGrad.addColorStop(1, '#1e293b');
    drawQuad(dFL, dFR, lipBR, lipBL, lipGrad, '#0f172a', 1.8);

    // 7. Open Illuminated Prize Collector Chute below Front Lip (with Chrome Roller Bars!)
    var chuteL = project(-DECK_HALF_W * 0.98, DECK_FRONT_Y + 0.06, -0.44);
    var chuteR = project(DECK_HALF_W * 0.98, DECK_FRONT_Y + 0.06, -0.44);
    var chuteGrad = ctx.createLinearGradient(0, lipBL.y, 0, chuteL.y);
    chuteGrad.addColorStop(0, '#090d16');
    chuteGrad.addColorStop(0.55, chuteGlow > 0.05 ? 'rgba(180, 83, 9, ' + (0.35 + chuteGlow * 0.5) + ')' : '#1f1024');
    chuteGrad.addColorStop(1, '#070a12');
    drawQuad(lipBL, lipBR, chuteR, chuteL, chuteGrad, 'rgba(148, 163, 184, 0.45)', 1.5);

    // Metallic horizontal chrome drop bars inside the prize chute (like photo!)
    [-0.17, -0.29].forEach(function (bz) {
      var rL = project(-DECK_HALF_W * 0.94, DECK_FRONT_Y + 0.02, bz);
      var rR = project(DECK_HALF_W * 0.94, DECK_FRONT_Y + 0.02, bz);
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.65)';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(rL.x, rL.y);
      ctx.lineTo(rR.x, rR.y);
      ctx.stroke();
    });

    // Dynamic golden/red arcade glow pulse inside chute when winning!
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

    // 8. Luxury Side Walls: Brushed Chrome Rails + Glowing Cyan LED Light Bars + Holographic Prism Trim (like concept art!)
    var sLTB = project(-DECK_HALF_W, 0, 0.42);
    var sLTF = project(-DECK_HALF_W, DECK_FRONT_Y, 0.24);
    var sLOuterB = project(-DECK_HALF_W - 0.14, 0, 0.46);
    var sLOuterF = project(-DECK_HALF_W - 0.18, DECK_FRONT_Y, 0.26);

    var sRTB = project(DECK_HALF_W, 0, 0.42);
    var sRTF = project(DECK_HALF_W, DECK_FRONT_Y, 0.24);
    var sROuterB = project(DECK_HALF_W + 0.14, 0, 0.46);
    var sROuterF = project(DECK_HALF_W + 0.18, DECK_FRONT_Y, 0.26);

    // Outer metallic dark-steel side housing + glowing cyan recessed LED channel
    drawQuad(sLOuterB, sLTB, dTL, project(-DECK_HALF_W - 0.16, 0, 0), '#1e293b', '#475569', 1);
    drawQuad(sLOuterB, sLOuterF, sLTF, sLTB, '#334155', '#94a3b8', 1.4);
    drawQuad(sROuterB, sROuterF, sRTF, sRTB, '#334155', '#94a3b8', 1.4);

    // Glowing Cyan LED recessed strips running along BOTH side rails
    ctx.save();
    ctx.shadowColor = isFever ? '#fbbf24' : '#38bdf8';
    ctx.shadowBlur = 14;
    var ledColorL = ctx.createLinearGradient(sLTB.x, sLTB.y, sLTF.x, sLTF.y);
    ledColorL.addColorStop(0, isFever ? '#fde047' : '#bae6fd');
    ledColorL.addColorStop(0.5, isFever ? '#f97316' : '#38bdf8');
    ledColorL.addColorStop(1, isFever ? '#fef08a' : '#7dd3fc');
    drawQuad(
      project(-DECK_HALF_W - 0.02, 0.05, 0.34),
      project(-DECK_HALF_W - 0.02, DECK_FRONT_Y - 0.04, 0.18),
      project(-DECK_HALF_W - 0.09, DECK_FRONT_Y - 0.04, 0.20),
      project(-DECK_HALF_W - 0.08, 0.05, 0.36),
      ledColorL,
      '#e0f2fe',
      1
    );
    drawQuad(
      project(DECK_HALF_W + 0.02, 0.05, 0.34),
      project(DECK_HALF_W + 0.02, DECK_FRONT_Y - 0.04, 0.18),
      project(DECK_HALF_W + 0.09, DECK_FRONT_Y - 0.04, 0.20),
      project(DECK_HALF_W + 0.08, 0.05, 0.36),
      ledColorL,
      '#e0f2fe',
      1
    );
    ctx.restore();

    // Holographic prismatic trim band along inner side walls (like concept art!)
    var holoSideL = ctx.createLinearGradient(sLTB.x, sLTB.y, dFL.x, dFL.y);
    holoSideL.addColorStop(0, 'rgba(56, 189, 248, 0.32)');
    holoSideL.addColorStop(0.35, 'rgba(244, 114, 182, 0.24)');
    holoSideL.addColorStop(0.68, 'rgba(250, 204, 21, 0.26)');
    holoSideL.addColorStop(1, 'rgba(139, 92, 246, 0.32)');
    drawQuad(sLTB, sLTF, dFL, dTL, holoSideL, 'rgba(248, 250, 252, 0.78)', 2);
    drawQuad(sRTB, sRTF, dFR, dTR, holoSideL, 'rgba(248, 250, 252, 0.78)', 2);

    // Crisp shimmering holographic diamond facets along side trim (like photo-1.jpg!)
    var facetPalette = ['rgba(255,255,255,0.42)', 'rgba(125,211,252,0.38)', 'rgba(244,114,182,0.32)', 'rgba(254,240,138,0.35)'];
    for (var fi = 0; fi < 10; fi++) {
      var fy0 = 0.06 + fi * 0.092;
      var fy1 = fy0 + 0.088;
      var fCol = facetPalette[(fi + Math.floor(clock * 2)) % facetPalette.length];
      for (var fSide = -1; fSide <= 1; fSide += 2) {
        var fxEdge = fSide * DECK_HALF_W;
        var pA = project(fxEdge, fy0, 0.24 - fy0 * 0.08);
        var pB = project(fxEdge, fy1, 0.24 - fy1 * 0.08);
        var pC = project(fxEdge, (fy0 + fy1) * 0.5, 0.04);
        ctx.fillStyle = fCol;
        ctx.beginPath();
        ctx.moveTo(pA.x, pA.y);
        ctx.lineTo(pB.x, pB.y);
        ctx.lineTo(pC.x, pC.y);
        ctx.closePath();
        ctx.fill();
      }
    }

    // Chrome side rail mounting rivets
    [0.22, 0.55, 0.85].forEach(function (ry) {
      var lClip = project(-DECK_HALF_W, ry, 0.14);
      var rClip = project(DECK_HALF_W, ry, 0.14);
      ctx.fillStyle = '#e2e8f0';
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1;
      ctx.fillRect(lClip.x - 3.5, lClip.y - 5, 7, 10);
      ctx.strokeRect(lClip.x - 3.5, lClip.y - 5, 7, 10);
      ctx.fillRect(rClip.x - 3.5, rClip.y - 5, 7, 10);
      ctx.strokeRect(rClip.x - 3.5, rClip.y - 5, 7, 10);
    });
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
    drawQuad(pBL, pBR, shFR, shFL, 'rgba(2, 6, 23, 0.5)', null);

    // Brushed Stainless-Steel Upper Pusher Slab
    var topGrad = ctx.createLinearGradient(0, pTL.y, 0, pFL.y);
    topGrad.addColorStop(0, feverTimer > 0 || jackpotTimer > 0 ? '#6b2c1a' : '#334155');
    topGrad.addColorStop(0.5, '#64748b');
    topGrad.addColorStop(1, '#cbd5e1');
    drawQuad(pTL, pTR, pFR, pFL, topGrad, '#f8fafc', 1.4);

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
      { x: -0.52, c: 'rgba(239, 68, 68, 0.22)' },
      { x: 0,     c: 'rgba(250, 204, 21, 0.26)' },
      { x: 0.52,  c: 'rgba(34, 197, 94, 0.20)' },
    ].forEach(function (rp) {
      var pt = project(rp.x, pusherY * 0.45, PUSHER_H);
      var rg = ctx.createRadialGradient(pt.x, refY, 2, pt.x, refY, 38);
      rg.addColorStop(0, rp.c);
      rg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = rg;
      ctx.fillRect(pt.x - 42, pTL.y, 84, pFL.y - pTL.y);
    });
    ctx.restore();

    // Luxury 24K Gold-Trimmed Brushed-Brass Front Pushing Face (matching concept art!)
    var faceGrad = ctx.createLinearGradient(0, pFL.y, 0, pBL.y);
    faceGrad.addColorStop(0, '#fef08a');
    faceGrad.addColorStop(0.35, '#f59e0b');
    faceGrad.addColorStop(0.75, '#b45309');
    faceGrad.addColorStop(1, '#78350f');
    drawQuad(pFL, pFR, pBR, pBL, faceGrad, '#0f172a', 1.8);

    // Bright specular gold highlight strip & machined rivets along pusher face
    var midFaceY = (pFL.y + pBL.y) * 0.5;
    ctx.strokeStyle = feverTimer > 0 || jackpotTimer > 0 ? '#ffffff' : '#fef9c3';
    ctx.lineWidth = 1.6;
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
      ctx.arc(rvx, midFaceY, 2.3, 0, Math.PI * 2);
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

    var rx = Math.max(3, Math.min(W * 0.22, b.r * (W * 0.45) * base.s));
    var ry = Math.max(2, Math.min(H * 0.16, rx * (0.50 + Math.min(0.2, Math.max(0, b.y) * 0.16))));
    var innerR = Math.max(0.5, Math.min(rx * 0.25, 2));

    // Soft cast shadow on surface beneath
    if (!b.fallingOff) {
      var shadowZ = b.y < pusherY - b.r * 0.15 ? PUSHER_H : 0;
      var sh = project(b.x, b.y, shadowZ);
      if (isFinite(sh.x) && isFinite(sh.y)) {
        ctx.fillStyle = 'rgba(2, 6, 23, 0.36)';
        ctx.beginPath();
        ctx.ellipse(sh.x + 2, sh.y + 2.5, rx * 1.03, ry * 0.96, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    if (b.kind === 'coin' || b.kind === 'catcoin') {
      var isBig = b.kind === 'catcoin';
      // 3D extruded metallic milled edge (authentic silver arcade medal vs 24K gold ChuiCat medal)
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

      // Top metallic coin face with realistic specular reflection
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

      // Inner coin ring embossing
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
        // Subtle gleaming metallic highlight crescent on silver arcade token
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.ellipse(top.x, top.y, rx * 0.45, ry * 0.45, 0, Math.PI * 1.1, Math.PI * 1.85);
        ctx.stroke();
      }
    } else if (b.kind === 'can') {
      // 3D Cat Food Can Cylinder (魚罐罐)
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

      // Cream label stripe around middle of can
      var midY = (base.y + top.y) * 0.52;
      ctx.fillStyle = '#fff8dc';
      ctx.beginPath();
      ctx.ellipse(base.x, midY + 5, rx * 0.96, Math.max(1.5, ry * 0.88), 0, 0, Math.PI);
      ctx.lineTo(base.x - rx * 0.96, midY - 6);
      ctx.ellipse(base.x, midY - 6, rx * 0.96, Math.max(1.5, ry * 0.88), 0, Math.PI, 0, true);
      ctx.closePath();
      ctx.fill();

      // Little blue fish silhouette on can label
      ctx.fillStyle = '#0284c7';
      ctx.beginPath();
      ctx.ellipse(base.x - 2, midY + 3, Math.max(2, rx * 0.28), 3.4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(base.x + rx * 0.22, midY + 3);
      ctx.lineTo(base.x + rx * 0.42, midY - 1);
      ctx.lineTo(base.x + rx * 0.42, midY + 7);
      ctx.closePath();
      ctx.fill();

      // Silver tin lid with pull-tab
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

      // Pull-tab ring
      ctx.strokeStyle = '#4b5563';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(top.x + rx * 0.2, top.y, Math.max(1.5, rx * 0.26), Math.max(1.5, ry * 0.28), 0.2, 0, Math.PI * 2);
      ctx.stroke();
    } else if (b.kind === 'star') {
      // 3D Thick Golden Star Medallion (金星星大獎)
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
      // 3D Glossy Iridescent Rainbow JACKPOT Crystal Orb (🔮 彩虹彩球)
      var orbCx = (base.x + top.x) * 0.5;
      var orbCy = (base.y + top.y) * 0.5;
      var orbR = Math.max(6, rx * 0.96);
      var orbPulse = 0.85 + 0.15 * Math.sin(clock * 6 + b.id);

      ctx.save();
      // Pulsing outer rainbow aura
      var aura = ctx.createRadialGradient(orbCx, orbCy, orbR * 0.3, orbCx, orbCy, orbR * 1.65 * orbPulse);
      aura.addColorStop(0, 'rgba(244, 114, 182, 0.58)');
      aura.addColorStop(0.55, 'rgba(168, 85, 247, 0.28)');
      aura.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(orbCx, orbCy, orbR * 1.65 * orbPulse, 0, Math.PI * 2);
      ctx.fill();

      // Main 3D crystal sphere gradient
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

      // Crisp JP emblem inside crystal
      if (orbR >= 8) {
        ctx.fillStyle = '#fffbeb';
        ctx.font = '900 ' + Math.max(8, Math.round(orbR * 0.72)) + 'px "Noto Sans TC", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('JP', orbCx, orbCy + 0.5);
      }

      // Glossy glass crescent highlight
      ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
      ctx.beginPath();
      ctx.ellipse(orbCx - orbR * 0.28, orbCy - orbR * 0.36, orbR * 0.3, orbR * 0.15, -0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawGlassOverlay() {
    ctx.save();

    // 1. Subtle diagonal front cabinet glass specular glare (just like real glass window!)
    var glare = ctx.createLinearGradient(0, 0, W * 0.72, H * 0.65);
    glare.addColorStop(0, 'rgba(255, 255, 255, 0)');
    glare.addColorStop(0.42, 'rgba(255, 255, 255, 0)');
    glare.addColorStop(0.49, 'rgba(255, 255, 255, 0.085)');
    glare.addColorStop(0.55, 'rgba(255, 255, 255, 0)');
    glare.addColorStop(0.66, 'rgba(255, 255, 255, 0.04)');
    glare.addColorStop(0.71, 'rgba(255, 255, 255, 0)');
    glare.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = glare;
    ctx.fillRect(0, 0, W, H);

    // 2. Iridescent holographic prism stickers at bottom-left & bottom-right corners (like photo!)
    var holoW = Math.max(40, W * 0.13);
    var holoH = Math.max(54, H * 0.125);
    for (var s = 0; s < 2; s++) {
      var isLeft = s === 0;
      var x0 = isLeft ? 0 : W - holoW;
      var y0 = H - holoH;
      var hGrad = ctx.createLinearGradient(x0, y0, x0 + holoW, H);
      hGrad.addColorStop(0, 'rgba(56, 189, 248, 0.24)');
      hGrad.addColorStop(0.35, 'rgba(250, 204, 21, 0.22)');
      hGrad.addColorStop(0.7, 'rgba(236, 72, 153, 0.22)');
      hGrad.addColorStop(1, 'rgba(139, 92, 246, 0.28)');
      ctx.fillStyle = hGrad;
      ctx.beginPath();
      if (isLeft) {
        ctx.moveTo(0, y0);
        ctx.lineTo(holoW * 0.72, y0 + 12);
        ctx.lineTo(holoW, H);
        ctx.lineTo(0, H);
      } else {
        ctx.moveTo(W, y0);
        ctx.lineTo(W - holoW * 0.72, y0 + 12);
        ctx.lineTo(W - holoW, H);
        ctx.lineTo(W, H);
      }
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    ctx.restore();
  }

  function drawBodyReflection(b) {
    if (b.fallingOff) return;
    var surfaceZ = b.y < pusherY - b.r * 0.15 ? PUSHER_H : 0;
    if (b.z > surfaceZ + 0.18) return; // only reflect bodies resting near deck/pusher surface
    var base = project(b.x, b.y, surfaceZ);
    if (!isFinite(base.x) || !isFinite(base.y)) return;

    var rx = Math.max(3, Math.min(W * 0.22, b.r * (W * 0.45) * base.s));
    var ry = Math.max(2, Math.min(H * 0.16, rx * (0.50 + Math.min(0.2, Math.max(0, b.y) * 0.16))));
    var reflH = b.kind === 'can' ? ry * 2.1 : b.kind === 'orb' ? ry * 2.3 : ry * 1.15;

    ctx.save();
    if (b.kind === 'orb') {
      // Vivid pulsing magenta-gold-cyan mirror glow on polished steel beneath JP Orb!
      var og = ctx.createRadialGradient(base.x, base.y + ry * 0.95, 1, base.x, base.y + ry * 1.1, rx * 1.55);
      og.addColorStop(0, 'rgba(244, 114, 182, 0.52)');
      og.addColorStop(0.45, 'rgba(168, 85, 247, 0.30)');
      og.addColorStop(0.8, 'rgba(56, 189, 248, 0.14)');
      og.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = og;
      ctx.beginPath();
      ctx.ellipse(base.x, base.y + ry * 1.05, rx * 1.55, reflH, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (b.kind === 'can') {
      var cg = ctx.createLinearGradient(0, base.y, 0, base.y + reflH * 1.35);
      cg.addColorStop(0, 'rgba(251, 146, 60, 0.34)');
      cg.addColorStop(0.45, 'rgba(255, 248, 220, 0.22)');
      cg.addColorStop(1, 'rgba(234, 88, 12, 0)');
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.ellipse(base.x, base.y + reflH * 0.55, rx * 0.96, reflH * 0.65, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (b.kind === 'catcoin' || b.kind === 'star') {
      var gg = ctx.createRadialGradient(base.x, base.y + ry * 0.7, 1, base.x, base.y + ry * 0.85, rx * 1.25);
      gg.addColorStop(0, 'rgba(254, 240, 138, 0.42)');
      gg.addColorStop(0.55, 'rgba(245, 158, 11, 0.20)');
      gg.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = gg;
      ctx.beginPath();
      ctx.ellipse(base.x, base.y + ry * 0.8, rx * 1.25, reflH * 0.85, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Subtle cool metallic silver sheen reflection under ordinary coins
      var sg = ctx.createRadialGradient(base.x, base.y + ry * 0.65, 1, base.x, base.y + ry * 0.65, rx * 1.05);
      sg.addColorStop(0, 'rgba(226, 232, 240, 0.22)');
      sg.addColorStop(1, 'rgba(148, 163, 184, 0)');
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.ellipse(base.x, base.y + ry * 0.68, rx * 1.05, ry * 0.78, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function render() {
    drawCabinetBackground();
    drawPusherShelf();

    // Sort all bodies back-to-front by y, then lower z before higher z
    var sorted = bodies.slice().sort(function (a, b) {
      if (Math.abs(a.y - b.y) > 0.025) return a.y - b.y;
      return a.z - b.z;
    });

    // Pass 1: Real-time metallic reflections cast onto brushed stainless-steel deck & pusher!
    for (var r = 0; r < sorted.length; r++) {
      drawBodyReflection(sorted[r]);
    }

    // Pass 2: 3D bodies
    for (var i = 0; i < sorted.length; i++) {
      drawBody(sorted[i]);
    }

    // Front cabinet glass sheen & holographic corner prism stickers
    drawGlassOverlay();

    // Confetti particles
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

    // Floating score popups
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

  function doFreeRefill() {
    ensureAudio();
    coinsLeft += 20;
    sfxWinCoin();
    setStatus('🎁 奶黃包免費請你 +20 銀仔，繼續推冧銀山！');
    spawnFloater(0, 0.55, 0.28, '🎁 +20 免費銀仔！', '#4ade80', true);
    updateHUD();
  }

  bindArcadeTap(document.getElementById('refillBtn'), doFreeRefill);
  bindArcadeTap(document.getElementById('modalRefillBtn'), doFreeRefill);

  document.getElementById('resetBtn').addEventListener('click', function () {
    initMachine();
  });

  soundBtn.addEventListener('click', function () {
    soundEnabled = !soundEnabled;
    soundBtn.textContent = soundEnabled ? '🔊' : '🔇';
    if (soundEnabled) sfxClink();
  });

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
