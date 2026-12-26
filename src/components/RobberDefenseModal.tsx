import { useEffect, useState } from 'react';
import { playSFX, speakCantonese, stopSpeech } from '../engine/audioEngine';
import type { QuizQuestion } from '../types/game';
import { ModalFrame, ModalHeader } from './ModalFrame';

interface RobberDefenseModalProps {
  robberName: string;
  whileDriving: boolean;
  currentCoins: number;
  question: QuizQuestion;
  soundOn: boolean;
  onResolve: (saved: boolean) => { lost: number; pouchProtected: boolean };
  onClose: () => void;
}

export function RobberDefenseModal({
  robberName,
  whileDriving,
  currentCoins,
  question,
  soundOn,
  onResolve,
  onClose,
}: RobberDefenseModalProps) {
  const [outcome, setOutcome] = useState<'pending' | 'saved' | 'robbed'>('pending');
  const [pickedIdx, setPickedIdx] = useState<number | null>(null);
  const [lossInfo, setLossInfo] = useState<{ lost: number; pouchProtected: boolean } | null>(null);

  const correctOpt = question.options.find((o) => o.correct);

  useEffect(() => {
    const intro = whileDriving
      ? `小心！開車途中遇上${robberName}伸手想偷錢！快啲答啱呢條中文題嚇退佢！`
      : `小心！遇上${robberName}想偷你嘅隨身現金！快啲答啱呢條中文題保住銀包！`;
    const cancel = speakCantonese(`${intro}${question.speak}`, soundOn);
    return () => {
      cancel();
      stopSpeech();
    };
  }, [robberName, whileDriving, question.speak, soundOn]);

  const handlePick = (idx: number) => {
    if (outcome !== 'pending') return;
    const opt = question.options[idx];
    if (!opt) return;
    setPickedIdx(idx);

    if (opt.correct) {
      setOutcome('saved');
      playSFX('win', soundOn);
      onResolve(true);
      speakCantonese(
        `太犀利啦！答啱「${opt.label}」，成功嚇退${robberName}，隨身現金一蚊都無少！`,
        soundOn
      );
    } else {
      setOutcome('robbed');
      playSFX('alarm', soundOn);
      const res = onResolve(false);
      setLossInfo(res);
      speakCantonese(
        `哎呀答錯咗，正確答案係「${correctOpt?.label ?? ''}」。俾${robberName}偷走咗${res.lost}個金幣！快去香港銀行或者ATM存錢！`,
        soundOn
      );
    }
  };

  const gridCols = question.options.every((o) => o.label.length <= 2)
    ? 'grid-cols-3'
    : 'grid-cols-1';

  return (
    <ModalFrame maxWidthClass="max-w-xl">
      <ModalHeader
        bgClass="bg-gradient-to-r from-amber-700 via-orange-600 to-rose-600"
        title={`🥷 緊急防盜挑戰！遇上「${robberName}」`}
        onClose={onClose}
        disableClose={outcome === 'pending'}
      />

      <div className="p-4 sm:p-5 overflow-y-auto nice-scroll bg-amber-50/70 space-y-4">
        {/* Stakes banner */}
        <div className="bg-white border-2 border-amber-400 rounded-2xl p-3.5 space-y-2 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs sm:text-sm font-black text-amber-900">
              {whileDriving
                ? '🚗 糟糕！開車／騎車途中被條紋衣小偷靠近了！'
                : '💰 糟糕！條紋衣小偷正伸手瞄準你的隨身現金！'}
            </span>
            <span className="rounded-xl bg-amber-100 border border-amber-300 px-2.5 py-1 text-xs font-black text-amber-950">
              隨身現金：🪙 {currentCoins}
            </span>
          </div>
          <div className="rounded-xl bg-emerald-50 border border-emerald-300 px-3 py-2 text-xs font-black text-emerald-900">
            🛡️ 答對下方 <strong>1 題繁體中文問題</strong>，即可立即嚇跑小偷、<strong>免被偷錢（損失 0 元）</strong>！
          </div>
        </div>

        {/* Question card */}
        <div className="bg-white border-4 border-sky-400 rounded-3xl p-4 sm:p-5 text-center space-y-3 shadow">
          <div className="flex items-center justify-between gap-2">
            <span className="rounded-full bg-sky-100 text-sky-900 px-3 py-0.5 text-xs font-black">
              📖 中文防盜題（思考保護罩生效中 🛡️）
            </span>
            <button
              type="button"
              onClick={() => speakCantonese(question.speak, soundOn)}
              className="btn-3d rounded-xl bg-sky-600 hover:bg-sky-500 text-white px-3 py-1 text-xs font-black cursor-pointer"
            >
              🔊 重聽題目
            </button>
          </div>

          <div
            id="robber-defense-prompt"
            className="text-base sm:text-xl font-black text-slate-900 leading-snug"
          >
            {question.prompt}
          </div>
        </div>

        {/* Options */}
        <div className={`grid ${gridCols} gap-2.5`}>
          {question.options.map((opt, idx) => {
            const isPicked = pickedIdx === idx;
            let btnStyle =
              'btn-3d bg-white hover:bg-sky-50 border-sky-300 text-slate-900 cursor-pointer';
            if (outcome !== 'pending') {
              if (opt.correct) {
                btnStyle = 'bg-emerald-500 border-emerald-300 text-white shadow';
              } else if (isPicked) {
                btnStyle = 'bg-rose-500 border-rose-300 text-white';
              } else {
                btnStyle = 'bg-slate-100 border-slate-200 text-slate-400 opacity-70';
              }
            }
            return (
              <button
                key={`${opt.label}-${idx}`}
                id={`robber-defense-opt-${idx}`}
                data-correct={opt.correct ? 'true' : 'false'}
                type="button"
                disabled={outcome !== 'pending'}
                onClick={() => handlePick(idx)}
                className={`rounded-2xl border-4 px-4 font-black transition ${
                  opt.label.length <= 2 ? 'text-4xl py-5' : 'text-base sm:text-lg py-3.5'
                } ${btnStyle}`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        {/* Outcome boxes */}
        {outcome === 'saved' && (
          <div
            id="robber-defense-saved"
            className="rounded-2xl bg-emerald-100 border-2 border-emerald-500 p-4 text-center space-y-2.5"
          >
            <div className="text-base sm:text-lg font-black text-emerald-950">
              🛡️ 防盜成功！成功嚇跑「{robberName}」！
            </div>
            <p className="text-xs sm:text-sm font-bold text-emerald-900">
              你的隨身現金 <strong>🪙 {currentCoins}</strong> 一分不少！（記得找機會存進香港銀行或 ATM 喔！）
            </p>
            <button
              type="button"
              onClick={onClose}
              className="btn-3d bg-emerald-600 hover:bg-emerald-500 text-white font-black px-6 py-2.5 rounded-2xl text-sm cursor-pointer"
            >
              ✅ 太棒了！繼續探索
            </button>
          </div>
        )}

        {outcome === 'robbed' && lossInfo && (
          <div
            id="robber-defense-robbed"
            className="rounded-2xl bg-rose-100 border-2 border-rose-500 p-4 text-center space-y-2.5"
          >
            <div className="text-base sm:text-lg font-black text-rose-950">
              😢 答錯了！被「{robberName}」偷走 🪙 {lossInfo.lost}！
            </div>
            <p className="text-xs sm:text-sm font-bold text-rose-900">
              正確答案是「<strong>{correctOpt?.label ?? ''}</strong>」。
              {lossInfo.pouchProtected ? '（🛡️ 防盜腰包幫你保住一半現金！）' : ''}
              快去香港銀行或 ATM 把現金存起來！
            </p>
            <button
              type="button"
              onClick={onClose}
              className="btn-3d bg-rose-600 hover:bg-rose-500 text-white font-black px-6 py-2.5 rounded-2xl text-sm cursor-pointer"
            >
              知道了，返回城市
            </button>
          </div>
        )}
      </div>
    </ModalFrame>
  );
}
