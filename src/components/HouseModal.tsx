import { DISTRICTS } from '../data/cityMap';
import { FACTION_INFO, GOLDEN_RADICALS, RADICAL_MILESTONES } from '../data/sandboxData';
import { getVehicleSpec, VEHICLE_CATALOG } from '../data/vehicles';
import { playSFX, speakCantonese } from '../engine/audioEngine';
import type { FactionId, GameState, HouseDef, RemotePlayerState, VehicleTypeId } from '../types/game';
import { ModalFrame, ModalHeader } from './ModalFrame';

interface HouseModalProps {
  house: HouseDef;
  state: GameState;
  remotePlayer: RemotePlayerState;
  onBuyHouse: (houseId: string, price: number) => 'owned' | 'bought' | 'insufficient';
  onRestAtHome: () => void;
  onSaveVehicleToSlot: (houseId: string, slotIndex: number, typeId: VehicleTypeId) => void;
  onToast: (msg: string) => void;
  onClose: () => void;
}

export function HouseModal({
  house,
  state,
  remotePlayer,
  onBuyHouse,
  onRestAtHome,
  onSaveVehicleToSlot,
  onToast,
  onClose,
}: HouseModalProps) {
  const isOwned = state.ownedHouses.includes(house.id);
  const partnerOwns = remotePlayer.connected && remotePlayer.ownedHouses.includes(house.id);
  const partnerCarsHere = remotePlayer.savedHouseVehicles.filter((sv) => sv.houseId === house.id);
  const district = DISTRICTS[house.district];
  const learnedChars = Object.values(state.mastery).filter((m) => m.seen > 0).length;
  const unlockedLandVehicles = VEHICLE_CATALOG.filter(
    (v) => v.category === 'land' && (state.unlockedVehicles.includes(v.id) || v.price === 0)
  );
  const radCount = state.collectedRadicalIds.length;

  const handleBuy = () => {
    const res = onBuyHouse(house.id, house.price);
    if (res === 'insufficient') {
      playSFX('bonk', state.soundOn);
      onToast(`🪙 身上現金不足購買「${house.name}」（還差 ${house.price - state.coins} 金幣，可先去香港銀行或 ATM 提款！）`);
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
    onToast('🛏️ 免費休息完畢，體力已補滿 100%！');
  };

  return (
    <ModalFrame>
      <ModalHeader
        bgClass={isOwned ? 'bg-amber-600' : partnerOwns ? 'bg-sky-700' : 'bg-emerald-700'}
        title={`${isOwned ? '🏠 我的家' : partnerOwns ? `🤝 參觀${remotePlayer.name}的家` : '🏷️ 待售住宅'}・${house.name}`}
        onClose={onClose}
      />

      <div className="p-4 sm:p-5 overflow-y-auto nice-scroll bg-amber-50/40 space-y-4">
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

        {/* Partner House Visit Showcase */}
        {!isOwned && partnerOwns && (
          <div className="bg-sky-50 border-2 border-sky-300 rounded-2xl p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="font-black text-base text-sky-950">
                  🤝 歡迎作客！這是夥伴「{remotePlayer.name}」的「{house.name}」
                </div>
                <div className="text-xs font-bold text-sky-800">
                  夥伴熱情招待你免費小憩補滿體力，還可以在這裡欣賞夥伴車庫裡珍藏的座駕！
                </div>
              </div>
              <button
                type="button"
                onClick={handleRest}
                className="btn-3d bg-sky-600 hover:bg-sky-500 text-white font-black px-4 py-2 rounded-xl text-xs shrink-0 cursor-pointer"
              >
                🛋️ 作客休息 100%
              </button>
            </div>
            {house.hasParking && (
              <div className="bg-white border border-sky-200 rounded-xl p-3">
                <div className="text-xs font-black text-sky-900 mb-1.5">
                  🅿️ 夥伴私人停車場展車：
                </div>
                {partnerCarsHere.length === 0 ? (
                  <div className="text-xs font-bold text-slate-500">夥伴目前還沒有在這個車庫停放愛車喔！</div>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {partnerCarsHere.map((sv) => {
                      const sp = getVehicleSpec(sv.typeId);
                      return (
                        <span
                          key={`${sv.houseId}-${sv.slotIndex}`}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-sky-100 px-3 py-1 text-xs font-black text-sky-900"
                        >
                          {sp.icon} {sp.name}（車位 #{sv.slotIndex + 1}）
                        </span>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {!isOwned ? (
          <div className="bg-white border-2 border-emerald-200 rounded-2xl p-4 text-center space-y-3">
            <div className="text-xs sm:text-sm font-bold text-slate-600">
              目前身上現金：<span className="font-black text-orange-700">🪙 {state.coins}</span>（香港銀行存款：🏦 {state.bankBalance}）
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

            <div className="bg-white border-2 border-amber-300 rounded-2xl p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="font-black text-sm text-amber-900">
                  ✨ 黃金部首展示牆（已收集 {radCount} / {GOLDEN_RADICALS.length}）
                </span>
                <span className="text-[11px] font-black text-amber-700">每集滿 5 個自動解鎖大獎！</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {GOLDEN_RADICALS.map((gr) => {
                  const got = state.collectedRadicalIds.includes(gr.id);
                  return (
                    <span
                      key={gr.id}
                      title={`${gr.char}：${gr.meaning}`}
                      className={`w-8 h-8 rounded-lg flex items-center justify-center font-black text-sm border-2 ${
                        got
                          ? 'bg-amber-300 border-amber-600 text-amber-950'
                          : 'bg-slate-100 border-slate-200 text-slate-300'
                      }`}
                    >
                      {got ? gr.char : '?'}
                    </span>
                  );
                })}
              </div>
              <div className="grid grid-cols-2 gap-1.5 pt-1">
                {RADICAL_MILESTONES.map((m) => {
                  const done = radCount >= m.count;
                  return (
                    <div
                      key={m.count}
                      className={`rounded-xl border px-2.5 py-1.5 text-[11px] font-black ${
                        done
                          ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                          : 'bg-slate-50 border-slate-200 text-slate-500'
                      }`}
                    >
                      {done ? '✅' : '🔒'} 集滿 {m.count} 個：{m.title}
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="bg-white border-2 border-amber-200 rounded-2xl p-4 space-y-3">
              <div className="font-black text-sm text-amber-900">🏆 個人成就與三大友善陣營聲望</div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
                <div className="bg-yellow-50 border border-yellow-300 rounded-xl p-2">
                  <div className="text-base font-black text-amber-600">{'★'.repeat(state.honorLevel)}</div>
                  <div className="text-[11px] font-bold text-slate-600">榮譽星級 ({state.stars})</div>
                </div>
                <div className="bg-sky-50 border border-sky-200 rounded-xl p-2">
                  <div className="text-lg font-black text-sky-800">{state.totalClears}</div>
                  <div className="text-[11px] font-bold text-slate-600">完成任務數</div>
                </div>
                <div className="bg-indigo-50 border border-indigo-200 rounded-xl p-2">
                  <div className="text-lg font-black text-indigo-800">{state.arrestCount}</div>
                  <div className="text-[11px] font-bold text-slate-600">破案逮捕次數</div>
                </div>
                <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-2">
                  <div className="text-lg font-black text-emerald-800">{learnedChars}</div>
                  <div className="text-[11px] font-bold text-slate-600">認識漢字數</div>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {(['book_club', 'food_guild', 'ocean_guard'] as FactionId[]).map((fid) => {
                  const info = FACTION_INFO[fid];
                  const rep = state.factionRep[fid] ?? 0;
                  return (
                    <div key={fid} className="rounded-xl border border-slate-200 bg-slate-50 p-2 text-center">
                      <div className="text-xs font-black text-slate-900">
                        {info.icon} {info.name}
                      </div>
                      <div className="text-xs font-black text-indigo-700 mt-0.5">聲望 {rep} / 100</div>
                    </div>
                  );
                })}
              </div>
            </div>

            {house.hasParking && house.parkingZone && (
              <div className="bg-white border-2 border-teal-300 rounded-2xl p-4 space-y-2.5">
                <div className="font-black text-sm text-teal-900">
                  🅿️ 專屬私人停車場（永久保存你的愛車與噴漆改裝外觀！）
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {house.parkingZone.slots.map((_, slotIdx) => {
                    const saved = state.savedHouseVehicles.find(
                      (sv) => sv.houseId === house.id && sv.slotIndex === slotIdx
                    );
                    const spec = saved ? getVehicleSpec(saved.typeId) : null;
                    return (
                      <div key={slotIdx} className="bg-teal-50/70 border border-teal-200 rounded-xl p-3 space-y-2">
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
                              onToast(`🅿️ 已將「${getVehicleSpec(val).name}」連同改裝外觀停進自家車位 #${slotIdx + 1}！`);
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
