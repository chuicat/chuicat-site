/* ==========================================================================
   《貓咪戰 CAT WARS》— 8×8 機戰風回合制戰棋核心引擎
   - 明確有限狀態機 (FSM):
     IDLE -> UNIT_SELECTED -> MOVING -> ACTION_MENU -> TARGETING -> COMBAT_ANIM
     -> ENEMY_PHASE (含 DEFENSE_CHOICE) -> VICTORY / DEFEAT
   - 成本加權 BFS (可移動範圍，支援水窪消耗 ×2 與磚牆／敵人阻擋)
   - 曼哈頓距離 (攻擊／回復射程，支援冷氣機頂高地射程 +1)
   - 貓版精神指令 (SP) + 敵方攻擊三揀一 (反擊／防禦／迴避)
   - 機戰風橫切分鏡戰鬥特寫 + Web Audio API 復古音效 + localStorage 中途存讀檔
   ========================================================================== */
(function () {
  'use strict';

  var CFG = window.CAT_WARS_CONFIG;
  if (!CFG) return;

  var GRID = CFG.gridSize || 8;

  var STATES = {
    IDLE: 'IDLE',
    UNIT_SELECTED: 'UNIT_SELECTED',
    MOVING: 'MOVING',
    ACTION_MENU: 'ACTION_MENU',
    TARGETING: 'TARGETING',
    COMBAT_ANIM: 'COMBAT_ANIM',
    ENEMY_PHASE: 'ENEMY_PHASE',
    DEFENSE_CHOICE: 'DEFENSE_CHOICE',
    VICTORY: 'VICTORY',
    DEFEAT: 'DEFEAT'
  };

  /* ------------------------------------------------------------------------
     DOM References
     ------------------------------------------------------------------------ */
  var phasePillEl = document.getElementById('phasePill');
  var phaseTextEl = document.getElementById('phaseText');
  var turnTagEl = document.getElementById('turnTag');
  var stageNameEl = document.getElementById('stageName');
  var fsmToastEl = document.getElementById('fsmToast');
  var boardStageEl = document.getElementById('boardStage');
  var gridEl = document.getElementById('tacticalGrid');
  var unitsLayerEl = document.getElementById('unitsLayer');
  var boardFxLayerEl = document.getElementById('boardFxLayer');

  var btnSave = document.getElementById('btnSave');
  var btnLoad = document.getElementById('btnLoad');
  var btnSound = document.getElementById('btnSound');
  var btnEndTurn = document.getElementById('btnEndTurn');

  var phaseBannerEl = document.getElementById('phaseBanner');
  var phaseBannerSubEl = document.getElementById('phaseBannerSub');
  var phaseBannerMainEl = document.getElementById('phaseBannerMain');

  var infoCardEl = document.getElementById('infoCard');
  var infoAvatarEl = document.getElementById('infoAvatar');
  var infoNameEl = document.getElementById('infoName');
  var infoRoleEl = document.getElementById('infoRole');
  var infoBarsEl = document.getElementById('infoBars');
  var infoHpFillEl = document.getElementById('infoHpFill');
  var infoHpValEl = document.getElementById('infoHpVal');
  var infoSpWrapEl = document.getElementById('infoSpWrap');
  var infoSpFillEl = document.getElementById('infoSpFill');
  var infoSpValEl = document.getElementById('infoSpVal');
  var infoStatsEl = document.getElementById('infoStats');
  var terrainChipEl = document.getElementById('terrainChip');
  var terrainDescEl = document.getElementById('terrainDesc');

  var actionPanelEl = document.getElementById('actionPanel');
  var actionTitleEl = document.getElementById('actionTitle');
  var actionSpBadgeEl = document.getElementById('actionSpBadge');
  var actionGridEl = document.getElementById('actionGrid');
  var spiritPanelEl = document.getElementById('spiritPanel');
  var spiritListEl = document.getElementById('spiritList');
  var btnCloseSpirit = document.getElementById('btnCloseSpirit');

  var targetPanelEl = document.getElementById('targetPanel');
  var targetTitleEl = document.getElementById('targetTitle');
  var targetHintEl = document.getElementById('targetHint');
  var targetPreviewEl = document.getElementById('targetPreview');
  var targetPreviewNumsEl = document.getElementById('targetPreviewNums');
  var btnCancelTarget = document.getElementById('btnCancelTarget');
  var btnConfirmTarget = document.getElementById('btnConfirmTarget');

  var defenseModalEl = document.getElementById('defenseModal');
  var defTitleEl = document.getElementById('defTitle');
  var defAttackerAvatarEl = document.getElementById('defAttackerAvatar');
  var defAttackerNameEl = document.getElementById('defAttackerName');
  var defAttackerWeaponEl = document.getElementById('defAttackerWeapon');
  var defDefenderAvatarEl = document.getElementById('defDefenderAvatar');
  var defDefenderNameEl = document.getElementById('defDefenderName');
  var defDefenderHpEl = document.getElementById('defDefenderHp');
  var defForecastEl = document.getElementById('defForecast');
  var defSpiritNoteEl = document.getElementById('defSpiritNote');
  var btnDefCounter = document.getElementById('btnDefCounter');
  var defCounterSubEl = document.getElementById('defCounterSub');
  var btnDefGuard = document.getElementById('btnDefGuard');
  var btnDefEvade = document.getElementById('btnDefEvade');

  var combatOverlayEl = document.getElementById('combatOverlay');
  var combatStageEl = document.getElementById('combatStage');
  var combatBannerEl = document.getElementById('combatBanner');
  var combatLeftEl = document.getElementById('combatLeft');
  var combatRightEl = document.getElementById('combatRight');
  var cbLeftPortraitEl = document.getElementById('cbLeftPortrait');
  var cbLeftNameEl = document.getElementById('cbLeftName');
  var cbLeftHpFillEl = document.getElementById('cbLeftHpFill');
  var cbLeftHpTextEl = document.getElementById('cbLeftHpText');
  var cbLeftSpiritsEl = document.getElementById('cbLeftSpirits');
  var cbLeftPopEl = document.getElementById('cbLeftPop');
  var cbRightPortraitEl = document.getElementById('cbRightPortrait');
  var cbRightNameEl = document.getElementById('cbRightName');
  var cbRightHpFillEl = document.getElementById('cbRightHpFill');
  var cbRightHpTextEl = document.getElementById('cbRightHpText');
  var cbRightSpiritsEl = document.getElementById('cbRightSpirits');
  var cbRightPopEl = document.getElementById('cbRightPop');
  var combatHitInfoEl = document.getElementById('combatHitInfo');
  var combatResultInfoEl = document.getElementById('combatResultInfo');
  var combatFxLayerEl = document.getElementById('combatFxLayer');

  var resultModalEl = document.getElementById('resultModal');
  var resBadgeEl = document.getElementById('resBadge');
  var resTitleEl = document.getElementById('resTitle');
  var resDescEl = document.getElementById('resDesc');
  var btnRestart = document.getElementById('btnRestart');

  /* ------------------------------------------------------------------------
     Retro SFC Web Audio Synthesizer (Unlocked on First Tap, Mutable)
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

  function playTone(freq, dur, type, vol, delay, endFreq) {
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

  function playNoiseBurst(dur, vol, delay, startFreq, endFreq) {
    if (muted || !audioCtx) return;
    var t0 = audioCtx.currentTime + (delay || 0);
    var len = Math.max(1, Math.floor(audioCtx.sampleRate * dur));
    var buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
    var data = buf.getChannelData(0);
    for (var i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    var src = audioCtx.createBufferSource();
    src.buffer = buf;
    var filter = audioCtx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(startFreq || 1100, t0);
    filter.frequency.exponentialRampToValueAtTime(Math.max(60, endFreq || 90), t0 + dur);
    var gain = audioCtx.createGain();
    gain.gain.setValueAtTime(vol || 0.18, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(audioCtx.destination);
    src.start(t0);
  }

  var sfx = {
    cursor: function () { playTone(740, 0.045, 'square', 0.055, 0, 880); },
    step: function () { playTone(520, 0.04, 'triangle', 0.07, 0, 420); },
    confirm: function () {
      playTone(660, 0.055, 'square', 0.06, 0);
      playTone(990, 0.08, 'square', 0.06, 0.055);
    },
    cancel: function () { playTone(380, 0.08, 'square', 0.05, 0, 220); },
    spirit: function () {
      playTone(523, 0.07, 'square', 0.07, 0);
      playTone(659, 0.07, 'square', 0.07, 0.07);
      playTone(784, 0.07, 'square', 0.07, 0.14);
      playTone(1046, 0.16, 'triangle', 0.09, 0.21);
    },
    hit: function (isCrit) {
      playTone(isCrit ? 220 : 180, 0.16, 'sawtooth', isCrit ? 0.13 : 0.1, 0, 52);
      playTone(isCrit ? 880 : 540, 0.1, 'square', 0.07, 0.03, 140);
    },
    miss: function () { playTone(620, 0.14, 'triangle', 0.06, 0, 260); },
    heal: function () {
      playTone(587, 0.08, 'sine', 0.08, 0);
      playTone(740, 0.08, 'sine', 0.08, 0.08);
      playTone(880, 0.18, 'sine', 0.09, 0.16);
    },
    ko: function () {
      playNoiseBurst(0.42, 0.22, 0, 1200, 95);
      playNoiseBurst(0.38, 0.16, 0.14, 900, 70);
      playTone(170, 0.36, 'sawtooth', 0.14, 0, 42);
      playTone(120, 0.44, 'square', 0.1, 0.12, 34);
    },
    phase: function (isPlayer) {
      if (isPlayer) {
        playTone(523, 0.09, 'square', 0.06, 0);
        playTone(659, 0.09, 'square', 0.06, 0.09);
        playTone(784, 0.18, 'square', 0.07, 0.18);
      } else {
        playTone(330, 0.1, 'sawtooth', 0.06, 0);
        playTone(277, 0.1, 'sawtooth', 0.06, 0.1);
        playTone(220, 0.2, 'sawtooth', 0.07, 0.2);
      }
    },
    victory: function () {
      [523, 659, 784, 1046].forEach(function (f, i) {
        playTone(f, i === 3 ? 0.35 : 0.11, 'square', 0.07, i * 0.11);
      });
    },
    defeat: function () {
      [330, 294, 262, 196].forEach(function (f, i) {
        playTone(f, i === 3 ? 0.38 : 0.13, 'sawtooth', 0.07, i * 0.13);
      });
    }
  };

  /* ------------------------------------------------------------------------
     Game State & Helpers
     ------------------------------------------------------------------------ */
  var state = STATES.IDLE;
  var stageIndex = 0;
  var turn = 1;
  var mapData = [];
  var units = [];
  var unitActorMap = {}; // Persistent GPU-composited DOM actor per unit (zero flicker!)
  var pendingBoardKOs = [];

  var selectedUnitId = null;
  var inspectedTile = null;
  var preMovePos = null;       // { x, y } to support 取消 (undo move)
  var usedSpiritThisAction = false;
  var reachableMap = new Map(); // "x,y" -> { x, y, cost, parent }
  var targetTiles = new Set();  // "x,y"
  var activeWeaponId = null;
  var lockedTargetId = null;

  var pendingDefenseResolve = null;

  function tileKey(x, y) { return x + ',' + y; }

  function manhattan(x1, y1, x2, y2) {
    return Math.abs(x1 - x2) + Math.abs(y1 - y2);
  }

  function getTerrainAt(x, y) {
    if (y < 0 || y >= GRID || x < 0 || x >= GRID) return CFG.terrains[1];
    var code = mapData[y][x];
    return CFG.terrains[code] || CFG.terrains[0];
  }

  function getUnitById(id) {
    for (var i = 0; i < units.length; i++) {
      if (units[i].id === id) return units[i];
    }
    return null;
  }

  function getUnitAt(x, y) {
    for (var i = 0; i < units.length; i++) {
      if (units[i].hp > 0 && units[i].x === x && units[i].y === y) return units[i];
    }
    return null;
  }

  function getLivingUnits(faction) {
    return units.filter(function (u) {
      return u.hp > 0 && (!faction || u.faction === faction);
    });
  }

  function getEffectiveWeaponRange(unit, weapon) {
    var terrain = getTerrainAt(unit.x, unit.y);
    var bonus = weapon.type === 'attack' ? (terrain.rangeBonus || 0) : 0;
    return {
      min: weapon.minRange,
      max: weapon.maxRange + bonus,
      highBonus: bonus
    };
  }

  function renderPortraitHtml(unit) {
    if (unit.avatarImg) {
      return '<img src="' + unit.avatarImg + '" alt="' + unit.name + '" onerror="this.remove()">';
    }
    return '<span>' + unit.icon + '</span>';
  }

  function setToast(msg) {
    fsmToastEl.textContent = msg;
  }

  function delayMs(ms) {
    return new Promise(function (resolve) { setTimeout(resolve, ms); });
  }

  /* ------------------------------------------------------------------------
     Core Algorithm #1: Cost-Aware BFS (Blue Reachable Tiles)
     Respects terrain cost (Puddle = 2), walls, enemy blocking, pass-through allies
     ------------------------------------------------------------------------ */
  function computeReachableTiles(unit) {
    var bestCost = new Map();
    var nodes = new Map();
    var startKey = tileKey(unit.x, unit.y);
    bestCost.set(startKey, 0);
    nodes.set(startKey, { x: unit.x, y: unit.y, cost: 0, parent: null, canStop: true });

    var queue = [{ x: unit.x, y: unit.y, cost: 0 }];
    var dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];

    while (queue.length > 0) {
      // Pop lowest-cost node (cost-aware BFS / Dijkstra for weighted puddles)
      queue.sort(function (a, b) { return a.cost - b.cost; });
      var cur = queue.shift();
      var curKey = tileKey(cur.x, cur.y);
      if (cur.cost > bestCost.get(curKey)) continue;

      for (var d = 0; d < dirs.length; d++) {
        var nx = cur.x + dirs[d][0];
        var ny = cur.y + dirs[d][1];
        if (nx < 0 || nx >= GRID || ny < 0 || ny >= GRID) continue;

        var terr = getTerrainAt(nx, ny);
        if (!terr.passable) continue;

        var occ = getUnitAt(nx, ny);
        // Enemies block movement completely; allies can be passed through but not stopped on
        if (occ && occ.faction !== unit.faction) continue;

        var nextCost = cur.cost + (terr.cost || 1);
        if (nextCost > unit.move) continue;

        var nKey = tileKey(nx, ny);
        if (!bestCost.has(nKey) || nextCost < bestCost.get(nKey)) {
          bestCost.set(nKey, nextCost);
          nodes.set(nKey, {
            x: nx,
            y: ny,
            cost: nextCost,
            parent: curKey,
            canStop: !occ || occ.id === unit.id
          });
          queue.push({ x: nx, y: ny, cost: nextCost });
        }
      }
    }

    // Keep only valid destination tiles in reachable map (preserving parent chain in fullNodes)
    return { nodes: nodes };
  }

  function extractMovePath(reachData, destX, destY) {
    var path = [];
    var curKey = tileKey(destX, destY);
    while (curKey) {
      var node = reachData.nodes.get(curKey);
      if (!node) break;
      path.push({ x: node.x, y: node.y });
      curKey = node.parent;
    }
    path.reverse();
    return path;
  }

  /* ------------------------------------------------------------------------
     Core Algorithm #2: Manhattan Distance (Red Attack / Green Heal Ranges)
     ------------------------------------------------------------------------ */
  function computeWeaponTargetTiles(unit, weapon) {
    var range = getEffectiveWeaponRange(unit, weapon);
    var set = new Set();
    for (var y = 0; y < GRID; y++) {
      for (var x = 0; x < GRID; x++) {
        var dist = manhattan(unit.x, unit.y, x, y);
        if (dist >= range.min && dist <= range.max) {
          set.add(tileKey(x, y));
        }
      }
    }
    return set;
  }

  function getValidTargetsForWeapon(unit, weapon) {
    var range = getEffectiveWeaponRange(unit, weapon);
    return units.filter(function (u) {
      if (u.hp <= 0) return false;
      var dist = manhattan(unit.x, unit.y, u.x, u.y);
      if (dist < range.min || dist > range.max) return false;
      if (weapon.type === 'heal') {
        return u.faction === unit.faction && u.id !== unit.id && (u.hp < u.maxHp || u.sp < u.maxSp);
      }
      return u.faction !== unit.faction;
    });
  }

  function pickBestCounterWeapon(defender, attacker) {
    var dist = manhattan(defender.x, defender.y, attacker.x, attacker.y);
    var best = null;
    for (var i = 0; i < defender.weapons.length; i++) {
      var w = CFG.weapons[defender.weapons[i]];
      if (!w || w.type !== 'attack') continue;
      var rng = getEffectiveWeaponRange(defender, w);
      if (dist >= rng.min && dist <= rng.max) {
        if (!best || w.power > best.power) best = w;
      }
    }
    return best;
  }

  /* ------------------------------------------------------------------------
     Combat Forecast & Resolution Math
     ------------------------------------------------------------------------ */
  function calcCombatForecast(attacker, defender, weapon, defChoice) {
    var defTerr = getTerrainAt(defender.x, defender.y);
    var baseHit = 84 + (weapon.hitBonus || 0) - defender.eva - (defTerr.avoid || 0);
    if (defChoice === 'evade') baseHit -= 35;
    var hitRate = Math.max(15, Math.min(100, Math.round(baseHit)));

    if (attacker.buffs.sureHit) hitRate = 100;
    if (defender.buffs.autoEvade) hitRate = 0;

    var effDef = defender.def * (1 + (defTerr.def || 0) / 100);
    var rawDmg = attacker.atk + weapon.power - effDef;
    var dmg = Math.max(6, Math.round(rawDmg));
    if (attacker.buffs.doubleDmg) dmg = Math.round(dmg * 2);
    if (defChoice === 'guard') dmg = Math.max(3, Math.round(dmg * 0.5));

    return {
      hitRate: hitRate,
      damage: dmg,
      isDouble: Boolean(attacker.buffs.doubleDmg),
      isAutoEvade: Boolean(defender.buffs.autoEvade),
      isSureHit: Boolean(attacker.buffs.sureHit),
      defTerr: defTerr
    };
  }

  /* ------------------------------------------------------------------------
     Core Algorithm #3: Strict Finite State Machine (FSM)
     ------------------------------------------------------------------------ */
  function setState(nextState) {
    state = nextState;

    var lockTop = (
      state === STATES.MOVING ||
      state === STATES.COMBAT_ANIM ||
      state === STATES.ENEMY_PHASE ||
      state === STATES.DEFENSE_CHOICE ||
      state === STATES.VICTORY ||
      state === STATES.DEFEAT
    );
    btnEndTurn.disabled = lockTop;
    btnSave.disabled = lockTop || state !== STATES.IDLE;
    btnLoad.disabled = lockTop || !hasSaveData();

    var isEnemy = (state === STATES.ENEMY_PHASE || state === STATES.DEFENSE_CHOICE);
    phasePillEl.classList.toggle('is-enemy', isEnemy);
    phaseTextEl.textContent = isEnemy ? '敵方回合' : '我方回合';
    turnTagEl.textContent = '第 ' + turn + ' 回合';

    // Bottom dock visibility strictly governed by FSM
    infoCardEl.hidden = (state === STATES.ACTION_MENU || state === STATES.TARGETING);
    actionPanelEl.hidden = (state !== STATES.ACTION_MENU);
    targetPanelEl.hidden = (state !== STATES.TARGETING);
    if (state !== STATES.ACTION_MENU) spiritPanelEl.hidden = true;
    if (state !== STATES.DEFENSE_CHOICE) defenseModalEl.hidden = true;

    renderBoard();
    updateInspector();
  }

  /* ------------------------------------------------------------------------
     Initialization & Stage Loader
     ------------------------------------------------------------------------ */
  function cloneUnitTemplate(tpl) {
    return {
      id: tpl.id,
      faction: tpl.faction,
      name: tpl.name,
      title: tpl.title,
      icon: tpl.icon,
      avatarImg: tpl.avatarImg || '',
      accent: tpl.accent || '#38bdf8',
      x: tpl.x,
      y: tpl.y,
      hp: tpl.maxHp,
      maxHp: tpl.maxHp,
      atk: tpl.atk,
      def: tpl.def,
      eva: tpl.eva,
      move: tpl.move,
      sp: tpl.maxSp,
      maxSp: tpl.maxSp,
      weapons: tpl.weapons.slice(),
      spirits: tpl.spirits.slice(),
      acted: false,
      buffs: { doubleDmg: false, autoEvade: false, sureHit: false }
    };
  }

  function startNewStage(idx) {
    stageIndex = idx || 0;
    var stage = CFG.stages[stageIndex];
    turn = 1;
    mapData = stage.map.map(function (row) { return row.slice(); });
    units = stage.units.map(cloneUnitTemplate);
    selectedUnitId = null;
    inspectedTile = { x: units[0].x, y: units[0].y };
    preMovePos = null;
    usedSpiritThisAction = false;
    reachableMap = new Map();
    targetTiles = new Set();
    activeWeaponId = null;
    lockedTargetId = null;

    stageNameEl.textContent = stage.name;
    resultModalEl.hidden = true;
    combatOverlayEl.hidden = true;
    defenseModalEl.hidden = true;
    pendingBoardKOs = [];
    if (boardFxLayerEl) boardFxLayerEl.innerHTML = '';

    syncTerrainDom();
    rebuildUnitActors();
    setToast('點選我方貓咪移動或行動');
    setState(STATES.IDLE);
    saveGame(true);
    showPhaseBanner('第 1 回合', '我方回合開始！', false);
  }

  /* ------------------------------------------------------------------------
     Mid-Battle Save & Load (localStorage JSON)
     ------------------------------------------------------------------------ */
  function hasSaveData() {
    try { return Boolean(localStorage.getItem(CFG.storageKey)); } catch (_) { return false; }
  }

  function saveGame(silent) {
    try {
      var payload = {
        version: 1,
        stageIndex: stageIndex,
        turn: turn,
        units: units
      };
      localStorage.setItem(CFG.storageKey, JSON.stringify(payload));
      btnLoad.disabled = (state !== STATES.IDLE);
      if (!silent) {
        sfx.confirm();
        setToast('💾 已存檔！（第 ' + turn + ' 回合）');
      }
    } catch (_) {
      if (!silent) setToast('⚠️ 存檔失敗');
    }
  }

  function loadGame() {
    if (state !== STATES.IDLE) return;
    try {
      var raw = localStorage.getItem(CFG.storageKey);
      if (!raw) {
        setToast('尚無中途存檔');
        return;
      }
      var data = JSON.parse(raw);
      if (!data || !Array.isArray(data.units)) throw new Error('bad save');
      stageIndex = data.stageIndex || 0;
      var stage = CFG.stages[stageIndex] || CFG.stages[0];
      mapData = stage.map.map(function (row) { return row.slice(); });
      turn = data.turn || 1;
      units = data.units;
      selectedUnitId = null;
      reachableMap = new Map();
      targetTiles = new Set();
      activeWeaponId = null;
      lockedTargetId = null;
      preMovePos = null;
      pendingBoardKOs = [];
      if (boardFxLayerEl) boardFxLayerEl.innerHTML = '';
      stageNameEl.textContent = stage.name;
      resultModalEl.hidden = true;
      syncTerrainDom();
      rebuildUnitActors();
      sfx.confirm();
      setToast('📂 已讀取第 ' + turn + ' 回合進度！');
      setState(STATES.IDLE);
    } catch (_) {
      setToast('⚠️ 讀檔失敗');
    }
  }

  /* ------------------------------------------------------------------------
     Rendering: Static Terrain Grid + Persistent GPU Unit Layer (Zero Flicker!)
     ------------------------------------------------------------------------ */
  function buildGridDom() {
    gridEl.innerHTML = '';
    for (var y = 0; y < GRID; y++) {
      for (var x = 0; x < GRID; x++) {
        var cell = document.createElement('button');
        cell.type = 'button';
        cell.className = 'tile';
        cell.dataset.x = String(x);
        cell.dataset.y = String(y);
        cell.setAttribute('role', 'gridcell');
        gridEl.appendChild(cell);
      }
    }
  }

  function syncTerrainDom() {
    var cells = gridEl.children;
    for (var y = 0; y < GRID; y++) {
      for (var x = 0; x < GRID; x++) {
        var cell = cells[y * GRID + x];
        if (!cell) continue;
        var terr = getTerrainAt(x, y);
        cell.innerHTML = terr.icon
          ? '<span class="tile-terrain-icon" aria-hidden="true">' + terr.icon + '</span>'
          : '';
      }
    }
  }

  function rebuildUnitActors() {
    unitActorMap = {};
    if (!unitsLayerEl) return;
    unitsLayerEl.innerHTML = '';

    units.forEach(function (u) {
      var actor = document.createElement('div');
      actor.className = 'unit-actor is-instant';
      actor.dataset.unitId = u.id;
      actor.style.transform = 'translate3d(' + (u.x * 100) + '%, ' + (u.y * 100) + '%, 0)';

      var token = document.createElement('div');
      token.className = 'unit-token' + (u.faction === 'enemy' ? ' is-enemy' : '');

      var disc = document.createElement('div');
      disc.className = 'unit-disc';
      disc.innerHTML = renderPortraitHtml(u);

      var hpMini = document.createElement('div');
      hpMini.className = 'unit-hp-mini';
      var hpFill = document.createElement('i');
      hpFill.style.width = Math.max(0, Math.round((u.hp / u.maxHp) * 100)) + '%';
      hpMini.appendChild(hpFill);

      var spiritPip = document.createElement('span');
      spiritPip.className = 'unit-spirit-pip';
      spiritPip.hidden = true;

      var doneTag = document.createElement('span');
      doneTag.className = 'unit-done-tag';
      doneTag.textContent = '完';
      doneTag.hidden = true;

      token.appendChild(disc);
      token.appendChild(hpMini);
      token.appendChild(spiritPip);
      token.appendChild(doneTag);
      actor.appendChild(token);
      unitsLayerEl.appendChild(actor);

      unitActorMap[u.id] = {
        actor: actor,
        token: token,
        hpFill: hpFill,
        spiritPip: spiritPip,
        doneTag: doneTag
      };

      // Enable smooth gliding transition after initial placement
      requestAnimationFrame(function () {
        actor.classList.remove('is-instant');
      });
    });
  }

  function createExplosionEl(className) {
    var wrap = document.createElement('div');
    wrap.className = className;
    var ring = document.createElement('div');
    ring.className = 'boom-ring';
    var core1 = document.createElement('div');
    core1.className = 'boom-core';
    var core2 = document.createElement('div');
    core2.className = 'boom-core boom-core--2';
    wrap.appendChild(ring);
    wrap.appendChild(core1);
    wrap.appendChild(core2);

    for (var i = 0; i < 8; i++) {
      var ang = (Math.PI * 2 * i) / 8 + (i % 2 ? 0.18 : -0.1);
      var dist = 26 + (i % 3) * 12;
      var sp = document.createElement('span');
      sp.className = 'boom-spark';
      sp.style.setProperty('--sx', Math.round(Math.cos(ang) * dist) + 'px');
      sp.style.setProperty('--sy', Math.round(Math.sin(ang) * dist) + 'px');
      wrap.appendChild(sp);
    }
    return wrap;
  }

  async function playPendingBoardExplosions() {
    if (!pendingBoardKOs.length) return;
    var list = pendingBoardKOs.slice();
    pendingBoardKOs = [];

    for (var i = 0; i < list.length; i++) {
      var u = list[i];
      var ref = unitActorMap[u.id];
      if (ref) {
        ref.actor.hidden = false;
        ref.actor.classList.add('is-dying');
      }
      if (boardStageEl) {
        boardStageEl.classList.remove('is-board-shake');
        void boardStageEl.offsetWidth;
        boardStageEl.classList.add('is-board-shake');
      }
      var boomEl = null;
      if (boardFxLayerEl) {
        boomEl = createExplosionEl('boom-burst');
        boomEl.style.transform = 'translate3d(' + (u.x * 100) + '%, ' + (u.y * 100) + '%, 0)';
        boardFxLayerEl.appendChild(boomEl);
      }
      sfx.ko();
      await delayMs(620);
      if (boomEl && boomEl.parentNode) boomEl.parentNode.removeChild(boomEl);
      if (ref) {
        ref.actor.classList.remove('is-dying');
        ref.actor.hidden = true;
      }
    }
    if (boardStageEl) boardStageEl.classList.remove('is-board-shake');
  }

  function renderBoard(instantPos) {
    var cells = gridEl.children;
    var activeWeapon = activeWeaponId ? CFG.weapons[activeWeaponId] : null;
    var lockedTarget = lockedTargetId ? getUnitById(lockedTargetId) : null;

    // 1. Update ONLY CSS highlight classes on static terrain tiles (zero DOM innerHTML rebuilds!)
    for (var y = 0; y < GRID; y++) {
      for (var x = 0; x < GRID; x++) {
        var cell = cells[y * GRID + x];
        if (!cell) continue;
        var terr = getTerrainAt(x, y);
        var key = tileKey(x, y);
        var unit = getUnitAt(x, y);

        var cls = 'tile tile--' + terr.id;
        if (state === STATES.UNIT_SELECTED && reachableMap.has(key)) {
          var rNode = reachableMap.get(key);
          if (rNode && rNode.canStop) cls += ' is-move';
        }
        if (state === STATES.TARGETING && targetTiles.has(key)) {
          cls += (activeWeapon && activeWeapon.type === 'heal') ? ' is-heal' : ' is-attack';
        }
        if (unit && unit.id === selectedUnitId) {
          cls += ' is-selected';
        }
        if (lockedTarget && unit && unit.id === lockedTarget.id) {
          cls += ' is-target-locked';
        }
        if (cell.className !== cls) cell.className = cls;
      }
    }

    // 2. Smoothly update persistent GPU unit actors (never destroys/reloads <img>!)
    for (var i = 0; i < units.length; i++) {
      var u = units[i];
      var ref = unitActorMap[u.id];
      if (!ref) continue;

      var waitingExplosion = pendingBoardKOs.indexOf(u) !== -1;
      if (u.hp <= 0 && !waitingExplosion) {
        ref.actor.hidden = true;
        continue;
      }
      ref.actor.hidden = false;

      if (instantPos) ref.actor.classList.add('is-instant');
      ref.actor.style.transform = 'translate3d(' + (u.x * 100) + '%, ' + (u.y * 100) + '%, 0)';
      if (instantPos) {
        (function (el) {
          requestAnimationFrame(function () { el.classList.remove('is-instant'); });
        })(ref.actor);
      }

      var hpPct = Math.max(0, Math.min(100, Math.round((u.hp / u.maxHp) * 100)));
      ref.hpFill.style.width = hpPct + '%';
      ref.token.classList.toggle('is-acted', Boolean(u.acted));

      var spiritPip = '';
      if (u.buffs.doubleDmg) spiritPip = '🔥';
      else if (u.buffs.autoEvade) spiritPip = '💨';
      else if (u.buffs.sureHit) spiritPip = '👁️';
      if (spiritPip) {
        ref.spiritPip.textContent = spiritPip;
        ref.spiritPip.hidden = false;
      } else {
        ref.spiritPip.hidden = true;
      }
      ref.doneTag.hidden = !(u.acted && u.faction === 'player');
    }
  }

  function updateInspector() {
    var focusUnit = selectedUnitId ? getUnitById(selectedUnitId) : null;
    var tx = inspectedTile ? inspectedTile.x : 0;
    var ty = inspectedTile ? inspectedTile.y : 0;
    if (!focusUnit && inspectedTile) {
      focusUnit = getUnitAt(inspectedTile.x, inspectedTile.y);
    } else if (focusUnit) {
      tx = focusUnit.x;
      ty = focusUnit.y;
    }

    var terr = getTerrainAt(tx, ty);
    terrainChipEl.textContent = (terr.icon || '🏙️') + ' ' + terr.name;
    terrainDescEl.textContent = terr.desc;

    if (!focusUnit) {
      infoAvatarEl.className = 'avatar-box';
      infoAvatarEl.innerHTML = terr.icon || '🏙️';
      infoNameEl.textContent = terr.name + ' (' + tx + ',' + ty + ')';
      infoRoleEl.textContent = terr.passable ? ('移動消耗 ' + terr.cost) : '不可通行';
      infoBarsEl.hidden = true;
      infoStatsEl.textContent = '點選藍色我方貓咪開始移動、開精神指令或攻擊敵人';
      return;
    }

    infoAvatarEl.className = 'avatar-box' + (focusUnit.faction === 'enemy' ? ' is-enemy' : '');
    infoAvatarEl.innerHTML = renderPortraitHtml(focusUnit);
    infoNameEl.textContent = focusUnit.name;
    infoRoleEl.textContent = focusUnit.title;
    infoBarsEl.hidden = false;

    var hpPct = Math.max(0, Math.min(100, Math.round((focusUnit.hp / focusUnit.maxHp) * 100)));
    infoHpFillEl.className = 'bar-fill bar-hp' + (focusUnit.faction === 'enemy' ? ' is-enemy' : '');
    infoHpFillEl.style.width = hpPct + '%';
    infoHpValEl.textContent = focusUnit.hp + '/' + focusUnit.maxHp;

    if (focusUnit.faction === 'player') {
      infoSpWrapEl.hidden = false;
      var spPct = Math.max(0, Math.min(100, Math.round((focusUnit.sp / focusUnit.maxSp) * 100)));
      infoSpFillEl.style.width = spPct + '%';
      infoSpValEl.textContent = focusUnit.sp + '/' + focusUnit.maxSp;
    } else {
      infoSpWrapEl.hidden = true;
    }

    var buffTags = [];
    if (focusUnit.buffs.doubleDmg) buffTags.push('🔥炸毛×2');
    if (focusUnit.buffs.autoEvade) buffTags.push('💨貓步必閃');
    if (focusUnit.buffs.sureHit) buffTags.push('👁️必中');

    infoStatsEl.textContent =
      '移 ' + focusUnit.move + ' · 攻 ' + focusUnit.atk + ' · 防 ' + focusUnit.def + ' · 閃 ' + focusUnit.eva + '%' +
      (buffTags.length ? ' ｜ ' + buffTags.join(' ') : '');
  }

  /* ------------------------------------------------------------------------
     Action Menu & Spirit Commands Sub-Menu (ACTION_MENU)
     ------------------------------------------------------------------------ */
  function openActionMenu(unit) {
    actionTitleEl.textContent = unit.name + ' — 選擇行動';
    actionSpBadgeEl.textContent = 'SP ' + unit.sp + '/' + unit.maxSp;
    spiritPanelEl.hidden = true;
    actionGridEl.hidden = false;
    actionGridEl.innerHTML = '';

    // 1. Weapons (Attack or Heal)
    unit.weapons.forEach(function (wId) {
      var w = CFG.weapons[wId];
      if (!w) return;
      var rng = getEffectiveWeaponRange(unit, w);
      var targets = getValidTargetsForWeapon(unit, w);
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'act-btn ' + (w.type === 'heal' ? 'act-btn--heal' : 'act-btn--atk');
      btn.disabled = targets.length === 0;
      var rangeTxt = rng.min === rng.max ? (rng.max + '格') : (rng.min + '-' + rng.max + '格');
      if (rng.highBonus > 0) rangeTxt += ' (高地+1)';
      btn.innerHTML =
        '<span>' + w.icon + ' ' + w.name + '</span>' +
        '<small>' + (w.type === 'heal' ? ('回' + w.healPower + 'HP · ') : ('威力' + w.power + ' · ')) +
        rangeTxt + (targets.length ? ' · ' + targets.length + '目標' : ' · 無目標') + '</small>';
      btn.addEventListener('click', function () {
        unlockAudio();
        sfx.confirm();
        enterTargeting(unit, wId);
      });
      actionGridEl.appendChild(btn);
    });

    // 2. Spirit Commands Button (✨ 精神指令)
    var spBtn = document.createElement('button');
    spBtn.type = 'button';
    spBtn.className = 'act-btn act-btn--spirit';
    spBtn.innerHTML = '<span>✨ 精神指令</span><small>炸毛 / 貓步 / 回復</small>';
    spBtn.addEventListener('click', function () {
      unlockAudio();
      sfx.cursor();
      renderSpiritPanel(unit);
    });
    actionGridEl.appendChild(spBtn);

    // 3. Wait (🛡️ 待機)
    var waitBtn = document.createElement('button');
    waitBtn.type = 'button';
    waitBtn.className = 'act-btn';
    waitBtn.innerHTML = '<span>🛡️ 待機</span><small>結束呢隻貓本回合行動</small>';
    waitBtn.addEventListener('click', function () {
      unlockAudio();
      sfx.confirm();
      finishUnitTurn(unit);
    });
    actionGridEl.appendChild(waitBtn);

    // 4. Cancel / Undo Move (↩️ 取消)
    var cancelBtn = document.createElement('button');
    cancelBtn.type = 'button';
    cancelBtn.className = 'act-btn';
    cancelBtn.disabled = usedSpiritThisAction;
    cancelBtn.innerHTML =
      '<span>↩️ 取消移動</span>' +
      '<small>' + (usedSpiritThisAction ? '已施放精神不可退回' : '退回移動前位置') + '</small>';
    cancelBtn.addEventListener('click', function () {
      unlockAudio();
      sfx.cancel();
      if (preMovePos) {
        unit.x = preMovePos.x;
        unit.y = preMovePos.y;
      }
      preMovePos = null;
      selectPlayerUnit(unit);
    });
    actionGridEl.appendChild(cancelBtn);

    setToast(unit.name + '：請揀選行動或精神指令');
    setState(STATES.ACTION_MENU);
  }

  function renderSpiritPanel(unit) {
    actionGridEl.hidden = true;
    spiritPanelEl.hidden = false;
    spiritListEl.innerHTML = '';

    unit.spirits.forEach(function (spId) {
      var sp = CFG.spirits[spId];
      if (!sp) return;
      var alreadyOn = (
        (spId === 'fur' && unit.buffs.doubleDmg) ||
        (spId === 'step' && unit.buffs.autoEvade) ||
        (spId === 'stare' && unit.buffs.sureHit)
      );
      var fullHp = (spId === 'purr' && unit.hp >= unit.maxHp);
      var cantAfford = unit.sp < sp.spCost;

      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'spirit-btn' + (alreadyOn ? ' is-active' : '');
      btn.disabled = alreadyOn || fullHp || cantAfford;
      btn.innerHTML =
        '<strong><span>' + sp.icon + ' ' + sp.name + '</span><span>SP ' + sp.spCost + '</span></strong>' +
        '<small>' + (alreadyOn ? '✅ 已發動中' : (fullHp ? '體力已滿' : sp.desc)) + '</small>';
      btn.addEventListener('click', function () {
        unlockAudio();
        castSpirit(unit, sp);
      });
      spiritListEl.appendChild(btn);
    });
  }

  function castSpirit(unit, sp) {
    if (unit.sp < sp.spCost) return;
    unit.sp -= sp.spCost;
    usedSpiritThisAction = true;

    if (sp.id === 'fur') {
      unit.buffs.doubleDmg = true;
      sfx.spirit();
      setToast('🔥 ' + unit.name + ' 炸毛發動！下擊傷害 ×2！');
    } else if (sp.id === 'step') {
      unit.buffs.autoEvade = true;
      sfx.spirit();
      setToast('💨 ' + unit.name + ' 貓步發動！下次受擊必閃！');
    } else if (sp.id === 'stare') {
      unit.buffs.sureHit = true;
      sfx.spirit();
      setToast('👁️ ' + unit.name + ' 望住你發動！本回合必中！');
    } else if (sp.id === 'purr') {
      var healAmt = Math.round(unit.maxHp * 0.5);
      unit.hp = Math.min(unit.maxHp, unit.hp + healAmt);
      sfx.heal();
      setToast('💚 ' + unit.name + ' 呼嚕咕嚕！回復 ' + healAmt + ' HP！');
    }

    renderBoard();
    openActionMenu(unit);
  }

  /* ------------------------------------------------------------------------
     Targeting State (TARGETING)
     ------------------------------------------------------------------------ */
  function enterTargeting(unit, weaponId) {
    var weapon = CFG.weapons[weaponId];
    activeWeaponId = weaponId;
    lockedTargetId = null;
    targetTiles = computeWeaponTargetTiles(unit, weapon);

    targetTitleEl.textContent = weapon.icon + ' ' + weapon.name + (weapon.type === 'heal' ? ' — 揀隊友' : ' — 揀目標');
    targetHintEl.textContent = weapon.type === 'heal'
      ? '點選綠格入面嘅我方隊友開罐罐回血！'
      : '點選紅格入面嘅敵人查看命中同傷害！';
    targetPreviewEl.hidden = true;

    // Auto-select if there is only 1 valid target for smoother mobile play
    var valid = getValidTargetsForWeapon(unit, weapon);
    setState(STATES.TARGETING);
    if (valid.length === 1) {
      lockTarget(unit, valid[0]);
    }
  }

  function lockTarget(attacker, target) {
    var weapon = CFG.weapons[activeWeaponId];
    lockedTargetId = target.id;
    targetPreviewEl.hidden = false;

    if (weapon.type === 'heal') {
      targetPreviewNumsEl.innerHTML =
        '目標：<strong>' + target.name + '</strong><br>' +
        '回復 +' + weapon.healPower + ' HP · +' + (weapon.spRestore || 0) + ' SP';
      btnConfirmTarget.textContent = '🥫 開罐罐！';
    } else {
      var fc = calcCombatForecast(attacker, target, weapon, 'counter');
      var counterW = pickBestCounterWeapon(target, attacker);
      targetPreviewNumsEl.innerHTML =
        '目標：<strong>' + target.name + '</strong>（' + fc.defTerr.name + '）<br>' +
        '命中 <strong>' + fc.hitRate + '%</strong> · 傷害 <strong>' + fc.damage + '</strong>' +
        (fc.isDouble ? ' 🔥×2' : '') + (counterW ? ' · 敵可反擊' : ' · 無反擊');
      btnConfirmTarget.textContent = '⚔️ 確認攻擊！';
    }
    renderBoard();
  }

  /* ------------------------------------------------------------------------
     SRW Split-Screen Combat Cut-In Overlay (COMBAT_ANIM)
     ------------------------------------------------------------------------ */
  function setupCombatSplitUi(leftUnit, rightUnit) {
    cbLeftPortraitEl.innerHTML = renderPortraitHtml(leftUnit);
    cbLeftNameEl.textContent = leftUnit.name;
    cbLeftHpFillEl.style.width = Math.max(0, Math.round((leftUnit.hp / leftUnit.maxHp) * 100)) + '%';
    cbLeftHpTextEl.textContent = leftUnit.hp + ' / ' + leftUnit.maxHp;
    cbLeftSpiritsEl.textContent = formatUnitBuffLine(leftUnit);
    cbLeftPopEl.className = 'cb-pop';
    cbLeftPopEl.textContent = '';

    cbRightPortraitEl.innerHTML = renderPortraitHtml(rightUnit);
    cbRightNameEl.textContent = rightUnit.name;
    cbRightHpFillEl.style.width = Math.max(0, Math.round((rightUnit.hp / rightUnit.maxHp) * 100)) + '%';
    cbRightHpTextEl.textContent = rightUnit.hp + ' / ' + rightUnit.maxHp;
    cbRightSpiritsEl.textContent = formatUnitBuffLine(rightUnit);
    cbRightPopEl.className = 'cb-pop';
    cbRightPopEl.textContent = '';

    combatLeftEl.className = 'combat-fighter fighter-left';
    combatRightEl.className = 'combat-fighter fighter-right';
    var oldBooms = combatStageEl.querySelectorAll('.cb-boom');
    for (var b = 0; b < oldBooms.length; b++) {
      if (oldBooms[b].parentNode) oldBooms[b].parentNode.removeChild(oldBooms[b]);
    }
    combatStageEl.classList.remove('is-shake', 'is-big-shake');
    combatFxLayerEl.className = 'combat-fx-layer';
  }

  function formatUnitBuffLine(u) {
    var arr = [];
    if (u.buffs.doubleDmg) arr.push('🔥炸毛×2');
    if (u.buffs.autoEvade) arr.push('💨貓步');
    if (u.buffs.sureHit) arr.push('👁️必中');
    return arr.join(' ');
  }

  async function playSingleStrike(attacker, defender, weapon, defChoice, labelPrefix) {
    var attackerIsPlayer = attacker.faction === 'player';
    var leftUnit = attackerIsPlayer ? attacker : defender;
    var rightUnit = attackerIsPlayer ? defender : attacker;
    setupCombatSplitUi(leftUnit, rightUnit);

    var fc = calcCombatForecast(attacker, defender, weapon, defChoice);
    var defLabel = defChoice === 'guard' ? '【防禦】' : (defChoice === 'evade' ? '【迴避】' : '');
    combatBannerEl.textContent = (labelPrefix || '') + weapon.icon + ' ' + weapon.name + (fc.isDouble ? ' 🔥炸毛×2！' : '！');
    combatHitInfoEl.textContent = '命中率 ' + fc.hitRate + '% ' + defLabel;
    combatResultInfoEl.textContent = attacker.name + ' 突擊！';

    await delayMs(260);

    // Lunge animation
    if (attackerIsPlayer) combatLeftEl.classList.add('is-lunging-right');
    else combatRightEl.classList.add('is-lunging-left');

    await delayMs(180);

    // Roll hit & consume one-shot spirits
    var roll = Math.random() * 100;
    var didHit = fc.hitRate >= 100 ? true : (fc.hitRate <= 0 ? false : roll < fc.hitRate);
    var usedAutoEvade = defender.buffs.autoEvade;
    if (attacker.buffs.doubleDmg) attacker.buffs.doubleDmg = false;
    if (defender.buffs.autoEvade) defender.buffs.autoEvade = false;

    var popEl = attackerIsPlayer ? cbRightPopEl : cbLeftPopEl;
    var defEl = attackerIsPlayer ? combatRightEl : combatLeftEl;
    var hpFillEl = attackerIsPlayer ? cbRightHpFillEl : cbLeftHpFillEl;
    var hpTextEl = attackerIsPlayer ? cbRightHpTextEl : cbLeftHpTextEl;

    if (didHit) {
      defender.hp = Math.max(0, defender.hp - fc.damage);
      sfx.hit(fc.isDouble);
      combatStageEl.classList.add('is-shake');
      combatFxLayerEl.className = 'combat-fx-layer flash-hit';
      popEl.textContent = '-' + fc.damage + (fc.isDouble ? '!!' : '');
      popEl.className = 'cb-pop is-show';
      hpFillEl.style.width = Math.max(0, Math.round((defender.hp / defender.maxHp) * 100)) + '%';
      hpTextEl.textContent = defender.hp + ' / ' + defender.maxHp;
      combatResultInfoEl.textContent = defender.hp <= 0
        ? ('💥 ' + defender.name + ' 擊破大爆炸！')
        : ('造成 ' + fc.damage + ' 點傷害！');
      if (defender.hp <= 0) {
        if (pendingBoardKOs.indexOf(defender) === -1) pendingBoardKOs.push(defender);
        await delayMs(240);
        sfx.ko();
        combatStageEl.classList.remove('is-shake');
        void combatStageEl.offsetWidth;
        combatStageEl.classList.add('is-big-shake');
        defEl.classList.add('is-exploding');
        defEl.appendChild(createExplosionEl('cb-boom'));
        combatFxLayerEl.className = 'combat-fx-layer';
        void combatFxLayerEl.offsetWidth;
        combatFxLayerEl.className = 'combat-fx-layer flash-hit';
        await delayMs(580);
      }
    } else {
      sfx.miss();
      defEl.classList.add('is-dodging');
      popEl.textContent = usedAutoEvade ? '💨 貓步必閃!' : 'MISS!';
      popEl.className = 'cb-pop is-miss is-show';
      combatResultInfoEl.textContent = usedAutoEvade
        ? (defender.name + ' 華麗貓步閃開！')
        : (defender.name + ' 敏捷閃避！');
    }

    await delayMs(680);
  }

  async function runHealCutIn(healer, ally, weapon) {
    setState(STATES.COMBAT_ANIM);
    combatOverlayEl.hidden = false;

    setupCombatSplitUi(healer, ally);
    combatRightEl.querySelector('.fighter-tag').textContent = '友軍';
    combatRightEl.querySelector('.fighter-tag').classList.remove('tag-enemy');
    cbRightHpFillEl.classList.remove('fill-enemy');

    combatBannerEl.textContent = weapon.icon + ' ' + weapon.name + '！應援補給！';
    combatHitInfoEl.textContent = '必定成功';
    combatResultInfoEl.textContent = healer.name + ' 打開香噴噴魚罐罐！';

    await delayMs(240);
    combatLeftEl.classList.add('is-lunging-right');
    await delayMs(160);

    var beforeHp = ally.hp;
    ally.hp = Math.min(ally.maxHp, ally.hp + weapon.healPower);
    var gainedHp = ally.hp - beforeHp;
    if (weapon.spRestore) {
      ally.sp = Math.min(ally.maxSp, ally.sp + weapon.spRestore);
    }

    sfx.heal();
    combatFxLayerEl.className = 'combat-fx-layer flash-heal';
    cbRightPopEl.textContent = '+' + gainedHp + ' HP!';
    cbRightPopEl.className = 'cb-pop is-heal is-show';
    cbRightHpFillEl.style.width = Math.round((ally.hp / ally.maxHp) * 100) + '%';
    cbRightHpTextEl.textContent = ally.hp + ' / ' + ally.maxHp;
    combatResultInfoEl.textContent = ally.name + ' 回復 ' + gainedHp + ' HP / +' + (weapon.spRestore || 0) + ' SP！';

    await delayMs(820);

    // Restore enemy right-side tag class
    combatRightEl.querySelector('.fighter-tag').textContent = '敵方';
    combatRightEl.querySelector('.fighter-tag').classList.add('tag-enemy');
    cbRightHpFillEl.classList.add('fill-enemy');
    combatOverlayEl.hidden = true;
  }

  async function executePlayerAction(unit, target, weaponId) {
    var weapon = CFG.weapons[weaponId];
    activeWeaponId = null;
    lockedTargetId = null;
    targetTiles = new Set();

    if (weapon.type === 'heal') {
      await runHealCutIn(unit, target, weapon);
      finishUnitTurn(unit);
      return;
    }

    setState(STATES.COMBAT_ANIM);
    combatOverlayEl.hidden = false;

    // 1. Player strikes first
    await playSingleStrike(unit, target, weapon, 'counter', '');

    // 2. If enemy survives and can counter-attack, enemy counters!
    if (target.hp > 0 && unit.hp > 0) {
      var counterW = pickBestCounterWeapon(target, unit);
      if (counterW) {
        await playSingleStrike(target, unit, counterW, 'counter', '敵方反擊！');
      }
    }

    combatOverlayEl.hidden = true;
    renderBoard();
    await playPendingBoardExplosions();
    if (checkVictoryOrDefeat()) return;
    finishUnitTurn(unit);
  }

  /* ------------------------------------------------------------------------
     Step-by-Step Smooth GPU Movement Animation (MOVING — Zero Flicker!)
     ------------------------------------------------------------------------ */
  async function animateUnitMove(unit, path) {
    setState(STATES.MOVING);
    var ref = unitActorMap[unit.id];
    for (var i = 1; i < path.length; i++) {
      unit.x = path[i].x;
      unit.y = path[i].y;
      sfx.step();
      if (ref) {
        ref.actor.classList.remove('is-stepping');
        void ref.actor.offsetWidth;
        ref.actor.classList.add('is-stepping');
      }
      renderBoard();
      await delayMs(135);
    }
    if (ref) ref.actor.classList.remove('is-stepping');
  }

  function selectPlayerUnit(unit) {
    selectedUnitId = unit.id;
    inspectedTile = { x: unit.x, y: unit.y };
    preMovePos = { x: unit.x, y: unit.y };
    usedSpiritThisAction = false;
    var reach = computeReachableTiles(unit);
    reachableMap = reach.nodes;
    setToast(unit.name + '：點藍格移動，或再點自己原地行動');
    setState(STATES.UNIT_SELECTED);
  }

  function finishUnitTurn(unit) {
    unit.acted = true;
    selectedUnitId = null;
    preMovePos = null;
    usedSpiritThisAction = false;
    reachableMap = new Map();
    targetTiles = new Set();
    activeWeaponId = null;
    lockedTargetId = null;

    if (checkVictoryOrDefeat()) return;

    // Auto-start Enemy Phase if all living player cats have acted
    var readyPlayers = getLivingUnits('player').filter(function (u) { return !u.acted; });
    if (readyPlayers.length === 0) {
      startEnemyPhase();
    } else {
      setToast('尚有 ' + readyPlayers.length + ' 隻貓咪可行動');
      setState(STATES.IDLE);
    }
  }

  /* ------------------------------------------------------------------------
     Enemy Phase AI + Player Defense 3-Choice Prompt (反擊 / 防禦 / 迴避)
     ------------------------------------------------------------------------ */
  function showPhaseBanner(sub, main, isEnemy) {
    phaseBannerSubEl.textContent = sub;
    phaseBannerMainEl.textContent = main;
    phaseBannerEl.classList.toggle('is-enemy', Boolean(isEnemy));
    phaseBannerEl.hidden = false;
    sfx.phase(!isEnemy);
    return delayMs(860).then(function () {
      phaseBannerEl.hidden = true;
    });
  }

  function promptDefenseChoice(enemy, defender, weapon) {
    return new Promise(function (resolve) {
      pendingDefenseResolve = resolve;
      var fc = calcCombatForecast(enemy, defender, weapon, 'counter');
      var counterW = pickBestCounterWeapon(defender, enemy);

      defTitleEl.textContent = enemy.name + ' 襲擊 ' + defender.name + '！';
      defAttackerAvatarEl.innerHTML = renderPortraitHtml(enemy);
      defAttackerNameEl.textContent = enemy.name;
      defAttackerWeaponEl.textContent = weapon.icon + ' ' + weapon.name;
      defDefenderAvatarEl.innerHTML = renderPortraitHtml(defender);
      defDefenderNameEl.textContent = defender.name;
      defDefenderHpEl.textContent = 'HP ' + defender.hp + '/' + defender.maxHp;

      defForecastEl.textContent =
        '預估命中 ' + fc.hitRate + '% · 預估傷害 ' + fc.damage +
        '（' + fc.defTerr.name + (fc.defTerr.avoid > 0 ? ' 迴+' + fc.defTerr.avoid + '%' : '') + '）';

      defSpiritNoteEl.hidden = !defender.buffs.autoEvade;
      btnDefCounter.disabled = !counterW;
      var counterTitleEl = btnDefCounter.querySelector('strong');
      if (counterTitleEl) counterTitleEl.textContent = counterW ? '⚔️ 反擊' : '🚫 無法反擊';
      defCounterSubEl.textContent = counterW
        ? (counterW.icon + ' ' + counterW.name + ' 反打')
        : '射程外無法反擊';

      setState(STATES.DEFENSE_CHOICE);
      defenseModalEl.hidden = false;
      sfx.cursor();
    });
  }

  function resolveDefenseChoice(choice) {
    if (state !== STATES.DEFENSE_CHOICE || !pendingDefenseResolve) return;
    unlockAudio();
    sfx.confirm();
    defenseModalEl.hidden = true;
    var fn = pendingDefenseResolve;
    pendingDefenseResolve = null;
    fn(choice);
  }

  async function startEnemyPhase() {
    selectedUnitId = null;
    reachableMap = new Map();
    targetTiles = new Set();
    setState(STATES.ENEMY_PHASE);
    setToast('敵方巷仔惡霸行動中…');
    await showPhaseBanner('第 ' + turn + ' 回合', '敵方回合開始！', true);

    var enemies = getLivingUnits('enemy');
    for (var i = 0; i < enemies.length; i++) {
      var enemy = enemies[i];
      if (enemy.hp <= 0) continue;
      var players = getLivingUnits('player');
      if (players.length === 0) break;

      selectedUnitId = enemy.id;
      inspectedTile = { x: enemy.x, y: enemy.y };
      renderBoard();
      updateInspector();
      await delayMs(260);

      var reach = computeReachableTiles(enemy);
      var weapon = CFG.weapons[enemy.weapons[0]];

      // Evaluate all reachable stoppable tiles to find the best attack opportunity
      var bestAttack = null;
      reach.nodes.forEach(function (node) {
        if (!node.canStop) return;
        var terr = getTerrainAt(node.x, node.y);
        var maxR = weapon.maxRange + (terr.rangeBonus || 0);
        players.forEach(function (pl) {
          var dist = manhattan(node.x, node.y, pl.x, pl.y);
          if (dist >= weapon.minRange && dist <= maxR) {
            // Prefer finishing off low-HP targets + taking cover tiles
            var score = (200 - pl.hp) + (terr.def || 0) * 0.8 + (terr.avoid || 0) * 0.6;
            if (!bestAttack || score > bestAttack.score) {
              bestAttack = { x: node.x, y: node.y, target: pl, score: score };
            }
          }
        });
      });

      if (bestAttack) {
        var atkPath = extractMovePath(reach, bestAttack.x, bestAttack.y);
        if (atkPath.length > 1) {
          await animateUnitMove(enemy, atkPath);
          setState(STATES.ENEMY_PHASE);
        }
        // Prompt Player for Defense 3-Choice (反擊 / 防禦 / 迴避)!
        var defChoice = await promptDefenseChoice(enemy, bestAttack.target, weapon);

        setState(STATES.COMBAT_ANIM);
        combatOverlayEl.hidden = false;
        await playSingleStrike(enemy, bestAttack.target, weapon, defChoice, '敵方襲擊！');

        if (defChoice === 'counter' && bestAttack.target.hp > 0 && enemy.hp > 0) {
          var counterW = pickBestCounterWeapon(bestAttack.target, enemy);
          if (counterW) {
            await playSingleStrike(bestAttack.target, enemy, counterW, 'counter', '我方反擊！');
          }
        }
        combatOverlayEl.hidden = true;
        renderBoard();
        await playPendingBoardExplosions();
        if (checkVictoryOrDefeat()) return;
        setState(STATES.ENEMY_PHASE);
      } else {
        // Move closer to nearest player cat
        var bestMove = null;
        reach.nodes.forEach(function (node) {
          if (!node.canStop) return;
          var minDist = 999;
          players.forEach(function (pl) {
            var d = manhattan(node.x, node.y, pl.x, pl.y);
            if (d < minDist) minDist = d;
          });
          var terr = getTerrainAt(node.x, node.y);
          var score = -minDist * 10 + (terr.def || 0) * 0.25 + (terr.avoid || 0) * 0.2;
          if (!bestMove || score > bestMove.score) {
            bestMove = { x: node.x, y: node.y, score: score };
          }
        });
        if (bestMove && (bestMove.x !== enemy.x || bestMove.y !== enemy.y)) {
          var movePath = extractMovePath(reach, bestMove.x, bestMove.y);
          await animateUnitMove(enemy, movePath);
          setState(STATES.ENEMY_PHASE);
        }
      }

      enemy.acted = true;
      await delayMs(200);
    }

    if (checkVictoryOrDefeat()) return;
    startNextPlayerTurn();
  }

  async function startNextPlayerTurn() {
    turn += 1;
    units.forEach(function (u) {
      if (u.hp <= 0) return;
      u.acted = false;
      u.buffs.sureHit = false;
      if (u.faction === 'player') {
        u.sp = Math.min(u.maxSp, u.sp + 5);
      }
    });
    selectedUnitId = null;
    setState(STATES.IDLE);
    saveGame(true);
    setToast('第 ' + turn + ' 回合：全體回復 +5 SP！點選我方貓咪行動');
    await showPhaseBanner('第 ' + turn + ' 回合', '我方回合開始！', false);
  }

  function checkVictoryOrDefeat() {
    var alivePlayers = getLivingUnits('player');
    var aliveEnemies = getLivingUnits('enemy');
    if (aliveEnemies.length === 0) {
      setState(STATES.VICTORY);
      sfx.victory();
      resBadgeEl.textContent = '🏆 關卡過關 STAGE CLEAR';
      resTitleEl.textContent = '我方大勝！守護後巷罐罐！';
      resDescEl.textContent = '共用 ' + turn + ' 回合擊退全部巷仔惡霸，我方存活 ' + alivePlayers.length + ' 隻貓咪！';
      resultModalEl.hidden = false;
      return true;
    }
    if (alivePlayers.length === 0) {
      setState(STATES.DEFEAT);
      sfx.defeat();
      resBadgeEl.textContent = '💀 戰敗 DEFEAT';
      resTitleEl.textContent = '我方貓隊全滅…';
      resDescEl.textContent = '善用紙皮箱掩體（迴避+20%）同「貓步」「呼嚕咕嚕」再挑戰！';
      resultModalEl.hidden = false;
      return true;
    }
    return false;
  }

  /* ------------------------------------------------------------------------
     Tile Click Dispatcher (Strictly Controlled by FSM)
     ------------------------------------------------------------------------ */
  function handleTileClick(x, y) {
    unlockAudio();
    var key = tileKey(x, y);
    var clickedUnit = getUnitAt(x, y);

    if (state === STATES.IDLE) {
      inspectedTile = { x: x, y: y };
      if (clickedUnit && clickedUnit.faction === 'player' && !clickedUnit.acted) {
        sfx.select ? sfx.select() : sfx.cursor();
        selectPlayerUnit(clickedUnit);
      } else {
        sfx.cursor();
        selectedUnitId = clickedUnit ? clickedUnit.id : null;
        renderBoard();
        updateInspector();
      }
      return;
    }

    if (state === STATES.UNIT_SELECTED) {
      var unit = getUnitById(selectedUnitId);
      if (!unit) { setState(STATES.IDLE); return; }

      // Tap same unit -> stay in place & open Action Menu
      if (x === unit.x && y === unit.y) {
        sfx.confirm();
        openActionMenu(unit);
        return;
      }

      // Tap reachable blue tile -> step smoothly then open Action Menu
      if (reachableMap.has(key) && reachableMap.get(key).canStop) {
        sfx.confirm();
        var path = extractMovePath({ nodes: reachableMap }, x, y);
        animateUnitMove(unit, path).then(function () {
          openActionMenu(unit);
        });
        return;
      }

      // Tap another ready player cat -> switch selection smoothly
      if (clickedUnit && clickedUnit.faction === 'player' && !clickedUnit.acted) {
        sfx.cursor();
        selectPlayerUnit(clickedUnit);
        return;
      }

      // Tap elsewhere -> cancel selection cleanly
      sfx.cancel();
      selectedUnitId = null;
      reachableMap = new Map();
      inspectedTile = { x: x, y: y };
      setToast('已取消選取');
      setState(STATES.IDLE);
      return;
    }

    if (state === STATES.TARGETING) {
      var activeUnit = getUnitById(selectedUnitId);
      var weapon = CFG.weapons[activeWeaponId];
      if (!activeUnit || !weapon) { setState(STATES.IDLE); return; }

      if (targetTiles.has(key) && clickedUnit) {
        var validTarget = weapon.type === 'heal'
          ? (clickedUnit.faction === activeUnit.faction && clickedUnit.id !== activeUnit.id)
          : (clickedUnit.faction !== activeUnit.faction);
        if (validTarget) {
          // Second tap on already-locked target immediately executes!
          if (lockedTargetId === clickedUnit.id) {
            sfx.confirm();
            executePlayerAction(activeUnit, clickedUnit, activeWeaponId);
          } else {
            sfx.cursor();
            lockTarget(activeUnit, clickedUnit);
          }
          return;
        }
      }
      sfx.cancel();
      return;
    }
  }

  /* ------------------------------------------------------------------------
     Event Wiring
     ------------------------------------------------------------------------ */
  gridEl.addEventListener('click', function (e) {
    var cell = e.target && e.target.closest ? e.target.closest('.tile') : null;
    if (!cell) return;
    handleTileClick(Number(cell.dataset.x), Number(cell.dataset.y));
  });

  btnCloseSpirit.addEventListener('click', function () {
    unlockAudio();
    sfx.cancel();
    spiritPanelEl.hidden = true;
    actionGridEl.hidden = false;
  });

  btnCancelTarget.addEventListener('click', function () {
    unlockAudio();
    sfx.cancel();
    activeWeaponId = null;
    lockedTargetId = null;
    targetTiles = new Set();
    var unit = getUnitById(selectedUnitId);
    if (unit) openActionMenu(unit);
    else setState(STATES.IDLE);
  });

  btnConfirmTarget.addEventListener('click', function () {
    if (state !== STATES.TARGETING) return;
    unlockAudio();
    var unit = getUnitById(selectedUnitId);
    var target = getUnitById(lockedTargetId);
    if (unit && target && activeWeaponId) {
      sfx.confirm();
      executePlayerAction(unit, target, activeWeaponId);
    }
  });

  btnDefCounter.addEventListener('click', function () { resolveDefenseChoice('counter'); });
  btnDefGuard.addEventListener('click', function () { resolveDefenseChoice('guard'); });
  btnDefEvade.addEventListener('click', function () { resolveDefenseChoice('evade'); });

  btnEndTurn.addEventListener('click', function () {
    if (state !== STATES.IDLE && state !== STATES.UNIT_SELECTED && state !== STATES.ACTION_MENU) return;
    unlockAudio();
    sfx.confirm();
    // If mid-move undo hadn't been confirmed, commit current tile or end cleanly
    startEnemyPhase();
  });

  btnSave.addEventListener('click', function () {
    unlockAudio();
    saveGame(false);
  });

  btnLoad.addEventListener('click', function () {
    unlockAudio();
    loadGame();
  });

  btnSound.addEventListener('click', function () {
    muted = !muted;
    btnSound.textContent = muted ? '🔇' : '🔊';
    if (!muted) { unlockAudio(); sfx.cursor(); }
  });

  btnRestart.addEventListener('click', function () {
    unlockAudio();
    sfx.confirm();
    startNewStage(0);
  });

  // Prevent iOS Safari pinch-zoom & accidental double-tap zoom across all tiles/buttons
  document.addEventListener('gesturestart', function (e) { e.preventDefault(); });
  document.addEventListener('gesturechange', function (e) { e.preventDefault(); });
  document.addEventListener('gestureend', function (e) { e.preventDefault(); });
  document.addEventListener('dblclick', function (e) { e.preventDefault(); }, { passive: false });
  document.addEventListener('contextmenu', function (e) { e.preventDefault(); });

  // Expose lightweight debug handle for automated verification if needed
  window.__CAT_WARS__ = {
    getState: function () { return state; },
    getTurn: function () { return turn; },
    getUnits: function () { return units; },
    computeReachableTiles: computeReachableTiles,
    computeWeaponTargetTiles: computeWeaponTargetTiles,
    calcCombatForecast: calcCombatForecast
  };

  buildGridDom();
  startNewStage(0);
})();
