/* ==========================================================================
   🀄 《貓咪麻雀學園》 — 1v1 懷舊街機麻雀對戰引擎
   Pure Static HTML/CSS/JS · Zero Dependencies
   10 Stages: Stage N target = N * 1,000 pts -> unlocks Stage N Cat Photo!
   Photo drop-in paths: assets/cat-01.jpg ... assets/cat-10.jpg (or .webp)
   ========================================================================== */

(function () {
  'use strict';

  var STORAGE_KEY = 'chuicat_cat_mahjong_v1';
  var SESSION_KEY = 'chuicat_cat_mahjong_session_v1';

  /* ------------------------------------------------------------------------
     10 Academy Cat Opponents (Target = stage * 1,000 pts)
     ------------------------------------------------------------------------ */
  var STAGES = [
    {
      stage: 1, target: 1000, name: '虎斑班長', title: '一年A班班長',
      deckMode: 'mp', deckLabel: '萬・筒・字', aiSkill: 0.25,
      photo: 'cat-01', focus: '50% 42%', fur: '#8b5e34', accent: '#15803d', bg: '#dcfce7',
      greet: '喵～我係虎斑班長，唔好睇我眯晒眼，先贏夠 1,000 分拎我張相啦！',
      winLine: '哈哈！虎斑班長食糊喇喵～再嚟過！',
      loseLine: '嘩！咁快就食到糊，班長張寫真歸你啦喵！',
      caption: 'No.01 虎斑班長 · 綠蔭午休寫真'
    },
    {
      stage: 2, target: 2000, name: '大眼三花妹', title: '學園風紀委員',
      deckMode: 'ps', deckLabel: '筒・索・字', aiSkill: 0.35,
      photo: 'cat-02', focus: '52% 32%', fur: '#3f3026', accent: '#f59e0b', bg: '#fef3c7',
      greet: '我瞪大隻眼睇實你打乜牌㗎！今關要贏夠 2,000 分呀喵～',
      winLine: '睇穿晒你手牌啦！三花妹食糊～',
      loseLine: '吓？！竟然畀你贏到，張大眼寫真送你啦喵！',
      caption: 'No.02 大眼三花妹 · 好奇瞪眼寫真'
    },
    {
      stage: 3, target: 3000, name: '竹器橘白仔', title: '老字號竹器舖巡舖員',
      deckMode: 'ms', deckLabel: '萬・索・字', aiSkill: 0.42,
      photo: 'cat-03', focus: '48% 36%', fur: '#ea580c', accent: '#b45309', bg: '#ffedd5',
      greet: '跳上竹籃開返鋪！贏夠 3,000 分送你我張巡舖靚相！',
      winLine: '身手夠快，呢鋪橘白仔食先喇～',
      loseLine: '哎呀～一時爬得太高畀你偷襲成功，寫真歸你！',
      caption: 'No.03 竹器橘白仔 · 爬籃巡舖寫真'
    },
    {
      stage: 4, target: 4000, name: '海味橘店長', title: '海味舖鎮店之寶',
      deckMode: 'mp', deckLabel: '萬・筒・字', aiSkill: 0.50,
      photo: 'cat-04', focus: '62% 45%', fur: '#fb923c', accent: '#dc2626', bg: '#fee2e2',
      greet: '瞓喺紅格仔床同你打牌最歎～4,000 分過關，唔好手軟呀喵！',
      winLine: '半瞓半醒都照食糊，海味舖店長唔係講笑㗎！',
      loseLine: '好波！打贏我呢位格仔床店長，寫真拎去珍藏啦！',
      caption: 'No.04 海味橘店長 · 格仔床午睡寫真'
    },
    {
      stage: 5, target: 5000, name: '窗邊小白獅', title: '麻雀社社長（中期考）',
      deckMode: 'all', deckLabel: '全副136張', aiSkill: 0.58,
      photo: 'cat-05', focus: '30% 38%', fur: '#ffffff', accent: '#fb7185', bg: '#f1f5f9',
      greet: '啊～～打完個大喊露就考你全副 136 張牌！贏夠 5,000 分先過關！',
      winLine: '吼喵！！白獅社長發威食糊，記得睇實寶牌呀！',
      loseLine: '哇！全副牌都難你唔倒，社長喊露寫真奉上！',
      caption: 'No.05 窗邊小白獅 · 霸氣喊露寫真'
    },
    {
      stage: 6, target: 6000, name: '門口橘肥哥', title: '大門霸氣看舖王',
      deckMode: 'ps', deckLabel: '筒・索・字', aiSkill: 0.64,
      photo: 'cat-06', focus: '48% 32%', fur: '#ea580c', accent: '#65a30d', bg: '#fef9c3',
      greet: '曬住太陽坐門口開枱最寫意！今關目標 6,000 分呀兄弟！',
      winLine: '肥哥一出手，食糊話咁易，多謝承惠！',
      loseLine: '你嘅牌風仲型過我條綠頸圈，看舖王寫真送你！',
      caption: 'No.06 門口橘肥哥 · 日光懶洋洋寫真'
    },
    {
      stage: 7, target: 7000, name: '綠眼虎斑俠', title: '街頭雀壇浪子',
      deckMode: 'ms', deckLabel: '萬・索・字', aiSkill: 0.72,
      photo: 'cat-07', focus: '52% 38%', fur: '#78716c', accent: '#16a34a', bg: '#e7e5e4',
      greet: '（歪頭凝視）… 7,000 分，等我對碧綠貓眼睇吓你有幾多料！',
      winLine: '綠眼一閃，食糊！',
      loseLine: '好身手… 呢張街頭虎斑寫真只有高手配得上。',
      caption: 'No.07 綠眼虎斑俠 · 歪頭凝視寫真'
    },
    {
      stage: 8, target: 8000, name: '咪眼喊叫橘', title: '茶樓聲大大掌櫃',
      deckMode: 'mp', deckLabel: '萬・筒・字', aiSkill: 0.78,
      photo: 'cat-08', focus: '50% 34%', fur: '#f59e0b', accent: '#b45309', bg: '#fef3c7',
      greet: '喵呀！！食糊要嗌得夠大聲！目標 8,000 分準備好未呀！',
      winLine: '哈哈哈喵！！聽唔聽到我嗌食糊嗌到震枱呀～',
      loseLine: '嗌輸畀你添！你好叻呀，呢張表情包寫真留畀你！',
      caption: 'No.08 咪眼喊叫橘 · 咪眼大叫寫真'
    },
    {
      stage: 9, target: 9000, name: '彩閘睡橘王', title: '學園四天王之首',
      deckMode: 'ps', deckLabel: '筒・索・字', aiSkill: 0.85,
      photo: 'cat-09', focus: '50% 74%', fur: '#fb923c', accent: '#15803d', bg: '#dcfce7',
      greet: '攤喺彩虹鐵閘前面同你決戰！贏夠 9,000 分先有資格見校長！',
      winLine: '我合埋眼瞓喺度都贏到你，四天王唔係浪得虛名！',
      loseLine: '好牌技！去挑戰大校長啦，我張彩虹鐵閘寫真歸你！',
      caption: 'No.09 彩閘睡橘王 · 彩虹鐵閘攤抖寫真'
    },
    {
      stage: 10, target: 10000, name: '粉結三花校長', title: '傳說級學園大校長',
      deckMode: 'all', deckLabel: '全副136張', aiSkill: 0.92,
      photo: 'cat-10', focus: '56% 36%', fur: '#d97706', accent: '#ec4899', bg: '#fce7f3',
      greet: '最終決戰 10,000 分！贏到戴粉紅蝴蝶結嘅校長就係學園總冠軍！',
      winLine: '呵呵呵，仲差少少火候呀同學仔，再挑戰過啦！',
      loseLine: '太精彩喇！！恭喜你制霸全部 10 關，收下終極校長寫真！',
      caption: 'No.10 粉結三花校長 · 優雅大校長畢業寫真'
    }
  ];

  /* ------------------------------------------------------------------------
     DOM References
     ------------------------------------------------------------------------ */
  var oppAvatarBox = document.getElementById('oppAvatarBox');
  var oppStageTag = document.getElementById('oppStageTag');
  var oppNameEl = document.getElementById('oppName');
  var deckTagEl = document.getElementById('deckTag');
  var oppSpeechEl = document.getElementById('oppSpeech');
  var goalFillEl = document.getElementById('goalFill');
  var goalValEl = document.getElementById('goalVal');

  var oppClosedEl = document.getElementById('oppClosed');
  var oppMeldsEl = document.getElementById('oppMelds');
  var deadWallEl = document.getElementById('deadWall');
  var doraHintEl = document.getElementById('doraHint');
  var turnChipEl = document.getElementById('turnChip');
  var wallChipEl = document.getElementById('wallChip');
  var roundWindBadge = document.getElementById('roundWindBadge');
  var oppRiverEl = document.getElementById('oppRiver');
  var playerRiverEl = document.getElementById('playerRiver');

  var sbTargetEl = document.getElementById('sbTarget');
  var sbPlayerEl = document.getElementById('sbPlayer');
  var sbCatEl = document.getElementById('sbCat');
  var sbPowerEl = document.getElementById('sbPower');
  var powerBtn = document.getElementById('powerBtn');

  var actionBarEl = document.getElementById('actionBar');
  var tenpaiBarEl = document.getElementById('tenpaiBar');
  var tenpaiTilesEl = document.getElementById('tenpaiTiles');
  var playerMeldsWrap = document.getElementById('playerMeldsWrap');
  var playerMeldsEl = document.getElementById('playerMelds');
  var playerHandEl = document.getElementById('playerHand');
  var rackHintEl = document.getElementById('rackHint');

  var albumCountEl = document.getElementById('albumCount');
  var coinCountEl = document.getElementById('coinCount');
  var bgmBtn = document.getElementById('bgmBtn');
  var soundBtn = document.getElementById('soundBtn');
  var doubleBuffPill = document.getElementById('doubleBuffPill');
  var usePeekBtn = document.getElementById('usePeekBtn');
  var useChargeBtn = document.getElementById('useChargeBtn');
  var useDoubleBtn = document.getElementById('useDoubleBtn');
  var cntPeekEl = document.getElementById('cntPeek');
  var cntChargeEl = document.getElementById('cntCharge');
  var cntDoubleEl = document.getElementById('cntDouble');

  var roundModal = document.getElementById('roundModal');
  var roundBadge = document.getElementById('roundBadge');
  var roundTitle = document.getElementById('roundTitle');
  var winHandPreview = document.getElementById('winHandPreview');
  var fanListEl = document.getElementById('fanList');
  var roundPtsEl = document.getElementById('roundPts');
  var roundSubEl = document.getElementById('roundSub');
  var roundNextBtn = document.getElementById('roundNextBtn');

  var unlockModal = document.getElementById('unlockModal');
  var unlockTitle = document.getElementById('unlockTitle');
  var unlockPhotoFrame = document.getElementById('unlockPhotoFrame');
  var unlockCaption = document.getElementById('unlockCaption');
  var unlockNote = document.getElementById('unlockNote');
  var unlockAlbumBtn = document.getElementById('unlockAlbumBtn');
  var unlockNextStageBtn = document.getElementById('unlockNextStageBtn');

  var albumModal = document.getElementById('albumModal');
  var albumGrid = document.getElementById('albumGrid');
  var albumViewer = document.getElementById('albumViewer');
  var viewerPhotoFrame = document.getElementById('viewerPhotoFrame');
  var viewerCaption = document.getElementById('viewerCaption');

  var shopModal = document.getElementById('shopModal');
  var shopCoinsEl = document.getElementById('shopCoins');
  var shopItemsGrid = document.getElementById('shopItemsGrid');
  var shopThemesGrid = document.getElementById('shopThemesGrid');

  var stagesModal = document.getElementById('stagesModal');
  var stageListEl = document.getElementById('stageList');
  var helpModal = document.getElementById('helpModal');
  var tableEl = document.querySelector('.arcade-table');
  var tableFxLayer = document.getElementById('tableFxLayer');
  var fxClearTimer = null;

  function triggerCallFx(kind, word, sub) {
    if (!tableFxLayer) return;
    if (fxClearTimer) clearTimeout(fxClearTimer);
    tableFxLayer.innerHTML = '';

    var isBig = (kind === 'win' || kind === 'kong' || kind === 'power');

    // 1. Instant white arcade hit-stop flash
    var wf = document.createElement('div');
    wf.className = 'fx-whiteflash' + (kind === 'win' ? ' fx-whiteflash--win' : '');
    tableFxLayer.appendChild(wf);

    // 2. Full-screen radial aura flash
    var flash = document.createElement('div');
    flash.className = 'fx-flash fx-flash--' + kind;
    tableFxLayer.appendChild(flash);

    // 3. Rotating anime speed-lines
    var lines = document.createElement('div');
    lines.className = 'fx-speedlines' + (kind === 'win' || kind === 'chow' || kind === 'kong' ? ' fx-speedlines--' + kind : '');
    tableFxLayer.appendChild(lines);

    // 4. Full-width diagonal arcade cut-in band
    var band = document.createElement('div');
    band.className = 'fx-band fx-band--' + kind;
    tableFxLayer.appendChild(band);

    // 5. Jagged lightning bolts SVG for 槓 / 必殺 / 食糊
    if (isBig) {
      var boltColor = kind === 'kong' ? '#e879f9' : (kind === 'power' ? '#38bdf8' : '#fde047');
      var boltWrap = document.createElement('div');
      boltWrap.className = 'fx-bolts';
      boltWrap.innerHTML =
        '<svg viewBox="0 0 400 700" preserveAspectRatio="none" width="100%" height="100%">' +
        '<polyline points="75,0 135,180 95,210 185,355 140,390 210,700" fill="none" stroke="' + boltColor + '" stroke-width="6" stroke-linejoin="round"/>' +
        '<polyline points="330,0 265,165 310,205 225,350 275,395 190,700" fill="none" stroke="#ffffff" stroke-width="4" stroke-linejoin="round"/>' +
        '<polyline points="0,250 120,295 150,260 265,335 295,305 400,360" fill="none" stroke="' + boltColor + '" stroke-width="5" stroke-linejoin="round"/>' +
        '</svg>';
      tableFxLayer.appendChild(boltWrap);
    }

    // 6. Triple staggered shockwave rings
    var ringCount = kind === 'win' ? 3 : 2;
    for (var r = 1; r <= ringCount; r++) {
      var ring = document.createElement('div');
      ring.className = 'fx-ring' +
        (r > 1 ? ' fx-ring--' + r : '') +
        (kind !== 'pong' ? ' fx-ring--' + kind : '');
      tableFxLayer.appendChild(ring);
    }

    // 7. Radiating speed streaks
    var palettes = {
      pong:  ['#ffd400', '#fb923c', '#ffffff', '#fef08a', '#f97316'],
      chow:  ['#38bdf8', '#7dd3fc', '#ffffff', '#4ade80', '#0ea5e9'],
      kong:  ['#d8b4fe', '#facc15', '#ffffff', '#e879f9', '#9333ea'],
      win:   ['#ffd400', '#ef4444', '#ffffff', '#fb7185', '#4ade80', '#38bdf8', '#facc15'],
      power: ['#ffd400', '#38bdf8', '#ffffff', '#fef08a', '#0ea5e9']
    };
    var pal = palettes[kind] || palettes.pong;
    var streakCount = kind === 'win' ? 22 : 14;
    for (var s = 0; s < streakCount; s++) {
      var st = document.createElement('span');
      st.className = 'fx-streak';
      var deg = Math.round((360 * s) / streakCount + (Math.random() - 0.5) * 10);
      var sDist = (kind === 'win' ? 190 : 140) + Math.round(Math.random() * 140);
      var col = pal[s % pal.length];
      st.style.setProperty('--ang', deg + 'deg');
      st.style.setProperty('--dist', sDist + 'px');
      st.style.background = col;
      st.style.color = col;
      tableFxLayer.appendChild(st);
    }

    // 8. Explosive confetti/sparkle storm
    var sparkCount = kind === 'win' ? 56 : (isBig ? 38 : 28);
    for (var i = 0; i < sparkCount; i++) {
      var sp = document.createElement('span');
      sp.className = 'fx-spark';
      var ang = (Math.PI * 2 * i) / sparkCount + (Math.random() - 0.5) * 0.4;
      var dist = (kind === 'win' ? 120 : 85) + Math.random() * (kind === 'win' ? 210 : 145);
      var sz = (kind === 'win' ? 10 : 8) + Math.round(Math.random() * 9);
      var scol = pal[i % pal.length];
      sp.style.setProperty('--dx', Math.round(Math.cos(ang) * dist) + 'px');
      sp.style.setProperty('--dy', Math.round(Math.sin(ang) * dist) + 'px');
      sp.style.setProperty('--sz', sz + 'px');
      sp.style.setProperty('--rot', (180 + Math.round(Math.random() * 360)) + 'deg');
      sp.style.setProperty('--dur', (kind === 'win' ? 1.05 : 0.85) + 's');
      sp.style.background = scol;
      sp.style.color = scol;
      tableFxLayer.appendChild(sp);
    }

    // 9. Flying themed emoji bursts (🔥 / 💥 / ⚡ / 🀄 / ✨)
    var emojiSets = {
      pong:  ['💥', '✨', '🔥'],
      chow:  ['⚡', '✨', '💨'],
      kong:  ['⚡', '💥', '🌟'],
      power: ['⚡', '✨', '🌟', '💥'],
      win:   ['🔥', '🀄', '✨', '💥', '🌟', '🎉']
    };
    var ems = emojiSets[kind] || emojiSets.pong;
    var emCount = kind === 'win' ? 16 : 8;
    for (var e = 0; e < emCount; e++) {
      var em = document.createElement('span');
      em.className = 'fx-emoji';
      em.textContent = ems[e % ems.length];
      var eAng = (Math.PI * 2 * e) / emCount + (Math.random() - 0.5) * 0.35;
      var eDist = (kind === 'win' ? 130 : 95) + Math.random() * 145;
      em.style.setProperty('--dx', Math.round(Math.cos(eAng) * eDist) + 'px');
      em.style.setProperty('--dy', Math.round(Math.sin(eAng) * eDist) + 'px');
      em.style.setProperty('--esz', (kind === 'win' ? 2.1 : 1.65) + 'rem');
      em.style.setProperty('--rot', Math.round((Math.random() - 0.5) * 90) + 'deg');
      em.style.setProperty('--dur', (kind === 'win' ? 1.12 : 0.9) + 's');
      tableFxLayer.appendChild(em);
    }

    // 10. Giant 3D calligraphic callout + echo afterimage
    var badge = document.createElement('div');
    badge.className = 'fx-callout fx-callout--' + kind;
    badge.innerHTML =
      '<div class="fx-word-wrap">' +
        '<span class="fx-word-echo" aria-hidden="true">' + word + '</span>' +
        '<span class="fx-word">' + word + '</span>' +
      '</div>' +
      (sub ? '<span class="fx-sub">' + sub + '</span>' : '');
    tableFxLayer.appendChild(badge);

    // 11. Heavy screen impact shake
    if (tableEl) {
      tableEl.classList.remove('is-shaking', 'is-shaking-hard');
      void tableEl.offsetWidth;
      tableEl.classList.add(isBig ? 'is-shaking-hard' : 'is-shaking');
    }

    fxClearTimer = setTimeout(function () {
      tableFxLayer.innerHTML = '';
      if (tableEl) tableEl.classList.remove('is-shaking', 'is-shaking-hard');
    }, kind === 'win' ? 1280 : 1020);
  }

  /* ------------------------------------------------------------------------
     Web Audio Crisp Mahjong Tile Clack & Retro Arcade Synthesizer
     ------------------------------------------------------------------------ */
  var audioCtx = null;
  var soundEnabled = true;
  var bgmEnabled = true;
  var bgmTimer = null;
  var bgmStep = 0;

  // Cheerful retro HK mahjong parlour pentatonic arcade loop (16 steps)
  var BGM_MELODY = [
    523.25, 659.25, 783.99, 659.25, 880.00, 783.99, 659.25, 587.33,
    523.25, 587.33, 659.25, 783.99, 880.00, 1046.50, 880.00, 783.99,
    659.25, 783.99, 880.00, 783.99, 659.25, 587.33, 523.25, 440.00,
    523.25, 659.25, 587.33, 523.25, 440.00, 523.25, 587.33, 0
  ];
  var BGM_BASS = [
    130.81, 0, 196.00, 0, 174.61, 0, 196.00, 0,
    130.81, 0, 164.81, 0, 196.00, 0, 220.00, 0,
    174.61, 0, 220.00, 0, 146.83, 0, 196.00, 0,
    130.81, 0, 196.00, 0, 130.81, 0, 196.00, 0
  ];

  function ensureAudio(allowForBgm) {
    if (!soundEnabled && !(allowForBgm && bgmEnabled)) return null;
    try {
      if (!audioCtx) {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (AC) audioCtx = new AC();
      }
      if (audioCtx && audioCtx.state === 'suspended') {
        audioCtx.resume().catch(function () {});
      }
      if (bgmEnabled && !bgmTimer && audioCtx) {
        startBgmLoop();
      }
    } catch (_) {
      return null;
    }
    return audioCtx;
  }

  function playBgmNote(freq, dur, type, vol) {
    if (!bgmEnabled || !audioCtx || audioCtx.state !== 'running' || !freq) return;
    try {
      var t = audioCtx.currentTime;
      var osc = audioCtx.createOscillator();
      var gain = audioCtx.createGain();
      osc.type = type || 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(vol, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    } catch (_) {}
  }

  function startBgmLoop() {
    if (bgmTimer || !bgmEnabled) return;
    bgmTimer = setInterval(function () {
      if (!bgmEnabled || document.hidden || !audioCtx || audioCtx.state !== 'running') return;
      var idx = bgmStep % BGM_MELODY.length;
      var mel = BGM_MELODY[idx];
      var bas = BGM_BASS[idx];
      if (mel) playBgmNote(mel, 0.2, 'triangle', 0.026);
      if (bas) playBgmNote(bas, 0.26, 'sine', 0.032);
      // Soft retro woodblock accent on offbeats
      if (idx % 4 === 2) playBgmNote(1180, 0.028, 'square', 0.008);
      bgmStep = (bgmStep + 1) % BGM_MELODY.length;
    }, 235);
  }

  function stopBgmLoop() {
    if (bgmTimer) {
      clearInterval(bgmTimer);
      bgmTimer = null;
    }
  }

  function playTone(freq, dur, type, vol, delay) {
    if (!soundEnabled) return;
    var ac = ensureAudio(false);
    if (!ac) return;
    try {
      var t = Math.max(ac.currentTime, ac.currentTime + (delay || 0));
      var osc = ac.createOscillator();
      var gain = ac.createGain();
      osc.type = type || 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(Math.max(0.001, vol || 0.08), t + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(0.02, dur));
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(t);
      osc.stop(t + Math.max(0.02, dur) + 0.02);
    } catch (_) {}
  }

  function sfxTileClack() {
    playTone(1350, 0.032, 'square', 0.055, 0);
    playTone(420, 0.045, 'triangle', 0.075, 0.005);
  }

  function sfxSelect() {
    playTone(760, 0.035, 'sine', 0.045, 0);
  }

  function sfxCall() {
    playTone(120, 0.16, 'sawtooth', 0.11, 0);
    playTone(659.25, 0.1, 'square', 0.085, 0.01);
    playTone(987.77, 0.18, 'triangle', 0.11, 0.06);
  }

  function sfxPower() {
    playTone(110, 0.22, 'sawtooth', 0.12, 0);
    [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98].forEach(function (f, i) {
      playTone(f, 0.14, 'square', 0.075, i * 0.038);
    });
  }

  function sfxWin() {
    playTone(98, 0.28, 'sawtooth', 0.13, 0);
    [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98, 2093].forEach(function (f, i) {
      playTone(f, 0.24, 'triangle', 0.11, i * 0.065);
    });
  }

  function sfxLose() {
    [392, 349.23, 311.13, 261.63].forEach(function (f, i) {
      playTone(f, 0.18, 'sawtooth', 0.06, i * 0.1);
    });
  }

  function sfxUnlock() {
    [523.25, 659.25, 783.99, 1046.5, 1174.66, 1318.5, 1567.98].forEach(function (f, i) {
      playTone(f, 0.24, 'triangle', 0.11, i * 0.075);
    });
  }

  /* ------------------------------------------------------------------------
     Tile Dictionary (0..33) & Crisp Retro SVG Tile Art Renderer
     ------------------------------------------------------------------------ */
  var CN_NUMS = ['一', '二', '三', '四', '伍', '六', '七', '八', '九'];
  var HONOR_CHARS = ['東', '南', '西', '北', '中', '發', '白'];
  var KEY_LABELS = 'ABCDEFGHIJKLMN'.split('');

  function tileName(id) {
    if (id < 9) return CN_NUMS[id] + '萬';
    if (id < 18) return CN_NUMS[id - 9] + '筒';
    if (id < 27) return CN_NUMS[id - 18] + '索';
    return HONOR_CHARS[id - 27] || '?';
  }

  function tileSuit(id) {
    if (id < 9) return 'm';
    if (id < 18) return 'p';
    if (id < 27) return 's';
    return 'z';
  }

  function nextDoraOf(indId) {
    if (indId < 9) return (indId + 1) % 9;
    if (indId < 18) return 9 + ((indId - 9 + 1) % 9);
    if (indId < 27) return 18 + ((indId - 18 + 1) % 9);
    if (indId < 31) return 27 + ((indId - 27 + 1) % 4); // East->South->West->North->East
    return 31 + ((indId - 31 + 1) % 3); // Red->Green->White->Red
  }

  // Traditional Hong Kong hand-carved tile colors (matching classic jade-back set!)
  var HK_BLUE = '#0c46b8';
  var HK_RED = '#c9121a';
  var HK_GREEN = '#0b8a3e';
  var HK_FONT = 'Kaiti TC, STKaiti, LXGW WenKai TC, DFKai-SB, BiauKai, Noto Serif TC, serif';

  var PIN_LAYOUTS = {
    2: [[20, 15, 6.4, HK_BLUE], [20, 39, 6.4, HK_GREEN]],
    3: [[11, 13, 5.2, HK_GREEN], [20, 27, 5.2, HK_RED], [29, 41, 5.2, HK_BLUE]],
    4: [[12, 15, 5.6, HK_GREEN], [28, 15, 5.6, HK_BLUE], [12, 39, 5.6, HK_BLUE], [28, 39, 5.6, HK_GREEN]],
    5: [[11, 14, 5.0, HK_GREEN], [29, 14, 5.0, HK_BLUE], [20, 27, 5.2, HK_RED], [11, 40, 5.0, HK_BLUE], [29, 40, 5.0, HK_GREEN]],
    6: [[12, 12, 5.0, HK_GREEN], [28, 12, 5.0, HK_GREEN], [12, 29, 5.0, HK_RED], [28, 29, 5.0, HK_RED], [12, 42, 5.0, HK_RED], [28, 42, 5.0, HK_RED]],
    7: [[10, 10, 4.3, HK_GREEN], [20, 14.5, 4.3, HK_GREEN], [30, 19, 4.3, HK_GREEN], [12, 31, 4.7, HK_RED], [28, 31, 4.7, HK_RED], [12, 43, 4.7, HK_RED], [28, 43, 4.7, HK_RED]],
    8: [[12, 10, 4.4, HK_BLUE], [28, 10, 4.4, HK_BLUE], [12, 21, 4.4, HK_BLUE], [28, 21, 4.4, HK_BLUE], [12, 33, 4.4, HK_BLUE], [28, 33, 4.4, HK_BLUE], [12, 44, 4.4, HK_BLUE], [28, 44, 4.4, HK_BLUE]],
    9: [[10, 11, 4.4, HK_GREEN], [20, 11, 4.4, HK_GREEN], [30, 11, 4.4, HK_GREEN], [10, 27, 4.4, HK_RED], [20, 27, 4.4, HK_RED], [30, 27, 4.4, HK_RED], [10, 43, 4.4, HK_BLUE], [20, 43, 4.4, HK_BLUE], [30, 43, 4.4, HK_BLUE]],
  };

  var SOU_LAYOUTS = {
    2: [[20, 15, HK_GREEN], [20, 39, HK_GREEN]],
    3: [[20, 14, HK_GREEN], [12, 38, HK_GREEN], [28, 38, HK_GREEN]],
    4: [[12, 15, HK_GREEN], [28, 15, HK_GREEN], [12, 39, HK_GREEN], [28, 39, HK_GREEN]],
    5: [[10, 15, HK_GREEN], [30, 15, HK_GREEN], [20, 27, HK_RED], [10, 39, HK_GREEN], [30, 39, HK_GREEN]],
    6: [[10, 15, HK_GREEN], [20, 15, HK_GREEN], [30, 15, HK_GREEN], [10, 39, HK_GREEN], [20, 39, HK_GREEN], [30, 39, HK_GREEN]],
    7: [[20, 10, HK_RED], [10, 26, HK_BLUE], [20, 26, HK_GREEN], [30, 26, HK_BLUE], [10, 42, HK_BLUE], [20, 42, HK_GREEN], [30, 42, HK_BLUE]],
    9: [[10, 11, HK_GREEN], [20, 11, HK_RED], [30, 11, HK_GREEN], [10, 27, HK_GREEN], [20, 27, HK_RED], [30, 27, HK_GREEN], [10, 43, HK_GREEN], [20, 43, HK_RED], [30, 43, HK_GREEN]],
  };

  function drawCarvedPin(cx, cy, r, col) {
    return '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="' + col + '"/>' +
      '<circle cx="' + cx + '" cy="' + cy + '" r="' + (r * 0.72).toFixed(2) + '" fill="none" stroke="#ffffff" stroke-width="' + Math.max(0.85, r * 0.16).toFixed(2) + '"/>' +
      '<circle cx="' + cx + '" cy="' + cy + '" r="' + (r * 0.44).toFixed(2) + '" fill="none" stroke="#ffffff" stroke-width="' + Math.max(0.75, r * 0.14).toFixed(2) + '" stroke-dasharray="' + (r * 0.42).toFixed(2) + ' ' + (r * 0.28).toFixed(2) + '"/>' +
      '<circle cx="' + cx + '" cy="' + cy + '" r="' + Math.max(0.9, r * 0.16).toFixed(2) + '" fill="#ffffff"/>';
  }

  function drawBambooStalk(cx, cy, h, col) {
    var top = cy - h / 2;
    var seg = h / 3;
    var w = h >= 13 ? 4.8 : 4.2;
    var hw = w / 2;
    return '<g>' +
      '<rect x="' + (cx - hw).toFixed(1) + '" y="' + top.toFixed(1) + '" width="' + w.toFixed(1) + '" height="' + (seg + 0.6).toFixed(1) + '" rx="2.1" fill="' + col + '"/>' +
      '<rect x="' + (cx - hw * 0.88).toFixed(1) + '" y="' + (top + seg - 0.3).toFixed(1) + '" width="' + (w * 0.88).toFixed(1) + '" height="' + (seg + 0.6).toFixed(1) + '" rx="1.8" fill="' + col + '"/>' +
      '<rect x="' + (cx - hw).toFixed(1) + '" y="' + (top + seg * 2 - 0.6).toFixed(1) + '" width="' + w.toFixed(1) + '" height="' + (seg + 0.6).toFixed(1) + '" rx="2.1" fill="' + col + '"/>' +
      '<line x1="' + cx + '" y1="' + (top + 1.4).toFixed(1) + '" x2="' + cx + '" y2="' + (top + h - 1.4).toFixed(1) + '" stroke="#ffffff" stroke-width="1.05" stroke-linecap="round"/>' +
      '<line x1="' + (cx - hw * 0.72).toFixed(1) + '" y1="' + (top + seg).toFixed(1) + '" x2="' + (cx + hw * 0.72).toFixed(1) + '" y2="' + (top + seg).toFixed(1) + '" stroke="#ffffff" stroke-width="0.9"/>' +
      '<line x1="' + (cx - hw * 0.72).toFixed(1) + '" y1="' + (top + seg * 2).toFixed(1) + '" x2="' + (cx + hw * 0.72).toFixed(1) + '" y2="' + (top + seg * 2).toFixed(1) + '" stroke="#ffffff" stroke-width="0.9"/>' +
      '</g>';
  }

  function renderTileSvg(id) {
    // 萬子 (0..8) — Classic HK Cobalt Blue Numeral + Vermilion Red 萬
    if (id < 9) {
      return '<svg viewBox="0 0 40 54" aria-hidden="true">' +
        '<text x="20" y="23" text-anchor="middle" font-family="' + HK_FONT + '" font-weight="900" font-size="19" fill="' + HK_BLUE + '">' + CN_NUMS[id] + '</text>' +
        '<text x="20" y="46.5" text-anchor="middle" font-family="' + HK_FONT + '" font-weight="900" font-size="21" fill="' + HK_RED + '">萬</text>' +
        '</svg>';
    }
    // 筒子 (9..17) — Traditional Carved Concentric Flower Circles
    if (id < 18) {
      var n = id - 8;
      if (n === 1) {
        // Ornate 1-Pin Flower Medallion (大餅) matching classic HK set!
        var petals = '';
        for (var a = 0; a < 8; a++) {
          var rad = (a * Math.PI) / 4;
          var px = (20 + Math.cos(rad) * 8.2).toFixed(1);
          var py = (27 + Math.sin(rad) * 8.2).toFixed(1);
          petals += '<circle cx="' + px + '" cy="' + py + '" r="2.2" fill="' + HK_GREEN + '" stroke="#ffffff" stroke-width="0.8"/>';
        }
        return '<svg viewBox="0 0 40 54" aria-hidden="true">' +
          '<circle cx="20" cy="27" r="13.2" fill="none" stroke="' + HK_BLUE + '" stroke-width="2.4"/>' +
          '<circle cx="20" cy="27" r="10.8" fill="none" stroke="' + HK_GREEN + '" stroke-width="1.3" stroke-dasharray="3.2 1.8"/>' +
          petals +
          '<circle cx="20" cy="27" r="5.6" fill="' + HK_RED + '"/>' +
          '<circle cx="20" cy="27" r="3.4" fill="none" stroke="#ffffff" stroke-width="1.1"/>' +
          '<circle cx="20" cy="27" r="1.4" fill="#ffffff"/>' +
          '</svg>';
      }
      var pts = PIN_LAYOUTS[n];
      var out = '<svg viewBox="0 0 40 54" aria-hidden="true">';
      for (var i = 0; i < pts.length; i++) {
        out += drawCarvedPin(pts[i][0], pts[i][1], pts[i][2], pts[i][3]);
      }
      return out + '</svg>';
    }
    // 索子 (18..26) — Traditional Carved Segmented Bamboo
    if (id < 27) {
      var sn = id - 17;
      if (sn === 1) {
        // Traditional HK 1-Sou Sparrow Perched on Branch (么雞)!
        return '<svg viewBox="0 0 40 54" aria-hidden="true">' +
          '<path d="M9 44 Q20 40 31 46" fill="none" stroke="#4b2c15" stroke-width="2.2" stroke-linecap="round"/>' +
          '<path d="M21 31 L33 11 L35 14 L24 34 Z" fill="' + HK_GREEN + '"/>' +
          '<path d="M22 33 L35 17 L36 20 L24 36 Z" fill="' + HK_GREEN + '" opacity="0.9"/>' +
          '<ellipse cx="18" cy="30" rx="7.2" ry="8.5" transform="rotate(-18 18 30)" fill="' + HK_BLUE + '"/>' +
          '<ellipse cx="16.5" cy="31" rx="4.2" ry="5.5" transform="rotate(-18 16.5 31)" fill="#93c5fd"/>' +
          '<path d="M13 24 C17 24 22 28 21 34 C17 34 13 30 13 24 Z" fill="' + HK_GREEN + '"/>' +
          '<circle cx="15" cy="18" r="5" fill="' + HK_GREEN + '"/>' +
          '<path d="M13 13 Q16 10 19 13" fill="none" stroke="' + HK_RED + '" stroke-width="2.2" stroke-linecap="round"/>' +
          '<polygon points="10.5,17 5.5,19 10.5,20.5" fill="' + HK_RED + '"/>' +
          '<circle cx="13.5" cy="17.2" r="1.2" fill="#ffffff"/>' +
          '<line x1="17" y1="38" x2="16" y2="43" stroke="' + HK_RED + '" stroke-width="1.5" stroke-linecap="round"/>' +
          '<line x1="21" y1="38" x2="21.5" y2="43" stroke="' + HK_RED + '" stroke-width="1.5" stroke-linecap="round"/>' +
          '</svg>';
      }
      if (sn === 8) {
        // Iconic Traditional HK Zigzag W + M Emerald Green 8-Sou (八索)!
        return '<svg viewBox="0 0 40 54" aria-hidden="true">' +
          '<polyline points="8,9 14,23 20,12 26,23 32,9" fill="none" stroke="' + HK_GREEN + '" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round"/>' +
          '<polyline points="8,9 14,23 20,12 26,23 32,9" fill="none" stroke="#ffffff" stroke-width="1.15" stroke-linecap="round" stroke-linejoin="round"/>' +
          '<polyline points="8,45 14,31 20,42 26,31 32,45" fill="none" stroke="' + HK_GREEN + '" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round"/>' +
          '<polyline points="8,45 14,31 20,42 26,31 32,45" fill="none" stroke="#ffffff" stroke-width="1.15" stroke-linecap="round" stroke-linejoin="round"/>' +
          '</svg>';
      }
      var stalks = SOU_LAYOUTS[sn];
      var sout = '<svg viewBox="0 0 40 54" aria-hidden="true">';
      var h = sn >= 7 ? 12.2 : 16;
      for (var k = 0; k < stalks.length; k++) {
        sout += drawBambooStalk(stalks[k][0], stalks[k][1], h, stalks[k][2]);
      }
      return sout + '</svg>';
    }
    // 字牌 (27..33) — Traditional HK Cobalt Blue Winds, Crimson 中, Emerald 發, Ornate Blue Frame 白板
    var hIdx = id - 27;
    if (hIdx === 6) {
      // Ornate Traditional HK Blue Frame 白板!
      return '<svg viewBox="0 0 40 54" aria-hidden="true">' +
        '<rect x="6.5" y="7.5" width="27" height="39" rx="3.2" fill="none" stroke="' + HK_BLUE + '" stroke-width="2.6"/>' +
        '<path d="M12.5 11 H27.5 L30 13.5 V40.5 L27.5 43 H12.5 L10 40.5 V13.5 Z" fill="none" stroke="' + HK_BLUE + '" stroke-width="1.35"/>' +
        '<circle cx="10.2" cy="11.2" r="1.1" fill="' + HK_BLUE + '"/>' +
        '<circle cx="29.8" cy="11.2" r="1.1" fill="' + HK_BLUE + '"/>' +
        '<circle cx="10.2" cy="42.8" r="1.1" fill="' + HK_BLUE + '"/>' +
        '<circle cx="29.8" cy="42.8" r="1.1" fill="' + HK_BLUE + '"/>' +
        '</svg>';
    }
    var fill = hIdx === 4 ? HK_RED : (hIdx === 5 ? HK_GREEN : HK_BLUE);
    return '<svg viewBox="0 0 40 54" aria-hidden="true">' +
      '<text x="20" y="37" text-anchor="middle" font-family="' + HK_FONT + '" font-weight="900" font-size="29" fill="' + fill + '">' + HONOR_CHARS[hIdx] + '</text>' +
      '</svg>';
  }

  function createTileEl(id, extraClass) {
    var div = document.createElement('div');
    div.className = 'mj-tile' + (extraClass ? ' ' + extraClass : '');
    div.title = tileName(id);
    div.innerHTML = renderTileSvg(id);
    return div;
  }

  /* ------------------------------------------------------------------------
     Cat Photo Renderer (Ready for Real Photos assets/cat-01.jpg..cat-10.jpg!)
     Automatically shows adorable custom SVG cat illustration if photo not yet added!
     ------------------------------------------------------------------------ */
  function buildCatSvg(st) {
    return '<svg viewBox="0 0 120 120" aria-hidden="true">' +
      '<rect width="120" height="120" rx="14" fill="' + st.bg + '"/>' +
      '<polygon points="26,56 36,22 58,44" fill="' + st.fur + '" stroke="#1f1a14" stroke-width="3.5" stroke-linejoin="round"/>' +
      '<polygon points="94,56 84,22 62,44" fill="' + st.fur + '" stroke="#1f1a14" stroke-width="3.5" stroke-linejoin="round"/>' +
      '<polygon points="34,50 40,30 52,44" fill="#fda4af"/>' +
      '<polygon points="86,50 80,30 68,44" fill="#fda4af"/>' +
      '<ellipse cx="60" cy="68" rx="34" ry="29" fill="' + st.fur + '" stroke="#1f1a14" stroke-width="3.5"/>' +
      '<circle cx="47" cy="64" r="4.5" fill="#181410"/>' +
      '<circle cx="73" cy="64" r="4.5" fill="#181410"/>' +
      '<circle cx="45.5" cy="62.5" r="1.5" fill="#fff"/>' +
      '<circle cx="71.5" cy="62.5" r="1.5" fill="#fff"/>' +
      '<polygon points="56,72 64,72 60,76" fill="#fb7185"/>' +
      '<path d="M53 79 Q60 85 67 79" fill="none" stroke="#181410" stroke-width="2.5" stroke-linecap="round"/>' +
      '<rect x="34" y="92" width="52" height="10" rx="5" fill="' + st.accent + '" stroke="#181410" stroke-width="2.5"/>' +
      '<circle cx="60" cy="100" r="6" fill="#facc15" stroke="#181410" stroke-width="2"/>' +
      '</svg>';
  }

  function renderCatPhotoInto(container, st, isPolaroid) {
    container.innerHTML = '';
    var img = document.createElement('img');
    img.alt = st.name + ' 寫真';
    img.style.objectPosition = st.focus || '50% 50%';
    img.src = 'assets/' + st.photo + '.webp';

    var triedJpg = false;
    img.onerror = function () {
      if (!triedJpg) {
        triedJpg = true;
        img.src = 'assets/' + st.photo + '.jpg';
        return;
      }
      // Graceful placeholder until user supplies real cat photos!
      if (isPolaroid) {
        container.innerHTML =
          '<div class="polaroid-placeholder" style="background:' + st.bg + '">' +
          buildCatSvg(st) +
          '<span class="placeholder-tag">📸 真貓寫真預留位（' + st.photo + '.jpg）</span>' +
          '</div>';
      } else {
        container.innerHTML = buildCatSvg(st);
      }
    };
    container.appendChild(img);
  }

  /* ------------------------------------------------------------------------
     Exact Mahjong Win Solver, Tenpai Analyzer & Fan Scorer
     ------------------------------------------------------------------------ */
  function toCounts(tiles) {
    var c = new Array(34);
    for (var i = 0; i < 34; i++) c[i] = 0;
    for (var k = 0; k < tiles.length; k++) c[tiles[k]]++;
    return c;
  }

  function canFormSets(counts, setsLeft) {
    if (setsLeft === 0) return true;
    var i = 0;
    while (i < 34 && counts[i] === 0) i++;
    if (i >= 34) return false;

    // Option 1: Triplet (AAA)
    if (counts[i] >= 3) {
      counts[i] -= 3;
      if (canFormSets(counts, setsLeft - 1)) {
        counts[i] += 3;
        return true;
      }
      counts[i] += 3;
    }

    // Option 2: Sequence (ABC) within same numbered suit
    if (i < 27 && (i % 9) <= 6 && counts[i + 1] > 0 && counts[i + 2] > 0) {
      counts[i]--;
      counts[i + 1]--;
      counts[i + 2]--;
      if (canFormSets(counts, setsLeft - 1)) {
        counts[i]++;
        counts[i + 1]++;
        counts[i + 2]++;
        return true;
      }
      counts[i]++;
      counts[i + 1]++;
      counts[i + 2]++;
    }
    return false;
  }

  function isSevenPairs(counts) {
    var pairs = 0;
    for (var i = 0; i < 34; i++) {
      if (counts[i] === 2) pairs += 1;
      else if (counts[i] === 4) pairs += 2;
      else if (counts[i] !== 0) return false;
    }
    return pairs === 7;
  }

  function canWinHand(closedTiles, meldCount) {
    var needSets = 4 - meldCount;
    if (closedTiles.length !== needSets * 3 + 2) return false;
    var counts = toCounts(closedTiles);
    if (meldCount === 0 && isSevenPairs(counts)) return true;

    for (var p = 0; p < 34; p++) {
      if (counts[p] >= 2) {
        counts[p] -= 2;
        if (canFormSets(counts, needSets)) {
          counts[p] += 2;
          return true;
        }
        counts[p] += 2;
      }
    }
    return false;
  }

  function canAllTriplets(counts, setsLeft) {
    if (setsLeft === 0) return true;
    var i = 0;
    while (i < 34 && counts[i] === 0) i++;
    if (i >= 34) return false;
    if (counts[i] >= 3) {
      counts[i] -= 3;
      var ok = canAllTriplets(counts, setsLeft - 1);
      counts[i] += 3;
      return ok;
    }
    return false;
  }

  function isToiToi(closedTiles, melds) {
    for (var m = 0; m < melds.length; m++) {
      if (melds[m].type === 'chow') return false;
    }
    var counts = toCounts(closedTiles);
    var needSets = 4 - melds.length;
    for (var p = 0; p < 34; p++) {
      if (counts[p] >= 2) {
        counts[p] -= 2;
        if (canAllTriplets(counts, needSets)) {
          counts[p] += 2;
          return true;
        }
        counts[p] += 2;
      }
    }
    return false;
  }

  function getWaitingTiles(hand13, melds, activePool) {
    var waits = [];
    for (var i = 0; i < activePool.length; i++) {
      var t = activePool[i];
      var test = hand13.concat([t]);
      if (canWinHand(test, melds.length)) {
        waits.push(t);
      }
    }
    return waits;
  }

  function evaluateWin(closedTiles, melds, isZimo, doraTile, wasKongDraw, stageNum) {
    var allTiles = closedTiles.slice();
    for (var m = 0; m < melds.length; m++) {
      allTiles = allTiles.concat(melds[m].tiles);
    }

    var countsClosed = toCounts(closedTiles);
    var countsAll = toCounts(allTiles);
    var fans = [];
    var totalFan = 0;

    // 1. Suit purity: 清一色 / 混一色
    var suitsPresent = {};
    var hasHonor = false;
    for (var i = 0; i < allTiles.length; i++) {
      var s = tileSuit(allTiles[i]);
      if (s === 'z') hasHonor = true;
      else suitsPresent[s] = true;
    }
    var numSuits = Object.keys(suitsPresent).length;
    if (numSuits === 1 && !hasHonor) {
      fans.push({ name: '清一色', fan: 6 });
      totalFan += 6;
    } else if (numSuits === 1 && hasHonor) {
      fans.push({ name: '混一色', fan: 3 });
      totalFan += 3;
    }

    // 2. 七對子 / 對對糊
    var sevenP = melds.length === 0 && isSevenPairs(countsClosed);
    if (sevenP) {
      fans.push({ name: '七對子', fan: 4 });
      totalFan += 4;
    } else if (isToiToi(closedTiles, melds)) {
      fans.push({ name: '對對糊', fan: 3 });
      totalFan += 3;
    }

    // 3. 門前清 / 自摸 / 槓上開花
    var isConcealed = true;
    for (var k = 0; k < melds.length; k++) {
      if (!melds[k].concealed) isConcealed = false;
    }
    if (isConcealed) {
      fans.push({ name: '門前清', fan: 1 });
      totalFan += 1;
    }
    if (isZimo) {
      fans.push({ name: '自摸', fan: 1 });
      totalFan += 1;
    }
    if (wasKongDraw) {
      fans.push({ name: '槓上開花', fan: 2 });
      totalFan += 2;
    }

    // 4. 役牌 (東/中/發/白 triplet or kong)
    [
      { id: 27, label: '東風刻' },
      { id: 31, label: '紅中' },
      { id: 32, label: '發財' },
      { id: 33, label: '白板' },
    ].forEach(function (yk) {
      if (countsAll[yk.id] >= 3) {
        fans.push({ name: yk.label, fan: 1 });
        totalFan += 1;
      }
    });

    // 5. Dora Bonus (寶牌!)
    var doraCount = countsAll[doraTile] || 0;
    if (doraCount > 0) {
      fans.push({ name: '寶牌 ×' + doraCount, fan: doraCount });
      totalFan += doraCount;
    }

    if (totalFan === 0) {
      fans.push({ name: '雞糊', fan: 1 });
      totalFan = 1;
    }

    // Balanced score curve for 1,000 -> 10,000 stages
    var basePts = 320 + totalFan * 240 + (stageNum - 1) * 70;
    if (isZimo) basePts = Math.round(basePts * 1.2);
    var points = Math.round(basePts / 10) * 10;

    return { fans: fans, totalFan: totalFan, points: points };
  }

  /* ------------------------------------------------------------------------
     Smart Cat AI Discard Evaluator
     ------------------------------------------------------------------------ */
  function scoreTileKeepValue(tile, counts, doraTile) {
    var v = 0;
    var c = counts[tile];
    if (c >= 3) v += 14;
    else if (c === 2) v += 7;

    if (tile < 27) {
      var pos = tile % 9;
      if (pos >= 1 && counts[tile - 1] > 0) v += 4.2;
      if (pos <= 7 && counts[tile + 1] > 0) v += 4.2;
      if (pos >= 2 && counts[tile - 2] > 0) v += 1.8;
      if (pos <= 6 && counts[tile + 2] > 0) v += 1.8;
      // Middle tiles (3..7) are more flexible
      if (pos >= 2 && pos <= 6) v += 1.2;
    } else {
      // Honor tiles: great if paired/tripled, poor if isolated
      if (c === 1) v -= 2.5;
      if (tile === 27 || tile >= 31) v += 1.0;
    }
    if (tile === doraTile) v += 2.2;
    return v;
  }

  function chooseAiDiscard(hand, melds, doraTile, skill) {
    // First check if discarding any tile immediately puts AI in Tenpai!
    var counts = toCounts(hand);
    var bestIdx = 0;
    var worstScore = 9999;

    for (var i = 0; i < hand.length; i++) {
      var t = hand[i];
      var sc = scoreTileKeepValue(t, counts, doraTile);
      // Add slight randomness on early stages so Stage 1-3 feel warm & winnable
      sc += (Math.random() - 0.5) * (1 - skill) * 6.5;
      if (sc < worstScore) {
        worstScore = sc;
        bestIdx = i;
      }
    }
    return bestIdx;
  }

  /* ------------------------------------------------------------------------
     Persistent Progress (Unlocked Cat Photos 1..10, Coins, Shop Items & Themes)
     ------------------------------------------------------------------------ */
  var SHOP_ITEMS = [
    { id: 'peek', ico: '🔍', name: '透視貓眼', desc: '偷睇對手全部手牌 6 秒！', price: 60 },
    { id: 'charge', ico: '⚡', name: '滿氣罐罐', desc: '即刻充滿 100% 必殺氣條', price: 80 },
    { id: 'double', ico: '🍀', name: '幸運貓爪', desc: '下一鋪食糊分數 ×2 倍！', price: 90 }
  ];

  var SHOP_THEMES = [
    { id: 'classic', ico: '🏮', name: '懷舊雀館', desc: '經典翡翠絨布＋燈籠木框', price: 0 },
    { id: 'sakura', ico: '🌸', name: '櫻花貓枱', desc: '柔美緋櫻酒紅絨布枱面', price: 120 },
    { id: 'neon', ico: '🌃', name: '旺角霓虹', desc: '電光午夜藍紫霓虹夜枱', price: 160 }
  ];

  var progress = {
    maxUnlockedStage: 1,
    cleared: {}, // { 1: true, 2: true, ... }
    coins: 150,  // Starter welcome bonus so players can try the shop right away!
    items: { peek: 1, charge: 0, double: 0 },
    themes: { classic: true },
    activeTheme: 'classic'
  };

  function loadProgress() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      var parsed = JSON.parse(raw);
      if (parsed && typeof parsed.maxUnlockedStage === 'number') {
        progress.maxUnlockedStage = Math.max(1, Math.min(10, parsed.maxUnlockedStage));
      }
      if (parsed && parsed.cleared && typeof parsed.cleared === 'object') {
        progress.cleared = parsed.cleared;
      }
      if (parsed && typeof parsed.coins === 'number') {
        progress.coins = Math.max(0, Math.floor(parsed.coins));
      }
      if (parsed && parsed.items && typeof parsed.items === 'object') {
        progress.items = {
          peek: Math.max(0, parsed.items.peek || 0),
          charge: Math.max(0, parsed.items.charge || 0),
          double: Math.max(0, parsed.items.double || 0)
        };
      }
      if (parsed && parsed.themes && typeof parsed.themes === 'object') {
        progress.themes = Object.assign({ classic: true }, parsed.themes);
      }
      if (parsed && typeof parsed.activeTheme === 'string' && progress.themes[parsed.activeTheme]) {
        progress.activeTheme = parsed.activeTheme;
      }
    } catch (_) {}
  }

  function saveProgress() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch (_) {}
  }

  function applyActiveTheme() {
    document.body.classList.remove('theme-sakura', 'theme-neon');
    if (progress.activeTheme === 'sakura') document.body.classList.add('theme-sakura');
    else if (progress.activeTheme === 'neon') document.body.classList.add('theme-neon');
  }

  /* ------------------------------------------------------------------------
     Match & Round State
     ------------------------------------------------------------------------ */
  var currentStage = 1;
  var stagePlayerScore = 0;
  var stageCatScore = 0;
  var roundNumber = 1;
  var powerMeter = 0; // 0..100
  var peekActive = false;
  var peekTimer = null;
  var doubleScoreActive = false;

  var activePool = [];
  var wall = [];
  var doraIndicator = 32;
  var doraTile = 33;

  var playerHand = [];
  var playerMelds = [];
  var playerRiver = [];

  var aiHand = [];
  var aiMelds = [];
  var aiRiver = [];

  var turn = 'player'; // 'player' | 'ai' | 'call' | 'ended'
  var drawnIndex = -1;
  var selectedIdx = -1;
  var lastDiscardOwner = null;
  var lastDiscardTile = -1;
  var pendingKongDraw = false;
  var aiTimer = null;
  var winModalTimer = null;
  var pendingStageClear = false;
  var stageClearUnlocked = false;
  var returnToUnlockAfterAlbum = false;

  function stageCfg() {
    return STAGES[currentStage - 1];
  }

  function buildActivePool(deckMode) {
    var pool = [];
    var addRange = function (a, b) { for (var i = a; i <= b; i++) pool.push(i); };
    if (deckMode === 'mp') { addRange(0, 17); addRange(27, 33); }
    else if (deckMode === 'ps') { addRange(9, 26); addRange(27, 33); }
    else if (deckMode === 'ms') { addRange(0, 8); addRange(18, 26); addRange(27, 33); }
    else { addRange(0, 33); } // Full 136 tiles
    return pool;
  }

  function shuffle(arr) {
    for (var i = arr.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
    return arr;
  }

  function sortTiles(arr) {
    arr.sort(function (a, b) { return a - b; });
  }

  function setSpeech(text) {
    oppSpeechEl.textContent = text;
  }

  function clearAiTimer() {
    if (aiTimer) {
      clearTimeout(aiTimer);
      aiTimer = null;
    }
    if (winModalTimer) {
      clearTimeout(winModalTimer);
      winModalTimer = null;
    }
  }

  var isRestoringSession = false;

  function saveSession() {
    if (isRestoringSession) return;
    try {
      var payload = {
        v: 1,
        currentStage: currentStage,
        stagePlayerScore: stagePlayerScore,
        stageCatScore: stageCatScore,
        roundNumber: roundNumber,
        powerMeter: powerMeter,
        activePool: activePool,
        wall: wall,
        doraIndicator: doraIndicator,
        doraTile: doraTile,
        playerHand: playerHand,
        playerMelds: playerMelds,
        playerRiver: playerRiver,
        aiHand: aiHand,
        aiMelds: aiMelds,
        aiRiver: aiRiver,
        turn: turn,
        drawnIndex: drawnIndex,
        lastDiscardOwner: lastDiscardOwner,
        lastDiscardTile: lastDiscardTile,
        pendingKongDraw: pendingKongDraw,
        pendingStageClear: pendingStageClear,
        stageClearUnlocked: stageClearUnlocked,
        speech: oppSpeechEl ? oppSpeechEl.textContent : ''
      };
      localStorage.setItem(SESSION_KEY, JSON.stringify(payload));
    } catch (_) {}
  }

  function restoreSession() {
    try {
      var raw = localStorage.getItem(SESSION_KEY);
      if (!raw) return false;
      var s = JSON.parse(raw);
      if (!s || s.v !== 1) return false;
      if (typeof s.currentStage !== 'number' || s.currentStage < 1 || s.currentStage > 10) return false;
      if (!Array.isArray(s.playerHand) || !Array.isArray(s.aiHand) || !Array.isArray(s.wall)) return false;
      if (!Array.isArray(s.playerMelds) || !Array.isArray(s.aiMelds)) return false;
      if (!Array.isArray(s.playerRiver) || !Array.isArray(s.aiRiver)) return false;
      if (s.playerHand.length === 0 && s.turn !== 'ended') return false;

      clearAiTimer();
      isRestoringSession = true;

      currentStage = s.currentStage;
      stagePlayerScore = Number(s.stagePlayerScore) || 0;
      stageCatScore = Number(s.stageCatScore) || 0;
      roundNumber = Math.max(1, Number(s.roundNumber) || 1);
      powerMeter = Math.max(0, Math.min(100, Number(s.powerMeter) || 0));

      var cfg = stageCfg();
      activePool = Array.isArray(s.activePool) && s.activePool.length ? s.activePool.slice() : buildActivePool(cfg.deckMode);
      wall = s.wall.slice();
      doraIndicator = typeof s.doraIndicator === 'number' ? s.doraIndicator : 32;
      doraTile = typeof s.doraTile === 'number' ? s.doraTile : nextDoraOf(doraIndicator);

      playerHand = s.playerHand.slice();
      playerMelds = s.playerMelds.slice();
      playerRiver = s.playerRiver.slice();
      aiHand = s.aiHand.slice();
      aiMelds = s.aiMelds.slice();
      aiRiver = s.aiRiver.slice();

      turn = (s.turn === 'player' || s.turn === 'ai' || s.turn === 'call' || s.turn === 'ended') ? s.turn : 'player';
      drawnIndex = typeof s.drawnIndex === 'number' ? s.drawnIndex : -1;
      selectedIdx = -1;
      lastDiscardOwner = s.lastDiscardOwner || null;
      lastDiscardTile = typeof s.lastDiscardTile === 'number' ? s.lastDiscardTile : -1;
      pendingKongDraw = !!s.pendingKongDraw;
      pendingStageClear = !!s.pendingStageClear;
      stageClearUnlocked = !!s.stageClearUnlocked;
      returnToUnlockAfterAlbum = false;

      renderCatPhotoInto(oppAvatarBox, cfg, false);
      oppStageTag.textContent = '第' + cfg.stage + '關';
      oppNameEl.textContent = cfg.name;
      deckTagEl.textContent = cfg.deckLabel;
      setSpeech(s.speech || cfg.greet);

      closeAllModals();
      renderAll();
      isRestoringSession = false;

      // Resume exact turn state cleanly!
      if (turn === 'player') {
        checkSelfTurnCalls();
      } else if (turn === 'call') {
        var calls = lastDiscardTile >= 0 ? computePlayerCallsOnDiscard(lastDiscardTile) : [];
        if (calls.length > 0) {
          renderActionBar(calls);
        } else {
          playerDrawTile(false);
        }
      } else if (turn === 'ai') {
        var aiFullCount = (4 - aiMelds.length) * 3 + 2;
        if (aiHand.length >= aiFullCount) {
          aiTimer = setTimeout(function () {
            try { aiDiscardStep(); } catch (_) { playerDrawTile(false); }
          }, 420);
        } else if (lastDiscardOwner === 'player' && lastDiscardTile >= 0) {
          var tileForAi = lastDiscardTile;
          aiTimer = setTimeout(function () {
            try { aiReactToPlayerDiscard(tileForAi); } catch (_) { playerDrawTile(false); }
          }, 420);
        } else {
          playerDrawTile(false);
        }
      } else if (turn === 'ended') {
        ensureEndedRecoveryButton();
      }

      return true;
    } catch (_) {
      isRestoringSession = false;
      return false;
    }
  }

  /* ------------------------------------------------------------------------
     Start Stage & Deal New Hand
     ------------------------------------------------------------------------ */
  function startStage(stageNum) {
    clearAiTimer();
    currentStage = Math.max(1, Math.min(10, stageNum));
    stagePlayerScore = 0;
    stageCatScore = 0;
    roundNumber = 1;
    powerMeter = 20;
    pendingStageClear = false;
    stageClearUnlocked = false;
    returnToUnlockAfterAlbum = false;

    var cfg = stageCfg();
    renderCatPhotoInto(oppAvatarBox, cfg, false);
    oppStageTag.textContent = '第' + cfg.stage + '關';
    oppNameEl.textContent = cfg.name;
    deckTagEl.textContent = cfg.deckLabel;
    setSpeech(cfg.greet);

    closeAllModals();
    dealNewRound();
  }

  function dealNewRound() {
    clearAiTimer();
    var cfg = stageCfg();
    activePool = buildActivePool(cfg.deckMode);

    wall = [];
    for (var i = 0; i < activePool.length; i++) {
      for (var c = 0; c < 4; c++) wall.push(activePool[i]);
    }
    shuffle(wall);

    // Pick Dora indicator from dead wall
    doraIndicator = wall.pop();
    doraTile = nextDoraOf(doraIndicator);

    playerHand = [];
    playerMelds = [];
    playerRiver = [];
    aiHand = [];
    aiMelds = [];
    aiRiver = [];
    selectedIdx = -1;
    lastDiscardOwner = null;
    lastDiscardTile = -1;
    pendingKongDraw = false;
    actionBarEl.hidden = true;
    actionBarEl.innerHTML = '';

    for (var k = 0; k < 13; k++) {
      playerHand.push(wall.pop());
      aiHand.push(wall.pop());
    }
    sortTiles(playerHand);
    sortTiles(aiHand);

    // Player draws 14th tile to start!
    playerDrawTile(false);
  }

  /* ------------------------------------------------------------------------
     Turn Flow: Player Draw -> Discard -> AI Response -> AI Draw -> Player Call
     ------------------------------------------------------------------------ */
  function playerDrawTile(isKongDraw) {
    if (wall.length <= 0) {
      finishRoundDraw();
      return;
    }
    var t = wall.pop();
    playerHand.push(t);
    drawnIndex = playerHand.length - 1;
    selectedIdx = -1;
    turn = 'player';
    pendingKongDraw = !!isKongDraw;
    powerMeter = Math.min(100, powerMeter + 12);
    sfxTileClack();

    renderAll();
    checkSelfTurnCalls();
  }

  function checkSelfTurnCalls() {
    var actions = [];
    var canZimo = canWinHand(playerHand, playerMelds.length);
    if (canZimo) {
      actions.push({ label: '✨ 自摸食糊！', cls: 'call-btn--win', fn: function () { finishRoundWin('player', true); } });
    }

    // Check Concealed Kong (暗槓: 4 of same tile in hand)
    var counts = toCounts(playerHand);
    for (var i = 0; i < 34; i++) {
      if (counts[i] === 4 && wall.length > 0) {
        (function (tileId) {
          actions.push({
            label: '暗槓 ' + tileName(tileId),
            cls: 'call-btn--kong',
            fn: function () { doPlayerConcealedKong(tileId); }
          });
        })(i);
        break;
      }
    }

    // Check Add-to-Pong Kong (加槓)
    for (var m = 0; m < playerMelds.length; m++) {
      var meld = playerMelds[m];
      if (meld.type === 'pong' && counts[meld.tiles[0]] >= 1 && wall.length > 0) {
        (function (mIdx, tileId) {
          actions.push({
            label: '加槓 ' + tileName(tileId),
            cls: 'call-btn--kong',
            fn: function () { doPlayerAddKong(mIdx, tileId); }
          });
        })(m, meld.tiles[0]);
        break;
      }
    }

    if (actions.length > 0) {
      renderActionBar(actions);
    } else {
      actionBarEl.hidden = true;
      actionBarEl.innerHTML = '';
    }
  }

  function doPlayerConcealedKong(tileId) {
    sfxCall();
    var removed = 0;
    playerHand = playerHand.filter(function (t) {
      if (t === tileId && removed < 4) { removed++; return false; }
      return true;
    });
    playerMelds.push({ type: 'kong', tiles: [tileId, tileId, tileId, tileId], concealed: true });
    sortTiles(playerHand);
    setSpeech('喵？！暗槓 ' + tileName(tileId) + '，好犀利呀！');
    triggerCallFx('kong', '暗槓！', tileName(tileId));
    actionBarEl.hidden = true;
    playerDrawTile(true);
  }

  function doPlayerAddKong(meldIdx, tileId) {
    sfxCall();
    var idx = playerHand.indexOf(tileId);
    if (idx !== -1) playerHand.splice(idx, 1);
    playerMelds[meldIdx].type = 'kong';
    playerMelds[meldIdx].tiles.push(tileId);
    sortTiles(playerHand);
    setSpeech('加槓 ' + tileName(tileId) + '！千祈唔好槓上開花呀喵！');
    triggerCallFx('kong', '加槓！', tileName(tileId));
    actionBarEl.hidden = true;
    playerDrawTile(true);
  }

  function playerDiscard(index) {
    if (turn !== 'player' || index < 0 || index >= playerHand.length) return;
    ensureAudio();
    var tile = playerHand.splice(index, 1)[0];
    sortTiles(playerHand);
    playerRiver.push(tile);
    drawnIndex = -1;
    selectedIdx = -1;
    lastDiscardOwner = 'player';
    lastDiscardTile = tile;
    pendingKongDraw = false;
    actionBarEl.hidden = true;
    actionBarEl.innerHTML = '';
    powerMeter = Math.min(100, powerMeter + 6);
    sfxTileClack();

    turn = 'ai';
    renderAll();

    // Let AI react after a short natural beat
    aiTimer = setTimeout(function () {
      try {
        aiReactToPlayerDiscard(tile);
      } catch (_) {
        playerDrawTile(false);
      }
    }, 460);
  }

  /* ------------------------------------------------------------------------
     Retro Arcade POWER Skill (⚡ 必殺換靚牌 — Classic Mahjong Gakuen!)
     Swaps player's selected (or weakest) tile for a winning or pairing tile from the wall!
     ------------------------------------------------------------------------ */
  function usePowerSkill() {
    if (turn !== 'player' || powerMeter < 100 || wall.length === 0) return;
    ensureAudio();

    var swapIdx = selectedIdx >= 0 ? selectedIdx : chooseAiDiscard(playerHand, playerMelds, doraTile, 0.9);
    var oldTile = playerHand[swapIdx];
    var temp13 = playerHand.slice();
    temp13.splice(swapIdx, 1);

    // 1. Best case: find a tile in wall that IMMEDIATELY wins!
    var chosenWallIdx = -1;
    for (var i = 0; i < wall.length; i++) {
      if (canWinHand(temp13.concat([wall[i]]), playerMelds.length)) {
        chosenWallIdx = i;
        break;
      }
    }

    // 2. Next best: find a tile in wall that forms a triplet or strong sequence with hand
    if (chosenWallIdx === -1) {
      var counts = toCounts(temp13);
      var bestVal = -999;
      for (var w = 0; w < wall.length; w++) {
        var cand = wall[w];
        var val = scoreTileKeepValue(cand, counts, doraTile) + (counts[cand] === 2 ? 12 : 0) + (counts[cand] === 1 ? 6 : 0);
        if (val > bestVal) {
          bestVal = val;
          chosenWallIdx = w;
        }
      }
    }

    if (chosenWallIdx === -1) chosenWallIdx = wall.length - 1;
    var luckyTile = wall.splice(chosenWallIdx, 1)[0];
    wall.unshift(oldTile);

    playerHand.splice(swapIdx, 1);
    sortTiles(playerHand);
    playerHand.push(luckyTile);
    drawnIndex = playerHand.length - 1;
    selectedIdx = -1;
    powerMeter = 0;

    sfxPower();
    triggerCallFx('power', '⚡ 必殺！', '換得靚牌：' + tileName(luckyTile));
    setSpeech('喵呀！！你發動咗學園必殺技，換到張「' + tileName(luckyTile) + '」！');
    renderAll();
    checkSelfTurnCalls();
  }

  /* ------------------------------------------------------------------------
     Cat Opponent AI Logic
     ------------------------------------------------------------------------ */
  function aiReactToPlayerDiscard(tile) {
    if (turn !== 'ai') return;
    var cfg = stageCfg();

    // 1. Check if AI wins by Ron!
    if (canWinHand(aiHand.concat([tile]), aiMelds.length)) {
      aiHand.push(tile);
      playerRiver.pop();
      finishRoundWin('ai', false);
      return;
    }

    // 2. Check if AI wants to Pong (scaled by stage skill)
    var aiCounts = toCounts(aiHand);
    var wantsPong = aiCounts[tile] >= 2 && (tile >= 27 || tile === doraTile || Math.random() < (0.25 + cfg.aiSkill * 0.45));
    if (wantsPong && aiHand.length >= 4) {
      var rm = 0;
      aiHand = aiHand.filter(function (t) {
        if (t === tile && rm < 2) { rm++; return false; }
        return true;
      });
      playerRiver.pop();
      aiMelds.push({ type: 'pong', tiles: [tile, tile, tile], concealed: false });
      sfxCall();
      triggerCallFx('pong', '碰！', cfg.name + ' · ' + tileName(tile));
      setSpeech('碰！「' + tileName(tile) + '」我唔客氣喇喵！');
      renderAll();

      aiTimer = setTimeout(function () {
        try { aiDiscardStep(); } catch (_) { playerDrawTile(false); }
      }, 660);
      return;
    }

    // 3. Normal AI Draw
    if (wall.length <= 0) {
      finishRoundDraw();
      return;
    }
    var drawn = wall.pop();
    aiHand.push(drawn);
    sfxTileClack();
    saveSession();

    // Check AI 自摸!
    if (canWinHand(aiHand, aiMelds.length)) {
      renderAll();
      aiTimer = setTimeout(function () {
        try { finishRoundWin('ai', true); } catch (_) { playerDrawTile(false); }
      }, 420);
      return;
    }

    aiTimer = setTimeout(function () {
      try { aiDiscardStep(); } catch (_) { playerDrawTile(false); }
    }, 520);
  }

  function aiDiscardStep() {
    if (turn !== 'ai') return;
    var cfg = stageCfg();
    var idx = chooseAiDiscard(aiHand, aiMelds, doraTile, cfg.aiSkill);
    var tile = aiHand.splice(idx, 1)[0];
    sortTiles(aiHand);
    aiRiver.push(tile);
    lastDiscardOwner = 'ai';
    lastDiscardTile = tile;
    sfxTileClack();

    var lines = [
      '打隻「' + tileName(tile) + '」先～',
      '喵～呢隻「' + tileName(tile) + '」唔要喇！',
      '睇招！「' + tileName(tile) + '」！',
      '你應該唔係叫「' + tileName(tile) + '」掛喵？'
    ];
    setSpeech(lines[Math.floor(Math.random() * lines.length)]);

    // Check if Player can Ron / Kong / Pong / Chow!
    var calls = computePlayerCallsOnDiscard(tile);
    if (calls.length > 0) {
      turn = 'call';
      renderAll();
      renderActionBar(calls);
    } else {
      playerDrawTile(false);
    }
  }

  function computePlayerCallsOnDiscard(tile) {
    var actions = [];

    // 1. 食糊 (Ron)
    if (canWinHand(playerHand.concat([tile]), playerMelds.length)) {
      actions.push({
        label: '🔥 食糊！',
        cls: 'call-btn--win',
        fn: function () {
          aiRiver.pop();
          playerHand.push(tile);
          finishRoundWin('player', false);
        }
      });
    }

    var counts = toCounts(playerHand);

    // 2. 明槓 (Kong)
    if (counts[tile] === 3 && wall.length > 0) {
      actions.push({
        label: '槓 ' + tileName(tile),
        cls: 'call-btn--kong',
        fn: function () { doPlayerClaimMeld('kong', [tile, tile, tile, tile], tile); }
      });
    }

    // 3. 碰 (Pong)
    if (counts[tile] >= 2) {
      actions.push({
        label: '碰 ' + tileName(tile),
        cls: 'call-btn--pong',
        fn: function () { doPlayerClaimMeld('pong', [tile, tile, tile], tile); }
      });
    }

    // 4. 上 (Chow) - find best valid sequence containing tile
    if (tile < 27) {
      var pos = tile % 9;
      var chowOpts = [];
      if (pos >= 2 && counts[tile - 2] > 0 && counts[tile - 1] > 0) chowOpts.push([tile - 2, tile - 1, tile]);
      if (pos >= 1 && pos <= 7 && counts[tile - 1] > 0 && counts[tile + 1] > 0) chowOpts.push([tile - 1, tile, tile + 1]);
      if (pos <= 6 && counts[tile + 1] > 0 && counts[tile + 2] > 0) chowOpts.push([tile, tile + 1, tile + 2]);

      if (chowOpts.length > 0) {
        var seq = chowOpts[0];
        actions.push({
          label: '上 ' + tileName(seq[0]) + '·' + tileName(seq[1]) + '·' + tileName(seq[2]),
          cls: 'call-btn--chow',
          fn: function () { doPlayerClaimMeld('chow', seq, tile); }
        });
      }
    }

    if (actions.length > 0) {
      actions.push({
        label: '過',
        cls: 'call-btn--pass',
        fn: function () {
          actionBarEl.hidden = true;
          actionBarEl.innerHTML = '';
          playerDrawTile(false);
        }
      });
    }
    return actions;
  }

  function doPlayerClaimMeld(type, meldTiles, claimedTile) {
    sfxCall();
    aiRiver.pop();

    // Remove the non-claimed tiles from player's closed hand
    var usedClaimed = false;
    for (var i = 0; i < meldTiles.length; i++) {
      var t = meldTiles[i];
      if (t === claimedTile && !usedClaimed) {
        usedClaimed = true;
        continue;
      }
      var idx = playerHand.indexOf(t);
      if (idx !== -1) playerHand.splice(idx, 1);
    }

    sortTiles(playerHand);
    playerMelds.push({ type: type, tiles: meldTiles.slice(), concealed: false });
    actionBarEl.hidden = true;
    actionBarEl.innerHTML = '';

    if (type === 'kong') {
      triggerCallFx('kong', '槓！', '明槓 ' + tileName(claimedTile));
      setSpeech('明槓「' + tileName(claimedTile) + '」！好驚你自摸呀喵！');
      playerDrawTile(true);
    } else {
      drawnIndex = -1;
      selectedIdx = -1;
      turn = 'player';
      if (type === 'pong') {
        triggerCallFx('pong', '碰！', tileName(claimedTile));
        setSpeech('喵！畀你碰咗「' + tileName(claimedTile) + '」！');
      } else {
        triggerCallFx('chow', '上！', meldTiles.map(tileName).join('·'));
        setSpeech('上咗添～等你打牌呀喵！');
      }
      renderAll();
    }
  }

  function renderActionBar(actions) {
    actionBarEl.innerHTML = '';
    actions.forEach(function (act) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'call-btn ' + act.cls;
      btn.textContent = act.label;
      btn.addEventListener('click', act.fn);
      actionBarEl.appendChild(btn);
    });
    actionBarEl.hidden = false;
  }

  /* ------------------------------------------------------------------------
     Round End: Player Win / AI Win / Exhaustive Draw
     ------------------------------------------------------------------------ */
  function finishRoundWin(winner, isZimo) {
    clearAiTimer();
    turn = 'ended';
    actionBarEl.hidden = true;
    var cfg = stageCfg();

    var winTiles = winner === 'player' ? playerHand.slice() : aiHand.slice();
    var winMelds = winner === 'player' ? playerMelds : aiMelds;
    sortTiles(winTiles);

    var res = evaluateWin(winTiles, winMelds, isZimo, doraTile, pendingKongDraw, currentStage);

    winHandPreview.innerHTML = '';
    winMelds.forEach(function (m) {
      m.tiles.forEach(function (tid) {
        winHandPreview.appendChild(createTileEl(tid, 'mj-tile--xs'));
      });
    });
    winTiles.forEach(function (tid) {
      winHandPreview.appendChild(createTileEl(tid, 'mj-tile--xs'));
    });

    fanListEl.innerHTML = '';
    res.fans.forEach(function (f) {
      var li = document.createElement('li');
      li.textContent = f.name + ' +' + f.fan + '番';
      fanListEl.appendChild(li);
    });

    if (winner === 'player') {
      sfxWin();
      var finalPts = res.points;
      var usedDouble = false;
      if (doubleScoreActive) {
        finalPts = res.points * 2;
        doubleScoreActive = false;
        usedDouble = true;
        var dblLi = document.createElement('li');
        dblLi.textContent = '🍀 幸運貓爪 雙倍彩金 ×2';
        fanListEl.appendChild(dblLi);
      }
      var earnedCoins = 40 + Math.min(100, res.totalFan * 15);
      progress.coins += earnedCoins;
      saveProgress();

      triggerCallFx(
        'win',
        isZimo ? '自摸！' : '食糊！',
        '共 ' + res.totalFan + ' 番 · +' + finalPts.toLocaleString() + ' 分' + (usedDouble ? '（🍀×2）' : '')
      );
      stagePlayerScore += finalPts;
      powerMeter = Math.min(100, powerMeter + 30);
      roundBadge.textContent = isZimo ? '✨ 自摸食糊！' : '🔥 捉炮食糊！';
      roundTitle.textContent = '共 ' + res.totalFan + ' 番 · 賺得 🪙 +' + earnedCoins + ' 貓幣！';
      roundPtsEl.textContent = '+' + finalPts.toLocaleString() + ' 分' + (usedDouble ? ' (×2)' : '');
      roundPtsEl.style.color = '#15803d';

      if (stagePlayerScore >= cfg.target) {
        pendingStageClear = true;
        setSpeech(cfg.loseLine);
        roundSubEl.textContent = '🎉 累積 ' + stagePlayerScore.toLocaleString() + ' / ' + cfg.target.toLocaleString() + ' 分，達標過關！';
        roundNextBtn.textContent = '📸 領取對手貓咪寫真 →';
      } else {
        pendingStageClear = false;
        var remain = cfg.target - stagePlayerScore;
        setSpeech('喵嗚～呢鋪輸畀你，不過仲差 ' + remain.toLocaleString() + ' 分先過關㗎！');
        roundSubEl.textContent = '本關進度：' + stagePlayerScore.toLocaleString() + ' / ' + cfg.target.toLocaleString() + ' 分（尚差 ' + remain.toLocaleString() + ' 分）';
        roundNextBtn.textContent = '繼續下一局 →';
      }
    } else {
      sfxLose();
      triggerCallFx('win', isZimo ? '對手自摸！' : '對手食糊！', cfg.name + ' · ' + res.totalFan + ' 番');
      pendingStageClear = false;
      stageCatScore += res.points;
      var penalty = Math.min(stagePlayerScore, Math.round((res.points * 0.3) / 10) * 10);
      stagePlayerScore = Math.max(0, stagePlayerScore - penalty);
      powerMeter = Math.min(100, powerMeter + 40); // Losing charges POWER quickly for comeback!
      setSpeech(cfg.winLine);

      roundBadge.textContent = isZimo ? '😿 對手自摸' : '😿 畀貓咪食糊';
      roundTitle.textContent = cfg.name + ' 食出 ' + res.totalFan + ' 番！';
      roundPtsEl.textContent = penalty > 0 ? '-' + penalty.toLocaleString() + ' 分' : '0 分（安全保護）';
      roundPtsEl.style.color = '#b91c1c';
      roundSubEl.textContent = '本關進度：' + stagePlayerScore.toLocaleString() + ' / ' + cfg.target.toLocaleString() + ' 分（必殺氣已大幅提升！）';
      roundNextBtn.textContent = '唔服氣，再打下一局 →';
    }

    renderAll();
    // Let the dramatic full-screen 食糊!/自摸! explosion shine before opening breakdown modal!
    winModalTimer = setTimeout(function () {
      winModalTimer = null;
      openModal(roundModal);
    }, 1100);
  }

  function finishRoundDraw() {
    clearAiTimer();
    turn = 'ended';
    actionBarEl.hidden = true;
    pendingStageClear = false;
    var cfg = stageCfg();

    winHandPreview.innerHTML = '';
    fanListEl.innerHTML = '<li>流局和氣收場</li>';
    roundBadge.textContent = '🐾 牌山摸完 · 流局';
    roundTitle.textContent = '今局打和！';
    roundPtsEl.textContent = '分數保留';
    roundPtsEl.style.color = '#b45309';
    roundSubEl.textContent = '本關進度：' + stagePlayerScore.toLocaleString() + ' / ' + cfg.target.toLocaleString() + ' 分，即刻派新牌繼續決戰！';
    roundNextBtn.textContent = '開新一局 →';
    setSpeech('摸晒牌都冇人食糊，我哋再派過啦喵！');

    renderAll();
    openModal(roundModal);
  }

  function showStageClearUnlock() {
    var cfg = stageCfg();
    stageClearUnlocked = true;
    progress.cleared[cfg.stage] = true;
    progress.coins += 100; // Stage clear bonus coins!
    if (cfg.stage >= progress.maxUnlockedStage && cfg.stage < 10) {
      progress.maxUnlockedStage = cfg.stage + 1;
    }
    saveProgress();
    saveSession();
    updateAlbumBadge();
    updateShopBadges();
    sfxUnlock();

    unlockTitle.textContent = '擊敗「' + cfg.name + '」！（第 ' + cfg.stage + ' 關過關 · 🪙+100）';
    renderCatPhotoInto(unlockPhotoFrame, cfg, true);
    unlockCaption.textContent = cfg.caption;

    if (cfg.stage < 10) {
      var nextCfg = STAGES[cfg.stage];
      unlockNote.textContent = '寫真已存入「📸 貓咪寫真相簿」！下一關對手：' + nextCfg.name + '（目標 ' + nextCfg.target.toLocaleString() + ' 分）';
      unlockNextStageBtn.textContent = '挑戰第 ' + nextCfg.stage + ' 關 →';
    } else {
      unlockNote.textContent = '🏆 恭喜你制霸全部 10 關！全部 10 張貓咪學園寫真已收藏於相簿！';
      unlockNextStageBtn.textContent = '重溫第 1 關 →';
    }

    closeModal(roundModal, true);
    openModal(unlockModal);
  }

  /* ------------------------------------------------------------------------
     Render Table, Retro Scorebox, Dead Wall, Rivers & A–N Player Rack
     ------------------------------------------------------------------------ */
  function renderAll() {
    var cfg = stageCfg();
    var pct = Math.min(100, Math.round((stagePlayerScore / cfg.target) * 100));
    goalFillEl.style.width = pct + '%';
    goalValEl.textContent = stagePlayerScore.toLocaleString() + ' / ' + cfg.target.toLocaleString();

    // Retro Arcade Scorebox (目標 / 我方 / 必殺)
    sbTargetEl.textContent = String(cfg.target);
    sbPlayerEl.textContent = String(stagePlayerScore);
    if (sbCatEl) sbCatEl.textContent = String(stageCatScore);
    sbPowerEl.textContent = Math.round(powerMeter) + '%';
    powerBtn.disabled = !(powerMeter >= 100 && turn === 'player' && wall.length > 0);
    updateShopBadges();

    wallChipEl.textContent = '餘 ' + wall.length + ' 張';
    roundWindBadge.textContent = roundNumber % 2 === 1 ? '東' : '南';
    if (turn === 'player') turnChipEl.textContent = '輪到你出牌';
    else if (turn === 'call') turnChipEl.textContent = '可以叫牌！';
    else if (turn === 'ai') turnChipEl.textContent = cfg.name + ' 思考中…';
    else turnChipEl.textContent = '本局結算';

    // Opponent Standing Back Tiles (or revealed face-up during 🔍 Peek!)
    oppClosedEl.innerHTML = '';
    oppClosedEl.classList.toggle('is-peeking', peekActive);
    if (peekActive) {
      var sortedOpp = aiHand.slice();
      sortTiles(sortedOpp);
      for (var op = 0; op < sortedOpp.length; op++) {
        oppClosedEl.appendChild(createTileEl(sortedOpp[op], 'mj-tile--xs'));
      }
    } else {
      for (var oc = 0; oc < aiHand.length; oc++) {
        var back = document.createElement('div');
        back.className = 'opp-tile-back';
        oppClosedEl.appendChild(back);
      }
    }

    // Opponent Exposed Melds
    oppMeldsEl.innerHTML = '';
    aiMelds.forEach(function (m) {
      var grp = document.createElement('div');
      grp.className = 'meld-group';
      m.tiles.forEach(function (tid) { grp.appendChild(createTileEl(tid, 'mj-tile--xs')); });
      oppMeldsEl.appendChild(grp);
    });

    // Dead Wall (7 stacks with face-up Dora indicator in slot 4 — just like sample photo!)
    deadWallEl.innerHTML = '';
    for (var dw = 0; dw < 7; dw++) {
      var col = document.createElement('div');
      col.className = 'dw-col';
      if (dw === 4) {
        col.appendChild(createTileEl(doraIndicator, 'dw-dora'));
      } else {
        var b1 = document.createElement('div');
        b1.className = 'dw-back';
        var b2 = document.createElement('div');
        b2.className = 'dw-back';
        col.appendChild(b1);
        col.appendChild(b2);
      }
      deadWallEl.appendChild(col);
    }
    doraHintEl.textContent = '寶牌：' + tileName(doraTile) + ' (+1番)';

    // Opponent River
    oppRiverEl.innerHTML = '';
    for (var or = 0; or < aiRiver.length; or++) {
      var isLastAi = lastDiscardOwner === 'ai' && or === aiRiver.length - 1;
      oppRiverEl.appendChild(createTileEl(aiRiver[or], 'mj-tile--sm' + (isLastAi ? ' mj-tile--last' : '')));
    }

    // Player River
    playerRiverEl.innerHTML = '';
    for (var pr = 0; pr < playerRiver.length; pr++) {
      var isLastPl = lastDiscardOwner === 'player' && pr === playerRiver.length - 1;
      playerRiverEl.appendChild(createTileEl(playerRiver[pr], 'mj-tile--sm' + (isLastPl ? ' mj-tile--last' : '')));
    }

    // Player Melds
    playerMeldsEl.innerHTML = '';
    if (playerMelds.length > 0) {
      playerMeldsWrap.hidden = false;
      playerMelds.forEach(function (m) {
        var grp = document.createElement('div');
        grp.className = 'meld-group';
        m.tiles.forEach(function (tid) { grp.appendChild(createTileEl(tid, 'mj-tile--sm')); });
        playerMeldsEl.appendChild(grp);
      });
    } else {
      playerMeldsWrap.hidden = true;
    }

    // Tenpai Hint (when player has 13 tiles or checking discards on 14 tiles)
    currentTenpaiDiscardMap = {};
    var waits = [];
    if (turn === 'player' && playerHand.length === (4 - playerMelds.length) * 3 + 2) {
      for (var di = 0; di < playerHand.length; di++) {
        var sub = playerHand.slice();
        sub.splice(di, 1);
        var w = getWaitingTiles(sub, playerMelds, activePool);
        if (w.length > 0) currentTenpaiDiscardMap[di] = w;
      }
      if (selectedIdx >= 0 && currentTenpaiDiscardMap[selectedIdx]) {
        waits = currentTenpaiDiscardMap[selectedIdx];
      }
    } else if (playerHand.length === (4 - playerMelds.length) * 3 + 1) {
      waits = getWaitingTiles(playerHand, playerMelds, activePool);
    }

    if (waits.length > 0) {
      tenpaiBarEl.hidden = false;
      tenpaiTilesEl.innerHTML = '';
      waits.slice(0, 8).forEach(function (wt) {
        tenpaiTilesEl.appendChild(createTileEl(wt, 'mj-tile--xs'));
      });
    } else {
      tenpaiBarEl.hidden = true;
    }

    // Bottom Player Hand Rack with Retro A..N Labels!
    playerHandEl.innerHTML = '';
    for (var hi = 0; hi < playerHand.length; hi++) {
      var tileId = playerHand[hi];
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.dataset.idx = String(hi);
      btn.className = 'hand-slot' +
        (hi === drawnIndex ? ' is-drawn' : '') +
        (hi === selectedIdx ? ' is-selected' : '') +
        (currentTenpaiDiscardMap[hi] ? ' is-tenpai-discard' : '');
      btn.setAttribute('aria-label', tileName(tileId) + ' (' + (KEY_LABELS[hi] || '') + ')');

      var tileDiv = createTileEl(tileId, tileId === doraTile ? 'mj-tile--dora-glow' : '');
      var keySpan = document.createElement('span');
      keySpan.className = 'slot-key';
      keySpan.textContent = KEY_LABELS[hi] || '';

      btn.appendChild(tileDiv);
      btn.appendChild(keySpan);
      playerHandEl.appendChild(btn);
    }

    updateRackHintText();
    saveSession();
  }

  var currentTenpaiDiscardMap = {};

  function updateRackHintText() {
    if (turn === 'player' && selectedIdx >= 0 && playerHand[selectedIdx] !== undefined) {
      rackHintEl.textContent = '已揀「' + tileName(playerHand[selectedIdx]) + '」— 再撳一次即刻打出！（手指可繼續掃揀其他牌）';
    } else {
      rackHintEl.textContent = '👆 手指放上去／左右掃自動揀牌，再撳已亮牌打出（電腦可用 A–N 鍵）';
    }
  }

  // Update selection highlight & tenpai hint without tearing down DOM (prevents iOS zoom & keeps sliding smooth)
  function updateSelectionUI() {
    var slots = playerHandEl.children;
    for (var s = 0; s < slots.length; s++) {
      slots[s].classList.toggle('is-selected', s === selectedIdx);
    }
    var curWaits = [];
    if (selectedIdx >= 0 && currentTenpaiDiscardMap[selectedIdx]) {
      curWaits = currentTenpaiDiscardMap[selectedIdx];
    } else if (playerHand.length === (4 - playerMelds.length) * 3 + 1) {
      curWaits = getWaitingTiles(playerHand, playerMelds, activePool);
    }
    if (curWaits.length > 0) {
      tenpaiBarEl.hidden = false;
      tenpaiTilesEl.innerHTML = '';
      curWaits.slice(0, 8).forEach(function (wt) {
        tenpaiTilesEl.appendChild(createTileEl(wt, 'mj-tile--xs'));
      });
    } else {
      tenpaiBarEl.hidden = true;
    }
    updateRackHintText();
  }

  // Hit-test stationary .hand-slot cells so elevated .mj-tile transform never causes row jitter
  function getHandSlotIndexAtPoint(clientX, clientY) {
    var slots = playerHandEl.children;
    for (var i = 0; i < slots.length; i++) {
      var rect = slots[i].getBoundingClientRect();
      if (
        clientX >= rect.left - 3 &&
        clientX <= rect.right + 3 &&
        clientY >= rect.top - 4 &&
        clientY <= rect.bottom + 4
      ) {
        return i;
      }
    }
    return -1;
  }

  function selectHandTile(idx) {
    if (turn !== 'player' || idx < 0 || idx >= playerHand.length) return;
    ensureAudio();
    if (selectedIdx !== idx) {
      selectedIdx = idx;
      sfxSelect();
      updateSelectionUI();
    }
  }

  // One-time delegated instant touch-down & finger-slide selection (plus desktop mouse press-and-slide)
  (function bindPlayerHandTouch() {
    var touchActive = false;
    var touchStartIdx = -1;
    var touchStartedOnSelected = false;
    var touchSlid = false;
    var touchStartX = 0;
    var touchStartY = 0;
    var lastTouchAt = 0;

    function beginSelectGesture(clientX, clientY) {
      var idx = getHandSlotIndexAtPoint(clientX, clientY);
      if (idx < 0 || idx >= playerHand.length) return false;
      ensureAudio();
      touchActive = true;
      touchStartIdx = idx;
      touchStartedOnSelected = (selectedIdx === idx);
      touchSlid = false;
      touchStartX = clientX;
      touchStartY = clientY;
      if (selectedIdx !== idx) {
        selectedIdx = idx;
        sfxSelect();
        updateSelectionUI();
      }
      return true;
    }

    function moveSelectGesture(clientX, clientY) {
      if (!touchActive || turn !== 'player') return;
      var idx = getHandSlotIndexAtPoint(clientX, clientY);
      if (idx >= 0 && idx < playerHand.length && idx !== selectedIdx) {
        touchSlid = true;
        selectedIdx = idx;
        sfxSelect();
        updateSelectionUI();
      } else if (idx !== touchStartIdx && Math.hypot(clientX - touchStartX, clientY - touchStartY) > 22) {
        touchSlid = true;
      }
    }

    function endSelectGesture(clientX, clientY) {
      if (!touchActive) return;
      touchActive = false;
      if (turn !== 'player') return;
      var endIdx = getHandSlotIndexAtPoint(clientX, clientY);
      var dist = Math.hypot(clientX - touchStartX, clientY - touchStartY);
      if (!touchSlid && touchStartedOnSelected && endIdx === touchStartIdx && dist < 28 && selectedIdx === touchStartIdx) {
        playerDiscard(touchStartIdx);
      }
    }

    playerHandEl.addEventListener('touchstart', function (e) {
      if (turn !== 'player' || !e.touches || e.touches.length !== 1) return;
      var t = e.touches[0];
      lastTouchAt = Date.now();
      if (beginSelectGesture(t.clientX, t.clientY)) {
        if (e.cancelable) e.preventDefault(); // Instant response & blocks iOS magnifier/zoom
      }
    }, { passive: false });

    playerHandEl.addEventListener('touchmove', function (e) {
      if (!touchActive || turn !== 'player' || !e.touches || e.touches.length !== 1) return;
      if (e.cancelable) e.preventDefault(); // Smooth slide across tiles without page scroll
      var t = e.touches[0];
      moveSelectGesture(t.clientX, t.clientY);
    }, { passive: false });

    playerHandEl.addEventListener('touchend', function (e) {
      if (!touchActive) return;
      lastTouchAt = Date.now();
      if (e.cancelable) e.preventDefault();
      if (!e.changedTouches || !e.changedTouches.length) {
        touchActive = false;
        return;
      }
      var t = e.changedTouches[0];
      endSelectGesture(t.clientX, t.clientY);
    }, { passive: false });

    playerHandEl.addEventListener('touchcancel', function () {
      touchActive = false;
    });

    // Desktop mouse press-and-slide (strictly ignored after recent touch events)
    playerHandEl.addEventListener('mousedown', function (e) {
      if (Date.now() - lastTouchAt < 500) return;
      if (turn !== 'player' || e.button !== 0) return;
      beginSelectGesture(e.clientX, e.clientY);
    });

    window.addEventListener('mousemove', function (e) {
      if (!touchActive || Date.now() - lastTouchAt < 500) return;
      moveSelectGesture(e.clientX, e.clientY);
    });

    window.addEventListener('mouseup', function (e) {
      if (!touchActive || Date.now() - lastTouchAt < 500) return;
      endSelectGesture(e.clientX, e.clientY);
    });
  })();

  /* ------------------------------------------------------------------------
     Album & Stage Selector Modals
     ------------------------------------------------------------------------ */
  function updateAlbumBadge() {
    var unlockedCount = Object.keys(progress.cleared).filter(function (k) { return progress.cleared[k]; }).length;
    albumCountEl.textContent = unlockedCount + '/10';
  }

  function renderAlbumModal() {
    albumViewer.hidden = true;
    albumGrid.hidden = false;
    albumGrid.innerHTML = '';

    STAGES.forEach(function (st) {
      var unlocked = !!progress.cleared[st.stage];
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'album-item' + (unlocked ? '' : ' is-locked');
      btn.disabled = !unlocked;

      var thumb = document.createElement('div');
      thumb.className = 'album-thumb';
      if (unlocked) {
        renderCatPhotoInto(thumb, st, false);
      } else {
        thumb.innerHTML = '<span class="album-lock-ico">🔒</span>';
      }

      var title = document.createElement('span');
      title.className = 'album-title';
      title.textContent = '第' + st.stage + '關 · ' + st.name;

      var sub = document.createElement('span');
      sub.className = 'album-sub';
      sub.textContent = unlocked ? '✨ 已解鎖（撳睇大圖）' : '贏夠 ' + st.target.toLocaleString() + ' 分解鎖';

      btn.appendChild(thumb);
      btn.appendChild(title);
      btn.appendChild(sub);

      if (unlocked) {
        btn.addEventListener('click', function () {
          albumGrid.hidden = true;
          albumViewer.hidden = false;
          renderCatPhotoInto(viewerPhotoFrame, st, true);
          viewerCaption.textContent = st.caption;
          var card = albumModal.querySelector('.modal-card');
          if (card) card.scrollTop = 0;
        });
      }
      albumGrid.appendChild(btn);
    });
  }

  function renderStagesModal() {
    stageListEl.innerHTML = '';
    STAGES.forEach(function (st) {
      var isUnlocked = st.stage <= progress.maxUnlockedStage || !!progress.cleared[st.stage];
      var isCleared = !!progress.cleared[st.stage];
      var isCurrent = st.stage === currentStage;

      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'stage-btn' +
        (isCurrent ? ' is-current' : '') +
        (isCleared ? ' is-cleared' : '') +
        (!isUnlocked ? ' is-locked' : '');
      btn.disabled = !isUnlocked;

      var left = document.createElement('div');
      left.className = 'stage-meta';
      left.innerHTML = '<span>第 ' + st.stage + ' 關 · ' + st.name + ' <small>(' + st.deckLabel + ')</small></span>' +
        '<span class="stage-goal-tag">🎯 過關目標：' + st.target.toLocaleString() + ' 分</span>';

      var right = document.createElement('span');
      right.textContent = isCleared ? '📸 已過關' : (isCurrent ? '▶ 對戰中' : (isUnlocked ? '挑戰 →' : '🔒 未解鎖'));

      btn.appendChild(left);
      btn.appendChild(right);

      if (isUnlocked) {
        btn.addEventListener('click', function () {
          if (st.stage === currentStage && turn !== 'ended') {
            closeModal(stagesModal);
            return;
          }
          startStage(st.stage);
        });
      }
      stageListEl.appendChild(btn);
    });
  }

  function hasOpenModal() {
    return [roundModal, unlockModal, albumModal, stagesModal, helpModal].some(function (m) {
      return m && m.classList.contains('is-open');
    });
  }

  function ensureEndedRecoveryButton() {
    if (turn !== 'ended' || winModalTimer || hasOpenModal()) return;
    if (stageClearUnlocked) {
      var next = currentStage < 10 ? currentStage + 1 : 1;
      turnChipEl.textContent = '過關！撳下面去下一關';
      renderActionBar([{
        label: currentStage < 10 ? ('🚀 挑戰第 ' + next + ' 關 →') : '🏆 重溫第 1 關 →',
        cls: 'call-btn--win',
        fn: function () { startStage(next); }
      }]);
    } else if (pendingStageClear) {
      turnChipEl.textContent = '過關！領取貓咪寫真';
      renderActionBar([{
        label: '📸 領取寫真・挑戰下一關 →',
        cls: 'call-btn--win',
        fn: function () { showStageClearUnlock(); }
      }]);
    } else {
      renderActionBar([{
        label: '▶ 開始新一局 →',
        cls: 'call-btn--pong',
        fn: function () {
          roundNumber++;
          dealNewRound();
        }
      }]);
    }
  }

  function openModal(el) {
    el.classList.add('is-open');
    el.setAttribute('aria-hidden', 'false');
  }

  function closeModal(el, skipRecovery) {
    el.classList.remove('is-open');
    el.setAttribute('aria-hidden', 'true');
    if (skipRecovery) return;
    if (el === albumModal && returnToUnlockAfterAlbum && turn === 'ended') {
      returnToUnlockAfterAlbum = false;
      openModal(unlockModal);
      return;
    }
    ensureEndedRecoveryButton();
  }

  function closeAllModals() {
    [roundModal, unlockModal, albumModal, stagesModal, helpModal].forEach(function (m) {
      closeModal(m, true);
    });
  }

  /* ------------------------------------------------------------------------
     Event Listeners & Retro A–N Keyboard Support
     ------------------------------------------------------------------------ */
  roundNextBtn.addEventListener('click', function () {
    if (pendingStageClear) {
      showStageClearUnlock();
    } else {
      closeModal(roundModal, true);
      roundNumber++;
      dealNewRound();
    }
  });

  unlockNextStageBtn.addEventListener('click', function () {
    var next = currentStage < 10 ? currentStage + 1 : 1;
    startStage(next);
  });

  unlockAlbumBtn.addEventListener('click', function () {
    returnToUnlockAfterAlbum = true;
    closeModal(unlockModal, true);
    renderAlbumModal();
    openModal(albumModal);
  });

  /* ------------------------------------------------------------------------
     Cat Mahjong Arcade Shop & Tactical In-Match Items
     ------------------------------------------------------------------------ */
  function updateShopBadges() {
    if (coinCountEl) coinCountEl.textContent = String(progress.coins);
    if (shopCoinsEl) shopCoinsEl.textContent = String(progress.coins);
    if (cntPeekEl) cntPeekEl.textContent = String(progress.items.peek || 0);
    if (cntChargeEl) cntChargeEl.textContent = String(progress.items.charge || 0);
    if (cntDoubleEl) cntDoubleEl.textContent = String(progress.items.double || 0);
    if (usePeekBtn) {
      usePeekBtn.classList.toggle('is-empty', !(progress.items.peek > 0));
      usePeekBtn.classList.toggle('is-active-buff', peekActive);
    }
    if (useChargeBtn) {
      useChargeBtn.classList.toggle('is-empty', !(progress.items.charge > 0));
    }
    if (useDoubleBtn) {
      useDoubleBtn.classList.toggle('is-empty', !(progress.items.double > 0));
      useDoubleBtn.classList.toggle('is-active-buff', doubleScoreActive);
    }
    if (doubleBuffPill) {
      doubleBuffPill.hidden = !doubleScoreActive;
    }
  }

  function renderShopModal() {
    updateShopBadges();
    if (shopItemsGrid) {
      shopItemsGrid.innerHTML = '';
      SHOP_ITEMS.forEach(function (it) {
        var owned = progress.items[it.id] || 0;
        var card = document.createElement('div');
        card.className = 'shop-card';
        card.innerHTML =
          '<span class="shop-ico">' + it.ico + '</span>' +
          '<span class="shop-name">' + it.name + '</span>' +
          '<span class="shop-desc">' + it.desc + '</span>' +
          '<span class="shop-owned">持有：' + owned + ' 個</span>';
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'shop-buy-btn';
        btn.textContent = '🪙 ' + it.price + ' 購買';
        btn.disabled = progress.coins < it.price;
        btn.addEventListener('click', function () {
          if (progress.coins < it.price) return;
          ensureAudio(true);
          progress.coins -= it.price;
          progress.items[it.id] = (progress.items[it.id] || 0) + 1;
          saveProgress();
          sfxSelect();
          playTone(880, 0.12, 'triangle', 0.08, 0);
          playTone(1175, 0.16, 'triangle', 0.08, 0.08);
          renderShopModal();
          setSpeech('喵～多謝惠顧！你買咗「' + it.name + '」，隨時可以喺計分板下方用！');
        });
        card.appendChild(btn);
        shopItemsGrid.appendChild(card);
      });
    }

    if (shopThemesGrid) {
      shopThemesGrid.innerHTML = '';
      SHOP_THEMES.forEach(function (th) {
        var unlocked = !!progress.themes[th.id];
        var equipped = progress.activeTheme === th.id;
        var card = document.createElement('div');
        card.className = 'shop-card' + (equipped ? ' is-equipped' : '');
        card.innerHTML =
          '<span class="shop-ico">' + th.ico + '</span>' +
          '<span class="shop-name">' + th.name + '</span>' +
          '<span class="shop-desc">' + th.desc + '</span>' +
          '<span class="shop-owned">' + (equipped ? '✓ 使用中' : unlocked ? '已解鎖' : '未解鎖') + '</span>';
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'shop-buy-btn' + (unlocked ? ' shop-buy-btn--use' : '');
        if (equipped) {
          btn.textContent = '使用中';
          btn.disabled = true;
        } else if (unlocked) {
          btn.textContent = '套用桌布';
        } else {
          btn.textContent = '🪙 ' + th.price + ' 解鎖';
          btn.disabled = progress.coins < th.price;
        }
        btn.addEventListener('click', function () {
          ensureAudio(true);
          if (!unlocked) {
            if (progress.coins < th.price) return;
            progress.coins -= th.price;
            progress.themes[th.id] = true;
          }
          progress.activeTheme = th.id;
          saveProgress();
          applyActiveTheme();
          sfxPower();
          renderShopModal();
          setSpeech('換咗「' + th.name + '」好靚呀！即刻開打啦喵～ ✨');
        });
        card.appendChild(btn);
        shopThemesGrid.appendChild(card);
      });
    }
  }

  function usePeekItem() {
    ensureAudio(true);
    if (!(progress.items.peek > 0)) {
      renderShopModal();
      openModal(shopModal);
      return;
    }
    if (peekActive) return;
    progress.items.peek -= 1;
    saveProgress();
    peekActive = true;
    clearTimeout(peekTimer);
    sfxPower();
    triggerCallFx('power', '🔍 透視貓眼！', '偷睇對手全副手牌 6 秒！');
    setSpeech('喂呀！！點解你睇穿我副牌㗎？！唔准偷睇呀 😳');
    renderAll();
    peekTimer = setTimeout(function () {
      peekActive = false;
      peekTimer = null;
      renderAll();
    }, 6000);
  }

  function useChargeItem() {
    ensureAudio(true);
    if (!(progress.items.charge > 0)) {
      renderShopModal();
      openModal(shopModal);
      return;
    }
    if (powerMeter >= 100) {
      setSpeech('必殺氣已經 100% 滿咗喇，直接按「⚡ 必殺換靚牌」就得！');
      return;
    }
    progress.items.charge -= 1;
    powerMeter = 100;
    saveProgress();
    sfxPower();
    triggerCallFx('power', '⚡ 滿氣罐罐！', '必殺氣條即刻 100% 充滿！');
    setSpeech('喵嗚！食完能量罐罐，佢個必殺氣槽爆滿喇！⚡');
    renderAll();
  }

  function useDoubleItem() {
    ensureAudio(true);
    if (!(progress.items.double > 0)) {
      renderShopModal();
      openModal(shopModal);
      return;
    }
    if (doubleScoreActive) {
      setSpeech('🍀 幸運貓爪已經生效緊，下鋪食糊自動分數 ×2 倍！');
      return;
    }
    progress.items.double -= 1;
    doubleScoreActive = true;
    saveProgress();
    sfxPower();
    triggerCallFx('power', '🍀 幸運貓爪！', '下一鋪食糊分數 ×2 倍！');
    setSpeech('嘩！啟動咗雙倍彩金，我呢鋪要小心唔好出銃呀 💦');
    renderAll();
  }

  document.getElementById('openShopBtn').addEventListener('click', function () {
    ensureAudio(true);
    renderShopModal();
    openModal(shopModal);
  });
  document.getElementById('closeShopBtn').addEventListener('click', function () { closeModal(shopModal); });

  if (usePeekBtn) usePeekBtn.addEventListener('click', usePeekItem);
  if (useChargeBtn) useChargeBtn.addEventListener('click', useChargeItem);
  if (useDoubleBtn) useDoubleBtn.addEventListener('click', useDoubleItem);

  document.getElementById('openAlbumBtn').addEventListener('click', function () {
    renderAlbumModal();
    openModal(albumModal);
  });
  document.getElementById('closeAlbumBtn').addEventListener('click', function () { closeModal(albumModal); });
  document.getElementById('closeViewerBtn').addEventListener('click', function () {
    albumViewer.hidden = true;
    albumGrid.hidden = false;
  });

  document.getElementById('openStagesBtn').addEventListener('click', function () {
    renderStagesModal();
    openModal(stagesModal);
  });
  document.getElementById('closeStagesBtn').addEventListener('click', function () { closeModal(stagesModal); });

  document.getElementById('helpBtn').addEventListener('click', function () { openModal(helpModal); });
  document.getElementById('closeHelpBtn').addEventListener('click', function () { closeModal(helpModal); });

  [albumModal, stagesModal, helpModal, shopModal].forEach(function (m) {
    if (!m) return;
    m.addEventListener('click', function (e) {
      if (e.target === m) closeModal(m);
    });
  });

  powerBtn.addEventListener('click', usePowerSkill);

  if (bgmBtn) {
    bgmBtn.addEventListener('click', function () {
      bgmEnabled = !bgmEnabled;
      bgmBtn.classList.toggle('is-muted', !bgmEnabled);
      bgmBtn.textContent = bgmEnabled ? '🎵' : '🔕';
      if (bgmEnabled) {
        ensureAudio(true);
        startBgmLoop();
      } else {
        stopBgmLoop();
      }
    });
  }

  soundBtn.addEventListener('click', function () {
    soundEnabled = !soundEnabled;
    soundBtn.classList.toggle('is-muted', !soundEnabled);
    soundBtn.textContent = soundEnabled ? '🔊' : '🔇';
    if (soundEnabled) sfxTileClack();
  });

  // Unlock BGM cleanly on first user interaction anywhere in the cabinet
  function unlockFirstAudio() {
    ensureAudio(true);
    window.removeEventListener('pointerdown', unlockFirstAudio);
    window.removeEventListener('touchstart', unlockFirstAudio);
  }
  window.addEventListener('pointerdown', unlockFirstAudio, { passive: true });
  window.addEventListener('touchstart', unlockFirstAudio, { passive: true });

  // Retro Arcade Keyboard A–N support on desktop!
  window.addEventListener('keydown', function (e) {
    if (turn !== 'player') return;
    var key = (e.key || '').toUpperCase();
    var idx = KEY_LABELS.indexOf(key);
    if (idx >= 0 && idx < playerHand.length) {
      if (selectedIdx === idx) playerDiscard(idx);
      else {
        selectHandTile(idx);
      }
    }
  });

  // Global iOS Safari double-tap & pinch zoom guards
  var lastDocTouchEnd = 0;
  document.addEventListener('touchend', function (e) {
    var now = Date.now();
    if (now - lastDocTouchEnd <= 350 && e.cancelable && !(e.target && e.target.closest && e.target.closest('button, a, input'))) {
      e.preventDefault();
    }
    lastDocTouchEnd = now;
  }, { passive: false });
  document.addEventListener('gesturestart', function (e) { e.preventDefault(); });
  document.addEventListener('gesturechange', function (e) { e.preventDefault(); });

  // Expose minimal pure-engine hooks for automated unit testing if needed
  if (typeof window !== 'undefined') {
    window.__CatMahjongTest = {
      canWinHand: canWinHand,
      evaluateWin: evaluateWin,
      getWaitingTiles: getWaitingTiles,
      STAGES: STAGES
    };
  }

  loadProgress();
  applyActiveTheme();
  updateAlbumBadge();
  updateShopBadges();
  if (!restoreSession()) {
    startStage(progress.maxUnlockedStage);
  }
})();
