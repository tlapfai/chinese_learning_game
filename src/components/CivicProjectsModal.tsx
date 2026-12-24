import { CIVIC_PROJECTS } from '../data/stageBData';
import { playSFX, speakCantonese } from '../engine/audioEngine';
import type { CivicProjectId, GameState } from '../types/game';
import { ModalFrame, ModalHeader } from './ModalFrame';

interface CivicProjectsModalProps {
  state: GameState;
  onFundProject: (id: CivicProjectId, cost: number) => 'owned' | 'bought' | 'insufficient';
  onCollectBridgeDividend?: () => number;
  onOpenSchoolDonate?: () => void;
  onToast: (msg: string) => void;
  onClose: () => void;
}

export function CivicProjectsModal({
  state,
  onFundProject,
  onCollectBridgeDividend,
  onOpenSchoolDonate,
  onToast,
  onClose,
}: CivicProjectsModalProps) {
  const handleFund = (id: CivicProjectId, name: string, cost: number) => {
    const res = onFundProject(id, cost);
    if (res === 'insufficient') {
      playSFX('bonk', state.soundOn);
      onToast(`🪙 隨身現金不足 🪙 ${cost}！可以先去香港銀行或 ATM 提款再來投資！`);
    } else if (res === 'bought') {
      playSFX('win', state.soundOn);
      speakCantonese(`感謝捐資興建${name}！新地標已經喺港澳地圖永久落成！`, state.soundOn);
      onToast(`🎉 工程完工！「${name}」已永久出現在 3D 港澳地圖上（雙人同步顯示）！`);
    }
  };

  const pendingToll = state.bridgeTollDividend ?? 0;

  return (
    <ModalFrame maxWidthClass="max-w-2xl">
      <ModalHeader
        bgClass="bg-sky-700"
        title={`🏗️ 全城公共建設規劃處（${state.civicProjects.length}/${CIVIC_PROJECTS.length} 已落成）`}
        onClose={onClose}
      />
      <div className="p-4 sm:p-5 overflow-y-auto nice-scroll bg-sky-50/40 space-y-3.5">
        <div className="bg-white border-2 border-sky-200 rounded-2xl p-3 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm font-bold text-slate-700">
          <span>投資金幣建設港珠澳永久地標！完工後地圖永久升級，並可領取跨海橋過橋費分紅。</span>
          <span className="bg-orange-100 border border-orange-300 text-orange-800 px-3 py-1 rounded-xl font-black">
            隨身現金：🪙 {state.coins.toLocaleString()}
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          {state.civicProjects.includes('civic_macau_shortcut') && onCollectBridgeDividend && (
            <button
              type="button"
              disabled={pendingToll <= 0}
              onClick={() => {
                const got = onCollectBridgeDividend();
                if (got > 0) {
                  playSFX('win', state.soundOn);
                  onToast(`💰 已領取「港珠澳北線跨海捷徑大橋」過橋費分紅 +🪙 ${got}！記得去銀行存款防小偷！`);
                }
              }}
              className={`px-4 py-2 rounded-xl font-black text-xs sm:text-sm transition-all ${
                pendingToll > 0
                  ? 'bg-emerald-600 hover:bg-emerald-500 text-white shadow cursor-pointer'
                  : 'bg-slate-200 text-slate-500 cursor-not-allowed'
              }`}
            >
              💰 領取跨海大橋過橋費分紅：{pendingToll > 0 ? `+🪙 ${pendingToll}` : '累積中...'}
            </button>
          )}
          {onOpenSchoolDonate && (
            <button
              type="button"
              onClick={onOpenSchoolDonate}
              className="px-4 py-2 rounded-xl font-black text-xs sm:text-sm bg-amber-500 hover:bg-amber-400 text-white shadow cursor-pointer"
            >
              🏫 捐款擴建母校「油蔴地天主教小學」（目前 {state.schoolStage ?? 0}/3 階段）
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 gap-3">
          {CIVIC_PROJECTS.map((proj) => {
            const built = state.civicProjects.includes(proj.id);
            return (
              <div
                key={proj.id}
                className={`rounded-2xl border-2 p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 ${
                  built ? 'bg-emerald-50 border-emerald-400' : 'bg-white border-sky-200'
                }`}
              >
                <div className="space-y-1">
                  <div className="font-black text-base text-slate-900 flex items-center gap-2">
                    <span className="text-2xl">{proj.icon}</span>
                    <span>{proj.name}</span>
                    {built && (
                      <span className="bg-emerald-600 text-white text-[10px] font-black px-2 py-0.5 rounded-full">
                        ✓ 已永久落成
                      </span>
                    )}
                  </div>
                  <p className="text-xs font-bold text-slate-600">{proj.summary}</p>
                  <p className="text-[11px] font-black text-sky-700">✨ 效果：{proj.effectText}</p>
                </div>

                {!built && (
                  <button
                    type="button"
                    data-testid={`civic-fund-${proj.id}`}
                    onClick={() => handleFund(proj.id, proj.name, proj.cost)}
                    className="btn-3d bg-amber-500 hover:bg-amber-400 text-white font-black px-4 py-2.5 rounded-xl text-xs sm:text-sm shrink-0 cursor-pointer"
                  >
                    捐資興建 🪙 {proj.cost.toLocaleString()}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </ModalFrame>
  );
}
