import type {
  CivicProjectId,
  DiscoveryZoneId,
  DrivingTrailId,
  HouseUpgradeId,
  PetId,
  QuizQuestion,
  VehicleTypeId,
} from '../types/game';

export const COLLECTOR_VEHICLE_IDS: VehicleTypeId[] = [
  'hk_tram',
  'vintage_bus',
  'red_minibus',
  'luxury_yacht',
  'prop_plane',
];

export interface CivicProjectDef {
  id: CivicProjectId;
  name: string;
  icon: string;
  cost: number;
  x: number;
  y: number;
  summary: string;
  effectText: string;
}

export const CIVIC_PROJECTS: CivicProjectDef[] = [
  {
    id: 'civic_ped_bridge',
    name: '青衣南跨海步行捷徑橋',
    icon: '🌉',
    cost: 1200,
    x: 3230,
    y: 1520,
    summary: '在市政廣場與青衣島南岸之間加建一條風景優美的跨海人行及單車大橋！',
    effectText: '永久開啟南部跨海步行／單車／電單車捷徑，船隻照常橋下通行！',
  },
  {
    id: 'civic_school_park',
    name: '油蔴地小學戶外圖書樂園',
    icon: '📖',
    cost: 1400,
    x: 420,
    y: 410,
    summary: '替「油蔴地天主教小學」擴建露天閱讀涼亭與彩色滑梯遊樂場！',
    effectText: '地圖永久新增校園閱讀樂園地標，校園區外觀更熱鬧溫馨！',
  },
  {
    id: 'civic_ferris_wheel',
    name: '維多利亞港海濱摩天輪',
    icon: '🎡',
    cost: 1800,
    x: 2660,
    y: 1120,
    summary: '在主城東岸海濱長廊興建巨型 3D 發光摩天輪，日夜緩緩轉動！',
    effectText: '永久新增港島海濱超級地標，夜晚霓虹轉動更夢幻！',
  },
  {
    id: 'civic_luxury_prison',
    name: '警局豪華雙人監倉升級',
    icon: '🚔',
    cost: 2200,
    x: 1620,
    y: 1420,
    summary: '替市民警察局升級藍金穹頂豪華監倉，改善社區治安與展示設施！',
    effectText: '警察每次成功抓捕小偷關進監獄 2 分鐘，額外獲得 +20 🪙 治安津貼！',
  },
  {
    id: 'civic_macau_shortcut',
    name: '港珠澳北線跨海捷徑大橋',
    icon: '🌉',
    cost: 10000,
    x: 8855,
    y: 1380,
    summary: '斥巨資興建連接「新界」與「澳門半島」的宏偉跨海捷徑大橋！',
    effectText: '永久縮短港珠澳跨區行車時間一半，並定期產生 +120 🪙 過橋費分紅（雙人同步可見）！',
  },
];

export interface SchoolExpansionStage {
  stage: 1 | 2 | 3;
  name: string;
  icon: string;
  cost: number;
  quizMultiplierBonusPct: number;
  desc: string;
}

export const SCHOOL_EXPANSION_STAGES: SchoolExpansionStage[] = [
  {
    stage: 1,
    name: '數碼圖書館翼樓',
    icon: '💻',
    cost: 3000,
    quizMultiplierBonusPct: 15,
    desc: '替母校「油蔴地天主教小學」永久興建玻璃幕牆數碼圖書館，答對中文題目金幣永久 +15%！',
  },
  {
    stage: 2,
    name: '室內冷氣運動場',
    icon: '🏀',
    cost: 5500,
    quizMultiplierBonusPct: 30,
    desc: '替母校永久擴建寬敞的室內運動場館，答對中文題目金幣永久提升至 +30%！',
  },
  {
    stage: 3,
    name: '校園星空天文台',
    icon: '🔭',
    cost: 8500,
    quizMultiplierBonusPct: 50,
    desc: '替母校校舍加建圓頂旋轉天文台！校園外觀全面壯大升級，答對中文題目金幣永久 +50%！',
  },
];

