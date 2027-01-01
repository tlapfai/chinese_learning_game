import type {
  AptitudeGrade,
  CountryCity,
  EuropeOfficer,
  EuropeUnitType,
  FacilitySpec,
  FacilityType,
  LandmarkStyle,
  OfficerSkillId,
  StratagemId,
  StratagemSpec,
  TacticSpec,
  TechSpec,
  TerrainType,
  UnitSpec,
} from './types';

export const MAP_COLS = 36;
export const MAP_ROWS = 24;

/**
 * 36 x 24 Odd-R Hex Map of Real Europe
 * Legend:
 *  '~' = sea (海域，部隊進入自動切換為快艇船隊)
 *  '.' = plain (平原)
 *  'f' = forest (森林，單車兵加成＆可發動伏兵)
 *  '^' = mountain (高山，不可通行，如阿爾卑斯山／庇里牛斯山／喀爾巴阡山)
 *  '=' = pass (山口關卡，一夫當關防禦加成)
 */
const EUROPE_ASCII_MAP: readonly string[] = [
  '~~~~~~~~~~~~~~~~~~f^ff..ff..f~~~~~~~', // row 0  (Arctic / Northern Scandinavia)
  '~~~~~~~~~~~~~~~~f^ff..ff..fff..~~~~~', // row 1
  '~~~~~~~~~~~~~~~f^f...ff..f.fff...~~~', // row 2  (Norway / Sweden / Finland)
  '~~~~~~~~~~~~~~..^...f...~f.ff....f..', // row 3  NO(16,3) SE(21,3) FI(27,3)
  '~~~~~~~~~~~~~~..f...f...~~..ff...f..', // row 4
  '~~~~~~~~~~~~~~~....f....~~..f...f...', // row 5  (Baltic Sea between SE & FI)
  '~~~~~~~..~~~~~~~~..~~~..~~~~....f...', // row 6  (Scotland & Denmark)
  '~~~...~...~~~~~~~..~~~..~~~.f.......', // row 7  DK(17,7)
  '~~.....~....~~~~~..~~~~~~~ff........', // row 8  IE(4,8)
  '~~....~~.....~.....f......ff........', // row 9  GB(8,9) NL(14,9)
  '~~~..~~~.....~.....ff.....f.........', // row 10 DE(18,10) PL(25,10)
  '~~~~~~~~~...~.....fff....f..........', // row 11 UA(31,11)
  '~~~~~~~~~~~.......fff...f...........', // row 12 (English Channel south of GB) BE(12,12)
  '~~~~~~~...........ff..f....f........', // row 13 CZ(21,13)
  '~~~~~~~....f.....f^=^f....^=^.......', // row 14 FR(9,14), Alps north, Carpathians
  '~~~~~~~~...f....^=..=^...^=..^......', // row 15 CH(15,15) AT(20,15->16)
  '~~~~~~~~........^=^=^=..^.....^.....', // row 16 AT(20,16) RO(28,16)
  '~~~~~~~..^^=^^....=......=....=.....', // row 17 Pyrenees ^^=^^, Alps passes =
  '~~.......f...~...f..~~........f..~~~', // row 18 Iberia north, Italy north, Balkans
  '~.......f....~~~..f..~~.....f..~~~~~', // row 19 PT(3,19) ES(7,19) IT(18,19)
  '~......f....~~~~..f..~~~....f.~~~~~~', // row 20
  '~~.....f...~~~~~~....~~~...f...~~~~~', // row 21 GR(26,21)
  '~~~...f...~~~~~~~~..~~~~~..f..~~~~~~', // row 22 Mediterranean Sea
  '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~', // row 23
];

export interface CountrySeed {
  id: string;
  name: string;
  capital: string;
  flagCode: string;
  region: '西歐' | '南歐' | '中歐' | '北歐' | '東歐';
  col: number;
  row: number;
  landmark: LandmarkStyle;
  baseGold: number;
  baseFood: number;
  baseTroops: number;
}

/**
 * 20 Real European Countries (each functions as a City / 都市 in RTK11).
 * Verified minimum pairwise hex distance >= 3 so sandbox build rings stay clean.
 */
