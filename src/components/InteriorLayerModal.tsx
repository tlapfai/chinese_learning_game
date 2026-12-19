import { formatCountdown } from '../engine/miniMapRenderer';
import { playSFX, speakCantonese } from '../engine/audioEngine';
import type { GameState, InteriorSceneId, JailedRobberStatus } from '../types/game';
import { ModalFrame, ModalHeader } from './ModalFrame';

interface InteriorLayerModalProps {
  scene: InteriorSceneId;
  entryBuildingId: string;
  state: GameState;
  jailedRobbers: JailedRobberStatus[];
  onTeleport: (x: number, y: number, label: string, fee: number, takeVehicle?: boolean) => void;
  onOpenBank: () => void;
  onOpenClothing: () => void;
  onOpenStationery: () => void;
  onOpenGacha?: () => void;
  onOpenPetShop?: () => void;
  onEatFood: (price: number, staminaGain: number) => boolean;
  onToast: (msg: string) => void;
  onClose: () => void;
}

const MTR_STATIONS = [
  { id: 'mtr_kl', name: '港鐵九龍站（油蔴地／朗豪坊）', x: 273, y: 970, color: 'bg-rose-600' },
  { id: 'mtr_ty', name: '港鐵青衣站（青怡花園／青衣城）', x: 4567, y: 830, color: 'bg-amber-600' },
  { id: 'mtr_ct', name: '港鐵中環站（港島摩天區／電車）', x: 2008, y: 2370, color: 'bg-indigo-600' },
  { id: 'mtr_kt', name: '啟德濱海站（啟德機場／巴士總站）', x: 2260, y: 1730, color: 'bg-sky-600' },
  { id: 'mtr_cp', name: '郊野水塘接駁站（城門水塘）', x: 540, y: 2300, color: 'bg-emerald-600' },
];

