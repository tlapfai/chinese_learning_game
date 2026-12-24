import type {
  FactionGraffitiDef,
  FactionId,
  GoldenRadicalDef,
  HornSoundId,
  QuizQuestion,
  StationeryItemId,
  StuntRampDef,
} from '../types/game';

// =========================================================================
// 1. 20 HIDDEN GLOWING GOLDEN RADICALS (15 Mainland/Beach + 5 on 青衣島!)
// =========================================================================
export const GOLDEN_RADICALS: GoldenRadicalDef[] = [
  // Campus (4)
  { id: 'gr_01', char: '日', meaning: '太陽、光亮與時間', district: 'campus', x: 155, y: 420 },
  { id: 'gr_02', char: '月', meaning: '月亮與身體部位', district: 'campus', x: 710, y: 260 },
  { id: 'gr_03', char: '木', meaning: '樹木與木頭製品', district: 'campus', x: 300, y: 885 },
  { id: 'gr_04', char: '言', meaning: '說話與語言表達', district: 'campus', x: 1235, y: 885 },
  // Market (4)
  { id: 'gr_05', char: '食', meaning: '食物與用餐相關', district: 'market', x: 1995, y: 250 },
  { id: 'gr_06', char: '艹', meaning: '花草與植物蔬菜', district: 'market', x: 1600, y: 445 },
  { id: 'gr_07', char: '金', meaning: '金屬與珍貴寶物', district: 'market', x: 2638, y: 420 },
  { id: 'gr_08', char: '女', meaning: '女性與家人稱謂', district: 'market', x: 1635, y: 885 },
  // Park (4)
  { id: 'gr_09', char: '水', meaning: '流水、湖泊與海洋', district: 'park', x: 155, y: 1340 },
  { id: 'gr_10', char: '鳥', meaning: '會飛的鳥類動物', district: 'park', x: 620, y: 1740 },
  { id: 'gr_11', char: '山', meaning: '高山與自然地勢', district: 'park', x: 1330, y: 1220 },
  { id: 'gr_12', char: '土', meaning: '大地、泥土與建築', district: 'park', x: 1220, y: 1580 },
  // Civic + Beach (3)
  { id: 'gr_13', char: '火', meaning: '火焰、溫暖與光明', district: 'civic', x: 1960, y: 1140 },
  { id: 'gr_14', char: '心', meaning: '心情、想法與感受', district: 'civic', x: 2638, y: 1320 },
  { id: 'gr_15', char: '手', meaning: '手的動作與拿取', district: 'ocean', x: 2860, y: 1200 },
  // 放大版青衣島、大嶼山 & 大澳離島漁村 (5!)
  { id: 'gr_16', char: '魚', meaning: '魚類與海產鮮味', district: 'ocean', x: 5640, y: 2855 },
  { id: 'gr_17', char: '目', meaning: '眼睛與仔細觀看', district: 'ocean', x: 4040, y: 600 },
  { id: 'gr_18', char: '口', meaning: '嘴巴、叫聲與入口', district: 'ocean', x: 4540, y: 940 },
  { id: 'gr_19', char: '門', meaning: '大門、開關與通道', district: 'ocean', x: 4920, y: 1620 },
  { id: 'gr_20', char: '雨', meaning: '雨水與天氣變化', district: 'ocean', x: 4520, y: 2540 },
];

export const RADICAL_MILESTONES: {
  count: number;
  title: string;
  rewardCoins: number;
  desc: string;
}[] = [
  { count: 5, title: '黃金部首新手獎盃', rewardCoins: 80, desc: '獲得 80 金幣 + 住處黃金獎座！' },
  { count: 10, title: '漢字尋寶達人徽章', rewardCoins: 150, desc: '獲得 150 金幣 + 免費贈送文具禮包！' },
  { count: 15, title: '青衣島探險家金盾', rewardCoins: 240, desc: '獲得 240 金幣 + 解鎖閃電電動跑車！' },
  { count: 20, title: '傳奇繁體字大收藏家', rewardCoins: 500, desc: '集齊全部 20 個黃金部首！獲得 500 金幣超級大獎！' },
];

