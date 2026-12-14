import { useState } from 'react';
import { playSFX } from '../engine/audioEngine';
import { getBankInterestRate } from '../engine/economyEngine';
import type { GameState } from '../types/game';
import { ModalFrame, ModalHeader } from './ModalFrame';

interface BankModalProps {
  state: GameState;
  onDeposit: (amount: number) => boolean;
  onWithdraw: (amount: number) => boolean;
  onToast: (msg: string) => void;
  onClose: () => void;
}

export function BankModal({
  state,
  onDeposit,
  onWithdraw,
  onToast,
  onClose,
}: BankModalProps) {
  const [customAmt, setCustomAmt] = useState('');
  const ratePct = Math.round(getBankInterestRate(state.career) * 100);

  const handleDeposit = (amt: number) => {
    if (amt <= 0) return;
    if (onDeposit(amt)) {
      playSFX('coin', state.soundOn);
      onToast(`🏦 成功存入 🪙 ${amt} 至香港偵探銀行！`);
      setCustomAmt('');
    } else {
      playSFX('bonk', state.soundOn);
      onToast('🪙 身上現金不足，無法存入該金額！');
    }
  };

  const handleWithdraw = (amt: number) => {
    if (amt <= 0) return;
    if (onWithdraw(amt)) {
      playSFX('coin', state.soundOn);
      onToast(`💵 成功從銀行提取 🪙 ${amt}！`);
      setCustomAmt('');
    } else {
      playSFX('bonk', state.soundOn);
      onToast('🏦 銀行存款不足，無法提取該金額！');
    }
  };

  const parsedCustom = Math.max(0, Math.floor(Number(customAmt) || 0));

  return (
    <ModalFrame>
      <ModalHeader
        bgClass="bg-teal-700"
        title={`🏦 香港偵探銀行（每關自動派息 ${ratePct}%）`}
        onClose={onClose}
      />
      <div className="p-4 sm:p-5 overflow-y-auto nice-scroll bg-teal-50/40 space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-white border-2 border-orange-300 rounded-2xl p-3.5 text-center">
            <div className="text-xs font-bold text-orange-600">身上現金</div>
            <div data-testid="bank-cash" className="text-2xl font-black text-orange-800">
              🪙 {state.coins}
            </div>
          </div>
          <div className="bg-white border-2 border-teal-400 rounded-2xl p-3.5 text-center">
            <div className="text-xs font-bold text-teal-600">銀行安全存款</div>
            <div data-testid="bank-balance" className="text-2xl font-black text-teal-800">
              🏦 {state.bankBalance}
            </div>
          </div>
        </div>

        {/* Quick Deposit */}
        <div className="bg-white border-2 border-teal-200 rounded-2xl p-3.5 space-y-2.5">
          <div className="text-xs font-black text-teal-900">
            💰 快速存款（安全保護・每過一關自動派發 {ratePct}% 複利息）
          </div>
          <div className="grid grid-cols-4 gap-2">
            {[10, 20, 50].map((v) => (
              <button
                key={`dep-${v}`}
                type="button"
                onClick={() => handleDeposit(v)}
                className="btn-3d bg-teal-600 hover:bg-teal-500 text-white font-black py-2 rounded-xl text-xs sm:text-sm cursor-pointer"
              >
                存 {v}
              </button>
            ))}
            <button
              type="button"
              onClick={() => handleDeposit(state.coins)}
              className="btn-3d bg-emerald-600 hover:bg-emerald-500 text-white font-black py-2 rounded-xl text-xs sm:text-sm cursor-pointer"
            >
              全存
            </button>
          </div>
        </div>

        {/* Quick Withdraw */}
        <div className="bg-white border-2 border-orange-200 rounded-2xl p-3.5 space-y-2.5">
          <div className="text-xs font-black text-orange-900">💵 隨時提款</div>
          <div className="grid grid-cols-4 gap-2">
            {[10, 20, 50].map((v) => (
              <button
                key={`wd-${v}`}
                type="button"
                onClick={() => handleWithdraw(v)}
                className="btn-3d bg-orange-500 hover:bg-orange-400 text-white font-black py-2 rounded-xl text-xs sm:text-sm cursor-pointer"
              >
                提 {v}
              </button>
            ))}
            <button
              type="button"
              onClick={() => handleWithdraw(state.bankBalance)}
              className="btn-3d bg-amber-600 hover:bg-amber-500 text-white font-black py-2 rounded-xl text-xs sm:text-sm cursor-pointer"
            >
              全提
            </button>
          </div>
        </div>

        {/* Custom Amount */}
        <div className="bg-white border-2 border-slate-200 rounded-2xl p-3.5">
          <div className="text-xs font-black text-slate-700 mb-2">🔢 自訂金額存取</div>
          <div className="flex flex-wrap gap-2">
            <input
              type="number"
              min={1}
              value={customAmt}
              onChange={(e) => setCustomAmt(e.target.value)}
              placeholder="輸入金幣數量"
              className="flex-1 min-w-[120px] border-2 border-slate-300 rounded-xl px-3 py-2 font-black text-sm text-slate-800 focus:outline-none focus:border-teal-500"
            />
            <button
              type="button"
              onClick={() => handleDeposit(parsedCustom)}
              className="btn-3d bg-teal-600 text-white font-black px-4 py-2 rounded-xl text-xs sm:text-sm cursor-pointer"
            >
              存入
            </button>
            <button
              type="button"
              onClick={() => handleWithdraw(parsedCustom)}
              className="btn-3d bg-orange-500 text-white font-black px-4 py-2 rounded-xl text-xs sm:text-sm cursor-pointer"
            >
              提取
            </button>
          </div>
        </div>

        {/* Passbook Log */}
        <div className="bg-white border-2 border-teal-200 rounded-2xl p-3.5">
          <div className="text-xs font-black text-teal-900 mb-2">📒 存摺交易紀錄</div>
          {state.bankLog.length === 0 ? (
            <div className="text-xs font-bold text-slate-400 py-2">
              暫時未有存款或派息紀錄，快把金幣存入銀行生息吧！
            </div>
          ) : (
            <ul className="space-y-1.5 max-h-36 overflow-y-auto nice-scroll">
              {state.bankLog.map((entry, idx) => (
                <li
                  key={`${idx}-${entry}`}
                  className="text-xs font-bold text-slate-700 bg-teal-50/70 rounded-lg px-2.5 py-1.5 border border-teal-100"
                >
                  {entry}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </ModalFrame>
  );
}