export const EUROPEAN_COUNTRIES: readonly CountrySeed[] = [
  // 西歐 (5)
  { id: 'gb', name: '英國', capital: '倫敦', flagCode: 'GB', region: '西歐', col: 8, row: 9, landmark: 'clocktower', baseGold: 1800, baseFood: 3800, baseTroops: 6000 },
  { id: 'ie', name: '愛爾蘭', capital: '都柏林', flagCode: 'IE', region: '西歐', col: 4, row: 8, landmark: 'harbor', baseGold: 1400, baseFood: 3400, baseTroops: 4500 },
  { id: 'fr', name: '法國', capital: '巴黎', flagCode: 'FR', region: '西歐', col: 9, row: 14, landmark: 'eiffel', baseGold: 2000, baseFood: 4200, baseTroops: 6500 },
  { id: 'nl', name: '荷蘭', capital: '阿姆斯特丹', flagCode: 'NL', region: '西歐', col: 14, row: 9, landmark: 'windmill', baseGold: 1900, baseFood: 3400, baseTroops: 5000 },
  { id: 'be', name: '比利時', capital: '布魯塞爾', flagCode: 'BE', region: '西歐', col: 12, row: 12, landmark: 'cathedral', baseGold: 1600, baseFood: 3200, baseTroops: 4800 },
  // 南歐 (4)
  { id: 'es', name: '西班牙', capital: '馬德里', flagCode: 'ES', region: '南歐', col: 7, row: 19, landmark: 'dome', baseGold: 1800, baseFood: 4000, baseTroops: 6000 },
  { id: 'pt', name: '葡萄牙', capital: '里斯本', flagCode: 'PT', region: '南歐', col: 3, row: 19, landmark: 'harbor', baseGold: 1500, baseFood: 3400, baseTroops: 4800 },
  { id: 'it', name: '義大利', capital: '羅馬', flagCode: 'IT', region: '南歐', col: 18, row: 19, landmark: 'colosseum', baseGold: 1900, baseFood: 4000, baseTroops: 6200 },
  { id: 'gr', name: '希臘', capital: '雅典', flagCode: 'GR', region: '南歐', col: 26, row: 21, landmark: 'parthenon', baseGold: 1600, baseFood: 3500, baseTroops: 5000 },
  // 中歐 (5)
  { id: 'de', name: '德國', capital: '柏林', flagCode: 'DE', region: '中歐', col: 18, row: 10, landmark: 'castle', baseGold: 2100, baseFood: 4200, baseTroops: 6800 },
  { id: 'ch', name: '瑞士', capital: '伯恩', flagCode: 'CH', region: '中歐', col: 15, row: 15, landmark: 'chalet', baseGold: 2000, baseFood: 3200, baseTroops: 5200 },
  { id: 'at', name: '奧地利', capital: '維也納', flagCode: 'AT', region: '中歐', col: 20, row: 16, landmark: 'castle', baseGold: 1700, baseFood: 3500, baseTroops: 5400 },
  { id: 'cz', name: '捷克', capital: '布拉格', flagCode: 'CZ', region: '中歐', col: 21, row: 13, landmark: 'cathedral', baseGold: 1600, baseFood: 3500, baseTroops: 5000 },
  { id: 'pl', name: '波蘭', capital: '華沙', flagCode: 'PL', region: '中歐', col: 25, row: 10, landmark: 'castle', baseGold: 1700, baseFood: 4200, baseTroops: 6000 },
  // 北歐 (4)
  { id: 'dk', name: '丹麥', capital: '哥本哈根', flagCode: 'DK', region: '北歐', col: 17, row: 7, landmark: 'harbor', baseGold: 1600, baseFood: 3300, baseTroops: 4800 },
  { id: 'no', name: '挪威', capital: '奧斯陸', flagCode: 'NO', region: '北歐', col: 16, row: 3, landmark: 'chalet', baseGold: 1700, baseFood: 3200, baseTroops: 5000 },
  { id: 'se', name: '瑞典', capital: '斯德哥爾摩', flagCode: 'SE', region: '北歐', col: 21, row: 3, landmark: 'harbor', baseGold: 1800, baseFood: 3600, baseTroops: 5500 },
  { id: 'fi', name: '芬蘭', capital: '赫爾辛基', flagCode: 'FI', region: '北歐', col: 27, row: 3, landmark: 'chalet', baseGold: 1600, baseFood: 3400, baseTroops: 4800 },
  // 東歐 (2)
  { id: 'ua', name: '烏克蘭', capital: '基輔', flagCode: 'UA', region: '東歐', col: 31, row: 11, landmark: 'dome', baseGold: 1700, baseFood: 5000, baseTroops: 6200 },
  { id: 'ro', name: '羅馬尼亞', capital: '布加勒斯特', flagCode: 'RO', region: '東歐', col: 28, row: 16, landmark: 'castle', baseGold: 1600, baseFood: 4000, baseTroops: 5200 },
];

const CITY_COORD_SET = new Map<string, CountrySeed>(
  EUROPEAN_COUNTRIES.map((c) => [`${c.col},${c.row}`, c])
);

/** Precomputed terrain grid [row][col] */
export const EUROPE_TERRAIN: TerrainType[][] = (() => {
  const grid: TerrainType[][] = [];
  for (let r = 0; r < MAP_ROWS; r++) {
    const rowStr = EUROPE_ASCII_MAP[r] ?? '~'.repeat(MAP_COLS);
    const rowArr: TerrainType[] = [];
    for (let c = 0; c < MAP_COLS; c++) {
      if (CITY_COORD_SET.has(`${c},${r}`)) {
        rowArr.push('city');
        continue;
      }
      const ch = rowStr[c] ?? '~';
      if (ch === '~') rowArr.push('sea');
      else if (ch === 'f') rowArr.push('forest');
      else if (ch === '^') rowArr.push('mountain');
      else if (ch === '=') rowArr.push('pass');
      else rowArr.push('plain');
    }
    grid.push(rowArr);
  }
  return grid;
})();

export function getTerrainAt(col: number, row: number): TerrainType {
  if (col < 0 || col >= MAP_COLS || row < 0 || row >= MAP_ROWS) return 'sea';
  return EUROPE_TERRAIN[row][col];
}

export function isLandTerrain(t: TerrainType): boolean {
  return t !== 'sea' && t !== 'mountain';
}

export function getCountrySeedAt(col: number, row: number): CountrySeed | undefined {
  return CITY_COORD_SET.get(`${col},${row}`);
}