// =========================================================================
// 2. STUNT RAMPS WITH FLOATING SKY WORD SIGNS (ZERO EMOJI WORDS)
// =========================================================================
export const STUNT_RAMPS: StuntRampDef[] = [
  {
    id: 'ramp_sakura',
    name: '櫻桃街飛躍跳台',
    x: 540,
    y: 528,
    w: 72,
    h: 44,
    dir: 'east',
    correctWord: '晴朗',
    wrongWord: '情朗',
    signOffsetX: 112,
    signOffsetY: 0,
  },
  {
    id: 'ramp_nathan',
    name: '彌敦道特技跳台',
    x: 1378,
    y: 700,
    w: 44,
    h: 72,
    dir: 'south',
    correctWord: '圖書館',
    wrongWord: '圖書官',
    signOffsetX: 0,
    signOffsetY: 115,
  },
  {
    id: 'ramp_austin',
    name: '柯士甸道彩虹跳台',
    x: 1130,
    y: 1428,
    w: 72,
    h: 44,
    dir: 'east',
    correctWord: '健康',
    wrongWord: '健慷',
    signOffsetX: 115,
    signOffsetY: 0,
  },
  {
    id: 'ramp_hoiwang',
    name: '海泓道海風跳台',
    x: 2678,
    y: 1140,
    w: 44,
    h: 72,
    dir: 'south',
    correctWord: '快樂',
    wrongWord: '決樂',
    signOffsetX: 0,
    signOffsetY: 115,
  },
];

// =========================================================================
// 3. THREE FRIENDLY FACTIONS & 9 TYPO GRAFFITI CLEANUP SPOTS (ZERO EMOJI QUIZ)
// =========================================================================
export interface FactionInfo {
  id: FactionId;
  name: string;
  icon: string;
  color: string;
  paintHex: string;
  paintName: string;
  perkDesc: string;
}

export const FACTION_INFO: Record<FactionId, FactionInfo> = {
  book_club: {
    id: 'book_club',
    name: '圖書學會',
    icon: '📚',
    color: '#4f46e5',
    paintHex: '#6366f1',
    paintName: '書香紫藍塗裝',
    perkDesc: '文具店與書局享最高 25% 折扣 + 專屬書香車身塗裝！',
  },
  food_guild: {
    id: 'food_guild',
    name: '美食聯盟',
    icon: '🥐',
    color: '#ea580c',
    paintHex: '#f97316',
    paintName: '金橙美食塗裝',
    perkDesc: '聖安娜、茶餐廳與油麻地果欄享最高 25% 折扣 + 專屬美食車身塗裝！',
  },
  ocean_guard: {
    id: 'ocean_guard',
    name: '海洋保護隊',
    icon: '🌊',
    color: '#0284c7',
    paintHex: '#06b6d4',
    paintName: '碧海青藍塗裝',
    perkDesc: '青衣島機票與海洋修車享優惠 + 專屬碧海車船塗裝！',
  },
};

