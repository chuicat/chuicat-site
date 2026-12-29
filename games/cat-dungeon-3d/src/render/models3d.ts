import * as THREE from 'three';
import type { UnitState } from '../core/types.js';

export interface PbrTextureSet {
  floorColor: THREE.CanvasTexture;
  floorBump: THREE.CanvasTexture;
  furBump: THREE.CanvasTexture;
  metalBump: THREE.CanvasTexture;
  dispose: () => void;
}

export interface UnitRig {
  uid: string;
  templateId: string;
  team: UnitState['team'];
  isBoss: boolean;
  root: THREE.Group;
  bodyPivot: THREE.Group;
  leftLeg: THREE.Object3D | null;
  rightLeg: THREE.Object3D | null;
  leftArm: THREE.Object3D | null;
  rightArm: THREE.Object3D | null;
  weaponPivot: THREE.Object3D | null;
  tail: THREE.Object3D | null;
  wingLeft: THREE.Object3D | null;
  wingRight: THREE.Object3D | null;
  spinPart: THREE.Object3D | null;
  shieldDome: THREE.Mesh | null;
  groundRing: THREE.Mesh | null;
  flashMats: Array<{ mat: THREE.MeshStandardMaterial; baseEmissive: number }>;
  headHeight: number;
}

export function createPbrTextures(): PbrTextureSet {
  // 1. Stone dungeon grid tile diffuse + bump map (seamless 512x512)
  const floorCanvas = document.createElement('canvas');
  floorCanvas.width = 512;
  floorCanvas.height = 512;
  const fctx = floorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = 512;
  bumpCanvas.height = 512;
  const bctx = bumpCanvas.getContext('2d')!;

  fctx.fillStyle = '#332f4a';
  fctx.fillRect(0, 0, 512, 512);
  bctx.fillStyle = '#888888';
  bctx.fillRect(0, 0, 512, 512);

  const tiles = 4;
  const tileSize = 512 / tiles;
  for (let gy = 0; gy < tiles; gy++) {
    for (let gx = 0; gx < tiles; gx++) {
      const tx = gx * tileSize;
      const ty = gy * tileSize;
      const shade = ((gx * 37 + gy * 73) % 16) - 8;
      const r = 64 + shade;
      const g = 59 + shade;
      const b = 90 + shade;

      // Subtle bevel tile surface
      const grad = fctx.createLinearGradient(tx, ty, tx + tileSize, ty + tileSize);
      grad.addColorStop(0, `rgb(${r + 12}, ${g + 10}, ${b + 14})`);
      grad.addColorStop(0.5, `rgb(${r}, ${g}, ${b})`);
      grad.addColorStop(1, `rgb(${r - 10}, ${g - 10}, ${b - 10})`);
      fctx.fillStyle = grad;
      fctx.fillRect(tx + 3, ty + 3, tileSize - 6, tileSize - 6);

      // Matching bump height
      bctx.fillStyle = '#dcdcdc';
      bctx.fillRect(tx + 4, ty + 4, tileSize - 8, tileSize - 8);

      // Deep dark stone grout lines
      fctx.strokeStyle = 'rgba(18, 15, 32, 0.85)';
      fctx.lineWidth = 4;
      fctx.strokeRect(tx + 1.5, ty + 1.5, tileSize - 3, tileSize - 3);

      bctx.strokeStyle = '#222222';
      bctx.lineWidth = 5;
      bctx.strokeRect(tx + 1.5, ty + 1.5, tileSize - 3, tileSize - 3);

      // Fine granite mineral speckle
      for (let s = 0; s < 70; s++) {
        const sx = tx + 6 + ((s * 29 + gx * 19 + gy * 41) % (tileSize - 12));
        const sy = ty + 6 + ((s * 53 + gx * 13 + gy * 23) % (tileSize - 12));
        const bright = s % 2 === 0;
        fctx.fillStyle = bright ? 'rgba(210, 200, 240, 0.08)' : 'rgba(12, 10, 24, 0.14)';
        fctx.fillRect(sx, sy, 3, 3);
        bctx.fillStyle = bright ? 'rgba(255,255,255,0.16)' : 'rgba(40,40,40,0.18)';
        bctx.fillRect(sx, sy, 3, 3);
      }
    }
  }

  const floorColor = new THREE.CanvasTexture(floorCanvas);
  floorColor.wrapS = THREE.RepeatWrapping;
  floorColor.wrapT = THREE.RepeatWrapping;
  floorColor.repeat.set(6, 3);
  floorColor.colorSpace = THREE.SRGBColorSpace;

  const floorBump = new THREE.CanvasTexture(bumpCanvas);
  floorBump.wrapS = THREE.RepeatWrapping;
  floorBump.wrapT = THREE.RepeatWrapping;
  floorBump.repeat.set(6, 3);

  // 2. Soft plush/felt cat fur micro-bump texture
  const furCanvas = document.createElement('canvas');
  furCanvas.width = 128;
  furCanvas.height = 128;
  const furCtx = furCanvas.getContext('2d')!;
  furCtx.fillStyle = '#808080';
  furCtx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 1600; i++) {
    const x = (i * 37) % 128;
    const y = (i * 71) % 128;
    const v = 104 + ((i * 19) % 48);
    furCtx.fillStyle = `rgb(${v},${v},${v})`;
    furCtx.fillRect(x, y, 2, 1);
  }
  const furBump = new THREE.CanvasTexture(furCanvas);
  furBump.wrapS = THREE.RepeatWrapping;
  furBump.wrapT = THREE.RepeatWrapping;
  furBump.repeat.set(3, 3);

  // 3. Brushed steel micro-bump texture
  const metalCanvas = document.createElement('canvas');
  metalCanvas.width = 128;
  metalCanvas.height = 128;
  const mctx = metalCanvas.getContext('2d')!;
  mctx.fillStyle = '#808080';
  mctx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 2) {
    const v = 112 + ((y * 17) % 34);
    mctx.fillStyle = `rgb(${v},${v},${v})`;
    mctx.fillRect(0, y, 128, 1);
  }
  const metalBump = new THREE.CanvasTexture(metalCanvas);
  metalBump.wrapS = THREE.RepeatWrapping;
  metalBump.wrapT = THREE.RepeatWrapping;

  return {
    floorColor,
    floorBump,
    furBump,
    metalBump,
    dispose: () => {
      floorColor.dispose();
      floorBump.dispose();
      furBump.dispose();
      metalBump.dispose();
    },
  };
}

