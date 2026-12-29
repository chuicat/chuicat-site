import { GUEST_CONFIGS, HERO_ORDER } from '../core/config.js';
import type { DungeonEngine } from '../core/engine.js';
import type { BattleSnapshot, HeroId } from '../core/types.js';
import type { SoundEffects } from '../audio/sfx.js';

export interface HudCallbacks {
  onOpenUpgrade: () => void;
}

export class HudController {
  private engine: DungeonEngine;
  private sfx: SoundEffects;
  private callbacks: HudCallbacks;

  private stageText: HTMLElement;
  private waveText: HTMLElement;
  private goldVal: HTMLElement;
  private cansVal: HTMLElement;
  private guestChip: HTMLElement;
  private guestChipName: HTMLElement;
  private pauseBtn: HTMLButtonElement;
  private speedBtn: HTMLButtonElement;
  private retryBtn: HTMLButtonElement;
  private soundBtn: HTMLButtonElement;
  private bossAlert: HTMLElement;
  private stateBanner: HTMLElement;
  private bannerTitle: HTMLElement;
  private bannerDesc: HTMLElement;
  private bannerRewards: HTMLElement;
  private bannerPrimaryBtn: HTMLButtonElement;
  private bannerSecondaryBtn: HTMLButtonElement;
  private partyGrid: HTMLElement;
  private openUpgradeBtn: HTMLButtonElement;

  private heroCards: Map<
    HeroId,
    {
      root: HTMLElement;
      lv: HTMLElement;
      hpFill: HTMLElement;
      mpFill: HTMLElement;
    }
  > = new Map();

  private lastBannerMode: string = '';

  constructor(engine: DungeonEngine, sfx: SoundEffects, callbacks: HudCallbacks) {
    this.engine = engine;
    this.sfx = sfx;
    this.callbacks = callbacks;

    this.stageText = this.mustEl('stageText');
    this.waveText = this.mustEl('waveText');
    this.goldVal = this.mustEl('goldVal');
    this.cansVal = this.mustEl('cansVal');
    this.guestChip = this.mustEl('guestChip');
    this.guestChipName = this.mustEl('guestChipName');
    this.pauseBtn = this.mustEl('pauseBtn') as HTMLButtonElement;
    this.speedBtn = this.mustEl('speedBtn') as HTMLButtonElement;
    this.retryBtn = this.mustEl('retryBtn') as HTMLButtonElement;
    this.soundBtn = this.mustEl('soundBtn') as HTMLButtonElement;
    this.bossAlert = this.mustEl('bossAlert');
    this.stateBanner = this.mustEl('stateBanner');
    this.bannerTitle = this.mustEl('bannerTitle');
    this.bannerDesc = this.mustEl('bannerDesc');
    this.bannerRewards = this.mustEl('bannerRewards');
    this.bannerPrimaryBtn = this.mustEl('bannerPrimaryBtn') as HTMLButtonElement;
    this.bannerSecondaryBtn = this.mustEl('bannerSecondaryBtn') as HTMLButtonElement;
    this.partyGrid = this.mustEl('partyGrid');
    this.openUpgradeBtn = this.mustEl('openUpgradeBtn') as HTMLButtonElement;

    this.buildPartyGrid();
    this.bindEvents();
  }

