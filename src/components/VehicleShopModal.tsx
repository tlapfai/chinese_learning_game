import { VEHICLE_CATALOG } from '../data/vehicles';
import { playSFX } from '../engine/audioEngine';
import type { GameState, VehicleTypeId } from '../types/game';
import { ModalFrame, ModalHeader } from './ModalFrame';

interface VehicleShopModalProps {
  state: GameState;
  onUnlockVehicle: (id: VehicleTypeId, price: number) => 'owned' | 'bought' | 'insufficient';
  onSummonVehicle: (id: VehicleTypeId) => void;
  onToast: (msg: string) => void;
  onClose: () => void;
}

export function VehicleShopModal({
  state,
  onUnlockVehicle,
  onSummonVehicle,
  onToast,
  onClose,
}: VehicleShopModalProps) {
  const landVehicles = VEHICLE_CATALOG.filter((v) => v.category === 'land' && !v.isCollector);
  const boats = VEHICLE_CATALOG.filter((v) => v.category === 'boat');

  const handleSelect = (id: VehicleTypeId, name: string, price: number) => {
    const owned = state.unlockedVehicles.includes(id) || price === 0;
    if (owned) {
      onSummonVehicle(id);
      playSFX('magic', state.soundOn);
      onToast(`🚗 已把「${name}」開到你身邊，按空白鍵即可上車駕駛！`);
      onClose();
      return;
    }

    const res = onUnlockVehicle(id, price);
    if (res === 'insufficient') {
      playSFX('bonk', state.soundOn);
      onToast(`🪙 身上現金唔夠解鎖「${name}」（需要 ${price} 金幣）！`);
    } else {
      onSummonVehicle(id);
      playSFX('win', state.soundOn);
      onToast(`🎉 成功解鎖並召喚「${name}」到身邊！`);
      onClose();
    }
  };

  return (
    <ModalFrame>
      <ModalHeader
        bgClass="bg-cyan-700"
        title={`🚗 城市載具車庫（身上現金：🪙 ${state.coins}）`}
        onClose={onClose}
      />
      <div className="p-4 sm:p-5 overflow-y-auto nice-scroll bg-cyan-50/40 space-y-4">
        <p className="text-xs sm:text-sm font-bold text-slate-600 bg-white border border-cyan-200 rounded-xl p-3">
          買下附設私人停車場的房子後，把愛車開進自家車格並下車即可永久保存！海上的快艇、漁船與觀光船則停泊在東邊「海濱木造碼頭」供免費登船駕駛。
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {landVehicles.map((v) => {
            const owned = state.unlockedVehicles.includes(v.id) || v.price === 0;
            const speedPct = Math.round((v.maxSpeed / 480) * 100);
            const turnPct = Math.round((v.turnRate / 10) * 100);
            return (
              <button
                key={v.id}
                type="button"
                data-testid={`vehicle-buy-${v.id}`}
                onClick={() => handleSelect(v.id, v.name, v.price)}
                className="btn-3d bg-white hover:bg-cyan-50 border-2 border-cyan-300 rounded-2xl p-3.5 text-left flex flex-col justify-between gap-2 cursor-pointer"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-black text-base text-slate-900">
                      {v.icon} {v.name}
                    </span>
                    <span
                      className={`text-xs font-black px-2.5 py-1 rounded-xl shrink-0 ${
                        owned
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-orange-100 text-orange-800'
                      }`}
                    >
                      {owned ? '召喚駕駛' : `🪙 ${v.price} 解鎖`}
                    </span>
                  </div>
                  <div className="text-xs font-bold text-slate-500 mt-1">{v.desc}</div>
                </div>

                <div className="space-y-1 text-[11px] font-bold text-slate-600">
                  <div className="flex items-center gap-2">
                    <span className="w-10">速度</span>
                    <div className="flex-1 h-2 bg-slate-200 rounded-full overflow-hidden">
                      <div className="h-full bg-cyan-500" style={{ width: `${speedPct}%` }} />
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-10">靈活</span>
                    <div className="flex-1 h-2 bg-slate-200 rounded-full overflow-hidden">
                      <div className="h-full bg-amber-500" style={{ width: `${turnPct}%` }} />
                    </div>
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        <div className="bg-amber-50 border-2 border-amber-300 rounded-2xl p-3.5 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs sm:text-sm font-black text-amber-900">
              🏆 香港典藏載具圖鑑（{VEHICLE_CATALOG.filter((v) => v.isCollector && state.unlockedVehicles.includes(v.id)).length} / 5）
            </span>
            {state.collectorTitleUnlocked && (
              <span className="bg-amber-400 text-amber-950 px-2.5 py-0.5 rounded-full text-[10px] font-black">
                👑 已獲「香港典藏車神」稱號！
              </span>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {VEHICLE_CATALOG.filter((v) => v.isCollector).map((v) => {
              const owned = state.unlockedVehicles.includes(v.id);
              return (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => handleSelect(v.id, v.name, v.price)}
                  className={`btn-3d rounded-xl border-2 p-2.5 text-left flex items-center justify-between gap-2 cursor-pointer ${
                    owned ? 'bg-white border-emerald-400' : 'bg-white border-amber-300 hover:bg-amber-100'
                  }`}
                >
                  <div>
                    <div className="font-black text-xs text-slate-900">
                      {v.icon} {v.name}
                    </div>
                    <div className="text-[10px] font-bold text-slate-500">{v.desc}</div>
                  </div>
                  <span
                    className={`text-[10px] font-black px-2 py-1 rounded-lg shrink-0 ${
                      owned ? 'bg-emerald-100 text-emerald-800' : 'bg-orange-100 text-orange-800'
                    }`}
                  >
                    {owned ? (v.category === 'boat' ? '已擁有' : '召喚') : `🪙 ${v.price}`}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="bg-sky-50 border-2 border-sky-200 rounded-2xl p-3">
          <div className="text-xs font-black text-sky-900 mb-2">⚓ 海濱碼頭停泊船隻一覽（步行至東側木造碼頭即可登船）</div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {boats.filter((b) => !b.isCollector).map((b) => (
              <div key={b.id} className="bg-white rounded-xl border border-sky-200 p-2.5 text-xs">
                <div className="font-black text-slate-900">
                  {b.icon} {b.name}
                </div>
                <div className="font-bold text-slate-500 mt-0.5">{b.desc}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </ModalFrame>
  );
}
