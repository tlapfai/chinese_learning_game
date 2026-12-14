import type { MissionCompletionSummary } from '../types/game';
import { ModalFrame } from './ModalFrame';

interface MissionCompleteModalProps {
  summary: MissionCompletionSummary;
  onOpenBank: () => void;
  onClose: () => void;
}

export function MissionCompleteModal({
  summary,
  onOpenBank,
  onClose,
}: MissionCompleteModalProps) {
  return (
    <ModalFrame>
      <div className="p-5 sm:p-6 text-center bg-gradient-to-b from-amber-50 to-white overflow-y-auto nice-scroll">
        <div className="text-5xl mb-2 animate-float">{summary.isPerfect ? '🏆🌟✨' : '🎉⭐'}</div>
        <h2 className="text-2xl font-black text-amber-900 mb-1">{summary.title}完成！</h2>

        {summary.isPerfect && (
          <div className="inline-block bg-yellow-200 border-2 border-yellow-500 text-yellow-900 text-xs font-black px-3 py-1 rounded-full mb-3">
            🌟 完美無錯通關！額外獲得 +50% 金幣獎勵
          </div>
        )}

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-w-md mx-auto my-3">
          <div className="bg-yellow-100 border-2 border-yellow-400 rounded-2xl p-2.5">
            <div className="text-xl font-black text-yellow-800">+{summary.starsEarned} ⭐</div>
            <div className="text-[11px] font-bold text-yellow-700">通關星星</div>
          </div>
          <div className="bg-orange-100 border-2 border-orange-400 rounded-2xl p-2.5">
            <div className="text-xl font-black text-orange-800">+{summary.totalCoinsWon} 🪙</div>
            <div className="text-[11px] font-bold text-orange-700">
              基本 {summary.baseCoins}
              {summary.perfectBonus ? ` + 完美 ${summary.perfectBonus}` : ''}
              {summary.careerBonus ? ` + 職業 ${summary.careerBonus}` : ''}
            </div>
          </div>
          <div className="col-span-2 sm:col-span-1 bg-emerald-100 border-2 border-emerald-400 rounded-2xl p-2.5">
            <div className="text-xl font-black text-emerald-800">+{summary.interestEarned} 🏦</div>
            <div className="text-[11px] font-bold text-emerald-700">
              銀行過關利息（{summary.interestRatePct}%）
            </div>
          </div>
        </div>

        {summary.newlyUnlockedCareer && (
          <div className="bg-indigo-100 border-2 border-indigo-400 text-indigo-900 rounded-2xl p-3 text-xs sm:text-sm font-black mb-2.5">
            💼 解鎖新職業：{summary.newlyUnlockedCareer.icon} {summary.newlyUnlockedCareer.name}（
            {summary.newlyUnlockedCareer.perk}）！
          </div>
        )}

        {summary.cashEvent && (
          <div
            className={`border-2 rounded-2xl p-3 text-xs sm:text-sm font-black mb-2.5 ${
              summary.cashEvent.kind === 'lucky_double'
                ? 'bg-emerald-100 border-emerald-400 text-emerald-900'
                : 'bg-rose-100 border-rose-400 text-rose-900'
            }`}
          >
            {summary.cashEvent.message}
          </div>
        )}

        {summary.accidentEvent && (
          <div className="bg-amber-100 border-2 border-amber-500 text-amber-950 rounded-2xl p-3 text-xs sm:text-sm font-black mb-2.5">
            {summary.accidentEvent.message}
          </div>
        )}

        <div className="flex flex-wrap justify-center gap-2.5 mt-4">
          <button
            type="button"
            onClick={onOpenBank}
            className="btn-3d bg-teal-600 hover:bg-teal-500 text-white font-black px-5 py-2.5 rounded-2xl text-sm cursor-pointer"
          >
            🏦 去銀行存錢
          </button>
          <button
            type="button"
            data-testid="mission-complete-close"
            onClick={onClose}
            className="btn-3d bg-amber-500 hover:bg-amber-400 text-white font-black px-7 py-2.5 rounded-2xl text-base cursor-pointer"
          >
            返回城市地圖 🗺️
          </button>
        </div>
      </div>
    </ModalFrame>
  );
}
