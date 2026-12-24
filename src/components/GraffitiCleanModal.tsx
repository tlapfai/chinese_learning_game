import React, { useMemo, useState } from 'react';
import { FACTION_INFO } from '../data/sandboxData';
import { playSFX, speakCantonese } from '../engine/audioEngine';
import { shuffle } from '../engine/quizEngine';
import { useWrongAnswerLock } from '../hooks/useWrongAnswerLock';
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
  const { lockSec, isLocked: wrongLocked, triggerLock } = useWrongAnswerLock(10);

  const handlePick = (ch: string) => {
    if (wrongLocked) return;
    if (ch === graffiti.correctChar) {
      playSFX('win', soundOn);
      speakCantonese(`正確寫法係${graffiti.correctWord}！`, soundOn);
      onCleaned(graffiti);
    } else {
      triggerLock();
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
            disabled={wrongLocked}
            onClick={() => {
              if (!wrongLocked) onClose();
            }}
            className={`rounded-xl px-3 py-1.5 text-xs font-black ${
              wrongLocked
                ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200 cursor-pointer'
            }`}
          >
            ✕ 取消
          </button>
        </div>

        {wrongLocked && (
          <div
            data-testid="wrong-lock-banner"
            className="mb-3 rounded-xl border-2 border-rose-400 bg-rose-50 px-3 py-2 text-xs font-black text-rose-700"
          >
            ⏳ 答錯了！請再仔細看看題目，<strong>{lockSec}</strong> 秒後可重新作答…（思考保護罩生效中 🛡️）
          </div>
        )}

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
              disabled={wrongLocked}
              onClick={() => handlePick(ch)}
              className={`rounded-2xl border-2 py-4 text-2xl font-black shadow-sm transition ${
                wrongLocked
                  ? 'border-slate-300 bg-slate-200 text-slate-400 opacity-70 cursor-not-allowed'
                  : 'border-fuchsia-200 bg-white text-slate-900 hover:border-fuchsia-500 hover:bg-fuchsia-50 cursor-pointer'
              }`}
            >
              {ch}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
