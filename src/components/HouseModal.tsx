import { DISTRICTS } from '../data/cityMap';
import { getVehicleSpec, VEHICLE_CATALOG } from '../data/vehicles';
import { playSFX, speakCantonese } from '../engine/audioEngine';
import type { GameState, HouseDef, VehicleTypeId } from '../types/game';
import { ModalFrame, ModalHeader } from './ModalFrame';

interface HouseModalProps {
  house: HouseDef;
  state: GameState;
  onBuyHouse: (houseId: string, price: number) => 'owned' | 'bought' | 'insufficient';
  onRestAtHome: () => void;
  onSaveVehicleToSlot: (houseId: string, slotIndex: number, typeId: VehicleTypeId) => void;
  onToast: (msg: string) => void;
  onClose: () => void;
}

export function HouseModal({
  house,
  state,
  onBuyHouse,
  onRestAtHome,
  onSaveVehicleToSlot,
  onToast,
  onClose,
}: HouseModalProps) {
  const isOwned = state.ownedHouses.includes(house.id);
  const district = DISTRICTS[house.district];
  const learnedChars = Object.values(state.mastery).filter((m) => m.seen > 0).length;
  const unlockedLandVehicles = VEHICLE_CATALOG.filter(
    (v) => v.category === 'land' && (state.unlockedVehicles.includes(v.id) || v.price === 0)
  );

  const handleBuy = () => {
    const res = onBuyHouse(house.id, house.price);
    if (res === 'insufficient') {
      playSFX('bonk', state.soundOn);
      onToast(`🪙 身上現金唔夠買「${house.name}」（還差 ${house.price - state.coins} 金幣，可先去銀行或 ATM 提款！）`);
    } else if (res === 'bought') {
      playSFX('win', state.soundOn);
      speakCantonese(`恭喜你買咗${house.name}！以後可以隨時免費返屋企休息補滿體力！`, state.soundOn);
      onToast(`🎉 恭喜買下「${house.name}」！小地圖已標示成你的金色房屋！`);
    }
  };

  const handleRest = () => {
    onRestAtHome();
    playSFX('magic', state.soundOn);
    speakCantonese('喺自己屋企瞓咗個好覺，體力即時回復百分之百！', state.soundOn);
    onToast('🛏️ 在家免費休息完畢，體力已補滿 100%！');
  };

  return (
    <ModalFrame>
      <ModalHeader
        bgClass={isOwned ? 'bg-amber-600' : 'bg-emerald-700'}
        title={`${isOwned ? '🏠 我的家' : '🏷️ 待售住宅'}・${house.name}`}
        onClose={onClose}
      />

      <div className="p-4 sm:p-5 overflow-y-auto nice-scroll bg-amber-50/40 space-y-4">
        {/* House Overview Card */}
        <div className="bg-white border-2 border-amber-300 rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-black text-lg text-slate-900">{house.name}</span>
              <span className="text-[11px] font-black px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-800">
                {district.name}
              </span>
              <span className="text-[11px] font-black px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                {house.styleLabel}
              </span>
            </div>
            <p className="text-xs sm:text-sm font-bold text-slate-600 mt-1.5">{house.desc}</p>
          </div>
          {!isOwned && (
            <div className="text-right shrink-0">
              <div className="text-xs font-bold text-orange-600">購屋價格</div>
              <div className="text-2xl font-black text-orange-800">🪙 {house.price}</div>
            </div>
          )}
        </div>

        {!isOwned ? (
          <div className="bg-white border-2 border-emerald-200 rounded-2xl p-4 text-center space-y-3">
            <div className="text-xs sm:text-sm font-bold text-slate-600">
              目前身上現金：<span className="font-black text-orange-700">🪙 {state.coins}</span>（銀行存款：🏦 {state.bankBalance}）
            </div>
            <button
              type="button"
              data-testid={`buy-house-${house.id}`}
              onClick={handleBuy}
              className="btn-3d bg-emerald-600 hover:bg-emerald-500 text-white font-black px-8 py-3 rounded-2xl text-base cursor-pointer"
            >
              🏠 購買「{house.name}」（🪙 {house.price}）
            </button>
          </div>
        ) : (
          <>
            {/* Free Home Rest */}
            <div className="bg-white border-2 border-emerald-300 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="font-black text-base text-emerald-900">🛏️ 溫馨臥室（免費休息）</div>
                <div className="text-xs font-bold text-slate-500">
                  目前體力：{Math.round(state.stamina)}%，回家小睡一下立即補滿 100%！
                </div>
              </div>
              <button
                type="button"
                data-testid="house-rest-btn"
                onClick={handleRest}
                className="btn-3d bg-emerald-600 hover:bg-emerald-500 text-white font-black px-5 py-2.5 rounded-2xl text-sm cursor-pointer"
              >
                免費補滿體力 ✨
              </button>
            </div>

            {/* Personal Trophy & Achievement Showcase */}
            <div className="bg-white border-2 border-amber-200 rounded-2xl p-4">
              <div className="font-black text-sm text-amber-900 mb-2.5">🏆 個人成就展示櫃</div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
                <div className="bg-yellow-50 border border-yellow-300 rounded-xl p-2">
                  <div className="text-base font-black text-amber-600">
                    {'★'.repeat(state.honorLevel)}
                  </div>
                  <div className="text-[11px] font-bold text-slate-600">榮譽星級 ({state.stars})</div>
                </div>
                <div className="bg-sky-50 border border-sky-200 rounded-xl p-2">
                  <div className="text-lg font-black text-sky-800">{state.totalClears}</div>
                  <div className="text-[11px] font-bold text-slate-600">完成任務數</div>
                </div>
                <div className="bg-indigo-50 border border-indigo-200 rounded-xl p-2">
                  <div className="text-lg font-black text-indigo-800">{state.arrestCount}</div>
                  <div className="text-[11px] font-bold text-slate-600">逮捕劫匪次數</div>
                </div>
                <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-2">
                  <div className="text-lg font-black text-emerald-800">{learnedChars}</div>
                  <div className="text-[11px] font-bold text-slate-600">認識漢字數</div>
                </div>
              </div>
            </div>

            {/* Private Parking Lot Management */}
            {house.hasParking && house.parkingZone && (
              <div className="bg-white border-2 border-teal-300 rounded-2xl p-4 space-y-2.5">
                <div className="font-black text-sm text-teal-900">
                  🅿️ 專屬私人停車場（直接把車開進門前車格並下車，或在此直接停放保存）
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {house.parkingZone.slots.map((_, slotIdx) => {
                    const saved = state.savedHouseVehicles.find(
                      (sv) => sv.houseId === house.id && sv.slotIndex === slotIdx
                    );
                    const spec = saved ? getVehicleSpec(saved.typeId) : null;
                    return (
                      <div
                        key={slotIdx}
                        className="bg-teal-50/70 border border-teal-200 rounded-xl p-3 space-y-2"
                      >
                        <div className="text-xs font-black text-teal-900">
                          車位 #{slotIdx + 1}：{spec ? `${spec.icon} ${spec.name}（已保存）` : '空車位'}
                        </div>
                        <select
                          aria-label={`選擇停放至車位 ${slotIdx + 1} 的載具`}
                          value={saved?.typeId ?? ''}
                          onChange={(e) => {
                            const val = e.target.value as VehicleTypeId;
                            if (val) {
                              onSaveVehicleToSlot(house.id, slotIdx, val);
                              playSFX('coin', state.soundOn);
                              onToast(`🅿️ 已將「${getVehicleSpec(val).name}」停進自家車位 #${slotIdx + 1} 保存！`);
                            }
                          }}
                          className="w-full border-2 border-teal-300 rounded-xl px-2.5 py-1.5 text-xs font-black bg-white text-slate-800"
                        >
                          <option value="">-- 選擇要停入保存的愛車 --</option>
                          {unlockedLandVehicles.map((v) => (
                            <option key={v.id} value={v.id}>
                              {v.icon} {v.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </ModalFrame>
  );
}
