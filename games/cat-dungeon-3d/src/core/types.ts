export type HeroId = 'tank' | 'samurai' | 'healer' | 'archer' | 'cannon';

export type GuestId = 'chef' | 'pirate' | 'musician';

export type GamePhase =
  | 'GUEST_WHEEL'
  | 'WAVE_INTRO'
  | 'BATTLING'
  | 'STAGE_CLEAR'
  | 'DEFEAT';

export type UnitTeam = 'hero' | 'guest' | 'enemy';

export type HeroRole = 'tank' | 'melee' | 'healer' | 'sniper' | 'aoe';

export interface HeroConfig {
  id: HeroId;
  name: string;
  shortName: string;
  role: HeroRole;
  roleLabel: string;
  icon: string;
  skillName: string;
  skillDesc: string;
  color: string;
  accentColor: string;
  furColor: string;
  x: number;
  z: number;
  baseHp: number;
  baseAtk: number;
  baseDef: number;
  hpPerLv: number;
  atkPerLv: number;
  defPerLv: number;
  canHpBonus: number;
  canAtkBonus: number;
  canDefBonus: number;
  attackInterval: number;
  maxMp: number;
  mpPerAttack: number;
  mpPerHit: number;
  critChance: number;
}

export interface GuestConfig {
  id: GuestId;
  name: string;
  icon: string;
  shortDesc: string;
  desc: string;
  color: string;
  accentColor: string;
  wheelTargetDeg: number;
  actionInterval: number;
  goldBonusRate: number;
  mpRegenBonus: number;
  atkSpeedBonus: number;
}

export interface EnemyArchetype {
  key: string;
  name: string;
  icon: string;
  color: string;
  accentColor: string;
  isBoss: boolean;
  hpMul: number;
  atkMul: number;
  defMul: number;
  attackInterval: number;
  maxMp: number;
  radiusScale: number;
  skillName: string;
}

export interface HeroProgress {
  level: number;
  canBoosts: number;
}

export interface ComputedStats {
  maxHp: number;
  atk: number;
  def: number;
}

export interface UnitState {
  uid: string;
  team: UnitTeam;
  templateId: string;
  name: string;
  shortName: string;
  icon: string;
  color: string;
  accentColor: string;
  furColor: string;
  isBoss: boolean;
  radiusScale: number;
  x: number;
  z: number;
  homeX: number;
  homeZ: number;
  hp: number;
  maxHp: number;
  mp: number;
  maxMp: number;
  atk: number;
  def: number;
  attackInterval: number;
  attackTimer: number;
  alive: boolean;
  shieldTimer: number;
  atkBuffTimer: number;
  hitFlashTimer: number;
  attackAnimTimer: number;
  castAnimTimer: number;
  targetX: number;
  targetZ: number;
}

export interface ProjectileState {
  id: string;
  team: UnitTeam;
  kind: 'arrow' | 'cannon' | 'heal' | 'laser' | 'soup' | 'music' | 'slash';
  fromX: number;
  fromZ: number;
  toX: number;
  toZ: number;
  progress: number;
  duration: number;
  color: string;
  radius: number;
}

export type BattleEventKind =
  | 'damage'
  | 'crit'
  | 'heal'
  | 'revive'
  | 'skill'
  | 'shield'
  | 'buff'
  | 'ko'
  | 'boss_spawn'
  | 'wave_clear'
  | 'stage_clear'
  | 'defeat'
  | 'upgrade';

export interface BattleEvent {
  id: number;
  kind: BattleEventKind;
  x: number;
  z: number;
  text: string;
  color: string;
  unitUid?: string;
  isBoss?: boolean;
}

export interface StageReward {
  gold: number;
  baseGold: number;
  pirateBonusGold: number;
  cans: number;
  isBossStage: boolean;
}

export interface BattleSnapshot {
  phase: GamePhase;
  stage: number;
  wave: number;
  totalWaves: number;
  isBossStage: boolean;
  isBossWave: boolean;
  gold: number;
  cans: number;
  speedMultiplier: 1 | 2;
  userPaused: boolean;
  panelPaused: boolean;
  effectivePaused: boolean;
  activeGuestId: GuestId | null;
  marchOffset: number;
  waveBannerTimer: number;
  bossAlertTimer: number;
  heroes: UnitState[];
  guestUnit: UnitState | null;
  enemies: UnitState[];
  projectiles: ProjectileState[];
  heroProgress: Record<HeroId, HeroProgress>;
  lastReward: StageReward | null;
  highestStage: number;
}

export interface SaveData {
  version: number;
  stage: number;
  highestStage: number;
  gold: number;
  cans: number;
  heroProgress: Record<HeroId, HeroProgress>;
  soundMuted: boolean;
}
