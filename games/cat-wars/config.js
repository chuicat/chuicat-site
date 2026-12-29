/* ==========================================================================
   《貓咪戰 CAT WARS》— 獨立數值與關卡設定檔 (JSON-style Config)
   方便日後直接新增關卡、修改地形數值、追加新貓咪或替換頭像圖片！
   ========================================================================== */
window.CAT_WARS_CONFIG = {
  gridSize: 8,
  storageKey: 'chuicat_cat_wars_save_v1',

  /* 1. 地形資料 (Terrain Types)
     cost: 移動消耗步數 | avoid: 迴避加成(%) | def: 防禦減傷加成(%) | rangeBonus: 高地射程加成 */
  terrains: {
    0: {
      id: 'plain',
      name: '後巷平地',
      icon: '',
      passable: true,
      cost: 1,
      avoid: 0,
      def: 0,
      rangeBonus: 0,
      desc: '普通石屎地面，無地形加成'
    },
    1: {
      id: 'wall',
      name: '磚牆障礙',
      icon: '🧱',
      passable: false,
      cost: 99,
      avoid: 0,
      def: 0,
      rangeBonus: 0,
      desc: '不可通行嘅後巷磚牆，可用嚟卡位'
    },
    2: {
      id: 'box',
      name: '紙皮箱',
      icon: '📦',
      passable: true,
      cost: 1,
      avoid: 20,
      def: 20,
      rangeBonus: 0,
      desc: '貓咪最愛掩體：迴避 +20%、防禦 +20%'
    },
    3: {
      id: 'high',
      name: '冷氣機頂',
      icon: '❄️',
      passable: true,
      cost: 1,
      avoid: 5,
      def: 15,
      rangeBonus: 1,
      desc: '高地視野：防禦 +15%、攻擊射程 +1'
    },
    4: {
      id: 'puddle',
      name: '後巷水窪',
      icon: '💧',
      passable: true,
      cost: 2,
      avoid: -5,
      def: 0,
      rangeBonus: 0,
      desc: '貓咪最怕踩水：移動消耗 ×2、迴避 -5%'
    }
  },

  /* 2. 貓版精神指令 (SP System — 致敬機戰精神指令) */
  spirits: {
    fur: {
      id: 'fur',
      name: '炸毛',
      icon: '🔥',
      spCost: 20,
      badge: '熱血',
      desc: '下一次攻擊傷害 ×2！'
    },
    step: {
      id: 'step',
      name: '貓步',
      icon: '💨',
      spCost: 15,
      badge: '必閃',
      desc: '下次被攻擊時必定完全迴避！'
    },
    purr: {
      id: 'purr',
      name: '呼嚕咕嚕',
      icon: '💚',
      spCost: 20,
      badge: '根性',
      desc: '即時回復自身 50% 最大 HP！'
    },
    stare: {
      id: 'stare',
      name: '望住你',
      icon: '👁️',
      spCost: 15,
      badge: '必中',
      desc: '本回合攻擊無視對手迴避、100% 命中！'
    }
  },

  /* 3. 武器／招式資料 (Weapons & Support Skills) */
  weapons: {
    paw_combo: {
      id: 'paw_combo',
      name: '肉球連擊',
      icon: '🐾',
      type: 'attack',
      minRange: 1,
      maxRange: 1,
      power: 36,
      hitBonus: 10,
      fx: 'slash',
      desc: '高速近身肉球連環拍擊'
    },
    stare_beam: {
      id: 'stare_beam',
      name: '凝視射線',
      icon: '✨',
      type: 'attack',
      minRange: 1,
      maxRange: 2,
      power: 30,
      hitBonus: 12,
      fx: 'beam',
      desc: '中距離凌厲眼神壓迫（可站冷氣機頂變 3 格！）'
    },
    belly_slam: {
      id: 'belly_slam',
      name: '肥腩衝撞',
      icon: '💥',
      type: 'attack',
      minRange: 1,
      maxRange: 1,
      power: 42,
      hitBonus: 4,
      fx: 'impact',
      desc: '超重量級近身撞擊，威力驚人'
    },
    hiss_wave: {
      id: 'hiss_wave',
      name: '霸氣哈氣',
      icon: '😤',
      type: 'attack',
      minRange: 1,
      maxRange: 2,
      power: 26,
      hitBonus: 8,
      fx: 'beam',
      desc: '中距離重低音哈氣震波，可反擊 2 格敵人'
    },
    felt_slap: {
      id: 'felt_slap',
      name: '毛氈飛拍',
      icon: '🌟',
      type: 'attack',
      minRange: 1,
      maxRange: 2,
      power: 24,
      hitBonus: 10,
      fx: 'beam',
      desc: '輕巧中距離牽制攻擊'
    },
    open_can: {
      id: 'open_can',
      name: '開罐罐',
      icon: '🥫',
      type: 'heal',
      minRange: 1,
      maxRange: 2,
      healPower: 55,
      spRestore: 10,
      fx: 'heal',
      desc: '回復友軍 55 HP 並補充 10 SP！'
    },
    rat_bite: {
      id: 'rat_bite',
      name: '後巷偷咬',
      icon: '🦷',
      type: 'attack',
      minRange: 1,
      maxRange: 1,
      power: 28,
      hitBonus: 6,
      fx: 'slash',
      desc: '巷仔惡霸嘅敏捷偷襲'
    },
    alley_rush: {
      id: 'alley_rush',
      name: '惡霸衝鋒',
      icon: '💢',
      type: 'attack',
      minRange: 1,
      maxRange: 1,
      power: 35,
      hitBonus: 2,
      fx: 'impact',
      desc: '猛烈嘅街角撞擊'
    },
    fishbone_cannon: {
      id: 'fishbone_cannon',
      name: '魚骨連射',
      icon: '🦴',
      type: 'attack',
      minRange: 1,
      maxRange: 2,
      power: 39,
      hitBonus: 5,
      fx: 'beam',
      desc: '垃圾桶老大嘅中距離魚骨彈幕'
    }
  },

  /* 4. 關卡資料 (Stages — 8x8 香港後巷戰場，可自由擴充更多關卡) */
  stages: [
    {
      id: 'stage_1',
      name: '第 1 話：旺角後巷罐罐防衛戰',
      subtitle: '善用紙皮箱掩體、冷氣機高地同精神指令擊退巷仔惡霸！',
      /* 8x8 地形矩陣: 0=平地, 1=磚牆, 2=紙皮箱, 3=冷氣機頂, 4=水窪 */
      map: [
        [0, 0, 2, 0, 0, 3, 0, 0],
        [0, 1, 0, 0, 4, 0, 1, 0],
        [3, 0, 0, 2, 0, 0, 0, 0],
        [0, 0, 1, 0, 0, 1, 2, 0],
        [0, 2, 1, 0, 0, 1, 0, 0],
        [0, 0, 0, 4, 2, 0, 0, 3],
        [0, 1, 0, 0, 0, 0, 1, 0],
        [0, 0, 0, 2, 0, 0, 0, 0]
      ],
      /* 我方 3 隻貓咪 + 敵方 3 隻巷仔惡霸（已預留 avatarImg 圖片欄位，可隨時換圖） */
      units: [
        {
          id: 'p_naihuangbao',
          faction: 'player',
          name: '奶黃包',
          title: '高機動白貓主角',
          icon: '🐱',
          avatarImg: 'assets/naihuangbao_front.webp',
          accent: '#38bdf8',
          x: 2,
          y: 7,
          maxHp: 110,
          atk: 16,
          def: 14,
          eva: 24,
          move: 4,
          maxSp: 50,
          weapons: ['paw_combo', 'stare_beam'],
          spirits: ['fur', 'step', 'stare']
        },
        {
          id: 'p_orange',
          faction: 'player',
          name: '街角肥橘貓',
          title: '重裝肉盾前衛',
          icon: '🍊',
          avatarImg: 'assets/pearl_front.webp',
          accent: '#f97316',
          x: 4,
          y: 6,
          maxHp: 165,
          atk: 18,
          def: 23,
          eva: 10,
          move: 3,
          maxSp: 45,
          weapons: ['belly_slam', 'hiss_wave'],
          spirits: ['fur', 'purr', 'step']
        },
        {
          id: 'p_chuicat',
          faction: 'player',
          name: '隨貓隨影',
          title: '應援黃色毛氈貓',
          icon: '💛',
          avatarImg: 'assets/chuicat_front.webp',
          accent: '#facc15',
          x: 5,
          y: 7,
          maxHp: 100,
          atk: 12,
          def: 13,
          eva: 18,
          move: 3,
          maxSp: 60,
          weapons: ['felt_slap', 'open_can'],
          spirits: ['step', 'purr', 'stare']
        },
        {
          id: 'e_rat_1',
          faction: 'enemy',
          name: '巷仔惡霸・細佬',
          title: '敏捷後巷突擊兵',
          icon: '👹',
          avatarImg: '',
          accent: '#fb7185',
          x: 1,
          y: 0,
          maxHp: 90,
          atk: 12,
          def: 10,
          eva: 15,
          move: 3,
          maxSp: 0,
          weapons: ['rat_bite'],
          spirits: []
        },
        {
          id: 'e_rat_2',
          faction: 'enemy',
          name: '巷仔惡霸・打手',
          title: '街角硬漢惡霸',
          icon: '👹',
          avatarImg: '',
          accent: '#f43f5e',
          x: 6,
          y: 0,
          maxHp: 118,
          atk: 15,
          def: 14,
          eva: 10,
          move: 3,
          maxSp: 0,
          weapons: ['alley_rush'],
          spirits: []
        },
        {
          id: 'e_boss',
          faction: 'enemy',
          name: '巷仔惡霸・老大',
          title: '後巷頭目 BOSS',
          icon: '👺',
          avatarImg: '',
          accent: '#e11d48',
          x: 4,
          y: 0,
          maxHp: 150,
          atk: 17,
          def: 17,
          eva: 12,
          move: 2,
          maxSp: 0,
          weapons: ['fishbone_cannon'],
          spirits: []
        }
      ]
    }
  ]
};
