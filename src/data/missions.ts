import type { DistrictId, GradeLevel } from '../types/game';

export interface DeliveryTemplate {
  grade: GradeLevel[];
  item: string;
  targetBuildingId: string;
  districtName: string;
  targetName: string;
  timeSec: number;
  seaRoute?: boolean;
  macauCrossSea?: boolean;
}

export interface RadicalHuntTemplate {
  grade: GradeLevel[];
  targetChar: string;
  parts: [string, string];
  decoys: [string, string];
  explain: string;
  district: DistrictId;
  returnBuildingId: string;
  signContext: string;
}

export interface TaxiClueTemplate {
  grade: GradeLevel[];
  passengerName: string;
  clue: string;
  targetBuildingId: string;
  targetName: string;
  hint: string;
}

export interface TypoTemplate {
  grade: GradeLevel[];
  buildingId: string;
  originalSign: string;
  corruptedSign: string;
  wrongChar: string;
  correctChar: string;
  distractors: string[];
  hint: string;
}

export const DELIVERY_TEMPLATES: DeliveryTemplate[] = [
  { grade: ['low', 'mid'], item: '熱騰騰的包子', targetBuildingId: 'library', districtName: '校園與住宅區', targetName: '市中心圖書館', timeSec: 95 },
  { grade: ['low', 'mid'], item: '新鮮紅蘋果', targetBuildingId: 'school', districtName: '校園與住宅區', targetName: '油蔴地天主教小學', timeSec: 95 },
  { grade: ['low', 'mid'], item: '聖安娜牛角包', targetBuildingId: 'zoo', districtName: '自然公園與動物園', targetName: '快樂動物園', timeSec: 105 },
  { grade: ['low', 'mid', 'high'], item: '燈塔補給電池箱', targetBuildingId: 'lighthouse', districtName: '青衣島（可開船或搭飛機前往！）', targetName: '青衣海角燈塔', timeSec: 125, seaRoute: true },
  { grade: ['low', 'mid', 'high'], item: '青衣島珍貴文物箱', targetBuildingId: 'culture_museum', districtName: '青衣島（可開船或搭飛機前往！）', targetName: '青衣中華文化館', timeSec: 125, seaRoute: true },
  { grade: ['low', 'mid', 'high'], item: '美麗玫瑰花束', targetBuildingId: 'post_office', districtName: '交通樞紐與市政廣場', targetName: '郵局總站', timeSec: 105 },
  { grade: ['mid', 'high'], item: '急救醫藥箱', targetBuildingId: 'hospital', districtName: '交通樞紐與市政廣場', targetName: '瑪嘉烈醫院', timeSec: 95 },
  { grade: ['mid', 'high'], item: '植物標本禮盒', targetBuildingId: 'botanical_garden', districtName: '自然公園與動物園', targetName: '自然植物園', timeSec: 100 },
  { grade: ['low', 'mid', 'high'], item: '冰涼港式奶茶', targetBuildingId: 'police_station', districtName: '交通樞紐與市政廣場', targetName: '市民警察局', timeSec: 100 },
  { grade: ['low', 'mid', 'high'], item: '新款帥氣外套', targetBuildingId: 'clothing_shop', districtName: '熱鬧商店街', targetName: '城市服裝店', timeSec: 95 },
  { grade: ['mid', 'high'], item: '飛行員航海日誌', targetBuildingId: 'airport_island', districtName: '大嶼山（可經青馬大橋、開船或搭飛機前往！）', targetName: '赤臘角機場', timeSec: 125, seaRoute: true },
  { grade: ['low', 'mid', 'high'], item: '港澳特快蛋撻禮盒（3 倍高薪！）', targetBuildingId: 'ruins_st_paul', districtName: '澳門半島（過港珠澳大橋或搭港澳高速客輪！）', targetName: '大三巴牌坊', timeSec: 185, seaRoute: true, macauCrossSea: true },
  { grade: ['low', 'mid', 'high'], item: '澳門手信豬扒包急件（3 倍高薪！）', targetBuildingId: 'cotai_resort', districtName: '澳門路氹城（經港珠澳大橋直達路氹金光大道！）', targetName: '路氹金光渡假村', timeSec: 190, seaRoute: true, macauCrossSea: true },
  { grade: ['mid', 'high'], item: '葡撻烘焙秘方箱（3 倍高薪！）', targetBuildingId: 'cotai_bakery', districtName: '澳門路氹城（過港珠澳大橋或搭客輪前往！）', targetName: '氹仔葡撻專門店', timeSec: 190, seaRoute: true, macauCrossSea: true },
  { grade: ['low', 'mid', 'high'], item: '新界遠足補給箱', targetBuildingId: 'taipo_tree', districtName: '新界郊野（過青衣大橋與汀九跨海大橋！）', targetName: '大埔林村許願樹', timeSec: 150, seaRoute: true },
];

