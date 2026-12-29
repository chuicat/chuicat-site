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
    var sy = H * 0.30 + (cy * 0.64) * H * (0.66 + cy * 0.23) - z * (H * 0.43) * scale;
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

  // Progressive JACKPOT + Mini 3-Reel Slot + Rainbow Orbs
  var CATCHER_XS = [-0.54, 0, 0.54];
  var SLOT_POOL = ['7️⃣', '🐱', '🥫', '⭐'];
  var jackpotPool = 500;
  var jackpotOrbs = 0; // 0..3 -> 3 orbs guarantees SUPER JACKPOT!
  var jackpotsWon = 0;
  var jackpotTimer = 0;
  var jackpotDropAccum = 0;
  var jackpotPrizesDropped = 0;
  var activeCatcherIdx = 1;
  var catcherCycleTimer = 0;
  var catcherFlash = [0, 0, 0];
  var slotSpinning = false;
  var slotSpinTimer = 0;
  var slotTickAccum = 0;
  var slotWinFlash = 0;
  var slotOutcome = null;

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
    activeCatcherIdx = 1;
    catcherCycleTimer = 0;
    catcherFlash = [0, 0, 0];
    slotSpinning = false;
    slotSpinTimer = 0;
    slotWinFlash = 0;
    slotOutcome = null;
    if (jpReels) {
      jpReels.classList.remove('is-spinning', 'is-win');
    }
    if (reelEls[0]) reelEls[0].textContent = '7️⃣';
    if (reelEls[1]) reelEls[1].textContent = '🐱';
    if (reelEls[2]) reelEls[2].textContent = '7️⃣';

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

    setStatus('瞄準亮燈光環轉 777，或者推跌 3 粒 🔮 彩虹球爆 JACKPOT！');
    updateHUD();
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

  function startMiniSlot() {
    if (slotSpinning || jackpotTimer > 0) return;
    slotSpinning = true;
    slotSpinTimer = 1.35;
    slotTickAccum = 0;
    slotWinFlash = 0;
    if (jpReels) {
      jpReels.classList.remove('is-win');
      jpReels.classList.add('is-spinning');
    }

    // Weighted fun arcade outcomes
    var roll = Math.random();
    if (roll < 0.16) {
      slotOutcome = { reels: ['7️⃣', '7️⃣', '7️⃣'], prize: 'jackpot777' };
    } else if (roll < 0.29) {
      slotOutcome = { reels: ['🐱', '🐱', '🐱'], prize: 'jackpotCat' };
    } else if (roll < 0.50) {
      slotOutcome = { reels: ['🥫', '🥫', '🥫'], prize: 'cans' };
    } else if (roll < 0.70) {
      slotOutcome = { reels: ['⭐', '⭐', '⭐'], prize: 'fever' };
    } else {
      var symA = SLOT_POOL[Math.floor(Math.random() * SLOT_POOL.length)];
      var symB = SLOT_POOL[(SLOT_POOL.indexOf(symA) + 1 + Math.floor(Math.random() * 3)) % SLOT_POOL.length];
      slotOutcome = { reels: [symA, symA, symB], prize: 'mini' };
    }
  }

  function finishMiniSlot() {
    slotSpinning = false;
    if (jpReels) jpReels.classList.remove('is-spinning');
    if (!slotOutcome) return;

    for (var i = 0; i < 3; i++) {
      if (reelEls[i]) reelEls[i].textContent = slotOutcome.reels[i];
    }

    var pr = slotOutcome.prize;
    if (pr === 'jackpot777' || pr === 'jackpotCat') {
      if (jpReels) jpReels.classList.add('is-win');
      slotWinFlash = 2.5;
      triggerJackpot(pr === 'jackpot777' ? '🎰 777 老虎機大獎！' : '🐱 奶黃包 3 連大獎！');
    } else if (pr === 'cans') {
      if (jpReels) jpReels.classList.add('is-win');
      slotWinFlash = 1.6;
      score += 60;
      sfxWinPrize();
      setStatus('🥫 拉霸中 3 個魚罐罐！空投 2 個罐罐＋60 分！');
      spawnFloater(0, 0.42, 0.32, '🥫 雙罐罐空投！', '#fb923c', true);
      bodies.push(createBody('can', -0.35, 0.14, 0.64, -0.4));
      bodies.push(createBody('can', 0.35, 0.14, 0.68, -0.4));
      updateHUD();
    } else if (pr === 'fever') {
      if (jpReels) jpReels.classList.add('is-win');
      slotWinFlash = 1.6;
      bodies.push(createBody('star', (Math.random() - 0.5) * 0.6, 0.15, 0.62, -0.4));
      triggerFever();
    } else {
      score += 25;
      coinsLeft += 1;
      sfxWinCoin();
      spawnFloater(CATCHER_XS[activeCatcherIdx], 0.15, 0.42, '⚡ 差少少 +25分', '#7dd3fc', false);
      updateHUD();
    }
    slotOutcome = null;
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

    // Check if player aimed through the glowing active backboard Catcher Ring!
    if (!freeDrop && !slotSpinning && jackpotTimer <= 0) {
      var targetRingX = CATCHER_XS[activeCatcherIdx];
      if (Math.abs(clampedX - targetRingX) <= 0.17) {
        catcherFlash[activeCatcherIdx] = 1.0;
        spawnFloater(targetRingX, 0.08, 0.44, '⚡ 穿環轉 777！', '#fef08a', false);
        startMiniSlot();
      }
    }

    // Drop near back of pusher shelf so the pusher immediately sweeps coins forward
    var dropY = Math.max(0.07, pusherY - 0.13 + (Math.random() - 0.5) * 0.04);
    var kind = freeDrop && Math.random() < (jackpotTimer > 0 ? 0.42 : 0.18) ? 'catcoin' : 'coin';
    bodies.push(createBody(kind, clampedX, dropY, 0.84, -0.45));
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

    // 1b. Cycle glowing backboard target Catcher Ring & update Mini Slot
    catcherCycleTimer += dt;
    if (catcherCycleTimer >= 3.4 && !slotSpinning) {
      catcherCycleTimer = 0;
      activeCatcherIdx = (activeCatcherIdx + 1) % 3;
    }
    for (var cf = 0; cf < 3; cf++) {
      if (catcherFlash[cf] > 0) catcherFlash[cf] = Math.max(0, catcherFlash[cf] - dt * 2.5);
    }
    if (slotWinFlash > 0) {
      slotWinFlash -= dt;
      if (slotWinFlash <= 0 && jpReels) jpReels.classList.remove('is-win');
    }
    if (slotSpinning) {
      slotSpinTimer -= dt;
      slotTickAccum += dt;
      if (slotTickAccum >= 0.085) {
        slotTickAccum = 0;
        sfxSlotTick();
        for (var rIdx = 0; rIdx < 3; rIdx++) {
          if (reelEls[rIdx]) {
            reelEls[rIdx].textContent = SLOT_POOL[Math.floor(Math.random() * SLOT_POOL.length)];
          }
        }
      }
      if (slotSpinTimer <= 0) {
        finishMiniSlot();
      }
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
        setStatus('🎰 JACKPOT 派銀完畢！再集 3 粒 🔮 彩球或穿環轉 777 衝下一輪！');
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
        setStatus('FEVER 結束！繼續瞄準推跌奶黃包罐罐！');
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

      // Vertical gravity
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

  function drawRouletteWheel(cx, cy, r, primary, bright, dark, spinAngle, withMascot) {
    if (r < 4) return;
    ctx.save();

    // Outer ambient glow
    var glow = ctx.createRadialGradient(cx, cy, r * 0.4, cx, cy, r * 1.48);
    glow.addColorStop(0, bright);
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = feverTimer > 0 ? 0.55 : 0.32;
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 1.48, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    // Metallic chrome 4-tab mounting claw bezel
    ctx.fillStyle = '#cbd5e1';
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1.2;
    for (var tab = 0; tab < 4; tab++) {
      var ta = tab * (Math.PI / 2) + Math.PI / 4;
      ctx.save();
      ctx.translate(cx + Math.cos(ta) * r * 1.04, cy + Math.sin(ta) * r * 1.04);
      ctx.rotate(ta);
      ctx.beginPath();
      ctx.rect(-r * 0.16, -r * 0.12, r * 0.32, r * 0.24);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Outer chrome ring
    var rimGrad = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
    rimGrad.addColorStop(0, '#f8fafc');
    rimGrad.addColorStop(0.5, '#94a3b8');
    rimGrad.addColorStop(1, '#334155');
    ctx.fillStyle = rimGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 1.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Segmented backlit color wheel
    var segCount = 6;
    for (var s = 0; s < segCount; s++) {
      var a0 = spinAngle + (s * Math.PI * 2) / segCount;
      var a1 = a0 + (Math.PI * 2) / segCount;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, r * 0.92, a0, a1);
      ctx.closePath();
      ctx.fillStyle = s % 2 === 0 ? primary : dark;
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.45)';
      ctx.lineWidth = 0.9;
      ctx.stroke();
    }

    // Inner bright ring
    ctx.strokeStyle = bright;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.56, 0, Math.PI * 2);
    ctx.stroke();

    // Center hub (Nai Wong Bao portrait on center wheel, glowing core on side wheels)
    if (withMascot && mascotPhoto.complete && mascotPhoto.naturalWidth > 0) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.52, 0, Math.PI * 2);
      ctx.clip();
      ctx.drawImage(mascotPhoto, cx - r * 0.54, cy - r * 0.54, r * 1.08, r * 1.08);
      ctx.restore();
      ctx.strokeStyle = '#fff9c4';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.52, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      var hubGrad = ctx.createRadialGradient(cx - r * 0.12, cy - r * 0.12, 1, cx, cy, r * 0.45);
      hubGrad.addColorStop(0, '#ffffff');
      hubGrad.addColorStop(0.5, bright);
      hubGrad.addColorStop(1, dark);
      ctx.fillStyle = hubGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.44, 0, Math.PI * 2);
      ctx.fill();
    }

    // Glossy acrylic dome specular highlight
    ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
    ctx.beginPath();
    ctx.ellipse(cx - r * 0.22, cy - r * 0.34, r * 0.42, r * 0.22, -0.35, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawElectricRing(cx, cy, r, pulse, isTarget, hitFlash) {
    if (r < 3) return;
    ctx.save();
    var lit = isTarget || hitFlash > 0.05 || jackpotTimer > 0;
    var outerR = lit ? r * (1.58 + pulse * 0.22) : r * 1.35;
    var g = ctx.createRadialGradient(cx, cy, r * 0.2, cx, cy, outerR);
    if (lit) {
      g.addColorStop(0, hitFlash > 0.1 ? 'rgba(255, 255, 255, 0.95)' : 'rgba(254, 240, 138, ' + (0.65 + pulse * 0.3) + ')');
      g.addColorStop(0.55, 'rgba(249, 115, 22, ' + (0.48 + pulse * 0.25) + ')');
      g.addColorStop(1, 'rgba(0,0,0,0)');
    } else {
      g.addColorStop(0, 'rgba(56, 189, 248, ' + (0.35 + pulse * 0.25) + ')');
      g.addColorStop(0.6, 'rgba(124, 58, 237, ' + (0.3 + pulse * 0.2) + ')');
      g.addColorStop(1, 'rgba(0,0,0,0)');
    }
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, outerR, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = lit ? '#78350f' : '#312e81';
    ctx.strokeStyle = lit ? '#fef08a' : '#c4b5fd';
    ctx.lineWidth = lit ? 2.6 : 1.8;
    ctx.beginPath();
    ctx.arc(cx, cy, r * (lit ? 1.08 : 1.0), 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = lit ? '#f59e0b' : '#38bdf8';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.72, 0, Math.PI * 2);
    ctx.stroke();

    if (lit) {
      // Crisp 777 label inside active target catcher ring!
      ctx.fillStyle = '#fffbeb';
      ctx.font = '900 ' + Math.max(8, Math.round(r * 0.74)) + 'px "Noto Sans TC", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('777', cx, cy + 0.5);
    } else {
      // Glowing lightning bolt inside standby ring
      ctx.fillStyle = pulse > 0.55 ? '#ffffff' : '#7dd3fc';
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
    hallGrad.addColorStop(0, '#0c1836');
    hallGrad.addColorStop(0.45, '#1e293b');
    hallGrad.addColorStop(1, '#0b1020');
    ctx.fillStyle = hallGrad;
    ctx.fillRect(0, 0, W, H);

    // Subtle neighboring arcade machines left & right (like real game center!)
    ctx.save();
    for (var side = -1; side <= 1; side += 2) {
      var sx0 = side < 0 ? 0 : W * 0.82;
      var sw = W * 0.18;
      // Adjacent blue/silver cabinet housing
      var adjGrad = ctx.createLinearGradient(sx0, 0, sx0 + sw, 0);
      adjGrad.addColorStop(0, side < 0 ? '#0f172a' : '#1e3a8a');
      adjGrad.addColorStop(1, side < 0 ? '#1e3a8a' : '#0f172a');
      ctx.fillStyle = adjGrad;
      ctx.fillRect(sx0, H * 0.06, sw, H * 0.72);

      // Tiny adjacent red 7-segment LED credit display glow
      ctx.fillStyle = '#09090b';
      ctx.fillRect(side < 0 ? 4 : W - 26, H * 0.11, 22, 14);
      ctx.fillStyle = '#ef4444';
      ctx.font = 'bold 10px monospace';
      ctx.fillText(side < 0 ? '08' : '12', side < 0 ? 8 : W - 22, H * 0.11 + 11);

      // Out-of-focus neighboring coin pile shimmer
      ctx.fillStyle = 'rgba(203, 213, 225, 0.22)';
      for (var nc = 0; nc < 9; nc++) {
        var ncx = (side < 0 ? 10 : W - 46) + (nc % 3) * 14;
        var ncy = H * 0.28 + Math.floor(nc / 3) * 14 + (nc % 2) * 4;
        ctx.beginPath();
        ctx.ellipse(ncx, ncy, 9, 4.5, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();

    // 2. Electric-Blue Illuminated Arcade Backboard
    var bTL = project(-DECK_HALF_W, 0, 1.16);
    var bTR = project(DECK_HALF_W, 0, 1.16);
    var bBR = project(DECK_HALF_W, 0, 0);
    var bBL = project(-DECK_HALF_W, 0, 0);

    var wallGrad = ctx.createRadialGradient(
      (bTL.x + bTR.x) * 0.5, (bTL.y + bBL.y) * 0.45, 10,
      (bTL.x + bTR.x) * 0.5, (bTL.y + bBL.y) * 0.5, (bTR.x - bTL.x) * 0.85
    );
    if (isFever) {
      wallGrad.addColorStop(0, '#f59e0b');
      wallGrad.addColorStop(0.45, '#b91c1c');
      wallGrad.addColorStop(1, '#3b0764');
    } else {
      wallGrad.addColorStop(0, '#38bdf8');
      wallGrad.addColorStop(0.38, '#1d4ed8');
      wallGrad.addColorStop(0.82, '#1e3a8a');
      wallGrad.addColorStop(1, '#0b1844');
    }
    drawQuad(bTL, bTR, bBR, bBL, wallGrad, '#94a3b8', 2);

    // Clip backboard interior graphics
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(bTL.x, bTL.y);
    ctx.lineTo(bTR.x, bTR.y);
    ctx.lineTo(bBR.x, bBR.y);
    ctx.lineTo(bBL.x, bBL.y);
    ctx.closePath();
    ctx.clip();

    // Subtle radiant diagonal arcade backlight beams
    var bCenterX = (bTL.x + bTR.x) * 0.5;
    var bCenterY = (bTL.y + bBL.y) * 0.48;
    ctx.fillStyle = isFever ? 'rgba(255, 235, 120, 0.14)' : 'rgba(186, 230, 253, 0.11)';
    for (var ray = 0; ray < 8; ray++) {
      var ra = clock * (isFever ? 0.9 : 0.18) + (ray * Math.PI) / 4;
      ctx.beginPath();
      ctx.moveTo(bCenterX, bCenterY);
      ctx.lineTo(bCenterX + Math.cos(ra) * 260, bCenterY + Math.sin(ra) * 260);
      ctx.lineTo(bCenterX + Math.cos(ra + 0.16) * 260, bCenterY + Math.sin(ra + 0.16) * 260);
      ctx.closePath();
      ctx.fill();
    }

    // Left & Right red-and-silver arcade hazard accent stripes along backboard edges
    var stripeW = Math.max(8, (bTR.x - bTL.x) * 0.065);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(bTL.x, bTL.y, stripeW, bBL.y - bTL.y);
    ctx.fillRect(bTR.x - stripeW, bTR.y, stripeW, bBR.y - bTR.y);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    for (var sy = bTL.y + 8; sy < bBL.y - 16; sy += 16) {
      ctx.fillRect(bTL.x + 2, sy, stripeW - 4, 5);
      ctx.fillRect(bTR.x - stripeW + 2, sy, stripeW - 4, 5);
    }

    // Top Chrome Wing Emblem ("CHUICAT")
    var crestPt = project(0, 0, 1.03);
    var crestW = (bTR.x - bTL.x) * 0.46;
    var crestH = Math.max(16, (bBL.y - bTL.y) * 0.16);
    var crestGrad = ctx.createLinearGradient(0, crestPt.y - crestH * 0.5, 0, crestPt.y + crestH * 0.5);
    crestGrad.addColorStop(0, '#f8fafc');
    crestGrad.addColorStop(0.5, '#cbd5e1');
    crestGrad.addColorStop(1, '#475569');
    ctx.fillStyle = crestGrad;
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(crestPt.x - crestW * 0.55, crestPt.y - crestH * 0.5);
    ctx.lineTo(crestPt.x + crestW * 0.55, crestPt.y - crestH * 0.5);
    ctx.lineTo(crestPt.x + crestW * 0.42, crestPt.y + crestH * 0.5);
    ctx.lineTo(crestPt.x - crestW * 0.42, crestPt.y + crestH * 0.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#0f172a';
    ctx.font = '900 ' + Math.max(10, Math.round(crestH * 0.68)) + 'px "Noto Sans TC", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('CHUICAT', crestPt.x, crestPt.y + 0.5);

    // 3 Iconic Illuminated Target Roulette Wheels (Red / Gold Nai Wong Bao / Green)
    var wheelR = Math.max(13, (bTR.x - bTL.x) * 0.115);
    var wLeft = project(-0.54, 0, 0.70);
    var wMid = project(0, 0, 0.70);
    var wRight = project(0.54, 0, 0.70);
    var wheelSpin = clock * (isFever ? 3.2 : 0.42);
    drawRouletteWheel(wLeft.x, wLeft.y, wheelR, '#dc2626', '#fca5a5', '#7f1d1d', wheelSpin, false);
    drawRouletteWheel(wMid.x, wMid.y, wheelR * 1.12, '#eab308', '#fef08a', '#a16207', -wheelSpin * 0.85, true);
    drawRouletteWheel(wRight.x, wRight.y, wheelR, '#16a34a', '#86efac', '#14532d', wheelSpin, false);

    // 3 Electric Purple/Cyan Catcher Rings underneath the wheels
    var ringR = wheelR * 0.66;
    var rLeft = project(-0.54, 0, 0.37);
    var rMid = project(0, 0, 0.37);
    var rRight = project(0.54, 0, 0.37);
    var p0 = 0.5 + 0.5 * Math.sin(clock * (isFever ? 9 : 3.2));
    var p1 = 0.5 + 0.5 * Math.sin(clock * (isFever ? 9 : 3.2) - 1.1);
    var p2 = 0.5 + 0.5 * Math.sin(clock * (isFever ? 9 : 3.2) - 2.2);
    drawElectricRing(rLeft.x, rLeft.y, ringR, p0, activeCatcherIdx === 0, catcherFlash[0]);
    drawElectricRing(rMid.x, rMid.y, ringR, p1, activeCatcherIdx === 1, catcherFlash[1]);
    drawElectricRing(rRight.x, rRight.y, ringR, p2, activeCatcherIdx === 2, catcherFlash[2]);

    // Chrome Horizontal Hinged Mechanical Roller Bar (iconic bar above pusher!)
    var barTL = project(-DECK_HALF_W, 0, 0.21);
    var barTR = project(DECK_HALF_W, 0, 0.21);
    var barBR = project(DECK_HALF_W, 0, 0.14);
    var barBL = project(-DECK_HALF_W, 0, 0.14);
    var barGrad = ctx.createLinearGradient(0, barTL.y, 0, barBL.y);
    barGrad.addColorStop(0, '#f8fafc');
    barGrad.addColorStop(0.45, '#94a3b8');
    barGrad.addColorStop(1, '#334155');
    drawQuad(barTL, barTR, barBR, barBL, barGrad, '#0f172a', 1);
    // Mechanical notch ticks along chrome bar
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.55)';
    ctx.lineWidth = 1.2;
    for (var nx = barTL.x + 8; nx < barTR.x - 6; nx += 11) {
      ctx.beginPath();
      ctx.moveTo(nx, barTL.y);
      ctx.lineTo(nx, barBL.y);
      ctx.stroke();
    }

    ctx.restore(); // end backboard clip

    // 3. Top Metallic Chrome Canopy Arch + Glowing Neon Cyan LED Trim
    var canopyH = Math.max(18, bTL.y + 4);
    var canopyGrad = ctx.createLinearGradient(0, 0, 0, canopyH);
    canopyGrad.addColorStop(0, '#f1f5f9');
    canopyGrad.addColorStop(0.55, '#94a3b8');
    canopyGrad.addColorStop(1, '#1e293b');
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

    // Glowing LED brow strip under chrome canopy
    ctx.save();
    ctx.strokeStyle = isFever ? '#fde047' : '#38bdf8';
    ctx.shadowColor = isFever ? '#f97316' : '#38bdf8';
    ctx.shadowBlur = 10;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(10, canopyH * 0.76);
    ctx.lineTo(bTL.x - 26, canopyH * 0.76);
    ctx.lineTo(bTL.x - 3, canopyH * 0.34);
    ctx.lineTo(bTR.x + 3, canopyH * 0.34);
    ctx.lineTo(bTR.x + 26, canopyH * 0.76);
    ctx.lineTo(W - 10, canopyH * 0.76);
    ctx.stroke();
    ctx.restore();

    // 4. Chrome Coin-Entry Sliding Rail + Moving Dropper Head
    var railL = project(-DECK_HALF_W + 0.08, 0.04, 0.90);
    var railR = project(DECK_HALF_W - 0.08, 0.04, 0.90);
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.65)';
    ctx.lineWidth = 3.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(railL.x, railL.y);
    ctx.lineTo(railR.x, railR.y);
    ctx.stroke();

    var aimPt = project(aimX, 0.06, 0.90);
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

    // Metallic coin preview inside dropper carriage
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

    // 5. Reflective Brushed-Steel Lower Playfield Deck
    var dTL = project(-DECK_HALF_W, 0, 0);
    var dTR = project(DECK_HALF_W, 0, 0);
    var dFR = project(DECK_HALF_W, DECK_FRONT_Y, 0);
    var dFL = project(-DECK_HALF_W, DECK_FRONT_Y, 0);

    var deckGrad = ctx.createLinearGradient(0, dTL.y, 0, dFL.y);
    deckGrad.addColorStop(0, '#1e293b');
    deckGrad.addColorStop(0.22, '#334155');
    deckGrad.addColorStop(0.62, '#64748b');
    deckGrad.addColorStop(0.88, '#94a3b8');
    deckGrad.addColorStop(1, '#475569');
    drawQuad(dTL, dTR, dFR, dFL, deckGrad, '#cbd5e1', 2);

    // Subtle colored reflection of backboard lights on brushed metal deck
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(dTL.x, dTL.y);
    ctx.lineTo(dTR.x, dTR.y);
    ctx.lineTo(dFR.x, dFR.y);
    ctx.lineTo(dFL.x, dFL.y);
    ctx.closePath();
    ctx.clip();

    var refGrad = ctx.createRadialGradient(
      W * 0.5, dTL.y + (dFL.y - dTL.y) * 0.48, 12,
      W * 0.5, dTL.y + (dFL.y - dTL.y) * 0.52, W * 0.45
    );
    refGrad.addColorStop(0, isFever ? 'rgba(251, 191, 36, 0.24)' : 'rgba(186, 230, 253, 0.22)');
    refGrad.addColorStop(0.6, 'rgba(56, 189, 248, 0.08)');
    refGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = refGrad;
    ctx.fillRect(0, dTL.y, W, dFL.y - dTL.y);

    // Brushed stainless-steel machined guide lines
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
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

    // 8. Clear Transparent Acrylic Side Walls with Chrome Corner Brackets
    var sLTB = project(-DECK_HALF_W, 0, 0.42);
    var sLTF = project(-DECK_HALF_W, DECK_FRONT_Y, 0.24);
    var leftGlass = ctx.createLinearGradient(sLTB.x, sLTB.y, dFL.x, dFL.y);
    leftGlass.addColorStop(0, 'rgba(224, 242, 254, 0.22)');
    leftGlass.addColorStop(0.5, 'rgba(148, 163, 184, 0.08)');
    leftGlass.addColorStop(1, 'rgba(248, 250, 252, 0.20)');
    drawQuad(sLTB, sLTF, dFL, dTL, leftGlass, 'rgba(248, 250, 252, 0.72)', 2);

    var sRTB = project(DECK_HALF_W, 0, 0.42);
    var sRTF = project(DECK_HALF_W, DECK_FRONT_Y, 0.24);
    var rightGlass = ctx.createLinearGradient(sRTB.x, sRTB.y, dFR.x, dFR.y);
    rightGlass.addColorStop(0, 'rgba(224, 242, 254, 0.22)');
    rightGlass.addColorStop(0.5, 'rgba(148, 163, 184, 0.08)');
    rightGlass.addColorStop(1, 'rgba(248, 250, 252, 0.20)');
    drawQuad(sRTB, sRTF, dFR, dTR, rightGlass, 'rgba(248, 250, 252, 0.72)', 2);

    // Chrome side rail mounting clips & screws
    [0.25, 0.65].forEach(function (ry) {
      var lClip = project(-DECK_HALF_W, ry, 0.16);
      var rClip = project(DECK_HALF_W, ry, 0.16);
      ctx.fillStyle = '#e2e8f0';
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1;
      ctx.fillRect(lClip.x - 4, lClip.y - 6, 8, 12);
      ctx.strokeRect(lClip.x - 4, lClip.y - 6, 8, 12);
      ctx.fillRect(rClip.x - 4, rClip.y - 6, 8, 12);
      ctx.strokeRect(rClip.x - 4, rClip.y - 6, 8, 12);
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
    drawQuad(pBL, pBR, shFR, shFL, 'rgba(2, 6, 23, 0.46)', null);

    // Mirrored Brushed-Chrome Upper Pusher Slab (reflects backboard blue/color softly!)
    var topGrad = ctx.createLinearGradient(0, pTL.y, 0, pFL.y);
    topGrad.addColorStop(0, feverTimer > 0 ? '#6b2c1a' : '#25427a');
    topGrad.addColorStop(0.5, '#64748b');
    topGrad.addColorStop(1, '#cbd5e1');
    drawQuad(pTL, pTR, pFR, pFL, topGrad, '#f8fafc', 1.4);

    // Subtle colored reflection pools of the 3 backboard wheels on top of mirrored pusher!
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
      { x: 0,     c: 'rgba(250, 204, 21, 0.24)' },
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

    // Thick Machined Stainless-Steel & Neon-Trimmed Front Pushing Face
    var faceGrad = ctx.createLinearGradient(0, pFL.y, 0, pBL.y);
    if (feverTimer > 0) {
      faceGrad.addColorStop(0, '#fef08a');
      faceGrad.addColorStop(0.5, '#f59e0b');
      faceGrad.addColorStop(1, '#9a3412');
    } else {
      faceGrad.addColorStop(0, '#f8fafc');
      faceGrad.addColorStop(0.35, '#cbd5e1');
      faceGrad.addColorStop(0.75, '#64748b');
      faceGrad.addColorStop(1, '#1e293b');
    }
    drawQuad(pFL, pFR, pBR, pBL, faceGrad, '#0f172a', 1.8);

    // Sleek glowing cyan/gold LED trim line & machined rivet bolts along pusher face
    var midFaceY = (pFL.y + pBL.y) * 0.5;
    ctx.strokeStyle = feverTimer > 0 ? '#fffbeb' : '#38bdf8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(pFL.x + 8, midFaceY);
    ctx.lineTo(pFR.x - 8, midFaceY);
    ctx.stroke();

    ctx.fillStyle = '#0f172a';
    for (var rv = 0; rv < 7; rv++) {
      var t = 0.08 + (rv / 6) * 0.84;
      var rvx = pFL.x + (pFR.x - pFL.x) * t;
      ctx.beginPath();
      ctx.arc(rvx, midFaceY, 2, 0, Math.PI * 2);
      ctx.fill();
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

    // 3. Authentic tiny bottom glass arcade notice label strip
    var plateW = W * 0.56;
    var plateH = 15;
    var plateX = (W - plateW) * 0.5;
    var plateY = H - plateH - 2;
    ctx.fillStyle = 'rgba(248, 250, 252, 0.86)';
    ctx.fillRect(plateX, plateY, plateW, plateH);
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 1;
    ctx.strokeRect(plateX + 0.5, plateY + 0.5, plateW - 1, plateH - 1);
    ctx.fillStyle = '#991b1b';
    ctx.font = '700 8.5px "Noto Sans TC", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('▲ 取幣口 · CHUICAT 隨貓隨影遊樂場 ▲', W * 0.5, plateY + plateH * 0.52);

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

    for (var i = 0; i < sorted.length; i++) {
      drawBody(sorted[i]);
    }

    // Front cabinet glass sheen, holographic corners & bottom chute plate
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
