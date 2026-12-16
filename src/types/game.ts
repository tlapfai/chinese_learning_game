export type WorldId = 'p1' | 'p2' | 'p3';

export type GradeLevel = 'low' | 'mid' | 'high';

export type DistrictId = 'campus' | 'market' | 'park' | 'civic' | 'ocean';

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
export type TransitMode = 'bus' | 'taxi';
export type MissionType = 'delivery' | 'radical_hunt' | 'taxi_clue' | 'typo_patrol';

export type VehicleCategory = 'land' | 'boat';

export type VehicleTypeId =
  | 'bike'
  | 'sedan'
  | 'delivery_van'
  | 'ice_cream'
  | 'patrol_car'
  | 'school_bus'
  | 'taxi_cab'
  | 'ev_sport'
  | 'fire_truck'
  | 'speedboat'
  | 'fishing_boat'
  | 'tour_boat';

export interface VehicleCatalogItem {
  id: VehicleTypeId;
  category: VehicleCategory;
  name: string;
  icon: string;
  price: number;
  maxSpeed: number;
  turnRate: number;
  width: number;
  height: number;
  bodyColor: string;
  roofColor: string;
  accentColor: string;
  desc: string;
}

export interface WorldVehicle {
  uid: string;
  typeId: VehicleTypeId;
  category: VehicleCategory;
  x: number;
  y: number;
  angle: number;
  speed: number;
  district: DistrictId;
  spawnX: number;
  spawnY: number;
  savedHouseId?: string;
}

export interface SavedHouseVehicle {
  houseId: string;
  typeId: VehicleTypeId;
  slotIndex: number;
}

export interface DistrictDef {
  id: DistrictId;
  name: string;
  shortName: string;
  subtitle: string;
  groundColor: string;
  plazaColor: string;
  accentColor: string;
  bounds: { x: number; y: number; w: number; h: number };
}

export interface RoadLabelDef {
  name: string;
  x: number;
  y: number;
  orientation: 'h' | 'v';
}

export interface PierDef {
  id: string;
  name: string;
  x: number;
  y: number;
  w: number;
  h: number;
  disembarkX: number;
  disembarkY: number;
  boatSpotX: number;
  boatSpotY: number;
  side: 'mainland' | 'island';
}

