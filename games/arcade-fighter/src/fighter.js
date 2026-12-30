/* ==========================================================================
   有限狀態機（FSM）格鬥角色引擎 + Hurtbox/Hitbox 分離 + 飛行道具
   ========================================================================== */

import { GAME, STATE, ATTACK_DATA, HURTBOX_PRESETS, PUSHBOX } from './config.js';

export const ATTACK_STATES = new Set([
  STATE.LP,
  STATE.HP,
  STATE.LK,
  STATE.HK,
  STATE.SPECIAL_PROJ,
  STATE.SPECIAL_RUSH,
]);

export function rectIntersects(a, b) {
  return (
    a.x < b.x + b.w &&
    a.x + a.w > b.x &&
    a.y < b.y + b.h &&
    a.y + a.h > b.y
  );
}

/**
 * Energy Projectile Entity (氣功波 / 火焰波) with independent hitbox.
 */
export class Projectile {
  constructor(owner, x, y, vx, spec) {
    this.owner = owner;
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.facing = vx >= 0 ? 1 : -1;
    this.r = 22;
    this.spec = spec;
    this.colors = owner.spec.projColor;
    this.alive = true;
    this.age = 0;
  }

  getHitbox() {
    return {
      x: this.x - this.r,
      y: this.y - this.r,
      w: this.r * 2,
      h: this.r * 2,
    };
  }

  update(dt) {
    this.age += dt;
    this.x += this.vx * dt;
    if (this.x < -80 || this.x > GAME.WORLD_W + 80 || this.age > 3.0) {
      this.alive = false;
    }
  }

  draw(ctx, camX) {
    const sx = this.x - camX;
    const sy = this.y;
    const pulse = 0.9 + 0.14 * Math.sin(this.age * 36);
    ctx.save();

    // Energy tail smear
    const tailLen = 58 * pulse;
    const tailG = ctx.createLinearGradient(sx, sy, sx - this.facing * tailLen, sy);
    tailG.addColorStop(0, this.colors[1]);
    tailG.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = tailG;
    ctx.beginPath();
    ctx.ellipse(sx - this.facing * tailLen * 0.42, sy, tailLen * 0.55, this.r * 0.78, 0, 0, Math.PI * 2);
    ctx.fill();

    // Core glowing energy orb
    const g = ctx.createRadialGradient(sx + this.facing * 4, sy - 2, 3, sx, sy, this.r * 1.35 * pulse);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.32, this.colors[0]);
    g.addColorStop(0.68, this.colors[1]);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(sx, sy, this.r * 1.35 * pulse, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(sx, sy, this.r * 0.78 * pulse, 0, Math.PI * 2);
    ctx.stroke();

    ctx.restore();
  }
}

/**
 * Strict FSM Fighter Controller.
 */
export class Fighter {
  constructor(slot, spec, atlas, startX, facing) {
    this.slot = slot; // 0 = P1, 1 = P2
    this.spec = spec;
    this.atlas = atlas;
    this.reset(startX, facing);
  }

  reset(startX, facing) {
    this.x = startX;
    this.y = GAME.GROUND_Y;
    this.vx = 0;
    this.vy = 0;
    this.facing = facing;
    this.hp = GAME.MAX_HP;
    this.displayHp = GAME.MAX_HP; // Delayed red-bar drain trail
    this.state = STATE.IDLE;
    this.stateFrame = 0;
    this.stateTime = 0;
    this.stunFrames = 0;
    this.knockdownTimer = 0;
    this.invulnFrames = 0;
    this.hitRegistered = false;
    this.projSpawned = false;
    this.airAttacked = false;
    this.comboCount = 0;
    this.comboTimer = 0;
    this.flashFrames = 0;
    this.shakeOffset = 0;
    this.specialCooldown = 0;
    this.motionHistory = []; // Classic QCF (↓↘→) / QCB (↓↙←) buffer
  }

  isGrounded() {
    return this.y >= GAME.GROUND_Y - 0.5;
  }