function makeMat(
  color: number | string,
  opts: {
    roughness?: number;
    metalness?: number;
    emissive?: number | string;
    emissiveIntensity?: number;
    bumpMap?: THREE.Texture;
    bumpScale?: number;
    transparent?: boolean;
    opacity?: number;
    flatShading?: boolean;
  } = {}
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: opts.roughness ?? 0.62,
    metalness: opts.metalness ?? 0.08,
    emissive: opts.emissive !== undefined ? new THREE.Color(opts.emissive) : new THREE.Color(0x000000),
    emissiveIntensity: opts.emissiveIntensity ?? 0,
    bumpMap: opts.bumpMap ?? null,
    bumpScale: opts.bumpScale ?? 0.015,
    transparent: opts.transparent ?? false,
    opacity: opts.opacity ?? 1,
    flatShading: opts.flatShading ?? false,
  });
}

function enableShadows(obj: THREE.Object3D, cast = true, receive = true): void {
  obj.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      child.castShadow = cast;
      child.receiveShadow = receive;
    }
  });
}

/**
 * Build a stylized high-craft 3D plush/figurine cat matching the reference aesthetic
 * with plush fur PBR bump, snout, whiskers, expressive eyes, animated paws, and custom gear.
 */
export function buildUnitRig(unit: UnitState, tex: PbrTextureSet): UnitRig {
  if (unit.team === 'enemy') {
    if (unit.isBoss) return buildMechCatKingRig(unit, tex);
    return buildEnemyMobRig(unit, tex);
  }
  return buildCatHeroRig(unit, tex);
}