export function InteriorLayerModal({
  scene,
  entryBuildingId,
  state,
  jailedRobbers,
  onTeleport,
  onOpenBank,
  onOpenClothing,
  onOpenStationery,
  onOpenGacha,
  onOpenPetShop,
  onEatFood,
  onToast,
  onClose,
}: InteriorLayerModalProps) {
  const mtrFee = state.career === 'driver' || state.career === 'postman' ? 0 : 10;

  if (scene === 'mtr') {
    return (
      <ModalFrame>
        <ModalHeader bgClass="bg-rose-700" title="🚇 港鐵站大堂（第二層地下空間）" onClose={onClose} />
        <div className="p-4 sm:p-5 bg-slate-50 space-y-4">
          <div className="bg-white border-2 border-rose-200 rounded-2xl p-3.5 text-xs sm:text-sm font-bold text-slate-700">
            歡迎來到地下港鐵站大堂！請認出你想前往的繁體中文站名，一鍵高速跨區移動（車費：{mtrFee === 0 ? '🚆 港鐵車長免費！' : `🪙 ${mtrFee}`}）。
          </div>
          <div className="grid grid-cols-1 gap-2.5">
            {MTR_STATIONS.map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={() => {
                  onTeleport(st.x, st.y, st.name, mtrFee, false);
                  onClose();
                }}
                className={`btn-3d ${st.color} hover:opacity-95 text-white rounded-2xl p-3.5 text-left flex items-center justify-between cursor-pointer`}
              >
                <span className="font-black text-sm sm:text-base">🚇 {st.name}</span>
                <span className="bg-white/25 rounded-xl px-2.5 py-1 text-xs font-black">
                  {mtrFee === 0 ? '免費' : `🪙 ${mtrFee}`}
                </span>
              </button>
            ))}
          </div>
        </div>
      </ModalFrame>
    );
  }

  if (scene === 'tunnel') {
    const isNorth = entryBuildingId === 'tunnel_north';
    const destName = isNorth ? '港島摩天區（海底隧道南口）' : '九龍核心（紅磡海底隧道北口）';
    const destX = isNorth ? 2418 : 2025;
    const destY = isNorth ? 2360 : 1875;
    return (
      <ModalFrame>
        <ModalHeader bgClass="bg-slate-800" title="🕳️ 紅磡海底隧道（地下行車捷徑）" onClose={onClose} />
        <div className="p-4 sm:p-5 bg-slate-900 text-white space-y-4">
          <div className="rounded-2xl border-2 border-amber-400 bg-slate-800 p-4 space-y-2">
            <div className="text-sm font-black text-amber-300">🚧 隧道指示牌｜請閱讀正確方向</div>
            <div className="grid grid-cols-2 gap-3 text-center text-xs font-black">
              <div className="rounded-xl bg-slate-700 py-3 border border-slate-500">
                ← 九龍核心／油蔴地
              </div>
              <div className="rounded-xl bg-sky-700 py-3 border border-sky-400">
                → 港島中環／叮叮電車
              </div>
            </div>
            <p className="text-xs font-bold text-slate-300 pt-1">
              經由維多利亞港地底快速通行，連車帶人直達對岸！（過海收費 🪙 15）
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              onTeleport(destX, destY, destName, 15, true);
              onClose();
            }}
            className="w-full btn-3d bg-amber-500 hover:bg-amber-400 text-slate-950 font-black py-3.5 rounded-2xl text-base cursor-pointer"
          >
            🚗 立即經海底隧道直達：{destName}
          </button>
        </div>
      </ModalFrame>
    );
  }

  if (scene === 'mall') {
    return (
      <ModalFrame>
        <ModalHeader bgClass="bg-amber-600" title="🛍️ 大型商場內部中庭（室內第二層）" onClose={onClose} />
        <div className="p-4 sm:p-5 bg-amber-50/50 space-y-4">
          <div className="text-xs sm:text-sm font-bold text-slate-700 bg-white border-2 border-amber-200 rounded-2xl p-3">
            商場冷氣開放中！你可以直接在中庭使用美食廣場、服裝專櫃、文具專櫃或商場 ATM 提款機。
          </div>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => {
                const ok = onEatFood(14, 55);
                if (ok) {
                  playSFX('win', state.soundOn);
                  onToast('🍱 在商場美食廣場享用叉燒包套餐，體力 +55%！');
                } else {
                  playSFX('bonk', state.soundOn);
                  onToast('🪙 現金不足 14 金幣，可先按右下商場 ATM 提款！');
                }
              }}
              className="btn-3d bg-orange-500 hover:bg-orange-400 text-white rounded-2xl p-4 text-left cursor-pointer"
            >
              <div className="text-2xl mb-1">🍜</div>
              <div className="font-black text-sm">美食廣場</div>
              <div className="text-[11px] opacity-90">叉燒包套餐 🪙14 (+55%體力)</div>
            </button>
            <button
              type="button"
              onClick={onOpenClothing}
              className="btn-3d bg-purple-600 hover:bg-purple-500 text-white rounded-2xl p-4 text-left cursor-pointer"
            >
              <div className="text-2xl mb-1">👔</div>
              <div className="font-black text-sm">服裝與制服專櫃</div>
              <div className="text-[11px] opacity-90">切換警察／消防等制服</div>
            </button>
            <button
              type="button"
              onClick={onOpenStationery}
              className="btn-3d bg-indigo-600 hover:bg-indigo-500 text-white rounded-2xl p-4 text-left cursor-pointer"
            >
              <div className="text-2xl mb-1">✏️</div>
              <div className="font-black text-sm">文具道具專櫃</div>
              <div className="text-[11px] opacity-90">放大鏡／沙漏／通行證</div>
            </button>
            <button
              type="button"
              onClick={onOpenBank}
              className="btn-3d bg-teal-600 hover:bg-teal-500 text-white rounded-2xl p-4 text-left cursor-pointer"
            >
              <div className="text-2xl mb-1">🏧</div>
              <div className="font-black text-sm">商場 ATM 提款機</div>
              <div className="text-[11px] opacity-90">安全存款／提款／轉帳</div>
            </button>
            {onOpenGacha && (
              <button
                type="button"
                data-testid="mall-gacha-btn"
                onClick={onOpenGacha}
                className="btn-3d bg-fuchsia-600 hover:bg-fuchsia-500 text-white rounded-2xl p-4 text-left cursor-pointer"
              >
                <div className="text-2xl mb-1">🎰</div>
                <div className="font-black text-sm">漢字盲盒扭蛋機</div>
                <div className="text-[11px] opacity-90">海報／車漆／光點尾跡</div>
              </button>
            )}
            {onOpenPetShop && (
              <button
                type="button"
                data-testid="mall-petshop-btn"
                onClick={onOpenPetShop}
                className="btn-3d bg-amber-500 hover:bg-amber-400 text-white rounded-2xl p-4 text-left cursor-pointer"
              >
                <div className="text-2xl mb-1">🐾</div>
                <div className="font-black text-sm">識字寵物專櫃</div>
                <div className="text-[11px] opacity-90">柴犬／花貓／鸚鵡／小恐龍</div>
              </button>
            )}
          </div>
        </div>
      </ModalFrame>
    );
  }

  // scene === 'prison'
  const isLuxuryPrison = state.civicProjects?.includes('civic_luxury_prison');
  return (
    <ModalFrame>
      <ModalHeader
        bgClass={isLuxuryPrison ? 'bg-blue-800' : 'bg-slate-800'}
        title={isLuxuryPrison ? '👑 豪華雙人模範監獄內部（+20 🪙 津貼）' : '🔒 警局監獄內部（第二層羈押室）'}
        onClose={onClose}
      />
      <div className="p-4 sm:p-5 bg-slate-100 space-y-4">
        <div className="bg-blue-900 text-blue-100 rounded-2xl p-3 text-xs sm:text-sm font-bold">
          全城永遠只有 2 名條紋衣神秘人。穿上警察制服在街上抓捕並答對中文題，即可押送進這裡關押整整 <strong>2 分鐘</strong>！
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {[0, 1].map((slot) => {
            const jailed = jailedRobbers[slot];
            return (
              <div
                key={slot}
                className="relative overflow-hidden rounded-2xl border-4 border-slate-700 bg-slate-300 p-4 text-center min-h-[140px] flex flex-col items-center justify-center"
              >
                {/* Iron bars visual */}
                <div className="pointer-events-none absolute inset-0 flex justify-evenly opacity-40">
                  {[0, 1, 2, 3, 4].map((b) => (
                    <div key={b} className="w-2 h-full bg-slate-900" />
                  ))}
                </div>
                <div className="relative z-10 space-y-1.5">
                  <div className="text-xs font-black text-slate-700">牢房 #{slot + 1}</div>
                  {jailed ? (
                    <>
                      <div className="text-3xl">🦝</div>
                      <div className="font-black text-sm text-slate-900">{jailed.name}</div>
                      <div className="inline-block rounded-xl bg-slate-900 text-yellow-300 px-3 py-1 text-sm font-black">
                        🔒 剩餘 {formatCountdown(jailed.jailedSec)}
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="text-3xl opacity-50">🕊️</div>
                      <div className="font-black text-xs text-slate-700">目前空房（還在街上溜達！）</div>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
        <button
          type="button"
          onClick={() => {
            speakCantonese(
              jailedRobbers.length > 0
                ? `目前監獄入面有${jailedRobbers.length}個人正在關押！`
                : '監獄暫時係空嘅，記得將現金存入香港銀行！',
              state.soundOn
            );
          }}
          className="w-full btn-3d bg-slate-700 hover:bg-slate-600 text-white font-black py-2.5 rounded-xl text-xs cursor-pointer"
        >
          🔊 聽取值班警官通報
        </button>
      </div>
    </ModalFrame>
  );
}
