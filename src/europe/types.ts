import type { GradeLevel } from '../types/game';

export type TerrainType = 'sea' | 'coast' | 'plain' | 'forest' | 'mountain' | 'pass' | 'city';

/**
 * Simple, elementary-school-friendly Traditional Chinese unit types
 * mapped directly to Romance of the Three Kingdoms XI's 6 unit classes.
 */
export type EuropeUnitType =
  | 'bike'      // 單車兵 (槍兵) — 剋 跑車兵
  | 'van'       // 貨車兵 (戟兵) — 剋 單車兵
  | 'watergun'  // 水槍車 (弩兵) — 遠程 2 格無反擊
  | 'sportscar' // 跑車兵 (騎兵) — 剋 貨車兵，高機動
  | 'firetruck' // 消防車隊 (兵器) — 攻城雙倍
  | 'boat';     // 快艇船隊 (水軍) — 水域自動切換

export type AptitudeGrade = 'S' | 'A' | 'B' | 'C';

export type FacilityType =
  | 'market'   // 市場 (產金幣)
  | 'farm'     // 農場 (7月秋收產糧草)
  | 'barracks' // 訓練所 (徵募隊員)
  | 'smithy'   // 裝備工坊 (造單車/貨車/水槍車)
  | 'garage'   // 跑車車庫 (造跑車)
  | 'workshop' // 消防車廠 (造消防車隊)
  | 'shipyard' // 造船廠 (造快艇船隊)
  | 'mint'     // 造幣廠 (相鄰市場產量 +50%)
  | 'granary'  // 穀倉 (相鄰農場產量 +50%)
  | 'music'    // 軍樂台 (回復周圍友軍氣力)
  | 'drum'     // 太鼓台 (提升周圍友軍攻擊力)
  | 'tower';   // 防禦箭樓 (自動防護敵軍)

export type OfficerSkillId =
  | 'hegemon'       // 霸王
  | 'divine_plan'   // 神算
  | 'flying'        // 飛將
  | 'sprint'        // 疾馳
  | 'hundred_plans' // 百出
  | 'fire_god'      // 火神
  | 'water_god'     // 水神
  | 'diamond'       // 金剛
  | 'chain'         // 連環
  | 'capture'       // 捕縛
  | 'fame'          // 名聲
  | 'craftsman'     // 能吏
  | 'rich'          // 富豪
  | 'harvest'       // 米道
  | 'fortify'       // 築城
  | 'storm'         // 鬼門
  | 'breeder'       // 繁殖
  | 'shipwright'    // 造船
  | 'benevolence'   // 仁政
  | 'music'         // 奏樂
  | 'guard'         // 威壓
  | 'orator';       // 論客

export type DekadName = '上旬' | '中旬' | '下旬';

export type LandmarkStyle =
  | 'clocktower'
  | 'eiffel'
  | 'windmill'
  | 'colosseum'
  | 'parthenon'
  | 'castle'
  | 'chalet'
  | 'dome'
  | 'harbor'
  | 'cathedral';

export interface HexCoord {
  col: number;
  row: number;
}

export interface EuropeOfficer {
  id: string;
  name: string;        // Simple Chinese name: 小王, 小雲, 小龍, etc.
  title: string;       // Fun role title
  ldr: number;         // 統率 (defense & troop command)
  war: number;         // 武力 (attack & duel)
  int: number;         // 智力 (stratagems & quiz hint)
  pol: number;         // 政治 (domestic build & AP)
  chr: number;         // 魅力 (recruit, patrol, diplomacy)
  aptitude: Record<EuropeUnitType, AptitudeGrade>;
  skill: OfficerSkillId;
  factionId: string | null; // null = 在野官員 (free officer)
  cityId: string;           // current city location (even if free)
  inUnitId: string | null;  // currently deployed on map
  loyalty: number;          // 0-100
  acted: boolean;           // acted this turn
  shirtColor: string;
  hatColor: string;
  emoji: string;
}

export interface CountryCity {
  id: string;
  name: string;
  capital: string;
  flagCode: string;
  region: '西歐' | '南歐' | '中歐' | '北歐' | '東歐';
  col: number;
  row: number;
  landmark: LandmarkStyle;
  factionId: string | null; // null = 中立城市
  gold: number;
  food: number;
  troops: number;
  order: number;       // 治安 0-100
  defense: number;     // 城防 0-1000
  maxDefense: number;
  equip: Record<EuropeUnitType, number>;
}

