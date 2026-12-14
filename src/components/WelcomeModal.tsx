import type { WorldId } from '../types/game';

interface WelcomeModalProps {
  onSelectWorld: (world: WorldId) => void;
}

export function WelcomeModal({ onSelectWorld }: WelcomeModalProps) {
  return (
    <div
      id="welcomeModal"
      className="fixed inset-0 z-40 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-3"
    >
      <div className="bg-white rounded-3xl border-4 border-amber-400 shadow-2xl max-w-lg w-full overflow-hidden max-h-[92vh] flex flex-col">
        <div className="bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500 text-white p-5 text-center">
          <div className="text-5xl mb-1 animate-float">🕵️‍♂️🏙️🚇</div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-wide">
            漢字小偵探：香港大冒險
          </h1>
          <p className="text-xs sm:text-sm font-bold text-amber-100 mt-1">
            小一・小二・小三・三世界港風城市探索 RPG
          </p>
        </div>
        <div className="p-5 overflow-y-auto nice-scroll">
          <div className="bg-amber-50 rounded-2xl p-3.5 text-left text-xs sm:text-sm font-bold text-amber-950 space-y-2.5 mb-4 border-2 border-amber-300">
            <div className="flex items-start gap-2">
              <span className="text-lg leading-none">🗺️</span>
              <span>
                平面港風城市自由步行探索！人物不能穿過建築物，行去路邊「🚇 港鐵站」或「🚌 巴士站」即可跨世界前往已解鎖區域！
              </span>
            </div>
            <div className="flex items-start gap-2">
              <span className="text-lg leading-none">🍱</span>
              <span>
                留意體力！肚餓時走入大家樂、譚仔、翠華、蘭芳園等香港餐廳買美食，仲可以去遊樂場玩世界國旗中文配對與香港常識！
              </span>
            </div>
            <div className="flex items-start gap-2">
              <span className="text-lg leading-none">💼</span>
              <span>
                過關逐步解鎖 8 種香港職業並即時換上專屬造型，全對通關更有額外獎賞，把金幣存入香港偵探銀行仲可享過關利息！
              </span>
            </div>
          </div>

          <div className="text-xs font-black text-slate-600 mb-2 text-center">
            請選擇出發世界：
          </div>
          <div className="grid grid-cols-3 gap-2 mb-4">
            <button
              id="btn-start-p1"
              type="button"
              onClick={() => onSelectWorld('p1')}
              className="btn-3d bg-emerald-500 hover:bg-emerald-400 text-white font-black py-3 px-2 rounded-2xl border-2 border-emerald-300 text-xs sm:text-sm cursor-pointer"
            >
              <div className="text-xl">🎒</div>
              小一世界
            </button>
            <button
              id="btn-start-p2"
              type="button"
              onClick={() => onSelectWorld('p2')}
              className="btn-3d bg-sky-500 hover:bg-sky-400 text-white font-black py-3 px-2 rounded-2xl border-2 border-sky-300 text-xs sm:text-sm cursor-pointer"
            >
              <div className="text-xl">📘</div>
              小二世界
            </button>
            <button
              id="btn-start-p3"
              type="button"
              onClick={() => onSelectWorld('p3')}
              className="btn-3d bg-violet-600 hover:bg-violet-500 text-white font-black py-3 px-2 rounded-2xl border-2 border-violet-300 text-xs sm:text-sm cursor-pointer"
            >
              <div className="text-xl">🎓</div>
              小三世界
            </button>
          </div>
          <div className="text-[11px] font-bold text-slate-500 text-center">
            支援滑鼠／觸控點擊地圖步行、鍵盤 WASD／方向鍵，及平板虛擬方向鍵
          </div>
        </div>
      </div>
    </div>
  );
}