/**
 * Simple, kid-friendly unit specs reusing existing 3D cute vehicles!
 */
export const UNIT_SPECS: Record<EuropeUnitType, UnitSpec> = {
  bike: {
    id: 'bike',
    name: '單車兵',
    emoji: '🚲',
    roleDesc: '剋跑車兵，森林裡更強！',
    counters: 'sportscar',
    movePoints: 5,
    rangeMin: 1,
    rangeMax: 1,
    baseAtk: 74,
    baseDef: 76,
    equipCostGold: 220,
    equipBatch: 1500,
    vehicleModel: 'bicycle',
  },
  van: {
    id: 'van',
    name: '貨車兵',
    emoji: '🚚',
    roleDesc: '剋單車兵，防禦高能橫掃！',
    counters: 'bike',
    movePoints: 5,
    rangeMin: 1,
    rangeMax: 1,
    baseAtk: 72,
    baseDef: 88,
    equipCostGold: 240,
    equipBatch: 1500,
    vehicleModel: 'delivery_van',
  },
  watergun: {
    id: 'watergun',
    name: '水槍車',
    emoji: '🍦',
    roleDesc: '遠程 2 格射擊不被反擊！',
    counters: null,
    movePoints: 4,
    rangeMin: 1,
    rangeMax: 2,
    baseAtk: 70,
    baseDef: 60,
    equipCostGold: 240,
    equipBatch: 1500,
    vehicleModel: 'ice_cream',
  },
  sportscar: {
    id: 'sportscar',
    name: '跑車兵',
    emoji: '🏎️',
    roleDesc: '剋貨車兵，速度最快易發起單挑！',
    counters: 'van',
    movePoints: 7,
    rangeMin: 1,
    rangeMax: 1,
    baseAtk: 88,
    baseDef: 70,
    equipCostGold: 300,
    equipBatch: 1500,
    vehicleModel: 'sports_car',
  },
  firetruck: {
    id: 'firetruck',
    name: '消防車隊',
    emoji: '🚒',
    roleDesc: '攻城與拆建築傷害雙倍！',
    counters: 'city',
    movePoints: 4,
    rangeMin: 1,
    rangeMax: 2,
    baseAtk: 92,
    baseDef: 78,
    equipCostGold: 350,
    equipBatch: 1500,
    vehicleModel: 'fire_truck',
  },
  boat: {
    id: 'boat',
    name: '快艇船隊',
    emoji: '🚤',
    roleDesc: '進入大海自動換船，跨海作戰！',
    counters: null,
    movePoints: 6,
    rangeMin: 1,
    rangeMax: 2,
    baseAtk: 78,
    baseDef: 74,
    equipCostGold: 280,
    equipBatch: 1500,
    vehicleModel: 'speedboat',
  },
};

export const LAND_UNIT_TYPES: Exclude<EuropeUnitType, 'boat'>[] = [
  'bike',
  'van',
  'watergun',
  'sportscar',
  'firetruck',
];

export const TACTICS_BY_UNIT: Record<EuropeUnitType, TacticSpec[]> = {
  bike: [
    { id: 'bike_thrust', name: '閃電突刺', unitType: 'bike', willCost: 15, powerMult: 1.35, minAptitude: 'B', effect: 'push', desc: '猛力推進並擊退對手' },
    { id: 'bike_spiral', name: '螺旋定身', unitType: 'bike', willCost: 20, powerMult: 1.45, minAptitude: 'A', effect: 'confuse', desc: '答對必令對手混亂暈眩 1 回合' },
    { id: 'bike_double', name: '二段衝刺', unitType: 'bike', willCost: 25, powerMult: 1.65, minAptitude: 'S', effect: 'pierce', desc: '超強雙重衝刺，威力驚人' },
  ],
  van: [
    { id: 'van_bear', name: '大盾撞擊', unitType: 'van', willCost: 15, powerMult: 1.32, minAptitude: 'B', effect: 'normal', desc: '穩健撞擊並拉近距離' },
    { id: 'van_sweep', name: '橫掃千軍', unitType: 'van', willCost: 20, powerMult: 1.4, minAptitude: 'A', effect: 'aoe', desc: '同時波及目標旁邊的敵軍' },
    { id: 'van_whirl', name: '大旋風', unitType: 'van', willCost: 25, powerMult: 1.55, minAptitude: 'S', effect: 'aoe', desc: '周圍所有敵軍一併擊退' },
  ],
  watergun: [
    { id: 'wg_fire', name: '煙火水柱', unitType: 'watergun', willCost: 15, powerMult: 1.35, minAptitude: 'B', effect: 'normal', desc: '2 格遠程噴射煙火水柱' },
    { id: 'wg_pierce', name: '貫穿水箭', unitType: 'watergun', willCost: 20, powerMult: 1.48, minAptitude: 'A', effect: 'pierce', desc: '強勁水柱遠程高傷害' },
    { id: 'wg_rain', name: '彩虹亂射', unitType: 'watergun', willCost: 25, powerMult: 1.52, minAptitude: 'S', effect: 'aoe', desc: '向目標與相鄰格降下彩虹水雨' },
  ],
  sportscar: [
    { id: 'sc_charge', name: '極速突擊', unitType: 'sportscar', willCost: 15, powerMult: 1.4, minAptitude: 'B', effect: 'duel_chance', desc: '高速衝鋒，有機會觸發單挑' },
    { id: 'sc_break', name: '閃電突破', unitType: 'sportscar', willCost: 20, powerMult: 1.52, minAptitude: 'A', effect: 'push', desc: '突破防線並擊退對手' },
    { id: 'sc_rush', name: '超音速突進', unitType: 'sportscar', willCost: 25, powerMult: 1.72, minAptitude: 'S', effect: 'duel_chance', desc: '最強跑車突進，威力爆表' },
  ],
  firetruck: [
    { id: 'ft_ram', name: '雲梯衝城', unitType: 'firetruck', willCost: 15, powerMult: 1.5, minAptitude: 'B', effect: 'siege', desc: '專拆都市城防與箭樓' },
    { id: 'ft_cannon', name: '高壓水砲', unitType: 'firetruck', willCost: 22, powerMult: 1.65, minAptitude: 'A', effect: 'siege', desc: '遠程 2 格重擊都市與部隊' },
    { id: 'ft_mega', name: '超級彩球砲', unitType: 'firetruck', willCost: 28, powerMult: 1.85, minAptitude: 'S', effect: 'aoe', desc: '範圍重擊敵城與周圍敵軍' },
  ],
  boat: [
    { id: 'bt_wave', name: '破浪衝擊', unitType: 'boat', willCost: 15, powerMult: 1.38, minAptitude: 'B', effect: 'normal', desc: '海上快艇高速撞擊' },
    { id: 'bt_fire', name: '海面煙火', unitType: 'boat', willCost: 20, powerMult: 1.5, minAptitude: 'A', effect: 'aoe', desc: '海上 2 格煙火齊發' },
    { id: 'bt_tsunami', name: '巨浪連擊', unitType: 'boat', willCost: 25, powerMult: 1.7, minAptitude: 'S', effect: 'aoe', desc: '豪華遊艇艦隊全力齊射' },
  ],
};

