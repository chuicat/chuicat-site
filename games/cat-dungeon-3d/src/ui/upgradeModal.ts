import {
  computeHeroStats,
  getCanBoostCost,
  getGoldUpgradeCost,
  HERO_CONFIGS,
  HERO_ORDER,
} from '../core/config.js';
import type { DungeonEngine } from '../core/engine.js';
import type { HeroId } from '../core/types.js';
import type { SoundEffects } from '../audio/sfx.js';

export class UpgradeModal {
  private engine: DungeonEngine;
  private sfx: SoundEffects;

  private backdrop: HTMLElement;
  private closeBtn: HTMLButtonElement;
  private resumeBtn: HTMLButtonElement;
  private goldVal: HTMLElement;
  private cansVal: HTMLElement;
  private listEl: HTMLElement;

  private openState: boolean = false;

  constructor(engine: DungeonEngine, sfx: SoundEffects) {
    this.engine = engine;
    this.sfx = sfx;

    this.backdrop = this.mustEl('upgradeModal');
    this.closeBtn = this.mustEl('closeUpgradeBtn') as HTMLButtonElement;
    this.resumeBtn = this.mustEl('resumeFromUpgradeBtn') as HTMLButtonElement;
    this.goldVal = this.mustEl('upGoldVal');
    this.cansVal = this.mustEl('upCansVal');
    this.listEl = this.mustEl('upgradeList');

    this.bindEvents();
  }

  public isOpen(): boolean {
    return this.openState;
  }

  public open(): void {
    this.openState = true;
    this.engine.setPanelPaused(true);
    this.renderList();
    this.backdrop.hidden = false;
  }

  public close(): void {
    if (!this.openState) return;
    this.openState = false;
    this.backdrop.hidden = true;
    this.engine.setPanelPaused(false);
  }

  public renderList(): void {
    const snap = this.engine.getSnapshot();
    this.goldVal.textContent = String(snap.gold);
    this.cansVal.textContent = String(snap.cans);

    const frag = document.createDocumentFragment();
    for (const id of HERO_ORDER) {
      const cfg = HERO_CONFIGS[id];
      const prog = snap.heroProgress[id];
      const unit = snap.heroes.find((h) => h.templateId === id);
      const stats = computeHeroStats(id, prog);
      const goldCost = getGoldUpgradeCost(prog.level);
      const canCost = getCanBoostCost(prog.canBoosts);
      const isKo = unit ? !unit.alive : false;
      const hpNow = unit ? unit.hp : stats.maxHp;

      const row = document.createElement('div');
      row.className = `up-row${isKo ? ' is-ko' : ''}`;

      const statusText = isKo
        ? '💀 倒地（強化即復活 50% HP）'
        : `HP ${hpNow}/${stats.maxHp}`;

      row.innerHTML = `
        <div class="up-top">
          <div class="up-id">
            <span class="up-ico">${cfg.icon}</span>
            <div class="up-name-wrap">
              <strong>${cfg.name} · Lv.${prog.level}${prog.canBoosts > 0 ? ` (+${prog.canBoosts}🥫)` : ''}</strong>
              <small>${cfg.roleLabel} · 必殺「${cfg.skillName}」</small>
            </div>
          </div>
          <span class="up-status-tag${isKo ? ' is-ko' : ''}">${statusText}</span>
        </div>
        <div class="up-stats-line">
          <span>❤️ 血量 ${stats.maxHp}</span>
          <span>⚔️ 攻擊 ${stats.atk}</span>
          <span>🛡️ 防禦 ${stats.def}</span>
        </div>
        <div class="up-btns">
          <button type="button" class="up-act-btn up-act-btn--gold" data-action="gold" data-hero="${id}" ${snap.gold < goldCost ? 'disabled' : ''}>
            🪙 ${goldCost} 升級
          </button>
          <button type="button" class="up-act-btn up-act-btn--can" data-action="can" data-hero="${id}" ${snap.cans < canCost ? 'disabled' : ''}>
            🥫 ${canCost} 加屬性
          </button>
        </div>
      `;
      frag.appendChild(row);
    }

    this.listEl.innerHTML = '';
    this.listEl.appendChild(frag);
  }

  private bindEvents(): void {
    this.closeBtn.addEventListener('click', () => {
      this.sfx.unlock();
      this.sfx.playClick();
      this.close();
    });

    this.resumeBtn.addEventListener('click', () => {
      this.sfx.unlock();
      this.sfx.playClick();
      this.close();
    });

    this.backdrop.addEventListener('click', (ev) => {
      if (ev.target === this.backdrop) {
        this.sfx.playClick();
        this.close();
      }
    });

    this.listEl.addEventListener('click', (ev) => {
      const target = (ev.target as HTMLElement | null)?.closest('button[data-action]') as HTMLButtonElement | null;
      if (!target || target.disabled) return;
      const action = target.dataset.action;
      const heroId = target.dataset.hero as HeroId | undefined;
      if (!heroId) return;

      this.sfx.unlock();
      let ok = false;
      if (action === 'gold') {
        ok = this.engine.upgradeHeroWithGold(heroId);
      } else if (action === 'can') {
        ok = this.engine.boostHeroWithCans(heroId);
      }

      if (ok) {
        this.sfx.playUpgrade();
        this.renderList();
      }
    });
  }

  private mustEl(id: string): HTMLElement {
    const el = document.getElementById(id);
    if (!el) throw new Error(`Missing upgrade element #${id}`);
    return el;
  }
}
