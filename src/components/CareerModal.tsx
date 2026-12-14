import { CAREERS, getCareerById } from '../data/careers';
import { playSFX, speakCantonese } from '../engine/audioEngine';
import type { CareerId, GameState } from '../types/game';
import { AvatarPreview } from './AvatarPreview';
import { ModalFrame, ModalHeader } from './ModalFrame';

interface CareerModalProps {
  state: GameState;
  onSelectCareer: (careerId: CareerId) => void;
  onToast: (msg: string) => void;
  onClose: () => void;
}

export function CareerModal({
  state,
  onSelectCareer,
  onToast,
  onClose,
}: CareerModalProps) {
  const activeCareer = getCareerById(state.career);

  const handleChoose = (careerId: CareerId, unlocked: boolean, name: string, reqClears: number) => {
    if (!unlocked) {
      playSFX('bonk', state.soundOn);
      onToast(`🔒 需要累積完成 ${reqClears} 次關卡先可以解鎖「${name}」！`);
      return;
    }
    onSelectCareer(careerId);
    playSFX('magic', state.soundOn);
    speakCantonese(`變身成功！你而家係${name}！`, state.soundOn);
    onToast(`💼 即時換裝完成！目前職業：${name}`);
  };

  return (
    <ModalFrame>
      <ModalHeader
        bgClass="bg-emerald-700"
        title="💼 香港職業中心（轉職即時變身專屬造型）"
        onClose={onClose}
      />
      <div className="p-4 sm:p-5 overflow-y-auto nice-scroll bg-emerald-50/40 space-y-4">
        {/* Live Solid Vector Preview Banner */}
        <div className="bg-white border-2 border-emerald-300 rounded-2xl p-3.5 flex flex-col sm:flex-row items-center gap-4">
          <div className="bg-gradient-to-b from-sky-100 to-emerald-50 border-2 border-emerald-200 rounded-2xl p-1 shrink-0">
            <AvatarPreview
              equipped={state.equipped}
              career={state.career}
              width={126}
              height={126}
              scale={1.55}
            />
          </div>
          <div className="text-center sm:text-left flex-1">
            <div className="inline-block bg-emerald-100 text-emerald-800 text-xs font-black px-2.5 py-0.5 rounded-full mb-1">
              目前累積過關：{state.totalClears} 次
            </div>
            <div className="text-xl font-black text-slate-900">
              {activeCareer.icon} {activeCareer.name}
            </div>
            <div className="text-xs sm:text-sm font-bold text-emerald-700 mt-1">
              職業技能：{activeCareer.perk}
            </div>
          </div>
        </div>

        {/* 8 HK Careers Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {CAREERS.map((c) => {
            const unlocked = state.unlockAllCareers || state.totalClears >= c.reqClears;
            const isActive = state.career === c.id;
            return (
              <button
                key={c.id}
                type="button"
                data-testid={`career-btn-${c.id}`}
                onClick={() => handleChoose(c.id, unlocked, c.name, c.reqClears)}
                className={`btn-3d rounded-2xl border-2 p-3 text-left flex items-start justify-between gap-2 cursor-pointer ${
                  isActive
                    ? 'bg-emerald-600 border-emerald-300 text-white'
                    : unlocked
                      ? 'bg-white hover:bg-emerald-50 border-emerald-300 text-slate-800'
                      : 'bg-slate-100 border-slate-200 text-slate-500 opacity-75'
                }`}
              >
                <div className="min-w-0">
                  <div className="font-black text-sm sm:text-base flex items-center gap-1.5">
                    <span>{c.icon}</span>
                    <span>{c.name}</span>
                  </div>
                  <div
                    className={`text-xs font-bold mt-1 ${
                      isActive ? 'text-emerald-100' : 'text-slate-500'
                    }`}
                  >
                    {c.perk}
                  </div>
                </div>
                <span
                  className={`text-[11px] font-black px-2 py-1 rounded-xl shrink-0 ${
                    isActive
                      ? 'bg-white/20 text-white'
                      : unlocked
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-slate-200 text-slate-600'
                  }`}
                >
                  {isActive ? '✓ 著用中' : unlocked ? '換裝' : `🔒 ${c.reqClears} 關`}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </ModalFrame>
  );
}
