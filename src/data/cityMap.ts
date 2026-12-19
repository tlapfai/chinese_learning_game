import type {
  AtmDef,
  BridgeDef,
  CityBuilding,
  CityNpcDef,
  CurvedRoadDef,
  DistrictDef,
  DistrictId,
  HouseDef,
  IslandDef,
  NarrowTrailGate,
  PhoneBoothDef,
  PierDef,
  RoadLabelDef,
  TransitStopDef,
} from '../types/game';

export const WORLD_W = 6300;
export const WORLD_H = 3200;

export const COASTLINE_X = 2746;
export const SEA_START_X = 2960;

// Classic Kowloon core arterials (kept clean & intact, now connected to rich curved highways!)
export const H_ROADS = [100, 550, 1000, 1450, 1900] as const;
export const V_ROADS = [100, 750, 1400, 2050, 2700] as const;

export const MAIN_ROAD_W = 92;
export const SUB_ROAD_W = 72;

export const ROUNDABOUT = {
  x: 2050,
  y: 1450,
  outerR: 112,
  innerR: 46,
};

export const PARK_LAKE = {
  x: 840,
  y: 1100,
  w: 455,
  h: 250,
};

// Shing Mun Reservoir in Country Park (SW zone)
export const RESERVOIR_LAKE = {
  x: 290,
  y: 2310,
  w: 580,
  h: 390,
};

// Victoria Harbour Channel dividing Kowloon (north) & HK Island (south)
export const VICTORIA_HARBOUR = {
  x: 1480,
  y: 1975,
  w: 1900,
  h: 190,
};

export const PRISON_CELL = {
  x: 1736,
  y: 1082,
  w: 152,
  h: 122,
  slots: [
    { x: 1780, y: 1148 },
    { x: 1844, y: 1148 },
  ],
};

// Indented natural Hong Kong coastline X(y) along Kowloon / HK Island eastern waterfront!
export function getMainlandCoastX(y: number): number {
  if (y < 0) return 2920;
  // Kai Tak runway peninsula jutting out into the bay!
  if (y >= 1620 && y <= 1930) {
    return 3210;
  }
  // Smooth multi-bay coastline undulations
  const bay =
    Math.sin(y * 0.0038) * 145 +
    Math.cos(y * 0.0092 + 0.7) * 68;
  // Victoria Harbour mouth opens east of x=2780
  if (y > 1945 && y < 2180) {
    return 2760 + bay * 0.35;
  }
  // Southern HK Island headland curves smoothly eastward
  if (y >= 2180) {
    return 3040 + Math.sin(y * 0.0055) * 110;
  }
  return 2950 + bay;
}

export const MAINLAND_COAST_SAMPLES: { x: number; y: number }[] = (() => {
  const pts: { x: number; y: number }[] = [];
  for (let y = 0; y <= WORLD_H; y += 64) {
    pts.push({ x: Math.round(getMainlandCoastX(y)), y });
  }
  pts.push({ x: Math.round(getMainlandCoastX(WORLD_H)), y: WORLD_H });
  return pts;
})();

export function isPointInMainland(x: number, y: number): boolean {
  if (x < 40 || y < 40 || y > WORLD_H - 40) return false;
  // Victoria Harbour water channel cuts in from the east up to x=1480
  if (x > VICTORIA_HARBOUR.x && y > VICTORIA_HARBOUR.y && y < VICTORIA_HARBOUR.y + VICTORIA_HARBOUR.h) {
    return false;
  }
  return x <= getMainlandCoastX(y);
}

