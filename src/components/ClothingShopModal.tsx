import { playSFX, speakCantonese } from '../engine/audioEngine';
import type { GameState } from '../types/game';
import { AvatarPreview } from './AvatarPreview';
import { ModalFrame, ModalHeader } from './ModalFrame';

interface ClothingShopModalProps {
  state: GameState;
  onBuyPoliceUniform: (price: number) => 'equipped' | 'bought' | 'insufficient';
  onSwitchDetective: () => void;
  onOpenWardrobe: () => void;
  onToast: (msg: string) => void;
  onClose: () => void;
}

const POLICE_UNIFORM_PRICE = 40;

export function ClothingShopModal({
  state,
  onBuyPoliceUniform,
  onSwitchDetective,
  onOpenWardrobe,
  onToast,
  onClose,
}: ClothingShopModalProps) {
  const isPoliceNow = state.career === 'police';

  const handlePolice = () => {
    const res = onBuyPoliceUniform(POLICE_UNIFORM_PRICE);
    if (res === 'insufficient') {
      playSFX('bonk', state.soundOn);
      onToast(`🪙 身上現金唔夠買警察制服（需要 🪙 ${POLICE_UNIFORM_PRICE}）！`);
    } else if (res === 'bought') {
      playSFX('win', state.soundOn);
      speakCantonese('著上警察制服喇！而家去街上巡邏，捉到劫匪答啱中文題就可以關佢入監獄兩分鐘！', state.soundOn);
      onToast('👮 成功購買並換上警察制服！快去街上巡邏追捕那 2 名劫匪吧！');
    } else {
      playSFX('magic', state.soundOn);
      speakCantonese('已換上警察制服，準備出動巡邏！', state.soundOn);
      onToast('👮 已換上警察制服！接觸街上劫匪即可展開逮捕挑戰！');
    }
  };

  return (
    <ModalFrame maxWidthClass="max-w-xl">
      <ModalHeader bgClass="bg-purple-700" title="👔 城市服裝店（購買警察制服與時尚造型）" onClose={onClose} />
      <div className="p-4 sm:p-5 overflow-y-auto nice-scroll bg-purple-50/40 space-y-4">
        <div className="bg-white border-2 border-purple-200 rounded-2xl p-3.5 flex flex-col sm:flex-row items-center gap-4">
          <div className="bg-gradient-to-b from-sky-50 to-purple-50 border-2 border-purple-200 rounded-2xl p-1.5 shrink-0">
            <AvatarPreview
              equipped={state.equipped}
              career={state.career}
              width={126}
              height={126}
              scale={1.55}
            />
          </div>
          <div className="text-center sm:text-left flex-1 space-y-1">
            <div className="text-base font-black text-slate-900">
              歡迎光臨城市服裝店！
            </div>
            <p className="text-xs font-bold text-slate-600">
              買一套「正義警察制服」就能成為警察，在街上抓捕 2 名調皮劫匪並關進警察局監獄 2 分鐘賺取破案獎金！
            </p>
            <div className="inline-block bg-orange-100 border border-orange-300 text-orange-800 text-xs font-black px-2.5 py-1 rounded-xl">
              身上現金：🪙 {state.coins}
            </div>
          </div>
        </div>

        {/* Police Uniform Featured Card */}
        <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border-2 border-blue-400 rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div>
            <div className="font-black text-base text-blue-950">👮 正義警察制服（解鎖警察抓捕功能）</div>
            <div className="text-xs font-bold text-blue-800 mt-1">
              穿上後可步行或開警車追捕劫匪，答對繁體中文挑戰題即把劫匪關進監獄 2 分鐘並獲得 +45 🪙 獎金！
            </div>
          </div>
          <button
            type="button"
            data-testid="buy-police-uniform-btn"
            onClick={handlePolice}
            className="btn-3d bg-blue-600 hover:bg-blue-500 text-white font-black px-5 py-2.5 rounded-2xl text-sm shrink-0 cursor-pointer"
          >
            {isPoliceNow
              ? '✓ 穿著警察制服中'
              : state.policeUniformOwned
                ? '換上警察制服'
                : `購買並穿上（🪙 ${POLICE_UNIFORM_PRICE}）`}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {isPoliceNow && (
            <button
              type="button"
              onClick={() => {
                onSwitchDetective();
                playSFX('coin', state.soundOn);
                onToast('🕵️ 已換回一般小偵探服裝！');
              }}
              className="btn-3d bg-amber-500 hover:bg-amber-400 text-white font-black py-3 px-4 rounded-2xl text-sm cursor-pointer"
            >
              🕵️ 換回一般小偵探身分
            </button>
          )}
          <button
            type="button"
            onClick={onOpenWardrobe}
            className="btn-3d bg-violet-600 hover:bg-violet-500 text-white font-black py-3 px-4 rounded-2xl text-sm cursor-pointer"
          >
            🎩 逛帽子、披風與造型衣櫃
          </button>
        </div>
      </div>
    </ModalFrame>
  );
}
