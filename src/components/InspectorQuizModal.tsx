import React, { useEffect, useMemo, useState } from 'react';
import { INSPECTOR_QUIZ_POOL } from '../data/sandboxData';
import { playSFX, speakCantonese } from '../engine/audioEngine';
import { shuffle } from '../engine/quizEngine';
import { useWrongAnswerLock } from '../hooks/useWrongAnswerLock';

interface InspectorQuizModalProps {
  whistleStars: number;
  soundOn: boolean;
  onPass: () => void;
  onFail: () => void;
}

export const InspectorQuizModal: React.FC<InspectorQuizModalProps> = ({
  whistleStars,
  soundOn,
  onPass,
  onFail,
}) => {
  const questions = useMemo(
    () =>
      shuffle(INSPECTOR_QUIZ_POOL)
        .slice(0, 3)
        .map((q) => ({ ...q, options: shuffle(q.options) })),
    []
  );
  const [idx, setIdx] = useState(0);
  const [timeLeft, setTimeLeft] = useState(45);
  const [msg, setMsg] = useState('');
  const { lockSec, isLocked: wrongLocked, triggerLock } = useWrongAnswerLock(10);

  useEffect(() => {
    if (wrongLocked) return;
    const timer = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          onFail();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [onFail, wrongLocked]);

  const current = questions[idx];

  const handleAnswer = (correct: boolean) => {
    if (wrongLocked) return;
    if (correct) {
      playSFX('correct', soundOn);
      speakCantonese(current.answerSpeak, soundOn);
      if (idx + 1 >= questions.length) {
        playSFX('win', soundOn);
        onPass();
      } else {
        setIdx(idx + 1);
        setMsg('✅ 答對了！繼續下一題！');
      }
    } else {
      playSFX('bonk', soundOn);
      triggerLock();
      setMsg('❌ 答錯了！禮貌督察提醒你再仔細看一次題目！');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/80 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-3xl border-4 border-amber-400 bg-white p-6 shadow-2xl">
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-black text-slate-900">🔔 禮貌督察・限時小測驗</h2>
            <p className="text-xs font-bold text-amber-700">
              目前 {'🔔'.repeat(Math.max(1, whistleStars))} · 連續答對 3 題即可免罰單消除全部哨子星！
            </p>
          </div>
          <span className="rounded-xl bg-rose-100 px-3 py-1 text-sm font-black text-rose-700">
            ⏱️ {timeLeft}秒
          </span>
        </div>

        {wrongLocked && (
          <div
            data-testid="wrong-lock-banner"
            className="mb-3 rounded-xl border-2 border-rose-400 bg-rose-50 px-3 py-2 text-xs font-black text-rose-700"
          >
            ⏳ 答錯了！請再仔細看看題目，<strong>{lockSec}</strong> 秒後可重新作答…（思考保護罩生效中 🛡️）
          </div>
        )}

        {msg && !wrongLocked && (
          <div className="mb-3 rounded-xl bg-amber-50 px-3 py-2 text-xs font-black text-amber-900">
            {msg}
          </div>
        )}

        <div className="mb-4 rounded-2xl border-2 border-blue-200 bg-blue-50 p-4">
          <div className="mb-1 text-xs font-black text-blue-700">
            第 {idx + 1} / 3 題
          </div>
          <p className="text-base font-black text-slate-900">{current.prompt}</p>
        </div>

        <div className="space-y-2.5">
          {current.options.map((opt) => (
            <button
              key={opt.label}
              type="button"
              disabled={wrongLocked}
              onClick={() => handleAnswer(opt.correct)}
              className={`w-full rounded-2xl border-2 px-4 py-3 text-left text-sm font-black transition ${
                wrongLocked
                  ? 'border-slate-300 bg-slate-200 text-slate-400 opacity-70 cursor-not-allowed'
                  : 'border-slate-200 bg-white text-slate-900 hover:border-blue-500 hover:bg-blue-50 cursor-pointer'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
