import { useCallback, useEffect, useState } from 'react';
import {
  CANADA_CITIES,
  pickCanadaMatchRound,
  type CanadaMatchMode,
  type CanadaMatchQuestion,
} from '../data/canadaCities';
import { playSFX } from '../engine/audioEngine';
import { useWrongAnswerLock } from '../hooks/useWrongAnswerLock';
import { ModalFrame, ModalHeader } from './ModalFrame';

export interface CanadaMatchRoundResult {
  mode: CanadaMatchMode;
  coinsEarned: number;
  correctCount: number;
  mistakes: number;
  maxCombo: number;
}

interface CanadaMatchModalProps {
  soundOn: boolean;
  onFinishRound: (result: CanadaMatchRoundResult) => void;
  onClose: () => void;
}

const MODE_INFO: Record<
  CanadaMatchMode,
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
  all_mix: {
    title: 'All Canada Mix',
    subtitle: 'GTA cities + major cities across all 13 provinces & territories',
    badge: '🍁 MIX',
    coinPerQ: 20,
    comboBonus: 5,
    perfectBonus: 120,
    btnClass: 'bg-red-600 hover:bg-red-500 border-red-300 text-white',
  },
  gta_focus: {
    title: 'Greater Toronto Area + Canada',
    subtitle: 'Markham, Mississauga, Vaughan, Oakville, Brampton & national cities',
    badge: '🏙️ GTA',
    coinPerQ: 18,
    comboBonus: 5,
    perfectBonus: 100,
    btnClass: 'bg-sky-600 hover:bg-sky-500 border-sky-300 text-white',
  },
  provinces_territories: {
    title: 'Provinces & Territories Tour',
    subtitle: 'Coast-to-coast capitals & cities across all 10 provinces + 3 territories',
    badge: '🗺️ TOUR',
    coinPerQ: 24,
    comboBonus: 6,
    perfectBonus: 150,
    btnClass: 'bg-emerald-600 hover:bg-emerald-500 border-emerald-300 text-white',
  },
};

function speakEnglishCity(text: string, soundOn: boolean): void {
  if (!soundOn || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    const voices = window.speechSynthesis.getVoices();
    const enVoice =
      voices.find((v) => /en[-_]CA/i.test(v.lang)) ||
      voices.find((v) => /en[-_]US/i.test(v.lang)) ||
      voices.find((v) => /^en/i.test(v.lang)) ||
      null;
    if (enVoice) u.voice = enVoice;
    u.lang = 'en-CA';
    u.rate = 0.92;
    window.speechSynthesis.speak(u);
  } catch {
    // ignore speech errors
  }
}

