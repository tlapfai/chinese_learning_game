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
        <div className="bg-gradient-to-r from-sky-600 via-amber-500 to-orange-500 text-white p-5 text-center">
          <div className="text-5xl mb-1 animate-float">🏙️🚤👮</div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-wide">
            城市文字大冒險：海陸開放世界
          </h1>
          <p className="text-xs sm:text-sm font-bold text-amber-100 mt-1">
            經典 2D 正俯視角・四大陸地分區＋蔚藍海域與離島探險
          </p>
        </div>

        <div className="p-5 overflow-y-auto nice-scroll space-y-4">
          <div className="bg-amber-50 rounded-2xl p-3.5 text-left text-xs sm:text-sm font-bold text-amber-950 space-y-2 border-2 border-amber-300">
            <div className="flex items-start gap-2">
              <span className="text-lg leading-none">🚤</span>
              <span>
                四種移動自由切換：步行探索並留意體力、騎大尺寸自行車或開各式車輛、付費搭公車計程車，還能到木造碼頭**開船航向燈塔小島與寶藏離島**！
              </span>
            </div>
            <div className="flex items-start gap-2">
              <span className="text-lg leading-none">🏦</span>
              <span>
                親自前往「銀行總行」或街口「ATM 提款機」安全存提款賺利息，存夠金幣就能買下帶**私人停車場**的公寓、透天厝或豪華海景別墅！
              </span>
            </div>
            <div className="flex items-start gap-2">
              <span className="text-lg leading-none">👮</span>
              <span>
                城市街道潛伏著 2 名小地圖上看不見的調皮劫匪！去服裝店換上「警察制服」巡邏抓捕，答對中文挑戰題即可把劫匪關進警察局監獄 2 分鐘領獎金！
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
                  常用基礎字、附動態指引箭頭、輕鬆探索海陸城市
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
                  形近字、成語線索，預設關閉箭頭純靠讀路名與招牌找路
                </div>
              </button>
            </div>
          </div>

          <div className="text-[11px] font-bold text-slate-500 text-center">
            操作方式：方向鍵／WASD 移動・開車・開船 ｜ 空白鍵 對話・上下車・登船・ATM・抓捕劫匪
          </div>
        </div>
      </div>
    </div>
  );
}
