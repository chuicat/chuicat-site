/* ==========================================================================
   《90s 經典街機格鬥》 — 60FPS 主引擎
   選角 → 世界地圖定位 → 眼神橫條特寫 → VS 對峙 → ROUND/FIGHT → 實戰 → 慢動作 K.O.
   ========================================================================== */

import { GAME, STATE, ATTACK_DATA, FIGHTERS, STAGES } from './config.js';
import { ArcadeAudio } from './audio.js';
import { SpriteSheetAtlas, drawFighterPortrait, drawEyeStrip } from './sprites.js';
import { drawParallaxStage } from './stages.js';
import { Fighter, rectIntersects } from './fighter.js';
import { FighterAI, createEmptyInput } from './ai.js';

const SCENE = {
  SELECT: 'SELECT',
  MAP_FLY: 'MAP_FLY',
  VS_EYES: 'VS_EYES',
  VS_FACEOFF: 'VS_FACEOFF',
  ROUND_INTRO: 'ROUND_INTRO',
  FIGHT: 'FIGHT',
  KO_SLOWMO: 'KO_SLOWMO',
  MATCH_OVER: 'MATCH_OVER',
};

export class ArcadeFighterGame {
  constructor(canvas, ui = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.ui = ui;

    this.audio = new ArcadeAudio();
    this.ai = new FighterAI('easy');

    // Pre-build Sprite Sheet Atlases (JSON + procedural sheet; auto-loads HD sheet if configured)
    this.atlases = {};
    FIGHTERS.forEach((f) => {
      this.atlases[f.id] = new SpriteSheetAtlas(f);
    });

    this.scene = SCENE.SELECT;
    this.sceneTimer = 0;
    this.clock = 0;
    this.debugHitboxes = GAME.DEBUG_DEFAULT;

    // Selection & Match state
    this.p1Idx = 0;
    this.p2Idx = 1;
    this.stage = STAGES[FIGHTERS[this.p2Idx].stageId];
    this.roundNum = 1;
    this.p1Wins = 0;
    this.p2Wins = 0;
    this.p1Score = 0;
    this.roundTimer = GAME.ROUND_SECONDS;
    this.koBannerText = 'K.O.';
    this.roundWinner = -1; // 0 = P1, 1 = P2, 2 = DRAW

    // Combat runtime state
    this.p1 = null;
    this.p2 = null;
    this.projectiles = [];
    this.sparks = [];
    this.floaters = [];
    this.hitstopTimer = 0;
    this.shakeTimer = 0;
    this.shakeIntensity = 0;
    this.koFlashAlpha = 0;
    this.excitement = 0;
    this.camX = (GAME.WORLD_W - GAME.VIEW_W) * 0.5;

    // Input state (Keyboard + Virtual Pad unified)
    this.held = { left: false, right: false, up: false, down: false };
    this.touchHeld = { left: false, right: false, up: false, down: false };
    this.justPressed = { lp: false, hp: false, lk: false, hk: false, proj: false, rush: false };

    this.accum = 0;
    this.lastTime = 0;
    this.running = false;
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.lastTime = typeof performance !== 'undefined' ? performance.now() : 0;
    const tick = (now) => {
      if (!this.running) return;
      requestAnimationFrame(tick);
      const rawDt = Math.min(0.05, Math.max(0, (now - this.lastTime) / 1000));
      this.lastTime = now;
      this.update(rawDt);
      this.render();
    };
    requestAnimationFrame(tick);
  }

  stop() {
    this.running = false;
  }

  setDifficulty(mode) {
    this.ai.setDifficulty(mode);
  }

  toggleDebug() {
    this.debugHitboxes = !this.debugHitboxes;
    return this.debugHitboxes;
  }

  toggleSound() {
    this.audio.setEnabled(!this.audio.enabled);
    if (this.audio.enabled) this.audio.play('cursor');
    return this.audio.enabled;
  }

  goToSelect() {
    this.audio.play('cursor');
    this.scene = SCENE.SELECT;
    this.sceneTimer = 0;
    this.projectiles = [];
    this.sparks = [];
    this.floaters = [];
    this.syncOverlayUI();
  }

  selectFighter(index) {
    if (index < 0 || index >= FIGHTERS.length) return;
    this.p1Idx = index;
    // Automatically pick a distinct rival (next fighter in roster)
    this.p2Idx = (index + 1) % FIGHTERS.length;
    this.audio.play('cursor');
    this.syncOverlayUI();
  }

  cycleOpponent(delta = 1) {
    let next = (this.p2Idx + delta + FIGHTERS.length) % FIGHTERS.length;
    if (next === this.p1Idx) {
      next = (next + delta + FIGHTERS.length) % FIGHTERS.length;
    }
    this.p2Idx = next;
    this.audio.play('cursor');
    this.syncOverlayUI();
  }

  confirmMatchStart() {
    this.audio.unlock();
    this.audio.play('confirm');
    const p1Spec = FIGHTERS[this.p1Idx];
    const p2Spec = FIGHTERS[this.p2Idx];
    this.stage = STAGES[p2Spec.stageId] || STAGES.kowloon;

    this.roundNum = 1;
    this.p1Wins = 0;
    this.p2Wins = 0;
    this.p1Score = 0;

    this.p1 = new Fighter(0, p1Spec, this.atlases[p1Spec.id], GAME.WORLD_W * 0.5 - 160, 1);
    this.p2 = new Fighter(1, p2Spec, this.atlases[p2Spec.id], GAME.WORLD_W * 0.5 + 160, -1);

    this.scene = SCENE.MAP_FLY;
    this.sceneTimer = 0;
    this.syncOverlayUI();
  }

  startRematch() {
    this.audio.play('confirm');
    this.roundNum = 1;
    this.p1Wins = 0;
    this.p2Wins = 0;
    this.p1Score = 0;
    this.beginRound();
  }

  beginRound() {
    const center = GAME.WORLD_W * 0.5;
    this.p1.reset(center - 165, 1);
    this.p2.reset(center + 165, -1);
    this.ai.reset();
    this.projectiles = [];
    this.sparks = [];
    this.floaters = [];
    this.roundTimer = GAME.ROUND_SECONDS;
    this.hitstopTimer = 0;
    this.shakeTimer = 0;
    this.koFlashAlpha = 0;
    this.excitement = 0.15;
    this.camX = center - GAME.VIEW_W * 0.5;
    this.roundWinner = -1;
    this.scene = SCENE.ROUND_INTRO;
    this.sceneTimer = 0;
    this.roundVoicePlayed = false;
    this.fightVoicePlayed = false;
    this.syncOverlayUI();
  }

  syncOverlayUI() {
    if (this.ui && typeof this.ui.onSceneChange === 'function') {
      this.ui.onSceneChange({
        scene: this.scene,
        p1: FIGHTERS[this.p1Idx],
        p2: FIGHTERS[this.p2Idx],
        p1Wins: this.p1Wins,
        p2Wins: this.p2Wins,
        p1Score: this.p1Score,
        winner: this.p1Wins >= GAME.ROUNDS_TO_WIN ? 0 : 1,
      });
    }
  }

  // Trigger discrete attack press (from keyboard or mobile virtual button)
  pressAction(action) {
    this.audio.unlock();
    if (this.scene === SCENE.SELECT) {
      if (action === 'lp' || action === 'hp' || action === 'proj' || action === 'rush') {
        this.confirmMatchStart();
      }
      return;
    }
    if (this.scene === SCENE.MAP_FLY || this.scene === SCENE.VS_EYES || this.scene === SCENE.VS_FACEOFF) {
      // Allow impatient players to skip cutscene on button press after 0.45s
      if (this.sceneTimer > 0.45) {
        if (this.scene === SCENE.MAP_FLY) {
          this.scene = SCENE.VS_EYES;
          this.sceneTimer = 0;
          this.audio.play('vsFlash');
        } else if (this.scene === SCENE.VS_EYES) {
          this.scene = SCENE.VS_FACEOFF;
          this.sceneTimer = 0;
        } else {
          this.beginRound();
        }
        this.syncOverlayUI();
      }
      return;
    }
    if (this.scene === SCENE.MATCH_OVER && this.sceneTimer > 0.6) {
      this.startRematch();
      return;
    }
    if (action in this.justPressed) {
      this.justPressed[action] = true;
    }
  }

