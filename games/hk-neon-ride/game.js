import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

/* ==========================================================================
   🌃 旺角雨夜 3D · ChuiCat WebGL 6-Tier Graphics Showcase & Playable Ride
   ========================================================================== */

const TIER_INFO = [
  null,
  { num: '1/6', name: '玩具城', caption: '純色方塊＋預設藍天（未加細節同光影）' },
  { num: '2/6', name: '旺角招牌街', caption: '唐樓建築＋冷氣機＋香港霓虹招牌＋奶黃包綿羊仔' },
  { num: '3/6', name: '真實材質', caption: 'PBR 柏油路面＋斑馬線＋鐵閘貼圖＋遠景霧氣' },
  { num: '4/6', name: '濕地倒影', caption: '雨後濕滑柏油路＋全街招牌／車燈即時鏡面倒影' },
  { num: '5/6', name: '霓虹光暈', caption: '旺角午夜＋WebGL UnrealBloom 霓虹發光暈開＋落雨' },
  { num: '6/6', name: '體積光電影級', caption: '街燈體積光束＋車頭燈掃路＋ACES 電影色調' }
];

const NEON_SIGNS = [
  { text: '茶餐廳', bg: '#161b2e', fg: '#ffd43b', border: '#ff922b', vert: true },
  { text: '24H', bg: '#2c0b16', fg: '#ffffff', border: '#ff3b5c', vert: true },
  { text: '大押', bg: '#25100c', fg: '#ffe066', border: '#ff6b35', vert: true },
  { text: '隨貓隨影', bg: '#0c2432', fg: '#67e8f9', border: '#22d3ee', vert: true },
  { text: '珍珠奶茶', bg: '#0c2824', fg: '#5eead4', border: '#2dd4bf', vert: true },
  { text: '燒味', bg: '#2d0c18', fg: '#fda4af', border: '#fb7185', vert: true },
  { text: '卡拉OK', bg: '#250e36', fg: '#f472b6', border: '#e879f9', vert: true },
  { text: '魚蛋粉', bg: '#2a1a08', fg: '#fde047', border: '#f59e0b', vert: true },
  { text: '冰室', bg: '#0b2239', fg: '#7dd3fc', border: '#38bdf8', vert: true },
  { text: '麻雀館', bg: '#0b2919', fg: '#86efac', border: '#4ade80', vert: true },
  { text: '唱片', bg: '#2b0d24', fg: '#f9a8d4', border: '#ec4899', vert: true },
  { text: '修手機', bg: '#10203a', fg: '#93c5fd', border: '#60a5fa', vert: true },
  { text: '咖啡', bg: '#2b180b', fg: '#fdba74', border: '#fb923c', vert: true },
  { text: '電影', bg: '#1d1238', fg: '#c4b5fd', border: '#a78bfa', vert: true },
  { text: '涼茶', bg: '#0a2b22', fg: '#6ee7b7', border: '#34d399', vert: true },
  { text: '旺角夜宵', bg: '#2a0c12', fg: '#fde047', border: '#ff4d6d', vert: false }
];

// DOM Elements
const canvas = document.getElementById('glCanvas');
const filmVignette = document.getElementById('filmVignette');
const tierNumEl = document.getElementById('tierNum');
const tierNameEl = document.getElementById('tierName');
const tierCaptionEl = document.getElementById('tierCaption');
const tierPrevBtn = document.getElementById('tierPrevBtn');
const tierNextBtn = document.getElementById('tierNextBtn');
const tierSegs = Array.from(document.querySelectorAll('.tier-seg'));
const speedValEl = document.getElementById('speedVal');
const scoreValEl = document.getElementById('scoreVal');
const bobaValEl = document.getElementById('bobaVal');
const boostBtn = document.getElementById('boostBtn');
const rideHintEl = document.getElementById('rideHint');
const floatToastEl = document.getElementById('floatToast');
const bgmBtn = document.getElementById('bgmBtn');
const sfxBtn = document.getElementById('sfxBtn');

/* ==========================================================================
   Audio: Real MP3 BGM (Neon Highway) + Crisp Web Audio SFX
   ========================================================================== */
let bgmEnabled = true;
let sfxEnabled = true;
let audioCtx = null;
const bgmAudio = new Audio('../hk-cat-racing/assets/bgm_neon_highway.mp3');
bgmAudio.loop = true;
bgmAudio.preload = 'auto';
bgmAudio.volume = 0.36;

function tryPlayBgm() {
  if (!bgmEnabled || document.hidden) return;
  const p = bgmAudio.play();
  if (p && p.catch) p.catch(() => {});
}

function playBeep(freqA, freqB, dur, type = 'triangle', vol = 0.06) {
  if (!sfxEnabled) return;
  try {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) audioCtx = new AC();
    }
    if (!audioCtx) return;
    if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqA, now);
    if (freqB !== freqA) osc.frequency.exponentialRampToValueAtTime(freqB, now + dur);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(vol, now + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(g);
    g.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  } catch (_) {}
}

bgmBtn.addEventListener('click', () => {
  bgmEnabled = !bgmEnabled;
  bgmBtn.textContent = bgmEnabled ? '🎵' : '🔕';
  bgmBtn.classList.toggle('is-muted', !bgmEnabled);
  if (bgmEnabled) tryPlayBgm();
  else bgmAudio.pause();
});

sfxBtn.addEventListener('click', () => {
  sfxEnabled = !sfxEnabled;
  sfxBtn.textContent = sfxEnabled ? '🔊' : '🔇';
  sfxBtn.classList.toggle('is-muted', !sfxEnabled);
  if (sfxEnabled) playBeep(660, 880, 0.09);
});

window.addEventListener('pointerdown', () => { if (bgmEnabled && bgmAudio.paused) tryPlayBgm(); }, { passive: true });
document.addEventListener('visibilitychange', () => {
  if (document.hidden) bgmAudio.pause();
  else if (bgmEnabled) tryPlayBgm();
});

/* ==========================================================================
   Procedural Canvas PBR Texture Generators
   ========================================================================== */