  isAttacking() {
    return ATTACK_STATES.has(this.state);
  }

  isActionable() {
    return (
      this.state === STATE.IDLE ||
      this.state === STATE.WALK_FWD ||
      this.state === STATE.WALK_BACK ||
      this.state === STATE.CROUCH ||
      this.state === STATE.BLOCK_STAND ||
      this.state === STATE.BLOCK_CROUCH
    );
  }

  setState(nextState) {
    if (this.state === nextState) return;
    this.state = nextState;
    this.stateFrame = 0;
    this.stateTime = 0;
    this.hitRegistered = false;
    this.projSpawned = false;
  }

  /**
   * Transform a local-space box (relative to feet anchor, facing right) into world coordinates.
   */
  toWorldBox(box) {
    const wx = this.facing === 1 ? this.x + box.x : this.x - box.x - box.w;
    return {
      x: wx,
      y: this.y + box.y,
      w: box.w,
      h: box.h,
    };
  }

  getPushbox() {
    const preset = !this.isGrounded()
      ? PUSHBOX.JUMP
      : (this.state === STATE.CROUCH || this.state === STATE.BLOCK_CROUCH)
        ? PUSHBOX.CROUCH
        : PUSHBOX.STAND;
    return {
      x: this.x - preset.w * 0.5,
      y: this.y - preset.h,
      w: preset.w,
      h: preset.h,
    };
  }

  /**
   * Separate Hurtbox evaluator (returns empty array during Knockdown / Wakeup invulnerability).
   */
  getHurtboxes() {
    if (this.invulnFrames > 0 || this.state === STATE.KNOCKDOWN || this.state === STATE.WAKEUP || this.state === STATE.DEFEAT) {
      return [];
    }
    let preset = HURTBOX_PRESETS.STANDING;
    if (!this.isGrounded()) {
      preset = HURTBOX_PRESETS.JUMPING;
    } else if (this.state === STATE.CROUCH || this.state === STATE.BLOCK_CROUCH) {
      preset = HURTBOX_PRESETS.CROUCHING;
    }
    return preset.map((b) => this.toWorldBox(b));
  }

  /**
   * Separate active Hitbox evaluator (only populated during active frames of melee/rush attacks).
   */
  getActiveHitbox() {
    if (!this.isAttacking() || this.hitRegistered) return null;
    const atk = ATTACK_DATA[this.state];
    if (!atk || !atk.hitbox) return null;
    if (this.stateFrame >= atk.startup && this.stateFrame < atk.startup + atk.active) {
      return this.toWorldBox(atk.hitbox);
    }
    return null;
  }

  /**
   * Record relative directional inputs to detect classic ↓↘→ (QCF) & ↓↙← (QCB) motion commands!
   */
  recordDirection(input) {
    const fwd = this.facing === 1 ? input.right : input.left;
    const back = this.facing === 1 ? input.left : input.right;
    let code = 5;
    if (input.down && fwd) code = 3;
    else if (input.down && back) code = 1;
    else if (input.down) code = 2;
    else if (fwd) code = 6;
    else if (back) code = 4;

    const last = this.motionHistory[this.motionHistory.length - 1];
    if (!last || last.code !== code) {
      this.motionHistory.push({ code, age: 0 });
      if (this.motionHistory.length > 8) this.motionHistory.shift();
    }
    for (let i = this.motionHistory.length - 1; i >= 0; i--) {
      this.motionHistory[i].age += 1;
      if (this.motionHistory[i].age > 16) this.motionHistory.splice(i, 1);
    }
  }

  hasMotion(seq) {
    let idx = 0;
    for (let i = 0; i < this.motionHistory.length; i++) {
      if (this.motionHistory[i].code === seq[idx]) {
        idx++;
        if (idx === seq.length) return true;
      }
    }
    return false;
  }

