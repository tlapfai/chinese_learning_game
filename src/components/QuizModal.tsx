import { useEffect, useRef, useState } from 'react';
import { playSFX, speakCantonese, speakThenWait2s, stopSpeech } from '../engine/audioEngine';
import { useWrongAnswerLock } from '../hooks/useWrongAnswerLock';
import type { QuizQuestion, StationeryItemId } from '../types/game';
import { FlagSvg } from './FlagSvg';
import { ModalFrame, ProgressHeader } from './ModalFrame';

interface QuizModalProps {
  title: string;
  bg: string;
  questions: QuizQuestion[];
  mode: 'study' | 'fun';
  soundOn: boolean;
  inventory?: Record<StationeryItemId, number>;
  onUseItem?: (item: StationeryItemId) => boolean;
  onSpamWrongPenalty?: () => void;
  onRecordMastery: (char: string | undefined, isCorrect: boolean, elapsedMs: number) => void;
  onCompleteStudy: (title: string, isPerfect: boolean) => void;
  onCompleteFun: (coinsWon: number) => void;
  onClose: () => void;
}

export function QuizModal({
  title,
  bg,
  questions,
  mode,
  soundOn,
  inventory,
  onUseItem,
  onSpamWrongPenalty,
  onRecordMastery,
  onCompleteStudy,
  onCompleteFun,
  onClose,
}: QuizModalProps) {
  const [idx, setIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [locked, setLocked] = useState(false);
  const [hadMistake, setHadMistake] = useState(false);
  const [wrongStreak, setWrongStreak] = useState(0);
  const [wrongIdx, setWrongIdx] = useState<number | null>(null);
  const [correctIdx, setCorrectIdx] = useState<number | null>(null);
  const [eliminatedIdx, setEliminatedIdx] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<{ text: string; kind: 'ok' | 'err' } | null>(null);
  const [funDone, setFunDone] = useState<{ score: number; coinsWon: number } | null>(null);
  const { lockSec, isLocked: wrongLocked, triggerLock, resetLock } = useWrongAnswerLock(10);

  const startTimeRef = useRef(Date.now());
  const cancelSpeechRef = useRef<(() => void) | null>(null);
  const currentQ = questions[idx];

  useEffect(() => {
    if (!currentQ || funDone) return;
    startTimeRef.current = Date.now();
    setLocked(false);
    resetLock();
    setWrongIdx(null);
    setCorrectIdx(null);
    setEliminatedIdx(null);
    setFeedback(null);

    cancelSpeechRef.current?.();
    cancelSpeechRef.current = speakCantonese(currentQ.speak, soundOn);

    return () => {
      cancelSpeechRef.current?.();
    };
  }, [idx, currentQ, soundOn, funDone, resetLock]);

  useEffect(() => {
    return () => {
      stopSpeech();
    };
  }, []);

  if (funDone) {
    return (
      <ModalFrame>
        <div className="p-6 text-center bg-gradient-to-b from-sky-50 to-white">
          <div className="text-6xl mb-2 animate-float">🎡🏆✨</div>
          <h2 className="text-2xl font-black text-sky-900 mb-1">{title}完成！</h2>
          <p className="text-slate-600 font-bold mb-4">
            你一共答對 {funDone.score} / {questions.length} 題，真係見多識廣！
          </p>
          <div className="inline-block bg-orange-100 border-2 border-orange-400 rounded-2xl px-6 py-3 mb-5">
            <div className="text-2xl font-black text-orange-700">+{funDone.coinsWon} 🪙</div>
            <div className="text-xs font-bold text-orange-600">城市金幣獎勵</div>
          </div>
          <div>
            <button
              type="button"
              onClick={onClose}
              className="btn-3d bg-sky-600 hover:bg-sky-500 text-white font-black text-lg px-8 py-3 rounded-2xl cursor-pointer"
            >
              返回開放世界地圖 🗺️
            </button>
          </div>
        </div>
      </ModalFrame>
    );
  }

  if (!currentQ) {
    return (
      <ModalFrame>
        <div className="p-6 text-center bg-gradient-to-b from-amber-50 to-white space-y-4">
          <div className="text-5xl">📚</div>
          <h2 className="text-xl font-black text-slate-900">{title}</h2>
          <p className="text-sm font-bold text-slate-600">
            這個挑戰站的題庫正在整理中，請先返回開放世界地圖繼續探險！
          </p>
          <button
            type="button"
            onClick={onClose}
            className="btn-3d bg-sky-600 hover:bg-sky-500 text-white font-black text-base px-7 py-2.5 rounded-2xl cursor-pointer"
          >
            返回開放世界地圖 🗺️
          </button>
        </div>
      </ModalFrame>
    );
  }

  const advanceQuestion = (nextScore: number, nextHadMistake: boolean) => {
    const nextIdx = idx + 1;
    if (nextIdx >= questions.length) {
      if (mode === 'fun') {
        const coinsWon = Math.max(12, nextScore * 4);
        onCompleteFun(coinsWon);
        playSFX('win', soundOn);
        speakCantonese(
          `挑戰完成！你答啱咗${nextScore}題，獲得${coinsWon}個金幣獎賞！`,
          soundOn
        );
        setFunDone({ score: nextScore, coinsWon });
      } else {
        onCompleteStudy(title, !nextHadMistake);
      }
    } else {
      setIdx(nextIdx);
    }
  };

  const handleUseMagnifier = () => {
    if (locked || eliminatedIdx !== null || !onUseItem) return;
    const wrongIndex = currentQ.options.findIndex((o) => !o.correct);
    if (wrongIndex >= 0 && onUseItem('magnifier')) {
      playSFX('magic', soundOn);
      setEliminatedIdx(wrongIndex);
      setFeedback({ text: '🔍 部首放大鏡已幫你刪去一個錯誤選項！', kind: 'ok' });
    }
  };

  const handleUseSkip = () => {
    if (locked || !onUseItem) return;
    if (onUseItem('skip_pass')) {
      setLocked(true);
      const nextScore = score + 1;
      setScore(nextScore);
      const corrIdx = currentQ.options.findIndex((o) => o.correct);
      setCorrectIdx(corrIdx);
      playSFX('win', soundOn);
      setFeedback({ text: '🎫 已使用跳題通行證！直接得分進入下一題！', kind: 'ok' });
      setTimeout(() => advanceQuestion(nextScore, hadMistake), 700);
    }
  };

  const handleSelectOption = (optIdx: number) => {
    if (locked || wrongLocked || eliminatedIdx === optIdx) return;
    const opt = currentQ.options[optIdx];
    const elapsed = Date.now() - startTimeRef.current;

    if (opt.correct) {
      setLocked(true);
      setWrongStreak(0);
      const nextScore = score + 1;
      setScore(nextScore);
      setCorrectIdx(optIdx);
      setWrongIdx(null);
      playSFX('correct', soundOn);
      if (mode === 'study') onRecordMastery(currentQ.trackChar, true, elapsed);

      setFeedback({
        text: `答對了！答案是「${opt.label}」（朗讀完畢後 2 秒進入下一題）`,
        kind: 'ok',
      });

      cancelSpeechRef.current?.();
      cancelSpeechRef.current = speakThenWait2s(
        currentQ.answerSpeak || `答啱喇！答案係：${opt.label}`,
        soundOn,
        () => advanceQuestion(nextScore, hadMistake)
      );
    } else {
      setHadMistake(true);
      setWrongIdx(optIdx);
      const nextStreak = wrongStreak + 1;
      setWrongStreak(nextStreak);
      playSFX('bonk', soundOn);
      if (mode === 'study') onRecordMastery(currentQ.trackChar, false, elapsed);

      if (mode === 'study' && nextStreak >= 3 && onSpamWrongPenalty) {
        setWrongStreak(0);
        onSpamWrongPenalty();
      }

      // 10-second wrong-answer anti-spam lockout across ALL modes!
      triggerLock();
      setFeedback({
        text: `答錯了！「${opt.label}」不是正確答案，請再仔細看看題目！`,
        kind: 'err',
      });
      cancelSpeechRef.current?.();
      cancelSpeechRef.current = speakCantonese(
        `答錯咗！呢個係${opt.label}，唔係正確答案，請停十秒再仔細睇清楚題目啦！`,
        soundOn
      );
    }
  };

  const gridCols =
    currentQ.options.length === 4
      ? 'grid-cols-2'
      : currentQ.options.every((o) => o.label.length <= 2)
        ? 'grid-cols-3'
        : 'grid-cols-1';

  return (
    <ModalFrame>
      <ProgressHeader
        bgClass={bg}
        title={title}
        currentIdx={idx}
        total={questions.length}
        disableClose={wrongLocked}
        onClose={() => {
          if (wrongLocked) return;
          stopSpeech();
          onClose();
        }}
      />
      <div className="p-4 sm:p-5 text-center bg-gradient-to-b from-amber-50/50 to-white overflow-y-auto nice-scroll">
        {wrongLocked && (
          <div
            data-testid="wrong-lock-banner"
            className="mb-3 rounded-2xl border-2 border-rose-400 bg-rose-50 px-4 py-2.5 text-sm font-black text-rose-700 shadow-sm"
          >
            ⏳ 答錯了！請再仔細看看題目，<strong>{lockSec}</strong> 秒後可重新作答…（思考保護罩生效中 🛡️）
          </div>
        )}

        {inventory && onUseItem && (
          <div className="mb-3 flex justify-center gap-2">
            <button
              type="button"
              disabled={locked || wrongLocked || eliminatedIdx !== null || (inventory.magnifier ?? 0) <= 0}
              onClick={handleUseMagnifier}
              className="rounded-xl border border-sky-300 bg-sky-50 px-2.5 py-1 text-xs font-black text-sky-800 hover:bg-sky-100 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
            >
              🔍 部首放大鏡 ({inventory.magnifier ?? 0})
            </button>
            <button
              type="button"
              disabled={locked || wrongLocked || (inventory.skip_pass ?? 0) <= 0}
              onClick={handleUseSkip}
              className="rounded-xl border border-amber-300 bg-amber-50 px-2.5 py-1 text-xs font-black text-amber-800 hover:bg-amber-100 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
            >
              🎫 跳題通行證 ({inventory.skip_pass ?? 0})
            </button>
          </div>
        )}

        {currentQ.flagCode && (
          <div className="mb-3">
            <FlagSvg code={currentQ.flagCode} />
          </div>
        )}

        <div className="bg-white border-4 border-amber-300 rounded-3xl p-4 mb-3 max-w-xl mx-auto flex items-center justify-between gap-3">
          <div
            data-testid="quiz-prompt"
            className="text-left font-black text-slate-800 text-base sm:text-lg leading-relaxed flex-1"
          >
            {currentQ.prompt}
          </div>
          <button
            type="button"
            onClick={() => speakCantonese(currentQ.speak, soundOn)}
            className="btn-3d bg-sky-500 hover:bg-sky-400 text-white font-black rounded-xl px-3.5 py-2 text-xs sm:text-sm shrink-0 cursor-pointer"
          >
            重聽
          </button>
        </div>

        {currentQ.subHint && (
          <div className="text-xs font-bold text-sky-800 bg-sky-100 inline-block px-3 py-1 rounded-xl mb-3">
            {currentQ.subHint}
          </div>
        )}

        <div className={`grid ${gridCols} gap-2.5 max-w-xl mx-auto`}>
          {currentQ.options.map((opt, oi) => {
            const isCorrectPick = correctIdx === oi;
            const isWrongPick = wrongIdx === oi;
            const isEliminated = eliminatedIdx === oi;
            const btnStyle = isEliminated
              ? 'bg-slate-100 border-slate-200 text-slate-300 line-through opacity-40'
              : isCorrectPick
                ? 'bg-emerald-500 border-emerald-300 text-white'
                : wrongLocked
                  ? isWrongPick
                    ? 'animate-shake bg-slate-200 border-rose-300 text-slate-500 opacity-75'
                    : 'bg-slate-200 border-slate-300 text-slate-400 opacity-70'
                  : isWrongPick
                    ? 'bg-rose-50 border-rose-300 text-rose-800'
                    : 'bg-white hover:bg-amber-50 border-amber-300 text-slate-800';
            const sizeClass = opt.label.length <= 2 ? 'text-4xl py-5' : 'text-base sm:text-lg py-3.5';

            return (
              <button
                key={`${idx}-${oi}-${opt.label}`}
                type="button"
                data-testid={`quiz-option-${oi}`}
                data-correct={opt.correct ? 'true' : 'false'}
                disabled={locked || wrongLocked || isEliminated}
                onClick={() => handleSelectOption(oi)}
                className={`btn-3d border-4 rounded-2xl px-4 font-black cursor-pointer disabled:cursor-not-allowed ${sizeClass} ${btnStyle}`}
              >
                <span className={opt.mirror ? 'mirror-char' : ''}>{opt.label}</span>
              </button>
            );
          })}
        </div>

        <div
          data-testid="quiz-feedback"
          className={`mt-4 min-h-[28px] font-black text-sm sm:text-base ${
            feedback?.kind === 'err' ? 'text-rose-600' : 'text-emerald-700'
          }`}
        >
          {feedback?.text || ''}
        </div>
      </div>
    </ModalFrame>
  );
}
