import { buildWaveSpawns, computeHeroStats, computeStageBaseReward, getCanBoostCost, getGoldUpgradeCost, GUEST_CONFIGS, GUEST_ORDER, HERO_CONFIGS, HERO_ORDER, isBossStage, TOTAL_WAVES_PER_STAGE } from './config.js';
import { createDefaultSave, loadSaveData, saveGameData } from './storage.js';
export class DungeonEngine {
    phase = 'GUEST_WHEEL';
    stage = 1;
    highestStage = 1;
    wave = 1;
    gold = 60;
    cans = 1;
    soundMuted = false;
    speedMultiplier = 1;
    userPaused = false;
    panelPaused = false;
    activeGuestId = null;
    heroProgress;
    heroes = [];
    guestUnit = null;
    enemies = [];
    projectiles = [];
    pendingEvents = [];
    nextEventId = 1;
    nextProjId = 1;
    marchOffset = 0;
    waveIntroTimer = 0;
    waveBannerTimer = 0;
    bossAlertTimer = 0;
    lastReward = null;
    constructor(initialSave){
        const save = initialSave ?? loadSaveData();
        this.stage = save.stage;
        this.highestStage = save.highestStage;
        this.gold = save.gold;
        this.cans = save.cans;
        this.soundMuted = save.soundMuted;
        this.heroProgress = save.heroProgress;
        this.prepareCurrentStage();
    }
    isSoundMuted() {
        return this.soundMuted;
    }
    setSoundMuted(muted) {
        this.soundMuted = muted;
        this.persist();
    }
    toggleSoundMuted() {
        this.soundMuted = !this.soundMuted;
        this.persist();
        return this.soundMuted;
    }
    rollRandomGuest() {
        const idx = Math.floor(Math.random() * GUEST_ORDER.length);
        return GUEST_ORDER[idx];
    }
    startStageWithGuest(guestId) {
        this.activeGuestId = guestId;
        this.userPaused = false;
        this.lastReward = null;
        this.projectiles = [];
        this.buildHeroSquad();
        this.buildGuestUnit(guestId);
        this.enterWave(1);
    }
    skipGuestWheel() {
        this.startStageWithGuest(null);
    }
    retryStage() {
        this.userPaused = false;
        this.panelPaused = false;
        this.lastReward = null;
        this.projectiles = [];
        this.prepareCurrentStage(this.activeGuestId);
    }
    nextStage() {
        this.stage += 1;
        if (this.stage > this.highestStage) {
            this.highestStage = this.stage;
        }
        this.lastReward = null;
        this.projectiles = [];
        this.userPaused = false;
        this.prepareCurrentStage(this.activeGuestId);
        this.persist();
    }
    prepareCurrentStage(keepGuest = null) {
        this.enemies = [];
        this.wave = 1;
        this.buildHeroSquad();
        const guestToUse = keepGuest ?? (this.stage === 1 ? this.rollRandomGuest() : null);
        this.startStageWithGuest(guestToUse);
    }
    toggleUserPause() {
        if (this.phase !== 'BATTLING' && this.phase !== 'WAVE_INTRO') {
            return this.userPaused;
        }
        this.userPaused = !this.userPaused;
        return this.userPaused;
    }
    setUserPaused(paused) {
        this.userPaused = paused;
    }
    setPanelPaused(paused) {
        this.panelPaused = paused;
    }
    toggleSpeed() {
        this.speedMultiplier = this.speedMultiplier === 1 ? 2 : 1;
        return this.speedMultiplier;
    }
    getEffectivePaused() {
        return this.userPaused || this.panelPaused;
    }
    upgradeHeroWithGold(heroId) {
        const prog = this.heroProgress[heroId];
        if (!prog) return false;
        const cost = getGoldUpgradeCost(prog.level);
        if (this.gold < cost) return false;
        this.gold -= cost;
        prog.level += 1;
        this.applyHeroGrowthAndRecover(heroId, '升級滿血！');
        this.persist();
        return true;
    }
    boostHeroWithCans(heroId) {
        const prog = this.heroProgress[heroId];
        if (!prog) return false;
        const cost = getCanBoostCost(prog.canBoosts);
        if (this.cans < cost) return false;
        this.cans -= cost;
        prog.canBoosts += 1;
        this.applyHeroGrowthAndRecover(heroId, '罐罐強化！');
        this.persist();
        return true;
    }
    debugSetStage(stage) {
        this.stage = Math.max(1, Math.floor(stage));
        if (this.stage > this.highestStage) this.highestStage = this.stage;
        this.retryStage();
        this.persist();
    }
    debugGrantResources(gold, cans) {
        this.gold = Math.max(0, this.gold + Math.floor(gold));
        this.cans = Math.max(0, this.cans + Math.floor(cans));
        this.persist();
    }
    debugKnockOutHero(heroId) {
        const unit = this.heroes.find((h)=>h.templateId === heroId);
        if (!unit) return;
        unit.hp = 0;
        unit.alive = false;
    }
    debugResetSave() {
        const fresh = createDefaultSave();
        this.stage = fresh.stage;
        this.highestStage = fresh.highestStage;
        this.gold = fresh.gold;
        this.cans = fresh.cans;
        this.heroProgress = fresh.heroProgress;
        this.retryStage();
        this.persist();
    }
    tick(rawDt) {
        const clampedDt = Math.min(Math.max(rawDt, 0), 0.1);
        if (this.getEffectivePaused()) return;
        if (this.phase === 'GUEST_WHEEL' || this.phase === 'STAGE_CLEAR' || this.phase === 'DEFEAT') {
            return;
        }
        const dt = clampedDt * this.speedMultiplier;
        if (this.waveBannerTimer > 0) {
            this.waveBannerTimer = Math.max(0, this.waveBannerTimer - clampedDt);
        }
        if (this.bossAlertTimer > 0) {
            this.bossAlertTimer = Math.max(0, this.bossAlertTimer - clampedDt);
        }
        this.decayVisualTimers(dt);
        this.updateProjectiles(dt);
        if (this.phase === 'WAVE_INTRO') {
            this.marchOffset += dt * 2.55;
            this.waveIntroTimer -= dt;
            const t = 1 - Math.max(0, this.waveIntroTimer) / 0.95;
            const ease = 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3);
            for (const enemy of this.enemies){
                enemy.x = 1.48 + (enemy.homeX - 1.48) * ease;
                enemy.z = enemy.homeZ;
            }
            if (this.waveIntroTimer <= 0) {
                for (const enemy of this.enemies){
                    enemy.x = enemy.homeX;
                    enemy.z = enemy.homeZ;
                }
                this.phase = 'BATTLING';
            }
            return;
        }
        this.marchOffset += dt * 0.72;
        this.stepHeroes(dt);
        this.stepGuest(dt);
        this.stepEnemies(dt);
        this.checkBattleOutcome();
    }
    consumeEvents() {
        if (this.pendingEvents.length === 0) return [];
        const copy = this.pendingEvents.slice();
        this.pendingEvents.length = 0;
        return copy;
    }
    getSnapshot() {
        const heroProgressCopy = {};
        for (const id of HERO_ORDER){
            heroProgressCopy[id] = {
                ...this.heroProgress[id]
            };
        }
        const bossStage = isBossStage(this.stage);
        return {
            phase: this.phase,
            stage: this.stage,
            wave: this.wave,
            totalWaves: TOTAL_WAVES_PER_STAGE,
            isBossStage: bossStage,
            isBossWave: bossStage && this.wave === TOTAL_WAVES_PER_STAGE,
            gold: this.gold,
            cans: this.cans,
            speedMultiplier: this.speedMultiplier,
            userPaused: this.userPaused,
            panelPaused: this.panelPaused,
            effectivePaused: this.getEffectivePaused(),
            activeGuestId: this.activeGuestId,
            marchOffset: this.marchOffset,
            waveBannerTimer: this.waveBannerTimer,
            bossAlertTimer: this.bossAlertTimer,
            heroes: this.heroes.map((u)=>({
                    ...u
                })),
            guestUnit: this.guestUnit ? {
                ...this.guestUnit
            } : null,
            enemies: this.enemies.map((u)=>({
                    ...u
                })),
            projectiles: this.projectiles.map((p)=>({
                    ...p
                })),
            heroProgress: heroProgressCopy,
            lastReward: this.lastReward ? {
                ...this.lastReward
            } : null,
            highestStage: this.highestStage
        };
    }
    buildHeroSquad() {
        this.heroes = HERO_ORDER.map((id, idx)=>{
            const cfg = HERO_CONFIGS[id];
            const stats = computeHeroStats(id, this.heroProgress[id]);
            return {
                uid: `hero_${id}`,
                team: 'hero',
                templateId: id,
                name: cfg.name,
                shortName: cfg.shortName,
                icon: cfg.icon,
                color: cfg.color,
                accentColor: cfg.accentColor,
                furColor: cfg.furColor,
                isBoss: false,
                radiusScale: id === 'tank' ? 1.12 : 1.0,
                x: cfg.x,
                z: cfg.z,
                homeX: cfg.x,
                homeZ: cfg.z,
                hp: stats.maxHp,
                maxHp: stats.maxHp,
                mp: 20 + idx * 5,
                maxMp: cfg.maxMp,
                atk: stats.atk,
                def: stats.def,
                attackInterval: cfg.attackInterval,
                attackTimer: 0.25 + idx * 0.14,
                alive: true,
                shieldTimer: 0,
                atkBuffTimer: 0,
                hitFlashTimer: 0,
                attackAnimTimer: 0,
                castAnimTimer: 0,
                targetX: 0,
                targetZ: -0.35
            };
        });
    }
    buildGuestUnit(guestId) {
        if (!guestId) {
            this.guestUnit = null;
            return;
        }
        const cfg = GUEST_CONFIGS[guestId];
        this.guestUnit = {
            uid: `guest_${guestId}`,
            team: 'guest',
            templateId: guestId,
            name: cfg.name,
            shortName: cfg.name,
            icon: cfg.icon,
            color: cfg.color,
            accentColor: cfg.accentColor,
            furColor: '#fde68a',
            isBoss: false,
            radiusScale: 1.0,
            x: -0.04,
            z: 0.64,
            homeX: -0.04,
            homeZ: 0.64,
            hp: 999,
            maxHp: 999,
            mp: 50,
            maxMp: 100,
            atk: Math.round(36 * Math.pow(1.16, Math.max(0, this.stage - 1))),
            def: 99,
            attackInterval: cfg.actionInterval,
            attackTimer: cfg.actionInterval * 0.45,
            alive: true,
            shieldTimer: 0,
            atkBuffTimer: 0,
            hitFlashTimer: 0,
            attackAnimTimer: 0,
            castAnimTimer: 0,
            targetX: 0.5,
            targetZ: 0
        };
    }
    enterWave(waveNum) {
        this.wave = waveNum;
        const specs = buildWaveSpawns(this.stage, waveNum);
        this.enemies = specs.map((spec, idx)=>({
                uid: `enemy_s${this.stage}_w${waveNum}_${idx}`,
                team: 'enemy',
                templateId: spec.archetype.key,
                name: spec.archetype.name,
                shortName: spec.archetype.name,
                icon: spec.archetype.icon,
                color: spec.archetype.color,
                accentColor: spec.archetype.accentColor,
                furColor: spec.archetype.color,
                isBoss: spec.archetype.isBoss,
                radiusScale: spec.archetype.radiusScale,
                x: 1.48,
                z: spec.z,
                homeX: spec.x,
                homeZ: spec.z,
                hp: spec.hp,
                maxHp: spec.hp,
                mp: spec.archetype.isBoss ? 25 : 0,
                maxMp: spec.archetype.maxMp,
                atk: spec.atk,
                def: spec.def,
                attackInterval: spec.archetype.attackInterval,
                attackTimer: 0.65 + idx * 0.25,
                alive: true,
                shieldTimer: 0,
                atkBuffTimer: 0,
                hitFlashTimer: 0,
                attackAnimTimer: 0,
                castAnimTimer: 0,
                targetX: -0.25,
                targetZ: 0.1
            }));
        this.phase = 'WAVE_INTRO';
        this.waveIntroTimer = 0.95;
        this.waveBannerTimer = 1.4;
        if (isBossStage(this.stage) && waveNum === TOTAL_WAVES_PER_STAGE) {
            this.bossAlertTimer = 3.2;
            this.emitEvent('boss_spawn', 0, -0.42, '⚠️ BOSS 機械貓王降臨！', '#fef08a', undefined, true);
        }
    }
    applyHeroGrowthAndRecover(heroId, label) {
        const unit = this.heroes.find((h)=>h.templateId === heroId);
        if (!unit) return;
        const stats = computeHeroStats(heroId, this.heroProgress[heroId]);
        unit.maxHp = stats.maxHp;
        unit.atk = stats.atk;
        unit.def = stats.def;
        if (!unit.alive || unit.hp <= 0) {
            unit.alive = true;
            unit.hp = Math.max(1, Math.ceil(unit.maxHp * 0.5));
            unit.castAnimTimer = 0.6;
            this.emitEvent('revive', unit.x, unit.z, `復活 +${unit.hp}`, '#34d399', unit.uid);
        } else {
            const gained = Math.max(0, unit.maxHp - unit.hp);
            unit.hp = unit.maxHp;
            unit.castAnimTimer = 0.5;
            this.emitEvent('upgrade', unit.x, unit.z, gained > 0 ? `${label} +${gained}` : label, '#fde047', unit.uid);
        }
    }
    decayVisualTimers(dt) {
        const allUnits = [
            ...this.heroes,
            ...this.enemies
        ];
        if (this.guestUnit) allUnits.push(this.guestUnit);
        for (const u of allUnits){
            if (u.shieldTimer > 0) u.shieldTimer = Math.max(0, u.shieldTimer - dt);
            if (u.atkBuffTimer > 0) u.atkBuffTimer = Math.max(0, u.atkBuffTimer - dt);
            if (u.hitFlashTimer > 0) u.hitFlashTimer = Math.max(0, u.hitFlashTimer - dt);
            if (u.attackAnimTimer > 0) u.attackAnimTimer = Math.max(0, u.attackAnimTimer - dt);
            if (u.castAnimTimer > 0) u.castAnimTimer = Math.max(0, u.castAnimTimer - dt);
        }
    }
    updateProjectiles(dt) {
        for(let i = this.projectiles.length - 1; i >= 0; i--){
            const p = this.projectiles[i];
            p.progress += dt / p.duration;
            if (p.progress >= 1) {
                this.projectiles.splice(i, 1);
            }
        }
    }
    stepHeroes(dt) {
        const speedBonus = this.activeGuestId === 'musician' ? 1 + GUEST_CONFIGS.musician.atkSpeedBonus : 1;
        for (const hero of this.heroes){
            if (!hero.alive) continue;
            const aliveEnemies = this.enemies.filter((e)=>e.alive);
            if (aliveEnemies.length === 0) break;
            const cfg = HERO_CONFIGS[hero.templateId];
            if (hero.mp >= hero.maxMp) {
                hero.mp = 0;
                this.castHeroSkill(hero, cfg.id, aliveEnemies);
                continue;
            }
            hero.attackTimer -= dt * speedBonus;
            if (hero.attackTimer <= 0) {
                hero.attackTimer = hero.attackInterval;
                this.performHeroBasicAttack(hero, cfg.id, aliveEnemies);
            }
        }
    }
    performHeroBasicAttack(hero, heroId, aliveEnemies) {
        const cfg = HERO_CONFIGS[heroId];
        const atkMul = hero.atkBuffTimer > 0 ? 1.22 : 1.0;
        if (heroId === 'healer') {
            const injured = this.findMostInjuredHero();
            if (injured && injured.hp / injured.maxHp < 0.85) {
                const healAmt = Math.round(hero.atk * atkMul * 1.05);
                this.healUnit(injured, healAmt, false);
                this.spawnProjectile('hero', 'heal', hero.x, hero.z, injured.x, injured.z, '#fef08a', 7, 0.3);
                hero.attackAnimTimer = 0.28;
                hero.mp = Math.min(hero.maxMp, hero.mp + cfg.mpPerAttack);
                return;
            }
        }
        const target = heroId === 'archer' ? this.pickLowestHpUnit(aliveEnemies) : this.pickFrontmostEnemy(aliveEnemies);
        hero.targetX = target.x;
        hero.targetZ = target.z;
        hero.attackAnimTimer = 0.28;
        const isCrit = Math.random() < cfg.critChance;
        const rawDamage = hero.atk * atkMul * (isCrit ? 1.65 : 1.0);
        this.dealDamage(hero, target, rawDamage, isCrit);
        if (heroId === 'archer') {
            this.spawnProjectile('hero', 'arrow', hero.x, hero.z, target.x, target.z, '#93c5fd', 5, 0.24);
        } else if (heroId === 'cannon') {
            this.spawnProjectile('hero', 'cannon', hero.x, hero.z, target.x, target.z, '#fb7185', 8, 0.32);
            for (const other of aliveEnemies){
                if (other.uid !== target.uid && other.alive) {
                    this.dealDamage(hero, other, hero.atk * atkMul * 0.35, false);
                }
            }
        } else if (heroId === 'healer') {
            this.spawnProjectile('hero', 'heal', hero.x, hero.z, target.x, target.z, '#fde047', 6, 0.28);
        } else {
            this.spawnProjectile('hero', 'slash', hero.x, hero.z, target.x, target.z, cfg.accentColor, 7, 0.2);
        }
        hero.mp = Math.min(hero.maxMp, hero.mp + cfg.mpPerAttack);
    }
    castHeroSkill(hero, heroId, aliveEnemies) {
        const cfg = HERO_CONFIGS[heroId];
        const atkMul = hero.atkBuffTimer > 0 ? 1.22 : 1.0;
        hero.castAnimTimer = 0.65;
        this.emitEvent('skill', hero.x, hero.z - 0.08, `${cfg.icon} ${cfg.skillName}!`, cfg.accentColor, hero.uid);
        if (heroId === 'tank') {
            for (const ally of this.heroes){
                if (ally.alive) {
                    ally.shieldTimer = Math.max(ally.shieldTimer, 5.2);
                }
            }
            this.healUnit(hero, Math.round(hero.maxHp * 0.16), false);
            this.emitEvent('shield', hero.x, hero.z, '全隊護盾!', '#38bdf8', hero.uid);
            return;
        }
        if (heroId === 'healer') {
            const lowest = this.findMostInjuredHero();
            if (lowest) {
                this.healUnit(lowest, Math.round(hero.atk * atkMul * 2.4 + lowest.maxHp * 0.18), true);
                this.spawnProjectile('hero', 'heal', hero.x, hero.z, lowest.x, lowest.z, '#fef08a', 10, 0.34);
            }
            for (const ally of this.heroes){
                if (ally.alive && (!lowest || ally.uid !== lowest.uid)) {
                    this.healUnit(ally, Math.round(hero.atk * atkMul * 1.15), false);
                }
            }
            return;
        }
        if (heroId === 'samurai') {
            for(let hit = 0; hit < 3; hit++){
                const targets = this.enemies.filter((e)=>e.alive);
                if (targets.length === 0) break;
                const target = this.pickFrontmostEnemy(targets);
                this.dealDamage(hero, target, hero.atk * atkMul * 1.25, hit === 2);
                this.spawnProjectile('hero', 'slash', hero.x, hero.z, target.x, target.z, '#fed7aa', 9, 0.24);
            }
            return;
        }
        if (heroId === 'archer') {
            const target = this.pickLowestHpUnit(aliveEnemies);
            this.spawnProjectile('hero', 'arrow', hero.x, hero.z, target.x, target.z, '#60a5fa', 9, 0.22);
            this.dealDamage(hero, target, hero.atk * atkMul * 3.1, true);
            return;
        }
        if (heroId === 'cannon') {
            for (const enemy of aliveEnemies){
                this.spawnProjectile('hero', 'cannon', hero.x, hero.z, enemy.x, enemy.z, '#fb7185', 11, 0.36);
                this.dealDamage(hero, enemy, hero.atk * atkMul * 1.95, Math.random() < 0.25);
            }
        }
    }
    stepGuest(dt) {
        if (!this.guestUnit || !this.activeGuestId) return;
        const aliveEnemies = this.enemies.filter((e)=>e.alive);
        if (aliveEnemies.length === 0) return;
        this.guestUnit.attackTimer -= dt;
        this.guestUnit.mp = Math.min(100, Math.round((1 - Math.max(0, this.guestUnit.attackTimer) / this.guestUnit.attackInterval) * 100));
        if (this.guestUnit.attackTimer > 0) return;
        this.guestUnit.attackTimer = this.guestUnit.attackInterval;
        this.guestUnit.castAnimTimer = 0.55;
        const guestId = this.activeGuestId;
        if (guestId === 'chef') {
            this.emitEvent('buff', this.guestUnit.x, this.guestUnit.z - 0.08, '🍳 暖心魚湯!', '#fed7aa', this.guestUnit.uid);
            for (const ally of this.heroes){
                if (!ally.alive) continue;
                ally.atkBuffTimer = Math.max(ally.atkBuffTimer, 4.5);
                this.healUnit(ally, Math.round(ally.maxHp * 0.12), false);
                this.spawnProjectile('guest', 'soup', this.guestUnit.x, this.guestUnit.z, ally.x, ally.z, '#fb923c', 7, 0.34);
            }
        } else if (guestId === 'pirate') {
            this.emitEvent('skill', this.guestUnit.x, this.guestUnit.z - 0.08, '🏴‍☠️ 海盜重炮!', '#7dd3fc', this.guestUnit.uid);
            for (const enemy of aliveEnemies){
                this.spawnProjectile('guest', 'cannon', this.guestUnit.x, this.guestUnit.z, enemy.x, enemy.z, '#38bdf8', 9, 0.34);
                this.dealDamage(this.guestUnit, enemy, this.guestUnit.atk * 1.45, Math.random() < 0.2);
            }
        } else if (guestId === 'musician') {
            const mpGain = GUEST_CONFIGS.musician.mpRegenBonus;
            this.emitEvent('buff', this.guestUnit.x, this.guestUnit.z - 0.08, `🎸 全隊 MP+${mpGain}!`, '#e9d5ff', this.guestUnit.uid);
            for (const ally of this.heroes){
                if (!ally.alive) continue;
                ally.mp = Math.min(ally.maxMp, ally.mp + mpGain);
                this.spawnProjectile('guest', 'music', this.guestUnit.x, this.guestUnit.z, ally.x, ally.z, '#c084fc', 7, 0.32);
            }
        }
    }
    stepEnemies(dt) {
        const aliveHeroes = this.heroes.filter((h)=>h.alive);
        if (aliveHeroes.length === 0) return;
        for (const enemy of this.enemies){
            if (!enemy.alive) continue;
            if (enemy.isBoss && enemy.mp >= enemy.maxMp) {
                enemy.mp = 0;
                enemy.castAnimTimer = 0.7;
                this.emitEvent('skill', enemy.x, enemy.z - 0.08, '🤖 毀滅貓眼雷射!', '#fca5a5', enemy.uid, true);
                const currentAlive = this.heroes.filter((h)=>h.alive);
                for (const hero of currentAlive){
                    this.spawnProjectile('enemy', 'laser', enemy.x, enemy.z, hero.x, hero.z, '#ef4444', 9, 0.36);
                    this.dealDamage(enemy, hero, enemy.atk * 1.35, false);
                }
                continue;
            }
            enemy.attackTimer -= dt;
            if (enemy.attackTimer <= 0) {
                enemy.attackTimer = enemy.attackInterval;
                const currentAlive = this.heroes.filter((h)=>h.alive);
                if (currentAlive.length === 0) break;
                const target = this.pickEnemyTargetHero(currentAlive);
                enemy.targetX = target.x;
                enemy.targetZ = target.z;
                enemy.attackAnimTimer = 0.28;
                this.spawnProjectile('enemy', enemy.isBoss ? 'laser' : 'slash', enemy.x, enemy.z, target.x, target.z, '#f87171', 6, 0.26);
                this.dealDamage(enemy, target, enemy.atk, false);
                if (enemy.isBoss) {
                    enemy.mp = Math.min(enemy.maxMp, enemy.mp + 26);
                }
            }
        }
    }
    checkBattleOutcome() {
        const anyHeroAlive = this.heroes.some((h)=>h.alive);
        if (!anyHeroAlive) {
            this.phase = 'DEFEAT';
            this.emitEvent('defeat', 0, 0.35, '全隊倒下…', '#f87171');
            return;
        }
        const anyEnemyAlive = this.enemies.some((e)=>e.alive);
        if (!anyEnemyAlive) {
            if (this.wave < TOTAL_WAVES_PER_STAGE) {
                for (const hero of this.heroes){
                    if (hero.alive) {
                        hero.hp = Math.min(hero.maxHp, hero.hp + Math.round(hero.maxHp * 0.08));
                    }
                }
                this.emitEvent('wave_clear', 0, 0, `波次 ${this.wave} 肅清！`, '#34d399');
                this.enterWave(this.wave + 1);
            } else {
                const clearedStage = this.stage;
                const base = computeStageBaseReward(clearedStage);
                const pirateBonus = this.activeGuestId === 'pirate' ? Math.round(base.gold * GUEST_CONFIGS.pirate.goldBonusRate) : 0;
                const totalGold = base.gold + pirateBonus;
                this.gold += totalGold;
                this.cans += base.cans;
                this.lastReward = {
                    gold: totalGold,
                    baseGold: base.gold,
                    pirateBonusGold: pirateBonus,
                    cans: base.cans,
                    isBossStage: base.boss
                };
                this.stage = clearedStage + 1;
                if (this.stage > this.highestStage) {
                    this.highestStage = this.stage;
                }
                this.projectiles = [];
                if (base.boss) {
                    this.emitEvent('stage_clear', 0, 0, `👑 擊破第 ${clearedStage} 關機械貓王！🪙+${totalGold} 🥫+${base.cans}`, '#fef08a', undefined, true);
                    this.phase = 'GUEST_WHEEL';
                } else {
                    this.emitEvent('stage_clear', 0, 0, `🎉 第 ${clearedStage} 關通關！🪙+${totalGold} 🥫+${base.cans}`, '#fef08a');
                    for (const hero of this.heroes){
                        if (hero.alive) {
                            hero.hp = Math.min(hero.maxHp, hero.hp + Math.round(hero.maxHp * 0.35));
                        } else {
                            hero.alive = true;
                            hero.hp = Math.max(1, Math.ceil(hero.maxHp * 0.5));
                        }
                    }
                    if (this.guestUnit) {
                        this.guestUnit.atk = Math.round(36 * Math.pow(1.16, Math.max(0, this.stage - 1)));
                    }
                    this.enterWave(1);
                }
                this.persist();
            }
        }
    }
    dealDamage(attacker, defender, rawAtk, isCrit) {
        if (!defender.alive) return;
        let dmg = Math.max(4, Math.round(rawAtk - defender.def * 0.55));
        if (defender.shieldTimer > 0) {
            dmg = Math.max(2, Math.round(dmg * 0.55));
        }
        defender.hp = Math.max(0, defender.hp - dmg);
        defender.hitFlashTimer = 0.18;
        if (defender.team === 'hero') {
            const cfg = HERO_CONFIGS[defender.templateId];
            defender.mp = Math.min(defender.maxMp, defender.mp + cfg.mpPerHit);
        } else if (defender.isBoss) {
            defender.mp = Math.min(defender.maxMp, defender.mp + 4);
        }
        this.emitEvent(isCrit ? 'crit' : 'damage', defender.x + (Math.random() - 0.5) * 0.1, defender.z - 0.06, isCrit ? `💥-${dmg}` : `-${dmg}`, isCrit ? '#fde047' : defender.team === 'hero' ? '#fca5a5' : '#ffffff', defender.uid);
        if (defender.hp <= 0) {
            defender.alive = false;
            this.emitEvent('ko', defender.x, defender.z, defender.isBoss ? '💥 魔王擊破！' : 'KO!', '#f87171', defender.uid, defender.isBoss);
        }
    }
    healUnit(unit, amount, big) {
        if (!unit.alive) return;
        const before = unit.hp;
        unit.hp = Math.min(unit.maxHp, unit.hp + Math.max(1, amount));
        const actual = unit.hp - before;
        if (actual > 0 || big) {
            this.emitEvent('heal', unit.x + (Math.random() - 0.5) * 0.06, unit.z - 0.08, `+${actual || amount}`, '#4ade80', unit.uid);
        }
    }
    pickFrontmostEnemy(aliveEnemies) {
        let best = aliveEnemies[0];
        for (const e of aliveEnemies){
            if (e.x < best.x) best = e;
        }
        return best;
    }
    pickLowestHpUnit(units) {
        let best = units[0];
        for (const u of units){
            if (u.hp < best.hp) best = u;
        }
        return best;
    }
    findMostInjuredHero() {
        let best = null;
        let lowestRatio = 1.01;
        for (const h of this.heroes){
            if (!h.alive) continue;
            const ratio = h.hp / h.maxHp;
            if (ratio < lowestRatio) {
                lowestRatio = ratio;
                best = h;
            }
        }
        return best;
    }
    pickEnemyTargetHero(aliveHeroes) {
        const tank = aliveHeroes.find((h)=>h.templateId === 'tank');
        if (tank) {
            const tankWeight = tank.shieldTimer > 0 ? 0.86 : 0.62;
            if (Math.random() < tankWeight) return tank;
        }
        const samurai = aliveHeroes.find((h)=>h.templateId === 'samurai');
        if (samurai && Math.random() < 0.55) return samurai;
        return aliveHeroes[Math.floor(Math.random() * aliveHeroes.length)];
    }
    spawnProjectile(team, kind, fromX, fromZ, toX, toZ, color, radius, duration) {
        this.projectiles.push({
            id: `p_${this.nextProjId++}`,
            team,
            kind,
            fromX,
            fromZ,
            toX,
            toZ,
            progress: 0,
            duration,
            color,
            radius
        });
    }
    emitEvent(kind, x, z, text, color, unitUid, isBoss) {
        this.pendingEvents.push({
            id: this.nextEventId++,
            kind,
            x,
            z,
            text,
            color,
            unitUid,
            isBoss
        });
    }
    persist() {
        saveGameData({
            version: 1,
            stage: this.stage,
            highestStage: this.highestStage,
            gold: this.gold,
            cans: this.cans,
            heroProgress: this.heroProgress,
            soundMuted: this.soundMuted
        });
    }
}