  consumePlayerInput() {
    const inp = {
      left: this.held.left || this.touchHeld.left,
      right: this.held.right || this.touchHeld.right,
      up: this.held.up || this.touchHeld.up,
      down: this.held.down || this.touchHeld.down,
      justLP: this.justPressed.lp,
      justHP: this.justPressed.hp,
      justLK: this.justPressed.lk,
      justHK: this.justPressed.hk,
      justProj: this.justPressed.proj,
      justRush: this.justPressed.rush,
    };
    this.justPressed.lp = false;
    this.justPressed.hp = false;
    this.justPressed.lk = false;
    this.justPressed.hk = false;
    this.justPressed.proj = false;
    this.justPressed.rush = false;
    return inp;
  }

  /* ------------------------------------------------------------------------
     Fixed-Timestep 60FPS Update Loop
     ------------------------------------------------------------------------ */
  update(rawDt) {
    this.clock += rawDt;
    this.accum += rawDt;
    const stepDt = GAME.FIXED_DT;
    let safety = 0;
    while (this.accum >= stepDt && safety < 5) {
      this.fixedUpdate(stepDt);
      this.accum -= stepDt;
      safety++;
    }
  }

  fixedUpdate(dt) {
    this.sceneTimer += dt;
    if (this.shakeTimer > 0) this.shakeTimer = Math.max(0, this.shakeTimer - dt);
    if (this.koFlashAlpha > 0) this.koFlashAlpha = Math.max(0, this.koFlashAlpha - dt * 2.4);
    this.excitement = Math.max(0.1, this.excitement - dt * 0.25);

    // Update particles & floaters even during hitstop/slowmo for crisp visual pop
    this.updateSparks(dt);

    if (this.scene === SCENE.SELECT) return;

    if (this.scene === SCENE.MAP_FLY) {
      if (this.sceneTimer >= 2.2) {
        this.scene = SCENE.VS_EYES;
        this.sceneTimer = 0;
        this.audio.play('vsFlash');
        this.syncOverlayUI();
      }
      return;
    }

    if (this.scene === SCENE.VS_EYES) {
      if (this.sceneTimer >= 1.05) {
        this.scene = SCENE.VS_FACEOFF;
        this.sceneTimer = 0;
        this.audio.play('confirm');
        this.syncOverlayUI();
      }
      return;
    }

    if (this.scene === SCENE.VS_FACEOFF) {
      if (this.sceneTimer >= 1.85) {
        this.beginRound();
      }
      return;
    }

    if (this.scene === SCENE.ROUND_INTRO) {
      if (!this.roundVoicePlayed && this.sceneTimer >= 0.1) {
        this.roundVoicePlayed = true;
        this.audio.play('round');
      }
      if (!this.fightVoicePlayed && this.sceneTimer >= 1.15) {
        this.fightVoicePlayed = true;
        this.audio.play('fight');
      }
      // Idle breathing during intro
      const empty = createEmptyInput();
      this.p1.step(dt, empty, this.p2, this.fighterCallbacks);
      this.p2.step(dt, empty, this.p1, this.fighterCallbacks);
      this.updateCamera(dt);
      if (this.sceneTimer >= 1.78) {
        this.scene = SCENE.FIGHT;
        this.sceneTimer = 0;
        this.syncOverlayUI();
      }
      return;
    }

    if (this.scene === SCENE.FIGHT) {
      // Hitstop freeze frames (60-100ms impact freeze with subtle victim vibration!)
      if (this.hitstopTimer > 0) {
        this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
        const vib = Math.sin(this.clock * 110) * 4.5;
        if (this.p1.state === STATE.HITSTUN || this.p1.state === STATE.BLOCK_STAND || this.p1.state === STATE.BLOCK_CROUCH) {
          this.p1.shakeOffset = vib;
        }
        if (this.p2.state === STATE.HITSTUN || this.p2.state === STATE.BLOCK_STAND || this.p2.state === STATE.BLOCK_CROUCH) {
          this.p2.shakeOffset = vib;
        }
        return;
      }
      this.p1.shakeOffset = 0;
      this.p2.shakeOffset = 0;

      // Countdown 99s timer
      this.roundTimer = Math.max(0, this.roundTimer - dt);

      const p1Input = this.consumePlayerInput();
      const p2Input = this.ai.decide(dt, this.p2, this.p1, this.projectiles);

      this.p1.step(dt, p1Input, this.p2, this.fighterCallbacks);
      this.p2.step(dt, p2Input, this.p1, this.fighterCallbacks);

      this.resolvePushboxes();
      this.updateProjectiles(dt, p1Input, p2Input);
      this.resolveMeleeHits(p1Input, p2Input);
      this.updateCamera(dt);

      // Check Round End (K.O. or TIME OVER)
      if (this.p1.hp <= 0 || this.p2.hp <= 0) {
        this.triggerRoundEnd('K.O.');
      } else if (this.roundTimer <= 0) {
        this.triggerRoundEnd('TIME OVER');
      }
      return;
    }

    if (this.scene === SCENE.KO_SLOWMO) {
      // Dramatic 0.22x slow-motion knockback & launch for the first 1.25s!
      const timeScale = this.sceneTimer < 1.25 ? 0.22 : 1.0;
      const effDt = dt * timeScale;
      const empty = createEmptyInput();
      this.p1.step(effDt, empty, this.p2, this.fighterCallbacks);
      this.p2.step(effDt, empty, this.p1, this.fighterCallbacks);
      this.resolvePushboxes();
      for (const proj of this.projectiles) proj.update(effDt);
      this.projectiles = this.projectiles.filter((p) => p.alive);
      this.updateCamera(dt);

      if (this.sceneTimer >= 1.55) {
        if (this.roundWinner === 0 && this.p1.isGrounded() && this.p1.state !== STATE.VICTORY) {
          this.p1.setState(STATE.VICTORY);
          this.audio.play('victory');
        } else if (this.roundWinner === 1 && this.p2.isGrounded() && this.p2.state !== STATE.VICTORY) {
          this.p2.setState(STATE.VICTORY);
          this.audio.play('victory');
        }
      }

      if (this.sceneTimer >= 2.85) {
        if (this.p1Wins >= GAME.ROUNDS_TO_WIN || this.p2Wins >= GAME.ROUNDS_TO_WIN) {
          this.scene = SCENE.MATCH_OVER;
          this.sceneTimer = 0;
          this.syncOverlayUI();
        } else {
          this.roundNum++;
          this.beginRound();
        }
      }
      return;
    }

    if (this.scene === SCENE.MATCH_OVER) {
      const empty = createEmptyInput();
      this.p1.step(dt, empty, this.p2, this.fighterCallbacks);
      this.p2.step(dt, empty, this.p1, this.fighterCallbacks);
    }
  }

  get fighterCallbacks() {
    return {
      onSpawnProjectile: (proj) => {
        this.projectiles.push(proj);
      },
      onAttackStart: (_fighter, atk) => {
        if (atk.whoosh) this.audio.play(atk.whoosh);
      },
      onJump: () => this.audio.play('jump'),
      onLand: () => this.audio.play('land'),
    };
  }

  resolvePushboxes() {
    const a = this.p1.getPushbox();
    const b = this.p2.getPushbox();
    if (!rectIntersects(a, b)) return;

    const acx = a.x + a.w * 0.5;
    const bcx = b.x + b.w * 0.5;
    const overlap = Math.min(a.x + a.w - b.x, b.x + b.w - a.x);
    const dir = acx <= bcx ? -1 : 1;
    this.p1.x += dir * overlap * 0.5;
    this.p2.x -= dir * overlap * 0.5;

    this.p1.x = Math.max(GAME.STAGE_PAD, Math.min(GAME.WORLD_W - GAME.STAGE_PAD, this.p1.x));
    this.p2.x = Math.max(GAME.STAGE_PAD, Math.min(GAME.WORLD_W - GAME.STAGE_PAD, this.p2.x));
  }

  resolveMeleeHits(p1Input, p2Input) {
    this.checkAttackHit(this.p1, this.p2, p2Input);
    this.checkAttackHit(this.p2, this.p1, p1Input);
  }

