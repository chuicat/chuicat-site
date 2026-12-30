/* ==========================================================================
   標準 Sprite Sheet 精靈表 + JSON 幀座標架構
   - 支援日後直接換成高清 PNG/WebP Sprite Sheet + JSON 座標表
   - 現階段自動於記憶體產生高辨識度幾何武術家精靈表（帶動態頭帶、手腳關節）
   ========================================================================== */

import { STATE } from './config.js';

const CELL_W = 192;
const CELL_H = 160;
const ANCHOR_X = 96; // Fighter horizontal center inside each sprite cell
const ANCHOR_Y = 148; // Fighter feet Y inside each sprite cell

/**
 * Standard animation sequence map (state -> frame keys, fps, loop).
 * When replacing with an HD Sprite Sheet later, keep the same animation keys!
 */
export const ANIM_MANIFEST = {
  [STATE.IDLE]:         { frames: ['idle_0', 'idle_1', 'idle_2', 'idle_3'], fps: 7, loop: true },
  [STATE.WALK_FWD]:     { frames: ['walk_0', 'walk_1', 'walk_2', 'walk_3'], fps: 10, loop: true },
  [STATE.WALK_BACK]:    { frames: ['walk_3', 'walk_2', 'walk_1', 'walk_0'], fps: 9, loop: true },
  [STATE.CROUCH]:       { frames: ['crouch_0'], fps: 6, loop: true },
  [STATE.JUMP]:         { frames: ['jump_0', 'jump_1'], fps: 8, loop: true },
  [STATE.BLOCK_STAND]:  { frames: ['block_s'], fps: 6, loop: true },
  [STATE.BLOCK_CROUCH]: { frames: ['block_c'], fps: 6, loop: true },
  [STATE.LP]:           { frames: ['lp_0', 'lp_1', 'lp_0'], fps: 16, loop: false },
  [STATE.HP]:           { frames: ['hp_0', 'hp_1', 'hp_2'], fps: 12, loop: false },
  [STATE.LK]:           { frames: ['lk_0', 'lk_1', 'lk_0'], fps: 15, loop: false },
  [STATE.HK]:           { frames: ['hk_0', 'hk_1', 'hk_2'], fps: 11, loop: false },
  [STATE.SPECIAL_PROJ]: { frames: ['proj_0', 'proj_1', 'proj_2'], fps: 11, loop: false },
  [STATE.SPECIAL_RUSH]: { frames: ['rush_0', 'rush_1'], fps: 14, loop: true },
  [STATE.HITSTUN]:      { frames: ['hit_0', 'hit_1'], fps: 10, loop: false },
  [STATE.KNOCKDOWN]:    { frames: ['ko_0', 'ko_1'], fps: 8, loop: false },
  [STATE.WAKEUP]:       { frames: ['crouch_0', 'idle_0'], fps: 8, loop: false },
  [STATE.VICTORY]:      { frames: ['win_0', 'win_1'], fps: 5, loop: true },
  [STATE.DEFEAT]:       { frames: ['ko_1'], fps: 4, loop: true },
};

const ALL_FRAME_KEYS = [
  'idle_0', 'idle_1', 'idle_2', 'idle_3',
  'walk_0', 'walk_1', 'walk_2', 'walk_3',
  'crouch_0', 'jump_0', 'jump_1',
  'block_s', 'block_c',
  'lp_0', 'lp_1', 'hp_0', 'hp_1', 'hp_2',
  'lk_0', 'lk_1', 'hk_0', 'hk_1', 'hk_2',
  'proj_0', 'proj_1', 'proj_2',
  'rush_0', 'rush_1',
  'hit_0', 'hit_1',
  'ko_0', 'ko_1',
  'win_0', 'win_1',
];

/**
 * Articulated geometric pose descriptors for each frame (facing RIGHT, relative to feet at 0,0).
 */
