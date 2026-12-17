import React from 'react';
import { getBuildingById } from '../data/cityMap';
import { getFactionDiscountMultiplier } from '../engine/economyEngine';
import type { GameState } from '../types/game';

interface AirportModalProps {
  fromBuildingId: string;
  state: GameState;
  onFly: (destBuildingId: string, ticketPrice: number) => void;
  onClose: () => void;
}

export const AirportModal: React.FC<AirportModalProps> = ({
  fromBuildingId,
  state,
  onFly,
  onClose,
}) => {
  const fromBld = getBuildingById(fromBuildingId);
  const destId = fromBuildingId === 'airport_main' ? 'airport_island' : 'airport_main';
  const destBld = getBuildingById(destId);

  const basePrice = 100;
  const pilotMult = state.career === 'pilot' ? 0.5 : 1;
  const factionMult = getFactionDiscountMultiplier(state.factionRep, 'ocean_guard');
  const ticketPrice = Math.max(40, Math.round(basePrice * pilotMult * factionMult));
  const canAfford = state.coins >= ticketPrice;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/75 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-3xl border-4 border-sky-400 bg-white p-6 shadow-2xl">
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-black text-sky-900">✈️ {fromBld?.name ?? '城市機場'}</h2>
            <p className="text-xs font-bold text-slate-500">主城區 ⇄ 青衣島 直達航班</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-slate-100 px-3 py-1.5 text-sm font-black text-slate-600 hover:bg-slate-200"
          >
            ✕ 離開
          </button>
        </div>

        <div className="mb-4 rounded-2xl border-2 border-sky-200 bg-sky-50 p-4">
          <div className="flex items-center justify-between text-sm font-black text-sky-950">
            <span>出發：{fromBld?.name}</span>
            <span>✈️ ➔</span>
            <span>抵達：{destBld?.name}</span>
          </div>
          <p className="mt-2 text-xs font-bold text-sky-800">
            搭乘專屬小飛機橫越青衣海峽，只需幾秒鐘即可安全降落對岸機場！
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs font-black">
            <span className="rounded-lg bg-white px-2.5 py-1 text-slate-700 shadow-sm">
              原價：🪙 100
            </span>
            {state.career === 'pilot' && (
              <span className="rounded-lg bg-indigo-100 px-2.5 py-1 text-indigo-800">
                ✈️ 機師半價優惠
              </span>
            )}
            {factionMult < 1 && (
              <span className="rounded-lg bg-cyan-100 px-2.5 py-1 text-cyan-800">
                🌊 海洋保護隊折扣
              </span>
            )}
          </div>
        </div>

        <div className="mb-4 flex items-center justify-between rounded-xl bg-amber-50 px-4 py-2.5 text-sm font-black text-amber-900">
          <span>隨身現金：🪙 {state.coins}</span>
          <span>本次票價：🪙 {ticketPrice}</span>
        </div>

        <button
          type="button"
          disabled={!canAfford}
          onClick={() => onFly(destId, ticketPrice)}
          className={`w-full rounded-2xl py-3.5 text-base font-black text-white shadow-lg transition ${
            canAfford
              ? 'bg-sky-600 hover:bg-sky-700 active:scale-[0.99]'
              : 'cursor-not-allowed bg-slate-300 text-slate-500'
          }`}
        >
          {canAfford ? `🛫 立即購票起飛前往「${destBld?.name}」（🪙 ${ticketPrice}）` : '隨身現金不足（請先賺金幣或到 ATM 提款）'}
        </button>
      </div>
    </div>
  );
};