  canBlockAttack(input, attackSpec) {
    if (!this.isGrounded()) return false;
    if (this.isAttacking() || this.state === STATE.HITSTUN || this.state === STATE.KNOCKDOWN || this.state === STATE.WAKEUP) {
      return false;
    }
    const holdingBack = this.facing === 1 ? input.left : input.right;
    if (!holdingBack) return false;
    // Low kicks require crouching block; overheads require standing block
    if (attackSpec.low && !input.down) return false;
    if (attackSpec.overhead && input.down) return false;
    return true;
  }

  step(dt, input, opponent, callbacks) {
    this.stateFrame++;
    this.stateTime += dt;
    if (this.invulnFrames > 0) this.invulnFrames--;
    if (this.flashFrames > 0) this.flashFrames--;
    if (this.specialCooldown > 0) this.specialCooldown = Math.max(0, this.specialCooldown - dt);
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.comboCount = 0;
    }

    // Smooth red damage drain trail behind yellow HP bar
    if (this.displayHp > this.hp) {
      this.displayHp = Math.max(this.hp, this.displayHp - 360 * dt);
    } else {
      this.displayHp = this.hp;
    }

    this.recordDirection(input);

    // Victory / Defeat locked states
    if (this.state === STATE.VICTORY || this.state === STATE.DEFEAT) {
      this.vx *= Math.pow(0.02, dt);
      this.integratePhysics(dt);
      return;
    }

    // 1. KNOCKDOWN (arc launch + ground bounce + brief floor rest -> WAKEUP invuln!)
    if (this.state === STATE.KNOCKDOWN) {
      this.integratePhysics(dt);
      if (this.isGrounded()) {
        this.vx *= Math.pow(0.015, dt);
        this.knockdownTimer -= dt;
        if (this.hp <= 0) {
          this.setState(STATE.DEFEAT);
        } else if (this.knockdownTimer <= 0) {
          this.setState(STATE.WAKEUP);
          this.invulnFrames = 20; // Classic wakeup invincibility!
        }
      }
      return;
    }

    // 2. WAKEUP (invincible recovery frames)
    if (this.state === STATE.WAKEUP) {
      this.vx *= Math.pow(0.01, dt);
      this.integratePhysics(dt);
      if (this.stateFrame >= 14) {
        this.setState(STATE.IDLE);
      }
      return;
    }

    // 3. HITSTUN / BLOCKSTUN
    if (this.state === STATE.HITSTUN || this.state === STATE.BLOCK_STAND || this.state === STATE.BLOCK_CROUCH) {
      this.stunFrames--;
      this.vx *= Math.pow(0.04, dt);
      this.integratePhysics(dt);
      if (this.stunFrames <= 0) {
        if (this.isGrounded()) {
          this.setState(input.down ? STATE.CROUCH : STATE.IDLE);
        } else {
          this.setState(STATE.JUMP);
        }
      }
      return;
    }

    // 4. ATTACK STATES (with special-cancel on LP/LK hits + projectile spawn + rush momentum!)
    if (this.isAttacking()) {
      const atk = ATTACK_DATA[this.state];
      const totalFrames = atk.startup + atk.active + atk.recovery;

      // Special projectile spawn on exact release frame
      if (this.state === STATE.SPECIAL_PROJ && !this.projSpawned && this.stateFrame >= atk.spawnFrame) {
        this.projSpawned = true;
        this.specialCooldown = 0.68;
        const px = this.x + this.facing * 56;
        const py = this.y - 74;
        callbacks.onSpawnProjectile(new Projectile(this, px, py, this.facing * this.spec.projSpeed, atk));
      }

      // Rush special forward burst during active frames
      if (this.state === STATE.SPECIAL_RUSH) {
        if (this.stateFrame >= atk.startup && this.stateFrame < atk.startup + atk.active) {
          this.vx = this.facing * atk.rushSpeed;
        } else {
          this.vx *= Math.pow(0.02, dt);
        }
      } else if (this.isGrounded()) {
        this.vx *= Math.pow(0.02, dt);
      }

      // Allow light attacks to cancel into specials on hit for crispy 90s combos!
      if ((this.state === STATE.LP || this.state === STATE.LK) && this.hitRegistered && this.specialCooldown <= 0) {
        if (input.justProj) {
          this.startAttack(STATE.SPECIAL_PROJ, callbacks);
          return;
        }
        if (input.justRush) {
          this.startAttack(STATE.SPECIAL_RUSH, callbacks);
          return;
        }
      }

      this.integratePhysics(dt);

      // Landing cancels jump attacks cleanly
      if (!this.isGrounded() && this.y >= GAME.GROUND_Y - 0.5) {
        this.y = GAME.GROUND_Y;
        this.vy = 0;
        this.airAttacked = false;
        this.setState(STATE.IDLE);
        return;
      }

      if (this.stateFrame >= totalFrames) {
        this.setState(this.isGrounded() ? (input.down ? STATE.CROUCH : STATE.IDLE) : STATE.JUMP);
      }
      return;
    }

