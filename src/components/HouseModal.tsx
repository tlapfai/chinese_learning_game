import { useEffect, useMemo, useState } from 'react';
import { DISTRICTS } from '../data/cityMap';
import { DOG_MAN_TROPHIES } from '../data/dogman_questions';
import { getReadingCardsForGrade } from '../data/readingCards';
import { FACTION_INFO, GOLDEN_RADICALS, RADICAL_MILESTONES } from '../data/sandboxData';
import { HOUSE_UPGRADES } from '../data/stageBData';
import { getVehicleSpec, VEHICLE_CATALOG } from '../data/vehicles';
import { playSFX, speakCantonese } from '../engine/audioEngine';
import type { FactionId, GameState, HouseDef, HouseUpgradeId, RemotePlayerState, VehicleTypeId } from '../types/game';
import { ModalFrame, ModalHeader } from './ModalFrame';

const REST_DURATION_SEC = 20;

interface HouseModalProps {
  house: HouseDef;
  state: GameState;
  remotePlayer: RemotePlayerState;
  onBuyHouse: (houseId: string, price: number) => 'owned' | 'bought' | 'insufficient';
  onBuyHouseUpgrade?: (houseId: string, upgradeId: HouseUpgradeId, cost: number) => 'owned' | 'bought' | 'insufficient';
  onRooftopGardenBonus?: () => void;
  onRestAtHome: () => void;
  onOpenHelipad?: () => void;
  onSaveVehicleToSlot: (houseId: string, slotIndex: number, typeId: VehicleTypeId) => void;
  onToast: (msg: string) => void;
  onClose: () => void;
}

