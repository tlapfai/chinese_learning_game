import { useState } from 'react';
import { POKEDEX_CHARS } from '../data/pokedex';
import { speakCantonese } from '../engine/audioEngine';
import type { GameState } from '../types/game';
import { ModalFrame, ModalHeader } from './ModalFrame';

interface PokedexModalProps {
  state: GameState;
  reviewCount: number;
  onStartReview: () => void;
  onClose: () => void;
}

export function PokedexModal({
  state,
  reviewCount,
  onStartReview,
  onClose,
}: PokedexModalProps) {
  const [filter, setFilter] = useState<'all' | 'p1' | 'p2' | 'p3' | 'wrong'>('all');

  const filtered = POKEDEX_CHARS.filter((item) => {
    const m = state.mastery[item.char];
    if (filter === 'wrong') return Boolean(m && m.wrong > 0);
    if (filter === 'p1') return item.tag.includes('小一') || item.tag.includes('部件');
    if (filter === 'p2') return item.tag.includes('小二');
    if (filter === 'p3') return item.tag.includes('小三');
    return true;
  });

  const learnedCount = Object.values(state.mastery).filter((m) => m.seen > 0).length;

  return (
    <ModalFrame>
      <ModalHeader
        bgClass="bg-sky-700"
        title={`📖 漢字圖鑑（已探索 ${learnedCount} 字・點擊聽粵語讀音）`}
        onClose={onClose}
      />
      <div className="p-4 sm:p-5 overflow-y-auto nice-scroll bg-sky-50/40 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ['all', '全部'],
                ['p1', '小一'],
                ['p2', '小二'],
                ['p3', '小三'],
                ['wrong', `待溫習 (${reviewCount})`],
              ] as const
            ).map(([k, lbl]) => (
              <button
                key={k}
                type="button"
                onClick={() => setFilter(k)}
                className={`px-3 py-1 rounded-xl text-xs font-black cursor-pointer ${
                  filter === k
                    ? 'bg-sky-600 text-white shadow'
                    : 'bg-white text-slate-600 border border-slate-200'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>

          {reviewCount > 0 && (
            <button
              type="button"
              onClick={onStartReview}
              className="btn-3d bg-pink-600 text-white text-xs font-black px-3 py-1.5 rounded-xl cursor-pointer"
            >
              🔄 立即溫習錯字
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          {filtered.map((item) => {
            const m = state.mastery[item.char];
            const needsReview = Boolean(m && m.wrong > 0);
            const stars = m ? m.level : 0;

            return (
              <button
                key={item.char}
                type="button"
                onClick={() =>
                  speakCantonese(
                    `${item.char}。部首係${item.radical}部。詞語有：${item.words}。`,
                    state.soundOn
                  )
                }
                className={`btn-3d rounded-2xl border-2 p-3 text-left cursor-pointer transition ${
                  needsReview
                    ? 'bg-rose-50 border-rose-300'
                    : stars > 0
                      ? 'bg-white border-emerald-300'
                      : 'bg-white/90 border-slate-200'
                }`}
              >
                <div className="flex items-start justify-between gap-1">
                  <span className="text-3xl font-black text-slate-900 leading-none">
                    {item.char}
                  </span>
                  <span className="text-[10px] font-black px-1.5 py-0.5 rounded-lg bg-sky-100 text-sky-800">
                    部首：{item.radical}
                  </span>
                </div>
                <div className="text-xs font-bold text-slate-700 mt-2">{item.words}</div>
                <div className="flex items-center justify-between mt-1.5 text-[10px] font-black">
                  <span className="text-slate-400">{item.tag}</span>
                  <span className={needsReview ? 'text-rose-600' : 'text-amber-500'}>
                    {needsReview ? '待重溫' : '★'.repeat(stars) + '☆'.repeat(3 - stars)}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </ModalFrame>
  );
}
