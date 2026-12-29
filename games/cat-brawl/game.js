/* ==========================================================================
   《貓強統一戰 CAT BRAWL》— 4 貓前後雙線 16-Bit 格鬥大亂鬥引擎
   - 100% 原創 ChuiCat 格鬥系統：前後雙線切換、聚氣爆氣、3段連擊擊飛、氣功技、超必殺特寫
   - 支援「2對2 組隊戰」與「4貓大亂鬥」
   - 完整 iPhone 雙手觸控防放大鏡／防縮放 + 電腦鍵盤操作 + Web Audio 16-bit 音效
   ========================================================================== */
(function () {
  'use strict';

  var CFG = window.CAT_BRAWL_CONFIG;
  if (!CFG) return;

  var ARENA = CFG.arena;
  var W = ARENA.width;
  var H = ARENA.height;

  /* ------------------------------------------------------------------------
     DOM Elements
     ------------------------------------------------------------------------ */
  var canvas = document.getElementById('brawlCanvas');
  var ctx = canvas.getContext('2d');

  var hudSlotEls = [
    document.getElementById('hudSlot0'),
    document.getElementById('hudSlot1'),
    document.getElementById('hudSlot2'),
    document.getElementById('hudSlot3')
  ];
  var modeBadgeEl = document.getElementById('modeBadge');
  var laneBadgeEl = document.getElementById('laneBadge');
  var btnMenu = document.getElementById('btnMenu');
  var btnSound = document.getElementById('btnSound');

  var superCutinEl = document.getElementById('superCutin');
  var superPortraitEl = document.getElementById('superPortrait');
  var superWhoEl = document.getElementById('superWho');
  var superMoveEl = document.getElementById('superMove');
  var centerBannerEl = document.getElementById('centerBanner');

  var arcadePadEl = document.getElementById('arcadePad');
  var btnLeft = document.getElementById('btnLeft');
  var btnRight = document.getElementById('btnRight');
  var btnJump = document.getElementById('btnJump');
  var btnLane = document.getElementById('btnLane');
  var btnAtk = document.getElementById('btnAtk');
  var btnCharge = document.getElementById('btnCharge');
  var btnSpecial = document.getElementById('btnSpecial');
  var btnSuper = document.getElementById('btnSuper');
  var lblSpecial = document.getElementById('lblSpecial');
  var lblSuper = document.getElementById('lblSuper');

  var selectOverlayEl = document.getElementById('selectOverlay');
  var tabMode2v2 = document.getElementById('tabMode2v2');
  var tabModeFfa = document.getElementById('tabModeFfa');
  var rosterGridEl = document.getElementById('rosterGrid');
  var fighterBioEl = document.getElementById('fighterBio');
  var btnStartFight = document.getElementById('btnStartFight');

  var resultOverlayEl = document.getElementById('resultOverlay');
  var resKickerEl = document.getElementById('resKicker');
  var resTitleEl = document.getElementById('resTitle');
  var resSubEl = document.getElementById('resSub');
  var resStatsEl = document.getElementById('resStats');
  var btnResMenu = document.getElementById('btnResMenu');
  var btnRematch = document.getElementById('btnRematch');

  /* ------------------------------------------------------------------------
     Preload Real ChuiCat Fighter Head Cutouts
     ------------------------------------------------------------------------ */
  var headSprites = {};
  CFG.fighters.forEach(function (f) {
    if (f.headImg) {
      var im = new Image();
      im.src = f.headImg;
      headSprites[f.id] = im;
    }
  });

  /* ------------------------------------------------------------------------
     16-Bit Retro Genesis/FM-Style Web Audio Synthesizer
     ------------------------------------------------------------------------ */
  var audioCtx = null;
  var muted = false;

  function unlockAudio() {
    if (muted) return;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!audioCtx) audioCtx = new AC();
    if (audioCtx.state === 'suspended') {
      try { audioCtx.resume(); } catch (_) {}
    }
  }

  function tone(freq, dur, type, vol, delay, endFreq) {
    if (muted || !audioCtx) return;
    var t0 = audioCtx.currentTime + (delay || 0);
    var osc = audioCtx.createOscillator();
    var gain = audioCtx.createGain();
    osc.type = type || 'square';
    osc.frequency.setValueAtTime(freq, t0);
    if (endFreq) osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), t0 + dur);
    gain.gain.setValueAtTime(vol || 0.08, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.01);
  }

  function noise(dur, vol, delay, f0, f1) {
    if (muted || !audioCtx) return;
    var t0 = audioCtx.currentTime + (delay || 0);
    var len = Math.max(1, Math.floor(audioCtx.sampleRate * dur));
    var buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
    var d = buf.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    var src = audioCtx.createBufferSource();
    src.buffer = buf;
    var flt = audioCtx.createBiquadFilter();
    flt.type = 'lowpass';
    flt.frequency.setValueAtTime(f0 || 1400, t0);
    flt.frequency.exponentialRampToValueAtTime(Math.max(70, f1 || 120), t0 + dur);
    var gain = audioCtx.createGain();
    gain.gain.setValueAtTime(vol || 0.16, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(flt);
    flt.connect(gain);
    gain.connect(audioCtx.destination);
    src.start(t0);
  }

  var sfx = {
    click: function () { tone(760, 0.05, 'square', 0.05, 0, 960); },
    jump: function () { tone(280, 0.12, 'triangle', 0.07, 0, 620); },
    lane: function () { tone(520, 0.09, 'sine', 0.07, 0, 880); },
    swing: function () { noise(0.07, 0.09, 0, 1800, 400); },
    hit: function (heavy) {
      noise(heavy ? 0.14 : 0.08, heavy ? 0.2 : 0.13, 0, 1600, 160);
      tone(heavy ? 180 : 250, heavy ? 0.16 : 0.09, 'sawtooth', heavy ? 0.12 : 0.08, 0, 52);
    },
    guard: function () { tone(920, 0.08, 'square', 0.07, 0, 520); },
    chargeTick: function () { tone(360 + Math.random() * 140, 0.06, 'triangle', 0.04, 0, 620); },
    special: function () {
      tone(420, 0.18, 'sawtooth', 0.09, 0, 980);
      noise(0.16, 0.12, 0.04, 2200, 360);
    },
    superCutin: function () {
      tone(523, 0.09, 'square', 0.09, 0);
      tone(784, 0.09, 'square', 0.09, 0.08);
      tone(1046, 0.28, 'sawtooth', 0.11, 0.16, 1320);
      noise(0.32, 0.16, 0.12, 2400, 220);
    },
    beam: function () {
      noise(0.42, 0.22, 0, 2000, 180);
      tone(240, 0.42, 'sawtooth', 0.12, 0, 90);
    },
    ko: function () {
      noise(0.45, 0.24, 0, 1300, 80);
      tone(160, 0.42, 'sawtooth', 0.14, 0, 38);
      tone(110, 0.45, 'square', 0.1, 0.14, 32);
    },
    win: function () {
      [523, 659, 784, 1046].forEach(function (f, i) {
        tone(f, i === 3 ? 0.36 : 0.11, 'square', 0.08, i * 0.11);
      });
    }
  };

  /* ------------------------------------------------------------------------
     Floating Hong Kong Midnight Dimension Stage Props (Homage to 16-bit Void!)
     ------------------------------------------------------------------------ */
  var arenaWrapEl = document.getElementById('arenaWrap');
  var stars = [];
  function rebuildStars() {
    stars = [];
    for (var st = 0; st < 88; st++) {
      stars.push({
        x: (st * 97) % W,
        y: (st * 71) % Math.max(260, H - 180),
        r: 1.0 + (st % 3) * 0.75,
        twinkle: st * 0.7
      });
    }
  }

  var debris = [
    { x: 118, yFrac: 0.28, w: 84, h: 72, rot: -0.22, drift: 0.4, kind: 'monolith', label: '貓界' },
    { x: 502, yFrac: 0.30, w: 78, h: 66, rot: 0.28, drift: 1.5, kind: 'monolith', label: '旺角' },
    { x: 310, yFrac: 0.16, w: 104, h: 34, rot: -0.07, drift: 2.4, kind: 'neon', label: '隨貓隨影', color: '#fde047' },
    { x: 76,  yFrac: 0.54, w: 52, h: 66, rot: 0.18, drift: 3.1, kind: 'pillar', label: '' },
    { x: 546, yFrac: 0.56, w: 56, h: 74, rot: -0.24, drift: 0.9, kind: 'pillar', label: '' },
    { x: 392, yFrac: 0.44, w: 94, h: 30, rot: 0.09, drift: 4.2, kind: 'neon', label: '維港夜戰', color: '#38bdf8' }
  ];

  function resizeArena() {
    if (!arenaWrapEl) return;
    var rect = arenaWrapEl.getBoundingClientRect();
    if (rect.width < 40 || rect.height < 40) return;
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    var oldGround0 = ARENA.laneGroundY[0];
    var oldGround1 = ARENA.laneGroundY[1];

    W = ARENA.width;
    H = Math.max(460, Math.round(W * (rect.height / rect.width)));
    ARENA.height = H;
    ARENA.laneGroundY[0] = H - 185;
    ARENA.laneGroundY[1] = H - 58;

    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Keep grounded fighters snapped cleanly to updated lane height on resize
    fighters.forEach(function (f) {
      var prevG = f.lane === 0 ? oldGround0 : oldGround1;
      var nextG = ARENA.laneGroundY[f.lane];
      f.y = nextG - Math.max(0, prevG - f.y);
    });
    rebuildStars();
  }
  window.addEventListener('resize', resizeArena);

  /* ------------------------------------------------------------------------
     Match State
     ------------------------------------------------------------------------ */
  var gameMode = 'select'; // 'select' | 'intro' | 'fight' | 'finish'
  var battleRule = '2v2';  // '2v2' | 'ffa'
  var selectedFighterId = 'naihuangbao';

  var fighters = [];
  var projectiles = [];
  var beams = [];
  var effects = [];
  var animTime = 0;
  var hitStop = 0;
  var screenShake = 0;
  var superFreeze = 0;
  var superDarken = 0;
  var introTimer = 0;
  var matchTime = 0;
  var p1Hits = 0;
  var p1Supers = 0;
  var p1KOs = 0;

  var p1Input = {
    left: false,
    right: false,
    charge: false
  };

  /* ------------------------------------------------------------------------
     Fighter Factory
     ------------------------------------------------------------------------ */
  function createFighter(tpl, slotIdx, isHuman, teamId, startX, startLane, facing) {
    return {
      slotIdx: slotIdx,
      id: tpl.id,
      tpl: tpl,
      isHuman: isHuman,
      team: teamId, // 'A' | 'B' | 'C' | 'D'
      x: startX,
      y: ARENA.laneGroundY[startLane],
      vx: 0,
      vy: 0,
      lane: startLane, // 0 = back, 1 = front
      laneAnim: startLane,
      facing: facing,  // 1 = right, -1 = left
      hp: tpl.maxHp,
      maxHp: tpl.maxHp,
      ki: 35,
      maxKi: tpl.maxKi,
      state: 'idle', // idle | walk | jump | attack | special | super | charge | hitstun | launched | ko
      stateTimer: 0,
      attackHitDone: false,
      comboStep: 0,
      comboWindow: 0,
      laneCooldown: 0,
      invuln: 0,
      hitFlash: 0,
      tumbleAngle: 0,
      chargeSfxTimer: 0,
      aiTimer: 0.25 + Math.random() * 0.35,
      aiAction: 'chase',
      aiTargetIdx: -1
    };
  }

  function isHostile(a, b) {
    if (!a || !b || a === b) return false;
    if (a.state === 'ko' || b.state === 'ko') return false;
    return a.team !== b.team;
  }

  function buildHudSlots() {
    for (var i = 0; i < 4; i++) {
      var f = fighters[i];
      var el = hudSlotEls[i];
      if (!f || !el) continue;
      el.className = 'hud-slot' + (f.isHuman ? ' is-1p' : '') + (f.team === 'B' ? ' is-team-b' : '');
      var tag = f.isHuman ? '1P' : (battleRule === '2v2' ? (f.team === 'A' ? '友CP' : '敵CP') : 'CP');
      el.innerHTML =
        '<div class="bar-line"><div class="bar-outer"><div class="bar-inner" data-hp></div></div><span class="bar-kanji">体</span></div>' +
        '<div class="bar-line"><div class="bar-outer is-ki" data-ki-box><div class="bar-inner" data-ki></div></div><span class="bar-kanji">氣</span></div>' +
        '<div class="slot-name-row"><span class="slot-tag">' + tag + '</span><span class="slot-name">' + f.tpl.name + '</span></div>';
    }
  }

  function syncHud() {
    for (var i = 0; i < fighters.length; i++) {
      var f = fighters[i];
      var el = hudSlotEls[i];
      if (!el) continue;
      el.classList.toggle('is-ko', f.state === 'ko');
      var hpEl = el.querySelector('[data-hp]');
      var kiEl = el.querySelector('[data-ki]');
      var kiBox = el.querySelector('[data-ki-box]');
      if (hpEl) hpEl.style.width = Math.max(0, Math.round((f.hp / f.maxHp) * 100)) + '%';
      if (kiEl) kiEl.style.width = Math.max(0, Math.round((f.ki / f.maxKi) * 100)) + '%';
      if (kiBox) kiBox.classList.toggle('is-ready', f.ki >= f.tpl.superCost);
    }

    var p1 = fighters[0];
    if (p1) {
      laneBadgeEl.textContent = p1.lane === 1 ? '📍 前線戰區' : '📍 後線戰區';
      lblSpecial.textContent = '氣 ' + p1.tpl.specialCost;
      lblSuper.textContent = '氣 ' + p1.tpl.superCost;
      btnSpecial.classList.toggle('is-ready', p1.ki >= p1.tpl.specialCost && p1.state !== 'ko');
      btnSuper.classList.toggle('is-ready', p1.ki >= p1.tpl.superCost && p1.state !== 'ko');
    }
  }

  /* ------------------------------------------------------------------------
     Match Setup & Character Select
     ------------------------------------------------------------------------ */
  function startMatch() {
    resizeArena();
    var chosen = CFG.fighters.find(function (f) { return f.id === selectedFighterId; }) || CFG.fighters[0];
    var others = CFG.fighters.filter(function (f) { return f.id !== chosen.id; });
    var order = [chosen, others[0], others[1], others[2]];

    var teams = battleRule === '2v2' ? ['A', 'A', 'B', 'B'] : ['A', 'B', 'C', 'D'];
    var startXs = [105, 195, 425, 515];
    var startLanes = [1, 0, 1, 0];
    var facings = [1, 1, -1, -1];

    fighters = order.map(function (tpl, idx) {
      return createFighter(tpl, idx, idx === 0, teams[idx], startXs[idx], startLanes[idx], facings[idx]);
    });

    projectiles = [];
    beams = [];
    effects = [];
    hitStop = 0;
    screenShake = 0;
    superFreeze = 0;
    superDarken = 0;
    matchTime = 0;
    p1Hits = 0;
    p1Supers = 0;
    p1KOs = 0;
    p1Input.left = false;
    p1Input.right = false;
    p1Input.charge = false;

    modeBadgeEl.textContent = battleRule === '2v2' ? '🤝 2對2 組隊戰' : '💥 4貓大亂鬥';
    buildHudSlots();
    syncHud();

    selectOverlayEl.hidden = true;
    resultOverlayEl.hidden = true;
    superCutinEl.hidden = true;

    gameMode = 'intro';
    introTimer = 1.15;
    centerBannerEl.textContent = 'READY…';
    centerBannerEl.hidden = false;
    sfx.click();
  }

  /* ------------------------------------------------------------------------
     Combat Actions (Combo Attack, Lane Hop, Jump, Charge, Special, Super!)
     ------------------------------------------------------------------------ */
  function canAct(f) {
    return f.state === 'idle' || f.state === 'walk' || f.state === 'jump' || f.state === 'charge';
  }

  function triggerJump(f) {
    if (!canAct(f)) return;
    var gY = ARENA.laneGroundY[f.lane];
    if (f.y < gY - 2) return;
    f.vy = f.tpl.jumpVel;
    f.state = 'jump';
    sfx.jump();
    spawnDust(f.x, gY, f.lane, 5);
  }

  function triggerLaneSwitch(f) {
    if (!canAct(f) || f.laneCooldown > 0) return;
    var oldLane = f.lane;
    f.lane = f.lane === 1 ? 0 : 1;
    f.laneCooldown = 0.28;
    f.invuln = Math.max(f.invuln, 0.22);
    // Crisp arc hop onto new lane
    if (f.y >= ARENA.laneGroundY[oldLane] - 4) {
      f.vy = -260;
    }
    sfx.lane();
    spawnDust(f.x, ARENA.laneGroundY[oldLane], oldLane, 6);
  }

  function triggerAttack(f) {
    if (!canAct(f)) return;
    f.state = 'attack';
    f.comboStep = (f.comboWindow > 0) ? ((f.comboStep + 1) % 3) : 0;
    f.stateTimer = f.comboStep === 2 ? 0.34 : 0.22;
    f.comboWindow = 0.58;
    f.attackHitDone = false;
    f.vx = f.facing * (f.comboStep === 2 ? 190 : 95);
    sfx.swing();
  }

  function triggerSpecial(f) {
    if (!canAct(f)) return;
    if (f.ki < f.tpl.specialCost) {
      if (f.isHuman) sfx.click();
      return;
    }
    f.ki -= f.tpl.specialCost;
    f.state = 'special';
    f.stateTimer = 0.38;
    f.attackHitDone = false;
    f.vx = 0;
    sfx.special();

    var t = f.tpl;
    if (t.specialType === 'projectile') {
      projectiles.push({
        owner: f,
        x: f.x + f.facing * 42,
        y: f.y - 44,
        vx: f.facing * 520,
        lane: f.lane,
        radius: 22,
        dmg: t.specialDmg,
        color: t.specialColor,
        life: 1.5,
        knockX: f.facing * 360,
        knockY: -280
      });
    } else if (t.specialType === 'shockwave') {
      // Twin-sided ground shockwave blasts enemies on same lane!
      spawnShockwave(f.x, f.y - 16, f.lane, t.specialColor, 130);
      fighters.forEach(function (foe) {
        if (!isHostile(f, foe) || foe.lane !== f.lane) return;
        if (Math.abs(foe.x - f.x) < 135 && Math.abs(foe.y - f.y) < 90) {
          var dir = foe.x >= f.x ? 1 : -1;
          applyDamage(f, foe, t.specialDmg, dir * 420, -440, true);
        }
      });
      screenShake = Math.max(screenShake, 0.22);
    } else if (t.specialType === 'whip') {
      // Iconic long glowing green energy whip sweep!
      beams.push({
        owner: f,
        kind: 'whip',
        x: f.x + f.facing * 24,
        y: f.y - 42,
        dir: f.facing,
        len: 210,
        lane: f.lane,
        bothLanes: false,
        color: t.specialColor,
        dmg: t.specialDmg,
        life: 0.28,
        maxLife: 0.28,
        hitSet: {}
      });
    }
  }

  function triggerSuper(f) {
    if (!canAct(f) || superFreeze > 0) return;
    if (f.ki < f.tpl.superCost) {
      if (f.isHuman) sfx.click();
      return;
    }
    f.ki -= f.tpl.superCost;
    f.state = 'super';
    f.stateTimer = 0.72;
    f.invuln = 0.75;
    f.vx = 0;
    if (f.isHuman) p1Supers++;

    // Dramatic 16-bit Super Cut-In Freeze!
    superFreeze = 0.48;
    superDarken = 1.0;
    superPortraitEl.innerHTML = f.tpl.headImg
      ? '<img src="' + f.tpl.headImg + '" alt="' + f.tpl.name + '">'
      : '<span>' + f.tpl.icon + '</span>';
    superWhoEl.textContent = (f.isHuman ? '1P ' : 'CP ') + f.tpl.name + ' 超必殺！';
    superMoveEl.textContent = f.tpl.superName;
    superCutinEl.hidden = false;
    sfx.superCutin();

    var t = f.tpl;
    if (t.superType === 'mega_beam') {
      beams.push({
        owner: f,
        kind: 'mega_beam',
        x: f.x + f.facing * 36,
        y: f.y - 48,
        dir: f.facing,
        len: 660,
        lane: f.lane,
        bothLanes: false,
        color: t.superColor,
        dmg: t.superDmg,
        life: 0.56,
        maxLife: 0.56,
        hitSet: {}
      });
      sfx.beam();
      screenShake = 0.45;
    } else if (t.superType === 'meteor_rush') {
      f.vx = f.facing * 680;
      f.vy = -120;
      beams.push({
        owner: f,
        kind: 'rush_aura',
        x: f.x,
        y: f.y - 44,
        dir: f.facing,
        len: 95,
        lane: f.lane,
        bothLanes: false,
        color: t.superColor,
        dmg: t.superDmg,
        life: 0.52,
        maxLife: 0.52,
        hitSet: {}
      });
      sfx.beam();
      screenShake = 0.4;
    } else if (t.superType === 'dual_storm') {
      // Hits BOTH Front & Back lanes around the caster!
      beams.push({
        owner: f,
        kind: 'dual_storm',
        x: f.x,
        y: f.y - 44,
        dir: f.facing,
        len: 215,
        lane: f.lane,
        bothLanes: true,
        color: t.superColor,
        dmg: t.superDmg,
        life: 0.58,
        maxLife: 0.58,
        hitSet: {}
      });
      sfx.beam();
      screenShake = 0.45;
    }
  }

  function applyDamage(attacker, victim, dmg, knockX, knockY, heavy) {
    if (victim.state === 'ko' || victim.invuln > 0) return;

    var blocking = (victim.state === 'charge') &&
      ((attacker.x >= victim.x && victim.facing === 1) || (attacker.x < victim.x && victim.facing === -1));

    if (blocking) {
      var chip = Math.max(2, Math.round(dmg * 0.25));
      victim.hp = Math.max(1, victim.hp - chip);
      victim.vx = knockX * 0.35;
      victim.ki = Math.min(victim.maxKi, victim.ki + 6);
      sfx.guard();
      spawnHitSpark(victim.x, victim.y - 44, victim.lane, '#38bdf8', false);
      spawnTextPop(victim.x, victim.y - 84, victim.lane, '防禦 -' + chip, '#7dd3fc');
      return;
    }

    victim.hp = Math.max(0, victim.hp - dmg);
    victim.hitFlash = 0.16;
    attacker.ki = Math.min(attacker.maxKi, attacker.ki + (heavy ? 10 : 7));
    victim.ki = Math.min(victim.maxKi, victim.ki + 8);
    if (attacker.isHuman) p1Hits++;

    if (victim.hp <= 0) {
      victim.state = 'ko';
      victim.vx = knockX * 1.15;
      victim.vy = Math.min(-420, knockY);
      victim.tumbleAngle = 0;
      hitStop = 0.11;
      screenShake = 0.42;
      if (attacker.isHuman) p1KOs++;
      sfx.ko();
      spawnExplosion(victim.x, victim.y - 44, victim.lane);
      spawnTextPop(victim.x, victim.y - 96, victim.lane, 'K.O.!!', '#fde047');
      checkMatchEnd();
      return;
    }

    if (heavy) {
      victim.state = 'launched';
      victim.stateTimer = 0.68;
      victim.vx = knockX;
      victim.vy = knockY;
      victim.tumbleAngle = 0;
      hitStop = 0.065;
      screenShake = Math.max(screenShake, 0.22);
    } else {
      victim.state = 'hitstun';
      victim.stateTimer = 0.22;
      victim.vx = knockX * 0.5;
      hitStop = 0.032;
    }

    sfx.hit(heavy);
    spawnHitSpark(victim.x, victim.y - 44, victim.lane, heavy ? '#fde047' : '#fb7185', heavy);
    spawnTextPop(victim.x, victim.y - 84, victim.lane, '-' + dmg + (heavy ? '!' : ''), heavy ? '#fde047' : '#ffffff');
  }

  /* ------------------------------------------------------------------------
     Visual FX Spawners
     ------------------------------------------------------------------------ */
  function spawnDust(x, y, lane, count) {
    for (var i = 0; i < count; i++) {
      effects.push({
        kind: 'dust',
        x: x + (Math.random() - 0.5) * 32,
        y: y - 4,
        vx: (Math.random() - 0.5) * 110,
        vy: -25 - Math.random() * 55,
        r: 6 + Math.random() * 8,
        lane: lane,
        color: '#cbd5e1',
        life: 0.34,
        maxLife: 0.34
      });
    }
  }

  function spawnHitSpark(x, y, lane, color, heavy) {
    var cnt = heavy ? 12 : 6;
    for (var i = 0; i < cnt; i++) {
      var a = (Math.PI * 2 * i) / cnt + Math.random() * 0.4;
      var sp = (heavy ? 240 : 150) + Math.random() * 140;
      effects.push({
        kind: 'spark',
        x: x,
        y: y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        r: heavy ? 5 : 3.5,
        lane: lane,
        color: i % 2 === 0 ? '#ffffff' : color,
        life: 0.28,
        maxLife: 0.28
      });
    }
    effects.push({
      kind: 'ring',
      x: x,
      y: y,
      lane: lane,
      r: 12,
      maxR: heavy ? 74 : 44,
      color: color,
      life: 0.24,
      maxLife: 0.24
    });
  }

  function spawnShockwave(x, y, lane, color, maxR) {
    effects.push({
      kind: 'ring',
      x: x,
      y: y,
      lane: lane,
      r: 18,
      maxR: maxR,
      color: color,
      life: 0.36,
      maxLife: 0.36
    });
  }

  function spawnExplosion(x, y, lane) {
    spawnHitSpark(x, y, lane, '#f97316', true);
    effects.push({ kind: 'ring', x: x, y: y, lane: lane, r: 16, maxR: 120, color: '#fde047', life: 0.48, maxLife: 0.48 });
    effects.push({ kind: 'ring', x: x, y: y, lane: lane, r: 10, maxR: 92, color: '#f97316', life: 0.38, maxLife: 0.38 });
  }

  function spawnTextPop(x, y, lane, text, color) {
    effects.push({
      kind: 'text',
      x: x,
      y: y,
      vx: 0,
      vy: -65,
      lane: lane,
      text: text,
      color: color,
      life: 0.65,
      maxLife: 0.65
    });
  }

  /* ------------------------------------------------------------------------
     Smart 3x CP Arena AI (Lane Hop, Combo, Charge, Specials & Supers!)
     ------------------------------------------------------------------------ */
  function updateAi(f, dt) {
    if (f.state === 'ko' || f.state === 'hitstun' || f.state === 'launched') return;
    if (f.state === 'attack' || f.state === 'special' || f.state === 'super') return;

    f.aiTimer -= dt;

    // Pick or validate living hostile target
    var foes = fighters.filter(function (o) { return isHostile(f, o); });
    if (foes.length === 0) return;

    var target = fighters[f.aiTargetIdx];
    if (!target || !isHostile(f, target) || f.aiTimer <= 0) {
      f.aiTimer = 0.28 + Math.random() * 0.42;
      // Pick closest hostile (with slight randomness so 4-cat matches stay lively)
      foes.sort(function (a, b) {
        var da = Math.abs(a.x - f.x) + (a.lane === f.lane ? 0 : 90);
        var db = Math.abs(b.x - f.x) + (b.lane === f.lane ? 0 : 90);
        return da - db;
      });
      target = (foes.length > 1 && Math.random() < 0.25) ? foes[1] : foes[0];
      f.aiTargetIdx = target.slotIdx;

      // Decide action
      var dx = target.x - f.x;
      var absDx = Math.abs(dx);
      var sameLane = target.lane === f.lane;

      // Dodge oncoming enemy projectiles/beams by hopping lanes!
      var danger = projectiles.some(function (pr) {
        return isHostile(f, pr.owner) && pr.lane === f.lane && Math.abs(pr.x - f.x) < 160;
      });
      if (danger && f.laneCooldown <= 0 && Math.random() < 0.72) {
        triggerLaneSwitch(f);
        return;
      }

      if (!sameLane && Math.random() < 0.55) {
        triggerLaneSwitch(f);
        return;
      }

      if (sameLane && f.ki >= f.tpl.superCost && absDx < 360 && Math.random() < 0.42) {
        f.facing = dx >= 0 ? 1 : -1;
        triggerSuper(f);
        return;
      }

      if (sameLane && f.ki >= f.tpl.specialCost && absDx > 95 && absDx < 320 && Math.random() < 0.46) {
        f.facing = dx >= 0 ? 1 : -1;
        triggerSpecial(f);
        return;
      }

      if (sameLane && absDx < 82) {
        f.facing = dx >= 0 ? 1 : -1;
        f.aiAction = Math.random() < 0.78 ? 'melee' : 'charge';
      } else if (absDx > 240 && f.ki < 70 && Math.random() < 0.35) {
        f.aiAction = 'charge';
      } else {
        f.aiAction = 'chase';
      }
    }

    var tdx = target.x - f.x;
    f.facing = tdx >= 0 ? 1 : -1;

    if (f.aiAction === 'melee' && target.lane === f.lane && Math.abs(tdx) < 86) {
      triggerAttack(f);
      return;
    }
    if (f.aiAction === 'charge') {
      f.state = 'charge';
      f.vx = 0;
      f.ki = Math.min(f.maxKi, f.ki + dt * 28);
      return;
    }

    // Chase smoothly
    if (Math.abs(tdx) > 58) {
      f.vx = (tdx > 0 ? 1 : -1) * f.tpl.speed * 0.86;
      if (f.y >= ARENA.laneGroundY[f.lane] - 2) f.state = 'walk';
    } else {
      f.vx = 0;
      if (f.y >= ARENA.laneGroundY[f.lane] - 2) f.state = 'idle';
    }
  }

  /* ------------------------------------------------------------------------
     Physics & Simulation Step
     ------------------------------------------------------------------------ */
  function updateSimulation(dt) {
    animTime += dt;
    if (screenShake > 0) screenShake = Math.max(0, screenShake - dt);

    if (gameMode === 'intro') {
      introTimer -= dt;
      if (introTimer <= 0.45) centerBannerEl.textContent = 'FIGHT!!';
      if (introTimer <= 0) {
        centerBannerEl.hidden = true;
        gameMode = 'fight';
      }
      return;
    }

    if (gameMode !== 'fight') return;

    if (superFreeze > 0) {
      superFreeze -= dt;
      if (superFreeze <= 0) {
        superCutinEl.hidden = true;
      }
      return;
    }
    if (superDarken > 0) superDarken = Math.max(0, superDarken - dt * 1.8);

    if (hitStop > 0) {
      hitStop -= dt;
      return;
    }

    matchTime += dt;

    // Update each of the 4 fighters
    for (var i = 0; i < fighters.length; i++) {
      var f = fighters[i];
      if (f.laneCooldown > 0) f.laneCooldown = Math.max(0, f.laneCooldown - dt);
      if (f.invuln > 0) f.invuln = Math.max(0, f.invuln - dt);
      if (f.hitFlash > 0) f.hitFlash = Math.max(0, f.hitFlash - dt);
      if (f.comboWindow > 0) f.comboWindow = Math.max(0, f.comboWindow - dt);
      f.laneAnim += (f.lane - f.laneAnim) * Math.min(1, dt * 16);

      var gY = ARENA.laneGroundY[f.lane];

      // Natural slow Ki regen
      if (f.state !== 'ko') {
        f.ki = Math.min(f.maxKi, f.ki + dt * 4.5);
      }

      // Human 1P Input
      if (f.isHuman && canAct(f)) {
        if (p1Input.charge) {
          f.state = 'charge';
          f.vx = 0;
          f.ki = Math.min(f.maxKi, f.ki + dt * 36);
          f.chargeSfxTimer -= dt;
          if (f.chargeSfxTimer <= 0) {
            f.chargeSfxTimer = 0.14;
            sfx.chargeTick();
          }
        } else {
          var mv = (p1Input.right ? 1 : 0) - (p1Input.left ? 1 : 0);
          if (mv !== 0) {
            f.facing = mv;
            f.vx = mv * f.tpl.speed;
            if (f.y >= gY - 2) f.state = 'walk';
          } else {
            f.vx *= 0.72;
            if (f.y >= gY - 2) f.state = 'idle';
          }
        }
      } else if (!f.isHuman) {
        updateAi(f, dt);
      }

      // Timed states
      if (f.state === 'attack' || f.state === 'special' || f.state === 'super' || f.state === 'hitstun' || f.state === 'launched') {
        f.stateTimer -= dt;

        // Melee attack active hitbox check!
        if (f.state === 'attack' && !f.attackHitDone && f.stateTimer < (f.comboStep === 2 ? 0.22 : 0.14)) {
          f.attackHitDone = true;
          var heavy = (f.comboStep === 2);
          var reach = heavy ? 86 : 74;
          var dmg = f.tpl.atkPower + (heavy ? 7 : 0);
          fighters.forEach(function (foe) {
            if (!isHostile(f, foe) || foe.lane !== f.lane) return;
            var dx = (foe.x - f.x) * f.facing;
            if (dx > -18 && dx < reach && Math.abs(foe.y - f.y) < 76) {
              applyDamage(f, foe, dmg, f.facing * (heavy ? 420 : 180), heavy ? -410 : -80, heavy);
            }
          });
        }

        if (f.state === 'launched') {
          f.tumbleAngle += f.vx * 0.015 * dt * 10;
        }

        if (f.stateTimer <= 0) {
          if (f.state === 'launched' && f.y < gY - 4) {
            // Stay tumbling until hitting ground
          } else {
            f.state = (f.y < gY - 2) ? 'jump' : 'idle';
            f.tumbleAngle = 0;
          }
        }
      }

      // Gravity & Arena Wall Bounce (sends launched cats ricocheting across the dimension!)
      f.x += f.vx * dt;
      f.vy += ARENA.gravity * dt;
      f.y += f.vy * dt;

      if (f.x < ARENA.leftBound) {
        f.x = ARENA.leftBound;
        if (f.state === 'launched' || f.state === 'ko') {
          f.vx = Math.abs(f.vx) * 0.55;
          spawnDust(f.x, f.y - 30, f.lane, 4);
        }
      } else if (f.x > ARENA.rightBound) {
        f.x = ARENA.rightBound;
        if (f.state === 'launched' || f.state === 'ko') {
          f.vx = -Math.abs(f.vx) * 0.55;
          spawnDust(f.x, f.y - 30, f.lane, 4);
        }
      }

      if (f.y >= gY) {
        f.y = gY;
        if (f.vy > 220 && (f.state === 'launched' || f.state === 'ko')) {
          f.vy = -f.vy * 0.36;
          f.vx *= 0.6;
          spawnDust(f.x, gY, f.lane, 5);
        } else {
          f.vy = 0;
          if (f.state === 'jump') f.state = 'idle';
          if (f.state === 'launched' && f.stateTimer <= 0) {
            f.state = 'idle';
            f.tumbleAngle = 0;
            f.invuln = 0.45;
          }
          if (f.state === 'ko') f.vx *= 0.82;
        }
      }

      if (f.state === 'attack' || f.state === 'hitstun') {
        f.vx *= 0.85;
      }
    }

    // Update Projectiles
    for (var p = projectiles.length - 1; p >= 0; p--) {
      var pr = projectiles[p];
      pr.x += pr.vx * dt;
      pr.life -= dt;
      var hit = false;
      for (var fi = 0; fi < fighters.length; fi++) {
        var foe = fighters[fi];
        if (!isHostile(pr.owner, foe) || foe.lane !== pr.lane) continue;
        if (Math.abs(foe.x - pr.x) < pr.radius + 26 && Math.abs((foe.y - 44) - pr.y) < 52) {
          applyDamage(pr.owner, foe, pr.dmg, pr.knockX, pr.knockY, true);
          hit = true;
          break;
        }
      }
      if (hit || pr.life <= 0 || pr.x < -40 || pr.x > W + 40) {
        projectiles.splice(p, 1);
      }
    }

    // Update Beams, Whips & Super Waves
    for (var b = beams.length - 1; b >= 0; b--) {
      var bm = beams[b];
      bm.life -= dt;
      if (bm.kind === 'rush_aura') {
        bm.x = bm.owner.x;
        bm.y = bm.owner.y - 44;
      }
      for (var k = 0; k < fighters.length; k++) {
        var tgt = fighters[k];
        if (!isHostile(bm.owner, tgt) || bm.hitSet[tgt.slotIdx]) continue;
        if (!bm.bothLanes && tgt.lane !== bm.lane) continue;

        var inHit = false;
        if (bm.kind === 'dual_storm' || bm.kind === 'rush_aura') {
          inHit = Math.abs(tgt.x - bm.x) < bm.len && Math.abs((tgt.y - 44) - bm.y) < 110;
        } else {
          var dx = (tgt.x - bm.x) * bm.dir;
          inHit = dx >= -20 && dx <= bm.len && Math.abs((tgt.y - 44) - bm.y) < 62;
        }
        if (inHit) {
          bm.hitSet[tgt.slotIdx] = true;
          var pushDir = (bm.kind === 'dual_storm') ? (tgt.x >= bm.x ? 1 : -1) : bm.dir;
          applyDamage(bm.owner, tgt, bm.dmg, pushDir * 480, -450, true);
        }
      }
      if (bm.life <= 0) beams.splice(b, 1);
    }

    // Update Particle FX
    for (var e = effects.length - 1; e >= 0; e--) {
      var ef = effects[e];
      ef.life -= dt;
      if (ef.vx) ef.x += ef.vx * dt;
      if (ef.vy) ef.y += ef.vy * dt;
      if (ef.kind === 'ring') {
        ef.r = ef.maxR * (1 - ef.life / ef.maxLife);
      }
      if (ef.life <= 0) effects.splice(e, 1);
    }

    syncHud();
  }

  function checkMatchEnd() {
    if (gameMode !== 'fight') return;
    var alive = fighters.filter(function (f) { return f.state !== 'ko'; });
    var aliveTeams = {};
    alive.forEach(function (f) { aliveTeams[f.team] = true; });
    var teamKeys = Object.keys(aliveTeams);

    if (teamKeys.length <= 1) {
      gameMode = 'finish';
      var p1 = fighters[0];
      var p1Won = teamKeys.length === 1 && teamKeys[0] === p1.team;
      centerBannerEl.textContent = p1Won ? 'VICTORY!!' : 'K.O.!!';
      centerBannerEl.hidden = false;
      if (p1Won) sfx.win();

      setTimeout(function () {
        centerBannerEl.hidden = true;
        resKickerEl.textContent = battleRule === '2v2' ? '2對2 組隊戰結算' : '4貓大亂鬥結算';
        resTitleEl.textContent = p1Won ? ('🏆 ' + p1.tpl.name + ' 勝利！') : '💀 惜敗！再接再厲！';
        resSubEl.textContent = p1Won
          ? (battleRule === '2v2' ? (p1.tpl.name + ' 與隊友稱霸維港異次元！') : (p1.tpl.name + ' 成為貓界最強王者！'))
          : '長按「聚氣/防」擋招儲氣，再用「換線」繞背放超必殺！';
        resStatsEl.innerHTML =
          '戰鬥時間：<strong>' + matchTime.toFixed(1) + ' 秒</strong><br>' +
          '1P 命中次數：<strong>' + p1Hits + '</strong> · 擊倒：<strong>' + p1KOs + '</strong> · 超必殺：<strong>' + p1Supers + '</strong>';
        resultOverlayEl.hidden = false;
      }, 950);
    }
  }

  /* ------------------------------------------------------------------------
     16-Bit Starry Hong Kong Midnight Dimension Renderer
     ------------------------------------------------------------------------ */
  function drawArenaBackground() {
    var bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#040718');
    bg.addColorStop(0.55, '#0b183c');
    bg.addColorStop(0.8, '#102d56');
    bg.addColorStop(1, '#071226');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Twinkling dimension stars
    for (var s = 0; s < stars.length; s++) {
      var st = stars[s];
      var a = 0.4 + 0.55 * Math.sin(animTime * 2.5 + st.twinkle);
      ctx.fillStyle = 'rgba(224, 242, 254, ' + a.toFixed(2) + ')';
      ctx.fillRect(st.x, st.y, st.r * 1.8, st.r * 1.8);
    }

    // Floating surreal dimension stone monoliths & broken HK neon signs!
    var floorTop = ARENA.laneGroundY[0] - 58;
    for (var d = 0; d < debris.length; d++) {
      var db = debris[d];
      var fy = db.yFrac * floorTop + Math.sin(animTime * 0.9 + db.drift) * 14;
      ctx.save();
      ctx.translate(db.x, fy);
      ctx.rotate(db.rot + Math.sin(animTime * 0.4 + db.drift) * 0.04);
      if (db.kind === 'neon') {
        ctx.fillStyle = 'rgba(8, 16, 34, 0.85)';
        ctx.strokeStyle = db.color;
        ctx.shadowColor = db.color;
        ctx.shadowBlur = 12;
        ctx.lineWidth = 2;
        ctx.fillRect(-db.w / 2, -db.h / 2, db.w, db.h);
        ctx.strokeRect(-db.w / 2, -db.h / 2, db.w, db.h);
        ctx.fillStyle = db.color;
        ctx.font = '900 15px "PingFang HK", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(db.label, 0, 1);
      } else {
        // Floating cracked stone ruin block (homage to classic 16-bit void arena)
        ctx.fillStyle = '#263038';
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 2;
        ctx.fillRect(-db.w / 2, -db.h / 2, db.w, db.h);
        ctx.strokeRect(-db.w / 2, -db.h / 2, db.w, db.h);
        // Inner carved cat-paw crest
        ctx.fillStyle = 'rgba(15, 23, 42, 0.55)';
        ctx.beginPath(); ctx.arc(0, 4, 14, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(-12, -12, 6, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(0, -16, 6, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(12, -12, 6, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }

    // Glowing 2-Lane Astral Floor Grid (clearly distinguishes Back Lane vs Front Lane!)
    var fg = ctx.createLinearGradient(0, floorTop, 0, H);
    fg.addColorStop(0, 'rgba(14, 116, 144, 0.14)');
    fg.addColorStop(0.5, 'rgba(30, 64, 175, 0.24)');
    fg.addColorStop(1, 'rgba(6, 12, 28, 0.85)');
    ctx.fillStyle = fg;
    ctx.fillRect(0, floorTop, W, H - floorTop);

    // Perspective vertical dimension lines
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.16)';
    ctx.lineWidth = 1.5;
    for (var gx = -2; gx <= 10; gx++) {
      var topX = W / 2 + (gx - 4) * 76;
      var botX = W / 2 + (gx - 4) * 140;
      ctx.beginPath(); ctx.moveTo(topX, floorTop); ctx.lineTo(botX, H); ctx.stroke();
    }

    // Back Lane Line & Front Lane Line
    [0, 1].forEach(function (ln) {
      var ly = ARENA.laneGroundY[ln];
      ctx.strokeStyle = ln === 1 ? 'rgba(56, 189, 248, 0.55)' : 'rgba(148, 163, 184, 0.35)';
      ctx.lineWidth = ln === 1 ? 2.5 : 1.8;
      ctx.beginPath(); ctx.moveTo(0, ly + 4); ctx.lineTo(W, ly + 4); ctx.stroke();
    });

    if (superDarken > 0.02) {
      ctx.fillStyle = 'rgba(2, 4, 14, ' + (superDarken * 0.62).toFixed(2) + ')';
      ctx.fillRect(0, 0, W, H);
    }
  }

  function drawFighter(f) {
    var scale = ARENA.laneScale[0] + (ARENA.laneScale[1] - ARENA.laneScale[0]) * f.laneAnim;
    var groundY = ARENA.laneGroundY[0] + (ARENA.laneGroundY[1] - ARENA.laneGroundY[0]) * f.laneAnim;

    // Ground shadow
    var alt = Math.max(0, groundY - f.y);
    var shScale = Math.max(0.35, 1 - alt / 260) * scale;
    ctx.save();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
    ctx.beginPath();
    ctx.ellipse(f.x, groundY + 4, 34 * shScale, 10 * shScale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.translate(f.x, f.y);
    ctx.scale(scale, scale);

    // Subtle depth dim when in Back Lane
    if (f.lane === 0 && f.state !== 'super') {
      ctx.globalAlpha = 0.9;
    }

    // 1. Blazing Spirit Charge Aura (Iconic glowing blue/gold flames like the screenshot!)
    if (f.state === 'charge' || f.state === 'super' || f.ki >= f.tpl.superCost) {
      var intense = (f.state === 'charge' || f.state === 'super');
      var auraCount = intense ? 9 : 4;
      ctx.save();
      for (var a = 0; a < auraCount; a++) {
        var offX = (a - (auraCount - 1) / 2) * (intense ? 9 : 14);
        var flH = (intense ? 78 : 42) + Math.sin(animTime * 22 + a * 1.4) * (intense ? 22 : 10);
        var ag = ctx.createLinearGradient(offX, 0, offX, -flH);
        ag.addColorStop(0, f.tpl.auraColor);
        ag.addColorStop(0.5, f.tpl.auraCore);
        ag.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = ag;
        ctx.globalAlpha = intense ? 0.68 : 0.26;
        ctx.beginPath();
        ctx.moveTo(offX - 14, 2);
        ctx.quadraticCurveTo(offX + Math.sin(animTime * 18 + a) * 8, -flH * 0.6, offX, -flH);
        ctx.quadraticCurveTo(offX - Math.sin(animTime * 18 + a) * 8, -flH * 0.6, offX + 14, 2);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    // Rotate fighter if launched / KO'd flying through the dimension!
    if (f.state === 'launched' || f.state === 'ko') {
      ctx.translate(0, -36);
      ctx.rotate(f.tumbleAngle || (f.facing * -1.35));
      ctx.translate(0, 36);
    }

    // Flip horizontally by facing direction
    ctx.save();
    ctx.scale(f.facing, 1);

    var bob = (f.state === 'idle' || f.state === 'walk') ? Math.sin(animTime * (f.state === 'walk' ? 16 : 6) + f.slotIdx) * 3 : 0;
    var stride = f.state === 'walk' ? Math.sin(animTime * 16 + f.slotIdx) * 12 : 0;
    var punchExt = (f.state === 'attack' || f.state === 'special' || f.state === 'super') ? 26 : 0;

    // 2. Martial-Arts Cat Warrior Body (Crisp 16-bit silhouette!)
    // Legs
    ctx.fillStyle = f.tpl.pants;
    ctx.strokeStyle = '#090d1a';
    ctx.lineWidth = 2.5;
    // Back leg
    ctx.beginPath();
    ctx.roundRect(-14 - stride * 0.6, -24 + bob * 0.3, 12, 24, 4);
    ctx.fill(); ctx.stroke();
    // Front leg (kick on combo step 2!)
    ctx.save();
    if (f.state === 'attack' && f.comboStep === 2) {
      ctx.translate(4, -20);
      ctx.rotate(-1.15);
      ctx.beginPath(); ctx.roundRect(-6, 0, 12, 30, 4); ctx.fill(); ctx.stroke();
    } else {
      ctx.beginPath(); ctx.roundRect(2 + stride * 0.6, -24 + bob * 0.3, 12, 24, 4); ctx.fill(); ctx.stroke();
    }
    ctx.restore();

    // Martial-Arts Gi Torso
    ctx.fillStyle = f.hitFlash > 0 ? '#ffffff' : f.tpl.giTop;
    ctx.beginPath();
    ctx.roundRect(-17, -54 + bob, 34, 34, 8);
    ctx.fill(); ctx.stroke();

    // Gi Collar V-Trim & Belt
    ctx.strokeStyle = f.tpl.giTrim;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-7, -53 + bob); ctx.lineTo(3, -38 + bob); ctx.lineTo(11, -53 + bob);
    ctx.stroke();

    ctx.fillStyle = f.tpl.belt;
    ctx.fillRect(-17, -28 + bob, 34, 6);

    // Front Punching / Guarding Arm
    ctx.fillStyle = f.hitFlash > 0 ? '#ffffff' : f.tpl.giTop;
    ctx.strokeStyle = '#090d1a';
    ctx.lineWidth = 2.2;
    if (f.state === 'charge') {
      // Crossed energy-guard arms + translucent cyan guard shield!
      ctx.beginPath(); ctx.roundRect(4, -48 + bob, 16, 12, 5); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.85)';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(16, -42 + bob, 22, -1.1, 1.1); ctx.stroke();
    } else {
      ctx.beginPath(); ctx.roundRect(4, -47 + bob, 16 + punchExt, 11, 5); ctx.fill(); ctx.stroke();
      // Glowing fist energy on attack!
      if (punchExt > 0) {
        ctx.fillStyle = f.tpl.auraColor;
        ctx.beginPath(); ctx.arc(20 + punchExt, -41 + bob, 9, 0, Math.PI * 2); ctx.fill();
      }
    }

    // 3. REAL ChuiCat Cat Head Cutout (or Sleek Black Cat King Vector Head!)
    var headImg = headSprites[f.id];
    var headY = -88 + bob;
    if (headImg && headImg.complete && headImg.naturalWidth > 0) {
      var hh = 46;
      var hw = hh * (headImg.naturalWidth / headImg.naturalHeight);
      ctx.save();
      if (f.hitFlash > 0) ctx.filter = 'brightness(2.5)';
      ctx.drawImage(headImg, -hw / 2, headY, hw, hh);
      ctx.restore();
    } else {
      // 九龍黑貓王 sleek black cat martial-artist head with glowing violet sunglasses!
      ctx.fillStyle = f.hitFlash > 0 ? '#ffffff' : '#111827';
      ctx.strokeStyle = '#c084fc';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, headY + 24, 21, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      // Pointy cat ears
      ctx.beginPath();
      ctx.moveTo(-16, headY + 12); ctx.lineTo(-18, headY - 6); ctx.lineTo(-4, headY + 6);
      ctx.moveTo(16, headY + 12); ctx.lineTo(18, headY - 6); ctx.lineTo(4, headY + 6);
      ctx.fill(); ctx.stroke();
      // Glowing purple-gold shades
      ctx.fillStyle = '#e879f9';
      ctx.fillRect(-3, headY + 17, 17, 7);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(10, headY + 19, 3, 3);
    }

    ctx.restore(); // undo facing flip

    // 4. Floating "1P" / Team Marker above head so you never lose track in 4-cat chaos!
    if (f.state !== 'ko') {
      ctx.font = '900 11px "PingFang HK", sans-serif';
      ctx.textAlign = 'center';
      if (f.isHuman) {
        ctx.fillStyle = '#fde047';
        ctx.fillText('▼ 1P', 0, -100);
      } else if (battleRule === '2v2') {
        ctx.fillStyle = f.team === 'A' ? '#38bdf8' : '#fb7185';
        ctx.fillText(f.team === 'A' ? '友' : '敵', 0, -98);
      }
    }

    ctx.restore();
  }

  function drawProjectile(pr) {
    var scale = ARENA.laneScale[pr.lane];
    ctx.save();
    ctx.translate(pr.x, pr.y);
    ctx.scale(scale, scale);
    var g = ctx.createRadialGradient(0, 0, 3, 0, 0, pr.radius * 1.6);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.45, pr.color);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, 0, pr.radius * 1.6, 0, Math.PI * 2); ctx.fill();
    // Trailing energy tail
    ctx.strokeStyle = pr.color;
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-(pr.vx > 0 ? 1 : -1) * 44, 0); ctx.stroke();
    ctx.restore();
  }

  function drawBeam(bm) {
    var alpha = Math.min(1, (bm.life / bm.maxLife) * 1.4);
    ctx.save();
    ctx.globalAlpha = alpha;
    if (bm.kind === 'whip') {
      // Glowing curved emerald energy whip!
      ctx.strokeStyle = bm.color;
      ctx.shadowColor = bm.color;
      ctx.shadowBlur = 14;
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(bm.x, bm.y);
      ctx.quadraticCurveTo(
        bm.x + bm.dir * bm.len * 0.5,
        bm.y - 42 * Math.sin((1 - bm.life / bm.maxLife) * Math.PI),
        bm.x + bm.dir * bm.len,
        bm.y + 10
      );
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.2;
      ctx.stroke();
    } else if (bm.kind === 'mega_beam') {
      // Massive Super Spirit Cannon Beam!
      var thick = 48 * (0.65 + 0.35 * Math.sin(animTime * 40));
      var xEnd = bm.x + bm.dir * bm.len;
      ctx.fillStyle = bm.color;
      ctx.shadowColor = bm.color;
      ctx.shadowBlur = 24;
      ctx.fillRect(Math.min(bm.x, xEnd), bm.y - thick / 2, bm.len, thick);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(Math.min(bm.x, xEnd), bm.y - thick * 0.24, bm.len, thick * 0.48);
      ctx.beginPath(); ctx.arc(bm.x, bm.y, thick * 0.72, 0, Math.PI * 2); ctx.fill();
    } else if (bm.kind === 'dual_storm') {
      // Huge swirling ribbon vortex across BOTH lanes!
      ctx.strokeStyle = bm.color;
      ctx.shadowColor = bm.color;
      ctx.shadowBlur = 18;
      for (var r = 0; r < 4; r++) {
        var ang = animTime * 16 + r * 1.57;
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.ellipse(bm.x, bm.y, bm.len * (0.45 + r * 0.14), 56 + r * 14, Math.sin(ang) * 0.25, 0, Math.PI * 2);
        ctx.stroke();
      }
    } else if (bm.kind === 'rush_aura') {
      // Blazing comet aura around Meteor Rush!
      var rg = ctx.createRadialGradient(bm.x, bm.y, 12, bm.x, bm.y, 92);
      rg.addColorStop(0, '#ffffff');
      rg.addColorStop(0.45, bm.color);
      rg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = rg;
      ctx.beginPath(); ctx.arc(bm.x, bm.y, 92, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  function drawEffect(ef) {
    var a = Math.max(0, ef.life / ef.maxLife);
    ctx.save();
    ctx.globalAlpha = a;
    if (ef.kind === 'dust' || ef.kind === 'spark') {
      ctx.fillStyle = ef.color;
      ctx.beginPath(); ctx.arc(ef.x, ef.y, ef.r, 0, Math.PI * 2); ctx.fill();
    } else if (ef.kind === 'ring') {
      ctx.strokeStyle = ef.color;
      ctx.lineWidth = 4 * a;
      ctx.beginPath(); ctx.arc(ef.x, ef.y, ef.r, 0, Math.PI * 2); ctx.stroke();
    } else if (ef.kind === 'text') {
      ctx.font = '900 22px "PingFang HK", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#090d1a';
      ctx.fillText(ef.text, ef.x + 2, ef.y + 2);
      ctx.fillStyle = ef.color;
      ctx.fillText(ef.text, ef.x, ef.y);
    }
    ctx.restore();
  }

  function renderFrame() {
    ctx.save();
    if (screenShake > 0) {
      ctx.translate((Math.random() - 0.5) * 14, (Math.random() - 0.5) * 10);
    }
    drawArenaBackground();

    // Render Back Lane (lane 0) first, then Front Lane (lane 1) for authentic 2-lane depth!
    [0, 1].forEach(function (ln) {
      fighters.forEach(function (f) { if (f.lane === ln) drawFighter(f); });
      projectiles.forEach(function (pr) { if (pr.lane === ln) drawProjectile(pr); });
      beams.forEach(function (bm) { if (bm.lane === ln || (ln === 1 && bm.bothLanes)) drawBeam(bm); });
      effects.forEach(function (ef) { if (ef.lane === ln) drawEffect(ef); });
    });

    ctx.restore();
  }

  /* ------------------------------------------------------------------------
     Character Select UI
     ------------------------------------------------------------------------ */
  function renderSelectUi() {
    tabMode2v2.classList.toggle('is-active', battleRule === '2v2');
    tabModeFfa.classList.toggle('is-active', battleRule === 'ffa');

    rosterGridEl.innerHTML = '';
    CFG.fighters.forEach(function (f) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'roster-card' + (f.id === selectedFighterId ? ' is-selected' : '');
      var av = f.headImg
        ? '<img src="' + f.headImg + '" alt="' + f.name + '">'
        : '<span>' + f.icon + '</span>';
      btn.innerHTML =
        '<div class="roster-avatar">' + av + '</div>' +
        '<div class="roster-meta"><strong>' + f.name + '</strong><span>' + f.tag + '</span><small>' + f.specialName + '</small></div>';
      btn.addEventListener('click', function () {
        unlockAudio();
        sfx.click();
        selectedFighterId = f.id;
        renderSelectUi();
      });
      rosterGridEl.appendChild(btn);
    });

    var cur = CFG.fighters.find(function (x) { return x.id === selectedFighterId; }) || CFG.fighters[0];
    fighterBioEl.innerHTML =
      '<strong>' + cur.name + '（' + cur.title + '）</strong> · 体 ' + cur.maxHp + ' · 速 ' + cur.speed + '<br>' +
      '⚡ 氣功技：<strong>' + cur.specialName + '</strong>（氣 ' + cur.specialCost + '） ｜ 🔥 超必殺：<strong>' + cur.superName + '</strong>（氣 ' + cur.superCost + '）<br>' +
      cur.desc;
  }

  /* ------------------------------------------------------------------------
     iPhone-Proof Multi-Touch Arcade Controls + Keyboard
     ------------------------------------------------------------------------ */
  function blockIosLoupe(el) {
    function stop(e) { if (e && e.cancelable) e.preventDefault(); }
    el.addEventListener('touchstart', stop, { passive: false });
    el.addEventListener('touchmove', stop, { passive: false });
    el.addEventListener('contextmenu', stop);
  }

  function bindHoldPad(el, key) {
    var activePid = null;
    blockIosLoupe(el);
    el.addEventListener('pointerdown', function (e) {
      if (e && e.cancelable) e.preventDefault();
      unlockAudio();
      activePid = e.pointerId;
      if (el.setPointerCapture) { try { el.setPointerCapture(e.pointerId); } catch (_) {} }
      p1Input[key] = true;
      el.classList.add('is-pressed');
    }, { passive: false });
    function release(e) {
      if (activePid !== null && e && e.pointerId !== undefined && e.pointerId !== activePid) return;
      activePid = null;
      p1Input[key] = false;
      el.classList.remove('is-pressed');
    }
    el.addEventListener('pointerup', release);
    el.addEventListener('pointercancel', release);
    el.addEventListener('lostpointercapture', release);
  }

  function bindTapPad(el, fn) {
    blockIosLoupe(el);
    el.addEventListener('pointerdown', function (e) {
      if (e && e.cancelable) e.preventDefault();
      unlockAudio();
      el.classList.add('is-pressed');
      if (gameMode === 'fight' && fighters[0]) fn(fighters[0]);
    }, { passive: false });
    function up() { el.classList.remove('is-pressed'); }
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
  }

  blockIosLoupe(arcadePadEl);
  bindHoldPad(btnLeft, 'left');
  bindHoldPad(btnRight, 'right');
  bindHoldPad(btnCharge, 'charge');
  bindTapPad(btnJump, triggerJump);
  bindTapPad(btnLane, triggerLaneSwitch);
  bindTapPad(btnAtk, triggerAttack);
  bindTapPad(btnSpecial, triggerSpecial);
  bindTapPad(btnSuper, triggerSuper);

  window.addEventListener('keydown', function (e) {
    if (gameMode !== 'fight' || !fighters[0]) return;
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') p1Input.left = true;
    else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') p1Input.right = true;
    else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') { e.preventDefault(); triggerJump(fighters[0]); }
    else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') { e.preventDefault(); triggerLaneSwitch(fighters[0]); }
    else if (e.key === 'j' || e.key === 'J') triggerAttack(fighters[0]);
    else if (e.key === 'k' || e.key === 'K') p1Input.charge = true;
    else if (e.key === 'l' || e.key === 'L') triggerSpecial(fighters[0]);
    else if (e.key === ' ' || e.key === 'u' || e.key === 'U') { e.preventDefault(); triggerSuper(fighters[0]); }
  });
  window.addEventListener('keyup', function (e) {
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') p1Input.left = false;
    else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') p1Input.right = false;
    else if (e.key === 'k' || e.key === 'K') p1Input.charge = false;
  });

  tabMode2v2.addEventListener('click', function () { unlockAudio(); sfx.click(); battleRule = '2v2'; renderSelectUi(); });
  tabModeFfa.addEventListener('click', function () { unlockAudio(); sfx.click(); battleRule = 'ffa'; renderSelectUi(); });
  btnStartFight.addEventListener('click', function () { unlockAudio(); startMatch(); });
  btnRematch.addEventListener('click', function () { unlockAudio(); startMatch(); });
  btnResMenu.addEventListener('click', function () {
    unlockAudio(); sfx.click();
    gameMode = 'select';
    resultOverlayEl.hidden = true;
    selectOverlayEl.hidden = false;
    renderSelectUi();
  });
  btnMenu.addEventListener('click', function () {
    unlockAudio(); sfx.click();
    gameMode = 'select';
    superCutinEl.hidden = true;
    centerBannerEl.hidden = true;
    resultOverlayEl.hidden = true;
    selectOverlayEl.hidden = false;
    renderSelectUi();
  });
  btnSound.addEventListener('click', function () {
    muted = !muted;
    btnSound.textContent = muted ? '🔇' : '🔊';
    if (!muted) { unlockAudio(); sfx.click(); }
  });

  document.addEventListener('gesturestart', function (e) { e.preventDefault(); });
  document.addEventListener('dblclick', function (e) { e.preventDefault(); }, { passive: false });

  /* ------------------------------------------------------------------------
     Main 60fps Loop
     ------------------------------------------------------------------------ */
  var lastTs = performance.now();
  function loop(ts) {
    var dt = Math.min(0.04, Math.max(0.001, (ts - lastTs) / 1000));
    lastTs = ts;
    updateSimulation(dt);
    renderFrame();
    requestAnimationFrame(loop);
  }

  window.__CAT_BRAWL__ = {
    getMode: function () { return gameMode; },
    getFighters: function () { return fighters; }
  };

  resizeArena();
  renderSelectUi();
  requestAnimationFrame(loop);
})();
