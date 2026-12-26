import { useCallback, useState } from 'react';
import { playSFX } from '../engine/audioEngine';
import { useWrongAnswerLock } from '../hooks/useWrongAnswerLock';
import { ModalFrame, ModalHeader } from './ModalFrame';

export type VenetianPrimeTier = 'easy_50' | 'mid_100' | 'master_150';

export interface VenetianPrimeRoundResult {
  tier: VenetianPrimeTier;
  coinsEarned: number;
  correctCount: number;
  mistakes: number;
  maxCombo: number;
}

interface VenetianPrimeModalProps {
  soundOn: boolean;
  onFinishRound: (result: VenetianPrimeRoundResult) => void;
  onClose: () => void;
}

export function isPrimeNumber(n: number): boolean {
  if (!Number.isInteger(n) || n < 2) return false;
  if (n === 2) return true;
  if (n % 2 === 0) return false;
  for (let d = 3; d * d <= n; d += 2) {
    if (n % d === 0) return false;
  }
  return true;
}

export function findSmallestFactor(n: number): number | null {
  if (!Number.isInteger(n) || n < 2) return null;
  for (let d = 2; d * d <= n; d++) {
    if (n % d === 0) return d;
  }
  return null;
}

export function explainPrimeNumber(n: number): string {
  if (n <= 1) {
    return `${n} 不是質數（質數必須大於 1，且只能被 1 和自己整除）。`;
  }
  const factor = findSmallestFactor(n);
  if (factor === null) {
    return `${n} 是質數！它只能被 1 和 ${n} 整除。`;
  }
  return `${n} 不是質數（合數），因為 ${n} = ${factor} × ${n / factor}！`;
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function pickVenetianPrimeRound(tier: VenetianPrimeTier, count = 10): number[] {
  const maxN = tier === 'easy_50' ? 50 : tier === 'mid_100' ? 100 : 150;
  const minN = tier === 'master_150' ? 1 : 2;
  const primes: number[] = [];
  const composites: number[] = [];
  for (let n = minN; n <= maxN; n++) {
    if (isPrimeNumber(n)) primes.push(n);
    else composites.push(n);
  }
  const primeTarget = Math.floor(count / 2);
  const compTarget = count - primeTarget;

  // Prefer tricky odd composites (like 51, 57, 87, 91, 111, 119, 121, 133, 143) half the time in higher tiers!
  const oddComposites = composites.filter((n) => n === 1 || n % 2 === 1);
  const evenComposites = composites.filter((n) => n > 1 && n % 2 === 0);
  const pickedPrimes = shuffle(primes).slice(0, primeTarget);

  let pickedComps: number[];
  if (tier === 'easy_50') {
    pickedComps = shuffle(composites).slice(0, compTarget);
  } else {
    const oddTake = Math.min(Math.ceil(compTarget * 0.7), oddComposites.length);
    const evenTake = compTarget - oddTake;
    pickedComps = [
      ...shuffle(oddComposites).slice(0, oddTake),
      ...shuffle(evenComposites).slice(0, evenTake),
    ];
  }
  return shuffle([...pickedPrimes, ...pickedComps]);
}

const TIER_META: Record<
  VenetianPrimeTier,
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
  easy_50: {
    title: '初級大廳（2 ～ 50）',
    subtitle: '認識基礎質數與合數，輕鬆暖身！',
    badge: '⭐ 2-50',
    coinPerQ: 16,
    comboBonus: 4,
    perfectBonus: 90,
    btnClass: 'bg-emerald-600 hover:bg-emerald-500 border-emerald-300 text-white',
  },
  mid_100: {
    title: '金光貴賓廳（2 ～ 100）',
    subtitle: '進階挑戰 100 以內質數（小心 51、57、87、91！）',
    badge: '🔥 2-100',
    coinPerQ: 22,
    comboBonus: 6,
    perfectBonus: 140,
    btnClass: 'bg-amber-600 hover:bg-amber-500 border-yellow-300 text-white',
  },
  master_150: {
    title: '威尼斯人至尊廳（1 ～ 150）',
    subtitle: '完整挑戰 150 以內所有數字（含 1、119、121、133、143 陷阱！）',
    badge: '👑 1-150',
    coinPerQ: 30,
    comboBonus: 8,
    perfectBonus: 200,
    btnClass: 'bg-gradient-to-r from-amber-700 via-yellow-600 to-amber-700 hover:brightness-110 border-yellow-300 text-white',
  },
};

