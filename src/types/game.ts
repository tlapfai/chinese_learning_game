export type WorldId = 'p1' | 'p2' | 'p3';

export type GradeLevel = 'low' | 'mid' | 'high';

export type DistrictId =
  | 'campus'
  | 'market'
  | 'park'
  | 'civic'
  | 'ocean'
  | 'hk_island'
  | 'country_park'
  | 'new_territories'
  | 'macau';

export type CareerId =
  | 'police'
  | 'detective'
  | 'doctor'
  | 'firefighter'
  | 'postman'
  | 'chef'
  | 'pilot'
  | 'engineer'
  | 'driver'
  | 'banker'
  | 'librarian';

export type WardrobeSlot = 'hat' | 'cape' | 'acc' | 'outfit';
export type TransitMode = 'bus' | 'taxi';
export type MissionType = 'delivery' | 'radical_hunt' | 'taxi_clue' | 'typo_patrol';
export type VehicleCategory = 'land' | 'boat';
export type FactionId = 'book_club' | 'food_guild' | 'ocean_guard';
export type RadioChannelId = 'news' | 'riddle' | 'deals';
export type StationeryItemId = 'magnifier' | 'hourglass' | 'skip_pass' | 'anti_theft_pouch';
export type HornSoundId = 'classic' | 'melody' | 'bell';
export type InteriorSceneId = 'mtr' | 'tunnel' | 'mall' | 'prison';

// ===== STAGE B + GREATER BAY AREA TYPES =====
export type CivicProjectId =
  | 'civic_ped_bridge'
  | 'civic_school_park'
  | 'civic_ferris_wheel'
  | 'civic_luxury_prison'
  | 'civic_macau_shortcut';

export type HouseUpgradeId = 'multi_garage' | 'rooftop_garden' | 'trophy_room';
export type PetId = 'shiba' | 'cat' | 'parrot' | 'mini_dino';
export type DrivingTrailId = 'none' | 'stars' | 'rainbow' | 'neon' | 'sakura';
export type WeatherKind = 'clear' | 't3_rain';
export type FestivalMode = 'none' | 'cny' | 'midautumn' | 'dragonboat';

export type DiscoveryZoneId =
  | 'campus'
  | 'market'
  | 'park'
  | 'civic'
  | 'tsingyi'
  | 'cheklapkok_taio'
  | 'hk_island_park'
  | 'new_territories'
  | 'macau';

export type SpecialNpcKind =
  | 'informant'
  | 'traffic_warden'
  | 'lost_student'
  | 'riddle_master'
  | 'stray_pet'
  | 'tourist'
  | 'street_vendor'
  | 'road_worker'
  | 'cleaner'
  | 'tycoon'
  | 'rival_detective';

export interface OwnedPetState {
  id: PetId;
  level: number;
  happiness: number;
  hasCollar: boolean;
}

export interface SpecialNpcEntity {
  id: string;
  kind: SpecialNpcKind;
  name: string;
  icon: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  walkPhase: number;
  color: string;
  bubbleText: string | null;
  active: boolean;
  cooldownSec: number;
  petSpecies?: '花貓' | '柴犬' | '公園小猴';
  route?: { x: number; y: number }[];
  waypointIdx?: number;
  stoppedSec?: number;
  clearedUntil?: number;
  targetBuildingId?: string;
  clue?: string;
  itemName?: string;
}

export interface WorldCollectibleItem {
  id: string;
  label: string;
  icon: string;
  char?: string;
  word?: string;
  x: number;
  y: number;
  collected: boolean;
}

export interface WorldEnvState {
  dayTime: number; // 0..1 (0.22..0.62 day, 0.62..0.72 dusk, else night)
  weather: WeatherKind;
  festival: FestivalMode;
  rainCards: WorldCollectibleItem[];
  festivalItems: WorldCollectibleItem[];
}

export interface ParkingTicketAlert {
  active: boolean;
  vehicleUid: string;
  wardenX: number;
  wardenY: number;
  timeLeftSec: number;
  zoneName: string;
}

