import { DISCOVERY_ZONES, PASSPORT_STAMPS } from '../data/stageBData';
import type { GameState } from '../types/game';
import { ModalFrame, ModalHeader } from './ModalFrame';

interface PassportModalProps {
  state: GameState;
  onClose: () => void;
}

export function PassportModal({ state, onClose }: PassportModalProps) {
  return (
    <ModalFrame maxWidthClass="max-w-2xl">
      <ModalHeader
        bgClass="bg-indigo-700"
        title={`🛂 香港探索打卡護照（${state.passportStamps.length}/${PASSPORT_STAMPS.length} 印章）`}
        onClose={onClose}
      />
      <div className="p-4 sm:p-5 overflow-y-auto nice-scroll bg-indigo-50/40 space-y-4">
        <div className="bg-white border-2 border-indigo-200 rounded-2xl p-3.5 space-y-2">
          <div className="font-black text-sm text-indigo-900">
            ☁️ 探索迷霧揭開進度（{state.discoveredZones.length}/{DISCOVERY_ZONES.length} 分區）
          </div>
          <div className="flex flex-wrap gap-2">
            {DISCOVERY_ZONES.map((z) => {
              const unlocked = state.discoveredZones.includes(z.id);
              return (
                <span
                  key={z.id}
                  className={`px-2.5 py-1 rounded-xl text-xs font-black border ${
                    unlocked
                      ? 'bg-emerald-100 border-emerald-400 text-emerald-900'
                      : 'bg-slate-200 border-slate-300 text-slate-600'
                  }`}
                >
                  {unlocked ? z.icon : '☁️'} {z.name}
                </span>
              );
            })}
          </div>
          <p className="text-[11px] font-bold text-slate-500">
            搭乘飛機前往赤臘角機場、開船去大澳離島或走上港島山頂即可自動驅散雲層迷霧！
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          {PASSPORT_STAMPS.map((st) => {
            const got = state.passportStamps.includes(st.id);
            return (
              <div
                key={st.id}
                className={`rounded-2xl border-2 p-3 text-center space-y-1 ${
                  got
                    ? 'bg-amber-50 border-amber-400 shadow-sm'
                    : 'bg-white border-slate-200 opacity-65'
                }`}
              >
                <div className="text-3xl">{got ? st.icon : '⬜'}</div>
                <div className="font-black text-xs text-slate-900">{st.name}</div>
                <div className="text-[10px] font-bold text-slate-500">{st.districtLabel}</div>
                {got && (
                  <div className="inline-block rounded-full bg-rose-600 text-white px-2 py-0.5 text-[9px] font-black">
                    ✓ 已蓋章
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </ModalFrame>
  );
}
