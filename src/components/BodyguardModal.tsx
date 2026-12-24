import React from 'react';
import { BODYGUARD_PACKAGES, type BodyguardPackageDef } from '../data/stageBData';
import { ModalFrame, ModalHeader } from './ModalFrame';

interface Props {
  coins: number;
  bodyguardPermanent: boolean;
  bodyguardExpiresAt: number;
  onHire: (pkg: BodyguardPackageDef) => void;
  onClose: () => void;
}

export const BodyguardModal: React.FC<Props> = ({
  coins,
  bodyguardPermanent,
  bodyguardExpiresAt,
  onHire,
  onClose,
}) => {
  const now = Date.now();
  const remSec = Math.max(0, Math.ceil((bodyguardExpiresAt - now) / 1000));
  const remMin = Math.floor(remSec / 60);
  const remRemSec = remSec % 60;
  const isActive = bodyguardPermanent || remSec > 0;

  return (
    <ModalFrame maxWidthClass="max-w-xl">
      <ModalHeader
        title="🕶️ 香港私人保鑣事務所"
        onClose={onClose}
        bgClass="bg-gradient-to-r from-slate-800 to-slate-950"
      />
      <div className="p-5 space-y-4 bg-slate-50">
        <div className="text-xs font-bold text-slate-600">
          高階防盜保護 · 不穿警察制服也能安心帶大筆現金逛街！
        </div>
        <div className="rounded-2xl border-2 border-amber-300 bg-amber-50 p-4 flex items-center justify-between gap-3">
          <div>
            <div className="text-sm font-black text-amber-900">
              {bodyguardPermanent
                ? '🛡️ 終身尊貴私人保鑣：執勤中（永久）'
                : isActive
                  ? `🕶️ 金牌西裝保鑣：貼身保護中（剩餘 ${remMin} 分 ${String(remRemSec).padStart(2, '0')} 秒）`
                  : '目前尚未僱用私人保鑣'}
            </div>
            <p className="text-xs font-bold text-amber-800 mt-1">
              當全城那 2 名條紋衣小偷靠近想偷錢時，西裝保鑣會立刻衝上前把小偷嚇跑，100% 守護你的隨身現金！
            </p>
          </div>
          <div className="shrink-0 bg-white border-2 border-amber-200 rounded-xl px-3 py-2 text-center">
            <div className="text-[10px] font-bold text-slate-500">身上現金</div>
            <div className="text-base font-black text-amber-600">🪙 {coins}</div>
          </div>
        </div>

        <div className="space-y-3">
          {BODYGUARD_PACKAGES.map((pkg) => {
            const alreadyPerm = bodyguardPermanent;
            const canAfford = coins >= pkg.cost;
            return (
              <div
                key={pkg.id}
                className="bg-white rounded-2xl border-2 border-slate-200 p-4 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div>
                  <div className="text-base font-black text-slate-800">
                    {pkg.icon} {pkg.name}
                  </div>
                  <p className="text-xs font-bold text-slate-600 mt-1 leading-relaxed">
                    {pkg.desc}
                  </p>
                </div>
                <button
                  disabled={alreadyPerm || !canAfford}
                  onClick={() => onHire(pkg)}
                  className={`shrink-0 px-4 py-2.5 rounded-xl font-black text-sm transition-all ${
                    alreadyPerm
                      ? 'bg-emerald-100 text-emerald-700 cursor-not-allowed'
                      : canAfford
                        ? 'bg-slate-900 hover:bg-slate-800 text-amber-300 shadow cursor-pointer active:scale-[0.98]'
                        : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                  }`}
                >
                  {alreadyPerm
                    ? '✅ 已擁有永久保鑣'
                    : canAfford
                      ? `僱用 🪙 ${pkg.cost.toLocaleString()}`
                      : `需 🪙 ${pkg.cost.toLocaleString()}`}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </ModalFrame>
  );
};
