import React from 'react';
import type { CareerId } from '../types/game';
import { ModalFrame, ModalHeader } from './ModalFrame';

export interface HelipadDest {
  id: string;
  name: string;
  region: string;
  icon: string;
  x: number;
  y: number;
  desc: string;
}

export const HELIPAD_DESTINATIONS: HelipadDest[] = [
  {
    id: 'peak_villa',
    name: '港島山頂別墅停機坪',
    region: '香港島山頂',
    icon: '🏰',
    x: 2555,
    y: 3560,
    desc: '俯瞰維多利亞港全景的終極山頂豪宅！',
  },
  {
    id: 'kaitak',
    name: '啟德濱海機場',
    region: '九龍啟德',
    icon: '✈️',
    x: 2920,
    y: 1765,
    desc: '快速返回九龍核心、油蔴地天主教小學與香港銀行！',
  },
  {
    id: 'tsingyi',
    name: '青衣島青衣城廣場',
    region: '青衣島',
    icon: '🌉',
    x: 4460,
    y: 960,
    desc: '直降青衣島中心與青怡花園社區！',
  },
  {
    id: 'nt_shatin',
    name: '新界沙田新城市廣場',
    region: '新界',
    icon: '⛰️',
    x: 6440,
    y: 1120,
    desc: '飛越吐露港直達沙田、大埔許願樹與西貢！',
  },
  {
    id: 'cheklapkok',
    name: '大嶼山赤臘角機場',
    region: '大嶼山',
    icon: '🛫',
    x: 4520,
    y: 2540,
    desc: '連接大嶼山、大澳漁村與港珠澳大橋口岸！',
  },
  {
    id: 'macau_north',
    name: '澳門半島觀光停機坪',
    region: '澳門半島',
    icon: '🏛️',
    x: 11410,
    y: 1385,
    desc: '凌空飛越珠江口，直達大三巴牌坊與澳門手信街！',
  },
  {
    id: 'macau_cotai',
    name: '路氹金光渡假村廣場',
    region: '澳門路氹城',
    icon: '✨',
    x: 10740,
    y: 3600,
    desc: '飛抵路氹豪華渡假村區與氹仔葡撻專門店！',
  },
];

interface Props {
  coins: number;
  career: CareerId;
  ownsPeakVilla: boolean;
  onFlyHelicopter: (dest: HelipadDest, fee: number) => void;
  onClose: () => void;
}

export const HelipadModal: React.FC<Props> = ({
  coins,
  career,
  ownsPeakVilla,
  onFlyHelicopter,
  onClose,
}) => {
  const isFree = ownsPeakVilla || career === 'pilot';
  const fee = isFree ? 0 : 120;

  return (
    <ModalFrame maxWidthClass="max-w-2xl">
      <ModalHeader
        title="🚁 港澳觀光直升機停機坪"
        onClose={onClose}
        bgClass="bg-gradient-to-r from-indigo-600 to-sky-600"
      />
      <div className="p-5 space-y-3 bg-slate-50 max-h-[72vh] overflow-y-auto">
        <div className="text-xs font-bold text-indigo-800">
          {ownsPeakVilla
            ? '🏰 山頂別墅業主尊享：免費起降私人直升機飛越港珠澳！'
            : career === 'pilot'
              ? '✈️ 機師制服特權：免費駕駛觀光直升機！'
              : '搭乘觀光直升機俯瞰港珠澳大灣區（買下山頂別墅或穿機師制服即可免費起降！）'}
        </div>
        <div className="flex items-center justify-between bg-indigo-50 border-2 border-indigo-200 rounded-2xl px-4 py-2.5 text-sm font-black text-indigo-900">
          <span>💰 身上現金：🪙 {coins.toLocaleString()}</span>
          <span>
            {isFree ? '🎉 本趟直升機起降：免費！' : `🚁 觀光包機費用：🪙 ${fee}`}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {HELIPAD_DESTINATIONS.map((dest) => {
            const canFly = coins >= fee;
            return (
              <div
                key={dest.id}
                className="bg-white rounded-2xl border-2 border-indigo-100 hover:border-indigo-400 p-3.5 flex flex-col justify-between gap-2 shadow-sm"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-black text-slate-800">
                      {dest.icon} {dest.name}
                    </span>
                    <span className="text-[10px] font-black bg-indigo-100 text-indigo-800 px-2 py-0.5 rounded-full">
                      {dest.region}
                    </span>
                  </div>
                  <p className="text-xs font-bold text-slate-600 mt-1">{dest.desc}</p>
                </div>
                <button
                  disabled={!canFly}
                  onClick={() => onFlyHelicopter(dest, fee)}
                  className={`w-full py-2 rounded-xl font-black text-sm transition-all ${
                    canFly
                      ? 'bg-indigo-600 hover:bg-indigo-500 text-white shadow cursor-pointer active:scale-[0.98]'
                      : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                  }`}
                >
                  {isFree
                    ? '🚁 免費起飛直達！'
                    : canFly
                      ? `🚁 起飛前往（🪙 ${fee}）`
                      : `現金不足（需 🪙 ${fee}）`}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </ModalFrame>
  );
};
