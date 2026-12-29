import { SoundEffects } from './audio/sfx.js';
import { DungeonEngine } from './core/engine.js';
import { Canvas2DRenderer } from './render/canvas2dRenderer.js';
import { ThreeJs3DRenderer } from './render/threeRenderer.js';
import { GuestWheelModal } from './ui/guestWheelModal.js';
import { HudController } from './ui/hud.js';
import { UpgradeModal } from './ui/upgradeModal.js';
function createBestRenderer(mountEl) {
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
function boot() {
    const mountEl = document.getElementById('rendererMount');
    if (!mountEl) {
        throw new Error('Missing #rendererMount container');
    }
    const engine = new DungeonEngine();
    const sfx = new SoundEffects(engine.isSoundMuted());
    const renderer = createBestRenderer(mountEl);
    const upgradeModal = new UpgradeModal(engine, sfx);
    const guestWheel = new GuestWheelModal(engine, sfx);
    const hud = new HudController(engine, sfx, {
        onOpenUpgrade: ()=>upgradeModal.open()
    });
    const unlockOnce = ()=>{
        sfx.unlock();
        window.removeEventListener('pointerdown', unlockOnce);
    };
    window.addEventListener('pointerdown', unlockOnce, {
        passive: true
    });
    const handleResize = ()=>{
        renderer.resize();
    };
    window.addEventListener('resize', handleResize);
    if (typeof ResizeObserver !== 'undefined') {
        const ro = new ResizeObserver(()=>renderer.resize());
        ro.observe(mountEl);
    }
    window.__CatDungeonDebug = {
        getSnapshot: ()=>engine.getSnapshot(),
        setStage: (stage)=>engine.debugSetStage(stage),
        grantResources: (gold, cans)=>engine.debugGrantResources(gold, cans),
        knockOutHero: (heroId)=>engine.debugKnockOutHero(heroId),
        resetSave: ()=>engine.debugResetSave()
    };
    let lastTime = performance.now();
    const frame = (now)=>{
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