    // 5. AIRBORNE JUMP STATE (supports jump-in attacks!)
    if (!this.isGrounded() || this.state === STATE.JUMP) {
      if (!this.airAttacked) {
        if (input.justLP) { this.airAttacked = true; this.startAttack(STATE.LP, callbacks); return; }
        if (input.justHP) { this.airAttacked = true; this.startAttack(STATE.HP, callbacks); return; }
        if (input.justLK) { this.airAttacked = true; this.startAttack(STATE.LK, callbacks); return; }
        if (input.justHK) { this.airAttacked = true; this.startAttack(STATE.HK, callbacks); return; }
      }
      this.integratePhysics(dt);
      if (this.isGrounded()) {
        this.vy = 0;
        this.vx = 0;
        this.airAttacked = false;
        callbacks.onLand(this);
        this.setState(input.down ? STATE.CROUCH : STATE.IDLE);
      }
      return;
    }

    // 6. GROUNDED NEUTRAL STATES (Auto-face opponent)
    if (opponent) {
      this.facing = opponent.x >= this.x ? 1 : -1;
    }

    // Check Specials first (1-button OR classic ↓↘→ + P / ↓↙← + K motion!)
    const qcfMotion = this.hasMotion([2, 3, 6]) || this.hasMotion([2, 6]);
    const qcbMotion = this.hasMotion([2, 1, 4]) || this.hasMotion([2, 4]);
    if (this.specialCooldown <= 0) {
      if (input.justProj || (qcfMotion && (input.justLP || input.justHP))) {
        this.startAttack(STATE.SPECIAL_PROJ, callbacks);
        return;
      }
      if (input.justRush || (qcbMotion && (input.justLK || input.justHK))) {
        this.specialCooldown = 0.55;
        this.startAttack(STATE.SPECIAL_RUSH, callbacks);
        return;
      }
    }

    // Normal Attacks
    if (input.justLP) { this.startAttack(STATE.LP, callbacks); return; }
    if (input.justHP) { this.startAttack(STATE.HP, callbacks); return; }
    if (input.justLK) { this.startAttack(STATE.LK, callbacks); return; }
    if (input.justHK) { this.startAttack(STATE.HK, callbacks); return; }

    // Jump Initiation
    if (input.up) {
      const moveDir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
      this.vx = moveDir * this.spec.jumpVx;
      this.vy = this.spec.jumpVy;
      this.y = GAME.GROUND_Y - 1;
      this.airAttacked = false;
      this.setState(STATE.JUMP);
      callbacks.onJump(this);
      return;
    }

    // Crouch
    if (input.down) {
      this.vx = 0;
      this.setState(STATE.CROUCH);
      return;
    }

    // Walk Forward / Backward
    const moveDir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    if (moveDir !== 0) {
      const isFwd = moveDir === this.facing;
      this.vx = moveDir * (isFwd ? this.spec.walkFwd : this.spec.walkBack);
      this.setState(isFwd ? STATE.WALK_FWD : STATE.WALK_BACK);
    } else {
      this.vx = 0;
      this.setState(STATE.IDLE);
    }

