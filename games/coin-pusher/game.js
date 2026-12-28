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

  /* Load Nai Wong Bao avatar for Giant Cat Coin embossing */
  var catImg = new Image();
  catImg.src = '../../assets/chuicat-logo.webp';
  catImg.onerror = function () { catImg.src = '../../assets/chuicat-logo.png'; };

  /* ------------------------------------------------------------------------
     Web Audio Arcade Coin Clink & Chime Synthesizer
     ------------------------------------------------------------------------ */
  var audioCtx = null;
  var soundEnabled = true;

  function ensureAudio() {
    if (!soundEnabled) return null;
    if (!audioCtx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (AC) audioCtx = new AC();
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume().catch(function () {});
    }
    return audioCtx;
  }

  function playTone(freq, dur, type, vol, delay) {
    var ac = ensureAudio();
    if (!ac) return;
    var t = ac.currentTime + (delay || 0);
    var osc = ac.createOscillator();
    var gain = ac.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(vol || 0.1, t + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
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
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = Math.max(300, Math.round(rect.width));
    H = Math.max(330, Math.round(rect.height));
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function project(x, y, z) {
    // True perspective foreshortening: back (y=0) is narrower/higher, front (y=1) is wider/lower
    var depth = 1.95 - y * 0.88; // smaller depth -> closer to viewer -> bigger scale
    var scale = 1.0 / depth;
    var sx = W * 0.5 + x * (W * 0.46) * scale;
    var sy = H * 0.24 + (y * 0.72) * H * (0.64 + y * 0.24) - z * (H * 0.46) * scale;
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

  var pusherPhase = 0;
  var pusherY = PUSHER_MIN_Y;
  var prevPusherY = PUSHER_MIN_Y;
  var aimX = 0;
  var lastDropAt = 0;
  var hasTapped = false;
  var nextId = 1;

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
    feverTag.classList.toggle('is-active', feverTimer > 0);
    feverTag.textContent = feverTimer > 0 ? 'FEVER 🔥' : 'FEVER';

    var showEmpty = coinsLeft <= 0 && feverTimer <= 0;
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
    pusherPhase = 0;
    pusherY = PUSHER_MIN_Y;
    prevPusherY = PUSHER_MIN_Y;

    // Populate coins across lower deck (clustered near front lip so action starts immediately!)
    for (var i = 0; i < 38; i++) {
      var cx = (Math.random() * 2 - 1) * (DECK_HALF_W - 0.14);
      var cy = 0.50 + Math.random() * 0.47;
      bodies.push(createBody('coin', cx, cy, 0, 0));
    }

    // Populate coins on upper pusher shelf
    for (var j = 0; j < 10; j++) {
      var ux = (Math.random() * 2 - 1) * (DECK_HALF_W - 0.16);
      var uy = 0.08 + Math.random() * (PUSHER_MIN_Y - 0.12);
      bodies.push(createBody('coin', ux, uy, PUSHER_H, 0));
    }

    // Place featured prizes nicely across the deck
    bodies.push(createBody('can', -0.44, 0.78, 0, 0));
    bodies.push(createBody('can', 0.42, 0.68, 0, 0));
    bodies.push(createBody('star', 0.02, 0.82, 0, 0));
    bodies.push(createBody('catcoin', -0.08, 0.60, 0, 0));
    bodies.push(createBody('star', 0.25, 0.54, 0, 0));

    // Settle initial overlaps cleanly
    for (var pass = 0; pass < 18; pass++) {
      resolveCollisions(0.016);
    }

    setStatus('撳機台任何位置揀位投幣，推跌罐罐同星星大獎！');
    updateHUD();
  }

  function ensurePrizesOnDeck() {
    var prizeCount = 0;
    for (var i = 0; i < bodies.length; i++) {
      if (!bodies[i].fallingOff && bodies[i].kind !== 'coin') prizeCount++;
    }
    if (prizeCount < 3) {
      var kinds = ['can', 'can', 'star', 'catcoin'];
      var pick = kinds[Math.floor(Math.random() * kinds.length)];
      var rx = (Math.random() * 2 - 1) * (DECK_HALF_W - 0.24);
      var ry = 0.12 + Math.random() * 0.12;
      bodies.push(createBody(pick, rx, ry, 0.52, -0.4));
    }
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
    }

    if (!hasTapped) {
      hasTapped = true;
      tapHint.classList.add('is-hidden');
    }

    ensureAudio();
    var clampedX = Math.max(-(DECK_HALF_W - 0.12), Math.min(DECK_HALF_W - 0.12, targetX));
    // Drop near back of pusher shelf so the pusher immediately sweeps coins forward
    var dropY = Math.max(0.07, pusherY - 0.13 + (Math.random() - 0.5) * 0.04);
    var kind = freeDrop && Math.random() < 0.18 ? 'catcoin' : 'coin';
    bodies.push(createBody(kind, clampedX, dropY, 0.56, -0.35));
    updateHUD();
    return true;
  }

  function triggerFever() {
    fever = 0;
    feverTimer = 4.2;
    feverDropAccum = 0;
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

      // Side walls (solid near back, small fair side-gutter lip only at very front corners)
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
    // 1. Oscillate 3D Pusher Shelf
    prevPusherY = pusherY;
    var speed = feverTimer > 0 ? 2.55 : 1.78;
    pusherPhase += dt * speed;
    var mid = (PUSHER_MIN_Y + PUSHER_MAX_Y) * 0.5;
    var amp = (PUSHER_MAX_Y - PUSHER_MIN_Y) * 0.5;
    pusherY = mid + Math.sin(pusherPhase) * amp;
    var pusherDelta = pusherY - prevPusherY;

    // 2. Fever Coin Shower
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
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.vz -= gravity * dt;
        b.z += b.vz * dt;
        b.rot += 6.5 * dt;
        if (b.z < -0.58) {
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

      // Horizontal velocity + arcade felt friction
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
      if (item.fallingOff || item.dead) continue;

      if (item.y > DECK_FRONT_Y + item.r * 0.22) {
        item.fallingOff = true;
        item.vy = Math.max(item.vy, 0.42);
        item.vz = -0.15;

        // Award points & bonus coins!
        score += item.points;
        coinsLeft += item.bonusCoins;
        scoredAny = true;

        if (item.kind === 'coin') {
          fever = Math.min(100, fever + 7);
          sfxWinCoin();
          spawnFloater(item.x, DECK_FRONT_Y, 0.08, '+10', '#ffd400', false);
          spawnConfetti(item.x, DECK_FRONT_Y, 0.05, 5, ['#ffd400', '#fffdf4']);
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
        }
      }
    }

    // Cleanup dead bodies & cap total coins gracefully for silky 60fps
    if (bodies.length > 0) {
      bodies = bodies.filter(function (b) { return !b.dead; });
    }
    if (bodies.length > 95) {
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

  function drawCabinetBackground() {
    // Warm spotlight backdrop
    var bgGrad = ctx.createLinearGradient(0, 0, 0, H);
    bgGrad.addColorStop(0, feverTimer > 0 ? '#4b1f14' : '#2e2412');
    bgGrad.addColorStop(0.55, '#19130a');
    bgGrad.addColorStop(1, '#0d0a05');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // Back arcade wall
    var bTL = project(-DECK_HALF_W, 0, 0.72);
    var bTR = project(DECK_HALF_W, 0, 0.72);
    var bBR = project(DECK_HALF_W, 0, 0);
    var bBL = project(-DECK_HALF_W, 0, 0);

    var wallGrad = ctx.createLinearGradient(0, bTL.y, 0, bBL.y);
    wallGrad.addColorStop(0, feverTimer > 0 ? '#7c2d12' : '#4a3a18');
    wallGrad.addColorStop(1, '#261d0d');
    drawQuad(bTL, bTR, bBR, bBL, wallGrad, '#ffd400', 2);

    // ChuiCat Backboard Emblem
    var centerBack = project(0, 0, 0.44);
    ctx.save();
    ctx.globalAlpha = 0.24;
    if (catImg.complete && catImg.naturalWidth > 0) {
      var emblemSz = 96 * centerBack.s;
      ctx.drawImage(catImg, centerBack.x - emblemSz / 2, centerBack.y - emblemSz / 2, emblemSz, emblemSz);
    }
    ctx.restore();

    // Top Aim Rail + Moving Drop Pointer
    var railL = project(-DECK_HALF_W + 0.08, 0.05, 0.58);
    var railR = project(DECK_HALF_W - 0.08, 0.05, 0.58);
    ctx.strokeStyle = 'rgba(255, 212, 0, 0.55)';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(railL.x, railL.y);
    ctx.lineTo(railR.x, railR.y);
    ctx.stroke();

    // Glowing Aim Dropper Nozzle
    var aimPt = project(aimX, 0.08, 0.58);
    var aimTarget = project(aimX, Math.max(0.08, pusherY - 0.1), PUSHER_H);
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 212, 0, 0.32)';
    ctx.setLineDash([4, 4]);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(aimPt.x, aimPt.y + 8);
    ctx.lineTo(aimTarget.x, aimTarget.y);
    ctx.stroke();
    ctx.setLineDash([]);

    // Coin preview inside dropper
    ctx.fillStyle = '#ffd400';
    ctx.strokeStyle = '#17150c';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(aimPt.x, aimPt.y, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#17150c';
    ctx.beginPath();
    ctx.moveTo(aimPt.x - 5, aimPt.y + 13);
    ctx.lineTo(aimPt.x + 5, aimPt.y + 13);
    ctx.lineTo(aimPt.x, aimPt.y + 20);
    ctx.closePath();
    ctx.fillStyle = '#ffd400';
    ctx.fill();
    ctx.restore();

    // Main Lower Playfield Deck
    var dTL = project(-DECK_HALF_W, 0, 0);
    var dTR = project(DECK_HALF_W, 0, 0);
    var dFR = project(DECK_HALF_W, DECK_FRONT_Y, 0);
    var dFL = project(-DECK_HALF_W, DECK_FRONT_Y, 0);

    var deckGrad = ctx.createLinearGradient(0, dTL.y, 0, dFL.y);
    deckGrad.addColorStop(0, '#2a2216');
    deckGrad.addColorStop(0.55, '#3b2f1c');
    deckGrad.addColorStop(1, '#4c3b20');
    drawQuad(dTL, dTR, dFR, dFL, deckGrad, '#d97706', 2);

    // Subtle Arcade Deck Guidelines
    ctx.strokeStyle = 'rgba(255, 212, 0, 0.12)';
    ctx.lineWidth = 1.2;
    [-0.48, 0, 0.48].forEach(function (lx) {
      var a = project(lx, 0.25, 0);
      var b = project(lx, DECK_FRONT_Y, 0);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    });

    // Gleaming Brass Front Lip (3D edge thickness)
    var lipBL = project(-DECK_HALF_W, DECK_FRONT_Y, -0.075);
    var lipBR = project(DECK_HALF_W, DECK_FRONT_Y, -0.075);
    var lipGrad = ctx.createLinearGradient(0, dFL.y, 0, lipBL.y);
    lipGrad.addColorStop(0, '#ffd400');
    lipGrad.addColorStop(0.5, '#b45309');
    lipGrad.addColorStop(1, '#451a03');
    drawQuad(dFL, dFR, lipBR, lipBL, lipGrad, '#17150c', 2);

    // Dark Prize Collector Tray below front lip
    var chuteL = project(-DECK_HALF_W * 0.96, DECK_FRONT_Y + 0.05, -0.45);
    var chuteR = project(DECK_HALF_W * 0.96, DECK_FRONT_Y + 0.05, -0.45);
    drawQuad(lipBL, lipBR, chuteR, chuteL, 'rgba(9, 7, 4, 0.9)', 'rgba(255, 212, 0, 0.25)', 1.5);

    // Side Cabinet Walls (Left & Right Brass Rails)
    var sLTB = project(-DECK_HALF_W, 0, 0.22);
    var sLTF = project(-DECK_HALF_W, DECK_FRONT_Y, 0.12);
    drawQuad(sLTB, sLTF, dFL, dTL, 'rgba(255, 212, 0, 0.16)', '#f2b705', 2);

    var sRTB = project(DECK_HALF_W, 0, 0.22);
    var sRTF = project(DECK_HALF_W, DECK_FRONT_Y, 0.12);
    drawQuad(sRTB, sRTF, dFR, dTR, 'rgba(255, 212, 0, 0.16)', '#f2b705', 2);
  }

  function drawPusherShelf() {
    var pTL = project(-DECK_HALF_W + 0.01, 0.01, PUSHER_H);
    var pTR = project(DECK_HALF_W - 0.01, 0.01, PUSHER_H);
    var pFR = project(DECK_HALF_W - 0.01, pusherY, PUSHER_H);
    var pFL = project(-DECK_HALF_W + 0.01, pusherY, PUSHER_H);

    var pBL = project(-DECK_HALF_W + 0.01, pusherY, 0);
    var pBR = project(DECK_HALF_W - 0.01, pusherY, 0);

    // Shadow cast onto lower deck right in front of pusher
    var shFL = project(-DECK_HALF_W + 0.01, pusherY + 0.05, 0);
    var shFR = project(DECK_HALF_W - 0.01, pusherY + 0.05, 0);
    drawQuad(pBL, pBR, shFR, shFL, 'rgba(0, 0, 0, 0.36)', null);

    // Top surface of 3D pusher
    var topGrad = ctx.createLinearGradient(0, pTL.y, 0, pFL.y);
    topGrad.addColorStop(0, '#5e491c');
    topGrad.addColorStop(1, '#8a6b24');
    drawQuad(pTL, pTR, pFR, pFL, topGrad, '#ffd400', 1.5);

    // Front pushing wall (ChuiCat yellow beveled bumper!)
    var faceGrad = ctx.createLinearGradient(0, pFL.y, 0, pBL.y);
    faceGrad.addColorStop(0, '#ffe34d');
    faceGrad.addColorStop(0.55, '#ffd400');
    faceGrad.addColorStop(1, '#b45309');
    drawQuad(pFL, pFR, pBR, pBL, faceGrad, '#17150c', 2);

    // Arcade diagonal stripe detail on pusher face
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(pFL.x, pFL.y);
    ctx.lineTo(pFR.x, pFR.y);
    ctx.lineTo(pBR.x, pBR.y);
    ctx.lineTo(pBL.x, pBL.y);
    ctx.closePath();
    ctx.clip();
    ctx.strokeStyle = 'rgba(23, 21, 12, 0.16)';
    ctx.lineWidth = 8;
    for (var sx = pFL.x - 40; sx < pFR.x + 40; sx += 26) {
      ctx.beginPath();
      ctx.moveTo(sx, pFL.y - 4);
      ctx.lineTo(sx - 14, pBL.y + 4);
      ctx.stroke();
    }
    ctx.restore();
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
    var rx = b.r * (W * 0.45) * base.s;
    var ry = rx * (0.50 + Math.min(0.2, b.y * 0.16)); // perspective oval squish

    // Soft cast shadow on surface beneath
    if (!b.fallingOff) {
      var shadowZ = b.y < pusherY - b.r * 0.15 ? PUSHER_H : 0;
      var sh = project(b.x, b.y, shadowZ);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
      ctx.beginPath();
      ctx.ellipse(sh.x + 2, sh.y + 3, rx * 1.02, ry * 0.96, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    if (b.kind === 'coin' || b.kind === 'catcoin') {
      var isBig = b.kind === 'catcoin';
      // 3D extruded metallic edge
      ctx.fillStyle = isBig ? '#b45309' : '#9a6700';
      ctx.beginPath();
      ctx.ellipse(base.x, base.y, rx, ry, 0, 0, Math.PI);
      ctx.lineTo(top.x - rx, top.y);
      ctx.ellipse(top.x, top.y, rx, ry, 0, Math.PI, 0, true);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#17150c';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      // Top coin face with metallic gradient
      var grad = ctx.createRadialGradient(top.x - rx * 0.3, top.y - ry * 0.3, rx * 0.1, top.x, top.y, rx);
      if (isBig) {
        grad.addColorStop(0, '#fff9c4');
        grad.addColorStop(0.45, '#ffd400');
        grad.addColorStop(1, '#d97706');
      } else {
        grad.addColorStop(0, '#fef08a');
        grad.addColorStop(0.55, '#facc15');
        grad.addColorStop(1, '#ca8a04');
      }
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(top.x, top.y, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#17150c';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      // Inner coin ring embossing
      ctx.strokeStyle = 'rgba(120, 53, 15, 0.45)';
      ctx.lineWidth = 1;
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
      ctx.lineWidth = 1.8;
      ctx.stroke();

      // Cream label stripe around middle of can
      var midY = (base.y + top.y) * 0.52;
      ctx.fillStyle = '#fff8dc';
      ctx.beginPath();
      ctx.ellipse(base.x, midY + 5, rx * 0.96, ry * 0.88, 0, 0, Math.PI);
      ctx.lineTo(base.x - rx * 0.96, midY - 6);
      ctx.ellipse(base.x, midY - 6, rx * 0.96, ry * 0.88, 0, Math.PI, 0, true);
      ctx.closePath();
      ctx.fill();

      // Little blue fish silhouette on can label
      ctx.fillStyle = '#0284c7';
      ctx.beginPath();
      ctx.ellipse(base.x - 2, midY + 3, rx * 0.28, 3.6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(base.x + rx * 0.22, midY + 3);
      ctx.lineTo(base.x + rx * 0.42, midY - 1);
      ctx.lineTo(base.x + rx * 0.42, midY + 7);
      ctx.closePath();
      ctx.fill();

      // Silver tin lid with pull-tab
      var lidGrad = ctx.createRadialGradient(top.x - rx * 0.25, top.y - ry * 0.25, 2, top.x, top.y, rx);
      lidGrad.addColorStop(0, '#ffffff');
      lidGrad.addColorStop(0.6, '#e5e7eb');
      lidGrad.addColorStop(1, '#9ca3af');
      ctx.fillStyle = lidGrad;
      ctx.beginPath();
      ctx.ellipse(top.x, top.y, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#17150c';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Pull-tab ring
      ctx.strokeStyle = '#4b5563';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(top.x + rx * 0.2, top.y, rx * 0.26, ry * 0.28, 0.2, 0, Math.PI * 2);
      ctx.stroke();
    } else if (b.kind === 'star') {
      // 3D Thick Golden Star Medallion (金星星大獎)
      drawStarPath(base.x, base.y, 5, rx * 1.15, ry * 1.18, rx * 0.52, ry * 0.55, b.rot * 0.15);
      ctx.fillStyle = '#b45309';
      ctx.fill();
      ctx.strokeStyle = '#17150c';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      var starGrad = ctx.createRadialGradient(top.x - rx * 0.2, top.y - ry * 0.2, 2, top.x, top.y, rx * 1.15);
      starGrad.addColorStop(0, '#ffffff');
      starGrad.addColorStop(0.35, '#fef08a');
      starGrad.addColorStop(0.8, '#ffd400');
      starGrad.addColorStop(1, '#d97706');
      drawStarPath(top.x, top.y, 5, rx * 1.15, ry * 1.18, rx * 0.52, ry * 0.55, b.rot * 0.15);
      ctx.fillStyle = starGrad;
      ctx.fill();
      ctx.strokeStyle = '#17150c';
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }
  }

  function render() {
    drawCabinetBackground();

    // Painter's algorithm:
    // 1) Draw upper-shelf bodies (behind pusher lip? No, on top of pusher shelf -> draw pusher shelf first!)
    drawPusherShelf();

    // Sort all bodies back-to-front by y, then lower z before higher z
    var sorted = bodies.slice().sort(function (a, b) {
      if (Math.abs(a.y - b.y) > 0.025) return a.y - b.y;
      return a.z - b.z;
    });

    for (var i = 0; i < sorted.length; i++) {
      drawBody(sorted[i]);
    }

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
      ctx.strokeStyle = '#17150c';
      ctx.strokeText(fl.text, fl.x, fl.y);
      ctx.fillStyle = fl.color;
      ctx.fillText(fl.text, fl.x, fl.y);
      ctx.restore();
    }
  }

  /* ------------------------------------------------------------------------
     Main Loop
     ------------------------------------------------------------------------ */
  var lastTime = performance.now();
  function loop(now) {
    var dt = Math.min(0.04, (now - lastTime) / 1000);
    lastTime = now;
    stepPhysics(dt);
    render();
    requestAnimationFrame(loop);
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

  document.getElementById('dropCenterBtn').addEventListener('click', function () {
    dropCoinAt(aimX + (Math.random() - 0.5) * 0.16, false);
  });

  document.getElementById('dropBurstBtn').addEventListener('click', function () {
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

  document.getElementById('refillBtn').addEventListener('click', doFreeRefill);
  document.getElementById('modalRefillBtn').addEventListener('click', doFreeRefill);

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
    var note = '🥫 ' + cansWon + ' · ⭐ ' + starsWon;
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
  resizeCanvas();
  initMachine();
  requestAnimationFrame(loop);
})();