export interface BodyguardPackageDef {
  id: 'temp_10m' | 'permanent_vip';
  name: string;
  icon: string;
  cost: number;
  durationMs: number;
  permanent: boolean;
  desc: string;
}

export const BODYGUARD_PACKAGES: BodyguardPackageDef[] = [
  {
    id: 'temp_10m',
    name: '金牌西裝保鑣（10 分鐘合約）',
    icon: '🕶️',
    cost: 1500,
    durationMs: 10 * 60 * 1000,
    permanent: false,
    desc: '聘請西裝私人保鑣貼身跟隨（會一同上下車與登船），10 分鐘內見條紋衣小偷靠近即刻上前嚇跑！',
  },
  {
    id: 'permanent_vip',
    name: '終身尊貴私人保鑣（永久合約）',
    icon: '🛡️',
    cost: 6000,
    durationMs: 0,
    permanent: true,
    desc: '一次付清永久隨行！無論穿任何職業制服（郵差、大廚、機師等）都能安心攜帶巨款暢遊港澳！',
  },
];

export interface HouseUpgradeDef {
  id: HouseUpgradeId;
  name: string;
  icon: string;
  cost: number;
  desc: string;
}

export const HOUSE_UPGRADES: HouseUpgradeDef[] = [
  {
    id: 'multi_garage',
    name: '多層私人車庫',
    icon: '🅿️',
    cost: 600,
    desc: '升級自家車庫為精品展示層，方便保存更多改裝愛車與典藏載具！',
  },
  {
    id: 'rooftop_garden',
    name: '天台花園',
    icon: '🌿',
    cost: 500,
    desc: '回家進行 20 秒閱讀休息完成後，額外獲得 +10 🪙 綠色生活獎學金！',
  },
  {
    id: 'trophy_room',
    name: '字卡獎盃陳列室',
    icon: '🏆',
    cost: 700,
    desc: '在家中永久展示你的黃金部首、榮譽星與學會字詞獎盃！',
  },
];

export interface PetCatalogItem {
  id: PetId;
  name: string;
  icon: string;
  price: number;
  color: string;
  accent: string;
  desc: string;
}

export const PET_CATALOG: PetCatalogItem[] = [
  {
    id: 'shiba',
    name: '港風小柴犬',
    icon: '🐕',
    price: 380,
    color: '#d97706',
    accent: '#fef3c7',
    desc: '忠心可愛的柴犬，會陪你散步、同乘單車與船隻，配戴項圈可嗅出字卡與劫匪！',
  },
  {
    id: 'cat',
    name: '茶餐廳花貓',
    icon: '🐱',
    price: 420,
    color: '#f59e0b',
    accent: '#78350f',
    desc: '靈敏又愛撒嬌的花貓店長，陪你探索商店街與夜色霓虹！',
  },
  {
    id: 'parrot',
    name: '識字綠鸚鵡',
    icon: '🦜',
    price: 520,
    color: '#10b981',
    accent: '#facc15',
    desc: '會跟著飛翔的小鸚鵡，最喜歡陪你聽粵語讀音與收集成語字卡！',
  },
  {
    id: 'mini_dino',
    name: '迷你小恐龍',
    icon: '🦖',
    price: 880,
    color: '#06b6d4',
    accent: '#fde047',
    desc: '超級罕見的可愛小恐龍夥伴，陪你稱霸港澳大街小巷！',
  },
];

export interface GachaItemDef {
  id: string;
  name: string;
  icon: string;
  kind: 'poster' | 'paint' | 'trail';
  rarity: 'common' | 'rare';
  desc: string;
  hex?: string;
  trailId?: DrivingTrailId;
}

