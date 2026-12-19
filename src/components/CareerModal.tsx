import { CORE_CAREERS, getCareerById } from '../data/careers';
import { getCareerMasteryLevel, getCareerNextThreshold } from '../engine/economyEngine';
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
  const activeExp = state.careerExp?.[state.career] ?? 0;
  const activeLv = getCareerMasteryLevel(activeExp);

  const handleChoose = (careerId: CareerId, unlocked: boolean, name: string, reqClears: number) => {
    if (!unlocked) {
      playSFX('bonk', state.soundOn);
      onToast(`🔒 需要完成 ${reqClears} 次任務，或直接前往「熱鬧商店街・城市服裝店」購買制服解鎖「${name}」！`);
      return;
    }
    onSelectCareer(careerId);
    playSFX('magic', state.soundOn);
    speakCantonese(`變身成功！你而家係${name}！`, state.soundOn);
    onToast(`💼 即時換裝完成！目前職業：${name}（按 F 鍵施放主動技！）`);
  };

  return (
    <ModalFrame maxWidthClass="max-w-3xl">
      <ModalHeader
        bgClass="bg-emerald-700"
        title="💼 城市職業中心（8 大職業與 Lv.1→Lv.5 熟練度）"
        onClose={onClose}
      />
      <div className="p-4 sm:p-5 overflow-y-auto nice-scroll bg-emerald-50/40 space-y-4">
        <div className="bg-white border-2 border-emerald-300 rounded-2xl p-3.5 flex flex-col sm:flex-row items-center gap-4">
          <div className="bg-gradient-to-b from-sky-100 to-emerald-50 border-2 border-emerald-200 rounded-2xl p-1 shrink-0">
            <AvatarPreview
              equipped={state.equipped}
              career={state.career}
              width={120}
              height={120}
              scale={1.5}
            />
          </div>
          <div className="text-center sm:text-left flex-1 space-y-1">
            <div className="inline-block bg-emerald-100 text-emerald-800 text-xs font-black px-2.5 py-0.5 rounded-full">
              累計完成任務：{state.totalClears} 次 ｜ 逮捕：{state.arrestCount} 次 ｜ 熟練度 Lv.{activeLv}/5
            </div>
            <div className="text-xl font-black text-slate-900">
              {activeCareer.icon} {activeCareer.name}
            </div>
            <div className="text-xs sm:text-sm font-bold text-emerald-700">{activeCareer.perk}</div>
            {activeCareer.activeSkillName && (
              <div className="text-xs font-black text-indigo-700">
                ⚡ 主動技能（F 鍵）：{activeCareer.activeSkillIcon} {activeCareer.activeSkillName} — {activeCareer.activeSkillDesc}
              </div>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {CORE_CAREERS.map((c) => {
            const unlocked =
              state.unlockAllCareers ||
              state.ownedUniforms.includes(c.id) ||
              state.totalClears >= c.reqClears;
            const isActive = state.career === c.id;
            const exp = state.careerExp?.[c.id] ?? 0;
            const lv = getCareerMasteryLevel(exp);
            const nextT = getCareerNextThreshold(exp);
            const pct = lv >= 5 ? 100 : Math.min(100, Math.round((exp / Math.max(1, nextT)) * 100));
            return (
              <button
                key={c.id}
                type="button"
                data-testid={`career-btn-${c.id}`}
                onClick={() => handleChoose(c.id, unlocked, c.name, c.reqClears)}
                className={`btn-3d rounded-2xl border-2 p-3 text-left flex flex-col justify-between gap-2 cursor-pointer ${
                  isActive
                    ? 'bg-emerald-600 border-emerald-300 text-white'
                    : unlocked
                      ? 'bg-white hover:bg-emerald-50 border-emerald-300 text-slate-800'
                      : 'bg-slate-100 border-slate-200 text-slate-500 opacity-80'
                }`}
              >
                <div className="w-full">
                  <div className="flex items-center justify-between gap-2">
                    <div className="font-black text-sm sm:text-base flex items-center gap-1.5">
                      <span>{c.icon}</span>
                      <span>{c.name}</span>
                      <span
                        className={`text-[10px] font-black px-1.5 py-0.5 rounded-full ${
                          isActive ? 'bg-amber-300 text-slate-900' : 'bg-amber-100 text-amber-900'
                        }`}
                      >
                        Lv.{lv}
                      </span>
                    </div>
                    <span
                      className={`text-[11px] font-black px-2 py-0.5 rounded-xl shrink-0 ${
                        isActive
                          ? 'bg-white/20 text-white'
                          : unlocked
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-slate-200 text-slate-600'
                      }`}
                    >
                      {isActive ? '✓ 著用中' : unlocked ? '換裝' : `🔒 ${c.reqClears} 關`}
                    </span>
                  </div>
                  <div className={`text-[11px] font-bold mt-1 ${isActive ? 'text-emerald-100' : 'text-slate-600'}`}>
                    {c.perk}
                  </div>
                  {c.activeSkillName && (
                    <div className={`text-[10px] font-black mt-0.5 ${isActive ? 'text-amber-200' : 'text-indigo-700'}`}>
                      ⚡ {c.activeSkillIcon} {c.activeSkillName}（冷卻 {c.skillCooldownSec}s）
                    </div>
                  )}
                </div>
                <div className="w-full h-1.5 bg-black/15 rounded-full overflow-hidden">
                  <div className="h-full bg-amber-300 transition-all" style={{ width: `${pct}%` }} />
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </ModalFrame>
  );
}
