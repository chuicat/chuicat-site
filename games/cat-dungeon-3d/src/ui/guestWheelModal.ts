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
      this.openForBossGift(snapshot);
    } else if (!shouldShow && this.isOpen) {
      this.close();
    }
  }

  private openForBossGift(snapshot: BattleSnapshot): void {
    this.isOpen = true;
    this.isSpinning = false;
    this.rolledGuest = null;
    this.clearTimers();

    const clearedBossStage = Math.max(1, snapshot.stage - 1);
    const reward = snapshot.lastReward;
    this.stageKicker.textContent = reward
      ? `👑 擊破第 ${clearedBossStage} 關 BOSS · 🪙+${reward.gold} 🥫+${reward.cans}`
      : `🎁 第 ${clearedBossStage} 關 BOSS 通關禮物`;

    this.wheelResult.hidden = true;
    this.spinBtn.hidden = false;
    this.spinBtn.disabled = false;
    this.spinBtn.textContent = '🎁 開啟 BOSS 禮物輪盤';
    this.confirmBtn.hidden = true;
    this.skipBtn.hidden = false;
    this.skipBtn.textContent = '⚡ 跳過，直接繼續';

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
    this.spinBtn.textContent = '🎁 禮物輪盤轉動中…';
    this.skipBtn.hidden = true;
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
      this.resName.textContent = `獲得 ${cfg.name}！即刻帶隊出征！`;
      this.resDesc.textContent = cfg.desc;
      this.wheelResult.hidden = false;

      this.spinBtn.hidden = true;
      this.confirmBtn.hidden = true;

      // Directly equip & launch into the next stage without asking confirmation
      this.autoStartTimer = window.setTimeout(() => {
        if (!this.isOpen) return;
        const guest = this.rolledGuest;
        this.close();
        this.engine.startStageWithGuest(guest);
      }, 950);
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
