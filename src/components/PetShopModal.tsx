import { PET_CATALOG } from '../data/stageBData';
import { playSFX, speakCantonese } from '../engine/audioEngine';
import type { GameState, PetId } from '../types/game';
import { ModalFrame, ModalHeader } from './ModalFrame';

interface PetShopModalProps {
  state: GameState;
  onBuyPet: (petId: PetId, price: number) => 'owned' | 'bought' | 'insufficient';
  onEquipPet: (petId: PetId | null) => void;
  onFeedPet: (petId: PetId, cost: number) => boolean;
  onBuyCollar: (petId: PetId, cost: number) => 'owned' | 'bought' | 'insufficient';
  onToast: (msg: string) => void;
  onClose: () => void;
}

export function PetShopModal({
  state,
  onBuyPet,
  onEquipPet,
  onFeedPet,
  onBuyCollar,
  onToast,
  onClose,
}: PetShopModalProps) {
  return (
    <ModalFrame maxWidthClass="max-w-2xl">
      <ModalHeader bgClass="bg-amber-600" title="🐾 香港識字寵物店（隨行夥伴與識字項圈）" onClose={onClose} />
      <div className="p-4 sm:p-5 overflow-y-auto nice-scroll bg-amber-50/40 space-y-4">
        <div className="bg-white border-2 border-amber-200 rounded-2xl p-3 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm font-bold text-slate-700">
          <span>寵物會陪你散步、同乘單車與船隻！戴上「識字項圈」可在劫匪接近時發出方向叫聲警訊（小地圖維持隱藏！）。</span>
          <span className="bg-orange-100 border border-orange-300 text-orange-800 px-3 py-1 rounded-xl font-black">
            隨身現金：🪙 {state.coins}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {PET_CATALOG.map((pet) => {
            const owned = state.ownedPets[pet.id];
            const equipped = state.activePetId === pet.id;
            return (
              <div
                key={pet.id}
                className={`rounded-2xl border-2 p-4 flex flex-col justify-between gap-3 ${
                  equipped ? 'bg-amber-100 border-amber-500' : 'bg-white border-amber-200'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="font-black text-base text-slate-900">
                      {pet.icon} {pet.name}
                    </div>
                    {owned && (
                      <span className="text-[11px] font-black bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full">
                        Lv.{owned.level} {owned.hasCollar ? '🔔 項圈' : ''}
                      </span>
                    )}
                  </div>
                  <p className="text-xs font-bold text-slate-600 mt-1">{pet.desc}</p>
                </div>

                {!owned ? (
                  <button
                    type="button"
                    data-testid={`pet-buy-${pet.id}`}
                    onClick={() => {
                      const res = onBuyPet(pet.id, pet.price);
                      if (res === 'insufficient') {
                        playSFX('bonk', state.soundOn);
                        onToast(`🪙 現金不足 🪙 ${pet.price} 領養「${pet.name}」！`);
                      } else {
                        playSFX('win', state.soundOn);
                        speakCantonese(`歡迎新夥伴${pet.name}！`, state.soundOn);
                        onToast(`${pet.icon} 成功領養「${pet.name}」，已跟著你一起出門探險！`);
                      }
                    }}
                    className="btn-3d bg-amber-500 hover:bg-amber-400 text-white font-black py-2 rounded-xl text-xs sm:text-sm cursor-pointer"
                  >
                    領養夥伴 🪙 {pet.price}
                  </button>
                ) : (
                  <div className="space-y-1.5">
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          onEquipPet(equipped ? null : pet.id);
                          playSFX('coin', state.soundOn);
                          onToast(equipped ? '🏠 已先讓寵物休息' : `${pet.icon} ${pet.name} 出發隨行囉！`);
                        }}
                        className={`flex-1 btn-3d font-black py-1.5 rounded-xl text-xs cursor-pointer ${
                          equipped ? 'bg-slate-600 text-white' : 'bg-emerald-600 text-white'
                        }`}
                      >
                        {equipped ? '休息一下' : '隨行出門'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const ok = onFeedPet(pet.id, 35);
                          if (ok) {
                            playSFX('magic', state.soundOn);
                            onToast(`${pet.icon} 餵食成功！${pet.name} 升級囉（Lv.${Math.min(5, owned.level + 1)}）！`);
                          } else {
                            playSFX('bonk', state.soundOn);
                            onToast('🪙 飼料需要 🪙 35！');
                          }
                        }}
                        className="btn-3d bg-orange-500 text-white font-black px-3 py-1.5 rounded-xl text-xs cursor-pointer"
                      >
                        餵食 🪙35
                      </button>
                    </div>
                    {!owned.hasCollar && (
                      <button
                        type="button"
                        onClick={() => {
                          const res = onBuyCollar(pet.id, 220);
                          if (res === 'insufficient') {
                            playSFX('bonk', state.soundOn);
                            onToast('🪙 識字項圈需要 🪙 220！');
                          } else {
                            playSFX('win', state.soundOn);
                            onToast(`🔔 已為「${pet.name}」戴上識字項圈！可嗅出黃金部首與劫匪方向警訊！`);
                          }
                        }}
                        className="w-full btn-3d bg-indigo-600 hover:bg-indigo-500 text-white font-black py-1.5 rounded-xl text-xs cursor-pointer"
                      >
                        🔔 升級識字項圈 🪙 220
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </ModalFrame>
  );
}
