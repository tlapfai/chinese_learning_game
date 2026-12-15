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
      onToast(`🪙 金幣唔夠解鎖「${name}」（需要 ${price} 金幣）！`);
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
        title={`🚗 城市載具車庫（身上金幣：🪙 ${state.coins}）`}
        onClose={onClose}
      />
      <div className="p-4 sm:p-5 overflow-y-auto nice-scroll bg-cyan-50/40 space-y-3">
        <p className="text-xs sm:text-sm font-bold text-slate-600 bg-white border border-cyan-200 rounded-xl p-3">
          不同載具的速度與轉彎靈活度各有特色！用城市金幣解鎖超帥新載具，並可隨時召喚到身邊上車駕駛！
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {VEHICLE_CATALOG.map((v) => {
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
      </div>
    </ModalFrame>
  );
}
