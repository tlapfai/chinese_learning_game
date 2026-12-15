import type { MissionCompletionSummary } from '../types/game';
import { ModalFrame } from './ModalFrame';

interface MissionCompleteModalProps {
  summary: MissionCompletionSummary;
  onOpenGarage: () => void;
  onOpenBank: () => void;
  onClose: () => void;
}

export function MissionCompleteModal({
  summary,
  onOpenGarage,
  onOpenBank,
  onClose,
}: MissionCompleteModalProps) {
  return (
    <ModalFrame>
      <div className="p-5 sm:p-6 text-center bg-gradient-to-b from-amber-50 to-white overflow-y-auto nice-scroll">
        <div className="text-5xl mb-2 animate-float">🏆🌟🎉</div>
        <h2 className="text-2xl font-black text-amber-900 mb-1">{summary.title}</h2>
        {summary.bonusNote && (
          <div className="inline-block bg-yellow-200 border-2 border-yellow-500 text-yellow-900 text-xs font-black px-3 py-1 rounded-full mb-3">
            {summary.bonusNote}
          </div>
        )}

        <div className="my-2">
          <div className="text-xs font-black text-slate-500">目前小幫手榮譽星級</div>
          <div className="text-2xl text-amber-500 tracking-widest">
            {'★'.repeat(summary.honorLevel)}
            {'☆'.repeat(5 - summary.honorLevel)}
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-w-md mx-auto my-3">
          <div className="bg-yellow-100 border-2 border-yellow-400 rounded-2xl p-2.5">
            <div className="text-xl font-black text-yellow-800">+{summary.starsEarned} ⭐</div>
            <div className="text-[11px] font-bold text-yellow-700">榮譽星星</div>
          </div>
          <div className="bg-orange-100 border-2 border-orange-400 rounded-2xl p-2.5">
            <div className="text-xl font-black text-orange-800">+{summary.coinsEarned} 🪙</div>
            <div className="text-[11px] font-bold text-orange-700">城市金幣獎勵</div>
          </div>
          <div className="col-span-2 sm:col-span-1 bg-emerald-100 border-2 border-emerald-400 rounded-2xl p-2.5">
            <div className="text-xl font-black text-emerald-800">+{summary.interestEarned} 🏦</div>
            <div className="text-[11px] font-bold text-emerald-700">
              銀行利息（{summary.interestRatePct}%）
            </div>
          </div>
        </div>

        {summary.newlyUnlockedCareer && (
          <div className="bg-indigo-100 border-2 border-indigo-400 text-indigo-900 rounded-2xl p-3 text-xs sm:text-sm font-black mb-3">
            💼 解鎖新職業：{summary.newlyUnlockedCareer.icon} {summary.newlyUnlockedCareer.name}（
            {summary.newlyUnlockedCareer.perk}）！
          </div>
        )}

        <div className="flex flex-wrap justify-center gap-2.5 mt-4">
          <button
            type="button"
            onClick={onOpenGarage}
            className="btn-3d bg-cyan-600 hover:bg-cyan-500 text-white font-black px-4 py-2.5 rounded-2xl text-sm cursor-pointer"
          >
            🚗 載具車庫
          </button>
          <button
            type="button"
            onClick={onOpenBank}
            className="btn-3d bg-teal-600 hover:bg-teal-500 text-white font-black px-4 py-2.5 rounded-2xl text-sm cursor-pointer"
          >
            🏦 銀行存錢
          </button>
          <button
            type="button"
            data-testid="mission-complete-close"
            onClick={onClose}
            className="btn-3d bg-amber-500 hover:bg-amber-400 text-white font-black px-7 py-2.5 rounded-2xl text-base cursor-pointer"
          >
            繼續探索城市 🗺️
          </button>
        </div>
      </div>
    </ModalFrame>
  );
}