function buildCatHeroRig(unit: UnitState, tex: PbrTextureSet): UnitRig {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const flashMats: UnitRig['flashMats'] = [];
  const trackMat = (m: THREE.MeshStandardMaterial): THREE.MeshStandardMaterial => {
    flashMats.push({ mat: m, baseEmissive: m.emissive.getHex() });
    return m;
  };

  // Determine fur palette per cat character
  const furPalette: Record<string, { main: string; belly: string; earInner: string; eye: number }> = {
    tank: { main: '#d6d8e0', belly: '#f8fafc', earInner: '#fda4af', eye: 0x171525 },
    samurai: { main: '#e78c3c', belly: '#ffedd5', earInner: '#fca5a5', eye: 0x171525 },
    healer: { main: '#fff6d8', belly: '#ffffff', earInner: '#fda4af', eye: 0xf59e0b }, // 奶黃包 golden-yellow eyes!
    archer: { main: '#7cc2f8', belly: '#e0f2fe', earInner: '#f9a8d4', eye: 0x171525 },
    cannon: { main: '#b9723c', belly: '#fde6c8', earInner: '#f9a8d4', eye: 0x171525 },
    chef: { main: '#e7c89f', belly: '#fef3c7', earInner: '#fda4af', eye: 0x171525 },
    pirate: { main: '#c89b6e', belly: '#fef3c7', earInner: '#fca5a5', eye: 0x171525 },
    musician: { main: '#e2d5f8', belly: '#ffffff', earInner: '#f472b6', eye: 0x171525 },
  };
  const pal = furPalette[unit.templateId] ?? furPalette.tank;

  const furMat = trackMat(
    makeMat(pal.main, { roughness: 0.72, metalness: 0.04, bumpMap: tex.furBump, bumpScale: 0.018 })
  );
  const bellyMat = trackMat(
    makeMat(pal.belly, { roughness: 0.76, metalness: 0.02, bumpMap: tex.furBump, bumpScale: 0.012 })
  );
  const innerEarMat = makeMat(pal.earInner, { roughness: 0.65 });
  const eyeMat = makeMat(pal.eye, {
    roughness: 0.14,
    metalness: 0.12,
    emissive: unit.templateId === 'healer' ? 0xd97706 : 0x000000,
    emissiveIntensity: unit.templateId === 'healer' ? 0.45 : 0,
  });
  const whiteMat = makeMat('#ffffff', { roughness: 0.25 });
  const noseMat = makeMat('#fb7185', { roughness: 0.35 });
  const whiskerMat = makeMat('#e2e8f0', { roughness: 0.4 });

  // Torso (chunky cute rounded body)
  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.42, 18, 16), furMat);
  torso.scale.set(0.96, 1.15, 0.88);
  torso.position.set(0, 0.62, 0);
  bodyPivot.add(torso);

  // Soft belly patch (facing +X)
  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.32, 14, 12), bellyMat);
  belly.scale.set(0.6, 0.92, 0.78);
  belly.position.set(0.22, 0.58, 0);
  bodyPivot.add(belly);

  // Head
  const head = new THREE.Group();
  head.position.set(0.04, 1.28, 0);
  bodyPivot.add(head);

  const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.42, 20, 16), furMat);
  headMesh.scale.set(1.0, 0.95, 1.04);
  head.add(headMesh);

  // Cat Ears (left/right along Z since cat faces +X)
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.34, 5), furMat);
    ear.position.set(-0.02, 0.4, side * 0.24);
    ear.rotation.x = side * 0.24;
    ear.rotation.z = 0.08;
    head.add(ear);

    const innerEar = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.22, 5), innerEarMat);
    innerEar.position.set(0.04, 0.38, side * 0.24);
    innerEar.rotation.x = side * 0.24;
    innerEar.rotation.z = 0.08;
    head.add(innerEar);
  }

  // Cute muzzle cheeks + pink nose (on +X face)
  for (const side of [-1, 1]) {
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 10), bellyMat);
    cheek.position.set(0.35, -0.07, side * 0.11);
    cheek.scale.set(0.72, 0.78, 0.9);
    head.add(cheek);

    // Eyes
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.072, 12, 10), eyeMat);
    eye.position.set(0.35, 0.07, side * 0.17);
    head.add(eye);

    // Crisp eye specular highlight
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 8), whiteMat);
    glint.position.set(0.41, 0.095, side * 0.15);
    head.add(glint);

    // Whiskers (2 per cheek)
    for (let w = 0; w < 2; w++) {
      const whisk = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.24, 5), whiskerMat);
      whisk.rotation.x = Math.PI * 0.5 + side * (w === 0 ? -0.15 : 0.15);
      whisk.position.set(0.37, -0.06 - w * 0.05, side * 0.28);
      head.add(whisk);
    }
  }

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.046, 10, 8), noseMat);
  nose.scale.set(0.8, 0.7, 1.1);
  nose.position.set(0.43, -0.02, 0);
  head.add(nose);

  // Stubby paws (animated during walk!)
  const leftLeg = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), furMat);
  leftLeg.scale.set(1.35, 0.72, 0.85);
  leftLeg.position.set(0.04, 0.14, -0.19);
  bodyPivot.add(leftLeg);

  const rightLeg = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), furMat);
  rightLeg.scale.set(1.35, 0.72, 0.85);
  rightLeg.position.set(0.04, 0.14, 0.19);
  bodyPivot.add(rightLeg);

  // Arms
  const leftArm = new THREE.Group();
  leftArm.position.set(0.14, 0.78, -0.36);
  const leftArmMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.24, 6, 10), furMat);
  leftArmMesh.rotation.z = -0.65;
  leftArm.add(leftArmMesh);
  bodyPivot.add(leftArm);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.14, 0.78, 0.36);
  const rightArmMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.24, 6, 10), furMat);
  rightArmMesh.rotation.z = -0.65;
  rightArm.add(rightArmMesh);
  bodyPivot.add(rightArm);

  // Cute curved tail sticking behind (-X)
  const tail = new THREE.Group();
  tail.position.set(-0.36, 0.45, 0);
  const tailMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.38, 6, 10), furMat);
  tailMesh.position.set(-0.14, 0.18, 0);
  tailMesh.rotation.z = 0.62;
  tail.add(tailMesh);
  bodyPivot.add(tail);

  // Weapon pivot attached to right/front hand
  const weaponPivot = new THREE.Group();
  weaponPivot.position.set(0.32, 0.68, 0.36);
  bodyPivot.add(weaponPivot);

  // Add distinctive class props & headwear!
  if (unit.templateId === 'tank') {
    // 隨貓隨影: Steel knight helmet + glowing cyan kite shield
    const steelMat = makeMat('#94a3b8', { roughness: 0.28, metalness: 0.78, bumpMap: tex.metalBump });
    const goldMat = makeMat('#fbbf24', { roughness: 0.25, metalness: 0.85 });
    const helm = new THREE.Mesh(new THREE.SphereGeometry(0.45, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.48), steelMat);
    helm.position.set(-0.01, 0.08, 0);
    head.add(helm);
    const crest = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.15, 0.08), goldMat);
    crest.position.set(0, 0.52, 0);
    head.add(crest);

    // Big kite shield held in front
    const shieldBody = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.34, 0.1, 6), steelMat);
    shieldBody.rotation.z = Math.PI * 0.5;
    shieldBody.position.set(0.28, 0.02, -0.14);
    weaponPivot.add(shieldBody);

    const shieldRim = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.045, 8, 6), goldMat);
    shieldRim.rotation.y = Math.PI * 0.5;
    shieldRim.position.set(0.33, 0.02, -0.14);
    weaponPivot.add(shieldRim);

    const gem = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.11, 0),
      makeMat('#38bdf8', { emissive: '#38bdf8', emissiveIntensity: 1.4, roughness: 0.1 })
    );
    gem.position.set(0.36, 0.02, -0.14);
    weaponPivot.add(gem);
  } else if (unit.templateId === 'samurai') {
    // 隨貓隨影武士: Red headband + golden horn emblem + gleaming Katana
    const redMat = makeMat('#dc2626', { roughness: 0.5 });
    const goldMat = makeMat('#fbbf24', { roughness: 0.25, metalness: 0.85 });
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.055, 8, 20), redMat);
    band.rotation.x = Math.PI * 0.5;
    band.position.set(0, 0.18, 0);
    head.add(band);

    const hornL = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.28, 5), goldMat);
    hornL.position.set(0.32, 0.32, -0.12);
    hornL.rotation.x = -0.5;
    hornL.rotation.z = -0.25;
    head.add(hornL);
    const hornR = hornL.clone();
    hornR.position.z = 0.12;
    hornR.rotation.x = 0.5;
    head.add(hornR);

    // Katana blade + hilt
    const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.28, 8), redMat);
    hilt.position.set(0.08, -0.02, 0);
    weaponPivot.add(hilt);
    const tsuba = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.03, 12), goldMat);
    tsuba.position.set(0.08, 0.12, 0);
    weaponPivot.add(tsuba);
    const blade = new THREE.Mesh(
      new THREE.BoxGeometry(0.04, 0.92, 0.09),
      makeMat('#f1f5f9', { roughness: 0.15, metalness: 0.92, emissive: '#fed7aa', emissiveIntensity: 0.25 })
    );
    blade.position.set(0.08, 0.58, 0);
    weaponPivot.add(blade);
    weaponPivot.rotation.z = -0.45;
  } else if (unit.templateId === 'healer') {
    // 奶黃包: Golden wizard hat + star healing staff
    const hatMat = makeMat('#f59e0b', { roughness: 0.45, metalness: 0.15 });
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.58, 0.07, 18), hatMat);
    brim.position.set(-0.02, 0.32, 0);
    brim.rotation.z = 0.12;
    head.add(brim);

    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.62, 14), hatMat);
    cone.position.set(-0.08, 0.62, 0);
    cone.rotation.z = 0.22;
    head.add(cone);

    // Magic staff with glowing golden orb
    const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 1.32, 8), makeMat('#92400e', { roughness: 0.7 }));
    staff.position.set(0.12, 0.24, 0);
    weaponPivot.add(staff);
    const orb = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.16, 1),
      makeMat('#fef08a', { emissive: '#fbbf24', emissiveIntensity: 1.9, roughness: 0.1 })
    );
    orb.position.set(0.12, 0.96, 0);
    weaponPivot.add(orb);
  } else if (unit.templateId === 'archer') {
    // 藍藍弓手: Deep-blue ranger hood/mask + wooden recurve bow (just like the reference!)
    const hoodMat = makeMat('#1d4ed8', { roughness: 0.5 });
    const mask = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.45, 0.16, 18), hoodMat);
    mask.position.set(0.01, 0.14, 0);
    head.add(mask);

    // Recurve wooden bow
    const bowWood = makeMat('#78350f', { roughness: 0.65 });
    const bowArc = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.048, 8, 16, Math.PI * 1.1), bowWood);
    bowArc.rotation.z = -Math.PI * 0.55;
    bowArc.position.set(0.15, 0.06, -0.04);
    weaponPivot.add(bowArc);

    const stringMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.82, 5), whiteMat);
    stringMesh.position.set(0.08, 0.06, -0.04);
    weaponPivot.add(stringMesh);

    const readyArrow = new THREE.Mesh(
      new THREE.CylinderGeometry(0.02, 0.02, 0.68, 6),
      makeMat('#93c5fd', { emissive: '#38bdf8', emissiveIntensity: 1.2 })
    );
    readyArrow.rotation.z = Math.PI * 0.5;
    readyArrow.position.set(0.32, 0.06, -0.04);
    weaponPivot.add(readyArrow);
  } else if (unit.templateId === 'cannon') {
    // 林柿炮手: Brass goggles + chunky gold-rimmed black hand-cannon (just like the reference!)
    const brassMat = makeMat('#f59e0b', { roughness: 0.25, metalness: 0.85 });
    const lensMat = makeMat('#38bdf8', { roughness: 0.1, metalness: 0.4, emissive: '#0284c7', emissiveIntensity: 0.6 });
    for (const side of [-1, 1]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.026, 8, 14), brassMat);
      ring.rotation.y = Math.PI * 0.5;
      ring.position.set(0.34, 0.25, side * 0.15);
      head.add(ring);
      const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.02, 12), lensMat);
      lens.rotation.z = Math.PI * 0.5;
      lens.position.set(0.34, 0.25, side * 0.15);
      head.add(lens);
    }

    // Chunky black cannon barrel with thick gold muzzle ring
    const barrel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.19, 0.16, 0.78, 14),
      makeMat('#1e293b', { roughness: 0.35, metalness: 0.75, bumpMap: tex.metalBump })
    );
    barrel.rotation.z = Math.PI * 0.5;
    barrel.position.set(0.24, -0.06, -0.1);
    weaponPivot.add(barrel);

    const muzzleRing = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.045, 10, 18), brassMat);
    muzzleRing.rotation.y = Math.PI * 0.5;
    muzzleRing.position.set(0.62, -0.06, -0.1);
    weaponPivot.add(muzzleRing);
  } else if (unit.templateId === 'chef') {
    // 🍳 廚師貓: Tall puffy white chef toque + frying pan with sizzling sunny-side-up egg!
    const chefWhite = makeMat('#ffffff', { roughness: 0.55 });
    const hatBase = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.3, 0.26, 16), chefWhite);
    hatBase.position.set(0, 0.44, 0);
    head.add(hatBase);
    for (let p = 0; p < 4; p++) {
      const a = (p / 4) * Math.PI * 2;
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), chefWhite);
      puff.position.set(Math.cos(a) * 0.14, 0.65, Math.sin(a) * 0.14);
      head.add(puff);
    }
    const topPuff = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), chefWhite);
    topPuff.position.set(0, 0.72, 0);
    head.add(topPuff);

    // Frying pan + fried egg
    const pan = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.24, 0.07, 16), makeMat('#1f2937', { roughness: 0.35, metalness: 0.7 }));
    pan.position.set(0.32, -0.14, -0.18);
    weaponPivot.add(pan);
    const eggWhite = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.02, 14), whiteMat);
    eggWhite.position.set(0.32, -0.09, -0.18);
    weaponPivot.add(eggWhite);
    const yolk = new THREE.Mesh(
      new THREE.SphereGeometry(0.09, 10, 8),
      makeMat('#f59e0b', { emissive: '#f59e0b', emissiveIntensity: 0.45, roughness: 0.2 })
    );
    yolk.scale.set(1, 0.55, 1);
    yolk.position.set(0.32, -0.06, -0.18);
    weaponPivot.add(yolk);
  } else if (unit.templateId === 'pirate') {
    // 🏴‍☠️ 海盜貓: Tricorne pirate hat + eyepatch + swivel cannon
    const hatDark = makeMat('#1e1b2e', { roughness: 0.6 });
    const goldMat = makeMat('#fbbf24', { roughness: 0.3, metalness: 0.8 });
    const tricorne = new THREE.Mesh(new THREE.ConeGeometry(0.54, 0.38, 3), hatDark);
    tricorne.position.set(0, 0.48, 0);
    tricorne.rotation.y = Math.PI / 6;
    head.add(tricorne);
    const skullDot = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), goldMat);
    skullDot.position.set(0.34, 0.42, 0);
    head.add(skullDot);

    const eyepatch = new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 8), hatDark);
    eyepatch.position.set(0.36, 0.07, 0.17);
    head.add(eyepatch);

    const miniCannon = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.62, 12), makeMat('#0369a1', { roughness: 0.3, metalness: 0.75 }));
    miniCannon.rotation.z = Math.PI * 0.5;
    miniCannon.position.set(0.24, -0.04, -0.08);
    weaponPivot.add(miniCannon);
  } else if (unit.templateId === 'musician') {
    // 🎸 音樂貓: Neon visor shades + glowing electric guitar
    const shades = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, 0.14, 0.52),
      makeMat('#a855f7', { emissive: '#c084fc', emissiveIntensity: 1.3, roughness: 0.15 })
    );
    shades.position.set(0.38, 0.07, 0);
    head.add(shades);

    const guitarBody = new THREE.Mesh(
      new THREE.BoxGeometry(0.26, 0.42, 0.1),
      makeMat('#9333ea', { emissive: '#a855f7', emissiveIntensity: 0.85, roughness: 0.25 })
    );
    guitarBody.position.set(0.18, -0.02, -0.1);
    guitarBody.rotation.z = -0.5;
    weaponPivot.add(guitarBody);

    const guitarNeck = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.65, 0.06), makeMat('#fde68a', { roughness: 0.5 }));
    guitarNeck.position.set(0.42, 0.22, -0.1);
    guitarNeck.rotation.z = -0.5;
    weaponPivot.add(guitarNeck);
  }

  // Translucent cyan shield bubble (toggled when Tank shields party!)
  const shieldDome = new THREE.Mesh(
    new THREE.SphereGeometry(0.95, 18, 14),
    makeMat('#38bdf8', {
      transparent: true,
      opacity: 0.24,
      emissive: '#38bdf8',
      emissiveIntensity: 1.2,
      roughness: 0.1,
    })
  );
  shieldDome.position.set(0, 0.9, 0);
  shieldDome.visible = false;
  root.add(shieldDome);

  // Ground ring (always visible & golden for Guest Cat, also glows when Chef ATK-buffed!)
  const groundRing = new THREE.Mesh(
    new THREE.RingGeometry(0.56, 0.68, 28),
    new THREE.MeshBasicMaterial({
      color: unit.team === 'guest' ? 0xfef08a : 0xfb923c,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.92,
    })
  );
  groundRing.rotation.x = -Math.PI * 0.5;
  groundRing.position.set(0, 0.04, 0);
  groundRing.visible = unit.team === 'guest';
  root.add(groundRing);

  enableShadows(bodyPivot, true, true);
  shieldDome.castShadow = false;
  shieldDome.receiveShadow = false;
  groundRing.castShadow = false;

  const scale = unit.radiusScale;
  root.scale.setScalar(scale);

  return {
    uid: unit.uid,
    templateId: unit.templateId,
    team: unit.team,
    isBoss: false,
    root,
    bodyPivot,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    weaponPivot,
    tail,
    wingLeft: null,
    wingRight: null,
    spinPart: null,
    shieldDome,
    groundRing,
    flashMats,
    headHeight: 2.08 * scale,
  };
}

