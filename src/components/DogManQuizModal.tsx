import { useCallback, useEffect, useState } from 'react';
import {
  DOG_MAN_TROPHIES,
  pickDogManRoundQuestions,
  type DogManMode,
  type DogManTrophyDef,
  type ShuffledDogManQuestion,
} from '../data/dogman_questions';
import { playSFX } from '../engine/audioEngine';
import { useWrongAnswerLock } from '../hooks/useWrongAnswerLock';
import type { GameState } from '../types/game';
import { ModalFrame, ModalHeader } from './ModalFrame';

export interface DogManRoundResult {
  mode: DogManMode;
  coinsEarned: number;
  correctCount: number;
  mistakes: number;
  maxCombo: number;
  questionIds: number[];
  newlyUnlockedTrophies: DogManTrophyDef[];
}

interface DogManQuizModalProps {
  state: GameState;
  onFinishRound: (result: DogManRoundResult) => void;
  onClose: () => void;
}

const MODE_META: Record<
  DogManMode,
  {
    title: string;
    subtitle: string;
    badge: string;
    coinPerQ: number;
    comboBonus: number;
    perfectBonus: number;
    btnClass: string;
  }
> = {
  level1: {
    title: 'Level 1 (Easy)',
    subtitle: 'Questions #1–40 · Characters & Basics',
    badge: '⭐ EASY',
    coinPerQ: 12,
    comboBonus: 3,
    perfectBonus: 80,
    btnClass: 'bg-emerald-500 hover:bg-emerald-400 border-emerald-300 text-white',
  },
  level2: {
    title: 'Level 2 (Medium)',
    subtitle: 'Questions #41–80 · Plot & Supa Buddies',
    badge: '🔥 MEDIUM',
    coinPerQ: 18,
    comboBonus: 5,
    perfectBonus: 120,
    btnClass: 'bg-sky-600 hover:bg-sky-500 border-sky-300 text-white',
  },
  level3: {
    title: 'Level 3 (Hard)',
    subtitle: 'Questions #81–120 · Books 8–12 & Literary Puns',
    badge: '⚡ HARD',
    coinPerQ: 26,
    comboBonus: 8,
    perfectBonus: 180,
    btnClass: 'bg-orange-600 hover:bg-orange-500 border-yellow-300 text-white',
  },
  mixed: {
    title: 'All Mixed (綜合挑戰)',
    subtitle: 'Random 10 from all 120 Dog Man questions!',
    badge: '🌈 MIXED',
    coinPerQ: 22,
    comboBonus: 6,
    perfectBonus: 150,
    btnClass: 'bg-indigo-600 hover:bg-indigo-500 border-amber-300 text-white',
  },
};

function speakEnglishText(text: string, soundOn: boolean): void {
  if (!soundOn || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    const voices = window.speechSynthesis.getVoices();
    const enVoice =
      voices.find((v) => /en[-_]US/i.test(v.lang)) ||
      voices.find((v) => /en[-_]GB/i.test(v.lang)) ||
      voices.find((v) => /^en/i.test(v.lang)) ||
      null;
    if (enVoice) u.voice = enVoice;
    u.lang = 'en-US';
    u.rate = 0.92;
    window.speechSynthesis.speak(u);
  } catch {
    // ignore speech errors
  }
}