    this.integratePhysics(dt);
  }

  startAttack(atkState, callbacks) {
    const atk = ATTACK_DATA[atkState];
    this.setState(atkState);
    if (atk && atk.whoosh && callbacks && callbacks.onAttackStart) {
      callbacks.onAttackStart(this, atk);
    }
  }

  applyHit(attacker, attackSpec, blocked, isKoBlow) {
    const dmgScale = attacker ? attacker.spec.dmgScale : 1.0;
    const rawDamage = blocked ? (attackSpec.chip || 0) : Math.round(attackSpec.damage * dmgScale);
    this.hp = Math.max(0, this.hp - rawDamage);

    const pushDir = attacker ? (this.x >= attacker.x ? 1 : -1) : -this.facing;
    const pushVel = (blocked ? attackSpec.pushback * 0.62 : attackSpec.pushback) * pushDir;

    if (isKoBlow || this.hp <= 0) {
      this.hp = 0;
      this.vx = pushDir * 380;
      this.vy = -520;
      this.y = Math.min(this.y, GAME.GROUND_Y - 2);
      this.knockdownTimer = 1.4;
      this.flashFrames = 10;
      this.setState(STATE.KNOCKDOWN);
      return;
    }

    if (blocked) {
      this.vx = pushVel;
      this.stunFrames = attackSpec.blockstun;
      this.setState(this.state === STATE.CROUCH || this.state === STATE.BLOCK_CROUCH ? STATE.BLOCK_CROUCH : STATE.BLOCK_STAND);
      return;
    }

    // Clean Hit!
    this.flashFrames = 5;
    if (attackSpec.knockdown || !this.isGrounded()) {
      this.vx = pushDir * Math.max(240, attackSpec.pushback * 0.78);
      this.vy = attackSpec.launchVy || -430;
      this.y = Math.min(this.y, GAME.GROUND_Y - 2);
      this.knockdownTimer = 0.62;
      this.setState(STATE.KNOCKDOWN);
    } else {
      this.vx = pushVel;
      this.stunFrames = attackSpec.hitstun;
      this.setState(STATE.HITSTUN);
    }
  }

  integratePhysics(dt) {
    this.x += this.vx * dt;
    if (!this.isGrounded() || this.vy < 0) {
      this.vy += GAME.GRAVITY * dt;
      this.y += this.vy * dt;
      if (this.y >= GAME.GROUND_Y) {
        this.y = GAME.GROUND_Y;
        if (this.state === STATE.KNOCKDOWN && this.vy > 260) {
          // Classic arcade ground bounce on knockdown!
          this.vy = -this.vy * 0.34;
        } else {
          this.vy = 0;
        }
      }
    }
    this.x = Math.max(GAME.STAGE_PAD, Math.min(GAME.WORLD_W - GAME.STAGE_PAD, this.x));
  }

  draw(ctx, camX) {
    const sx = this.x - camX + this.shakeOffset;
    const sy = this.y;

    // Ground ellipse shadow (shrinks naturally as fighter jumps higher!)
    const heightRatio = Math.max(0.35, 1 - (GAME.GROUND_Y - this.y) / 260);
    ctx.save();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
    ctx.beginPath();
    ctx.ellipse(sx, GAME.GROUND_Y + 2, 34 * heightRatio, 8 * heightRatio, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Subtle white blink during wakeup invincibility frames
    if (this.invulnFrames > 0 && Math.floor(this.invulnFrames / 3) % 2 === 0) {
      ctx.save();
      ctx.globalAlpha = 0.62;
      this.atlas.draw(ctx, this.state, this.stateTime, sx, sy, this.facing, true);
      ctx.restore();
      return;
    }

    this.atlas.draw(ctx, this.state, this.stateTime, sx, sy, this.facing, this.flashFrames > 0);
  }
}
