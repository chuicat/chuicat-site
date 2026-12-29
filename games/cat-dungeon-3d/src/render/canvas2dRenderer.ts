import type { BattleEvent, BattleSnapshot, ProjectileState, UnitState } from '../core/types.js';
import type { IRenderer } from './renderer.js';

interface FloatingText {
  x: number;
  z: number;
  text: string;
  color: string;
  age: number;
  duration: number;
  scale: number;
  risePx: number;
}

interface BurstEffect {
  x: number;
  z: number;
  color: string;
  age: number;
  duration: number;
  maxRadius: number;
}

export class Canvas2DRenderer implements IRenderer {
  private container: HTMLElement | null = null;
  private canvas: HTMLCanvasElement | null = null;
  private ctx: CanvasRenderingContext2D | null = null;
  private width: number = 390;
  private height: number = 520;
  private dpr: number = 1;
  private clock: number = 0;

  private floaters: FloatingText[] = [];
  private bursts: BurstEffect[] = [];
  private shakeTime: number = 0;
  private shakeIntensity: number = 0;

  public mount(container: HTMLElement): void {
    this.container = container;
    this.canvas = document.createElement('canvas');
    this.canvas.setAttribute('aria-label', '奶黃包地牢遠征戰鬥畫面');
    container.innerHTML = '';
    container.appendChild(this.canvas);
    this.ctx = this.canvas.getContext('2d');
    this.resize();
  }

