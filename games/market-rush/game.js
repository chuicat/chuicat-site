/* ==========================================================================
   🐾 《奶黃包街市大進擊》 — 立體像素香港街市跑酷射擊引擎
   Pure HTML5 Canvas 3D Voxel Perspective + Vanilla JS · Zero Dependencies
   ========================================================================== */

(function () {
  'use strict';

  var STORAGE_BEST = 'chuicat_marketrush_best';

  /* ------------------------------------------------------------------------
     DOM References
     ------------------------------------------------------------------------ */
  var canvas = document.getElementById('gameCanvas');
  var ctx = canvas.getContext('2d');
  var viewportFrame = document.getElementById('viewportFrame');
  var heartsEl = document.getElementById('heartsEl');
  var stageFill = document.getElementById('stageFill');
  var weaponEl = document.getElementById('weaponEl');
  var stageBadge = document.getElementById('stageBadge');
  var squadChip = document.getElementById('squadChip');
  var scoreChip = document.getElementById('scoreChip');

  var startOverlay = document.getElementById('startOverlay');
  var gameOverOverlay = document.getElementById('gameOverOverlay');
  var overTitle = document.getElementById('overTitle');
  var overScore = document.getElementById('overScore');
  var overStats = document.getElementById('overStats');
  var overTop3Wrap = document.getElementById('overTop3Wrap');

  var soundBtn = document.getElementById('soundBtn');
  var startBtn = document.getElementById('startBtn');
  var retryBtn = document.getElementById('retryBtn');
  var restartBtn = document.getElementById('restartBtn');

  /* ------------------------------------------------------------------------
     Crash-Safe Web Audio Arcade Synthesizer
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
      osc.type = type || 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(Math.max(0.001, vol || 0.08), t + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(0.02, dur));
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(t);
      osc.stop(t + Math.max(0.02, dur) + 0.02);
    } catch (_) {}
  }

  function sfxShoot() {
    playTone(880 + Math.random() * 140, 0.045, 'triangle', 0.032, 0);
  }

  function sfxRatHit() {
    playTone(320 + Math.random() * 80, 0.055, 'square', 0.03, 0);
  }

  function sfxRatPop() {
    playTone(520, 0.06, 'triangle', 0.06, 0);
    playTone(780, 0.08, 'sine', 0.055, 0.04);
  }

  function sfxGateGood() {
    [523.25, 659.25, 783.99, 1046.5].forEach(function (f, i) {
      playTone(f, 0.14, 'triangle', 0.085, i * 0.045);
    });
  }

  function sfxGateBad() {
    playTone(220, 0.14, 'sawtooth', 0.075, 0);
    playTone(155, 0.18, 'sawtooth', 0.075, 0.09);
  }

  function sfxHurt() {
    playTone(185, 0.16, 'sawtooth', 0.09, 0);
    playTone(130, 0.22, 'square', 0.08, 0.08);
  }

  function sfxBossWin() {
    [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98].forEach(function (f, i) {
      playTone(f, 0.22, 'triangle', 0.1, i * 0.065);
    });
  }

  function sfxGameOver() {
    [440, 392, 349.23, 293.66].forEach(function (f, i) {
      playTone(f, 0.22, 'triangle', 0.09, i * 0.11);
    });
  }

  /* ------------------------------------------------------------------------
     3D Perspective Camera & Canvas Sizing
     World space:
       x in [-1.0, 1.0] (cobblestone street width; stalls outside |x| > 1.0)
       z in [0, 120]    (depth down the HK market alley; player at z = 11.5)
       y >= 0           (height above ground)
     ------------------------------------------------------------------------ */
  var W = 390;
  var H = 615;
  var PLAYER_Z = 11.5;
  var ROAD_HALF = 0.88;

  function resizeCanvas() {
    var rect = canvas.getBoundingClientRect();
    if (!rect || rect.width < 10 || rect.height < 10) return;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = Math.max(280, Math.round(rect.width));
    H = Math.max(400, Math.round(rect.height));
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function cameraAngleForStage(st) {
    if (st % 2 === 1) return 0; // Odd stages: Straight-on alley
    return st % 4 === 2 ? 1 : -1; // Even stages: Alternate diagonal 3/4 street views!
  }

  function project(x, z, y) {
    var dz = Math.max(2.6, z + 14.0);
    var scale = 24.0 / dz;
    var ang = cameraAngle;
    var absA = Math.abs(ang);
    var depthT = Math.max(-0.25, Math.min(1.25, (z - PLAYER_Z) / 86.0));
    var centerShift = ang * W * (-0.11 + depthT * 0.42);
    var roadSpan = W * (0.365 - absA * 0.045);
    var sx = W * 0.5 + centerShift + x * roadSpan * scale;
    var crossTiltY = x * ang * (H * 0.056) * scale;
    var sy = H * 0.265 + (2.55 - (y || 0)) * (H * 0.222) * scale + crossTiltY;
    return { x: sx, y: sy, s: scale };
  }

  /* ------------------------------------------------------------------------
     Game State
     ------------------------------------------------------------------------ */
  var state = 'title'; // 'title' | 'playing' | 'gameover'
  var clock = 0;
  var scrollZ = 0;
  var shakeTimer = 0;
  var hurtFlash = 0;
  var cameraAngle = 0;
  var targetCameraAngle = 0;

  var MAX_HEARTS = 4;
  var playerX = 0;
  var targetX = 0;
  var hearts = MAX_HEARTS;
  var squadCount = 4; // starts with 4 cute cats on title preview, 1 on fresh run
  var maxSquad = 1;
  var weaponLevel = 1; // 1..4
  var score = 0;
  var bestScore = 0;
  var ratsDefeated = 0;
  var stage = 1;
  var stageDist = 0;
  var stageTargetDist = 420;
  var bossActive = false;
  var invulnTimer = 0;

  var fireCooldown = 0;
  var nextGateDist = 82;
  var nextWaveDist = 26;
  var nextCanDist = 95;

  var gates = [];      // pair objects: { z, used, left: {...}, right: {...} }
  var enemies = [];    // { x, z, hp, maxHp, speed, isBoss, hitFlash, phase, dead }
  var bullets = [];    // { x, z, vx, dmg, golden, rot, dead }
  var pickups = [];    // { x, z, kind, phase, dead }
  var particles = [];  // 2D screen-space voxel bursts
  var floaters = [];   // 2D screen-space score/gate popups

  var keys = { left: false, right: false };

  try {
    bestScore = parseInt(localStorage.getItem(STORAGE_BEST) || '0', 10) || 0;
  } catch (_) {}

  /* ------------------------------------------------------------------------
     HUD & Helpers
     ------------------------------------------------------------------------ */
  function updateHUD() {
    var hStr = '';
    for (var i = 0; i < MAX_HEARTS; i++) {
      hStr += i < hearts ? '❤️' : '🖤';
    }
    heartsEl.textContent = hStr;

    var pct = bossActive ? 100 : Math.min(100, Math.round((stageDist / stageTargetDist) * 100));
    stageFill.style.width = pct + '%';

    weaponEl.textContent = weaponLevel >= 4 ? '🌟 MAX' : '🦴 Lv.' + weaponLevel;
    stageBadge.textContent = bossActive ? '👑 大老鼠王！' : '🏮 第 ' + stage + ' 街';
    squadChip.textContent = '🐱 ×' + squadCount;
    scoreChip.textContent = score.toLocaleString() + ' 分';

    if (score > bestScore) {
      bestScore = score;
      try { localStorage.setItem(STORAGE_BEST, String(bestScore)); } catch (_) {}
    }
  }

  function spawnFloater(wx, wz, wy, text, color, big) {
    var pt = project(wx, wz, wy);
    floaters.push({
      x: pt.x,
      y: pt.y,
      text: text,
      color: color || '#ffd400',
      big: !!big,
      life: 1.05,
    });
  }

  function spawnVoxelBurst(wx, wz, wy, count, colors) {
    var pt = project(wx, wz, wy);
    var pal = colors || ['#ffffff', '#ffd400', '#fb7185', '#38bdf8'];
    for (var i = 0; i < count; i++) {
      var ang = Math.random() * Math.PI * 2;
      var spd = 45 + Math.random() * 145;
      particles.push({
        x: pt.x,
        y: pt.y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 45,
        size: 3 + Math.random() * 4.5,
        color: pal[Math.floor(Math.random() * pal.length)],
        life: 0.45 + Math.random() * 0.35,
      });
    }
  }

  /* ------------------------------------------------------------------------
     Title Preview Scene & Fresh Run Setup
     ------------------------------------------------------------------------ */
  function setupTitleDemo() {
    state = 'title';
    cameraAngle = 0;
    targetCameraAngle = 0;
    playerX = 0;
    targetX = 0;
    hearts = MAX_HEARTS;
    squadCount = 4;
    weaponLevel = 2;
    score = 0;
    stage = 1;
    stageDist = 175;
    stageTargetDist = 420;
    bossActive = false;
    gates = [
      {
        z: 56,
        used: false,
        left: { op: 'add', val: 6, theme: 'pink', hits: 0, flash: 0 },
        right: { op: 'mul', val: 2, theme: 'blue', hits: 0, flash: 0 },
      },
    ];
    enemies = [
      { x: -0.34, z: 37, hp: 3, maxHp: 3, speed: 0, isBoss: false, hitFlash: 0, phase: 0.4, dead: false },
      { x: 0.04,  z: 42, hp: 3, maxHp: 3, speed: 0, isBoss: false, hitFlash: 0, phase: 1.8, dead: false },
      { x: 0.38,  z: 39, hp: 3, maxHp: 3, speed: 0, isBoss: false, hitFlash: 0, phase: 3.1, dead: false },
    ];
    bullets = [
      { x: -0.08, z: 22, vx: 0, dmg: 1, golden: false, rot: 0.4, dead: false },
      { x: 0.05,  z: 27, vx: 0, dmg: 1, golden: false, rot: 1.5, dead: false },
      { x: -0.02, z: 32, vx: 0, dmg: 1, golden: false, rot: 2.7, dead: false },
    ];
    pickups = [];
    particles = [];
    floaters = [];
    updateHUD();
  }

  function startGame() {
    ensureAudio();
    state = 'playing';
    cameraAngle = 0;
    targetCameraAngle = 0;
    playerX = 0;
    targetX = 0;
    hearts = MAX_HEARTS;
    squadCount = 1;
    maxSquad = 1;
    weaponLevel = 1;
    score = 0;
    ratsDefeated = 0;
    stage = 1;
    stageDist = 0;
    stageTargetDist = 380;
    bossActive = false;
    invulnTimer = 0;
    fireCooldown = 0.15;
    nextGateDist = 82;
    nextWaveDist = 20;
    nextCanDist = 90;

    gates = [];
    enemies = [];
    bullets = [];
    pickups = [];
    particles = [];
    floaters = [];

    // Start with an opening rat skirmish; first multiplier gate appears smoothly at nextGateDist!
    spawnRatWave(54, 3);

    startOverlay.classList.remove('is-open');
    startOverlay.setAttribute('aria-hidden', 'true');
    gameOverOverlay.classList.remove('is-open');
    gameOverOverlay.setAttribute('aria-hidden', 'true');
    updateHUD();
  }

  function triggerGameOver() {
    if (state === 'gameover') return;
    state = 'gameover';
    sfxGameOver();
    overTitle.textContent = stage >= 3 ? '街市傳奇守護貓！🏆' : '奶黃包巡完街市啦！🐾';
    overScore.textContent = score.toLocaleString() + ' 分';
    overStats.innerHTML =
      '<span class="stat-pill">🏮 第 ' + stage + ' 街</span>' +
      '<span class="stat-pill">🐱 最高 ×' + maxSquad + ' 貓隊</span>' +
      '<span class="stat-pill">🐭 擊退 ' + ratsDefeated + ' 隻</span>';

    gameOverOverlay.classList.add('is-open');
    gameOverOverlay.setAttribute('aria-hidden', 'false');
    prepareGameOverLeaderboard(score, '第' + stage + '街 · ×' + maxSquad);
  }

  /* ------------------------------------------------------------------------
     Wave, Gate & Boss Generators
     ------------------------------------------------------------------------ */
  function createGateOption(kind) {
    if (kind === 'goodAdd') {
      var v = 1 + Math.floor(Math.random() * (3 + Math.min(3, stage)));
      return { op: 'add', val: v, theme: 'pink', hits: 0, flash: 0 };
    }
    if (kind === 'goodMul') {
      return { op: 'mul', val: 2, theme: 'blue', hits: 0, flash: 0 };
    }
    if (kind === 'weapon') {
      return { op: 'weapon', val: 1, theme: 'gold', hits: 0, flash: 0 };
    }
    if (kind === 'shootableBad') {
      var neg = -(2 + Math.floor(Math.random() * (3 + Math.min(3, stage))));
      return { op: 'add', val: neg, theme: 'red', hits: 0, flash: 0 };
    }
    return { op: 'add', val: 3, theme: 'pink', hits: 0, flash: 0 };
  }

  function spawnGatePair(zPos) {
    var roll = Math.random();
    var leftOpt, rightOpt;
    if (roll < 0.24) {
      // Classic screenshot pair: Pink +N vs Blue ×2 (when squad isn't already huge)
      leftOpt = createGateOption('goodAdd');
      rightOpt = createGateOption(squadCount < 14 ? 'goodMul' : 'goodAdd');
    } else if (roll < 0.62) {
      // Shootable red hazard gate vs solid good gate
      leftOpt = createGateOption('shootableBad');
      rightOpt = createGateOption('goodAdd');
    } else if (roll < 0.84 && weaponLevel < 4) {
      // Weapon upgrade gate vs shootable red gate
      leftOpt = createGateOption('weapon');
      rightOpt = createGateOption('shootableBad');
    } else {
      leftOpt = createGateOption('shootableBad');
      rightOpt = createGateOption('shootableBad');
      rightOpt.val = -2;
    }

    if (Math.random() < 0.5) {
      var tmp = leftOpt;
      leftOpt = rightOpt;
      rightOpt = tmp;
    }

    gates.push({ z: zPos, used: false, left: leftOpt, right: rightOpt });
  }

  function spawnRatWave(zPos, forcedCount) {
    var count = forcedCount || Math.min(7, 2 + stage + Math.floor(Math.random() * 3));
    var baseHp = Math.max(2, Math.round((2 + stage * 1.35) * (1 + Math.min(squadCount, 24) * 0.06)));
    var laneBias = (Math.random() - 0.5) * 0.5;
    for (var i = 0; i < count; i++) {
      var spread = count === 1 ? 0 : ((i / (count - 1)) * 2 - 1) * 0.68;
      var rx = Math.max(-0.78, Math.min(0.78, spread + laneBias * 0.35 + (Math.random() - 0.5) * 0.12));
      var rz = zPos + Math.random() * 10;
      enemies.push({
        x: rx,
        z: rz,
        hp: baseHp,
        maxHp: baseHp,
        speed: 14 + stage * 1.4 + Math.random() * 2.5,
        isBoss: false,
        hitFlash: 0,
        phase: Math.random() * Math.PI * 2,
        dead: false,
      });
    }
  }

  function spawnBoss() {
    bossActive = true;
    var bossHp = Math.round((28 + stage * 22) * (1 + Math.min(squadCount, 30) * 0.08));
    enemies.push({
      x: 0,
      z: 102,
      hp: bossHp,
      maxHp: bossHp,
      speed: 9.2 + stage * 0.7,
      isBoss: true,
      hitFlash: 0,
      phase: 0,
      dead: false,
    });
    spawnFloater(0, 48, 2.2, '👑 大老鼠王殺到！集中火力！', '#fb7185', true);
    updateHUD();
  }

  /* ------------------------------------------------------------------------
     Squad Visual Formation (Up to 20 visible voxel kittens representing ×N)
     ------------------------------------------------------------------------ */
  function getSquadOffsets(count) {
    var visible = Math.min(20, Math.max(1, count));
    var out = [{ dx: 0, dz: 0, lead: true }];
    if (visible === 1) return out;

    // Arranged neatly ahead & beside the hero Nai Wong Bao (matching photo-1.png!)
    var presets = [
      { dx: 0.24, dz: 3.4 },  { dx: -0.26, dz: 4.8 }, { dx: 0.44, dz: 6.2 },
      { dx: -0.44, dz: 7.4 }, { dx: 0.04, dz: 6.8 },  { dx: 0.28, dz: 8.6 },
      { dx: -0.24, dz: 9.2 }, { dx: -0.52, dz: 4.0 }, { dx: 0.52, dz: 3.6 },
      { dx: 0.0, dz: 10.6 },  { dx: -0.36, dz: 11.4 },{ dx: 0.36, dz: 11.2 },
      { dx: -0.14, dz: 3.0 }, { dx: 0.16, dz: 5.4 },  { dx: -0.54, dz: 9.8 },
      { dx: 0.54, dz: 9.4 },  { dx: -0.18, dz: 12.8 },{ dx: 0.18, dz: 12.6 },
      { dx: 0.0, dz: 14.0 },
    ];
    for (var i = 0; i < visible - 1 && i < presets.length; i++) {
      out.push({ dx: presets[i].dx, dz: presets[i].dz, lead: false });
    }
    return out;
  }

  function applyGateEffect(opt, sideX) {
    if (opt.op === 'add') {
      if (opt.val > 0) {
        squadCount = Math.min(99, squadCount + opt.val);
        maxSquad = Math.max(maxSquad, squadCount);
        score += opt.val * 15;
        sfxGateGood();
        spawnFloater(sideX, PLAYER_Z + 6, 1.8, '+' + opt.val + ' 🐱 奶黃包！', '#f472b6', true);
        spawnVoxelBurst(sideX, PLAYER_Z + 4, 1.0, 14, ['#f472b6', '#ffffff', '#ffd400']);
      } else if (opt.val < 0) {
        var loss = Math.abs(opt.val);
        squadCount -= loss;
        sfxGateBad();
        shakeTimer = 0.22;
        hurtFlash = 0.35;
        spawnFloater(sideX, PLAYER_Z + 6, 1.8, opt.val + ' 🐱 哎呀！', '#ef4444', true);
        if (squadCount <= 0) {
          squadCount = 1;
          damageHeart();
        }
      } else {
        spawnFloater(sideX, PLAYER_Z + 6, 1.6, '+0 安全通過', '#e2e8f0', false);
      }
    } else if (opt.op === 'mul') {
      var prev = squadCount;
      squadCount = Math.min(99, squadCount * opt.val);
      maxSquad = Math.max(maxSquad, squadCount);
      score += Math.max(40, (squadCount - prev) * 18);
      sfxGateGood();
      spawnFloater(sideX, PLAYER_Z + 6, 1.9, '×' + opt.val + ' 貓隊翻倍！', '#38bdf8', true);
      spawnVoxelBurst(sideX, PLAYER_Z + 4, 1.1, 18, ['#38bdf8', '#ffffff', '#ffd400']);
    } else if (opt.op === 'weapon') {
      if (weaponLevel < 4) {
        weaponLevel++;
        score += 120;
        sfxGateGood();
        spawnFloater(sideX, PLAYER_Z + 6, 1.9, '🦴 魚骨火力 Lv.' + weaponLevel + '!', '#ffd400', true);
      } else {
        squadCount = Math.min(99, squadCount + 5);
        maxSquad = Math.max(maxSquad, squadCount);
        score += 180;
        sfxGateGood();
        spawnFloater(sideX, PLAYER_Z + 6, 1.9, '🌟 滿級獎勵 +5 🐱!', '#ffd400', true);
      }
      spawnVoxelBurst(sideX, PLAYER_Z + 4, 1.1, 18, ['#ffd400', '#ffffff', '#fb923c']);
    }
    updateHUD();
  }

  function damageHeart() {
    if (invulnTimer > 0) return;
    hearts--;
    invulnTimer = 1.1;
    shakeTimer = 0.32;
    hurtFlash = 0.55;
    sfxHurt();
    spawnFloater(playerX, PLAYER_Z + 3, 1.6, '💔 -1 心', '#ef4444', true);
    updateHUD();
    if (hearts <= 0) {
      triggerGameOver();
    }
  }

  /* ------------------------------------------------------------------------
     Physics & Gameplay Step
     ------------------------------------------------------------------------ */
  function stepGame(dt) {
    if (shakeTimer > 0) shakeTimer = Math.max(0, shakeTimer - dt);
    if (hurtFlash > 0) hurtFlash = Math.max(0, hurtFlash - dt * 1.8);
    if (invulnTimer > 0) invulnTimer = Math.max(0, invulnTimer - dt);

    // Smooth cinematic 3D camera angle sweep between straight & diagonal street perspectives
    cameraAngle += (targetCameraAngle - cameraAngle) * Math.min(1, dt * 2.4);

    // Gentle scrolling street even on title screen so the voxel HK market looks alive!
    var runSpeed = state === 'playing' ? (24 + Math.min(12, (stage - 1) * 2.2)) : 12;
    scrollZ += runSpeed * dt;

    if (state !== 'playing') {
      // Animate title preview fishbones lightly
      for (var tb = 0; tb < bullets.length; tb++) {
        bullets[tb].z += 28 * dt;
        bullets[tb].rot += 9 * dt;
        if (bullets[tb].z > 44) bullets[tb].z = 16;
      }
      return;
    }

    // Keyboard steering
    if (keys.left) targetX -= 1.85 * dt;
    if (keys.right) targetX += 1.85 * dt;
    targetX = Math.max(-ROAD_HALF + 0.14, Math.min(ROAD_HALF - 0.14, targetX));
    playerX += (targetX - playerX) * Math.min(1, dt * 14);

    // Distance & Stage Spawning
    var dDist = runSpeed * dt;
    if (!bossActive) {
      stageDist += dDist;
      score += Math.floor(dDist * 0.45);
    }

    if (!bossActive && stageDist >= stageTargetDist) {
      spawnBoss();
    } else if (!bossActive) {
      if (stageDist >= nextGateDist && stageTargetDist - stageDist > 42) {
        spawnGatePair(106);
        // Halved gate frequency (~2-3 pairs per street instead of 5-6)
        nextGateDist = stageDist + 136 + Math.random() * 28;
      }
      if (stageDist >= nextWaveDist && stageTargetDist - stageDist > 22) {
        spawnRatWave(102);
        nextWaveDist = stageDist + Math.max(24, 38 - stage * 2.2) + Math.random() * 10;
      }
      if (stageDist >= nextCanDist) {
        pickups.push({
          x: (Math.random() * 2 - 1) * 0.62,
          z: 102,
          kind: 'can',
          phase: Math.random() * Math.PI * 2,
          dead: false,
        });
        nextCanDist = stageDist + 105 + Math.random() * 45;
      }
    }

    // Auto-Fire White Voxel Fishbones from Squad!
    fireCooldown -= dt;
    if (fireCooldown <= 0) {
      var rate = Math.max(0.11, 0.30 - (weaponLevel - 1) * 0.042 - Math.min(0.08, Math.floor(squadCount / 5) * 0.014));
      fireCooldown = rate;

      var squadPts = getSquadOffsets(squadCount);
      var volleyCount = Math.min(5, Math.max(1, weaponLevel + Math.floor(squadCount / 7)));
      var dmgPerBone = (weaponLevel >= 4 ? 1.8 : 1.0) * (1 + Math.max(0, squadCount - 10) * 0.06);

      for (var v = 0; v < volleyCount; v++) {
        var shooter = squadPts[v % squadPts.length];
        var spreadVx = volleyCount === 1 ? 0 : ((v / (volleyCount - 1)) - 0.5) * (weaponLevel >= 3 ? 0.32 : 0.16);
        var bx = Math.max(-ROAD_HALF + 0.05, Math.min(ROAD_HALF - 0.05, playerX + shooter.dx * 0.72));
        bullets.push({
          x: bx,
          z: PLAYER_Z + shooter.dz + 1.8,
          vx: spreadVx,
          dmg: dmgPerBone,
          golden: weaponLevel >= 4,
          rot: Math.random() * Math.PI * 2,
          dead: false,
        });
      }
      sfxShoot();
    }

    // Update Fishbone Projectiles
    for (var bi = 0; bi < bullets.length; bi++) {
      var b = bullets[bi];
      if (b.dead) continue;
      b.z += 78 * dt;
      b.x += b.vx * dt;
      b.rot += 14 * dt;
      if (b.z > 108 || Math.abs(b.x) > 1.15) {
        b.dead = true;
      }
    }

    // Update Neon Multiplier Gates & Bullet-Upgrade Hits!
    for (var gi = 0; gi < gates.length; gi++) {
      var g = gates[gi];
      g.z -= runSpeed * dt;
      if (g.left.flash > 0) g.left.flash = Math.max(0, g.left.flash - dt * 5);
      if (g.right.flash > 0) g.right.flash = Math.max(0, g.right.flash - dt * 5);

      // Shootable gates: hitting an 'add' gate with fishbones upgrades its value!
      if (!g.used && g.z > PLAYER_Z + 4 && g.z < 96) {
        for (var bk = 0; bk < bullets.length; bk++) {
          var bl = bullets[bk];
          if (bl.dead) continue;
          if (Math.abs(bl.z - g.z) < 4.0) {
            var opt = bl.x < 0 ? g.left : g.right;
            if (opt.op === 'add') {
              bl.dead = true;
              opt.hits++;
              opt.flash = 1;
              sfxRatHit();
              spawnVoxelBurst(bl.x, g.z, 1.3, 3, ['#ffffff', opt.val < 0 ? '#ef4444' : '#f472b6']);
              if (opt.hits >= 3) {
                opt.hits = 0;
                opt.val = Math.min(20, opt.val + 1);
                if (opt.val >= 1 && opt.theme === 'red') {
                  opt.theme = 'pink';
                  spawnFloater(bl.x < 0 ? -0.45 : 0.45, g.z, 2.2, '✨ 轉正成功！', '#f472b6', false);
                }
              }
            }
          }
        }
      }

      // Squad passes through gate!
      if (!g.used && g.z <= PLAYER_Z + 2.2) {
        g.used = true;
        var chosen = playerX < 0 ? g.left : g.right;
        applyGateEffect(chosen, playerX < 0 ? -0.46 : 0.46);
      }
    }
    gates = gates.filter(function (g) { return g.z > -8 && !g.used; });

    // Update Pickups (Golden Fish Cans)
    for (var pi = 0; pi < pickups.length; pi++) {
      var pk = pickups[pi];
      if (pk.dead) continue;
      pk.z -= runSpeed * dt;
      pk.phase += dt * 5;
      if (Math.abs(pk.z - (PLAYER_Z + 2)) < 4.5 && Math.abs(pk.x - playerX) < 0.36) {
        pk.dead = true;
        score += 100;
        squadCount = Math.min(99, squadCount + 2);
        maxSquad = Math.max(maxSquad, squadCount);
        sfxGateGood();
        spawnFloater(pk.x, pk.z, 1.4, '🥫 魚罐罐 +100 (+2🐱)', '#ffd400', true);
        spawnVoxelBurst(pk.x, pk.z, 0.8, 12, ['#fb923c', '#ffd400', '#ffffff']);
        updateHUD();
      } else if (pk.z < -6) {
        pk.dead = true;
      }
    }
    pickups = pickups.filter(function (pk) { return !pk.dead; });

    // Update Soldier Rats & Boss Rat King
    for (var ei = 0; ei < enemies.length; ei++) {
      var en = enemies[ei];
      if (en.dead) continue;
      en.z -= en.speed * dt;
      en.phase += dt * (en.isBoss ? 7.5 : 11);
      if (en.hitFlash > 0) en.hitFlash = Math.max(0, en.hitFlash - dt * 6);

      // Gentle sway toward player lane for boss or close rats
      if (en.isBoss) {
        en.x += (playerX - en.x) * Math.min(1, dt * 1.15);
      } else if (en.z < 52) {
        en.x += (playerX - en.x) * Math.min(1, dt * 0.45);
      }

      // Check Fishbone Bullet Hits
      var hitHalfW = en.isBoss ? 0.50 : 0.20;
      var hitHalfZ = en.isBoss ? 6.4 : 3.8;
      for (var bj = 0; bj < bullets.length; bj++) {
        var bt = bullets[bj];
        if (bt.dead) continue;
        if (Math.abs(bt.z - en.z) < hitHalfZ && Math.abs(bt.x - en.x) < hitHalfW) {
          bt.dead = true;
          en.hp -= bt.dmg;
          en.hitFlash = 1;
          spawnVoxelBurst(en.x, en.z, en.isBoss ? 1.9 : 0.85, 4, en.isBoss ? ['#fbbf24', '#ef4444', '#f97316'] : ['#fbbf24', '#f87171', '#94a3b8']);
          if (en.hp <= 0) {
            en.dead = true;
            ratsDefeated++;
            if (en.isBoss) {
              var bonus = 500 * stage;
              score += bonus;
              bossActive = false;
              stage++;
              stageDist = 0;
              stageTargetDist = 390 + (stage - 1) * 75;
              nextGateDist = 96;
              nextWaveDist = 24;
              nextCanDist = 110;
              targetCameraAngle = cameraAngleForStage(stage);
              if (hearts < MAX_HEARTS) hearts++;
              sfxBossWin();
              shakeTimer = 0.28;
              spawnFloater(en.x, en.z, 2.6, '👑 擊退大老鼠王 +' + bonus + '!', '#ffd400', true);
              var viewMsg = targetCameraAngle === 0
                ? '🎥 視角切換：直衝第 ' + stage + ' 街！'
                : (targetCameraAngle > 0 ? '🎥 視角切換：斜角轉入第 ' + stage + ' 街！' : '🎥 視角切換：反斜角殺入第 ' + stage + ' 街！');
              spawnFloater(0, 42, 3.1, viewMsg, '#38bdf8', true);
              spawnVoxelBurst(en.x, en.z, 1.8, 30, ['#ffd400', '#f472b6', '#38bdf8', '#fb923c']);
            } else {
              score += 25;
              sfxRatPop();
              spawnFloater(en.x, en.z, 1.2, '+25', '#fff9c4', false);
              spawnVoxelBurst(en.x, en.z, 0.7, 9, ['#94a3b8', '#fbbf24', '#ef4444']);
            }
            updateHUD();
            break;
          } else {
            sfxRatHit();
          }
        }
      }
      if (en.dead) continue;

      // Check Collision with Cat Squad!
      var squadReachW = Math.min(0.56, 0.22 + Math.min(10, squadCount) * 0.025);
      if (en.z <= PLAYER_Z + 6.0 && en.z >= PLAYER_Z - 2.5 && Math.abs(en.x - playerX) < squadReachW + (en.isBoss ? 0.30 : 0.08)) {
        if (en.isBoss) {
          // Boss slams squad hard!
          en.z += 24;
          squadCount = Math.max(1, Math.floor(squadCount * 0.55));
          damageHeart();
        } else {
          en.dead = true;
          spawnVoxelBurst(en.x, en.z, 0.8, 10, ['#ef4444', '#ffffff']);
          if (squadCount > 1) {
            squadCount--;
            sfxGateBad();
            shakeTimer = 0.16;
            hurtFlash = 0.24;
            spawnFloater(en.x, PLAYER_Z + 3, 1.4, '-1 🐱', '#fb7185', false);
            updateHUD();
          } else {
            damageHeart();
          }
        }
      } else if (en.z < -4) {
        en.dead = true;
        if (en.isBoss) {
          bossActive = false;
          damageHeart();
          stageDist = stageTargetDist * 0.7;
        }
      }
    }

    enemies = enemies.filter(function (e) { return !e.dead; });
    bullets = bullets.filter(function (b) { return !b.dead; });

    // Update screen particles & floating text
    for (var i = particles.length - 1; i >= 0; i--) {
      var p = particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 360 * dt;
      p.life -= dt;
      if (p.life <= 0) particles.splice(i, 1);
    }

    for (var j = floaters.length - 1; j >= 0; j--) {
      var fl = floaters[j];
      fl.y -= 50 * dt;
      fl.life -= dt;
      if (fl.life <= 0) floaters.splice(j, 1);
    }

    updateHUD();
  }

  /* ------------------------------------------------------------------------
     3D Voxel Hong Kong Wet Market Renderer
     ------------------------------------------------------------------------ */
  function drawQuad(p1, p2, p3, p4, fill, stroke, lw) {
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.lineTo(p3.x, p3.y);
    ctx.lineTo(p4.x, p4.y);
    ctx.closePath();
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = lw || 1;
      ctx.stroke();
    }
  }

  function drawBackdrop() {
    // 1. Bright Hong Kong Sunny Sky Gradient
    var skyGrad = ctx.createLinearGradient(0, 0, 0, H * 0.42);
    skyGrad.addColorStop(0, '#2563eb');
    skyGrad.addColorStop(0.55, '#60a5fa');
    skyGrad.addColorStop(0.85, '#bae6fd');
    skyGrad.addColorStop(1, '#fef3c7');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, W, H * 0.45);

    // 2. Blocky Voxel White Clouds drifting gently
    ctx.fillStyle = '#ffffff';
    var cloudDrift = (clock * 6) % (W + 120);
    [
      { x: (cloudDrift + 40) % (W + 100) - 50, y: H * 0.11, s: 1.0 },
      { x: (cloudDrift * 0.65 + 210) % (W + 100) - 50, y: H * 0.16, s: 0.78 },
    ].forEach(function (cl) {
      var u = 10 * cl.s;
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(cl.x, cl.y, u * 5, u * 1.4);
      ctx.fillRect(cl.x + u, cl.y - u * 0.9, u * 3, u * 1.1);
      ctx.fillStyle = '#dbeafe';
      ctx.fillRect(cl.x, cl.y + u * 1.1, u * 5, u * 0.45);
    });

    // 3. Distant Green Hong Kong Mountain & Pastel Voxel High-Rise Skyline (pans smoothly with cameraAngle!)
    var hy = H * 0.36;
    var panX = cameraAngle * W * 0.16;

    // Warm sunlit lower-ground base so oblique diagonal angles never show sky gaps at edges
    ctx.fillStyle = '#6c5c4e';
    ctx.fillRect(0, hy - 4, W, H - hy + 8);

    ctx.fillStyle = '#3b8272';
    ctx.beginPath();
    ctx.moveTo(W * 0.10 + panX, hy);
    ctx.lineTo(W * 0.36 + panX, hy - 54);
    ctx.lineTo(W * 0.54 + panX, hy - 40);
    ctx.lineTo(W * 0.74 + panX, hy - 68);
    ctx.lineTo(W * 0.96 + panX, hy);
    ctx.closePath();
    ctx.fill();

    // Pastel distant HK towers
    var towers = [
      { x: 0.24, w: 0.08, h: 82, c: '#7ea2c9' },
      { x: 0.36, w: 0.08, h: 96, c: '#7ea2c9' },
      { x: 0.46, w: 0.09, h: 72, c: '#9db8d6' },
      { x: 0.58, w: 0.08, h: 86, c: '#7b9ec4' },
      { x: 0.68, w: 0.10, h: 112, c: '#6588b3' },
      { x: 0.80, w: 0.08, h: 88, c: '#7496bd' },
    ];
    towers.forEach(function (tw) {
      var tx = W * tw.x + panX;
      ctx.fillStyle = tw.c;
      ctx.fillRect(tx, hy - tw.h, W * tw.w, tw.h + 10);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.32)';
      for (var wy = hy - tw.h + 6; wy < hy - 8; wy += 9) {
        ctx.fillRect(tx + 3, wy, W * tw.w - 6, 3);
      }
    });
  }

  function drawStreetAndStalls() {
    var segLen = 10.5;
    var baseIdx = Math.floor(scrollZ / segLen);
    var frac = scrollZ % segLen;

    // 1. Base Cobblestone Street Surface
    var farL = project(-1.05, 112, 0);
    var farR = project(1.05, 112, 0);
    var nearR = project(1.05, -2, 0);
    var nearL = project(-1.05, -2, 0);

    var roadGrad = ctx.createLinearGradient(0, farL.y, 0, H);
    roadGrad.addColorStop(0, '#c8b9a6');
    roadGrad.addColorStop(0.45, '#a89f94');
    roadGrad.addColorStop(1, '#7c746c');
    drawQuad(farL, farR, nearR, nearL, roadGrad, null);

    // 2. Scrolling Voxel Street Segments (Far -> Near Painter's Order!)
    var buildingPalette = ['#e8836b', '#f2b880', '#d97762', '#64a6a6', '#e6c28b', '#c96f5b'];
    var bannerColors = ['#dc2626', '#0d9488', '#eab308', '#b91c1c'];

    for (var i = 10; i >= 0; i--) {
      var zFar = (i + 1) * segLen - frac;
      var zNear = i * segLen - frac;
      if (zFar < 1) continue;
      var zN = Math.max(-2, zNear);
      var segId = baseIdx + i;

      // Cobblestone tile rows & brick joints
      var pFL = project(-1.0, zFar, 0);
      var pFR = project(1.0, zFar, 0);
      var pNR = project(1.0, zN, 0);
      var pNL = project(-1.0, zN, 0);

      // Alternating sunlit flagstone bands
      var bandColor = segId % 2 === 0 ? 'rgba(255, 245, 224, 0.14)' : 'rgba(42, 34, 28, 0.10)';
      drawQuad(pFL, pFR, pNR, pNL, bandColor, 'rgba(65, 56, 48, 0.24)', 1);

      // Cobblestone longitudinal joints
      ctx.strokeStyle = 'rgba(65, 56, 48, 0.18)';
      ctx.lineWidth = 1;
      [-0.55, -0.18, 0.18, 0.55].forEach(function (gx) {
        var a = project(gx, zFar, 0);
        var b = project(gx, zN, 0);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      });

      // Warm afternoon sunlight beam across cobblestones (like photo-1.png!)
      if (segId % 2 === 0) {
        var s1 = project(-0.9, zFar, 0);
        var s2 = project(0.35, zFar, 0);
        var s3 = project(0.85, zN, 0);
        var s4 = project(-0.5, zN, 0);
        drawQuad(s1, s2, s3, s4, 'rgba(255, 232, 165, 0.16)', null);
      }

      // Raised Market Curbs (Left & Right)
      for (var side = -1; side <= 1; side += 2) {
        var innerX = side * 1.0;
        var outerX = side * 2.85;
        var wallX = side * 1.56;

        // Sidewalk platform
        drawQuad(
          project(innerX, zFar, 0.12), project(outerX, zFar, 0.12),
          project(outerX, zN, 0.12), project(innerX, zN, 0.12),
          '#8a7968', 'rgba(30,22,16,0.28)', 1
        );

        // Tenement Building Wall (唐樓)
        var bColor = buildingPalette[Math.abs(segId * 3 + (side < 0 ? 1 : 2)) % buildingPalette.length];
        var wTF = project(wallX, zFar, 5.4);
        var wTN = project(wallX, zN, 5.4);
        var wBN = project(wallX, zN, 0.12);
        var wBF = project(wallX, zFar, 0.12);
        drawQuad(wTF, wTN, wBN, wBF, bColor, 'rgba(35, 24, 18, 0.32)', 1);

        // Voxel Windows on Tenement Facade
        var winZ = (zFar + zN) * 0.5;
        for (var wy = 2.6; wy <= 4.3; wy += 1.2) {
          var w1 = project(wallX, winZ + 2.4, wy + 0.65);
          var w2 = project(wallX, winZ - 2.4, wy + 0.65);
          var w3 = project(wallX, winZ - 2.4, wy);
          var w4 = project(wallX, winZ + 2.4, wy);
          drawQuad(w1, w2, w3, w4, '#24354a', '#fde68a', 1);
        }

        // Market Stall Wooden Counter & Fruit/Veg Crates!
        var crateIn = side * 1.04;
        var crateOut = side * 1.52;
        drawQuad(
          project(crateIn, zFar, 0.72), project(crateIn, zN, 0.72),
          project(crateIn, zN, 0.12), project(crateIn, zFar, 0.12),
          side < 0 ? '#7c4a26' : '#6b3e1f', '#3b2110', 1
        );
        // Colorful 3D Produce Piles (Oranges, Red Apples, Bok Choy Greens, Yellow Mangoes!)
        var produceColors = side < 0
          ? ['#f97316', '#ef4444', '#22c55e', '#facc15']
          : ['#22c55e', '#ef4444', '#fb923c', '#eab308'];
        var produceTops = side < 0
          ? ['#fdba74', '#fca5a5', '#86efac', '#fef08a']
          : ['#86efac', '#fca5a5', '#fed7aa', '#fef08a'];
        var pIdx = Math.abs(segId) % produceColors.length;
        var pCol = produceColors[pIdx];
        drawQuad(
          project(crateIn, zFar, 0.74), project(crateOut, zFar, 0.96),
          project(crateOut, zN, 0.96), project(crateIn, zN, 0.74),
          pCol, 'rgba(20, 14, 10, 0.22)', 1
        );
        // Stacked 3D voxel fruit blocks sitting on top of stall!
        if (zNear > 2 && zNear < 75) {
          var fz = (zFar + zN) * 0.5;
          var fp = project(side * 1.18, fz, 0.85);
          var fu = Math.max(3, 12 * fp.s);
          drawVoxelBox(fp.x - fu * 0.6, fp.y - fu * 0.7, fu * 1.2, fu * 0.75, -side * fu * 0.35, -fu * 0.28, pCol, produceTops[pIdx], 'rgba(20,14,10,0.28)', null);
        }

        // Wooden Awning Support Post (gives crisp 3D depth under every market awning!)
        var postBot = project(side * 1.0, zFar, 0.12);
        var postTop = project(side * 1.0, zFar, 1.78);
        ctx.strokeStyle = '#451a03';
        ctx.lineWidth = Math.max(1.2, 4.2 * postBot.s);
        ctx.beginPath();
        ctx.moveTo(postBot.x, postBot.y);
        ctx.lineTo(postTop.x, postTop.y);
        ctx.stroke();

        // Striped Voxel Market Awning (Coral-Orange Left / Teal-Turquoise Right!)
        var awnIn = side * 0.96;
        var awnOut = side * 1.56;
        var awnColor = side < 0
          ? (segId % 2 === 0 ? '#ea580c' : '#f97316')
          : (segId % 2 === 0 ? '#0d9488' : '#14b8a6');
        drawQuad(
          project(awnIn, zFar, 1.82), project(awnOut, zFar, 2.28),
          project(awnOut, zN, 2.28), project(awnIn, zN, 1.82),
          awnColor, 'rgba(255, 245, 224, 0.45)', 1
        );
        // Awning front valence flap
        drawQuad(
          project(awnIn, zFar, 1.82), project(awnIn, zN, 1.82),
          project(awnIn, zN, 1.62), project(awnIn, zFar, 1.62),
          side < 0 ? '#c2410c' : '#0f766e', null
        );

        // Hanging Voxel Street Banners (招牌旗)
        if (segId % 2 === (side < 0 ? 0 : 1) && zNear > 4) {
          var banZ = zFar - 2.2;
          var banX = side * 1.15;
          var bTop = project(banX, banZ, 4.15);
          var bBot = project(banX, banZ, 2.85);
          var bw = Math.max(6, 26 * bTop.s);
          var bh = Math.max(10, bBot.y - bTop.y);
          var bCol = bannerColors[Math.abs(segId + (side < 0 ? 0 : 2)) % bannerColors.length];
          drawVoxelBox(bTop.x - bw * 0.5, bTop.y, bw, bh, -side * bw * 0.16, -bw * 0.08, bCol, '#fef08a', 'rgba(20,12,8,0.35)', '#fef08a');
          // Tiny pixel emblem inside banner
          ctx.fillStyle = '#fff9e6';
          ctx.fillRect(bTop.x - bw * 0.18, bTop.y + bh * 0.34, bw * 0.36, bh * 0.3);
        }
      }

      // Overhead Festoon Fairy Lights & 3D Glowing Red Lanterns across the alley!
      if (segId % 2 === 0 && zFar > 10 && zFar < 95) {
        var wireL = project(-1.42, zFar, 3.35);
        var wireR = project(1.42, zFar, 3.35);
        var sag = 18 * wireL.s;
        ctx.strokeStyle = 'rgba(40, 28, 20, 0.55)';
        ctx.lineWidth = Math.max(0.8, 1.4 * wireL.s);
        ctx.beginPath();
        ctx.moveTo(wireL.x, wireL.y);
        ctx.quadraticCurveTo((wireL.x + wireR.x) * 0.5, wireL.y + sag, wireR.x, wireR.y);
        ctx.stroke();

        // Warm fairy bulbs
        for (var bIdx = 1; bIdx <= 5; bIdx++) {
          var t = bIdx / 6;
          var bx = wireL.x + (wireR.x - wireL.x) * t;
          var by = wireL.y + 4 * t * (1 - t) * sag;
          var br = Math.max(1.5, 3.2 * wireL.s);
          ctx.fillStyle = '#fef08a';
          ctx.beginPath();
          ctx.arc(bx, by, br, 0, Math.PI * 2);
          ctx.fill();
        }
        // Hanging 3D red voxel lantern near left or right awning
        var lanSide = segId % 4 === 0 ? -0.92 : 0.92;
        var lanPt = project(lanSide, zFar, 2.32);
        var lr = Math.max(3, 9 * lanPt.s);
        drawVoxelBox(lanPt.x - lr * 0.7, lanPt.y, lr * 1.4, lr * 1.5, -lanSide * lr * 0.35, -lr * 0.25, '#ef4444', '#fca5a5', '#991b1b', null);
        ctx.fillStyle = '#ffd400';
        ctx.fillRect(lanPt.x - lr * 0.4, lanPt.y - lr * 0.2, lr * 0.8, lr * 0.25);
        ctx.fillRect(lanPt.x - lr * 0.4, lanPt.y + lr * 1.45, lr * 0.8, lr * 0.25);
      }
    }
  }

  /* ------------------------------------------------------------------------
     True 3D Extruded Voxel Cube Helper (Top + Front + Side Perspective Depth!)
     (x, y) = top-left of front face, (w, h) = front face size,
     (dx, dy) = 3D extrusion offset into depth (e.g. dy < 0 reveals top face)
     ------------------------------------------------------------------------ */
  function drawVoxelBox(x, y, w, h, dx, dy, frontCol, topCol, sideCol, strokeCol) {
    // 1. Top face (sunlit)
    if (dy < 0 && topCol) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + dx, y + dy);
      ctx.lineTo(x + w + dx, y + dy);
      ctx.lineTo(x + w, y);
      ctx.closePath();
      ctx.fillStyle = topCol;
      ctx.fill();
      if (strokeCol) {
        ctx.strokeStyle = strokeCol;
        ctx.lineWidth = 0.7;
        ctx.stroke();
      }
    }

    // 2. Right or Left 3D Side depth face
    if (dx !== 0 && sideCol) {
      var sx = dx > 0 ? x + w : x;
      ctx.beginPath();
      ctx.moveTo(sx, y);
      ctx.lineTo(sx + dx, y + dy);
      ctx.lineTo(sx + dx, y + h + dy);
      ctx.lineTo(sx, y + h);
      ctx.closePath();
      ctx.fillStyle = sideCol;
      ctx.fill();
      if (strokeCol) {
        ctx.strokeStyle = strokeCol;
        ctx.lineWidth = 0.7;
        ctx.stroke();
      }
    }

    // 3. Front face
    ctx.fillStyle = frontCol;
    ctx.fillRect(x, y, w, h);
    if (strokeCol) {
      ctx.strokeStyle = strokeCol;
      ctx.lineWidth = 0.8;
      ctx.strokeRect(x, y, w, h);
    }
  }

  function drawVoxelGateHalf(opt, side, zPos) {
    var x0 = side < 0 ? -0.90 : 0.04;
    var x1 = side < 0 ? -0.04 : 0.90;
    var pTL = project(x0, zPos, 2.58);
    var pTR = project(x1, zPos, 2.58);
    var pBR = project(x1, zPos, 0.02);
    var pBL = project(x0, zPos, 0.02);

    var gw = pTR.x - pTL.x;
    var gh = pBL.y - pTL.y;
    if (gw < 8 || gh < 8) return;

    var palette = {
      pink: { front: '#ec4899', top: '#fbcfe8', side: '#9d174d', inner: 'rgba(244, 114, 182, 0.36)', glow: '#f472b6' },
      blue: { front: '#0284c7', top: '#bae6fd', side: '#075985', inner: 'rgba(56, 189, 248, 0.36)',  glow: '#38bdf8' },
      gold: { front: '#d97706', top: '#fef08a', side: '#92400e', inner: 'rgba(253, 224, 71, 0.38)',  glow: '#facc15' },
      red:  { front: '#dc2626', top: '#fca5a5', side: '#7f1d1d', inner: 'rgba(239, 68, 68, 0.34)',   glow: '#ef4444' },
    }[opt.theme] || { front: '#ec4899', top: '#fbcfe8', side: '#9d174d', inner: 'rgba(236, 72, 153, 0.35)', glow: '#f472b6' };

    var depthDir = Math.abs(cameraAngle) > 0.2 ? (cameraAngle > 0 ? 1 : -1) : (side < 0 ? 1 : -1);
    var depthX = depthDir * Math.max(2, gw * 0.09);
    var depthY = -Math.max(2, gh * 0.055);
    var slantSlope = (pTR.y - pTL.y) / Math.max(1, gw);

    ctx.save();

    // Floor neon light reflection pool under portal
    var baseCx = (pBL.x + pBR.x) * 0.5;
    var baseCy = (pBL.y + pBR.y) * 0.5;
    var floorGlow = ctx.createRadialGradient(baseCx, baseCy, 2, baseCx, baseCy, gw * 0.72);
    floorGlow.addColorStop(0, palette.inner);
    floorGlow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = floorGlow;
    ctx.beginPath();
    ctx.ellipse(baseCx, baseCy + 2, gw * 0.65, Math.max(4, gh * 0.14), Math.atan(slantSlope), 0, Math.PI * 2);
    ctx.fill();

    // Slanted glowing holographic portal energy interior (follows angled road!)
    ctx.shadowColor = palette.glow;
    ctx.shadowBlur = Math.max(6, 16 * pTL.s);
    drawQuad(pTL, pTR, pBR, pBL, opt.flash > 0.1 ? 'rgba(255, 240, 200, 0.62)' : palette.inner, null);

    // 3D Extruded Stacked Neon Voxel Cubes along Pillars & Slanted Top Bar!
    var block = Math.max(3.5, gw * 0.135);
    var vSteps = Math.max(3, Math.round(gh / block));
    for (var vi = vSteps - 1; vi >= 1; vi--) {
      var vt = vi / vSteps;
      var ly = pTL.y + (pBL.y - pTL.y) * vt;
      var ry = pTR.y + (pBR.y - pTR.y) * vt;
      drawVoxelBox(pTL.x, ly - block * 0.45, block * 0.92, block * 0.92, depthX, depthY, palette.front, palette.top, palette.side, 'rgba(255,255,255,0.45)');
      drawVoxelBox(pTR.x - block * 0.92, ry - block * 0.45, block * 0.92, block * 0.92, depthX, depthY, palette.front, palette.top, palette.side, 'rgba(255,255,255,0.45)');
    }
    var hSteps = Math.max(4, Math.round(gw / block));
    for (var hi = 0; hi < hSteps; hi++) {
      var ht = hi / Math.max(1, hSteps - 1);
      var bx = pTL.x + (pTR.x - pTL.x - block * 0.92) * ht;
      var by = pTL.y + (pTR.y - pTL.y) * ht;
      drawVoxelBox(bx, by, block * 0.92, block * 0.92, depthX, depthY, palette.front, palette.top, palette.side, 'rgba(255,255,255,0.55)');
    }

    ctx.shadowBlur = 0;

    // 3D Slanted Center Badge Label (+6, ×2, 🦴↑, -3) tilted right across the diagonal street!
    var label = '';
    if (opt.op === 'add') label = (opt.val >= 0 ? '+' : '') + opt.val;
    else if (opt.op === 'mul') label = '×' + opt.val;
    else if (opt.op === 'weapon') label = '🦴↑';

    var cx = (pTL.x + pTR.x + pBL.x + pBR.x) * 0.25;
    var cy = (pTL.y + pTR.y + pBL.y + pBR.y) * 0.25;
    var badgeW = gw * 0.58;
    var badgeH = gh * 0.34;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.transform(1, slantSlope, 0, 1, 0, 0);
    drawVoxelBox(
      -badgeW * 0.5, -badgeH * 0.5, badgeW, badgeH,
      depthX * 0.55, depthY * 0.55,
      palette.front, palette.top, palette.side, '#ffffff'
    );
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 ' + Math.max(11, Math.round(badgeH * 0.72)) + 'px "Noto Sans TC", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, 0, 1);

    // Subtle shoot-to-upgrade indicator on negative red gates
    if (opt.op === 'add' && opt.val < 0 && gh > 38) {
      ctx.fillStyle = '#fef08a';
      ctx.font = '800 ' + Math.max(8, Math.round(gh * 0.13)) + 'px "Noto Sans TC", sans-serif';
      ctx.fillText('射擊轉正 ▲', 0, gh * 0.34);
    }
    ctx.restore();

    ctx.restore();
  }

  function drawVoxelCat(wx, wz, scaleMul, stridePhase, isLead) {
    var pt = project(wx, wz, 0);
    var u = Math.max(2.6, 16.5 * pt.s * scaleMul);
    var bob = Math.abs(Math.sin(stridePhase)) * u * 0.36;
    var legSwing = Math.sin(stridePhase) * u * 0.48;
    var tailWag = Math.sin(stridePhase * 0.85) * u * 0.28;

    // Unified 3D side depth direction (matches oblique cameraAngle when angled!)
    var sideDir = Math.abs(cameraAngle) > 0.2 ? (cameraAngle > 0 ? 1 : -1) : (wx <= 0.12 ? 1 : -1);
    var dxBody = sideDir * u * (0.75 + Math.abs(cameraAngle) * 0.28);
    var dyBody = -u * 0.55;
    var dxHead = sideDir * u * (0.62 + Math.abs(cameraAngle) * 0.22);
    var dyHead = -u * 0.45;

    ctx.save();

    // Angled sunlit cast shadow on stone pavement
    ctx.fillStyle = 'rgba(28, 22, 16, 0.34)';
    ctx.beginPath();
    ctx.ellipse(pt.x + u * 0.28, pt.y + u * 0.14, u * 1.65, u * 0.62, 0.08, 0, Math.PI * 2);
    ctx.fill();

    if (invulnTimer > 0 && Math.floor(clock * 16) % 2 === 0) {
      ctx.globalAlpha = 0.55;
    }

    var cx = pt.x;
    var cy = pt.y - bob;

    // 1. Far Front Paws (peeking ahead in 3D depth)
    drawVoxelBox(cx - u * 0.78 + dxBody * 0.7, cy - u * 0.78 - legSwing * 0.45 + dyBody * 0.7, u * 0.44, u * 0.78, sideDir * u * 0.22, -u * 0.16, '#e2e8f0', '#ffffff', '#94a3b8', null);
    drawVoxelBox(cx + u * 0.34 + dxBody * 0.7, cy - u * 0.78 + legSwing * 0.45 + dyBody * 0.7, u * 0.44, u * 0.78, sideDir * u * 0.22, -u * 0.16, '#e2e8f0', '#ffffff', '#94a3b8', null);

    // 2. Near Hind Paws (animated 3D voxel stride!)
    drawVoxelBox(cx - u * 0.92, cy - u * 0.75 + legSwing * 0.5, u * 0.52, u * 0.85, sideDir * u * 0.28, -u * 0.2, '#f1f5f9', '#ffffff', '#cbd5e1', 'rgba(100,116,139,0.28)');
    drawVoxelBox(cx + u * 0.40, cy - u * 0.75 - legSwing * 0.5, u * 0.52, u * 0.85, sideDir * u * 0.28, -u * 0.2, '#f1f5f9', '#ffffff', '#cbd5e1', 'rgba(100,116,139,0.28)');

    // 3. 3D Extruded White Voxel Torso (bright sunlit top, crisp white rear, shaded blue-grey side!)
    drawVoxelBox(cx - u * 1.02, cy - u * 1.98, u * 2.04, u * 1.32, dxBody, dyBody, '#f1f5f9', '#ffffff', '#cbd5e1', 'rgba(100,116,139,0.34)');

    // 4. 3D Crimson Red Collar + Gleaming 3D Golden Bell Cube!
    var colX = cx - u * 1.06 + dxBody * 0.42;
    var colY = cy - u * 2.24 + dyBody * 0.42;
    drawVoxelBox(colX, colY, u * 2.12, u * 0.34, dxHead * 0.78, dyHead * 0.78, '#dc2626', '#f87171', '#991b1b', null);
    // Gleaming 3D Gold Bell hanging at the side of collar
    var bellX = sideDir > 0 ? colX + u * 1.92 : colX - u * 0.32;
    drawVoxelBox(bellX, colY + u * 0.16, u * 0.42, u * 0.42, sideDir * u * 0.2, -u * 0.16, '#facc15', '#fef08a', '#b45309', '#78350f');

    // 5. 3D Blocky Voxel Head (positioned forward along torso extrusion!)
    var hx = cx - u * 1.12 + dxBody * 0.48;
    var hy = cy - u * 3.68 + dyBody * 0.48;
    drawVoxelBox(hx, hy, u * 2.24, u * 1.46, dxHead, dyHead, '#f8fafc', '#ffffff', '#cbd5e1', 'rgba(100,116,139,0.34)');

    // Side Peek Golden Eye on the 3D Side Plane of Head (just like photo-1.png!)
    if (isLead) {
      var eyeX = sideDir > 0 ? hx + u * 2.24 + dxHead * 0.38 : hx + dxHead * 0.62;
      var eyeY = hy + u * 0.56 + dyHead * 0.35;
      ctx.fillStyle = '#facc15';
      ctx.fillRect(eyeX - u * 0.1, eyeY, u * 0.28, u * 0.36);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(eyeX - u * 0.02, eyeY + u * 0.08, u * 0.16, u * 0.22);
    }

    // 6. 3D Pointed Voxel Ears with Pink Inner Faces!
    var earD = sideDir * u * 0.32;
    var earDy = -u * 0.24;
    // Left Ear
    drawVoxelBox(hx + u * 0.02, hy - u * 0.76, u * 0.72, u * 0.78, earD, earDy, '#f8fafc', '#ffffff', '#cbd5e1', 'rgba(100,116,139,0.3)');
    ctx.fillStyle = '#fda4af';
    ctx.fillRect(hx + u * 0.18, hy - u * 0.58, u * 0.38, u * 0.48);
    // Right Ear
    drawVoxelBox(hx + u * 1.50, hy - u * 0.76, u * 0.72, u * 0.78, earD, earDy, '#f8fafc', '#ffffff', '#cbd5e1', 'rgba(100,116,139,0.3)');
    ctx.fillStyle = '#fda4af';
    ctx.fillRect(hx + u * 1.66, hy - u * 0.58, u * 0.38, u * 0.48);

    // 7. Volumetric 3-Segment Curved 3D White Voxel Tail wagging behind!
    var tdX = sideDir * u * 0.25;
    var tdY = -u * 0.18;
    drawVoxelBox(cx - u * 0.26 + tailWag * 0.35, cy - u * 1.92, u * 0.46, u * 0.68, tdX, tdY, '#f8fafc', '#ffffff', '#cbd5e1', null);
    drawVoxelBox(cx - u * 0.68 + tailWag * 0.85, cy - u * 2.58, u * 0.46, u * 0.74, tdX, tdY, '#f8fafc', '#ffffff', '#cbd5e1', null);
    drawVoxelBox(cx - u * 0.94 + tailWag * 1.25, cy - u * 3.12, u * 0.44, u * 0.58, tdX, tdY, '#f8fafc', '#ffffff', '#cbd5e1', null);

    ctx.restore();
  }

  function drawVoxelRat(en) {
    var pt = project(en.x, en.z, 0);
    // Giant imposing 3.25x Boss Rat King vs 1.05x Soldier Rat!
    var scaleMul = en.isBoss ? 3.25 : 1.05;
    var u = Math.max(2.2, 13.5 * pt.s * scaleMul);
    var bob = Math.abs(Math.sin(en.phase)) * u * 0.28;
    var hitShake = en.hitFlash > 0.15 ? Math.sin(clock * 70) * u * 0.16 : 0;
    var cx = pt.x + hitShake;
    var cy = pt.y - bob;

    var sideDir = Math.abs(cameraAngle) > 0.2 ? (cameraAngle > 0 ? 1 : -1) : (en.x <= 0 ? 1 : -1);
    var dx = sideDir * u * (0.52 + Math.abs(cameraAngle) * 0.22);
    var dy = -u * 0.38;

    ctx.save();

    // Heavy grounded 3D shadow
    ctx.fillStyle = en.isBoss ? 'rgba(15, 10, 8, 0.46)' : 'rgba(20, 16, 12, 0.34)';
    ctx.beginPath();
    ctx.ellipse(pt.x + u * 0.18, pt.y + u * 0.12, u * 1.48, u * 0.54, 0, 0, Math.PI * 2);
    ctx.fill();

    // NEVER turn white on hit! Use subtle warm crimson-slate tint so dark grey fur always stays rich & legible
    var isHit = en.hitFlash > 0.15;
    var furFront = en.isBoss ? (isHit ? '#6b2732' : '#475569') : (isHit ? '#8c3a44' : '#64748b');
    var furTop   = en.isBoss ? (isHit ? '#8c3a44' : '#64748b') : (isHit ? '#b35560' : '#94a3b8');
    var furSide  = en.isBoss ? (isHit ? '#45161f' : '#1e293b') : (isHit ? '#5e212a' : '#334155');
    var headFront = en.isBoss ? (isHit ? '#7c323e' : '#58677c') : (isHit ? '#9c4852' : '#7c8ca1');

    // Boss Royal Crimson Velvet 3D Cape billowing behind him!
    if (en.isBoss) {
      drawVoxelBox(
        cx - u * 1.18 + dx * 0.65, cy - u * 1.95 + dy * 0.65,
        u * 2.36, u * 1.65,
        dx * 0.5, dy * 0.4,
        '#991b1b', '#dc2626', '#5c0e0e', 'rgba(250,204,21,0.35)'
      );
    }

    // 1. 3D Feet
    var step = Math.sin(en.phase) * u * 0.25;
    drawVoxelBox(cx - u * 0.72, cy - u * 0.36 + step * 0.5, u * 0.46, u * 0.38, dx * 0.45, dy * 0.45, '#f472b6', '#fbcfe8', '#be185d', null);
    drawVoxelBox(cx + u * 0.26, cy - u * 0.36 - step * 0.5, u * 0.46, u * 0.38, dx * 0.45, dy * 0.45, '#f472b6', '#fbcfe8', '#be185d', null);

    // 2. 3D Chunky Soldier Body + Belt/Armor + Red Bandana
    drawVoxelBox(cx - u * 0.92, cy - u * 1.68, u * 1.84, u * 1.38, dx, dy, furFront, furTop, furSide, 'rgba(15,23,42,0.35)');
    // Belly patch
    ctx.fillStyle = isHit ? '#a65e68' : '#cbd5e1';
    ctx.fillRect(cx - u * 0.52, cy - u * 1.28, u * 1.04, u * 0.76);
    // Red Bandana Collar
    drawVoxelBox(cx - u * 0.96, cy - u * 1.78, u * 1.92, u * 0.32, dx * 0.9, dy * 0.9, '#dc2626', '#f87171', '#7f1d1d', null);

    // 3. 3D Weapon (Giant Spiked Club for Boss, Wooden Baton for Soldier)
    var clubX = cx - u * 1.38;
    drawVoxelBox(clubX, cy - u * (en.isBoss ? 2.15 : 1.55), u * (en.isBoss ? 0.42 : 0.3), u * (en.isBoss ? 1.55 : 1.02), dx * 0.4, dy * 0.4, '#78350f', '#b45309', '#451a03', null);
    if (en.isBoss) {
      drawVoxelBox(clubX - u * 0.14, cy - u * 2.52, u * 0.7, u * 0.58, dx * 0.45, dy * 0.45, '#475569', '#94a3b8', '#1e293b', '#0f172a');
    }

    // 4. 3D Big Round Voxel Mouse Ears (Pink centers!)
    drawVoxelBox(cx - u * 1.54, cy - u * 3.05, u * 0.74, u * 0.74, dx * 0.5, dy * 0.5, furFront, furTop, furSide, 'rgba(15,23,42,0.3)');
    drawVoxelBox(cx + u * 0.80, cy - u * 3.05, u * 0.74, u * 0.74, dx * 0.5, dy * 0.5, furFront, furTop, furSide, 'rgba(15,23,42,0.3)');
    ctx.fillStyle = '#f9a8d4';
    ctx.fillRect(cx - u * 1.36, cy - u * 2.86, u * 0.38, u * 0.38);
    ctx.fillRect(cx + u * 0.98, cy - u * 2.86, u * 0.38, u * 0.38);

    // 5. 3D Blocky Rat Head + Protruding 3D Snout + Angry Eyes!
    drawVoxelBox(cx - u * 0.98, cy - u * 2.95, u * 1.96, u * 1.28, dx, dy, headFront, furTop, furSide, 'rgba(15,23,42,0.35)');
    // Protruding 3D snout muzzle box
    drawVoxelBox(cx - u * 0.42, cy - u * 2.22, u * 0.84, u * 0.48, dx * 0.3, dy * 0.3, furTop, '#cbd5e1', furFront, null);
    ctx.fillStyle = '#fb7185';
    ctx.fillRect(cx - u * 0.18, cy - u * 2.16, u * 0.36, u * 0.24);

    // Eyes & Angry Eyebrows (glowing red eyes on Boss!)
    ctx.fillStyle = en.isBoss ? '#ef4444' : '#0f172a';
    ctx.fillRect(cx - u * 0.56, cy - u * 2.55, u * 0.28, u * 0.3);
    ctx.fillRect(cx + u * 0.28, cy - u * 2.55, u * 0.28, u * 0.3);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(cx - u * 0.62, cy - u * 2.72, u * 0.46, u * 0.14);
    ctx.fillRect(cx + u * 0.16, cy - u * 2.72, u * 0.46, u * 0.14);

    // 6. 3D Steel Soldier Helmet OR Chunky 3D Golden Boss Crown!
    if (en.isBoss) {
      drawVoxelBox(cx - u * 1.0, cy - u * 3.62, u * 2.0, u * 0.68, dx * 0.95, dy * 0.95, '#eab308', '#fef08a', '#a16207', '#713f12');
      drawVoxelBox(cx - u * 1.0, cy - u * 4.08, u * 0.46, u * 0.48, dx * 0.5, dy * 0.5, '#facc15', '#fef9c3', '#a16207', '#713f12');
      drawVoxelBox(cx - u * 0.24, cy - u * 4.24, u * 0.48, u * 0.64, dx * 0.5, dy * 0.5, '#facc15', '#fef9c3', '#a16207', '#713f12');
      drawVoxelBox(cx + u * 0.54, cy - u * 4.08, u * 0.46, u * 0.48, dx * 0.5, dy * 0.5, '#facc15', '#fef9c3', '#a16207', '#713f12');
      // Glowing ruby gem in center of crown
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(cx - u * 0.18, cy - u * 3.42, u * 0.36, u * 0.32);
    } else {
      drawVoxelBox(cx - u * 1.08, cy - u * 3.36, u * 2.16, u * 0.56, dx * 0.95, dy * 0.95, '#475569', '#94a3b8', '#1e293b', '#0f172a');
      drawVoxelBox(cx - u * 0.72, cy - u * 3.62, u * 1.44, u * 0.32, dx * 0.7, dy * 0.7, '#64748b', '#cbd5e1', '#334155', null);
    }

    // 7. Overhead HP Bar (always visible on Boss or damaged rats)
    if (en.isBoss || en.hp < en.maxHp) {
      var barW = Math.max(24, u * (en.isBoss ? 2.5 : 2.1));
      var barH = Math.max(5, u * (en.isBoss ? 0.3 : 0.26));
      var bx = cx - barW * 0.5;
      var by = cy - u * (en.isBoss ? 4.9 : 4.15);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
      ctx.fillRect(bx - 1.5, by - 1.5, barW + 3, barH + 3);
      var pct = Math.max(0, Math.min(1, en.hp / en.maxHp));
      ctx.fillStyle = en.isBoss ? '#f43f5e' : '#ef4444';
      ctx.fillRect(bx, by, barW * pct, barH);
    }

    ctx.restore();
  }

  function drawFishbone(b) {
    var pt = project(b.x, b.z, 0.95);
    var u = Math.max(2.2, 10.5 * pt.s);
    ctx.save();
    ctx.translate(pt.x, pt.y);
    ctx.rotate(Math.sin(b.rot) * 0.35);

    // 3D depth shadow extrusion under the voxel fishbone
    ctx.fillStyle = b.golden ? '#b45309' : '#64748b';
    ctx.fillRect(-u * 0.12 + u * 0.14, -u * 0.55 + u * 0.16, u * 0.28, u * 1.45);
    ctx.fillRect(-u * 0.55 + u * 0.14, -u * 0.25 + u * 0.16, u * 1.1, u * 0.22);
    ctx.fillRect(-u * 0.48 + u * 0.14, u * 0.18 + u * 0.16, u * 0.96, u * 0.22);

    ctx.fillStyle = b.golden ? '#fde047' : '#ffffff';
    ctx.strokeStyle = b.golden ? '#92400e' : '#334155';
    ctx.lineWidth = Math.max(0.8, u * 0.12);

    // Crisp 3D voxel fishbone head + spine + ribs + forked tail
    ctx.beginPath();
    ctx.ellipse(0, -u * 0.95, u * 0.55, u * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillRect(-u * 0.14, -u * 0.55, u * 0.28, u * 1.45);
    ctx.fillRect(-u * 0.55, -u * 0.25, u * 1.1, u * 0.22);
    ctx.fillRect(-u * 0.48, u * 0.18, u * 0.96, u * 0.22);

    ctx.beginPath();
    ctx.moveTo(0, u * 0.85);
    ctx.lineTo(-u * 0.52, u * 1.42);
    ctx.lineTo(u * 0.52, u * 1.42);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }

  function drawCanPickup(pk) {
    var bobY = 0.58 + Math.sin(pk.phase) * 0.24;
    var pt = project(pk.x, pk.z, bobY);
    var r = Math.max(5, 16 * pt.s);
    ctx.save();
    // Glowing golden aura
    var g = ctx.createRadialGradient(pt.x, pt.y, r * 0.2, pt.x, pt.y, r * 1.75);
    g.addColorStop(0, 'rgba(253, 224, 71, 0.72)');
    g.addColorStop(1, 'rgba(253, 224, 71, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, r * 1.75, 0, Math.PI * 2);
    ctx.fill();

    // 3D Extruded Voxel Fish Can!
    drawVoxelBox(
      pt.x - r * 0.75, pt.y - r * 0.55, r * 1.5, r * 1.1,
      r * 0.42, -r * 0.34,
      '#f97316', '#e5e7eb', '#c2410c', '#1a1410'
    );
    ctx.fillStyle = '#fffbeb';
    ctx.fillRect(pt.x - r * 0.7, pt.y - r * 0.15, r * 1.4, r * 0.42);
    ctx.restore();
  }

  function render() {
    ctx.save();
    if (shakeTimer > 0) {
      var mag = shakeTimer * 18;
      ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
    }

    drawBackdrop();
    drawStreetAndStalls();

    // Build painter-sorted list of all 3D street entities (descending z: far -> near!)
    var drawList = [];

    for (var gi = 0; gi < gates.length; gi++) {
      drawList.push({ z: gates[gi].z, type: 'gate', obj: gates[gi] });
    }
    for (var pi = 0; pi < pickups.length; pi++) {
      drawList.push({ z: pickups[pi].z, type: 'pickup', obj: pickups[pi] });
    }
    for (var ei = 0; ei < enemies.length; ei++) {
      drawList.push({ z: enemies[ei].z, type: 'enemy', obj: enemies[ei] });
    }
    for (var bi = 0; bi < bullets.length; bi++) {
      drawList.push({ z: bullets[bi].z, type: 'bullet', obj: bullets[bi] });
    }

    // Add every visible Nai Wong Bao voxel cat in the squad!
    var squadPts = getSquadOffsets(squadCount);
    for (var si = 0; si < squadPts.length; si++) {
      var sp = squadPts[si];
      var cx = Math.max(-ROAD_HALF + 0.06, Math.min(ROAD_HALF - 0.06, playerX + sp.dx));
      drawList.push({
        z: PLAYER_Z + sp.dz,
        type: 'cat',
        wx: cx,
        scaleMul: sp.lead ? 1.12 : 0.72,
        phase: clock * 13 + si * 0.9,
        lead: sp.lead,
      });
    }

    drawList.sort(function (a, b) { return b.z - a.z; });

    for (var d = 0; d < drawList.length; d++) {
      var item = drawList[d];
      if (item.type === 'gate') {
        drawVoxelGateHalf(item.obj.left, -1, item.obj.z);
        drawVoxelGateHalf(item.obj.right, 1, item.obj.z);
      } else if (item.type === 'pickup') {
        drawCanPickup(item.obj);
      } else if (item.type === 'enemy') {
        drawVoxelRat(item.obj);
      } else if (item.type === 'bullet') {
        drawFishbone(item.obj);
      } else if (item.type === 'cat') {
        drawVoxelCat(item.wx, item.z, item.scaleMul, item.phase, item.lead);
      }
    }

    // Floating squad count badge right above lead Nai Wong Bao when squad > 1
    if (state === 'playing' && squadCount > 1) {
      var badgePt = project(playerX, PLAYER_Z, 3.1);
      ctx.save();
      ctx.fillStyle = 'rgba(26, 20, 16, 0.82)';
      ctx.strokeStyle = '#ffd400';
      ctx.lineWidth = 2;
      var txt = '🐱 ×' + squadCount;
      ctx.font = '900 13px "Noto Sans TC", sans-serif';
      var tw = ctx.measureText(txt).width + 16;
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(badgePt.x - tw * 0.5, badgePt.y - 12, tw, 24, 12) : ctx.rect(badgePt.x - tw * 0.5, badgePt.y - 12, tw, 24);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fff9ec';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(txt, badgePt.x, badgePt.y + 1);
      ctx.restore();
    }

    // Screen-space voxel particles
    for (var k = 0; k < particles.length; k++) {
      var p = particles[k];
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, p.life * 1.4));
      ctx.fillStyle = p.color;
      ctx.strokeStyle = '#1a1410';
      ctx.lineWidth = 1;
      ctx.fillRect(p.x - p.size * 0.5, p.y - p.size * 0.5, p.size, p.size);
      ctx.strokeRect(p.x - p.size * 0.5, p.y - p.size * 0.5, p.size, p.size);
      ctx.restore();
    }

    // Floating score & gate popups
    for (var f = 0; f < floaters.length; f++) {
      var fl = floaters[f];
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, fl.life * 1.25));
      ctx.font = (fl.big ? '900 17px ' : '900 13px ') + '"Noto Sans TC", sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#1a1410';
      ctx.strokeText(fl.text, fl.x, fl.y);
      ctx.fillStyle = fl.color;
      ctx.fillText(fl.text, fl.x, fl.y);
      ctx.restore();
    }

    // Red hurt vignette flash
    if (hurtFlash > 0.02) {
      ctx.fillStyle = 'rgba(239, 68, 68, ' + (hurtFlash * 0.42) + ')';
      ctx.fillRect(0, 0, W, H);
    }

    ctx.restore();
  }

  /* ------------------------------------------------------------------------
     Crash-Proof Animation Loop
     ------------------------------------------------------------------------ */
  var lastTime = performance.now();
  function loop(now) {
    requestAnimationFrame(loop);
    var rawDt = (now - lastTime) / 1000;
    lastTime = now;
    if (!isFinite(rawDt) || rawDt <= 0) rawDt = 0.016;
    var dt = Math.min(0.035, rawDt);
    clock += dt;
    try { stepGame(dt); } catch (_) {}
    try { render(); } catch (_) {}
  }

  /* ------------------------------------------------------------------------
     Smooth One-Finger Drag Steering (Facebook & iOS Safari Swipe-Back Safe!)
     ------------------------------------------------------------------------ */
  var dragging = false;
  var dragStartClientX = 0;
  var dragStartTargetX = 0;

  function xNormFromClient(clientX) {
    var rect = canvas.getBoundingClientRect();
    var localX = ((clientX - rect.left) / Math.max(1, rect.width)) * W;
    var leftEdge = project(-ROAD_HALF, PLAYER_Z, 0).x;
    var rightEdge = project(ROAD_HALF, PLAYER_Z, 0).x;
    var norm = ((localX - leftEdge) / Math.max(20, rightEdge - leftEdge)) * 2 - 1;
    return Math.max(-ROAD_HALF + 0.14, Math.min(ROAD_HALF - 0.14, norm * ROAD_HALF));
  }

  canvas.addEventListener('pointerdown', function (e) {
    if (state !== 'playing') return;
    ensureAudio();
    dragging = true;
    dragStartClientX = e.clientX;
    dragStartTargetX = targetX;
    // Also respond softly to tap position on left/right side
    var tapX = xNormFromClient(e.clientX);
    if (Math.abs(tapX - targetX) > 0.25) {
      targetX = targetX + (tapX - targetX) * 0.45;
      dragStartTargetX = targetX;
    }
    try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
  });

  canvas.addEventListener('pointermove', function (e) {
    if (!dragging || state !== 'playing') return;
    var rect = canvas.getBoundingClientRect();
    var dxWorld = ((e.clientX - dragStartClientX) / Math.max(1, rect.width)) * 2.35;
    targetX = Math.max(-ROAD_HALF + 0.14, Math.min(ROAD_HALF - 0.14, dragStartTargetX + dxWorld));
  });

  canvas.addEventListener('pointerup', function () { dragging = false; });
  canvas.addEventListener('pointercancel', function () { dragging = false; });

  // Lock native horizontal touchmove inside viewportFrame so Facebook iOS browser won't swipe back!
  viewportFrame.addEventListener('touchmove', function (e) {
    if (state === 'playing' && e.cancelable) e.preventDefault();
  }, { passive: false });

  window.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keys.left = true;
    if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keys.right = true;
  });
  window.addEventListener('keyup', function (e) {
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keys.left = false;
    if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keys.right = false;
  });

  startBtn.addEventListener('click', startGame);
  retryBtn.addEventListener('click', startGame);
  restartBtn.addEventListener('click', startGame);

  soundBtn.addEventListener('click', function () {
    soundEnabled = !soundEnabled;
    soundBtn.textContent = soundEnabled ? '🔊' : '🔇';
    if (soundEnabled) sfxGateGood();
  });

  /* ------------------------------------------------------------------------
     Top-3 Global High Score Leaderboard ('market-rush')
     ------------------------------------------------------------------------ */
  var lbModal = document.getElementById('leaderboardModal');
  var lbModalBody = document.getElementById('lbModalBody');
  var lbSubmitBox = document.getElementById('lbSubmitBox');
  var lbSubmitForm = document.getElementById('lbSubmitForm');
  var lbNameInput = document.getElementById('lbNameInput');
  var lbSubmitBtn = document.getElementById('lbSubmitBtn');
  var lbSubmitMsg = document.getElementById('lbSubmitMsg');
  var champText = document.getElementById('champText');
  var champBar = document.getElementById('champBar');
  var pendingLbScore = 0;
  var pendingLbNote = '';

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
    var res = await window.ChuiCatLeaderboard.fetchTop3('market-rush');
    updateChampionBar(res.top3);
  }

  async function openLeaderboardModal() {
    lbModal.classList.add('is-open');
    lbModal.setAttribute('aria-hidden', 'false');
    lbModalBody.innerHTML = '<p class="lb-empty">載入排行榜中...</p>';
    if (!window.ChuiCatLeaderboard) return;
    var res = await window.ChuiCatLeaderboard.fetchTop3('market-rush');
    updateChampionBar(res.top3);
    lbModalBody.innerHTML = window.ChuiCatLeaderboard.renderTop3Html(res.top3);
  }

  function closeLeaderboardModal() {
    lbModal.classList.remove('is-open');
    lbModal.setAttribute('aria-hidden', 'true');
  }

  async function prepareGameOverLeaderboard(finalScore, note) {
    pendingLbScore = finalScore;
    pendingLbNote = note;
    lbSubmitBox.hidden = true;
    lbSubmitMsg.textContent = '';
    lbSubmitBtn.disabled = false;
    overTop3Wrap.innerHTML = '';

    if (!window.ChuiCatLeaderboard) return;
    var res = await window.ChuiCatLeaderboard.fetchTop3('market-rush');
    updateChampionBar(res.top3);
    overTop3Wrap.innerHTML = window.ChuiCatLeaderboard.renderTop3Html(res.top3);
    if (finalScore > 0 && window.ChuiCatLeaderboard.qualifiesForTop3(finalScore, res.top3)) {
      lbNameInput.value = window.ChuiCatLeaderboard.getSavedName();
      lbSubmitBox.hidden = false;
    }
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
    if (!name || pendingLbScore <= 0) return;
    lbSubmitBtn.disabled = true;
    lbSubmitMsg.textContent = '提交中...';
    var res = await window.ChuiCatLeaderboard.submitScore('market-rush', name, pendingLbScore, pendingLbNote);
    if (res.ok) {
      updateChampionBar(res.top3);
      overTop3Wrap.innerHTML = window.ChuiCatLeaderboard.renderTop3Html(res.top3);
      if (res.madeTop3) {
        lbSubmitMsg.textContent = '🎉 成功登上第 ' + res.rank + ' 名！';
        setTimeout(function () { lbSubmitBox.hidden = true; }, 1400);
      } else {
        lbSubmitMsg.textContent = '分數已比其他人超越，下次再衝過！';
        lbSubmitBtn.disabled = false;
      }
    } else {
      lbSubmitMsg.textContent = '提交未成功，請稍後再試。';
      lbSubmitBtn.disabled = false;
    }
  });

  document.addEventListener('gesturestart', function (e) { e.preventDefault(); });

  initChampionBar();
  window.addEventListener('resize', resizeCanvas);
  window.addEventListener('orientationchange', function () { setTimeout(resizeCanvas, 120); });
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden) {
      lastTime = performance.now();
      resizeCanvas();
    }
  });

  resizeCanvas();
  setupTitleDemo();
  requestAnimationFrame(loop);
})();