export const GACHA_POOL: GachaItemDef[] = [
  { id: 'poster_starferry', name: '懷舊天星小輪海報', icon: '⛴️', kind: 'poster', rarity: 'common', desc: '經典維多利亞港綠白小輪插畫收藏！' },
  { id: 'poster_tram', name: '百年叮叮電車海報', icon: '🚋', kind: 'poster', rarity: 'common', desc: '港島軒尼詩道雙層電車復古海報！' },
  { id: 'poster_kaitak', name: '啟德飛龍紀念海報', icon: '✈️', kind: 'poster', rarity: 'rare', desc: '超稀有的九龍城啟德機場經典時刻！' },
  { id: 'poster_dimsum', name: '港式飲茶點心圖鑑', icon: '🥟', kind: 'poster', rarity: 'common', desc: '蝦餃、燒賣、叉燒包齊聚一堂！' },
  { id: 'poster_neon', name: '廟街霓虹招牌畫作', icon: '🏮', kind: 'poster', rarity: 'rare', desc: '夜晚亮燈時最迷人的香港街景！' },
  { id: 'poster_tsingma', name: '港珠澳大橋日落明信片', icon: '🌉', kind: 'poster', rarity: 'common', desc: '金色夕陽映照跨海大橋的絕美畫面！' },
  { id: 'paint_sakura', name: '櫻花粉晶車漆', icon: '🌸', kind: 'paint', rarity: 'common', desc: '溫柔可愛的特別版塗裝色彩！', hex: '#f472b6' },
  { id: 'paint_gold', name: '皇家金箔車漆', icon: '🥇', kind: 'paint', rarity: 'rare', desc: '閃閃發光的冠軍專屬限定車色！', hex: '#eab308' },
  { id: 'paint_mint', name: '薄荷冰川車漆', icon: '🧊', kind: 'paint', rarity: 'common', desc: '清爽消暑的港式薄荷雪糕色！', hex: '#2dd4bf' },
  { id: 'paint_lavender', name: '紫羅蘭霓虹漆', icon: '💜', kind: 'paint', rarity: 'common', desc: '適合夜晚巡遊的時尚紫色車身！', hex: '#a855f7' },
  { id: 'paint_jade', name: '翡翠港灣車漆', icon: '💚', kind: 'paint', rarity: 'rare', desc: '如維港碧波般亮麗的金屬翡翠綠！', hex: '#059669' },
  { id: 'trail_stars', name: '星光閃爍尾跡', icon: '✨', kind: 'trail', rarity: 'common', desc: '開車與騎單車時留下金色星光！', trailId: 'stars' },
  { id: 'trail_rainbow', name: '彩虹飛馳尾跡', icon: '🌈', kind: 'trail', rarity: 'rare', desc: '七彩光點一路跟隨你的愛車飄散！', trailId: 'rainbow' },
  { id: 'trail_neon', name: '賽博霓虹尾跡', icon: '💠', kind: 'trail', rarity: 'rare', desc: '充滿活力的青藍電光行駛特效！', trailId: 'neon' },
  { id: 'trail_sakura', name: '櫻花飄落尾跡', icon: '🌸', kind: 'trail', rarity: 'common', desc: '沿途灑落粉嫩櫻花瓣，浪漫又可愛！', trailId: 'sakura' },
];

export interface PassportStampDef {
  id: string;
  buildingId: string;
  name: string;
  icon: string;
  districtLabel: string;
}

export const PASSPORT_STAMPS: PassportStampDef[] = [
  { id: 'campus_school', buildingId: 'school', name: '油蔴地天主教小學', icon: '🏫', districtLabel: '校園住宅區' },
  { id: 'campus_park', buildingId: 'community_park', name: '櫻桃街公園', icon: '🌳', districtLabel: '校園住宅區' },
  { id: 'market_bakery', buildingId: 'bakery', name: '聖安娜餅屋', icon: '🥐', districtLabel: '熱鬧商店街' },
  { id: 'market_cafe', buildingId: 'tea_cafe', name: '茶餐廳老店', icon: '🧋', districtLabel: '熱鬧商店街' },
  { id: 'civic_bank', buildingId: 'bank_hq', name: '香港銀行總行', icon: '🏦', districtLabel: '市政廣場' },
  { id: 'civic_kaitak', buildingId: 'airport_main', name: '啟德機場', icon: '🛫', districtLabel: '啟德濱海' },
  { id: 'tsingyi_mall', buildingId: 'tsingyi_mall', name: '青衣城商場', icon: '🛍️', districtLabel: '青衣島' },
  { id: 'tsingyi_lighthouse', buildingId: 'lighthouse', name: '青衣海角燈塔', icon: '🗼', districtLabel: '青衣島' },
  { id: 'clk_airport', buildingId: 'airport_island', name: '赤臘角機場', icon: '🛬', districtLabel: '大嶼山' },
  { id: 'hk_peak', buildingId: 'peak_lookout', name: '山頂觀景台', icon: '⛰️', districtLabel: '港島摩天區' },
  { id: 'nt_tree', buildingId: 'taipo_tree', name: '大埔林村許願樹', icon: '🎋', districtLabel: '新界郊野' },
  { id: 'macau_stpaul', buildingId: 'ruins_st_paul', name: '大三巴牌坊', icon: '🏛️', districtLabel: '澳門半島' },
  { id: 'macau_cotai', buildingId: 'cotai_resort', name: '路氹金光渡假村', icon: '🏨', districtLabel: '澳門路氹城' },
];

