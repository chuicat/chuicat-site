import { GUEST_CONFIGS } from '../core/config.js';
export class GuestWheelModal {
    engine;
    sfx;
    backdrop;
    stageKicker;
    wheelDisc;
    wheelResult;
    resIco;
    resName;
    resDesc;
    spinBtn;
    confirmBtn;
    skipBtn;
    isOpen = false;
    isSpinning = false;
    rolledGuest = null;
    currentDeg = 0;
    spinTimer = null;
    tickInterval = null;
    autoStartTimer = null;
    constructor(engine, sfx){
        this.engine = engine;
        this.sfx = sfx;
        this.backdrop = this.mustEl('guestModal');
        this.stageKicker = this.mustEl('wheelStageKicker');
        this.wheelDisc = this.mustEl('wheelDisc');
        this.wheelResult = this.mustEl('wheelResult');
        this.resIco = this.mustEl('wheelResIco');
        this.resName = this.mustEl('wheelResName');
        this.resDesc = this.mustEl('wheelResDesc');
        this.spinBtn = this.mustEl('spinWheelBtn');
        this.confirmBtn = this.mustEl('confirmGuestBtn');
        this.skipBtn = this.mustEl('skipWheelBtn');
        this.bindEvents();
    }
    sync(snapshot, upgradeModalOpen) {
        const shouldShow = snapshot.phase === 'GUEST_WHEEL' && !upgradeModalOpen;
        if (shouldShow && !this.isOpen) {
            this.openForStage(snapshot.stage, snapshot.isBossStage);
        } else if (!shouldShow && this.isOpen) {
            this.close();
        }
    }
    openForStage(stage, isBossStage) {
        this.isOpen = true;
        this.isSpinning = false;
        this.rolledGuest = null;
        this.clearTimers();
        this.stageKicker.textContent = isBossStage ? `⚠️ 第 ${stage} 關（機械貓王 BOSS 關）` : `第 ${stage} 關遠征準備`;
        this.wheelResult.hidden = true;
        this.spinBtn.hidden = false;
        this.spinBtn.disabled = false;
        this.spinBtn.textContent = '🎰 轉動 BOSS 助陣輪盤（免費）';
        this.confirmBtn.hidden = true;
        this.skipBtn.hidden = false;
        this.backdrop.hidden = false;
    }
    close() {
        this.isOpen = false;
        this.isSpinning = false;
        this.clearTimers();
        this.backdrop.hidden = true;
    }
    bindEvents() {
        this.spinBtn.addEventListener('click', ()=>{
            if (this.isSpinning) return;
            this.sfx.unlock();
            this.sfx.playClick();
            this.startSpin();
        });
        this.confirmBtn.addEventListener('click', ()=>{
            this.sfx.unlock();
            this.sfx.playClick();
            const guest = this.rolledGuest;
            this.close();
            this.engine.startStageWithGuest(guest);
        });
        this.skipBtn.addEventListener('click', ()=>{
            this.sfx.unlock();
            this.sfx.playClick();
            this.close();
            this.engine.skipGuestWheel();
        });
    }
    startSpin() {
        this.isSpinning = true;
        this.spinBtn.disabled = true;
        this.spinBtn.textContent = '🎰 輪盤轉動中…';
        this.wheelResult.hidden = true;
        const guestId = this.engine.rollRandomGuest();
        this.rolledGuest = guestId;
        const cfg = GUEST_CONFIGS[guestId];
        const baseMod = (this.currentDeg % 360 + 360) % 360;
        const jitter = (Math.random() - 0.5) * 32;
        const targetMod = (cfg.wheelTargetDeg + jitter + 360) % 360;
        const delta = (targetMod - baseMod + 360) % 360;
        this.currentDeg += 360 * 4 + delta;
        this.wheelDisc.style.transform = `rotate(${this.currentDeg.toFixed(1)}deg)`;
        let ticks = 0;
        this.tickInterval = window.setInterval(()=>{
            ticks += 1;
            if (ticks <= 14) this.sfx.playWheelTick();
        }, 135);
        this.spinTimer = window.setTimeout(()=>{
            this.clearTimers();
            this.isSpinning = false;
            this.sfx.playWheelWin();
            this.resIco.textContent = cfg.icon;
            this.resName.textContent = `${cfg.name}加入今關助陣！`;
            this.resDesc.textContent = cfg.desc;
            this.wheelResult.hidden = false;
            this.spinBtn.hidden = true;
            this.confirmBtn.hidden = false;
            this.confirmBtn.textContent = `⚔️ 即刻帶 ${cfg.icon}${cfg.name} 開戰！`;
            this.autoStartTimer = window.setTimeout(()=>{
                if (!this.isOpen) return;
                const guest = this.rolledGuest;
                this.close();
                this.engine.startStageWithGuest(guest);
            }, 1050);
        }, 2250);
    }
    clearTimers() {
        if (this.spinTimer !== null) {
            window.clearTimeout(this.spinTimer);
            this.spinTimer = null;
        }
        if (this.tickInterval !== null) {
            window.clearInterval(this.tickInterval);
            this.tickInterval = null;
        }
        if (this.autoStartTimer !== null) {
            window.clearTimeout(this.autoStartTimer);
            this.autoStartTimer = null;
        }
    }
    mustEl(id) {
        const el = document.getElementById(id);
        if (!el) throw new Error(`Missing wheel element #${id}`);
        return el;
    }
}