export const RADICAL_HUNT_TEMPLATES: RadicalHuntTemplate[] = [
  {
    grade: ['low', 'mid'],
    targetChar: '明',
    parts: ['日', '月'],
    decoys: ['目', '木'],
    explain: '太陽「日」加上月亮「月」，一起照耀就變成光明的「明」字！',
    district: 'campus',
    returnBuildingId: 'library',
    signContext: '光明大道指引牌',
  },
  {
    grade: ['low', 'mid'],
    targetChar: '林',
    parts: ['木', '木'],
    decoys: ['火', '山'],
    explain: '兩棵樹「木」加上「木」，排在一起就是樹林的「林」字！',
    district: 'park',
    returnBuildingId: 'zoo',
    signContext: '森林動物園木牌',
  },
  {
    grade: ['low', 'mid'],
    targetChar: '休',
    parts: ['亻', '木'],
    decoys: ['口', '水'],
    explain: '一個人「亻」靠在大樹「木」旁邊乘涼，就是休息的「休」字！',
    district: 'campus',
    returnBuildingId: 'community_park',
    signContext: '櫻桃街公園休息牌',
  },
  {
    grade: ['low', 'mid'],
    targetChar: '好',
    parts: ['女', '子'],
    decoys: ['木', '人'],
    explain: '媽媽「女」抱著小寶寶「子」，就是美好溫馨的「好」字！',
    district: 'market',
    returnBuildingId: 'bakery',
    signContext: '聖安娜好味道招牌',
  },
  {
    grade: ['mid', 'high'],
    targetChar: '清',
    parts: ['氵', '青'],
    decoys: ['日', '言'],
    explain: '三點水「氵」加上「青」字，形容湖水乾淨透明，就是清澈的「清」字！',
    district: 'park',
    returnBuildingId: 'botanical_garden',
    signContext: '清澈湖畔告示牌',
  },
  {
    grade: ['mid', 'high'],
    targetChar: '相',
    parts: ['木', '目'],
    decoys: ['日', '禾'],
    explain: '用眼睛「目」仔細觀察樹木「木」，就是互相、相信的「相」字！',
    district: 'campus',
    returnBuildingId: 'school',
    signContext: '互相幫助標語牌',
  },
  {
    grade: ['mid', 'high'],
    targetChar: '晴',
    parts: ['日', '青'],
    decoys: ['氵', '忄'],
    explain: '太陽「日」掛在「青」藍色的天空上，就是晴天的「晴」字！',
    district: 'civic',
    returnBuildingId: 'post_office',
    signContext: '晴朗廣場招牌',
  },
  {
    grade: ['mid', 'high'],
    targetChar: '鮮',
    parts: ['魚', '羊'],
    decoys: ['鳥', '牛'],
    explain: '「魚」和「羊」合在一起味道鮮美，就是新鮮的「鮮」字！',
    district: 'market',
    returnBuildingId: 'fruit_stand',
    signContext: '新鮮蔬果招牌',
  },
];

export const TAXI_CLUE_TEMPLATES: TaxiClueTemplate[] = [
  {
    grade: ['low', 'mid'],
    passengerName: '小美同學',
    clue: '我發燒流鼻水了，想去買藥和看藥師的地方！',
    targetBuildingId: 'pharmacy',
    targetName: '屈臣氏',
    hint: '去「熱鬧商店街」找「屈臣氏」吧！',
  },
  {
    grade: ['low', 'mid'],
    passengerName: '陳婆婆',
    clue: '我想寄一封信和明信片給住在遠方的孫女。',
    targetBuildingId: 'post_office',
    targetName: '郵局總站',
    hint: '寄信要去「市政廣場」的「郵局總站」喔！',
  },
  {
    grade: ['low', 'mid'],
    passengerName: '張爸爸',
    clue: '今天是媽媽的生日，我想買一束香噴噴的玫瑰和百合！',
    targetBuildingId: 'flower_shop',
    targetName: '百花花店',
    hint: '買鮮花要去「熱鬧商店街」的「百花花店」！',
  },
  {
    grade: ['low', 'mid'],
    passengerName: '小樂弟弟',
    clue: '我想去看黑白毛色、最愛吃竹葉的大熊貓和長頸鹿！',
    targetBuildingId: 'zoo',
    targetName: '快樂動物園',
    hint: '去「自然公園與動物園」找「快樂動物園」！',
  },
  {
    grade: ['low', 'mid'],
    passengerName: '王阿姨',
    clue: '我想買一件帥氣的警察或消防員制服給小朋友！',
    targetBuildingId: 'clothing_shop',
    targetName: '城市服裝店',
    hint: '買制服要去「熱鬧商店街」的「城市服裝店」！',
  },
  {
    grade: ['low', 'mid', 'high'],
    passengerName: '何伯伯',
    clue: '我有點頭暈，想去有醫生和護士幫忙看病檢查的地方。',
    targetBuildingId: 'hospital',
    targetName: '瑪嘉烈醫院',
    hint: '看醫生要去「市政廣場」的「瑪嘉烈醫院」！',
  },
  {
    grade: ['mid', 'high'],
    passengerName: '李教授',
    clue: '我想去「萬卷書香、靜悄悄」可以免費借閱圖書的好地方。',
    targetBuildingId: 'library',
    targetName: '市中心圖書館',
    hint: '借書要去「校園與住宅區」的「市中心圖書館」！',
  },
  {
    grade: ['mid', 'high'],
    passengerName: '林先生',
    clue: '我想把身上辛苦賺來的金幣存起來，安全保管兼賺利息！',
    targetBuildingId: 'bank',
    targetName: '香港銀行',
    hint: '存錢生息要去「市政廣場」的「香港銀行」！',
  },
  {
    grade: ['high'],
    passengerName: '周同學',
    clue: '我想搭飛機從啟德出發飛去赤臘角看風景，請載我去機場！',
    targetBuildingId: 'airport_main',
    targetName: '啟德機場',
    hint: '搭飛機要去「市政廣場」的「啟德機場」！',
  },
  {
    grade: ['mid', 'high'],
    passengerName: '阿傑哥哥',
    clue: '我撿到了一個迷路小朋友的書包，想交給維持治安的叔叔處理。',
    targetBuildingId: 'police_station',
    targetName: '市民警察局',
    hint: '拾遺不昧要交去「市民警察局」！',
  },
];

