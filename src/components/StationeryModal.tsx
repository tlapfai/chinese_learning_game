import React, { useState } from 'react';
import { STATIONERY_ITEMS } from '../data/sandboxData';
import { getFactionDiscountMultiplier } from '../engine/economyEngine';
import type { GameState, StationeryItemId } from '../types/game';

interface StationeryModalProps {
  state: GameState;
  onBuy: (itemId: StationeryItemId, price: number) => boolean;
  onClose: () => void;
}

export const StationeryModal: React.FC<StationeryModalProps> = ({ state, onBuy, onClose }) => {
  const [msg, setMsg] = useState<string>('');
  const mult = getFactionDiscountMultiplier(state.factionRep, 'book_club');
  const discountPct = Math.round((1 - mult) * 100);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/75 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-3xl border-4 border-sky-500 bg-white p-6 shadow-2xl">
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-black text-sky-900">✏️ 文具百貨店</h2>
            <p className="text-xs font-bold text-slate-500">
              實用一次性繁體中文學習輔助道具！
              {discountPct > 0 && `（📚 圖書學會聲望享 ${discountPct}% 折扣！）`}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="rounded-xl bg-amber-100 px-3 py-1 text-sm font-black text-amber-900">
              🪙 {state.coins}
            </span>
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl bg-slate-100 px-3 py-1.5 text-sm font-black text-slate-600 hover:bg-slate-200"
            >
              ✕ 離開
            </button>
          </div>
        </div>

        {msg && (
          <div className="mb-3 rounded-xl bg-emerald-50 px-3 py-2 text-xs font-black text-emerald-800">
            {msg}
          </div>
        )}

        <div className="space-y-3">
          {STATIONERY_ITEMS.map((item) => {
            const finalPrice = Math.max(5, Math.round(item.price * mult));
            const ownedCount = state.inventory[item.id] ?? 0;
            const isPermanentGear = item.id === 'anti_theft_pouch';
            const isSkipPass = item.id === 'skip_pass';
            const skipBoughtToday = state.skipPassBoughtToday ?? 0;
            const skipLimitReached = isSkipPass && skipBoughtToday >= 3;
            const alreadyOwnedGear = isPermanentGear && ownedCount > 0;
            const canBuy = !alreadyOwnedGear && !skipLimitReached && state.coins >= finalPrice;
            return (
              <div
                key={item.id}
                className="flex items-center justify-between gap-3 rounded-2xl border-2 border-slate-200 bg-slate-50 p-3.5"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-2xl">{item.icon}</span>
                    <span className="text-sm font-black text-slate-900">{item.name}</span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-black ${
                        alreadyOwnedGear
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-sky-100 text-sky-800'
                      }`}
                    >
                      {alreadyOwnedGear ? '🛡️ 永久生效中' : `持有 ${ownedCount} 個`}
                    </span>
                    {isSkipPass && (
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-black ${
                          skipLimitReached
                            ? 'bg-rose-100 text-rose-700'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        今日限購 {skipBoughtToday}/3 張（轉白天重置）
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-xs font-bold text-slate-600">{item.desc}</p>
                </div>
                <button
                  type="button"
                  disabled={!canBuy}
                  onClick={() => {
                    if (onBuy(item.id, finalPrice)) {
                      setMsg(
                        isPermanentGear
                          ? `🛡️ 已裝備「${item.name}」！今後被劫匪偷走的金額永久減半！`
                          : isSkipPass
                            ? `✅ 已添購「${item.name}」× 1！（今日已買 ${skipBoughtToday + 1}/3 張）`
                            : `✅ 已添購「${item.name}」× 1！`
                      );
                    } else if (skipLimitReached) {
                      setMsg('⚠️ 跳題卷每日最多只可買 3 張，待明日轉到白天就會重置額度喔！');
                    }
                  }}
                  className="shrink-0 rounded-xl bg-sky-600 px-3.5 py-2 text-xs font-black text-white shadow hover:bg-sky-700 disabled:bg-slate-300 disabled:text-slate-500"
                >
                  {alreadyOwnedGear
                    ? '✅ 已裝備'
                    : skipLimitReached
                      ? '🚫 今日已達 3 張上限'
                      : `換領 🪙 ${finalPrice}`}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
