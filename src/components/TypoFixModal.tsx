import { useMemo, useState } from 'react';
import { playSFX, speakCantonese } from '../engine/audioEngine';
import { shuffle } from '../engine/quizEngine';
import { useWrongAnswerLock } from '../hooks/useWrongAnswerLock';
import type { TypoTarget } from '../types/game';
import { ModalFrame, ModalHeader } from './ModalFrame';

interface TypoFixModalProps {
  target: TypoTarget;
  soundOn: boolean;
  onFixed: (buildingId: string) => void;
  onRecordMastery: (char: string | undefined, isCorrect: boolean, elapsedMs: number) => void;
  onClose: () => void;
}

export function TypoFixModal({
  target,
  soundOn,
  onFixed,
  onRecordMastery,
  onClose,
}: TypoFixModalProps) {
  const options = useMemo(
    () =>
      shuffle([
        { char: target.correctChar, correct: true },
        ...target.distractors.map((d) => ({ char: d, correct: false })),
      ]),
    [target]
  );

  const [wrongChar, setWrongChar] = useState<string | null>(null);
  const [solved, setSolved] = useState(false);
  const { lockSec, isLocked: wrongLocked, triggerLock } = useWrongAnswerLock(10);

  const handlePick = (char: string, isCorrect: boolean) => {
    if (solved || wrongLocked) return;
    if (isCorrect) {
      setSolved(true);
      setWrongChar(null);
      playSFX('correct', soundOn);
      onRecordMastery(target.correctChar, true, 2000);
      speakCantonese(
        `捉到錯字小精靈喇！正確招牌係「${target.originalSign}」！${target.hint}`,
        soundOn
      );
      setTimeout(() => onFixed(target.buildingId), 1500);
    } else {
      setWrongChar(char);
      triggerLock();
      playSFX('bonk', soundOn);
      onRecordMastery(target.correctChar, false, 2000);
      speakCantonese(`唔係「${char}」字呀，停十秒再細心睇下邊個先啱！`, soundOn);
    }
  };

  return (
    <ModalFrame maxWidthClass="max-w-lg">
      <ModalHeader
        bgClass="bg-fuchsia-700"
        title="🔍 錯別字巡邏・修復招牌"
        disableClose={wrongLocked}
        onClose={() => {
          if (!wrongLocked) onClose();
        }}
      />
      <div className="p-5 text-center bg-gradient-to-b from-fuchsia-50/50 to-white space-y-4">
        {wrongLocked && (
          <div
            data-testid="wrong-lock-banner"
            className="rounded-2xl border-2 border-rose-400 bg-rose-50 px-4 py-2 text-xs sm:text-sm font-black text-rose-700"
          >
            ⏳ 答錯了！請再仔細看看題目，<strong>{lockSec}</strong> 秒後可重新作答…（思考保護罩生效中 🛡️）
          </div>
        )}

        <div className="bg-white border-4 border-fuchsia-300 rounded-3xl p-4">
          <div className="text-xs font-black text-fuchsia-700 mb-1">
            錯字小精靈把這家店的招牌改壞了！請選出正確的繁體字將它還原：
          </div>
          <div className="text-4xl font-black text-slate-900 tracking-widest my-2">
            {solved ? target.originalSign : target.corruptedSign}
          </div>
          <div className="text-xs font-bold text-slate-500">
            原本的錯誤字：「{target.wrongChar}」
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3 max-w-sm mx-auto">
          {options.map((opt) => (
            <button
              key={opt.char}
              type="button"
              data-testid={`typo-opt-${opt.char}`}
              data-correct={opt.correct ? 'true' : 'false'}
              disabled={solved || wrongLocked}
              onClick={() => handlePick(opt.char, opt.correct)}
              className={`btn-3d border-4 rounded-2xl py-4 text-4xl font-black cursor-pointer disabled:cursor-not-allowed ${
                solved && opt.correct
                  ? 'bg-emerald-500 border-emerald-300 text-white'
                  : wrongLocked
                    ? wrongChar === opt.char
                      ? 'animate-shake bg-slate-200 border-rose-300 text-slate-500 opacity-75'
                      : 'bg-slate-200 border-slate-300 text-slate-400 opacity-70'
                    : 'bg-white hover:bg-fuchsia-50 border-fuchsia-300 text-slate-900'
              }`}
            >
              {opt.char}
            </button>
          ))}
        </div>

        <div className={`min-h-[24px] text-sm font-black ${solved ? 'text-emerald-700' : 'text-rose-600'}`}>
          {solved
            ? `招牌已修復成「${target.originalSign}」！${target.hint}`
            : wrongChar
              ? `「${wrongChar}」不是正確的字喔，${wrongLocked ? `${lockSec} 秒後再試一次！` : '請再試一次！'}`
              : ''}
        </div>
      </div>
    </ModalFrame>
  );
}