export const FACTION_GRAFFITI: FactionGraffitiDef[] = [
  // 圖書學會 (3)
  {
    id: 'graf_book_1',
    factionId: 'book_club',
    district: 'campus',
    x: 415,
    y: 350,
    corruptedWord: '用工讀書',
    correctWord: '用功讀書',
    wrongChar: '工',
    correctChar: '功',
    distractors: ['工', '公'],
    hint: '努力學習的「功」右邊有力字！',
  },
  {
    id: 'graf_book_2',
    factionId: 'book_club',
    district: 'campus',
    x: 840,
    y: 365,
    corruptedWord: '細心閱賣',
    correctWord: '細心閱讀',
    wrongChar: '賣',
    correctChar: '讀',
    distractors: ['賣', '續'],
    hint: '讀書的「讀」左邊是言字旁！',
  },
  {
    id: 'graf_book_3',
    factionId: 'book_club',
    district: 'market',
    x: 2135,
    y: 355,
    corruptedWord: '筆直寫字',
    correctWord: '認真寫字',
    wrongChar: '筆',
    correctChar: '認',
    distractors: ['忍', '刃'],
    hint: '「認真」的認左邊是言字旁！',
  },
  // 美食聯盟 (3)
  {
    id: 'graf_food_1',
    factionId: 'food_guild',
    district: 'market',
    x: 1500,
    y: 355,
    corruptedWord: '新鮮麵飽',
    correctWord: '新鮮麵包',
    wrongChar: '飽',
    correctChar: '包',
    distractors: ['飽', '跑'],
    hint: '麵包的「包」沒有食字旁！',
  },
  {
    id: 'graf_food_2',
    factionId: 'food_guild',
    district: 'market',
    x: 1755,
    y: 785,
    corruptedWord: '美味茶餐聽',
    correctWord: '美味茶餐廳',
    wrongChar: '聽',
    correctChar: '廳',
    distractors: ['聽', '亭'],
    hint: '餐廳的「廳」外面是广部！',
  },
  {
    id: 'graf_food_3',
    factionId: 'food_guild',
    district: 'campus',
    x: 845,
    y: 790,
    corruptedWord: '香滑乃茶',
    correctWord: '香滑奶茶',
    wrongChar: '乃',
    correctChar: '奶',
    distractors: ['乃', '仍'],
    hint: '牛奶的「奶」左邊是女字旁！',
  },
  // 海洋保護隊 (3)
  {
    id: 'graf_ocean_1',
    factionId: 'ocean_guard',
    district: 'park',
    x: 210,
    y: 1270,
    corruptedWord: '愛護動勿',
    correctWord: '愛護動物',
    wrongChar: '勿',
    correctChar: '物',
    distractors: ['勿', '牛'],
    hint: '動物的「物」左邊是牛字旁！',
  },
  {
    id: 'graf_ocean_2',
    factionId: 'ocean_guard',
    district: 'ocean',
    x: 2860,
    y: 860,
    corruptedWord: '保護海羊',
    correctWord: '保護海洋',
    wrongChar: '羊',
    correctChar: '洋',
    distractors: ['羊', '樣'],
    hint: '大海的「洋」左邊是三點水！',
  },
  {
    id: 'graf_ocean_3',
    factionId: 'ocean_guard',
    district: 'ocean',
    x: 3340,
    y: 465,
    corruptedWord: '清澈海灣',
    correctWord: '保護燈塔',
    wrongChar: '灣',
    correctChar: '塔',
    distractors: ['搭', '答'],
    hint: '燈塔的「塔」左邊是提土旁！',
  },
];

// =========================================================================
// 4. STATIONERY LEARNING ITEMS & AUTO SHOP CUSTOMIZATION CATALOG
// =========================================================================
export interface StationeryItemDef {
  id: StationeryItemId;
  name: string;
  icon: string;
  price: number;
  desc: string;
}

export const STATIONERY_ITEMS: StationeryItemDef[] = [
  {
    id: 'magnifier',
    name: '部首放大鏡',
    icon: '🔍',
    price: 25,
    desc: '答題或拼裝部首時使用，立即顯示拆字提示並刪去一個錯誤選項！',
  },
  {
    id: 'hourglass',
    name: '時間沙漏',
    icon: '⏳',
    price: 30,
    desc: '進行限時快遞、急救或賽車任務時使用，立即額外增加 30 秒倒數時間！',
  },
  {
    id: 'skip_pass',
    name: '跳題通行證',
    icon: '🎫',
    price: 45,
    desc: '遇到困難測驗題目時使用，直接免答通過該題並獲得該題分數！',
  },
  {
    id: 'anti_theft_pouch',
    name: '防盜腰包（永久裝備）',
    icon: '👜',
    price: 350,
    desc: '任何職業裝備後，就算在街上不小心碰到條紋衣小偷，被偷金額永久減半！',
  },
];

export interface PaintColorOption {
  id: string;
  name: string;
  hex: string;
  factionReq?: FactionId;
}