export interface IslandDef {
  id: string;
  name: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface AtmDef {
  id: string;
  name: string;
  district: DistrictId;
  x: number;
  y: number;
}

export interface HouseParkingZone {
  x: number;
  y: number;
  w: number;
  h: number;
  slots: { x: number; y: number }[];
}

export interface HouseDef {
  id: string;
  buildingId: string;
  name: string;
  district: DistrictId;
  price: number;
  styleLabel: string;
  desc: string;
  hasParking: boolean;
  parkingZone?: HouseParkingZone;
}

export interface FoodItem {
  name: string;
  price: number;
  stamina: number;
  desc: string;
}

export type LandmarkKind =
  | 'school'
  | 'library'
  | 'park'
  | 'house'
  | 'bank'
  | 'food'
  | 'bakery'
  | 'bookstore'
  | 'flower'
  | 'pharmacy'
  | 'fruit'
  | 'clothing'
  | 'zoo'
  | 'botanical'
  | 'flags'
  | 'fire'
  | 'post'
  | 'police'
  | 'hospital'
  | 'bus_terminal'
  | 'garage'
  | 'museum'
  | 'lighthouse'
  | 'island_post';

export interface CityBuilding {
  id: string;
  name: string;
  shortSign: string;
  district: DistrictId;
  kind: LandmarkKind;
  x: number;
  y: number;
  w: number;
  h: number;
  doorX: number;
  doorY: number;
  roofColor: string;
  trimColor: string;
  signBg: string;
  icon: string;
  quizBankKey?: string;
  menu?: FoodItem[];
  houseId?: string;
}

export interface TransitStopDef {
  id: string;
  name: string;
  district: DistrictId;
  mode: TransitMode;
  x: number;
  y: number;
  roadX: number;
  roadY: number;
}

export interface PhoneBoothDef {
  id: string;
  district: DistrictId;
  x: number;
  y: number;
  label: string;
}

export interface CityNpcDef {
  id: string;
  name: string;
  role: string;
  district: DistrictId;
  x: number;
  y: number;
  icon: string;
  shirtColor: string;
  preferredMission: MissionType;
  greeting: string;
}

export interface PedestrianEntity {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  speed: number;
  shirtColor: string;
  hairColor: string;
  district: DistrictId;
  bubbleText: string | null;
  bubbleTimer: number;
  dodgeCooldown: number;
  walkPhase: number;
  waypointIdx: number;
  route: { x: number; y: number }[];
}

export interface RobberEntity {
  id: string;
  name: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  speed: number;
  walkPhase: number;
  cooldown: number;
  jailedSec: number; // > 0 means locked inside Police Station Prison Cell for 120s!
  cellSlot: number;
  patrol: { x: number; y: number }[];
  patrolIdx: number;
  taunt: string | null;
  tauntTimer: number;
}

export interface JailedRobberStatus {
  id: string;
  name: string;
  jailedSec: number;
}

export interface TrafficCarEntity {
  id: string;
  axis: 'h' | 'v';
  laneCoord: number;
  pos: number;
  dir: 1 | -1;
  speed: number;
  color: string;
  kind: 'sedan' | 'taxi' | 'bus';
}

export interface ScatteredPart {
  id: string;
  char: string;
  isTarget: boolean;
  collected: boolean;
  x: number;
  y: number;
}

export interface TypoTarget {
  buildingId: string;
  originalSign: string;
  corruptedSign: string;
  wrongChar: string;
  correctChar: string;
  distractors: string[];
  hint: string;
  fixed: boolean;
}

export interface ActiveMission {
  id: string;
  type: MissionType;
  grade: GradeLevel;
  title: string;
  brief: string;
  speakBrief: string;
  giverName: string;
  giverIcon: string;
  rewardCoins: number;
  rewardStars: number;
  timeLimitSec?: number;
  timeLeftSec?: number;
  targetBuildingId?: string;
  itemName?: string;
  passengerClue?: string;
  passengerPickedUp?: boolean;
  radicalTargetChar?: string;
  radicalRequired?: [string, string];
  radicalExplain?: string;
  radicalReturnBuildingId?: string;
  scatteredParts?: ScatteredPart[];
  readyToAssemble?: boolean;
  typoTargets?: TypoTarget[];
}

export interface AutoRideState {
  active: boolean;
  mode: TransitMode;
  destinationStopId: string;
  destinationName: string;
  waypoints: { x: number; y: number }[];
  waypointIdx: number;
  x: number;
  y: number;
  angle: number;
  speed: number;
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
  gradeLevel: GradeLevel;
  showGuideArrow: boolean;
  stars: number;
  honorLevel: number;
  coins: number;
  bankBalance: number;
  bankLog: string[];
  stamina: number;
  totalClears: number;
  arrestCount: number;
  career: CareerId;
  policeUniformOwned: boolean;
  soundOn: boolean;
  unlockAllCareers: boolean;
  showDpad: boolean;
  equipped: EquippedGear;
  owned: string[];
  unlockedVehicles: VehicleTypeId[];
  ownedHouses: string[];
  savedHouseVehicles: SavedHouseVehicle[];
  mastery: Record<string, MasteryEntry>;
  completedMissionIds: string[];
}

export interface MissionCompletionSummary {
  title: string;
  missionType: MissionType | 'quiz' | 'arrest';
  starsEarned: number;
  coinsEarned: number;
  interestEarned: number;
  interestRatePct: number;
  honorLevel: number;
  newlyUnlockedCareer: CareerDef | null;
  bonusNote?: string;
}

export interface PlayerState {
  x: number;
  y: number;
  facing: 1 | -1;
  angle: number;
  walkPhase: number;
  targetX: number | null;
  targetY: number | null;
  drivingVehicleUid: string | null;
  robberImmunitySec: number;
  safetyTipCooldown: number;
}

export interface NearbyPrompt {
  kind:
    | 'npc'
    | 'building'
    | 'atm'
    | 'vehicle'
    | 'boat'
    | 'transit'
    | 'phone'
    | 'part'
    | 'robber_arrest'
    | 'exit_car'
    | 'dock_boat';
  label: string;
  sublabel?: string;
  targetId: string;
}

export type ActiveModal =
  | { type: 'none' }
  | {
      type: 'quiz';
      title: string;
      bg: string;
      questions: QuizQuestion[];
      mode: 'study' | 'fun';
    }
  | { type: 'arrest_quiz'; robberId: string; robberName: string; question: QuizQuestion }
  | { type: 'transit_stop'; stopId: string; mode: TransitMode }
  | { type: 'typo_fix'; buildingId: string; target: TypoTarget }
  | { type: 'radical_assemble'; mission: ActiveMission }
  | { type: 'mission_complete'; summary: MissionCompletionSummary }
  | { type: 'restaurant'; buildingId: string }
  | { type: 'house'; houseId: string }
  | { type: 'clothing_shop' }
  | { type: 'bank'; sourceName: string }
  | { type: 'garage' }
  | { type: 'career' }
  | { type: 'wardrobe' }
  | { type: 'pokedex' }
  | { type: 'parent' };
