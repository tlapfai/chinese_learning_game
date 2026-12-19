import { useState } from 'react';
import { GACHA_POOL } from '../data/stageBData';
import { playSFX, speakCantonese } from '../engine/audioEngine';
import type { DrivingTrailId, GameState } from '../types/game';
import { ModalFrame, ModalHeader } from './ModalFrame';

interface GachaModalProps {
  state: GameState;
  onPull: (cost: number) => { ok: boolean; itemId?: string; isDuplicate?: boolean; usedPity?: boolean };
  onRedeemShard: (itemId: string, shardCost?: number) => boolean;
  onSetTrail: (trail: DrivingTrailId) => void;
  onToast: (msg: string) => void;
  onClose: () => void;
}

const PULL_COST = 60;

export function GachaModal({
  state,
  onPull,
  onRedeemShard,
  onSetTrail,
  onToast,
  onClose,
}: GachaModalProps) {
  const [lastResult, setLastResult] = useState<{
    name: string;
    icon: string;
    rarity: 'common' | 'rare';
    isDuplicate: boolean;
    usedPity: boolean;
  } | null>(null);

  const handlePull = () => {
    const res = onPull(PULL_COST);
    if (!res.ok) {
      playSFX('bonk', state.soundOn);
      onToast(`🪙 隨身現金不足 🪙 ${PULL_COST} 抽盲盒扭蛋！`);
      return;
    }
    const item = GACHA_POOL.find((g) => g.id === res.itemId);
    if (!item) return;
    setLastResult({
      name: item.name,
      icon: item.icon,
      rarity: item.rarity,
      isDuplicate: Boolean(res.isDuplicate),
      usedPity: Boolean(res.usedPity),
    });
    playSFX(item.rarity === 'rare' ? 'win' : 'magic', state.soundOn);
    speakCantonese(
      res.isDuplicate ? `抽到重複扭蛋，轉成1個碎片！` : `恭喜抽到${item.name}！`,
      state.soundOn
    );
  };

  const trails = GACHA_POOL.filter((g) => g.kind === 'trail');

  return (
    <ModalFrame maxWidthClass="max-w-2xl">
      <ModalHeader
        bgClass="bg-fuchsia-700"
        title={`🎰 漢字盲盒扭蛋機（${state.gachaOwnedIds.length}/${GACHA_POOL.length} 收藏）`}
        onClose={onClose}
      />
      <div className="p-4 sm:p-5 overflow-y-auto nice-scroll bg-fuchsia-50/40 space-y-4">
        <div className="bg-white border-2 border-fuchsia-200 rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="space-y-1 text-center sm:text-left">
            <div className="text-sm font-black text-slate-900">
              抽取香港懷舊海報、限定車漆與行駛尾跡光點！
            </div>
            <div className="text-xs font-bold text-slate-600">
              保底進度：{state.gachaPity}/10（第 10 抽必中未擁有！）｜ 碎片：💎 {state.gachaShards}（3 碎片可直兌）
            </div>
            <div className="text-xs font-black text-orange-700">隨身現金：🪙 {state.coins}</div>
          </div>
          <button
            type="button"
            data-testid="gacha-pull-btn"
            onClick={handlePull}
            className="btn-3d bg-fuchsia-600 hover:bg-fuchsia-500 text-white font-black px-5 py-3 rounded-2xl text-sm shrink-0 cursor-pointer"
          >
            🎰 抽一次 🪙 {PULL_COST}
          </button>
        </div>

        {lastResult && (
          <div
            className={`rounded-2xl border-4 p-4 text-center ${
              lastResult.rarity === 'rare'
                ? 'bg-amber-50 border-amber-400'
                : 'bg-sky-50 border-sky-300'
            }`}
          >
            <div className="text-4xl mb-1">{lastResult.icon}</div>
            <div className="font-black text-lg text-slate-900">
              {lastResult.usedPity ? '🌟 保底必中！' : ''}
              {lastResult.name}
            </div>
            <div className="text-xs font-bold text-slate-600 mt-0.5">
              {lastResult.isDuplicate ? '已擁有，自動轉換為 +1 💎 碎片！' : '🎉 新收藏已收入圖鑑！'}
            </div>
          </div>
        )}

        <div className="bg-white border-2 border-indigo-200 rounded-2xl p-3.5 space-y-2">
          <div className="text-xs font-black text-indigo-900">✨ 裝備行駛尾跡特效（單車／汽車皆可觸發）</div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onSetTrail('none')}
              className={`btn-3d px-3 py-1.5 rounded-xl text-xs font-black cursor-pointer ${
                state.activeTrail === 'none' ? 'bg-slate-800 text-white' : 'bg-slate-100 text-slate-700'
              }`}
            >
              關閉尾跡
            </button>
            {trails.map((tr) => {
              const owned = state.gachaOwnedIds.includes(tr.id);
              const active = tr.trailId && state.activeTrail === tr.trailId;
              return (
                <button
                  key={tr.id}
                  type="button"
                  disabled={!owned}
                  onClick={() => {
                    if (tr.trailId) {
                      onSetTrail(tr.trailId);
                      onToast(`✨ 已裝備「${tr.name}」！`);
                    }
                  }}
                  className={`btn-3d px-3 py-1.5 rounded-xl text-xs font-black ${
                    active
                      ? 'bg-fuchsia-600 text-white cursor-pointer'
                      : owned
                        ? 'bg-fuchsia-100 text-fuchsia-900 cursor-pointer'
                        : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                  }`}
                >
                  {tr.icon} {tr.name}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {GACHA_POOL.map((g) => {
            const owned = state.gachaOwnedIds.includes(g.id);
            return (
              <div
                key={g.id}
                className={`rounded-xl border-2 p-2.5 text-center space-y-1 ${
                  owned
                    ? 'bg-white border-emerald-400'
                    : 'bg-slate-100 border-slate-200 opacity-85'
                }`}
              >
                <div className="text-2xl">{g.icon}</div>
                <div className="font-black text-[11px] text-slate-900 leading-tight">{g.name}</div>
                <div className="text-[10px] font-bold text-slate-500">
                  {g.rarity === 'rare' ? '⭐ 稀有' : '普通'}
                </div>
                {!owned && state.gachaShards >= 3 && (
                  <button
                    type="button"
                    onClick={() => {
                      if (onRedeemShard(g.id, 3)) {
                        playSFX('win', state.soundOn);
                        onToast(`💎 碎片兌換成功！獲得「${g.name}」！`);
                      }
                    }}
                    className="btn-3d bg-indigo-600 text-white text-[10px] font-black px-2 py-0.5 rounded-lg cursor-pointer"
                  >
                    3 碎片兌換
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </ModalFrame>
  );
}