export interface DiscoveryZoneDef {
  id: DiscoveryZoneId;
  name: string;
  icon: string;
  bounds: { x: number; y: number; w: number; h: number };
}

export const DISCOVERY_ZONES: DiscoveryZoneDef[] = [
  { id: 'campus', name: '九龍校園住宅區', icon: '🏫', bounds: { x: 0, y: 0, w: 1400, h: 1000 } },
  { id: 'market', name: '旺角熱鬧商店街', icon: '🛍️', bounds: { x: 1400, y: 0, w: 1550, h: 1000 } },
  { id: 'park', name: '大角咀公園動物園', icon: '🦁', bounds: { x: 0, y: 1000, w: 1400, h: 980 } },
  { id: 'civic', name: '市政廣場與啟德濱海', icon: '🏛️', bounds: { x: 1400, y: 1000, w: 1550, h: 980 } },
  { id: 'tsingyi', name: '放大版青衣島', icon: '🏝️', bounds: { x: 3580, y: 100, w: 1760, h: 1850 } },
  { id: 'new_territories', name: '新界郊野與沙田大埔', icon: '⛰️', bounds: { x: 5560, y: 120, w: 2800, h: 1780 } },
  { id: 'cheklapkok_taio', name: '大嶼山、大澳與港珠澳口岸', icon: '✈️', bounds: { x: 3900, y: 2050, w: 4050, h: 1950 } },
  { id: 'hk_island_park', name: '港島山頂與郊野水塘', icon: '⛰️', bounds: { x: 0, y: 1980, w: 3250, h: 1700 } },
  { id: 'macau', name: '澳門半島與路氹城', icon: '🏛️', bounds: { x: 9250, y: 550, w: 3150, h: 4250 } },
];

export const NO_PARKING_ZONES: { name: string; x: number; y: number; r: number }[] = [
  { name: '櫻桃街公園巴士站黃線', x: 425, y: 550, r: 85 },
  { name: '聖安娜商店街巴士站黃線', x: 1725, y: 550, r: 85 },
  { name: '彌敦道斑馬線禁區', x: 1400, y: 1000, r: 90 },
  { name: '市政大圓環禁停區', x: 2050, y: 1450, r: 105 },
  { name: '青衣城巴士站黃線', x: 4280, y: 860, r: 85 },
];

export const TRAFFIC_WARDEN_QUIZZES: QuizQuestion[] = [
  {
    prompt: '在香港，寫著「不准停車」的黃色雙實線旁，可以隨便泊車很久嗎？',
    speak: '喺香港，黃色雙實線旁邊可唔可以隨便泊車好耐？',
    correctLabel: '不可以，會阻礙交通',
    answerSpeak: '答啱喇！雙黃線唔可以停車，否則交通督導員會派牛肉乾㗎！',
    options: [
      { label: '不可以，會阻礙交通', correct: true },
      { label: '可以泊一整天', correct: false },
      { label: '只有單車可以橫放', correct: false },
    ],
  },
  {
    prompt: '下列哪一個繁體詞語代表「過馬路時要走的白色斑紋通道」？',
    speak: '邊一個詞語代表過馬路要行嘅白色條紋通道？',
    correctLabel: '斑馬線',
    answerSpeak: '答啱喇！過馬路記得行斑馬線，停一停、望一望！',
    options: [
      { label: '斑馬線', correct: true },
      { label: '飛機線', correct: false },
      { label: '海浪線', correct: false },
    ],
  },
  {
    prompt: '看見交通燈變成「紅公仔」時，行人應該怎樣做？',
    speak: '見到紅公仔交通燈，行人應該點做？',
    correctLabel: '停在人行道等候',
    answerSpeak: '正確！紅燈停，綠燈行，安全第一！',
    options: [
      { label: '停在人行道等候', correct: true },
      { label: '跑過馬路', correct: false },
      { label: '在馬路中央聊天', correct: false },
    ],
  },
];