export const PAINT_COLORS: PaintColorOption[] = [
  { id: 'red', name: '法拉利炫紅', hex: '#ef4444' },
  { id: 'blue', name: '維港寶藍', hex: '#2563eb' },
  { id: 'gold', name: '閃耀香檳金', hex: '#eab308' },
  { id: 'emerald', name: '翡翠森林綠', hex: '#10b981' },
  { id: 'pink', name: '櫻花草莓粉', hex: '#ec4899' },
  { id: 'midnight', name: '型格曜石黑', hex: '#1e293b' },
  { id: 'faction_book', name: '圖書學會紫藍', hex: '#6366f1', factionReq: 'book_club' },
  { id: 'faction_food', name: '美食聯盟金橙', hex: '#f97316', factionReq: 'food_guild' },
  { id: 'faction_ocean', name: '海洋保護碧青', hex: '#06b6d4', factionReq: 'ocean_guard' },
];

export const HORN_OPTIONS: { id: HornSoundId; name: string; desc: string; price: number }[] = [
  { id: 'classic', name: '經典雙音喇叭', desc: '清脆響亮的標準汽車喇叭聲', price: 0 },
  { id: 'melody', name: '歡樂旋律喇叭', desc: '按 H 鍵奏出活潑五音旋律，最適合冰淇淋車！', price: 30 },
  { id: 'bell', name: '叮噹單車鈴聲', desc: '清甜可愛的雙響鈴聲，大單車與小車都合用！', price: 30 },
];

// =========================================================================
// 5. SHOP RENOVATION QUIZZES (ZERO EMOJI INSIDE PROMPTS/OPTIONS)
// =========================================================================
export const SHOP_RENOVATION_QUIZZES: Record<string, QuizQuestion[]> = {
  bookstore: [
    {
      prompt: '書局裝潢測驗：哪一個量詞最適合用來形容書本？',
      speak: '書局裝潢測驗：邊一個量詞最適合形容書本？',
      answerSpeak: '一本書，量詞係本。',
      options: [
        { label: '一「本」書', correct: true },
        { label: '一「條」書', correct: false },
        { label: '一「粒」書', correct: false },
      ],
    },
    {
      prompt: '書局看板哪一個詞語寫法完全正確？',
      speak: '書局看板邊一個詞語寫法完全正確？',
      answerSpeak: '閱讀樂趣，讀字係言字旁。',
      options: [
        { label: '閱讀樂趣', correct: true },
        { label: '閱賣樂趣', correct: false },
        { label: '悅續樂趣', correct: false },
      ],
    },
    {
      prompt: '「萬卷書香」中，「卷」字與什麼最有關？',
      speak: '萬卷書香入面，卷字同乜嘢最有關？',
      answerSpeak: '古代嘅書冊卷軸。',
      options: [
        { label: '書冊與文章', correct: true },
        { label: '馬路上的汽車', correct: false },
        { label: '海裡的波浪', correct: false },
      ],
    },
  ],
  bakery: [
    {
      prompt: '聖安娜餅屋升級題：「剛出爐的麵包」應該用哪個量詞？',
      speak: '聖安娜餅屋升級題：剛出爐嘅麵包應該用邊個量詞？',
      answerSpeak: '一個麵包。',
      options: [
        { label: '一「個」麵包', correct: true },
        { label: '一「架」麵包', correct: false },
        { label: '一「棟」麵包', correct: false },
      ],
    },
    {
      prompt: '招牌要寫「新鮮烘焙」，哪一個「鮮」字部首正確？',
      speak: '招牌要寫新鮮烘焙，邊一個鮮字部首正確？',
      answerSpeak: '新鮮嘅鮮，由魚同羊組成。',
      options: [
        { label: '新鮮', correct: true },
        { label: '新洋', correct: false },
        { label: '新群', correct: false },
      ],
    },
    {
      prompt: '「香甜」的反義詞最適合是哪一個？',
      speak: '香甜嘅反義詞最適合係邊一個？',
      answerSpeak: '苦澀。',
      options: [
        { label: '苦澀', correct: true },
        { label: '美味', correct: false },
        { label: '清香', correct: false },
      ],
    },
  ],
  flower_shop: [
    {
      prompt: '百花花店升級題：送給媽媽的玫瑰應該用哪個量詞？',
      speak: '百花花店升級題：送俾媽媽嘅玫瑰應該用邊個量詞？',
      answerSpeak: '一束玫瑰花。',
      options: [
        { label: '一「束」玫瑰花', correct: true },
        { label: '一「部」玫瑰花', correct: false },
        { label: '一「頭」玫瑰花', correct: false },
      ],
    },
    {
      prompt: '以下哪一個字帶有「草花頭」部首？',
      speak: '以下邊一個字帶有草花頭部首？',
      answerSpeak: '芬芳嘅芳字有草花頭。',
      options: [
        { label: '芳', correct: true },
        { label: '放', correct: false },
        { label: '房', correct: false },
      ],
    },
    {
      prompt: '形容花朵開得非常茂盛美麗，可以用哪個成語？',
      speak: '形容花朵開得非常茂盛美麗，可以用邊個成語？',
      answerSpeak: '百花齊放。',
      options: [
        { label: '百花齊放', correct: true },
        { label: '風平浪靜', correct: false },
        { label: '畫龍點睛', correct: false },
      ],
    },
  ],
  tea_cafe: [
    {
      prompt: '港式茶餐廳升級題：「港式奶茶」最適合用哪個量詞？',
      speak: '港式茶餐廳升級題：港式奶茶最適合用邊個量詞？',
      answerSpeak: '一杯港式奶茶。',
      options: [
        { label: '一「杯」奶茶', correct: true },
        { label: '一「匹」奶茶', correct: false },
        { label: '一「座」奶茶', correct: false },
      ],
    },
    {
      prompt: '菜單上哪一個詞語沒有錯別字？',
      speak: '菜單上面邊一個詞語無錯別字？',
      answerSpeak: '招牌叉燒飯。',
      options: [
        { label: '招牌叉燒飯', correct: true },
        { label: '招牌叉繞飯', correct: false },
        { label: '招脾叉燒飯', correct: false },
      ],
    },
    {
      prompt: '「熱騰騰」用來形容剛端上桌的米線是什麼感覺？',
      speak: '熱騰騰用嚟形容剛端上枱嘅米線係咩感覺？',
      answerSpeak: '剛煮好冒著熱氣，非常溫暖。',
      options: [
        { label: '冒著熱氣非常暖和', correct: true },
        { label: '冰冷結霜', correct: false },
        { label: '安靜無聲', correct: false },
      ],
    },
  ],
};