  checkAttackHit(attacker, defender, defInput) {
    const hb = attacker.getActiveHitbox();
    if (!hb) return;
    const hurtboxes = defender.getHurtboxes();
    if (hurtboxes.length === 0) return;

    let hitBoxMatch = null;
    for (let i = 0; i < hurtboxes.length; i++) {
      if (rectIntersects(hb, hurtboxes[i])) {
        hitBoxMatch = hurtboxes[i];
        break;
      }
    }
    if (!hitBoxMatch) return;

    attacker.hitRegistered = true;
    const atk = ATTACK_DATA[attacker.state];
    const blocked = defender.canBlockAttack(defInput, atk);
    const expectedDmg = blocked ? (atk.chip || 0) : Math.round(atk.damage * attacker.spec.dmgScale);
    const isKoBlow = defender.hp - expectedDmg <= 0;

    defender.applyHit(attacker, atk, blocked, isKoBlow);

    // Corner pushback: if defender is pinned against wall, attacker gets pushed back!
    const nearLeftWall = defender.x <= GAME.STAGE_PAD + 14;
    const nearRightWall = defender.x >= GAME.WORLD_W - GAME.STAGE_PAD - 14;
    if ((nearLeftWall || nearRightWall) && attacker.isGrounded()) {
      attacker.vx = -attacker.facing * atk.pushback * 0.72;
    }

    // Contact spark position
    const sx = (Math.max(hb.x, hitBoxMatch.x) + Math.min(hb.x + hb.w, hitBoxMatch.x + hitBoxMatch.w)) * 0.5;
    const sy = (Math.max(hb.y, hitBoxMatch.y) + Math.min(hb.y + hb.h, hitBoxMatch.y + hitBoxMatch.h)) * 0.5;

    this.onCombatContact(attacker, defender, atk, blocked, isKoBlow, sx, sy);
  }

  updateProjectiles(dt, p1Input, p2Input) {
    for (const proj of this.projectiles) {
      proj.update(dt);
    }

    // Projectile-vs-Projectile clash!
    for (let i = 0; i < this.projectiles.length; i++) {
      const a = this.projectiles[i];
      if (!a.alive) continue;
      for (let j = i + 1; j < this.projectiles.length; j++) {
        const b = this.projectiles[j];
        if (!b.alive || a.owner === b.owner) continue;
        if (rectIntersects(a.getHitbox(), b.getHitbox())) {
          a.alive = false;
          b.alive = false;
          this.spawnSpark((a.x + b.x) * 0.5, (a.y + b.y) * 0.5, false, true);
          this.audio.play('block');
          this.triggerShake(0.14, 5);
        }
      }
    }

    // Projectile-vs-Fighter hurtbox!
    for (const proj of this.projectiles) {
      if (!proj.alive) continue;
      const defender = proj.owner === this.p1 ? this.p2 : this.p1;
      const defInput = defender === this.p1 ? p1Input : p2Input;
      const pBox = proj.getHitbox();
      const hurtboxes = defender.getHurtboxes();
      for (let h = 0; h < hurtboxes.length; h++) {
        if (rectIntersects(pBox, hurtboxes[h])) {
          proj.alive = false;
          const blocked = defender.canBlockAttack(defInput, proj.spec);
          const dmg = blocked ? (proj.spec.chip || 0) : Math.round(proj.spec.damage * proj.owner.spec.dmgScale);
          const isKoBlow = defender.hp - dmg <= 0;
          defender.applyHit(proj.owner, proj.spec, blocked, isKoBlow);
          this.onCombatContact(proj.owner, defender, proj.spec, blocked, isKoBlow, proj.x, proj.y);
          break;
        }
      }
    }

    this.projectiles = this.projectiles.filter((p) => p.alive);
  }

  onCombatContact(attacker, defender, atk, blocked, isKoBlow, worldX, worldY) {
    // Hitstop freeze frames (60-100ms, 140ms on K.O.!)
    this.hitstopTimer = isKoBlow ? 0.14 : (blocked ? 0.062 : atk.hitstop);
    this.triggerShake(isKoBlow ? 0.34 : (blocked ? 0.09 : 0.15), isKoBlow ? 11 : (blocked ? 3.5 : 6.5));
    this.spawnSpark(worldX, worldY, blocked, isKoBlow || atk.damage >= 110);
    this.excitement = Math.min(1, this.excitement + (blocked ? 0.15 : 0.35));

    if (blocked) {
      this.audio.play('block');
      this.spawnFloater(worldX, worldY - 26, 'GUARD', '#38bdf8');
    } else {
      this.audio.play(atk.sfx || 'hitLight');
      attacker.comboCount++;
      attacker.comboTimer = 1.25;
      if (attacker === this.p1) {
        this.p1Score += (atk.score || 300) * Math.min(4, attacker.comboCount);
      }
      if (attacker.comboCount >= 2) {
        this.spawnFloater(worldX, worldY - 34, `${attacker.comboCount} HITS!`, '#fef08a', true);
      }
    }
  }

  triggerRoundEnd(reason) {
    this.scene = SCENE.KO_SLOWMO;
    this.sceneTimer = 0;
    this.koBannerText = reason;
    this.koFlashAlpha = 0.85;
    this.excitement = 1.0;
    this.audio.play('ko');
    this.triggerShake(0.42, 12);

    if (this.p1.hp > this.p2.hp) {
      this.roundWinner = 0;
      this.p1Wins++;
      this.p1Score += 2000 + Math.round(this.p1.hp * 2);
    } else if (this.p2.hp > this.p1.hp) {
      this.roundWinner = 1;
      this.p2Wins++;
    } else {
      this.roundWinner = 2;
    }
    this.syncOverlayUI();
  }

  triggerShake(duration, intensity) {
    this.shakeTimer = Math.max(this.shakeTimer, duration);
    this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
  }

