/* ==========================================================================
   3 層視差捲動背景 + 預留動態觀眾循環動畫系統
   ========================================================================== */

import { GAME } from './config.js';

/**
 * Draw 3-layer parallax stage (far skyline, mid architecture + animated cheering crowd, near perspective floor).
 * `excitement` in [0..1] boosts spectator cheering speed (e.g. during combos & K.O.!).
 */
export function drawParallaxStage(ctx, stage, camX, clock, excitement = 0) {
  const W = GAME.VIEW_W;
  const H = GAME.VIEW_H;
  const groundY = GAME.GROUND_Y;

  // ------------------------------------------------------------------------
  // Layer 0 (0.18x parallax): Sky gradient + Sun/Moon + Distant City Skyline
  // ------------------------------------------------------------------------
  const skyGrad = ctx.createLinearGradient(0, 0, 0, groundY - 40);
  stage.sky.forEach((col, i) => {
    skyGrad.addColorStop(i / (stage.sky.length - 1), col);
  });
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, W, groundY);

  // Glowing sun / moon orb
  const sunX = W * 0.52 - camX * 0.12;
  const sunY = 92;
  const sunG = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 64);
  sunG.addColorStop(0, '#ffffff');
  sunG.addColorStop(0.4, stage.sunColor);
  sunG.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = sunG;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 64, 0, Math.PI * 2);
  ctx.fill();

  // Distant skyline buildings (0.22x parallax)
  const farShift = -camX * 0.22;
  ctx.fillStyle = stage.farBuildings;
  for (let b = 0; b < 18; b++) {
    const bx = farShift + b * 68 - 40;
    const bh = 70 + ((b * 37) % 95);
    const bw = 54;
    ctx.fillRect(bx, groundY - 76 - bh, bw, bh + 20);

    // Distant lit windows
    ctx.fillStyle = 'rgba(254, 240, 138, 0.28)';
    for (let wy = groundY - 70 - bh; wy < groundY - 90; wy += 14) {
      for (let wx = bx + 8; wx < bx + bw - 10; wx += 14) {
        if ((b + wx + wy) % 3 !== 0) {
          ctx.fillRect(wx, wy, 5, 7);
        }
      }
    }
    ctx.fillStyle = stage.farBuildings;
  }

  // ------------------------------------------------------------------------
  // Layer 1 (0.55x parallax): Midground Arcade Wall, Neon Signs & Animated Crowd!
  // ------------------------------------------------------------------------
  const midShift = -camX * 0.55;
  ctx.fillStyle = stage.midWall;
  ctx.fillRect(0, groundY - 122, W, 122);

  // Midground vertical structural pillars & railing
  ctx.fillStyle = 'rgba(15, 23, 42, 0.55)';
  for (let p = 0; p < 12; p++) {
    const px = midShift + p * 124 - 20;
    ctx.fillRect(px, groundY - 165, 22, 165);
  }
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, groundY - 62, W, 6);

  // Neon arcade signs (flickering subtly!)
  stage.neonSigns.forEach((sign, idx) => {
    const sx = midShift + sign.x;
    const sy = sign.y;
    if (sx < -140 || sx > W + 140) return;
    const flicker = 0.86 + 0.14 * Math.sin(clock * 6 + idx * 2.1);

    ctx.save();
    ctx.globalAlpha = flicker;
    ctx.shadowColor = sign.bg;
    ctx.shadowBlur = 14;
    ctx.fillStyle = sign.bg;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.fillRect(sx - 56, sy - 18, 112, 34);
    ctx.strokeRect(sx - 56, sy - 18, 112, 34);

    ctx.shadowBlur = 0;
    ctx.fillStyle = sign.fg;
    ctx.font = '900 15px "Noto Sans TC", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(sign.text, sx, sy);
    ctx.restore();
  });

  // Looping Animated Background Spectators (dedicated slot for future sprite-sheet crowd!)
  drawAnimatedCrowd(ctx, stage.crowdPalette, midShift, groundY - 22, clock, excitement);

  // ------------------------------------------------------------------------
  // Layer 2 (1.00x parallax): Near Perspective Arena Floor
  // ------------------------------------------------------------------------
  const floorGrad = ctx.createLinearGradient(0, groundY - 24, 0, H);
  floorGrad.addColorStop(0, stage.floorTop);
  floorGrad.addColorStop(1, stage.floorBot);
  ctx.fillStyle = floorGrad;
  ctx.fillRect(0, groundY - 24, W, H - (groundY - 24));

  // Crisp arena stage lip
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, groundY - 26, W, 4);

  // 3D Perspective floor grid lines moving at 1.0x camera speed!
  ctx.strokeStyle = stage.floorLine;
  ctx.lineWidth = 1.6;
  const centerWorld = GAME.WORLD_W * 0.5;
  for (let gx = 0; gx <= GAME.WORLD_W; gx += 70) {
    const topX = gx - camX;
    // Perspective fan outward toward bottom of viewport
    const spread = (gx - centerWorld) * 0.45;
    const botX = gx + spread - camX * 1.18;
    ctx.beginPath();
    ctx.moveTo(topX, groundY - 22);
    ctx.lineTo(botX, H);
    ctx.stroke();
  }

  // Horizontal perspective depth bands
  [groundY - 4, groundY + 18, groundY + 42].forEach((hy) => {
    ctx.beginPath();
    ctx.moveTo(0, hy);
    ctx.lineTo(W, hy);
    ctx.stroke();
  });
}

/**
 * Looping animated background crowd slot (2-frame / 4-frame retro cheer cycle).
 * Ready to swap with an external spectator Sprite Sheet later!
 */
function drawAnimatedCrowd(ctx, palette, shiftX, baseY, clock, excitement) {
  const cheerSpeed = 4.2 + excitement * 6.5;
  for (let i = 0; i < 16; i++) {
    const cx = shiftX + 55 + i * 74;
    if (cx < -30 || cx > GAME.VIEW_W + 30) continue;
    const phase = clock * cheerSpeed + i * 0.95;
    const frame = Math.floor(phase) % 2; // Classic 90s 2-frame arcade crowd hop!
    const hop = frame === 0 ? 0 : -(4 + excitement * 4);
    const col = palette[i % palette.length];
    const h = 30 + (i % 3) * 4;

    ctx.save();
    // Torso
    ctx.fillStyle = col;
    ctx.strokeStyle = '#090d1a';
    ctx.lineWidth = 2;
    ctx.fillRect(cx - 10, baseY - h + hop, 20, h);
    ctx.strokeRect(cx - 10, baseY - h + hop, 20, h);

    // Cheering arms pumping up & down
    ctx.strokeStyle = col;
    ctx.lineWidth = 4.5;
    ctx.lineCap = 'round';
    const armY = frame === 0 ? baseY - h - 10 + hop : baseY - h + 6 + hop;
    ctx.beginPath();
    ctx.moveTo(cx - 10, baseY - h + 6 + hop);
    ctx.lineTo(cx - 17, armY);
    ctx.moveTo(cx + 10, baseY - h + 6 + hop);
    ctx.lineTo(cx + 17, armY);
    ctx.stroke();

    // Head
    ctx.fillStyle = '#f3c59e';
    ctx.strokeStyle = '#090d1a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, baseY - h - 8 + hop, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}