export interface RivalTreasureEvent {
  active: boolean;
  x: number;
  y: number;
  rivalX: number;
  rivalY: number;
  label: string;
}

export interface ActiveDeliveryStackItem {
  id: string;
  itemName: string;
  targetBuildingId: string;
  targetName: string;
  rewardCoins: number;
  timeLeftSec: number;
}

export type VehicleTypeId =
  | 'bike'
  | 'motorcycle'
  | 'sedan'
  | 'delivery_van'
  | 'ice_cream'
  | 'patrol_car'
  | 'ambulance'
  | 'school_bus'
  | 'taxi_cab'
  | 'ev_sport'
  | 'fire_truck'
  | 'speedboat'
  | 'fishing_boat'
  | 'tour_boat'
  // Collector HK Vehicles (Stage B)
  | 'hk_tram'
  | 'vintage_bus'
  | 'red_minibus'
  | 'luxury_yacht'
  | 'prop_plane'
  | 'helicopter';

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
  sideJobKind?: 'fire' | 'ambulance' | 'icecream';
  isCollector?: boolean;
  isAircraft?: boolean;
}

export interface VehicleCustomization {
  bodyColor?: string;
  speedLevel: number; // 0 or 1
  hornSound: HornSoundId;
}

export type PlayerRole = 'host' | 'guest';
export type MultiplayerMode = 'solo' | 'host' | 'guest';

export interface WorldVehicle {
  uid: string;
  typeId: VehicleTypeId;
  category: VehicleCategory;
  x: number;
  y: number;
  angle: number;
  speed: number;
  fuel: number; // 0..100 for land vehicles
  hp: number; // 0..100 condition
  jumpZ: number; // >0 while airborne off stunt ramp!
  jumpVelZ: number;
  district: DistrictId;
  spawnX: number;
  spawnY: number;
  savedHouseId?: string;
  custom?: VehicleCustomization;
  driverId?: PlayerRole | null;
  passengerId?: PlayerRole | null;
  dirtyUntil?: number;
  netTargetX?: number;
  netTargetY?: number;
  netTargetAngle?: number;
}

export interface RemotePlayerState {
  connected: boolean;
  role: PlayerRole;
  name: string;
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  facing: 1 | -1;
  angle: number;
  targetAngle: number;
  walkPhase: number;
  career: CareerId;
  equipped: EquippedGear;
  drivingVehicleUid: string | null;
  passengerVehicleUid: string | null;
  shieldActive: boolean;
  bubbleText: string | null;
  bubbleExpiresAt: number;
  ownedHouses: string[];
  savedHouseVehicles: SavedHouseVehicle[];
  activePetId?: PetId | null;
  activeTrail?: DrivingTrailId;
}

