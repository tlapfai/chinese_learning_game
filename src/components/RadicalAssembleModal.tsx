import { useEffect, useState } from 'react';
import { playSFX, speakCantonese } from '../engine/audioEngine';
import type { ActiveMission } from '../types/game';
import { ModalFrame, ModalHeader } from './ModalFrame';

interface RadicalAssembleModalProps {
  mission: ActiveMission;
  soundOn: boolean;
  onComplete: () => void;
  onClose: () => void;
}

export function RadicalAssembleModal({
  mission,
  soundOn,
  onComplete,
  onClose,
}: RadicalAssembleModalProps) {
  const [assembled, setAssembled] = useState(false);
  const [speechDone, setSpeechDone] = useState(false);

  const parts = mission.radicalRequired ?? ['日', '月'];
  const targetChar = mission.radicalTargetChar ?? '明';
  const explain = mission.radicalExplain ?? '';

  useEffect(() => {
    if (!assembled) return;
    const cancel = speakCantonese(explain, soundOn, () => setSpeechDone(true));
    return cancel;
  }, [assembled, explain, soundOn]);

  const handleAssemble = () => {
    if (assembled) return;
    setAssembled(true);
    playSFX('magic', soundOn);
  };

  return (
    <ModalFrame maxWidthClass="max-w-lg">
      <ModalHeader bgClass="bg-teal-600" title="🧩 城市找字・部首拼裝修復" onClose={onClose} />
      <div className="p-5 text-center bg-gradient-to-b from-teal-50/50 to-white space-y-4">
        <div className="text-sm font-black text-teal-900">
          你已經在街頭找齊了被風吹散的 2 個部首零件！點擊下方按鈕把它們合體成完整的繁體字吧：
        </div>

        <div className="flex items-center justify-center gap-3 my-2">
          <div className="w-18 h-18 rounded-2xl border-4 border-teal-400 bg-white flex items-center justify-center text-4xl font-black text-teal-900">
            {parts[0]}
          </div>
          <span className="text-2xl font-black text-teal-700">＋</span>
          <div className="w-18 h-18 rounded-2xl border-4 border-teal-400 bg-white flex items-center justify-center text-4xl font-black text-teal-900">
            {parts[1]}
          </div>
          <span className="text-2xl font-black text-teal-700">＝</span>
          <div
            className={`w-18 h-18 rounded-2xl border-4 flex items-center justify-center text-4xl font-black transition-all ${
              assembled
                ? 'border-emerald-400 bg-emerald-500 text-white scale-110'
                : 'border-amber-400 bg-amber-50 text-amber-800'
            }`}
          >
            {assembled ? targetChar : '？'}
          </div>
        </div>

        {!assembled ? (
          <button
            type="button"
            data-testid="radical-combine-btn"
            onClick={handleAssemble}
            className="btn-3d bg-teal-600 hover:bg-teal-500 text-white font-black text-lg px-8 py-3 rounded-2xl cursor-pointer"
          >
            合體拼裝漢字
          </button>
        ) : (
          <div className="bg-emerald-50 border-2 border-emerald-400 rounded-2xl p-4 space-y-3">
            <div className="text-sm sm:text-base font-black text-emerald-900">
              {parts[0]} ＋ {parts[1]} ＝ {targetChar}。{explain}
            </div>
            <button
              type="button"
              data-testid="radical-finish-btn"
              disabled={!speechDone}
              onClick={onComplete}
              className={`btn-3d font-black px-7 py-2.5 rounded-2xl text-base ${
                speechDone
                  ? 'bg-emerald-600 hover:bg-emerald-500 text-white animate-pop cursor-pointer'
                  : 'bg-slate-300 text-slate-600 cursor-not-allowed'
              }`}
            >
              {speechDone ? '完成修復領取獎勵 ➡️' : '正在朗讀字理說明……'}
            </button>
          </div>
        )}
      </div>
    </ModalFrame>
  );
}