export const STRATAGEMS: Record<StratagemId, StratagemSpec> = {
  fire: {
    id: 'fire',
    name: '煙火火計',
    emoji: '🎇',
    willCost: 10,
    range: 2,
    desc: '在目標格施放煙火造成傷害並點燃 2 回合',
  },
  confuse: {
    id: 'confuse',
    name: '迷糊混亂',
    emoji: '💫',
    willCost: 15,
    range: 2,
    desc: '使敵軍暈頭轉向，2 回合無法行動與反擊',
  },
  misinform: {
    id: 'misinform',
    name: '假消息偽報',
    emoji: '📢',
    willCost: 15,
    range: 3,
    desc: '讓敵軍以為老家有急事而退後並大降氣力',
  },
  ambush: {
    id: 'ambush',
    name: '森林伏兵',
    emoji: '🌲',
    willCost: 12,
    range: 2,
    desc: '從森林發動奇襲！傷害高且令敵軍混亂',
  },
  encourage: {
    id: 'encourage',
    name: '加油鼓舞',
    emoji: '📣',
    willCost: 8,
    range: 2,
    desc: '幫自己或友軍回復 +30 氣力與少許隊員',
  },
};

export const FACILITY_SPECS: Record<FacilityType, FacilitySpec> = {
  market: {
    id: 'market',
    name: '市場',
    emoji: '🏪',
    goldCost: 200,
    apCost: 20,
    absorbable: true,
    color: '#f59e0b',
    desc: '每月上旬產金幣（相鄰同類可吸收升級 Lv.1→3）',
  },
  farm: {
    id: 'farm',
    name: '農場',
    emoji: '🌾',
    goldCost: 200,
    apCost: 20,
    absorbable: true,
    color: '#84cc16',
    desc: '每年 7 月秋收大量糧草（可吸收升級 Lv.1→3）',
  },
  mint: {
    id: 'mint',
    name: '造幣廠',
    emoji: '🏦',
    goldCost: 450,
    apCost: 25,
    absorbable: false,
    color: '#eab308',
    desc: '讓相鄰 6 格內的所有「市場」收入 +50%！',
  },
  granary: {
    id: 'granary',
    name: '穀倉',
    emoji: '🏚️',
    goldCost: 450,
    apCost: 25,
    absorbable: false,
    color: '#65a30d',
    desc: '讓相鄰 6 格內的所有「農場」糧收 +50%！',
  },
  barracks: {
    id: 'barracks',
    name: '訓練所',
    emoji: '🏟️',
    goldCost: 300,
    apCost: 20,
    absorbable: true,
    color: '#ef4444',
    desc: '提升城市徵募隊員的效率（Lv.1→3）',
  },
  smithy: {
    id: 'smithy',
    name: '裝備工坊',
    emoji: '🔧',
    goldCost: 300,
    apCost: 20,
    absorbable: true,
    color: '#3b82f6',
    desc: '提升單車兵／貨車兵／水槍車製造量',
  },
  garage: {
    id: 'garage',
    name: '跑車車庫',
    emoji: '🏎️',
    goldCost: 350,
    apCost: 20,
    absorbable: true,
    color: '#ec4899',
    desc: '提升跑車兵產量，極速出擊！',
  },
  workshop: {
    id: 'workshop',
    name: '消防車廠',
    emoji: '🚒',
    goldCost: 400,
    apCost: 25,
    absorbable: false,
    color: '#dc2626',
    desc: '提升消防車隊（攻城）產量與威力',
  },
  shipyard: {
    id: 'shipyard',
    name: '造船廠',
    emoji: '⚓',
    goldCost: 350,
    apCost: 20,
    absorbable: false,
    color: '#0284c7',
    desc: '提升快艇船隊產量，制霸歐洲海域',
  },
  music: {
    id: 'music',
    name: '軍樂台',
    emoji: '🎺',
    goldCost: 300,
    apCost: 20,
    absorbable: false,
    color: '#8b5cf6',
    desc: '每回合自動幫周圍 2 格內友軍回復 +12 氣力',
  },
  drum: {
    id: 'drum',
    name: '太鼓台',
    emoji: '🥁',
    goldCost: 320,
    apCost: 20,
    absorbable: false,
    color: '#f97316',
    desc: '周圍 2 格內友軍攻擊力 +20%！',
  },
  tower: {
    id: 'tower',
    name: '防禦箭樓',
    emoji: '🗼',
    goldCost: 350,
    apCost: 20,
    absorbable: false,
    color: '#475569',
    desc: '阻擋敵人前進，每回合自動射擊相鄰敵軍',
  },
};