export interface SavedHouseVehicle {
  houseId: string;
  typeId: VehicleTypeId;
  slotIndex: number;
  custom?: VehicleCustomization;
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

export interface CurvedRoadDef {
  id: string;
  name: string;
  width: number;
  controlPoints: { x: number; y: number }[];
  sampledPoints: { x: number; y: number }[];
  closed?: boolean;
  isNarrowTrail?: boolean;
  isTramway?: boolean;
  color?: string;
}

export interface BridgeDef {
  id: string;
  name: string;
  x: number;
  y: number;
  w: number;
  h: number;
  axis: 'h' | 'v';
  deckHeight: number;
}

export interface NarrowTrailGate {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  label: string;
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
  | 'stationery'
  | 'gas_station'
  | 'auto_shop'
  | 'airport'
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
  | 'mtr'
  | 'tunnel'
  | 'mall'
  | 'prison_entry'
  | 'stadium'
  | 'convenience'
  | 'lookout'
  | 'campsite'
  | 'civic_board'
  | 'pet_shop'
  | 'gacha_kiosk'
  | 'school_donate'
  | 'dogman_club'
  | 'canada_match'
  | 'venetian_prime'
  | 'helipad'
  | 'ferry_booth'
  | 'toll_gate';

export type VoiceLang = 'yue-HK' | 'zh-TW';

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
  acquirablePrice?: number;
  factionId?: FactionId;
  interiorType?: InteriorSceneId;
  interiorLabel?: string;
  height?: number;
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
  jailedSec: number;
  cellSlot: number;
  patrol: { x: number; y: number }[];
  patrolIdx: number;
  taunt: string | null;
  tauntTimer: number;
  netTargetX?: number;
  netTargetY?: number;
}

export interface InspectorUnit {
  id: string;
  kind: 'car' | 'heli';
  x: number;
  y: number;
  z: number;
  angle: number;
  speed: number;
  flankOffsetAngle: number;
  lockTimerSec?: number;
}

export interface InspectorEntity {
  active: boolean;
  x: number;
  y: number;
  angle: number;
  speed: number;
  evadeTimerSec: number;
  units: InspectorUnit[];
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
  kind: 'sedan' | 'taxi' | 'bus' | 'tram';
  path?: { x: number; y: number }[];
  segIdx?: number;
  segT?: number;
  x?: number;
  y?: number;
  angle?: number;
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

// ===== STAGE 2 SANDBOX STRUCTURES =====
export interface OwnedShopState {
  buildingId: string;
  level: number; // 1 = acquired, 2 = renovated/upgraded
  pendingRent: number;
}

export interface GoldenRadicalDef {
  id: string;
  char: string;
  meaning: string;
  district: DistrictId;
  x: number;
  y: number;
}

export interface StuntRampDef {
  id: string;
  name: string;
  x: number;
  y: number;
  w: number;
  h: number;
  dir: 'east' | 'west' | 'north' | 'south';
  correctWord: string;
  wrongWord: string;
  signOffsetX: number;
  signOffsetY: number;
}

export interface FactionGraffitiDef {
  id: string;
  factionId: FactionId;
  district: DistrictId;
  x: number;
  y: number;
  corruptedWord: string;
  correctWord: string;
  wrongChar: string;
  correctChar: string;
  distractors: string[];
  hint: string;
}

export interface ActiveSideJob {
  kind: 'fire' | 'ambulance' | 'icecream';
  streak: number;
  targetBuildingId?: string;
  targetName: string;
  patientName?: string;
  symptom?: string;
  correctClinic?: '牙醫診所' | '眼科診所' | '內科診所';
  timeLeftSec?: number;
  prompt?: string;
}

export interface StreetRaceState {
  active: boolean;
  checkpointIdx: number;
  timeLeftSec: number;
  boostSec: number;
  checkpoints: {
    x: number;
    y: number;
    correctSide: 'top' | 'bottom';
    correctWord: string;
    wrongWord: string;
  }[];
}

export interface LostItemState {
  active: boolean;
  pickedUp: boolean;
  itemName: string;
  x: number;
  y: number;
  returnBuildingId: 'post_office' | 'police_station';
  timeLeftSec: number;
}

export interface FlightAnimState {
  active: boolean;
  fromName: string;
  toName: string;
  destBuildingId: string;
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  progress: number; // 0..1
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
  isCoreStageB?: boolean;
  shopPrice?: number;
  activeSkillName?: string;
  activeSkillIcon?: string;
  activeSkillDesc?: string;
  skillCooldownSec?: number;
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
  careerExp: Partial<Record<CareerId, number>>;
  ownedUniforms: CareerId[];
  soundOn: boolean;
  voiceLang: VoiceLang;
  unlockAllCareers: boolean;
  showDpad: boolean;
  equipped: EquippedGear;
  owned: string[];
  unlockedVehicles: VehicleTypeId[];
  vehicleCustoms: Partial<Record<VehicleTypeId, VehicleCustomization>>;
  ownedHouses: string[];
  houseUpgrades: Record<string, HouseUpgradeId[]>;
  savedHouseVehicles: SavedHouseVehicle[];
  ownedShops: Record<string, OwnedShopState>;
  inventory: Record<StationeryItemId, number>;
  skipPassBoughtToday: number;
  bankInterestFrac: number;
  factionRep: Record<FactionId, number>;
  cleanedGraffitiIds: string[];
  collectedRadicalIds: string[];
  claimedRadicalMilestones: number[];
  civicProjects: CivicProjectId[];
  schoolStage: number; // 0..3 (1=數碼圖書館, 2=室內運動場, 3=校園天文台)
  bridgeTollDividend: number;
  ownedPets: Record<string, OwnedPetState>;
  activePetId: PetId | null;
  gachaOwnedIds: string[];
  gachaShards: number;
  gachaPity: number;
  activeTrail: DrivingTrailId;
  discoveredZones: DiscoveryZoneId[];
  passportStamps: string[];
  festivalMode: FestivalMode;
  riddleBestStreak: number;
  collectorTitleUnlocked: boolean;
  chefMealsCount: number;
  whistleStars: number; // 0..5 polite inspector stars
  radioChannel: RadioChannelId;
  flashSaleBuildingId: string;
  mastery: Record<string, MasteryEntry>;
  completedMissionIds: string[];
  dogManTotalCorrect: number;
  dogManRecentIds: number[];
}

export interface MissionCompletionSummary {
  title: string;
  missionType: MissionType | 'quiz' | 'arrest' | 'sidejob' | 'event';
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
  passengerVehicleUid: string | null;
  shieldActive: boolean;
  bubbleText: string | null;
  bubbleExpiresAt: number;
  robberImmunitySec: number;
  safetyTipCooldown: number;
  recklessCount: number;
}

export interface NearbyPrompt {
  kind:
    | 'npc'
    | 'special_npc'
    | 'roadwork'
    | 'rain_card'
    | 'festival_item'
    | 'rival_chest'
    | 'building'
    | 'atm'
    | 'vehicle'
    | 'boat'
    | 'ride_passenger'
    | 'exit_passenger'
    | 'transit'
    | 'phone'
    | 'part'
    | 'graffiti'
    | 'lost_item'
    | 'race_invite'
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
  | { type: 'inspector_quiz' }
  | { type: 'transit_stop'; stopId: string; mode: TransitMode }
  | { type: 'ferry'; fromBuildingId: string }
  | { type: 'school_donate' }
  | { type: 'dogman_quiz' }
  | { type: 'canada_match' }
  | { type: 'venetian_prime' }
  | {
      type: 'robber_defense';
      robberName: string;
      whileDriving: boolean;
      question: QuizQuestion;
    }
  | {
      type: 'bank_crisis';
      crisisKind: 'cyber_attack' | 'collapse';
      pendingLost: number;
      wipedAll: boolean;
      bankBalance: number;
      question: QuizQuestion;
    }
  | { type: 'helipad' }
  | { type: 'typo_fix'; buildingId: string; target: TypoTarget }
  | { type: 'graffiti_clean'; graffiti: FactionGraffitiDef }
  | { type: 'radical_assemble'; mission: ActiveMission }
  | { type: 'mission_complete'; summary: MissionCompletionSummary }
  | { type: 'restaurant'; buildingId: string }
  | { type: 'shop_manage'; buildingId: string }
  | { type: 'auto_shop' }
  | { type: 'stationery_shop' }
  | { type: 'airport'; fromBuildingId: string }
  | { type: 'sidejob_fire'; buildingName: string; streak: number }
  | { type: 'sidejob_ambulance'; patientName: string; symptom: string; correctClinic: '牙醫診所' | '眼科診所' | '內科診所'; streak: number }
  | { type: 'sidejob_icecream'; streak: number }
  | { type: 'house'; houseId: string }
  | { type: 'interior'; scene: InteriorSceneId; entryBuildingId: string }
  | { type: 'civic_projects' }
  | { type: 'pet_shop' }
  | { type: 'gacha' }
  | { type: 'passport' }
  | {
      type: 'special_npc';
      npcKind: SpecialNpcKind | 'chef_meal' | 'doctor_care' | 'cny_riddle' | 'midautumn_lantern';
      npcId: string;
      npcName: string;
      extra?: Record<string, unknown>;
    }
  | { type: 'clothing_shop' }
  | { type: 'bank'; sourceName: string }
  | { type: 'garage' }
  | { type: 'career' }
  | { type: 'wardrobe' }
  | { type: 'pokedex' }
  | { type: 'parent' };
