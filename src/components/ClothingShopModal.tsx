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

const SHOP_UNIFORMS: {
  id: CareerId;
  icon: string;
  name: string;
  price: number;
  desc: string;
  badgeColor: string;
}[] = [
  {
    id: 'police',
    icon: '👮',
    name: '正義警察制服',
    price: 40,
    desc: '解鎖抓捕街上 2 名條紋衣神秘人，答對中文題關進監獄 2 分鐘並賺 +45 🪙！',
    badgeColor: 'border-blue-400 bg-blue-50',
  },
  {
    id: 'firefighter',
    icon: '🚒',
    name: '英勇消防員制服',
    price: 45,
    desc: '執行消防車滅火副業與救災挑戰時額外獲得 +30% 金幣加成！',
    badgeColor: 'border-red-300 bg-red-50',
  },
  {
    id: 'postman',
    icon: '📮',
    name: '香港郵差制服',
    price: 45,
    desc: '完成海陸限時快遞與護送遺失物任務時額外獲得 +30% 金幣加成！',
    badgeColor: 'border-emerald-300 bg-emerald-50',
  },
  {
    id: 'chef',
    icon: '👨‍🍳',
    name: '星級大廚制服',
    price: 45,
    desc: '進食額外多補 15% 體力，執行冰淇淋車／餐車副業享額外獎金！',
    badgeColor: 'border-orange-300 bg-orange-50',
  },
  {
    id: 'detective',
    icon: '🕵️',
    name: '文字小偵探制服',
    price: 0,
    desc: '錯別字巡邏與找字拼裝任務獲得 +20% 金幣加成！',
    badgeColor: 'border-amber-300 bg-amber-50',
  },
];

export function ClothingShopModal({
  state,
  onBuyUniform,
  onOpenWardrobe,
  onToast,
  onClose,
}: ClothingShopModalProps) {
  const handleUniform = (u: (typeof SHOP_UNIFORMS)[number]) => {
    const res = onBuyUniform(u.id, u.price);
    if (res === 'insufficient') {
      playSFX('bonk', state.soundOn);
      onToast(`🪙 身上現金不足，需要 🪙 ${u.price} 才能購買「${u.name}」！`);
    } else if (res === 'bought') {
      playSFX('win', state.soundOn);
      speakCantonese(`成功換上${u.name}！`, state.soundOn);
      onToast(`${u.icon} 成功購買並換上「${u.name}」！`);
    } else {
      playSFX('magic', state.soundOn);
      speakCantonese(`已換上${u.name}！`, state.soundOn);
      onToast(`${u.icon} 已切換為「${u.name}」！`);
    }
  };

  return (
    <ModalFrame maxWidthClass="max-w-2xl">
      <ModalHeader bgClass="bg-purple-700" title="👔 城市服裝店（多職業制服加成與造型）" onClose={onClose} />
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
            <div className="text-base font-black text-slate-900">多職業專屬制服任你挑選！</div>
            <p className="text-xs font-bold text-slate-600">
              穿上對應制服執行同類任務或公務車副業即可獲得豐厚金幣加成；換上「警察制服」更可抓捕街上 2 名條紋衣小偷關進監獄 2 分鐘！
            </p>
            <div className="inline-block bg-orange-100 border border-orange-300 text-orange-800 text-xs font-black px-2.5 py-1 rounded-xl">
              身上現金：🪙 {state.coins}
            </div>
          </div>
        </div>

        <div className="space-y-2.5">
          {SHOP_UNIFORMS.map((u) => {
            const owned = state.ownedUniforms.includes(u.id) || u.price === 0;
            const active = state.career === u.id;
            return (
              <div
                key={u.id}
                className={`border-2 rounded-2xl p-3.5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2.5 ${u.badgeColor}`}
              >
                <div>
                  <div className="font-black text-sm sm:text-base text-slate-900">
                    {u.icon} {u.name}
                  </div>
                  <div className="text-xs font-bold text-slate-700 mt-0.5">{u.desc}</div>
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
                  {active ? '✓ 穿著中' : owned ? '立即換上' : `購買制服 🪙 ${u.price}`}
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
