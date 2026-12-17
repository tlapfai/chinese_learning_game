import React, { useMemo, useState } from 'react';
import { FACTION_INFO } from '../data/sandboxData';
import { playSFX, speakCantonese } from '../engine/audioEngine';
import { shuffle } from '../engine/quizEngine';
import type { FactionGraffitiDef } from '../types/game';

interface GraffitiCleanModalProps {
  graffiti: FactionGraffitiDef;
  soundOn: boolean;
  onCleaned: (graffiti: FactionGraffitiDef) => void;
  onClose: () => void;
}

export const GraffitiCleanModal: React.FC<GraffitiCleanModalProps> = ({
  graffiti,
  soundOn,
  onCleaned,
  onClose,
}) => {
  const faction = FACTION_INFO[graffiti.factionId];
  const options = useMemo(
    () => shuffle([graffiti.correctChar, ...graffiti.distractors]),
    [graffiti]
  );
  const [wrongMsg, setWrongMsg] = useState('');

  const handlePick = (ch: string) => {
    if (ch === graffiti.correctChar) {
      playSFX('win', soundOn);
      speakCantonese(`正確寫法係${graffiti.correctWord}！`, soundOn);
      onCleaned(graffiti);
    } else {
      playSFX('bonk', soundOn);
      setWrongMsg(`不是「${ch}」喔！提示：${graffiti.hint}`);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/75 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-3xl border-4 border-fuchsia-400 bg-white p-6 shadow-2xl">
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-black text-slate-900">
              {faction.icon} 清理「{faction.name}」錯字塗鴉
            </h2>
            <p className="text-xs font-bold text-slate-500">
              修好錯字可獲 +35 陣營聲望、+25 金幣並解鎖該區折扣與專屬塗裝！
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-slate-100 px-3 py-1.5 text-xs font-black text-slate-600 hover:bg-slate-200"
          >
            ✕ 取消
          </button>
        </div>

        <div className="mb-4 rounded-2xl border-2 border-fuchsia-200 bg-fuchsia-50 p-4 text-center">
          <div className="text-xs font-bold text-fuchsia-700">牆上的錯字塗鴉：</div>
          <div className="mt-1 text-3xl font-black tracking-widest text-fuchsia-950">
            {graffiti.corruptedWord}
          </div>
          <p className="mt-2 text-xs font-bold text-slate-600">
            請選出正確的字，把「{graffiti.wrongChar}」替換還原成正確詞語！
          </p>
        </div>

        {wrongMsg && (
          <div className="mb-3 rounded-xl bg-rose-50 px-3 py-2 text-xs font-black text-rose-700">
            {wrongMsg}
          </div>
        )}

        <div className="grid grid-cols-3 gap-3">
          {options.map((ch) => (
            <button
              key={ch}
              type="button"
              onClick={() => handlePick(ch)}
              className="rounded-2xl border-2 border-fuchsia-200 bg-white py-4 text-2xl font-black text-slate-900 shadow-sm transition hover:border-fuchsia-500 hover:bg-fuchsia-50"
            >
              {ch}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
