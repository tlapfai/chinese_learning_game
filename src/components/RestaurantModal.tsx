import { playSFX, speakCantonese } from '../engine/audioEngine';
import { canClaimFreeBiscuit, getFactionDiscountMultiplier } from '../engine/economyEngine';
import type { CityBuilding, GameState } from '../types/game';
import { ModalFrame } from './ModalFrame';

interface RestaurantModalProps {
  building: CityBuilding;
  state: GameState;
  onEatFood: (price: number, staminaGain: number) => boolean;
  onClaimFreeBiscuit: () => void;
  onOpenShopManage?: () => void;
  onToast: (msg: string) => void;
  onClose: () => void;
}

/**
 * STAGE A SHOP FLOW:
 * - Opening ANY shop/restaurant IMMEDIATELY shows the food/product menu!
 * - Acquire / Manage & Collect Rent sits as an independent TOP-RIGHT button!
 */
export function RestaurantModal({
  building,
  state,
  onEatFood,
  onClaimFreeBiscuit,
  onOpenShopManage,
  onToast,
  onClose,
}: RestaurantModalProps) {
  const pct = Math.round(state.stamina);
  const needFree = canClaimFreeBiscuit(state);
  const chefExtra = state.career === 'chef' ? 15 : 0;
  const chefMult = state.career === 'chef' ? 0.75 : 1;
  const isFlashSale = state.flashSaleBuildingId === building.id;
  const factionMult = getFactionDiscountMultiplier(state.factionRep, building.factionId);
  const totalMult = (isFlashSale ? 0.5 : 1) * factionMult * chefMult;
  const ownedShop = state.ownedShops[building.id];

  const barColor =
    pct >= 55 ? 'bg-emerald-500' : pct >= 25 ? 'bg-amber-500' : 'bg-red-500';

  const handleBuy = (name: string, price: number, staminaGain: number) => {
    const ok = onEatFood(price, staminaGain);
    if (!ok) {
      playSFX('bonk', state.soundOn);
      onToast(`🪙 現金唔夠！仲差 ${price - state.coins} 金幣（可以去香港銀行或 ATM 提款！）`);
      return;
    }
    const nextPct = Math.min(100, Math.round(state.stamina + staminaGain + chefExtra));
    playSFX('win', state.soundOn);
    speakCantonese(`好好味呀！食咗${name}，體力回復到百分之${nextPct}！`, state.soundOn);
    onToast(`🍽️ 享用「${name}」，體力回復至 ${nextPct}%！`);
  };

  const handleFree = () => {
    onClaimFreeBiscuit();
    playSFX('correct', state.soundOn);
    speakCantonese('街坊請你食免費愛心餅乾，補充返啲體力再努力！', state.soundOn);
    onToast('❤️ 街坊請你食免費愛心餅乾，體力 +35%！');
  };

  return (
    <ModalFrame>
      {/* Custom Header with independent TOP-RIGHT Acquire / Manage Shop Button */}
      <div className="bg-orange-600 text-white px-4 py-3 flex items-center justify-between gap-2">
        <h2 className="text-base sm:text-xl font-black truncate">
          {building.icon} {building.name}
        </h2>
        <div className="flex items-center gap-2 shrink-0">
          {building.acquirablePrice && onOpenShopManage && (
            <button
              id="shop-acquire-top-right-btn"
              type="button"
              onClick={onOpenShopManage}
              className={`btn-3d rounded-xl px-3 py-1.5 text-xs font-black border-2 cursor-pointer shadow ${
                ownedShop
                  ? 'bg-emerald-500 hover:bg-emerald-400 border-emerald-200 text-white'
                  : 'bg-amber-400 hover:bg-amber-300 border-yellow-100 text-slate-950'
              }`}
            >
              {ownedShop
                ? ownedShop.pendingRent > 0
                  ? `💰 領取分紅 +${ownedShop.pendingRent}`
                  : `🏪 店鋪管理 Lv.${ownedShop.level}`
                : `🏪 收購店鋪 🪙${building.acquirablePrice}`}
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="bg-white/20 hover:bg-white/30 text-white rounded-xl px-3 py-1.5 text-xs sm:text-sm font-black cursor-pointer"
          >
            ✕ 離開
          </button>
        </div>
      </div>

      <div className="p-4 sm:p-5 overflow-y-auto nice-scroll bg-amber-50/40 space-y-4">
        {(isFlashSale || factionMult < 1) && (
          <div className="flex flex-wrap gap-2">
            {isFlashSale && (
              <span className="rounded-xl bg-rose-600 px-3 py-1 text-xs font-black text-white shadow">
                📻 城市廣播快訊：本店現正全面半價！
              </span>
            )}
            {factionMult < 1 && (
              <span className="rounded-xl bg-amber-500 px-3 py-1 text-xs font-black text-white shadow">
                🥐 友善陣營聲望額外 {Math.round((1 - factionMult) * 100)}% 折扣！
              </span>
            )}
          </div>
        )}

        <div className="bg-white border-2 border-amber-300 rounded-2xl p-3.5 flex items-center justify-between gap-3">
          <div>
            <div className="text-xs font-bold text-slate-500">
              目前體力 {chefExtra > 0 ? '（👨‍🍳 大廚進食額外 +15%）' : ''}
            </div>
            <div className="flex items-center gap-2 mt-1">
              <div className="w-32 sm:w-44 h-3.5 bg-slate-200 rounded-full overflow-hidden border border-slate-300">
                <div className={`h-full transition-all duration-300 ${barColor}`} style={{ width: `${pct}%` }} />
              </div>
              <span className="font-black text-sm text-slate-800">{pct}%</span>
            </div>
          </div>
          <div className="text-right">
            <div className="text-xs font-bold text-orange-600">身上金幣</div>
            <div className="text-xl font-black text-orange-800">🪙 {state.coins}</div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {(building.menu || []).map((item) => {
            const finalPrice = Math.max(2, Math.round(item.price * totalMult));
            return (
              <button
                key={item.name}
                type="button"
                onClick={() => handleBuy(item.name, finalPrice, item.stamina)}
                className="btn-3d bg-white hover:bg-orange-50 border-2 border-orange-300 rounded-2xl p-3.5 text-left flex flex-col justify-between cursor-pointer"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-black text-base text-slate-800">{item.name}</span>
                    <span className="bg-orange-100 text-orange-800 font-black text-xs px-2.5 py-1 rounded-xl shrink-0">
                      {finalPrice < item.price && (
                        <span className="line-through text-slate-400 mr-1">{item.price}</span>
                      )}
                      🪙 {finalPrice}
                    </span>
                  </div>
                  <div className="text-xs font-bold text-slate-500 mt-1">{item.desc}</div>
                </div>
                <div className="mt-2 text-xs font-black text-emerald-700">
                  恢復體力 +{Math.min(100, item.stamina + chefExtra)}%
                </div>
              </button>
            );
          })}
        </div>

        {needFree && (
          <button
            type="button"
            onClick={handleFree}
            className="w-full btn-3d bg-rose-500 hover:bg-rose-400 text-white font-black py-3 rounded-2xl border-2 border-rose-300 cursor-pointer"
          >
            ❤️ 街坊免費愛心餅乾（免費 +35% 體力）
          </button>
        )}
      </div>
    </ModalFrame>
  );
}
