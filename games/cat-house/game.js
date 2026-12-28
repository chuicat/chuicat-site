/* ==========================================================================
   🏠 ChuiCat 貓屋 — Retina HD-2D Interactive Cat House & Friend Visits
   Pure HTML5 Canvas + JS · Zero Dependencies · Cloudflare KV Powered
   ========================================================================== */
(function () {
  'use strict';

  var STORAGE_KEY = 'chuicat_cat_house_state_v1';
  var SHOWCASE_STORAGE_KEY = 'chuicat_cat_house_showcase_v1';
  var VIEW_W = 720;
  var VIEW_H = 760;
  var FLOOR_Y = 438;
  var API_BASE = '/api/cat-house';

  /* ------------------------------------------------------------------------
     Catalogs: Cats, Themes, Slots & 18 Hand-Drawn HD Furniture Items
     ------------------------------------------------------------------------ */
  var CAT_CATALOG = [
    {
      id: 'naihuangbao',
      name: '奶黃包',
      emoji: '🤍',
      price: 0,
      desc: '純白小貓 · 粉紅耳仔＋黃綠大眼',
      quotes: ['喵～陽光好舒服呀！', '呼嚕呼嚕～摸多兩下！', '有冇吞拿魚罐罐食呀？', '呢度係奶黃包嘅領地！']
    },
    {
      id: 'chuicat',
      name: '隨貓隨影',
      emoji: '💛',
      price: 0,
      desc: '招牌黃貓 · 黑耳背＋粗黑直眉',
      quotes: ['隨貓隨影出動！', '喵嗚～幫我影張靚相！', '（認真皺粗眉望住你）', '朋友嚟探屋啦～多謝罐罐！']
    },
    {
      id: 'momo',
      name: '墨墨',
      emoji: '🖤',
      price: 40,
      desc: '賓士紳士貓 · 白色小手套＋領結',
      quotes: ['晚安，優雅嘅貓奴。', '本喵今日想坐貓爬架頂。', '呼嚕…呢個罐罐好高級。']
    },
    {
      id: 'huahua',
      name: '花花',
      emoji: '🧡',
      price: 45,
      desc: '溫柔三花貓 · 招財小幸運',
      quotes: ['祝你今日好運連連！', '花花好鍾意呢張軟墊～', '摸摸下巴最開心！']
    },
    {
      id: 'dousha',
      name: '豆沙',
      emoji: '🍊',
      price: 55,
      desc: '圓滾滾橘白虎斑 · 永遠肚餓',
      quotes: ['開飯未呀？我聽到罐頭聲！', '食飽就瞓，人生贏家。', '十隻橘貓九隻胖，我係骨架大！']
    },
    {
      id: 'zhima',
      name: '芝麻',
      emoji: '🩶',
      price: 60,
      desc: '灰藍英短 · 軟熟麵包臉',
      quotes: ['（發呆中…請勿打擾）', '呼嚕嚕…好想瞇埋眼。', '我啲面珠墩係唔係好軟？']
    }
  ];

  var THEME_CATALOG = [
    {
      id: 'cream', name: '奶油木屋', emoji: '🪵', price: 0, desc: '暖白牆身配原木地板',
      wallTop: '#fbf1e2', wallBot: '#f0dfc6', wainscot: '#e3cba8', trim: '#c7a47b',
      floorTop: '#d7aa78', floorBot: '#be8c57', plankLine: 'rgba(116, 72, 34, 0.17)'
    },
    {
      id: 'mint', name: '薄荷咖啡', emoji: '🌿', price: 40, desc: '清新薄荷牆配淺橡木',
      wallTop: '#e7f4ec', wallBot: '#cfe7da', wainscot: '#f5efe4', trim: '#b7c9bd',
      floorTop: '#dcb98c', floorBot: '#c69e6e', plankLine: 'rgba(110, 82, 49, 0.16)'
    },
    {
      id: 'tatami', name: '和風榻榻米', emoji: '🍵', price: 50, desc: '日式米紙牆與清香草蓆',
      wallTop: '#f5ecd9', wallBot: '#e8d9b8', wainscot: '#c79f6b', trim: '#946d3f',
      floorTop: '#cfd19e', floorBot: '#b3b77d', plankLine: 'rgba(84, 92, 48, 0.22)'
    },
    {
      id: 'starry', name: '星空閣樓', emoji: '✨', price: 60, desc: '暖靛藍牆壁與焦糖胡桃木',
      wallTop: '#2e3c59', wallBot: '#425274', wainscot: '#534338', trim: '#8b6d52',
      floorTop: '#9c704c', floorBot: '#7a5234', plankLine: 'rgba(42, 22, 10, 0.28)'
    }
  ];

  var DECOR_TABS = [
    { id: 'theme', label: '🎨 牆紙' },
    { id: 'left', label: '🪴 窗邊' },
    { id: 'center', label: '🧶 地毯' },
    { id: 'right', label: '🏰 貓塔' },
    { id: 'front', label: '🥣 食盆' },
    { id: 'toy', label: '🎾 玩具' },
    { id: 'wall', label: '💡 掛飾' }
  ];

  var FURNITURE_CATALOG = {
    left: [
      { id: 'plant_monstera', name: '龜背竹盆栽', emoji: '🪴', price: 0, desc: '生氣勃勃嘅窗邊綠植' },
      { id: 'bookshelf_cozy', name: '原木貓書架', emoji: '📚', price: 45, desc: '擺滿貓咪繪本同小花瓶' },
      { id: 'aquarium_gold', name: '迷你金魚缸', emoji: '🐠', price: 65, desc: '貓咪最愛盯住游水金魚' },
      { id: 'fireplace_warm', name: '暖暖紅磚壁爐', emoji: '🔥', price: 80, desc: '冬日烤肚皮神級傢俬' }
    ],
    center: [
      { id: 'rug_cream', name: '奶油針織圓毯', emoji: '🧶', price: 0, desc: '軟綿綿手工編織地毯' },
      { id: 'rug_strawberry', name: '士多啤梨軟墊', emoji: '🍓', price: 35, desc: '又甜又厚嘅粉紅貓窩墊' },
      { id: 'box_castle', name: '紙箱小豪宅', emoji: '📦', price: 40, desc: '再貴嘅床都唔夠紙箱正' },
      { id: 'kotatsu_warm', name: '日式暖桌', emoji: '🍊', price: 75, desc: '擺埋柑仔嘅暖笠笠被爐' }
    ],
    right: [
      { id: 'tower_wood', name: '原木貓爬架', emoji: '🪵', price: 0, desc: '三層麻繩柱連觀景平台' },
      { id: 'tent_boho', name: '北歐小帳篷', emoji: '⛺', price: 55, desc: '有小波波簾嘅秘密基地' },
      { id: 'window_hammock', name: '雲朵吊床架', emoji: '☁️', price: 60, desc: '搖下搖下最易瞓著' },
      { id: 'sofa_mustard', name: '芥末黃梳化', emoji: '🛋️', price: 70, desc: '極致舒適絨布雙人梳化' }
    ],
    front: [
      { id: 'bowl_ceramic', name: '陶瓷貓耳雙碗', emoji: '🥣', price: 0, desc: '一邊放糧一邊放清水' },
      { id: 'fountain_water', name: '流動活水機', emoji: '💧', price: 45, desc: '汩汩流水令貓咪飲多啲水' },
      { id: 'feeder_auto', name: '智能定時糧機', emoji: '🤖', price: 65, desc: '準時出糧，主子最滿意' }
    ],
    toy: [
      { id: 'yarn_ball', name: '珊瑚紅毛線球', emoji: '🧶', price: 0, desc: '碌嚟碌去最過癮' },
      { id: 'scratcher_cactus', name: '仙人掌貓抓柱', emoji: '🌵', price: 35, desc: '磨爪解悶唔刮爛梳化' },
      { id: 'mouse_windup', name: '發條小老鼠', emoji: '🐭', price: 45, desc: '會郁動嘅捉迷藏目標' }
    ],
    wall: [
      { id: 'garland_lights', name: '暖黃串燈旗', emoji: '💡', price: 0, desc: '柔和暖光令屋企更溫馨' },
      { id: 'clock_cat', name: '搖尾黑貓掛鐘', emoji: '🕰️', price: 40, desc: '尾巴會左右搖擺報時' },
      { id: 'neon_chuicat', name: 'ChuiCat 暖燈牌', emoji: '🪧', price: 70, desc: '發光招牌，貓奴必備！' }
    ]
  };

  /* Two Official Pre-Decorated Showcase Houses (Always Available to Visit!) */
  var OFFICIAL_HOUSES = [
    {
      code: 'CHUICAT1',
      official: true,
      title: '奶黃包嘅陽光大屋',
      ownerName: 'ChuiCat 官方',
      theme: 'cream',
      timeMode: 'day',
      cats: ['naihuangbao', 'huahua', 'dousha'],
      slots: {
        left: 'fireplace_warm',
        center: 'box_castle',
        right: 'tower_wood',
        front: 'fountain_water',
        toy: 'scratcher_cactus',
        wall: 'garland_lights'
      },
      treats: 18,
      pets: 27,
      visits: 42,
      guestbook: [
        { id: 'off1', name: '隨貓隨影', msg: '奶黃包間屋好暖笠笠，借個紙箱瞓陣！', kind: 'treat', ts: Date.now() - 3600000 * 3 },
        { id: 'off2', name: '路過貓奴', msg: '三隻貓一齊曬太陽好治癒呀～', kind: 'pet', ts: Date.now() - 3600000 * 9 }
      ]
    },
    {
      code: 'CHUICAT2',
      official: true,
      title: '隨貓隨影嘅秘密基地',
      ownerName: 'ChuiCat 官方',
      theme: 'starry',
      timeMode: 'night',
      cats: ['chuicat', 'momo', 'zhima'],
      slots: {
        left: 'aquarium_gold',
        center: 'kotatsu_warm',
        right: 'sofa_mustard',
        front: 'feeder_auto',
        toy: 'mouse_windup',
        wall: 'neon_chuicat'
      },
      treats: 24,
      pets: 31,
      visits: 55,
      guestbook: [
        { id: 'off3', name: '奶黃包', msg: '喺呢度偷睇金魚游水好正！', kind: 'treat', ts: Date.now() - 3600000 * 2 },
        { id: 'off4', name: '貓屋探險家', msg: '星空閣樓配日式暖桌超靚！', kind: 'note', ts: Date.now() - 3600000 * 6 }
      ]
    }
  ];

  var PRESET_BLESSINGS = [
    { id: 'tuna', emoji: '🥫', label: '送你吞拿魚罐罐！', text: '送你一個吞拿魚罐罐！' },
    { id: 'good_nhb', emoji: '🤍', label: '奶黃包好乖好得意！', text: '奶黃包好乖好得意呀！' },
    { id: 'brows', emoji: '💛', label: '隨貓隨影條眉好搞笑！', text: '隨貓隨影條粗眉好搞笑！' },
    { id: 'cozy_room', emoji: '✨', label: '間貓屋佈置得好靚！', text: '間貓屋佈置得好靚好溫馨！' },
    { id: 'nap', emoji: '😴', label: '啲貓貓瞓到好甜～', text: '啲貓貓瞓到好甜呀～' },
    { id: 'visit_me', emoji: '🐾', label: '多謝招待！得閒回訪！', text: '多謝招待！得閒嚟探我啲貓！' }
  ];
  var VISIT_COOLDOWN_SEC = 180;
  var COOLDOWN_STORAGE_KEY = 'chuicat_cat_house_cooldowns_v1';

  /* ------------------------------------------------------------------------
     DOM Elements & Retina Canvas Setup
     ------------------------------------------------------------------------ */
  var canvas = document.getElementById('houseCanvas');
  var ctx = canvas.getContext('2d');
  var houseTitleEl = document.getElementById('houseTitle');
  var roomCodeChipEl = document.getElementById('roomCodeChip');
  var houseMetaEl = document.getElementById('houseMeta');
  var coinCountEl = document.getElementById('coinCount');
  var timeBtn = document.getElementById('timeBtn');
  var soundBtn = document.getElementById('soundBtn');
  var visitBannerEl = document.getElementById('visitBanner');
  var visitBannerTextEl = document.getElementById('visitBannerText');
  var returnHomeBtn = document.getElementById('returnHomeBtn');
  var dropCanBtn = document.getElementById('dropCanBtn');
  var toastBarEl = document.getElementById('toastBar');

  var ownerPanelEl = document.getElementById('ownerPanel');
  var visitorPanelEl = document.getElementById('visitorPanel');
  var tabBtns = document.querySelectorAll('.tab-btn');
  var tabPanes = document.querySelectorAll('.tab-pane');
  var guestBadgeEl = document.getElementById('guestBadge');

  var activeCatsCountEl = document.getElementById('activeCatsCount');
  var catsGridEl = document.getElementById('catsGrid');
  var decorSlotsEl = document.getElementById('decorSlots');
  var decorGridEl = document.getElementById('decorGrid');

  var visitCodeInput = document.getElementById('visitCodeInput');
  var visitCodeBtn = document.getElementById('visitCodeBtn');
  var randomVisitBtn = document.getElementById('randomVisitBtn');
  var refreshDirBtn = document.getElementById('refreshDirBtn');
  var directoryListEl = document.getElementById('directoryList');

  var shareCodeDisplayEl = document.getElementById('shareCodeDisplay');
  var syncShareBtn = document.getElementById('syncShareBtn');
  var shareStatsEl = document.getElementById('shareStats');
  var houseTitleInput = document.getElementById('houseTitleInput');
  var ownerNameInput = document.getElementById('ownerNameInput');
  var isPublicToggle = document.getElementById('isPublicToggle');
  var saveProfileBtn = document.getElementById('saveProfileBtn');
  var ownerGuestbookEl = document.getElementById('ownerGuestbook');
  var backupCodeOut = document.getElementById('backupCodeOut');
  var copyBackupBtn = document.getElementById('copyBackupBtn');
  var restoreCodeIn = document.getElementById('restoreCodeIn');
  var restoreBackupBtn = document.getElementById('restoreBackupBtn');

  var visitorRoomNameEl = document.getElementById('visitorRoomName');
  var visitorRoomStatsEl = document.getElementById('visitorRoomStats');
  var visitorNextRandomBtn = document.getElementById('visitorNextRandomBtn');
  var visitorTreatBtn = document.getElementById('visitorTreatBtn');
  var visitorPetBtn = document.getElementById('visitorPetBtn');
  var visitorNameInput = document.getElementById('visitorNameInput');
  var visitorCooldownPill = document.getElementById('visitorCooldownPill');
  var presetGridEl = document.getElementById('presetGrid');
  var visitorGuestbookEl = document.getElementById('visitorGuestbook');

  function setupRetinaCanvas() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    canvas.width = Math.round(VIEW_W * dpr);
    canvas.height = Math.round(VIEW_H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
  }
  setupRetinaCanvas();
  window.addEventListener('resize', setupRetinaCanvas);

  /* ------------------------------------------------------------------------
     Warm Cozy Web Audio API Sound Effects (Unlocks on First Tap)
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

  function playTone(freq, dur, type, vol, delay, endFreq) {
    var ac = unlockAudio();
    if (!ac) return;
    try {
      var t0 = ac.currentTime + (delay || 0);
      var osc = ac.createOscillator();
      var g = ac.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, t0);
      if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, t0 + dur);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(vol || 0.06, t0 + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + Math.max(0.03, dur));
      osc.connect(g);
      g.connect(ac.destination);
      osc.start(t0);
      osc.stop(t0 + Math.max(0.03, dur) + 0.02);
    } catch (_) {}
  }

  var sfx = {
    tap: function () { playTone(520, 0.06, 'triangle', 0.05, 0, 620); },
    meow: function () {
      playTone(620, 0.14, 'triangle', 0.065, 0, 880);
      playTone(880, 0.16, 'sine', 0.05, 0.12, 540);
    },
    purr: function () {
      playTone(440, 0.09, 'sine', 0.05, 0, 587);
      playTone(659, 0.11, 'sine', 0.05, 0.07, 880);
    },
    can: function () {
      playTone(320, 0.06, 'square', 0.035, 0, 620);
      playTone(784, 0.11, 'triangle', 0.055, 0.05, 1046);
    },
    buy: function () {
      [523, 659, 784, 1046].forEach(function (f, i) {
        playTone(f, 0.12, 'triangle', 0.055, i * 0.06);
      });
    },
    door: function () {
      playTone(587, 0.12, 'sine', 0.055, 0);
      playTone(440, 0.18, 'sine', 0.055, 0.12);
    }
  };

  /* ------------------------------------------------------------------------
     State Management (Owner House + Visiting Room + Live Entities)
     ------------------------------------------------------------------------ */
  function randomOwnerKey() {
    var chars = 'abcdefghjkmnpqrstuvwxyz23456789';
    var out = '';
    for (var i = 0; i < 12; i++) out += chars[Math.floor(Math.random() * chars.length)];
    return out;
  }

  function todayStamp() {
    var d = new Date();
    return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
  }

  function defaultState() {
    return {
      code: '',
      ownerKey: randomOwnerKey(),
      title: '奶黃包同隨貓嘅家',
      ownerName: '貓奴',
      isPublic: true,
      coins: 80,
      theme: 'cream',
      timeMode: 'day',
      ownedThemes: ['cream'],
      ownedCats: ['naihuangbao', 'chuicat'],
      activeCats: ['naihuangbao', 'chuicat'],
      ownedItems: ['plant_monstera', 'rug_cream', 'tower_wood', 'bowl_ceramic', 'yarn_ball', 'garland_lights'],
      slots: {
        left: 'plant_monstera',
        center: 'rug_cream',
        right: 'tower_wood',
        front: 'bowl_ceramic',
        toy: 'yarn_ball',
        wall: 'garland_lights'
      },
      treats: 0,
      pets: 0,
      visits: 0,
      guestbook: [],
      seenGuestCount: 0,
      lastCheckin: '',
      lastPetRewardTs: 0
    };
  }

  function loadState() {
    var base = defaultState();
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          Object.keys(base).forEach(function (k) {
            if (parsed[k] !== undefined && parsed[k] !== null) base[k] = parsed[k];
          });
          if (!base.ownerKey || base.ownerKey.length < 6) base.ownerKey = randomOwnerKey();
          if (!Array.isArray(base.activeCats) || !base.activeCats.length) base.activeCats = ['naihuangbao'];
        }
      }
    } catch (_) {}
    return base;
  }

  function loadShowcaseOverrides() {
    try {
      var raw = localStorage.getItem(SHOWCASE_STORAGE_KEY);
      if (raw) return JSON.parse(raw) || {};
    } catch (_) {}
    return {};
  }

  function saveShowcaseOverrides(obj) {
    try { localStorage.setItem(SHOWCASE_STORAGE_KEY, JSON.stringify(obj)); } catch (_) {}
  }

  var state = loadState();
  var showcaseOverrides = loadShowcaseOverrides();
  var visitingRoom = null; // null = own house; object = visiting friend/official house
  var directoryRooms = [];
  var activeDecorTab = 'theme';
  var syncTimer = null;
  var toastTimer = null;

  // Live animated entities inside the room canvas
  var animTime = 0;
  var liveCats = [];
  var liveCans = []; // { x, y, vy, targetY, bites, maxBites }
  var particles = []; // hearts, sparkles, coins, zzz
  var bubbles = []; // { catId, text, timer }

  function saveLocalState() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (_) {}
  }

  function showToast(msg, durMs) {
    toastBarEl.textContent = msg;
    toastBarEl.hidden = false;
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toastBarEl.hidden = true;
    }, durMs || 2600);
  }

  function currentRoomData() {
    if (visitingRoom) return visitingRoom;
    return {
      code: state.code,
      title: state.title,
      ownerName: state.ownerName,
      theme: state.theme,
      timeMode: state.timeMode,
      isPublic: state.isPublic,
      cats: state.activeCats,
      slots: state.slots,
      treats: state.treats,
      pets: state.pets,
      visits: state.visits,
      guestbook: state.guestbook
    };
  }

  function getThemeObj(themeId) {
    for (var i = 0; i < THEME_CATALOG.length; i++) {
      if (THEME_CATALOG[i].id === themeId) return THEME_CATALOG[i];
    }
    return THEME_CATALOG[0];
  }

  function getCatMeta(catId) {
    for (var i = 0; i < CAT_CATALOG.length; i++) {
      if (CAT_CATALOG[i].id === catId) return CAT_CATALOG[i];
    }
    return CAT_CATALOG[0];
  }

  function rebuildLiveCats() {
    var room = currentRoomData();
    var spots = [
      { x: 250, y: 585 },
      { x: 470, y: 605 },
      { x: 360, y: 525 },
      { x: 180, y: 655 }
    ];
    var next = [];
    for (var i = 0; i < room.cats.length; i++) {
      var cid = room.cats[i];
      var existing = null;
      for (var j = 0; j < liveCats.length; j++) {
        if (liveCats[j].id === cid) { existing = liveCats[j]; break; }
      }
      if (existing) {
        next.push(existing);
      } else {
        var sp = spots[i % spots.length];
        next.push({
          id: cid,
          x: sp.x + (Math.random() - 0.5) * 30,
          y: sp.y + (Math.random() - 0.5) * 20,
          tx: sp.x,
          ty: sp.y,
          dir: i % 2 === 0 ? 1 : -1,
          mood: 'idle', // idle | walk | nap | happy | eat
          moodTimer: 2 + Math.random() * 4,
          happyTimer: 0,
          blinkTimer: 2 + Math.random() * 4,
          walkPhase: Math.random() * 6
        });
      }
    }
    liveCats = next;
  }

  function addSpeechBubble(catId, text) {
    bubbles = bubbles.filter(function (b) { return b.catId !== catId; });
    bubbles.push({ catId: catId, text: text, timer: 2.8 });
  }

  function spawnParticles(x, y, kind, count) {
    for (var i = 0; i < (count || 5); i++) {
      particles.push({
        x: x + (Math.random() - 0.5) * 34,
        y: y + (Math.random() - 0.5) * 16,
        vx: (Math.random() - 0.5) * 38,
        vy: -45 - Math.random() * 45,
        kind: kind,
        life: 1.0 + Math.random() * 0.45,
        maxLife: 1.45,
        size: 13 + Math.random() * 8
      });
    }
  }

  function dropTunaCan(targetX, targetY) {
    var tx = Math.max(135, Math.min(VIEW_W - 135, targetX || (220 + Math.random() * 280)));
    var ty = Math.max(520, Math.min(685, targetY || (560 + Math.random() * 95)));
    liveCans.push({
      x: tx,
      y: ty - 140,
      vy: 0,
      targetY: ty,
      landed: false,
      bites: 0,
      maxBites: 4,
      eatTimer: 0
    });
    if (liveCans.length > 3) liveCans.shift();
    sfx.can();
    // Call nearest cat over
    if (liveCats.length) {
      var nearest = liveCats[0];
      var bestD = 99999;
      for (var i = 0; i < liveCats.length; i++) {
        var d = Math.hypot(liveCats[i].x - tx, liveCats[i].y - ty);
        if (d < bestD) { bestD = d; nearest = liveCats[i]; }
      }
      nearest.mood = 'walk';
      nearest.tx = tx + (nearest.x < tx ? -46 : 46);
      nearest.ty = ty + 4;
      nearest.moodTimer = 5;
      addSpeechBubble(nearest.id, '哇！有吞拿魚罐罐！');
    }
  }

  /* ------------------------------------------------------------------------
     Cloudflare KV API Sync (/api/cat-house)
     ------------------------------------------------------------------------ */
  function buildShareUrl(code) {
    var base = window.location.origin + window.location.pathname;
    return base + '?room=' + encodeURIComponent(code);
  }

  function syncMyHouseToCloud(opts) {
    opts = opts || {};
    var payload = {
      action: 'save',
      code: state.code || '',
      ownerKey: state.ownerKey,
      title: state.title,
      ownerName: state.ownerName,
      theme: state.theme,
      timeMode: state.timeMode,
      isPublic: state.isPublic,
      cats: state.activeCats,
      slots: state.slots,
      claimReward: Boolean(opts.claimReward)
    };

    return fetch(API_BASE, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    })
      .then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
      })
      .then(function (data) {
        if (!data || !data.ok || !data.room) throw new Error((data && data.error) || 'sync_failed');
        state.code = data.room.code;
        state.treats = data.room.treats || 0;
        state.pets = data.room.pets || 0;
        state.visits = data.room.visits || 0;
        state.guestbook = data.room.guestbook || [];
        if (data.claimedReward && data.claimedReward > 0) {
          state.coins += data.claimedReward;
          sfx.buy();
          showToast('🎁 朋友探屋送咗 +' + data.claimedReward + ' 魚仔幣！', 3400);
        }
        saveLocalState();
        renderAllUi();
        return data;
      });
  }

  function scheduleCloudSync() {
    if (!state.code || visitingRoom) return;
    if (syncTimer) clearTimeout(syncTimer);
    syncTimer = setTimeout(function () {
      syncMyHouseToCloud({ claimReward: false }).catch(function () {});
    }, 1200);
  }

  function refreshOwnHouseFromCloud() {
    if (!state.code) return Promise.resolve();
    var q = API_BASE + '?room=' + encodeURIComponent(state.code) + '&ownerKey=' + encodeURIComponent(state.ownerKey);
    return fetch(q)
      .then(function (res) { return res.ok ? res.json() : null; })
      .then(function (data) {
        if (!data || !data.ok || !data.room) return;
        state.treats = data.room.treats || 0;
        state.pets = data.room.pets || 0;
        state.visits = data.room.visits || 0;
        state.guestbook = data.room.guestbook || [];
        saveLocalState();
        if (data.room.isOwner && data.room.pendingReward > 0) {
          return syncMyHouseToCloud({ claimReward: true });
        }
        renderAllUi();
      })
      .catch(function () {});
  }

  function fetchDirectory() {
    return fetch(API_BASE + '?list=1')
      .then(function (res) { return res.ok ? res.json() : null; })
      .then(function (data) {
        if (data && data.ok && Array.isArray(data.rooms)) {
          directoryRooms = data.rooms;
        }
        renderDirectoryList();
      })
      .catch(function () {
        renderDirectoryList();
      });
  }

  function getOfficialHouseByCode(code) {
    var upper = String(code || '').toUpperCase();
    for (var i = 0; i < OFFICIAL_HOUSES.length; i++) {
      if (OFFICIAL_HOUSES[i].code === upper) {
        var copy = JSON.parse(JSON.stringify(OFFICIAL_HOUSES[i]));
        var ov = showcaseOverrides[upper];
        if (ov) {
          copy.treats += ov.treats || 0;
          copy.pets += ov.pets || 0;
          copy.visits += ov.visits || 0;
          if (Array.isArray(ov.guestbook)) {
            copy.guestbook = ov.guestbook.concat(copy.guestbook).slice(0, 20);
          }
        }
        return copy;
      }
    }
    return null;
  }

  function enterVisitorRoom(roomObj, updateUrl) {
    visitingRoom = roomObj;
    liveCans = [];
    bubbles = [];
    rebuildLiveCats();
    sfx.door();
    if (updateUrl && window.history && window.history.replaceState) {
      try {
        window.history.replaceState(null, '', '?room=' + encodeURIComponent(roomObj.code));
      } catch (_) {}
    }
    renderAllUi();
    showToast('🚪 歡迎嚟到「' + roomObj.title + '」！');
  }

  function returnToMyHouse() {
    visitingRoom = null;
    liveCans = [];
    bubbles = [];
    rebuildLiveCats();
    sfx.door();
    if (window.history && window.history.replaceState) {
      try {
        window.history.replaceState(null, '', window.location.pathname);
      } catch (_) {}
    }
    renderAllUi();
    refreshOwnHouseFromCloud();
    showToast('🏠 返到自己嘅 ChuiCat 貓屋啦！');
  }

  function visitRoomByCode(rawCode) {
    var code = String(rawCode || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
    if (code.length < 4) {
      showToast('請輸入有效嘅 4–8 位門牌號碼');
      return;
    }
    if (state.code && code === state.code) {
      returnToMyHouse();
      return;
    }
    var off = getOfficialHouseByCode(code);
    if (off) {
      enterVisitorRoom(off, true);
      return;
    }
    showToast('🚪 正在敲門探訪 #' + code + ' …');
    fetch(API_BASE + '?room=' + encodeURIComponent(code) + '&ownerKey=' + encodeURIComponent(state.ownerKey))
      .then(function (res) {
        if (res.status === 404) throw new Error('not_found');
        if (!res.ok) throw new Error('net');
        return res.json();
      })
      .then(function (data) {
        if (!data || !data.ok || !data.room) throw new Error('not_found');
        if (data.room.isOwner) {
          state.code = data.room.code;
          returnToMyHouse();
          return;
        }
        enterVisitorRoom(data.room, true);
      })
      .catch(function (err) {
        if (err && err.message === 'not_found') {
          showToast('搵唔到門牌 #' + code + '，請再確認號碼');
        } else {
          showToast('暫時連線唔到雲端貓屋，可以先探官方示範屋！');
        }
      });
  }

  function loadRoomCooldowns() {
    try {
      var raw = localStorage.getItem(COOLDOWN_STORAGE_KEY);
      if (raw) return JSON.parse(raw) || {};
    } catch (_) {}
    return {};
  }

  function saveRoomCooldowns(map) {
    try { localStorage.setItem(COOLDOWN_STORAGE_KEY, JSON.stringify(map)); } catch (_) {}
  }

  var roomCooldowns = loadRoomCooldowns();

  function getCooldownLeftSec(code) {
    if (!code) return 0;
    var until = Number(roomCooldowns[code] || 0);
    if (!until) return 0;
    var left = Math.ceil((until - Date.now()) / 1000);
    if (left <= 0) {
      delete roomCooldowns[code];
      saveRoomCooldowns(roomCooldowns);
      return 0;
    }
    return left;
  }

  function setRoomCooldown(code, sec) {
    if (!code) return;
    roomCooldowns[code] = Date.now() + Math.max(1, sec || VISIT_COOLDOWN_SEC) * 1000;
    saveRoomCooldowns(roomCooldowns);
    syncVisitorCooldownUi();
  }

  function formatCountdown(sec) {
    var m = Math.floor(sec / 60);
    var s = sec % 60;
    return m > 0 ? (m + '分' + (s < 10 ? '0' : '') + s + '秒') : (s + '秒');
  }

  function findPresetById(id) {
    for (var i = 0; i < PRESET_BLESSINGS.length; i++) {
      if (PRESET_BLESSINGS[i].id === id) return PRESET_BLESSINGS[i];
    }
    return null;
  }

  function syncVisitorCooldownUi() {
    if (!visitingRoom) return;
    var left = getCooldownLeftSec(visitingRoom.code);
    var cooling = left > 0;
    visitorTreatBtn.disabled = cooling;
    visitorPetBtn.disabled = cooling;
    var pBtns = presetGridEl.querySelectorAll('.preset-btn');
    for (var i = 0; i < pBtns.length; i++) pBtns[i].disabled = cooling;
    if (cooling) {
      visitorCooldownPill.textContent = '⏳ ' + formatCountdown(left) + ' 後可再送';
      visitorCooldownPill.classList.add('is-cooling');
    } else {
      visitorCooldownPill.textContent = '✨ 每 3 分鐘可互動 1 次';
      visitorCooldownPill.classList.remove('is-cooling');
    }
  }

  setInterval(function () {
    if (visitingRoom) syncVisitorCooldownUi();
  }, 1000);

  function sendVisitorAction(kind, presetId) {
    if (!visitingRoom) return;
    var left = getCooldownLeftSec(visitingRoom.code);
    if (left > 0) {
      showToast('⏳ 剛送過祝福啦！請等 ' + formatCountdown(left) + ' 再互動');
      syncVisitorCooldownUi();
      return;
    }

    var visitorName = (visitorNameInput.value || state.ownerName || '路過貓友').trim().slice(0, 10) || '路過貓友';
    var preset = kind === 'note' ? findPresetById(presetId) : null;
    if (kind === 'note' && !preset) return;

    if (kind === 'treat') {
      dropTunaCan();
      state.coins += 10;
      saveLocalState();
      coinCountEl.textContent = String(state.coins);
    } else if (kind === 'pet') {
      sfx.meow();
      if (liveCats.length) {
        var c = liveCats[Math.floor(Math.random() * liveCats.length)];
        c.happyTimer = 2.2;
        spawnParticles(c.x, c.y - 42, 'heart', 6);
        addSpeechBubble(c.id, '多謝你摸我呀～呼嚕呼嚕！');
      }
    } else if (kind === 'note') {
      sfx.purr();
      if (liveCats.length) {
        var c2 = liveCats[Math.floor(Math.random() * liveCats.length)];
        c2.happyTimer = 2.0;
        spawnParticles(c2.x, c2.y - 42, 'sparkle', 5);
        addSpeechBubble(c2.id, '收到你嘅祝福啦！喵～');
      }
    }

    // Lock 3-minute cooldown immediately on this room
    setRoomCooldown(visitingRoom.code, VISIT_COOLDOWN_SEC);

    // Official showcase rooms save guestbook locally so visitors always get instant delight
    if (visitingRoom.official) {
      var ov = showcaseOverrides[visitingRoom.code] || { treats: 0, pets: 0, visits: 0, guestbook: [] };
      var finalMsg = kind === 'treat' ? '送咗一個吞拿魚罐罐！' : (kind === 'pet' ? '摸咗貓咪一下，好軟熟！' : preset.text);
      var entry = {
        id: 'loc_' + Date.now(),
        name: visitorName,
        msg: finalMsg,
        kind: kind,
        ts: Date.now()
      };
      if (kind === 'treat') ov.treats += 1;
      if (kind === 'pet') ov.pets += 1;
      ov.visits += 1;
      ov.guestbook.unshift(entry);
      ov.guestbook = ov.guestbook.slice(0, 15);
      showcaseOverrides[visitingRoom.code] = ov;
      saveShowcaseOverrides(showcaseOverrides);
      visitingRoom = getOfficialHouseByCode(visitingRoom.code);
      renderVisitorPanel();
      if (kind === 'treat') showToast('🥫 餵咗罐罐俾「' + visitingRoom.title + '」！自己獲得 +10🐟（3 分鐘後可再互動）');
      else if (kind === 'pet') showToast('✋ 摸咗朋友隻貓咪，好開心！（3 分鐘後可再互動）');
      else showToast('💌 祝福已貼上貓屋留言板！（3 分鐘後可再送）');
      return;
    }

    fetch(API_BASE, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'visit',
        code: visitingRoom.code,
        visitorId: state.ownerKey,
        visitorName: visitorName,
        kind: kind,
        presetId: preset ? preset.id : ''
      })
    })
      .then(function (res) {
        return res.json().then(function (data) {
          return { status: res.status, data: data };
        });
      })
      .then(function (out) {
        if (out.status === 429 && out.data && out.data.retryAfterSec) {
          setRoomCooldown(visitingRoom.code, out.data.retryAfterSec);
          showToast('⏳ 每個貓屋每 3 分鐘只可送出 1 次，請等 ' + formatCountdown(out.data.retryAfterSec));
          return;
        }
        if (out.data && out.data.ok && out.data.room) {
          visitingRoom = out.data.room;
          renderVisitorPanel();
        }
        if (kind === 'treat') showToast('🥫 已送出罐罐！屋主返嚟會收到 +15🐟，你亦獲得 +10🐟');
        else if (kind === 'pet') showToast('✋ 已送出愛心摸摸！（3 分鐘後可再送）');
        else showToast('💌 已送出可愛祝福！（3 分鐘後可再送）');
      })
      .catch(function () {
        showToast('已喺畫面互動！（雲端同步稍後重試）');
      });
  }

  /* ------------------------------------------------------------------------
     UI Rendering (Header, Cats, Decor, Visit Directory, Share & Visitor)
     ------------------------------------------------------------------------ */
  function formatTimeAgo(ts) {
    if (!ts) return '剛剛';
    var diff = Math.max(0, Math.floor((Date.now() - ts) / 1000));
    if (diff < 60) return '剛剛';
    if (diff < 3600) return Math.floor(diff / 60) + ' 分鐘前';
    if (diff < 86400) return Math.floor(diff / 3600) + ' 小時前';
    return Math.floor(diff / 86400) + ' 日前';
  }

  function renderGuestbook(container, entries) {
    container.innerHTML = '';
    if (!entries || !entries.length) {
      var empty = document.createElement('div');
      empty.className = 'empty-note';
      empty.textContent = '仲未有貓友留言～分享門牌連結俾朋友入嚟餵罐罐啦！';
      container.appendChild(empty);
      return;
    }
    for (var i = 0; i < entries.length; i++) {
      var e = entries[i];
      var row = document.createElement('div');
      row.className = 'guest-item';
      var icon = e.kind === 'treat' ? '🥫 ' : (e.kind === 'pet' ? '✋ ' : '💌 ');
      var head = document.createElement('div');
      head.className = 'guest-item-head';
      var nameSpan = document.createElement('span');
      nameSpan.className = 'guest-name';
      nameSpan.textContent = icon + (e.name || '路過貓友');
      var timeSpan = document.createElement('span');
      timeSpan.className = 'guest-time';
      timeSpan.textContent = formatTimeAgo(e.ts);
      head.appendChild(nameSpan);
      head.appendChild(timeSpan);

      var msgDiv = document.createElement('div');
      msgDiv.className = 'guest-msg';
      msgDiv.textContent = e.msg || '';

      row.appendChild(head);
      row.appendChild(msgDiv);
      container.appendChild(row);
    }
  }

  function renderHeader() {
    var room = currentRoomData();
    houseTitleEl.textContent = room.title || 'ChuiCat 貓屋';
    if (visitingRoom) {
      roomCodeChipEl.textContent = '#' + visitingRoom.code;
      houseMetaEl.textContent = '屋主：' + (visitingRoom.ownerName || '貓友') + ' · 點貓咪摸頭或餵罐罐';
      visitBannerEl.hidden = false;
      visitBannerTextEl.textContent = '👀 正在探訪「' + visitingRoom.title + '」';
      dropCanBtn.hidden = true;
    } else {
      roomCodeChipEl.textContent = state.code ? ('#' + state.code) : '本地預覽';
      houseMetaEl.textContent = '點貓咪摸頭賺幣 · 同步門牌俾朋友探屋';
      visitBannerEl.hidden = true;
      dropCanBtn.hidden = false;
    }
    coinCountEl.textContent = String(state.coins);
    var tIcon = room.timeMode === 'night' ? '🌙' : (room.timeMode === 'sunset' ? '🌇' : '☀️');
    timeBtn.textContent = tIcon;
  }

  function renderCatsPane() {
    activeCatsCountEl.textContent = state.activeCats.length + ' / 4 隻在屋內';
    catsGridEl.innerHTML = '';
    CAT_CATALOG.forEach(function (cat) {
      var owned = state.ownedCats.indexOf(cat.id) !== -1;
      var active = state.activeCats.indexOf(cat.id) !== -1;
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'item-card' + (active ? ' is-equipped' : '');

      var top = document.createElement('div');
      top.className = 'item-card-top';
      var em = document.createElement('span');
      em.className = 'item-emoji';
      em.textContent = cat.emoji;
      var tag = document.createElement('span');
      tag.className = 'item-tag' + (!owned ? ' is-price' : '');
      tag.textContent = active ? '在屋內' : (owned ? '休息中' : '🐟 ' + cat.price);
      top.appendChild(em);
      top.appendChild(tag);

      var name = document.createElement('div');
      name.className = 'item-name';
      name.textContent = cat.name;
      var desc = document.createElement('div');
      desc.className = 'item-desc';
      desc.textContent = cat.desc;

      btn.appendChild(top);
      btn.appendChild(name);
      btn.appendChild(desc);

      btn.addEventListener('click', function () {
        unlockAudio();
        if (!owned) {
          if (state.coins < cat.price) {
            showToast('魚仔幣唔夠呀（需要 ' + cat.price + '🐟），摸貓或探朋友賺幣啦！');
            return;
          }
          state.coins -= cat.price;
          state.ownedCats.push(cat.id);
          if (state.activeCats.length < 4) state.activeCats.push(cat.id);
          sfx.buy();
          showToast('🎉 歡迎新貓咪「' + cat.name + '」搬入貓屋！');
        } else if (active) {
          if (state.activeCats.length <= 1) {
            showToast('貓屋最少要留 1 隻貓咪睇門口呀！');
            return;
          }
          state.activeCats = state.activeCats.filter(function (id) { return id !== cat.id; });
          sfx.tap();
          showToast(cat.name + ' 去咗露台休息一下');
        } else {
          if (state.activeCats.length >= 4) {
            showToast('客廳最多同時放 4 隻貓咪，先讓其中一隻休息吧');
            return;
          }
          state.activeCats.push(cat.id);
          sfx.meow();
          showToast('🐱 ' + cat.name + ' 跳入客廳玩啦！');
        }
        saveLocalState();
        rebuildLiveCats();
        renderHeader();
        renderCatsPane();
        scheduleCloudSync();
      });

      catsGridEl.appendChild(btn);
    });
  }

  function renderDecorPane() {
    decorSlotsEl.innerHTML = '';
    DECOR_TABS.forEach(function (t) {
      var pill = document.createElement('button');
      pill.type = 'button';
      pill.className = 'slot-pill' + (activeDecorTab === t.id ? ' is-active' : '');
      pill.textContent = t.label;
      pill.addEventListener('click', function () {
        unlockAudio();
        sfx.tap();
        activeDecorTab = t.id;
        renderDecorPane();
      });
      decorSlotsEl.appendChild(pill);
    });

    decorGridEl.innerHTML = '';
    if (activeDecorTab === 'theme') {
      THEME_CATALOG.forEach(function (th) {
        var owned = state.ownedThemes.indexOf(th.id) !== -1;
        var equipped = state.theme === th.id;
        var card = makeDecorCard(th.emoji, th.name, th.desc, owned, equipped, th.price, function () {
          if (!owned) {
            if (state.coins < th.price) {
              showToast('需要 ' + th.price + '🐟，摸貓咪或探朋友餵罐罐就可以儲到！');
              return;
            }
            state.coins -= th.price;
            state.ownedThemes.push(th.id);
            sfx.buy();
            showToast('🎨 已解鎖並換上「' + th.name + '」！');
          } else {
            sfx.tap();
            showToast('🎨 已切換至「' + th.name + '」');
          }
          state.theme = th.id;
          saveLocalState();
          renderHeader();
          renderDecorPane();
          scheduleCloudSync();
        });
        decorGridEl.appendChild(card);
      });
      return;
    }

    var list = FURNITURE_CATALOG[activeDecorTab] || [];
    list.forEach(function (item) {
      var owned = state.ownedItems.indexOf(item.id) !== -1;
      var equipped = state.slots[activeDecorTab] === item.id;
      var card = makeDecorCard(item.emoji, item.name, item.desc, owned, equipped, item.price, function () {
        if (!owned) {
          if (state.coins < item.price) {
            showToast('魚仔幣唔夠呀（需要 ' + item.price + '🐟）');
            return;
          }
          state.coins -= item.price;
          state.ownedItems.push(item.id);
          state.slots[activeDecorTab] = item.id;
          sfx.buy();
          showToast('✨ 買咗新傢俬「' + item.name + '」並擺好啦！');
        } else if (equipped) {
          state.slots[activeDecorTab] = 'none';
          sfx.tap();
          showToast('已暫時收起「' + item.name + '」');
        } else {
          state.slots[activeDecorTab] = item.id;
          sfx.tap();
          showToast('🛋️ 已擺放「' + item.name + '」');
        }
        saveLocalState();
        renderHeader();
        renderDecorPane();
        scheduleCloudSync();
      });
      decorGridEl.appendChild(card);
    });
  }

  function makeDecorCard(emoji, name, desc, owned, equipped, price, onClick) {
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'item-card' + (equipped ? ' is-equipped' : '');
    var top = document.createElement('div');
    top.className = 'item-card-top';
    var em = document.createElement('span');
    em.className = 'item-emoji';
    em.textContent = emoji;
    var tag = document.createElement('span');
    tag.className = 'item-tag' + (!owned ? ' is-price' : '');
    tag.textContent = equipped ? '使用中' : (owned ? '已擁有' : '🐟 ' + price);
    top.appendChild(em);
    top.appendChild(tag);

    var nm = document.createElement('div');
    nm.className = 'item-name';
    nm.textContent = name;
    var ds = document.createElement('div');
    ds.className = 'item-desc';
    ds.textContent = desc;

    btn.appendChild(top);
    btn.appendChild(nm);
    btn.appendChild(ds);
    btn.addEventListener('click', function () {
      unlockAudio();
      onClick();
    });
    return btn;
  }

  function renderDirectoryList() {
    directoryListEl.innerHTML = '';
    var combined = [];
    OFFICIAL_HOUSES.forEach(function (oh) {
      var fresh = getOfficialHouseByCode(oh.code);
      combined.push({
        code: fresh.code,
        title: '⭐ ' + fresh.title,
        ownerName: fresh.ownerName,
        catCount: fresh.cats.length,
        treats: fresh.treats,
        official: true
      });
    });
    directoryRooms.forEach(function (r) {
      if (!r || !r.code || r.code === state.code) return;
      combined.push(r);
    });

    combined.forEach(function (item) {
      var row = document.createElement('button');
      row.type = 'button';
      row.className = 'house-row';

      var main = document.createElement('div');
      main.className = 'house-row-main';
      var t = document.createElement('div');
      t.className = 'house-row-title';
      t.textContent = item.title || '貓友嘅貓屋';
      var sub = document.createElement('div');
      sub.className = 'house-row-sub';
      sub.textContent = '#' + item.code + ' · ' + (item.ownerName || '貓友') + ' · 🐱' + (item.catCount || 1) + ' · 🥫' + (item.treats || 0);
      main.appendChild(t);
      main.appendChild(sub);

      var go = document.createElement('span');
      go.className = 'house-row-go';
      go.textContent = '入屋探訪';

      row.appendChild(main);
      row.appendChild(go);
      row.addEventListener('click', function () {
        unlockAudio();
        visitRoomByCode(item.code);
      });
      directoryListEl.appendChild(row);
    });
  }

  function renderSharePane() {
    shareCodeDisplayEl.textContent = state.code ? ('#' + state.code) : '點擊右側生成門牌';
    shareStatsEl.textContent = '🥫 收到 ' + state.treats + ' 個罐罐 · ✋ ' + state.pets + ' 次摸頭 · 👀 ' + state.visits + ' 次探訪';
    if (document.activeElement !== houseTitleInput) houseTitleInput.value = state.title;
    if (document.activeElement !== ownerNameInput) ownerNameInput.value = state.ownerName;
    isPublicToggle.checked = Boolean(state.isPublic);
    backupCodeOut.value = (state.code || 'UNSYNCED') + ':' + state.ownerKey;
    renderGuestbook(ownerGuestbookEl, state.guestbook);

    var unread = Math.max(0, (state.guestbook ? state.guestbook.length : 0) - (state.seenGuestCount || 0));
    if (unread > 0) {
      guestBadgeEl.textContent = String(Math.min(99, unread));
      guestBadgeEl.hidden = false;
    } else {
      guestBadgeEl.hidden = true;
    }
  }

  function renderVisitorPanel() {
    if (!visitingRoom) return;
    visitorRoomNameEl.textContent = visitingRoom.title + '（#' + visitingRoom.code + '）';
    visitorRoomStatsEl.textContent = '屋主：' + (visitingRoom.ownerName || '貓友') + ' · 🥫 ' + (visitingRoom.treats || 0) + ' 罐罐 · ✋ ' + (visitingRoom.pets || 0) + ' 摸頭';
    if (!visitorNameInput.value && state.ownerName) {
      visitorNameInput.value = state.ownerName;
    }
    presetGridEl.innerHTML = '';
    PRESET_BLESSINGS.forEach(function (item) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'preset-btn';
      btn.textContent = item.emoji + ' ' + item.label;
      btn.addEventListener('click', function () {
        unlockAudio();
        sendVisitorAction('note', item.id);
      });
      presetGridEl.appendChild(btn);
    });
    syncVisitorCooldownUi();
    renderGuestbook(visitorGuestbookEl, visitingRoom.guestbook || []);
  }

  function renderAllUi() {
    renderHeader();
    if (visitingRoom) {
      ownerPanelEl.hidden = true;
      visitorPanelEl.hidden = false;
      renderVisitorPanel();
    } else {
      ownerPanelEl.hidden = false;
      visitorPanelEl.hidden = true;
      renderCatsPane();
      renderDecorPane();
      renderDirectoryList();
      renderSharePane();
    }
  }

  /* ------------------------------------------------------------------------
     Retina HD-2D Drawing Helpers (Room, Window, 18 Furniture Items, 6 Cats)
     ------------------------------------------------------------------------ */
  function roundRectPath(c, x, y, w, h, r) {
    var rad = Math.min(r, w / 2, h / 2);
    c.beginPath();
    c.moveTo(x + rad, y);
    c.arcTo(x + w, y, x + w, y + h, rad);
    c.arcTo(x + w, y + h, x, y + h, rad);
    c.arcTo(x, y + h, x, y, rad);
    c.arcTo(x, y, x + w, y, rad);
    c.closePath();
  }

  function drawRoomBackground(room) {
    var th = getThemeObj(room.theme);
    var isNight = room.timeMode === 'night';
    var isSunset = room.timeMode === 'sunset';

    // Back Wall
    var wg = ctx.createLinearGradient(0, 0, 0, FLOOR_Y);
    wg.addColorStop(0, th.wallTop);
    wg.addColorStop(1, th.wallBot);
    ctx.fillStyle = wg;
    ctx.fillRect(0, 0, VIEW_W, FLOOR_Y);

    // Subtle vertical wallpaper stripes
    ctx.fillStyle = room.theme === 'starry' ? 'rgba(255,255,255,0.03)' : 'rgba(130, 86, 46, 0.03)';
    for (var sx = 0; sx < VIEW_W; sx += 44) {
      ctx.fillRect(sx, 0, 22, FLOOR_Y);
    }

    // Wainscoting lower wall panel
    ctx.fillStyle = th.wainscot;
    ctx.fillRect(0, 312, VIEW_W, FLOOR_Y - 312);
    ctx.fillStyle = th.trim;
    ctx.fillRect(0, 306, VIEW_W, 9);
    ctx.fillRect(0, FLOOR_Y - 12, VIEW_W, 12);

    ctx.strokeStyle = 'rgba(84, 52, 26, 0.14)';
    ctx.lineWidth = 2;
    for (var px = 36; px < VIEW_W; px += 90) {
      roundRectPath(ctx, px, 328, 66, 86, 6);
      ctx.stroke();
    }

    // Large Sunlit Apartment Window (Upper Left-Center)
    drawWindow(175, 58, 250, 206, room.timeMode);

    // Cozy Wood Floor / Tatami
    var fg = ctx.createLinearGradient(0, FLOOR_Y, 0, VIEW_H);
    fg.addColorStop(0, th.floorTop);
    fg.addColorStop(1, th.floorBot);
    ctx.fillStyle = fg;
    ctx.fillRect(0, FLOOR_Y, VIEW_W, VIEW_H - FLOOR_Y);

    // Perspective Wood Planks or Tatami Grid
    ctx.strokeStyle = th.plankLine;
    ctx.lineWidth = 2;
    if (room.theme === 'tatami') {
      for (var ty = FLOOR_Y + 52; ty < VIEW_H; ty += 68) {
        ctx.beginPath(); ctx.moveTo(0, ty); ctx.lineTo(VIEW_W, ty); ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(62, 76, 42, 0.35)';
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(240, FLOOR_Y); ctx.lineTo(185, VIEW_H); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(490, FLOOR_Y); ctx.lineTo(545, VIEW_H); ctx.stroke();
    } else {
      for (var fy = FLOOR_Y + 34; fy < VIEW_H; fy += 38) {
        ctx.beginPath(); ctx.moveTo(0, fy); ctx.lineTo(VIEW_W, fy); ctx.stroke();
      }
      for (var col = -2; col <= 8; col++) {
        var topX = col * 110;
        var botX = VIEW_W / 2 + (topX - VIEW_W / 2) * 1.42;
        ctx.beginPath(); ctx.moveTo(topX, FLOOR_Y); ctx.lineTo(botX, VIEW_H); ctx.stroke();
      }
    }

    // Warm diagonal sunlight beams streaming from window onto the floor
    if (!isNight) {
      ctx.save();
      var beamG = ctx.createLinearGradient(200, 120, 440, 620);
      if (isSunset) {
        beamG.addColorStop(0, 'rgba(255, 190, 118, 0.28)');
        beamG.addColorStop(1, 'rgba(255, 168, 92, 0.0)');
      } else {
        beamG.addColorStop(0, 'rgba(255, 250, 224, 0.28)');
        beamG.addColorStop(1, 'rgba(255, 248, 210, 0.0)');
      }
      ctx.fillStyle = beamG;
      ctx.beginPath();
      ctx.moveTo(184, 260);
      ctx.lineTo(418, 260);
      ctx.lineTo(585, 650);
      ctx.lineTo(285, 650);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Starry theme ceiling stars
    if (room.theme === 'starry') {
      ctx.fillStyle = 'rgba(255, 244, 196, 0.65)';
      for (var st = 0; st < 18; st++) {
        var stx = (st * 97 + 40) % VIEW_W;
        var sty = 18 + (st * 53) % 260;
        var r = 1.5 + Math.sin(animTime * 2.5 + st) * 0.9;
        ctx.beginPath(); ctx.arc(stx, sty, Math.max(0.6, r), 0, Math.PI * 2); ctx.fill();
      }
    }
  }

  function drawWindow(x, y, w, h, timeMode) {
    ctx.save();
    // Outer shadow & frame
    ctx.fillStyle = 'rgba(72, 46, 24, 0.14)';
    roundRectPath(ctx, x - 6, y + 6, w + 12, h + 14, 14);
    ctx.fill();

    // Sky gradient inside window
    roundRectPath(ctx, x, y, w, h, 10);
    ctx.save();
    ctx.clip();
    var sg = ctx.createLinearGradient(x, y, x, y + h);
    if (timeMode === 'night') {
      sg.addColorStop(0, '#131f3b');
      sg.addColorStop(1, '#2d4470');
    } else if (timeMode === 'sunset') {
      sg.addColorStop(0, '#ec8265');
      sg.addColorStop(0.55, '#f6ba77');
      sg.addColorStop(1, '#fde4b0');
    } else {
      sg.addColorStop(0, '#7dc4f2');
      sg.addColorStop(0.65, '#bae5fc');
      sg.addColorStop(1, '#e8f7ff');
    }
    ctx.fillStyle = sg;
    ctx.fillRect(x, y, w, h);

    if (timeMode === 'night') {
      // Crescent Moon & Stars
      ctx.fillStyle = '#fff3b8';
      ctx.beginPath(); ctx.arc(x + 190, y + 54, 22, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#1b2c4e';
      ctx.beginPath(); ctx.arc(x + 200, y + 48, 19, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff9db';
      for (var i = 0; i < 12; i++) {
        var sx = x + 18 + (i * 41) % (w - 36);
        var sy = y + 16 + (i * 29) % 105;
        ctx.beginPath(); ctx.arc(sx, sy, 1.8, 0, Math.PI * 2); ctx.fill();
      }
    } else {
      // Sun + drifting fluffy clouds
      if (timeMode === 'sunset') {
        ctx.fillStyle = 'rgba(255, 240, 185, 0.85)';
        ctx.beginPath(); ctx.arc(x + 178, y + 132, 26, 0, Math.PI * 2); ctx.fill();
      }
      var drift = (animTime * 9) % (w + 90);
      ctx.fillStyle = timeMode === 'sunset' ? 'rgba(255, 232, 206, 0.72)' : 'rgba(255, 255, 255, 0.88)';
      for (var cl = 0; cl < 2; cl++) {
        var cx = x - 45 + ((drift + cl * 155) % (w + 90));
        var cy = y + 48 + cl * 38;
        ctx.beginPath();
        ctx.arc(cx, cy, 17, 0, Math.PI * 2);
        ctx.arc(cx + 18, cy - 6, 21, 0, Math.PI * 2);
        ctx.arc(cx + 38, cy, 16, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Distant warm HK/Japanese rooftop silhouettes
    ctx.fillStyle = timeMode === 'night' ? '#17223a' : (timeMode === 'sunset' ? '#9e5d56' : '#8cb6cc');
    ctx.fillRect(x, y + h - 46, 56, 46);
    ctx.fillRect(x + 52, y + h - 64, 48, 64);
    ctx.fillRect(x + 112, y + h - 38, 64, 38);
    ctx.fillRect(x + 182, y + h - 54, 70, 54);
    if (timeMode === 'night') {
      ctx.fillStyle = '#ffe08a';
      ctx.fillRect(x + 64, y + h - 52, 8, 10);
      ctx.fillRect(x + 78, y + h - 52, 8, 10);
      ctx.fillRect(x + 196, y + h - 40, 10, 10);
      ctx.fillRect(x + 216, y + h - 40, 10, 10);
    }
    ctx.restore();

    // Wooden Mullion Window Frame
    ctx.strokeStyle = '#9c6c42';
    ctx.lineWidth = 10;
    roundRectPath(ctx, x, y, w, h, 10);
    ctx.stroke();

    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(x + w / 2, y); ctx.lineTo(x + w / 2, y + h);
    ctx.moveTo(x, y + h * 0.56); ctx.lineTo(x + w, y + h * 0.56);
    ctx.stroke();

    // Soft linen curtains on edges
    ctx.fillStyle = 'rgba(255, 248, 236, 0.85)';
    ctx.beginPath();
    ctx.moveTo(x - 10, y - 4); ctx.lineTo(x + 36, y - 4);
    ctx.quadraticCurveTo(x + 18, y + h * 0.55, x + 28, y + h + 8);
    ctx.lineTo(x - 10, y + h + 8); ctx.closePath(); ctx.fill();

    ctx.beginPath();
    ctx.moveTo(x + w + 10, y - 4); ctx.lineTo(x + w - 36, y - 4);
    ctx.quadraticCurveTo(x + w - 18, y + h * 0.55, x + w - 28, y + h + 8);
    ctx.lineTo(x + w + 10, y + h + 8); ctx.closePath(); ctx.fill();

    // Window sill
    ctx.fillStyle = '#b48050';
    roundRectPath(ctx, x - 14, y + h - 2, w + 28, 14, 5);
    ctx.fill();
    ctx.restore();
  }

  /* Wall Decor (garland_lights | clock_cat | neon_chuicat) */
  function drawWallSlot(itemId, timeMode) {
    if (!itemId || itemId === 'none') return;
    ctx.save();
    if (itemId === 'garland_lights') {
      ctx.strokeStyle = '#8d6746';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(20, 34);
      ctx.quadraticCurveTo(360, 102, VIEW_W - 20, 34);
      ctx.stroke();
      for (var i = 1; i <= 9; i++) {
        var t = i / 10;
        var lx = 20 + t * (VIEW_W - 40);
        var ly = 34 + Math.sin(t * Math.PI) * 34;
        var glow = 0.72 + Math.sin(animTime * 3 + i) * 0.22;
        var rg = ctx.createRadialGradient(lx, ly + 8, 2, lx, ly + 8, timeMode === 'night' ? 30 : 18);
        rg.addColorStop(0, 'rgba(255, 240, 175, ' + glow + ')');
        rg.addColorStop(1, 'rgba(255, 200, 95, 0)');
        ctx.fillStyle = rg;
        ctx.beginPath(); ctx.arc(lx, ly + 8, 30, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fff5cc';
        ctx.beginPath(); ctx.arc(lx, ly + 7, 5.5, 0, Math.PI * 2); ctx.fill();
      }
    } else if (itemId === 'clock_cat') {
      var cx = 562, cy = 128;
      // Swinging tail pendulum
      var swing = Math.sin(animTime * 3.2) * 0.28;
      ctx.save();
      ctx.translate(cx, cy + 32);
      ctx.rotate(swing);
      ctx.strokeStyle = '#2d2926';
      ctx.lineWidth = 9;
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(10, 26, 0, 52); ctx.stroke();
      ctx.restore();
      // Cat silhouette clock
      ctx.fillStyle = '#2d2926';
      ctx.beginPath(); ctx.arc(cx, cy, 34, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.moveTo(cx - 28, cy - 14); ctx.lineTo(cx - 22, cy - 42); ctx.lineTo(cx - 6, cy - 28); ctx.fill();
      ctx.beginPath(); ctx.moveTo(cx + 28, cy - 14); ctx.lineTo(cx + 22, cy - 42); ctx.lineTo(cx + 6, cy - 28); ctx.fill();
      ctx.fillStyle = '#fffaf0';
      ctx.beginPath(); ctx.arc(cx, cy, 24, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#3b281c'; ctx.lineWidth = 3; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx, cy - 14); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + 11, cy + 5); ctx.stroke();
    } else if (itemId === 'neon_chuicat') {
      var nx = 468, ny = 88, nw = 204, nh = 74;
      ctx.fillStyle = '#3b281c';
      roundRectPath(ctx, nx, ny, nw, nh, 16);
      ctx.fill();
      ctx.shadowColor = '#ffb84d';
      ctx.shadowBlur = timeMode === 'night' ? 24 : 10;
      ctx.strokeStyle = '#ffd573';
      ctx.lineWidth = 4;
      roundRectPath(ctx, nx + 5, ny + 5, nw - 10, nh - 10, 12);
      ctx.stroke();
      ctx.fillStyle = '#fff2c2';
      ctx.font = '900 24px "PingFang HK", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('🐾 CHUICAT', nx + nw / 2, ny + 46);
    }
    ctx.restore();
  }

  /* Left Slot (plant_monstera | bookshelf_cozy | aquarium_gold | fireplace_warm) */
  function drawLeftSlot(itemId) {
    if (!itemId || itemId === 'none') return;
    ctx.save();
    // Contact shadow
    ctx.fillStyle = 'rgba(60, 36, 18, 0.16)';
    ctx.beginPath(); ctx.ellipse(98, 494, 72, 16, 0, 0, Math.PI * 2); ctx.fill();

    if (itemId === 'plant_monstera') {
      // Ceramic pot
      ctx.fillStyle = '#d98a5f';
      ctx.beginPath(); ctx.moveTo(64, 434); ctx.lineTo(132, 434); ctx.lineTo(122, 492); ctx.lineTo(74, 492); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#e7a47c';
      roundRectPath(ctx, 58, 422, 80, 16, 7); ctx.fill();
      // Lush leaves swaying gently
      var sway = Math.sin(animTime * 1.8) * 3;
      var leaves = [
        { x: 64 + sway, y: 374, rx: 30, ry: 20, rot: -0.5, col: '#4a8a56' },
        { x: 132 + sway, y: 382, rx: 28, ry: 18, rot: 0.45, col: '#3e774a' },
        { x: 96 + sway * 1.2, y: 344, rx: 32, ry: 22, rot: -0.1, col: '#5aa067' },
        { x: 82, y: 404, rx: 22, ry: 14, rot: -0.3, col: '#69ad74' }
      ];
      ctx.strokeStyle = '#3c6e46'; ctx.lineWidth = 4;
      leaves.forEach(function (lf) {
        ctx.beginPath(); ctx.moveTo(98, 424); ctx.quadraticCurveTo(98, lf.y + 20, lf.x, lf.y); ctx.stroke();
      });
      leaves.forEach(function (lf) {
        ctx.save();
        ctx.translate(lf.x, lf.y); ctx.rotate(lf.rot);
        ctx.fillStyle = lf.col;
        ctx.beginPath(); ctx.ellipse(0, 0, lf.rx, lf.ry, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(-lf.rx + 6, 0); ctx.lineTo(lf.rx - 6, 0); ctx.stroke();
        ctx.restore();
      });
    } else if (itemId === 'bookshelf_cozy') {
      ctx.fillStyle = '#a46c3e';
      roundRectPath(ctx, 30, 314, 132, 180, 10); ctx.fill();
      ctx.fillStyle = '#6d4425';
      ctx.fillRect(42, 330, 108, 44);
      ctx.fillRect(42, 386, 108, 44);
      ctx.fillRect(42, 442, 108, 40);
      // Colorful books
      var colors = ['#e07a5f', '#f2cc8f', '#81b29a', '#6d8cb0', '#d68c74'];
      for (var b = 0; b < 5; b++) {
        ctx.fillStyle = colors[b];
        ctx.fillRect(48 + b * 19, 340 + (b % 2) * 4, 15, 34 - (b % 2) * 4);
        ctx.fillStyle = colors[(b + 2) % 5];
        ctx.fillRect(50 + b * 18, 395, 14, 35);
      }
      // Little succulent on top
      ctx.fillStyle = '#f5e4cd';
      ctx.fillRect(78, 294, 28, 20);
      ctx.fillStyle = '#5a9a65';
      ctx.beginPath(); ctx.arc(92, 290, 13, 0, Math.PI * 2); ctx.fill();
    } else if (itemId === 'aquarium_gold') {
      // Wooden stand
      ctx.fillStyle = '#9c673b';
      roundRectPath(ctx, 34, 412, 130, 82, 8); ctx.fill();
      // Glass tank
      var wg = ctx.createLinearGradient(0, 326, 0, 412);
      wg.addColorStop(0, '#9be3fa'); wg.addColorStop(1, '#58b4de');
      ctx.fillStyle = wg;
      roundRectPath(ctx, 38, 326, 122, 86, 8); ctx.fill();
      // Gravel & seaweed
      ctx.fillStyle = '#e7c894';
      ctx.fillRect(40, 396, 118, 14);
      ctx.strokeStyle = '#3c9963'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(60, 400); ctx.quadraticCurveTo(54 + Math.sin(animTime * 2) * 6, 372, 62, 350); ctx.stroke();
      // Swimming goldfish
      var fx = 98 + Math.sin(animTime * 1.6) * 32;
      var fy = 364 + Math.cos(animTime * 2.1) * 9;
      var fdir = Math.cos(animTime * 1.6) >= 0 ? 1 : -1;
      ctx.fillStyle = '#ff7833';
      ctx.beginPath(); ctx.ellipse(fx, fy, 11, 7, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.moveTo(fx - fdir * 9, fy); ctx.lineTo(fx - fdir * 18, fy - 7); ctx.lineTo(fx - fdir * 18, fy + 7); ctx.closePath(); ctx.fill();
      // Bubbles
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      var by = 390 - ((animTime * 28) % 52);
      ctx.beginPath(); ctx.arc(130, by, 3, 0, Math.PI * 2); ctx.fill();
      // Glass rim
      ctx.strokeStyle = '#e8f9ff'; ctx.lineWidth = 3;
      roundRectPath(ctx, 38, 326, 122, 86, 8); ctx.stroke();
    } else if (itemId === 'fireplace_warm') {
      // Brick mantle
      ctx.fillStyle = '#b45c43';
      roundRectPath(ctx, 24, 336, 148, 158, 8); ctx.fill();
      ctx.fillStyle = '#8b4d31';
      roundRectPath(ctx, 18, 326, 160, 18, 6); ctx.fill();
      // Dark hearth
      ctx.fillStyle = '#2d1c15';
      roundRectPath(ctx, 50, 390, 96, 102, 42); ctx.fill();
      // Flickering flame + warm radial glow
      var flk = Math.sin(animTime * 10) * 4;
      var fg = ctx.createRadialGradient(98, 456, 8, 98, 456, 85);
      fg.addColorStop(0, 'rgba(255, 198, 92, 0.55)');
      fg.addColorStop(1, 'rgba(255, 140, 50, 0)');
      ctx.fillStyle = fg;
      ctx.beginPath(); ctx.arc(98, 456, 85, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ff7b29';
      ctx.beginPath();
      ctx.moveTo(74, 480); ctx.quadraticCurveTo(98, 412 + flk, 122, 480); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffe169';
      ctx.beginPath();
      ctx.moveTo(84, 480); ctx.quadraticCurveTo(98, 434 - flk, 112, 480); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }

  /* Center Floor Slot (rug_cream | rug_strawberry | box_castle | kotatsu_warm) */
  function drawCenterSlot(itemId) {
    if (!itemId || itemId === 'none') return;
    ctx.save();
    if (itemId === 'rug_cream') {
      ctx.fillStyle = '#f5ead6';
      ctx.beginPath(); ctx.ellipse(360, 578, 168, 66, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#d9bea0'; ctx.lineWidth = 4; ctx.setLineDash([10, 7]);
      ctx.beginPath(); ctx.ellipse(360, 578, 152, 54, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
    } else if (itemId === 'rug_strawberry') {
      ctx.fillStyle = '#f8c8cd';
      ctx.beginPath(); ctx.ellipse(360, 578, 156, 62, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#e58894'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.ellipse(360, 578, 156, 62, 0, 0, Math.PI * 2); ctx.stroke();
      // Strawberry seeds
      ctx.fillStyle = '#fff5e4';
      for (var s = 0; s < 10; s++) {
        var sa = (Math.PI * 2 * s) / 10;
        ctx.beginPath();
        ctx.ellipse(360 + Math.cos(sa) * 102, 578 + Math.sin(sa) * 36, 4, 2.5, sa, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (itemId === 'box_castle') {
      ctx.fillStyle = 'rgba(60, 36, 18, 0.16)';
      ctx.beginPath(); ctx.ellipse(358, 566, 98, 26, 0, 0, Math.PI * 2); ctx.fill();
      // Cardboard box
      ctx.fillStyle = '#d6a46c';
      roundRectPath(ctx, 276, 474, 164, 88, 6); ctx.fill();
      ctx.fillStyle = '#b9834b';
      ctx.beginPath(); ctx.moveTo(276, 474); ctx.lineTo(256, 454); ctx.lineTo(356, 454); ctx.lineTo(358, 474); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(440, 474); ctx.lineTo(460, 454); ctx.lineTo(362, 454); ctx.lineTo(360, 474); ctx.closePath(); ctx.fill();
      // Cat doorway cutout
      ctx.fillStyle = '#5a3a1f';
      roundRectPath(ctx, 326, 504, 64, 58, 28); ctx.fill();
      ctx.fillStyle = '#754c29';
      ctx.font = '800 16px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('CAT BOX', 358, 496);
    } else if (itemId === 'kotatsu_warm') {
      // Quilt skirt
      ctx.fillStyle = '#d96b4d';
      roundRectPath(ctx, 240, 500, 240, 92, 26); ctx.fill();
      ctx.strokeStyle = '#f8e6cf'; ctx.lineWidth = 4;
      roundRectPath(ctx, 250, 510, 220, 74, 20); ctx.stroke();
      // Wooden tabletop
      ctx.fillStyle = '#c58b52';
      roundRectPath(ctx, 266, 482, 188, 56, 12); ctx.fill();
      ctx.strokeStyle = '#925e30'; ctx.lineWidth = 3; ctx.stroke();
      // Bowl of mandarins on table
      ctx.fillStyle = '#fff5e6';
      ctx.beginPath(); ctx.ellipse(360, 514, 26, 10, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#f38c2c';
      ctx.beginPath(); ctx.arc(350, 508, 9, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(368, 509, 9, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(359, 501, 8, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  /* Right Large Slot (tower_wood | tent_boho | window_hammock | sofa_mustard) */
  function drawRightSlot(itemId) {
    if (!itemId || itemId === 'none') return;
    ctx.save();
    ctx.fillStyle = 'rgba(60, 36, 18, 0.16)';
    ctx.beginPath(); ctx.ellipse(592, 510, 92, 22, 0, 0, Math.PI * 2); ctx.fill();

    if (itemId === 'tower_wood') {
      // Base board
      ctx.fillStyle = '#c6925c';
      roundRectPath(ctx, 516, 486, 152, 24, 8); ctx.fill();
      // Sisal scratching posts
      ctx.fillStyle = '#dfc196';
      ctx.fillRect(546, 336, 22, 154);
      ctx.fillRect(622, 396, 20, 94);
      ctx.strokeStyle = 'rgba(136, 98, 55, 0.35)'; ctx.lineWidth = 2;
      for (var y = 344; y < 484; y += 10) {
        ctx.beginPath(); ctx.moveTo(546, y); ctx.lineTo(568, y); ctx.stroke();
      }
      // Mid shelf & Condo box
      ctx.fillStyle = '#d39f69';
      roundRectPath(ctx, 590, 384, 84, 18, 7); ctx.fill();
      ctx.fillStyle = '#b47a44';
      roundRectPath(ctx, 518, 308, 102, 22, 10); ctx.fill();
      // Soft top cushion
      ctx.fillStyle = '#fff5e4';
      roundRectPath(ctx, 524, 294, 90, 18, 9); ctx.fill();
      // Hanging pom-pom toy
      var sway = Math.sin(animTime * 2.5) * 8;
      ctx.strokeStyle = '#9c7852'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(596, 330); ctx.lineTo(596 + sway, 362); ctx.stroke();
      ctx.fillStyle = '#e58870';
      ctx.beginPath(); ctx.arc(596 + sway, 366, 8, 0, Math.PI * 2); ctx.fill();
    } else if (itemId === 'tent_boho') {
      // Teepee poles
      ctx.strokeStyle = '#9e6a3c'; ctx.lineWidth = 7; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(596, 316); ctx.lineTo(516, 502); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(596, 316); ctx.lineTo(676, 502); ctx.stroke();
      // Fabric tent
      ctx.fillStyle = '#f8efe1';
      ctx.beginPath(); ctx.moveTo(596, 336); ctx.lineTo(514, 502); ctx.lineTo(678, 502); ctx.closePath(); ctx.fill();
      // Cozy inner entrance
      ctx.fillStyle = '#6f4e37';
      ctx.beginPath(); ctx.moveTo(596, 404); ctx.lineTo(558, 502); ctx.lineTo(634, 502); ctx.closePath(); ctx.fill();
      // Pom-pom trim
      ctx.fillStyle = '#d97a54';
      for (var p = 0; p < 5; p++) {
        ctx.beginPath(); ctx.arc(560 + p * 18, 500, 5, 0, Math.PI * 2); ctx.fill();
      }
    } else if (itemId === 'window_hammock') {
      ctx.strokeStyle = '#a97444'; ctx.lineWidth = 10; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(520, 504); ctx.lineTo(536, 392); ctx.lineTo(652, 392); ctx.lineTo(668, 504); ctx.stroke();
      // Curved cloud hammock sling
      ctx.fillStyle = '#fff6e8';
      ctx.beginPath();
      ctx.moveTo(534, 400);
      ctx.quadraticCurveTo(594, 466, 654, 400);
      ctx.quadraticCurveTo(594, 434, 534, 400);
      ctx.fill();
      ctx.strokeStyle = '#dfb890'; ctx.lineWidth = 3; ctx.stroke();
    } else if (itemId === 'sofa_mustard') {
      ctx.fillStyle = '#dca239';
      roundRectPath(ctx, 504, 386, 178, 86, 22); ctx.fill();
      ctx.fillStyle = '#ebb44d';
      roundRectPath(ctx, 514, 432, 158, 56, 16); ctx.fill();
      ctx.fillStyle = '#c48824';
      roundRectPath(ctx, 496, 424, 24, 66, 11); ctx.fill();
      roundRectPath(ctx, 666, 424, 24, 66, 11); ctx.fill();
      // Wooden legs
      ctx.fillStyle = '#734725';
      ctx.fillRect(516, 486, 12, 18);
      ctx.fillRect(658, 486, 12, 18);
      // Throw pillow
      ctx.fillStyle = '#fff5e4';
      roundRectPath(ctx, 532, 408, 38, 34, 10); ctx.fill();
    }
    ctx.restore();
  }

  /* Front Feeding Slot (bowl_ceramic | fountain_water | feeder_auto) */
  function drawFrontSlot(itemId) {
    if (!itemId || itemId === 'none') return;
    ctx.save();
    ctx.fillStyle = 'rgba(60, 36, 18, 0.15)';
    ctx.beginPath(); ctx.ellipse(142, 684, 66, 15, 0, 0, Math.PI * 2); ctx.fill();

    if (itemId === 'bowl_ceramic') {
      // Mat
      ctx.fillStyle = '#f0dec6';
      roundRectPath(ctx, 82, 662, 120, 36, 14); ctx.fill();
      // Two ceramic bowls
      ctx.fillStyle = '#e58870';
      roundRectPath(ctx, 94, 654, 44, 26, 10); ctx.fill();
      ctx.fillStyle = '#8b572a';
      ctx.beginPath(); ctx.ellipse(116, 658, 17, 6, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#75b5c9';
      roundRectPath(ctx, 146, 654, 44, 26, 10); ctx.fill();
      ctx.fillStyle = '#b9e8f8';
      ctx.beginPath(); ctx.ellipse(168, 658, 17, 6, 0, 0, Math.PI * 2); ctx.fill();
    } else if (itemId === 'fountain_water') {
      ctx.fillStyle = '#fffaf2';
      roundRectPath(ctx, 100, 636, 84, 46, 18); ctx.fill();
      ctx.fillStyle = '#8cd8f5';
      ctx.beginPath(); ctx.ellipse(142, 646, 34, 11, 0, 0, Math.PI * 2); ctx.fill();
      // Animated water spout
      var ripple = Math.sin(animTime * 6) * 2;
      ctx.strokeStyle = '#dff6ff'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(142, 642); ctx.quadraticCurveTo(132, 616 + ripple, 122, 644); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(142, 642); ctx.quadraticCurveTo(152, 616 - ripple, 162, 644); ctx.stroke();
    } else if (itemId === 'feeder_auto') {
      ctx.fillStyle = '#f7f2ea';
      roundRectPath(ctx, 108, 594, 66, 84, 16); ctx.fill();
      ctx.fillStyle = '#e5ccb0';
      roundRectPath(ctx, 118, 608, 46, 34, 8); ctx.fill();
      ctx.fillStyle = '#52825c';
      ctx.beginPath(); ctx.arc(141, 654, 5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#d3d9df';
      ctx.beginPath(); ctx.ellipse(141, 680, 32, 11, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  /* Floor Toy Slot (yarn_ball | scratcher_cactus | mouse_windup) */
  function drawToySlot(itemId) {
    if (!itemId || itemId === 'none') return;
    ctx.save();
    if (itemId === 'yarn_ball') {
      var bx = 564, by = 664;
      ctx.fillStyle = 'rgba(60, 36, 18, 0.16)';
      ctx.beginPath(); ctx.ellipse(bx, by + 18, 26, 8, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#d9624b'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(bx + 18, by + 12); ctx.quadraticCurveTo(bx + 54, by + 26, bx + 72, by + 10); ctx.stroke();
      ctx.fillStyle = '#e06c53';
      ctx.beginPath(); ctx.arc(bx, by, 22, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#f5a592'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(bx - 4, by - 4, 14, 0.3, 2.8); ctx.stroke();
      ctx.beginPath(); ctx.arc(bx + 5, by + 4, 13, 3.3, 5.7); ctx.stroke();
    } else if (itemId === 'scratcher_cactus') {
      var cx = 574, cy = 668;
      ctx.fillStyle = '#c89660';
      ctx.beginPath(); ctx.ellipse(cx, cy + 8, 38, 12, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#5f9e66';
      roundRectPath(ctx, cx - 14, cy - 76, 28, 84, 14); ctx.fill();
      roundRectPath(ctx, cx - 36, cy - 52, 26, 18, 9); ctx.fill();
      roundRectPath(ctx, cx + 10, cy - 62, 26, 18, 9); ctx.fill();
      // Little yellow flower on top
      ctx.fillStyle = '#f7cf54';
      ctx.beginPath(); ctx.arc(cx, cy - 78, 8, 0, Math.PI * 2); ctx.fill();
    } else if (itemId === 'mouse_windup') {
      var mx = 556 + Math.sin(animTime * 2.2) * 16;
      var my = 668;
      ctx.fillStyle = 'rgba(60, 36, 18, 0.14)';
      ctx.beginPath(); ctx.ellipse(mx, my + 12, 24, 7, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#9ca6b3';
      ctx.beginPath(); ctx.ellipse(mx, my, 22, 13, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#f4b5c1';
      ctx.beginPath(); ctx.arc(mx - 12, my - 10, 7, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#2d2926';
      ctx.beginPath(); ctx.arc(mx - 16, my - 2, 2.5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#f4b5c1'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(mx + 20, my); ctx.quadraticCurveTo(mx + 38, my - 10, mx + 44, my + 4); ctx.stroke();
    }
    ctx.restore();
  }

  /* Tuna Can Entity on Floor */
  function drawTunaCan(can) {
    ctx.save();
    ctx.fillStyle = 'rgba(60, 36, 18, 0.18)';
    ctx.beginPath(); ctx.ellipse(can.x, can.targetY + 14, 28, 9, 0, 0, Math.PI * 2); ctx.fill();
    // Silver tin
    ctx.fillStyle = '#c7d2dc';
    roundRectPath(ctx, can.x - 24, can.y - 12, 48, 24, 7); ctx.fill();
    ctx.fillStyle = '#d9624b';
    ctx.fillRect(can.x - 24, can.y - 2, 48, 10);
    // Tuna top
    ctx.fillStyle = '#f3a487';
    ctx.beginPath(); ctx.ellipse(can.x, can.y - 11, 21, 7, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(can.x, can.y - 11, 23, 8, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }

  /* Hand-Drawn HD ChuiCat Cast Renderer (6 Distinct Adorable Cats) */
  function drawCatEntity(cat) {
    ctx.save();
    var bob = cat.mood === 'walk' ? Math.abs(Math.sin(cat.walkPhase)) * 6 : Math.sin(animTime * 2.4 + cat.x) * 1.6;
    var cx = cat.x;
    var cy = cat.y - bob;
    var dir = cat.dir;
    var isHappy = cat.happyTimer > 0 || cat.mood === 'eat';
    var isNap = cat.mood === 'nap' && !isHappy;
    var isBlinking = (cat.blinkTimer < 0.14) || isNap;

    // Ground shadow
    ctx.fillStyle = 'rgba(56, 34, 16, 0.18)';
    ctx.beginPath(); ctx.ellipse(cat.x, cat.y + 24, 38, 12, 0, 0, Math.PI * 2); ctx.fill();

    ctx.translate(cx, cy);
    if (dir < 0) ctx.scale(-1, 1);

    // Palette per cat
    var fur = '#ffffff';
    var outline = '#5e493b';
    var innerEar = '#f7b6c2';
    var outerEar = '#ffffff';
    var eyeColor = '#7ab83e';
    var noseColor = '#f197a9';
    var cheekColor = 'rgba(246, 152, 164, 0.42)';

    if (cat.id === 'chuicat') {
      fur = '#f7cf54';
      outline = '#473317';
      outerEar = '#1a1817'; // Signature solid black ear backs!
      innerEar = '#262321';
      eyeColor = '#181615';
      noseColor = '#181615';
      cheekColor = 'rgba(235, 134, 92, 0.36)';
    } else if (cat.id === 'momo') {
      fur = '#2b2d34';
      outline = '#15161b';
      outerEar = '#2b2d34';
      innerEar = '#e79faa';
      eyeColor = '#46c28b';
      noseColor = '#f0a6b3';
    } else if (cat.id === 'huahua') {
      fur = '#fff8ee';
      outline = '#5a412d';
      outerEar = '#e58840';
      innerEar = '#f6b3be';
      eyeColor = '#c9882f';
    } else if (cat.id === 'dousha') {
      fur = '#f3a452';
      outline = '#6a3f1d';
      outerEar = '#e68c3a';
      innerEar = '#f8b7bd';
      eyeColor = '#614223';
    } else if (cat.id === 'zhima') {
      fur = '#99a3b0';
      outline = '#464f5b';
      outerEar = '#8792a1';
      innerEar = '#dfb3bc';
      eyeColor = '#e08b32';
      noseColor = '#646e7a';
    }

    // Wagging / Curly Tail
    var tailWag = Math.sin(animTime * (isHappy ? 9 : 3.2) + cat.x) * 8;
    ctx.strokeStyle = cat.id === 'huahua' ? '#4a3525' : fur;
    ctx.lineWidth = 11;
    ctx.lineCap = 'round';
    ctx.beginPath();
    if (cat.id === 'chuicat') {
      // Signature curly tail
      ctx.moveTo(-24, 12);
      ctx.bezierCurveTo(-50, 10 + tailWag * 0.4, -54, -18, -36, -16 + tailWag * 0.3);
    } else {
      ctx.moveTo(-24, 12);
      ctx.quadraticCurveTo(-48, 2 + tailWag, -42, -18 + tailWag * 0.6);
    }
    ctx.stroke();
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // Plump Sitting / Walking Body
    ctx.fillStyle = fur;
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(0, 6, 30, 23, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Markings on Body
    if (cat.id === 'momo') {
      // Tuxedo white bib & paws
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.ellipse(9, 8, 13, 15, 0, 0, Math.PI * 2); ctx.fill();
    } else if (cat.id === 'huahua') {
      ctx.fillStyle = '#e58840';
      ctx.beginPath(); ctx.ellipse(-14, 2, 12, 10, -0.3, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#4a3525';
      ctx.beginPath(); ctx.ellipse(-4, 14, 10, 7, 0.2, 0, Math.PI * 2); ctx.fill();
    } else if (cat.id === 'dousha') {
      ctx.fillStyle = '#fff9f0';
      ctx.beginPath(); ctx.ellipse(8, 11, 14, 12, 0, 0, Math.PI * 2); ctx.fill();
    }

    // Little Paws (animate when walking)
    var pawStep = cat.mood === 'walk' ? Math.sin(cat.walkPhase) * 5 : 0;
    ctx.fillStyle = (cat.id === 'momo' || cat.id === 'dousha') ? '#ffffff' : fur;
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.ellipse(-12 + pawStep, 23, 8, 5.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(12 - pawStep, 23, 8, 5.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    // Cute Collar / Ribbon
    if (cat.id === 'naihuangbao') {
      ctx.strokeStyle = '#d94d4d'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(4, -10, 18, 0.35, 2.35); ctx.stroke();
      ctx.fillStyle = '#f8cf4e';
      ctx.beginPath(); ctx.arc(10, 6, 4.5, 0, Math.PI * 2); ctx.fill();
    } else if (cat.id === 'momo') {
      ctx.fillStyle = '#d9534f';
      ctx.beginPath(); ctx.moveTo(10, 4); ctx.lineTo(2, -1); ctx.lineTo(2, 9); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(10, 4); ctx.lineTo(18, -1); ctx.lineTo(18, 9); ctx.closePath(); ctx.fill();
    } else if (cat.id === 'huahua') {
      ctx.fillStyle = '#ff9cb5';
      ctx.beginPath(); ctx.arc(11, 6, 5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffe169';
      ctx.beginPath(); ctx.arc(11, 6, 2.3, 0, Math.PI * 2); ctx.fill();
    }

    // Round Expressive Cat Head
    var hx = 8, hy = -22;
    // Left & Right Ears
    ctx.fillStyle = outerEar;
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(hx - 22, hy - 8); ctx.lineTo(hx - 18, hy - 34); ctx.lineTo(hx - 2, hy - 22); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = cat.id === 'huahua' ? '#4a3525' : outerEar;
    ctx.beginPath(); ctx.moveTo(hx + 22, hy - 8); ctx.lineTo(hx + 18, hy - 34); ctx.lineTo(hx + 2, hy - 22); ctx.closePath(); ctx.fill(); ctx.stroke();

    // Inner Ears
    if (cat.id !== 'chuicat') {
      ctx.fillStyle = innerEar;
      ctx.beginPath(); ctx.moveTo(hx - 18, hy - 12); ctx.lineTo(hx - 16, hy - 27); ctx.lineTo(hx - 6, hy - 20); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(hx + 18, hy - 12); ctx.lineTo(hx + 16, hy - 27); ctx.lineTo(hx + 6, hy - 20); ctx.closePath(); ctx.fill();
    }

    // Head Oval
    ctx.fillStyle = fur;
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(hx, hy, 27, 23, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Face Markings (Calico patch / Tabby M-stripes / Tuxedo lower muzzle)
    if (cat.id === 'huahua') {
      ctx.fillStyle = '#e58840';
      ctx.beginPath(); ctx.arc(hx - 13, hy - 11, 10, 0, Math.PI * 2); ctx.fill();
    } else if (cat.id === 'dousha') {
      ctx.strokeStyle = '#b9641f'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(hx - 6, hy - 20); ctx.lineTo(hx - 6, hy - 12); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(hx, hy - 21); ctx.lineTo(hx, hy - 11); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(hx + 6, hy - 20); ctx.lineTo(hx + 6, hy - 12); ctx.stroke();
    } else if (cat.id === 'momo') {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.ellipse(hx + 2, hy + 8, 14, 10, 0, 0, Math.PI * 2); ctx.fill();
    }

    // Cheeks
    ctx.fillStyle = cheekColor;
    ctx.beginPath(); ctx.ellipse(hx - 13, hy + 5, 5.5, 3.2, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(hx + 16, hy + 5, 5.5, 3.2, 0, 0, Math.PI * 2); ctx.fill();

    // Eyes & Signature ChuiCat Thick Straight Black Eyebrows!
    if (cat.id === 'chuicat') {
      // Bold thick straight black eyebrows!
      ctx.strokeStyle = '#181615';
      ctx.lineWidth = 4.6;
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(hx - 15, hy - 10); ctx.lineTo(hx - 4, hy - 10); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(hx + 5, hy - 10); ctx.lineTo(hx + 16, hy - 10); ctx.stroke();
    }

    if (isHappy) {
      ctx.strokeStyle = '#2b2019'; ctx.lineWidth = 2.8; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(hx - 9, hy - 1, 5, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
      ctx.beginPath(); ctx.arc(hx + 11, hy - 1, 5, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
    } else if (isBlinking) {
      ctx.strokeStyle = '#2b2019'; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(hx - 14, hy - 1); ctx.lineTo(hx - 4, hy - 1); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(hx + 6, hy - 1); ctx.lineTo(hx + 16, hy - 1); ctx.stroke();
    } else if (cat.id === 'chuicat') {
      // Cute solid dot eyes for 隨貓隨影
      ctx.fillStyle = '#181615';
      ctx.beginPath(); ctx.arc(hx - 9, hy - 2, 3.4, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(hx + 11, hy - 2, 3.4, 0, Math.PI * 2); ctx.fill();
    } else {
      // Glossy anime-illustrated eyes with catchlights
      ctx.fillStyle = eyeColor;
      ctx.beginPath(); ctx.ellipse(hx - 9, hy - 2, 4.8, 5.2, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(hx + 11, hy - 2, 4.8, 5.2, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#1d1917';
      ctx.beginPath(); ctx.ellipse(hx - 8.5, hy - 2, 2.6, 3.6, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(hx + 11.5, hy - 2, 2.6, 3.6, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(hx - 10.5, hy - 4, 1.6, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(hx + 9.5, hy - 4, 1.6, 0, Math.PI * 2); ctx.fill();
    }

    // Nose & :3 / ω Mouth
    ctx.fillStyle = noseColor;
    ctx.beginPath(); ctx.ellipse(hx + 1, hy + 4, 3, 2.2, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#33241b'; ctx.lineWidth = 2; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(hx - 2.5, hy + 7.5, 3.5, 0.1, Math.PI - 0.1); ctx.stroke();
    ctx.beginPath(); ctx.arc(hx + 4.5, hy + 7.5, 3.5, 0.1, Math.PI - 0.1); ctx.stroke();

    // Whiskers (3 per cheek)
    ctx.strokeStyle = cat.id === 'chuicat' ? '#181615' : 'rgba(72, 52, 38, 0.65)';
    ctx.lineWidth = cat.id === 'chuicat' ? 2 : 1.5;
    for (var w = -1; w <= 1; w++) {
      ctx.beginPath(); ctx.moveTo(hx - 19, hy + 4 + w * 4); ctx.lineTo(hx - 33, hy + 3 + w * 5.5); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(hx + 21, hy + 4 + w * 4); ctx.lineTo(hx + 35, hy + 3 + w * 5.5); ctx.stroke();
    }

    ctx.restore();

    // Name Tag gently underneath
    var meta = getCatMeta(cat.id);
    ctx.save();
    ctx.font = '700 14px "PingFang HK", sans-serif';
    var tw = ctx.measureText(meta.name).width;
    ctx.fillStyle = 'rgba(255, 250, 241, 0.84)';
    roundRectPath(ctx, cat.x - tw / 2 - 9, cat.y + 30, tw + 18, 22, 11);
    ctx.fill();
    ctx.fillStyle = '#4e3422';
    ctx.textAlign = 'center';
    ctx.fillText(meta.name, cat.x, cat.y + 46);
    ctx.restore();

    // Floating Zzz if napping
    if (isNap && Math.sin(animTime * 2 + cat.x) > 0.2) {
      ctx.save();
      ctx.fillStyle = '#6c584c';
      ctx.font = '800 16px sans-serif';
      ctx.fillText('Zzz', cat.x + 26, cat.y - 48 - ((animTime * 14) % 14));
      ctx.restore();
    }
  }

  function drawParticlesAndBubbles() {
    for (var i = 0; i < particles.length; i++) {
      var p = particles[i];
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.font = Math.round(p.size) + 'px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(p.kind === 'coin' ? '🐟' : (p.kind === 'sparkle' ? '✨' : '❤️'), p.x, p.y);
      ctx.restore();
    }

    for (var b = 0; b < bubbles.length; b++) {
      var bub = bubbles[b];
      var cat = null;
      for (var k = 0; k < liveCats.length; k++) {
        if (liveCats[k].id === bub.catId) { cat = liveCats[k]; break; }
      }
      if (!cat) continue;
      ctx.save();
      ctx.font = '700 15px "PingFang HK", sans-serif';
      var bw = Math.min(260, ctx.measureText(bub.text).width + 24);
      var bx = Math.max(16, Math.min(VIEW_W - bw - 16, cat.x - bw / 2));
      var by = Math.max(54, cat.y - 96);
      ctx.fillStyle = 'rgba(255, 252, 246, 0.96)';
      ctx.strokeStyle = '#c89b6e';
      ctx.lineWidth = 2.5;
      roundRectPath(ctx, bx, by, bw, 34, 14);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#3b281c';
      ctx.textAlign = 'center';
      ctx.fillText(bub.text, bx + bw / 2, by + 22);
      ctx.restore();
    }
  }

  /* ------------------------------------------------------------------------
     Simulation & Animation Loop
     ------------------------------------------------------------------------ */
  var lastTs = performance.now();

  function updateSimulation(dt) {
    animTime += dt;

    // Update tuna cans
    for (var ci = liveCans.length - 1; ci >= 0; ci--) {
      var can = liveCans[ci];
      if (!can.landed) {
        can.vy += 900 * dt;
        can.y += can.vy * dt;
        if (can.y >= can.targetY) {
          can.y = can.targetY;
          can.landed = true;
          spawnParticles(can.x, can.y - 10, 'sparkle', 4);
        }
      }
    }

    // Update live cats
    for (var i = 0; i < liveCats.length; i++) {
      var c = liveCats[i];
      if (c.happyTimer > 0) c.happyTimer = Math.max(0, c.happyTimer - dt);
      c.blinkTimer -= dt;
      if (c.blinkTimer <= 0) c.blinkTimer = 2.6 + Math.random() * 4.2;

      // Check if there is a landed tuna can nearby
      var targetCan = liveCans.length && liveCans[0].landed ? liveCans[0] : null;
      if (targetCan && i === 0) {
        var distCan = Math.hypot(c.x - targetCan.x, c.y - targetCan.y);
        if (distCan > 54) {
          var ang = Math.atan2(targetCan.y - c.y, targetCan.x - c.x);
          c.x += Math.cos(ang) * 98 * dt;
          c.y += Math.sin(ang) * 76 * dt;
          c.dir = Math.cos(ang) >= 0 ? 1 : -1;
          c.mood = 'walk';
          c.walkPhase += dt * 11;
        } else {
          c.mood = 'eat';
          c.dir = targetCan.x >= c.x ? 1 : -1;
          targetCan.eatTimer += dt;
          if (targetCan.eatTimer >= 0.9) {
            targetCan.eatTimer = 0;
            targetCan.bites += 1;
            spawnParticles(c.x, c.y - 38, 'heart', 3);
            if (targetCan.bites >= targetCan.maxBites) {
              liveCans.shift();
              c.happyTimer = 2.4;
              c.mood = 'idle';
              c.moodTimer = 2.5;
              addSpeechBubble(c.id, '好飽呀～多謝款待！');
              sfx.purr();
            }
          }
        }
        continue;
      }

      c.moodTimer -= dt;
      if (c.mood === 'walk') {
        var dx = c.tx - c.x;
        var dy = c.ty - c.y;
        var dist = Math.hypot(dx, dy);
        if (dist < 6 || c.moodTimer <= 0) {
          c.mood = Math.random() < 0.35 ? 'nap' : 'idle';
          c.moodTimer = 2.5 + Math.random() * 4.5;
        } else {
          c.x += (dx / dist) * 56 * dt;
          c.y += (dy / dist) * 44 * dt;
          c.dir = dx >= 0 ? 1 : -1;
          c.walkPhase += dt * 8.5;
        }
      } else if (c.moodTimer <= 0) {
        if (Math.random() < 0.65) {
          c.mood = 'walk';
          c.tx = 120 + Math.random() * (VIEW_W - 240);
          c.ty = 500 + Math.random() * 185;
          c.moodTimer = 4.5;
        } else {
          c.mood = c.mood === 'nap' ? 'idle' : 'nap';
          c.moodTimer = 3.0 + Math.random() * 4.0;
        }
      }
    }

    // Update particles & bubbles
    for (var pi = particles.length - 1; pi >= 0; pi--) {
      var p = particles[pi];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0) particles.splice(pi, 1);
    }
    for (var bi = bubbles.length - 1; bi >= 0; bi--) {
      bubbles[bi].timer -= dt;
      if (bubbles[bi].timer <= 0) bubbles.splice(bi, 1);
    }
  }

  function renderCanvas() {
    var room = currentRoomData();
    var slots = room.slots || {};

    drawRoomBackground(room);
    drawWallSlot(slots.wall, room.timeMode);
    drawLeftSlot(slots.left);
    drawRightSlot(slots.right);
    drawCenterSlot(slots.center);
    drawFrontSlot(slots.front);
    drawToySlot(slots.toy);

    // Depth-sort cats and tuna cans by Y coordinate so closer ones appear in front!
    var drawables = [];
    liveCans.forEach(function (can) {
      drawables.push({ y: can.targetY, fn: function () { drawTunaCan(can); } });
    });
    liveCats.forEach(function (cat) {
      drawables.push({ y: cat.y, fn: function () { drawCatEntity(cat); } });
    });
    drawables.sort(function (a, b) { return a.y - b.y; });
    for (var d = 0; d < drawables.length; d++) drawables[d].fn();

    // Nighttime cozy warm ambiance overlay
    if (room.timeMode === 'night') {
      ctx.save();
      ctx.fillStyle = 'rgba(20, 26, 52, 0.22)';
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
      ctx.restore();
    }

    drawParticlesAndBubbles();
  }

  function tick(ts) {
    var dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
    lastTs = ts;
    updateSimulation(dt);
    renderCanvas();
    requestAnimationFrame(tick);
  }

  /* ------------------------------------------------------------------------
     Canvas Tap Interaction (Pet Cats or Drop Treats)
     ------------------------------------------------------------------------ */
  canvas.addEventListener('pointerdown', function (e) {
    unlockAudio();
    var rect = canvas.getBoundingClientRect();
    var x = ((e.clientX - rect.left) / rect.width) * VIEW_W;
    var y = ((e.clientY - rect.top) / rect.height) * VIEW_H;

    // Hit-test cats (front-to-back)
    var sorted = liveCats.slice().sort(function (a, b) { return b.y - a.y; });
    for (var i = 0; i < sorted.length; i++) {
      var cat = sorted[i];
      if (Math.hypot(x - cat.x, y - (cat.y - 10)) <= 56) {
        cat.happyTimer = 2.4;
        cat.mood = 'idle';
        cat.moodTimer = 2.4;
        var meta = getCatMeta(cat.id);
        var quote = meta.quotes[Math.floor(Math.random() * meta.quotes.length)];
        addSpeechBubble(cat.id, quote);
        spawnParticles(cat.x, cat.y - 44, 'heart', 5);
        sfx.meow();

        if (visitingRoom) {
          sendVisitorAction('pet', '');
        } else {
          var now = Date.now();
          if (now - (state.lastPetRewardTs || 0) >= 6000) {
            state.lastPetRewardTs = now;
            state.coins += 5;
            saveLocalState();
            coinCountEl.textContent = String(state.coins);
            spawnParticles(cat.x, cat.y - 54, 'coin', 2);
            showToast('❤️ 摸咗 ' + meta.name + ' 一下，開心獲得 +5🐟！', 1800);
          }
        }
        return;
      }
    }

    // Tapping floor gently calls a random cat to stroll over
    if (y >= FLOOR_Y + 20 && liveCats.length) {
      var walker = liveCats[Math.floor(Math.random() * liveCats.length)];
      walker.mood = 'walk';
      walker.tx = Math.max(95, Math.min(VIEW_W - 95, x));
      walker.ty = Math.max(495, Math.min(695, y));
      walker.moodTimer = 5;
      spawnParticles(x, y, 'sparkle', 3);
      sfx.tap();
    }
  });

  /* ------------------------------------------------------------------------
     Controls & Event Wiring
     ------------------------------------------------------------------------ */
  tabBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      unlockAudio();
      sfx.tap();
      var target = btn.getAttribute('data-tab');
      tabBtns.forEach(function (b) {
        var on = b === btn;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-selected', on ? 'true' : 'false');
      });
      tabPanes.forEach(function (p) {
        var on = p.getAttribute('data-pane') === target;
        p.classList.toggle('is-active', on);
        p.hidden = !on;
      });
      if (target === 'visit') fetchDirectory();
      if (target === 'share') {
        state.seenGuestCount = state.guestbook ? state.guestbook.length : 0;
        saveLocalState();
        renderSharePane();
        refreshOwnHouseFromCloud();
      }
    });
  });

  timeBtn.addEventListener('click', function () {
    unlockAudio();
    sfx.tap();
    var order = ['day', 'sunset', 'night'];
    var targetObj = visitingRoom || state;
    var idx = order.indexOf(targetObj.timeMode);
    targetObj.timeMode = order[(idx + 1) % order.length];
    if (!visitingRoom) {
      saveLocalState();
      scheduleCloudSync();
    }
    renderHeader();
  });

  soundBtn.addEventListener('click', function () {
    muted = !muted;
    soundBtn.textContent = muted ? '🔇' : '🔊';
    if (!muted) {
      unlockAudio();
      sfx.tap();
    }
  });

  dropCanBtn.addEventListener('click', function () {
    unlockAudio();
    dropTunaCan();
    showToast('🥫 打開咗香噴噴嘅吞拿魚罐罐！', 1800);
  });

  returnHomeBtn.addEventListener('click', function () {
    unlockAudio();
    returnToMyHouse();
  });

  visitCodeBtn.addEventListener('click', function () {
    unlockAudio();
    visitRoomByCode(visitCodeInput.value);
  });

  visitCodeInput.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') {
      e.preventDefault();
      unlockAudio();
      visitRoomByCode(visitCodeInput.value);
    }
  });

  function visitRandomHouse() {
    var pool = OFFICIAL_HOUSES.map(function (h) { return h.code; });
    directoryRooms.forEach(function (r) {
      if (r && r.code && r.code !== state.code && pool.indexOf(r.code) === -1) pool.push(r.code);
    });
    if (visitingRoom && pool.length > 1) {
      pool = pool.filter(function (c) { return c !== visitingRoom.code; });
    }
    var pick = pool[Math.floor(Math.random() * pool.length)];
    visitRoomByCode(pick);
  }

  randomVisitBtn.addEventListener('click', function () {
    unlockAudio();
    visitRandomHouse();
  });

  visitorNextRandomBtn.addEventListener('click', function () {
    unlockAudio();
    visitRandomHouse();
  });

  refreshDirBtn.addEventListener('click', function () {
    unlockAudio();
    sfx.tap();
    fetchDirectory();
    showToast('🔄 已更新貓友名單');
  });

  function copyTextToClipboard(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).catch(function () {});
    }
    return Promise.resolve();
  }

  syncShareBtn.addEventListener('click', function () {
    unlockAudio();
    state.title = (houseTitleInput.value || state.title).trim().slice(0, 18) || '我嘅 ChuiCat 貓屋';
    state.ownerName = (ownerNameInput.value || state.ownerName).trim().slice(0, 12) || '貓奴';
    state.isPublic = Boolean(isPublicToggle.checked);
    saveLocalState();

    showToast('☁️ 正在同步你嘅貓屋門牌…');
    syncMyHouseToCloud({ claimReward: true })
      .then(function (data) {
        var shareUrl = buildShareUrl(data.room.code);
        return copyTextToClipboard(shareUrl).then(function () {
          sfx.buy();
          showToast('✅ 已同步門牌 #' + data.room.code + '，分享連結已複製！', 3400);
          if (navigator.share) {
            navigator.share({
              title: state.title + ' · ChuiCat 貓屋',
              text: '快啲嚟我間 ChuiCat 貓屋探奶黃包同隨貓隨影，仲可以餵罐罐同留言！門牌：#' + data.room.code,
              url: shareUrl
            }).catch(function () {});
          }
        });
      })
      .catch(function () {
        showToast('本地預覽模式暫未能連線雲端，請上線後按同步！', 2800);
      });
  });

  saveProfileBtn.addEventListener('click', function () {
    unlockAudio();
    state.title = (houseTitleInput.value || '').trim().slice(0, 18) || '我嘅 ChuiCat 貓屋';
    state.ownerName = (ownerNameInput.value || '').trim().slice(0, 12) || '貓奴';
    state.isPublic = Boolean(isPublicToggle.checked);
    saveLocalState();
    renderHeader();
    renderSharePane();
    sfx.tap();
    if (state.code) {
      syncMyHouseToCloud({ claimReward: false })
        .then(function () { showToast('💾 貓屋資料已儲存並同步！'); })
        .catch(function () { showToast('💾 已儲存於本機'); });
    } else {
      showToast('💾 已儲存！按上方「同步並複製連結」即可分享俾朋友');
    }
  });

  copyBackupBtn.addEventListener('click', function () {
    unlockAudio();
    copyTextToClipboard(backupCodeOut.value).then(function () {
      sfx.tap();
      showToast('🔑 已複製屋主引繼碼');
    });
  });

  restoreBackupBtn.addEventListener('click', function () {
    unlockAudio();
    var raw = String(restoreCodeIn.value || '').trim();
    var parts = raw.split(':');
    if (parts.length !== 2 || parts[0].length < 4 || parts[1].length < 6) {
      showToast('格式唔啱呀，請輸入「門牌:密鑰」');
      return;
    }
    var code = parts[0].toUpperCase();
    var key = parts[1];
    fetch(API_BASE + '?room=' + encodeURIComponent(code) + '&ownerKey=' + encodeURIComponent(key))
      .then(function (res) { return res.ok ? res.json() : null; })
      .then(function (data) {
        if (!data || !data.ok || !data.room || !data.room.isOwner) {
          showToast('驗證失敗，請檢查門牌同密鑰有冇打錯');
          return;
        }
        state.code = data.room.code;
        state.ownerKey = key;
        state.title = data.room.title;
        state.ownerName = data.room.ownerName;
        state.theme = data.room.theme;
        state.timeMode = data.room.timeMode;
        state.isPublic = data.room.isPublic;
        state.activeCats = data.room.cats;
        state.slots = data.room.slots;
        state.treats = data.room.treats;
        state.pets = data.room.pets;
        state.visits = data.room.visits;
        state.guestbook = data.room.guestbook;
        saveLocalState();
        rebuildLiveCats();
        renderAllUi();
        sfx.buy();
        showToast('🎉 成功還原你嘅貓屋 #' + state.code + '！');
      })
      .catch(function () {
        showToast('連線失敗，請稍後再試');
      });
  });

  visitorTreatBtn.addEventListener('click', function () {
    unlockAudio();
    sendVisitorAction('treat', '');
  });

  visitorPetBtn.addEventListener('click', function () {
    unlockAudio();
    sendVisitorAction('pet', '');
  });

  // Prevent iOS Safari accidental double-tap zoom
  var lastTouchEnd = 0;
  document.addEventListener('touchend', function (e) {
    var now = Date.now();
    if (now - lastTouchEnd <= 320 && e.cancelable && !(e.target && e.target.closest && e.target.closest('button, input'))) {
      e.preventDefault();
    }
    lastTouchEnd = now;
  }, { passive: false });
  document.addEventListener('gesturestart', function (e) { e.preventDefault(); });

  /* ------------------------------------------------------------------------
     Boot Sequence (Daily Check-In + Deep Link ?room=CODE Support)
     ------------------------------------------------------------------------ */
  function boot() {
    var today = todayStamp();
    if (state.lastCheckin !== today) {
      var isFirstEver = !state.lastCheckin;
      state.lastCheckin = today;
      if (!isFirstEver) {
        state.coins += 40;
        showToast('☀️ 每日返貓屋簽到！送你 +40🐟 魚仔幣', 3200);
      }
      saveLocalState();
    }

    rebuildLiveCats();
    renderAllUi();
    fetchDirectory();

    var params = new URLSearchParams(window.location.search);
    var reqRoom = params.get('room');
    if (reqRoom) {
      visitRoomByCode(reqRoom);
    } else if (state.code) {
      refreshOwnHouseFromCloud();
    }

    requestAnimationFrame(tick);
  }

  boot();
})();
