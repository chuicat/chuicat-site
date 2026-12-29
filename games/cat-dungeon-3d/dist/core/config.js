export const TOTAL_WAVES_PER_STAGE = 3;
export const BOSS_STAGE_INTERVAL = 5;
export const HERO_ORDER = [
    'tank',
    'samurai',
    'healer',
    'archer',
    'cannon'
];
export const HERO_CONFIGS = {
    tank: {
        id: 'tank',
        name: '隨貓隨影',
        shortName: '隨貓隨影',
        role: 'tank',
        roleLabel: '盾牌坦克',
        icon: '🛡️',
        skillName: '鐵壁護盾',
        skillDesc: '全隊減傷 45%（5 秒）並嘲諷敵方火力',
        color: '#38bdf8',
        accentColor: '#bae6fd',
        furColor: '#d6d3d1',
        x: -0.22,
        z: 0.34,
        baseHp: 340,
        baseAtk: 24,
        baseDef: 14,
        hpPerLv: 58,
        atkPerLv: 4,
        defPerLv: 3,
        canHpBonus: 115,
        canAtkBonus: 9,
        canDefBonus: 6,
        attackInterval: 1.35,
        maxMp: 100,
        mpPerAttack: 18,
        mpPerHit: 14,
        critChance: 0.08
    },
    samurai: {
        id: 'samurai',
        name: '隨貓隨影武士',
        shortName: '武士貓',
        role: 'melee',
        roleLabel: '近戰爆發',
        icon: '⚔️',
        skillName: '居合三連斬',
        skillDesc: '瞬間劈出 3 段高暴擊居合斬擊',
        color: '#f97316',
        accentColor: '#fed7aa',
        furColor: '#fdba74',
        x: -0.28,
        z: -0.34,
        baseHp: 235,
        baseAtk: 42,
        baseDef: 9,
        hpPerLv: 36,
        atkPerLv: 8,
        defPerLv: 2,
        canHpBonus: 72,
        canAtkBonus: 16,
        canDefBonus: 4,
        attackInterval: 0.95,
        maxMp: 100,
        mpPerAttack: 24,
        mpPerHit: 10,
        critChance: 0.22
    },
    healer: {
        id: 'healer',
        name: '奶黃包',
        shortName: '奶黃包',
        role: 'healer',
        roleLabel: '治療法師',
        icon: '✨',
        skillName: '金光治癒術',
        skillDesc: '大幅回復最低血量隊友並群體回血',
        color: '#fbbf24',
        accentColor: '#fef08a',
        furColor: '#fffbeb',
        x: -0.68,
        z: -0.44,
        baseHp: 210,
        baseAtk: 34,
        baseDef: 8,
        hpPerLv: 32,
        atkPerLv: 7,
        defPerLv: 2,
        canHpBonus: 65,
        canAtkBonus: 15,
        canDefBonus: 4,
        attackInterval: 1.25,
        maxMp: 100,
        mpPerAttack: 28,
        mpPerHit: 10,
        critChance: 0.1
    },
    archer: {
        id: 'archer',
        name: '藍藍弓手',
        shortName: '藍藍弓手',
        role: 'sniper',
        roleLabel: '單體狙擊',
        icon: '🏹',
        skillName: '穿雲鎖定箭',
        skillDesc: '鎖定殘血／後排目標射出必暴狙擊箭',
        color: '#60a5fa',
        accentColor: '#dbeafe',
        furColor: '#93c5fd',
        x: -0.82,
        z: 0.56,
        baseHp: 185,
        baseAtk: 46,
        baseDef: 6,
        hpPerLv: 28,
        atkPerLv: 9,
        defPerLv: 1.5,
        canHpBonus: 55,
        canAtkBonus: 18,
        canDefBonus: 3,
        attackInterval: 0.9,
        maxMp: 100,
        mpPerAttack: 26,
        mpPerHit: 8,
        critChance: 0.28
    },
    cannon: {
        id: 'cannon',
        name: '林柿炮手',
        shortName: '林柿炮手',
        role: 'aoe',
        roleLabel: '範圍重炮',
        icon: '💣',
        skillName: '柿子連環炮',
        skillDesc: '轟出巨型柿子炮彈炸傷全場敵人',
        color: '#fb7185',
        accentColor: '#fecdd3',
        furColor: '#fb923c',
        x: -0.56,
        z: 0.06,
        baseHp: 205,
        baseAtk: 38,
        baseDef: 7,
        hpPerLv: 30,
        atkPerLv: 7.5,
        defPerLv: 1.8,
        canHpBonus: 62,
        canAtkBonus: 15,
        canDefBonus: 3.5,
        attackInterval: 1.38,
        maxMp: 100,
        mpPerAttack: 30,
        mpPerHit: 8,
        critChance: 0.14
    }
};
export const GUEST_ORDER = [
    'chef',
    'pirate',
    'musician'
];
export const GUEST_CONFIGS = {
    chef: {
        id: 'chef',
        name: '廚師貓',
        icon: '🍳',
        shortDesc: '定時群療＋全隊加攻',
        desc: 'BOSS 禮物助陣：每 3.6 秒拋出暖心魚湯，回復全隊 12% 血量並提升攻擊力 20%！',
        color: '#f97316',
        accentColor: '#ffedd5',
        wheelTargetDeg: 300,
        actionInterval: 3.6,
        goldBonusRate: 0,
        mpRegenBonus: 0,
        atkSpeedBonus: 0
    },
    pirate: {
        id: 'pirate',
        name: '海盜貓',
        icon: '🏴‍☠️',
        shortDesc: '火炮轟炸＋金幣 +40%',
        desc: 'BOSS 禮物助陣：每 2.8 秒發射海盜加農炮轟擊敵人，通關金幣額外 +40%！',
        color: '#0284c7',
        accentColor: '#bae6fd',
        wheelTargetDeg: 180,
        actionInterval: 2.8,
        goldBonusRate: 0.4,
        mpRegenBonus: 0,
        atkSpeedBonus: 0
    },
    musician: {
        id: 'musician',
        name: '音樂貓',
        icon: '🎸',
        shortDesc: '全隊回魔＋攻速 +18%',
        desc: 'BOSS 禮物助陣：全隊攻速 +18%，每 3.2 秒奏出熱血結他令全隊回復 26 點 MP！',
        color: '#a855f7',
        accentColor: '#f3e8ff',
        wheelTargetDeg: 60,
        actionInterval: 3.2,
        goldBonusRate: 0,
        mpRegenBonus: 26,
        atkSpeedBonus: 0.18
    }
};
export const ENEMY_ARCHETYPES = {
    slime: {
        key: 'slime',
        name: '毒菇史萊姆',
        icon: '🍄',
        color: '#a855f7',
        accentColor: '#e9d5ff',
        isBoss: false,
        hpMul: 0.92,
        atkMul: 0.85,
        defMul: 0.75,
        attackInterval: 1.55,
        maxMp: 100,
        radiusScale: 0.92,
        skillName: '孢子噴霧'
    },
    bat: {
        key: 'bat',
        name: '暗影蝙蝠',
        icon: '🦇',
        color: '#6366f1',
        accentColor: '#c7d2fe',
        isBoss: false,
        hpMul: 0.82,
        atkMul: 1.05,
        defMul: 0.65,
        attackInterval: 1.18,
        maxMp: 100,
        radiusScale: 0.88,
        skillName: '超音速衝刺'
    },
    rat: {
        key: 'rat',
        name: '鐵甲鼠衛兵',
        icon: '🐭',
        color: '#64748b',
        accentColor: '#cbd5e1',
        isBoss: false,
        hpMul: 1.25,
        atkMul: 0.95,
        defMul: 1.35,
        attackInterval: 1.65,
        maxMp: 100,
        radiusScale: 1.02,
        skillName: '重盾撞擊'
    },
    imp: {
        key: 'imp',
        name: '火焰小鬼',
        icon: '🔥',
        color: '#ef4444',
        accentColor: '#fecaca',
        isBoss: false,
        hpMul: 0.95,
        atkMul: 1.22,
        defMul: 0.8,
        attackInterval: 1.32,
        maxMp: 100,
        radiusScale: 0.95,
        skillName: '火球術'
    },
    clockwork: {
        key: 'clockwork',
        name: '發條小機貓',
        icon: '⚙️',
        color: '#f59e0b',
        accentColor: '#fde68a',
        isBoss: false,
        hpMul: 1.15,
        atkMul: 1.05,
        defMul: 1.15,
        attackInterval: 1.42,
        maxMp: 100,
        radiusScale: 0.96,
        skillName: '齒輪飛刃'
    },
    mechCatKing: {
        key: 'mechCatKing',
        name: '機械貓王',
        icon: '🤖',
        color: '#dc2626',
        accentColor: '#fef08a',
        isBoss: true,
        hpMul: 4.35,
        atkMul: 1.65,
        defMul: 1.55,
        attackInterval: 1.55,
        maxMp: 100,
        radiusScale: 1.58,
        skillName: '毀滅貓眼雷射'
    }
};
export function computeHeroStats(heroId, progress) {
    const cfg = HERO_CONFIGS[heroId];
    const lvOffset = Math.max(0, progress.level - 1);
    const cans = Math.max(0, progress.canBoosts);
    return {
        maxHp: Math.round(cfg.baseHp + lvOffset * cfg.hpPerLv + cans * cfg.canHpBonus),
        atk: Math.round(cfg.baseAtk + lvOffset * cfg.atkPerLv + cans * cfg.canAtkBonus),
        def: Math.round(cfg.baseDef + lvOffset * cfg.defPerLv + cans * cfg.canDefBonus)
    };
}
export function getGoldUpgradeCost(level) {
    return Math.round(28 * Math.pow(1.28, Math.max(0, level - 1)));
}
export function getCanBoostCost(canBoosts) {
    return 1 + Math.floor(Math.max(0, canBoosts) / 3);
}
export function isBossStage(stage) {
    return stage > 0 && stage % BOSS_STAGE_INTERVAL === 0;
}
export function buildWaveSpawns(stage, wave) {
    const stageScale = Math.pow(1.19, Math.max(0, stage - 1));
    const waveScale = 1 + (wave - 1) * 0.14;
    const baseHp = 95 * stageScale * waveScale;
    const baseAtk = 17 * Math.pow(1.15, Math.max(0, stage - 1)) * (1 + (wave - 1) * 0.08);
    const baseDef = 3 + stage * 1.1;
    const bossNow = isBossStage(stage) && wave === TOTAL_WAVES_PER_STAGE;
    if (bossNow) {
        const bossArch = ENEMY_ARCHETYPES.mechCatKing;
        const guardArch = ENEMY_ARCHETYPES.clockwork;
        return [
            {
                archetype: guardArch,
                x: 0.34,
                z: 0.48,
                hp: Math.round(baseHp * guardArch.hpMul),
                atk: Math.round(baseAtk * guardArch.atkMul),
                def: Math.round(baseDef * guardArch.defMul)
            },
            {
                archetype: bossArch,
                x: 0.66,
                z: -0.02,
                hp: Math.round(baseHp * bossArch.hpMul),
                atk: Math.round(baseAtk * bossArch.atkMul),
                def: Math.round(baseDef * bossArch.defMul)
            },
            {
                archetype: guardArch,
                x: 0.36,
                z: -0.48,
                hp: Math.round(baseHp * guardArch.hpMul),
                atk: Math.round(baseAtk * guardArch.atkMul),
                def: Math.round(baseDef * guardArch.defMul)
            }
        ];
    }
    const poolKeys = [
        'slime',
        'bat',
        'rat',
        'imp',
        'clockwork'
    ];
    const count = wave === 3 ? 4 : 3;
    const layouts3 = [
        [
            0.38,
            0.32
        ],
        [
            0.54,
            -0.34
        ],
        [
            0.74,
            0.04
        ]
    ];
    const layouts4 = [
        [
            0.34,
            0.42
        ],
        [
            0.44,
            -0.38
        ],
        [
            0.64,
            0.14
        ],
        [
            0.78,
            -0.14
        ]
    ];
    const coords = count === 4 ? layouts4 : layouts3;
    const spawns = [];
    for(let i = 0; i < count; i++){
        const idx = (stage * 2 + wave + i) % poolKeys.length;
        const arch = ENEMY_ARCHETYPES[poolKeys[idx]];
        const [x, z] = coords[i];
        spawns.push({
            archetype: arch,
            x,
            z,
            hp: Math.round(baseHp * arch.hpMul),
            atk: Math.round(baseAtk * arch.atkMul),
            def: Math.round(baseDef * arch.defMul)
        });
    }
    return spawns;
}
export function computeStageBaseReward(stage) {
    const boss = isBossStage(stage);
    const gold = Math.round((48 + stage * 22) * Math.pow(1.1, Math.max(0, stage - 1)) * (boss ? 2.0 : 1.0));
    const cans = boss ? 3 : 1;
    return {
        gold,
        cans,
        boss
    };
}