function createAsphaltTextures() {
  const w = 512;
  const h = 512;

  // Color Map (Realistic dark asphalt + HK double yellow center line + dashed lanes)
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#252933';
  ctx.fillRect(0, 0, w, h);

  // Grainy mineral noise & tire tracks
  for (let i = 0; i < 6500; i++) {
    const x = Math.random() * w;
    const y = Math.random() * h;
    const v = 26 + Math.floor(Math.random() * 28);
    ctx.fillStyle = `rgb(${v},${v + 2},${v + 6})`;
    ctx.fillRect(x, y, 2, 2);
  }
  // Darker worn wheel ruts
  ctx.fillStyle = 'rgba(10, 12, 18, 0.35)';
  ctx.fillRect(w * 0.16, 0, w * 0.14, h);
  ctx.fillRect(w * 0.68, 0, w * 0.14, h);

  // Red kerb borders left & right
  ctx.fillStyle = '#b91c1c';
  ctx.fillRect(0, 0, 14, h);
  ctx.fillRect(w - 14, 0, 14, h);
  ctx.fillStyle = '#e5e7eb';
  for (let y = 0; y < h; y += 64) {
    ctx.fillRect(0, y, 14, 24);
    ctx.fillRect(w - 14, y, 14, 24);
  }

  // White edge lines
  ctx.fillStyle = 'rgba(235, 240, 248, 0.82)';
  ctx.fillRect(22, 0, 6, h);
  ctx.fillRect(w - 28, 0, 6, h);

  // HK Double Yellow Center Lines
  ctx.fillStyle = '#eab308';
  ctx.fillRect(w * 0.5 - 10, 0, 7, h);
  ctx.fillRect(w * 0.5 + 3, 0, 7, h);

  // Dashed lane dividers
  ctx.fillStyle = 'rgba(241, 245, 249, 0.78)';
  for (let y = 16; y < h; y += 112) {
    ctx.fillRect(w * 0.26, y, 6, 54);
    ctx.fillRect(w * 0.74, y, 6, 54);
  }

  // Zebra crosswalk at bottom of tile
  ctx.fillStyle = 'rgba(232, 238, 245, 0.72)';
  for (let x = 36; x < w - 44; x += 42) {
    ctx.fillRect(x, h - 78, 22, 66);
  }

  const map = new THREE.CanvasTexture(c);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(1, 7);
  map.colorSpace = THREE.SRGBColorSpace;

  // Wet Puddle Roughness & Reflection Mask
  const rc = document.createElement('canvas');
  rc.width = 256;
  rc.height = 256;
  const rctx = rc.getContext('2d');
  rctx.fillStyle = '#909090';
  rctx.fillRect(0, 0, 256, 256);
  // Smooth glossy puddle streaks
  for (let i = 0; i < 48; i++) {
    const px = Math.random() * 256;
    const py = Math.random() * 256;
    const rx = 14 + Math.random() * 34;
    const ry = 28 + Math.random() * 72;
    const g = rctx.createRadialGradient(px, py, 2, px, py, Math.max(rx, ry));
    g.addColorStop(0, 'rgba(18,18,18,0.85)');
    g.addColorStop(1, 'rgba(144,144,144,0)');
    rctx.fillStyle = g;
    rctx.beginPath();
    rctx.ellipse(px, py, rx, ry, 0, 0, Math.PI * 2);
    rctx.fill();
  }
  const roughMap = new THREE.CanvasTexture(rc);
  roughMap.wrapS = THREE.RepeatWrapping;
  roughMap.wrapT = THREE.RepeatWrapping;
  roughMap.repeat.set(1, 7);

  // Simple Flat Toy-Town Road (Tier 1 & 2)
  const tc = document.createElement('canvas');
  tc.width = 256;
  tc.height = 256;
  const tctx = tc.getContext('2d');
  tctx.fillStyle = '#5c6470';
  tctx.fillRect(0, 0, 256, 256);
  tctx.fillStyle = '#ffffff';
  tctx.fillRect(10, 0, 4, 256);
  tctx.fillRect(242, 0, 4, 256);
  tctx.fillStyle = '#facc15';
  tctx.fillRect(123, 0, 4, 256);
  tctx.fillRect(129, 0, 4, 256);
  tctx.fillStyle = '#ffffff';
  for (let y = 16; y < 256; y += 64) {
    tctx.fillRect(64, y, 4, 28);
    tctx.fillRect(188, y, 4, 28);
  }
  const flatMap = new THREE.CanvasTexture(tc);
  flatMap.wrapS = THREE.RepeatWrapping;
  flatMap.wrapT = THREE.RepeatWrapping;
  flatMap.repeat.set(1, 7);
  flatMap.colorSpace = THREE.SRGBColorSpace;

  return { map, roughMap, flatMap };
}

function createFacadeTextures(seed) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 512;
  const ctx = c.getContext('2d');

  // Emissive window map (lights up warmly at night!)
  const ec = document.createElement('canvas');
  ec.width = 256;
  ec.height = 512;
  const ectx = ec.getContext('2d');
  ectx.fillStyle = '#000000';
  ectx.fillRect(0, 0, 256, 512);

  const wallPalette = ['#6b625a', '#59636c', '#705e53', '#525b66', '#665b56'];
  ctx.fillStyle = wallPalette[seed % wallPalette.length];
  ctx.fillRect(0, 0, 256, 512);

  // Subtle HK tile grid & concrete weathering
  ctx.strokeStyle = 'rgba(20, 20, 24, 0.22)';
  ctx.lineWidth = 1;
  for (let y = 0; y < 400; y += 16) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(256, y); ctx.stroke();
  }
  for (let i = 0; i < 800; i++) {
    ctx.fillStyle = `rgba(0,0,0,${Math.random() * 0.12})`;
    ctx.fillRect(Math.random() * 256, Math.random() * 400, 3, 5);
  }

  // Apartment windows + AC units
  for (let row = 0; row < 5; row++) {
    const wy = 24 + row * 72;
    for (let col = 0; col < 3; col++) {
      const wx = 20 + col * 78;
      // Window frame
      ctx.fillStyle = '#262b36';
      ctx.fillRect(wx, wy, 56, 46);
      const lit = ((seed + row * 3 + col * 7) % 5) < 2;
      if (lit) {
        const warm = (row + col) % 2 === 0 ? '#ffd285' : '#9be8ff';
        ctx.fillStyle = warm;
        ctx.fillRect(wx + 4, wy + 4, 48, 38);
        ectx.fillStyle = warm;
        ectx.fillRect(wx + 4, wy + 4, 48, 38);
      } else {
        ctx.fillStyle = '#1b2434';
        ctx.fillRect(wx + 4, wy + 4, 48, 38);
      }
      // Window bars
      ctx.fillStyle = '#262b36';
      ctx.fillRect(wx + 27, wy, 3, 46);
      ctx.fillRect(wx, wy + 22, 56, 3);
      // Little HK AC unit beside sill
      ctx.fillStyle = '#b4b8be';
      ctx.fillRect(wx + 36, wy + 34, 18, 13);
      ctx.fillStyle = '#4b5563';
      ctx.fillRect(wx + 39, wy + 37, 12, 7);
    }
  }

  // Ground floor corrugated metal shop shutters & warm shop front
  ctx.fillStyle = '#333944';
  ctx.fillRect(0, 404, 256, 108);
  for (let y = 412; y < 508; y += 6) {
    ctx.fillStyle = y % 12 === 0 ? '#4b5563' : '#2b313c';
    ctx.fillRect(10, y, 106, 4);
  }
  // Open glowing HK storefront on right half
  ctx.fillStyle = '#ffe1a6';
  ctx.fillRect(130, 418, 114, 86);
  ectx.fillStyle = '#ffbe6b';
  ectx.fillRect(134, 422, 106, 78);

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  const emissiveMap = new THREE.CanvasTexture(ec);
  emissiveMap.colorSpace = THREE.SRGBColorSpace;
  return { map, emissiveMap };
}

