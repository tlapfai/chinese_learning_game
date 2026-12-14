export type WorldId = 'p1' | 'p2' | 'p3';

export type CareerId =
  | 'detective'
  | 'chef'
  | 'driver'
  | 'firefighter'
  | 'banker'
  | 'police'
  | 'librarian'
  | 'pilot';

export type WardrobeSlot = 'hat' | 'cape' | 'acc' | 'outfit';
export type BuildingSlot = 'left' | 'right';
export type BuildingType = 'food' | 'flags' | 'hkfun';
export type TransitMode = 'mtr' | 'bus';
export type MissionSpecialType = 'alchemy' | 'monster' | 'stroke' | null;

export interface WorldMeta {
  id: WorldId;
  badge: string;
  shortLabel: string;
  title: string;
  skyTop: string;
  skyBottom: string;
  harbourTint: string;
}

export interface ZoneDef {
  id: number;
  col: number;
  row: number;
  name: string;
  street: string;
  reqStars: number;
  bg: string;
  accent: string;
}

export interface FoodItem {
  name: string;
  price: number;
  stamina: number;
  desc: string;
}

export interface BuildingDef {
  id: string;
  zone: number;
  slot: BuildingSlot;
  type: BuildingType;
  name: string;
  shortName: string;
  icon: string;
  roofColor: string;
  trimColor: string;
  menu?: FoodItem[];
}

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
  doorX: number;
  doorY: number;
}

export type PlacedBuilding = BuildingDef & Rect;

export interface MissionNpcDef {
  id: string;
  world: WorldId;
  zone: number;
  ox: number;
  oy: number;
  x: number;
  y: number;
  r: number;
  icon: string;
  label: string;
  title: string;
  bg: string;
  bankKey: string | null;
  specialType: MissionSpecialType;
}

export interface QuizOption {
  label: string;
  correct: boolean;
  mirror?: boolean;
}

export interface QuizQuestion {
  prompt: string;
  speak: string;
  trackChar?: string;
  answerSpeak: string;
  options: QuizOption[];
  flagCode?: string;
  subHint?: string;
  correctLabel?: string;
}

export type RawQuizTuple = [
  prompt: string,
  answer: string,
  distractors: string[],
  speak?: string,
  trackChar?: string,
  answerSpeak?: string,
];

export interface AlchemyItem {
  target: string;
  parts: [string, string];
  pool: [string, string, string, string];
  explain: string;
}

export interface MonsterItem {
  word: string;
  targetChar: string;
  fake: string;
  mirror: boolean;
  hint: string;
}

export interface StrokeItem {
  char: string;
  guide: string;
  strokeCount: number;
}

export interface FlagItem {
  code: string;
  name: string;
  region: string;
}

export interface CareerStyle {
  coat: string;
  trim: string;
  pants: string;
}

export interface CareerDef {
  id: CareerId;
  name: string;
  icon: string;
  reqClears: number;
  perk: string;
  style: CareerStyle;
}

export interface WardrobeItem {
  id: string;
  name: string;
  price: number;
  desc: string;
  color?: string;
  trim?: string;
}

export interface EquippedGear {
  hat: string;
  cape: string;
  acc: string;
  outfit: string;
}

export interface PokedexChar {
  char: string;
  tag: string;
  words: string;
  radical: string;
}

export interface MasteryEntry {
  level: number;
  wrong: number;
  seen: number;
}

export interface GameState {
  currentWorld: WorldId;
  stars: number;
  coins: number;
  bankBalance: number;
  bankLog: string[];
  stamina: number;
  totalClears: number;
  career: CareerId;
  soundOn: boolean;
  unlockAllZones: boolean;
  unlockAllCareers: boolean;
  showDpad: boolean;
  equipped: EquippedGear;
  owned: string[];
  mastery: Record<string, MasteryEntry>;
  completedMissions: string[];
}

export interface MissionCompletionSummary {
  missionId: string | null;
  title: string;
  isPerfect: boolean;
  starsEarned: number;
  baseCoins: number;
  perfectBonus: number;
  careerBonus: number;
  totalCoinsWon: number;
  interestEarned: number;
  interestRatePct: number;
  newlyUnlockedCareer: CareerDef | null;
  accidentEvent: {
    type: string;
    affectedLabels: string[];
    message: string;
  } | null;
  cashEvent: {
    kind: 'rob_all' | 'rob_half' | 'lucky_double';
    message: string;
  } | null;
}

export interface PlayerMotion {
  x: number;
  y: number;
  speed: number;
  facing: 1 | -1;
  targetX: number | null;
  targetY: number | null;
  pendingAction: (() => void) | null;
  walkPhase: number;
}

export interface VehicleEntity {
  type: 'taxi' | 'bus';
  axis: 'x' | 'y';
  fixed: number;
  pos: number;
  dir: 1 | -1;
  speed: number;
}

export interface TapRipple {
  x: number;
  y: number;
  r: number;
  alpha: number;
}

export type ActiveModal =
  | { type: 'none' }
  | {
      type: 'quiz';
      missionId: string | null;
      title: string;
      bg: string;
      questions: QuizQuestion[];
      mode: 'study' | 'fun';
    }
  | { type: 'alchemy'; missionId: string; title: string }
  | { type: 'stroke'; missionId: string; title: string }
  | { type: 'mission_complete'; summary: MissionCompletionSummary }
  | { type: 'hungry' }
  | { type: 'restaurant'; buildingId: string }
  | { type: 'transit_station'; mode: TransitMode; fromZone: number }
  | { type: 'transit_guide' }
  | { type: 'bank' }
  | { type: 'career' }
  | { type: 'wardrobe' }
  | { type: 'pokedex' }
  | { type: 'parent' };
