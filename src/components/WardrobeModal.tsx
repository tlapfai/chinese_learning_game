import { useState } from 'react';
import { WARDROBE_ITEMS, WARDROBE_TABS } from '../data/wardrobe';
import { playSFX } from '../engine/audioEngine';
import type { GameState, WardrobeSlot } from '../types/game';
import { AvatarPreview } from './AvatarPreview';
import { ModalFrame, ModalHeader } from './ModalFrame';

interface WardrobeModalProps {
  state: GameState;
  onBuyOrEquip: (
    slot: WardrobeSlot,
    itemId: string,
    price: number
  ) => 'equipped' | 'bought' | 'insufficient';
  onToast: (msg: string) => void;
  onClose: () => void;
}

export function WardrobeModal({
  state,
  onBuyOrEquip,
  onToast,
  onClose,
}: WardrobeModalProps) {
  const [tab, setTab] = useState<WardrobeSlot>('hat');

  const handleAction = (itemId: string, name: string, price: number) => {
    const res = onBuyOrEquip(tab, itemId, price);
    if (res === 'insufficient') {
      playSFX('bonk', state.soundOn);
      onToast(`🪙 身上現金唔夠買「${name}」（需要 ${price} 金幣）！`);
    } else if (res === 'bought') {
      playSFX('win', state.soundOn);
      onToast(`✨ 購買並戴上「${name}」！`);
    } else {
      playSFX('coin', state.soundOn);
      onToast(`🎩 已換上「${name}」！`);
    }
  };

  return (
    <ModalFrame>
      <ModalHeader bgClass="bg-violet-700" title="🎩 偵探衣櫃（100% 實心向量裝扮）" onClose={onClose} />
      <div className="p-4 sm:p-5 overflow-y-auto nice-scroll bg-violet-50/40 space-y-4">
        {/* Enlarged Live Solid Vector Preview */}
        <div className="bg-white border-2 border-violet-300 rounded-2xl p-3.5 flex flex-col sm:flex-row items-center gap-4">
          <div className="bg-gradient-to-b from-amber-50 to-sky-100 border-2 border-violet-200 rounded-2xl p-2 shrink-0">
            <AvatarPreview
              equipped={state.equipped}
              career={state.career}
              width={154}
              height={154}
              scale={1.95}
            />
          </div>
          <div className="flex-1 text-center sm:text-left space-y-1.5">
            <div className="text-lg font-black text-violet-950">實時放大預覽</div>
            <p className="text-xs font-bold text-slate-600">
              所有帽子、披風、圍巾、黑超、放大鏡均為 100% 不透明實心繪製，換完即刻在地圖呈現！
            </p>
            <div className="inline-flex items-center gap-1.5 bg-orange-100 border border-orange-300 px-3 py-1 rounded-xl text-sm font-black text-orange-800">
              <span>身上現金：🪙 {state.coins}</span>
            </div>
          </div>
        </div>

        {/* Category Tabs */}
        <div className="grid grid-cols-4 gap-1.5">
          {WARDROBE_TABS.map((t) => (
            <button
              key={t.slot}
              type="button"
              onClick={() => setTab(t.slot)}
              className={`py-2 px-2 rounded-xl font-black text-xs sm:text-sm cursor-pointer transition ${
                tab === t.slot
                  ? 'bg-violet-600 text-white shadow'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-violet-50'
              }`}
            >
              {t.icon} {t.label}
            </button>
          ))}
        </div>

        {/* Items Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {WARDROBE_ITEMS[tab].map((item) => {
            const owned = state.owned.includes(item.id) || item.price === 0;
            const equipped = state.equipped[tab] === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleAction(item.id, item.name, item.price)}
                className={`btn-3d rounded-2xl border-2 p-3 text-left flex items-center justify-between gap-2 cursor-pointer ${
                  equipped
                    ? 'bg-violet-600 border-violet-300 text-white'
                    : 'bg-white hover:bg-violet-50 border-violet-200 text-slate-800'
                }`}
              >
                <div>
                  <div className="font-black text-sm sm:text-base">{item.name}</div>
                  <div
                    className={`text-xs font-bold mt-0.5 ${
                      equipped ? 'text-violet-100' : 'text-slate-500'
                    }`}
                  >
                    {item.desc}
                  </div>
                </div>
                <span
                  className={`text-xs font-black px-2.5 py-1 rounded-xl shrink-0 ${
                    equipped
                      ? 'bg-white/20 text-white'
                      : owned
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-orange-100 text-orange-800'
                  }`}
                >
                  {equipped ? '✓ 裝備中' : owned ? '穿上' : `🪙 ${item.price}`}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </ModalFrame>
  );
}