  public sync(snapshot: BattleSnapshot): void {
    this.stageText.textContent = snapshot.isBossStage
      ? `第 ${snapshot.stage} 關 👑`
      : `第 ${snapshot.stage} 關`;
    this.waveText.textContent = `波次 ${snapshot.wave}/${snapshot.totalWaves}`;
    this.goldVal.textContent = String(snapshot.gold);
    this.cansVal.textContent = String(snapshot.cans);

    if (snapshot.activeGuestId) {
      const g = GUEST_CONFIGS[snapshot.activeGuestId];
      this.guestChip.hidden = false;
      this.guestChipName.textContent = `${g.icon} ${g.name}`;
    } else {
      this.guestChip.hidden = true;
    }

    // Top buttons state
    this.pauseBtn.textContent = snapshot.userPaused ? '▶' : '❚❚';
    this.pauseBtn.classList.toggle('is-active', snapshot.userPaused);

    this.speedBtn.textContent = `${snapshot.speedMultiplier}x`;
    this.speedBtn.classList.toggle('is-active', snapshot.speedMultiplier === 2);

    const muted = this.engine.isSoundMuted();
    this.soundBtn.textContent = muted ? '🔇' : '🔊';
    this.soundBtn.classList.toggle('is-muted', muted);

    // Boss warning pill
    this.bossAlert.hidden = snapshot.bossAlertTimer <= 0;

    // Party 5-cat status strip
    for (const hero of snapshot.heroes) {
      const id = hero.templateId as HeroId;
      const card = this.heroCards.get(id);
      if (!card) continue;
      const prog = snapshot.heroProgress[id];
      const hpPct = Math.max(0, Math.min(100, (hero.hp / hero.maxHp) * 100));
      const mpPct = Math.max(0, Math.min(100, (hero.mp / hero.maxMp) * 100));

      card.root.classList.toggle('is-ko', !hero.alive);
      card.root.classList.toggle('is-casting', hero.castAnimTimer > 0 && hero.alive);
      card.lv.textContent = `Lv.${prog.level}`;
      card.hpFill.style.width = `${hpPct.toFixed(1)}%`;
      card.hpFill.classList.toggle('is-low', hpPct <= 30);
      card.mpFill.style.width = `${mpPct.toFixed(1)}%`;
    }

    // State overlay banner (User Paused / Stage Clear / Defeat)
    this.syncStateBanner(snapshot);
  }

  private syncStateBanner(snapshot: BattleSnapshot): void {
    let mode = 'hidden';
    if (snapshot.phase === 'STAGE_CLEAR') {
      mode = `clear_${snapshot.stage}`;
    } else if (snapshot.phase === 'DEFEAT') {
      mode = `defeat_${snapshot.stage}`;
    } else if (snapshot.userPaused && !snapshot.panelPaused && (snapshot.phase === 'BATTLING' || snapshot.phase === 'WAVE_INTRO')) {
      mode = 'paused';
    }

    if (mode === this.lastBannerMode) return;
    this.lastBannerMode = mode;

    if (mode === 'hidden') {
      this.stateBanner.hidden = true;
      return;
    }

    this.stateBanner.hidden = false;

    if (mode === 'paused') {
      this.bannerTitle.textContent = '⏸ 戰鬥已暫停';
      this.bannerDesc.textContent = '休息一陣，或者去升級貓隊即時回血再繼續遠征！';
      this.bannerRewards.hidden = true;
      this.bannerPrimaryBtn.textContent = '▶ 繼續戰鬥';
      this.bannerSecondaryBtn.hidden = false;
      this.bannerSecondaryBtn.textContent = '↻ 重打本關';
      return;
    }

    if (snapshot.phase === 'STAGE_CLEAR' && snapshot.lastReward) {
      const r = snapshot.lastReward;
      this.bannerTitle.textContent = r.isBossStage
        ? `👑 擊破機械貓王！第 ${snapshot.stage} 關通關`
        : `🎉 第 ${snapshot.stage} 關通關！`;
      const nextIsBoss = (snapshot.stage + 1) % 5 === 0;
      this.bannerDesc.textContent =
        r.pirateBonusGold > 0
          ? `海盜貓發威！金幣額外 +${r.pirateBonusGold}！${nextIsBoss ? '下一關有 BOSS 助陣輪盤！' : '即刻進軍下一關！'}`
          : nextIsBoss
            ? '貓隊大勝！下一關係機械貓王 BOSS 關，準備轉客串輪盤召喚幫手！'
            : '貓隊大勝！領取戰利品，即刻進軍下一關！';
      this.bannerRewards.hidden = false;
      this.bannerRewards.textContent = `戰利品：🪙 +${r.gold} 金幣　·　🥫 +${r.cans} 罐罐`;
      this.bannerPrimaryBtn.textContent = `⚔️ 進軍第 ${snapshot.stage + 1} 關`;
      this.bannerSecondaryBtn.hidden = false;
      this.bannerSecondaryBtn.textContent = '⬆️ 先強化貓隊';
      return;
    }

    if (snapshot.phase === 'DEFEAT') {
      this.bannerTitle.textContent = `😿 第 ${snapshot.stage} 關挑戰失敗`;
      this.bannerDesc.textContent = '唔緊要！用金幣升級或者餵罐罐加屬性，再重新挑戰本關！';
      this.bannerRewards.hidden = true;
      this.bannerPrimaryBtn.textContent = '↻ 重打本關';
      this.bannerSecondaryBtn.hidden = false;
      this.bannerSecondaryBtn.textContent = '⬆️ 升級＆餵罐罐';
    }
  }

