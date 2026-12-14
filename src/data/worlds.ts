import type { MissionNpcDef, MissionSpecialType, WorldId, WorldMeta, ZoneDef } from '../types/game';

export const ZONE_W = 380;
export const ZONE_H = 320;
export const WORLD_W = ZONE_W * 4; // 1520
export const WORLD_H = ZONE_H * 2; // 640

export const WORLD_META: Record<WorldId, WorldMeta> = {
  p1: {
    id: 'p1',
    badge: '🎒 小一世界',
    shortLabel: '小一世界',
    title: '小一基礎漢字香港城',
    skyTop: '#0f172a',
    skyBottom: '#0284c7',
    harbourTint: '#0369a1',
  },
  p2: {
    id: 'p2',
    badge: '📘 小二世界',
    shortLabel: '小二世界',
    title: '小二語文進階香港城',
    skyTop: '#1e1b4b',
    skyBottom: '#0369a1',
    harbourTint: '#1d4ed8',
  },
  p3: {
    id: 'p3',
    badge: '🎓 小三世界',
    shortLabel: '小三世界',
    title: '小三中華文化香港城',
    skyTop: '#172554',
    skyBottom: '#0284c7',
    harbourTint: '#1e3a8a',
  },
};

type RawZoneTuple = [name: string, street: string, reqStars: number, bg: string, accent: string];

function makeZones(defs: RawZoneTuple[]): ZoneDef[] {
  return defs.map(([name, street, reqStars, bg, accent], id) => ({
    id,
    col: id % 4,
    row: Math.floor(id / 4),
    name,
    street,
    reqStars,
    bg,
    accent,
  }));
}

export const WORLD_ZONES: Record<WorldId, ZoneDef[]> = {
  p1: makeZones([
    ['🌳 屋邨公園', '樂富聯合道', 0, '#dcfce7', '#15803d'],
    ['🍜 茶餐廳街市', '旺角花園街', 2, '#ffedd5', '#c2410c'],
    ['🚇 港鐵與學校', '金鐘道', 4, '#dbeafe', '#1d4ed8'],
    ['🐼 香港動物園', '雅賓利道', 6, '#ecfccb', '#4d7c0f'],
    ['⛴️ 維港海濱', '尖沙咀海旁', 8, '#e0f2fe', '#0369a1'],
    ['📚 中央圖書館', '高士威道', 10, '#f3e8ff', '#7e22ce'],
    ['⛰️ 太平山頂', '山頂道', 12, '#fef9c3', '#a16207'],
    ['🎡 海洋樂園', '黃竹坑道', 14, '#fce7f3', '#be185d'],
  ]),
  p2: makeZones([
    ['🏮 黃大仙祠', '竹園道', 0, '#fef3c7', '#b45309'],
    ['🌉 青馬大橋', '青嶼幹線', 2, '#e0f2fe', '#0369a1'],
    ['🪷 昂坪大佛', '昂坪路', 4, '#f3e8ff', '#6d28d9'],
    ['✈️ 香港機場', '暢達路', 6, '#dbeafe', '#1e40af'],
    ['🏛️ 文化博物館', '文林路', 8, '#fce7f3', '#9d174d'],
    ['🏟️ 啟德體育園', '承啟道', 10, '#dcfce7', '#15803d'],
    ['🦩 香港濕地', '濕地公園路', 12, '#ecfccb', '#3f6212'],
    ['⭐ 星光大道', '梳士巴利道', 14, '#ffedd5', '#c2410c'],
  ]),
  p3: makeZones([
    ['🏯 香港故宮', '博物館道', 0, '#fee2e2', '#b91c1c'],
    ['🚃 港島叮叮', '德輔道中', 2, '#fef9c3', '#a16207'],
    ['📜 饒宗頤館', '青山道', 4, '#dcfce7', '#166534'],
    ['🏖️ 赤柱美利樓', '赤柱大街', 6, '#e0f2fe', '#0284c7'],
    ['🛶 大澳水鄉', '吉慶街', 8, '#ffedd5', '#c2410c'],
    ['🦁 獅子山公園', '竹園道', 10, '#ecfccb', '#4d7c0f'],
    ['🧧 沙田車公廟', '車公廟路', 12, '#fce7f3', '#be185d'],
    ['🏙️ 環球貿易', '柯士甸道西', 14, '#ede9fe', '#6d28d9'],
  ]),
};

function makeNpc(
  world: WorldId,
  id: string,
  zone: number,
  ox: number,
  oy: number,
  icon: string,
  label: string,
  title: string,
  bg: string,
  bankKey: string | null,
  specialType: MissionSpecialType = null
): MissionNpcDef {
  const z = WORLD_ZONES[world][zone];
  return {
    id,
    world,
    zone,
    ox,
    oy,
    x: z.col * ZONE_W + ox,
    y: z.row * ZONE_H + oy,
    r: 22,
    icon,
    label,
    title,
    bg,
    bankKey,
    specialType,
  };
}