export function DogManQuizModal({ state, onFinishRound, onClose }: DogManQuizModalProps) {
  const [stage, setStage] = useState<'lobby' | 'playing' | 'summary'>('lobby');
  const [mode, setMode] = useState<DogManMode>('level1');
  const [questions, setQuestions] = useState<ShuffledDogManQuestion[]>([]);
  const [idx, setIdx] = useState(0);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [roundCoins, setRoundCoins] = useState(0);
  const [answeredCorrect, setAnsweredCorrect] = useState(false);
  const [selectedWrongIdx, setSelectedWrongIdx] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [summaryData, setSummaryData] = useState<DogManRoundResult | null>(null);

  const { lockSec, isLocked, triggerLock, resetLock } = useWrongAnswerLock(10);

  const currentQ = questions[idx];
  const prevTotalCorrect = state.dogManTotalCorrect ?? 0;

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        try {
          window.speechSynthesis.cancel();
        } catch {
          // ignore
        }
      }
    };
  }, []);

  const startRound = useCallback(
    (chosenMode: DogManMode) => {
      resetLock();
      const roundQs = pickDogManRoundQuestions(chosenMode, state.dogManRecentIds ?? [], 10);
      setMode(chosenMode);
      setQuestions(roundQs);
      setIdx(0);
      setCombo(0);
      setMaxCombo(0);
      setMistakes(0);
      setRoundCoins(0);
      setAnsweredCorrect(false);
      setSelectedWrongIdx(null);
      setFeedback(null);
      setSummaryData(null);
      setStage('playing');
      playSFX('magic', state.soundOn);
    },
    [resetLock, state.dogManRecentIds, state.soundOn]
  );

  const handlePickOption = (optIdx: number) => {
    if (!currentQ || answeredCorrect || isLocked) return;
    const meta = MODE_META[mode];

    if (optIdx === currentQ.correctIdx) {
      const nextCombo = combo + 1;
      const nextMaxCombo = Math.max(maxCombo, nextCombo);
      const comboAdd = nextCombo >= 2 ? (nextCombo - 1) * meta.comboBonus : 0;
      const earnedHere = meta.coinPerQ + comboAdd;
      const nextRoundCoins = roundCoins + earnedHere;

      setAnsweredCorrect(true);
      setSelectedWrongIdx(null);
      setCombo(nextCombo);
      setMaxCombo(nextMaxCombo);
      setRoundCoins(nextRoundCoins);
      setFeedback({
        kind: 'ok',
        text:
          comboAdd > 0
            ? `🎉 Supa Correct! +🪙 ${earnedHere} (Combo ×${nextCombo} +${comboAdd}!)`
            : `🎉 Supa Correct! +🪙 ${earnedHere}!`,
      });
      playSFX('correct', state.soundOn);

      const isLast = idx + 1 >= questions.length;
      window.setTimeout(() => {
        if (isLast) {
          const perfectAdd = mistakes === 0 ? meta.perfectBonus : 0;
          const totalCoins = nextRoundCoins + perfectAdd;
          const newTotalCorrect = prevTotalCorrect + questions.length;
          const newlyUnlocked = DOG_MAN_TROPHIES.filter(
            (t) => prevTotalCorrect < t.reqCorrect && newTotalCorrect >= t.reqCorrect
          );
          const result: DogManRoundResult = {
            mode,
            coinsEarned: totalCoins,
            correctCount: questions.length,
            mistakes,
            maxCombo: nextMaxCombo,
            questionIds: questions.map((q) => q.id),
            newlyUnlockedTrophies: newlyUnlocked,
          };
          setSummaryData(result);
          setStage('summary');
          playSFX('win', state.soundOn);
          onFinishRound(result);
        } else {
          setIdx((i) => i + 1);
          setAnsweredCorrect(false);
          setSelectedWrongIdx(null);
          setFeedback(null);
        }
      }, 850);
    } else {
      playSFX('bonk', state.soundOn);
      setCombo(0);
      setMistakes((m) => m + 1);
      setSelectedWrongIdx(optIdx);
      setFeedback({
        kind: 'err',
        text: 'Oops! Read the question carefully and try again after the 10-second cooldown!',
      });
      triggerLock();
    }
  };

  return (
    <ModalFrame maxWidthClass="max-w-2xl">
      <ModalHeader
        bgClass="bg-gradient-to-r from-blue-700 via-orange-500 to-amber-500"
        title="🐶 Dog Man 漫畫書店 · Dog Man Comic Club"
        onClose={onClose}
        disableClose={isLocked}
      />

      <div className="p-4 sm:p-5 overflow-y-auto nice-scroll bg-amber-50/60 space-y-4">
        {/* Top Comic Status Ribbon */}
        <div className="flex flex-wrap items-center justify-between gap-2 bg-white border-2 border-blue-300 rounded-2xl px-3.5 py-2.5 shadow-sm">
          <div className="flex items-center gap-2 text-xs sm:text-sm font-black text-blue-950">
            <span>📚 累積答對：{prevTotalCorrect} 題</span>
            <span className="rounded-full bg-sky-100 border border-sky-300 px-2.5 py-0.5 text-[11px] text-sky-900">
              🛡️ 思考保護罩生效中
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            {DOG_MAN_TROPHIES.map((t) => {
              const unlocked = prevTotalCorrect >= t.reqCorrect;
              return (
                <span
                  key={t.id}
                  title={`${t.name}（需答對 ${t.reqCorrect} 題）`}
                  className={`rounded-xl px-2 py-0.5 text-[11px] font-black border ${
                    unlocked
                      ? 'bg-yellow-200 border-amber-500 text-amber-950'
                      : 'bg-slate-100 border-slate-200 text-slate-400'
                  }`}
                >
                  {t.icon} {t.reqCorrect}
                </span>
              );
            })}
          </div>
        </div>

        {/* ===== STAGE 1: LOBBY ===== */}
        {stage === 'lobby' && (
          <div className="space-y-4">
            <div className="bg-gradient-to-br from-blue-600 to-sky-500 text-white rounded-3xl p-4 sm:p-5 border-4 border-yellow-300 shadow-lg text-center space-y-1.5">
              <div className="text-3xl sm:text-4xl">🐶📘💥</div>
              <h3 className="text-lg sm:text-2xl font-black tracking-wide">
                Welcome to the Dog Man Comic Club!
              </h3>
              <p className="text-xs sm:text-sm font-bold text-yellow-100">
                Choose a difficulty below to play a 10-question English Dog Man quiz! Options shuffle every time.
                Earn coins, Combo bonuses, Perfect bonuses, and Dog Man Trophies for your home!
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {(Object.keys(MODE_META) as DogManMode[]).map((mKey) => {
                const m = MODE_META[mKey];
                return (
                  <button
                    key={mKey}
                    id={`dogman-mode-${mKey}`}
                    type="button"
                    onClick={() => startRound(mKey)}
                    className={`btn-3d rounded-2xl border-2 p-4 text-left cursor-pointer shadow ${m.btnClass}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-base sm:text-lg font-black">{m.title}</span>
                      <span className="rounded-lg bg-black/20 px-2 py-0.5 text-[10px] font-black">
                        {m.badge}
                      </span>
                    </div>
                    <div className="text-xs font-bold opacity-95 mt-1">{m.subtitle}</div>
                    <div className="mt-2.5 flex flex-wrap gap-1.5 text-[11px] font-black">
                      <span className="rounded-lg bg-white/20 px-2 py-0.5">🪙 {m.coinPerQ}/Q</span>
                      <span className="rounded-lg bg-white/20 px-2 py-0.5">
                        🔥 Combo +{m.comboBonus}
                      </span>
                      <span className="rounded-lg bg-yellow-300/90 text-slate-900 px-2 py-0.5">
                        🌟 Perfect +{m.perfectBonus}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Trophy Showcase Preview */}
            <div className="bg-white border-2 border-amber-300 rounded-2xl p-3.5 space-y-2">
              <div className="text-xs font-black text-amber-900">
                🏆 Dog Man 漫畫獎盃（解鎖後自動擺放於自家住處展示！）
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {DOG_MAN_TROPHIES.map((t) => {
                  const unlocked = prevTotalCorrect >= t.reqCorrect;
                  const remain = Math.max(0, t.reqCorrect - prevTotalCorrect);
                  return (
                    <div
                      key={t.id}
                      className={`rounded-xl border-2 p-2.5 text-center ${
                        unlocked ? t.colorClass : 'bg-slate-50 border-slate-200 text-slate-400'
                      }`}
                    >
                      <div className="text-2xl">{unlocked ? t.icon : '🔒'}</div>
                      <div className="text-xs font-black mt-0.5">{t.name}</div>
                      <div className="text-[10px] font-bold mt-0.5">
                        {unlocked ? '✅ 已解鎖（已展示於家中）' : `再答對 ${remain} 題解鎖`}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* ===== STAGE 2: PLAYING ===== */}
        {stage === 'playing' && currentQ && (
          <div className="space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-black">
              <div className="flex items-center gap-2">
                <span className="rounded-xl bg-blue-600 text-white px-3 py-1">
                  Question {idx + 1} / {questions.length}
                </span>
                <span className="rounded-xl bg-amber-200 text-amber-950 px-2.5 py-1">
                  Level {currentQ.level} · #{currentQ.id}
                </span>
                {combo >= 2 && (
                  <span className="rounded-xl bg-orange-500 text-white px-2.5 py-1 animate-pulse">
                    🔥 Combo ×{combo}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2">
                <span className="rounded-xl bg-emerald-100 border border-emerald-400 text-emerald-900 px-2.5 py-1">
                  本回合 🪙 +{roundCoins}
                </span>
                <button
                  type="button"
                  onClick={() => speakEnglishText(currentQ.q, state.soundOn)}
                  className="btn-3d rounded-xl bg-sky-600 hover:bg-sky-500 text-white px-3 py-1 text-xs font-black cursor-pointer"
                >
                  🔊 Read Aloud
                </button>
              </div>
            </div>

            {/* Progress Bar */}
            <div className="w-full h-2.5 bg-slate-200 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-blue-500 via-orange-400 to-yellow-400 transition-all duration-300"
                style={{ width: `${((idx + (answeredCorrect ? 1 : 0)) / questions.length) * 100}%` }}
              />
            </div>

            {/* Question Card */}
            <div className="bg-white border-4 border-blue-500 rounded-3xl p-4 sm:p-5 shadow-md">
              <p
                id="dogman-question-text"
                className="text-base sm:text-xl font-black text-slate-900 leading-snug"
              >
                {currentQ.q}
              </p>
            </div>

            {/* 10-Second Wrong Answer Lock Banner */}
            {isLocked && (
              <div
                id="dogman-lock-banner"
                className="rounded-2xl border-2 border-rose-400 bg-rose-50 px-4 py-3 text-center text-xs sm:text-sm font-black text-rose-800"
              >
                ⏳ Oops! Read carefully and try again in <span className="text-lg text-rose-600">{lockSec}s</span>...
                <div className="text-[11px] font-bold text-rose-700 mt-0.5">
                  答錯了！請再仔細看看題目，{lockSec} 秒後可重新作答（思考保護罩生效中 🛡️）
                </div>
              </div>
            )}

            {/* Feedback Banner */}
            {feedback && !isLocked && (
              <div
                className={`rounded-2xl border-2 px-4 py-2.5 text-center text-xs sm:text-sm font-black ${
                  feedback.kind === 'ok'
                    ? 'bg-emerald-50 border-emerald-400 text-emerald-900'
                    : 'bg-rose-50 border-rose-300 text-rose-800'
                }`}
              >
                {feedback.text}
              </div>
            )}

            {/* 4 Shuffled Options */}
            <div className="grid grid-cols-1 gap-2.5">
              {currentQ.options.map((optText, oIdx) => {
                const letter = ['A', 'B', 'C', 'D'][oIdx];
                const isCorrectHighlight = answeredCorrect && oIdx === currentQ.correctIdx;
                const isWrongPick = selectedWrongIdx === oIdx;
                const disabled = answeredCorrect || isLocked;
                return (
                  <button
                    key={`${currentQ.id}-${oIdx}`}
                    id={`dogman-opt-${oIdx}`}
                    type="button"
                    disabled={disabled}
                    onClick={() => handlePickOption(oIdx)}
                    className={`w-full text-left rounded-2xl border-2 px-4 py-3 text-sm sm:text-base font-black transition flex items-center gap-3 ${
                      isCorrectHighlight
                        ? 'bg-emerald-500 border-emerald-300 text-white shadow-md'
                        : isLocked
                          ? 'bg-slate-200 border-slate-300 text-slate-400 opacity-70 cursor-not-allowed'
                          : isWrongPick
                            ? 'bg-rose-100 border-rose-400 text-rose-800 cursor-pointer'
                            : 'btn-3d bg-white hover:bg-blue-50 border-blue-300 text-slate-900 cursor-pointer'
                    }`}
                  >
                    <span
                      className={`w-7 h-7 rounded-xl flex items-center justify-center text-xs font-black shrink-0 ${
                        isCorrectHighlight
                          ? 'bg-white text-emerald-700'
                          : isLocked
                            ? 'bg-slate-300 text-slate-500'
                            : 'bg-blue-600 text-white'
                      }`}
                    >
                      {letter}
                    </span>
                    <span className="leading-snug">{optText}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* ===== STAGE 3: SUMMARY ===== */}
        {stage === 'summary' && summaryData && (
          <div className="bg-white border-4 border-amber-400 rounded-3xl p-5 text-center space-y-4 shadow-xl">
            <div className="text-5xl">{summaryData.mistakes === 0 ? '🏆🐶✨' : '🎉🐶📘'}</div>
            <div>
              <h3 className="text-xl sm:text-2xl font-black text-blue-950">
                {summaryData.mistakes === 0
                  ? 'SUPA PERFECT 10/10! (無失誤滿分！)'
                  : 'Comic Club Round Complete!'}
              </h3>
              <p className="text-xs sm:text-sm font-bold text-slate-600 mt-1">
                {MODE_META[summaryData.mode].title} · 完成全部 10 題英文挑戰！
              </p>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div className="rounded-2xl bg-amber-50 border-2 border-amber-300 p-3">
                <div className="text-xl font-black text-amber-800">🪙 +{summaryData.coinsEarned}</div>
                <div className="text-[11px] font-bold text-slate-600">獲得金幣</div>
              </div>
              <div className="rounded-2xl bg-orange-50 border-2 border-orange-300 p-3">
                <div className="text-xl font-black text-orange-700">🔥 ×{summaryData.maxCombo}</div>
                <div className="text-[11px] font-bold text-slate-600">最高連對</div>
              </div>
              <div className="rounded-2xl bg-emerald-50 border-2 border-emerald-300 p-3">
                <div className="text-xl font-black text-emerald-700">
                  {summaryData.mistakes === 0 ? '🌟 滿分！' : `${summaryData.mistakes} 次失誤`}
                </div>
                <div className="text-[11px] font-bold text-slate-600">
                  {summaryData.mistakes === 0
                    ? `滿分獎金 +${MODE_META[summaryData.mode].perfectBonus}`
                    : '下次挑戰無失誤！'}
                </div>
              </div>
            </div>

            {summaryData.newlyUnlockedTrophies.length > 0 && (
              <div className="rounded-2xl bg-yellow-100 border-2 border-yellow-500 p-3.5 space-y-1">
                <div className="text-sm font-black text-amber-950">
                  🎊 解鎖全新 Dog Man 漫畫獎盃！（已擺放於自家住處展示！）
                </div>
                {summaryData.newlyUnlockedTrophies.map((t) => (
                  <div key={t.id} className="text-base font-black text-orange-700">
                    {t.icon} {t.name} ({t.enName})
                  </div>
                ))}
              </div>
            )}

            <div className="flex flex-wrap justify-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => setStage('lobby')}
                className="btn-3d bg-blue-600 hover:bg-blue-500 text-white font-black px-5 py-2.5 rounded-2xl text-sm cursor-pointer"
              >
                🔄 換難度再玩一局
              </button>
              <button
                type="button"
                onClick={onClose}
                className="btn-3d bg-emerald-600 hover:bg-emerald-500 text-white font-black px-5 py-2.5 rounded-2xl text-sm cursor-pointer"
              >
                🚪 返回港澳城市
              </button>
            </div>
          </div>
        )}
      </div>
    </ModalFrame>
  );
}
