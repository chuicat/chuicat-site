/* ==========================================================================
   🏎️ ChuiCat 維港夜飆 3D — Hong Kong Night 3D Open-Top Cat Racing Game
   Pure HTML5 Canvas 3D Projection + Web Audio API · Zero Dependencies
   ========================================================================== */
(function () {
  'use strict';

  var RECORDS_KEY = 'chuicat_hk_racing_records_v1';
  var VIEW_W = 780;
  var VIEW_H = 1200;

  /* ------------------------------------------------------------------------
     MODULAR DRIVER REGISTRY
     To add new cat characters later, simply append a new object to DRIVERS!
     ------------------------------------------------------------------------ */
  var DRIVERS = [
    {
      id: 'naihuangbao',
      name: '勇者奶黃包',
      emoji: '🤍',
      tag: '真貓主角',
      desc: '真實白貓 · 黃色大眼＋雪白背影',
      frontImg: 'assets/naihuangbao_front.webp',
      backImg: 'assets/naihuangbao_back.webp',
      photoH: 132,
      photoBottomY: 22,
      fur: '#ffffff',
      furShade: '#e5ebf2',
      outline: '#3a322d',
      earBack: '#ffffff',
      earInner: '#f7b5c4',
      eyeColor: '#facc15',
      jacket: '#2563eb',
      jacketTrim: '#facc15',
      accessory: 'cape', // crimson hero cape
      accColor: '#dc2626',
      accAccent: '#fde047',
      tailColor: '#ffffff',
      bonusSpeed: 1.0,
      bonusAccel: 1.08,
      bonusHandle: 1.02,
      bonusNitro: 1.04
    },
    {
      id: 'chuicat',
      name: '隨貓隨影',
      emoji: '💛',
      tag: '羊毛氈招牌',
      desc: '真實羊毛氈黃貓 · 黑耳背＋捲尾',
      frontImg: 'assets/chuicat_front.webp',
      backImg: 'assets/chuicat_back.webp',
      photoH: 122,
      photoBottomY: 24,
      fur: '#f7cf54',
      furShade: '#dfa932',
      outline: '#2b2114',
      earBack: '#171514', // Unmistakable jet-black ear backs!
      earInner: '#262321',
      eyeColor: '#161413',
      jacket: '#1e293b',
      jacketTrim: '#ef4444',
      accessory: 'headband', // red martial headband with twin tails
      accColor: '#e63946',
      accAccent: '#fde047',
      tailColor: '#f7cf54',
      curlyTail: true,
      thickBrows: true,
      bonusSpeed: 1.02,
      bonusAccel: 1.03,
      bonusHandle: 1.12,
      bonusNitro: 1.02
    },
    {
      id: 'pearl',
      name: '上水珍珠',
      emoji: '🍊',
      tag: '真貓新角色',
      desc: '橘白虎斑大佬 · 綠頸圈＋霸氣極速',
      frontImg: 'assets/pearl_front.webp',
      backImg: 'assets/pearl_back.webp',
      photoH: 132,
      photoBottomY: 22,
      fur: '#e88b3a',
      furShade: '#c26921',
      outline: '#4a260b',
      earBack: '#d97a2b',
      earInner: '#f7b5c4',
      eyeColor: '#d97706',
      jacket: '#15803d',
      jacketTrim: '#fde047',
      accessory: 'scarf',
      accColor: '#84cc16',
      accAccent: '#fde047',
      tailColor: '#d97a2b',
      bonusSpeed: 1.07,
      bonusAccel: 1.05,
      bonusHandle: 1.03,
      bonusNitro: 1.14
    },
    {
      id: 'momo',
      name: '賓士貓墨墨',
      emoji: '🖤',
      tag: '極速',
      desc: '黑白紳士貓 · 午夜極速專家',
      fur: '#222630',
      furShade: '#11141c',
      outline: '#090b10',
      earBack: '#1e222b',
      earInner: '#e79faa',
      eyeColor: '#34d399',
      jacket: '#334155',
      jacketTrim: '#38bdf8',
      accessory: 'scarf',
      accColor: '#0ea5e9',
      accAccent: '#e0f2fe',
      tailColor: '#222630',
      tuxedo: true,
      bonusSpeed: 1.09,
      bonusAccel: 0.99,
      bonusHandle: 1.02,
      bonusNitro: 1.0
    },
    {
      id: 'huahua',
      name: '三花貓花花',
      emoji: '🧡',
      tag: '氮氣',
      desc: '招財三花貓 · 氮氣充能最快',
      fur: '#fff7eb',
      furShade: '#e8d9c5',
      outline: '#4a3525',
      earBack: '#e58840',
      earBackRight: '#3f2e22',
      earInner: '#f6b3be',
      eyeColor: '#d97706',
      jacket: '#db2777',
      jacketTrim: '#fde047',
      accessory: 'ribbon',
      accColor: '#f43f5e',
      accAccent: '#fde047',
      tailColor: '#3f2e22',
      calico: true,
      bonusSpeed: 1.01,
      bonusAccel: 1.04,
      bonusHandle: 1.04,
      bonusNitro: 1.15
    }
    /* ADD NEW DRIVERS HERE — append another character object anytime! */
  ];

  /* ------------------------------------------------------------------------
     MODULAR OPEN-TOP CAR REGISTRY (All Open-Cockpit to Show Driver Head & Back)
     ------------------------------------------------------------------------ */
  var CARS = [
    {
      id: 'hk_taxi',
      name: '紅的開篷戰車',
      emoji: '🚕',
      tag: '香港經典',
      desc: '真實紅的改裝開篷版',
      bodyColor: '#dc2626',
      bodyDark: '#991b1b',
      trimColor: '#e2e8f0',
      accentColor: '#fde047',
      plate: 'HK 888',
      style: 'taxi',
      frontImg: 'assets/car_taxi_front.webp',
      backImg: 'assets/car_taxi_back.webp',
      photoW: 226,
      bottomY: 60,
      backSplit: 0.37,
      frontSplit: 0.34,
      backCatY: -50,
      frontCatY: -44,
      exhaustX: [-52, 52],
      exhaustY: 46,
      statSpeed: 84,
      statAccel: 86,
      statHandle: 88,
      maxSpeed: 11800,
      accel: 4600,
      handling: 2.35
    },
    {
      id: 'neon_gt',
      name: '旺角霓虹超跑',
      emoji: '🏎️',
      tag: '最高極速',
      desc: '真實電光藍開篷超跑＋闊尾翼',
      bodyColor: '#0284c7',
      bodyDark: '#0c4a6e',
      trimColor: '#0f172a',
      accentColor: '#22d3ee',
      plate: 'MK 999',
      style: 'gt',
      frontImg: 'assets/car_gt_front.webp',
      backImg: 'assets/car_gt_back.webp',
      photoW: 238,
      bottomY: 60,
      backSplit: 0.32,
      frontSplit: 0.34,
      backCatY: -42,
      frontCatY: -40,
      exhaustX: [-12, 12],
      exhaustY: 44,
      statSpeed: 96,
      statAccel: 84,
      statHandle: 82,
      maxSpeed: 12700,
      accel: 4550,
      handling: 2.2
    },
    {
      id: 'red_van',
      name: '紅Van 暴走開篷',
      emoji: '🚐',
      tag: '旺角神車',
      desc: '真實旺角→中環開篷紅Van',
      bodyColor: '#fef3c7',
      bodyDark: '#d97706',
      trimColor: '#dc2626',
      accentColor: '#ef4444',
      plate: 'MK 888',
      style: 'van',
      frontImg: 'assets/car_van_front.webp',
      backImg: 'assets/car_van_back.webp',
      photoW: 206,
      bottomY: 60,
      backSplit: 0.46,
      frontSplit: 0.48,
      backCatY: -42,
      frontCatY: -44,
      exhaustX: [-42, 42],
      exhaustY: 50,
      statSpeed: 82,
      statAccel: 94,
      statHandle: 90,
      maxSpeed: 11650,
      accel: 5150,
      handling: 2.45
    },
    {
      id: 'cat_kart',
      name: '喵喵黃金超跑',
      emoji: '⚡',
      tag: '24K 黃金版',
      desc: '真實黃金開篷戰車 · CAT 01',
      bodyColor: '#f59e0b',
      bodyDark: '#b45309',
      trimColor: '#ffffff',
      accentColor: '#38bdf8',
      plate: 'CAT 01',
      style: 'kart',
      frontImg: 'assets/car_kart_front.webp',
      backImg: 'assets/car_kart_back.webp',
      photoW: 238,
      bottomY: 60,
      backSplit: 0.32,
      frontSplit: 0.34,
      backCatY: -42,
      frontCatY: -40,
      exhaustX: [-12, 12],
      exhaustY: 44,
      statSpeed: 88,
      statAccel: 92,
      statHandle: 96,
      maxSpeed: 12100,
      accel: 5000,
      handling: 2.65
    }
  ];

  /* ------------------------------------------------------------------------
     3 HONG KONG NIGHT TRACKS (3 Laps Each, Rich Curves & Hairpins!)
     ------------------------------------------------------------------------ */
  var TRACKS = [
    {
      id: 'harbour',
      name: '維港海傍夜道',
      emoji: '🌃',
      tag: '3 圈 · 海景彎道',
      desc: '中銀 IFC 維港倒影 · 連環高速彎',
      skyTop: '#050a18',
      skyMid: '#0d1d3a',
      skyHorizon: '#1d3257',
      bgImg: 'assets/bg_harbour.webp',
      roadGlow: 'rgba(34, 211, 238, 0.14)',
      neonDensity: 1.0,
      trafficCount: 16,
      laps: 3,
      layout: [
        { len: 36, curve: 0, hill: 0 },
        { len: 68, curve: 5.4, hill: 14 },
        { len: 28, curve: 0, hill: -10 },
        { len: 72, curve: -6.2, hill: 18 },
        { len: 58, curve: 5.8, hill: -16 },
        { len: 64, curve: -6.4, hill: 10 },
        { len: 62, curve: 5.6, hill: -12 },
        { len: 62, curve: -4.8, hill: 0 }
      ]
    },
    {
      id: 'mongkok',
      name: '旺角霓虹彌敦道',
      emoji: '🏮',
      tag: '3 圈 · 霓虹急彎',
      desc: '密集香港招牌 · 連環 S 彎飄移街戰',
      skyTop: '#090612',
      skyMid: '#1c1028',
      skyHorizon: '#3a1a2d',
      bgImg: 'assets/bg_mongkok.webp',
      roadGlow: 'rgba(230, 57, 70, 0.18)',
      neonDensity: 1.65,
      trafficCount: 22,
      laps: 3,
      layout: [
        { len: 30, curve: 0, hill: 0 },
        { len: 62, curve: 6.8, hill: 6 },
        { len: 56, curve: -7.4, hill: -6 },
        { len: 60, curve: 6.5, hill: 8 },
        { len: 26, curve: 0, hill: 0 },
        { len: 66, curve: -7.6, hill: -8 },
        { len: 62, curve: 6.8, hill: 6 },
        { len: 58, curve: -6.0, hill: 0 }
      ]
    },
    {
      id: 'peak',
      name: '太平山夜飆',
      emoji: '⛰️',
      tag: '3 圈 · 髮夾山道',
      desc: '超刺激髮夾急彎＋大上落斜俯瞰香港',
      skyTop: '#040914',
      skyMid: '#0b1830',
      skyHorizon: '#232f4d',
      bgImg: 'assets/bg_peak.webp',
      roadGlow: 'rgba(245, 158, 11, 0.15)',
      neonDensity: 0.85,
      trafficCount: 15,
      laps: 3,
      layout: [
        { len: 30, curve: 0, hill: 22 },
        { len: 66, curve: -7.8, hill: 36 },
        { len: 58, curve: 7.4, hill: -44 },
        { len: 60, curve: -6.8, hill: 34 },
        { len: 66, curve: 8.2, hill: -38 },
        { len: 58, curve: -7.5, hill: 26 },
        { len: 62, curve: 6.6, hill: -28 },
        { len: 30, curve: 0, hill: 0 }
      ]
    }
  ];

  var HK_NEON_TEXTS = [
    { text: '隨貓隨影', color: '#fde047', bg: '#261408' },
    { text: '旺角夜市', color: '#fb7185', bg: '#290912' },
    { text: '尖沙咀', color: '#22d3ee', bg: '#07222b' },
    { text: '茶餐廳', color: '#4ade80', bg: '#082414' },
    { text: '奶黃包車房', color: '#fbbf24', bg: '#241606' },
    { text: '大排檔', color: '#f97316', bg: '#2b1205' },
    { text: '香港夜飆', color: '#38bdf8', bg: '#071b2d' },
    { text: '的士站', color: '#f87171', bg: '#2a0909' },
    { text: '維港海傍', color: '#67e8f9', bg: '#061f29' }
  ];

  var GANTRY_SIGNS = [
    '↑ 中環   尖沙咀 ↗',
    '↑ 旺角   紅磡隧道 ↗',
    '↑ 維港快線   太平山 ↗'
  ];

  /* ------------------------------------------------------------------------
     DOM Elements & Retina Canvas Setup
     ------------------------------------------------------------------------ */
  var canvas = document.getElementById('raceCanvas');
  var ctx = canvas.getContext('2d');

  var raceHudEl = document.getElementById('raceHud');
  var hudRankEl = document.getElementById('hudRank');
  var hudLapEl = document.getElementById('hudLap');
  var hudTimeEl = document.getElementById('hudTime');
  var hudScoreEl = document.getElementById('hudScore');
  var hudGarageBtn = document.getElementById('hudGarageBtn');
  var hudSoundBtn = document.getElementById('hudSoundBtn');

  var speedClusterEl = document.getElementById('speedCluster');
  var nitroFillEl = document.getElementById('nitroFill');
  var hudSpeedEl = document.getElementById('hudSpeed');
  var centerCalloutEl = document.getElementById('centerCallout');
  var touchControlsEl = document.getElementById('touchControls');
  var steerWheelEl = document.getElementById('steerWheel');
  var steerWheelSvgEl = document.getElementById('steerWheelSvg');
  var wheelDirLEl = document.getElementById('wheelDirL');
  var wheelDirREl = document.getElementById('wheelDirR');
  var btnBrake = document.getElementById('btnBrake');
  var btnNitro = document.getElementById('btnNitro');

  var garageOverlayEl = document.getElementById('garageOverlay');
  var garageLbBtn = document.getElementById('garageLbBtn');
  var viewFlipBtn = document.getElementById('viewFlipBtn');
  var garageSoundBtn = document.getElementById('garageSoundBtn');
  var previewTagEl = document.getElementById('previewTag');
  var pickerTabs = document.querySelectorAll('.picker-tab');
  var pickerStripEl = document.getElementById('pickerStrip');
  var miniStatsEl = document.getElementById('miniStats');
  var startRaceBtn = document.getElementById('startRaceBtn');

  var lbOverlayEl = document.getElementById('lbOverlay');
  var garageLbBoxEl = document.getElementById('garageLbBox');
  var garageLbModeEl = document.getElementById('garageLbMode');
  var lbCloseBtn = document.getElementById('lbCloseBtn');

  var resultOverlayEl = document.getElementById('resultOverlay');
  var resultBadgeEl = document.getElementById('resultBadge');
  var resultTitleEl = document.getElementById('resultTitle');
  var resultSubEl = document.getElementById('resultSub');
  var resScoreEl = document.getElementById('resScore');
  var resTimeEl = document.getElementById('resTime');
  var resStuntsEl = document.getElementById('resStunts');
  var resLbForm = document.getElementById('resLbForm');
  var resLbName = document.getElementById('resLbName');
  var resLbSubmitBtn = document.getElementById('resLbSubmitBtn');
  var resLbStatus = document.getElementById('resLbStatus');
  var resLbBoxEl = document.getElementById('resLbBox');
  var resLbModeEl = document.getElementById('resLbMode');
  var resGarageBtn = document.getElementById('resGarageBtn');
  var resRetryBtn = document.getElementById('resRetryBtn');

  function setupRetinaCanvas() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2.25);
    canvas.width = Math.round(VIEW_W * dpr);
    canvas.height = Math.round(VIEW_H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
  }
  setupRetinaCanvas();
  window.addEventListener('resize', setupRetinaCanvas);

  /* ------------------------------------------------------------------------
     Web Audio API Engine Synth & Arcade SFX
     ------------------------------------------------------------------------ */
  var audioCtx = null;
  var muted = false;
  var engineOsc = null;
  var engineGain = null;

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
    } catch (_) { return null; }
    return audioCtx;
  }

  function startEngineHum() {
    var ac = unlockAudio();
    if (!ac || engineOsc) return;
    try {
      engineOsc = ac.createOscillator();
      var filt = ac.createBiquadFilter();
      engineGain = ac.createGain();
      engineOsc.type = 'sawtooth';
      engineOsc.frequency.value = 65;
      filt.type = 'lowpass';
      filt.frequency.value = 260;
      engineGain.gain.value = 0.0001;
      engineOsc.connect(filt);
      filt.connect(engineGain);
      engineGain.connect(ac.destination);
      engineOsc.start();
    } catch (_) {}
  }

  function updateEngineHum(speedRatio, isBoosting, active) {
    if (!engineOsc || !engineGain || !audioCtx) return;
    try {
      var now = audioCtx.currentTime;
      if (muted || !active) {
        engineGain.gain.setTargetAtTime(0.0001, now, 0.08);
        return;
      }
      var targetFreq = 58 + speedRatio * 145 + (isBoosting ? 42 : 0);
      var targetVol = 0.018 + speedRatio * 0.025 + (isBoosting ? 0.015 : 0);
      engineOsc.frequency.setTargetAtTime(targetFreq, now, 0.06);
      engineGain.gain.setTargetAtTime(targetVol, now, 0.06);
    } catch (_) {}
  }

  function tone(freq, dur, type, vol, delay, endFreq) {
    var ac = unlockAudio();
    if (!ac) return;
    try {
      var t0 = ac.currentTime + (delay || 0);
      var osc = ac.createOscillator();
      var g = ac.createGain();
      osc.type = type || 'triangle';
      osc.frequency.setValueAtTime(freq, t0);
      if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, t0 + dur);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(vol || 0.06, t0 + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + Math.max(0.03, dur));
      osc.connect(g);
      g.connect(ac.destination);
      osc.start(t0);
      osc.stop(t0 + Math.max(0.03, dur) + 0.02);
    } catch (_) {}
  }

  var sfx = {
    click: function () { tone(560, 0.05, 'triangle', 0.05, 0, 720); },
    beep: function (go) { tone(go ? 988 : 494, go ? 0.28 : 0.14, 'square', 0.06, 0, go ? 1175 : 494); },
    coin: function () { tone(880, 0.07, 'sine', 0.06, 0, 1320); tone(1320, 0.09, 'sine', 0.05, 0.05, 1760); },
    nitro: function () { tone(240, 0.28, 'sawtooth', 0.075, 0, 820); },
    padBoost: function () {
      tone(420, 0.14, 'sawtooth', 0.065, 0, 980);
      tone(660, 0.18, 'triangle', 0.06, 0.06, 1480);
    },
    launch: function () {
      tone(220, 0.35, 'sawtooth', 0.075, 0, 1280);
      tone(523, 0.16, 'triangle', 0.065, 0.08, 1046);
      tone(784, 0.22, 'sine', 0.06, 0.18, 1568);
    },
    land: function () {
      tone(190, 0.14, 'triangle', 0.085, 0, 75);
      [659, 880, 1318].forEach(function (f, i) { tone(f, 0.12, 'sine', 0.06, 0.04 + i * 0.045); });
    },
    bump: function () { tone(140, 0.16, 'sawtooth', 0.08, 0, 52); },
    lap: function () { [587, 740, 880, 1175].forEach(function (f, i) { tone(f, 0.12, 'triangle', 0.065, i * 0.06); }); },
    win: function () { [523, 659, 784, 1046, 1318].forEach(function (f, i) { tone(f, 0.18, 'triangle', 0.07, i * 0.08); }); }
  };

  /* ------------------------------------------------------------------------
     Selection, Records & Race State
     ------------------------------------------------------------------------ */
  function loadRecords() {
    try { return JSON.parse(localStorage.getItem(RECORDS_KEY) || '{}') || {}; } catch (_) { return {}; }
  }
  function saveRecords(r) {
    try { localStorage.setItem(RECORDS_KEY, JSON.stringify(r)); } catch (_) {}
  }

  var records = loadRecords();
  var mode = 'garage'; // 'garage' | 'countdown' | 'race' | 'finish'
  var garageTab = 'driver'; // 'driver' | 'car' | 'track'
  var garageViewBack = false; // false = front view when choosing driver/car; true = rear chase preview
  var selectedDriverId = 'naihuangbao';
  var selectedCarId = 'hk_taxi';
  var selectedTrackId = 'harbour';

  function getDriver(id) {
    for (var i = 0; i < DRIVERS.length; i++) if (DRIVERS[i].id === id) return DRIVERS[i];
    return DRIVERS[0];
  }
  function getCar(id) {
    for (var i = 0; i < CARS.length; i++) if (CARS[i].id === id) return CARS[i];
    return CARS[0];
  }
  function getTrack(id) {
    for (var i = 0; i < TRACKS.length; i++) if (TRACKS[i].id === id) return TRACKS[i];
    return TRACKS[0];
  }

  // 3D Road Constants
  var SEG_LEN = 200;
  var ROAD_W = 2150;
  var CAM_H = 1120;
  var CAM_D = 0.84;
  var DRAW_DIST = 140;

  var segments = [];
  var trackLen = 1;
  var rivals = [];
  var traffic = [];
  var pickups = [];
  var boostPads = [];
  var jumpRamps = [];
  var sparks = [];
  var cachedTop3 = [];
  var scoreSubmittedThisRace = false;

  // Player Physics
  var p = {
    z: 0,
    totalZ: 0,
    x: 0,
    speed: 0,
    steer: 0,
    nitro: 55,
    boosting: false,
    boostIntensity: 0,
    padBoostTimer: 0,
    driftActive: false,
    driftCharge: 0,
    driftBoostTimer: 0,
    airTimer: 0,
    airDuration: 1.25,
    airHeight: 0,
    flipAngle: 0,
    flipDir: 1,
    landBounce: 0,
    lap: 1,
    raceTime: 0,
    coins: 0,
    score: 0,
    distScoreAcc: 0,
    padHits: 0,
    rampFlips: 0,
    skyOffset: 0,
    bumpShake: 0,
    calloutTimer: 0,
    countdown: 0,
    lastCountdownInt: 4,
    finishRank: 1
  };

  var input = {
    left: false,
    right: false,
    brake: false,
    nitro: false,
    wheelActive: false,
    wheelX: 0,
    dragActive: false,
    dragX: 0
  };

  var animTime = 0;
  var lastTs = performance.now();

  /* ------------------------------------------------------------------------
     3D Track Builder (Curves, Hills, HK Neon Signs, Gantries, Streetlamps)
     ------------------------------------------------------------------------ */
  function buildTrack(track) {
    segments = [];
    var idx = 0;
    var curY = 0;
    var layout = track.layout;
    // Build 2 varied halves per lap so every Hong Kong track is 2x longer & richly paced!
    for (var half = 0; half < 2; half++) {
      var curveFlip = half === 0 ? 1 : -1;
      for (var s = 0; s < layout.length; s++) {
        var sec = layout[s];
        var enter = Math.floor(sec.len * 0.25);
        var hold = Math.floor(sec.len * 0.5);
        var leave = sec.len - enter - hold;
        for (var i = 0; i < sec.len; i++) {
          var frac = i < enter ? (i / Math.max(1, enter)) : (i < enter + hold ? 1 : 1 - ((i - enter - hold) / Math.max(1, leave)));
          var ease = 0.5 - Math.cos(Math.max(0, Math.min(1, frac)) * Math.PI) / 2;
          var curve = sec.curve * curveFlip * ease;
          var dy = sec.hill * Math.sin((i / sec.len) * Math.PI);
          var y1 = curY;
          curY += dy * 14;
          var y2 = curY;

          var props = [];
          // Streetlamps every 9 segments
          if (idx % 9 === 0) {
            props.push({ type: 'lamp', side: -1.16 });
            props.push({ type: 'lamp', side: 1.16 });
          }
          // Glowing Corner Chevron Boards on sharp curves (signals when to Drift!)
          if (Math.abs(curve) >= 3.8 && idx % 6 === 0) {
            props.push({ type: 'chevron', side: curve > 0 ? -1.26 : 1.26, dir: curve > 0 ? 1 : -1 });
          }
          // Skyscrapers & Hong Kong neon signs
          var neonStep = Math.max(4, Math.round(7 / track.neonDensity));
          if (idx % neonStep === 2) {
            var signL = HK_NEON_TEXTS[(idx * 3) % HK_NEON_TEXTS.length];
            props.push({ type: 'building', side: -1.78, h: 1.4 + ((idx * 17) % 10) * 0.14, sign: signL });
          }
          if (idx % neonStep === Math.floor(neonStep / 2)) {
            var signR = HK_NEON_TEXTS[(idx * 5 + 2) % HK_NEON_TEXTS.length];
            props.push({ type: 'building', side: 1.78, h: 1.35 + ((idx * 13) % 10) * 0.15, sign: signR });
          }
          // HK Expressway overhead green gantry every 56 segments
          if (idx > 12 && idx % 56 === 0) {
            props.push({ type: 'gantry', side: 0, text: GANTRY_SIGNS[(idx / 56 | 0) % GANTRY_SIGNS.length] });
          }

          segments.push({
            index: idx,
            z1: idx * SEG_LEN,
            z2: (idx + 1) * SEG_LEN,
            y1: y1,
            y2: y2,
            curve: curve,
            props: props,
            p1: {},
            p2: {},
            clip: VIEW_H
          });
          idx++;
        }
      }
    }
    // Smoothly close elevation loop back to y=0 over last 32 segments
    var closeN = Math.min(32, segments.length);
    var endY = segments[segments.length - 1].y2;
    for (var k = 0; k < closeN; k++) {
      var seg = segments[segments.length - closeN + k];
      var t0 = k / closeN;
      var t1 = (k + 1) / closeN;
      seg.y1 -= endY * t0;
      seg.y2 -= endY * t1;
    }
    trackLen = segments.length * SEG_LEN;
  }

  function randomizeRoadStunts() {
    boostPads = [];
    jumpRamps = [];
    var lanes = [-0.62, 0, 0.62];

    // 22 Randomized Glowing Ground Boost Pads across the 2x track!
    var padCount = 22;
    for (var b = 0; b < padCount; b++) {
      var baseFrac = (b + 0.3 + Math.random() * 0.45) / padCount;
      var zPos = Math.floor(Math.max(SEG_LEN * 10, Math.min(trackLen - SEG_LEN * 8, baseFrac * trackLen)));
      var laneX = lanes[Math.floor(Math.random() * lanes.length)] + (Math.random() - 0.5) * 0.12;
      boostPads.push({ z: zPos, x: laneX, cooldown: 0 });
    }

    // 7 Randomized 360° Aerial Launch Ramps across the 2x track (guaranteed clear of boost pads!)
    var rampCount = 7;
    for (var j = 0; j < rampCount; j++) {
      var rFrac = (j + 0.25 + Math.random() * 0.5) / rampCount;
      var rz = Math.floor(Math.max(SEG_LEN * 14, Math.min(trackLen - SEG_LEN * 12, rFrac * trackLen)));
      var rx = lanes[Math.floor(Math.random() * lanes.length)];
      var clash = false;
      for (var bi = 0; bi < boostPads.length; bi++) {
        if (Math.abs(boostPads[bi].z - rz) < SEG_LEN * 3) { clash = true; break; }
      }
      if (clash) rz = (rz + SEG_LEN * 4) % (trackLen - SEG_LEN * 10);
      jumpRamps.push({ z: rz, x: rx, cooldown: 0 });
    }
  }

  function spawnEntities(track) {
    rivals = [];
    traffic = [];
    pickups = [];
    sparks = [];

    // 5 AI Rival Cat Racers (different drivers & cars!)
    var otherDrivers = DRIVERS.filter(function (d) { return d.id !== selectedDriverId; });
    for (var r = 0; r < 5; r++) {
      var drv = otherDrivers[r % otherDrivers.length] || DRIVERS[r % DRIVERS.length];
      var car = CARS[(r + 1) % CARS.length];
      rivals.push({
        driver: drv,
        car: car,
        z: (r + 1) * 1150,
        totalZ: (r + 1) * 1150,
        x: (r % 2 === 0 ? -0.45 : 0.45),
        targetX: (r % 2 === 0 ? -0.42 : 0.42),
        speed: 9400 + r * 430,
        baseSpeed: 9800 + r * 420,
        steer: 0,
        laneTimer: 1.5 + Math.random() * 2.5
      });
    }

    // HK Night Traffic scaled for 2x track length (Red Taxi, Green Minibus, Double-Decker Bus)
    var tKinds = ['hk_taxi', 'minibus', 'bus'];
    var totalTraffic = Math.round(track.trafficCount * 1.8);
    for (var t = 0; t < totalTraffic; t++) {
      traffic.push({
        kind: tKinds[t % tKinds.length],
        z: Math.floor(((t + 0.5) / totalTraffic) * trackLen),
        x: [-0.62, 0, 0.62][t % 3],
        speed: 3600 + (t % 3) * 950
      });
    }

    // Gold Fish Coins & Nitro Orbs scaled for 2x track length
    var count = 64;
    for (var i = 0; i < count; i++) {
      var isNitro = i % 5 === 2;
      pickups.push({
        kind: isNitro ? 'nitro' : 'coin',
        z: Math.floor(((i + 0.6) / count) * trackLen),
        x: [-0.55, 0, 0.55][(i * 2) % 3],
        cooldown: 0
      });
    }

    randomizeRoadStunts();
  }

  function formatRaceTime(sec) {
    var totalTenth = Math.max(0, Math.floor(sec * 10));
    var tenths = totalTenth % 10;
    var totalSec = Math.floor(totalTenth / 10);
    var mins = Math.floor(totalSec / 60);
    var secs = totalSec % 60;
    return (mins < 10 ? '0' : '') + mins + ':' + (secs < 10 ? '0' : '') + secs + '.' + tenths;
  }

  /* ------------------------------------------------------------------------
     Drawing Helpers & Hong Kong Victoria Harbour Night Skyline
     ------------------------------------------------------------------------ */
  function roundRect(c, x, y, w, h, r) {
    var rad = Math.min(r, w / 2, h / 2);
    c.beginPath();
    c.moveTo(x + rad, y);
    c.arcTo(x + w, y, x + w, y + h, rad);
    c.arcTo(x + w, y + h, x, y + h, rad);
    c.arcTo(x, y + h, x, y, rad);
    c.arcTo(x, y, x + w, y, rad);
    c.closePath();
  }

  /* Preload Photorealistic Seamless Hong Kong Night Panoramas for all 3 Tracks */
  var trackSkyImages = {};
  (function preloadTrackSkyImages() {
    for (var i = 0; i < TRACKS.length; i++) {
      var tr = TRACKS[i];
      if (tr.bgImg) {
        var img = new Image();
        img.src = tr.bgImg;
        trackSkyImages[tr.id] = img;
      }
    }
  })();

  function drawHongKongSkyline(track, horizonY, parallaxOffset) {
    var skyImg = trackSkyImages[track.id];
    if (skyImg && skyImg.complete && skyImg.naturalWidth > 0) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, VIEW_W, horizonY + 14);
      ctx.clip();

      // Deep night sky backdrop above panorama (covers steep downhills seamlessly)
      ctx.fillStyle = track.skyTop;
      ctx.fillRect(0, 0, VIEW_W, horizonY + 14);

      // Anchor seamless photorealistic HK night skyline right onto the 3D road horizon
      var drawH = Math.max(horizonY + 18, Math.round(VIEW_H * 0.54));
      var drawW = Math.max(VIEW_W, Math.round(drawH * (skyImg.naturalWidth / skyImg.naturalHeight)));
      var drawY = Math.round(horizonY + 12 - drawH);
      var xOff = ((parallaxOffset * 0.62) % drawW + drawW) % drawW;

      for (var tx = -xOff; tx < VIEW_W + 2; tx += drawW) {
        ctx.drawImage(skyImg, Math.floor(tx), drawY, drawW + 1, drawH);
      }

      // Subtle cinematic contrast veil so foreground cars, coins, ramps & HUD pop crisply
      var veil = ctx.createLinearGradient(0, 0, 0, horizonY + 14);
      veil.addColorStop(0, 'rgba(4, 8, 18, 0.34)');
      veil.addColorStop(0.28, 'rgba(5, 10, 22, 0.10)');
      veil.addColorStop(0.84, 'rgba(6, 11, 24, 0.14)');
      veil.addColorStop(1, 'rgba(8, 14, 28, 0.72)');
      ctx.fillStyle = veil;
      ctx.fillRect(0, 0, VIEW_W, horizonY + 14);

      ctx.restore();
      return;
    }

    var sg = ctx.createLinearGradient(0, 0, 0, horizonY);
    sg.addColorStop(0, track.skyTop);
    sg.addColorStop(0.58, track.skyMid);
    sg.addColorStop(1, track.skyHorizon);
    ctx.fillStyle = sg;
    ctx.fillRect(0, 0, VIEW_W, horizonY + 12);

    // Twinkling stars
    ctx.fillStyle = 'rgba(255, 250, 230, 0.72)';
    for (var st = 0; st < 28; st++) {
      var sx = ((st * 137 + parallaxOffset * 0.08) % VIEW_W + VIEW_W) % VIEW_W;
      var sy = 24 + (st * 67) % Math.max(80, horizonY - 190);
      var sr = 1.2 + Math.sin(animTime * 2.4 + st) * 0.7;
      ctx.beginPath(); ctx.arc(sx, sy, Math.max(0.5, sr), 0, Math.PI * 2); ctx.fill();
    }

    // Glowing Crescent Moon over Victoria Peak
    var moonX = ((620 + parallaxOffset * 0.05) % VIEW_W + VIEW_W) % VIEW_W;
    ctx.save();
    var mg = ctx.createRadialGradient(moonX, 118, 10, moonX, 118, 66);
    mg.addColorStop(0, 'rgba(254, 240, 138, 0.42)');
    mg.addColorStop(1, 'rgba(254, 240, 138, 0)');
    ctx.fillStyle = mg;
    ctx.beginPath(); ctx.arc(moonX, 118, 66, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fef3c7';
    ctx.beginPath(); ctx.arc(moonX, 118, 24, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = track.skyTop;
    ctx.beginPath(); ctx.arc(moonX + 10, 112, 21, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    // Distant Victoria Peak / Lion Rock Mountain Silhouette
    var pOff = ((parallaxOffset * 0.35) % VIEW_W + VIEW_W) % VIEW_W;
    ctx.fillStyle = '#091224';
    ctx.beginPath();
    ctx.moveTo(0, horizonY);
    for (var mx = -VIEW_W; mx <= VIEW_W * 2; mx += 130) {
      var px = mx - pOff;
      var peakH = 85 + Math.sin(mx * 0.008) * 44 + Math.cos(mx * 0.017) * 28;
      ctx.lineTo(px, horizonY - peakH);
    }
    ctx.lineTo(VIEW_W, horizonY);
    ctx.closePath();
    ctx.fill();

    // Iconic Hong Kong Victoria Harbour Skyscrapers (Repeating panoramic strip)
    var bOff = ((parallaxOffset * 0.7) % 900 + 900) % 900;
    for (var rep = -1; rep <= 1; rep++) {
      var baseX = rep * 900 - bOff;

      // 1. Two IFC (Tall tapering glass skyscraper with lit vertical fins)
      drawSkyscraper(baseX + 80, horizonY, 74, 246, '#0f213d', '#38bdf8', 'ifc');

      // 2. Mid-Levels Apartment Towers
      drawSkyscraper(baseX + 170, horizonY, 54, 152, '#132038', '#fcd34d', 'grid');
      drawSkyscraper(baseX + 236, horizonY, 48, 178, '#101d34', '#f472b6', 'grid');

      // 3. BANK OF CHINA TOWER (Iconic glowing white triangular X-trusses!)
      drawBankOfChina(baseX + 318, horizonY, 78, 265);

      // 4. Hong Kong Observation Wheel (Glowing Cyan Ferris Wheel on harbourfront!)
      var wx = baseX + 455, wy = horizonY - 62;
      ctx.save();
      ctx.strokeStyle = 'rgba(34, 211, 238, 0.78)';
      ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.arc(wx, wy, 42, 0, Math.PI * 2); ctx.stroke();
      ctx.lineWidth = 1.6;
      for (var sp = 0; sp < 8; sp++) {
        var ang = animTime * 0.35 + (Math.PI * 2 * sp) / 8;
        ctx.beginPath(); ctx.moveTo(wx, wy); ctx.lineTo(wx + Math.cos(ang) * 42, wy + Math.sin(ang) * 42); ctx.stroke();
      }
      ctx.restore();

      // 5. Central Plaza & Kowloon Towers
      drawSkyscraper(baseX + 528, horizonY, 64, 220, '#13233f', '#fbbf24', 'spire');
      drawSkyscraper(baseX + 610, horizonY, 58, 165, '#111d36', '#fb7185', 'grid');
      drawSkyscraper(baseX + 684, horizonY, 72, 198, '#0f1c34', '#38bdf8', 'grid');
      drawSkyscraper(baseX + 776, horizonY, 66, 146, '#15223c', '#f59e0b', 'grid');
    }

    // Victoria Harbour Water Strip with Shimmering Neon Reflections!
    var waterH = 38;
    var wg = ctx.createLinearGradient(0, horizonY - waterH, 0, horizonY);
    wg.addColorStop(0, '#09172e');
    wg.addColorStop(1, '#050c1b');
    ctx.fillStyle = wg;
    ctx.fillRect(0, horizonY - waterH, VIEW_W, waterH + 2);

    var refColors = ['#22d3ee', '#fbbf24', '#fb7185', '#f8fafc', '#38bdf8'];
    for (var rf = 0; rf < 26; rf++) {
      var rx = ((rf * 47 - bOff * 0.85) % VIEW_W + VIEW_W) % VIEW_W;
      var rw = 12 + (rf % 4) * 8 + Math.sin(animTime * 4 + rf) * 4;
      var ry = horizonY - waterH + 6 + (rf % 4) * 8;
      ctx.fillStyle = refColors[rf % refColors.length];
      ctx.globalAlpha = 0.24 + Math.sin(animTime * 3.5 + rf) * 0.1;
      ctx.fillRect(rx, ry, rw, 3);
    }
    ctx.globalAlpha = 1;
  }

  function drawSkyscraper(x, baseY, w, h, bodyCol, glowCol, style) {
    if (x + w < -20 || x > VIEW_W + 20) return;
    var topY = baseY - h;
    ctx.fillStyle = bodyCol;
    ctx.fillRect(x, topY, w, h);

    if (style === 'ifc') {
      // Iconic crown fins
      ctx.fillStyle = '#183259';
      ctx.fillRect(x + 8, topY - 18, w - 16, 18);
      ctx.strokeStyle = glowCol;
      ctx.lineWidth = 2;
      ctx.globalAlpha = 0.65;
      for (var fx = x + 10; fx < x + w - 6; fx += 14) {
        ctx.beginPath(); ctx.moveTo(fx, topY - 12); ctx.lineTo(fx, baseY - 38); ctx.stroke();
      }
      ctx.globalAlpha = 1;
    } else if (style === 'spire') {
      ctx.fillStyle = '#1e365c';
      ctx.beginPath(); ctx.moveTo(x + 12, topY); ctx.lineTo(x + w / 2, topY - 34); ctx.lineTo(x + w - 12, topY); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = glowCol; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.moveTo(x + w / 2, topY - 34); ctx.lineTo(x + w / 2, topY - 56); ctx.stroke();
    }

    // Lit Office Windows
    ctx.fillStyle = glowCol;
    ctx.globalAlpha = 0.42;
    for (var wy = topY + 12; wy < baseY - 42; wy += 14) {
      for (var wx = x + 7; wx < x + w - 10; wx += 11) {
        if (((wx + wy) % 7) !== 0) ctx.fillRect(wx, wy, 6, 6);
      }
    }
    ctx.globalAlpha = 1;
  }

  function drawBankOfChina(x, baseY, w, h) {
    if (x + w < -20 || x > VIEW_W + 20) return;
    var topY = baseY - h;
    ctx.save();
    ctx.fillStyle = '#0d1b33';
    ctx.fillRect(x, topY + 46, w, h - 46);
    // Diagonal slanted upper prism
    ctx.beginPath();
    ctx.moveTo(x, topY + 46);
    ctx.lineTo(x + w * 0.55, topY);
    ctx.lineTo(x + w, topY + 46);
    ctx.closePath();
    ctx.fill();
    // Twin roof antennas
    ctx.strokeStyle = '#e0f2fe';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(x + w * 0.35, topY + 18); ctx.lineTo(x + w * 0.35, topY - 26);
    ctx.moveTo(x + w * 0.65, topY + 18); ctx.lineTo(x + w * 0.65, topY - 30);
    ctx.stroke();

    // Signature glowing white geometric X-brace lines of Bank of China Tower!
    ctx.strokeStyle = '#e0f7ff';
    ctx.shadowColor = '#38bdf8';
    ctx.shadowBlur = 10;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(x, baseY - 38); ctx.lineTo(x, topY + 46); ctx.lineTo(x + w * 0.55, topY); ctx.lineTo(x + w, topY + 46); ctx.lineTo(x + w, baseY - 38);
    // X-crosses
    var segH = (h - 84) / 3;
    for (var i = 0; i < 3; i++) {
      var sy0 = topY + 46 + i * segH;
      var sy1 = sy0 + segH;
      ctx.moveTo(x, sy0); ctx.lineTo(x + w, sy1);
      ctx.moveTo(x + w, sy0); ctx.lineTo(x, sy1);
      ctx.moveTo(x, sy0); ctx.lineTo(x + w, sy0);
    }
    ctx.stroke();
    ctx.restore();
  }

  /* ------------------------------------------------------------------------
     3D Projection & Road Renderer
     ------------------------------------------------------------------------ */
  function projectPoint(pt, camX, camY, camZ, worldX, worldY, worldZ) {
    var dz = Math.max(10, worldZ - camZ);
    var scale = CAM_D / dz;
    pt.scale = scale;
    pt.x = Math.round(VIEW_W / 2 + scale * (worldX - camX) * (VIEW_W / 2));
    pt.y = Math.round(VIEW_H * 0.44 - scale * (worldY - camY) * (VIEW_H / 2));
    pt.w = Math.round(scale * ROAD_W * (VIEW_W / 2));
  }

  function drawQuad(x1, y1, w1, x2, y2, w2, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x1 - w1, y1);
    ctx.lineTo(x2 - w2, y2);
    ctx.lineTo(x2 + w2, y2);
    ctx.lineTo(x1 + w1, y1);
    ctx.closePath();
    ctx.fill();
  }

  function drawRoadsideProp(prop, sx, sy, sw, scale) {
    if (scale < 0.00004 || sy > VIEW_H + 140) return;
    ctx.save();
    if (prop.type === 'lamp') {
      var lx = sx + prop.side * sw;
      var lh = Math.max(12, scale * 195000);
      var lw = Math.max(1.5, scale * 4600);
      var armDir = prop.side < 0 ? 1 : -1;
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.moveTo(lx, sy);
      ctx.lineTo(lx, sy - lh);
      ctx.lineTo(lx + armDir * lh * 0.34, sy - lh);
      ctx.stroke();
      // Warm HK tungsten lamp halo
      var bx = lx + armDir * lh * 0.34;
      var by = sy - lh + 2;
      var rad = Math.max(4, lh * 0.16);
      var lg = ctx.createRadialGradient(bx, by, 1, bx, by, rad * 2.2);
      lg.addColorStop(0, 'rgba(255, 232, 163, 0.95)');
      lg.addColorStop(0.4, 'rgba(245, 158, 11, 0.35)');
      lg.addColorStop(1, 'rgba(245, 158, 11, 0)');
      ctx.fillStyle = lg;
      ctx.beginPath(); ctx.arc(bx, by, rad * 2.2, 0, Math.PI * 2); ctx.fill();
    } else if (prop.type === 'building') {
      var bx0 = sx + prop.side * sw;
      var bw = Math.max(14, scale * 145000);
      var bh = Math.max(30, scale * 290000 * prop.h);
      var leftX = prop.side < 0 ? bx0 - bw : bx0;
      ctx.fillStyle = '#0d1527';
      ctx.fillRect(leftX, sy - bh, bw, bh);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.18)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(leftX, sy - bh, bw, bh);

      // Warm lit HK residential flat windows
      if (bw > 22) {
        ctx.fillStyle = 'rgba(253, 224, 71, 0.36)';
        var cols = 3, rows = 5;
        for (var r = 0; r < rows; r++) {
          for (var c = 0; c < cols; c++) {
            if ((r + c) % 2 === 0) {
              ctx.fillRect(leftX + bw * (0.14 + c * 0.28), sy - bh * (0.86 - r * 0.15), bw * 0.16, bh * 0.06);
            }
          }
        }
      }

      // Authentic Hong Kong Cantilevered Neon Sign jutting over the road!
      if (prop.sign && bw > 18) {
        var dir = prop.side < 0 ? 1 : -1;
        var signW = Math.min(220, bw * 1.15);
        var signH = Math.max(14, signW * 0.34);
        var signY = sy - bh * 0.56;
        var signX = prop.side < 0 ? (leftX + bw - 4) : (leftX - signW + 4);
        // Steel brackets
        ctx.strokeStyle = '#475569'; ctx.lineWidth = Math.max(1.5, bw * 0.04);
        ctx.beginPath();
        ctx.moveTo(prop.side < 0 ? leftX + bw : leftX, signY + 4);
        ctx.lineTo(signX + (dir > 0 ? signW * 0.3 : signW * 0.7), signY + 4);
        ctx.stroke();

        ctx.fillStyle = prop.sign.bg;
        ctx.strokeStyle = prop.sign.color;
        ctx.shadowColor = prop.sign.color;
        ctx.shadowBlur = Math.min(18, signH * 0.5);
        ctx.lineWidth = Math.max(1.6, signH * 0.08);
        roundRect(ctx, signX, signY, signW, signH, Math.max(3, signH * 0.18));
        ctx.fill();
        ctx.stroke();

        if (signH >= 16) {
          ctx.fillStyle = prop.sign.color;
          ctx.font = '900 ' + Math.round(signH * 0.52) + 'px "PingFang HK", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(prop.sign.text, signX + signW / 2, signY + signH / 2 + 1);
        }
      }
    } else if (prop.type === 'gantry') {
      // Iconic Hong Kong Expressway Green Overhead Gantry!
      var span = sw * 1.18;
      var gh = Math.max(20, scale * 225000);
      var postW = Math.max(2, scale * 7500);
      ctx.fillStyle = '#475569';
      ctx.fillRect(sx - span - postW, sy - gh, postW, gh);
      ctx.fillRect(sx + span, sy - gh, postW, gh);
      var boardH = Math.max(12, gh * 0.25);
      ctx.fillStyle = '#046c4e'; // Classic HK highway green
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = Math.max(1.5, boardH * 0.08);
      roundRect(ctx, sx - span, sy - gh, span * 2, boardH, Math.max(3, boardH * 0.14));
      ctx.fill(); ctx.stroke();
      if (boardH >= 18) {
        ctx.fillStyle = '#ffffff';
        ctx.font = '800 ' + Math.round(boardH * 0.48) + 'px "PingFang HK", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(prop.text, sx, sy - gh + boardH / 2 + 1);
      }
    } else if (prop.type === 'chevron') {
      // Glowing Yellow/Black Curve Warning Chevron Board on Outside of Sharp Bends!
      var cx = sx + prop.side * sw;
      var cw = Math.max(10, scale * 58000);
      var ch = Math.max(12, scale * 66000);
      var postH = Math.max(6, ch * 0.55);
      ctx.fillStyle = '#64748b';
      ctx.fillRect(cx - cw * 0.1, sy - postH, cw * 0.2, postH);
      var by = sy - postH - ch;
      ctx.fillStyle = '#0f172a';
      ctx.strokeStyle = '#facc15';
      ctx.shadowColor = '#facc15';
      ctx.shadowBlur = Math.min(12, cw * 0.35);
      ctx.lineWidth = Math.max(1.5, cw * 0.08);
      roundRect(ctx, cx - cw / 2, by, cw, ch, Math.max(2, cw * 0.14));
      ctx.fill();
      ctx.stroke();
      // Bright yellow chevron arrow pointing in turn direction
      ctx.fillStyle = '#fde047';
      var d = prop.dir;
      ctx.beginPath();
      ctx.moveTo(cx - d * cw * 0.24, by + ch * 0.2);
      ctx.lineTo(cx + d * cw * 0.04, by + ch * 0.2);
      ctx.lineTo(cx + d * cw * 0.3, by + ch * 0.5);
      ctx.lineTo(cx + d * cw * 0.04, by + ch * 0.8);
      ctx.lineTo(cx - d * cw * 0.24, by + ch * 0.8);
      ctx.lineTo(cx + d * cw * 0.02, by + ch * 0.5);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  /* Preload Real Cat Driver Photo Cutouts (Extensible for any future DRIVERS!) */
  var driverSprites = {};
  (function preloadDriverSprites() {
    for (var i = 0; i < DRIVERS.length; i++) {
      var d = DRIVERS[i];
      if (d.frontImg) {
        var fImg = new Image();
        fImg.src = d.frontImg;
        driverSprites[d.id + '_front'] = fImg;
      }
      if (d.backImg) {
        var bImg = new Image();
        bImg.src = d.backImg;
        driverSprites[d.id + '_back'] = bImg;
      }
    }
  })();

  /* Preload Real Open-Top Car Photo Cutouts (Front & Back for all 4 CARS!) */
  var carSprites = {};
  (function preloadCarSprites() {
    for (var i = 0; i < CARS.length; i++) {
      var c = CARS[i];
      if (c.frontImg) {
        var cf = new Image();
        cf.src = c.frontImg;
        carSprites[c.id + '_front'] = cf;
      }
      if (c.backImg) {
        var cb = new Image();
        cb.src = c.backImg;
        carSprites[c.id + '_back'] = cb;
      }
    }
  })();

  /* ------------------------------------------------------------------------
     THE STAR: Open-Top Car + Visible Cat Driver (HEAD & BACK!) Renderer
     Works in BOTH Race Chase-Cam (back view) AND Garage (back OR front flip!)
     ------------------------------------------------------------------------ */
  function drawDriverInCockpit(driver, cx, cy, scale, steerLean, speedRatio, showFront) {
    ctx.save();
    ctx.translate(cx + steerLean * 14 * scale, cy);
    ctx.rotate(steerLean * 0.16);
    ctx.scale(scale, scale);

    var wind = Math.sin(animTime * (9 + speedRatio * 20)) * (4 + speedRatio * 10);
    var headBob = Math.sin(animTime * (6 + speedRatio * 10)) * 1.6;

    // Render Real Photorealistic Cat Cutout when available for this driver!
    var photoImg = driverSprites[driver.id + (showFront ? '_front' : '_back')];
    if (photoImg && photoImg.complete && photoImg.naturalWidth > 0) {
      var dh = driver.photoH || 128;
      var dw = dh * (photoImg.naturalWidth / photoImg.naturalHeight);
      var bottomY = (driver.photoBottomY !== undefined ? driver.photoBottomY : 22) + headBob;
      ctx.save();
      ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
      ctx.shadowBlur = 10;
      ctx.shadowOffsetY = 4;
      ctx.drawImage(photoImg, -dw / 2, bottomY - dh, dw, dh);
      ctx.restore();
      ctx.restore();
      return;
    }

    // 1. Driver's Shoulders & Upper Back (Clearly visible above the open-top seat!)
    ctx.fillStyle = driver.jacket;
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-40, 26);
    ctx.quadraticCurveTo(-44, -14, -22, -24);
    ctx.lineTo(22, -24);
    ctx.quadraticCurveTo(44, -14, 40, 26);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Racing stripe down the back of jacket
    ctx.fillStyle = driver.jacketTrim;
    ctx.fillRect(-7, -23, 14, 46);

    // 2. Flowing Back Accessories (Cape / Scarf / Headband Tails / Curly Tail!)
    if (!showFront) {
      if (driver.curlyTail) {
        // 隨貓隨影's iconic curly yellow tail peeking cheerfully over the seat!
        var twag = Math.sin(animTime * 8) * 6;
        ctx.strokeStyle = driver.tailColor;
        ctx.lineWidth = 11;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(14, 4);
        ctx.bezierCurveTo(46 + twag, 8, 56 + twag, -26, 36 + twag * 0.5, -24);
        ctx.stroke();
        ctx.strokeStyle = driver.outline;
        ctx.lineWidth = 2.4;
        ctx.stroke();
      }

      if (driver.accessory === 'cape') {
        // 勇者奶黃包's billowing crimson hero cape!
        ctx.fillStyle = driver.accColor;
        ctx.strokeStyle = '#7f1d1d';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(-26, -20);
        ctx.lineTo(26, -20);
        ctx.quadraticCurveTo(44 + wind * 0.8, 6, 36 + wind, 34 + Math.abs(wind) * 0.25);
        ctx.quadraticCurveTo(wind * 0.5, 24, -36 + wind * 0.7, 34 + Math.abs(wind) * 0.2);
        ctx.quadraticCurveTo(-44 + wind * 0.5, 6, -26, -20);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Gold cape clasp & trim
        ctx.strokeStyle = driver.accAccent;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(-31 + wind * 0.6, 26);
        ctx.quadraticCurveTo(wind * 0.4, 19, 31 + wind * 0.85, 26);
        ctx.stroke();
      } else if (driver.accessory === 'scarf') {
        ctx.fillStyle = driver.accColor;
        roundRect(ctx, -28, -28, 56, 14, 7); ctx.fill();
        ctx.beginPath();
        ctx.moveTo(8, -18);
        ctx.quadraticCurveTo(28 + wind, -6, 36 + wind * 1.4, 18);
        ctx.lineTo(20 + wind * 1.1, 22);
        ctx.quadraticCurveTo(14 + wind * 0.5, 2, 0, -14);
        ctx.closePath(); ctx.fill();
      } else if (driver.accessory === 'ribbon') {
        ctx.fillStyle = driver.accColor;
        roundRect(ctx, -24, -26, 48, 10, 5); ctx.fill();
        ctx.beginPath(); ctx.moveTo(0, -21); ctx.lineTo(-18 + wind * 0.5, 6); ctx.lineTo(-6 + wind * 0.4, 8); ctx.closePath(); ctx.fill();
        ctx.beginPath(); ctx.moveTo(0, -21); ctx.lineTo(18 + wind * 0.6, 6); ctx.lineTo(6 + wind * 0.5, 8); ctx.closePath(); ctx.fill();
        ctx.fillStyle = driver.accAccent;
        ctx.beginPath(); ctx.arc(0, -20, 6, 0, Math.PI * 2); ctx.fill();
      }
    }

    // 3. Cat Head (Back view OR Front inspection view!)
    var hy = -54 + headBob;
    var earLCol = showFront ? driver.earBack : driver.earBack;
    var earRCol = driver.earBackRight || driver.earBack;

    // Ears
    ctx.lineWidth = 3;
    ctx.strokeStyle = driver.outline;
    ctx.fillStyle = earLCol;
    ctx.beginPath();
    ctx.moveTo(-34, hy - 8); ctx.lineTo(-30, hy - 44); ctx.lineTo(-6, hy - 26); ctx.closePath();
    ctx.fill(); ctx.stroke();

    ctx.fillStyle = earRCol;
    ctx.beginPath();
    ctx.moveTo(34, hy - 8); ctx.lineTo(30, hy - 44); ctx.lineTo(6, hy - 26); ctx.closePath();
    ctx.fill(); ctx.stroke();

    // Inner ears visible on front view (or glimpsed slightly when leaning sharply!)
    if (showFront && driver.id !== 'chuicat') {
      ctx.fillStyle = driver.earInner;
      ctx.beginPath(); ctx.moveTo(-28, hy - 12); ctx.lineTo(-26, hy - 35); ctx.lineTo(-12, hy - 23); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(28, hy - 12); ctx.lineTo(26, hy - 35); ctx.lineTo(12, hy - 23); ctx.closePath(); ctx.fill();
    }

    // Round Fluffy Cat Head
    var hg = ctx.createRadialGradient(-8, hy - 10, 6, 0, hy, 42);
    hg.addColorStop(0, driver.fur);
    hg.addColorStop(1, driver.furShade);
    ctx.fillStyle = hg;
    ctx.strokeStyle = driver.outline;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.ellipse(0, hy, 39, 34, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Back-of-head markings (Calico patches / Tuxedo neck / Soft fur tufts!)
    if (driver.calico) {
      ctx.fillStyle = '#e58840';
      ctx.beginPath(); ctx.arc(-18, hy - 12, 15, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#3f2e22';
      ctx.beginPath(); ctx.arc(19, hy - 4, 13, 0, Math.PI * 2); ctx.fill();
    } else if (driver.tuxedo && showFront) {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.ellipse(0, hy + 14, 21, 14, 0, 0, Math.PI * 2); ctx.fill();
    }

    // 隨貓隨影's Red Martial Headband wrapped cleanly around the head (with twin fluttering ribbons in back!)
    if (driver.accessory === 'headband') {
      ctx.fillStyle = driver.accColor;
      roundRect(ctx, -38, hy - 18, 76, 11, 5); ctx.fill();
      if (!showFront) {
        // Knot + twin fluttering headband ribbons trailing in the wind!
        ctx.fillStyle = '#b91c1c';
        ctx.beginPath(); ctx.arc(0, hy - 12, 7.5, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = driver.accColor;
        ctx.lineWidth = 7;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-2, hy - 11);
        ctx.quadraticCurveTo(-18 + wind * 0.9, hy + 6, -28 + wind * 1.4, hy + 24);
        ctx.moveTo(2, hy - 11);
        ctx.quadraticCurveTo(18 + wind, hy + 6, 30 + wind * 1.5, hy + 22);
        ctx.stroke();
      }
    }

    // Subtle side whiskers visible even from behind!
    ctx.strokeStyle = driver.id === 'chuicat' ? '#161413' : 'rgba(75, 58, 46, 0.72)';
    ctx.lineWidth = driver.id === 'chuicat' ? 2.4 : 1.8;
    for (var w = -1; w <= 1; w++) {
      ctx.beginPath(); ctx.moveTo(-34, hy + 4 + w * 5); ctx.lineTo(-49, hy + 3 + w * 7); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(34, hy + 4 + w * 5); ctx.lineTo(49, hy + 3 + w * 7); ctx.stroke();
    }

    if (showFront) {
      // Cute Front Face (When user clicks 🔄 正面 in Garage!)
      if (driver.thickBrows) {
        // 隨貓隨影's iconic thick bold straight black eyebrows!
        ctx.strokeStyle = '#141211'; ctx.lineWidth = 6; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(-24, hy - 10); ctx.lineTo(-7, hy - 10); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(7, hy - 10); ctx.lineTo(24, hy - 10); ctx.stroke();
        // Solid dot eyes
        ctx.fillStyle = '#141211';
        ctx.beginPath(); ctx.arc(-15, hy + 1, 4.5, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(15, hy + 1, 4.5, 0, Math.PI * 2); ctx.fill();
      } else {
        // Expressive glossy eyes with catchlights
        ctx.fillStyle = driver.eyeColor;
        ctx.beginPath(); ctx.ellipse(-14, hy + 1, 7, 7.5, 0, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(14, hy + 1, 7, 7.5, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#111827';
        ctx.beginPath(); ctx.ellipse(-14, hy + 1, 3.8, 5.2, 0, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(14, hy + 1, 3.8, 5.2, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(-16.5, hy - 2, 2.2, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(11.5, hy - 2, 2.2, 0, Math.PI * 2); ctx.fill();
      }
      // Nose & :3 mouth
      ctx.fillStyle = driver.id === 'chuicat' ? '#141211' : '#f197a9';
      ctx.beginPath(); ctx.ellipse(0, hy + 9, 4, 3, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#291e17'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(-4.5, hy + 14, 4.5, 0.1, Math.PI - 0.1); ctx.stroke();
      ctx.beginPath(); ctx.arc(4.5, hy + 14, 4.5, 0.1, Math.PI - 0.1); ctx.stroke();
    } else {
      // Back-of-head soft fur highlight & cute steering glance!
      ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
      ctx.beginPath(); ctx.ellipse(-10, hy - 14, 14, 7, -0.35, 0, Math.PI * 2); ctx.fill();

      // When turning hard, catch a cute 3/4 peek of cheek/brow on the turn side!
      if (Math.abs(steerLean) > 0.32) {
        var side = steerLean > 0 ? 1 : -1;
        if (driver.thickBrows) {
          ctx.strokeStyle = '#141211'; ctx.lineWidth = 4.5;
          ctx.beginPath(); ctx.moveTo(side * 24, hy - 6); ctx.lineTo(side * 34, hy - 6); ctx.stroke();
        }
        ctx.fillStyle = 'rgba(244, 114, 182, 0.45)';
        ctx.beginPath(); ctx.ellipse(side * 30, hy + 8, 5, 3, 0, 0, Math.PI * 2); ctx.fill();
      }
    }

    ctx.restore();
  }

  function drawVehicleWithDriver(car, driver, cx, cy, scale, steer, speedRatio, boosting, showFront) {
    ctx.save();
    var bounce = Math.sin(animTime * (14 + speedRatio * 20)) * (1.2 + speedRatio * 2.2) * scale;
    ctx.translate(cx, cy + bounce);
    ctx.rotate(steer * 0.065);
    ctx.scale(scale, scale);

    // Wet neon ground underglow & shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.52)';
    ctx.beginPath(); ctx.ellipse(0, 52, 118, 22, 0, 0, Math.PI * 2); ctx.fill();
    var glowCol = boosting ? 'rgba(34, 211, 238, 0.45)' : 'rgba(230, 57, 70, 0.24)';
    var ug = ctx.createRadialGradient(0, 48, 12, 0, 48, 116);
    ug.addColorStop(0, glowCol);
    ug.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = ug;
    ctx.beginPath(); ctx.ellipse(0, 48, 116, 28, 0, 0, Math.PI * 2); ctx.fill();

    // Render Photorealistic Open-Top Car Cutout with 2-Pass True-Depth Cockpit Occlusion!
    var carPhoto = carSprites[car.id + (showFront ? '_front' : '_back')];
    if (carPhoto && carPhoto.complete && carPhoto.naturalWidth > 0) {
      var cw = car.photoW || 226;
      var ch = cw * (carPhoto.naturalHeight / carPhoto.naturalWidth);
      var cBottom = car.bottomY !== undefined ? car.bottomY : 60;
      var cTop = cBottom - ch;
      var splitFrac = showFront ? (car.frontSplit || 0.34) : (car.backSplit || 0.36);
      var srcSplitY = Math.round(carPhoto.naturalHeight * splitFrac);
      var dstSplitH = ch * splitFrac;

      // Pass 1: Upper open-top windshield / mirrors / cabin behind the cat driver
      ctx.drawImage(
        carPhoto,
        0, 0, carPhoto.naturalWidth, srcSplitY,
        -cw / 2, cTop, cw, dstSplitH + 0.6
      );

      // Pass 2: Real Cat Driver seated naturally inside the open-top cockpit!
      var catY = showFront
        ? (car.frontCatY !== undefined ? car.frontCatY : -42)
        : (car.backCatY !== undefined ? car.backCatY : -46);
      drawDriverInCockpit(driver, 0, catY, 0.86, steer, speedRatio, showFront);

      // Pass 3: Solid lower rear deck/spoiler/taillights OR front hood/grille in front of cat's lower torso!
      ctx.drawImage(
        carPhoto,
        0, srcSplitY, carPhoto.naturalWidth, carPhoto.naturalHeight - srcSplitY,
        -cw / 2, cTop + dstSplitH, cw, ch - dstSplitH
      );

      // Pass 4: Roaring Twin Nitro Exhaust Jets (Rear) or Headlight Floor Glow (Front)
      if (!showFront) {
        if (boosting || speedRatio > 0.72) {
          var exList = car.exhaustX || [-44, 44];
          var exY = car.exhaustY !== undefined ? car.exhaustY : 46;
          var fLen = boosting ? (56 + Math.random() * 32) : (12 + Math.random() * 9);
          if (boosting) {
            ctx.save();
            var gR = ctx.createRadialGradient(0, exY + 14, 8, 0, exY + 14, 102);
            gR.addColorStop(0, 'rgba(34, 211, 238, 0.58)');
            gR.addColorStop(0.5, 'rgba(56, 189, 248, 0.22)');
            gR.addColorStop(1, 'rgba(56, 189, 248, 0)');
            ctx.fillStyle = gR;
            ctx.beginPath(); ctx.ellipse(0, exY + 14, 98, 36, 0, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
          }
          for (var ei = 0; ei < exList.length; ei++) {
            var ex = exList[ei];
            var hW = boosting ? 11 : 6.5;
            var jg = ctx.createLinearGradient(ex, exY, ex, exY + fLen);
            jg.addColorStop(0, '#ffffff');
            jg.addColorStop(0.28, boosting ? '#67e8f9' : '#fbbf24');
            jg.addColorStop(0.68, boosting ? 'rgba(14,165,233,0.78)' : 'rgba(249,115,22,0.55)');
            jg.addColorStop(1, boosting ? 'rgba(56,189,248,0)' : 'rgba(239,68,68,0)');
            ctx.fillStyle = jg;
            ctx.beginPath();
            ctx.moveTo(ex - hW, exY);
            ctx.lineTo(ex + hW, exY);
            ctx.lineTo(ex, exY + fLen);
            ctx.closePath();
            ctx.fill();
            if (boosting) {
              ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
              ctx.beginPath();
              ctx.moveTo(ex - 4.5, exY);
              ctx.lineTo(ex + 4.5, exY);
              ctx.lineTo(ex, exY + fLen * 0.52);
              ctx.closePath();
              ctx.fill();
            }
          }
        }
      } else {
        // Warm headlight beams glowing onto the wet harbour pier floor in Garage front preview
        [-68, 68].forEach(function (hx) {
          var bm = ctx.createRadialGradient(hx, 30, 4, hx, 52, 54);
          bm.addColorStop(0, 'rgba(254, 249, 195, 0.36)');
          bm.addColorStop(1, 'rgba(254, 249, 195, 0)');
          ctx.fillStyle = bm;
          ctx.beginPath(); ctx.arc(hx, 46, 48, 0, Math.PI * 2); ctx.fill();
        });
      }

      ctx.restore();
      return;
    }

    // Rear Tires (wider for GT & Kart!)
    var tireW = car.style === 'kart' ? 34 : 30;
    var tireX = car.style === 'kart' ? 88 : 80;
    ctx.fillStyle = '#0f172a';
    roundRect(ctx, -tireX - tireW / 2, 10, tireW, 46, 8); ctx.fill();
    roundRect(ctx, tireX - tireW / 2, 10, tireW, 46, 8); ctx.fill();
    // Tire tread animation
    ctx.strokeStyle = '#334155'; ctx.lineWidth = 2.5;
    var treadShift = (animTime * (20 + speedRatio * 140)) % 12;
    for (var ty = 14 + treadShift; ty < 52; ty += 12) {
      ctx.beginPath();
      ctx.moveTo(-tireX - tireW / 2 + 4, ty); ctx.lineTo(-tireX + tireW / 2 - 4, ty);
      ctx.moveTo(tireX - tireW / 2 + 4, ty); ctx.lineTo(tireX + tireW / 2 - 4, ty);
      ctx.stroke();
    }

    // Open-Top Windshield Frame (seen ahead of driver in back view, behind in front view)
    if (!showFront) {
      ctx.strokeStyle = 'rgba(186, 230, 253, 0.55)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(-64, -22); ctx.lineTo(-54, -56); ctx.lineTo(54, -56); ctx.lineTo(64, -22);
      ctx.stroke();
      ctx.fillStyle = 'rgba(56, 189, 248, 0.14)';
      ctx.fill();
    }

    // Seat Bucket Backrest (sculpted low so driver's head & upper back are prominently visible!)
    ctx.fillStyle = '#1e293b';
    roundRect(ctx, -46, -24, 92, 42, 14); ctx.fill();

    // DRAW THE CAT DRIVER (HEAD & BACK!) right inside the open cockpit!
    drawDriverInCockpit(driver, 0, -20, 0.94, steer, speedRatio, showFront);

    // Car Rear / Front Bodywork by Style
    var bg = ctx.createLinearGradient(0, -22, 0, 44);
    bg.addColorStop(0, car.bodyColor);
    bg.addColorStop(1, car.bodyDark);

    if (car.style === 'taxi') {
      // Iconic HK Red Taxi Convertible Roadster!
      ctx.fillStyle = bg;
      ctx.strokeStyle = '#450a0a'; ctx.lineWidth = 3;
      roundRect(ctx, -90, -14, 180, 56, 14); ctx.fill(); ctx.stroke();
      // Classic silver/white HK taxi lower trim stripe
      ctx.fillStyle = car.trimColor;
      ctx.fillRect(-88, 18, 176, 12);
      // Rollbar with glowing TAXI sign
      ctx.fillStyle = '#fde047';
      ctx.shadowColor = '#facc15'; ctx.shadowBlur = 12;
      roundRect(ctx, showFront ? -26 : 42, -32, showFront ? 52 : 44, 16, 5); ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#111827';
      ctx.font = '900 10px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('TAXI', showFront ? 0 : 64, -20);
      if (showFront) {
        // Classic chrome front radiator grille
        ctx.fillStyle = '#1e293b';
        ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 2;
        roundRect(ctx, -38, -4, 76, 16, 4); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 1.5;
        for (var gx = -26; gx <= 26; gx += 13) {
          ctx.beginPath(); ctx.moveTo(gx, -3); ctx.lineTo(gx, 11); ctx.stroke();
        }
      }
    } else if (car.style === 'gt') {
      // Sleek Wide Mong Kok Neon GT Spyder
      ctx.fillStyle = bg;
      ctx.strokeStyle = '#082f49'; ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-98, 38); ctx.lineTo(-92, -8); ctx.lineTo(-64, -18);
      ctx.lineTo(64, -18); ctx.lineTo(92, -8); ctx.lineTo(98, 38);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      // Carbon front splitter OR rear diffuser
      ctx.fillStyle = '#0f172a';
      roundRect(ctx, -78, 18, 156, 22, 6); ctx.fill();
      if (!showFront) {
        // Low GT Rear Wing (rear view only)
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(-62, -26, 8, 18);
        ctx.fillRect(54, -26, 8, 18);
        ctx.fillStyle = car.accentColor;
        roundRect(ctx, -104, -30, 208, 10, 4); ctx.fill();
      } else {
        // Aggressive front hood vents & cyan aero lip
        ctx.fillStyle = '#082f49';
        roundRect(ctx, -34, -10, 68, 16, 6); ctx.fill();
        ctx.fillStyle = car.accentColor;
        roundRect(ctx, -96, 34, 192, 6, 3); ctx.fill();
      }
    } else if (car.style === 'van') {
      // Hong Kong Red Minibus Chopped Open-Top Turbo!
      ctx.fillStyle = bg;
      ctx.strokeStyle = '#78350f'; ctx.lineWidth = 3;
      roundRect(ctx, -88, -18, 176, 62, 12); ctx.fill(); ctx.stroke();
      // Signature red HK minibus waist stripe
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(-87, 4, 174, 14);
      // Destination plaque (center front in front view, corner in back view)
      ctx.fillStyle = '#ffffff';
      roundRect(ctx, showFront ? -34 : -80, -32, showFront ? 68 : 54, 16, 4); ctx.fill();
      ctx.fillStyle = '#dc2626';
      ctx.font = '900 9.5px "PingFang HK", sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('旺角→中環', showFront ? 0 : -53, -21);
      if (showFront) {
        ctx.fillStyle = '#334155';
        roundRect(ctx, -36, -6, 72, 10, 3); ctx.fill();
      }
    } else {
      // Formula Cat Kart — compact cowling exposing max driver!
      ctx.fillStyle = bg;
      ctx.strokeStyle = '#78350f'; ctx.lineWidth = 3;
      roundRect(ctx, -64, -8, 128, 48, 16); ctx.fill(); ctx.stroke();
      // Exposed metallic axle & wing/pipes
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(-86, 22, 172, 8);
      ctx.fillStyle = showFront ? car.accentColor : '#e2e8f0';
      roundRect(ctx, showFront ? -84 : -44, showFront ? 32 : -2, showFront ? 168 : 88, showFront ? 9 : 12, 5); ctx.fill();
    }

    // Glowing Tail Lights (or Headlights + Cute Paws on Steering Wheel when in Front View!)
    if (!showFront) {
      ctx.save();
      ctx.shadowColor = '#ef4444'; ctx.shadowBlur = 16;
      ctx.fillStyle = '#ff3b4e';
      roundRect(ctx, -82, 0, 32, 12, 4); ctx.fill();
      roundRect(ctx, 50, 0, 32, 12, 4); ctx.fill();
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(-78, 3, 10, 6);
      ctx.fillRect(68, 3, 10, 6);
      ctx.restore();

      // Hong Kong Yellow Rear License Plate!
      ctx.fillStyle = '#facc15';
      ctx.strokeStyle = '#1e293b'; ctx.lineWidth = 2;
      roundRect(ctx, -32, 12, 64, 20, 4); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#0f172a';
      ctx.font = '900 12px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(car.plate, 0, 26);

      // Twin Exhaust Pipes + Roaring Nitro Flames!
      ctx.fillStyle = '#334155';
      ctx.beginPath(); ctx.arc(-44, 38, 7, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(44, 38, 7, 0, Math.PI * 2); ctx.fill();

      if (boosting || speedRatio > 0.72) {
        var flameLen = boosting ? (54 + Math.random() * 30) : (10 + Math.random() * 8);
        if (boosting) {
          ctx.save();
          var glowR = ctx.createRadialGradient(0, 56, 8, 0, 56, 98);
          glowR.addColorStop(0, 'rgba(34, 211, 238, 0.55)');
          glowR.addColorStop(0.5, 'rgba(56, 189, 248, 0.22)');
          glowR.addColorStop(1, 'rgba(56, 189, 248, 0)');
          ctx.fillStyle = glowR;
          ctx.beginPath(); ctx.ellipse(0, 56, 96, 36, 0, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        }
        [-44, 44].forEach(function (ex) {
          var halfW = boosting ? 11.5 : 7;
          var fg = ctx.createLinearGradient(ex, 38, ex, 38 + flameLen);
          fg.addColorStop(0, '#ffffff');
          fg.addColorStop(0.28, boosting ? '#67e8f9' : '#fbbf24');
          fg.addColorStop(0.68, boosting ? 'rgba(14,165,233,0.75)' : 'rgba(249,115,22,0.55)');
          fg.addColorStop(1, boosting ? 'rgba(56,189,248,0)' : 'rgba(239,68,68,0)');
          ctx.fillStyle = fg;
          ctx.beginPath();
          ctx.moveTo(ex - halfW, 38);
          ctx.lineTo(ex + halfW, 38);
          ctx.lineTo(ex, 38 + flameLen);
          ctx.closePath();
          ctx.fill();
          if (boosting) {
            ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
            ctx.beginPath();
            ctx.moveTo(ex - 5, 38);
            ctx.lineTo(ex + 5, 38);
            ctx.lineTo(ex, 38 + flameLen * 0.52);
            ctx.closePath();
            ctx.fill();
          }
        });
      }
    } else {
      // Soft glowing headlight cones on the pier floor
      [-66, 66].forEach(function (hx) {
        var beam = ctx.createRadialGradient(hx, 16, 4, hx, 38, 52);
        beam.addColorStop(0, 'rgba(254, 249, 195, 0.42)');
        beam.addColorStop(1, 'rgba(254, 249, 195, 0)');
        ctx.fillStyle = beam;
        ctx.beginPath(); ctx.arc(hx, 34, 46, 0, Math.PI * 2); ctx.fill();
      });
      // Glowing White/Amber Headlights
      ctx.save();
      ctx.shadowColor = '#fef08a'; ctx.shadowBlur = 18;
      ctx.fillStyle = '#fef9c3';
      roundRect(ctx, -82, 0, 32, 13, 5); ctx.fill();
      roundRect(ctx, 50, 0, 32, 13, 5); ctx.fill();
      ctx.restore();
      // Mini Steering Wheel (add cartoon paws only for vector-drawn drivers)
      ctx.strokeStyle = '#1e293b'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(0, -16, 15, Math.PI, Math.PI * 2); ctx.stroke();
      if (!driver.frontImg) {
        ctx.fillStyle = driver.fur;
        ctx.strokeStyle = driver.outline; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(-15, -16, 7.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.arc(15, -16, 7.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
      // White HK Front License Plate
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#1e293b'; ctx.lineWidth = 2;
      roundRect(ctx, -32, 16, 64, 19, 4); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#0f172a';
      ctx.font = '900 12px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(car.plate, 0, 30);
    }

    ctx.restore();
  }

  /* Hong Kong Traffic Vehicle Renderer (Red Taxi, Green Minibus, Double-Decker Bus) */
  function drawTrafficVehicle(tr, sx, sy, scale) {
    var s = scale * 1250;
    if (s < 0.08) return;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.scale(s, s);
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.beginPath(); ctx.ellipse(0, 6, 86, 16, 0, 0, Math.PI * 2); ctx.fill();

    if (tr.kind === 'bus') {
      // Iconic Hong Kong Double-Decker Bus (KMB Champagne/Red!)
      ctx.fillStyle = '#b91c1c';
      roundRect(ctx, -74, -184, 148, 184, 14); ctx.fill();
      ctx.fillStyle = '#f5e6c8';
      ctx.fillRect(-74, -100, 148, 30);
      // Upper & lower rear windows
      ctx.fillStyle = '#1e293b';
      roundRect(ctx, -60, -168, 120, 52, 8); ctx.fill();
      roundRect(ctx, -60, -60, 120, 32, 6); ctx.fill();
      // Route LED board
      ctx.fillStyle = '#fbbf24';
      ctx.font = '900 18px monospace'; ctx.textAlign = 'center';
      ctx.fillText('968', 0, -134);
    } else if (tr.kind === 'minibus') {
      // Hong Kong Green/Cream Public Light Bus
      ctx.fillStyle = '#fef3c7';
      roundRect(ctx, -66, -118, 132, 118, 14); ctx.fill();
      ctx.fillStyle = '#15803d';
      ctx.fillRect(-66, -118, 132, 26);
      ctx.fillRect(-66, -54, 132, 14);
      ctx.fillStyle = '#1e293b';
      roundRect(ctx, -52, -84, 104, 26, 6); ctx.fill();
    } else {
      // Classic HK Red Taxi
      ctx.fillStyle = '#dc2626';
      roundRect(ctx, -72, -62, 144, 62, 12); ctx.fill();
      ctx.fillStyle = '#e2e8f0';
      roundRect(ctx, -56, -98, 112, 40, 12); ctx.fill();
      ctx.fillStyle = '#1e293b';
      roundRect(ctx, -46, -90, 92, 26, 6); ctx.fill();
      ctx.fillStyle = '#fde047';
      roundRect(ctx, -20, -110, 40, 12, 4); ctx.fill();
    }
    // Tail lights
    ctx.fillStyle = '#ff3b4e';
    ctx.fillRect(-64, -22, 22, 10);
    ctx.fillRect(42, -22, 22, 10);
    ctx.restore();
  }

  /* 3D Pickup Renderer (Gold Fish Coin or Cyan Nitro Cell) */
  function drawPickup(pk, sx, sy, scale) {
    var s = scale * 1250;
    if (s < 0.08) return;
    ctx.save();
    var bob = Math.sin(animTime * 6 + pk.z * 0.01) * 14 * s;
    ctx.translate(sx, sy - 38 * s + bob);
    ctx.scale(s, s);
    var col = pk.kind === 'nitro' ? '#22d3ee' : '#facc15';
    var rg = ctx.createRadialGradient(0, 0, 4, 0, 0, 36);
    rg.addColorStop(0, col);
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rg;
    ctx.beginPath(); ctx.arc(0, 0, 36, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = pk.kind === 'nitro' ? '#0891b2' : '#d97706';
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 0, 22, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.font = '900 22px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(pk.kind === 'nitro' ? '⚡' : '🐟', 0, 1);
    ctx.restore();
  }

  /* 3D Ground Boost Pad Renderer (Glowing Animated Neon Chevrons on Asphalt!) */
  function drawRoadBoostPad(pad, sx, sy, sw, scale) {
    var s = scale * 1250;
    if (s < 0.06) return;
    var w = Math.max(14, sw * 0.32);
    var h = Math.max(8, 34 * s);
    ctx.save();
    ctx.translate(sx, sy);
    // Perspective neon trapezoid flat on the road
    var topW = w * 0.72;
    ctx.fillStyle = 'rgba(6, 182, 212, 0.28)';
    ctx.strokeStyle = '#22d3ee';
    ctx.shadowColor = '#22d3ee';
    ctx.shadowBlur = Math.min(18, 16 * s);
    ctx.lineWidth = Math.max(1.5, 3 * s);
    ctx.beginPath();
    ctx.moveTo(-w, 0);
    ctx.lineTo(-topW, -h);
    ctx.lineTo(topW, -h);
    ctx.lineTo(w, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Animated glowing forward chevrons (>>>)
    var pulse = (animTime * 6) % 1;
    for (var c = 0; c < 3; c++) {
      var frac = ((c / 3) + pulse) % 1;
      var cy = -frac * h;
      var cw = (w * (1 - frac * 0.28)) * 0.62;
      var ch = Math.max(3, h * 0.22);
      ctx.strokeStyle = c === 1 ? '#fde047' : '#a5f3fc';
      ctx.lineWidth = Math.max(1.5, 4 * s);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-cw, cy);
      ctx.lineTo(0, cy - ch);
      ctx.lineTo(cw, cy);
      ctx.stroke();
    }
    ctx.restore();
  }

  /* 3D Aerial 360° Stunt Launch Ramp Renderer (Bold Glowing Neon Orange-Gold Wedge!) */
  function drawLaunchRamp(ramp, sx, sy, sw, scale) {
    var s = scale * 1250;
    if (s < 0.06) return;
    var w = Math.max(16, sw * 0.36);
    var h = Math.max(12, 62 * s);
    ctx.save();
    ctx.translate(sx, sy);

    // Side metallic support walls
    ctx.fillStyle = '#7c2d12';
    ctx.beginPath();
    ctx.moveTo(-w, 0); ctx.lineTo(-w * 0.84, -h); ctx.lineTo(-w * 0.84, 0); ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(w, 0); ctx.lineTo(w * 0.84, -h); ctx.lineTo(w * 0.84, 0); ctx.closePath(); ctx.fill();

    // Sloped glowing ramp deck
    var rg = ctx.createLinearGradient(0, 0, 0, -h);
    rg.addColorStop(0, '#ea580c');
    rg.addColorStop(0.55, '#f59e0b');
    rg.addColorStop(1, '#fef08a');
    ctx.fillStyle = rg;
    ctx.strokeStyle = '#fde047';
    ctx.shadowColor = '#f97316';
    ctx.shadowBlur = Math.min(20, 18 * s);
    ctx.lineWidth = Math.max(1.5, 3 * s);
    ctx.beginPath();
    ctx.moveTo(-w, 0);
    ctx.lineTo(-w * 0.84, -h);
    ctx.lineTo(w * 0.84, -h);
    ctx.lineTo(w, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Animated upward launch arrows on the ramp face
    var shift = (animTime * 5) % 1;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = Math.max(1.5, 4.2 * s);
    ctx.lineCap = 'round';
    for (var a = 0; a < 2; a++) {
      var af = ((a * 0.5) + shift) % 1;
      var ay = -af * h * 0.85 - h * 0.08;
      var aw = w * 0.45;
      ctx.beginPath();
      ctx.moveTo(-aw, ay + h * 0.14);
      ctx.lineTo(0, ay - h * 0.08);
      ctx.lineTo(aw, ay + h * 0.14);
      ctx.stroke();
    }
    ctx.restore();
  }

  /* ------------------------------------------------------------------------
     Garage Showcase Canvas Render (Live 3D HK Night Turntable!)
     ------------------------------------------------------------------------ */
  function renderGarageScene() {
    var track = getTrack(selectedTrackId);
    var car = getCar(selectedCarId);
    var driver = getDriver(selectedDriverId);

    // Hong Kong Night Skyline Panorama
    drawHongKongSkyline(track, 540, animTime * 18);

    // Wet Midnight Victoria Harbour Pier Floor with Soft Skyline Reflection
    var fg = ctx.createLinearGradient(0, 540, 0, VIEW_H);
    fg.addColorStop(0, '#0a1222');
    fg.addColorStop(0.5, '#0f1a30');
    fg.addColorStop(1, '#060a14');
    ctx.fillStyle = fg;
    ctx.fillRect(0, 540, VIEW_W, VIEW_H - 540);

    var gSky = trackSkyImages[track.id];
    if (gSky && gSky.complete && gSky.naturalWidth > 0) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 540, VIEW_W, 180);
      ctx.clip();
      ctx.globalAlpha = 0.24;
      ctx.translate(0, 540);
      ctx.scale(1, -0.45);
      ctx.translate(0, -540);
      var rH = Math.round(VIEW_H * 0.54);
      var rW = Math.max(VIEW_W, Math.round(rH * (gSky.naturalWidth / gSky.naturalHeight)));
      var rOff = ((animTime * 18 * 0.62) % rW + rW) % rW;
      for (var rx = -rOff; rx < VIEW_W + 2; rx += rW) {
        ctx.drawImage(gSky, Math.floor(rx), 540 - rH, rW + 1, rH);
      }
      ctx.restore();
      var rfFade = ctx.createLinearGradient(0, 540, 0, 720);
      rfFade.addColorStop(0, 'rgba(8, 14, 28, 0.25)');
      rfFade.addColorStop(1, 'rgba(11, 18, 34, 1)');
      ctx.fillStyle = rfFade;
      ctx.fillRect(0, 540, VIEW_W, 180);
    }

    // Glowing Neon Showcase Turntable Platform
    var tx = VIEW_W / 2;
    var ty = 626;
    var pg = ctx.createRadialGradient(tx, ty, 20, tx, ty, 270);
    pg.addColorStop(0, 'rgba(34, 211, 238, 0.25)');
    pg.addColorStop(0.65, 'rgba(230, 57, 70, 0.14)');
    pg.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = pg;
    ctx.beginPath(); ctx.ellipse(tx, ty, 270, 74, 0, 0, Math.PI * 2); ctx.fill();

    ctx.strokeStyle = 'rgba(34, 211, 238, 0.55)';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(tx, ty, 218, 54, 0, 0, Math.PI * 2); ctx.stroke();

    // Gently swaying preview so you see driver's cape/headband & head clearly!
    var gentleSteer = Math.sin(animTime * 1.4) * 0.28;
    drawVehicleWithDriver(car, driver, tx, ty - 68, 1.56, gentleSteer, 0.45, false, !garageViewBack);
  }

  /* ------------------------------------------------------------------------
     Aerodynamic Turbo Airflow & Slipstream Wind-Tunnel Overlay
     ------------------------------------------------------------------------ */
  function drawBoostAirflow(carX, carY, intensity, isAirborne) {
    if (intensity <= 0.02 && !isAirborne) return;
    var amt = Math.max(intensity, isAirborne ? 0.85 : 0);
    var mainCol = isAirborne ? '250, 204, 21' : '34, 211, 238';
    var hiCol = isAirborne ? '254, 249, 195' : '224, 247, 255';

    ctx.save();

    // 1. Electric Turbo Screen-Edge Vignette Glow (gives instant peripheral speed rush!)
    var vig = ctx.createRadialGradient(
      VIEW_W / 2, VIEW_H * 0.56, VIEW_W * 0.28,
      VIEW_W / 2, VIEW_H * 0.56, VIEW_H * 0.72
    );
    vig.addColorStop(0, 'rgba(' + mainCol + ', 0)');
    vig.addColorStop(0.7, 'rgba(' + mainCol + ', ' + (0.06 * amt).toFixed(3) + ')');
    vig.addColorStop(1, 'rgba(' + mainCol + ', ' + (0.28 * amt).toFixed(3) + ')');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);

    // 2. Animated Full-Screen Radial Wind-Tunnel Speed Streaks streaming outward!
    var vpX = VIEW_W / 2;
    var vpY = VIEW_H * 0.44;
    ctx.lineCap = 'round';
    for (var i = 0; i < 24; i++) {
      var ang = (Math.PI * 2 * i) / 24 + Math.sin(i * 3.7) * 0.06;
      var phase = (animTime * (3.8 + (i % 4) * 0.9) + i * 0.37) % 1;
      var rStart = 120 + phase * 320;
      var segLen = (95 + (i % 3) * 55) * (0.65 + 0.35 * amt);
      var rEnd = rStart + segLen;
      var x0 = vpX + Math.cos(ang) * rStart;
      var y0 = vpY + Math.sin(ang) * rStart;
      var x1 = vpX + Math.cos(ang) * rEnd;
      var y1 = vpY + Math.sin(ang) * rEnd;
      var lg = ctx.createLinearGradient(x0, y0, x1, y1);
      lg.addColorStop(0, 'rgba(' + mainCol + ', 0)');
      lg.addColorStop(0.45, 'rgba(' + hiCol + ', ' + ((0.52 + (i % 2) * 0.2) * amt).toFixed(3) + ')');
      lg.addColorStop(1, 'rgba(' + mainCol + ', 0)');
      ctx.strokeStyle = lg;
      ctx.lineWidth = (2.2 + (i % 3) * 1.1) * (0.7 + 0.3 * amt);
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();
    }

    // 3. Car-Wrapping Aerodynamic Slipstream Wind Ribbons (flowing off both sides of the car!)
    if (!isAirborne) {
      for (var side = -1; side <= 1; side += 2) {
        for (var r = 0; r < 3; r++) {
          var flow = (animTime * (5.2 + r * 1.1) + r * 0.33 + (side > 0 ? 0.5 : 0)) % 1;
          var startX = carX + side * (58 + r * 20);
          var startY = carY - 96 + r * 30;
          var ctrlX = carX + side * (128 + r * 28 + Math.sin(animTime * 16 + r) * 8);
          var ctrlY = carY - 12 + r * 22;
          var endX = carX + side * (196 + r * 44);
          var endY = carY + 135 + r * 34;

          // Base translucent aerodynamic ribbon
          var rg = ctx.createLinearGradient(startX, startY, endX, endY);
          rg.addColorStop(0, 'rgba(' + hiCol + ', 0)');
          rg.addColorStop(Math.max(0.08, flow * 0.65), 'rgba(' + hiCol + ', ' + (0.78 * amt).toFixed(3) + ')');
          rg.addColorStop(Math.min(0.95, flow * 0.65 + 0.25), 'rgba(' + mainCol + ', ' + (0.48 * amt).toFixed(3) + ')');
          rg.addColorStop(1, 'rgba(' + mainCol + ', 0)');
          ctx.strokeStyle = rg;
          ctx.lineWidth = (4.2 - r * 0.8) * (0.75 + 0.25 * amt);
          ctx.beginPath();
          ctx.moveTo(startX, startY);
          ctx.quadraticCurveTo(ctrlX, ctrlY, endX, endY);
          ctx.stroke();
        }
      }

      // 4. Forward Sonic Wind-Cone Arc cutting through the night air around the chassis!
      var conePulse = 0.78 + 0.22 * Math.sin(animTime * 28);
      ctx.strokeStyle = 'rgba(' + hiCol + ', ' + (0.42 * amt * conePulse).toFixed(3) + ')';
      ctx.lineWidth = 3.2 * amt;
      ctx.beginPath();
      ctx.arc(carX, carY - 18, 134, Math.PI * 1.14, Math.PI * 1.86);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(' + mainCol + ', ' + (0.28 * amt * conePulse).toFixed(3) + ')';
      ctx.lineWidth = 5.5 * amt;
      ctx.beginPath();
      ctx.arc(carX, carY - 10, 152, Math.PI * 1.18, Math.PI * 1.82);
      ctx.stroke();
    }

    ctx.restore();
  }

  /* ------------------------------------------------------------------------
     3D Race Scene Render
     ------------------------------------------------------------------------ */
  function renderRaceScene() {
    var track = getTrack(selectedTrackId);
    var car = getCar(selectedCarId);
    var driver = getDriver(selectedDriverId);
    var maxSpd = car.maxSpeed * driver.bonusSpeed;
    var speedRatio = Math.min(1.4, p.speed / maxSpd);
    var isTurboVisual = p.boosting || p.padBoostTimer > 0 || p.driftBoostTimer > 0;
    var turboAmt = p.boostIntensity;
    var activeCamD = CAM_D - turboAmt * 0.11;

    ctx.save();
    if (p.bumpShake > 0) {
      ctx.translate((Math.random() - 0.5) * 16, (Math.random() - 0.5) * 16);
    } else if (turboAmt > 0.15) {
      // Subtle high-frequency turbo rumble so acceleration feels tactile!
      ctx.translate(
        (Math.random() - 0.5) * 3.2 * turboAmt,
        (Math.random() - 0.5) * 2.2 * turboAmt
      );
    }

    var baseIndex = Math.floor(p.z / SEG_LEN) % segments.length;
    var basePercent = (p.z % SEG_LEN) / SEG_LEN;
    var baseSeg = segments[baseIndex];
    var playerY = baseSeg.y1 + (baseSeg.y2 - baseSeg.y1) * basePercent;

    // 1. Project 3D Road Segments first to find exact dynamic hill horizonY
    var maxY = VIEW_H;
    var xAcc = 0;
    var dx = -(baseSeg.curve * basePercent);
    var visibleSegs = [];

    for (var n = 0; n < DRAW_DIST; n++) {
      var seg = segments[(baseIndex + n) % segments.length];
      var looped = seg.index < baseIndex;
      var camZ = p.z - (looped ? trackLen : 0);

      projectPoint(seg.p1, p.x * ROAD_W - xAcc, playerY + CAM_H + p.airHeight * 2.1, camZ, 0, seg.y1, seg.z1, activeCamD);
      projectPoint(seg.p2, p.x * ROAD_W - xAcc - dx, playerY + CAM_H + p.airHeight * 2.1, camZ, 0, seg.y2, seg.z2, activeCamD);

      xAcc += dx;
      dx += seg.curve;

      seg.clip = maxY;
      if (seg.p2.y >= maxY || seg.p2.y >= seg.p1.y) continue;

      maxY = seg.p2.y;
      visibleSegs.push(seg);
    }

    // 2. Draw Hong Kong Night Sky + Skyline anchored seamlessly at road horizon!
    var dynamicHorizon = Math.round(Math.max(VIEW_H * 0.42, Math.min(VIEW_H * 0.72, maxY + 6)));
    drawHongKongSkyline(track, dynamicHorizon, p.skyOffset);

    // 3. Dark night ground beneath horizon + 3D Road Quads
    ctx.fillStyle = '#080e1c';
    ctx.fillRect(0, dynamicHorizon, VIEW_W, VIEW_H - dynamicHorizon);

    for (var q = 0; q < visibleSegs.length; q++) {
      var rseg = visibleSegs[q];
      var dark = Math.floor(rseg.index / 3) % 2 === 0;
      ctx.fillStyle = dark ? '#0b1325' : '#0f1930';
      ctx.fillRect(0, rseg.p2.y, VIEW_W, rseg.p1.y - rseg.p2.y + 1);

      // Wet Hong Kong night asphalt
      drawQuad(rseg.p1.x, rseg.p1.y, rseg.p1.w, rseg.p2.x, rseg.p2.y, rseg.p2.w, dark ? '#161e2e' : '#1c263b');

      // Subtle neon reflection sheen down center of wet road
      drawQuad(rseg.p1.x, rseg.p1.y, rseg.p1.w * 0.55, rseg.p2.x, rseg.p2.y, rseg.p2.w * 0.55, track.roadGlow);

      // Red & White Hong Kong Road Curbs
      var r1 = rseg.p1.w * 1.13, r2 = rseg.p2.w * 1.13;
      var curbCol = dark ? '#e63946' : '#f1f5f9';
      drawQuad(rseg.p1.x - rseg.p1.w, rseg.p1.y, (r1 - rseg.p1.w), rseg.p2.x - rseg.p2.w, rseg.p2.y, (r2 - rseg.p2.w), curbCol);
      drawQuad(rseg.p1.x + rseg.p1.w, rseg.p1.y, (r1 - rseg.p1.w), rseg.p2.x + rseg.p2.w, rseg.p2.y, (r2 - rseg.p2.w), curbCol);

      // Start / Finish Checkered Line!
      if (rseg.index < 3) {
        drawQuad(rseg.p1.x, rseg.p1.y, rseg.p1.w, rseg.p2.x, rseg.p2.y, rseg.p2.w, rseg.index % 2 === 0 ? '#ffffff' : '#111827');
      } else if (!dark) {
        // Dashed 3-lane highway markers
        var lw1 = Math.max(1.5, rseg.p1.w * 0.022);
        var lw2 = Math.max(1, rseg.p2.w * 0.022);
        drawQuad(rseg.p1.x - rseg.p1.w * 0.34, rseg.p1.y, lw1, rseg.p2.x - rseg.p2.w * 0.34, rseg.p2.y, lw2, 'rgba(254, 240, 138, 0.78)');
        drawQuad(rseg.p1.x + rseg.p1.w * 0.34, rseg.p1.y, lw1, rseg.p2.x + rseg.p2.w * 0.34, rseg.p2.y, lw2, 'rgba(254, 240, 138, 0.78)');
      }
    }

    // 4. Draw Roadside Buildings, Boost Pads, Launch Ramps, Pickups, Traffic & Rivals back-to-front!
    for (var v = visibleSegs.length - 1; v >= 0; v--) {
      var sg = visibleSegs[v];

      // Roadside Props
      for (var pr = 0; pr < sg.props.length; pr++) {
        drawRoadsideProp(sg.props[pr], sg.p1.x, sg.p1.y, sg.p1.w, sg.p1.scale);
      }

      // Ground Boost Pads on this segment
      for (var bp = 0; bp < boostPads.length; bp++) {
        var pad = boostPads[bp];
        if (Math.floor(pad.z / SEG_LEN) % segments.length === sg.index) {
          drawRoadBoostPad(pad, sg.p1.x + pad.x * sg.p1.w, sg.p1.y, sg.p1.w, sg.p1.scale);
        }
      }

      // 360° Aerial Launch Ramps on this segment
      for (var jr = 0; jr < jumpRamps.length; jr++) {
        var rmp = jumpRamps[jr];
        if (Math.floor(rmp.z / SEG_LEN) % segments.length === sg.index) {
          drawLaunchRamp(rmp, sg.p1.x + rmp.x * sg.p1.w, sg.p1.y, sg.p1.w, sg.p1.scale);
        }
      }

      // Pickups on this segment
      for (var pk = 0; pk < pickups.length; pk++) {
        var item = pickups[pk];
        if (item.cooldown > 0) continue;
        if (Math.floor(item.z / SEG_LEN) % segments.length === sg.index) {
          drawPickup(item, sg.p1.x + item.x * sg.p1.w, sg.p1.y, sg.p1.scale);
        }
      }

      // HK Traffic on this segment
      for (var tr = 0; tr < traffic.length; tr++) {
        var tv = traffic[tr];
        if (Math.floor(tv.z / SEG_LEN) % segments.length === sg.index) {
          drawTrafficVehicle(tv, sg.p1.x + tv.x * sg.p1.w, sg.p1.y, sg.p1.scale);
        }
      }

      // AI Rival Cat Racers (You see THEIR cat drivers' heads & backs too!)
      for (var rv = 0; rv < rivals.length; rv++) {
        var rCar = rivals[rv];
        if (Math.floor(rCar.z / SEG_LEN) % segments.length === sg.index) {
          var rScale = sg.p1.scale * 1350;
          if (rScale > 0.08) {
            drawVehicleWithDriver(
              rCar.car,
              rCar.driver,
              sg.p1.x + rCar.x * sg.p1.w,
              sg.p1.y - 46 * rScale,
              rScale,
              rCar.steer,
              0.7,
              false,
              false
            );
          }
        }
      }
    }

    // 5. Drift Sparks & Streaking Boost Airflow Particles
    for (var sp = 0; sp < sparks.length; sp++) {
      var sk = sparks[sp];
      var alpha = Math.max(0, sk.life / sk.maxLife);
      ctx.globalAlpha = alpha;
      if (sk.streak) {
        ctx.strokeStyle = sk.color;
        ctx.lineWidth = sk.r;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(sk.x, sk.y);
        ctx.lineTo(sk.x - sk.vx * 0.09, sk.y - sk.vy * 0.09);
        ctx.stroke();
      } else {
        ctx.fillStyle = sk.color;
        ctx.beginPath(); ctx.arc(sk.x, sk.y, sk.r, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.globalAlpha = 1;

    // 6. Player Open-Top Car + Cat Driver (With Turbo Push-In + Airborne 360° Mid-Air Spin!)
    var baseCarY = VIEW_H - 252 + turboAmt * 10 + (p.landBounce > 0 ? Math.sin(p.landBounce * 26) * 10 : 0);
    if (p.airHeight > 2) {
      // Ground shadow stays down on the wet road & shrinks with altitude!
      var airFrac = Math.min(1, p.airHeight / 290);
      ctx.save();
      ctx.fillStyle = 'rgba(0, 0, 0, ' + (0.48 - airFrac * 0.25).toFixed(2) + ')';
      ctx.beginPath();
      ctx.ellipse(VIEW_W / 2, VIEW_H - 188, 138 * (1 - airFrac * 0.45), 24 * (1 - airFrac * 0.45), 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Golden airborne halo & full 360° spinning vehicle high in the HK night sky!
      var airY = baseCarY - p.airHeight;
      var airScale = 1.36 * (1 + airFrac * 0.16);
      ctx.save();
      ctx.translate(VIEW_W / 2, airY);
      var halo = ctx.createRadialGradient(0, 0, 20, 0, 0, 185);
      halo.addColorStop(0, 'rgba(250, 204, 21, 0.34)');
      halo.addColorStop(0.6, 'rgba(34, 211, 238, 0.16)');
      halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath(); ctx.arc(0, 0, 185, 0, Math.PI * 2); ctx.fill();

      ctx.rotate(p.flipAngle);
      drawVehicleWithDriver(car, driver, 0, 0, airScale, p.steer, speedRatio, true, false);
      ctx.restore();
    } else {
      var visualSteer = p.driftActive ? Math.max(-1.35, Math.min(1.35, p.steer * 1.4)) : p.steer;
      var carScale = 1.36 + turboAmt * 0.05;
      drawVehicleWithDriver(
        car,
        driver,
        VIEW_W / 2,
        baseCarY,
        carScale,
        visualSteer,
        speedRatio,
        isTurboVisual,
        false
      );
    }

    // 7. Foreground Aerodynamic Slipstream Ribbons & Wind-Tunnel Speed Rush!
    drawBoostAirflow(VIEW_W / 2, baseCarY, turboAmt, p.airTimer > 0);

    ctx.restore();
  }

  /* ------------------------------------------------------------------------
     Race Simulation Physics & AI Update
     ------------------------------------------------------------------------ */
  function showCallout(text, dur, isMeow) {
    centerCalloutEl.textContent = text;
    centerCalloutEl.classList.toggle('is-meow', Boolean(isMeow));
    centerCalloutEl.hidden = false;
    p.calloutTimer = dur || 1.1;
  }

  function spawnDriftSparks(side, isNitro) {
    for (var i = 0; i < 3; i++) {
      sparks.push({
        x: VIEW_W / 2 + (side < 0 ? -98 : 98) + (Math.random() - 0.5) * 24,
        y: VIEW_H - 190 + (Math.random() - 0.5) * 14,
        vx: -side * (80 + Math.random() * 140),
        vy: -40 - Math.random() * 90,
        r: 3 + Math.random() * 4,
        color: isNitro ? '#22d3ee' : '#fde047',
        life: 0.35 + Math.random() * 0.2,
        maxLife: 0.55
      });
    }
  }

  function updateRace(dt) {
    var track = getTrack(selectedTrackId);
    var car = getCar(selectedCarId);
    var driver = getDriver(selectedDriverId);

    if (p.calloutTimer > 0) {
      p.calloutTimer -= dt;
      if (p.calloutTimer <= 0 && mode === 'race') {
        centerCalloutEl.hidden = true;
        centerCalloutEl.classList.remove('is-meow');
      }
    }
    if (p.bumpShake > 0) p.bumpShake = Math.max(0, p.bumpShake - dt);
    if (p.padBoostTimer > 0) p.padBoostTimer = Math.max(0, p.padBoostTimer - dt);
    if (p.driftBoostTimer > 0) p.driftBoostTimer = Math.max(0, p.driftBoostTimer - dt);
    if (p.landBounce > 0) p.landBounce = Math.max(0, p.landBounce - dt);

    // Countdown Phase (3 - 2 - 1 - 出發！)
    if (mode === 'countdown') {
      p.countdown -= dt;
      var cInt = Math.ceil(p.countdown);
      if (cInt !== p.lastCountdownInt && cInt > 0) {
        p.lastCountdownInt = cInt;
        sfx.beep(false);
        showCallout(String(cInt), 0.9, false);
      }
      if (p.countdown <= 0) {
        mode = 'race';
        sfx.beep(true);
        showCallout('出發！維港夜飆！', 1.0, false);
        startEngineHum();
      }
      return;
    }

    if (mode !== 'race') return;

    p.raceTime += dt;

    var maxSpd = car.maxSpeed * driver.bonusSpeed;
    var accel = car.accel * driver.bonusAccel;
    var handling = car.handling * driver.bonusHandle;

    // Update 360° Aerial Ramp Jump Flight & Landing!
    var isAirborne = p.airTimer > 0;
    if (isAirborne) {
      p.airTimer = Math.max(0, p.airTimer - dt);
      var airProg = 1 - (p.airTimer / p.airDuration);
      p.airHeight = Math.sin(airProg * Math.PI) * 290;
      p.flipAngle = airProg * Math.PI * 2 * p.flipDir;
      // Trail golden stardust sparks while spinning high in the Hong Kong night sky!
      if (Math.random() < 0.72) {
        sparks.push({
          x: VIEW_W / 2 + (Math.random() - 0.5) * 90,
          y: VIEW_H - 252 - p.airHeight + (Math.random() - 0.5) * 60,
          vx: (Math.random() - 0.5) * 160,
          vy: 50 + Math.random() * 90,
          r: 3.5 + Math.random() * 4.5,
          color: Math.random() < 0.5 ? '#fde047' : '#22d3ee',
          life: 0.35 + Math.random() * 0.2,
          maxLife: 0.55
        });
      }
      if (p.airTimer <= 0) {
        // Touchdown! Landing bounce, golden spark burst, nitro refill & stunt bonus!
        p.airHeight = 0;
        p.flipAngle = 0;
        p.landBounce = 0.28;
        p.padBoostTimer = Math.max(p.padBoostTimer, 0.9);
        p.nitro = Math.min(100, p.nitro + 35);
        p.score += 600;
        p.rampFlips += 1;
        sfx.land();
        showCallout('🐾 完美落地！+600', 1.0, false);
        for (var ls = 0; ls < 14; ls++) {
          var la = (Math.PI * 2 * ls) / 14;
          sparks.push({
            x: VIEW_W / 2 + Math.cos(la) * 60,
            y: VIEW_H - 196,
            vx: Math.cos(la) * (120 + Math.random() * 110),
            vy: -40 - Math.random() * 110,
            r: 4 + Math.random() * 4,
            color: ls % 2 === 0 ? '#fde047' : '#f97316',
            life: 0.45 + Math.random() * 0.2,
            maxLife: 0.65
          });
        }
      }
    }

    // Steering Input first so Drift knows whether player is carving a corner
    var targetSteer = 0;
    if (input.left) targetSteer -= 1;
    if (input.right) targetSteer += 1;
    if (input.wheelActive) targetSteer = Math.max(-1, Math.min(1, input.wheelX));
    else if (input.dragActive) targetSteer = Math.max(-1, Math.min(1, input.dragX));
    p.steer += (targetSteer - p.steer) * Math.min(1, dt * 11);

    // Live-rotate the visual racing steering wheel graphic & direction lights!
    if (steerWheelSvgEl) {
      steerWheelSvgEl.style.transform = 'rotate(' + (p.steer * 46).toFixed(1) + 'deg)';
      wheelDirLEl.classList.toggle('is-lit', p.steer < -0.18);
      wheelDirREl.classList.toggle('is-lit', p.steer > 0.18);
      steerWheelEl.setAttribute('aria-valuenow', String(Math.round(p.steer * 100)));
    }

    // Active Corner Drift & Mini-Turbo Release Reward!
    var wasDrifting = p.driftActive;
    var spdFracPre = p.speed / maxSpd;
    p.driftActive = !isAirborne && input.brake && Math.abs(p.steer) > 0.2 && spdFracPre > 0.38;
    if (p.driftActive) {
      p.driftCharge += dt;
      p.nitro = Math.min(100, p.nitro + dt * 19 * driver.bonusNitro);
      if (Math.random() < 0.78) spawnDriftSparks(p.steer, p.driftCharge >= 0.42);
    } else {
      if (wasDrifting && p.driftCharge >= 0.42) {
        // Drift Exit Mini-Turbo Boost!
        p.driftBoostTimer = 0.72;
        p.speed = Math.max(p.speed, maxSpd * 1.24);
        p.nitro = Math.min(100, p.nitro + 10);
        p.score += 150;
        sfx.padBoost();
        showCallout('💨 飄移加速！+150', 0.8, false);
        spawnDriftSparks(-1, true);
        spawnDriftSparks(1, true);
      }
      p.driftCharge = 0;
    }

    // Nitro Boost
    if (input.nitro && p.nitro > 4 && !input.brake) {
      if (!p.boosting) sfx.nitro();
      p.boosting = true;
      p.nitro = Math.max(0, p.nitro - dt * 34);
    } else {
      p.boosting = false;
      p.nitro = Math.min(100, p.nitro + dt * 4.5 * driver.bonusNitro);
    }

    var padActive = p.padBoostTimer > 0;
    var driftMiniActive = p.driftBoostTimer > 0;
    var boostMult = padActive ? 1.38 : (p.boosting ? 1.28 : (driftMiniActive ? 1.24 : 1.0));
    if (isAirborne) boostMult = Math.max(boostMult, 1.32);
    var effectiveMax = maxSpd * boostMult;
    var effectiveAccel = (p.boosting || padActive || driftMiniActive) ? accel * 1.9 : accel;

    // Auto-Accelerate (Drifting keeps fast cornering speed; straight braking slows gently)
    if (p.driftActive) {
      var driftCap = maxSpd * 0.94;
      if (p.speed > driftCap) p.speed = Math.max(driftCap, p.speed - accel * 0.55 * dt);
      else p.speed = Math.min(driftCap, p.speed + accel * 0.8 * dt);
    } else if (input.brake && !isAirborne) {
      p.speed = Math.max(3600, p.speed - accel * 1.15 * dt);
    } else if (p.speed < effectiveMax) {
      p.speed = Math.min(effectiveMax, p.speed + effectiveAccel * dt);
    } else {
      p.speed = Math.max(effectiveMax, p.speed - accel * 0.9 * dt);
    }

    // Off-road curb slowdown (ignored while soaring mid-air!)
    if (!isAirborne && Math.abs(p.x) > 1.02) {
      p.speed = Math.max(3000, p.speed - accel * 1.15 * dt);
    }

    // Road Curve Centrifugal Force + Drift Apex Bite
    var curSeg = segments[Math.floor(p.z / SEG_LEN) % segments.length];
    var spdFrac = p.speed / maxSpd;
    var driftSteerMult = p.driftActive ? 1.52 : (input.brake ? 1.32 : 1.0);
    var centrifugalScale = p.driftActive ? 0.16 : (isAirborne ? 0.14 : 0.28);

    p.x += p.steer * handling * driftSteerMult * dt * (0.45 + spdFrac * 0.65);
    p.x -= curSeg.curve * spdFrac * spdFrac * centrifugalScale * dt;
    p.x = Math.max(-1.35, Math.min(1.35, p.x));
    p.skyOffset += curSeg.curve * spdFrac * 24 * dt;

    // Natural high-speed cornering still sparks & charges a bit of Nitro
    if (!isAirborne && !p.driftActive && Math.abs(p.steer) > 0.65 && spdFrac > 0.55) {
      p.nitro = Math.min(100, p.nitro + dt * 8.5 * driver.bonusNitro);
      if (Math.random() < 0.4) spawnDriftSparks(p.steer, p.boosting || padActive);
    }

    // Advance Z, Accumulate Distance Score & Check Lap Completion
    var prevZ = p.z;
    var dz = p.speed * dt;
    p.z += dz;
    p.totalZ += dz;
    p.distScoreAcc += dz;
    if (p.distScoreAcc >= 260) {
      var pts = Math.floor(p.distScoreAcc / 260);
      p.score += pts * (p.boosting || padActive || driftMiniActive ? 2 : 1);
      p.distScoreAcc -= pts * 260;
    }

    if (p.z >= trackLen) {
      p.z -= trackLen;
      p.lap += 1;
      if (p.lap > track.laps) {
        finishRace();
        return;
      }
      randomizeRoadStunts();
      sfx.lap();
      showCallout(p.lap === track.laps ? '🔥 最後一圈！' : '第 ' + p.lap + ' 圈！', 1.3, false);
    }

    function crossedZ(targetZ) {
      if (Math.abs(targetZ - p.z) < 250) return true;
      return prevZ <= targetZ && p.z >= targetZ;
    }

    // Check Ground Boost Pads!
    for (var bp = 0; bp < boostPads.length; bp++) {
      var pad = boostPads[bp];
      if (pad.cooldown > 0) { pad.cooldown -= dt; continue; }
      if (!isAirborne && crossedZ(pad.z) && Math.abs(pad.x - p.x) < 0.44) {
        pad.cooldown = 3.0;
        p.padBoostTimer = 1.15;
        p.speed = Math.max(p.speed, maxSpd * 1.34);
        p.nitro = Math.min(100, p.nitro + 22);
        p.score += 250;
        p.padHits += 1;
        sfx.padBoost();
        showCallout('⚡ 地下加速！+250', 0.85, false);
        spawnDriftSparks(-1, true);
        spawnDriftSparks(1, true);
      }
    }

    // Check 360° Aerial Launch Ramps!
    for (var jr = 0; jr < jumpRamps.length; jr++) {
      var rmp = jumpRamps[jr];
      if (rmp.cooldown > 0) { rmp.cooldown -= dt; continue; }
      if (!isAirborne && crossedZ(rmp.z) && Math.abs(rmp.x - p.x) < 0.46) {
        rmp.cooldown = 4.0;
        p.airDuration = 1.25;
        p.airTimer = p.airDuration;
        p.airHeight = 16;
        p.flipAngle = 0;
        p.flipDir = p.steer < -0.1 ? -1 : 1;
        p.speed = Math.max(p.speed, maxSpd * 1.32);
        sfx.launch();
        showCallout('喵～～～', 1.25, true);
        isAirborne = true;
      }
    }

    // Update Rivals
    var aheadCount = 0;
    for (var r = 0; r < rivals.length; r++) {
      var rv = rivals[r];
      // Gentle rubber-banding so races stay exciting!
      var diff = p.totalZ - rv.totalZ;
      var targetSpd = rv.baseSpeed + Math.max(-1400, Math.min(1650, diff * 0.22));
      rv.speed += (targetSpd - rv.speed) * Math.min(1, dt * 1.5);
      var rdz = rv.speed * dt;
      rv.z = (rv.z + rdz) % trackLen;
      rv.totalZ += rdz;
      rv.laneTimer -= dt;
      if (rv.laneTimer <= 0) {
        rv.laneTimer = 2 + Math.random() * 3;
        rv.targetX = [-0.62, -0.18, 0.22, 0.62][Math.floor(Math.random() * 4)];
      }
      var prevX = rv.x;
      rv.x += (rv.targetX - rv.x) * Math.min(1, dt * 2.2);
      rv.steer = Math.max(-1, Math.min(1, (rv.x - prevX) * 28));
      if (rv.totalZ > p.totalZ) aheadCount++;

      // Rival bump check (fly cleanly OVER rivals while airborne!)
      var zGap = Math.abs(rv.z - p.z);
      if (!isAirborne && zGap < 150 && Math.abs(rv.x - p.x) < 0.34) {
        p.speed = Math.max(3600, p.speed * 0.84);
        p.x += (p.x >= rv.x ? 0.16 : -0.16);
        p.bumpShake = 0.22;
        sfx.bump();
      }
    }
    p.finishRank = aheadCount + 1;

    // Update HK Traffic & Collision (fly cleanly OVER traffic while airborne!)
    for (var t = 0; t < traffic.length; t++) {
      var tv = traffic[t];
      tv.z = (tv.z + tv.speed * dt) % trackLen;
      var tz = Math.abs(tv.z - p.z);
      if (!isAirborne && tz < 140 && Math.abs(tv.x - p.x) < 0.36) {
        p.speed = Math.max(2600, p.speed * 0.62);
        p.bumpShake = 0.32;
        p.x += (p.x >= tv.x ? 0.22 : -0.22);
        sfx.bump();
        tv.z = (tv.z + 320) % trackLen;
      }
    }

    // Update Pickups
    for (var k = 0; k < pickups.length; k++) {
      var pk = pickups[k];
      if (pk.cooldown > 0) {
        pk.cooldown -= dt;
        continue;
      }
      if (Math.abs(pk.z - p.z) < 160 && Math.abs(pk.x - p.x) < 0.38) {
        pk.cooldown = 6;
        sfx.coin();
        if (pk.kind === 'nitro') {
          p.nitro = Math.min(100, p.nitro + 34);
          p.score += 100;
          showCallout('⚡ 氮氣 +34%', 0.7, false);
        } else {
          p.coins += 1;
          p.score += 150;
        }
      }
    }

    // Smoothly ramp Turbo Airflow intensity & spawn streaking side-wind particles!
    var anyTurbo = p.boosting || padActive || driftMiniActive;
    if (anyTurbo) {
      p.boostIntensity = Math.min(1, p.boostIntensity + dt * 5.8);
      if (!isAirborne && Math.random() < 0.85) {
        var wSide = Math.random() < 0.5 ? -1 : 1;
        sparks.push({
          x: VIEW_W / 2 + wSide * (78 + Math.random() * 68),
          y: VIEW_H - 305 + Math.random() * 80,
          vx: wSide * (180 + Math.random() * 240),
          vy: 520 + Math.random() * 420,
          r: 2.2 + Math.random() * 2.2,
          color: Math.random() < 0.55 ? '#e0f7ff' : '#22d3ee',
          streak: true,
          life: 0.22 + Math.random() * 0.14,
          maxLife: 0.36
        });
      }
    } else {
      p.boostIntensity = Math.max(0, p.boostIntensity - dt * 3.8);
    }

    // Update Sparks & Airflow Streaks
    for (var s = sparks.length - 1; s >= 0; s--) {
      sparks[s].x += sparks[s].vx * dt;
      sparks[s].y += sparks[s].vy * dt;
      sparks[s].life -= dt;
      if (sparks[s].life <= 0) sparks.splice(s, 1);
    }

    // Sync HUD & Engine Audio
    var kmh = Math.round((p.speed / 12700) * 298);
    hudRankEl.textContent = p.finishRank + '/6';
    hudLapEl.textContent = Math.min(track.laps, p.lap) + '/' + track.laps;
    hudTimeEl.textContent = formatRaceTime(p.raceTime);
    hudScoreEl.textContent = String(Math.floor(p.score));
    hudSpeedEl.textContent = String(kmh);
    nitroFillEl.style.width = Math.round(p.nitro) + '%';
    speedClusterEl.classList.toggle('is-turbo', p.boostIntensity > 0.15);
    updateEngineHum(Math.min(1.2, spdFrac), anyTurbo || isAirborne, true);
  }

  /* ------------------------------------------------------------------------
     Top-3 Global Leaderboard Sync (Cloudflare KV via ChuiCatLeaderboard)
     ------------------------------------------------------------------------ */
  function refreshTop3Boards(targetBoxEl, modeLabelEl) {
    if (!window.ChuiCatLeaderboard) return Promise.resolve([]);
    return window.ChuiCatLeaderboard.fetchTop3('hk-cat-racing').then(function (res) {
      cachedTop3 = res.top3 || [];
      if (targetBoxEl) targetBoxEl.innerHTML = window.ChuiCatLeaderboard.renderTop3Html(cachedTop3);
      if (modeLabelEl) modeLabelEl.textContent = res.online ? '🌐 全服同步' : '📱 本機紀錄';
      return cachedTop3;
    });
  }

  /* ------------------------------------------------------------------------
     Mode Transitions (Garage <-> Race <-> Results)
     ------------------------------------------------------------------------ */
  function openGarage() {
    mode = 'garage';
    garageViewBack = false;
    input.wheelActive = false;
    input.wheelX = 0;
    if (steerWheelSvgEl) steerWheelSvgEl.style.transform = 'rotate(0deg)';
    updateEngineHum(0, false, false);
    garageOverlayEl.hidden = false;
    lbOverlayEl.hidden = true;
    raceHudEl.hidden = true;
    speedClusterEl.hidden = true;
    speedClusterEl.classList.remove('is-turbo');
    touchControlsEl.hidden = true;
    centerCalloutEl.hidden = true;
    centerCalloutEl.classList.remove('is-meow');
    resultOverlayEl.hidden = true;
    renderGarageUi();
  }

  function startRace() {
    var track = getTrack(selectedTrackId);
    buildTrack(track);
    spawnEntities(track);
    p.z = 0;
    p.totalZ = 0;
    p.x = 0;
    p.speed = 0;
    p.steer = 0;
    p.nitro = 55;
    p.boosting = false;
    p.boostIntensity = 0;
    p.padBoostTimer = 0;
    p.driftActive = false;
    p.driftCharge = 0;
    p.driftBoostTimer = 0;
    p.airTimer = 0;
    p.airHeight = 0;
    p.flipAngle = 0;
    p.landBounce = 0;
    p.lap = 1;
    p.raceTime = 0;
    p.coins = 0;
    p.score = 0;
    p.distScoreAcc = 0;
    p.padHits = 0;
    p.rampFlips = 0;
    p.bumpShake = 0;
    p.countdown = 3.1;
    p.lastCountdownInt = 4;
    p.finishRank = 6;
    scoreSubmittedThisRace = false;

    mode = 'countdown';
    garageOverlayEl.hidden = true;
    lbOverlayEl.hidden = true;
    resultOverlayEl.hidden = true;
    raceHudEl.hidden = false;
    speedClusterEl.hidden = false;
    touchControlsEl.hidden = false;
    hudRankEl.textContent = '6/6';
    hudLapEl.textContent = '1/' + track.laps;
    hudTimeEl.textContent = '00:00.0';
    hudScoreEl.textContent = '0';
    hudSpeedEl.textContent = '0';
    nitroFillEl.style.width = '55%';
    unlockAudio();
  }

  function finishRace() {
    mode = 'finish';
    updateEngineHum(0, false, false);
    sfx.win();
    var track = getTrack(selectedTrackId);
    var driver = getDriver(selectedDriverId);
    var car = getCar(selectedCarId);

    // Add Finish Rank Bonus to Final Score!
    var rankBonusMap = [0, 3000, 2000, 1200, 700, 450, 250];
    var rankBonus = rankBonusMap[p.finishRank] || 250;
    p.score = Math.floor(p.score + rankBonus);

    var prevBest = records[track.id];
    var isNewRecord = !prevBest || p.raceTime < prevBest;
    if (isNewRecord) {
      records[track.id] = p.raceTime;
      saveRecords(records);
    }

    var medal = p.finishRank === 1 ? '🏆 第 1 名冠軍！' : (p.finishRank <= 3 ? ('🥈 第 ' + p.finishRank + ' 名頒獎台！') : ('🏁 第 ' + p.finishRank + ' 名完賽！'));
    resultBadgeEl.textContent = isNewRecord ? (medal + ' · 新時間紀錄') : medal;
    resultTitleEl.textContent = track.name + ' 衝線！';
    resultSubEl.textContent = driver.emoji + ' ' + driver.name + ' × ' + car.emoji + ' ' + car.name;
    resScoreEl.textContent = p.score.toLocaleString();
    resTimeEl.textContent = formatRaceTime(p.raceTime);
    resStuntsEl.textContent = '⚡' + p.padHits + ' 🌀' + p.rampFlips;

    resLbForm.hidden = true;
    resLbStatus.hidden = true;
    resLbSubmitBtn.disabled = false;
    resLbBoxEl.innerHTML = '<p class="lb-empty">載入排行榜中…</p>';

    centerCalloutEl.hidden = true;
    touchControlsEl.hidden = true;
    resultOverlayEl.hidden = false;

    refreshTop3Boards(resLbBoxEl, resLbModeEl).then(function (top3) {
      if (window.ChuiCatLeaderboard && window.ChuiCatLeaderboard.qualifiesForTop3(p.score, top3)) {
        resLbName.value = window.ChuiCatLeaderboard.getSavedName() || '';
        resLbForm.hidden = false;
      }
    });
  }

  /* ------------------------------------------------------------------------
     Garage UI Rendering (Driver / Car / Track Picker)
     ------------------------------------------------------------------------ */
  function renderGarageUi() {
    var drv = getDriver(selectedDriverId);
    var car = getCar(selectedCarId);
    var trk = getTrack(selectedTrackId);

    previewTagEl.textContent = drv.emoji + ' ' + drv.name + ' × ' + car.emoji + ' ' + car.name + ' · ' + trk.emoji + ' ' + trk.name;
    viewFlipBtn.textContent = garageViewBack ? '🔄 睇正面' : '🔄 睇背面';

    pickerTabs.forEach(function (t) {
      var on = t.getAttribute('data-pick') === garageTab;
      t.classList.toggle('is-active', on);
      t.setAttribute('aria-selected', on ? 'true' : 'false');
    });

    pickerStripEl.innerHTML = '';
    if (garageTab === 'driver') {
      DRIVERS.forEach(function (d) {
        pickerStripEl.appendChild(makePickCard(d.emoji, d.name, d.tag, d.desc, d.id === selectedDriverId, false, function () {
          selectedDriverId = d.id;
          sfx.click();
          renderGarageUi();
        }, d.frontImg || ''));
      });
      // Future-ready expandable character preview slot
      pickerStripEl.appendChild(makePickCard('✨', '新角色開發中', '即將登場', '後期可隨時加入更多 ChuiCat 貓咪！', false, true, null, ''));
    } else if (garageTab === 'car') {
      CARS.forEach(function (c) {
        pickerStripEl.appendChild(makePickCard(c.emoji, c.name, c.tag, c.desc, c.id === selectedCarId, false, function () {
          selectedCarId = c.id;
          sfx.click();
          renderGarageUi();
        }, c.frontImg || ''));
      });
    } else {
      TRACKS.forEach(function (tr) {
        var best = records[tr.id] ? ('最佳 ' + formatRaceTime(records[tr.id])) : tr.tag;
        pickerStripEl.appendChild(makePickCard(tr.emoji, tr.name, best, tr.desc, tr.id === selectedTrackId, false, function () {
          selectedTrackId = tr.id;
          sfx.click();
          renderGarageUi();
        }, tr.bgImg || ''));
      });
    }

    // Combined Car + Driver Stat Bars
    var spd = Math.min(100, Math.round(car.statSpeed * drv.bonusSpeed));
    var acc = Math.min(100, Math.round(car.statAccel * drv.bonusAccel));
    var hdl = Math.min(100, Math.round(car.statHandle * drv.bonusHandle));
    miniStatsEl.innerHTML =
      '<div class="stat-cell"><span>極速 ' + spd + '</span><div class="stat-bar"><i style="width:' + spd + '%"></i></div></div>' +
      '<div class="stat-cell"><span>加速 ' + acc + '</span><div class="stat-bar"><i style="width:' + acc + '%"></i></div></div>' +
      '<div class="stat-cell"><span>操控 ' + hdl + '</span><div class="stat-bar"><i style="width:' + hdl + '%"></i></div></div>';
  }

  function makePickCard(emoji, name, chip, desc, selected, soon, onClick, avatarUrl) {
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'pick-card' + (selected ? ' is-selected' : '') + (soon ? ' is-soon' : '');
    var iconHtml = avatarUrl
      ? '<img class="pick-avatar" src="' + avatarUrl + '" alt="' + name + '">'
      : '<span class="pick-emoji">' + emoji + '</span>';
    btn.innerHTML =
      '<div class="pick-head">' + iconHtml + '<span class="pick-chip">' + chip + '</span></div>' +
      '<div class="pick-name">' + name + '</div>' +
      '<div class="pick-desc">' + desc + '</div>';
    if (onClick) {
      btn.addEventListener('click', function () {
        unlockAudio();
        onClick();
      });
    }
    return btn;
  }

  /* ------------------------------------------------------------------------
     Main Animation Loop
     ------------------------------------------------------------------------ */
  function tick(ts) {
    var dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
    lastTs = ts;
    animTime += dt;

    if (mode === 'garage') {
      renderGarageScene();
    } else {
      updateRace(dt);
      renderRaceScene();
    }
    requestAnimationFrame(tick);
  }

  /* ------------------------------------------------------------------------
     Event Wiring (Touch Buttons, Canvas Drag, Keyboard, Garage)
     ------------------------------------------------------------------------ */
  function blockIosLoupe(el) {
    function stopTouch(e) {
      if (e && e.cancelable) e.preventDefault();
    }
    el.addEventListener('touchstart', stopTouch, { passive: false });
    el.addEventListener('touchmove', stopTouch, { passive: false });
    el.addEventListener('contextmenu', stopTouch);
  }

  function bindHoldBtn(el, key) {
    var activePointerId = null;
    function down(e) {
      if (e && e.cancelable) e.preventDefault();
      unlockAudio();
      activePointerId = e && e.pointerId !== undefined ? e.pointerId : null;
      if (activePointerId !== null && el.setPointerCapture) {
        try { el.setPointerCapture(activePointerId); } catch (_) {}
      }
      input[key] = true;
      el.classList.add('is-pressed');
    }
    function up(e) {
      if (activePointerId !== null && e && e.pointerId !== undefined && e.pointerId !== activePointerId) return;
      activePointerId = null;
      input[key] = false;
      el.classList.remove('is-pressed');
    }
    blockIosLoupe(el);
    el.addEventListener('pointerdown', down, { passive: false });
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener('lostpointercapture', up);
  }

  bindHoldBtn(btnBrake, 'brake');
  bindHoldBtn(btnNitro, 'nitro');
  blockIosLoupe(touchControlsEl);

  // Interactive Racing Steering Wheel (Tap Left/Right side OR Drag thumb across wheel!)
  var wheelPointerId = null;
  function updateWheelFromClientX(clientX) {
    var rect = steerWheelEl.getBoundingClientRect();
    var rel = ((clientX - rect.left) / rect.width - 0.5) * 2; // -1..+1
    // Gentle boost near center so tapping either left or right grip steers crisply
    var mag = Math.min(1, Math.max(0.45, Math.abs(rel) * 1.45));
    input.wheelX = rel < 0 ? -mag : mag;
  }
  blockIosLoupe(steerWheelEl);
  steerWheelEl.addEventListener('pointerdown', function (e) {
    if (e && e.cancelable) e.preventDefault();
    unlockAudio();
    wheelPointerId = e.pointerId;
    if (steerWheelEl.setPointerCapture) {
      try { steerWheelEl.setPointerCapture(e.pointerId); } catch (_) {}
    }
    input.wheelActive = true;
    steerWheelEl.classList.add('is-active');
    updateWheelFromClientX(e.clientX);
  }, { passive: false });
  steerWheelEl.addEventListener('pointermove', function (e) {
    if (!input.wheelActive || (wheelPointerId !== null && e.pointerId !== wheelPointerId)) return;
    if (e && e.cancelable) e.preventDefault();
    updateWheelFromClientX(e.clientX);
  }, { passive: false });
  function releaseWheel(e) {
    if (wheelPointerId !== null && e && e.pointerId !== undefined && e.pointerId !== wheelPointerId) return;
    wheelPointerId = null;
    input.wheelActive = false;
    input.wheelX = 0;
    steerWheelEl.classList.remove('is-active');
  }
  steerWheelEl.addEventListener('pointerup', releaseWheel);
  steerWheelEl.addEventListener('pointercancel', releaseWheel);
  steerWheelEl.addEventListener('lostpointercapture', releaseWheel);

  // Optional direct finger slide steering on canvas
  blockIosLoupe(canvas);
  canvas.addEventListener('pointerdown', function (e) {
    if (mode !== 'race') return;
    if (e && e.cancelable) e.preventDefault();
    unlockAudio();
    input.dragActive = true;
    var rect = canvas.getBoundingClientRect();
    input.dragX = ((e.clientX - rect.left) / rect.width - 0.5) * 2.4;
  }, { passive: false });
  canvas.addEventListener('pointermove', function (e) {
    if (!input.dragActive || mode !== 'race') return;
    if (e && e.cancelable) e.preventDefault();
    var rect = canvas.getBoundingClientRect();
    input.dragX = ((e.clientX - rect.left) / rect.width - 0.5) * 2.4;
  }, { passive: false });
  function stopDrag() { input.dragActive = false; input.dragX = 0; }
  canvas.addEventListener('pointerup', stopDrag);
  canvas.addEventListener('pointercancel', stopDrag);

  // Block iOS Safari text selection & context menu anywhere outside form inputs
  document.addEventListener('selectstart', function (e) {
    if (!(e.target && e.target.closest && e.target.closest('input, textarea'))) {
      e.preventDefault();
    }
  });
  document.addEventListener('contextmenu', function (e) {
    if (!(e.target && e.target.closest && e.target.closest('input, textarea'))) {
      e.preventDefault();
    }
  });

  window.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') { e.preventDefault(); input.left = true; }
    else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') { e.preventDefault(); input.right = true; }
    else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') { e.preventDefault(); input.brake = true; }
    else if (e.key === ' ' || e.key === 'Shift') { e.preventDefault(); input.nitro = true; }
  });
  window.addEventListener('keyup', function (e) {
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') input.left = false;
    else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') input.right = false;
    else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') input.brake = false;
    else if (e.key === ' ' || e.key === 'Shift') input.nitro = false;
  });

  pickerTabs.forEach(function (t) {
    t.addEventListener('click', function () {
      unlockAudio();
      sfx.click();
      garageTab = t.getAttribute('data-pick');
      if (garageTab === 'driver' || garageTab === 'car') {
        garageViewBack = false;
      }
      pickerStripEl.scrollLeft = 0;
      renderGarageUi();
    });
  });

  viewFlipBtn.addEventListener('click', function () {
    unlockAudio();
    sfx.click();
    garageViewBack = !garageViewBack;
    renderGarageUi();
  });

  function toggleMute() {
    muted = !muted;
    var icon = muted ? '🔇' : '🔊';
    hudSoundBtn.textContent = icon;
    garageSoundBtn.textContent = icon;
    if (!muted) { unlockAudio(); sfx.click(); }
    else updateEngineHum(0, false, false);
  }
  hudSoundBtn.addEventListener('click', toggleMute);
  garageSoundBtn.addEventListener('click', toggleMute);

  // Real MP3 Background Music (Neon Highway) with independent toggle & iOS gesture unlock
  var hudMusicBtn = document.getElementById('hudMusicBtn');
  var garageMusicBtn = document.getElementById('garageMusicBtn');
  var RACE_BGM_PREF_KEY = 'chuicat_hk_racing_bgm_v1';
  var raceBgmEnabled = true;
  try {
    if (localStorage.getItem(RACE_BGM_PREF_KEY) === '0') raceBgmEnabled = false;
  } catch (_) {}

  var raceBgmAudio = new Audio('assets/bgm_neon_highway.mp3');
  raceBgmAudio.loop = true;
  raceBgmAudio.preload = 'auto';
  raceBgmAudio.volume = 0.36;

  function syncRaceBgmBtns() {
    var icon = raceBgmEnabled ? '🎵' : '🔕';
    if (hudMusicBtn) {
      hudMusicBtn.textContent = icon;
      hudMusicBtn.style.opacity = raceBgmEnabled ? '' : '0.58';
    }
    if (garageMusicBtn) {
      garageMusicBtn.textContent = icon;
      garageMusicBtn.style.opacity = raceBgmEnabled ? '' : '0.58';
    }
  }

  function tryPlayRaceBgm() {
    if (!raceBgmEnabled || document.hidden) return;
    var p = raceBgmAudio.play();
    if (p && typeof p.catch === 'function') {
      p.catch(function () {});
    }
  }

  function toggleRaceBgm() {
    raceBgmEnabled = !raceBgmEnabled;
    try { localStorage.setItem(RACE_BGM_PREF_KEY, raceBgmEnabled ? '1' : '0'); } catch (_) {}
    syncRaceBgmBtns();
    if (raceBgmEnabled) {
      tryPlayRaceBgm();
    } else {
      raceBgmAudio.pause();
    }
  }

  syncRaceBgmBtns();
  if (hudMusicBtn) hudMusicBtn.addEventListener('click', toggleRaceBgm);
  if (garageMusicBtn) garageMusicBtn.addEventListener('click', toggleRaceBgm);

  function unlockRaceBgmGesture() {
    if (raceBgmEnabled && raceBgmAudio.paused) {
      tryPlayRaceBgm();
    }
  }
  window.addEventListener('pointerdown', unlockRaceBgmGesture, { passive: true });
  window.addEventListener('touchstart', unlockRaceBgmGesture, { passive: true });
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) {
      raceBgmAudio.pause();
    } else if (raceBgmEnabled) {
      tryPlayRaceBgm();
    }
  });

  garageLbBtn.addEventListener('click', function () {
    unlockAudio();
    sfx.click();
    garageLbBoxEl.innerHTML = '<p class="lb-empty">載入排行榜中…</p>';
    lbOverlayEl.hidden = false;
    refreshTop3Boards(garageLbBoxEl, garageLbModeEl);
  });

  lbCloseBtn.addEventListener('click', function () {
    unlockAudio();
    sfx.click();
    lbOverlayEl.hidden = true;
  });

  resLbForm.addEventListener('submit', function (e) {
    e.preventDefault();
    if (scoreSubmittedThisRace || !window.ChuiCatLeaderboard) return;
    unlockAudio();
    var nick = (resLbName.value || '').trim().slice(0, 12);
    if (!nick) {
      resLbName.focus();
      return;
    }
    resLbSubmitBtn.disabled = true;
    var drv = getDriver(selectedDriverId);
    var car = getCar(selectedCarId);
    var note = (drv.name + '·' + car.name).slice(0, 14);
    window.ChuiCatLeaderboard.submitScore('hk-cat-racing', nick, p.score, note).then(function (res) {
      if (res && res.ok) {
        scoreSubmittedThisRace = true;
        resLbForm.hidden = true;
        resLbStatus.textContent = res.madeTop3 ? ('🎉 恭喜登上全服第 ' + res.rank + ' 名！') : '✅ 分數已記錄！';
        resLbStatus.hidden = false;
        resLbBoxEl.innerHTML = window.ChuiCatLeaderboard.renderTop3Html(res.top3 || []);
        resLbModeEl.textContent = res.online ? '🌐 全服同步' : '📱 本機紀錄';
        sfx.win();
      } else {
        resLbSubmitBtn.disabled = false;
      }
    });
  });

  startRaceBtn.addEventListener('click', startRace);
  hudGarageBtn.addEventListener('click', openGarage);
  resGarageBtn.addEventListener('click', openGarage);
  resRetryBtn.addEventListener('click', startRace);

  // Prevent iOS accidental double-tap zoom
  var lastTouchEnd = 0;
  document.addEventListener('touchend', function (e) {
    var now = Date.now();
    if (now - lastTouchEnd <= 320 && e.cancelable && !(e.target && e.target.closest && e.target.closest('button, input'))) {
      e.preventDefault();
    }
    lastTouchEnd = now;
  }, { passive: false });
  document.addEventListener('gesturestart', function (e) { e.preventDefault(); });

  openGarage();
  requestAnimationFrame(tick);
})();