export interface SandboxFacility {
  key: string;         // `${col},${row}`
  col: number;
  row: number;
  cityId: string;
  type: FacilityType;
  level: 1 | 2 | 3;    // Absorption merge upgrades Lv.1 -> Lv.2 -> Lv.3
}

export interface FieldUnit {
  id: string;
  factionId: string;
  mainOfficerId: string;
  subOfficerIds: string[]; // up to 2 sub-officers (skills stack!)
  unitType: EuropeUnitType;
  baseLandType: Exclude<EuropeUnitType, 'boat'>;
  col: number;
  row: number;
  troops: number;
  maxTroops: number;
  will: number;        // 氣力 0-120
  food: number;
  acted: boolean;
  movedThisTurn: boolean;
  confusedTurns: number;
  facing: number;      // radians
}

export interface EuropeFaction {
  id: string;
  name: string;
  color: string;
  accentColor: string;
  leaderOfficerId: string;
  isHuman: boolean;
  peerId: string | null; // PeerJS client id for online play
  playerSlot: number;    // 0..3 for humans, -1 for AI
  gradeLevel: GradeLevel;
  ap: number;
  maxAp: number;
  techPoints: number;    // P 點
  researchedTechs: string[];
  allies: Record<string, number>; // otherFactionId -> remaining turns
  defeated: boolean;
  quizzesAnswered: number;
  quizzesCorrect: number;
}

export interface TurnLogEntry {
  id: string;
  turn: number;
  text: string;
  tone: 'info' | 'good' | 'warn' | 'battle';
}

export interface VisualFxEvent {
  id: string;
  col: number;
  row: number;
  text: string;
  color: string;
  kind: 'hit' | 'crit' | 'fire' | 'heal' | 'capture' | 'build' | 'confuse';
  createdAt: number;
}

export type EuropePlayMode = 'solo' | 'hotseat' | 'peer_host' | 'peer_guest';

export interface EuropeGameState {
  year: number;
  month: number;
  dekadIndex: 0 | 1 | 2; // 0=上旬, 1=中旬, 2=下旬
  turnNumber: number;
  activeFactionIndex: number;
  factions: EuropeFaction[];
  cities: Record<string, CountryCity>;
  officers: Record<string, EuropeOfficer>;
  units: Record<string, FieldUnit>;
  facilities: Record<string, SandboxFacility>;
  fireHexes: Record<string, number>; // `${col},${row}` -> turns remaining
  logs: TurnLogEntry[];
  fxEvents: VisualFxEvent[];
  winnerFactionId: string | null;
  playMode: EuropePlayMode;
}

export interface UnitSpec {
  id: EuropeUnitType;
  name: string;
  emoji: string;
  roleDesc: string;
  counters: EuropeUnitType | 'city' | null;
  movePoints: number;
  rangeMin: number;
  rangeMax: number;
  baseAtk: number;
  baseDef: number;
  equipCostGold: number;
  equipBatch: number;
  vehicleModel: 'bicycle' | 'delivery_van' | 'ice_cream' | 'sports_car' | 'fire_truck' | 'speedboat';
}

export interface TacticSpec {
  id: string;
  name: string;
  unitType: EuropeUnitType;
  willCost: number;
  powerMult: number;
  minAptitude: AptitudeGrade;
  effect: 'normal' | 'confuse' | 'push' | 'aoe' | 'pierce' | 'siege' | 'duel_chance';
  desc: string;
}

export type StratagemId = 'fire' | 'confuse' | 'misinform' | 'ambush' | 'encourage';

export interface StratagemSpec {
  id: StratagemId;
  name: string;
  emoji: string;
  willCost: number;
  range: number;
  desc: string;
}

export interface FacilitySpec {
  id: FacilityType;
  name: string;
  emoji: string;
  goldCost: number;
  apCost: number;
  absorbable: boolean;
  color: string;
  desc: string;
}

export interface TechSpec {
  id: string;
  name: string;
  branch: '練兵' | '兵種' | '工程' | '內政';
  emoji: string;
  pCost: number;
  goldCost: number;
  desc: string;
}

export interface LobbyPlayerSlot {
  slot: number;
  peerId: string | null;
  name: string;
  countryId: string;
  gradeLevel: GradeLevel;
  color: string;
  ready: boolean;
  isHost: boolean;
}