// =========================================================================
// 6. SIDE-JOB POOLS (FIRE TRUCK, AMBULANCE, ICE CREAM TRUCK - ZERO EMOJI)
// =========================================================================
export interface FireJobChallenge {
  ruleTitle: string;
  speakRule: string;
  tiles: { text: string; isTarget: boolean }[];
}

export const FIRE_JOB_POOL: FireJobChallenge[] = [
  {
    ruleTitle: '請點選所有帶有「水部（氵）」的文字火苗來噴水滅火！',
    speakRule: '請點選所有帶有三點水部首嘅文字火苗嚟滅火！',
    tiles: [
      { text: '海浪', isTarget: true },
      { text: '清澈', isTarget: true },
      { text: '河流', isTarget: true },
      { text: '火焰', isTarget: false },
      { text: '晴天', isTarget: false },
      { text: '森林', isTarget: false },
    ],
  },
  {
    ruleTitle: '請點選所有與「寒冷、冰涼」相關的詞語來降溫滅火！',
    speakRule: '請點選所有同寒冷、冰涼相關嘅詞語嚟降溫滅火！',
    tiles: [
      { text: '冰雪', isTarget: true },
      { text: '寒風', isTarget: true },
      { text: '涼爽', isTarget: true },
      { text: '炎熱', isTarget: false },
      { text: '烤爐', isTarget: false },
      { text: '太陽', isTarget: false },
    ],
  },
  {
    ruleTitle: '請點選所有與「下雨或水滴」有關的詞語來撲滅火苗！',
    speakRule: '請點選所有同落雨或者水滴有關嘅詞語嚟撲滅火苗！',
    tiles: [
      { text: '暴雨', isTarget: true },
      { text: '甘露', isTarget: true },
      { text: '瀑布', isTarget: true },
      { text: '乾燥', isTarget: false },
      { text: '木炭', isTarget: false },
      { text: '蠟燭', isTarget: false },
    ],
  },
];