export function CanadaMatchModal({ soundOn, onFinishRound, onClose }: CanadaMatchModalProps) {
  const [stage, setStage] = useState<'lobby' | 'playing' | 'summary'>('lobby');
  const [mode, setMode] = useState<CanadaMatchMode>('all_mix');
  const [questions, setQuestions] = useState<CanadaMatchQuestion[]>([]);
  const [idx, setIdx] = useState(0);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [roundCoins, setRoundCoins] = useState(0);
  const [answeredCorrect, setAnsweredCorrect] = useState(false);
  const [selectedWrongIdx, setSelectedWrongIdx] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [summaryData, setSummaryData] = useState<CanadaMatchRoundResult | null>(null);

  const { lockSec, isLocked, triggerLock, resetLock } = useWrongAnswerLock(10);
  const currentQ = questions[idx];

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
    (chosenMode: CanadaMatchMode) => {
      resetLock();
      const roundQs = pickCanadaMatchRound(chosenMode, 10);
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
      playSFX('magic', soundOn);
      if (roundQs[0]) {
        speakEnglishCity(roundQs[0].city, soundOn);
      }
    },
    [resetLock, soundOn]
  );

  const handlePick = (optIdx: number) => {
    if (!currentQ || answeredCorrect || isLocked) return;
    const meta = MODE_INFO[mode];

    if (optIdx === currentQ.correctIdx) {
      const nextCombo = combo + 1;
      const nextMaxCombo = Math.max(maxCombo, nextCombo);
      const comboAdd = nextCombo >= 2 ? (nextCombo - 1) * meta.comboBonus : 0;
      const earnedHere = meta.coinPerQ + comboAdd;
      const nextRoundCoins = roundCoins + earnedHere;
      const prov = currentQ.options[currentQ.correctIdx];

      setAnsweredCorrect(true);
      setSelectedWrongIdx(null);
      setCombo(nextCombo);
      setMaxCombo(nextMaxCombo);
      setRoundCoins(nextRoundCoins);
      setFeedback({
        kind: 'ok',
        text: `🎉 Correct! ${currentQ.city} is in ${prov.name} (${prov.code})! +🪙 ${earnedHere}`,
      });
      playSFX('correct', soundOn);

      const isLast = idx + 1 >= questions.length;
      window.setTimeout(() => {
        if (isLast) {
          const perfectAdd = mistakes === 0 ? meta.perfectBonus : 0;
          const totalCoins = nextRoundCoins + perfectAdd;
          const result: CanadaMatchRoundResult = {
            mode,
            coinsEarned: totalCoins,
            correctCount: questions.length,
            mistakes,
            maxCombo: nextMaxCombo,
          };
          setSummaryData(result);
          setStage('summary');
          playSFX('win', soundOn);
          onFinishRound(result);
        } else {
          const nextQ = questions[idx + 1];
          setIdx((i) => i + 1);
          setAnsweredCorrect(false);
          setSelectedWrongIdx(null);
          setFeedback(null);
          if (nextQ) speakEnglishCity(nextQ.city, soundOn);
        }
      }, 950);
    } else {
      playSFX('bonk', soundOn);
      setCombo(0);
      setMistakes((m) => m + 1);
      setSelectedWrongIdx(optIdx);
      setFeedback({
        kind: 'err',
        text: 'Oops! Think about Canada’s provinces & territories and try again after 10s!',
      });
      triggerLock();
    }
  };

  return (
    <ModalFrame maxWidthClass="max-w-2xl">
      <ModalHeader
        bgClass="bg-gradient-to-r from-red-700 via-rose-600 to-red-700"
        title="🍁 加拿大城市配對館 · Canada City Match (EN)"
        onClose={onClose}
        disableClose={isLocked}
      />

      <div className="p-4 sm:p-5 overflow-y-auto nice-scroll bg-rose-50/50 space-y-4">
        {/* Top Ribbon */}
        <div className="flex flex-wrap items-center justify-between gap-2 bg-white border-2 border-red-300 rounded-2xl px-3.5 py-2 shadow-sm text-xs font-black text-red-950">
          <span>🍁 收錄 {CANADA_CITIES.length} 座加拿大城市（含 24 座 Greater Toronto Area 城市及全國 13 省／區）</span>
          <span className="rounded-full bg-sky-100 border border-sky-300 px-2.5 py-0.5 text-[11px] text-sky-900">
            🛡️ 思考保護罩生效中
          </span>
        </div>

        {/* STAGE 1: LOBBY */}
        {stage === 'lobby' && (
          <div className="space-y-4">
            <div className="bg-gradient-to-br from-red-600 to-rose-500 text-white rounded-3xl p-4 sm:p-5 border-4 border-white shadow-lg text-center space-y-1.5">
              <div className="text-3xl sm:text-4xl">🍁🏙️🇨🇦</div>
              <h3 className="text-lg sm:text-2xl font-black tracking-wide">
                Match Canadian Cities to Provinces & Territories!
              </h3>
              <p className="text-xs sm:text-sm font-bold text-rose-100">
                Read the Canadian city name in English and pick the right Province or Territory out of 3 choices!
                10 questions per round · 10-second anti-guess lock.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3">
              {(Object.keys(MODE_INFO) as CanadaMatchMode[]).map((mKey) => {
                const m = MODE_INFO[mKey];
                return (
                  <button
                    key={mKey}
                    id={`canada-mode-${mKey}`}
                    type="button"
                    onClick={() => startRound(mKey)}
                    className={`btn-3d rounded-2xl border-2 p-4 text-left cursor-pointer shadow ${m.btnClass}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-base sm:text-lg font-black">{m.title}</span>
                      <span className="rounded-lg bg-black/20 px-2.5 py-0.5 text-[11px] font-black">
                        {m.badge}
                      </span>
                    </div>
                    <div className="text-xs font-bold opacity-95 mt-1">{m.subtitle}</div>
                    <div className="mt-2 flex flex-wrap gap-1.5 text-[11px] font-black">
                      <span className="rounded-lg bg-white/20 px-2 py-0.5">🪙 {m.coinPerQ}/Q</span>
                      <span className="rounded-lg bg-white/20 px-2 py-0.5">🔥 Combo +{m.comboBonus}</span>
                      <span className="rounded-lg bg-yellow-300/90 text-slate-900 px-2 py-0.5">
                        🌟 Perfect +{m.perfectBonus}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* STAGE 2: PLAYING */}
        {stage === 'playing' && currentQ && (
          <div className="space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-black">
              <div className="flex items-center gap-2">
                <span className="rounded-xl bg-red-600 text-white px-3 py-1">
                  City {idx + 1} / {questions.length}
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
                  onClick={() => speakEnglishCity(currentQ.city, soundOn)}
                  className="btn-3d rounded-xl bg-sky-600 hover:bg-sky-500 text-white px-3 py-1 text-xs font-black cursor-pointer"
                >
                  🔊 Read City
                </button>
              </div>
            </div>

            {/* Progress */}
            <div className="w-full h-2.5 bg-slate-200 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-red-500 via-rose-400 to-amber-400 transition-all duration-300"
                style={{ width: `${((idx + (answeredCorrect ? 1 : 0)) / questions.length) * 100}%` }}
              />
            </div>

            {/* City Prompt Card */}
            <div className="bg-white border-4 border-red-500 rounded-3xl p-5 text-center space-y-2 shadow-md">
              <div className="text-xs sm:text-sm font-black text-slate-500">
                Which Canadian Province or Territory is this city in?
              </div>
              <div
                id="canada-city-name"
                className="text-3xl sm:text-4xl font-black text-red-950 tracking-wide"
              >
                🇨🇦 {currentQ.city}
              </div>
              {currentQ.hint && (
                <div className="text-xs font-bold text-slate-500">💡 Clue: {currentQ.hint}</div>
              )}
            </div>

            {/* 10s Wrong-Answer Lock Banner */}
            {isLocked && (
              <div
                id="canada-lock-banner"
                className="rounded-2xl border-2 border-rose-400 bg-rose-50 px-4 py-3 text-center text-xs sm:text-sm font-black text-rose-800"
              >
                ⏳ Oops! Try again in <span className="text-lg text-rose-600">{lockSec}s</span>...
                <div className="text-[11px] font-bold text-rose-700 mt-0.5">
                  答錯了！請再想想看這座城市位於加拿大哪個省／區，{lockSec} 秒後可重新作答 🛡️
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

            {/* 3 Province / Territory Options */}
            <div className="grid grid-cols-1 gap-2.5">
              {currentQ.options.map((prov, oIdx) => {
                const letter = ['A', 'B', 'C'][oIdx];
                const isCorrectHighlight = answeredCorrect && oIdx === currentQ.correctIdx;
                const isWrongPick = selectedWrongIdx === oIdx;
                const disabled = answeredCorrect || isLocked;
                return (
                  <button
                    key={`${currentQ.city}-${prov.code}`}
                    id={`canada-opt-${oIdx}`}
                    data-correct={oIdx === currentQ.correctIdx ? 'true' : 'false'}
                    type="button"
                    disabled={disabled}
                    onClick={() => handlePick(oIdx)}
                    className={`w-full text-left rounded-2xl border-2 px-4 py-3.5 text-base sm:text-lg font-black transition flex items-center justify-between gap-3 ${
                      isCorrectHighlight
                        ? 'bg-emerald-500 border-emerald-300 text-white shadow-md'
                        : isLocked
                          ? 'bg-slate-200 border-slate-300 text-slate-400 opacity-70 cursor-not-allowed'
                          : isWrongPick
                            ? 'bg-rose-100 border-rose-400 text-rose-800 cursor-pointer'
                            : 'btn-3d bg-white hover:bg-red-50 border-red-300 text-slate-900 cursor-pointer'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className={`w-8 h-8 rounded-xl flex items-center justify-center text-xs font-black shrink-0 ${
                          isCorrectHighlight
                            ? 'bg-white text-emerald-700'
                            : isLocked
                              ? 'bg-slate-300 text-slate-500'
                              : 'bg-red-600 text-white'
                        }`}
                      >
                        {letter}
                      </span>
                      <div>
                        <div>{prov.name}</div>
                        <div className="text-[11px] font-bold opacity-75">
                          {prov.kind} · {prov.code}
                        </div>
                      </div>
                    </div>
                    <span className="text-xs font-black opacity-75">{prov.zhName}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* STAGE 3: SUMMARY */}
        {stage === 'summary' && summaryData && (
          <div className="bg-white border-4 border-red-400 rounded-3xl p-5 text-center space-y-4 shadow-xl">
            <div className="text-5xl">{summaryData.mistakes === 0 ? '🏆🍁✨' : '🎉🍁🇨🇦'}</div>
            <div>
              <h3 className="text-xl sm:text-2xl font-black text-red-950">
                {summaryData.mistakes === 0
                  ? 'PERFECT 10/10! Canada Geography Pro!'
                  : 'Canada City Match Complete!'}
              </h3>
              <p className="text-xs sm:text-sm font-bold text-slate-600 mt-1">
                {MODE_INFO[summaryData.mode].title} · 完成 10 座加拿大城市配對！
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
                    ? `滿分獎金 +${MODE_INFO[summaryData.mode].perfectBonus}`
                    : '下次挑戰全對！'}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap justify-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => setStage('lobby')}
                className="btn-3d bg-red-600 hover:bg-red-500 text-white font-black px-5 py-2.5 rounded-2xl text-sm cursor-pointer"
              >
                🔄 再玩一局
              </button>
              <button
                type="button"
                onClick={onClose}
                className="btn-3d bg-emerald-600 hover:bg-emerald-500 text-white font-black px-5 py-2.5 rounded-2xl text-sm cursor-pointer"
              >
                🚪 返回澳門半島
              </button>
            </div>
          </div>
        )}
      </div>
    </ModalFrame>
  );
}