  public resize(): void {
    if (!this.container || !this.canvas || !this.ctx) return;
    const rect = this.container.getBoundingClientRect();
    this.width = Math.max(240, Math.round(rect.width || 390));
    this.height = Math.max(260, Math.round(rect.height || 520));
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  public render(snapshot: BattleSnapshot, events: BattleEvent[], dt: number): void {
    if (!this.ctx) return;
    const safeDt = Math.min(Math.max(dt, 0), 0.1);
    this.clock += safeDt;

    this.ingestEvents(events);
    this.updateEffects(safeDt);

    const ctx = this.ctx;
    ctx.save();
    if (this.shakeTime > 0) {
      const mag = this.shakeIntensity * (this.shakeTime / 0.25);
      ctx.translate((Math.random() - 0.5) * mag * 2, (Math.random() - 0.5) * mag * 2);
    }

    this.drawDungeonBackground(ctx, snapshot);
    this.drawBursts(ctx);

    // Depth-sort all units back-to-front (smaller z first)
    const renderUnits: UnitState[] = [...snapshot.enemies, ...snapshot.heroes];
    if (snapshot.guestUnit) renderUnits.push(snapshot.guestUnit);
    renderUnits.sort((a, b) => a.z - b.z);

    for (const unit of renderUnits) {
      this.drawUnit(ctx, unit);
    }

    for (const proj of snapshot.projectiles) {
      this.drawProjectile(ctx, proj);
    }

    this.drawFloatingTexts(ctx);
    this.drawBossHudBar(ctx, snapshot);
    this.drawWaveRibbon(ctx, snapshot);

    ctx.restore();
  }

  public dispose(): void {
    if (this.container) {
      this.container.innerHTML = '';
    }
    this.container = null;
    this.canvas = null;
    this.ctx = null;
    this.floaters = [];
    this.bursts = [];
  }

  private project(x: number, z: number): { sx: number; sy: number; scale: number } {
    // Map normalized z in [-1, 1] -> screen Y with slight dungeon perspective
    const depth01 = (z + 1) * 0.5; // 0 = far top, 1 = near bottom
    const sy = this.height * (0.14 + depth01 * 0.76);
    const persp = 0.78 + depth01 * 0.32;
    const sx = this.width * 0.5 + x * (this.width * 0.43) * persp;
    return { sx, sy, scale: persp };
  }

  private ingestEvents(events: BattleEvent[]): void {
    for (const ev of events) {
      if (ev.kind === 'crit' || ev.kind === 'boss_spawn' || (ev.kind === 'ko' && ev.isBoss)) {
        this.shakeTime = 0.25;
        this.shakeIntensity = ev.kind === 'boss_spawn' ? 7 : 4.5;
      }

      const isSkill = ev.kind === 'skill' || ev.kind === 'buff' || ev.kind === 'shield' || ev.kind === 'boss_spawn';
      const isHeal = ev.kind === 'heal' || ev.kind === 'revive' || ev.kind === 'upgrade';

      this.floaters.push({
        x: ev.x,
        z: ev.z,
        text: ev.text,
        color: ev.color,
        age: 0,
        duration: isSkill ? 1.15 : 0.85,
        scale: ev.kind === 'crit' || isSkill ? 1.18 : 1.0,
        risePx: isSkill ? 36 : 44,
      });

      if (ev.kind === 'crit' || ev.kind === 'skill' || ev.kind === 'ko' || isHeal || ev.kind === 'shield') {
        this.bursts.push({
          x: ev.x,
          z: ev.z,
          color: ev.color,
          age: 0,
          duration: isSkill ? 0.48 : 0.34,
          maxRadius: ev.isBoss ? 72 : isSkill ? 46 : 30,
        });
      }
    }
    if (this.floaters.length > 48) {
      this.floaters.splice(0, this.floaters.length - 48);
    }
  }

  private updateEffects(dt: number): void {
    if (this.shakeTime > 0) {
      this.shakeTime = Math.max(0, this.shakeTime - dt);
    }
    for (let i = this.floaters.length - 1; i >= 0; i--) {
      this.floaters[i].age += dt;
      if (this.floaters[i].age >= this.floaters[i].duration) {
        this.floaters.splice(i, 1);
      }
    }
    for (let i = this.bursts.length - 1; i >= 0; i--) {
      this.bursts[i].age += dt;
      if (this.bursts[i].age >= this.bursts[i].duration) {
        this.bursts.splice(i, 1);
      }
    }
  }

  private drawDungeonBackground(ctx: CanvasRenderingContext2D, snapshot: BattleSnapshot): void {
    const w = this.width;
    const h = this.height;
    const isBoss = snapshot.isBossWave;

    // Deep atmospheric stone ceiling -> corridor gradient
    const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
    if (isBoss) {
      bgGrad.addColorStop(0, '#230a18');
      bgGrad.addColorStop(0.42, '#1f112c');
      bgGrad.addColorStop(1, '#120d22');
    } else {
      bgGrad.addColorStop(0, '#100c20');
      bgGrad.addColorStop(0.4, '#1b1536');
      bgGrad.addColorStop(1, '#120e24');
    }
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    // Perspective stone corridor floor trapezoid
    const topHalfW = w * 0.34;
    const botHalfW = w * 0.52;
    const floorTopY = h * 0.09;
    const floorBotY = h;

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(w * 0.5 - topHalfW, floorTopY);
    ctx.lineTo(w * 0.5 + topHalfW, floorTopY);
    ctx.lineTo(w * 0.5 + botHalfW, floorBotY);
    ctx.lineTo(w * 0.5 - botHalfW, floorBotY);
    ctx.closePath();

    const floorGrad = ctx.createLinearGradient(0, floorTopY, 0, floorBotY);
    floorGrad.addColorStop(0, isBoss ? '#2a1328' : '#1d1737');
    floorGrad.addColorStop(0.5, isBoss ? '#311a34' : '#251f46');
    floorGrad.addColorStop(1, '#1a1530');
    ctx.fillStyle = floorGrad;
    ctx.fill();

    // Stone tile perspective grid scrolling with marchOffset
    ctx.clip();
    ctx.strokeStyle = isBoss ? 'rgba(248, 113, 113, 0.16)' : 'rgba(167, 139, 250, 0.14)';
    ctx.lineWidth = 1.2;

    const rows = 9;
    const scrollFrac = snapshot.marchOffset % 1;
    for (let i = -1; i <= rows; i++) {
      const f = (i + scrollFrac) / rows;
      if (f < 0 || f > 1.05) continue;
      const y = floorTopY + Math.pow(f, 1.35) * (floorBotY - floorTopY);
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    const cols = 4;
    for (let c = -cols; c <= cols; c++) {
      const frac = c / cols;
      ctx.beginPath();
      ctx.moveTo(w * 0.5 + frac * topHalfW, floorTopY);
      ctx.lineTo(w * 0.5 + frac * botHalfW, floorBotY);
      ctx.stroke();
    }

    // Center combat midline rune
    const midY = this.project(0, -0.02).sy;
    ctx.strokeStyle = isBoss ? 'rgba(251, 113, 133, 0.32)' : 'rgba(251, 191, 36, 0.22)';
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(w * 0.12, midY);
    ctx.lineTo(w * 0.88, midY);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // Dungeon archway + flickering wall torches
    const flicker = 0.86 + Math.sin(this.clock * 9.5) * 0.14;
    const torchYs = [h * 0.22, h * 0.56];
    for (const ty of torchYs) {
      const tDepth = (ty - floorTopY) / (floorBotY - floorTopY);
      const wallOffset = topHalfW + (botHalfW - topHalfW) * Math.max(0, tDepth);
      const leftX = Math.max(14, w * 0.5 - wallOffset - 2);
      const rightX = Math.min(w - 14, w * 0.5 + wallOffset + 2);

      for (const tx of [leftX, rightX]) {
        const glow = ctx.createRadialGradient(tx, ty, 2, tx, ty, 46 * flicker);
        glow.addColorStop(0, isBoss ? 'rgba(239, 68, 68, 0.45)' : 'rgba(251, 191, 36, 0.38)');
        glow.addColorStop(1, 'rgba(251, 191, 36, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(tx, ty, 46 * flicker, 0, Math.PI * 2);
        ctx.fill();

        // Torch flame dot
        ctx.fillStyle = isBoss ? '#fca5a5' : '#fde047';
        ctx.beginPath();
        ctx.arc(tx, ty, 3.6 * flicker, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Subtle vignette
    const vig = ctx.createRadialGradient(w * 0.5, h * 0.5, w * 0.25, w * 0.5, h * 0.5, h * 0.72);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(5, 4, 12, 0.48)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, w, h);
  }

  private drawUnit(ctx: CanvasRenderingContext2D, unit: UnitState): void {
    // Compute lunge offset during attack animation
    let drawX = unit.x;
    let drawZ = unit.z;
    if (unit.attackAnimTimer > 0 && unit.alive) {
      const p = Math.sin((unit.attackAnimTimer / 0.28) * Math.PI);
      const lunge = unit.team === 'enemy' ? 0.12 : -0.12;
      drawZ += lunge * p;
      drawX += (unit.targetX - unit.x) * 0.12 * p;
    }

    const pos = this.project(drawX, drawZ);
    const baseR = 23 * unit.radiusScale * pos.scale;
    const bob = unit.alive ? Math.sin(this.clock * 4.2 + unit.homeX * 5) * 2.5 : 0;
    const cx = pos.sx;
    const cy = pos.sy + bob;

    ctx.save();
    if (!unit.alive) {
      ctx.globalAlpha = 0.34;
    }

    // Ground shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
    ctx.beginPath();
    ctx.ellipse(cx, pos.sy + baseR * 0.85, baseR * 0.95, baseR * 0.36, 0, 0, Math.PI * 2);
    ctx.fill();

    // Guest glowing star ring
    if (unit.team === 'guest') {
      ctx.strokeStyle = unit.color;
      ctx.lineWidth = 2.5;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.ellipse(cx, pos.sy + baseR * 0.82, baseR * 1.15, baseR * 0.46, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Skill cast golden aura
    if (unit.castAnimTimer > 0 && unit.alive) {
      const pulse = 1 + (0.65 - unit.castAnimTimer) * 0.55;
      ctx.strokeStyle = unit.accentColor;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(cx, cy, baseR * pulse, 0, Math.PI * 2);
      ctx.stroke();
    }

    // ATK Buff ring (from Chef Cat)
    if (unit.atkBuffTimer > 0 && unit.alive) {
      ctx.strokeStyle = 'rgba(251, 146, 60, 0.85)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, baseR * 1.24, 0, Math.PI * 2);
      ctx.stroke();
    }

    if (unit.isBoss) {
      this.drawMechCatBossBody(ctx, cx, cy, baseR, unit);
    } else if (unit.team === 'hero' || unit.team === 'guest') {
      this.drawCatHeroBody(ctx, cx, cy, baseR, unit);
    } else {
      this.drawEnemyMobBody(ctx, cx, cy, baseR, unit);
    }

    // Shield bubble overlay (Tank skill)
    if (unit.shieldTimer > 0 && unit.alive) {
      ctx.fillStyle = 'rgba(56, 189, 248, 0.16)';
      ctx.strokeStyle = 'rgba(125, 211, 252, 0.9)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, baseR * 1.16, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // KO marker or HP/MP bars
    if (!unit.alive) {
      ctx.globalAlpha = 0.95;
      ctx.font = `900 ${Math.round(12 * pos.scale)}px "Noto Sans TC", sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fca5a5';
      ctx.fillText('倒地', cx, cy + 4);
    } else {
      this.drawUnitBars(ctx, cx, cy, baseR, unit, pos.scale);
    }

    ctx.restore();
  }

  private drawCatHeroBody(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    r: number,
    unit: UnitState
  ): void {
    const flash = unit.hitFlashTimer > 0;
    const earH = r * 0.62;

    // Cat ears
    ctx.fillStyle = flash ? '#ffffff' : unit.furColor;
    ctx.strokeStyle = unit.color;
    ctx.lineWidth = 2.2;
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(cx + dir * r * 0.25, cy - r * 0.72);
      ctx.lineTo(cx + dir * r * 0.85, cy - r * 0.85 - earH * 0.45);
      ctx.lineTo(cx + dir * r * 0.82, cy - r * 0.18);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Inner pink ear
      ctx.fillStyle = '#fda4af';
      ctx.beginPath();
      ctx.moveTo(cx + dir * r * 0.36, cy - r * 0.66);
      ctx.lineTo(cx + dir * r * 0.73, cy - r * 0.75 - earH * 0.24);
      ctx.lineTo(cx + dir * r * 0.7, cy - r * 0.32);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = flash ? '#ffffff' : unit.furColor;
    }

    // Round cat head/body token
    const bodyGrad = ctx.createRadialGradient(cx - r * 0.28, cy - r * 0.32, r * 0.12, cx, cy, r);
    bodyGrad.addColorStop(0, flash ? '#ffffff' : '#ffffff');
    bodyGrad.addColorStop(0.28, flash ? '#fef08a' : unit.furColor);
    bodyGrad.addColorStop(1, flash ? '#fca5a5' : unit.color);

    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 2.6;
    ctx.strokeStyle = unit.accentColor;
    ctx.stroke();

    // Cute cat eyes (yellow eyes for 奶黃包!)
    const eyeColor = unit.templateId === 'healer' ? '#f59e0b' : '#1e1b4b';
    ctx.fillStyle = eyeColor;
    ctx.beginPath();
    ctx.arc(cx - r * 0.3, cy - r * 0.1, r * 0.14, 0, Math.PI * 2);
    ctx.arc(cx + r * 0.3, cy - r * 0.1, r * 0.14, 0, Math.PI * 2);
    ctx.fill();

    // Tiny white eye highlights
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(cx - r * 0.34, cy - r * 0.14, r * 0.05, 0, Math.PI * 2);
    ctx.arc(cx + r * 0.26, cy - r * 0.14, r * 0.05, 0, Math.PI * 2);
    ctx.fill();

    // Cat mouth "w"
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx - r * 0.09, cy + r * 0.12, r * 0.09, 0.1, Math.PI - 0.1);
    ctx.arc(cx + r * 0.09, cy + r * 0.12, r * 0.09, 0.1, Math.PI - 0.1);
    ctx.stroke();

    // Role emblem badge on lower-right rim
    ctx.fillStyle = '#141026';
    ctx.beginPath();
    ctx.arc(cx + r * 0.68, cy + r * 0.56, r * 0.42, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = unit.color;
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.font = `${Math.round(r * 0.56)}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(unit.icon, cx + r * 0.68, cy + r * 0.58);
  }

  private drawEnemyMobBody(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    r: number,
    unit: UnitState
  ): void {
    const flash = unit.hitFlashTimer > 0;
    const grad = ctx.createRadialGradient(cx - r * 0.25, cy - r * 0.25, r * 0.1, cx, cy, r);
    grad.addColorStop(0, flash ? '#ffffff' : unit.accentColor);
    grad.addColorStop(1, flash ? '#fca5a5' : unit.color);

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = '#0f172a';
    ctx.stroke();

    ctx.font = `${Math.round(r * 1.02)}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(unit.icon, cx, cy + 1);
  }

  private drawMechCatBossBody(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    r: number,
    unit: UnitState
  ): void {
    const flash = unit.hitFlashTimer > 0;
    const pulse = 0.85 + Math.sin(this.clock * 6) * 0.15;

    // Crimson boss aura
    const aura = ctx.createRadialGradient(cx, cy, r * 0.4, cx, cy, r * 1.65 * pulse);
    aura.addColorStop(0, 'rgba(239, 68, 68, 0.45)');
    aura.addColorStop(1, 'rgba(239, 68, 68, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 1.65 * pulse, 0, Math.PI * 2);
    ctx.fill();

    // Mechanical cat ears (sharp steel triangles)
    ctx.fillStyle = flash ? '#ffffff' : '#475569';
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2.5;
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(cx + dir * r * 0.28, cy - r * 0.72);
      ctx.lineTo(cx + dir * r * 0.92, cy - r * 1.24);
      ctx.lineTo(cx + dir * r * 0.86, cy - r * 0.22);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Armored chassis
    const hull = ctx.createLinearGradient(cx, cy - r, cx, cy + r);
    hull.addColorStop(0, flash ? '#ffffff' : '#64748b');
    hull.addColorStop(0.55, flash ? '#fecaca' : '#991b1b');
    hull.addColorStop(1, '#1e293b');
    ctx.fillStyle = hull;
    ctx.beginPath();
    ctx.roundRect(cx - r, cy - r * 0.88, r * 2, r * 1.76, r * 0.46);
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#fef08a';
    ctx.stroke();

    // Glowing yellow-red visor
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.roundRect(cx - r * 0.7, cy - r * 0.34, r * 1.4, r * 0.44, 6);
    ctx.fill();

    ctx.fillStyle = '#fde047';
    ctx.shadowColor = '#ef4444';
    ctx.shadowBlur = 10;
    ctx.fillRect(cx - r * 0.48, cy - r * 0.22, r * 0.32, r * 0.2);
    ctx.fillRect(cx + r * 0.16, cy - r * 0.22, r * 0.32, r * 0.2);
    ctx.shadowBlur = 0;

    // Crown badge
    ctx.font = `${Math.round(r * 0.56)}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('👑', cx, cy - r * 1.08);
  }

  private drawUnitBars(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    r: number,
    unit: UnitState,
    scale: number
  ): void {
    const barW = Math.max(36, r * 2.15);
    const topY = cy - r - (unit.isBoss ? 24 : 15);

    // Name tag (short)
    ctx.font = `900 ${Math.round((unit.isBoss ? 12 : 10) * scale)}px "Noto Sans TC", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = 'rgba(0,0,0,0.75)';
    ctx.fillText(unit.shortName, cx + 1, topY - 3);
    ctx.fillStyle = unit.team === 'guest' ? '#7dd3fc' : unit.isBoss ? '#fef08a' : '#f8fafc';
    ctx.fillText(unit.shortName, cx, topY - 4);

    if (unit.team === 'guest') {
      // Guest shows action charge bar only
      const ratio = Math.max(0, Math.min(1, unit.mp / unit.maxMp));
      ctx.fillStyle = 'rgba(0,0,0,0.62)';
      ctx.fillRect(cx - barW / 2, topY, barW, 5);
      ctx.fillStyle = unit.color;
      ctx.fillRect(cx - barW / 2, topY, barW * ratio, 5);
      return;
    }

    // HP bar
    const hpRatio = Math.max(0, Math.min(1, unit.hp / unit.maxHp));
    ctx.fillStyle = 'rgba(0,0,0,0.65)';
    ctx.fillRect(cx - barW / 2, topY, barW, 5.5);
    ctx.fillStyle =
      unit.team === 'enemy'
        ? unit.isBoss
          ? '#ef4444'
          : '#f87171'
        : hpRatio <= 0.3
          ? '#f87171'
          : '#4ade80';
    ctx.fillRect(cx - barW / 2, topY, barW * hpRatio, 5.5);

    // MP bar for heroes & boss
    if (unit.team === 'hero' || unit.isBoss) {
      const mpRatio = Math.max(0, Math.min(1, unit.mp / unit.maxMp));
      ctx.fillStyle = 'rgba(0,0,0,0.65)';
      ctx.fillRect(cx - barW / 2, topY + 6.5, barW, 3.5);
      ctx.fillStyle = unit.isBoss ? '#f59e0b' : '#38bdf8';
      ctx.fillRect(cx - barW / 2, topY + 6.5, barW * mpRatio, 3.5);
    }
  }

  private drawProjectile(ctx: CanvasRenderingContext2D, p: ProjectileState): void {
    const t = Math.max(0, Math.min(1, p.progress));
    const from = this.project(p.fromX, p.fromZ);
    const to = this.project(p.toX, p.toZ);

    const x = from.sx + (to.sx - from.sx) * t;
    // Slight parabolic arc for cannon & soup
    const arcLift = p.kind === 'cannon' || p.kind === 'soup' ? Math.sin(t * Math.PI) * 34 : 0;
    const y = from.sy + (to.sy - from.sy) * t - arcLift;

    ctx.save();
    if (p.kind === 'laser') {
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 4.5;
      ctx.shadowColor = p.color;
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.moveTo(from.sx, from.sy);
      ctx.lineTo(x, y);
      ctx.stroke();
    } else if (p.kind === 'slash') {
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(to.sx, to.sy, 22, -Math.PI * 0.65, Math.PI * 0.35);
      ctx.stroke();
    } else {
      // Glowing orb / arrow / persimmon cannonball
      ctx.fillStyle = p.color;
      ctx.shadowColor = p.color;
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(x, y, p.radius, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(x, y, p.radius * 0.45, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private drawBursts(ctx: CanvasRenderingContext2D): void {
    for (const b of this.bursts) {
      const t = Math.min(1, b.age / b.duration);
      const pos = this.project(b.x, b.z);
      const rad = 8 + b.maxRadius * t;
      ctx.save();
      ctx.globalAlpha = (1 - t) * 0.72;
      ctx.strokeStyle = b.color;
      ctx.lineWidth = 3.5 * (1 - t) + 1;
      ctx.beginPath();
      ctx.arc(pos.sx, pos.sy, rad, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  private drawFloatingTexts(ctx: CanvasRenderingContext2D): void {
    for (const f of this.floaters) {
      const t = Math.min(1, f.age / f.duration);
      const pos = this.project(f.x, f.z);
      const y = pos.sy - 20 - f.risePx * Math.pow(t, 0.65);
      const alpha = t < 0.7 ? 1 : (1 - t) / 0.3;

      ctx.save();
      ctx.globalAlpha = Math.max(0, alpha);
      ctx.font = `900 ${Math.round(13.5 * f.scale)}px "Noto Sans TC", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = 'rgba(10, 8, 22, 0.9)';
      ctx.strokeText(f.text, pos.sx, y);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, pos.sx, y);
      ctx.restore();
    }
  }

  private drawBossHudBar(ctx: CanvasRenderingContext2D, snapshot: BattleSnapshot): void {
    const boss = snapshot.enemies.find((e) => e.isBoss && e.alive);
    if (!boss) return;

    const pad = 16;
    const barW = this.width - pad * 2;
    const y = 10;

    ctx.save();
    ctx.fillStyle = 'rgba(15, 10, 28, 0.82)';
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.75)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(pad, y, barW, 34, 10);
    ctx.fill();
    ctx.stroke();

    ctx.font = '900 11px "Noto Sans TC", sans-serif';
    ctx.fillStyle = '#fef08a';
    ctx.textAlign = 'left';
    ctx.fillText(`🤖 BOSS ${boss.name}`, pad + 10, y + 14);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#fecaca';
    ctx.fillText(`${boss.hp} / ${boss.maxHp}`, pad + barW - 10, y + 14);

    const innerW = barW - 20;
    const hpRatio = Math.max(0, Math.min(1, boss.hp / boss.maxHp));
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(pad + 10, y + 20, innerW, 8);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(pad + 10, y + 20, innerW * hpRatio, 8);
    ctx.restore();
  }

  private drawWaveRibbon(ctx: CanvasRenderingContext2D, snapshot: BattleSnapshot): void {
    if (snapshot.waveBannerTimer <= 0 || snapshot.phase === 'GUEST_WHEEL') return;
    const alpha = Math.min(1, snapshot.waveBannerTimer / 0.4);
    ctx.save();
    ctx.globalAlpha = alpha;
    const label = snapshot.isBossWave
      ? `⚠️ 第 ${snapshot.stage} 關 · 機械貓王 BOSS 戰！`
      : `⚔️ 第 ${snapshot.stage} 關 · 波次 ${snapshot.wave} / ${snapshot.totalWaves}`;

    const ribbonW = Math.min(this.width - 36, 280);
    const rx = (this.width - ribbonW) * 0.5;
    const ry = this.height * 0.44;
    ctx.fillStyle = snapshot.isBossWave ? 'rgba(153, 27, 27, 0.9)' : 'rgba(20, 16, 40, 0.88)';
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(rx, ry, ribbonW, 38, 19);
    ctx.fill();
    ctx.stroke();

    ctx.font = '900 14px "Noto Sans TC", sans-serif';
    ctx.fillStyle = '#fef08a';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, this.width * 0.5, ry + 19);
    ctx.restore();
  }
}