function createNeonSignTexture(spec) {
  const c = document.createElement('canvas');
  c.width = spec.vert ? 160 : 320;
  c.height = spec.vert ? 380 : 140;
  const ctx = c.getContext('2d');

  ctx.fillStyle = spec.bg;
  ctx.fillRect(0, 0, c.width, c.height);

  // Outer glowing neon double border
  ctx.strokeStyle = spec.border;
  ctx.lineWidth = 10;
  ctx.strokeRect(10, 10, c.width - 20, c.height - 20);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(18, 18, c.width - 36, c.height - 36);

  // Corner rivets / retro accents
  ctx.fillStyle = spec.fg;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  if (spec.vert) {
    const chars = Array.from(spec.text);
    const fontSize = chars.length >= 4 ? 62 : 76;
    ctx.font = `900 ${fontSize}px "Noto Sans TC", sans-serif`;
    const step = (c.height - 68) / chars.length;
    chars.forEach((ch, idx) => {
      ctx.fillText(ch, c.width / 2, 34 + step * (idx + 0.5));
    });
  } else {
    ctx.font = '900 58px "Noto Sans TC", sans-serif';
    ctx.fillText(spec.text, c.width / 2, c.height / 2 + 2);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createVolumetricMaterial(hexColor) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(hexColor) },
      uOpacity: { value: 0.36 }
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      void main() {
        vUv = uv;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mvPos.xyz;
        vNormalView = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      void main() {
        vec3 viewDir = normalize(vViewPos);
        float edgeFade = pow(abs(dot(normalize(vNormalView), viewDir)), 1.9);
        float topFade = smoothstep(1.0, 0.78, vUv.y);
        float bottomFade = pow(vUv.y, 1.35);
        float alpha = edgeFade * topFade * bottomFade * uOpacity;
        gl_FragColor = vec4(uColor, alpha);
      }
    `,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide
  });
}

/* ==========================================================================
   Three.js Renderer, Scene, Mirror World & Bloom Composer
   ========================================================================== */
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: 'high-performance'
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.2, 220);
camera.position.set(0, 3.15, 8.45);
camera.lookAt(0, 1.72, -18);

// Postprocessing Composer with UnrealBloomPass (Tier 5 & 6)
const composer = new EffectComposer(renderer);
const renderPass = new RenderPass(scene, camera);
composer.addPass(renderPass);
const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(window.innerWidth, window.innerHeight),
  0.72,
  0.55,
  0.42
);
composer.addPass(bloomPass);
const outputPass = new OutputPass();
composer.addPass(outputPass);

// Lights
const hemiLight = new THREE.HemisphereLight('#bfe4ff', '#3a4258', 1.25);
scene.add(hemiLight);

const dirLight = new THREE.DirectionalLight('#fff5dd', 1.2);
dirLight.position.set(12, 24, 14);
scene.add(dirLight);

const scooterHeadLight = new THREE.SpotLight('#fff0c2', 0, 40, Math.PI / 4.2, 0.55, 1.2);
scooterHeadLight.position.set(0, 1.4, 1.4);
scooterHeadLight.target.position.set(0, 0.2, -18);
scene.add(scooterHeadLight);
scene.add(scooterHeadLight.target);

const tailGlowLight = new THREE.PointLight('#ff2244', 0, 5.5, 2.0);
tailGlowLight.position.set(0, 0.72, 3.85);
scene.add(tailGlowLight);

// Root Groups
const worldGroup = new THREE.Group();
scene.add(worldGroup);

// Real-time inverted mirror reflection group (visible on Tier 4, 5, 6 beneath wet asphalt!)
const mirrorGroup = new THREE.Group();
mirrorGroup.scale.set(1, -1, 1);
mirrorGroup.position.y = -0.02;
scene.add(mirrorGroup);

// Subtle dark water-tint plane below mirror to catch deep moody depth
const underWaterMat = new THREE.MeshBasicMaterial({ color: '#050812' });
const underWaterMesh = new THREE.Mesh(new THREE.PlaneGeometry(36, 220), underWaterMat);
underWaterMesh.rotation.x = -Math.PI / 2;
underWaterMesh.position.set(0, -14, -75);
scene.add(underWaterMesh);

/* ==========================================================================
   Road Surface & Wet Reflection Shader/Material
   ========================================================================== */
const roadTex = createAsphaltTextures();
const roadMat = new THREE.MeshStandardMaterial({
  map: roadTex.map,
  roughnessMap: roadTex.roughMap,
  roughness: 0.22,
  metalness: 0.18,
  transparent: true,
  opacity: 0.68
});
const roadMesh = new THREE.Mesh(new THREE.PlaneGeometry(14.6, 210), roadMat);
roadMesh.rotation.x = -Math.PI / 2;
roadMesh.position.set(0, 0, -78);
roadMesh.renderOrder = 2;
scene.add(roadMesh);

// Sidewalks (left & right raised concrete kerbs)
const sidewalkMat = new THREE.MeshStandardMaterial({ color: '#3b404b', roughness: 0.8 });
const sidewalkGeo = new THREE.BoxGeometry(5.5, 0.26, 210);
const sidewalkL = new THREE.Mesh(sidewalkGeo, sidewalkMat);
sidewalkL.position.set(-10, 0.13, -78);
const sidewalkR = new THREE.Mesh(sidewalkGeo, sidewalkMat);
sidewalkR.position.set(10, 0.13, -78);
scene.add(sidewalkL, sidewalkR);

/* ==========================================================================
   Player 3D Cat Scooter Rider (奶黃包 + Mint Scooter + Hanging Boba Tea!)
   + Blocky Toy-Town Rider for Tier 1 Contrast!
   ========================================================================== */
function buildDetailedRider() {
  const root = new THREE.Group();

  const mintMat = new THREE.MeshStandardMaterial({ color: '#6ee7d8', roughness: 0.32, metalness: 0.15 });
  const darkMat = new THREE.MeshStandardMaterial({ color: '#1e2430', roughness: 0.6 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: '#d1d5db', roughness: 0.2, metalness: 0.85 });
  const yellowHoodie = new THREE.MeshStandardMaterial({ color: '#f5a623', roughness: 0.72 });
  const creamMat = new THREE.MeshStandardMaterial({ color: '#fff8ec', roughness: 0.35 });
  const catFurMat = new THREE.MeshStandardMaterial({ color: '#fffdf7', roughness: 0.65 });
  const pinkEarMat = new THREE.MeshStandardMaterial({ color: '#ff9ebb', roughness: 0.6 });
  const tailLedMat = new THREE.MeshStandardMaterial({
    color: '#ff2244',
    emissive: '#ff1e42',
    emissiveIntensity: 2.4,
    roughness: 0.2
  });

  // Rear Tire
  const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.26, 18), darkMat);
  wheel.rotation.z = Math.PI / 2;
  wheel.position.set(0, 0.38, 0.72);
  root.add(wheel);

  // Mudguard & Exhaust
  const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.72, 12), chromeMat);
  exhaust.rotation.x = Math.PI / 2;
  exhaust.position.set(0.38, 0.38, 0.52);
  root.add(exhaust);

  // Scooter Body Shell (rounded retro Vespa/Gogoro silhouette)
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.62, 1.55), mintMat);
  body.position.set(0, 0.76, 0.05);
  root.add(body);

  const rearCurve = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.48, 0.58, 16), mintMat);
  rearCurve.position.set(0, 0.76, 0.62);
  root.add(rearCurve);

  // Seat
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.18, 0.96), darkMat);
  seat.position.set(0, 1.12, 0.16);
  root.add(seat);

  // Glowing LED Taillight Bar + License Plate
  const tailLight = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.14, 0.08), tailLedMat);
  tailLight.position.set(0, 0.95, 1.08);
  root.add(tailLight);

  const plate = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.22, 0.05), creamMat);
  plate.position.set(0, 0.65, 1.08);
  root.add(plate);

  // Handlebars & Dual Chrome Mirrors
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.16, 10), darkMat);
  bar.rotation.z = Math.PI / 2;
  bar.position.set(0, 1.52, -0.58);
  root.add(bar);

  [-0.58, 0.58].forEach((side) => {
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.28, 8), darkMat);
    stem.position.set(side, 1.66, -0.58);
    stem.rotation.z = side > 0 ? -0.35 : 0.35;
    root.add(stem);
    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.05), chromeMat);
    mirror.position.set(side * 1.16, 1.78, -0.58);
    root.add(mirror);
  });

  // Rider: 奶黃包 in Rounded Mustard Hoodie + Crossbody Bag!
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.42, 0.34, 8, 16), yellowHoodie);
  torso.scale.set(1.08, 1.0, 0.72);
  torso.position.set(0, 1.56, 0.05);
  torso.rotation.x = -0.14;
  root.add(torso);

  // Soft hoodie collar / hood fold behind helmet
  const hoodFold = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.11, 10, 18), yellowHoodie);
  hoodFold.rotation.x = Math.PI / 2.2;
  hoodFold.position.set(0, 1.92, 0.1);
  root.add(hoodFold);

  // Crossbody black sling bag across back (iconic detail!)
  const bag = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.22, 0.15), darkMat);
  bag.position.set(0.06, 1.5, 0.36);
  bag.rotation.z = 0.42;
  root.add(bag);

  // Arms holding handlebars
  [-0.46, 0.46].forEach((side) => {
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.1, 0.65, 10), yellowHoodie);
    arm.position.set(side, 1.62, -0.24);
    arm.rotation.x = Math.PI / 2.3;
    arm.rotation.z = side > 0 ? 0.22 : -0.22;
    root.add(arm);
  });

  // Retro Cream Helmet + Cute White Cat Ears (奶黃包!)
  const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.44, 18, 16), creamMat);
  helmet.position.set(0, 2.24, -0.02);
  root.add(helmet);

  // Helmet racing stripe
  const stripe = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.03, 8, 24), new THREE.MeshStandardMaterial({ color: '#14b8a6' }));
  stripe.rotation.x = Math.PI / 2;
  stripe.position.set(0, 2.1, -0.02);
  root.add(stripe);

  // Cute Cat Ears poking out the top of the helmet!
  [-0.24, 0.24].forEach((side) => {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.28, 10), catFurMat);
    ear.position.set(side, 2.66, -0.02);
    ear.rotation.z = side > 0 ? -0.26 : 0.26;
    root.add(ear);
    const inner = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.18, 8), pinkEarMat);
    inner.position.set(side, 2.64, 0.02);
    inner.rotation.z = side > 0 ? -0.26 : 0.26;
    root.add(inner);
  });

  // Swinging Hong Kong Boba Milk Tea Cup hanging off the right hook!
  const bobaPivot = new THREE.Group();
  bobaPivot.position.set(0.62, 0.96, 0.65);
  const cup = new THREE.Mesh(
    new THREE.CylinderGeometry(0.17, 0.13, 0.42, 14),
    new THREE.MeshStandardMaterial({
      color: '#f2b872',
      emissive: '#f59e0b',
      emissiveIntensity: 0.45,
      roughness: 0.25
    })
  );
  cup.position.y = -0.22;
  bobaPivot.add(cup);
  const bobaBase = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.13, 0.12, 12), darkMat);
  bobaBase.position.y = -0.37;
  bobaPivot.add(bobaBase);
  const straw = new THREE.Mesh(
    new THREE.CylinderGeometry(0.022, 0.022, 0.26, 8),
    new THREE.MeshStandardMaterial({ color: '#ef4444' })
  );
  straw.position.set(0.04, 0.05, 0);
  straw.rotation.z = -0.2;
  bobaPivot.add(straw);
  root.add(bobaPivot);

  return { root, wheel, bobaPivot, tailLedMat };
}

function buildToyRider() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.55, 1.3), new THREE.MeshBasicMaterial({ color: '#6ee7d8' }));
  body.position.set(0, 0.65, 0.1);
  g.add(body);
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.15, 0.8), new THREE.MeshBasicMaterial({ color: '#334155' }));
  seat.position.set(0, 0.98, 0.15);
  g.add(seat);
  const red = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.14, 0.1), new THREE.MeshBasicMaterial({ color: '#ef4444' }));
  red.position.set(0, 0.72, 0.78);
  g.add(red);
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.8, 0.5), new THREE.MeshBasicMaterial({ color: '#f59e0b' }));
  torso.position.set(0, 1.48, 0.05);
  g.add(torso);
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.68, 0.68), new THREE.MeshBasicMaterial({ color: '#fff8ec' }));
  head.position.set(0, 2.22, 0);
  g.add(head);
  return g;
}

const playerGroup = new THREE.Group();
playerGroup.position.set(0, 0, 2.4);
scene.add(playerGroup);

const detailedRider = buildDetailedRider();
const toyRider = buildToyRider();
playerGroup.add(detailedRider.root);
playerGroup.add(toyRider);

// Player mirrored silhouette under wet road
const playerMirror = detailedRider.root.clone();
playerMirror.scale.set(1, -1, 1);
playerMirror.position.set(0, -0.02, 2.4);
scene.add(playerMirror);

/* ==========================================================================
   Procedural Endless Mong Kok Street Chunks (Buildings, Signs, Lamps, Cones)
   ========================================================================== */
const CHUNK_LEN = 26;
const NUM_CHUNKS = 8;
const TOTAL_LEN = CHUNK_LEN * NUM_CHUNKS;

const facadeSets = [0, 1, 2, 3, 4].map((s) => createFacadeTextures(s));
const neonTextures = NEON_SIGNS.map((s) => createNeonSignTexture(s));
const volConeMatWarm = createVolumetricMaterial('#ffd89b');
const volConeMatCool = createVolumetricMaterial('#9ee4ff');

const toyBuildingColors = ['#ff5d8f', '#ffd166', '#4cc9f0', '#9b5de5', '#06d6a0', '#ff9f1c'];
const allFacadeMats = [];
const allNeonMats = [];
const allVolCones = [];
const allToyBlocks = [];
const allRealBlocks = [];

const chunks = [];
const mirrorChunks = [];

function createStreetChunk(index) {
  const chunk = new THREE.Group();
  const zBase = -index * CHUNK_LEN;
  chunk.position.z = zBase;

  // --- Tier 1 Toy City Pastel Boxes ---
  const toyHolder = new THREE.Group();
  [-1, 1].forEach((side) => {
    for (let b = 0; b < 2; b++) {
      const h = 10 + ((index * 3 + b * 5 + (side > 0 ? 2 : 0)) % 10);
      const col = toyBuildingColors[(index * 2 + b + (side > 0 ? 3 : 0)) % toyBuildingColors.length];
      const box = new THREE.Mesh(
        new THREE.BoxGeometry(5.5, h, CHUNK_LEN * 0.48),
        new THREE.MeshBasicMaterial({ color: col })
      );
      box.position.set(side * 10.6, h / 2, -b * CHUNK_LEN * 0.5);
      toyHolder.add(box);
    }
  });
  chunk.add(toyHolder);
  allToyBlocks.push(toyHolder);

  // --- Tier 2..6 Authentic Hong Kong Mong Kok Tong-Lau Street ---
  const realHolder = new THREE.Group();

  [-1, 1].forEach((side) => {
    for (let b = 0; b < 2; b++) {
      const fIdx = (index * 2 + b + (side > 0 ? 1 : 0)) % facadeSets.length;
      const bHeight = 12 + ((index * 5 + b * 7 + (side > 0 ? 3 : 0)) % 9);
      const fMat = new THREE.MeshStandardMaterial({
        map: facadeSets[fIdx].map,
        emissiveMap: facadeSets[fIdx].emissiveMap,
        emissive: new THREE.Color('#ffbe6b'),
        emissiveIntensity: 1.0,
        roughness: 0.85
      });
      allFacadeMats.push(fMat);

      const bMesh = new THREE.Mesh(new THREE.BoxGeometry(6.2, bHeight, CHUNK_LEN * 0.48), fMat);
      bMesh.position.set(side * 11.4, bHeight / 2, -b * CHUNK_LEN * 0.5);
      realHolder.add(bMesh);

      // Shopfront Canopy / Awning
      const awning = new THREE.Mesh(
        new THREE.BoxGeometry(1.8, 0.25, CHUNK_LEN * 0.44),
        new THREE.MeshStandardMaterial({ color: (index + b) % 2 === 0 ? '#b91c1c' : '#1d4ed8', roughness: 0.7 })
      );
      awning.position.set(side * 7.6, 3.1, -b * CHUNK_LEN * 0.5);
      awning.rotation.z = side * 0.16;
      realHolder.add(awning);

      // Glowing Cantonese Neon Signboards jutting over the street!
      const signSpecIdx = (index * 4 + b * 2 + (side > 0 ? 1 : 0)) % NEON_SIGNS.length;
      const spec = NEON_SIGNS[signSpecIdx];
      const sTex = neonTextures[signSpecIdx];
      const signW = spec.vert ? 1.85 : 3.6;
      const signH = spec.vert ? 4.4 : 1.55;
      const neonMat = new THREE.MeshStandardMaterial({
        map: sTex,
        emissiveMap: sTex,
        emissive: new THREE.Color(spec.border),
        emissiveIntensity: 1.8,
        roughness: 0.3
      });
      allNeonMats.push(neonMat);

      const signMesh = new THREE.Mesh(new THREE.BoxGeometry(signW, signH, 0.22), neonMat);
      const signY = 5.4 + ((index + b) % 3) * 1.45;
      const signX = side * (6.75 - (b % 2) * 0.75);
      signMesh.position.set(signX, signY, -b * CHUNK_LEN * 0.5 + 1.5);
      realHolder.add(signMesh);

      // Metal Mounting Bracket
      const bracket = new THREE.Mesh(
        new THREE.BoxGeometry(1.8, 0.12, 0.12),
        new THREE.MeshStandardMaterial({ color: '#1f2937', metalness: 0.6 })
      );
      bracket.position.set(side * 8.1, signY, -b * CHUNK_LEN * 0.5 + 1.5);
      realHolder.add(bracket);
    }

    // Parked Scooter Silhouettes + Sidewalk Bollards along kerbs
    for (let k = 0; k < 3; k++) {
      const bollard = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.08, 0.85, 8),
        new THREE.MeshStandardMaterial({ color: '#334155', metalness: 0.5 })
      );
      bollard.position.set(side * 7.3, 0.55, -k * 8.4 - 2);
      realHolder.add(bollard);
    }

    // Streetlamp + Tier 6 Soft Fresnel Volumetric Light Shaft!
    const lampZ = -CHUNK_LEN * 0.35;
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.09, 0.12, 7.6, 8),
      new THREE.MeshStandardMaterial({ color: '#1f2937', metalness: 0.7 })
    );
    pole.position.set(side * 7.4, 3.8, lampZ);
    realHolder.add(pole);

    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 10, 10),
      new THREE.MeshBasicMaterial({ color: '#ffe5a3' })
    );
    bulb.position.set(side * 6.5, 7.3, lampZ);
    realHolder.add(bulb);

    // Smooth Fresnel-feathered volumetric light shaft angling down onto the wet asphalt!
    const cone = new THREE.Mesh(
      new THREE.ConeGeometry(3.8, 10.6, 24, 1, true),
      side < 0 ? volConeMatWarm : volConeMatCool
    );
    cone.position.set(side * 4.5, 3.25, lampZ);
    cone.rotation.z = side * 0.36;
    realHolder.add(cone);
    allVolCones.push(cone);
  });

  // Overhead Traffic Light on alternate chunks
  if (index % 2 === 0) {
    const gantry = new THREE.Mesh(
      new THREE.BoxGeometry(15.2, 0.22, 0.22),
      new THREE.MeshStandardMaterial({ color: '#1e293b', metalness: 0.7 })
    );
    gantry.position.set(0, 6.9, -CHUNK_LEN * 0.75);
    realHolder.add(gantry);

    const signalBox = new THREE.Mesh(
      new THREE.BoxGeometry(1.7, 0.56, 0.32),
      new THREE.MeshStandardMaterial({ color: '#0f172a' })
    );
    signalBox.position.set(2.4, 6.65, -CHUNK_LEN * 0.75);
    realHolder.add(signalBox);

    const greenLamp = new THREE.Mesh(
      new THREE.CircleGeometry(0.18, 12),
      new THREE.MeshBasicMaterial({ color: '#22ff88' })
    );
    greenLamp.position.set(2.85, 6.65, -CHUNK_LEN * 0.75 + 0.18);
    realHolder.add(greenLamp);
  }

  chunk.add(realHolder);
  allRealBlocks.push(realHolder);
  worldGroup.add(chunk);

  // Synchronized Mirror Copy (only real neon signs + lit facades reflect!)
  const mirrorClone = realHolder.clone();
  mirrorClone.position.z = zBase;
  // Remove volumetric cones from mirror clone so reflections stay crisp
  mirrorClone.children.forEach((child) => {
    if (child.geometry && child.geometry.type === 'ConeGeometry') {
      child.visible = false;
    }
  });
  mirrorGroup.add(mirrorClone);

  chunks.push(chunk);
  mirrorChunks.push(mirrorClone);
}

for (let i = 0; i < NUM_CHUNKS; i++) {
  createStreetChunk(i);
}

/* ==========================================================================
   3D Hong Kong Traffic (Red Taxis & Green-Top Minibuses) + Boba Collectibles
   ========================================================================== */
const LANES = [-4.2, -1.6, 1.6, 4.2];
const trafficCars = [];
const collectibles = [];

function createHKVehicle(isMinibus) {
  const g = new THREE.Group();
  const bodyColor = isMinibus ? '#f8fafc' : '#dc2626';
  const roofColor = isMinibus ? '#15803d' : '#e5e7eb';
  const len = isMinibus ? 4.4 : 3.6;
  const h = isMinibus ? 1.8 : 1.05;

  const lower = new THREE.Mesh(
    new THREE.BoxGeometry(1.75, h * 0.6, len),
    new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.35, metalness: 0.2 })
  );
  lower.position.y = 0.55;
  g.add(lower);

  const upper = new THREE.Mesh(
    new THREE.BoxGeometry(1.62, h * 0.5, len * 0.68),
    new THREE.MeshStandardMaterial({ color: roofColor, roughness: 0.3 })
  );
  upper.position.set(0, 0.55 + h * 0.5, 0);
  g.add(upper);

  // Taxi glowing sign on roof
  if (!isMinibus) {
    const sign = new THREE.Mesh(
      new THREE.BoxGeometry(0.55, 0.18, 0.22),
      new THREE.MeshBasicMaterial({ color: '#fef08a' })
    );
    sign.position.set(0, 1.48, 0);
    g.add(sign);
  }

  // Headlights & Taillights
  const hlMat = new THREE.MeshBasicMaterial({ color: '#fff8d6' });
  const tlMat = new THREE.MeshBasicMaterial({ color: '#ff2244' });
  [-0.58, 0.58].forEach((sx) => {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.18, 0.08), hlMat);
    hl.position.set(sx, 0.62, len * 0.5 + 0.02);
    g.add(hl);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.18, 0.08), tlMat);
    tl.position.set(sx, 0.62, -len * 0.5 - 0.02);
    g.add(tl);
  });

  return g;
}

for (let i = 0; i < 6; i++) {
  const isMinibus = i % 3 === 0;
  const laneIdx = i % 4;
  const oncoming = laneIdx < 2;
  const mesh = createHKVehicle(isMinibus);
  const z = -22 - i * 28;
  mesh.position.set(LANES[laneIdx], 0, z);
  if (!oncoming) mesh.rotation.y = Math.PI;
  scene.add(mesh);

  const mirror = mesh.clone();
  mirror.scale.set(1, -1, 1);
  mirror.position.set(LANES[laneIdx], -0.02, z);
  mirrorGroup.add(mirror);

  trafficCars.push({
    mesh,
    mirror,
    laneIdx,
    oncoming,
    speed: oncoming ? 16 + Math.random() * 8 : 8 + Math.random() * 6
  });
}

// Floating glowing Boba Tea Collectibles
for (let i = 0; i < 5; i++) {
  const g = new THREE.Group();
  const cup = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.21, 0.64, 14),
    new THREE.MeshBasicMaterial({ color: '#fde047' })
  );
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.46, 0.04, 8, 20),
    new THREE.MeshBasicMaterial({ color: '#38bdf8' })
  );
  ring.rotation.x = Math.PI / 2;
  g.add(cup, ring);
  const lane = LANES[(i + 2) % 4];
  g.position.set(lane, 1.15, -18 - i * 24);
  scene.add(g);
  collectibles.push(g);
}

/* ==========================================================================
   3D Falling Raindrop Streaks (Tier 5 & 6)
   ========================================================================== */
const RAIN_COUNT = 520;
const rainPositions = new Float32Array(RAIN_COUNT * 6);
for (let i = 0; i < RAIN_COUNT; i++) {
  const rx = (Math.random() - 0.5) * 26;
  const ry = Math.random() * 14;
  const rz = -Math.random() * 56 + 6;
  const i6 = i * 6;
  rainPositions[i6] = rx;
  rainPositions[i6 + 1] = ry;
  rainPositions[i6 + 2] = rz;
  rainPositions[i6 + 3] = rx - 0.06;
  rainPositions[i6 + 4] = ry - 0.62;
  rainPositions[i6 + 5] = rz + 0.14;
}
const rainGeo = new THREE.BufferGeometry();
rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPositions, 3));
const rainMat = new THREE.LineBasicMaterial({
  color: '#c7e8ff',
  transparent: true,
  opacity: 0.34
});
const rainLines = new THREE.LineSegments(rainGeo, rainMat);
scene.add(rainLines);

/* ==========================================================================
   6-Tier Graphics Switcher Engine (Real-Time Toggle 1/6 -> 6/6!)
   ========================================================================== */
let currentTier = 6;

function applyGraphicsTier(tier) {
  currentTier = Math.max(1, Math.min(6, tier));
  const info = TIER_INFO[currentTier];
  tierNumEl.textContent = info.num;
  tierNameEl.textContent = info.name;
  tierCaptionEl.textContent = info.caption;
  tierSegs.forEach((seg) => {
    const t = Number(seg.dataset.tier);
    seg.classList.toggle('is-on', t <= currentTier);
  });

  // 1. Toy City vs Detailed Hong Kong Street
  const isToy = currentTier === 1;
  allToyBlocks.forEach((g) => { g.visible = isToy; });
  allRealBlocks.forEach((g) => { g.visible = !isToy; });
  toyRider.visible = isToy;
  detailedRider.root.visible = !isToy;

  // 2. Road Material & PBR Texture
  if (currentTier <= 2) {
    roadMat.map = roadTex.flatMap;
    roadMat.roughnessMap = null;
    roadMat.roughness = 0.92;
    roadMat.metalness = 0.0;
    roadMat.opacity = 1.0;
  } else if (currentTier === 3) {
    roadMat.map = roadTex.map;
    roadMat.roughnessMap = roadTex.roughMap;
    roadMat.roughness = 0.85;
    roadMat.metalness = 0.04;
    roadMat.opacity = 1.0;
  } else {
    // Tier 4, 5, 6: Wet Reflective Asphalt!
    roadMat.map = roadTex.map;
    roadMat.roughnessMap = roadTex.roughMap;
    roadMat.roughness = 0.16;
    roadMat.metalness = 0.24;
    roadMat.opacity = currentTier >= 5 ? 0.72 : 0.76;
  }
  roadMat.needsUpdate = true;

  // 3. Real-time Mirror Reflections beneath Wet Road (Tier 4+)
  const showReflections = currentTier >= 4;
  mirrorGroup.visible = showReflections;
  playerMirror.visible = showReflections;
  underWaterMesh.visible = showReflections;

  // 4. Sky, Lighting & Atmospheric Fog
  if (currentTier <= 2) {
    scene.background = new THREE.Color('#56ccf2');
    scene.fog = null;
    hemiLight.color.set('#e0f4ff');
    hemiLight.groundColor.set('#6b7280');
    hemiLight.intensity = 1.45;
    dirLight.color.set('#ffffff');
    dirLight.intensity = 1.1;
  } else if (currentTier === 3 || currentTier === 4) {
    scene.background = new THREE.Color('#8c96a8');
    scene.fog = new THREE.FogExp2('#8c96a8', 0.0155);
    hemiLight.color.set('#d2dbe8');
    hemiLight.groundColor.set('#475569');
    hemiLight.intensity = 1.2;
    dirLight.color.set('#f1f5f9');
    dirLight.intensity = 0.85;
  } else if (currentTier === 5) {
    scene.background = new THREE.Color('#0c1022');
    scene.fog = new THREE.FogExp2('#0c1022', 0.0165);
    hemiLight.color.set('#5a74b8');
    hemiLight.groundColor.set('#1a1f36');
    hemiLight.intensity = 0.88;
    dirLight.color.set('#93c5fd');
    dirLight.intensity = 0.52;
  } else {
    // Tier 6: Cinematic Warm/Neon Rainy HK Night!
    scene.background = new THREE.Color('#0b0e1e');
    scene.fog = new THREE.FogExp2('#15172e', 0.0175);
    hemiLight.color.set('#7a92d4');
    hemiLight.groundColor.set('#2a1d24');
    hemiLight.intensity = 0.96;
    dirLight.color.set('#ffd59e');
    dirLight.intensity = 0.62;
  }

  // 5. Building Window Glow & Neon Sign Emissive Boost
  const neonEmissive = currentTier <= 2 ? 0.12 : currentTier <= 4 ? 0.45 : currentTier === 5 ? 1.85 : 2.15;
  allNeonMats.forEach((m) => { m.emissiveIntensity = neonEmissive; });
  const winEmissive = currentTier <= 4 ? 0.08 : 1.05;
  allFacadeMats.forEach((m) => { m.emissiveIntensity = winEmissive; });

  // 6. Rain, Bloom, Headlights, Volumetric Light Shafts & Cinematic Grade
  rainLines.visible = currentTier >= 5;
  scooterHeadLight.intensity = currentTier >= 5 ? (currentTier === 6 ? 18 : 10) : 0;
  tailGlowLight.intensity = currentTier >= 5 ? 1.6 : 0;
  allVolCones.forEach((cone) => { cone.visible = currentTier === 6; });
  bloomPass.strength = currentTier === 5 ? 0.62 : currentTier === 6 ? 0.82 : 0;
  renderer.toneMapping = currentTier === 6 ? THREE.ACESFilmicToneMapping : THREE.NoToneMapping;
  renderer.toneMappingExposure = currentTier === 6 ? 1.18 : 1.0;
  filmVignette.classList.toggle('is-active', currentTier === 6);
}

tierPrevBtn.addEventListener('click', () => {
  playBeep(520, 440, 0.08);
  applyGraphicsTier(currentTier > 1 ? currentTier - 1 : 6);
});
tierNextBtn.addEventListener('click', () => {
  playBeep(520, 680, 0.08);
  applyGraphicsTier(currentTier < 6 ? currentTier + 1 : 1);
});
tierSegs.forEach((seg) => {
  seg.addEventListener('click', () => {
    playBeep(580, 740, 0.08);
    applyGraphicsTier(Number(seg.dataset.tier));
  });
});

/* ==========================================================================
   Controls (Touch Drag, Tap Left/Right, Keyboard & Boost)
   ========================================================================== */
let targetX = 0;
let playerX = 0;
let boosting = false;
let speed = 44; // km/h
let score = 0;
let bobaCount = 0;
let boostBonusTimer = 0;
let shakeTimer = 0;
let toastTimer = null;

function showToast(msg) {
  floatToastEl.textContent = msg;
  floatToastEl.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { floatToastEl.hidden = true; }, 1350);
}

let dragging = false;
let dragStartX = 0;
let dragOriginPlayerX = 0;
const keys = { left: false, right: false, boost: false };

canvas.addEventListener('pointerdown', (e) => {
  dragging = true;
  dragStartX = e.clientX;
  dragOriginPlayerX = targetX;
  rideHintEl.style.opacity = '0.35';
});
window.addEventListener('pointermove', (e) => {
  if (!dragging) return;
  const dx = (e.clientX - dragStartX) / Math.max(220, window.innerWidth * 0.45);
  targetX = Math.max(-5.1, Math.min(5.1, dragOriginPlayerX + dx * 6.2));
});
window.addEventListener('pointerup', () => { dragging = false; });
window.addEventListener('pointercancel', () => { dragging = false; });

function setBoost(on) {
  boosting = on;
  boostBtn.classList.toggle('is-pressed', on);
  if (on) playBeep(240, 480, 0.14, 'sawtooth', 0.05);
}
boostBtn.addEventListener('pointerdown', (e) => { e.stopPropagation(); setBoost(true); });
window.addEventListener('pointerup', () => { if (boosting) setBoost(false); });
window.addEventListener('pointercancel', () => { if (boosting) setBoost(false); });

window.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keys.left = true;
  if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keys.right = true;
  if (e.key === ' ' || e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') { keys.boost = true; setBoost(true); }
  if (e.key >= '1' && e.key <= '6') applyGraphicsTier(Number(e.key));
});
window.addEventListener('keyup', (e) => {
  if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keys.left = false;
  if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keys.right = false;
  if (e.key === ' ' || e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') { keys.boost = false; setBoost(false); }
});

window.addEventListener('resize', () => {
  const w = window.innerWidth;
  const h = window.innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
  composer.setSize(w, h);
  bloomPass.setSize(w, h);
});

/* ==========================================================================
   Main 60 FPS Animation Loop
   ========================================================================== */
applyGraphicsTier(6);

let prevTime = performance.now();
let elapsed = 0;

function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, (now - prevTime) / 1000);
  prevTime = now;
  elapsed += dt;

  // Keyboard steering
  if (keys.left) targetX = Math.max(-5.1, targetX - 7.5 * dt);
  if (keys.right) targetX = Math.min(5.1, targetX + 7.5 * dt);

  const prevX = playerX;
  playerX += (targetX - playerX) * Math.min(1, dt * 10);
  const lateralVel = (playerX - prevX) / Math.max(0.001, dt);

  // Speed & Boost
  if (boostBonusTimer > 0) boostBonusTimer -= dt;
  const targetSpeed = (boosting || boostBonusTimer > 0) ? 88 : 46;
  speed += (targetSpeed - speed) * Math.min(1, dt * 4.5);
  const worldSpeed = speed * 0.42; // world units / sec

  // Dynamic Camera FOV surge when boosting
  const targetFov = (boosting || boostBonusTimer > 0) ? 72 : 62;
  if (Math.abs(camera.fov - targetFov) > 0.05) {
    camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 6);
    camera.updateProjectionMatrix();
  }

  // Update player scooter lean, bob, wheel spin & swinging HK milk tea!
  playerGroup.position.x = playerX;
  playerGroup.position.y = Math.sin(elapsed * 14) * 0.025;
  playerGroup.rotation.z = -lateralVel * 0.042;
  playerGroup.rotation.y = -lateralVel * 0.015;
  detailedRider.wheel.rotation.x -= worldSpeed * dt * 2.2;
  detailedRider.bobaPivot.rotation.z = Math.sin(elapsed * 6.5) * 0.14 + lateralVel * 0.06;

  playerMirror.position.x = playerX;
  playerMirror.rotation.z = playerGroup.rotation.z;

  scooterHeadLight.position.x = playerX;
  scooterHeadLight.target.position.x = playerX;
  tailGlowLight.position.x = playerX;

  // Scroll Road Texture
  roadTex.map.offset.y += (worldSpeed * dt) / 30;
  roadTex.roughMap.offset.y = roadTex.map.offset.y;
  roadTex.flatMap.offset.y = roadTex.map.offset.y;

  // Recycle Mong Kok Street Chunks seamlessly
  for (let i = 0; i < NUM_CHUNKS; i++) {
    chunks[i].position.z += worldSpeed * dt;
    if (chunks[i].position.z > CHUNK_LEN * 1.1) {
      chunks[i].position.z -= TOTAL_LEN;
    }
    mirrorChunks[i].position.z = chunks[i].position.z;
  }

  // Move 3D HK Taxis & Minibuses + Collision check
  for (let i = 0; i < trafficCars.length; i++) {
    const car = trafficCars[i];
    const relSpeed = car.oncoming ? worldSpeed + car.speed : worldSpeed - car.speed;
    car.mesh.position.z += relSpeed * dt;
    if (car.mesh.position.z > 14) {
      car.mesh.position.z = -145 - Math.random() * 45;
      const newLane = Math.floor(Math.random() * 4);
      car.laneIdx = newLane;
      car.oncoming = newLane < 2;
      car.mesh.position.x = LANES[newLane];
      car.mesh.rotation.y = car.oncoming ? 0 : Math.PI;
    }
    car.mirror.position.x = car.mesh.position.x;
    car.mirror.position.z = car.mesh.position.z;
    car.mirror.rotation.y = car.mesh.rotation.y;

    // Gentle bump check
    if (
      Math.abs(car.mesh.position.z - playerGroup.position.z) < 2.25 &&
      Math.abs(car.mesh.position.x - playerX) < 1.25 &&
      shakeTimer <= 0
    ) {
      shakeTimer = 0.45;
      speed = 24;
      playBeep(310, 260, 0.16, 'sawtooth', 0.08);
      showToast('🚕 咇咇！差啲撞到紅的！');
    }
  }

  // Move Floating Boba Collectibles
  for (let i = 0; i < collectibles.length; i++) {
    const item = collectibles[i];
    item.position.z += worldSpeed * dt;
    item.rotation.y += dt * 2.6;
    item.position.y = 1.15 + Math.sin(elapsed * 4 + i) * 0.16;

    if (
      Math.abs(item.position.z - playerGroup.position.z) < 1.6 &&
      Math.abs(item.position.x - playerX) < 1.2
    ) {
      bobaCount += 1;
      score += 100;
      boostBonusTimer = 2.0;
      playBeep(784, 1175, 0.12, 'triangle', 0.07);
      showToast('🧋 執到港式奶茶！+100 加速！');
      item.position.z = -110 - Math.random() * 45;
      item.position.x = LANES[Math.floor(Math.random() * 4)];
    } else if (item.position.z > 10) {
      item.position.z = -110 - Math.random() * 45;
      item.position.x = LANES[Math.floor(Math.random() * 4)];
    }
  }

  // Animate 3D Falling Rain
  if (rainLines.visible) {
    const pos = rainGeo.attributes.position.array;
    for (let i = 0; i < RAIN_COUNT; i++) {
      const i6 = i * 6;
      pos[i6 + 1] -= 22 * dt;
      pos[i6 + 4] -= 22 * dt;
      pos[i6 + 2] += worldSpeed * 0.55 * dt;
      pos[i6 + 5] += worldSpeed * 0.55 * dt;
      if (pos[i6 + 1] < 0 || pos[i6 + 2] > 9) {
        const rx = (Math.random() - 0.5) * 26;
        const ry = 10 + Math.random() * 5;
        const rz = -Math.random() * 54 + 4;
        pos[i6] = rx;
        pos[i6 + 1] = ry;
        pos[i6 + 2] = rz;
        pos[i6 + 3] = rx - 0.06;
        pos[i6 + 4] = ry - 0.62;
        pos[i6 + 5] = rz + 0.14;
      }
    }
    rainGeo.attributes.position.needsUpdate = true;
  }

  // Camera follow + subtle bump shake
  let shakeX = 0;
  let shakeY = 0;
  if (shakeTimer > 0) {
    shakeTimer -= dt;
    shakeX = (Math.random() - 0.5) * 0.35;
    shakeY = (Math.random() - 0.5) * 0.25;
  }
  camera.position.x += (playerX * 0.42 + shakeX - camera.position.x) * Math.min(1, dt * 6);
  camera.position.y = 3.15 + shakeY;
  camera.lookAt(playerX * 0.28, 1.72, -18);

  // Score & HUD Readouts
  score += worldSpeed * dt * 0.5;
  speedValEl.textContent = String(Math.round(speed));
  scoreValEl.textContent = String(Math.floor(score));
  bobaValEl.textContent = String(bobaCount);

  // Render (UnrealBloom Composer on Tier 5 & 6, direct WebGL fast path on Tier 1..4)
  if (currentTier >= 5) {
    composer.render();
  } else {
    renderer.render(scene, camera);
  }
}

requestAnimationFrame(animate);
