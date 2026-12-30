/* ==========================================================================
   距離感知格鬥 AI 對手（支援「簡單 EASY」與「困難 HARD」模式）
   ========================================================================== */

import { STATE } from './config.js';

export function createEmptyInput() {
  return {
    left: false,
    right: false,
    up: false,
    down: false,
    justLP: false,
    justHP: false,
    justLK: false,
    justHK: false,
    justProj: false,
    justRush: false,
  };
}

export class FighterAI {
  constructor(difficulty = 'easy') {
    this.setDifficulty(difficulty);
    this.reset();
  }

  setDifficulty(mode) {
    this.difficulty = mode === 'hard' ? 'hard' : 'easy';
  }

  reset() {
    this.thinkTimer = 0.15;
    this.intent = 'idle'; // 'advance' | 'retreat' | 'block' | 'crouch_block' | 'idle'
    this.intentDuration = 0.25;
  }

  decide(dt, self, opponent, projectiles) {
    const input = createEmptyInput();
    if (!self || !opponent) return input;

    const isHard = this.difficulty === 'hard';
    const dx = opponent.x - self.x;
    const dist = Math.abs(dx);
    const dirToOpp = dx >= 0 ? 1 : -1;
    const backIsLeft = self.facing === 1;

    // 1. Check incoming opponent projectile!
    let incomingProj = null;
    for (let i = 0; i < projectiles.length; i++) {
      const p = projectiles[i];
      if (!p.alive || p.owner === self) continue;
      const pdx = self.x - p.x;
      if (Math.sign(pdx) === Math.sign(p.vx) && Math.abs(pdx) < 190) {
        incomingProj = p;
        break;
      }
    }

    if (incomingProj && self.isGrounded() && self.isActionable()) {
      const pDist = Math.abs(self.x - incomingProj.x);
      if (pDist < 125 && pDist > 68 && Math.random() < (isHard ? 0.55 : 0.22)) {
        // Jump forward over fireball!
        input.up = true;
        if (dirToOpp > 0) input.right = true; else input.left = true;
        return input;
      }
      if (Math.random() < (isHard ? 0.84 : 0.42)) {
        // Hold back to block incoming projectile!
        if (backIsLeft) input.left = true; else input.right = true;
        return input;
      }
    }

    // 2. Reactive defense when opponent is attacking nearby!
    if (opponent.isAttacking() && dist < 135 && self.isGrounded() && self.isActionable()) {
      const blockChance = isHard ? 0.72 : 0.28;
      if (this.intent === 'block' || this.intent === 'crouch_block' || Math.random() < blockChance * dt * 16) {
        this.intent = opponent.state === STATE.LK ? 'crouch_block' : 'block';
        this.intentDuration = isHard ? 0.26 : 0.20;
      }
    }

    // 3. Anti-air punish when player jumps in close (Hard mode reacts sharply!)
    if (!opponent.isGrounded() && dist < 125 && self.isGrounded() && self.isActionable()) {
      if (Math.random() < (isHard ? 0.28 : 0.05)) {
        input.justHP = true;
        return input;
      }
    }

    // 4. Periodic tactical decision update
    this.thinkTimer -= dt;
    this.intentDuration -= dt;
    if (this.thinkTimer <= 0) {
      this.thinkTimer = isHard ? (0.09 + Math.random() * 0.11) : (0.24 + Math.random() * 0.28);
      const r = Math.random();

      if (dist > 280) {
        // Far range: throw projectile or close distance
        if (self.specialCooldown <= 0 && r < (isHard ? 0.36 : 0.18)) {
          input.justProj = true;
          return input;
        }
        if (self.specialCooldown <= 0 && r < (isHard ? 0.50 : 0.25)) {
          input.justRush = true;
          return input;
        }
        this.intent = r < 0.85 ? 'advance' : 'idle';
        this.intentDuration = 0.28;
      } else if (dist > 118) {
        // Mid range: footsies, pokes, rush punish, jump-in
        if (r < (isHard ? 0.24 : 0.12)) {
          input.justHK = true;
          return input;
        }
        if (r < (isHard ? 0.42 : 0.22) && self.specialCooldown <= 0) {
          input.justRush = true;
          return input;
        }
        if (r < (isHard ? 0.54 : 0.30) && self.specialCooldown <= 0) {
          input.justProj = true;
          return input;
        }
        if (r < (isHard ? 0.66 : 0.36)) {
          // Jump-in attack!
          input.up = true;
          if (dirToOpp > 0) input.right = true; else input.left = true;
          return input;
        }
        this.intent = r < 0.86 ? 'advance' : 'retreat';
        this.intentDuration = 0.22;
      } else {
        // Close range: fast pokes, light-to-heavy combos, low kick mixup, occasional block
        if (r < (isHard ? 0.28 : 0.18)) {
          input.justLP = true;
          return input;
        }
        if (r < (isHard ? 0.50 : 0.32)) {
          input.justLK = true;
          return input;
        }
        if (r < (isHard ? 0.68 : 0.44)) {
          input.justHP = true;
          return input;
        }
        if (r < (isHard ? 0.82 : 0.54)) {
          input.justHK = true;
          return input;
        }
        this.intent = r < 0.92 ? 'block' : 'retreat';
        this.intentDuration = 0.22;
      }
    }

    // Air attack during jump-in!
    if (!self.isGrounded() && !self.airAttacked && dist < 110 && self.vy > -80) {
      if (Math.random() < (isHard ? 0.45 : 0.18)) {
        input.justHK = true;
        return input;
      }
    }

    // Execute current movement / guard intent
    if (this.intentDuration > 0) {
      if (this.intent === 'advance') {
        if (dirToOpp > 0) input.right = true; else input.left = true;
      } else if (this.intent === 'retreat' || this.intent === 'block') {
        if (backIsLeft) input.left = true; else input.right = true;
      } else if (this.intent === 'crouch_block') {
        input.down = true;
        if (backIsLeft) input.left = true; else input.right = true;
      }
    }

    return input;
  }
}