// Catmull-Rom smooth curve sampler for curved roads, mountain trails & ring roads
function sampleSmoothCurve(
  controlPoints: { x: number; y: number }[],
  closed = false,
  segmentsPerSpan = 12
): { x: number; y: number }[] {
  const n = controlPoints.length;
  if (n < 2) return controlPoints;
  const out: { x: number; y: number }[] = [];
  const count = closed ? n : n - 1;
  const getPt = (i: number) => {
    if (closed) return controlPoints[(i + n) % n];
    return controlPoints[Math.max(0, Math.min(n - 1, i))];
  };
  for (let i = 0; i < count; i++) {
    const p0 = getPt(i - 1);
    const p1 = getPt(i);
    const p2 = getPt(i + 1);
    const p3 = getPt(i + 2);
    for (let s = 0; s < segmentsPerSpan; s++) {
      const t = s / segmentsPerSpan;
      const t2 = t * t;
      const t3 = t2 * t;
      const x =
        0.5 *
        (2 * p1.x +
          (-p0.x + p2.x) * t +
          (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 +
          (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3);
      const y =
        0.5 *
        (2 * p1.y +
          (-p0.y + p2.y) * t +
          (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 +
          (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3);
      out.push({ x: Math.round(x), y: Math.round(y) });
    }
  }
  out.push(closed ? { ...controlPoints[0] } : { ...controlPoints[n - 1] });
  return out;
}

// 8 Distinct Curved Roads breaking pure grid layout!
const RAW_CURVED_ROADS: Omit<CurvedRoadDef, 'sampledPoints'>[] = [
  {
    id: 'road_waterfront_curve',
    name: '海泓道海濱彎道',
    width: 68,
    color: '#334155',
    controlPoints: [
      { x: 2700, y: 120 },
      { x: 2880, y: 360 },
      { x: 2945, y: 690 },
      { x: 2810, y: 1000 },
      { x: 2735, y: 1320 },
      { x: 2855, y: 1580 },
      { x: 2700, y: 1860 },
    ],
  },
  {
    id: 'road_west_kowloon_arc',
    name: '西九龍弧形聯絡道',
    width: 72,
    color: '#334155',
    controlPoints: [
      { x: 100, y: 1450 },
      { x: 210, y: 1740 },
      { x: 520, y: 1960 },
      { x: 960, y: 2040 },
      { x: 1380, y: 2060 },
      { x: 1680, y: 2290 },
    ],
  },
  {
    id: 'road_kaitak_diag',
    name: '啟德濱海斜向大道',
    width: 70,
    color: '#334155',
    controlPoints: [
      { x: 2050, y: 1450 },
      { x: 2320, y: 1570 },
      { x: 2590, y: 1700 },
      { x: 2920, y: 1765 },
      { x: 3140, y: 1765 },
    ],
  },
  {
    id: 'road_tsingyi_ring',
    name: '青衣環島公路',
    width: 74,
    closed: true,
    color: '#334155',
    controlPoints: [
      { x: 3930, y: 320 },
      { x: 4500, y: 255 },
      { x: 5060, y: 380 },
      { x: 5175, y: 980 },
      { x: 5080, y: 1620 },
      { x: 4500, y: 1765 },
      { x: 3910, y: 1640 },
      { x: 3810, y: 1000 },
    ],
  },
  {
    id: 'road_tsingyi_inner',
    name: '青衣社區弧形支線',
    width: 66,
    color: '#334155',
    controlPoints: [
      { x: 3740, y: 1000 },
      { x: 4060, y: 880 },
      { x: 4460, y: 960 },
      { x: 4860, y: 1120 },
      { x: 5160, y: 1000 },
    ],
  },
  {
    id: 'road_shingmun_mountain',
    name: '城門水塘蜿蜒山路',
    width: 60,
    color: '#475569',
    controlPoints: [
      { x: 100, y: 1900 },
      { x: 185, y: 2220 },
      { x: 165, y: 2620 },
      { x: 410, y: 2920 },
      { x: 860, y: 2880 },
      { x: 1140, y: 2610 },
      { x: 1185, y: 2260 },
      { x: 1400, y: 2060 },
    ],
  },
  {
    id: 'road_hk_tramway',
    name: '軒尼詩道叮叮電車路',
    width: 78,
    isTramway: true,
    color: '#334155',
    controlPoints: [
      { x: 1520, y: 2360 },
      { x: 1920, y: 2450 },
      { x: 2360, y: 2380 },
      { x: 2780, y: 2490 },
      { x: 3060, y: 2420 },
    ],
  },
  {
    id: 'road_peak_narrow_trail',
    name: '太平山窄山徑',
    width: 44,
    isNarrowTrail: true,
    color: '#92400e',
    controlPoints: [
      { x: 1740, y: 2540 },
      { x: 1880, y: 2760 },
      { x: 2180, y: 2910 },
      { x: 2560, y: 2960 },
      { x: 2860, y: 2810 },
    ],
  },
  {
    id: 'road_tsingma_connector',
    name: '青馬連接路',
    width: 72,
    color: '#334155',
    controlPoints: [
      { x: 4520, y: 2130 },
      { x: 4520, y: 2185 },
      { x: 4520, y: 2245 },
    ],
  },
  {
    id: 'road_lantau_ring',
    name: '北大嶼山環島公路',
    width: 72,
    closed: true,
    color: '#334155',
    controlPoints: [
      { x: 4520, y: 2235 },
      { x: 5080, y: 2265 },
      { x: 5165, y: 2580 },
      { x: 5125, y: 2925 },
      { x: 4620, y: 2955 },
      { x: 4155, y: 2915 },
      { x: 4145, y: 2575 },
      { x: 4185, y: 2265 },
    ],
  },
  {
    id: 'road_airport_avenue',
    name: '赤臘角機場大道',
    width: 66,
    color: '#334155',
    controlPoints: [
      { x: 4150, y: 2545 },
      { x: 4480, y: 2540 },
      { x: 4740, y: 2575 },
      { x: 4775, y: 2815 },
      { x: 5130, y: 2835 },
    ],
  },
];

export const CURVED_ROADS: CurvedRoadDef[] = RAW_CURVED_ROADS.map((r) => ({
  ...r,
  sampledPoints: sampleSmoothCurve(r.controlPoints, Boolean(r.closed), 12),
}));

export const NARROW_TRAIL_GATES: NarrowTrailGate[] = [
  { id: 'gate_peak_west', x: 1710, y: 2560, w: 68, h: 48, label: '太平山窄徑入口（禁私家車）' },
  { id: 'gate_peak_east', x: 2830, y: 2790, w: 68, h: 48, label: '太平山窄徑東口（禁私家車）' },
];

// Cross-Harbour Bridges — Boats sail freely UNDERNEATH!
export const BRIDGES: BridgeDef[] = [
  {
    id: 'bridge_tsingyi',
    name: '青衣跨海大橋',
    x: 2760,
    y: 952,
    w: 1000,
    h: 96,
    axis: 'h',
    deckHeight: 28,
  },
  {
    id: 'bridge_tsingma',
    name: '青馬跨海大橋',
    x: 4476,
    y: 1820,
    w: 88,
    h: 350,
    axis: 'v',
    deckHeight: 26,
  },
];

// Second southern pedestrian/bike cross-harbour shortcut bridge (unlocked permanently by Civic Project)
export const CIVIC_PED_BRIDGE: BridgeDef = {
  id: 'bridge_civic_ped',
  name: '青衣南步行捷徑橋',
  x: 2740,
  y: 1520,
  w: 990,
  h: 52,
  axis: 'h',
  deckHeight: 28,
};

export function isOnBridge(x: number, y: number, pad = 0, includeCivicPed = false): boolean {
  for (const br of BRIDGES) {
    if (x >= br.x - pad && x <= br.x + br.w + pad && y >= br.y - pad && y <= br.y + br.h + pad) {
      return true;
    }
  }
  if (
    includeCivicPed &&
    x >= CIVIC_PED_BRIDGE.x - pad &&
    x <= CIVIC_PED_BRIDGE.x + CIVIC_PED_BRIDGE.w + pad &&
    y >= CIVIC_PED_BRIDGE.y - pad &&
    y <= CIVIC_PED_BRIDGE.y + CIVIC_PED_BRIDGE.h + pad
  ) {
    return true;
  }
  return false;
}

export function getTerrainElevation(x: number, y: number, includeCivicPed = false): number {
  for (const br of BRIDGES) {
    if (x >= br.x && x <= br.x + br.w && y >= br.y && y <= br.y + br.h) {
      const t = br.axis === 'h' ? (x - br.x) / br.w : (y - br.y) / br.h;
      return Math.sin(Math.max(0, Math.min(1, t)) * Math.PI) * br.deckHeight;
    }
  }
  if (
    includeCivicPed &&
    x >= CIVIC_PED_BRIDGE.x &&
    x <= CIVIC_PED_BRIDGE.x + CIVIC_PED_BRIDGE.w &&
    y >= CIVIC_PED_BRIDGE.y &&
    y <= CIVIC_PED_BRIDGE.y + CIVIC_PED_BRIDGE.h
  ) {
    const t = (x - CIVIC_PED_BRIDGE.x) / CIVIC_PED_BRIDGE.w;
    return Math.sin(Math.max(0, Math.min(1, t)) * Math.PI) * CIVIC_PED_BRIDGE.deckHeight;
  }
  return 0;
}

export function distToSegmentSq(
  px: number,
  py: number,
  ax: number,
  ay: number,
  bx: number,
  by: number
): number {
  const dx = bx - ax;
  const dy = by - ay;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return (px - ax) * (px - ax) + (py - ay) * (py - ay);
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / lenSq));
  const cx = ax + t * dx;
  const cy = ay + t * dy;
  return (px - cx) * (px - cx) + (py - cy) * (py - cy);
}

export function isOnNarrowTrail(x: number, y: number, pad = 8): boolean {
  const trail = CURVED_ROADS.find((r) => r.isNarrowTrail);
  if (!trail) return false;
  const halfSq = (trail.width / 2 + pad) ** 2;
  const pts = trail.sampledPoints;
  for (let i = 0; i < pts.length - 1; i++) {
    if (distToSegmentSq(x, y, pts[i].x, pts[i].y, pts[i + 1].x, pts[i + 1].y) <= halfSq) {
      return true;
    }
  }
  return false;
}

// Enlarged 青衣島 (~25.5% of mainland area!), 大嶼山 & Boat-Only Far-Offshore 大澳離島漁村!
export const OCEAN_ISLANDS: IslandDef[] = [
  { id: 'tsing_yi', name: '青衣島', x: 3720, y: 180, w: 1540, h: 1680 },
  { id: 'chek_lap_kok', name: '大嶼山', x: 4040, y: 2140, w: 1220, h: 900 },
  { id: 'tai_o', name: '大澳離島漁村', x: 5540, y: 2480, w: 560, h: 480 },
];

// Multi-Bay Wooden Piers (Mainland, Victoria Harbour, 青衣島 & Far-Offshore 大澳離島漁村!)
export const WOODEN_PIERS: PierDef[] = [
  {
    id: 'pier_north',
    name: '大角咀碼頭',
    x: 2945,
    y: 480,
    w: 170,
    h: 56,
    disembarkX: 2925,
    disembarkY: 508,
    boatSpotX: 3168,
    boatSpotY: 508,
    side: 'mainland',
  },
  {
    id: 'pier_south',
    name: '海泓道碼頭',
    x: 2770,
    y: 1410,
    w: 180,
    h: 56,
    disembarkX: 2750,
    disembarkY: 1438,
    boatSpotX: 3005,
    boatSpotY: 1438,
    side: 'mainland',
  },
  {
    id: 'pier_harbour',
    name: '維港海濱碼頭',
    x: 2160,
    y: 2120,
    w: 56,
    h: 125,
    disembarkX: 2188,
    disembarkY: 2265,
    boatSpotX: 2188,
    boatSpotY: 2070,
    side: 'mainland',
  },
  {
    id: 'pier_tsingyi',
    name: '青衣西碼頭',
    x: 3560,
    y: 1310,
    w: 175,
    h: 56,
    disembarkX: 3755,
    disembarkY: 1338,
    boatSpotX: 3505,
    boatSpotY: 1338,
    side: 'island',
  },
  {
    id: 'pier_taio',
    name: '大澳碼頭',
    x: 5792,
    y: 2325,
    w: 56,
    h: 165,
    disembarkX: 5820,
    disembarkY: 2515,
    boatSpotX: 5820,
    boatSpotY: 2272,
    side: 'island',
  },
];

export const DISTRICTS: Record<DistrictId, DistrictDef> = {
  campus: {
    id: 'campus',
    name: '校園與住宅區',
    shortName: '校園住宅',
    subtitle: '油蔴地天主教小學 · 深水埗劏房 · 朗豪坊商場',
    groundColor: '#dcfce7',
    plazaColor: '#f0fdf4',
    accentColor: '#16a34a',
    bounds: { x: 0, y: 0, w: 1400, h: 1000 },
  },
  market: {
    id: 'market',
    name: '熱鬧商店街',
    shortName: '商店街',
    subtitle: '聖安娜 · 柏景灣 · 茶餐廳 · 書局花店',
    groundColor: '#fef3c7',
    plazaColor: '#fffbeb',
    accentColor: '#d97706',
    bounds: { x: 1400, y: 0, w: 1400, h: 1000 },
  },
  park: {
    id: 'park',
    name: '自然公園與動物園',
    shortName: '公園動物',
    subtitle: '翠綠湖 · 快樂動物園 · 植物園 · 國旗館',
    groundColor: '#d1fae5',
    plazaColor: '#ecfdf5',
    accentColor: '#059669',
    bounds: { x: 0, y: 1000, w: 1400, h: 1000 },
  },
  civic: {
    id: 'civic',
    name: '交通樞紐與啟德濱海',
    shortName: '市政啟德',
    subtitle: '香港銀行 · 警察局監獄 · 啟德機場 · 海底隧道',
    groundColor: '#e0f2fe',
    plazaColor: '#f0f9ff',
    accentColor: '#0284c7',
    bounds: { x: 1400, y: 1000, w: 1400, h: 1000 },
  },
  country_park: {
    id: 'country_park',
    name: '郊野公園與水塘區',
    shortName: '郊野水塘',
    subtitle: '城門水塘 · 蜿蜒山路 · 郊野露營地',
    groundColor: '#bbf7d0',
    plazaColor: '#dcfce7',
    accentColor: '#15803d',
    bounds: { x: 0, y: 2000, w: 1480, h: 1200 },
  },
  hk_island: {
    id: 'hk_island',
    name: '港島摩天區與窄山徑',
    shortName: '港島中環',
    subtitle: '軒尼詩道叮叮電車 · 恒生銀行總行 · 太平山窄山徑',
    groundColor: '#e2e8f0',
    plazaColor: '#f1f5f9',
    accentColor: '#4f46e5',
    bounds: { x: 1480, y: 2150, w: 1700, h: 1050 },
  },
  ocean: {
    id: 'ocean',
    name: '青衣島與大嶼山海灣',
    shortName: '青衣大嶼山',
    subtitle: '青衣跨海大橋 · 青怡花園 · 大嶼山赤臘角機場 · 大澳漁村',
    groundColor: '#bae6fd',
    plazaColor: '#e0f2fe',
    accentColor: '#0369a1',
    bounds: { x: 2800, y: 0, w: 3500, h: 3200 },
  },
};

export const DISTRICT_LIST: DistrictDef[] = [
  DISTRICTS.campus,
  DISTRICTS.market,
  DISTRICTS.park,
  DISTRICTS.civic,
  DISTRICTS.country_park,
  DISTRICTS.hk_island,
  DISTRICTS.ocean,
];

export const ROAD_LABELS: RoadLabelDef[] = [
  { name: '旺角道', x: 425, y: 100, orientation: 'h' },
  { name: '旺角道', x: 1075, y: 100, orientation: 'h' },
  { name: '亞皆老街', x: 1725, y: 100, orientation: 'h' },
  { name: '亞皆老街', x: 2375, y: 100, orientation: 'h' },
  { name: '櫻桃街', x: 425, y: 550, orientation: 'h' },
  { name: '櫻桃街', x: 1075, y: 550, orientation: 'h' },
  { name: '山東街', x: 1725, y: 550, orientation: 'h' },
  { name: '奶路臣街', x: 2375, y: 550, orientation: 'h' },
  { name: '窩打老道', x: 425, y: 1000, orientation: 'h' },
  { name: '窩打老道', x: 1075, y: 1000, orientation: 'h' },
  { name: '佐敦道', x: 1725, y: 1000, orientation: 'h' },
  { name: '佐敦道', x: 2375, y: 1000, orientation: 'h' },
  { name: '柯士甸道', x: 425, y: 1450, orientation: 'h' },
  { name: '柯士甸道', x: 1075, y: 1450, orientation: 'h' },
  { name: '加士居道', x: 1725, y: 1450, orientation: 'h' },
  { name: '加士居道', x: 2375, y: 1450, orientation: 'h' },
  { name: '梳士巴利道', x: 425, y: 1900, orientation: 'h' },
  { name: '梳士巴利道', x: 1075, y: 1900, orientation: 'h' },
  { name: '梳士巴利道', x: 1725, y: 1900, orientation: 'h' },
  { name: '深旺道', x: 100, y: 325, orientation: 'v' },
  { name: '深旺道', x: 100, y: 775, orientation: 'v' },
  { name: '深旺道', x: 100, y: 1225, orientation: 'v' },
  { name: '深旺道', x: 100, y: 1675, orientation: 'v' },
  { name: '大角咀道', x: 750, y: 325, orientation: 'v' },
  { name: '大角咀道', x: 750, y: 1675, orientation: 'v' },
  { name: '彌敦道', x: 1400, y: 325, orientation: 'v' },
  { name: '彌敦道', x: 1400, y: 775, orientation: 'v' },
  { name: '彌敦道', x: 1400, y: 1225, orientation: 'v' },
  { name: '彌敦道', x: 1400, y: 1675, orientation: 'v' },
  { name: '上海街', x: 2050, y: 325, orientation: 'v' },
  { name: '廣東道', x: 2050, y: 1210, orientation: 'v' },
  { name: '廣東道', x: 2050, y: 1690, orientation: 'v' },
  { name: '海泓道', x: 2700, y: 325, orientation: 'v' },
  { name: '海泓道', x: 2700, y: 775, orientation: 'v' },
  { name: '海泓道', x: 2700, y: 1225, orientation: 'v' },
  // New curved highway & island labels
  { name: '海泓道彎道', x: 2925, y: 690, orientation: 'v' },
  { name: '青衣環島公路', x: 4500, y: 255, orientation: 'h' },
  { name: '青衣環島公路', x: 4500, y: 1765, orientation: 'h' },
  { name: '青衣社區支線', x: 4460, y: 960, orientation: 'h' },
  { name: '城門蜿蜒山路', x: 520, y: 2910, orientation: 'h' },
  { name: '軒尼詩道電車路', x: 2360, y: 2380, orientation: 'h' },
  { name: '太平山窄山徑', x: 2240, y: 2920, orientation: 'h' },
  { name: '青馬連接路', x: 4520, y: 2185, orientation: 'v' },
  { name: '北大嶼山公路', x: 4840, y: 2255, orientation: 'h' },
  { name: '北大嶼山公路', x: 4620, y: 2955, orientation: 'h' },
  { name: '赤臘角機場大道', x: 4480, y: 2540, orientation: 'h' },
];

export const PARKING_LOTS = [
  { x: 1135, y: 1742, w: 185, h: 82, label: '公園停車場' },
  { x: 4520, y: 1445, w: 200, h: 86, label: '青衣海濱停車場' },
];

export const CITY_ATMS: AtmDef[] = [
  { id: 'atm_campus', name: '旺角道 ATM 提款機', district: 'campus', x: 1295, y: 470 },
  { id: 'atm_market', name: '彌敦道 ATM 提款機', district: 'market', x: 1485, y: 905 },
  { id: 'atm_park', name: '大角咀 ATM 提款機', district: 'park', x: 665, y: 1810 },
  { id: 'atm_civic', name: '佐敦道 ATM 提款機', district: 'civic', x: 1485, y: 1805 },
  { id: 'atm_tsingyi', name: '青衣城 ATM 提款機', district: 'ocean', x: 4280, y: 805 },
  { id: 'atm_hkisland', name: '中環站 ATM 提款機', district: 'hk_island', x: 2150, y: 2295 },
];

// ===== HOUSE PRICES SWAPPED! =====
// 深水埗劏房: $1000
// 青怡花園 (relocated to enlarged 青衣島!): $2000 (was $3200!)
// 柏景灣 (Kowloon luxury estate!): $3200 (was $2000!)
// 豪華海景別墅 (east 青衣島 cliffside): $5000
export const CITY_HOUSES: HouseDef[] = [
  {
    id: 'house_apt',
    buildingId: 'house_apt_bld',
    name: '深水埗劏房',
    district: 'campus',
    price: 1000,
    styleLabel: '入門住宅',
    desc: '位於旺角道旁的實惠小家，回家閱讀學習 20 秒即可免費補滿 100% 體力並展示榮譽獎盃！',
    hasParking: false,
  },
  {
    id: 'house_park',
    buildingId: 'house_park_bld',
    name: '青怡花園',
    district: 'ocean',
    price: 2000,
    styleLabel: '附 2 格私人停車場',
    desc: '坐落於放大版青衣島的熱門社區屋苑（售價已與柏景灣互換！），附設雙車位私人停車場！',
    hasParking: true,
    parkingZone: {
      x: 4235,
      y: 410,
      w: 220,
      h: 92,
      slots: [
        { x: 4290, y: 456 },
        { x: 4400, y: 456 },
      ],
    },
  },
  {
    id: 'house_market',
    buildingId: 'house_market_bld',
    name: '柏景灣',
    district: 'market',
    price: 3200,
    styleLabel: '高級海景・附 1 格車位',
    desc: '九龍核心尊尚海景住宅（售價已與青怡花園互換！），下樓逛聖安娜與服裝店，附設私人車位！',
    hasParking: true,
    parkingZone: {
      x: 2385,
      y: 818,
      w: 205,
      h: 88,
      slots: [{ x: 2488, y: 862 }],
    },
  },
  {
    id: 'house_villa',
    buildingId: 'house_villa_bld',
    name: '豪華海景別墅',
    district: 'ocean',
    price: 5000,
    styleLabel: '附 2 格豪華海景車庫',
    desc: '坐擁青衣島東岸無敵海景的頂級別墅！附設專屬雙車位豪華車庫！',
    hasParking: true,
    parkingZone: {
      x: 4820,
      y: 740,
      w: 210,
      h: 92,
      slots: [
        { x: 4875, y: 786 },
        { x: 4980, y: 786 },
      ],
    },
  },
  {
    id: 'house_peak_mansion',
    buildingId: 'house_peak_mansion_bld',
    name: '山頂海景獨立屋',
    district: 'hk_island',
    price: 7500,
    styleLabel: '終極 3 格山頂車庫',
    desc: '俯瞰整個維多利亞港的港島山頂超級豪宅！附設 3 格私人豪華車庫，歡迎雙人夥伴參觀！',
    hasParking: true,
    parkingZone: {
      x: 2540,
      y: 2520,
      w: 240,
      h: 92,
      slots: [
        { x: 2585, y: 2566 },
        { x: 2660, y: 2566 },
        { x: 2735, y: 2566 },
      ],
    },
  },
  {
    id: 'house_yacht_club',
    buildingId: 'house_yacht_club_bld',
    name: '私人遊艇會泊位',
    district: 'ocean',
    price: 9000,
    styleLabel: '終極遊艇會＋2 格車庫',
    desc: '坐落於青衣島南岸海濱的尊貴遊艇會私人泊位，亦可停泊陸地愛車！',
    hasParking: true,
    parkingZone: {
      x: 4240,
      y: 1595,
      w: 210,
      h: 86,
      slots: [
        { x: 4295, y: 1638 },
        { x: 4395, y: 1638 },
      ],
    },
  },
];

export const CITY_BUILDINGS: CityBuilding[] = [
  // ================= 1. 校園與住宅區（九龍核心） =================
  {
    id: 'school',
    name: '油蔴地天主教小學',
    shortSign: '油蔴地天主教小學',
    district: 'campus',
    kind: 'school',
    x: 168,
    y: 182,
    w: 266,
    h: 136,
    doorX: 300,
    doorY: 332,
    roofColor: '#3b82f6',
    trimColor: '#dbeafe',
    signBg: '#1d4ed8',
    icon: '🏫',
    quizBankKey: 'school',
  },
  {
    id: 'house_apt_bld',
    name: '深水埗劏房',
    shortSign: '深水埗劏房',
    district: 'campus',
    kind: 'house',
    houseId: 'house_apt',
    x: 468,
    y: 188,
    w: 196,
    h: 128,
    doorX: 566,
    doorY: 332,
    roofColor: '#f97316',
    trimColor: '#ffedd5',
    signBg: '#c2410c',
    icon: '🏠',
  },
  {
    id: 'library',
    name: '市中心圖書館',
    shortSign: '圖書館',
    district: 'campus',
    kind: 'library',
    x: 830,
    y: 186,
    w: 218,
    h: 132,
    doorX: 939,
    doorY: 332,
    roofColor: '#6366f1',
    trimColor: '#e0e7ff',
    signBg: '#4338ca',
    icon: '📚',
    quizBankKey: 'library',
    factionId: 'book_club',
  },
  {
    id: 'gas_station',
    name: '香港加油站',
    shortSign: '加油站',
    district: 'campus',
    kind: 'gas_station',
    x: 1084,
    y: 186,
    w: 205,
    h: 130,
    doorX: 1186,
    doorY: 334,
    roofColor: '#dc2626',
    trimColor: '#fee2e2',
    signBg: '#b91c1c',
    icon: '⛽',
  },
  {
    id: 'community_park',
    name: '櫻桃街公園',
    shortSign: '櫻桃街公園',
    district: 'campus',
    kind: 'park',
    x: 438,
    y: 635,
    w: 230,
    h: 132,
    doorX: 552,
    doorY: 780,
    roofColor: '#22c55e',
    trimColor: '#dcfce7',
    signBg: '#15803d',
    icon: '🌳',
    quizBankKey: 'park',
  },
  {
    // Replaces moved 青怡花園 with walkable Indoor Layer-2 Shopping Mall!
    id: 'langham_mall',
    name: '朗豪坊商場',
    shortSign: '朗豪坊商場',
    district: 'campus',
    kind: 'mall',
    interiorType: 'mall',
    interiorLabel: '商場內部',
    x: 168,
    y: 635,
    w: 236,
    h: 132,
    doorX: 286,
    doorY: 782,
    roofColor: '#f59e0b',
    trimColor: '#fef3c7',
    signBg: '#d97706',
    icon: '🛍️',
    height: 62,
  },
  {
    id: 'cafe_deluxe',
    name: '大家樂茶餐廳',
    shortSign: '大家樂',
    district: 'campus',
    kind: 'food',
    factionId: 'food_guild',
    x: 822,
    y: 635,
    w: 215,
    h: 132,
    doorX: 930,
    doorY: 782,
    roofColor: '#f59e0b',
    trimColor: '#fef3c7',
    signBg: '#b45309',
    icon: '🍜',
    acquirablePrice: 360,
    menu: [
      { name: '熱港式奶茶', price: 8, stamina: 25, desc: '香滑提神，即刻有精神！' },
      { name: '鮮油菠蘿包', price: 12, stamina: 40, desc: '外脆內軟，經典好味道！' },
      { name: '招牌叉燒飯', price: 18, stamina: 65, desc: '蜜汁叉燒配白飯，好飽肚！' },
      { name: '元氣滿分套餐', price: 24, stamina: 100, desc: '體力立刻恢復 100%！' },
    ],
  },
  {
    id: 'auto_shop',
    name: '潮流修車噴漆廠',
    shortSign: '修車噴漆廠',
    district: 'campus',
    kind: 'auto_shop',
    x: 1070,
    y: 635,
    w: 224,
    h: 132,
    doorX: 1182,
    doorY: 782,
    roofColor: '#475569',
    trimColor: '#e2e8f0',
    signBg: '#0f172a',
    icon: '🔧',
  },
  {
    id: 'mtr_kowloon',
    name: '港鐵九龍站',
    shortSign: '港鐵九龍站',
    district: 'campus',
    kind: 'mtr',
    interiorType: 'mtr',
    interiorLabel: '港鐵站大堂',
    x: 168,
    y: 830,
    w: 210,
    h: 102,
    doorX: 273,
    doorY: 944,
    roofColor: '#be123c',
    trimColor: '#ffe4e6',
    signBg: '#9f1239',
    icon: '🚇',
  },

  // ================= 2. 熱鬧商店街 =================
  {
    id: 'bakery',
    name: '聖安娜餅屋',
    shortSign: '聖安娜',
    district: 'market',
    kind: 'bakery',
    x: 1478,
    y: 186,
    w: 204,
    h: 132,
    doorX: 1580,
    doorY: 332,
    roofColor: '#fb923c',
    trimColor: '#ffedd5',
    signBg: '#ea580c',
    icon: '🥐',
    quizBankKey: 'bakery',
    acquirablePrice: 350,
    factionId: 'food_guild',
    menu: [
      { name: '聖安娜牛角包', price: 8, stamina: 30, desc: '剛出爐香酥牛角包！' },
      { name: '鮮忌廉蛋卷', price: 12, stamina: 45, desc: '香甜滑溜，走路更有力！' },
      { name: '雜果鮮奶蛋糕', price: 18, stamina: 75, desc: '補充滿滿活力！' },
      { name: '大滿足餅屋禮盒', price: 25, stamina: 100, desc: '體力瞬間全滿！' },
    ],
  },
  {
    id: 'flower_shop',
    name: '百花花店',
    shortSign: '花店',
    district: 'market',
    kind: 'flower',
    x: 1712,
    y: 186,
    w: 196,
    h: 132,
    doorX: 1810,
    doorY: 332,
    roofColor: '#ec4899',
    trimColor: '#fce7f3',
    signBg: '#db2777',
    icon: '💐',
    quizBankKey: 'flower',
    acquirablePrice: 400,
    factionId: 'book_club',
    menu: [
      { name: '茉莉花香茶包', price: 8, stamina: 24, desc: '清新花茶香氣，舒緩疲勞！' },
      { name: '桂花蜂蜜糖', price: 12, stamina: 38, desc: '甜而不膩，精神百倍！' },
      { name: '玫瑰養生花果茶', price: 16, stamina: 60, desc: '香港街坊最愛花果茶！' },
    ],
  },
  {
    id: 'bookstore',
    name: '熱鬧書局',
    shortSign: '熱鬧書局',
    district: 'market',
    kind: 'bookstore',
    x: 2132,
    y: 186,
    w: 206,
    h: 132,
    doorX: 2235,
    doorY: 332,
    roofColor: '#0284c7',
    trimColor: '#e0f2fe',
    signBg: '#0369a1',
    icon: '📖',
    quizBankKey: 'bookstore',
    acquirablePrice: 300,
    factionId: 'book_club',
    menu: [
      { name: '成語故事糖果盒', price: 7, stamina: 22, desc: '邊看故事邊補充能量！' },
      { name: '書局咖啡曲奇', price: 11, stamina: 36, desc: '閱讀良伴，香脆可口！' },
      { name: '益智閱讀能量包', price: 17, stamina: 62, desc: '補滿腦力與體力！' },
    ],
  },
  {
    id: 'fruit_stand',
    name: '油麻地果欄',
    shortSign: '油麻地果欄',
    district: 'market',
    kind: 'fruit',
    factionId: 'food_guild',
    x: 2372,
    y: 186,
    w: 210,
    h: 132,
    doorX: 2477,
    doorY: 332,
    roofColor: '#facc15',
    trimColor: '#fef9c3',
    signBg: '#ca8a04',
    icon: '🍎',
    menu: [
      { name: '香甜富士蘋果', price: 6, stamina: 22, desc: '新鮮爽脆又健康！' },
      { name: '鮮榨芒果汁', price: 12, stamina: 45, desc: '維他命滿滿！' },
      { name: '豪華鮮果拼盤', price: 20, stamina: 85, desc: '快速補充體力！' },
    ],
  },
  {
    id: 'pharmacy',
    name: '屈臣氏',
    shortSign: '屈臣氏',
    district: 'market',
    kind: 'pharmacy',
    x: 1478,
    y: 635,
    w: 196,
    h: 132,
    doorX: 1576,
    doorY: 782,
    roofColor: '#10b981',
    trimColor: '#d1fae5',
    signBg: '#059669',
    icon: '💊',
    quizBankKey: 'pharmacy',
  },
  {
    id: 'tea_cafe',
    name: '港式茶餐廳',
    shortSign: '茶餐廳',
    district: 'market',
    kind: 'food',
    x: 1706,
    y: 635,
    w: 204,
    h: 132,
    doorX: 1808,
    doorY: 782,
    roofColor: '#e11d48',
    trimColor: '#ffe4e6',
    signBg: '#be123c',
    icon: '🥟',
    acquirablePrice: 450,
    factionId: 'food_guild',
    menu: [
      { name: '清湯魚蛋米線', price: 12, stamina: 45, desc: '暖呼呼的湯底，超好喝！' },
      { name: '香脆奶油豬', price: 10, stamina: 38, desc: '煉奶牛油脆豬仔包！' },
      { name: '番茄牛丸米線', price: 18, stamina: 75, desc: '營養滿滿，精力充沛！' },
      { name: '中環懷舊全餐', price: 25, stamina: 100, desc: '配料豐富，體力 100%！' },
    ],
  },
  {
    id: 'clothing_shop',
    name: '城市服裝店',
    shortSign: '服裝店',
    district: 'market',
    kind: 'clothing',
    x: 2132,
    y: 635,
    w: 208,
    h: 132,
    doorX: 2236,
    doorY: 782,
    roofColor: '#a855f7',
    trimColor: '#f3e8ff',
    signBg: '#7e22ce',
    icon: '👔',
  },
  {
    id: 'house_market_bld',
    name: '柏景灣',
    shortSign: '柏景灣',
    district: 'market',
    kind: 'house',
    houseId: 'house_market',
    x: 2376,
    y: 635,
    w: 216,
    h: 132,
    doorX: 2484,
    doorY: 782,
    roofColor: '#0284c7',
    trimColor: '#e0f2fe',
    signBg: '#0369a1',
    icon: '🏡',
    height: 66,
  },

  // ================= 3. 自然公園與動物園 =================
  {
    id: 'zoo',
    name: '快樂動物園',
    shortSign: '動物園',
    district: 'park',
    kind: 'zoo',
    x: 168,
    y: 1098,
    w: 266,
    h: 145,
    doorX: 300,
    doorY: 1258,
    roofColor: '#16a34a',
    trimColor: '#dcfce7',
    signBg: '#15803d',
    icon: '🐼',
    quizBankKey: 'zoo',
    factionId: 'ocean_guard',
  },
  {
    id: 'stationery_shop',
    name: '文具百貨店',
    shortSign: '文具店',
    district: 'park',
    kind: 'stationery',
    x: 472,
    y: 1098,
    w: 196,
    h: 134,
    doorX: 570,
    doorY: 1246,
    roofColor: '#7c3aed',
    trimColor: '#ede9fe',
    signBg: '#5b21b6',
    icon: '✏️',
  },
  {
    id: 'botanical_garden',
    name: '自然植物園',
    shortSign: '植物園',
    district: 'park',
    kind: 'botanical',
    x: 168,
    y: 1545,
    w: 248,
    h: 136,
    doorX: 292,
    doorY: 1696,
    roofColor: '#22c55e',
    trimColor: '#bbf7d0',
    signBg: '#166534',
    icon: '🌿',
    quizBankKey: 'botanical',
    factionId: 'book_club',
  },
  {
    id: 'flag_plaza',
    name: '世界國旗館',
    shortSign: '國旗館',
    district: 'park',
    kind: 'flags',
    x: 454,
    y: 1545,
    w: 212,
    h: 136,
    doorX: 560,
    doorY: 1696,
    roofColor: '#0ea5e9',
    trimColor: '#e0f2fe',
    signBg: '#0369a1',
    icon: '🚩',
  },

  // ================= 4. 交通樞紐與啟德濱海 =================
  {
    id: 'police_station',
    name: '市民警察局',
    shortSign: '警察局',
    district: 'civic',
    kind: 'police',
    x: 1478,
    y: 1082,
    w: 230,
    h: 128,
    doorX: 1592,
    doorY: 1226,
    roofColor: '#1d4ed8',
    trimColor: '#dbeafe',
    signBg: '#1e3a8a',
    icon: '🚔',
    quizBankKey: 'police',
  },
  {
    id: 'prison_entry',
    name: '警局監獄內部',
    shortSign: '監獄探訪',
    district: 'civic',
    kind: 'prison_entry',
    interiorType: 'prison',
    interiorLabel: '警局監獄內部',
    x: 1736,
    y: 1228,
    w: 152,
    h: 64,
    doorX: 1812,
    doorY: 1304,
    roofColor: '#334155',
    trimColor: '#cbd5e1',
    signBg: '#0f172a',
    icon: '🔒',
    height: 30,
  },
  {
    id: 'bank',
    name: '香港銀行',
    shortSign: '香港銀行',
    district: 'civic',
    kind: 'bank',
    x: 2125,
    y: 1082,
    w: 224,
    h: 134,
    doorX: 2237,
    doorY: 1232,
    roofColor: '#0f766e',
    trimColor: '#ccfbf1',
    signBg: '#115e59',
    icon: '🏦',
  },
  {
    id: 'post_office',
    name: '郵局總站',
    shortSign: '郵局總站',
    district: 'civic',
    kind: 'post',
    x: 2380,
    y: 1082,
    w: 204,
    h: 134,
    doorX: 2482,
    doorY: 1232,
    roofColor: '#16a34a',
    trimColor: '#dcfce7',
    signBg: '#15803d',
    icon: '📮',
    quizBankKey: 'post',
  },
  {
    id: 'airport_main',
    name: '啟德機場',
    shortSign: '啟德機場',
    district: 'civic',
    kind: 'airport',
    x: 2132,
    y: 1545,
    w: 256,
    h: 134,
    doorX: 2260,
    doorY: 1694,
    roofColor: '#0284c7',
    trimColor: '#e0f2fe',
    signBg: '#0369a1',
    icon: '✈️',
  },
  {
    id: 'hospital',
    name: '瑪嘉烈醫院',
    shortSign: '瑪嘉烈醫院',
    district: 'civic',
    kind: 'hospital',
    x: 1478,
    y: 1545,
    w: 206,
    h: 134,
    doorX: 1581,
    doorY: 1694,
    roofColor: '#0d9488',
    trimColor: '#ccfbf1',
    signBg: '#0f766e',
    icon: '🏥',
    quizBankKey: 'hospital',
  },
  {
    id: 'bus_terminal',
    name: '巴士總站',
    shortSign: '巴士總站',
    district: 'civic',
    kind: 'bus_terminal',
    x: 1712,
    y: 1545,
    w: 210,
    h: 134,
    doorX: 1817,
    doorY: 1694,
    roofColor: '#eab308',
    trimColor: '#fef9c3',
    signBg: '#a16207',
    icon: '🚌',
    quizBankKey: 'bus',
  },
  {
    id: 'tunnel_north',
    name: '紅磡海底隧道',
    shortSign: '海底隧道',
    district: 'civic',
    kind: 'tunnel',
    interiorType: 'tunnel',
    interiorLabel: '海底隧道',
    x: 1936,
    y: 1742,
    w: 178,
    h: 98,
    doorX: 2025,
    doorY: 1854,
    roofColor: '#475569',
    trimColor: '#f1f5f9',
    signBg: '#1e293b',
    icon: '🕳️',
    height: 30,
  },
  {
    id: 'fire_station',
    name: '第一消防局',
    shortSign: '消防局',
    district: 'civic',
    kind: 'fire',
    x: 2420,
    y: 1545,
    w: 200,
    h: 134,
    doorX: 2520,
    doorY: 1694,
    roofColor: '#dc2626',
    trimColor: '#fee2e2',
    signBg: '#991b1b',
    icon: '🚒',
    quizBankKey: 'fire',
  },

  // ================= 5. 郊野公園與水塘區 =================
  {
    id: 'country_campsite',
    name: '郊野露營地',
    shortSign: '露營地',
    district: 'country_park',
    kind: 'campsite',
    x: 420,
    y: 2140,
    w: 240,
    h: 120,
    doorX: 540,
    doorY: 2274,
    roofColor: '#15803d',
    trimColor: '#dcfce7',
    signBg: '#14532d',
    icon: '⛺',
    quizBankKey: 'park',
  },
  {
    id: 'mountain_cafe',
    name: '山林茶座',
    shortSign: '山林茶座',
    district: 'country_park',
    kind: 'food',
    x: 960,
    y: 2420,
    w: 196,
    h: 118,
    doorX: 1058,
    doorY: 2552,
    roofColor: '#ca8a04',
    trimColor: '#fef9c3',
    signBg: '#854d0e',
    icon: '🍵',
    acquirablePrice: 320,
    factionId: 'food_guild',
    menu: [
      { name: '山泉豆腐花', price: 9, stamina: 35, desc: '郊遊行山必食滑溜豆腐花！' },
      { name: '蜂蜜菊花茶', price: 8, stamina: 28, desc: '清涼解渴，遠足好拍檔！' },
      { name: '行山精力餐盒', price: 18, stamina: 80, desc: '快速補滿遠足體力！' },
    ],
  },

  // ================= 6. 港島摩天區與窄山徑 =================
  {
    id: 'central_tower',
    name: '恒生銀行總行',
    shortSign: '恒生銀行總行',
    district: 'hk_island',
    kind: 'bank',
    x: 1620,
    y: 2210,
    w: 210,
    h: 122,
    doorX: 1725,
    doorY: 2346,
    roofColor: '#312e81',
    trimColor: '#c7d2fe',
    signBg: '#1e1b4b',
    icon: '🏦',
    height: 118,
  },
  {
    id: 'mtr_central',
    name: '港鐵中環站',
    shortSign: '港鐵中環站',
    district: 'hk_island',
    kind: 'mtr',
    interiorType: 'mtr',
    interiorLabel: '港鐵站大堂',
    x: 1910,
    y: 2210,
    w: 195,
    h: 112,
    doorX: 2008,
    doorY: 2336,
    roofColor: '#be123c',
    trimColor: '#ffe4e6',
    signBg: '#9f1239',
    icon: '🚇',
  },
  {
    id: 'tunnel_south',
    name: '港島海底隧道口',
    shortSign: '海底隧道南',
    district: 'hk_island',
    kind: 'tunnel',
    interiorType: 'tunnel',
    interiorLabel: '海底隧道',
    x: 2320,
    y: 2205,
    w: 195,
    h: 108,
    doorX: 2418,
    doorY: 2326,
    roofColor: '#475569',
    trimColor: '#f1f5f9',
    signBg: '#1e293b',
    icon: '🕳️',
    height: 30,
  },
  {
    id: 'peak_lookout',
    name: '山頂觀景台',
    shortSign: '山頂觀景台',
    district: 'hk_island',
    kind: 'lookout',
    x: 2080,
    y: 2660,
    w: 225,
    h: 118,
    doorX: 2192,
    doorY: 2794,
    roofColor: '#0284c7',
    trimColor: '#e0f2fe',
    signBg: '#0c4a6e',
    icon: '🔭',
    quizBankKey: 'library',
    height: 44,
  },
  {
    id: 'peak_tea',
    name: '太平山茶居',
    shortSign: '太平山茶居',
    district: 'hk_island',
    kind: 'food',
    x: 2420,
    y: 2680,
    w: 205,
    h: 116,
    doorX: 2522,
    doorY: 2810,
    roofColor: '#059669',
    trimColor: '#d1fae5',
    signBg: '#065f46',
    icon: '🫖',
    menu: [
      { name: '山頂烏龍茶', price: 10, stamina: 35, desc: '居高臨下品茗好舒服！' },
      { name: '蝦餃燒賣點心', price: 16, stamina: 65, desc: '港式一盅兩件！' },
      { name: '山頂眺望全餐', price: 24, stamina: 100, desc: '體力瞬間回滿 100%！' },
    ],
  },

  // ================= 7. 放大版青衣島（約主城市 25% 面積！） =================
  {
    id: 'house_park_bld',
    name: '青怡花園',
    shortSign: '青怡花園',
    district: 'ocean',
    kind: 'house',
    houseId: 'house_park',
    x: 3920,
    y: 390,
    w: 276,
    h: 146,
    doorX: 4058,
    doorY: 552,
    roofColor: '#14b8a6',
    trimColor: '#ccfbf1',
    signBg: '#0f766e',
    icon: '🏘️',
    height: 60,
  },
  {
    id: 'tsingyi_mall',
    name: '青衣城商場',
    shortSign: '青衣城商場',
    district: 'ocean',
    kind: 'mall',
    interiorType: 'mall',
    interiorLabel: '商場內部',
    x: 4160,
    y: 660,
    w: 258,
    h: 132,
    doorX: 4289,
    doorY: 806,
    roofColor: '#f59e0b',
    trimColor: '#fef3c7',
    signBg: '#b45309',
    icon: '🏬',
    height: 58,
  },
  {
    id: 'mtr_tsingyi',
    name: '港鐵青衣站',
    shortSign: '港鐵青衣站',
    district: 'ocean',
    kind: 'mtr',
    interiorType: 'mtr',
    interiorLabel: '港鐵站大堂',
    x: 4460,
    y: 660,
    w: 214,
    h: 120,
    doorX: 4567,
    doorY: 794,
    roofColor: '#be123c',
    trimColor: '#ffe4e6',
    signBg: '#9f1239',
    icon: '🚇',
  },
  {
    id: 'house_villa_bld',
    name: '豪華海景別墅',
    shortSign: '海景別墅',
    district: 'ocean',
    kind: 'house',
    houseId: 'house_villa',
    x: 4815,
    y: 560,
    w: 245,
    h: 136,
    doorX: 4937,
    doorY: 710,
    roofColor: '#0284c7',
    trimColor: '#e0f2fe',
    signBg: '#0369a1',
    icon: '🏰',
  },
  {
    id: 'tsingyi_cafe',
    name: '青衣茶餐廳',
    shortSign: '青衣茶餐廳',
    district: 'ocean',
    kind: 'food',
    x: 3920,
    y: 1095,
    w: 218,
    h: 124,
    doorX: 4029,
    doorY: 1234,
    roofColor: '#ef4444',
    trimColor: '#fee2e2',
    signBg: '#b91c1c',
    icon: '🍳',
    acquirablePrice: 380,
    factionId: 'food_guild',
    menu: [
      { name: '青衣沙嗲牛麵', price: 11, stamina: 42, desc: '青衣街坊人氣早餐！' },
      { name: '凍檸茶少甜', price: 8, stamina: 26, desc: '海邊飲一杯最爽快！' },
      { name: '海島滋味全餐', price: 22, stamina: 100, desc: '體力即時恢復 100%！' },
    ],
  },
  {
    id: 'tsingyi_convenience',
    name: '青衣便利店',
    shortSign: '便利店',
    district: 'ocean',
    kind: 'convenience',
    x: 4185,
    y: 1095,
    w: 196,
    h: 120,
    doorX: 4283,
    doorY: 1230,
    roofColor: '#16a34a',
    trimColor: '#dcfce7',
    signBg: '#15803d',
    icon: '🏪',
    acquirablePrice: 280,
    factionId: 'food_guild',
    menu: [
      { name: '飯糰能量包', price: 7, stamina: 28, desc: '方便快捷又好味！' },
      { name: '鮮奶樽裝飲', price: 9, stamina: 34, desc: '補鈣又提神！' },
      { name: '撈麵魚蛋杯', price: 13, stamina: 52, desc: '香港學生最愛小食！' },
    ],
  },
  {
    id: 'tsingyi_stadium',
    name: '青衣運動場',
    shortSign: '青衣運動場',
    district: 'ocean',
    kind: 'stadium',
    x: 4440,
    y: 1220,
    w: 280,
    h: 145,
    doorX: 4580,
    doorY: 1380,
    roofColor: '#dc2626',
    trimColor: '#fed7aa',
    signBg: '#b91c1c',
    icon: '🏟️',
    quizBankKey: 'park',
    height: 28,
  },
  {
    id: 'tsingyi_promenade_park',
    name: '青衣海濱公園',
    shortSign: '海濱公園',
    district: 'ocean',
    kind: 'park',
    x: 3920,
    y: 1380,
    w: 245,
    h: 128,
    doorX: 4042,
    doorY: 1524,
    roofColor: '#10b981',
    trimColor: '#d1fae5',
    signBg: '#047857',
    icon: '🌴',
    quizBankKey: 'botanical',
  },
  {
    id: 'tsingyi_auto',
    name: '青衣修車點',
    shortSign: '青衣修車點',
    district: 'ocean',
    kind: 'auto_shop',
    x: 4820,
    y: 1180,
    w: 215,
    h: 122,
    doorX: 4927,
    doorY: 1318,
    roofColor: '#475569',
    trimColor: '#e2e8f0',
    signBg: '#0f172a',
    icon: '🛠️',
  },
  {
    id: 'culture_museum',
    name: '青衣中華文化館',
    shortSign: '文化館',
    district: 'ocean',
    kind: 'museum',
    x: 4820,
    y: 1450,
    w: 225,
    h: 130,
    doorX: 4932,
    doorY: 1595,
    roofColor: '#dc2626',
    trimColor: '#fef08a',
    signBg: '#b91c1c',
    icon: '🏯',
    quizBankKey: 'culture',
    factionId: 'book_club',
  },
  {
    id: 'lighthouse',
    name: '青衣海角燈塔',
    shortSign: '海角燈塔',
    district: 'ocean',
    kind: 'lighthouse',
    x: 4530,
    y: 350,
    w: 170,
    h: 140,
    doorX: 4615,
    doorY: 505,
    roofColor: '#ef4444',
    trimColor: '#fee2e2',
    signBg: '#b91c1c',
    icon: '🗼',
    quizBankKey: 'ocean',
    factionId: 'ocean_guard',
  },

  // ================= 8. 大嶼山 & 大澳離島漁村 =================
  {
    id: 'airport_island',
    name: '赤臘角機場',
    shortSign: '赤臘角機場',
    district: 'ocean',
    kind: 'airport',
    x: 4320,
    y: 2320,
    w: 360,
    h: 160,
    doorX: 4500,
    doorY: 2496,
    roofColor: '#0ea5e9',
    trimColor: '#e0f2fe',
    signBg: '#0284c7',
    icon: '✈️',
  },
  {
    id: 'container_port',
    name: '青衣貨櫃碼頭',
    shortSign: '貨櫃碼頭',
    district: 'ocean',
    kind: 'post',
    x: 4820,
    y: 2620,
    w: 250,
    h: 136,
    doorX: 4945,
    doorY: 2772,
    roofColor: '#d97706',
    trimColor: '#fef3c7',
    signBg: '#92400e',
    icon: '🚢',
    quizBankKey: 'ocean',
    factionId: 'ocean_guard',
  },
  {
    id: 'taio_seafood',
    name: '大澳海鮮檔',
    shortSign: '大澳海鮮檔',
    district: 'ocean',
    kind: 'food',
    x: 5705,
    y: 2630,
    w: 230,
    h: 130,
    doorX: 5820,
    doorY: 2776,
    roofColor: '#0284c7',
    trimColor: '#bae6fd',
    signBg: '#0369a1',
    icon: '🦐',
    menu: [
      { name: '大澳炭燒魷魚', price: 11, stamina: 40, desc: '離島漁村鮮味小食！' },
      { name: '蝦醬炒飯', price: 18, stamina: 72, desc: '大澳特產香味十足！' },
      { name: '海鮮大滿貫', price: 26, stamina: 100, desc: '體力瞬間回滿 100%！' },
    ],
  },
  // ================= Stage B 新增地標與終極物業 =================
  {
    id: 'civic_board',
    name: '全城公建規劃處',
    shortSign: '公建規劃處',
    district: 'civic',
    kind: 'civic_board',
    x: 2295,
    y: 1272,
    w: 176,
    h: 110,
    doorX: 2383,
    doorY: 1396,
    roofColor: '#0284c7',
    trimColor: '#e0f2fe',
    signBg: '#0369a1',
    icon: '🏗️',
  },
  {
    id: 'pet_shop',
    name: '香港識字寵物店',
    shortSign: '識字寵物店',
    district: 'market',
    kind: 'pet_shop',
    x: 1715,
    y: 818,
    w: 192,
    h: 112,
    doorX: 1811,
    doorY: 944,
    roofColor: '#f59e0b',
    trimColor: '#fef3c7',
    signBg: '#d97706',
    icon: '🐾',
  },
  {
    id: 'house_peak_mansion_bld',
    name: '山頂海景獨立屋',
    shortSign: '山頂獨立屋',
    district: 'hk_island',
    kind: 'house',
    houseId: 'house_peak_mansion',
    x: 2560,
    y: 2350,
    w: 220,
    h: 140,
    doorX: 2670,
    doorY: 2506,
    roofColor: '#fef3c7',
    trimColor: '#f59e0b',
    signBg: '#b45309',
    icon: '🏰',
    height: 68,
  },
  {
    id: 'house_yacht_club_bld',
    name: '私人遊艇會泊位',
    shortSign: '私人遊艇會',
    district: 'ocean',
    kind: 'house',
    houseId: 'house_yacht_club',
    x: 4240,
    y: 1435,
    w: 220,
    h: 136,
    doorX: 4350,
    doorY: 1586,
    roofColor: '#0f172a',
    trimColor: '#eab308',
    signBg: '#0369a1',
    icon: '🛥️',
    height: 50,
  },
];

export const TRANSIT_STOPS: TransitStopDef[] = [
  { id: 'stop_campus_bus', name: '櫻桃街公園巴士站', district: 'campus', mode: 'bus', x: 425, y: 498, roadX: 425, roadY: 550 },
  { id: 'stop_campus_taxi', name: '圖書館的士站', district: 'campus', mode: 'taxi', x: 1075, y: 498, roadX: 1075, roadY: 550 },
  { id: 'stop_market_bus', name: '聖安娜商店街巴士站', district: 'market', mode: 'bus', x: 1725, y: 498, roadX: 1725, roadY: 550 },
  { id: 'stop_market_taxi', name: '亞皆老街的士站', district: 'market', mode: 'taxi', x: 2375, y: 498, roadX: 2375, roadY: 550 },
  { id: 'stop_park_bus', name: '快樂動物園巴士站', district: 'park', mode: 'bus', x: 425, y: 1400, roadX: 425, roadY: 1450 },
  { id: 'stop_park_taxi', name: '翠綠湖的士站', district: 'park', mode: 'taxi', x: 1075, y: 1400, roadX: 1075, roadY: 1450 },
  { id: 'stop_civic_bus', name: '啟德機場巴士站', district: 'civic', mode: 'bus', x: 1725, y: 1840, roadX: 1725, roadY: 1900 },
  { id: 'stop_civic_taxi', name: '香港銀行的士站', district: 'civic', mode: 'taxi', x: 2375, y: 1055, roadX: 2375, roadY: 1000 },
  { id: 'stop_tsingyi_bus', name: '青衣城巴士站', district: 'ocean', mode: 'bus', x: 4280, y: 920, roadX: 4280, roadY: 960 },
  { id: 'stop_tsingyi_taxi', name: '青怡花園的士站', district: 'ocean', mode: 'taxi', x: 4050, y: 580, roadX: 4050, roadY: 600 },
  { id: 'stop_lantau_bus', name: '大嶼山赤臘角巴士站', district: 'ocean', mode: 'bus', x: 4480, y: 2512, roadX: 4480, roadY: 2540 },
  { id: 'stop_hk_bus', name: '中環軒尼詩道巴士站', district: 'hk_island', mode: 'bus', x: 2040, y: 2450, roadX: 2040, roadY: 2430 },
];

export const PHONE_BOOTHS: PhoneBoothDef[] = [
  { id: 'phone_campus', district: 'campus', x: 690, y: 495, label: '櫻桃街電話亭' },
  { id: 'phone_market', district: 'market', x: 1475, y: 495, label: '彌敦道電話亭' },
  { id: 'phone_park', district: 'park', x: 690, y: 1395, label: '柯士甸道電話亭' },
  { id: 'phone_civic', district: 'civic', x: 2170, y: 1395, label: '廣東道電話亭' },
  { id: 'phone_tsingyi', district: 'ocean', x: 4380, y: 1095, label: '青衣社區電話亭' },
];

export const CITY_NPCS: CityNpcDef[] = [
  {
    id: 'npc_librarian',
    name: '林館長',
    role: '圖書館長',
    district: 'campus',
    x: 939,
    y: 420,
    icon: '👩‍🏫',
    shirtColor: '#4338ca',
    preferredMission: 'radical_hunt',
    greeting: '哎呀！大風把招牌上的字吹散了，快幫我找回兩個部首零件拼裝吧！',
  },
  {
    id: 'npc_teacher',
    name: '陳老師',
    role: '小學老師',
    district: 'campus',
    x: 332,
    y: 420,
    icon: '👨‍🏫',
    shirtColor: '#1d4ed8',
    preferredMission: 'typo_patrol',
    greeting: '錯字小精靈又調皮了！快到街上巡邏找出寫錯的招牌修復好！',
  },
  {
    id: 'npc_baker',
    name: '阿明師傅',
    role: '聖安娜師傅',
    district: 'market',
    x: 1580,
    y: 420,
    icon: '👨‍🍳',
    shirtColor: '#ea580c',
    preferredMission: 'delivery',
    greeting: '剛出爐的聖安娜牛角包超香！麻煩你快遞送到指定地點吧！',
  },
  {
    id: 'npc_florist',
    name: '小花姐姐',
    role: '花店店長',
    district: 'market',
    x: 1810,
    y: 420,
    icon: '👩‍🌾',
    shirtColor: '#db2777',
    preferredMission: 'typo_patrol',
    greeting: '商店街的招牌好像被動了手腳，可以幫我們檢查有沒有錯別字嗎？',
  },
  {
    id: 'npc_zookeeper',
    name: '大象園長',
    role: '動物園長',
    district: 'park',
    x: 315,
    y: 1320,
    icon: '🧑‍🌾',
    shirtColor: '#15803d',
    preferredMission: 'radical_hunt',
    greeting: '動物園區的漢字拼圖缺了兩個部件，幫我一起在公園區找齊吧！',
  },
  {
    id: 'npc_taxi_guide',
    name: '黃司機',
    role: '熱心司機',
    district: 'park',
    x: 1120,
    y: 1370,
    icon: '🚕',
    shirtColor: '#ca8a04',
    preferredMission: 'taxi_clue',
    greeting: '車上有位小乘客只給了一個中文線索，你能猜出他要去哪裡並載他過去嗎？',
  },
  {
    id: 'npc_police',
    name: '李Sir',
    role: '警察叔叔',
    district: 'civic',
    x: 1592,
    y: 1300,
    icon: '👮',
    shirtColor: '#1e3a8a',
    preferredMission: 'typo_patrol',
    greeting: '小偵探你好！有 2 名條紋衣小偷在街上潛伏（小地圖看不到），穿上制服抓他們關進監獄 2 分鐘！',
  },
  {
    id: 'npc_postman',
    name: '王郵差',
    role: '快樂郵差',
    district: 'civic',
    x: 2482,
    y: 1305,
    icon: '📮',
    shirtColor: '#16a34a',
    preferredMission: 'delivery',
    greeting: '這裡有一份限時急件！請看清楚訂單地址，可過青衣跨海大橋、開船或搭飛機送往青衣島喔！',
  },
];

export const PEDESTRIAN_BUBBLES: string[] = [
  '青衣跨海大橋開通啦，好壯觀！',
  '記得去香港銀行或 ATM 存錢防小偷！',
  '青怡花園現在 2000 元就能買到囉！',
  '太平山窄山徑只能步行或騎單車／電單車！',
  '聽說有兩個穿條紋衣的傢伙在街上晃…',
  '坐港鐵或海底隧道去中環超方便！',
  '聖安娜剛出爐的牛角包好香啊～',
  '回家休息讀 20 秒學習卡好充實！',
];

export function getDistrictAt(x: number, y: number): DistrictId {
  if (x >= 3680) return 'ocean';
  if (x > VICTORIA_HARBOUR.x && y >= VICTORIA_HARBOUR.y && y < VICTORIA_HARBOUR.y + VICTORIA_HARBOUR.h) {
    return 'ocean';
  }
  if (y >= 2000) {
    return x < 1480 ? 'country_park' : 'hk_island';
  }
  if (x >= 2780) return 'ocean';
  if (x < 1400 && y < 1000) return 'campus';
  if (x >= 1400 && y < 1000) return 'market';
  if (x < 1400 && y >= 1000) return 'park';
  return 'civic';
}

export function getBuildingById(id: string): CityBuilding | undefined {
  return CITY_BUILDINGS.find((b) => b.id === id);
}

export function getHouseById(id: string): HouseDef | undefined {
  return CITY_HOUSES.find((h) => h.id === id);
}