function buildEnemyMobRig(unit: UnitState, tex: PbrTextureSet): UnitRig {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const flashMats: UnitRig['flashMats'] = [];
  const trackMat = (m: THREE.MeshStandardMaterial): THREE.MeshStandardMaterial => {
    flashMats.push({ mat: m, baseEmissive: m.emissive.getHex() });
    return m;
  };

  let wingLeft: THREE.Object3D | null = null;
  let wingRight: THREE.Object3D | null = null;
  let spinPart: THREE.Object3D | null = null;
  let headHeight = 1.65;

  const darkEye = makeMat('#0f172a', { roughness: 0.1 });
  const glintMat = makeMat('#ffffff', { roughness: 0.1 });

  if (unit.templateId === 'slime') {
    // Cute glossy emerald-mint leaf slime (directly honoring the reference screenshot!)
    const slimeMat = trackMat(
      makeMat('#6ee7b7', {
        roughness: 0.22,
        metalness: 0.08,
        emissive: '#10b981',
        emissiveIntensity: 0.25,
      })
    );
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.54, 20, 16), slimeMat);
    body.scale.set(1.04, 0.92, 1.04);
    body.position.set(0, 0.5, 0);
    bodyPivot.add(body);

    // Leaf sprout on top
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.28, 6), makeMat('#22c55e'));
    stem.position.set(0, 1.04, 0);
    bodyPivot.add(stem);
    const leaf = new THREE.Mesh(
      new THREE.ConeGeometry(0.16, 0.34, 4),
      makeMat('#4ade80', { emissive: '#22c55e', emissiveIntensity: 0.45 })
    );
    leaf.position.set(0.1, 1.2, 0);
    leaf.rotation.z = -0.65;
    bodyPivot.add(leaf);

    // Cute eyes facing -X (toward our cats!)
    for (const side of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 8), darkEye);
      eye.position.set(-0.48, 0.54, side * 0.19);
      bodyPivot.add(eye);
      const gl = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 8), glintMat);
      gl.position.set(-0.53, 0.56, side * 0.17);
      bodyPivot.add(gl);
    }
    headHeight = 1.65;
  } else if (unit.templateId === 'bat') {
    // Flapping purple shadow bat
    const batMat = trackMat(makeMat('#4c1d95', { roughness: 0.55, emissive: '#3b0764', emissiveIntensity: 0.35 }));
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.38, 16, 14), batMat);
    body.position.set(0, 1.05, 0);
    bodyPivot.add(body);

    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.24, 4), batMat);
      ear.position.set(0, 1.44, side * 0.18);
      bodyPivot.add(ear);

      const eye = new THREE.Mesh(
        new THREE.SphereGeometry(0.06, 8, 8),
        makeMat('#fbbf24', { emissive: '#f59e0b', emissiveIntensity: 1.8 })
      );
      eye.position.set(-0.33, 1.08, side * 0.14);
      bodyPivot.add(eye);

      const wingPivot = new THREE.Group();
      wingPivot.position.set(0, 1.08, side * 0.32);
      const wing = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.04, 0.58), batMat);
      wing.position.set(0.04, 0, side * 0.26);
      wingPivot.add(wing);
      bodyPivot.add(wingPivot);
      if (side === -1) wingLeft = wingPivot;
      else wingRight = wingPivot;
    }
    headHeight = 1.92;
  } else if (unit.templateId === 'rat') {
    // Armored Iron Mouse Guard
    const armorMat = trackMat(makeMat('#64748b', { roughness: 0.35, metalness: 0.72, bumpMap: tex.metalBump }));
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.42, 0.84, 12), armorMat);
    body.position.set(0, 0.52, 0);
    bodyPivot.add(body);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.34, 14, 12), makeMat('#94a3b8', { roughness: 0.55 }));
    head.position.set(-0.04, 1.12, 0);
    bodyPivot.add(head);

    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.05, 12), makeMat('#cbd5e1'));
      ear.rotation.z = Math.PI * 0.5;
      ear.position.set(0, 1.4, side * 0.22);
      bodyPivot.add(ear);
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), makeMat('#ef4444', { emissive: '#ef4444', emissiveIntensity: 1.5 }));
      eye.position.set(-0.34, 1.14, side * 0.13);
      bodyPivot.add(eye);
    }

    const shield = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.08, 12), armorMat);
    shield.rotation.z = Math.PI * 0.5;
    shield.position.set(-0.42, 0.58, 0.2);
    bodyPivot.add(shield);
    headHeight = 1.85;
  } else if (unit.templateId === 'imp') {
    // Fiery Cave Imp
    const impMat = trackMat(makeMat('#dc2626', { roughness: 0.42, emissive: '#ea580c', emissiveIntensity: 0.65 }));
    const body = new THREE.Mesh(new THREE.DodecahedronGeometry(0.46, 0), impMat);
    body.position.set(0, 0.66, 0);
    bodyPivot.add(body);

    for (const side of [-1, 1]) {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.32, 5), makeMat('#1f2937'));
      horn.position.set(0, 1.14, side * 0.2);
      horn.rotation.x = side * 0.35;
      bodyPivot.add(horn);

      const eye = new THREE.Mesh(
        new THREE.SphereGeometry(0.075, 8, 8),
        makeMat('#fef08a', { emissive: '#fde047', emissiveIntensity: 2.2 })
      );
      eye.position.set(-0.38, 0.72, side * 0.16);
      bodyPivot.add(eye);
    }
    headHeight = 1.75;
  } else {
    // Clockwork Mini-Mecha Cat (Boss minions)
    const brassMat = trackMat(makeMat('#d97706', { roughness: 0.32, metalness: 0.78, bumpMap: tex.metalBump }));
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.72, 0.64), brassMat);
    body.position.set(0, 0.52, 0);
    bodyPivot.add(body);

    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.26, 4), brassMat);
      ear.position.set(0, 1.0, side * 0.2);
      bodyPivot.add(ear);
      const eye = new THREE.Mesh(
        new THREE.BoxGeometry(0.06, 0.1, 0.12),
        makeMat('#ef4444', { emissive: '#ef4444', emissiveIntensity: 2.0 })
      );
      eye.position.set(-0.33, 0.64, side * 0.15);
      bodyPivot.add(eye);
    }

    // Spinning wind-up key on back (+X)
    const keyGroup = new THREE.Group();
    keyGroup.position.set(0.42, 0.58, 0);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.24, 6), makeMat('#fef08a', { metalness: 0.85 }));
    stem.rotation.z = Math.PI * 0.5;
    keyGroup.add(stem);
    const loop = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.035, 6, 12), makeMat('#fef08a', { metalness: 0.85 }));
    loop.position.set(0.14, 0, 0);
    keyGroup.add(loop);
    bodyPivot.add(keyGroup);
    spinPart = keyGroup;
    headHeight = 1.68;
  }

  enableShadows(bodyPivot, true, true);
  root.scale.setScalar(unit.radiusScale);

  return {
    uid: unit.uid,
    templateId: unit.templateId,
    team: 'enemy',
    isBoss: false,
    root,
    bodyPivot,
    leftLeg: null,
    rightLeg: null,
    leftArm: null,
    rightArm: null,
    weaponPivot: null,
    tail: null,
    wingLeft,
    wingRight,
    spinPart,
    shieldDome: null,
    groundRing: null,
    flashMats,
    headHeight: headHeight * unit.radiusScale,
  };
}