export interface AmbulancePatient {
  patientName: string;
  symptom: string;
  correctClinic: '牙醫診所' | '眼科診所' | '內科診所';
  explain: string;
}

export const AMBULANCE_PATIENTS: AmbulancePatient[] = [
  { patientName: '小明同學', symptom: '我的臼齒好痛，咬不動蘋果！', correctClinic: '牙醫診所', explain: '牙齒痛要看牙醫診所！' },
  { patientName: '林婆婆', symptom: '最近看書和黑板都霧濛濛、看不清楚。', correctClinic: '眼科診所', explain: '視力模糊要看眼科診所！' },
  { patientName: '張叔叔', symptom: '我發燒咳嗽又肚子痛，覺得全身沒力氣。', correctClinic: '內科診所', explain: '發燒感冒肚子痛要看內科診所！' },
  { patientName: '小晴妹妹', symptom: '吃太多糖果，門牙好像蛀牙了！', correctClinic: '牙醫診所', explain: '蛀牙需要牙醫叔叔幫忙治療！' },
  { patientName: '陳同學', symptom: '眼睛紅紅癢癢的，一直流眼淚。', correctClinic: '眼科診所', explain: '眼睛不舒服要趕快看眼科診所！' },
  { patientName: '李阿姨', symptom: '吹了冷風有點頭暈流鼻水，喉嚨癢癢的。', correctClinic: '內科診所', explain: '感冒頭暈喉嚨痛要掛內科診所！' },
];

export interface IceCreamOrder {
  customerName: string;
  orderText: string;
  correctItem: string;
  options: string[];
}

export const ICECREAM_ORDERS: IceCreamOrder[] = [
  {
    customerName: '小樂同學',
    orderText: '我想吃酸酸甜甜、粉紅色的草莓雪糕！',
    correctItem: '草莓雪糕',
    options: ['草莓雪糕', '朱古力新地', '檸檬雪條', '芒果奶昔'],
  },
  {
    customerName: '嘉欣姐姐',
    orderText: '請給我一杯濃郁香滑、深咖啡色的朱古力新地！',
    correctItem: '朱古力新地',
    options: ['草莓雪糕', '朱古力新地', '抹茶雪糕筒', '香草奶昔'],
  },
  {
    customerName: '志明弟弟',
    orderText: '天氣好熱，我想吃清爽解渴的黃色檸檬雪條！',
    correctItem: '檸檬雪條',
    options: ['檸檬雪條', '紅豆冰棒', '草莓雪糕', '芝士蛋糕'],
  },
  {
    customerName: '陳老師',
    orderText: '麻煩來一支帶有淡淡茶香、綠色的抹茶雪糕筒！',
    correctItem: '抹茶雪糕筒',
    options: ['抹茶雪糕筒', '芒果雪條', '朱古力新地', '雲呢拿聖代'],
  },
  {
    customerName: '阿傑哥哥',
    orderText: '我要一杯金黃色熱帶果香的鮮榨芒果奶昔！',
    correctItem: '芒果奶昔',
    options: ['芒果奶昔', '檸檬雪條', '抹茶雪糕筒', '紅豆雪糕'],
  },
];