export const RIDDLE_BLITZ_POOL: QuizQuestion[] = [
  {
    prompt: '成語填空：「一舉兩＿」（做一件事得到兩種好處）',
    speak: '成語填空：一舉兩咩？',
    correctLabel: '得',
    answerSpeak: '答啱！一舉兩得！',
    options: [{ label: '得', correct: true }, { label: '失', correct: false }, { label: '跑', correct: false }],
  },
  {
    prompt: '成語填空：「半途而＿」（做事做到一半就放棄）',
    speak: '成語填空：半途而咩？',
    correctLabel: '廢',
    answerSpeak: '正確！半途而廢，我哋做任何事都要堅持！',
    options: [{ label: '廢', correct: true }, { label: '飛', correct: false }, { label: '飯', correct: false }],
  },
  {
    prompt: '「氵」部首通常和什麼有關？',
    speak: '三點水部首通常同咩有關？',
    correctLabel: '水與液體',
    answerSpeak: '好叻！三點水同水、海、河、茶有關！',
    options: [{ label: '水與液體', correct: true }, { label: '火與太陽', correct: false }, { label: '木與樹林', correct: false }],
  },
  {
    prompt: '「海、江、河、湖」這幾個字有相同的什麼偏旁？',
    speak: '海、江、河、湖呢幾個字有咩相同偏旁？',
    correctLabel: '氵',
    answerSpeak: '啱晒！全部都係三點水！',
    options: [{ label: '氵', correct: true }, { label: '木', correct: false }, { label: '口', correct: false }],
  },
  {
    prompt: '成語填空：「雪中送＿」（在別人最困難時給予幫助）',
    speak: '成語填空：雪中送咩？',
    correctLabel: '炭',
    answerSpeak: '太棒了！雪中送炭！',
    options: [{ label: '炭', correct: true }, { label: '冰', correct: false }, { label: '傘', correct: false }],
  },
  {
    prompt: '「木」加「目」可以拼成哪一個繁體字？',
    speak: '木字加目字可以拼成咩字？',
    correctLabel: '相',
    answerSpeak: '答啱喇！互相嘅相！',
    options: [{ label: '相', correct: true }, { label: '林', correct: false }, { label: '休', correct: false }],
  },
  {
    prompt: '「日」加「月」可以拼成哪一個明亮的漢字？',
    speak: '日字加月字可以拼成咩字？',
    correctLabel: '明',
    answerSpeak: '好聰明！光明嘅明！',
    options: [{ label: '明', correct: true }, { label: '朋', correct: false }, { label: '早', correct: false }],
  },
  {
    prompt: '成語填空：「畫龍點＿」（寫文章或說話點出關鍵之處）',
    speak: '成語填空：畫龍點咩？',
    correctLabel: '睛',
    answerSpeak: '答啱喇！畫龍點睛！',
    options: [{ label: '睛', correct: true }, { label: '晴', correct: false }, { label: '精', correct: false }],
  },
];

export const STRAY_PET_CHALLENGES: Record<
  '花貓' | '柴犬' | '公園小猴',
  { prompt: string; speak: string; correctFood: string; options: string[] }
