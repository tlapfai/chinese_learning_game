import { CORE_CAREERS } from '../data/careers';
import { getCareerMasteryLevel } from '../engine/economyEngine';
import { playSFX, speakCantonese } from '../engine/audioEngine';
import type { CareerId, GameState } from '../types/game';
import { AvatarPreview } from './AvatarPreview';
import { ModalFrame, ModalHeader } from './ModalFrame';

interface ClothingShopModalProps {
  state: GameState;
  onBuyUniform: (careerId: CareerId, price: number) => 'equipped' | 'bought' | 'insufficient';
  onOpenWardrobe: () => void;
  onToast: (msg: string) => void;
  onClose: () => void;
}

export function ClothingShopModal({
  state,
  onBuyUniform,
  onOpenWardrobe,
  onToast,
  onClose,
}: ClothingShopModalProps) {
  const handleUniform = (u: (typeof CORE_CAREERS)[number]) => {
    const price = u.shopPrice ?? 40;
    const res = onBuyUniform(u.id, price);
    if (res === 'insufficient') {
      playSFX('bonk', state.soundOn);
      onToast(`🪙 身上現金不足，需要 🪙 ${price} 才能購買「${u.name}」制服！`);
    } else if (res === 'bought') {
      playSFX('win', state.soundOn);
      speakCantonese(`成功換上${u.name}制服！`, state.soundOn);
      onToast(`${u.icon} 成功購買並換上「${u.name}」制服！按 F 鍵即可使用主動技能！`);
    } else {
      playSFX('magic', state.soundOn);
      speakCantonese(`已換上${u.name}制服！`, state.soundOn);
      onToast(`${u.icon} 已切換為「${u.name}」！`);
    }
  };

  return (
    <ModalFrame maxWidthClass="max-w-2xl">
      <ModalHeader bgClass="bg-purple-700" title="👔 城市服裝店（8 大職業制服・熟練度升級）" onClose={onClose} />
      <div className="p-4 sm:p-5 overflow-y-auto nice-scroll bg-purple-50/40 space-y-4">
        <div className="bg-white border-2 border-purple-200 rounded-2xl p-3.5 flex flex-col sm:flex-row items-center gap-4">
          <div className="bg-gradient-to-b from-sky-50 to-purple-50 border-2 border-purple-200 rounded-2xl p-1.5 shrink-0">
            <AvatarPreview
              equipped={state.equipped}
              career={state.career}
              width={118}
              height={118}
              scale={1.45}
            />
          </div>
          <div className="text-center sm:text-left flex-1 space-y-1">
            <div className="text-base font-black text-slate-900">8 大香港特色職業套裝（Lv.1 → Lv.5）</div>
            <p className="text-xs font-bold text-slate-600">
              每種職業皆擁有專屬主動技能（按 <strong>F</strong> 鍵施放）與被動特點！換上「警察制服」更可抓捕 2 名條紋衣小偷關進監獄 2 分鐘！
            </p>
            <div className="inline-block bg-orange-100 border border-orange-300 text-orange-800 text-xs font-black px-2.5 py-1 rounded-xl">
              身上現金：🪙 {state.coins}
            </div>
          </div>
        </div>

        <div className="space-y-2.5">
          {CORE_CAREERS.map((u) => {
            const price = u.shopPrice ?? 40;
            const owned = state.ownedUniforms.includes(u.id) || price === 0;
            const active = state.career === u.id;
            const exp = state.careerExp?.[u.id] ?? 0;
            const lv = getCareerMasteryLevel(exp);
            return (
              <div
                key={u.id}
                className={`border-2 rounded-2xl p-3.5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2.5 ${
                  active ? 'border-emerald-400 bg-emerald-50' : 'border-purple-200 bg-white'
                }`}
              >
                <div className="min-w-0">
                  <div className="font-black text-sm sm:text-base text-slate-900 flex items-center flex-wrap gap-1.5">
                    <span>
                      {u.icon} {u.name}
                    </span>
                    <span className="bg-amber-100 border border-amber-300 text-amber-900 text-[10px] font-black px-2 py-0.5 rounded-full">
                      Lv.{lv}/5
                    </span>
                  </div>
                  <div className="text-xs font-bold text-slate-700 mt-0.5">{u.perk}</div>
                  {u.activeSkillName && (
                    <div className="text-[11px] font-black text-indigo-700 mt-0.5">
                      ⚡ 主動技「{u.activeSkillIcon} {u.activeSkillName}」：{u.activeSkillDesc}
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  data-testid={`uniform-btn-${u.id}`}
                  onClick={() => handleUniform(u)}
                  className={`btn-3d font-black px-4 py-2 rounded-xl text-xs sm:text-sm shrink-0 cursor-pointer ${
                    active
                      ? 'bg-emerald-600 text-white'
                      : 'bg-indigo-600 hover:bg-indigo-500 text-white'
                  }`}
                >
                  {active ? '✓ 穿著中' : owned ? '立即換上' : `購買制服 🪙 ${price}`}
                </button>
              </div>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onOpenWardrobe}
          className="w-full btn-3d bg-violet-600 hover:bg-violet-500 text-white font-black py-3 px-4 rounded-2xl text-sm cursor-pointer"
        >
          🎩 逛帽子、披風與造型衣櫃
        </button>
      </div>
    </ModalFrame>
  );
}