export const TECH_TREE: TechSpec[] = [
  { id: 'drill_will', name: '精銳練兵', branch: '練兵', emoji: '💪', pCost: 150, goldCost: 400, desc: '全軍氣力上限由 100 提升至 120' },
  { id: 'bike_turbo', name: '超級單車', branch: '兵種', emoji: '🚲', pCost: 150, goldCost: 450, desc: '單車兵攻擊力 +18%、移動 +1' },
  { id: 'car_turbo', name: '渦輪跑車', branch: '兵種', emoji: '🏎️', pCost: 180, goldCost: 500, desc: '跑車兵攻擊力 +18%、移動 +1' },
  { id: 'van_shield', name: '鋼鐵貨車', branch: '兵種', emoji: '🚚', pCost: 160, goldCost: 450, desc: '貨車兵與水槍車防禦力 +22%' },
  { id: 'siege_master', name: '超級雲梯', branch: '工程', emoji: '🚒', pCost: 200, goldCost: 550, desc: '消防車隊攻城與建築傷害再 +30%' },
  { id: 'navy_master', name: '豪華遊艇', branch: '工程', emoji: '🚤', pCost: 160, goldCost: 450, desc: '快艇船隊海上移動 +1、攻防 +20%' },
  { id: 'trade_boom', name: '歐盟商業', branch: '內政', emoji: '🪙', pCost: 150, goldCost: 400, desc: '全勢力市場金幣收入永久 +25%' },
  { id: 'harvest_boom', name: '黃金豐收', branch: '內政', emoji: '🌾', pCost: 150, goldCost: 400, desc: '全勢力農場糧草收成永久 +25%' },
];

export const OFFICER_SKILLS: Record<OfficerSkillId, { name: string; desc: string; badge: string }> = {
  hegemon: { name: '霸王', desc: '所有兵種戰法答對必暴擊＋額外傷害', badge: '👑' },
  divine_plan: { name: '神算', desc: '智力高於對手時計略必中，且免疫混亂', badge: '🧠' },
  flying: { name: '飛將', desc: '無視敵軍阻擋（ZOC），武力壓制必暴擊', badge: '🦅' },
  sprint: { name: '疾馳', desc: '跑車兵攻擊時令對手混亂 1 回合', badge: '⚡' },
  hundred_plans: { name: '百出', desc: '所有計略消耗氣力固定只需 1 點', badge: '📜' },
  fire_god: { name: '火神', desc: '煙火火計傷害雙倍，且免疫火計', badge: '🔥' },
  water_god: { name: '水神', desc: '海上快艇船隊戰法必暴擊', badge: '🌊' },
  diamond: { name: '金剛', desc: '受到低傷害時大幅減傷，守城超強', badge: '🛡️' },
  chain: { name: '連環', desc: '計略命中時同時波及相鄰一格敵軍', badge: '🔗' },
  capture: { name: '捕縛', desc: '擊退敵隊時必定成功邀請對方官員加入', badge: '🤝' },
  fame: { name: '名聲', desc: '徵募隊員數量 +50%', badge: '🌟' },
  craftsman: { name: '能吏', desc: '製造載具裝備產量 +50%', badge: '🔧' },
  rich: { name: '富豪', desc: '每月上旬所在城市額外獲得 +250 金幣', badge: '💰' },
  harvest: { name: '米道', desc: '每年 7 月秋收所在城市額外 +800 糧草', badge: '🌾' },
  fortify: { name: '築城', desc: '建造設施省金幣，且修復城防雙倍', badge: '🏰' },
  storm: { name: '鬼門', desc: '煙火火計範圍擴大並附帶額外衝擊', badge: '⛈️' },
  breeder: { name: '繁殖', desc: '製造跑車兵產量雙倍', badge: '🏎️' },
  shipwright: { name: '造船', desc: '製造快艇船隊產量雙倍', badge: '⛵' },
  benevolence: { name: '仁政', desc: '同城官員忠誠度每回合自動回復', badge: '💚' },
  music: { name: '奏樂', desc: '每回合自動幫自己與周圍友軍 +10 氣力', badge: '🎵' },
  guard: { name: '威壓', desc: '巡查效果 +50%，防止搗蛋小偷出現', badge: '🚔' },
  orator: { name: '論客', desc: '外交同盟與勸降成功率大幅提高', badge: '🗣️' },
};