  private buildPartyGrid(): void {
    const snapshot = this.engine.getSnapshot();
    this.partyGrid.innerHTML = '';
    this.heroCards.clear();

    for (const id of HERO_ORDER) {
      const hero = snapshot.heroes.find((h) => h.templateId === id);
      if (!hero) continue;

      const card = document.createElement('div');
      card.className = 'hero-mini';
      card.innerHTML = `
        <div class="hero-mini-top">
          <span>${hero.icon}</span>
          <span class="hero-mini-lv">Lv.1</span>
        </div>
        <div class="hero-mini-name">${hero.shortName}</div>
        <div class="mini-bar"><div class="mini-fill-hp" style="width:100%"></div></div>
        <div class="mini-bar mini-bar--mp"><div class="mini-fill-mp" style="width:20%"></div></div>
      `;
      this.partyGrid.appendChild(card);

      this.heroCards.set(id, {
        root: card,
        lv: card.querySelector('.hero-mini-lv') as HTMLElement,
        hpFill: card.querySelector('.mini-fill-hp') as HTMLElement,
        mpFill: card.querySelector('.mini-fill-mp') as HTMLElement,
      });
    }
  }

  private bindEvents(): void {
    this.pauseBtn.addEventListener('click', () => {
      this.sfx.unlock();
      this.sfx.playClick();
      this.engine.toggleUserPause();
    });

    this.speedBtn.addEventListener('click', () => {
      this.sfx.unlock();
      this.sfx.playClick();
      this.engine.toggleSpeed();
    });

    this.retryBtn.addEventListener('click', () => {
      this.sfx.unlock();
      this.sfx.playClick();
      this.lastBannerMode = '';
      this.engine.retryStage();
    });

    this.soundBtn.addEventListener('click', () => {
      const muted = this.engine.toggleSoundMuted();
      this.sfx.setMuted(muted);
      if (!muted) {
        this.sfx.unlock();
        this.sfx.playClick();
      }
    });

    this.openUpgradeBtn.addEventListener('click', () => {
      this.sfx.unlock();
      this.sfx.playClick();
      this.callbacks.onOpenUpgrade();
    });

    this.bannerPrimaryBtn.addEventListener('click', () => {
      this.sfx.unlock();
      this.sfx.playClick();
      const snap = this.engine.getSnapshot();
      this.lastBannerMode = '';
      if (snap.phase === 'STAGE_CLEAR') {
        this.engine.nextStage();
      } else if (snap.phase === 'DEFEAT') {
        this.engine.retryStage();
      } else if (snap.userPaused) {
        this.engine.setUserPaused(false);
      }
    });

    this.bannerSecondaryBtn.addEventListener('click', () => {
      this.sfx.unlock();
      this.sfx.playClick();
      const snap = this.engine.getSnapshot();
      if (snap.phase === 'STAGE_CLEAR' || snap.phase === 'DEFEAT') {
        this.callbacks.onOpenUpgrade();
      } else {
        this.lastBannerMode = '';
        this.engine.retryStage();
      }
    });
  }

  private mustEl(id: string): HTMLElement {
    const el = document.getElementById(id);
    if (!el) throw new Error(`Missing HUD element #${id}`);
    return el;
  }
}
