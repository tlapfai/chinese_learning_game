import { DISTRICT_LIST, TRANSIT_STOPS } from '../data/cityMap';
import { speakCantonese } from '../engine/audioEngine';
import type { TransitMode, TransitStopDef } from '../types/game';
import { ModalFrame, ModalHeader } from './ModalFrame';

interface TransitStopModalProps {
  currentStopId: string;
  mode: TransitMode;
  soundOn: boolean;
  onSelectDestination: (fromStop: TransitStopDef, toStop: TransitStopDef) => void;
  onClose: () => void;
}

export function TransitStopModal({
  currentStopId,
  mode,
  soundOn,
  onSelectDestination,
  onClose,
}: TransitStopModalProps) {
  const fromStop = TRANSIT_STOPS.find((s) => s.id === currentStopId) ?? TRANSIT_STOPS[0];
  const isBus = mode === 'bus';

  return (
    <ModalFrame>
      <ModalHeader
        bgClass={isBus ? 'bg-amber-600' : 'bg-red-600'}
        title={isBus ? `🚌 公車站牌・${fromStop.name}` : `🚕 計程車招呼站・${fromStop.name}`}
        onClose={onClose}
      />
      <div className="p-4 sm:p-5 overflow-y-auto nice-scroll bg-slate-50 space-y-3.5">
        <div className="bg-white border-2 border-amber-300 rounded-2xl p-3 flex items-center justify-between gap-2">
          <p className="text-xs sm:text-sm font-black text-slate-700">
            請仔細閱讀以下繁體中文站名，點選你想前往的目的地，{isBus ? '公車' : '計程車'}將沿著城市馬路自動載你出發！
          </p>
          <button
            type="button"
            onClick={() =>
              speakCantonese(
                '請認出正確嘅繁體中文站名，揀選目的地，我哋即刻沿路開車出發！',
                soundOn
              )
            }
            className="btn-3d bg-sky-500 text-white text-xs font-black px-3 py-1.5 rounded-xl shrink-0 cursor-pointer"
          >
            重聽
          </button>
        </div>

        {/* Pure Traditional Chinese Destination List grouped by the 4 districts (no emojis on station names!) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {DISTRICT_LIST.map((dist) => {
            const stops = TRANSIT_STOPS.filter((s) => s.district === dist.id);
            return (
              <div
                key={dist.id}
                className="bg-white border-2 border-slate-200 rounded-2xl p-3 space-y-2"
              >
                <div className="text-xs font-black text-indigo-800 border-b border-slate-100 pb-1">
                  {dist.name}
                </div>
                <div className="space-y-1.5">
                  {stops.map((st) => {
                    const isHere = st.id === fromStop.id;
                    return (
                      <button
                        key={st.id}
                        type="button"
                        data-testid={`transit-dest-${st.id}`}
                        disabled={isHere}
                        onClick={() => onSelectDestination(fromStop, st)}
                        className={`w-full btn-3d text-left px-3.5 py-2.5 rounded-xl border-2 font-black text-sm flex items-center justify-between cursor-pointer ${
                          isHere
                            ? 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed'
                            : isBus
                              ? 'bg-amber-50 hover:bg-amber-100 border-amber-300 text-slate-900'
                              : 'bg-rose-50 hover:bg-rose-100 border-rose-300 text-slate-900'
                        }`}
                      >
                        <span>{st.name}</span>
                        <span className="text-xs font-bold text-slate-500">
                          {isHere ? '目前位置' : '上車出發'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </ModalFrame>
  );
}
