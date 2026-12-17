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
          <div className="text-5xl mb-1 animate-float">🏙️✈️🚤</div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-wide">
            城市文字大冒險：香港海陸深度沙盒
          </h1>
          <p className="text-xs sm:text-sm font-bold text-amber-100 mt-1">
            彌敦道・大角咀道・櫻桃街公園・青衣島雙機場・GTA 風格零暴力中文開放世界
          </p>
        </div>

        <div className="p-5 overflow-y-auto nice-scroll space-y-4">
          <div className="bg-amber-50 rounded-2xl p-3.5 text-left text-xs sm:text-sm font-bold text-amber-950 space-y-2 border-2 border-amber-300">
            <div className="flex items-start gap-2">
              <span className="text-lg leading-none">✈️</span>
              <span>
                海陸空自由穿梭：開大尺寸自行車或改裝愛車、坐公車的士、從碼頭開船，或到
                <strong>啟德城市機場／青衣島機場</strong>花 100 金幣搭飛機直飛<strong>青衣島</strong>！
              </span>
            </div>
            <div className="flex items-start gap-2">
              <span className="text-lg leading-none">🏪</span>
              <span>
                深度城市沙盒：收購聖安娜／書局／花店／茶餐廳定期收租、到<strong>香港銀行與 ATM</strong>
                安全存錢買房、開消防車／救護車／冰淇淋車按 <strong>J 鍵</strong>挑戰連勝副業！
              </span>
            </div>
            <div className="flex items-start gap-2">
              <span className="text-lg leading-none">📻</span>
              <span>
                尋寶與電台：收集 20 個發光黃金部首、衝上特技跳台撞正確字牌、聽車載廣播搶半價優惠與條紋衣神秘人情報，還能換警察制服抓人關進監獄 2 分鐘！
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
                  常用基礎字、附動態指引箭頭、輕鬆暢遊香港與青衣島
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
                  形近字、成語線索，預設關閉箭頭純靠香港路名與招牌找路
                </div>
              </button>
            </div>
          </div>

          <div className="text-[11px] font-bold text-slate-500 text-center">
            操作：方向鍵／WASD 移動 ｜ 空白鍵 互動／上下車／登船 ｜ J 載具副業 ｜ H 喇叭 ｜ R 電台換台
          </div>
        </div>
      </div>
    </div>
  );
}
