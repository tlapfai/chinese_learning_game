import { useEffect, useState } from 'react';
import { playSFX, speakCantonese, stopSpeech } from '../engine/audioEngine';
import type { QuizQuestion } from '../types/game';
import { ModalFrame, ModalHeader } from './ModalFrame';

interface BankCrisisModalProps {
  crisisKind: 'cyber_attack' | 'collapse';
  pendingLost: number;
  wipedAll: boolean;
  bankBalance: number;
  question: QuizQuestion;
  soundOn: boolean;
  onResolve: (saved: boolean) => void;
  onClose: () => void;
}

export function BankCrisisModal({
  crisisKind,
  pendingLost,
  wipedAll,
  bankBalance,
  question,
  soundOn,
  onResolve,
  onClose,
}: BankCrisisModalProps) {
  const [outcome, setOutcome] = useState<'pending' | 'saved' | 'failed'>('pending');
  const [pickedIdx, setPickedIdx] = useState<number | null>(null);

  const isCyber = crisisKind === 'cyber_attack';
  const correctOpt = question.options.find((o) => o.correct);

  useEffect(() => {
    const intro = isCyber
      ? '緊急警報！香港銀行遭遇黑客網絡攻擊，答啱呢條中文題就可以免受任何損失！'
      : '緊急警報！香港銀行面臨倒閉風暴，答啱呢條中文題就可以緊急撤資保住全部存款！';
    const cancel = speakCantonese(`${intro}${question.speak}`, soundOn);
    return () => {
      cancel();
      stopSpeech();
    };
  }, [isCyber, question.speak, soundOn]);

  const handleAnswer = (idx: number) => {
    if (outcome !== 'pending') return;
    const opt = question.options[idx];
    if (!opt) return;
    setPickedIdx(idx);
    if (opt.correct) {
      setOutcome('saved');
      playSFX('win', soundOn);
      speakCantonese(
        isCyber
          ? '太犀利啦！你成功攔截黑客攻擊，全額保住所有銀行存款！'
          : '太犀利啦！你成功緊急撤資，全額保住所有銀行存款！',
        soundOn
      );
      onResolve(true);
    } else {
      setOutcome('failed');
      playSFX('alarm', soundOn);
      speakCantonese(
        `哎呀答錯咗，正確答案係${correctOpt?.label ?? ''}。銀行存款損失咗${pendingLost}個金幣。`,
        soundOn
      );
      onResolve(false);
    }
  };

  const remainingAfterLoss = Math.max(0, bankBalance - pendingLost);
  const gridCols = question.options.every((o) => o.label.length <= 2)
    ? 'grid-cols-3'
    : 'grid-cols-1';

  return (
    <ModalFrame maxWidthClass="max-w-xl">
      <ModalHeader
        bgClass={isCyber ? 'bg-gradient-to-r from-rose-700 to-orange-600' : 'bg-gradient-to-r from-red-800 to-rose-700'}
        title={
          isCyber
            ? '💻 緊急警報！香港銀行遭駭客入侵！'
            : '💥 突發危機！香港銀行面臨倒閉風暴！'
        }
        onClose={onClose}
        disableClose={outcome === 'pending'}
      />

      <div className="p-4 sm:p-5 overflow-y-auto nice-scroll bg-rose-50/60 space-y-4">
        {/* Crisis Stakes Banner */}
        <div className="bg-white border-2 border-rose-400 rounded-2xl p-3.5 space-y-2 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs sm:text-sm font-black text-rose-800">
              {isCyber
                ? '⚠️ 駭客正試圖盜取你的銀行存款！'
                : '⚠️ 銀行流動性出現危機，存款岌岌可危！'}
            </span>
            <span className="rounded-xl bg-rose-100 border border-rose-300 px-2.5 py-1 text-xs font-black text-rose-900">
              面臨損失：🪙 {pendingLost}（{wipedAll ? '全部存款！' : `剩餘 ${remainingAfterLoss}`}）
            </span>
          </div>
          <div className="rounded-xl bg-emerald-50 border border-emerald-300 px-3 py-2 text-xs font-black text-emerald-900">
            🛡️ 緊急防護挑戰：答對下方 <strong>1 題繁體中文問題</strong>，即可立即攔截危機，<strong>免受任何損失（損失 0 元）</strong>！
          </div>
        </div>

        {/* Question Card */}
        <div className="bg-white border-4 border-amber-400 rounded-3xl p-4 sm:p-5 text-center space-y-3 shadow">
          <div className="flex items-center justify-between gap-2">
            <span className="rounded-full bg-amber-100 text-amber-900 px-3 py-0.5 text-xs font-black">
              📖 繁體中文搶救題（思考保護罩生效中 🛡️）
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
            id="bank-crisis-prompt"
            className="text-base sm:text-xl font-black text-slate-900 leading-snug"
          >
            {question.prompt}
          </div>
        </div>

        {/* Answer Options */}
        <div className={`grid ${gridCols} gap-2.5`}>
          {question.options.map((opt, idx) => {
            const isPicked = pickedIdx === idx;
            let btnStyle =
              'btn-3d bg-white hover:bg-amber-50 border-amber-300 text-slate-900 cursor-pointer';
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
                id={`bank-crisis-opt-${idx}`}
                data-correct={opt.correct ? 'true' : 'false'}
                type="button"
                disabled={outcome !== 'pending'}
                onClick={() => handleAnswer(idx)}
                className={`rounded-2xl border-4 px-4 font-black transition ${
                  opt.label.length <= 2 ? 'text-4xl py-5' : 'text-base sm:text-lg py-3.5'
                } ${btnStyle}`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        {/* Result Box */}
        {outcome === 'saved' && (
          <div
            id="bank-crisis-saved"
            className="rounded-2xl bg-emerald-100 border-2 border-emerald-500 p-4 text-center space-y-2.5"
          >
            <div className="text-base sm:text-lg font-black text-emerald-950">
              🛡️ 危機成功解除！免受任何損失！
            </div>
            <p className="text-xs sm:text-sm font-bold text-emerald-900">
              你的香港銀行存款 <strong>🏦 {bankBalance}</strong> 完好無缺，一分不少！
            </p>
            <button
              type="button"
              onClick={onClose}
              className="btn-3d bg-emerald-600 hover:bg-emerald-500 text-white font-black px-6 py-2.5 rounded-2xl text-sm cursor-pointer"
            >
              ✅ 太好了！返回城市
            </button>
          </div>
        )}

        {outcome === 'failed' && (
          <div
            id="bank-crisis-failed"
            className="rounded-2xl bg-rose-100 border-2 border-rose-500 p-4 text-center space-y-2.5"
          >
            <div className="text-base sm:text-lg font-black text-rose-950">
              😢 防護失敗！銀行存款損失 🪙 {pendingLost}
            </div>
            <p className="text-xs sm:text-sm font-bold text-rose-900">
              正確答案是「<strong>{correctOpt?.label ?? ''}</strong>」。目前銀行結餘：
              <strong>🏦 {remainingAfterLoss}</strong>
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