export function HouseModal({
  house,
  state,
  remotePlayer,
  onBuyHouse,
  onBuyHouseUpgrade,
  onRooftopGardenBonus,
  onRestAtHome,
  onOpenHelipad,
  onSaveVehicleToSlot,
  onToast,
  onClose,
}: HouseModalProps) {
  const isOwned = state.ownedHouses.includes(house.id);
  const ownedUpgrades = state.houseUpgrades?.[house.id] ?? [];
  const hasRooftopGarden = ownedUpgrades.includes('rooftop_garden');
  const partnerOwns = remotePlayer.connected && remotePlayer.ownedHouses.includes(house.id);
  const partnerCarsHere = remotePlayer.savedHouseVehicles.filter((sv) => sv.houseId === house.id);
  const district = DISTRICTS[house.district];
  const learnedChars = Object.values(state.mastery).filter((m) => m.seen > 0).length;
  const unlockedLandVehicles = VEHICLE_CATALOG.filter(
    (v) => v.category === 'land' && (state.unlockedVehicles.includes(v.id) || v.price === 0)
  );
  const radCount = state.collectedRadicalIds.length;

  const cards = useMemo(() => getReadingCardsForGrade(state.gradeLevel), [state.gradeLevel]);
  const [restingLeft, setRestingLeft] = useState<number | null>(null);
  const [cardIdx, setCardIdx] = useState(0);

  useEffect(() => {
    if (restingLeft === null) return;
    if (restingLeft <= 0) {
      onRestAtHome();
      if (hasRooftopGarden && onRooftopGardenBonus) {
        onRooftopGardenBonus();
      }
      playSFX('magic', state.soundOn);
      speakCantonese('閱讀休息完畢，體力已補滿百分之百！', state.soundOn);
      onToast(
        hasRooftopGarden
          ? '🛏️ 20 秒閱讀充電完成！體力已補滿 100%（天台花園獎勵 +10 🪙）！'
          : '🛏️ 20 秒閱讀充電完成！體力已補滿 100%！'
      );
      setRestingLeft(null);
      onClose();
      return;
    }
    const timer = window.setTimeout(() => {
      setRestingLeft((prev) => (prev === null ? null : Math.max(0, prev - 1)));
      if (restingLeft > 1 && (REST_DURATION_SEC - restingLeft + 1) % 7 === 0) {
        setCardIdx((i) => (i + 1) % cards.length);
      }
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [restingLeft, cards.length, hasRooftopGarden, onClose, onRestAtHome, onRooftopGardenBonus, onToast, state.soundOn]);

  const handleBuy = () => {
    const res = onBuyHouse(house.id, house.price);
    if (res === 'insufficient') {
      playSFX('bonk', state.soundOn);
      onToast(`🪙 身上現金不足購買「${house.name}」（還差 ${house.price - state.coins} 金幣，可先去香港銀行或 ATM 提款！）`);
    } else if (res === 'bought') {
      playSFX('win', state.soundOn);
      speakCantonese(`恭喜你買咗${house.name}！以後可以隨時免費返屋企閱讀休息補滿體力！`, state.soundOn);
      onToast(`🎉 恭喜買下「${house.name}」！小地圖已標示成你的金色房屋！`);
    }
  };

  const handleStartRest = () => {
    setCardIdx(Math.floor(Math.random() * cards.length));
    setRestingLeft(REST_DURATION_SEC);
    playSFX('coin', state.soundOn);
  };

  const activeCard = cards[cardIdx % cards.length];
  const progressPct =
    restingLeft === null
      ? 0
      : Math.round(((REST_DURATION_SEC - restingLeft) / REST_DURATION_SEC) * 100);

  return (
    <ModalFrame>
      <ModalHeader
        bgClass={isOwned ? 'bg-amber-600' : partnerOwns ? 'bg-sky-700' : 'bg-emerald-700'}
        title={`${isOwned ? '🏠 我的家' : partnerOwns ? `🤝 參觀${remotePlayer.name}的家` : '🏷️ 待售住宅'}・${house.name}`}
        onClose={onClose}
      />

      <div className="p-4 sm:p-5 overflow-y-auto nice-scroll bg-amber-50/40 space-y-4">
        {/* ===== 20-SECOND READING REST MODE ===== */}
        {restingLeft !== null && activeCard && (
          <div
            id="house-reading-rest-panel"
            className="bg-white border-4 border-emerald-400 rounded-3xl p-5 shadow-xl space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-sm sm:text-base font-black text-emerald-900">
                🛏️ 閱讀休息充電中… 剩餘 <span id="rest-countdown" className="text-xl text-rose-600">{restingLeft}</span> 秒
              </div>
              <span className="rounded-full bg-sky-100 border border-sky-300 px-3 py-1 text-[11px] font-black text-sky-900">
                🛡️ 安全保護狀態（不會被偷錢或中斷）
              </span>
            </div>

            <div className="w-full h-4 bg-slate-200 rounded-full overflow-hidden border border-slate-300">
              <div
                id="rest-progress-bar"
                className="h-full bg-gradient-to-r from-emerald-500 to-amber-400 transition-all duration-700"
                style={{ width: `${progressPct}%` }}
              />
            </div>

            <div className="bg-amber-50 border-2 border-amber-300 rounded-2xl p-5 text-center space-y-3">
              <div className="inline-block rounded-full bg-amber-500 text-white px-3 py-0.5 text-xs font-black">
                {activeCard.category} · {activeCard.title}
              </div>
              <div className="text-2xl sm:text-4xl font-black tracking-wide text-slate-900 leading-snug">
                {activeCard.bigDisplay}
              </div>
              <p className="text-sm sm:text-base font-bold text-slate-700 leading-relaxed">
                {activeCard.explanation}
              </p>
              <div className="bg-white border border-amber-200 rounded-xl px-4 py-2 text-xs sm:text-sm font-black text-indigo-800">
                {activeCard.example}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() =>
                  speakCantonese(`${activeCard.title}。${activeCard.explanation} ${activeCard.example}`, state.soundOn)
                }
                className="btn-3d bg-sky-600 hover:bg-sky-500 text-white font-black px-4 py-2 rounded-xl text-xs sm:text-sm cursor-pointer"
              >
                🔊 朗讀學習卡
              </button>
              <button
                id="rest-next-card-btn"
                type="button"
                onClick={() => setCardIdx((i) => (i + 1) % cards.length)}
                className="btn-3d bg-amber-500 hover:bg-amber-400 text-white font-black px-5 py-2 rounded-xl text-xs sm:text-sm cursor-pointer"
              >
                📖 換下一張 ({(cardIdx % cards.length) + 1}/{cards.length})
              </button>
            </div>
          </div>
        )}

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
        {!isOwned && partnerOwns && restingLeft === null && (
          <div className="bg-sky-50 border-2 border-sky-300 rounded-2xl p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="font-black text-base text-sky-950">
                  🤝 歡迎作客！這是夥伴「{remotePlayer.name}」的「{house.name}」
                </div>
                <div className="text-xs font-bold text-sky-800">
                  夥伴熱情招待你免費閱讀休息 20 秒補滿體力，還能欣賞車庫裡的愛車！
                </div>
              </div>
              <button
                type="button"
                onClick={handleStartRest}
                className="btn-3d bg-sky-600 hover:bg-sky-500 text-white font-black px-4 py-2 rounded-xl text-xs shrink-0 cursor-pointer"
              >
                🛋️ 閱讀休息 20 秒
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
          restingLeft === null && (
            <>
              <div className="bg-white border-2 border-emerald-300 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="font-black text-base text-emerald-900">🛏️ 溫馨臥室（20 秒閱讀充電）</div>
                  <div className="text-xs font-bold text-slate-500">
                    目前體力：{Math.round(state.stamina)}%，邊看 20 秒繁體中文學習卡邊補滿 100% 體力！
                  </div>
                </div>
                <button
                  type="button"
                  data-testid="house-rest-btn"
                  onClick={handleStartRest}
                  className="btn-3d bg-emerald-600 hover:bg-emerald-500 text-white font-black px-5 py-2.5 rounded-2xl text-sm cursor-pointer"
                >
                  📖 開始 20 秒閱讀休息
                </button>
              </div>

              {house.id === 'house_peak_villa' && onOpenHelipad && (
                <div className="bg-indigo-50 border-2 border-indigo-300 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="font-black text-base text-indigo-950">
                      🚁 山頂別墅專屬：私人直升機停機坪
                    </div>
                    <div className="text-xs font-bold text-indigo-800">
                      免費起降觀光直升機，俯瞰飛越香港島、九龍、青衣島、新界、大嶼山與澳門！
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={onOpenHelipad}
                    className="btn-3d bg-indigo-600 hover:bg-indigo-500 text-white font-black px-5 py-2.5 rounded-2xl text-sm cursor-pointer"
                  >
                    🚁 前往起飛停機坪
                  </button>
                </div>
              )}

              {onBuyHouseUpgrade && (
                <div className="bg-white border-2 border-indigo-200 rounded-2xl p-4 space-y-2.5">
                  <div className="font-black text-sm text-indigo-900">
                    🏗️ 房屋深度裝修（多層車庫・天台花園・獎盃陳列室）
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {HOUSE_UPGRADES.map((up) => {
                      const bought = ownedUpgrades.includes(up.id);
                      return (
                        <div
                          key={up.id}
                          className={`rounded-xl border-2 p-2.5 flex flex-col justify-between gap-2 ${
                            bought ? 'bg-emerald-50 border-emerald-400' : 'bg-slate-50 border-slate-200'
                          }`}
                        >
                          <div>
                            <div className="font-black text-xs text-slate-900">
                              {up.icon} {up.name}
                            </div>
                            <div className="text-[10px] font-bold text-slate-600 mt-0.5">{up.desc}</div>
                          </div>
                          {bought ? (
                            <div className="text-[10px] font-black text-emerald-700">✓ 已裝修落成</div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                const res = onBuyHouseUpgrade(house.id, up.id, up.cost);
                                if (res === 'insufficient') {
                                  playSFX('bonk', state.soundOn);
                                  onToast(`🪙 現金不足 🪙 ${up.cost} 裝修「${up.name}」！`);
                                } else {
                                  playSFX('win', state.soundOn);
                                  onToast(`🎉 裝修完成！「${up.name}」已永久加入你的家！`);
                                }
                              }}
                              className="btn-3d bg-indigo-600 text-white font-black py-1 rounded-lg text-[10px] cursor-pointer"
                            >
                              裝修 🪙 {up.cost}
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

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

            {/* Dog Man Comic Club Trophy Showcase */}
            <div className="bg-white border-2 border-blue-300 rounded-2xl p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-black text-sm text-blue-900">
                  🐶 Dog Man 漫畫獎盃展示櫃
                </span>
                <span className="text-[11px] font-black text-orange-700">
                  累積答對 {state.dogManTotalCorrect ?? 0} 題
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {DOG_MAN_TROPHIES.map((t) => {
                  const unlocked = (state.dogManTotalCorrect ?? 0) >= t.reqCorrect;
                  const remain = Math.max(0, t.reqCorrect - (state.dogManTotalCorrect ?? 0));
                  return (
                    <div
                      key={t.id}
                      className={`rounded-xl border-2 p-2.5 text-center ${
                        unlocked ? t.colorClass : 'bg-slate-50 border-slate-200 text-slate-400'
                      }`}
                    >
                      <div className="text-2xl">{unlocked ? t.icon : '🔒'}</div>
                      <div className="text-xs font-black mt-0.5">{t.name}</div>
                      <div className="text-[10px] font-bold mt-0.5">
                        {unlocked ? '✨ 展示中' : `需答對 ${t.reqCorrect} 題（差 ${remain} 題）`}
                      </div>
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
          )
        )}
      </div>
    </ModalFrame>
  );
}