export const WORLD_NPCS: Record<WorldId, MissionNpcDef[]> = {
  p1: [
    makeNpc('p1', 'p1_fountain', 0, 128, 178, '⛲', '噴水池聽音', '屋邨公園・噴水池聽音辨字', 'bg-emerald-600', 'p1_fountain'),
    makeNpc('p1', 'p1_alchemy', 0, 260, 178, '⚗️', '部件煉金台', '屋邨公園・部件煉金台', 'bg-teal-600', null, 'alchemy'),
    makeNpc('p1', 'p1_cafe', 1, 130, 178, '☕', '茶餐廳點餐', '茶餐廳・小夥計認字點餐', 'bg-orange-600', 'p1_cafe'),
    makeNpc('p1', 'p1_monster', 1, 258, 178, '👾', '捉錯字怪獸', '街市・捉錯字怪獸對戰', 'bg-rose-600', null, 'monster'),
    makeNpc('p1', 'p1_mtr', 2, 130, 178, '🚆', '港鐵方位題', '港鐵與學校・方位語境填充', 'bg-blue-600', 'p1_mtr'),
    makeNpc('p1', 'p1_stroke', 2, 258, 178, '🖌️', '筆順魔法陣', '校園・筆順魔法陣', 'bg-indigo-600', null, 'stroke'),
    makeNpc('p1', 'p1_zoo', 3, 190, 178, '🐼', '動物園線索', '香港動物園・動物漢字線索', 'bg-lime-600', 'p1_zoo'),
    makeNpc('p1', 'p1_harbour', 4, 190, 178, '⛴️', '維港反義詞', '維港海濱・反義詞配對', 'bg-sky-600', 'p1_harbour'),
    makeNpc('p1', 'p1_library', 5, 190, 178, '📖', '圖書館量詞', '中央圖書館・量詞配對', 'bg-purple-600', 'p1_library'),
    makeNpc('p1', 'p1_peak', 6, 190, 178, '⛰️', '山頂選字題', '太平山頂・山頂語境選字', 'bg-amber-600', 'p1_peak'),
    makeNpc('p1', 'p1_ocean', 7, 190, 178, '🐬', '小一總挑戰', '海洋樂園・小一終極總複習', 'bg-pink-600', 'p1_ocean'),
  ],
  p2: [
    makeNpc('p2', 'p2_wongtaisin', 0, 190, 178, '🏮', '形近字理', '黃大仙祠・形近同音與字理', 'bg-amber-600', 'p2_wongtaisin'),
    makeNpc('p2', 'p2_tsingma', 1, 190, 178, '🌉', '疊詞成語', '青馬大橋・疊詞詞性與成語', 'bg-sky-600', 'p2_tsingma'),
    makeNpc('p2', 'p2_ngongping', 2, 190, 178, '🪷', '標點考驗', '昂坪大佛・標點符號考驗', 'bg-purple-600', 'p2_ngongping'),
    makeNpc('p2', 'p2_airport', 3, 190, 178, '✈️', '句式改寫', '香港機場・把被與反問句', 'bg-blue-600', 'p2_airport'),
    makeNpc('p2', 'p2_museum', 4, 190, 178, '🏛️', '古詩誦讀', '文化博物館・經典古詩挑戰', 'bg-rose-600', 'p2_museum'),
    makeNpc('p2', 'p2_kaitak', 5, 190, 178, '🏟️', '比喻擬人', '啟德體育園・比喻與擬人', 'bg-emerald-600', 'p2_kaitak'),
    makeNpc('p2', 'p2_wetland', 6, 190, 178, '🦩', '閱讀順敘', '濕地公園・故事大意與順敘', 'bg-lime-600', 'p2_wetland'),
    makeNpc('p2', 'p2_avenue', 7, 190, 178, '⭐', '書信邀請', '星光大道・書信與邀請卡', 'bg-orange-600', 'p2_avenue'),
  ],
  p3: [
    makeNpc('p3', 'p3_palace', 0, 190, 178, '🏯', '錯字成語', '香港故宮・錯別字與擬聲成語', 'bg-red-600', 'p3_palace'),
    makeNpc('p3', 'p3_tram', 1, 190, 178, '🚃', '助詞標點', '港島叮叮・助詞與進階標點', 'bg-amber-600', 'p3_tram'),
    makeNpc('p3', 'p3_jao', 2, 190, 178, '📜', '字典病句', '饒宗頤館・查字典與改病句', 'bg-emerald-600', 'p3_jao'),
    makeNpc('p3', 'p3_stanley', 3, 190, 178, '🏖️', '六何策略', '赤柱美利樓・六何法閱讀', 'bg-sky-600', 'p3_stanley'),
    makeNpc('p3', 'p3_taio', 4, 190, 178, '🛶', '實用文體', '大澳水鄉・日記便條賀卡傳單', 'bg-orange-600', 'p3_taio'),
    makeNpc('p3', 'p3_lionrock', 5, 190, 178, '🦁', '說明寓言', '獅子山公園・說明文與寓言', 'bg-lime-600', 'p3_lionrock'),
    makeNpc('p3', 'p3_chekung', 6, 190, 178, '🧧', '傳統文化', '沙田車公廟・節日禮儀書面語', 'bg-pink-600', 'p3_chekung'),
    makeNpc('p3', 'p3_icc', 7, 190, 178, '🏙️', '小三終極', '環球貿易廣場・小三終極挑戰', 'bg-violet-600', 'p3_icc'),
  ],
};
