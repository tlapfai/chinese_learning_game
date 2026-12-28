import React, { useEffect, useState } from 'react';
import { DISTRICTS, getBuildingById, getDistrictAt } from '../data/cityMap';
import { GOLDEN_RADICALS, RADIO_RIDDLES } from '../data/sandboxData';
import type { GameState, RadioChannelId, RobberEntity } from '../types/game';

interface CityRadioBarProps {
  visible: boolean;
  state: GameState;
  robbers: RobberEntity[];
  onSetChannel: (ch: RadioChannelId) => void;
}

const CHANNELS: { id: RadioChannelId; label: string; badge: string }[] = [
  { id: 'news', label: '城市新聞台', badge: '📰' },
  { id: 'riddle', label: '文字猜謎台', badge: '🧩' },
  { id: 'deals', label: '生活優惠台', badge: '🏷️' },
];

export const CityRadioBar: React.FC<CityRadioBarProps> = ({
  visible,
  state,
  robbers,
  onSetChannel,
}) => {
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (!visible) return;
    const timer = window.setInterval(() => setTick((n) => n + 1), 6500);
    return () => window.clearInterval(timer);
  }, [visible]);

  if (!visible) return null;

  const flashBld = getBuildingById(state.flashSaleBuildingId);
  const freeRobber = robbers.find((r) => r.jailedSec <= 0);
  const robberDistrictName = freeRobber
    ? DISTRICTS[getDistrictAt(freeRobber.x, freeRobber.y)].name
    : null;
  const uncollectedIslandRadical = GOLDEN_RADICALS.find(
    (g) => g.district === 'ocean' && !state.collectedRadicalIds.includes(g.id)
  );

  let headline = '';
  if (state.radioChannel === 'news') {
    const newsItems = [
      robberDistrictName
        ? `市民目擊通報：剛才有人在「${robberDistrictName}」附近看見穿著條紋衣的神秘人出沒，請大家把現金存進香港銀行或 ATM！`
        : '平安快訊：目前兩名條紋衣小偷都在警察局監獄服刑中，全城治安滿分！',
      '交通快訊：啟德機場與赤臘角機場直達航班準時起降，機票僅需 100 金幣！',
      '公務表揚：開上消防車、救護車或冰淇淋車按 J 鍵即可挑戰連勝副業賺獎金！',
    ];
    headline = newsItems[tick % newsItems.length];
  } else if (state.radioChannel === 'riddle') {
    headline = RADIO_RIDDLES[tick % RADIO_RIDDLES.length];
  } else {
    const dealItems = [
      `優惠快訊！「${flashBld?.name ?? '油麻地果欄'}」現在全面限時半價，快去補充體力吧！`,
      uncollectedIslandRadical
        ? `探險情報：東方青衣島似乎出現了發光的黃金部首「${uncollectedIslandRadical.char}」，快開船或搭飛機去尋寶！`
        : '尋寶喜訊：青衣島的黃金部首已經全部被你找到啦！繼續收集主城區剩餘的黃金部首吧！',
      '改裝情報：前往「潮流修車噴漆廠」幫座駕換色，不只能變帥氣還能瞬間消除禮貌督察哨子星！',
    ];
    headline = dealItems[tick % dealItems.length];
  }

  return (
    <div className="pointer-events-auto fixed left-1/2 top-[114px] z-20 flex w-[92vw] max-w-2xl -translate-x-1/2 items-center gap-2 rounded-2xl border-2 border-amber-400/90 bg-slate-900/92 px-3 py-1.5 text-white shadow-xl backdrop-blur">
      <div className="flex shrink-0 items-center gap-1">
        <span className="text-sm">📻</span>
        {CHANNELS.map((ch) => (
          <button
            key={ch.id}
            type="button"
            onClick={() => onSetChannel(ch.id)}
            className={`rounded-lg px-2 py-0.5 text-[11px] font-black transition ${
              state.radioChannel === ch.id
                ? 'bg-amber-400 text-slate-950'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            {ch.badge} {ch.label}
          </button>
        ))}
      </div>
      <div className="min-w-0 flex-1 overflow-hidden text-xs font-bold text-amber-100">
        <div className="truncate" title={headline}>
          {headline}
        </div>
      </div>
      <span className="hidden shrink-0 text-[10px] font-bold text-slate-400 sm:inline">
        按 R 換台
      </span>
    </div>
  );
};