// =========================================================================
// 7. POLITE INSPECTOR 3-QUESTION QUIZ POOL (ZERO EMOJI)
// =========================================================================
export const INSPECTOR_QUIZ_POOL: QuizQuestion[] = [
  {
    prompt: '交通安全與識字題：過馬路時應該走哪一種白色條紋標線？',
    speak: '過馬路應該行邊一種白色條紋標線？',
    answerSpeak: '斑馬線。',
    options: [
      { label: '斑馬線', correct: true },
      { label: '斑鳥線', correct: false },
      { label: '班馬線', correct: false },
    ],
  },
  {
    prompt: '以下哪一句交通安全標語完全沒有錯別字？',
    speak: '以下邊一句交通安全標語完全無錯別字？',
    answerSpeak: '紅燈停，綠燈行。',
    options: [
      { label: '紅燈停，綠燈行', correct: true },
      { label: '紅登停，綠登行', correct: false },
      { label: '紅燈亭，綠燈形', correct: false },
    ],
  },
  {
    prompt: '在街道開車或騎單車遇到行人時，應該怎麼做？',
    speak: '喺街道開車或者踩單車遇到行人時，應該點做？',
    answerSpeak: '減速慢行，禮讓行人。',
    options: [
      { label: '減速慢行，禮讓行人', correct: true },
      { label: '加速衝上人行道', correct: false },
      { label: '逆向行駛不看路標', correct: false },
    ],
  },
  {
    prompt: '「禮貌」兩個字中，「禮」字的部首是什麼？',
    speak: '禮貌兩個字入面，禮字嘅部首係乜嘢？',
    answerSpeak: '示字旁。',
    options: [
      { label: '示字旁', correct: true },
      { label: '衣字旁', correct: false },
      { label: '木字旁', correct: false },
    ],
  },
  {
    prompt: '請選出正確寫法的詞語：遵守交通「＿＿」。',
    speak: '請選出正確寫法嘅詞語：遵守交通規則。',
    answerSpeak: '規則。',
    options: [
      { label: '規則', correct: true },
      { label: '規測', correct: false },
      { label: '歸則', correct: false },
    ],
  },
  {
    prompt: '「安全駕駛」的「駕」字下面有什麼部件？',
    speak: '安全駕駛嘅駕字下面有咩部件？',
    answerSpeak: '馬字底。',
    options: [
      { label: '馬', correct: true },
      { label: '鳥', correct: false },
      { label: '魚', correct: false },
    ],
  },
];

// =========================================================================
// 8. STREET RACE DUAL-GATE COURSES & CITY RADIO RIDDLES
// =========================================================================
export const STREET_RACE_COURSES = [
  {
    title: '櫻桃街極速文字衝刺賽',
    startX: 430,
    startY: 550,
    checkpoints: [
      { x: 960, y: 550, correctSide: 'top' as const, correctWord: '努力', wrongWord: '努刀' },
      { x: 1680, y: 550, correctSide: 'bottom' as const, correctWord: '朋友', wrongWord: '朋反' },
      { x: 2350, y: 550, correctSide: 'top' as const, correctWord: '快樂', wrongWord: '決樂' },
    ],
  },
  {
    title: '窩打老道至佐敦道閃電賽',
    startX: 430,
    startY: 1000,
    checkpoints: [
      { x: 1020, y: 1000, correctSide: 'bottom' as const, correctWord: '健康', wrongWord: '健慷' },
      { x: 1720, y: 1000, correctSide: 'top' as const, correctWord: '圖書館', wrongWord: '圖書官' },
      { x: 2380, y: 1000, correctSide: 'bottom' as const, correctWord: '香港銀行', wrongWord: '香港銀航' },
    ],
  },
];

export const RADIO_RIDDLES: string[] = [
  '【文字猜謎】一口咬掉牛尾巴，猜一個字？（謎底：告）',
  '【文字猜謎】太陽與月亮排在一起，猜一個字？（謎底：明）',
  '【文字猜謎】兩棵樹木肩並肩，猜一個字？（謎底：林）',
  '【文字猜謎】一個人靠在大樹旁乘涼，猜一個字？（謎底：休）',
  '【文字猜謎】魚兒與小羊合起來特別美味，猜一個字？（謎底：鮮）',
  '【文字猜謎】門裡面有一隻耳朵在仔細聽，猜一個字？（謎底：聞）',
];

export const FLASH_SALE_CANDIDATES = ['bakery', 'fruit_stand', 'tea_cafe', 'cafe_deluxe'] as const;