  spawnSpark(worldX, worldY, isBlock, isHeavy) {
    const count = isHeavy ? 14 : 9;
    const colors = isBlock
      ? ['#e0f2fe', '#38bdf8', '#2563eb']
      : isHeavy
        ? ['#ffffff', '#fef08a', '#fb923c', '#ef4444']
        : ['#ffffff', '#fef08a', '#f59e0b'];
    this.sparks.push({
      type: 'ring',
      x: worldX,
      y: worldY,
      r: isHeavy ? 12 : 8,
      maxR: isHeavy ? 52 : 34,
      color: isBlock ? '#38bdf8' : '#fef08a',
      life: 0.22,
      maxLife: 0.22,
    });
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const spd = (isHeavy ? 180 : 120) + Math.random() * 190;
      this.sparks.push({
        type: 'shard',
        x: worldX,
        y: worldY,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        size: (isHeavy ? 5.5 : 4) + Math.random() * 3,
        color: colors[i % colors.length],
        life: 0.22 + Math.random() * 0.14,
        maxLife: 0.34,
      });
    }
  }

  spawnFloater(worldX, worldY, text, color, big = false) {
    this.floaters.push({ x: worldX, y: worldY, text, color, big, life: 0.85 });
  }

  updateSparks(dt) {
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i];
      s.life -= dt;
      if (s.type === 'shard') {
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.vx *= Math.pow(0.05, dt);
        s.vy *= Math.pow(0.05, dt);
      } else if (s.type === 'ring') {
        s.r += (s.maxR - s.r) * Math.min(1, dt * 16);
      }
      if (s.life <= 0) this.sparks.splice(i, 1);
    }
    for (let j = this.floaters.length - 1; j >= 0; j--) {
      const f = this.floaters[j];
      f.y -= 36 * dt;
      f.life -= dt;
      if (f.life <= 0) this.floaters.splice(j, 1);
    }
  }

  updateCamera(dt) {
    const midX = (this.p1.x + this.p2.x) * 0.5;
    const targetCam = Math.max(0, Math.min(GAME.WORLD_W - GAME.VIEW_W, midX - GAME.VIEW_W * 0.5));
    this.camX += (targetCam - this.camX) * Math.min(1, dt * 9);
  }

  /* ------------------------------------------------------------------------
     60FPS Arcade Canvas Renderer
     ------------------------------------------------------------------------ */
  render() {
    const ctx = this.ctx;
    const W = GAME.VIEW_W;
    const H = GAME.VIEW_H;
    ctx.clearRect(0, 0, W, H);

    if (this.scene === SCENE.SELECT) {
      this.renderSelectScreen(ctx, W, H);
      return;
    }
    if (this.scene === SCENE.MAP_FLY) {
      this.renderWorldMap(ctx, W, H);
      return;
    }
    if (this.scene === SCENE.VS_EYES) {
      this.renderVsEyeCutscene(ctx, W, H);
      return;
    }
    if (this.scene === SCENE.VS_FACEOFF) {
      this.renderVsFaceoff(ctx, W, H);
      return;
    }

    // Battle scenes (ROUND_INTRO, FIGHT, KO_SLOWMO, MATCH_OVER)
    ctx.save();
    if (this.shakeTimer > 0) {
      const mag = this.shakeIntensity * (this.shakeTimer / 0.25);
      ctx.translate((Math.random() - 0.5) * mag * 2, (Math.random() - 0.5) * mag * 1.4);
    }

    // 1. 3-Layer Parallax Stage + Looping Animated Crowd
    drawParallaxStage(ctx, this.stage, this.camX, this.clock, this.excitement);

    // 2. Fighters (draw attacking fighter on top!)
    if (this.p2.isAttacking() && !this.p1.isAttacking()) {
      this.p1.draw(ctx, this.camX);
      this.p2.draw(ctx, this.camX);
    } else {
      this.p2.draw(ctx, this.camX);
      this.p1.draw(ctx, this.camX);
    }

    // 3. Projectiles
    for (const proj of this.projectiles) {
      proj.draw(ctx, this.camX);
    }

    // 4. Hit / Block Sparks & Combo Floaters
    this.renderSparks(ctx);

    // 5. Hurtbox / Hitbox / Pushbox Debug Overlay (when toggled ON!)
    if (this.debugHitboxes) {
      this.renderDebugBoxes(ctx);
    }

    ctx.restore();

    // K.O. dramatic white impact flash
    if (this.koFlashAlpha > 0) {
      ctx.fillStyle = `rgba(255, 255, 255, ${this.koFlashAlpha * 0.65})`;
      ctx.fillRect(0, 0, W, H);
    }

    // 6. Classic 90s Arcade Battle HUD (1P Score, Outer-to-Center Yellow/Red HP Bars, KO, 99s Timer)
    this.renderBattleHUD(ctx, W);

    // 7. Round / Fight / K.O. / Match Over Banners
    if (this.scene === SCENE.ROUND_INTRO) {
      const showFight = this.sceneTimer >= 1.12;
      const text = showFight ? 'FIGHT!' : (this.roundNum >= 3 ? 'FINAL ROUND' : `ROUND ${this.roundNum}`);
      const sub = showFight ? '' : this.stage.name;
      this.renderCenterBanner(ctx, W, H, text, sub, showFight ? '#fef08a' : '#ffffff', showFight ? '#dc2626' : '#1d4ed8');
    } else if (this.scene === SCENE.KO_SLOWMO) {
      const winnerName = this.roundWinner === 0 ? `${this.p1.spec.name} WINS!` : this.roundWinner === 1 ? `${this.p2.spec.name} WINS!` : 'DOUBLE K.O.';
      this.renderCenterBanner(ctx, W, H, this.koBannerText, this.sceneTimer > 1.35 ? winnerName : '', '#fef08a', '#dc2626');
    } else if (this.scene === SCENE.MATCH_OVER) {
      this.renderMatchOverOverlay(ctx, W, H);
    }
  }

  /* ---- Scene 1: Classic 90s Character Select Grid ---- */
  renderSelectScreen(ctx, W, H) {
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#070b22');
    bg.addColorStop(0.55, '#111d4a');
    bg.addColorStop(1, '#050816');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Retro diagonal grid lines
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.12)';
    ctx.lineWidth = 1;
    for (let x = 0; x < W; x += 36) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
    }
    for (let y = 0; y < H; y += 36) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    }

    // Arcade Title Header
    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = '900 24px "Noto Sans TC", sans-serif';
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#0f172a';
    ctx.strokeText('PLAYER SELECT · 選擇參戰武者', W * 0.5, 34);
    ctx.fillStyle = '#fef08a';
    ctx.fillText('PLAYER SELECT · 選擇參戰武者', W * 0.5, 34);
    ctx.restore();

    const p1F = FIGHTERS[this.p1Idx];
    const p2F = FIGHTERS[this.p2Idx];

    // Left P1 Preview Card & Right CPU Preview Card
    drawFighterPortrait(ctx, p1F, 26, 56, 152, 168, 1);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 3.5;
    ctx.strokeRect(26, 56, 152, 168);

    drawFighterPortrait(ctx, p2F, W - 178, 56, 152, 168, -1);
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 3.5;
    ctx.strokeRect(W - 178, 56, 152, 168);

    // Badges
    this.drawTag(ctx, 26, 56, '1P', '#0284c7', '#ffffff');
    this.drawTag(ctx, W - 72, 56, 'CPU', '#dc2626', '#ffffff');

    // Center Fighter Grid (4 portrait tiles!)
    const gridW = 312;
    const startX = (W - gridW) * 0.5;
    const tileW = 72;
    const tileH = 82;
    const tileY = 82;
    this.selectTileRects = [];

    FIGHTERS.forEach((f, idx) => {
      const tx = startX + idx * 80;
      this.selectTileRects.push({ idx, x: tx, y: tileY, w: tileW, h: tileH });
      drawFighterPortrait(ctx, f, tx, tileY, tileW, tileH, 1);

      const isP1 = idx === this.p1Idx;
      const isP2 = idx === this.p2Idx;
      ctx.strokeStyle = isP1 ? '#38bdf8' : isP2 ? '#ef4444' : '#475569';
      ctx.lineWidth = isP1 || isP2 ? 3.5 : 2;
      ctx.strokeRect(tx, tileY, tileW, tileH);

      if (isP1) this.drawTag(ctx, tx, tileY + tileH - 18, '1P', '#0284c7', '#fff');
      if (isP2) this.drawTag(ctx, tx + tileW - 34, tileY + tileH - 18, 'CPU', '#dc2626', '#fff');

      ctx.fillStyle = '#f8fafc';
      ctx.font = '800 12px "Noto Sans TC", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(f.name, tx + tileW * 0.5, tileY + tileH + 16);
    });

    // Selected Fighter Info Box (Bottom Center)
    ctx.fillStyle = 'rgba(9, 13, 28, 0.86)';
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2;
    ctx.fillRect(26, 238, W - 52, 114);
    ctx.strokeRect(26, 238, W - 52, 114);

    // P1 info left
    ctx.textAlign = 'left';
    ctx.fillStyle = '#38bdf8';
    ctx.font = '900 18px "Noto Sans TC", sans-serif';
    ctx.fillText(`${p1F.name} ${p1F.enName}`, 42, 264);
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '700 12px "Noto Sans TC", sans-serif';
    ctx.fillText(`${p1F.title} · 必殺：${p1F.projName} / ${p1F.rushName}`, 42, 286);
    this.drawStatRow(ctx, 42, 304, '力量', p1F.stats.power, '#f97316');
    this.drawStatRow(ctx, 165, 304, '速度', p1F.stats.speed, '#22d3ee');
    this.drawStatRow(ctx, 288, 304, '技巧', p1F.stats.tech, '#facc15');

    // CPU info right
    ctx.textAlign = 'right';
    ctx.fillStyle = '#f87171';
    ctx.font = '900 16px "Noto Sans TC", sans-serif';
    ctx.fillText(`對手：${p2F.name} (${p2F.enName})`, W - 42, 264);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '700 12px "Noto Sans TC", sans-serif';
    ctx.fillText(`場地：${STAGES[p2F.stageId].name}`, W - 42, 286);
    ctx.fillStyle = '#fde047';
    ctx.fillText(`AI 難度：${this.ai.difficulty === 'hard' ? '🔥 困難 HARD' : '⭐ 簡單 EASY'}`, W - 42, 312);

    // Flashing Start Fight prompt button
    const pulse = 0.72 + 0.28 * Math.sin(this.clock * 7);
    const btnX = W * 0.5 - 125;
    const btnY = 362;
    this.startBtnRect = { x: btnX, y: btnY, w: 250, h: 34 };
    ctx.save();
    ctx.fillStyle = `rgba(234, 88, 12, ${pulse})`;
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 2.5;
    ctx.fillRect(btnX, btnY, 250, 34);
    ctx.strokeRect(btnX, btnY, 250, 34);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 15px "Noto Sans TC", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('▶ 點此開戰 / 按 ENTER 出發！', W * 0.5, btnY + 17);
    ctx.restore();
  }

  drawTag(ctx, x, y, text, bg, fg) {
    ctx.fillStyle = bg;
    ctx.fillRect(x, y, 34, 18);
    ctx.fillStyle = fg;
    ctx.font = '900 11px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x + 17, y + 9.5);
  }

  drawStatRow(ctx, x, y, label, val, color) {
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '700 11px "Noto Sans TC", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(label, x, y + 8);
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = i < val ? color : 'rgba(255,255,255,0.16)';
      ctx.fillRect(x + 30 + i * 14, y, 10, 10);
    }
  }

  /* ---- Scene 2: World Map Flight & Stage Lock-On Cutscene ---- */
  renderWorldMap(ctx, W, H) {
    const ocean = ctx.createLinearGradient(0, 0, 0, H);
    ocean.addColorStop(0, '#08203e');
    ocean.addColorStop(1, '#0b3b66');
    ctx.fillStyle = ocean;
    ctx.fillRect(0, 0, W, H);

    // Subtle longitude / latitude radar grid
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.16)';
    ctx.lineWidth = 1;
    for (let x = 0; x < W; x += 48) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
    for (let y = 0; y < H; y += 45) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }

    // Simplified stylized retro arcade continents
    ctx.fillStyle = '#15803d';
    ctx.strokeStyle = '#86efac';
    ctx.lineWidth = 2;
    const continents = [
      // Americas
      [[95, 78], [215, 72], [235, 148], [185, 200], [220, 265], [175, 345], [135, 280], [105, 175]],
      // Eurasia + Africa
      [[310, 82], [585, 74], [635, 148], [590, 222], [510, 212], [445, 232], [418, 326], [352, 315], [335, 220], [305, 152]],
      // Japan / HK islands + Australia
      [[600, 144], [628, 152], [616, 180], [594, 172]],
      [[548, 264], [636, 268], [648, 328], [562, 336]],
    ];
    continents.forEach((poly) => {
      ctx.beginPath();
      poly.forEach(([px, py], i) => (i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)));
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    });

    const p1F = FIGHTERS[this.p1Idx];
    const p2F = FIGHTERS[this.p2Idx];
    const start = { x: p1F.mapPos.x * W, y: p1F.mapPos.y * H };
    const end = { x: p2F.mapPos.x * W, y: p2F.mapPos.y * H };
    const ctrl = { x: (start.x + end.x) * 0.5, y: Math.min(start.y, end.y) - 68 };

    const t = Math.min(1, this.sceneTimer / 1.45);

    // Dotted glowing flight path
    ctx.save();
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 3;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.moveTo(start.x, start.y);
    ctx.quadraticCurveTo(ctrl.x, ctrl.y, end.x, end.y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // Origin & Destination Pins
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath(); ctx.arc(start.x, start.y, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ef4444';
    ctx.beginPath(); ctx.arc(end.x, end.y, 8, 0, Math.PI * 2); ctx.fill();

    // Pulsing radar lock crosshair on destination!
    const lockR = 14 + Math.sin(this.clock * 14) * 5;
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(end.x, end.y, lockR, 0, Math.PI * 2);
    ctx.stroke();

    // Animated Arcade Jet flying along Bezier curve
    const u = 1 - t;
    const jx = u * u * start.x + 2 * u * t * ctrl.x + t * t * end.x;
    const jy = u * u * start.y + 2 * u * t * ctrl.y + t * t * end.y;
    const tx = 2 * u * (ctrl.x - start.x) + 2 * t * (end.x - ctrl.x);
    const ty = 2 * u * (ctrl.y - start.y) + 2 * t * (end.y - ctrl.y);
    const ang = Math.atan2(ty, tx);

    ctx.save();
    ctx.translate(jx, jy);
    ctx.rotate(ang);
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(14, 0);
    ctx.lineTo(-10, -10);
    ctx.lineTo(-5, 0);
    ctx.lineTo(-10, 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Bottom Stage Banner
    ctx.fillStyle = 'rgba(7, 11, 24, 0.88)';
    ctx.fillRect(0, H - 64, W, 64);
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, H - 64); ctx.lineTo(W, H - 64); ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#fef08a';
    ctx.font = '900 20px "Noto Sans TC", sans-serif';
    ctx.fillText(`✈ 下一戰地：${this.stage.name}`, W * 0.5, H - 36);
    ctx.fillStyle = '#7dd3fc';
    ctx.font = '800 12px monospace';
    ctx.fillText(`${p1F.country}  >>>  ${p2F.country} · ${this.stage.sub}`, W * 0.5, H - 15);
  }

  /* ---- Scene 3a: Dramatic Dual Eye-Strip Slash Cutscene ---- */
  renderVsEyeCutscene(ctx, W, H) {
    ctx.fillStyle = '#050712';
    ctx.fillRect(0, 0, W, H);

    const p1F = FIGHTERS[this.p1Idx];
    const p2F = FIGHTERS[this.p2Idx];
    const slide = Math.min(1, this.sceneTimer / 0.24);
    const ease = 1 - Math.pow(1 - slide, 3);

    // Top horizontal eye strip (P1 sliding in from left!)
    const stripH = 112;
    const p1X = -W * (1 - ease);
    drawEyeStrip(ctx, p1F, p1X, 54, W, stripH, 1, this.clock);

    // Bottom horizontal eye strip (P2 sliding in from right!)
    const p2X = W * (1 - ease);
    drawEyeStrip(ctx, p2F, p2X, H - 54 - stripH, W, stripH, -1, this.clock);

    // Glowing diagonal lightning slash between the two eyes!
    ctx.save();
    ctx.strokeStyle = '#fef08a';
    ctx.shadowColor = '#f97316';
    ctx.shadowBlur = 18;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, H * 0.5);
    ctx.lineTo(W * 0.35, H * 0.46);
    ctx.lineTo(W * 0.5, H * 0.54);
    ctx.lineTo(W * 0.65, H * 0.46);
    ctx.lineTo(W, H * 0.5);
    ctx.stroke();
    ctx.restore();
  }

  /* ---- Scene 3b: Classic Left vs Right Faceoff Screen ---- */
  renderVsFaceoff(ctx, W, H) {
    const g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, '#0c1b4d');
    g.addColorStop(0.5, '#090d1f');
    g.addColorStop(1, '#4c0b1d');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    const p1F = FIGHTERS[this.p1Idx];
    const p2F = FIGHTERS[this.p2Idx];
    const slide = Math.min(1, this.sceneTimer / 0.25);
    const ease = 1 - Math.pow(1 - slide, 3);
    const off = (1 - ease) * 160;

    // Portraits left & right
    drawFighterPortrait(ctx, p1F, 36 - off, 56, 224, 240, 1);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 4;
    ctx.strokeRect(36 - off, 56, 224, 240);

    drawFighterPortrait(ctx, p2F, W - 260 + off, 56, 224, 240, -1);
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 4;
    ctx.strokeRect(W - 260 + off, 56, 224, 240);

    // Bold "VS" Center Emblem
    const vsScale = 1 + Math.sin(this.clock * 14) * 0.06;
    ctx.save();
    ctx.translate(W * 0.5, H * 0.44);
    ctx.scale(vsScale, vsScale);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'italic 900 72px Impact, "Noto Sans TC", sans-serif';
    ctx.lineWidth = 10;
    ctx.strokeStyle = '#0f172a';
    ctx.strokeText('VS', 0, 0);
    const vsGrad = ctx.createLinearGradient(0, -34, 0, 34);
    vsGrad.addColorStop(0, '#ffffff');
    vsGrad.addColorStop(0.5, '#fef08a');
    vsGrad.addColorStop(1, '#f97316');
    ctx.fillStyle = vsGrad;
    ctx.fillText('VS', 0, 0);
    ctx.restore();

    // Fighter Names Banner ("角色名 VS 角色名")
    ctx.fillStyle = 'rgba(5, 8, 20, 0.88)';
    ctx.fillRect(0, H - 86, W, 86);
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(0, H - 86); ctx.lineTo(W, H - 86); ctx.stroke();

    ctx.textAlign = 'center';
    ctx.font = '900 24px "Noto Sans TC", sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(`${p1F.name} (${p1F.enName})   VS   ${p2F.name} (${p2F.enName})`, W * 0.5, H - 48);
    ctx.fillStyle = '#7dd3fc';
    ctx.font = '700 13px "Noto Sans TC", sans-serif';
    ctx.fillText(`📍 ${this.stage.name} · ${this.stage.sub}`, W * 0.5, H - 20);
  }

  /* ---- Classic 90s Arcade Battle HUD (Outer-to-Center Yellow-on-Red HP Bars!) ---- */
  renderBattleHUD(ctx, W) {
    // 1P Score top-left + Stage/AI badge top-right
    ctx.save();
    ctx.font = '900 13px monospace';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#fef08a';
    ctx.fillText(`1P  ${String(this.p1Score).padStart(7, '0')}`, 20, 18);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#cbd5e1';
    ctx.fillText(`CPU (${this.ai.difficulty === 'hard' ? 'HARD' : 'EASY'})`, W - 20, 18);

    // Health bar geometry: Center KO box (56px wide), left & right bars flanking it!
    const koW = 54;
    const koX = (W - koW) * 0.5;
    const barY = 26;
    const barH = 22;
    const barW = koX - 24;

    // --- Left P1 Health Bar (Drains from OUTER-LEFT inward toward CENTER KO!) ---
    const p1Ratio = Math.max(0, Math.min(1, this.p1.hp / GAME.MAX_HP));
    const p1Trail = Math.max(p1Ratio, Math.min(1, this.p1.displayHp / GAME.MAX_HP));
    const p1X = 18;
    // Red damaged background
    ctx.fillStyle = '#b91c1c';
    ctx.fillRect(p1X, barY, barW, barH);
    // White/orange delayed drain trail
    const p1TrailW = barW * p1Trail;
    ctx.fillStyle = '#fb923c';
    ctx.fillRect(p1X + (barW - p1TrailW), barY, p1TrailW, barH);
    // Bright yellow remaining HP anchored to CENTER right edge!
    const p1FillW = barW * p1Ratio;
    const p1Grad = ctx.createLinearGradient(0, barY, 0, barY + barH);
    p1Grad.addColorStop(0, '#fef9c3');
    p1Grad.addColorStop(0.45, '#facc15');
    p1Grad.addColorStop(1, '#ca8a04');
    ctx.fillStyle = p1Grad;
    ctx.fillRect(p1X + (barW - p1FillW), barY, p1FillW, barH);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(p1X, barY, barW, barH);

    // --- Right P2 Health Bar (Drains from OUTER-RIGHT inward toward CENTER KO!) ---
    const p2Ratio = Math.max(0, Math.min(1, this.p2.hp / GAME.MAX_HP));
    const p2Trail = Math.max(p2Ratio, Math.min(1, this.p2.displayHp / GAME.MAX_HP));
    const p2X = koX + koW + 6;
    ctx.fillStyle = '#b91c1c';
    ctx.fillRect(p2X, barY, barW, barH);
    ctx.fillStyle = '#fb923c';
    ctx.fillRect(p2X, barY, barW * p2Trail, barH);
    ctx.fillStyle = p1Grad;
    ctx.fillRect(p2X, barY, barW * p2Ratio, barH);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(p2X, barY, barW, barH);

    // --- Center KO Emblem ---
    ctx.fillStyle = '#7f1d1d';
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 2.5;
    ctx.fillRect(koX, barY - 2, koW, barH + 4);
    ctx.strokeRect(koX, barY - 2, koW, barH + 4);
    ctx.fillStyle = '#fef08a';
    ctx.font = '900 18px Impact, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('KO', W * 0.5, barY + barH * 0.5 + 1);

    // --- 99-Second Countdown Timer directly under KO ---
    const secs = Math.ceil(this.roundTimer);
    ctx.font = '900 28px monospace';
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#090d1a';
    const timeStr = String(secs).padStart(2, '0');
    ctx.strokeText(timeStr, W * 0.5, barY + barH + 22);
    ctx.fillStyle = secs <= 15 ? '#f87171' : '#fef08a';
    ctx.fillText(timeStr, W * 0.5, barY + barH + 22);

    // --- Fighter Nameplates + Round Win Gems ---
    ctx.textBaseline = 'alphabetic';
    ctx.font = '900 14px "Noto Sans TC", sans-serif';
    ctx.textAlign = 'left';
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = '#090d1a';
    ctx.strokeText(`${this.p1.spec.name} ${this.p1.spec.enName}`, p1X, barY + barH + 17);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(`${this.p1.spec.name} ${this.p1.spec.enName}`, p1X, barY + barH + 17);

    ctx.textAlign = 'right';
    ctx.strokeText(`${this.p2.spec.name} ${this.p2.spec.enName}`, p2X + barW, barY + barH + 17);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(`${this.p2.spec.name} ${this.p2.spec.enName}`, p2X + barW, barY + barH + 17);

    // Round Win Dots (Best of 3)
    for (let r = 0; r < GAME.ROUNDS_TO_WIN; r++) {
      // P1 gems near center-left
      ctx.beginPath();
      ctx.arc(koX - 16 - r * 18, barY + barH + 13, 6, 0, Math.PI * 2);
      ctx.fillStyle = r < this.p1Wins ? '#facc15' : 'rgba(15, 23, 42, 0.75)';
      ctx.fill();
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // P2 gems near center-right
      ctx.beginPath();
      ctx.arc(koX + koW + 16 + r * 18, barY + barH + 13, 6, 0, Math.PI * 2);
      ctx.fillStyle = r < this.p2Wins ? '#ef4444' : 'rgba(15, 23, 42, 0.75)';
      ctx.fill();
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }

    ctx.restore();
  }

  renderSparks(ctx) {
    for (const s of this.sparks) {
      const alpha = Math.max(0, s.life / s.maxLife);
      const sx = s.x - this.camX;
      ctx.save();
      ctx.globalAlpha = alpha;
      if (s.type === 'ring') {
        ctx.strokeStyle = s.color;
        ctx.lineWidth = 4 * alpha;
        ctx.beginPath();
        ctx.arc(sx, s.y, s.r, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.fillStyle = s.color;
        ctx.translate(sx, s.y);
        ctx.rotate(Math.atan2(s.vy, s.vx));
        ctx.fillRect(-s.size * 1.4, -s.size * 0.45, s.size * 2.8, s.size * 0.9);
      }
      ctx.restore();
    }

    for (const fl of this.floaters) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, fl.life * 1.5));
      ctx.font = fl.big ? 'italic 900 22px Impact, "Noto Sans TC", sans-serif' : '900 14px monospace';
      ctx.textAlign = 'center';
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#090d1a';
      ctx.strokeText(fl.text, fl.x - this.camX, fl.y);
      ctx.fillStyle = fl.color;
      ctx.fillText(fl.text, fl.x - this.camX, fl.y);
      ctx.restore();
    }
  }

  /**
   * Live Debug Overlay: Green = Hurtbox, Red = Active Hitbox, Cyan = Pushbox, Yellow = Projectile Hitbox.
   */
  renderDebugBoxes(ctx) {
    const drawBox = (box, stroke, fill) => {
      ctx.fillStyle = fill;
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 2;
      ctx.fillRect(box.x - this.camX, box.y, box.w, box.h);
      ctx.strokeRect(box.x - this.camX, box.y, box.w, box.h);
    };

    [this.p1, this.p2].forEach((f) => {
      drawBox(f.getPushbox(), '#22d3ee', 'rgba(34, 211, 238, 0.14)');
      f.getHurtboxes().forEach((hb) => drawBox(hb, '#4ade80', 'rgba(74, 222, 128, 0.22)'));
      const atk = f.getActiveHitbox();
      if (atk) drawBox(atk, '#ef4444', 'rgba(239, 68, 68, 0.36)');

      // FSM state + frame telemetry above head
      ctx.fillStyle = '#090d1a';
      ctx.fillRect(f.x - this.camX - 54, f.y - 148, 108, 18);
      ctx.fillStyle = '#fef08a';
      ctx.font = 'bold 10px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`${f.state} f:${f.stateFrame}${f.invulnFrames > 0 ? ' INV' : ''}`, f.x - this.camX, f.y - 135);
    });

    for (const p of this.projectiles) {
      drawBox(p.getHitbox(), '#facc15', 'rgba(250, 204, 21, 0.32)');
    }

    // Legend top-center-left
    ctx.fillStyle = 'rgba(5, 8, 20, 0.8)';
    ctx.fillRect(14, 72, 260, 20);
    ctx.font = 'bold 10px monospace';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#4ade80'; ctx.fillText('■ HURTBOX', 20, 85);
    ctx.fillStyle = '#ef4444'; ctx.fillText('■ HITBOX', 92, 85);
    ctx.fillStyle = '#22d3ee'; ctx.fillText('■ PUSH', 158, 85);
    ctx.fillStyle = '#facc15'; ctx.fillText('■ PROJ', 214, 85);
  }

  renderCenterBanner(ctx, W, H, title, sub, fillCol, glowCol) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'italic 900 58px Impact, "Noto Sans TC", sans-serif';
    ctx.shadowColor = glowCol;
    ctx.shadowBlur = 22;
    ctx.lineWidth = 9;
    ctx.strokeStyle = '#090d1a';
    ctx.strokeText(title, W * 0.5, H * 0.46);
    ctx.fillStyle = fillCol;
    ctx.fillText(title, W * 0.5, H * 0.46);

    if (sub) {
      ctx.shadowBlur = 8;
      ctx.font = '900 18px "Noto Sans TC", sans-serif';
      ctx.lineWidth = 5;
      ctx.strokeText(sub, W * 0.5, H * 0.58);
      ctx.fillStyle = '#ffffff';
      ctx.fillText(sub, W * 0.5, H * 0.58);
    }
    ctx.restore();
  }

  renderMatchOverOverlay(ctx, W, H) {
    const p1Won = this.p1Wins >= GAME.ROUNDS_TO_WIN;
    const winner = p1Won ? this.p1.spec : this.p2.spec;

    ctx.fillStyle = 'rgba(5, 8, 20, 0.72)';
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 3;
    ctx.fillRect(W * 0.5 - 220, 82, 440, 240);
    ctx.strokeRect(W * 0.5 - 220, 82, 440, 240);

    drawFighterPortrait(ctx, winner, W * 0.5 - 200, 102, 128, 148, 1);
    ctx.strokeStyle = p1Won ? '#38bdf8' : '#ef4444';
    ctx.lineWidth = 3;
    ctx.strokeRect(W * 0.5 - 200, 102, 128, 148);

    ctx.textAlign = 'left';
    ctx.fillStyle = p1Won ? '#fef08a' : '#f87171';
    ctx.font = '900 26px "Noto Sans TC", sans-serif';
    ctx.fillText(p1Won ? '🏆 YOU WIN!' : '💀 CPU WINS', W * 0.5 - 52, 134);

    ctx.fillStyle = '#ffffff';
    ctx.font = '800 16px "Noto Sans TC", sans-serif';
    ctx.fillText(`${winner.name} (${winner.enName})`, W * 0.5 - 52, 162);

    ctx.fillStyle = '#cbd5e1';
    ctx.font = '700 12px "Noto Sans TC", sans-serif';
    ctx.fillText(`「${winner.quote}」`, W * 0.5 - 52, 192);

    ctx.fillStyle = '#7dd3fc';
    ctx.font = '900 14px monospace';
    ctx.fillText(`SCORE: ${this.p1Score.toLocaleString()}   (${this.p1Wins} - ${this.p2Wins})`, W * 0.5 - 52, 226);

    // Canvas clickable buttons (Rematch & Char Select)
    this.rematchBtnRect = { x: W * 0.5 - 196, y: 268, w: 184, h: 38 };
    this.selectBtnRect = { x: W * 0.5 + 12, y: 268, w: 184, h: 38 };

    ctx.fillStyle = '#ea580c';
    ctx.fillRect(this.rematchBtnRect.x, this.rematchBtnRect.y, 184, 38);
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 2;
    ctx.strokeRect(this.rematchBtnRect.x, this.rematchBtnRect.y, 184, 38);

    ctx.fillStyle = '#1e293b';
    ctx.fillRect(this.selectBtnRect.x, this.selectBtnRect.y, 184, 38);
    ctx.strokeStyle = '#38bdf8';
    ctx.strokeRect(this.selectBtnRect.x, this.selectBtnRect.y, 184, 38);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 14px "Noto Sans TC", sans-serif';
    ctx.fillText('🔄 再戰一場 (REMATCH)', this.rematchBtnRect.x + 92, this.rematchBtnRect.y + 19);
    ctx.fillText('🥋 重選角色 (SELECT)', this.selectBtnRect.x + 92, this.selectBtnRect.y + 19);
  }

  /* ---- Canvas Pointer Hit-Testing for Select / Match Over / Skip Cutscene ---- */
  handleCanvasTap(clientX, clientY) {
    this.audio.unlock();
    const rect = this.canvas.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * GAME.VIEW_W;
    const y = ((clientY - rect.top) / rect.height) * GAME.VIEW_H;

    if (this.scene === SCENE.SELECT) {
      if (this.selectTileRects) {
        for (const t of this.selectTileRects) {
          if (x >= t.x && x <= t.x + t.w && y >= t.y && y <= t.y + t.h) {
            if (this.p1Idx === t.idx) {
              this.confirmMatchStart();
            } else {
              this.selectFighter(t.idx);
            }
            return;
          }
        }
      }
      if (this.startBtnRect && x >= this.startBtnRect.x && x <= this.startBtnRect.x + this.startBtnRect.w && y >= this.startBtnRect.y && y <= this.startBtnRect.y + this.startBtnRect.h) {
        this.confirmMatchStart();
        return;
      }
      // Tap CPU portrait on right to cycle rival!
      if (x >= GAME.VIEW_W - 180 && y >= 50 && y <= 230) {
        this.cycleOpponent(1);
        return;
      }
      return;
    }

    if (this.scene === SCENE.MAP_FLY || this.scene === SCENE.VS_EYES || this.scene === SCENE.VS_FACEOFF) {
      this.pressAction('lp');
      return;
    }

    if (this.scene === SCENE.MATCH_OVER) {
      if (this.rematchBtnRect && x >= this.rematchBtnRect.x && x <= this.rematchBtnRect.x + this.rematchBtnRect.w && y >= this.rematchBtnRect.y && y <= this.rematchBtnRect.y + this.rematchBtnRect.h) {
        this.startRematch();
        return;
      }
      if (this.selectBtnRect && x >= this.selectBtnRect.x && x <= this.selectBtnRect.x + this.selectBtnRect.w && y >= this.selectBtnRect.y && y <= this.selectBtnRect.y + this.selectBtnRect.h) {
        this.goToSelect();
        return;
      }
    }
  }
}

