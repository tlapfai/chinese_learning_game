import { useEffect, useMemo, useRef, useState } from 'react';
import { playSFX, speakCantonese, stopSpeech } from '../engine/audioEngine';
import { buildAlchemySession, shuffle } from '../engine/quizEngine';
import { ModalFrame, ProgressHeader } from './ModalFrame';

interface AlchemyModalProps {
  missionId: string;
  title: string;
  soundOn: boolean;
  onRecordMastery: (char: string | undefined, isCorrect: boolean, elapsedMs: number) => void;
  onComplete: (missionId: string, title: string, isPerfect: boolean) => void;
  onClose: () => void;
}

export function AlchemyModal({
  missionId,
  title,
  soundOn,
  onRecordMastery,
  onComplete,
  onClose,
}: AlchemyModalProps) {
  const list = useMemo(() => buildAlchemySession(10), []);
  const [idx, setIdx] = useState(0);
  const [chosenIndices, setChosenIndices] = useState<number[]>([]);
  const [solved, setSolved] = useState(false);
  const [speechDone, setSpeechDone] = useState(false);
  const [hadMistake, setHadMistake] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const cancelSpeechRef = useRef<(() => void) | null>(null);
  const resetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const current = list[idx];
  const shuffledPool = useMemo(() => (current ? shuffle(current.pool) : []), [current]);

  useEffect(() => {
    if (!current) return;
    setChosenIndices([]);
    setSolved(false);
    setSpeechDone(false);
    setErrorMsg('');

    cancelSpeechRef.current?.();
    cancelSpeechRef.current = speakCantonese(
      `請揀出兩個部件，合體變成「${current.target}」字！`,
      soundOn
    );

    return () => {
      cancelSpeechRef.current?.();
      if (resetTimerRef.current) clearTimeout(resetTimerRef.current);
    };
  }, [idx, current, soundOn]);

  useEffect(() => {
    return () => {
      stopSpeech();
      if (resetTimerRef.current) clearTimeout(resetTimerRef.current);
    };
  }, []);

  if (!current) return null;

  const pickPart = (poolIdx: number) => {
    if (solved || chosenIndices.length >= 2 || chosenIndices.includes(poolIdx)) return;

    const nextChosen = [...chosenIndices, poolIdx];
    setChosenIndices(nextChosen);
    setErrorMsg('');
    playSFX('coin', soundOn);

    if (nextChosen.length === 2) {
      const pickedParts = nextChosen.map((i) => shuffledPool[i]);
      const sortedPicked = [...pickedParts].sort().join('|');
      const sortedExpected = [...current.parts].sort().join('|');

      if (sortedPicked === sortedExpected) {
        setSolved(true);
        setSpeechDone(false);
        playSFX('magic', soundOn);
        onRecordMastery(current.target, true, 2500);

        cancelSpeechRef.current?.();
        cancelSpeechRef.current = speakCantonese(current.explain, soundOn, () => {
          setSpeechDone(true);
        });
      } else {
        setHadMistake(true);
        playSFX('bonk', soundOn);
        onRecordMastery(current.target, false, 3000);
        setErrorMsg('這兩個部件不能合成目標字，請再試一次！');
        cancelSpeechRef.current?.();
        cancelSpeechRef.current = speakCantonese('唔係呢兩個部件，再試一次啦！', soundOn);

        if (resetTimerRef.current) clearTimeout(resetTimerRef.current);
        resetTimerRef.current = setTimeout(() => {
          setChosenIndices([]);
        }, 700);
      }
    }
  };

  const handleManualNext = () => {
    if (!solved || !speechDone) return;
    stopSpeech();
    if (idx + 1 >= list.length) {
      onComplete(missionId, title, !hadMistake);
    } else {
      setIdx((n) => n + 1);
    }
  };

  const handleDropPart = (e: React.DragEvent) => {
    e.preventDefault();
    const raw = e.dataTransfer.getData('text/plain');
    const poolIdx = Number(raw);
    if (Number.isInteger(poolIdx)) {
      pickPart(poolIdx);
    }
  };

  return (
    <ModalFrame>
      <ProgressHeader
        bgClass="bg-teal-600"
        title={title}
        currentIdx={idx}
        total={list.length}
        onClose={() => {
          stopSpeech();
          onClose();
        }}
      />
      <div className="p-4 sm:p-5 text-center bg-gradient-to-b from-teal-50/50 to-white overflow-y-auto nice-scroll">
        <div className="bg-white border-4 border-teal-300 rounded-3xl p-4 mb-4 max-w-lg mx-auto">
          <div className="text-sm font-black text-teal-800 mb-1">
            請點擊或拖曳兩個正確部件，合體變成以下繁體字：
          </div>
          <div data-testid="alchemy-target" className="text-6xl font-black text-slate-900 my-1">
            {current.target}
          </div>
          <button
            type="button"
            onClick={() =>
              speakCantonese(
                solved
                  ? current.explain
                  : `請揀出兩個部件，合體變成「${current.target}」字！`,
                soundOn
              )
            }
            className="btn-3d bg-teal-500 text-white text-xs font-black px-3 py-1 rounded-xl mt-1 cursor-pointer"
          >
            重聽提示
          </button>
        </div>

        {/* Synthesis Slots (Support Drop) */}
        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={handleDropPart}
          className="flex items-center justify-center gap-3 mb-4"
        >
          <div className="w-16 h-16 rounded-2xl border-4 border-dashed border-teal-400 bg-white flex items-center justify-center text-3xl font-black text-teal-900">
            {chosenIndices[0] !== undefined ? shuffledPool[chosenIndices[0]] : '？'}
          </div>
          <span className="text-2xl font-black text-teal-700">＋</span>
          <div className="w-16 h-16 rounded-2xl border-4 border-dashed border-teal-400 bg-white flex items-center justify-center text-3xl font-black text-teal-900">
            {chosenIndices[1] !== undefined ? shuffledPool[chosenIndices[1]] : '？'}
          </div>
          <span className="text-2xl font-black text-teal-700">＝</span>
          <div
            className={`w-16 h-16 rounded-2xl border-4 flex items-center justify-center text-3xl font-black transition-colors ${
              solved
                ? 'border-emerald-400 bg-emerald-500 text-white'
                : 'border-amber-400 bg-amber-50 text-amber-800'
            }`}
          >
            {solved ? current.target : '？'}
          </div>
        </div>

        {/* Draggable & Clickable Radical Pool */}
        <div className="grid grid-cols-4 gap-2.5 max-w-md mx-auto mb-4">
          {shuffledPool.map((part, i) => {
            const used = chosenIndices.includes(i);
            return (
              <button
                key={`${idx}-${i}-${part}`}
                type="button"
                data-testid={`alchemy-part-${i}`}
                data-part={part}
                draggable={!used && !solved}
                onDragStart={(e) => e.dataTransfer.setData('text/plain', String(i))}
                disabled={used || solved}
                onClick={() => pickPart(i)}
                className={`btn-3d bg-white hover:bg-teal-50 border-4 border-teal-300 rounded-2xl py-3 text-3xl font-black text-slate-800 cursor-pointer ${
                  used || solved ? 'opacity-40 cursor-default' : ''
                }`}
              >
                {part}
              </button>
            );
          })}
        </div>

        {/* Etymology Breakdown & STRICTLY MANUAL Next Button */}
        {solved && (
          <div
            data-testid="alchemy-explain-box"
            className="max-w-lg mx-auto bg-emerald-50 border-2 border-emerald-400 rounded-2xl p-4"
          >
            <div className="text-sm sm:text-base font-black text-emerald-900 mb-3">
              {current.parts[0]} ＋ {current.parts[1]} ＝ {current.target}。{current.explain}
            </div>
            <button
              id="alchNextBtn"
              data-testid="alchemy-next-btn"
              type="button"
              disabled={!speechDone}
              onClick={handleManualNext}
              className={`btn-3d font-black px-7 py-2.5 rounded-2xl text-base transition ${
                speechDone
                  ? 'bg-emerald-600 hover:bg-emerald-500 text-white animate-pop cursor-pointer'
                  : 'bg-slate-300 text-slate-600 cursor-not-allowed'
              }`}
            >
              {speechDone ? '下一題 ➡️' : '正在朗讀字理說明……'}
            </button>
          </div>
        )}

        <div className="mt-2 h-6 font-black text-sm text-rose-600">{errorMsg}</div>
      </div>
    </ModalFrame>
  );
}
