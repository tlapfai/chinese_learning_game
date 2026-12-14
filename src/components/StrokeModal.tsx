import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { playSFX, speakCantonese, speakThenWait2s, stopSpeech } from '../engine/audioEngine';
import { buildStrokeSession } from '../engine/quizEngine';
import { ModalFrame, ProgressHeader } from './ModalFrame';

interface StrokeModalProps {
  missionId: string;
  title: string;
  soundOn: boolean;
  onRecordMastery: (char: string | undefined, isCorrect: boolean, elapsedMs: number) => void;
  onComplete: (missionId: string, title: string, isPerfect: boolean) => void;
  onClose: () => void;
}

export function StrokeModal({
  missionId,
  title,
  soundOn,
  onRecordMastery,
  onComplete,
  onClose,
}: StrokeModalProps) {
  const list = useMemo(() => buildStrokeSession(10), []);
  const [idx, setIdx] = useState(0);
  const [locked, setLocked] = useState(false);
  const [feedback, setFeedback] = useState<{ text: string; kind: 'ok' | 'err' } | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const inkPointsRef = useRef(0);
  const cancelSpeechRef = useRef<(() => void) | null>(null);

  const current = list[idx];

  const drawGuide = useCallback(() => {
    const sc = canvasRef.current;
    if (!sc || !current) return;
    const sctx = sc.getContext('2d');
    if (!sctx) return;

    sctx.clearRect(0, 0, sc.width, sc.height);
    // 田字格 dashed guide
    sctx.strokeStyle = '#cbd5e1';
    sctx.lineWidth = 1.5;
    sctx.setLineDash([6, 6]);
    sctx.beginPath();
    sctx.moveTo(115, 0);
    sctx.lineTo(115, 230);
    sctx.moveTo(0, 115);
    sctx.lineTo(230, 115);
    sctx.stroke();
    sctx.setLineDash([]);

    // Soft glowing template character
    sctx.save();
    sctx.shadowColor = 'rgba(99, 102, 241, 0.35)';
    sctx.shadowBlur = 10;
    sctx.fillStyle = '#e2e8f0';
    sctx.font = '900 165px "Noto Sans TC", sans-serif';
    sctx.textAlign = 'center';
    sctx.textBaseline = 'middle';
    sctx.fillText(current.char, 115, 122);
    sctx.restore();

    inkPointsRef.current = 0;
  }, [current]);

  useEffect(() => {
    if (!current) return;
    setLocked(false);
    setFeedback(null);
    drawGuide();

    cancelSpeechRef.current?.();
    cancelSpeechRef.current = speakCantonese(
      `請跟我描寫「${current.char}」字。${current.guide}`,
      soundOn
    );

    return () => {
      cancelSpeechRef.current?.();
    };
  }, [idx, current, soundOn, drawGuide]);

  useEffect(() => {
    return () => stopSpeech();
  }, []);

  if (!current) return null;

  const getPos = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const sc = canvasRef.current!;
    const r = sc.getBoundingClientRect();
    return {
      x: (e.clientX - r.left) * (sc.width / r.width),
      y: (e.clientY - r.top) * (sc.height / r.height),
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (locked) return;
    const sc = canvasRef.current;
    if (!sc) return;
    const sctx = sc.getContext('2d');
    if (!sctx) return;

    drawingRef.current = true;
    sc.setPointerCapture(e.pointerId);
    const p = getPos(e);
    sctx.strokeStyle = '#4f46e5';
    sctx.lineWidth = 13;
    sctx.lineCap = 'round';
    sctx.lineJoin = 'round';
    sctx.beginPath();
    sctx.moveTo(p.x, p.y);
    inkPointsRef.current += 2;
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current || locked) return;
    const sc = canvasRef.current;
    if (!sc) return;
    const sctx = sc.getContext('2d');
    if (!sctx) return;
    const p = getPos(e);
    sctx.lineTo(p.x, p.y);
    sctx.stroke();
    inkPointsRef.current += 1;
  };

  const handlePointerUp = () => {
    drawingRef.current = false;
  };

  const handleSubmit = () => {
    if (locked) return;
    if (inkPointsRef.current < 10) {
      playSFX('bonk', soundOn);
      setFeedback({ text: '請沿著田字格裡的字形描寫出完整筆劃！', kind: 'err' });
      return;
    }

    setLocked(true);
    playSFX('correct', soundOn);
    onRecordMastery(current.char, true, 2000);
    setFeedback({
      text: `「${current.char}」字寫得很工整！（朗讀完畢後 2 秒進入下一題）`,
      kind: 'ok',
    });

    cancelSpeechRef.current?.();
    cancelSpeechRef.current = speakThenWait2s(
      `寫得好靚呀！呢個係「${current.char}」字！`,
      soundOn,
      () => {
        if (idx + 1 >= list.length) {
          onComplete(missionId, title, true);
        } else {
          setIdx((n) => n + 1);
        }
      }
    );
  };

  return (
    <ModalFrame>
      <ProgressHeader
        bgClass="bg-indigo-600"
        title={title}
        currentIdx={idx}
        total={list.length}
        onClose={() => {
          stopSpeech();
          onClose();
        }}
      />
      <div className="p-4 text-center bg-gradient-to-b from-indigo-50/50 to-white overflow-y-auto nice-scroll">
        <div className="text-sm font-black text-indigo-900 mb-1">
          共 {current.strokeCount} 畫・{current.guide}
        </div>
        <div className="relative inline-block bg-white border-4 border-indigo-300 rounded-3xl overflow-hidden shadow-inner my-2">
          <canvas
            ref={canvasRef}
            width={230}
            height={230}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            className="block touch-none cursor-crosshair"
          />
        </div>
        <div className="flex items-center justify-center gap-2.5 mt-3">
          <button
            type="button"
            onClick={() =>
              speakCantonese(`請跟我描寫「${current.char}」字。${current.guide}`, soundOn)
            }
            className="btn-3d bg-sky-500 text-white font-black px-4 py-2 rounded-xl text-sm cursor-pointer"
          >
            重聽筆順
          </button>
          <button
            type="button"
            disabled={locked}
            onClick={drawGuide}
            className="btn-3d bg-slate-200 text-slate-700 font-black px-4 py-2 rounded-xl text-sm cursor-pointer disabled:opacity-50"
          >
            重畫
          </button>
          <button
            type="button"
            disabled={locked}
            onClick={handleSubmit}
            className="btn-3d bg-indigo-600 hover:bg-indigo-500 text-white font-black px-6 py-2 rounded-xl text-sm cursor-pointer disabled:opacity-50"
          >
            施放筆順魔法
          </button>
        </div>
        <div
          className={`mt-2.5 min-h-[24px] text-sm font-black ${
            feedback?.kind === 'err' ? 'text-rose-600' : 'text-emerald-600'
          }`}
        >
          {feedback?.text || ''}
        </div>
      </div>
    </ModalFrame>
  );
}
