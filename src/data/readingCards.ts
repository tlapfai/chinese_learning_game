import type { GradeLevel } from '../types/game';

export interface ReadingCard {
  id: string;
  grades: GradeLevel[];
  category: string;
  title: string;
  bigDisplay: string;
  explanation: string;
  example: string;
}

export const READING_CARDS: ReadingCard[] = [
  // ===== 低年級 (Radical Breakdown & Basic Life Words) =====
  {
    id: 'rc_low_1',
    grades: ['low'],
    category: '部首拆字',
    title: '太陽與月亮',
    bigDisplay: '日 ＋ 月 ＝ 明',
    explanation: '白天的太陽「日」和晚上的月亮「月」加在一起，就會非常「明亮」！',
    example: '例句：今天天氣晴朗，課室裡十分明亮。',
  },
  {
    id: 'rc_low_2',
    grades: ['low'],
    category: '部首拆字',
    title: '人靠大樹',
    bigDisplay: '亻 ＋ 木 ＝ 休',
    explanation: '一個人「亻」靠在大樹「木」旁邊乘涼，就是在「休息」呢！',
    example: '例句：走累了回家休息二十秒，精神百倍！',
  },
  {
    id: 'rc_low_3',
    grades: ['low'],
    category: '部首拆字',
    title: '兩棵與三棵樹',
    bigDisplay: '木木 ＝ 林｜木木木 ＝ 森',
    explanation: '兩棵樹在一起叫樹「林」，很多很多棵大樹就變成「森」林啦！',
    example: '例句：郊野公園的森林裡有很多可愛小鳥。',
  },
  {
    id: 'rc_low_4',
    grades: ['low'],
    category: '香港詞彙',
    title: '過海好幫手',
    bigDisplay: '跨海大橋 · 港鐵 · 渡輪',
    explanation: '在香港，我們可以走跨海大橋、坐港鐵或搭渡輪去青衣島和中環！',
    example: '例句：爸爸開車經青衣跨海大橋去青衣城逛街。',
  },
  {
    id: 'rc_low_5',
    grades: ['low'],
    category: '部首拆字',
    title: '好吃的鮮字',
    bigDisplay: '魚 ＋ 羊 ＝ 鮮',
    explanation: '新鮮的「魚」肉加上美味的「羊」肉，合起來就是新「鮮」的「鮮」！',
    example: '例句：大澳海鮮檔的魚丸十分新鮮好味！',
  },
  {
    id: 'rc_low_6',
    grades: ['low'],
    category: '香港詞彙',
    title: '有禮貌的小朋友',
    bigDisplay: '早晨 · 唔該 · 多謝',
    explanation: '「唔該」用於請人幫忙或讓座；收到禮物或完成幫助時說「多謝」。',
    example: '例句：多謝巴士司機叔叔，早晨！',
  },
  {
    id: 'rc_low_7',
    grades: ['low'],
    category: '部首拆字',
    title: '清澈的水',
    bigDisplay: '氵 ＋ 青 ＝ 清',
    explanation: '左邊三點水「氵」代表和水有關，合起來就是「清」涼、「清」水！',
    example: '例句：城門水塘的水十分清澈見底。',
  },
  {
    id: 'rc_low_8',
    grades: ['low'],
    category: '部首拆字',
    title: '用眼睛看清楚',
    bigDisplay: '木 ＋ 目 ＝ 相',
    explanation: '「目」就是眼睛，在樹「木」旁互相觀察就是「相」遇、互「相」！',
    example: '例句：好朋友要互相幫助、一起學習。',
  },
  // ===== 中年級 (Look-alike Characters & HK Daily Sentences) =====
  {
    id: 'rc_mid_1',
    grades: ['mid'],
    category: '形近字辨析',
    title: '「晴」vs「情」vs「清」',
    bigDisplay: '晴朗 ｜ 心情 ｜ 清水',
    explanation: '有太陽「日」才是天「晴」；有心「忄」才是心「情」；有水「氵」才是「清」水！',
    example: '例句：天晴的時候去海濱公園散步，心情特別好。',
  },
  {
    id: 'rc_mid_2',
    grades: ['mid'],
    category: '形近字辨析',
    title: '「館」vs「官」',
    bigDisplay: '圖書館 ≠ 圖書官',
    explanation: '「館」有食字旁（飠），表示供人住宿、閱讀或展覽的地方，例如圖書館、文化館！',
    example: '例句：青衣中華文化館展示了許多精彩的歷史文物。',
  },
  {
    id: 'rc_mid_3',
    grades: ['mid'],
    category: '部首結構',
    title: '聽聲音的「聞」',
    bigDisplay: '門 ＋ 耳 ＝ 聞',
    explanation: '「聞」在古漢語裡是「聽見」的意思，門裡面有一隻耳朵「耳」在仔細聆聽！',
    example: '例句：我在櫻桃街公園聞到一陣陣花香，又聽見鳥鳴。',
  },
  {
    id: 'rc_mid_4',
    grades: ['mid'],
    category: '香港日常詞彙',
    title: '儲蓄與理財',
    bigDisplay: '存款 · 提款 · 轉帳 · 利息',
    explanation: '把現金存入香港銀行或 ATM 既安全又能賺利息，身上帶太多現金小心條紋衣小偷！',
    example: '例句：我和夥伴合資買下了柏景灣和青怡花園。',
  },
  {
    id: 'rc_mid_5',
    grades: ['mid'],
    category: '形近字辨析',
    title: '「決」vs「快」',
    bigDisplay: '快樂 ｜ 決定',
    explanation: '「快」是豎心旁（忄），代表速度和開心；「決」是兩點水（冫），代表決定！',
    example: '例句：大家決定騎大單車去太平山窄山徑玩，非常快樂！',
  },
  {
    id: 'rc_mid_6',
    grades: ['mid'],
    category: '香港地標',
    title: '啟德與赤臘角',
    bigDisplay: '啟德機場 ⇄ 赤臘角機場',
    explanation: '啟德機場曾是香港著名的舊機場，現在的國際機場則坐落在赤臘角！',
    example: '例句：從九龍的啟德機場可以飛越青衣海峽前往赤臘角機場。',
  },
  {
    id: 'rc_mid_7',
    grades: ['mid'],
    category: '部首結構',
    title: '愛護動物',
    bigDisplay: '犭 ＝ 狗、貓、狐、狼',
    explanation: '反犬旁「犭」多數與哺乳類動物有關，快樂動物園裡就住著很多動物朋友！',
    example: '例句：小朋友要愛護動物，不要拍打玻璃。',
  },
  {
    id: 'rc_mid_8',
    grades: ['mid'],
    category: '形近字辨析',
    title: '「買」vs「賣」',
    bigDisplay: '買東西 ｜ 賣東西',
    explanation: '頭頂多了一個「十」字的是「賣」（拿出去給別人）；沒有「十」的是「買」回家！',
    example: '例句：我到聖安娜餅屋買了牛角包，店主熱情地賣給我。',
  },
  // ===== 高年級 (Idioms, Classical Insight & Confusing Words) =====
  {
    id: 'rc_high_1',
    grades: ['high'],
    category: '成語小故事',
    title: '一舉兩得',
    bigDisplay: '一舉兩得',
    explanation: '做一件事情同時獲得兩種好處！就像回家休息 20 秒，既能恢復體力，又能閱讀識字！',
    example: '例句：去圖書館幫忙修復招牌，既賺金幣又學成語，真是一舉兩得。',
  },
  {
    id: 'rc_high_2',
    grades: ['high'],
    category: '成語小故事',
    title: '拾金不昧',
    bigDisplay: '拾金不昧',
    explanation: '撿到別人遺失的財物不會私自留起來，而是主動歸還失主或交給警察叔叔！',
    example: '例句：他把撿到的金幣袋送到郵局總站，真是拾金不昧。',
  },
  {
    id: 'rc_high_3',
    grades: ['high'],
    category: '形近字進階',
    title: '「康」vs「慷」',
    bigDisplay: '健康 ≠ 健慷',
    explanation: '「康」指身體平安健壯；「慷」多了豎心旁（忄），用於「慷慨」表示大方樂於助人。',
    example: '例句：每天運動保持身體健康，並且慷慨幫助朋友。',
  },
  {
    id: 'rc_high_4',
    grades: ['high'],
    category: '成語小故事',
    title: '守望相助',
    bigDisplay: '守望相助',
    explanation: '鄰里或夥伴之間彼此關心、互相照應！在雙人連線模式裡，報位抓捕小偷就是最佳示範！',
    example: '例句：我和夥伴在旺角與青衣島守望相助，順利抓獲兩名條紋衣小偷。',
  },
  {
    id: 'rc_high_5',
    grades: ['high'],
    category: '形近字進階',
    title: '「航」vs「行」',
    bigDisplay: '香港銀行 ｜ 航空航線',
    explanation: '「銀行」的行唸 háng，代表商店或機構；「航」有舟字旁，代表船隻或飛機航行！',
    example: '例句：把薪金存入香港銀行後，就可以安心搭航班出海島旅行。',
  },
  {
    id: 'rc_high_6',
    grades: ['high'],
    category: '成語小故事',
    title: '溫故知新',
    bigDisplay: '溫故知新',
    explanation: '溫習已經學過的舊知識，就能得到新的理解和收穫！每天回顧錯題冊最有效！',
    example: '例句：溫故知新可以讓我們的中文識字越來越紮實。',
  },
  {
    id: 'rc_high_7',
    grades: ['high'],
    category: '成語小故事',
    title: '同舟共濟',
    bigDisplay: '同舟共濟',
    explanation: '坐同一條船一起渡河，比喻夥伴團結一致、共同克服困難！',
    example: '例句：我們同船橫渡青衣海峽前往大澳漁村，真是同舟共濟。',
  },
  {
    id: 'rc_high_8',
    grades: ['high'],
    category: '形近字進階',
    title: '「努」vs「怒」',
    bigDisplay: '努力 ｜ 發怒',
    explanation: '「努」下面是「力」，要用力氣認真做；「怒」下面是「心」，代表心裡生氣。',
    example: '例句：只要努力練習閱讀香港路名，就能輕鬆完成高年級挑戰！',
  },
];

export function getReadingCardsForGrade(grade: GradeLevel): ReadingCard[] {
  const matched = READING_CARDS.filter((c) => c.grades.includes(grade));
  if (matched.length >= 6) return matched;
  return READING_CARDS;
}
