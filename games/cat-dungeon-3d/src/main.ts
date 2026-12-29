import { SoundEffects } from './audio/sfx.js';
import { DungeonEngine } from './core/engine.js';
import { Canvas2DRenderer } from './render/canvas2dRenderer.js';
import type { IRenderer } from './render/renderer.js';
import { ThreeJs3DRenderer } from './render/threeRenderer.js';
import { GuestWheelModal } from './ui/guestWheelModal.js';
import { HudController } from './ui/hud.js';
import { UpgradeModal } from './ui/upgradeModal.js';

function createBestRenderer(mountEl: HTMLElement): IRenderer {
  try {
    const threeRenderer = new ThreeJs3DRenderer();
    threeRenderer.mount(mountEl);
    return threeRenderer;
  } catch (err) {
    console.warn('WebGL 3D renderer unavailable, falling back to Canvas2D:', err);
    const fallback = new Canvas2DRenderer();
    fallback.mount(mountEl);
    return fallback;
  }
}

function boot(): void {
  const mountEl = document.getElementById('rendererMount');
  if (!mountEl) {
    throw new Error('Missing #rendererMount container');
  }

  const engine = new DungeonEngine();
  const sfx = new SoundEffects(engine.isSoundMuted());

  // Phase 2: Real Three.js 3D renderer (core engine completely untouched!)
  const renderer: IRenderer = createBestRenderer(mountEl);

  const upgradeModal = new UpgradeModal(engine, sfx);
  const guestWheel = new GuestWheelModal(engine, sfx);
  const hud = new HudController(engine, sfx, {
    onOpenUpgrade: () => upgradeModal.open(),
  });

  // Unlock Web Audio on first user gesture
  const unlockOnce = (): void => {
    sfx.unlock();
    window.removeEventListener('pointerdown', unlockOnce);
  };
  window.addEventListener('pointerdown', unlockOnce, { passive: true });

  const handleResize = (): void => {
    renderer.resize();
  };
  window.addEventListener('resize', handleResize);
  if (typeof ResizeObserver !== 'undefined') {
    const ro = new ResizeObserver(() => renderer.resize());
    ro.observe(mountEl);
  }

  // Expose lightweight debug hook for automated & manual testing
  (window as unknown as Record<string, unknown>).__CatDungeonDebug = {
    getSnapshot: () => engine.getSnapshot(),
    setStage: (stage: number) => engine.debugSetStage(stage),
    grantResources: (gold: number, cans: number) => engine.debugGrantResources(gold, cans),
    knockOutHero: (heroId: 'tank' | 'samurai' | 'healer' | 'archer' | 'cannon') =>
      engine.debugKnockOutHero(heroId),
    resetSave: () => engine.debugResetSave(),
  };

  let lastTime = performance.now();
  const frame = (now: number): void => {
    const dt = Math.min(0.1, Math.max(0, (now - lastTime) / 1000));
    lastTime = now;

    engine.tick(dt);
    const events = engine.consumeEvents();
    const snapshot = engine.getSnapshot();

    sfx.playFromEvents(events);
    renderer.render(snapshot, events, dt);
    hud.sync(snapshot);
    guestWheel.sync(snapshot, upgradeModal.isOpen());

    window.requestAnimationFrame(frame);
  };

  // Initial UI sync before first animation frame
  const initialSnap = engine.getSnapshot();
  hud.sync(initialSnap);
  guestWheel.sync(initialSnap, false);
  renderer.render(initialSnap, [], 0);
  window.requestAnimationFrame(frame);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot);
} else {
  boot();
}
