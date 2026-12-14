import { playSFX, speakCantonese } from '../engine/audioEngine';
import { canClaimFreeBiscuit } from '../engine/economyEngine';
import type { GameState, PlacedBuilding } from '../types/game';
import { ModalFrame, ModalHeader } from './ModalFrame';

interface RestaurantModalProps {
  building: PlacedBuilding;
  state: GameState;
  onEatFood: (price: number, staminaGain: number) => boolean;
  onClaimFreeBiscuit: () => void;
  onToast: (msg: string) => void;
  onClose: () => void;
}

export function RestaurantModal({
  building,
  state,
  onEatFood,
  onClaimFreeBiscuit,
  onToast,
  onClose,
}: RestaurantModalProps) {
  const pct = Math.round(state.stamina);
  const needFree = canClaimFreeBiscuit(state);
  const chefExtra = state.career === 'chef' ? 15 : 0;
  const barColor =
    pct >= 55 ? 'bg-emerald-500' : pct >= 25 ? 'bg-amber-500' : 'bg-red-500';

  const handleBuy = (name: string, price: number, staminaGain: number) => {
    const ok = onEatFood(price, staminaGain);
    if (!ok) {
      playSFX('bonk', state.soundOn);
      onToast(`🪙 現金唔夠！仲差 ${price - state.coins} 金幣（可以去銀行提款！）`);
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
      <ModalHeader
        bgClass="bg-orange-600"
        title={`${building.icon} ${building.name}`}
        onClose={onClose}
      />
      <div className="p-4 sm:p-5 overflow-y-auto nice-scroll bg-amber-50/40 space-y-4">
        <div className="bg-white border-2 border-amber-300 rounded-2xl p-3.5 flex items-center justify-between gap-3">
          <div>
            <div className="text-xs font-bold text-slate-500">
              目前體力／飽食度 {chefExtra > 0 ? '（👨‍🍳 大廚進食額外 +15%）' : ''}
            </div>
            <div className="flex items-center gap-2 mt-1">
              <div className="w-32 sm:w-44 h-3.5 bg-slate-200 rounded-full overflow-hidden border border-slate-300">
                <div className={`h-full transition-all duration-300 ${barColor}`} style={{ width: `${pct}%` }} />
              </div>
              <span className="font-black text-sm text-slate-800">{pct}%</span>
            </div>
          </div>
          <div className="text-right">
            <div className="text-xs font-bold text-orange-600">身上現金</div>
            <div className="text-xl font-black text-orange-800">🪙 {state.coins}</div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {(building.menu || []).map((item) => (
            <button
              key={item.name}
              type="button"
              onClick={() => handleBuy(item.name, item.price, item.stamina)}
              className="btn-3d bg-white hover:bg-orange-50 border-2 border-orange-300 rounded-2xl p-3.5 text-left flex flex-col justify-between cursor-pointer"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-black text-base text-slate-800">{item.name}</span>
                  <span className="bg-orange-100 text-orange-800 font-black text-xs px-2.5 py-1 rounded-xl shrink-0">
                    🪙 {item.price}
                  </span>
                </div>
                <div className="text-xs font-bold text-slate-500 mt-1">{item.desc}</div>
              </div>
              <div className="mt-2 text-xs font-black text-emerald-700">
                恢復體力 +{Math.min(100, item.stamina + chefExtra)}%
              </div>
            </button>
          ))}
        </div>

        {needFree && (
          <button
            type="button"
            onClick={handleFree}
            className="w-full btn-3d bg-rose-500 hover:bg-rose-400 text-white font-black py-3 rounded-2xl border-2 border-rose-300 cursor-pointer"
          >
            ❤️ 街坊免費愛心餅乾（防卡死愛心支援・免費 +35% 體力）
          </button>
        )}
      </div>
    </ModalFrame>
  );
}
