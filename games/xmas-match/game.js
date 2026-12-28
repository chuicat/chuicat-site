/* ==========================================================================
   🎄 聖誕同奶黃包消磨時間 — 50 關冷衫針織消消樂引擎
   Pure Vanilla JS · Zero Dependencies
   ========================================================================== */

(function () {
  'use strict';

  /* ------------------------------------------------------------------------
     Photorealistic Knitted Wool Patch Sprites (6 Motifs + Rainbow Star)
     ------------------------------------------------------------------------ */
  var TILE_NAMES = ['奶黃包', '魚罐罐', '聖誕樹', '冷手套', '金鈴鐺', '冷雪花'];

  var TILE_IMGS = [
    'assets/tile-cat.webp',
    'assets/tile-can.webp',
    'assets/tile-tree.webp',
    'assets/tile-mitten.webp',
    'assets/tile-bell.webp',
    'assets/tile-snow.webp',
  ];

  var RAINBOW_IMG = 'assets/tile-rainbow.webp';

  // Preload all knitted patch sprites for instant crisp display
  TILE_IMGS.concat([RAINBOW_IMG]).forEach(function (src) {
    var img = new Image();
    img.src = src;
  });

  function tileImgHtml(src, alt) {
    return '<img class="tile-img" src="' + src + '" alt="' + (alt || '') + '" draggable="false">';
  }

  var SPARK_COLORS = ['#f6c436', '#b82924', '#fffdf7', '#1e5e36', '#567a9e', '#d96b2b'];

  /* ------------------------------------------------------------------------
     50 Progressive Level Definitions
     ------------------------------------------------------------------------ */
  function getLevelConfig(levelNum) {
    var lvl = Math.max(1, Math.min(50, levelNum));
    var size = lvl <= 30 ? 7 : 8;
    var types = lvl <= 8 ? 5 : 6;
    var moves = Math.max(16, 26 - Math.floor((lvl - 1) / 8) + (size === 8 ? 3 : 0));
    var targetScore = 900 + (lvl - 1) * 260;

    // Collect goal (milk custard cat / fish cans / christmas motifs)
    var collectType = (lvl - 1) % types;
    var collectCount = lvl >= 3 ? Math.min(28, 8 + Math.floor(lvl * 0.42)) : 0;

    // Frosted sweater tiles from level 12 onwards
    var frostCells = [];
    if (lvl >= 12) {
      var frostCount = Math.min(18, 4 + Math.floor((lvl - 12) * 0.42));
      // Symmetric deterministic pattern around center
      var mid = Math.floor(size / 2);
      var candidates = [];
      for (var r = 1; r < size - 1; r++) {
        for (var c = 1; c < size - 1; c++) {
          var dist = Math.abs(r - mid) + Math.abs(c - mid);
          candidates.push({ r: r, c: c, sort: dist * 10 + ((r * 7 + c * 13 + lvl * 5) % 9) });
        }
      }
      candidates.sort(function (a, b) { return a.sort - b.sort; });
      frostCells = candidates.slice(0, frostCount).map(function (pt) { return pt.r + ',' + pt.c; });
    }

    var chapterTitle =
      lvl <= 10 ? '暖笠笠冷衫入門' :
      lvl <= 20 ? '罐罐大作戰' :
      lvl <= 30 ? '雪花針織挑戰' :
      lvl <= 40 ? '平安夜大冒險' :
      '奶黃包聖誕大師';

    return {
      level: lvl,
      size: size,
      types: types,
      moves: moves,
      targetScore: targetScore,
      collectType: collectCount > 0 ? collectType : -1,
      collectCount: collectCount,
      frostCells: frostCells,
      chapterTitle: chapterTitle,
    };
  }

  /* ------------------------------------------------------------------------
     Web Audio Cozy Marimba / Chime Synthesizer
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

  function playTone(freq, duration, type, volume, delay) {
    var ctx = ensureAudio();
    if (!ctx) return;
    var now = ctx.currentTime + (delay || 0);
    var osc = ctx.createOscillator();
    var gain = ctx.createGain();
    osc.type = type || 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume || 0.12, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function sfxSwap() {
    playTone(420, 0.08, 'sine', 0.08, 0);
    playTone(520, 0.08, 'sine', 0.07, 0.04);
  }

  function sfxInvalid() {
    playTone(210, 0.12, 'triangle', 0.1, 0);
    playTone(170, 0.14, 'triangle', 0.08, 0.08);
  }

  function sfxMatch(combo) {
    var scale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66];
    var base = scale[Math.min(combo - 1, scale.length - 1)];
    playTone(base, 0.18, 'triangle', 0.14, 0);
    playTone(base * 1.25, 0.2, 'sine', 0.11, 0.05);
  }

  function sfxSpecial() {
    playTone(523.25, 0.15, 'triangle', 0.14, 0);
    playTone(659.25, 0.16, 'triangle', 0.14, 0.06);
    playTone(783.99, 0.18, 'triangle', 0.14, 0.12);
    playTone(1046.5, 0.28, 'sine', 0.15, 0.18);
  }

  function sfxWin() {
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach(function (f, i) {
      playTone(f, 0.28, 'triangle', 0.14, i * 0.085);
    });
  }

  function sfxLose() {
    [392, 349.23, 311.13, 261.63].forEach(function (f, i) {
      playTone(f, 0.25, 'triangle', 0.11, i * 0.11);
    });
  }

  /* ------------------------------------------------------------------------
     State & DOM
     ------------------------------------------------------------------------ */
  var boardEl = document.getElementById('board');
  var fxLayer = document.getElementById('fxLayer');
  var levelBadge = document.getElementById('levelBadge');
  var mascotSpeech = document.getElementById('mascotSpeech');
  var movesVal = document.getElementById('movesVal');
  var scoreVal = document.getElementById('scoreVal');
  var goalTitle = document.getElementById('goalTitle');
  var goalRow = document.getElementById('goalRow');
  var progressFill = document.getElementById('progressFill');
  var resultModal = document.getElementById('resultModal');
  var resultTitle = document.getElementById('resultTitle');
  var resultBody = document.getElementById('resultBody');
  var resultRetryBtn = document.getElementById('resultRetryBtn');
  var resultNextBtn = document.getElementById('resultNextBtn');
  var levelsModal = document.getElementById('levelsModal');
  var levelGrid = document.getElementById('levelGrid');

  var currentConfig = null;
  var grid = []; // grid[r][c] = { id, type, special, el }
  var frost = []; // frost[r][c] = boolean
  var bgCells = []; // bgCells[r][c] = element
  var nextTileId = 1;

  var score = 0;
  var movesLeft = 0;
  var collected = 0;
  var frostLeft = 0;
  var clearedLevels = {};
  var isBusy = false;
  var selected = null;
  var dragStart = null;
  var hintTimer = null;
  var ended = false;

  /* ------------------------------------------------------------------------
     Helpers
     ------------------------------------------------------------------------ */
  function wait(ms) {
    return new Promise(function (resolve) {
      setTimeout(resolve, ms);
    });
  }

  function setSpeech(msg) {
    mascotSpeech.textContent = msg;
  }

  function cellPct(index) {
    return (index * 100) / currentConfig.size;
  }

  function positionTileEl(tile, r, c, extraOffsetY) {
    var sz = 100 / currentConfig.size;
    tile.el.style.width = sz + '%';
    tile.el.style.height = sz + '%';
    var yPct = (r + (extraOffsetY || 0)) * 100;
    tile.el.style.transform = 'translate3d(' + (c * 100) + '%, ' + yPct + '%, 0)';
  }

  function createTile(type, special) {
    var el = document.createElement('div');
    el.className = 'tile';
    el.dataset.type = String(type);
    if (special) el.dataset.special = special;

    var patch = document.createElement('div');
    patch.className = 'tile-patch';
    el.appendChild(patch);

    var tile = {
      id: nextTileId++,
      type: type,
      special: special || null,
      el: el,
      patch: patch,
    };
    el._tile = tile;
    configureTile(tile, type, special);
    return tile;
  }

  function configureTile(tile, type, special) {
    tile.type = type;
    tile.special = special || null;
    tile.el.className = 'tile';
    tile.el.style.opacity = '';
    tile.el.style.filter = '';
    tile.el.dataset.type = String(type);
    if (tile.special) {
      tile.el.dataset.special = tile.special;
    } else {
      delete tile.el.dataset.special;
    }

    var patch = tile.patch || tile.el.querySelector('.tile-patch');
    var src = tile.special === 'rainbow' ? RAINBOW_IMG : TILE_IMGS[type];
    patch.innerHTML = tileImgHtml(src, tile.special === 'rainbow' ? '七彩冷球' : TILE_NAMES[type]);

    if (tile.special === 'row' || tile.special === 'col') {
      var mark = document.createElement('div');
      mark.className = 'special-mark';
      mark.innerHTML =
        tile.special === 'row'
          ? '<span class="special-arrow special-arrow--left">◀</span><span class="special-arrow special-arrow--right">▶</span>'
          : '<span class="special-arrow special-arrow--top">▲</span><span class="special-arrow special-arrow--bottom">▼</span>';
      patch.appendChild(mark);
    } else if (tile.special === 'bomb') {
      var ring = document.createElement('span');
      ring.className = 'special-bomb-ring';
      patch.appendChild(ring);
    }
  }

  function spawnFloatText(r, c, text, big) {
    var el = document.createElement('div');
    el.className = 'float-text' + (big ? ' float-text--big' : '');
    el.textContent = text;
    el.style.left = cellPct(c + 0.5) + '%';
    el.style.top = cellPct(r + 0.5) + '%';
    fxLayer.appendChild(el);
    setTimeout(function () { el.remove(); }, 900);
  }

  function spawnSparks(r, c, count) {
    var cx = cellPct(c + 0.5);
    var cy = cellPct(r + 0.5);
    for (var i = 0; i < (count || 6); i++) {
      var sp = document.createElement('div');
      sp.className = 'spark';
      sp.style.left = cx + '%';
      sp.style.top = cy + '%';
      sp.style.backgroundColor = SPARK_COLORS[Math.floor(Math.random() * SPARK_COLORS.length)];
      var ang = Math.random() * Math.PI * 2;
      var dist = 18 + Math.random() * 34;
      sp.style.setProperty('--dx', Math.cos(ang) * dist + 'px');
      sp.style.setProperty('--dy', Math.sin(ang) * dist + 'px');
      fxLayer.appendChild(sp);
      (function (node) {
        setTimeout(function () { node.remove(); }, 580);
      })(sp);
    }
  }

  function clearHint() {
    clearTimeout(hintTimer);
    boardEl.querySelectorAll('.tile.is-hint').forEach(function (el) {
      el.classList.remove('is-hint');
    });
  }

  function scheduleHint() {
    clearHint();
    if (ended || isBusy) return;
    hintTimer = setTimeout(function () {
      var move = findAnyValidMove();
      if (!move) return;
      var t1 = grid[move.r1][move.c1];
      var t2 = grid[move.r2][move.c2];
      if (t1) t1.el.classList.add('is-hint');
      if (t2) t2.el.classList.add('is-hint');
    }, 5500);
  }

  /* ------------------------------------------------------------------------
     HUD & Goal Tracking
     ------------------------------------------------------------------------ */
  function isGoalMet() {
    var scoreOk = score >= currentConfig.targetScore;
    var collectOk = currentConfig.collectType === -1 || collected >= currentConfig.collectCount;
    var frostOk = frostLeft <= 0;
    return scoreOk && collectOk && frostOk;
  }

  function updateHUD() {
    levelBadge.textContent = '第 ' + currentConfig.level + ' / 50 關';
    movesVal.textContent = String(movesLeft);
    movesVal.classList.toggle('is-low', movesLeft <= 5 && !ended);
    scoreVal.textContent = String(score);
    goalTitle.textContent = currentConfig.chapterTitle;

    goalRow.innerHTML = '';

    // Score chip
    var scoreChip = document.createElement('span');
    scoreChip.className = 'goal-chip' + (score >= currentConfig.targetScore ? ' is-done' : '');
    scoreChip.textContent = '★ ' + Math.min(score, currentConfig.targetScore) + '/' + currentConfig.targetScore;
    goalRow.appendChild(scoreChip);

    // Collect chip
    if (currentConfig.collectType !== -1) {
      var cChip = document.createElement('span');
      cChip.className = 'goal-chip' + (collected >= currentConfig.collectCount ? ' is-done' : '');
      cChip.innerHTML = '<img src="' + TILE_IMGS[currentConfig.collectType] + '" alt="' + TILE_NAMES[currentConfig.collectType] + '"><span>' + Math.min(collected, currentConfig.collectCount) + '/' + currentConfig.collectCount + '</span>';
      goalRow.appendChild(cChip);
    }

    // Frost chip
    if (currentConfig.frostCells.length > 0) {
      var fChip = document.createElement('span');
      fChip.className = 'goal-chip' + (frostLeft <= 0 ? ' is-done' : '');
      var clearedFrost = currentConfig.frostCells.length - frostLeft;
      fChip.textContent = '❄ ' + clearedFrost + '/' + currentConfig.frostCells.length;
      goalRow.appendChild(fChip);
    }

    // Overall progress bar
    var parts = [Math.min(1, score / currentConfig.targetScore)];
    if (currentConfig.collectType !== -1) {
      parts.push(Math.min(1, collected / currentConfig.collectCount));
    }
    if (currentConfig.frostCells.length > 0) {
      parts.push(Math.min(1, (currentConfig.frostCells.length - frostLeft) / currentConfig.frostCells.length));
    }
    var avg = parts.reduce(function (a, b) { return a + b; }, 0) / parts.length;
    progressFill.style.width = Math.round(avg * 100) + '%';
  }

  /* ------------------------------------------------------------------------
     Match Detection & Valid Move Finder
     ------------------------------------------------------------------------ */
  function findMatchRuns() {
    var N = currentConfig.size;
    var runs = [];

    // Horizontal runs
    for (var r = 0; r < N; r++) {
      var c = 0;
      while (c < N) {
        var t = grid[r][c];
        if (!t || t.special === 'rainbow') { c++; continue; }
        var end = c + 1;
        while (end < N && grid[r][end] && grid[r][end].special !== 'rainbow' && grid[r][end].type === t.type) {
          end++;
        }
        if (end - c >= 3) {
          var cells = [];
          for (var k = c; k < end; k++) cells.push({ r: r, c: k });
          runs.push({ dir: 'h', type: t.type, cells: cells });
        }
        c = end;
      }
    }

    // Vertical runs
    for (var col = 0; col < N; col++) {
      var row = 0;
      while (row < N) {
        var tile = grid[row][col];
        if (!tile || tile.special === 'rainbow') { row++; continue; }
        var endR = row + 1;
        while (endR < N && grid[endR][col] && grid[endR][col].special !== 'rainbow' && grid[endR][col].type === tile.type) {
          endR++;
        }
        if (endR - row >= 3) {
          var vCells = [];
          for (var j = row; j < endR; j++) vCells.push({ r: j, c: col });
          runs.push({ dir: 'v', type: tile.type, cells: vCells });
        }
        row = endR;
      }
    }

    return runs;
  }

  function findAnyValidMove() {
    var N = currentConfig.size;
    var dirs = [[0, 1], [1, 0]];
    for (var r = 0; r < N; r++) {
      for (var c = 0; c < N; c++) {
        var a = grid[r][c];
        if (!a) continue;
        for (var d = 0; d < dirs.length; d++) {
          var r2 = r + dirs[d][0];
          var c2 = c + dirs[d][1];
          if (r2 >= N || c2 >= N) continue;
          var b = grid[r2][c2];
          if (!b) continue;
          if (a.special === 'rainbow' || b.special === 'rainbow') {
            return { r1: r, c1: c, r2: r2, c2: c2 };
          }
          grid[r][c] = b;
          grid[r2][c2] = a;
          var hasMatch = findMatchRuns().length > 0;
          grid[r][c] = a;
          grid[r2][c2] = b;
          if (hasMatch) return { r1: r, c1: c, r2: r2, c2: c2 };
        }
      }
    }
    return null;
  }

  /* ------------------------------------------------------------------------
     Level Setup & Shuffle
     ------------------------------------------------------------------------ */
  function startLevel(levelNum) {
    currentConfig = getLevelConfig(levelNum);
    score = 0;
    movesLeft = currentConfig.moves;
    collected = 0;
    ended = false;
    isBusy = false;
    selected = null;
    clearHint();
    closeModals();

    var N = currentConfig.size;
    boardEl.innerHTML = '';
    fxLayer.innerHTML = '';

    grid = [];
    frost = [];
    bgCells = [];
    frostLeft = 0;

    var frostSet = {};
    currentConfig.frostCells.forEach(function (k) { frostSet[k] = true; });

    var szPct = 100 / N;
    for (var r = 0; r < N; r++) {
      grid[r] = [];
      frost[r] = [];
      bgCells[r] = [];
      for (var c = 0; c < N; c++) {
        var hasF = !!frostSet[r + ',' + c];
        frost[r][c] = hasF;
        if (hasF) frostLeft++;

        var bg = document.createElement('div');
        bg.className = 'cell-bg' + (hasF ? ' has-frost' : '');
        bg.style.width = szPct + '%';
        bg.style.height = szPct + '%';
        bg.style.left = (c * szPct) + '%';
        bg.style.top = (r * szPct) + '%';
        bg.innerHTML = '<div class="cell-bg-inner"></div>';
        boardEl.appendChild(bg);
        bgCells[r][c] = bg;

        // Choose type avoiding initial 3-in-a-row
        var type;
        var tries = 0;
        do {
          type = Math.floor(Math.random() * currentConfig.types);
          tries++;
        } while (
          tries < 20 &&
          ((c >= 2 && grid[r][c - 1].type === type && grid[r][c - 2].type === type) ||
            (r >= 2 && grid[r - 1][c].type === type && grid[r - 2][c].type === type))
        );

        var tile = createTile(type, null);
        grid[r][c] = tile;
        positionTileEl(tile, r, c, 0);
        boardEl.appendChild(tile.el);
      }
    }

    if (!findAnyValidMove()) {
      shuffleBoard(true);
    }

    var introMsg =
      currentConfig.frostCells.length > 0
        ? '第 ' + currentConfig.level + ' 關：消除冰格上嘅毛線解凍 ❄'
        : currentConfig.collectType !== -1
        ? '第 ' + currentConfig.level + ' 關：收集 ' + currentConfig.collectCount + ' 個' + TILE_NAMES[currentConfig.collectType] + '！'
        : '滑動相鄰毛線格，連成 3 格以上就消除 🧶';
    setSpeech(introMsg);
    updateHUD();
    scheduleHint();
  }

  function shuffleBoard(silent) {
    var N = currentConfig.size;
    var types = [];
    for (var r = 0; r < N; r++) {
      for (var c = 0; c < N; c++) {
        if (grid[r][c] && !grid[r][c].special) {
          types.push(grid[r][c].type);
        }
      }
    }
    var attempts = 0;
    do {
      for (var i = types.length - 1; i > 0; i--) {
        var j = Math.floor(Math.random() * (i + 1));
        var tmp = types[i];
        types[i] = types[j];
        types[j] = tmp;
      }
      var idx = 0;
      for (var rr = 0; rr < N; rr++) {
        for (var cc = 0; cc < N; cc++) {
          var t = grid[rr][cc];
          if (t && !t.special) {
            configureTile(t, types[idx++], null);
          }
        }
      }
      attempts++;
    } while ((findMatchRuns().length > 0 || !findAnyValidMove()) && attempts < 25);

    if (!silent) {
      setSpeech('無路可走，奶黃包幫你重新洗牌 🧶');
      spawnFloatText(Math.floor(N / 2), Math.floor(N / 2), '重新洗牌 🧶', true);
    }
  }

  /* ------------------------------------------------------------------------
     Swap & Cascade Resolution
     ------------------------------------------------------------------------ */
  function setSelected(pos) {
    boardEl.querySelectorAll('.tile.is-selected').forEach(function (el) {
      el.classList.remove('is-selected');
    });
    selected = pos;
    if (pos && grid[pos.r] && grid[pos.r][pos.c]) {
      grid[pos.r][pos.c].el.classList.add('is-selected');
    }
  }

  async function trySwap(r1, c1, r2, c2) {
    if (isBusy || ended) return;
    var N = currentConfig.size;
    if (r2 < 0 || r2 >= N || c2 < 0 || c2 >= N) return;
    if (Math.abs(r1 - r2) + Math.abs(c1 - c2) !== 1) return;

    var a = grid[r1][c1];
    var b = grid[r2][c2];
    if (!a || !b) return;

    isBusy = true;
    clearHint();
    setSelected(null);
    sfxSwap();

    // Animate swap
    grid[r1][c1] = b;
    grid[r2][c2] = a;
    positionTileEl(b, r1, c1, 0);
    positionTileEl(a, r2, c2, 0);
    await wait(220);

    // Check rainbow special swap
    if (a.special === 'rainbow' || b.special === 'rainbow') {
      movesLeft--;
      sfxSpecial();
      var targetType = a.special === 'rainbow' ? b.type : a.type;
      var clearMap = {};
      clearMap[r1 + ',' + c1] = true;
      clearMap[r2 + ',' + c2] = true;
      for (var rr = 0; rr < N; rr++) {
        for (var cc = 0; cc < N; cc++) {
          if (grid[rr][cc] && (a.special === 'rainbow' && b.special === 'rainbow' || grid[rr][cc].type === targetType)) {
            clearMap[rr + ',' + cc] = true;
          }
        }
      }
      spawnFloatText(r2, c2, '七彩冷球大消除 ✨', true);
      setSpeech('嘩！七彩聖誕冷球全場大消除！🐱✨');
      await clearCellsAndCascade(clearMap, 1, null);
      finishTurn();
      return;
    }

    var runs = findMatchRuns();
    if (!runs.length) {
      // Invalid swap -> bounce back
      sfxInvalid();
      grid[r1][c1] = a;
      grid[r2][c2] = b;
      positionTileEl(a, r1, c1, 0);
      positionTileEl(b, r2, c2, 0);
      await wait(210);
      isBusy = false;
      scheduleHint();
      return;
    }

    movesLeft--;
    await resolveAllMatches(1, { r: r2, c: c2 });
    finishTurn();
  }

  async function resolveAllMatches(combo, pivot) {
    var runs = findMatchRuns();
    if (!runs.length) return;

    var N = currentConfig.size;
    var clearMap = {};
    var cellCounts = {};
    var specialsToCreate = [];

    runs.forEach(function (run) {
      run.cells.forEach(function (cell) {
        var key = cell.r + ',' + cell.c;
        clearMap[key] = true;
        cellCounts[key] = (cellCounts[key] || 0) + 1;
      });
    });

    // Determine special power-ups earned
    var usedSpawn = {};
    // 1) T/L intersection -> bomb
    Object.keys(cellCounts).forEach(function (key) {
      if (cellCounts[key] >= 2 && !usedSpawn[key]) {
        var parts = key.split(',');
        var r = Number(parts[0]), c = Number(parts[1]);
        specialsToCreate.push({ r: r, c: c, type: grid[r][c].type, special: 'bomb' });
        usedSpawn[key] = true;
      }
    });

    // 2) Length >= 5 -> rainbow; Length == 4 -> row/col stripe
    runs.forEach(function (run) {
      if (run.cells.length >= 4) {
        var chosen = run.cells[Math.floor(run.cells.length / 2)];
        if (pivot) {
          for (var i = 0; i < run.cells.length; i++) {
            if (run.cells[i].r === pivot.r && run.cells[i].c === pivot.c) {
              chosen = run.cells[i];
              break;
            }
          }
        }
        var key = chosen.r + ',' + chosen.c;
        if (!usedSpawn[key]) {
          var kind = run.cells.length >= 5 ? 'rainbow' : (run.dir === 'h' ? 'col' : 'row');
          specialsToCreate.push({ r: chosen.r, c: chosen.c, type: run.type, special: kind });
          usedSpawn[key] = true;
        }
      }
    });

    if (combo >= 2) {
      var phrases = ['好波！', '奶黃包連擊！', '冷衫大爆發！', '全場最佳！'];
      var p = phrases[Math.min(combo - 2, phrases.length - 1)];
      setSpeech(p + ' Combo ×' + combo + ' 🔥');
      var sample = runs[0].cells[0];
      spawnFloatText(sample.r, sample.c, 'Combo ×' + combo + '!', true);
    }

    sfxMatch(combo);
    await clearCellsAndCascade(clearMap, combo, specialsToCreate);
  }

  function expandSpecials(clearMap) {
    var N = currentConfig.size;
    var queue = Object.keys(clearMap);
    var processed = {};
    var triggeredSpecial = false;

    while (queue.length) {
      var key = queue.shift();
      if (processed[key]) continue;
      processed[key] = true;
      var parts = key.split(',');
      var r = Number(parts[0]), c = Number(parts[1]);
      var tile = grid[r][c];
      if (!tile || !tile.special) continue;

      triggeredSpecial = true;
      if (tile.special === 'row') {
        for (var cc = 0; cc < N; cc++) {
          var rk = r + ',' + cc;
          if (!clearMap[rk]) { clearMap[rk] = true; queue.push(rk); }
        }
      } else if (tile.special === 'col') {
        for (var rr = 0; rr < N; rr++) {
          var ck = rr + ',' + c;
          if (!clearMap[ck]) { clearMap[ck] = true; queue.push(ck); }
        }
      } else if (tile.special === 'bomb') {
        for (var dr = -1; dr <= 1; dr++) {
          for (var dc = -1; dc <= 1; dc++) {
            var nr = r + dr, nc = c + dc;
            if (nr >= 0 && nr < N && nc >= 0 && nc < N) {
              var bk = nr + ',' + nc;
              if (!clearMap[bk]) { clearMap[bk] = true; queue.push(bk); }
            }
          }
        }
      }
    }

    if (triggeredSpecial) sfxSpecial();
  }

  async function clearCellsAndCascade(clearMap, combo, specialsToCreate) {
    expandSpecials(clearMap);

    var N = currentConfig.size;
    var spawnMap = {};
    (specialsToCreate || []).forEach(function (sp) {
      spawnMap[sp.r + ',' + sp.c] = sp;
    });

    var clearedCount = 0;
    var sumR = 0, sumC = 0;

    Object.keys(clearMap).forEach(function (key) {
      var parts = key.split(',');
      var r = Number(parts[0]), c = Number(parts[1]);
      var tile = grid[r][c];
      if (!tile) return;

      clearedCount++;
      sumR += r;
      sumC += c;

      if (tile.type === currentConfig.collectType) {
        collected++;
      }
      if (frost[r][c]) {
        frost[r][c] = false;
        frostLeft--;
        bgCells[r][c].classList.remove('has-frost');
      }

      spawnSparks(r, c, 4);
      tile.el.classList.add('is-clearing');
    });

    var pts = clearedCount * 35 * combo;
    score += pts;
    if (clearedCount > 0) {
      spawnFloatText(sumR / clearedCount, sumC / clearedCount, '+' + pts, clearedCount >= 5);
    }
    updateHUD();

    await wait(200);

    // Collect cleared tiles into a recycle pool (avoids dynamic DOM creation glitches on iOS)
    var recyclePool = [];
    Object.keys(clearMap).forEach(function (key) {
      var parts = key.split(',');
      var r = Number(parts[0]), c = Number(parts[1]);
      var clearedTile = grid[r][c];
      if (clearedTile) {
        if (spawnMap[key]) {
          var sp = spawnMap[key];
          configureTile(clearedTile, sp.type, sp.special);
          positionTileEl(clearedTile, r, c, 0);
        } else {
          recyclePool.push(clearedTile);
          grid[r][c] = null;
        }
      }
    });

    // Gravity fall & refill columns using recycled DOM nodes
    for (var col = 0; col < N; col++) {
      var writeRow = N - 1;
      for (var row = N - 1; row >= 0; row--) {
        if (grid[row][col]) {
          if (writeRow !== row) {
            grid[writeRow][col] = grid[row][col];
            grid[row][col] = null;
            positionTileEl(grid[writeRow][col], writeRow, col, 0);
          }
          writeRow--;
        }
      }
      var dropCount = writeRow + 1;
      for (var fillRow = writeRow; fillRow >= 0; fillRow--) {
        var newType = Math.floor(Math.random() * currentConfig.types);
        var fresh = recyclePool.length ? recyclePool.pop() : createTile(newType, null);
        if (fresh.el.parentNode !== boardEl) {
          boardEl.appendChild(fresh.el);
        }
        configureTile(fresh, newType, null);
        grid[fillRow][col] = fresh;
        // Teleport above board without animating, then smoothly drop into slot
        fresh.el.style.transition = 'none';
        positionTileEl(fresh, fillRow, col, -dropCount - 0.6);
        fresh.el.getBoundingClientRect();
        fresh.el.style.transition = '';
        positionTileEl(fresh, fillRow, col, 0);
      }
    }

    // Cleanup any unused recycled nodes
    while (recyclePool.length) {
      recyclePool.pop().el.remove();
    }

    await wait(245);

    if (findMatchRuns().length > 0) {
      await resolveAllMatches(combo + 1, null);
    }
  }

  function finishTurn() {
    updateHUD();

    if (isGoalMet()) {
      ended = true;
      isBusy = false;
      clearedLevels[currentConfig.level] = true;
      var bonus = movesLeft * 60;
      score += bonus;
      updateHUD();
      sfxWin();

      resultTitle.textContent = currentConfig.level === 50 ? '🏆 通關全部 50 關！！' : '🎉 第 ' + currentConfig.level + ' 關過關！';
      resultBody.textContent =
        '總分 ' + score + ' 分（含剩餘步數獎勵 +' + bonus + ' 分）。' +
        (currentConfig.level < 50 ? '奶黃包開罐罐慶祝，準備好去下一關未？' : '你已經係終極聖誕冷衫大師，奶黃包向你致敬 🐱🎄');
      resultNextBtn.style.display = currentConfig.level < 50 ? 'inline-flex' : 'none';
      openModal(resultModal);
      prepareResultLeaderboard(score, '第 ' + currentConfig.level + ' 關');
      return;
    }

    if (movesLeft <= 0) {
      ended = true;
      isBusy = false;
      sfxLose();
      resultTitle.textContent = '差少少就過關啦 🧶';
      resultBody.textContent = '今局攞咗 ' + score + ' 分，奶黃包幫你打打氣，即刻免費再嚟一鋪！';
      resultNextBtn.style.display = 'none';
      openModal(resultModal);
      prepareResultLeaderboard(score, '第 ' + currentConfig.level + ' 關');
      return;
    }

    if (movesLeft <= 4) {
      setSpeech('仲剩 ' + movesLeft + ' 步，加油呀！🐱');
    }

    if (!findAnyValidMove()) {
      shuffleBoard(false);
    }

    isBusy = false;
    scheduleHint();
  }

  /* ------------------------------------------------------------------------
     Top-3 High Score Leaderboard Integration
     ------------------------------------------------------------------------ */
  var lbModal = document.getElementById('leaderboardModal');
  var lbModalBody = document.getElementById('lbModalBody');
  var lbSubmitBox = document.getElementById('lbSubmitBox');
  var lbSubmitForm = document.getElementById('lbSubmitForm');
  var lbNameInput = document.getElementById('lbNameInput');
  var lbSubmitBtn = document.getElementById('lbSubmitBtn');
  var lbSubmitMsg = document.getElementById('lbSubmitMsg');
  var resultTop3Wrap = document.getElementById('resultTop3Wrap');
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
    var res = await window.ChuiCatLeaderboard.fetchTop3('xmas-match');
    updateChampionBar(res.top3);
  }

  async function openLeaderboardModal() {
    openModal(lbModal);
    lbModalBody.innerHTML = '<p class="lb-empty">載入排行榜中...</p>';
    if (!window.ChuiCatLeaderboard) return;
    var res = await window.ChuiCatLeaderboard.fetchTop3('xmas-match');
    updateChampionBar(res.top3);
    lbModalBody.innerHTML = window.ChuiCatLeaderboard.renderTop3Html(res.top3);
  }

  async function prepareResultLeaderboard(finalScore, note) {
    pendingLbScore = finalScore;
    pendingLbNote = note;
    lbSubmitBox.hidden = true;
    lbSubmitMsg.textContent = '';
    lbSubmitBtn.disabled = false;
    resultTop3Wrap.innerHTML = '';

    if (!window.ChuiCatLeaderboard) return;
    var res = await window.ChuiCatLeaderboard.fetchTop3('xmas-match');
    updateChampionBar(res.top3);
    resultTop3Wrap.innerHTML = window.ChuiCatLeaderboard.renderTop3Html(res.top3);
    if (window.ChuiCatLeaderboard.qualifiesForTop3(finalScore, res.top3)) {
      lbNameInput.value = window.ChuiCatLeaderboard.getSavedName();
      lbSubmitBox.hidden = false;
    }
  }

  lbSubmitForm.addEventListener('submit', async function (e) {
    e.preventDefault();
    if (!window.ChuiCatLeaderboard) return;
    var name = lbNameInput.value.trim();
    if (!name) return;
    lbSubmitBtn.disabled = true;
    lbSubmitMsg.textContent = '提交中...';
    var res = await window.ChuiCatLeaderboard.submitScore('xmas-match', name, pendingLbScore, pendingLbNote);
    if (res.ok) {
      updateChampionBar(res.top3);
      resultTop3Wrap.innerHTML = window.ChuiCatLeaderboard.renderTop3Html(res.top3);
      lbSubmitMsg.textContent = res.madeTop3
        ? '🎉 成功登上第 ' + res.rank + ' 名！'
        : '分數已比其他人超越，下次再挑戰！';
      if (res.madeTop3) {
        setTimeout(function () { lbSubmitBox.hidden = true; }, 1400);
      } else {
        lbSubmitBtn.disabled = false;
      }
    } else {
      lbSubmitMsg.textContent = '提交未成功，請稍後再試。';
      lbSubmitBtn.disabled = false;
    }
  });

  if (champBar) {
    champBar.addEventListener('click', openLeaderboardModal);
  }
  initChampionBar();

  /* ------------------------------------------------------------------------
     Pointer / Touch Swipe & Click Controls
     ------------------------------------------------------------------------ */
  function coordsFromEvent(e) {
    var rect = boardEl.getBoundingClientRect();
    var clientX = e.clientX;
    var clientY = e.clientY;
    var c = Math.floor(((clientX - rect.left) / rect.width) * currentConfig.size);
    var r = Math.floor(((clientY - rect.top) / rect.height) * currentConfig.size);
    if (r < 0 || r >= currentConfig.size || c < 0 || c >= currentConfig.size) return null;
    return { r: r, c: c, x: clientX, y: clientY };
  }

  boardEl.addEventListener('pointerdown', function (e) {
    if (isBusy || ended) return;
    ensureAudio();
    var pt = coordsFromEvent(e);
    if (!pt) return;
    dragStart = pt;
    try { boardEl.setPointerCapture(e.pointerId); } catch (_) {}
  });

  // Prevent Facebook/Instagram iOS in-app browser from hijacking horizontal board swipes as "swipe back"
  var boardFrameEl = document.getElementById('boardFrame') || boardEl;
  boardFrameEl.addEventListener('touchstart', function (e) {
    if (e.touches && e.touches.length === 1 && e.cancelable) {
      e.preventDefault();
    }
  }, { passive: false });
  boardFrameEl.addEventListener('touchmove', function (e) {
    if (e.cancelable) {
      e.preventDefault();
    }
  }, { passive: false });

  // Show a gentle dismissible hint only when opened inside Facebook / Instagram in-app browsers
  var fbTipEl = document.getElementById('fbTip');
  var fbTipCloseEl = document.getElementById('fbTipClose');
  if (fbTipEl && /FBAN|FBAV|FB_IAB|Instagram/i.test(navigator.userAgent || '')) {
    fbTipEl.hidden = false;
    if (fbTipCloseEl) {
      fbTipCloseEl.addEventListener('click', function () {
        fbTipEl.hidden = true;
      });
    }
  }

  boardEl.addEventListener('pointermove', function (e) {
    if (!dragStart || isBusy || ended) return;
    var dx = e.clientX - dragStart.x;
    var dy = e.clientY - dragStart.y;
    var threshold = 18;
    if (Math.abs(dx) < threshold && Math.abs(dy) < threshold) return;

    var dr = 0, dc = 0;
    if (Math.abs(dx) > Math.abs(dy)) {
      dc = dx > 0 ? 1 : -1;
    } else {
      dr = dy > 0 ? 1 : -1;
    }
    var r1 = dragStart.r, c1 = dragStart.c;
    dragStart = null;
    trySwap(r1, c1, r1 + dr, c1 + dc);
  });

  boardEl.addEventListener('pointerup', function (e) {
    if (!dragStart || isBusy || ended) {
      dragStart = null;
      return;
    }
    var pt = dragStart;
    dragStart = null;

    if (!selected) {
      setSelected({ r: pt.r, c: pt.c });
    } else if (selected.r === pt.r && selected.c === pt.c) {
      setSelected(null);
    } else if (Math.abs(selected.r - pt.r) + Math.abs(selected.c - pt.c) === 1) {
      trySwap(selected.r, selected.c, pt.r, pt.c);
    } else {
      setSelected({ r: pt.r, c: pt.c });
    }
  });

  boardEl.addEventListener('pointercancel', function () {
    dragStart = null;
  });

  /* ------------------------------------------------------------------------
     Modals & Toolbar Events
     ------------------------------------------------------------------------ */
  function openModal(el) {
    el.classList.add('is-open');
    el.setAttribute('aria-hidden', 'false');
  }

  function closeModals() {
    [resultModal, levelsModal, lbModal].forEach(function (m) {
      if (!m) return;
      m.classList.remove('is-open');
      m.setAttribute('aria-hidden', 'true');
    });
  }

  function renderLevelPicker() {
    levelGrid.innerHTML = '';
    for (var i = 1; i <= 50; i++) {
      (function (lvl) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'lvl-btn' +
          (lvl === currentConfig.level ? ' is-current' : '') +
          (clearedLevels[lvl] ? ' is-cleared' : '');
        btn.textContent = String(lvl);
        btn.addEventListener('click', function () {
          startLevel(lvl);
        });
        levelGrid.appendChild(btn);
      })(i);
    }
  }

  document.getElementById('openLbBtn').addEventListener('click', openLeaderboardModal);
  document.getElementById('closeLbBtn').addEventListener('click', closeModals);
  lbModal.addEventListener('click', function (e) {
    if (e.target === lbModal) closeModals();
  });

  document.getElementById('openLevelsBtn').addEventListener('click', function () {
    renderLevelPicker();
    openModal(levelsModal);
  });

  document.getElementById('closeLevelsBtn').addEventListener('click', closeModals);
  levelsModal.addEventListener('click', function (e) {
    if (e.target === levelsModal) closeModals();
  });

  document.getElementById('restartBtn').addEventListener('click', function () {
    startLevel(currentConfig.level);
  });

  resultRetryBtn.addEventListener('click', function () {
    startLevel(currentConfig.level);
  });

  resultNextBtn.addEventListener('click', function () {
    startLevel(Math.min(50, currentConfig.level + 1));
  });

  var soundBtn = document.getElementById('soundBtn');
  soundBtn.addEventListener('click', function () {
    soundEnabled = !soundEnabled;
    soundBtn.textContent = soundEnabled ? '🔊' : '🔇';
    if (soundEnabled) playTone(660, 0.1, 'sine', 0.1, 0);
  });

  // Start at Level 1 right away
  startLevel(1);
})();