export const TYPO_TEMPLATES: TypoTemplate[] = [
  {
    grade: ['low', 'mid', 'high'],
    buildingId: 'library',
    originalSign: '圖書館',
    corruptedSign: '圖書官',
    wrongChar: '官',
    correctChar: '館',
    distractors: ['官', '管'],
    hint: '建築物場館的「館」字是食字旁！',
  },
  {
    grade: ['low', 'mid'],
    buildingId: 'flower_shop',
    originalSign: '花店',
    corruptedSign: '化店',
    wrongChar: '化',
    correctChar: '花',
    distractors: ['化', '華'],
    hint: '鮮花的「花」字頭上有草花頭！',
  },
  {
    grade: ['low', 'mid'],
    buildingId: 'bakery',
    originalSign: '聖安娜',
    corruptedSign: '聖安那',
    wrongChar: '那',
    correctChar: '娜',
    distractors: ['那', '哪'],
    hint: '聖安娜的「娜」左邊是女字旁！',
  },
  {
    grade: ['low', 'mid', 'high'],
    buildingId: 'fruit_stand',
    originalSign: '油麻地果欄',
    corruptedSign: '油麻地菓欄',
    wrongChar: '菓',
    correctChar: '果',
    distractors: ['課', '顆'],
    hint: '現代標準繁體中文寫作「油麻地果欄」！',
  },
  {
    grade: ['mid', 'high'],
    buildingId: 'hospital',
    originalSign: '瑪嘉烈醫院',
    corruptedSign: '瑪嘉烈醫完',
    wrongChar: '完',
    correctChar: '院',
    distractors: ['完', '玩'],
    hint: '醫院的「院」左邊是阜部（左耳旁）！',
  },
  {
    grade: ['mid', 'high'],
    buildingId: 'pharmacy',
    originalSign: '屈臣氏',
    corruptedSign: '屈臣紙',
    wrongChar: '紙',
    correctChar: '氏',
    distractors: ['紙', '民'],
    hint: '「屈臣氏」的「氏」字沒有絞絲旁！',
  },
  {
    grade: ['low', 'mid'],
    buildingId: 'zoo',
    originalSign: '動物園',
    corruptedSign: '動勿園',
    wrongChar: '勿',
    correctChar: '物',
    distractors: ['勿', '牛'],
    hint: '動物的「物」左邊是牛字旁！',
  },
  {
    grade: ['mid', 'high'],
    buildingId: 'post_office',
    originalSign: '郵局總站',
    corruptedSign: '油局總站',
    wrongChar: '油',
    correctChar: '郵',
    distractors: ['油', '遊'],
    hint: '寄信郵政的「郵」右邊是邑部！',
  },
  {
    grade: ['high'],
    buildingId: 'culture_museum',
    originalSign: '文化館',
    corruptedSign: '文花館',
    wrongChar: '花',
    correctChar: '化',
    distractors: ['花', '畫'],
    hint: '文化的「化」沒有草花頭！',
  },
  {
    grade: ['mid', 'high'],
    buildingId: 'police_station',
    originalSign: '警察局',
    corruptedSign: '敬察局',
    wrongChar: '敬',
    correctChar: '警',
    distractors: ['敬', '驚'],
    hint: '警察的「警」下面是言部！',
  },
];