> = {
  花貓: {
    prompt: '走失的小花貓肚子餓了，請下車選出牠最喜歡吃的食物：',
    speak: '走失嘅花貓肚餓喇，佢最鍾意食咩呀？',
    correctFood: '鮮魚 🐟',
    options: ['鮮魚 🐟', '木頭 🪵', '石頭 🪨', '報紙 📰'],
  },
  柴犬: {
    prompt: '可愛的小柴犬一直搖尾巴，請選出最適合牠的食物：',
    speak: '小柴犬一直搖尾，邊一樣先係佢嘅食物呀？',
    correctFood: '骨頭 🦴',
    options: ['骨頭 🦴', '粉筆 🖍️', '書包 🎒', '雨傘 ☂️'],
  },
  公園小猴: {
    prompt: '櫻桃街公園的小猴子迷路了，快用牠最愛的水果哄牠回家：',
    speak: '公園嘅小猴子迷路喇，佢最鍾意食邊種水果？',
    correctFood: '香蕉 🍌',
    options: ['香蕉 🍌', '眼鏡 👓', '鉛筆 ✏️', '磚塊 🧱'],
  },
};

export const TOURIST_CLUES: { buildingId: string; clue: string; destName: string }[] = [
  { buildingId: 'school', clue: '「我想去海泓道看看很多小朋友上學讀書的小學！」', destName: '油蔴地天主教小學' },
  { buildingId: 'bank_hq', clue: '「我想把旅費存進最安全、金光閃閃的總行大樓！」', destName: '香港銀行總行' },
  { buildingId: 'lighthouse', clue: '「帶我去青衣島東岸，晚上會閃爍光柱指引船隻的地方！」', destName: '青衣海角燈塔' },
  { buildingId: 'peak_lookout', clue: '「我想坐叮叮電車再上高處，俯瞰整個維多利亞港！」', destName: '山頂觀景台' },
  { buildingId: 'taio_seafood', clue: '「聽說乘船才能抵達一座很有漁村風味、賣炭燒魷魚的離島！」', destName: '大澳海鮮檔' },
];

export const DOCTOR_PATIENT_QUIZZES: QuizQuestion[] = [
  {
    prompt: '市民說：「我跑太快有點流鼻水、發燒了。」醫生應該先開哪一類字卡叮嚀？',
    speak: '市民話發燒流鼻水，應該點樣照顧自己？',
    correctLabel: '多喝溫水休息',
    answerSpeak: '答啱喇！感冒發燒要多飲溫水同好好休息！',
    options: [
      { label: '多喝溫水休息', correct: true },
      { label: '狂喝冰凍汽水', correct: false },
      { label: '繼續淋雨奔跑', correct: false },
    ],
  },
  {
    prompt: '市民說：「我的眼睛看得好酸，黑板都有點模糊。」請問應該提醒他什麼？',
    speak: '市民話眼睛好攰，醫生應該提醒佢咩？',
    correctLabel: '望遠方保護眼睛',
    answerSpeak: '正確！睇書廿分鐘就要望下遠方休息下！',
    options: [
      { label: '望遠方保護眼睛', correct: true },
      { label: '關燈看手機', correct: false },
      { label: '大力揉眼睛', correct: false },
    ],
  },
  {
    prompt: '哪一個詞語表示「身體很健康、充滿精神」？',
    speak: '邊一個詞語代表身體好健康好精神？',
    correctLabel: '精神飽滿',
    answerSpeak: '答啱！祝你每日都精神飽滿！',
    options: [
      { label: '精神飽滿', correct: true },
      { label: '垂頭喪氣', correct: false },
      { label: '有氣無力', correct: false },
    ],
  },
];

export const CHEF_RECIPE_CARDS: {
  dish: string;
  icon: string;
  prompt: string;
  correct: string;
  options: string[];
  desc: string;
}[] = [
  {
    dish: '香滑蛋撻',
    icon: '🥧',
    prompt: '做一份香噴噴的港式「蛋撻」，最重要的餡料是哪一個詞語？',
    correct: '雞蛋與牛奶',
    options: ['雞蛋與牛奶', '辣椒與蒜頭', '白醋與醬油'],
    desc: '回復 +45% 體力並獲得 10 秒衝刺加速！',
  },
  {
    dish: '冰火菠蘿油',
    icon: '🥯',
    prompt: '港式「菠蘿油」裡面夾著的那一片冰涼香濃食材是什麼？',
    correct: '厚切牛油',
    options: ['厚切牛油', '生菜葉子', '花生米粒'],
    desc: '回復 +45% 體力並可與雙人夥伴共享加速！',
  },
  {
    dish: '醒神凍檸茶',
    icon: '🍋',
    prompt: '茶餐廳招牌「凍檸茶」最需要哪一種酸甜水果？',
    correct: '新鮮檸檬',
    options: ['新鮮檸檬', '熟透香蕉', '香甜榴槤'],
    desc: '立刻清醒衝刺 10 秒！',
  },
];