interface OfficerSeed {
  id: string;
  name: string;
  title: string;
  ldr: number;
  war: number;
  int: number;
  pol: number;
  chr: number;
  apt: [AptitudeGrade, AptitudeGrade, AptitudeGrade, AptitudeGrade, AptitudeGrade, AptitudeGrade]; // bike, van, watergun, sportscar, firetruck, boat
  skill: OfficerSkillId;
  homeCityId: string;
  shirtColor: string;
  hatColor: string;
  emoji: string;
}

/**
 * 36 Newly Invented Simple-Traditional-Chinese-Name Officers!
 * Easy to recognize and read for primary school students.
 */
export const OFFICER_SEEDS: readonly OfficerSeed[] = [
  { id: 'off_wang', name: '小王', title: '全能小領袖', ldr: 94, war: 92, int: 85, pol: 86, chr: 95, apt: ['S', 'S', 'A', 'S', 'A', 'A'], skill: 'hegemon', homeCityId: 'fr', shirtColor: '#2563eb', hatColor: '#f59e0b', emoji: '👑' },
  { id: 'off_yun', name: '小雲', title: '首席小軍師', ldr: 86, war: 58, int: 98, pol: 94, chr: 90, apt: ['A', 'A', 'S', 'B', 'S', 'A'], skill: 'divine_plan', homeCityId: 'fr', shirtColor: '#38bdf8', hatColor: '#ffffff', emoji: '☁️' },
  { id: 'off_long', name: '小龍', title: '無敵先鋒', ldr: 92, war: 98, int: 62, pol: 55, chr: 78, apt: ['S', 'A', 'B', 'S', 'A', 'B'], skill: 'flying', homeCityId: 'de', shirtColor: '#dc2626', hatColor: '#facc15', emoji: '🐉' },
  { id: 'off_feng', name: '小風', title: '跑車飛將', ldr: 88, war: 91, int: 74, pol: 66, chr: 82, apt: ['A', 'B', 'B', 'S', 'B', 'A'], skill: 'sprint', homeCityId: 'de', shirtColor: '#10b981', hatColor: '#064e3b', emoji: '💨' },
  { id: 'off_xing', name: '小星', title: '妙計小軍師', ldr: 82, war: 60, int: 95, pol: 88, chr: 85, apt: ['B', 'A', 'S', 'B', 'A', 'A'], skill: 'hundred_plans', homeCityId: 'gb', shirtColor: '#6366f1', hatColor: '#fde047', emoji: '⭐' },
  { id: 'off_huo', name: '小火', title: '煙火大師', ldr: 89, war: 84, int: 93, pol: 82, chr: 88, apt: ['A', 'A', 'S', 'A', 'S', 'S'], skill: 'fire_god', homeCityId: 'it', shirtColor: '#f97316', hatColor: '#991b1b', emoji: '🔥' },
  { id: 'off_shui', name: '小水', title: '航海船長', ldr: 88, war: 86, int: 80, pol: 76, chr: 84, apt: ['A', 'A', 'A', 'B', 'A', 'S'], skill: 'water_god', homeCityId: 'gb', shirtColor: '#0284c7', hatColor: '#bae6fd', emoji: '🌊' },
  { id: 'off_shan', name: '小山', title: '鋼鐵守衛', ldr: 93, war: 88, int: 70, pol: 72, chr: 80, apt: ['A', 'S', 'B', 'A', 'A', 'B'], skill: 'diamond', homeCityId: 'es', shirtColor: '#78716c', hatColor: '#44403c', emoji: '⛰️' },
  { id: 'off_yue', name: '小月', title: '連鎖軍師', ldr: 80, war: 64, int: 94, pol: 86, chr: 87, apt: ['B', 'A', 'S', 'B', 'A', 'A'], skill: 'chain', homeCityId: 'it', shirtColor: '#a855f7', hatColor: '#fef08a', emoji: '🌙' },
  { id: 'off_jin', name: '小金', title: '招賢達人', ldr: 85, war: 87, int: 78, pol: 75, chr: 89, apt: ['S', 'A', 'A', 'A', 'B', 'A'], skill: 'capture', homeCityId: 'es', shirtColor: '#eab308', hatColor: '#713f12', emoji: '✨' },
  { id: 'off_hua', name: '小花', title: '親善大使', ldr: 76, war: 65, int: 82, pol: 88, chr: 96, apt: ['A', 'A', 'A', 'B', 'B', 'A'], skill: 'fame', homeCityId: 'nl', shirtColor: '#ec4899', hatColor: '#fbcfe8', emoji: '🌸' },
  { id: 'off_mu', name: '小木', title: '巧手工匠', ldr: 78, war: 72, int: 84, pol: 93, chr: 82, apt: ['A', 'S', 'A', 'B', 'S', 'A'], skill: 'craftsman', homeCityId: 'pl', shirtColor: '#16a34a', hatColor: '#854d0e', emoji: '🪵' },
  { id: 'off_daming', name: '大明', title: '理財大臣', ldr: 74, war: 60, int: 86, pol: 96, chr: 90, apt: ['B', 'A', 'A', 'B', 'A', 'A'], skill: 'rich', homeCityId: 'ch', shirtColor: '#f59e0b', hatColor: '#1e3a8a', emoji: '🪙' },
  { id: 'off_yu', name: '小雨', title: '農業博士', ldr: 72, war: 58, int: 84, pol: 94, chr: 88, apt: ['B', 'A', 'A', 'B', 'B', 'A'], skill: 'harvest', homeCityId: 'ua', shirtColor: '#06b6d4', hatColor: '#ecfeff', emoji: '🌧️' },
  { id: 'off_shi', name: '小石', title: '築城達人', ldr: 86, war: 78, int: 76, pol: 90, chr: 76, apt: ['A', 'S', 'B', 'B', 'S', 'B'], skill: 'fortify', homeCityId: 'at', shirtColor: '#64748b', hatColor: '#cbd5e1', emoji: '🪨' },
  { id: 'off_tian', name: '小天', title: '氣象軍師', ldr: 81, war: 68, int: 92, pol: 80, chr: 84, apt: ['B', 'B', 'S', 'A', 'A', 'A'], skill: 'storm', homeCityId: 'gr', shirtColor: '#0ea5e9', hatColor: '#fef08a', emoji: '☀️' },
  { id: 'off_ma', name: '小馬', title: '跑車教練', ldr: 84, war: 89, int: 70, pol: 76, chr: 82, apt: ['A', 'B', 'B', 'S', 'B', 'B'], skill: 'breeder', homeCityId: 'pl', shirtColor: '#b45309', hatColor: '#fde68a', emoji: '🐴' },
  { id: 'off_yu2', name: '小魚', title: '造船師傅', ldr: 82, war: 76, int: 80, pol: 85, chr: 80, apt: ['B', 'A', 'A', 'B', 'A', 'S'], skill: 'shipwright', homeCityId: 'se', shirtColor: '#0891b2', hatColor: '#67e8f9', emoji: '🐟' },
  { id: 'off_cao', name: '小草', title: '愛心班長', ldr: 75, war: 62, int: 82, pol: 89, chr: 94, apt: ['A', 'A', 'A', 'B', 'B', 'A'], skill: 'benevolence', homeCityId: 'ie', shirtColor: '#22c55e', hatColor: '#dcfce7', emoji: '🌿' },
  { id: 'off_le', name: '小樂', title: '鼓舞樂手', ldr: 76, war: 66, int: 83, pol: 84, chr: 92, apt: ['A', 'A', 'A', 'A', 'B', 'A'], skill: 'music', homeCityId: 'at', shirtColor: '#f43f5e', hatColor: '#ffe4e6', emoji: '🎵' },
  { id: 'off_an', name: '小安', title: '治安隊長', ldr: 87, war: 85, int: 76, pol: 82, chr: 84, apt: ['S', 'S', 'A', 'A', 'B', 'B'], skill: 'guard', homeCityId: 'be', shirtColor: '#1d4ed8', hatColor: '#1e293b', emoji: '🛡️' },
  { id: 'off_zhi', name: '小智', title: '外交使者', ldr: 78, war: 64, int: 91, pol: 92, chr: 93, apt: ['B', 'A', 'S', 'B', 'A', 'A'], skill: 'orator', homeCityId: 'cz', shirtColor: '#7c3aed', hatColor: '#ede9fe', emoji: '💡' },
  // 14 Additional Simple-Name Officers spread across Europe (many start as 在野官員 ready to recruit!)
  { id: 'off_xue', name: '小雪', title: '北歐雪將', ldr: 85, war: 83, int: 80, pol: 78, chr: 86, apt: ['S', 'A', 'A', 'A', 'B', 'S'], skill: 'diamond', homeCityId: 'no', shirtColor: '#e0f2fe', hatColor: '#0284c7', emoji: '❄️' },
  { id: 'off_hai', name: '小海', title: '北海舵手', ldr: 84, war: 81, int: 78, pol: 76, chr: 82, apt: ['A', 'A', 'A', 'B', 'A', 'S'], skill: 'water_god', homeCityId: 'dk', shirtColor: '#0369a1', hatColor: '#f8fafc', emoji: '⚓' },
  { id: 'off_bai', name: '小白', title: '單車快手', ldr: 82, war: 86, int: 72, pol: 70, chr: 80, apt: ['S', 'A', 'B', 'A', 'B', 'B'], skill: 'flying', homeCityId: 'fi', shirtColor: '#f1f5f9', hatColor: '#334155', emoji: '🚲' },
  { id: 'off_hong', name: '小紅', title: '消防隊長', ldr: 85, war: 84, int: 77, pol: 81, chr: 83, apt: ['A', 'A', 'A', 'B', 'S', 'A'], skill: 'fire_god', homeCityId: 'pt', shirtColor: '#ef4444', hatColor: '#fef08a', emoji: '🚒' },
  { id: 'off_lan', name: '小藍', title: '水槍射手', ldr: 80, war: 79, int: 84, pol: 79, chr: 81, apt: ['A', 'B', 'S', 'B', 'A', 'A'], skill: 'hundred_plans', homeCityId: 'gr', shirtColor: '#3b82f6', hatColor: '#dbeafe', emoji: '💧' },
  { id: 'off_qing', name: '小青', title: '森林奇兵', ldr: 83, war: 85, int: 81, pol: 74, chr: 79, apt: ['S', 'A', 'A', 'A', 'B', 'B'], skill: 'sprint', homeCityId: 'ro', shirtColor: '#14b8a6', hatColor: '#0f766e', emoji: '🌲' },
  { id: 'off_yang', name: '小陽', title: '陽光隊長', ldr: 86, war: 82, int: 82, pol: 85, chr: 91, apt: ['A', 'S', 'A', 'A', 'A', 'A'], skill: 'fame', homeCityId: 'es', shirtColor: '#fbbf24', hatColor: '#ea580c', emoji: '🌞' },
  { id: 'off_guang', name: '小光', title: '閃電騎士', ldr: 84, war: 88, int: 74, pol: 72, chr: 83, apt: ['A', 'B', 'A', 'S', 'B', 'B'], skill: 'sprint', homeCityId: 'fr', shirtColor: '#fde047', hatColor: '#1e293b', emoji: '⚡' },
  { id: 'off_mei', name: '小美', title: '美術小才女', ldr: 75, war: 66, int: 86, pol: 90, chr: 95, apt: ['A', 'A', 'S', 'B', 'B', 'A'], skill: 'music', homeCityId: 'it', shirtColor: '#f472b6', hatColor: '#831843', emoji: '🎨' },
  { id: 'off_li', name: '小力', title: '大力貨車手', ldr: 86, war: 90, int: 65, pol: 70, chr: 78, apt: ['A', 'S', 'B', 'A', 'S', 'B'], skill: 'diamond', homeCityId: 'de', shirtColor: '#ea580c', hatColor: '#431407', emoji: '💪' },
  { id: 'off_niao', name: '小鳥', title: '偵察快遞', ldr: 79, war: 78, int: 85, pol: 78, chr: 82, apt: ['A', 'B', 'S', 'S', 'B', 'A'], skill: 'chain', homeCityId: 'gb', shirtColor: '#38bdf8', hatColor: '#0369a1', emoji: '🐦' },
  { id: 'off_yang2', name: '小羊', title: '和平管家', ldr: 74, war: 62, int: 81, pol: 91, chr: 90, apt: ['B', 'A', 'A', 'B', 'A', 'A'], skill: 'harvest', homeCityId: 'ch', shirtColor: '#fef9c3', hatColor: '#65a30d', emoji: '🐑' },
  { id: 'off_abao', name: '阿寶', title: '尋寶小天才', ldr: 81, war: 80, int: 84, pol: 86, chr: 89, apt: ['A', 'A', 'A', 'A', 'A', 'A'], skill: 'rich', homeCityId: 'nl', shirtColor: '#fb923c', hatColor: '#1d4ed8', emoji: '🎒' },
  { id: 'off_awen', name: '阿文', title: '漢字小博士', ldr: 80, war: 68, int: 93, pol: 91, chr: 88, apt: ['B', 'A', 'S', 'B', 'A', 'A'], skill: 'orator', homeCityId: 'ua', shirtColor: '#4f46e5', hatColor: '#fef08a', emoji: '📖' },
];

