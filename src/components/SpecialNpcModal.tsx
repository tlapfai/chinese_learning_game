import { useEffect, useState } from 'react';
import {
  CHEF_RECIPE_CARDS,
  CNY_RIDDLE_QUIZZES,
  DOCTOR_PATIENT_QUIZZES,
  MIDAUTUMN_LANTERN_QUIZZES,
  RIDDLE_BLITZ_POOL,
  STRAY_PET_CHALLENGES,
  TRAFFIC_WARDEN_QUIZZES,
  TYCOON_ANTIQUE_QUIZZES,
} from '../data/stageBData';
import { playSFX, speakCantonese } from '../engine/audioEngine';
import type { GameState, SpecialNpcKind } from '../types/game';
import { ModalFrame, ModalHeader } from './ModalFrame';

interface SpecialNpcModalProps {
  npcKind: SpecialNpcKind | 'chef_meal' | 'doctor_care' | 'cny_riddle' | 'midautumn_lantern';
  npcName: string;
  extra?: Record<string, unknown>;
  state: GameState;
  onSuccessReward: (coins: number, message: string, streak?: number, chefBoost?: boolean) => void;
  onCancel: () => void;
}

export function SpecialNpcModal({
  npcKind,
  npcName,
  extra,
  state,
  onSuccessReward,
  onCancel,
}: SpecialNpcModalProps) {
  // 30-second countdown for Riddle Master
  const [timeLeft, setTimeLeft] = useState(30);
  const [rIdx, setRIdx] = useState(0);
  const [streak, setStreak] = useState(0);
  const [feedback, setFeedback] = useState<string | null>(null);

  const isBlitz = npcKind === 'riddle_master';
  useEffect(() => {
    if (!isBlitz) return;
    if (timeLeft <= 0) {
      onSuccessReward(Math.max(20, streak * 18), `🖌️ 30 秒成語擂台結束！連勝 ${streak} 題！`, streak);
      return;
    }
    const timer = window.setTimeout(() => setTimeLeft((s) => s - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [isBlitz, timeLeft, streak, onSuccessReward]);

  // 1. 30s Riddle Master Blitz
  if (npcKind === 'riddle_master') {
    const q = RIDDLE_BLITZ_POOL[rIdx % RIDDLE_BLITZ_POOL.length];
    return (
      <ModalFrame>
        <ModalHeader
          bgClass="bg-amber-800"
          title={`🖌️ ${npcName}｜剩餘 ${timeLeft} 秒 · 連勝 ${streak}（最高 ${state.riddleBestStreak}）`}
          onClose={onCancel}
        />
        <div className="p-5 bg-amber-50 space-y-4">
          <div className="text-lg sm:text-xl font-black text-slate-900 bg-white border-2 border-amber-300 rounded-2xl p-4">
            {q.prompt}
          </div>
          {feedback && (
            <div className="text-center font-black text-sm text-emerald-700">{feedback}</div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {q.options.map((opt) => (
              <button
                key={opt.label}
                type="button"
                onClick={() => {
                  if (opt.correct) {
                    playSFX('correct', state.soundOn);
                    setStreak((s) => s + 1);
                    setFeedback('✅ 答對了！繼續連勝！');
                  } else {
                    playSFX('bonk', state.soundOn);
                    setFeedback(`❌ 正確答案是「${q.correctLabel}」`);
                  }
                  setRIdx((i) => i + 1);
                }}
                className="btn-3d bg-white hover:bg-amber-100 border-2 border-amber-400 rounded-2xl py-4 font-black text-lg text-slate-900 cursor-pointer"
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </ModalFrame>
    );
  }

  // 2. Stray Pet Feeding Challenge
  if (npcKind === 'stray_pet') {
    const species = ((extra?.petSpecies as '花貓' | '柴犬' | '公園小猴') ?? '花貓');
    const challenge = STRAY_PET_CHALLENGES[species];
    return (
      <ModalFrame maxWidthClass="max-w-lg">
        <ModalHeader bgClass="bg-emerald-700" title={`🐾 安撫「${npcName}」`} onClose={onCancel} />
        <div className="p-5 bg-emerald-50 space-y-4">
          <p className="font-black text-base text-slate-900">{challenge.prompt}</p>
          <div className="grid grid-cols-2 gap-2.5">
            {challenge.options.map((food) => (
              <button
                key={food}
                type="button"
                onClick={() => {
                  if (food === challenge.correctFood) {
                    playSFX('win', state.soundOn);
                    speakCantonese(`好叻！成功哄返${species}！`, state.soundOn);
                    onSuccessReward(45, `🐾 成功用「${food}」哄回「${npcName}」，獲得愛心賞金 +45 🪙！`);
                  } else {
                    playSFX('bonk', state.soundOn);
                    setFeedback(`😅 ${species} 搖搖頭，牠不吃「${food}」喔，再選一次！`);
                  }
                }}
                className="btn-3d bg-white hover:bg-emerald-100 border-2 border-emerald-400 rounded-2xl py-4 font-black text-lg cursor-pointer"
              >
                {food}
              </button>
            ))}
          </div>
          {feedback && <p className="text-xs font-black text-rose-600 text-center">{feedback}</p>}
        </div>
      </ModalFrame>
    );
  }

  // 3. Chef HK Energy Meal Word-Card Crafting
  if (npcKind === 'chef_meal') {
    const recipe = CHEF_RECIPE_CARDS[rIdx % CHEF_RECIPE_CARDS.length];
    return (
      <ModalFrame maxWidthClass="max-w-lg">
        <ModalHeader bgClass="bg-orange-600" title={`👨‍🍳 現做港式能量餐：${recipe.icon} ${recipe.dish}`} onClose={onCancel} />
        <div className="p-5 bg-orange-50 space-y-4">
          <div className="bg-white border-2 border-orange-300 rounded-2xl p-4 font-black text-base text-slate-900">
            {recipe.prompt}
          </div>
          <p className="text-xs font-bold text-orange-800">完成效果：{recipe.desc}</p>
          <div className="grid grid-cols-1 gap-2">
            {recipe.options.map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => {
                  if (opt === recipe.correct) {
                    playSFX('win', state.soundOn);
                    onSuccessReward(20, `${recipe.icon} 做成「${recipe.dish}」！免費回體力＋10 秒衝刺（雙人夥伴同步加速）！`, undefined, true);
                  } else {
                    playSFX('bonk', state.soundOn);
                    setFeedback('😅 味道怪怪的，再選一次正確食材！');
                  }
                }}
                className="btn-3d bg-white hover:bg-orange-100 border-2 border-orange-400 rounded-2xl py-3 font-black text-base cursor-pointer"
              >
                {opt}
              </button>
            ))}
          </div>
          {feedback && <p className="text-xs font-black text-rose-600 text-center">{feedback}</p>}
        </div>
      </ModalFrame>
    );
  }

  // 4. Single-question challenge NPCs (traffic_warden, tycoon, doctor_care, cny_riddle, midautumn_lantern)
  const pool =
    npcKind === 'traffic_warden'
      ? TRAFFIC_WARDEN_QUIZZES
      : npcKind === 'tycoon'
        ? TYCOON_ANTIQUE_QUIZZES
        : npcKind === 'doctor_care'
          ? DOCTOR_PATIENT_QUIZZES
          : npcKind === 'cny_riddle'
            ? CNY_RIDDLE_QUIZZES
            : npcKind === 'midautumn_lantern'
              ? MIDAUTUMN_LANTERN_QUIZZES
              : RIDDLE_BLITZ_POOL;

  const q = pool[Math.floor((npcName.length + rIdx) % pool.length)];
  const rewardMap: Record<string, number> = {
    traffic_warden: 0,
    tycoon: 85,
    doctor_care: 45,
    cny_riddle: 55,
    midautumn_lantern: 55,
  };
  const coins = rewardMap[npcKind] ?? 35;

  return (
    <ModalFrame maxWidthClass="max-w-lg">
      <ModalHeader
        bgClass={npcKind === 'traffic_warden' ? 'bg-amber-700' : 'bg-indigo-700'}
        title={`${npcName}`}
        onClose={onCancel}
      />
      <div className="p-5 bg-slate-50 space-y-4">
        <div className="bg-white border-2 border-indigo-200 rounded-2xl p-4 font-black text-base text-slate-900">
          {q.prompt}
        </div>
        <div className="grid grid-cols-1 gap-2">
          {q.options.map((opt) => (
            <button
              key={opt.label}
              type="button"
              onClick={() => {
                if (opt.correct) {
                  playSFX('win', state.soundOn);
                  speakCantonese(q.answerSpeak, state.soundOn);
                  onSuccessReward(
                    coins,
                    npcKind === 'traffic_warden'
                      ? '✅ 答對交通安全題！交通督導員笑著免除你的罰單！'
                      : `🎉 答對了！獲得 +${coins} 🪙 獎勵！`
                  );
                } else {
                  playSFX('bonk', state.soundOn);
                  setFeedback(`😅 再想想喔！這題答案不是「${opt.label}」`);
                  setRIdx((i) => i + 1);
                }
              }}
              className="btn-3d bg-white hover:bg-indigo-50 border-2 border-indigo-300 rounded-2xl py-3 px-4 font-black text-sm sm:text-base text-slate-900 cursor-pointer"
            >
              {opt.label}
            </button>
          ))}
        </div>
        {feedback && <p className="text-xs font-black text-rose-600 text-center">{feedback}</p>}
      </div>
    </ModalFrame>
  );
}