function getPoseSpec(key) {
  const base = {
    hip: [0, -54],
    torsoLean: 0,
    headOff: [2, -46],
    lLeg: [[-16, -24], [-22, 0]],
    rLeg: [[14, -24], [20, 0]],
    lArm: [[-16, -78], [-4, -68]],
    rArm: [[18, -76], [30, -82]],
    bandPhase: 0,
    bandLift: 0,
    aura: null,
    crouch: false,
    lying: false,
  };

  switch (key) {
    case 'idle_0': return { ...base, bandPhase: 0 };
    case 'idle_1': return { ...base, hip: [0, -51], lArm: [[-15, -75], [-3, -66]], rArm: [[19, -74], [32, -80]], bandPhase: 1.4 };
    case 'idle_2': return { ...base, hip: [0, -53], lArm: [[-16, -77], [-2, -68]], rArm: [[18, -76], [31, -83]], bandPhase: 2.8 };
    case 'idle_3': return { ...base, hip: [0, -56], lArm: [[-17, -80], [-4, -70]], rArm: [[17, -79], [29, -85]], bandPhase: 4.3 };

    case 'walk_0': return { ...base, hip: [2, -55], torsoLean: 5, lLeg: [[-20, -24], [-28, -2]], rLeg: [[18, -24], [26, 0]], lArm: [[-14, -76], [0, -70]], rArm: [[20, -78], [32, -82]], bandPhase: 0.5, bandLift: 6 };
    case 'walk_1': return { ...base, hip: [2, -58], torsoLean: 6, lLeg: [[-6, -28], [-10, -6]], rLeg: [[12, -26], [8, 0]], lArm: [[-10, -78], [6, -72]], rArm: [[16, -78], [28, -84]], bandPhase: 2.0, bandLift: 8 };
    case 'walk_2': return { ...base, hip: [2, -55], torsoLean: 5, lLeg: [[14, -24], [24, 0]], rLeg: [[-16, -26], [-24, -4]], lArm: [[-16, -78], [-2, -72]], rArm: [[18, -76], [30, -80]], bandPhase: 3.5, bandLift: 6 };
    case 'walk_3': return { ...base, hip: [2, -57], torsoLean: 4, lLeg: [[6, -26], [4, 0]], rLeg: [[-6, -28], [-8, -6]], lArm: [[-14, -76], [2, -70]], rArm: [[18, -78], [30, -84]], bandPhase: 5.0, bandLift: 7 };

    case 'crouch_0': return {
      ...base, crouch: true, hip: [-2, -32], torsoLean: 10, headOff: [6, -34],
      lLeg: [[-22, -16], [-28, 0]], rLeg: [[20, -16], [24, 0]],
      lArm: [[-12, -52], [4, -46]], rArm: [[18, -50], [32, -54]], bandPhase: 1.0,
    };

    case 'jump_0': return {
      ...base, hip: [0, -66], torsoLean: 8, headOff: [4, -42],
      lLeg: [[-16, -42], [-24, -22]], rLeg: [[18, -46], [10, -24]],
      lArm: [[-20, -90], [-6, -98]], rArm: [[20, -88], [34, -96]], bandPhase: 1.2, bandLift: 16,
    };
    case 'jump_1': return {
      ...base, hip: [0, -64], torsoLean: -4, headOff: [2, -44],
      lLeg: [[-18, -36], [-24, -12]], rLeg: [[18, -44], [26, -26]],
      lArm: [[-18, -94], [-8, -82]], rArm: [[20, -90], [34, -84]], bandPhase: 3.6, bandLift: 18,
    };

    case 'block_s': return {
      ...base, hip: [-6, -50], torsoLean: -10, headOff: [-4, -44],
      lLeg: [[-24, -24], [-30, 0]], rLeg: [[12, -24], [18, 0]],
      lArm: [[8, -82], [18, -96]], rArm: [[16, -74], [24, -90]], bandPhase: 2.2,
    };
    case 'block_c': return {
      ...base, crouch: true, hip: [-6, -30], torsoLean: -8, headOff: [-2, -32],
      lLeg: [[-24, -16], [-30, 0]], rLeg: [[16, -16], [22, 0]],
      lArm: [[8, -54], [20, -66]], rArm: [[16, -48], [26, -62]], bandPhase: 2.8,
    };

    case 'lp_0': return { ...base, hip: [2, -54], torsoLean: 8, lArm: [[-14, -76], [2, -74]], rArm: [[22, -80], [42, -84]], bandPhase: 0.8, bandLift: 5 };
    case 'lp_1': return { ...base, hip: [6, -54], torsoLean: 12, lArm: [[-18, -76], [-6, -70]], rArm: [[36, -84], [72, -86]], bandPhase: 1.8, bandLift: 10, aura: 'punch' };

    case 'hp_0': return { ...base, hip: [-6, -52], torsoLean: -10, lArm: [[10, -80], [24, -78]], rArm: [[-22, -82], [-34, -74]], bandPhase: 0.5 };
    case 'hp_1': return { ...base, hip: [10, -52], torsoLean: 18, lLeg: [[-22, -24], [-30, 0]], rLeg: [[22, -24], [32, 0]], lArm: [[-20, -78], [-8, -68]], rArm: [[44, -86], [84, -88]], bandPhase: 2.2, bandLift: 14, aura: 'heavy' };
    case 'hp_2': return { ...base, hip: [6, -53], torsoLean: 10, lArm: [[-14, -76], [0, -72]], rArm: [[34, -82], [62, -84]], bandPhase: 3.1, bandLift: 8 };

    case 'lk_0': return { ...base, hip: [-2, -48], torsoLean: -6, lLeg: [[-14, -22], [-18, 0]], rLeg: [[22, -32], [38, -28]], bandPhase: 1.1 };
    case 'lk_1': return { ...base, hip: [2, -46], torsoLean: -10, lLeg: [[-16, -22], [-22, 0]], rLeg: [[40, -28], [78, -24]], lArm: [[-18, -74], [-26, -64]], rArm: [[14, -76], [26, -70]], bandPhase: 2.5, bandLift: 10, aura: 'punch' };

    case 'hk_0': return { ...base, hip: [-6, -56], torsoLean: -14, lLeg: [[-12, -26], [-14, 0]], rLeg: [[18, -56], [28, -42]], bandPhase: 0.6 };
    case 'hk_1': return { ...base, hip: [4, -58], torsoLean: -18, lLeg: [[-16, -28], [-20, 0]], rLeg: [[46, -64], [88, -72]], lArm: [[-22, -82], [-34, -70]], rArm: [[12, -84], [24, -72]], bandPhase: 2.4, bandLift: 16, aura: 'heavy' };
    case 'hk_2': return { ...base, hip: [0, -54], torsoLean: -8, lLeg: [[-14, -26], [-18, 0]], rLeg: [[28, -46], [50, -34]], bandPhase: 3.4, bandLift: 9 };

    case 'proj_0': return { ...base, hip: [-6, -50], torsoLean: -8, lArm: [[-22, -74], [-18, -62]], rArm: [[-12, -72], [-8, -62]], bandPhase: 0.4, bandLift: 8, aura: 'charge' };
    case 'proj_1': return { ...base, hip: [8, -50], torsoLean: 16, lLeg: [[-24, -24], [-32, 0]], rLeg: [[24, -24], [32, 0]], lArm: [[34, -80], [64, -80]], rArm: [[36, -72], [66, -72]], bandPhase: 2.0, bandLift: 18, aura: 'fire' };
    case 'proj_2': return { ...base, hip: [4, -52], torsoLean: 10, lArm: [[28, -78], [54, -78]], rArm: [[30, -70], [56, -70]], bandPhase: 3.5, bandLift: 10 };

    case 'rush_0': return { ...base, hip: [10, -58], torsoLean: 24, headOff: [14, -40], lLeg: [[-28, -34], [-48, -16]], rLeg: [[18, -36], [10, -14]], lArm: [[-22, -80], [-36, -72]], rArm: [[42, -80], [78, -78]], bandPhase: 1.5, bandLift: 24, aura: 'rush' };
    case 'rush_1': return { ...base, hip: [12, -60], torsoLean: 26, headOff: [16, -38], lLeg: [[-24, -30], [-44, -10]], rLeg: [[22, -38], [16, -18]], lArm: [[-18, -82], [-32, -76]], rArm: [[46, -84], [82, -82]], bandPhase: 4.1, bandLift: 26, aura: 'rush' };

    case 'hit_0': return { ...base, hip: [-10, -52], torsoLean: -22, headOff: [-12, -44], lLeg: [[-22, -24], [-28, 0]], rLeg: [[10, -24], [18, 0]], lArm: [[-24, -86], [-36, -98]], rArm: [[12, -84], [26, -96]], bandPhase: 2.0, bandLift: 14 };
    case 'hit_1': return { ...base, hip: [-14, -50], torsoLean: -28, headOff: [-16, -42], lLeg: [[-24, -24], [-30, 0]], rLeg: [[8, -24], [14, 0]], lArm: [[-28, -80], [-40, -90]], rArm: [[8, -78], [22, -90]], bandPhase: 3.8, bandLift: 18 };

    case 'ko_0': return { ...base, lying: true, hip: [-16, -38], torsoLean: -58, headOff: [-34, -26], lLeg: [[10, -24], [28, -14]], rLeg: [[16, -34], [38, -28]], lArm: [[-34, -54], [-52, -66]], rArm: [[-12, -58], [-22, -76]], bandPhase: 2.5, bandLift: 20 };
    case 'ko_1': return { ...base, lying: true, hip: [-10, -14], torsoLean: -82, headOff: [-46, -6], lLeg: [[18, -12], [44, -6]], rLeg: [[22, -16], [50, -10]], lArm: [[-24, -20], [-42, -10]], rArm: [[-6, -24], [6, -12]], bandPhase: 0.2, bandLift: 2 };

    case 'win_0': return { ...base, hip: [0, -56], torsoLean: 0, lArm: [[-24, -96], [-34, -122]], rArm: [[24, -96], [34, -122]], bandPhase: 1.0, bandLift: 14, aura: 'charge' };
    case 'win_1': return { ...base, hip: [0, -58], torsoLean: 0, lArm: [[-26, -100], [-36, -128]], rArm: [[26, -100], [36, -128]], bandPhase: 3.8, bandLift: 18, aura: 'charge' };

    default: return base;
  }
}