export const FACTION_PRESET_COLORS = [
  { color: '#2563eb', accent: '#93c5fd', label: '皇家藍' },
  { color: '#dc2626', accent: '#fca5a5', label: '火焰紅' },
  { color: '#16a34a', accent: '#86efac', label: '翡翠綠' },
  { color: '#9333ea', accent: '#d8b4fe', label: '星空紫' },
  { color: '#ea580c', accent: '#fdba74', label: '陽光橙' },
  { color: '#0891b2', accent: '#67e8f9', label: '海洋青' },
];

export const RECOMMENDED_START_COUNTRIES = ['fr', 'de', 'gb', 'it', 'es', 'pl'];

export function buildInitialCities(): Record<string, CountryCity> {
  const cities: Record<string, CountryCity> = {};
  for (const seed of EUROPEAN_COUNTRIES) {
    cities[seed.id] = {
      id: seed.id,
      name: seed.name,
      capital: seed.capital,
      flagCode: seed.flagCode,
      region: seed.region,
      col: seed.col,
      row: seed.row,
      landmark: seed.landmark,
      factionId: null,
      gold: seed.baseGold,
      food: seed.baseFood,
      troops: seed.baseTroops,
      order: 90,
      defense: 600,
      maxDefense: 600,
      equip: {
        bike: 3000,
        van: 3000,
        watergun: 2500,
        sportscar: 2500,
        firetruck: 1500,
        boat: 3000,
      },
    };
  }
  return cities;
}

export function buildInitialOfficers(): Record<string, EuropeOfficer> {
  const map: Record<string, EuropeOfficer> = {};
  for (const s of OFFICER_SEEDS) {
    map[s.id] = {
      id: s.id,
      name: s.name,
      title: s.title,
      ldr: s.ldr,
      war: s.war,
      int: s.int,
      pol: s.pol,
      chr: s.chr,
      aptitude: {
        bike: s.apt[0],
        van: s.apt[1],
        watergun: s.apt[2],
        sportscar: s.apt[3],
        firetruck: s.apt[4],
        boat: s.apt[5],
      },
      skill: s.skill,
      factionId: null,
      cityId: s.homeCityId,
      inUnitId: null,
      loyalty: 95,
      acted: false,
      shirtColor: s.shirtColor,
      hatColor: s.hatColor,
      emoji: s.emoji,
    };
  }
  return map;
}