function buildMechCatKingRig(unit: UnitState, tex: PbrTextureSet): UnitRig {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const flashMats: UnitRig['flashMats'] = [];
  const trackMat = (m: THREE.MeshStandardMaterial): THREE.MeshStandardMaterial => {
    flashMats.push({ mat: m, baseEmissive: m.emissive.getHex() });
    return m;
  };

  const crimsonSteel = trackMat(makeMat('#991b1b', { roughness: 0.28, metalness: 0.82, bumpMap: tex.metalBump }));
  const darkIron = trackMat(makeMat('#1e293b', { roughness: 0.35, metalness: 0.78, bumpMap: tex.metalBump }));
  const goldMat = makeMat('#fbbf24', { roughness: 0.22, metalness: 0.88, emissive: '#b45309', emissiveIntensity: 0.35 });
  const laserGlow = makeMat('#fef08a', { emissive: '#ef4444', emissiveIntensity: 2.6, roughness: 0.1 });

  // Heavy mech torso
  const torso = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.32, 1.3), crimsonSteel);
  torso.position.set(0, 1.05, 0);
  bodyPivot.add(torso);

  // Chest glowing reactor core
  const core = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.12, 16), laserGlow);
  core.rotation.z = Math.PI * 0.5;
  core.position.set(-0.56, 1.08, 0);
  bodyPivot.add(core);

  // Mech Cat Head
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.82, 1.04), darkIron);
  head.position.set(-0.08, 2.08, 0);
  bodyPivot.add(head);

  // Sharp steel cat ears
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.55, 4), crimsonSteel);
    ear.position.set(-0.06, 2.7, side * 0.36);
    ear.rotation.x = side * 0.22;
    bodyPivot.add(ear);

    // Shoulder cannons
    const cannon = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.9, 10), darkIron);
    cannon.rotation.z = Math.PI * 0.5;
    cannon.position.set(-0.36, 1.66, side * 0.78);
    bodyPivot.add(cannon);
  }

  // Glowing visor eyes facing -X
  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.24, 0.78), makeMat('#020617'));
  visor.position.set(-0.55, 2.12, 0);
  bodyPivot.add(visor);
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.14, 0.24), laserGlow);
    eye.position.set(-0.57, 2.12, side * 0.21);
    bodyPivot.add(eye);
  }

  // Golden Boss Crown
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.24, 0.28, 6), goldMat);
  crown.position.set(-0.08, 2.62, 0);
  bodyPivot.add(crown);

  // Mech legs
  const leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.52, 0.42), darkIron);
  leftLeg.position.set(0, 0.26, -0.36);
  bodyPivot.add(leftLeg);
  const rightLeg = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.52, 0.42), darkIron);
  rightLeg.position.set(0, 0.26, 0.36);
  bodyPivot.add(rightLeg);

  // Pulsing crimson ground boss ring
  const groundRing = new THREE.Mesh(
    new THREE.RingGeometry(0.95, 1.18, 32),
    new THREE.MeshBasicMaterial({
      color: 0xef4444,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.75,
    })
  );
  groundRing.rotation.x = -Math.PI * 0.5;
  groundRing.position.set(0, 0.05, 0);
  root.add(groundRing);

  enableShadows(bodyPivot, true, true);
  groundRing.castShadow = false;

  return {
    uid: unit.uid,
    templateId: unit.templateId,
    team: 'enemy',
    isBoss: true,
    root,
    bodyPivot,
    leftLeg,
    rightLeg,
    leftArm: null,
    rightArm: null,
    weaponPivot: null,
    tail: null,
    wingLeft: null,
    wingRight: null,
    spinPart: core,
    shieldDome: null,
    groundRing,
    flashMats,
    headHeight: 3.12,
  };
}
