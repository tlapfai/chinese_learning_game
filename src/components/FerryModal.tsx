import React from 'react';
import { WOODEN_PIERS } from '../data/cityMap';
import type { CareerId, PierDef } from '../types/game';
import { ModalFrame, ModalHeader } from './ModalFrame';

interface Props {
  currentBuildingId: string;
  coins: number;
  career: CareerId;
  onTakeFerry: (destPier: PierDef, fare: number) => void;
  onClose: () => void;
}

const FERRY_DESTINATIONS: {
  pierId: string;
  region: string;
  fare: number;
  desc: string;
  icon: string;
}[] = [
  {
    pierId: 'pier_south',
    region: '香港九龍',
    fare: 60,
    desc: '鄰近海泓道、香港銀行、警察局與啟德機場',
    icon: '🏙️',
  },
  {
    pierId: 'pier_harbour',
    region: '香港島',
    fare: 50,
    desc: '維多利亞港南岸、叮叮電車、恒生銀行總行與山頂別墅',
    icon: '🚋',
  },
  {
    pierId: 'pier_tsingyi',
    region: '青衣島',
    fare: 45,
    desc: '青怡花園、青衣城商場與青馬大橋入口',
    icon: '🌉',
  },
  {
    pierId: 'pier_saikung',
    region: '新界西貢',
    fare: 65,
    desc: '西貢海鮮街、大埔許願樹、沙田與大帽山單車徑',
    icon: '⛰️',
  },
  {
    pierId: 'pier_taio',
    region: '大嶼山大澳',
    fare: 55,
    desc: '特色水鄉棚屋與大澳海鮮美食檔',
    icon: '🦐',
  },
  {
    pierId: 'pier_macau_outer',
    region: '澳門半島',
    fare: 90,
    desc: '高速直達澳門！鄰近大三巴牌坊、澳門手信街與舊式茶樓',
    icon: '🏛️',
  },
  {
    pierId: 'pier_macau_taipa',
    region: '澳門路氹城',
    fare: 90,
    desc: '高速直達路氹金光渡假村、氹仔葡撻專門店與科學文化館',
    icon: '✨',
  },
];

export const FerryModal: React.FC<Props> = ({
  currentBuildingId,
  coins,
  career,
  onTakeFerry,
  onClose,
}) => {
  const isAtMacau = currentBuildingId === 'ferry_macau_booth';

  const getEffectiveFare = (baseFare: number) => {
    if (career === 'postman') return 0; // Postman free ferry perk!
    if (career === 'pilot') return Math.round(baseFare * 0.5); // Captain/Pilot 50% off!
    return baseFare;
  };

  return (
    <ModalFrame maxWidthClass="max-w-2xl">
      <ModalHeader
        title="⛴️ 港澳高速客輪售票處"
        onClose={onClose}
        bgClass="bg-gradient-to-r from-sky-600 to-blue-700"
      />
      <div className="p-5 space-y-3 max-h-[72vh] overflow-y-auto bg-slate-50">
        <div className="text-xs font-bold text-slate-600">
          {isAtMacau
            ? '目前位於澳門碼頭 · 請看懂繁體中文碼頭名稱選擇目的地！'
            : '目前位於香港港澳客運碼頭 · 也可自駕快艇橫渡珠江口！'}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 bg-sky-50 border-2 border-sky-200 rounded-2xl px-4 py-2.5 text-sm font-black text-sky-900">
          <span>💰 身上現金：🪙 {coins}</span>
          {career === 'postman' && (
            <span className="bg-emerald-100 text-emerald-800 px-2.5 py-0.5 rounded-full text-xs">
              📮 郵差制服特權：免費搭乘高速客輪！
            </span>
          )}
          {career === 'pilot' && (
            <span className="bg-amber-100 text-amber-800 px-2.5 py-0.5 rounded-full text-xs">
              ✈️ 機師／船長特權：船票全面半價！
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {FERRY_DESTINATIONS.map((dest) => {
            const pier = WOODEN_PIERS.find((p) => p.id === dest.pierId);
            if (!pier) return null;
            const fare = getEffectiveFare(dest.fare);
            const isHere =
              (isAtMacau && dest.pierId === 'pier_macau_outer') ||
              (!isAtMacau && dest.pierId === 'pier_south');
            const canAfford = coins >= fare;

            return (
              <div
                key={dest.pierId}
                className={`rounded-2xl border-2 p-3.5 flex flex-col justify-between gap-2 transition-all ${
                  isHere
                    ? 'bg-slate-100 border-slate-300 opacity-65'
                    : 'bg-white border-sky-200 hover:border-sky-400 shadow-sm'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-base font-black text-slate-800">
                      {dest.icon} {pier.name}
                    </span>
                    <span className="text-[11px] font-black bg-sky-100 text-sky-800 px-2 py-0.5 rounded-full">
                      {dest.region}
                    </span>
                  </div>
                  <p className="text-xs font-bold text-slate-600 mt-1 leading-relaxed">
                    {dest.desc}
                  </p>
                </div>

                <button
                  disabled={isHere || !canAfford}
                  onClick={() => onTakeFerry(pier, fare)}
                  className={`w-full py-2 rounded-xl font-black text-sm transition-all ${
                    isHere
                      ? 'bg-slate-200 text-slate-500 cursor-not-allowed'
                      : canAfford
                        ? 'bg-sky-600 hover:bg-sky-500 text-white shadow cursor-pointer active:scale-[0.98]'
                        : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                  }`}
                >
                  {isHere
                    ? '📍 你目前就在這座碼頭'
                    : fare === 0
                      ? '⛴️ 免費登船出發！'
                      : canAfford
                        ? `⛴️ 購票登船（🪙 ${fare}）`
                        : `現金不足（需 🪙 ${fare}）`}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </ModalFrame>
  );
};
