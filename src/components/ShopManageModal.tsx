import React, { useState } from 'react';
import { getBuildingById } from '../data/cityMap';
import { SHOP_RENOVATION_QUIZZES } from '../data/sandboxData';
import { playSFX, speakCantonese } from '../engine/audioEngine';
import { useWrongAnswerLock } from '../hooks/useWrongAnswerLock';
import type { GameState } from '../types/game';

interface ShopManageModalProps {
  buildingId: string;
  state: GameState;
  onBuyShop: (buildingId: string, price: number) => 'owned' | 'bought' | 'insufficient';
  onUpgradeShop: (buildingId: string) => void;
  onCollectRent: (buildingId: string) => number;
  onEnterNormalShop: (buildingId: string) => void;
  onClose: () => void;
}

export const ShopManageModal: React.FC<ShopManageModalProps> = ({
  buildingId,
  state,
  onBuyShop,
  onUpgradeShop,
  onCollectRent,
  onEnterNormalShop,
  onClose,
}) => {
  const bld = getBuildingById(buildingId);
  const ownedShop = state.ownedShops[buildingId];
  const price = bld?.acquirablePrice ?? 350;
  const quizList = SHOP_RENOVATION_QUIZZES[buildingId] ?? SHOP_RENOVATION_QUIZZES.bookstore;

  const [renovationIdx, setRenovationIdx] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<string>('');
  const { lockSec, isLocked: wrongLocked, triggerLock } = useWrongAnswerLock(10);

  if (!bld) return null;

  const handleAnswer = (correct: boolean, answerSpeak: string) => {
    if (wrongLocked) return;
    if (correct) {
      playSFX('correct', state.soundOn);
      speakCantonese(answerSpeak, state.soundOn);
      const nextIdx = (renovationIdx ?? 0) + 1;
      if (nextIdx >= quizList.length) {
        onUpgradeShop(buildingId);
        setRenovationIdx(null);
        setFeedback('🎉 裝潢升級測驗全對！店鋪已升級至 Lv.2，每次營業分紅大幅提升，並獲贈開張紅利 +35 🪙！');
      } else {
        setRenovationIdx(nextIdx);
        setFeedback('答對了！繼續下一題招牌驗收！');
      }
    } else {
      triggerLock();
      playSFX('bonk', state.soundOn);
      setFeedback('哎呀不對喔！再仔細看一次繁體中文題目！');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/75 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-3xl border-4 border-amber-400 bg-white p-6 shadow-2xl">
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-black text-slate-900">
              {bld.icon} {bld.name}
            </h2>
            <p className="text-xs font-bold text-slate-500">
              {ownedShop
                ? `⭐ 你的專屬店鋪（Lv.${ownedShop.level} · 定期產生營業分紅）`
                : '開放投資收購！買下後每隔一段時間可親自回來收租！'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="rounded-xl bg-amber-100 px-3 py-1 text-sm font-black text-amber-900">
              🪙 {state.coins}
            </span>
            <button
              type="button"
              disabled={wrongLocked}
              onClick={() => {
                if (!wrongLocked) onClose();
              }}
              className={`rounded-xl px-3 py-1.5 text-sm font-black ${
                wrongLocked
                  ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200 cursor-pointer'
              }`}
            >
              ✕ 離開
            </button>
          </div>
        </div>

        {wrongLocked && (
          <div
            data-testid="wrong-lock-banner"
            className="mb-3 rounded-xl border-2 border-rose-400 bg-rose-50 px-3 py-2 text-xs font-black text-rose-700"
          >
            ⏳ 答錯了！請再仔細看看題目，<strong>{lockSec}</strong> 秒後可重新作答…（思考保護罩生效中 🛡️）
          </div>
        )}

        {feedback && !wrongLocked && (
          <div className="mb-3 rounded-xl bg-emerald-50 px-3 py-2 text-xs font-black text-emerald-800">
            {feedback}
          </div>
        )}

        {/* Active 3-Question Renovation Quiz */}
        {renovationIdx !== null ? (
          <div className="rounded-2xl border-2 border-indigo-300 bg-indigo-50 p-4">
            <div className="mb-1 text-xs font-black text-indigo-700">
              🔨 裝潢升級測驗（第 {renovationIdx + 1} / {quizList.length} 題）
            </div>
            <p className="mb-3 text-base font-black text-slate-900">
              {quizList[renovationIdx].prompt}
            </p>
            <div className="space-y-2">
              {quizList[renovationIdx].options.map((opt) => (
                <button
                  key={opt.label}
                  type="button"
                  disabled={wrongLocked}
                  onClick={() => handleAnswer(opt.correct, quizList[renovationIdx].answerSpeak)}
                  className={`w-full rounded-xl border-2 px-4 py-2.5 text-left text-sm font-black ${
                    wrongLocked
                      ? 'border-slate-300 bg-slate-200 text-slate-400 opacity-70 cursor-not-allowed'
                      : 'border-indigo-200 bg-white text-slate-900 hover:border-indigo-500 hover:bg-indigo-100 cursor-pointer'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {/* Ownership / Rent / Upgrade Box */}
            {!ownedShop ? (
              <div className="rounded-2xl border-2 border-amber-200 bg-amber-50 p-4">
                <div className="text-sm font-black text-amber-950">
                  💼 收購「{bld.name}」成為老闆！
                </div>
                <p className="mt-1 text-xs font-bold text-amber-800">
                  收購後定期累積營業分紅（Lv.1 每次 +14 🪙；完成裝潢升級測驗達 Lv.2 每次 +32 🪙），親自走回店門口就能收租！（收租後記得去香港銀行或 ATM 存起來防條紋衣小偷喔！）
                </p>
                <button
                  type="button"
                  disabled={state.coins < price}
                  onClick={() => {
                    const res = onBuyShop(buildingId, price);
                    if (res === 'bought') {
                      playSFX('win', state.soundOn);
                      setFeedback(`🎊 恭喜成為「${bld.name}」新老闆！現在可以挑戰裝潢升級測驗！`);
                    }
                  }}
                  className="mt-3 w-full rounded-xl bg-amber-600 py-2.5 text-sm font-black text-white shadow hover:bg-amber-700 disabled:bg-slate-300 disabled:text-slate-500"
                >
                  {state.coins >= price ? `投資收購店鋪（🪙 ${price}）` : `金幣不足（需要 🪙 ${price}）`}
                </button>
              </div>
            ) : (
              <div className="rounded-2xl border-2 border-emerald-200 bg-emerald-50 p-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-black text-emerald-950">
                    💰 待領營業分紅：🪙 {ownedShop.pendingRent}
                  </span>
                  <span className="rounded-full bg-emerald-600 px-2.5 py-0.5 text-xs font-black text-white">
                    Lv.{ownedShop.level}
                  </span>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={ownedShop.pendingRent <= 0}
                    onClick={() => {
                      const amt = onCollectRent(buildingId);
                      if (amt > 0) {
                        playSFX('coin', state.soundOn);
                        setFeedback(`💵 成功收租 +${amt} 金幣！別忘了去香港銀行或 ATM 存起來喔！`);
                      }
                    }}
                    className="flex-1 rounded-xl bg-emerald-600 py-2.5 text-xs font-black text-white shadow hover:bg-emerald-700 disabled:bg-slate-300 disabled:text-slate-500"
                  >
                    {ownedShop.pendingRent > 0 ? `收取分紅（+${ownedShop.pendingRent} 🪙）` : '暫無待領分紅'}
                  </button>
                  {ownedShop.level < 2 && (
                    <button
                      type="button"
                      onClick={() => {
                        setRenovationIdx(0);
                        setFeedback('');
                      }}
                      className="flex-1 rounded-xl bg-indigo-600 py-2.5 text-xs font-black text-white shadow hover:bg-indigo-700"
                    >
                      🔨 裝潢升級測驗 (Lv.2)
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Enter normal shop menu or quiz */}
            <button
              type="button"
              onClick={() => onEnterNormalShop(buildingId)}
              className="w-full rounded-2xl border-2 border-slate-200 bg-slate-50 py-3 text-sm font-black text-slate-800 hover:bg-slate-100"
            >
              {bld.menu ? `🍽️ 查看「${bld.name}」菜單補充體力` : `📖 進行「${bld.name}」繁體中文學習挑戰`}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
