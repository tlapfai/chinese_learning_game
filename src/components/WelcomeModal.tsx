import type { GradeLevel } from '../types/game';

interface WelcomeModalProps {
  onStart: (grade: GradeLevel) => void;
}

export function WelcomeModal({ onStart }: WelcomeModalProps) {
  return (
    <div
      id="welcomeModal"
      className="fixed inset-0 z-40 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-3"
    >
      <div className="bg-white rounded-3xl border-4 border-amber-400 shadow-2xl max-w-2xl w-full overflow-hidden max-h-[92vh] flex flex-col">
        <div className="bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500 text-white p-5 text-center">
          <div className="text-5xl mb-1 animate-float">🏙️🚕📚</div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-wide">
            城市文字大冒險
          </h1>
          <p className="text-xs sm:text-sm font-bold text-amber-100 mt-1">
            經典 2D 俯視開放世界・繁體中文自由探索與連續任務 RPG
          </p>
        </div>

        <div className="p-5 overflow-y-auto nice-scroll space-y-4">
          <div className="bg-amber-50 rounded-2xl p-3.5 text-left text-xs sm:text-sm font-bold text-amber-950 space-y-2 border-2 border-amber-300">
            <div className="flex items-start gap-2">
              <span className="text-lg leading-none">🗺️</span>
              <span>
                四大無縫相連城市分區（校園與住宅區、熱鬧商店街、自然公園與動物園、交通樞紐與市政廣場），邊看繁體中文路名與招牌邊自由探索！
              </span>
            </div>
            <div className="flex items-start gap-2">
              <span className="text-lg leading-none">🚗</span>
              <span>
                三種交通方式隨時切換：步行撿部首零件、靠近單車／貨車／冰淇淋車／校車按空白鍵開車，或到站牌認字搭公車、計程車沿路前往目的地！
              </span>
            </div>
            <div className="flex items-start gap-2">
              <span className="text-lg leading-none">☎️</span>
              <span>
                與地標 NPC 對話或接聽響鈴的「紅色公共電話亭」，挑戰限時快遞、城市找字拼裝、載客猜謎與錯別字巡邏，賺取金幣與 1～5 顆榮譽星！
              </span>
            </div>
          </div>

          <div>
            <div className="text-xs sm:text-sm font-black text-slate-700 mb-2.5 text-center">
              請選擇適合你的年級難度開始冒險：
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <button
                id="btn-grade-low"
                type="button"
                onClick={() => onStart('low')}
                className="btn-3d bg-emerald-500 hover:bg-emerald-400 text-white font-black py-3.5 px-3 rounded-2xl border-2 border-emerald-300 text-left cursor-pointer"
              >
                <div className="text-xl mb-0.5">🌱 低年級</div>
                <div className="text-[11px] font-bold text-emerald-50 leading-snug">
                  常用基礎字、附動態指引箭頭、輕鬆認識路標與招牌
                </div>
              </button>

              <button
                id="btn-grade-mid"
                type="button"
                onClick={() => onStart('mid')}
                className="btn-3d bg-sky-500 hover:bg-sky-400 text-white font-black py-3.5 px-3 rounded-2xl border-2 border-sky-300 text-left cursor-pointer"
              >
                <div className="text-xl mb-0.5">📘 中年級</div>
                <div className="text-[11px] font-bold text-sky-50 leading-snug">
                  生活詞彙、部首拆解與形近字巡邏，附可切換指引箭頭
                </div>
              </button>

              <button
                id="btn-grade-high"
                type="button"
                onClick={() => onStart('high')}
                className="btn-3d bg-violet-600 hover:bg-violet-500 text-white font-black py-3.5 px-3 rounded-2xl border-2 border-violet-300 text-left cursor-pointer"
              >
                <div className="text-xl mb-0.5">🎓 高年級</div>
                <div className="text-[11px] font-bold text-violet-100 leading-snug">
                  形近字、成語線索，預設關閉箭頭純靠閱讀路名與招牌找路
                </div>
              </button>
            </div>
          </div>

          <div className="text-[11px] font-bold text-slate-500 text-center">
            操作方式：方向鍵／WASD 移動或開車 ｜ 空白鍵 對話・上下車・互動 ｜ 支援滑鼠與平板觸控
          </div>
        </div>
      </div>
    </div>
  );
}