export function VenetianPrimeModal({
  soundOn,
  onFinishRound,
  onClose,
}: VenetianPrimeModalProps) {
  const [stage, setStage] = useState<'lobby' | 'playing' | 'summary'>('lobby');
  const [tier, setTier] = useState<VenetianPrimeTier>('master_150');
  const [numbers, setNumbers] = useState<number[]>([]);
  const [idx, setIdx] = useState(0);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [roundCoins, setRoundCoins] = useState(0);
  const [answeredCorrect, setAnsweredCorrect] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [summaryData, setSummaryData] = useState<VenetianPrimeRoundResult | null>(null);

  const { lockSec, isLocked, triggerLock, resetLock } = useWrongAnswerLock(10);
  const currentNum = numbers[idx];

  const startRound = useCallback(
    (chosenTier: VenetianPrimeTier) => {
      resetLock();
      const roundNums = pickVenetianPrimeRound(chosenTier, 10);
      setTier(chosenTier);
      setNumbers(roundNums);
      setIdx(0);
      setCombo(0);
      setMaxCombo(0);
      setMistakes(0);
      setRoundCoins(0);
      setAnsweredCorrect(false);
      setFeedback(null);
      setSummaryData(null);
      setStage('playing');
      playSFX('magic', soundOn);
    },
    [resetLock, soundOn]
  );

  const handleJudge = (guessPrime: boolean) => {
    if (currentNum === undefined || answeredCorrect || isLocked) return;
    const actualPrime = isPrimeNumber(currentNum);
    const meta = TIER_META[tier];

    if (guessPrime === actualPrime) {
      const nextCombo = combo + 1;
      const nextMaxCombo = Math.max(maxCombo, nextCombo);
      const comboAdd = nextCombo >= 2 ? (nextCombo - 1) * meta.comboBonus : 0;
      const earnedHere = meta.coinPerQ + comboAdd;
      const nextRoundCoins = roundCoins + earnedHere;

      setAnsweredCorrect(true);
      setCombo(nextCombo);
      setMaxCombo(nextMaxCombo);
      setRoundCoins(nextRoundCoins);
      setFeedback({
        kind: 'ok',
        text: `🎉 答對了！${explainPrimeNumber(currentNum)}（+🪙 ${earnedHere}）`,
      });
      playSFX('correct', soundOn);

      const isLast = idx + 1 >= numbers.length;
      window.setTimeout(() => {
        if (isLast) {
          const perfectAdd = mistakes === 0 ? meta.perfectBonus : 0;
          const totalCoins = nextRoundCoins + perfectAdd;
          const result: VenetianPrimeRoundResult = {
            tier,
            coinsEarned: totalCoins,
            correctCount: numbers.length,
            mistakes,
            maxCombo: nextMaxCombo,
          };
          setSummaryData(result);
          setStage('summary');
          playSFX('win', soundOn);
          onFinishRound(result);
        } else {
          setIdx((i) => i + 1);
          setAnsweredCorrect(false);
          setFeedback(null);
        }
      }, 1050);
    } else {
      playSFX('bonk', soundOn);
      setCombo(0);
      setMistakes((m) => m + 1);
      setFeedback({
        kind: 'err',
        text: '💡 數學小提示：想想看它是不是偶數？各位數加起來能不能被 3 整除？還是能被 5、7、11 整除？（10 秒後再試！）',
      });
      triggerLock();
    }
  };

  return (
    <ModalFrame maxWidthClass="max-w-2xl">
      <ModalHeader
        bgClass="bg-gradient-to-r from-amber-800 via-yellow-600 to-amber-700"
        title="🏛️ 威尼斯人賭場 · 150 以內質數智慧挑戰"
        onClose={onClose}
        disableClose={isLocked}
      />

      <div className="p-4 sm:p-5 overflow-y-auto nice-scroll bg-amber-50/70 space-y-4">
        {/* Top Ribbon */}
        <div className="flex flex-wrap items-center justify-between gap-2 bg-white border-2 border-amber-400 rounded-2xl px-3.5 py-2 shadow-sm text-xs font-black text-amber-950">
          <span>🔢 澳門路氹數學大廳：判斷 150 以內數字是否質數（兒童友善純益智贏金幣！）</span>
          <span className="rounded-full bg-sky-100 border border-sky-300 px-2.5 py-0.5 text-[11px] text-sky-900">
            🛡️ 思考保護罩生效中
          </span>
        </div>

        {/* STAGE 1: LOBBY */}
        {stage === 'lobby' && (
          <div className="space-y-4">
            <div className="bg-gradient-to-br from-amber-700 via-yellow-600 to-sky-800 text-white rounded-3xl p-4 sm:p-5 border-4 border-yellow-300 shadow-lg text-center space-y-1.5">
              <div className="text-3xl sm:text-4xl">🏛️🛶🔢✨</div>
              <h3 className="text-lg sm:text-2xl font-black tracking-wide">
                威尼斯人「150 以內質數」大挑戰！
              </h3>
              <p className="text-xs sm:text-sm font-bold text-amber-100">
                什麼是質數（Prime Number）？大於 1、且只能被「1」和「自己」整除的自然數！
                每局 10 題，答對贏取豪華金幣，答錯鎖定 10 秒慢慢驗算！
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3">
              {(Object.keys(TIER_META) as VenetianPrimeTier[]).map((tKey) => {
                const m = TIER_META[tKey];
                return (
                  <button
                    key={tKey}
                    id={`venetian-tier-${tKey}`}
                    type="button"
                    onClick={() => startRound(tKey)}
                    className={`btn-3d rounded-2xl border-2 p-4 text-left cursor-pointer shadow ${m.btnClass}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-base sm:text-lg font-black">{m.title}</span>
                      <span className="rounded-lg bg-black/25 px-2.5 py-0.5 text-[11px] font-black">
                        {m.badge}
                      </span>
                    </div>
                    <div className="text-xs font-bold opacity-95 mt-1">{m.subtitle}</div>
                    <div className="mt-2 flex flex-wrap gap-1.5 text-[11px] font-black">
                      <span className="rounded-lg bg-white/20 px-2 py-0.5">🪙 {m.coinPerQ}/題</span>
                      <span className="rounded-lg bg-white/20 px-2 py-0.5">🔥 連對 +{m.comboBonus}</span>
                      <span className="rounded-lg bg-yellow-300/95 text-slate-900 px-2 py-0.5">
                        🌟 滿分獎金 +{m.perfectBonus}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* STAGE 2: PLAYING */}
        {stage === 'playing' && currentNum !== undefined && (
          <div className="space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-black">
              <div className="flex items-center gap-2">
                <span className="rounded-xl bg-amber-700 text-white px-3 py-1">
                  第 {idx + 1} / {numbers.length} 題
                </span>
                {combo >= 2 && (
                  <span className="rounded-xl bg-orange-500 text-white px-2.5 py-1 animate-pulse">
                    🔥 連對 ×{combo}
                  </span>
                )}
              </div>
              <span className="rounded-xl bg-emerald-100 border border-emerald-400 text-emerald-900 px-3 py-1">
                本回合 🪙 +{roundCoins}
              </span>
            </div>

            {/* Progress */}
            <div className="w-full h-2.5 bg-slate-200 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-amber-500 via-yellow-400 to-sky-500 transition-all duration-300"
                style={{ width: `${((idx + (answeredCorrect ? 1 : 0)) / numbers.length) * 100}%` }}
              />
            </div>

            {/* Number Showcase */}
            <div className="bg-white border-4 border-amber-400 rounded-3xl p-6 text-center space-y-2 shadow-md">
              <div className="text-xs sm:text-sm font-black text-amber-800">
                請判斷下面這個數字（150 以內）是不是質數？
              </div>
              <div
                id="venetian-prime-number"
                className="text-6xl sm:text-7xl font-black text-slate-900 tracking-wider tabular-nums"
              >
                {currentNum}
              </div>
              <div className="text-[11px] font-bold text-slate-500">
                小訣竅：檢查 2、3、5、7、11 是否能整除它！
              </div>
            </div>

            {/* 10s Wrong-Answer Lock Banner */}
            {isLocked && (
              <div
                id="venetian-lock-banner"
                className="rounded-2xl border-2 border-rose-400 bg-rose-50 px-4 py-3 text-center text-xs sm:text-sm font-black text-rose-800"
              >
                ⏳ 答錯了！請再仔細算一算，
                <span className="text-lg text-rose-600">{lockSec}</span> 秒後可重新作答…（思考保護罩生效中 🛡️）
              </div>
            )}

            {/* Feedback Banner */}
            {feedback && (
              <div
                className={`rounded-2xl border-2 px-4 py-2.5 text-center text-xs sm:text-sm font-black ${
                  feedback.kind === 'ok'
                    ? 'bg-emerald-50 border-emerald-400 text-emerald-900'
                    : 'bg-amber-50 border-amber-400 text-amber-900'
                }`}
              >
                {feedback.text}
              </div>
            )}

            {/* Two Big Decision Buttons */}
            <div className="grid grid-cols-2 gap-3">
              <button
                id="venetian-btn-prime"
                type="button"
                disabled={answeredCorrect || isLocked}
                onClick={() => handleJudge(true)}
                className={`rounded-2xl border-4 py-5 px-4 text-lg sm:text-xl font-black transition ${
                  answeredCorrect && isPrimeNumber(currentNum)
                    ? 'bg-emerald-500 border-emerald-300 text-white shadow-lg'
                    : isLocked
                      ? 'bg-slate-200 border-slate-300 text-slate-400 opacity-70 cursor-not-allowed'
                      : 'btn-3d bg-emerald-600 hover:bg-emerald-500 border-emerald-300 text-white cursor-pointer'
                }`}
              >
                ✅ 是質數
                <div className="text-xs font-bold opacity-90 mt-1">Prime Number</div>
              </button>

              <button
                id="venetian-btn-composite"
                type="button"
                disabled={answeredCorrect || isLocked}
                onClick={() => handleJudge(false)}
                className={`rounded-2xl border-4 py-5 px-4 text-lg sm:text-xl font-black transition ${
                  answeredCorrect && !isPrimeNumber(currentNum)
                    ? 'bg-emerald-500 border-emerald-300 text-white shadow-lg'
                    : isLocked
                      ? 'bg-slate-200 border-slate-300 text-slate-400 opacity-70 cursor-not-allowed'
                      : 'btn-3d bg-rose-600 hover:bg-rose-500 border-rose-300 text-white cursor-pointer'
                }`}
              >
                ❌ 不是質數
                <div className="text-xs font-bold opacity-90 mt-1">Not Prime / Composite</div>
              </button>
            </div>
          </div>
        )}

        {/* STAGE 3: SUMMARY */}
        {stage === 'summary' && summaryData && (
          <div className="bg-white border-4 border-amber-400 rounded-3xl p-5 text-center space-y-4 shadow-xl">
            <div className="text-5xl">{summaryData.mistakes === 0 ? '👑🔢✨' : '🎉🏛️🪙'}</div>
            <div>
              <h3 className="text-xl sm:text-2xl font-black text-amber-950">
                {summaryData.mistakes === 0
                  ? '威尼斯人數學滿分大師（10/10 全對！）'
                  : '威尼斯人質數挑戰完成！'}
              </h3>
              <p className="text-xs sm:text-sm font-bold text-slate-600 mt-1">
                {TIER_META[summaryData.tier].title} · 完成全部 10 題質數判斷！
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
                    ? `滿分獎金 +${TIER_META[summaryData.tier].perfectBonus}`
                    : '下次挑戰零失誤！'}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap justify-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => setStage('lobby')}
                className="btn-3d bg-amber-600 hover:bg-amber-500 text-white font-black px-5 py-2.5 rounded-2xl text-sm cursor-pointer"
              >
                🔄 換難度再挑戰
              </button>
              <button
                type="button"
                onClick={onClose}
                className="btn-3d bg-emerald-600 hover:bg-emerald-500 text-white font-black px-5 py-2.5 rounded-2xl text-sm cursor-pointer"
              >
                🚪 返回路氹城
              </button>
            </div>
          </div>
        )}
      </div>
    </ModalFrame>
  );
}
