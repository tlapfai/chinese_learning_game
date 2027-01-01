import { useEffect, useMemo, useState } from 'react';
import { playSFX, speakCantonese, stopSpeech } from '../engine/audioEngine';
import { buildStandardQuiz } from '../engine/quizEngine';
import { useWrongAnswerLock } from '../hooks/useWrongAnswerLock';
import type { GradeLevel, QuizQuestion } from '../types/game';

export interface EuropeQuizRequest {
  title: string;
  subtitle: string;
  badgeEmoji: string;
  gradeLevel: GradeLevel;
  accentColor?: string;
  onComplete: (correct: boolean) => void;
}

interface EuropeQuizModalProps {
  request: EuropeQuizRequest;
  soundOn: boolean;
}

export function EuropeQuizModal({ request, soundOn }: EuropeQuizModalProps) {
  const question: QuizQuestion = useMemo(() => {
    const bankKeys = ['school', 'library', 'park', 'culture', 'post', 'bus'];
    const pick = bankKeys[Math.floor(Math.random() * bankKeys.length)];
    const list = buildStandardQuiz(pick, 1, request.gradeLevel);
    return list[0];
  }, [request]);

  const { lockSec, isLocked, triggerLock } = useWrongAnswerLock(10);
  const [status, setStatus] = useState<'answering' | 'correct' | 'wrong'>('answering');
  const [hadWrong, setHadWrong] = useState(false);

  useEffect(() => {
    if (soundOn && question?.speak) {
      speakCantonese(question.speak, true);
    }
    return () => stopSpeech();
  }, [question, soundOn]);

  const handleChoose = (isCorrect: boolean) => {
    if (isLocked || status === 'correct') return;
    if (isCorrect) {
      setStatus('correct');
      playSFX('correct', soundOn);
      if (soundOn && question.answerSpeak) {
        speakCantonese(question.answerSpeak, true);
      }
      window.setTimeout(() => {
        // First-try correct grants full bonus; retrying after 10s lock still succeeds cleanly!
        request.onComplete(!hadWrong);
      }, 900);
    } else {
      setHadWrong(true);
      setStatus('wrong');
      playSFX('bonk', soundOn);
      triggerLock();
    }
  };

  const gradeTag =
    request.gradeLevel === 'low' ? '🌱 低年級' : request.gradeLevel === 'mid' ? '📘 中年級' : '🎓 高年級';

  return (
    <div
      id="europe-quiz-modal"
      className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-3"
    >
      <div className="bg-white rounded-3xl border-4 border-amber-400 shadow-2xl max-w-xl w-full overflow-hidden">
        <div
          className="p-4 text-white flex items-center justify-between gap-2"
          style={{ background: request.accentColor ?? 'linear-gradient(135deg,#2563eb,#7c3aed)' }}
        >
          <div className="flex items-center gap-2.5">
            <span className="text-3xl">{request.badgeEmoji}</span>
            <div>
              <div className="text-base sm:text-lg font-black">{request.title}</div>
              <div className="text-xs font-bold text-white/90">{request.subtitle}</div>
            </div>
          </div>
          <span className="rounded-xl bg-white/20 px-2.5 py-1 text-xs font-black">{gradeTag}</span>
        </div>

        <div className="p-5 space-y-4">
          <div className="bg-amber-50 border-2 border-amber-300 rounded-2xl p-4 text-center space-y-2">
            <div className="text-lg sm:text-xl font-black text-slate-900 leading-relaxed">
              {question.prompt}
            </div>
            <button
              type="button"
              onClick={() => speakCantonese(question.speak, true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-200 hover:bg-amber-300 text-amber-950 px-3 py-1 text-xs font-black cursor-pointer"
            >
              🔊 再聽一次題目
            </button>
          </div>

          {isLocked && (
            <div
              id="europe-quiz-lock-banner"
              className="rounded-2xl bg-rose-100 border-2 border-rose-400 p-3 text-center text-sm font-black text-rose-800 animate-pulse"
            >
              ⏳ 答錯了！請再仔細看看題目，{lockSec} 秒後可重新作答…
            </div>
          )}

          {status === 'correct' && (
            <div className="rounded-2xl bg-emerald-100 border-2 border-emerald-400 p-3 text-center text-sm font-black text-emerald-800">
              🎉 答對了！{hadWrong ? '已成功完成指令！' : '觸發「事半功倍／會心一擊」超級加成！'}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {question.options.map((opt, idx) => (
              <button
                key={`${opt.label}-${idx}`}
                type="button"
                disabled={isLocked || status === 'correct'}
                onClick={() => handleChoose(opt.correct)}
                className={`rounded-2xl border-2 py-3.5 px-4 text-base sm:text-lg font-black transition cursor-pointer ${
                  isLocked
                    ? 'bg-slate-200 border-slate-300 text-slate-400 cursor-not-allowed'
                    : status === 'correct' && opt.correct
                      ? 'bg-emerald-500 border-emerald-400 text-white shadow-lg scale-[1.02]'
                      : 'bg-sky-50 hover:bg-sky-100 border-sky-300 text-slate-900 active:scale-95'
                }`}
              >
                <span className="inline-block mr-2 text-xs text-sky-700 font-black">
                  {String.fromCharCode(65 + idx)}.
                </span>
                <span className={opt.mirror ? 'inline-block -scale-x-100' : ''}>{opt.label}</span>
              </button>
            ))}
          </div>

          <div className="text-[11px] font-bold text-slate-500 text-center">
            💡 一次答對可觸發「會心一擊／事半功倍」大加成！答錯會鎖定選項 10 秒請仔細閱讀。
          </div>
        </div>
      </div>
    </div>
  );
}
