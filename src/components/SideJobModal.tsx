import React, { useMemo, useState } from 'react';
import { FIRE_JOB_POOL, ICECREAM_ORDERS } from '../data/sandboxData';
import { playSFX, speakCantonese } from '../engine/audioEngine';
import { shuffle } from '../engine/quizEngine';
import { useWrongAnswerLock } from '../hooks/useWrongAnswerLock';
import type { GameState, StationeryItemId } from '../types/game';

interface SideJobModalProps {
  mode: 'fire' | 'ambulance' | 'icecream';
  buildingName?: string;
  patientName?: string;
  symptom?: string;
  correctClinic?: '牙醫診所' | '眼科診所' | '內科診所';
  streak: number;
  state: GameState;
  onUseItem: (item: StationeryItemId) => boolean;
  onComplete: (continueStreak: boolean) => void;
  onCancel: () => void;
}

export const SideJobModal: React.FC<SideJobModalProps> = ({
  mode,
  buildingName,
  patientName,
  symptom,
  correctClinic,
  streak,
  state,
  onUseItem,
  onComplete,
  onCancel,
}) => {
  const fireChallenge = useMemo(
    () => FIRE_JOB_POOL[streak % FIRE_JOB_POOL.length],
    [streak]
  );
  const fireTiles = useMemo(() => shuffle(fireChallenge.tiles), [fireChallenge]);
  const [extinguished, setExtinguished] = useState<string[]>([]);

  const iceOrders = useMemo(() => shuffle(ICECREAM_ORDERS).slice(0, 2), []);
  const [iceIdx, setIceIdx] = useState(0);

  const [hintRevealed, setHintRevealed] = useState(false);
  const [feedback, setFeedback] = useState<string>('');
  const [cleared, setCleared] = useState(false);
  const { lockSec, isLocked: wrongLocked, triggerLock } = useWrongAnswerLock(10);

  const nextStreak = streak + 1;
  const rewardPreview = 28 + streak * 10;

  const handleUseSkip = () => {
    if (wrongLocked) return;
    if (onUseItem('skip_pass')) {
      playSFX('win', state.soundOn);
      setCleared(true);
      setFeedback('🎫 已使用「跳題通行證」，直接完成本輪副業挑戰！');
    }
  };

  const handleUseMagnifier = () => {
    if (wrongLocked) return;
    if (!hintRevealed && onUseItem('magnifier')) {
      playSFX('magic', state.soundOn);
      setHintRevealed(true);
      setFeedback('🔍 部首放大鏡啟動！正確目標已加上綠框提示！');
    }
  };

  const handleFireTile = (text: string, isTarget: boolean) => {
    if (cleared || wrongLocked || extinguished.includes(text)) return;
    if (isTarget) {
      playSFX('correct', state.soundOn);
      const next = [...extinguished, text];
      setExtinguished(next);
      const totalTargets = fireChallenge.tiles.filter((t) => t.isTarget).length;
      if (next.length >= totalTargets) {
        playSFX('win', state.soundOn);
        speakCantonese('成功撲滅全部文字火苗！', state.soundOn);
        setCleared(true);
        setFeedback('💦 噴水成功！火勢完全撲滅！');
      } else {
        setFeedback(`💦 撲滅了「${text}」！還差 ${totalTargets - next.length} 個火苗！`);
      }
    } else {
      triggerLock();
      playSFX('bonk', state.soundOn);
      setFeedback(`「${text}」不符合滅火條件喔，再仔細看看字形與意思！`);
    }
  };

  const handleClinicPick = (clinic: '牙醫診所' | '眼科診所' | '內科診所') => {
    if (cleared || wrongLocked) return;
    if (clinic === correctClinic) {
      playSFX('win', state.soundOn);
      speakCantonese(`成功送到${clinic}！`, state.soundOn);
      setCleared(true);
      setFeedback(`🏥 判斷正確！已平安把${patientName}送進「${clinic}」！`);
    } else {
      triggerLock();
      playSFX('bonk', state.soundOn);
      setFeedback(`「${clinic}」不對喔！請再讀一次症狀：「${symptom}」`);
    }
  };

  const handleIceCreamPick = (item: string) => {
    if (cleared || wrongLocked) return;
    const cur = iceOrders[iceIdx];
    if (item === cur.correctItem) {
      playSFX('correct', state.soundOn);
      if (iceIdx + 1 >= iceOrders.length) {
        playSFX('win', state.soundOn);
        speakCantonese('全部雪糕餐點已經送出！', state.soundOn);
        setCleared(true);
        setFeedback('🍦 太棒了！排隊客人的中文點單全部正確出貨！');
      } else {
        setIceIdx(iceIdx + 1);
        setHintRevealed(false);
        setFeedback(`✅ 「${item}」出貨成功！下一位客人來囉！`);
      }
    } else {
      triggerLock();
      playSFX('bonk', state.soundOn);
      setFeedback(`客人點的是別的口味喔，再仔細看一次點單文字！`);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/75 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-3xl border-4 border-rose-400 bg-white p-6 shadow-2xl">
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-black text-slate-900">
              {mode === 'fire' && `🚒 消防車滅火挑戰（${buildingName ?? '市區建築'}）`}
              {mode === 'ambulance' && '🚑 救護車急救分診（瑪嘉烈醫院）'}
              {mode === 'icecream' && '🍦 冰淇淋車歡樂出餐'}
            </h2>
            <p className="text-xs font-bold text-rose-600">
              🔥 連勝第 {nextStreak} 輪 · 完成可獲 🪙 {rewardPreview}（連勝越多獎金越高！）
            </p>
          </div>
          <button
            type="button"
            disabled={wrongLocked}
            onClick={() => {
              if (!wrongLocked) onCancel();
            }}
            className={`rounded-xl px-3 py-1.5 text-xs font-black ${
              wrongLocked
                ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200 cursor-pointer'
            }`}
          >
            結束副業
          </button>
        </div>

        {wrongLocked && (
          <div
            data-testid="wrong-lock-banner"
            className="mb-3 rounded-xl border-2 border-rose-400 bg-rose-50 px-3 py-2 text-xs font-black text-rose-700"
          >
            ⏳ 答錯了！請再仔細看看題目，<strong>{lockSec}</strong> 秒後可重新作答…（思考保護罩生效中 🛡️）
          </div>
        )}

        {/* Stationery helper items bar */}
        {!cleared && (
          <div className="mb-3 flex flex-wrap gap-2">
            <button
              type="button"
              disabled={wrongLocked || (state.inventory.magnifier ?? 0) <= 0 || hintRevealed}
              onClick={handleUseMagnifier}
              className="rounded-xl border border-sky-300 bg-sky-50 px-2.5 py-1 text-xs font-black text-sky-800 hover:bg-sky-100 disabled:opacity-40"
            >
              🔍 部首放大鏡 ({state.inventory.magnifier ?? 0})
            </button>
            <button
              type="button"
              disabled={wrongLocked || (state.inventory.skip_pass ?? 0) <= 0}
              onClick={handleUseSkip}
              className="rounded-xl border border-amber-300 bg-amber-50 px-2.5 py-1 text-xs font-black text-amber-800 hover:bg-amber-100 disabled:opacity-40"
            >
              🎫 跳題通行證 ({state.inventory.skip_pass ?? 0})
            </button>
          </div>
        )}

        {feedback && !wrongLocked && (
          <div className="mb-3 rounded-xl bg-amber-50 px-3 py-2 text-xs font-black text-amber-900">
            {feedback}
          </div>
        )}

        {/* FIRE TRUCK MODE */}
        {mode === 'fire' && (
          <div>
            <div className="mb-3 rounded-2xl bg-red-50 p-3.5 text-sm font-black text-red-900">
              {fireChallenge.ruleTitle}
            </div>
            <div className="grid grid-cols-3 gap-2.5">
              {fireTiles.map((tile) => {
                const done = extinguished.includes(tile.text);
                return (
                  <button
                    key={tile.text}
                    type="button"
                    disabled={done || cleared || wrongLocked}
                    onClick={() => handleFireTile(tile.text, tile.isTarget)}
                    className={`rounded-2xl border-2 py-4 text-base font-black transition ${
                      done
                        ? 'border-sky-300 bg-sky-100 text-sky-700 line-through'
                        : wrongLocked
                          ? 'border-slate-300 bg-slate-200 text-slate-400 opacity-70 cursor-not-allowed'
                          : hintRevealed && tile.isTarget
                            ? 'border-emerald-500 bg-emerald-50 text-emerald-900 ring-2 ring-emerald-400'
                            : 'border-orange-300 bg-orange-50 text-slate-900 hover:bg-orange-100 cursor-pointer'
                    }`}
                  >
                    {tile.text}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* AMBULANCE MODE */}
        {mode === 'ambulance' && (
          <div>
            <div className="mb-4 rounded-2xl border-2 border-rose-200 bg-rose-50 p-4">
              <div className="text-xs font-black text-rose-700">市民「{patientName}」說：</div>
              <div className="mt-1 text-base font-black text-slate-900">「{symptom}」</div>
              <div className="mt-2 text-xs font-bold text-slate-600">
                請選出最適合這位市民掛號的診所科室：
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2.5">
              {(['牙醫診所', '眼科診所', '內科診所'] as const).map((clinic) => (
                <button
                  key={clinic}
                  type="button"
                  disabled={cleared || wrongLocked}
                  onClick={() => handleClinicPick(clinic)}
                  className={`rounded-2xl border-2 py-4 text-sm font-black transition ${
                    wrongLocked
                      ? 'border-slate-300 bg-slate-200 text-slate-400 opacity-70 cursor-not-allowed'
                      : hintRevealed && clinic === correctClinic
                        ? 'border-emerald-500 bg-emerald-50 text-emerald-900 ring-2 ring-emerald-400'
                        : 'border-rose-200 bg-white text-slate-900 hover:border-rose-500 hover:bg-rose-50 cursor-pointer'
                  }`}
                >
                  {clinic}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* ICE CREAM TRUCK MODE */}
        {mode === 'icecream' && (
          <div>
            <div className="mb-3 rounded-2xl border-2 border-pink-200 bg-pink-50 p-4">
              <div className="text-xs font-black text-pink-700">
                排隊客人 ({iceIdx + 1}/{iceOrders.length})「{iceOrders[iceIdx].customerName}」：
              </div>
              <div className="mt-1 text-base font-black text-slate-900">
                「{iceOrders[iceIdx].orderText}」
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              {iceOrders[iceIdx].options.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  disabled={cleared || wrongLocked}
                  onClick={() => handleIceCreamPick(opt)}
                  className={`rounded-2xl border-2 py-3.5 text-sm font-black transition ${
                    wrongLocked
                      ? 'border-slate-300 bg-slate-200 text-slate-400 opacity-70 cursor-not-allowed'
                      : hintRevealed && opt === iceOrders[iceIdx].correctItem
                        ? 'border-emerald-500 bg-emerald-50 text-emerald-900 ring-2 ring-emerald-400'
                        : 'border-pink-200 bg-white text-slate-900 hover:border-pink-500 hover:bg-pink-50 cursor-pointer'
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>
        )}

        {cleared && (
          <div className="mt-4 flex gap-2.5">
            <button
              type="button"
              onClick={() => onComplete(true)}
              className="flex-1 rounded-2xl bg-emerald-600 py-3 text-sm font-black text-white shadow-lg hover:bg-emerald-700"
            >
              🔥 領獎並挑戰第 {nextStreak + 1} 連勝！
            </button>
            <button
              type="button"
              onClick={() => onComplete(false)}
              className="rounded-2xl bg-slate-200 px-4 py-3 text-sm font-black text-slate-800 hover:bg-slate-300"
            >
              領獎收工
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