/* ==========================================================================
   Browser Bootstrap: Bind Keyboard, Touch Virtual Pad, and Arcade Header Tools
   ========================================================================== */
function bootBrowser() {
  if (typeof document === 'undefined') return;
  const canvas = document.getElementById('fighterCanvas');
  if (!canvas) return;

  const diffBtn = document.getElementById('diffBtn');
  const debugBtn = document.getElementById('debugBtn');
  const soundBtn = document.getElementById('soundBtn');
  const selectBtn = document.getElementById('selectBtn');
  const statusHint = document.getElementById('statusHint');

  const game = new ArcadeFighterGame(canvas, {
    onSceneChange: ({ scene, p1 }) => {
      if (!statusHint) return;
      if (scene === SCENE.SELECT) {
        statusHint.textContent = '揀好角色再撳一次頭像或「開戰」出發（可撳右上 CPU 頭像換對手）';
      } else if (scene === SCENE.FIGHT || scene === SCENE.ROUND_INTRO) {
        statusHint.textContent = `必殺：Q/氣功 = ${p1.projName} · E/衝撞 = ${p1.rushName} · 向後拉 = 防禦`;
      } else if (scene === SCENE.MATCH_OVER) {
        statusHint.textContent = '對戰結束！可即刻「再戰一場」或「重選角色」';
      }
    },
  });

  // Global iOS Safari guard: block double-tap zoom, pinch zoom, long-press text selection & magnifier loupe
  const isEditable = (el) => Boolean(el && el.closest && el.closest('input, textarea, select, [contenteditable="true"]'));
  const isNavLink = (el) => Boolean(el && el.closest && el.closest('a[href]'));

  const blockDefault = (e) => {
    if (isEditable(e.target)) return;
    if (e.cancelable) e.preventDefault();
  };

  document.addEventListener('gesturestart', blockDefault, { passive: false });
  document.addEventListener('gesturechange', blockDefault, { passive: false });
  document.addEventListener('gestureend', blockDefault, { passive: false });
  document.addEventListener('dblclick', blockDefault, { passive: false });
  document.addEventListener('selectstart', blockDefault);
  document.addEventListener('contextmenu', blockDefault);
  document.addEventListener('dragstart', blockDefault);

  document.addEventListener('touchstart', (e) => {
    if (isEditable(e.target)) return;
    // Allow normal single-finger tap on external navigation <a href> links, block everything else & all multi-touch zoom
    if (e.touches.length <= 1 && isNavLink(e.target)) return;
    if (e.cancelable) e.preventDefault();
  }, { passive: false });

  document.addEventListener('touchmove', (e) => {
    if (isEditable(e.target)) return;
    if (e.cancelable) e.preventDefault();
  }, { passive: false });

  document.addEventListener('touchend', (e) => {
    if (isEditable(e.target) || isNavLink(e.target)) return;
    if (e.cancelable) e.preventDefault();
  }, { passive: false });

  // Zero-zoom button helper: fires immediately on pointerdown (touch/mouse) and still supports keyboard Enter/Space click
  const bindNoZoomButton = (el, handler) => {
    if (!el) return;
    el.addEventListener('pointerdown', (e) => {
      if (e.button !== undefined && e.button !== 0 && e.pointerType === 'mouse') return;
      if (e.cancelable) e.preventDefault();
      handler(e);
    });
    el.addEventListener('click', (e) => {
      // Only fire on keyboard activation (detail === 0); pointer activation already ran in pointerdown
      if (e.detail === 0) handler(e);
    });
  };

  // Canvas pointer click/tap
  canvas.addEventListener('pointerdown', (e) => {
    if (e.cancelable) e.preventDefault();
    game.handleCanvasTap(e.clientX, e.clientY);
  });

  // Header buttons
  let isHard = false;
  bindNoZoomButton(diffBtn, () => {
    isHard = !isHard;
    game.setDifficulty(isHard ? 'hard' : 'easy');
    diffBtn.textContent = isHard ? '🔥 困難 AI' : '⭐ 簡單 AI';
    diffBtn.classList.toggle('is-hard', isHard);
    game.audio.play('cursor');
  });
  bindNoZoomButton(debugBtn, () => {
    const on = game.toggleDebug();
    debugBtn.classList.toggle('is-active', on);
    debugBtn.textContent = on ? '🔍 判定框:開' : '🔍 判定框';
  });
  bindNoZoomButton(soundBtn, () => {
    const on = game.toggleSound();
    soundBtn.textContent = on ? '🔊' : '🔇';
  });
  bindNoZoomButton(selectBtn, () => game.goToSelect());

  // Desktop Keyboard Controls
  const KEY_DIR = {
    ArrowLeft: 'left', KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right',
    ArrowUp: 'up', KeyW: 'up',
    ArrowDown: 'down', KeyS: 'down',
  };
  const KEY_ACT = {
    KeyJ: 'lp', KeyU: 'lp',
    KeyK: 'hp', KeyI: 'hp',
    KeyL: 'lk', KeyO: 'lk',
    Semicolon: 'hk', KeyP: 'hk',
    KeyQ: 'proj', Space: 'proj',
    KeyE: 'rush', Enter: 'rush',
  };

  window.addEventListener('keydown', (e) => {
    if (e.code === 'KeyH' || e.code === 'F1') {
      e.preventDefault();
      const on = game.toggleDebug();
      if (debugBtn) {
        debugBtn.classList.toggle('is-active', on);
        debugBtn.textContent = on ? '🔍 判定框:開' : '🔍 判定框';
      }
      return;
    }

    if (game.scene === SCENE.SELECT) {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        e.preventDefault();
        game.selectFighter((game.p1Idx - 1 + FIGHTERS.length) % FIGHTERS.length);
        return;
      }
      if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        e.preventDefault();
        game.selectFighter((game.p1Idx + 1) % FIGHTERS.length);
        return;
      }
      if (e.code === 'Enter' || e.code === 'Space' || e.code === 'KeyJ') {
        e.preventDefault();
        game.confirmMatchStart();
        return;
      }
    }

    if (KEY_DIR[e.code]) {
      e.preventDefault();
      game.held[KEY_DIR[e.code]] = true;
      return;
    }
    if (KEY_ACT[e.code] && !e.repeat) {
      e.preventDefault();
      game.pressAction(KEY_ACT[e.code]);
    }
  });

  window.addEventListener('keyup', (e) => {
    if (KEY_DIR[e.code]) {
      game.held[KEY_DIR[e.code]] = false;
    }
  });

  // Mobile 8-Way Touch Joystick / Virtual Stick (Pointer Events for crisp multi-touch!)
  const stickBase = document.getElementById('touchStick');
  const stickKnob = document.getElementById('touchStickKnob');
  let stickPointerId = null;

  function updateStickFromPoint(clientX, clientY) {
    if (!stickBase) return;
    const rect = stickBase.getBoundingClientRect();
    const cx = rect.left + rect.width * 0.5;
    const cy = rect.top + rect.height * 0.5;
    const maxR = rect.width * 0.36;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    if (stickKnob) {
      stickKnob.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)`;
    }
    const dead = maxR * 0.28;
    game.touchHeld.left = dx < -dead;
    game.touchHeld.right = dx > dead;
    game.touchHeld.up = dy < -dead * 1.15;
    game.touchHeld.down = dy > dead * 1.05;
  }

  function resetStick() {
    stickPointerId = null;
    game.touchHeld.left = false;
    game.touchHeld.right = false;
    game.touchHeld.up = false;
    game.touchHeld.down = false;
    if (stickKnob) stickKnob.style.transform = 'translate(0px, 0px)';
  }

  if (stickBase) {
    stickBase.addEventListener('pointerdown', (e) => {
      if (e.cancelable) e.preventDefault();
      game.audio.unlock();
      stickPointerId = e.pointerId;
      try { stickBase.setPointerCapture(e.pointerId); } catch (_) {}
      updateStickFromPoint(e.clientX, e.clientY);
    });
    stickBase.addEventListener('pointermove', (e) => {
      if (e.pointerId !== stickPointerId) return;
      if (e.cancelable) e.preventDefault();
      updateStickFromPoint(e.clientX, e.clientY);
    });
    stickBase.addEventListener('pointerup', (e) => {
      if (e.pointerId === stickPointerId) resetStick();
    });
    stickBase.addEventListener('pointercancel', (e) => {
      if (e.pointerId === stickPointerId) resetStick();
    });
  }

  // Mobile 6-Button Arcade Action Pad (LP / HP / LK / HK / PROJ / RUSH)
  document.querySelectorAll('[data-action]').forEach((btn) => {
    const action = btn.getAttribute('data-action');
    btn.addEventListener('pointerdown', (e) => {
      if (e.cancelable) e.preventDefault();
      btn.classList.add('is-pressed');
      game.pressAction(action);
    });
    const release = () => btn.classList.remove('is-pressed');
    btn.addEventListener('pointerup', release);
    btn.addEventListener('pointercancel', release);
    btn.addEventListener('pointerleave', release);
  });

  game.start();
}

bootBrowser();
