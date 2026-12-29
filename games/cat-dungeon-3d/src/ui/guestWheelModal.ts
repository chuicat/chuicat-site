import { GUEST_CONFIGS } from '../core/config.js';
import type { DungeonEngine } from '../core/engine.js';
import type { BattleSnapshot, GuestId } from '../core/types.js';
import type { SoundEffects } from '../audio/sfx.js';

export class GuestWheelModal {
  private engine: DungeonEngine;
  private sfx: SoundEffects;

  private backdrop: HTMLElement;
  private stageKicker: HTMLElement;
  private wheelDisc: HTMLElement;
  private wheelResult: HTMLElement;
  private resIco: HTMLElement;
  private resName: HTMLElement;
  private resDesc: HTMLElement;
  private spinBtn: HTMLButtonElement;
  private confirmBtn: HTMLButtonElement;
  private skipBtn: HTMLButtonElement;

  private isOpen: boolean = false;
  private isSpinning: boolean = false;
  private rolledGuest: GuestId | null = null;
  private currentDeg: number = 0;
  private spinTimer: number | null = null;
  private tickInterval: number | null = null;
  private autoStartTimer: number | null = null;

  constructor(engine: DungeonEngine, sfx: SoundEffects) {
    this.engine = engine;
    this.sfx = sfx;

    this.backdrop = this.mustEl('guestModal');
    this.stageKicker = this.mustEl('wheelStageKicker');
    this.wheelDisc = this.mustEl('wheelDisc');
    this.wheelResult = this.mustEl('wheelResult');
    this.resIco = this.mustEl('wheelResIco');
    this.resName = this.mustEl('wheelResName');
    this.resDesc = this.mustEl('wheelResDesc');
    this.spinBtn = this.mustEl('spinWheelBtn') as HTMLButtonElement;
    this.confirmBtn = this.mustEl('confirmGuestBtn') as HTMLButtonElement;
    this.skipBtn = this.mustEl('skipWheelBtn') as HTMLButtonElement;

    this.bindEvents();
  }

  public sync(snapshot: BattleSnapshot, upgradeModalOpen: boolean): void {
    const shouldShow = snapshot.phase === 'GUEST_WHEEL' && !upgradeModalOpen;
    if (shouldShow && !this.isOpen) {
      this.openForStage(snapshot.stage, snapshot.isBossStage);
    } else if (!shouldShow && this.isOpen) {
      this.close();
    }
  }

  private openForStage(stage: number, isBossStage: boolean): void {
    this.isOpen = true;
    this.isSpinning = false;
    this.rolledGuest = null;
    this.clearTimers();

    this.stageKicker.textContent = isBossStage
      ? `⚠️ 第 ${stage} 關（機械貓王 BOSS 關）`
      : `第 ${stage} 關遠征準備`;

    this.wheelResult.hidden = true;
    this.spinBtn.hidden = false;
    this.spinBtn.disabled = false;
    this.spinBtn.textContent = '🎰 轉動 BOSS 助陣輪盤（免費）';
    this.confirmBtn.hidden = true;
    this.skipBtn.hidden = false;

    this.backdrop.hidden = false;
  }

  private close(): void {
    this.isOpen = false;
    this.isSpinning = false;
    this.clearTimers();
    this.backdrop.hidden = true;
  }

  private bindEvents(): void {
    this.spinBtn.addEventListener('click', () => {
      if (this.isSpinning) return;
      this.sfx.unlock();
      this.sfx.playClick();
      this.startSpin();
    });

    this.confirmBtn.addEventListener('click', () => {
      this.sfx.unlock();
      this.sfx.playClick();
      const guest = this.rolledGuest;
      this.close();
      this.engine.startStageWithGuest(guest);
    });

    this.skipBtn.addEventListener('click', () => {
      this.sfx.unlock();
      this.sfx.playClick();
      this.close();
      this.engine.skipGuestWheel();
    });
  }

  private startSpin(): void {
    this.isSpinning = true;
    this.spinBtn.disabled = true;
    this.spinBtn.textContent = '🎰 輪盤轉動中…';
    this.wheelResult.hidden = true;

    const guestId = this.engine.rollRandomGuest();
    this.rolledGuest = guestId;
    const cfg = GUEST_CONFIGS[guestId];

    // Rotate 4 full turns + exact slice target angle so top pointer lands inside the slice
    const baseMod = ((this.currentDeg % 360) + 360) % 360;
    const jitter = (Math.random() - 0.5) * 32;
    const targetMod = (cfg.wheelTargetDeg + jitter + 360) % 360;
    const delta = (targetMod - baseMod + 360) % 360;
    this.currentDeg += 360 * 4 + delta;
    this.wheelDisc.style.transform = `rotate(${this.currentDeg.toFixed(1)}deg)`;

    let ticks = 0;
    this.tickInterval = window.setInterval(() => {
      ticks += 1;
      if (ticks <= 14) this.sfx.playWheelTick();
    }, 135);

    this.spinTimer = window.setTimeout(() => {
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

      // Automatically enter Boss battle right after brief reveal (no extra click required)
      this.autoStartTimer = window.setTimeout(() => {
        if (!this.isOpen) return;
        const guest = this.rolledGuest;
        this.close();
        this.engine.startStageWithGuest(guest);
      }, 1050);
    }, 2250);
  }

  private clearTimers(): void {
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

  private mustEl(id: string): HTMLElement {
    const el = document.getElementById(id);
    if (!el) throw new Error(`Missing wheel element #${id}`);
    return el;
  }
}