function drawLimb(ctx, x0, y0, x1, y1, x2, y2, width, color, outline) {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = outline;
  ctx.lineWidth = width + 4;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();

  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function renderProceduralFighterFrame(ctx, cx, fy, palette, key) {
  const p = getPoseSpec(key);
  const hx = cx + p.hip[0];
  const hy = fy + p.hip[1];
  const leanRad = (p.torsoLean * Math.PI) / 180;
  const torsoLen = p.crouch ? 30 : 40;
  const sx = hx + Math.sin(leanRad) * torsoLen;
  const sy = hy - Math.cos(leanRad) * torsoLen;
  const headX = sx + p.headOff[0] * 0.25;
  const headY = sy - (p.lying ? 6 : 16);

  ctx.save();

  // Optional attack / rush / charge aura behind body
  if (p.aura === 'rush' || p.aura === 'fire' || p.aura === 'charge') {
    const auraR = p.aura === 'rush' ? 56 : 42;
    const ag = ctx.createRadialGradient(sx + 10, sy + 10, 6, sx + 10, sy + 10, auraR);
    ag.addColorStop(0, '#ffffff');
    ag.addColorStop(0.45, palette.accent);
    ag.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = ag;
    ctx.beginPath();
    ctx.arc(sx + 10, sy + 10, auraR, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  // Flowing animated headband tails behind head!
  const tail1Y = headY - 3 + Math.sin(p.bandPhase) * 5 - p.bandLift * 0.35;
  const tail2Y = headY + 3 + Math.cos(p.bandPhase + 0.8) * 5 - p.bandLift * 0.2;
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(headX - 10, headY - 4);
  ctx.quadraticCurveTo(headX - 24, tail1Y - 6, headX - 40, tail1Y);
  ctx.moveTo(headX - 10, headY - 2);
  ctx.quadraticCurveTo(headX - 22, tail2Y + 3, headX - 34, tail2Y + 5);
  ctx.stroke();

  ctx.strokeStyle = palette.band;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(headX - 10, headY - 4);
  ctx.quadraticCurveTo(headX - 24, tail1Y - 6, headX - 40, tail1Y);
  ctx.moveTo(headX - 10, headY - 2);
  ctx.quadraticCurveTo(headX - 22, tail2Y + 3, headX - 34, tail2Y + 5);
  ctx.stroke();

  // Back leg
  drawLimb(ctx, hx - 5, hy, cx + p.lLeg[0][0], fy + p.lLeg[0][1], cx + p.lLeg[1][0], fy + p.lLeg[1][1], 14, palette.giShade, '#0f172a');
  // Back arm
  drawLimb(ctx, sx - 6, sy + 6, cx + p.lArm[0][0], fy + p.lArm[0][1], cx + p.lArm[1][0], fy + p.lArm[1][1], 12, palette.skin, '#0f172a');

  // Torso (martial arts gi geometric silhouette!)
  ctx.save();
  ctx.translate(hx, hy);
  ctx.rotate(leanRad);
  ctx.fillStyle = palette.gi;
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(-17, 2);
  ctx.lineTo(17, 2);
  ctx.lineTo(20, -torsoLen - 2);
  ctx.lineTo(-19, -torsoLen - 2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // V-neck gi lapel
  ctx.fillStyle = palette.skin;
  ctx.beginPath();
  ctx.moveTo(-6, -torsoLen - 2);
  ctx.lineTo(8, -torsoLen - 2);
  ctx.lineTo(2, -torsoLen + 14);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Black/Gold martial arts belt
  ctx.fillStyle = palette.belt;
  ctx.fillRect(-18, -7, 36, 8);
  ctx.strokeRect(-18, -7, 36, 8);
  ctx.restore();

  // Front leg + martial arts boot/foot
  drawLimb(ctx, hx + 6, hy, cx + p.rLeg[0][0], fy + p.rLeg[0][1], cx + p.rLeg[1][0], fy + p.rLeg[1][1], 15, palette.gi, '#0f172a');
  ctx.fillStyle = palette.belt;
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(cx + p.rLeg[1][0] + 4, fy + p.rLeg[1][1], 10, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Head + Hair + Headband + Fierce Arcade Eyes
  ctx.fillStyle = palette.skin;
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(headX, headY, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Spiky retro arcade hair silhouette
  ctx.fillStyle = palette.hair;
  ctx.beginPath();
  ctx.arc(headX - 2, headY - 4, 15, Math.PI * 0.95, Math.PI * 2.08);
  ctx.lineTo(headX + 12, headY - 14);
  ctx.lineTo(headX + 4, headY - 19);
  ctx.lineTo(headX - 4, headY - 16);
  ctx.lineTo(headX - 14, headY - 19);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Headband across forehead
  ctx.fillStyle = palette.band;
  ctx.fillRect(headX - 15, headY - 8, 30, 6);
  ctx.strokeRect(headX - 15, headY - 8, 30, 6);

  // Determined arcade eye
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(headX + 4, headY - 1, 6, 3.5);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(headX + 7, headY - 1, 2, 2);

  // Front arm + Fighter Glove
  drawLimb(ctx, sx + 5, sy + 6, cx + p.rArm[0][0], fy + p.rArm[0][1], cx + p.rArm[1][0], fy + p.rArm[1][1], 13, palette.skin, '#0f172a');
  const fistX = cx + p.rArm[1][0];
  const fistY = fy + p.rArm[1][1];
  ctx.fillStyle = palette.gloves;
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(fistX, fistY, p.aura === 'heavy' ? 10.5 : 8.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Motion smear arc on punches/kicks for crisp 90s arcade readability!
  if (p.aura === 'punch' || p.aura === 'heavy') {
    const isKick = key.startsWith('lk') || key.startsWith('hk');
    const fx = isKick ? cx + p.rLeg[1][0] : fistX;
    const fyTip = isKick ? fy + p.rLeg[1][1] : fistY;
    ctx.strokeStyle = p.aura === 'heavy' ? '#fef08a' : '#ffffff';
    ctx.lineWidth = p.aura === 'heavy' ? 5 : 3;
    ctx.beginPath();
    ctx.arc(fx - 12, fyTip, 18, -0.7, 0.7);
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * Standard SpriteSheetAtlas class:
 * Holds an image (either loaded external HD PNG/WebP or generated procedural sheet)
 * plus a standard JSON frame coordinate table { frames, animations }.
 */
export class SpriteSheetAtlas {
  constructor(fighterSpec) {
    this.fighter = fighterSpec;
    this.image = null;
    this.json = null;
    this.ready = false;
    this.buildProceduralAtlas();
    if (fighterSpec.spriteSheetUrl && fighterSpec.atlasJsonUrl) {
      this.loadExternalAtlas(fighterSpec.spriteSheetUrl, fighterSpec.atlasJsonUrl);
    }
  }

  buildProceduralAtlas() {
    const cols = 6;
    const rows = Math.ceil(ALL_FRAME_KEYS.length / cols);
    const sheetW = cols * CELL_W;
    const sheetH = rows * CELL_H;

    // Support both browser HTMLCanvasElement and headless Node test runs gracefully
    const hasDoc = typeof document !== 'undefined' && typeof document.createElement === 'function';
    let sheetCanvas = null;
    let sctx = null;
    if (hasDoc) {
      sheetCanvas = document.createElement('canvas');
      sheetCanvas.width = sheetW;
      sheetCanvas.height = sheetH;
      sctx = sheetCanvas.getContext('2d');
    }

    const frames = {};
    ALL_FRAME_KEYS.forEach((key, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const x = col * CELL_W;
      const y = row * CELL_H;
      frames[key] = {
        x,
        y,
        w: CELL_W,
        h: CELL_H,
        anchorX: ANCHOR_X,
        anchorY: ANCHOR_Y,
      };
      if (sctx) {
        renderProceduralFighterFrame(sctx, x + ANCHOR_X, y + ANCHOR_Y, this.fighter.palette, key);
      }
    });

    this.image = sheetCanvas;
    this.json = {
      meta: {
        fighterId: this.fighter.id,
        cellWidth: CELL_W,
        cellHeight: CELL_H,
        format: 'standard-arcade-spritesheet-v1',
      },
      frames,
      animations: ANIM_MANIFEST,
    };
    this.ready = true;
  }

  async loadExternalAtlas(imgUrl, jsonUrl) {
    try {
      const res = await fetch(jsonUrl);
      if (!res.ok) return;
      const data = await res.json();
      const img = new Image();
      img.onload = () => {
        this.image = img;
        this.json = data;
        this.ready = true;
      };
      img.src = imgUrl;
    } catch (_) {
      // Keep procedural fallback seamlessly
    }
  }

  getFrame(stateKey, stateTimeSec) {
    const anim = this.json.animations[stateKey] || this.json.animations[STATE.IDLE];
    const total = anim.frames.length;
    const rawIdx = Math.floor(stateTimeSec * anim.fps);
    const frameIdx = anim.loop ? (rawIdx % total) : Math.min(total - 1, rawIdx);
    const frameKey = anim.frames[Math.max(0, frameIdx)];
    return {
      key: frameKey,
      index: frameIdx,
      rect: this.json.frames[frameKey] || this.json.frames.idle_0,
    };
  }

  draw(ctx, stateKey, stateTimeSec, screenX, screenY, facing, flashWhite = false) {
    if (!this.image || !this.json) return;
    const { rect } = this.getFrame(stateKey, stateTimeSec);
    ctx.save();
    ctx.translate(Math.round(screenX), Math.round(screenY));
    ctx.scale(facing, 1);
    if (flashWhite) {
      ctx.filter = 'brightness(2.2) contrast(1.1)';
    }
    ctx.drawImage(
      this.image,
      rect.x,
      rect.y,
      rect.w,
      rect.h,
      -rect.anchorX,
      -rect.anchorY,
      rect.w,
      rect.h
    );
    ctx.restore();
  }
}

/**
 * Draw fighter portrait tile for Character Select & VS Faceoff screens.
 */
export function drawFighterPortrait(ctx, fighter, x, y, w, h, facing = 1) {
  const pal = fighter.palette;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();

  const bg = ctx.createLinearGradient(x, y, x + w, y + h);
  bg.addColorStop(0, pal.eyeBg);
  bg.addColorStop(1, '#090d1a');
  ctx.fillStyle = bg;
  ctx.fillRect(x, y, w, h);

  // Diagonal arcade speedlines behind portrait
  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.lineWidth = 2;
  for (let i = -2; i < 8; i++) {
    ctx.beginPath();
    ctx.moveTo(x + i * 24, y);
    ctx.lineTo(x + i * 24 - 28, y + h);
    ctx.stroke();
  }

  const cx = x + w * 0.5;
  const cy = y + h * 0.58;
  const s = Math.min(w, h) / 110;

  ctx.translate(cx, cy);
  ctx.scale(facing * s, s);

  // Shoulders / Gi
  ctx.fillStyle = pal.gi;
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-42, 56);
  ctx.lineTo(-34, 14);
  ctx.lineTo(34, 14);
  ctx.lineTo(42, 56);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Flowing headband tail
  ctx.strokeStyle = pal.band;
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-22, -22);
  ctx.quadraticCurveTo(-40, -18, -54, -8);
  ctx.stroke();

  // Head
  ctx.fillStyle = pal.skin;
  ctx.beginPath();
  ctx.arc(0, -16, 28, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Hair
  ctx.fillStyle = pal.hair;
  ctx.beginPath();
  ctx.arc(-2, -22, 28, Math.PI * 0.96, Math.PI * 2.08);
  ctx.lineTo(24, -40);
  ctx.lineTo(6, -50);
  ctx.lineTo(-10, -45);
  ctx.lineTo(-26, -48);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Headband
  ctx.fillStyle = pal.band;
  ctx.fillRect(-28, -30, 56, 10);
  ctx.strokeRect(-28, -30, 56, 10);

  // Sharp arcade eyes + brow
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(4, -15, 13, 5);
  ctx.fillRect(-13, -15, 10, 5);
  ctx.fillStyle = pal.eyeGlow;
  ctx.fillRect(9, -14, 5, 3);
  ctx.fillRect(-9, -14, 4, 3);

  // Confident grin / battle expression
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(-4, -1);
  ctx.lineTo(10, -3);
  ctx.stroke();

  ctx.restore();
}

/**
 * Draw dramatic 90s arcade horizontal eye-strip close-up for the VS pre-flash!
 */
export function drawEyeStrip(ctx, fighter, x, y, w, h, facing = 1, clock = 0) {
  const pal = fighter.palette;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();

  const g = ctx.createLinearGradient(x, y, x + w, y);
  g.addColorStop(0, pal.eyeBg);
  g.addColorStop(0.5, '#090d1a');
  g.addColorStop(1, pal.eyeBg);
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h);

  // Speed streaks racing horizontally
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 2;
  const shift = (clock * 900 * facing) % 120;
  for (let i = 0; i < 12; i++) {
    const sy = y + 8 + ((i * 19) % (h - 14));
    ctx.beginPath();
    ctx.moveTo(x + ((i * 73 + shift) % w) - 80, sy);
    ctx.lineTo(x + ((i * 73 + shift) % w) + 90, sy);
    ctx.stroke();
  }

  // Stylized close-up band + piercing glowing eye
  const cx = x + w * (facing > 0 ? 0.56 : 0.44);
  const cy = y + h * 0.54;
  ctx.fillStyle = pal.skin;
  ctx.fillRect(cx - 110, y + 6, 220, h - 12);
  ctx.fillStyle = pal.band;
  ctx.fillRect(cx - 110, y + 4, 220, 18);

  // Intense angled brow & eye
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(facing, 1);
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-48, -6);
  ctx.lineTo(44, -14);
  ctx.lineTo(36, 14);
  ctx.lineTo(-38, 12);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(6, 0, 13, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = pal.eyeGlow;
  ctx.beginPath();
  ctx.arc(8, -1, 7, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(11, -4, 3.2, 0, Math.PI * 2);
  ctx.fill();

  // Sharp brow slash
  ctx.strokeStyle = pal.hair;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(-54, -14);
  ctx.lineTo(48, -22);
  ctx.stroke();
  ctx.restore();

  // Crisp comic-frame border
  ctx.strokeStyle = '#fef08a';
  ctx.lineWidth = 3;
  ctx.strokeRect(x + 1.5, y + 1.5, w - 3, h - 3);
  ctx.restore();
}
