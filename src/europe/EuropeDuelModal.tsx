import { useEffect, useMemo, useState } from 'react';
import { playSFX, speakCantonese, stopSpeech } from '../engine/audioEngine';
import { buildStandardQuiz } from '../engine/quizEngine';
import { useWrongAnswerLock } from '../hooks/useWrongAnswerLock';
import type { GradeLevel } from '../types/game';
import type { EuropeOfficer } from './types';

interface EuropeDuelModalProps {
  attackerOfficer: EuropeOfficer;
  defenderOfficer: EuropeOfficer;
  gradeLevel: GradeLevel;
  soundOn: boolean;
  onFinish: (attackerWon: boolean, correctCount: number) => void;
}

type Stance = 'attack' | 'guard' | 'charge';

export function EuropeDuelModal({
  attackerOfficer,
  defenderOfficer,
  gradeLevel,
  soundOn,
  onFinish,
}: EuropeDuelModalProps) {
  const questions = useMemo(() => buildStandardQuiz('culture', 3, gradeLevel), [gradeLevel]);
  const [round, setRound] = useState(0); // 0, 1, 2
  const [stance, setStance] = useState<Stance | null>(null);
  const [attHp, setAttHp] = useState(100);
  const [defHp, setDefHp] = useState(100);
  const [correctCount, setCorrectCount] = useState(0);
  const [roundLog, setRoundLog] = useState('選擇你的擂台招式，然後答對繁體中文題發動必殺！');
  const [hadWrongThisRound, setHadWrongThisRound] = useState(false);

  const { lockSec, isLocked, triggerLock, resetLock } = useWrongAnswerLock(10);
  const curQ = questions[round];

  useEffect(() => {
    if (stance && curQ && soundOn) {
      speakCantonese(curQ.speak, true);
    }
    return () => stopSpeech();
  }, [stance, curQ, soundOn]);

  const handleAnswer = (isCorrect: boolean) => {
    if (isLocked || !stance) return;
    if (!isCorrect) {
      setHadWrongThisRound(true);
      playSFX('bonk', soundOn);
      triggerLock();
      return;
    }

    playSFX('correct', soundOn);
    const firstTry = !hadWrongThisRound;
    const nextCorrect = correctCount + (firstTry ? 1 : 0);
    setCorrectCount(nextCorrect);

    const warDiff = Math.max(-15, Math.min(20, (attackerOfficer.war - defenderOfficer.war) * 0.4));
    const stancePower = stance === 'attack' ? 38 : stance === 'charge' ? 44 : 26;
    const deal = Math.round((stancePower + warDiff) * (firstTry ? 1.15 : 0.75));
    const taken = stance === 'guard' ? 10 : stance === 'charge' ? 24 : 18;

    const nextDefHp = Math.max(0, defHp - deal);
    const nextAttHp = Math.max(5, attHp - (firstTry ? Math.round(taken * 0.65) : taken));
    setDefHp(nextDefHp);
    setAttHp(nextAttHp);
    setRoundLog(
      `⚡ ${attackerOfficer.name}答對中文題打出 ${deal} 氣勢傷害！（${defenderOfficer.name}反擊 ${attHp - nextAttHp}）`
    );

    window.setTimeout(() => {
      resetLock();
      setHadWrongThisRound(false);
      setStance(null);
      if (nextDefHp <= 0 || round >= 2) {
        const won = nextDefHp <= 0 || nextAttHp >= nextDefHp;
        playSFX(won ? 'win' : 'bonk', soundOn);
        onFinish(won, nextCorrect);
      } else {
        setRound((r) => r + 1);
      }
    }, 850);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-3">
      <div className="bg-white rounded-3xl border-4 border-orange-400 shadow-2xl max-w-2xl w-full overflow-hidden">
        <div className="bg-gradient-to-r from-orange-500 via-rose-500 to-amber-500 text-white p-4 text-center">
          <div className="text-xl sm:text-2xl font-black">🤺 漢字擂台單挑！（第 {round + 1} / 3 回合）</div>
          <div className="text-xs font-bold text-orange-50">
            武力對決 × 繁體中文搶答，勝方全軍氣力大漲、對手混亂！
          </div>
        </div>

        <div className="p-4 sm:p-5 space-y-4">
          {/* Fighters Bar */}
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-sky-50 border-2 border-sky-300 rounded-2xl p-3">
              <div className="flex items-center justify-between font-black text-sky-900">
                <span>
                  {attackerOfficer.emoji} {attackerOfficer.name}
                </span>
                <span className="text-xs">武 {attackerOfficer.war}</span>
              </div>
              <div className="mt-2 h-3.5 bg-slate-200 rounded-full overflow-hidden">
                <div
                  className="h-full bg-emerald-500 transition-all duration-300"
                  style={{ width: `${attHp}%` }}
                />
              </div>
              <div className="text-right text-xs font-black text-emerald-700 mt-1">氣勢 {attHp}%</div>
            </div>

            <div className="bg-rose-50 border-2 border-rose-300 rounded-2xl p-3">
              <div className="flex items-center justify-between font-black text-rose-900">
                <span>
                  {defenderOfficer.emoji} {defenderOfficer.name}
                </span>
                <span className="text-xs">武 {defenderOfficer.war}</span>
              </div>
              <div className="mt-2 h-3.5 bg-slate-200 rounded-full overflow-hidden">
                <div
                  className="h-full bg-rose-500 transition-all duration-300"
                  style={{ width: `${defHp}%` }}
                />
              </div>
              <div className="text-right text-xs font-black text-rose-700 mt-1">氣勢 {defHp}%</div>
            </div>
          </div>

          <div className="rounded-xl bg-amber-50 border border-amber-300 px-3 py-2 text-center text-xs sm:text-sm font-black text-amber-900">
            {roundLog}
          </div>

          {!stance ? (
            <div className="space-y-2">
              <div className="text-center text-sm font-black text-slate-700">
                步驟一：選擇本回合招式
              </div>
              <div className="grid grid-cols-3 gap-2.5">
                <button
                  type="button"
                  onClick={() => setStance('attack')}
                  className="btn-3d bg-rose-500 hover:bg-rose-400 text-white rounded-2xl p-3 font-black cursor-pointer"
                >
                  <div className="text-2xl">⚔️</div>
                  <div className="text-sm">猛攻</div>
                  <div className="text-[11px] font-bold text-rose-100">高攻擊・均衡</div>
                </button>
                <button
                  type="button"
                  onClick={() => setStance('guard')}
                  className="btn-3d bg-sky-500 hover:bg-sky-400 text-white rounded-2xl p-3 font-black cursor-pointer"
                >
                  <div className="text-2xl">🛡️</div>
                  <div className="text-sm">穩守</div>
                  <div className="text-[11px] font-bold text-sky-100">大幅減少受傷</div>
                </button>
                <button
                  type="button"
                  onClick={() => setStance('charge')}
                  className="btn-3d bg-amber-500 hover:bg-amber-400 text-white rounded-2xl p-3 font-black cursor-pointer"
                >
                  <div className="text-2xl">✨</div>
                  <div className="text-sm">蓄力必殺</div>
                  <div className="text-[11px] font-bold text-amber-100">最強爆發威力</div>
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="bg-indigo-50 border-2 border-indigo-300 rounded-2xl p-3.5 text-center">
                <div className="text-base sm:text-lg font-black text-slate-900">{curQ.prompt}</div>
              </div>

              {isLocked && (
                <div className="rounded-xl bg-rose-100 border-2 border-rose-400 p-2.5 text-center text-sm font-black text-rose-800">
                  ⏳ 答錯了！請再仔細看看題目，{lockSec} 秒後可重新作答…
                </div>
              )}

              <div className="grid grid-cols-2 gap-2.5">
                {curQ.options.map((opt, idx) => (
                  <button
                    key={`${opt.label}-${idx}`}
                    type="button"
                    disabled={isLocked}
                    onClick={() => handleAnswer(opt.correct)}
                    className={`rounded-2xl border-2 py-3 px-3 text-base font-black transition cursor-pointer ${
                      isLocked
                        ? 'bg-slate-200 border-slate-300 text-slate-400 cursor-not-allowed'
                        : 'bg-white hover:bg-indigo-50 border-indigo-300 text-slate-900'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
