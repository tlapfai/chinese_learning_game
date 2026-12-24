import React from 'react';
import { SCHOOL_EXPANSION_STAGES, type SchoolExpansionStage } from '../data/stageBData';
import { getSchoolQuizMultiplier } from '../engine/economyEngine';
import { ModalFrame, ModalHeader } from './ModalFrame';

interface Props {
  coins: number;
  schoolStage: number;
  onDonate: (stage: SchoolExpansionStage) => void;
  onClose: () => void;
}

export const SchoolDonateModal: React.FC<Props> = ({
  coins,
  schoolStage,
  onDonate,
  onClose,
}) => {
  const curMult = getSchoolQuizMultiplier(schoolStage);
  const curBonusPct = Math.round((curMult - 1) * 100);

  return (
    <ModalFrame maxWidthClass="max-w-2xl">
      <ModalHeader
        title="🏫 捐款擴建母校：油蔴地天主教小學"
        onClose={onClose}
        bgClass="bg-gradient-to-r from-amber-600 to-orange-600"
      />
      <div className="p-5 space-y-4 bg-slate-50 max-h-[75vh] overflow-y-auto">
        <div className="text-xs font-bold text-slate-600">
          投入金幣永久擴建校園 3D 建築，並永久提升答題金幣倍率（雙人模式同步顯示）！
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 bg-amber-50 border-2 border-amber-300 rounded-2xl px-4 py-3">
          <div>
            <div className="text-sm font-black text-amber-900">
              🌟 母校目前建設進度：第 {schoolStage} / 3 階段
            </div>
            <div className="text-xs font-bold text-amber-800 mt-0.5">
              目前全遊戲中文答題與任務金幣倍率：
              <span className="text-emerald-700 font-black ml-1">
                {curBonusPct > 0 ? `+${curBonusPct}%（${curMult.toFixed(2)}×）` : '標準 1.00×'}
              </span>
            </div>
          </div>
          <div className="bg-white border-2 border-amber-200 rounded-xl px-3 py-1.5 text-sm font-black text-amber-700">
            💰 現金：🪙 {coins.toLocaleString()}
          </div>
        </div>

        <div className="space-y-3">
          {SCHOOL_EXPANSION_STAGES.map((st) => {
            const done = schoolStage >= st.stage;
            const isNext = schoolStage === st.stage - 1;
            const canDonate = isNext && coins >= st.cost;

            return (
              <div
                key={st.stage}
                className={`rounded-2xl border-2 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                  done
                    ? 'bg-emerald-50 border-emerald-300'
                    : isNext
                      ? 'bg-white border-amber-400 shadow-sm'
                      : 'bg-slate-100 border-slate-200 opacity-75'
                }`}
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-black px-2 py-0.5 rounded-full bg-amber-100 text-amber-900">
                      階段 {st.stage}
                    </span>
                    <span className="text-base font-black text-slate-800">
                      {st.icon} {st.name}
                    </span>
                    <span className="text-xs font-black text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full">
                      金幣 +{st.quizMultiplierBonusPct}%
                    </span>
                  </div>
                  <p className="text-xs font-bold text-slate-600 mt-1.5 leading-relaxed">
                    {st.desc}
                  </p>
                </div>

                <button
                  disabled={!canDonate}
                  onClick={() => onDonate(st)}
                  className={`shrink-0 px-4 py-2.5 rounded-xl font-black text-sm transition-all ${
                    done
                      ? 'bg-emerald-500 text-white cursor-default'
                      : canDonate
                        ? 'bg-amber-500 hover:bg-amber-600 text-white shadow cursor-pointer active:scale-[0.98]'
                        : 'bg-slate-200 text-slate-500 cursor-not-allowed'
                  }`}
                >
                  {done
                    ? '✅ 已永久落成'
                    : !isNext
                      ? '🔒 需先完成前一階段'
                      : canDonate
                        ? `捐款興建 🪙 ${st.cost.toLocaleString()}`
                        : `現金不足（需 🪙 ${st.cost.toLocaleString()}）`}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </ModalFrame>
  );
};
