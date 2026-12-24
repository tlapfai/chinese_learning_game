import { useEffect, useState } from 'react';
import { playSFX, speakCantonese, stopSpeech } from '../engine/audioEngine';
import { useWrongAnswerLock } from '../hooks/useWrongAnswerLock';
import type { QuizQuestion } from '../types/game';
import { ModalFrame, ModalHeader } from './ModalFrame';

interface ArrestQuizModalProps {
  robberName: string;
  question: QuizQuestion;
  soundOn: boolean;
  onArrestSuccess: () => void;
  onArrestFailed: () => void;
  onRecordMastery: (char: string | undefined, isCorrect: boolean, elapsedMs: number) => void;
}

export function ArrestQuizModal({
  robberName,
  question,
  soundOn,
  onArrestSuccess,
  onArrestFailed,
  onRecordMastery,
}: ArrestQuizModalProps) {
  const [resolved, setResolved] = useState<'none' | 'win'>('none');
  const [pickedIdx, setPickedIdx] = useState<number | null>(null);
  const { lockSec, isLocked: wrongLocked, triggerLock } = useWrongAnswerLock(10);

  useEffect(() => {
    const cancel = speakCantonese(
      `攔截到${robberName}喇！答啱呢條中文題就可以將佢押入監獄兩分鐘！${question.speak}`,
      soundOn
    );
    return () => {
      cancel();
      stopSpeech();
    };
  }, [robberName, question.speak, soundOn]);

  const handlePick = (idx: number) => {
    if (resolved !== 'none' || wrongLocked) return;
    const opt = question.options[idx];
    setPickedIdx(idx);

    if (opt.correct) {
      setResolved('win');
      playSFX('win', soundOn);
      onRecordMastery(question.trackChar, true, 2200);
      speakCantonese(
        `逮捕成功！答案係「${opt.label}」，${robberName}已經被押入警察局監獄關押兩分鐘！`,
        soundOn
      );
      setTimeout(() => onArrestSuccess(), 1600);
    } else {
      triggerLock();
      playSFX('bonk', soundOn);
      onRecordMastery(question.trackChar, false, 2200);
      speakCantonese(
        `答錯咗！請再仔細睇清楚題目，十秒後再作答逮捕${robberName}！`,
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
        bgClass="bg-blue-700"
        title={`🚔 繁體中文逮捕挑戰・攔截「${robberName}」`}
        disableClose={wrongLocked}
        onClose={() => {
          if (!wrongLocked) onArrestFailed();
        }}
      />
      <div className="p-5 text-center bg-gradient-to-b from-blue-50/60 to-white space-y-4">
        <div className="bg-blue-100 border-2 border-blue-300 text-blue-950 rounded-2xl px-4 py-2 text-xs sm:text-sm font-black">
          答對題目即可成功逮捕並將「{robberName}」關進警察局監獄 2 分鐘，獲得豐厚破案獎金！
        </div>

        {wrongLocked && (
          <div
            data-testid="wrong-lock-banner"
            className="rounded-2xl border-2 border-rose-400 bg-rose-50 px-4 py-2.5 text-sm font-black text-rose-700"
          >
            ⏳ 答錯了！請再仔細看看題目，<strong>{lockSec}</strong> 秒後可重新作答…（思考保護罩生效中 🛡️）
          </div>
        )}

        <div className="bg-white border-4 border-amber-300 rounded-3xl p-4 flex items-center justify-between gap-3">
          <div
            data-testid="arrest-prompt"
            className="text-left font-black text-slate-900 text-base sm:text-lg leading-relaxed flex-1"
          >
            {question.prompt}
          </div>
          <button
            type="button"
            onClick={() => speakCantonese(question.speak, soundOn)}
            className="btn-3d bg-sky-500 text-white font-black rounded-xl px-3.5 py-2 text-xs shrink-0 cursor-pointer"
          >
            重聽
          </button>
        </div>

        <div className={`grid ${gridCols} gap-2.5`}>
          {question.options.map((opt, oi) => {
            const isPicked = pickedIdx === oi;
            const style =
              resolved === 'win' && opt.correct
                ? 'bg-emerald-500 border-emerald-300 text-white'
                : wrongLocked
                  ? isPicked
                    ? 'animate-shake bg-slate-200 border-rose-300 text-slate-500 opacity-75'
                    : 'bg-slate-200 border-slate-300 text-slate-400 opacity-70'
                  : 'bg-white hover:bg-blue-50 border-blue-300 text-slate-900';
            return (
              <button
                key={`${oi}-${opt.label}`}
                type="button"
                data-testid={`arrest-option-${oi}`}
                data-correct={opt.correct ? 'true' : 'false'}
                disabled={resolved !== 'none' || wrongLocked}
                onClick={() => handlePick(oi)}
                className={`btn-3d border-4 rounded-2xl px-4 font-black cursor-pointer disabled:cursor-not-allowed ${
                  opt.label.length <= 2 ? 'text-4xl py-5' : 'text-base py-3.5'
                } ${style}`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        <div
          className={`min-h-[26px] font-black text-sm sm:text-base ${
            resolved === 'win' ? 'text-emerald-700' : 'text-rose-600'
          }`}
        >
          {resolved === 'win'
            ? `逮捕成功！「${robberName}」已被押進警察局監獄關押 2 分鐘！`
            : wrongLocked
              ? `請靜候 ${lockSec} 秒後重新作答逮捕「${robberName}」！`
              : ''}
        </div>
      </div>
    </ModalFrame>
  );
}