export const TYCOON_ANTIQUE_QUIZZES: QuizQuestion[] = [
  {
    prompt: '富豪收藏家想收購一件古董花瓶，上面刻著「＿益求精」，缺了哪一個字？',
    speak: '古董花瓶刻住「咩益求精」？',
    correctLabel: '精',
    answerSpeak: '好眼力！精益求精！',
    options: [{ label: '精', correct: true }, { label: '晴', correct: false }, { label: '清', correct: false }],
  },
  {
    prompt: '成語「飲水思＿」提醒我們做人要懂得感恩，空格應填什麼字？',
    speak: '成語飲水思咩？',
    correctLabel: '源',
    answerSpeak: '太厲害了！飲水思源，富豪送上豐厚賞金！',
    options: [{ label: '源', correct: true }, { label: '原', correct: false }, { label: '園', correct: false }],
  },
  {
    prompt: '下列哪個詞語代表「寶物非常珍貴、世上少有」？',
    speak: '邊個詞語代表寶物好珍貴好罕見？',
    correctLabel: '無價之寶',
    answerSpeak: '答啱喇！真係無價之寶！',
    options: [{ label: '無價之寶', correct: true }, { label: '隨處可見', correct: false }, { label: '一無所有', correct: false }],
  },
];

export const CNY_RIDDLE_QUIZZES: QuizQuestion[] = [
  {
    prompt: '🧧 新春燈謎：「恭喜發＿」下一句常常搭配「紅包拿來」或「步步高升」？',
    speak: '恭喜發咩？',
    correctLabel: '財',
    answerSpeak: '恭喜發財！新年快樂！',
    options: [{ label: '財', correct: true }, { label: '才', correct: false }, { label: '菜', correct: false }],
  },
  {
    prompt: '🧧 過年貼在門上倒過來寫的「福」字，代表什麼好兆頭？',
    speak: '將福字倒轉貼代表咩意思？',
    correctLabel: '福到了',
    answerSpeak: '答啱！福倒就係福到喇！',
    options: [{ label: '福到了', correct: true }, { label: '福不見了', correct: false }, { label: '福睡著了', correct: false }],
  },
];

export const MIDAUTUMN_LANTERN_QUIZZES: QuizQuestion[] = [
  {
    prompt: '🏮 中秋燈籠拼字：「月」字旁邊加上「口」與「明」的哪一部分代表夜晚「明月」？',
    speak: '邊一個成語形容中秋節月亮又圓又亮？',
    correctLabel: '花好月圓',
    answerSpeak: '答啱喇！中秋節花好月圓！',
    options: [{ label: '花好月圓', correct: true }, { label: '烏雲密佈', correct: false }, { label: '冰天雪地', correct: false }],
  },
  {
    prompt: '🏮 中秋節除了提燈籠賞月，最應景的傳統點心是什麼？',
    speak: '中秋節最應景嘅傳統點心係咩？',
    correctLabel: '月餅',
    answerSpeak: '答啱！食月餅賞明月最開心！',
    options: [{ label: '月餅', correct: true }, { label: '粽子', correct: false }, { label: '湯圓', correct: false }],
  },
];

export const RAIN_WORD_POOL = [
  { char: '雨', word: '驟雨' },
  { char: '傘', word: '雨傘' },
  { char: '虹', word: '彩虹' },
  { char: '風', word: '風球' },
  { char: '雲', word: '烏雲' },
  { char: '雷', word: '打雷' },
];
