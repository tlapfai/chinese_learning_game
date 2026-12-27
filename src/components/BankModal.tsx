import { useState } from 'react';
import { playSFX } from '../engine/audioEngine';
import { getBankInterestRate } from '../engine/economyEngine';
import type { GameState } from '../types/game';
import { ModalFrame, ModalHeader } from './ModalFrame';

interface BankModalProps {
  sourceName: string;
  state: GameState;
  partnerConnected: boolean;
  partnerName: string;
  onDeposit: (amount: number) => boolean;
  onWithdraw: (amount: number) => boolean;
  onTransferToPartner: (amount: number, fromBank: boolean) => boolean;
  onToast: (msg: string) => void;
  onClose: () => void;
}

export function BankModal({
  sourceName,
  state,
  partnerConnected,
  partnerName,
  onDeposit,
  onWithdraw,
  onTransferToPartner,
  onToast,
  onClose,
}: BankModalProps) {
  const [customAmt, setCustomAmt] = useState('');
  const [transferAmt, setTransferAmt] = useState('100');
  const ratePct = Math.round(getBankInterestRate(state.career) * 100);

  const handleDeposit = (amt: number) => {
    if (amt <= 0) return;
    if (onDeposit(amt)) {
      playSFX('coin', state.soundOn);
      onToast(`🏦 已於「${sourceName}」存入 🪙 ${amt}！`);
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
      onToast(`💵 已於「${sourceName}」提取 🪙 ${amt}！`);
      setCustomAmt('');
    } else {
      playSFX('bonk', state.soundOn);
      onToast('🏦 銀行存款不足，無法提取該金額！');
    }
  };

  const handleTransfer = (amt: number, fromBank: boolean) => {
    if (amt <= 0) return;
    if (onTransferToPartner(amt, fromBank)) {
      playSFX('win', state.soundOn);
      onToast(`💸 已透過「${sourceName}」成功轉帳 🪙 ${amt} 給「${partnerName}」！`);
    } else {
      playSFX('bonk', state.soundOn);
      onToast(fromBank ? '🏦 銀行存款不足以轉帳！' : '🪙 身上現金不足以轉帳！');
    }
  };

  const parsedCustom = Math.max(0, Math.floor(Number(customAmt) || 0));
  const parsedTransfer = Math.max(0, Math.floor(Number(transferAmt) || 0));
  const estDailyInterest = (state.bankBalance * 0.07) / 365;

  return (
    <ModalFrame>
      <ModalHeader
        bgClass="bg-teal-700"
        title={`🏦 ${sourceName}（年利率 ${ratePct}% · 每日轉白天派息）`}
        onClose={onClose}
      />
      <div className="p-4 sm:p-5 overflow-y-auto nice-scroll bg-teal-50/40 space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-white border-2 border-orange-300 rounded-2xl p-3.5 text-center">
            <div className="text-xs font-bold text-orange-600">身上現金（注意街上小偷）</div>
            <div data-testid="bank-cash" className="text-2xl font-black text-orange-800">
              🪙 {state.coins}
            </div>
          </div>
          <div className="bg-white border-2 border-teal-400 rounded-2xl p-3.5 text-center">
            <div className="text-xs font-bold text-teal-600">香港銀行存款（年利率 {ratePct}%）</div>
            <div data-testid="bank-balance" className="text-2xl font-black text-teal-800">
              🏦 {state.bankBalance}
            </div>
            <div className="text-[10px] font-bold text-teal-700 mt-0.5">
              每日轉白天派息：{estDailyInterest.toFixed(2)} 🪙（存款×7%÷365）
            </div>
          </div>
        </div>

        <div className="bg-rose-50 border-2 border-rose-300 rounded-2xl p-3 text-xs font-bold text-rose-900 leading-relaxed">
          ⚠️ <strong>銀行風險與搶救提示</strong>：每日轉到白天會按「存款 × 7% × 1/365」派發利息（不足 1 元會自動累積，滿 1 元入帳）；銀行偶爾有極低機率遭遇 <strong>網絡攻擊（Cyber Attack）</strong> 或 <strong>倒閉危機</strong>，屆時只要<strong>答對 1 題繁體中文搶救題即可免受任何存款損失</strong>！
        </div>

        <div className="bg-white border-2 border-teal-200 rounded-2xl p-3.5 space-y-2.5">
          <div className="text-xs font-black text-teal-900">
            💰 辦理存款（防街頭小偷，每日轉白天按年利率 {ratePct}% ÷ 365 派息）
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

        <div className="bg-white border-2 border-orange-200 rounded-2xl p-3.5 space-y-2.5">
          <div className="text-xs font-black text-orange-900">💵 辦理提款（買深水埗劏房／青怡花園／柏景灣或制服時提款）</div>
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

        {/* STAGE 3: 2-Player ATM / Bank Partner Transfer */}
        {partnerConnected && (
          <div className="bg-gradient-to-r from-indigo-50 to-sky-50 border-2 border-indigo-400 rounded-2xl p-3.5 space-y-2.5">
            <div className="text-xs sm:text-sm font-black text-indigo-950">
              🤝 轉帳給夥伴「{partnerName}」（合資買房或即時支援金幣！）
            </div>
            <div className="flex flex-wrap gap-2">
              <input
                type="number"
                min={1}
                value={transferAmt}
                onChange={(e) => setTransferAmt(e.target.value)}
                placeholder="輸入轉帳金額"
                className="flex-1 min-w-[110px] border-2 border-indigo-300 rounded-xl px-3 py-1.5 font-black text-sm text-slate-800 bg-white"
              />
              <button
                type="button"
                onClick={() => handleTransfer(parsedTransfer, false)}
                className="btn-3d bg-indigo-600 hover:bg-indigo-500 text-white font-black px-3 py-1.5 rounded-xl text-xs cursor-pointer"
              >
                💸 現金轉帳
              </button>
              <button
                type="button"
                onClick={() => handleTransfer(parsedTransfer, true)}
                className="btn-3d bg-sky-600 hover:bg-sky-500 text-white font-black px-3 py-1.5 rounded-xl text-xs cursor-pointer"
              >
                🏦 存款轉帳
              </button>
            </div>
            <div className="flex gap-1.5">
              {[50, 100, 200, 500].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setTransferAmt(String(preset))}
                  className="rounded-lg bg-white border border-indigo-200 px-2.5 py-0.5 text-[11px] font-black text-indigo-800 hover:bg-indigo-100 cursor-pointer"
                >
                  🪙 {preset}
                </button>
              ))}
            </div>
          </div>
        )}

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

        <div className="bg-white border-2 border-teal-200 rounded-2xl p-3.5">
          <div className="text-xs font-black text-teal-900 mb-2">📒 存摺交易紀錄</div>
          {state.bankLog.length === 0 ? (
            <div className="text-xs font-bold text-slate-400 py-2">
              暫時未有存款或派息紀錄，快把金幣存入香港銀行防小偷兼生息吧！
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
