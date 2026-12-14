import { useState, type MutableRefObject } from 'react';
import { getCareerById } from '../data/careers';
import { WORLD_META } from '../data/worlds';
import type { GameState } from '../types/game';

export interface DpadState {
  up: boolean;
  down: boolean;
  left: boolean;
  right: boolean;
}

interface HUDProps {
  state: GameState;
  currentZoneName: string;
  reviewCount: number;
  toastText: string | null;
  miniMapCanvasRef: MutableRefObject<HTMLCanvasElement | null>;
  dpadRef: MutableRefObject<DpadState>;
  onOpenCareer: () => void;
  onOpenBank: () => void;
  onWalkNearestFood: () => void;
  onOpenTransitGuide: () => void;
  onWalkNearestBus: () => void;
  onOpenWardrobe: () => void;
  onOpenPokedex: () => void;
  onStartReview: () => void;
  onToggleSound: () => void;
  onOpenParent: () => void;
}

export function HUD({
  state,
  currentZoneName,
  reviewCount,
  toastText,
  miniMapCanvasRef,
  dpadRef,
  onOpenCareer,
  onOpenBank,
  onWalkNearestFood,
  onOpenTransitGuide,
  onWalkNearestBus,
  onOpenWardrobe,
  onOpenPokedex,
  onStartReview,
  onToggleSound,
  onOpenParent,
}: HUDProps) {
  const [miniMapCollapsed, setMiniMapCollapsed] = useState(false);

  const career = getCareerById(state.career);
  const worldMeta = WORLD_META[state.currentWorld];
  const staminaPct = Math.round(Math.max(0, Math.min(100, state.stamina)));
  const staminaBarColor =
    staminaPct >= 55
      ? 'bg-emerald-500'
      : staminaPct >= 25
        ? 'bg-amber-500'
        : 'bg-red-500 animate-pulse';

  const setDir = (dir: keyof DpadState, pressed: boolean) => {
    dpadRef.current[dir] = pressed;
  };

  return (
    <>
      {/* Top Responsive HUD */}
      <header className="pointer-events-none fixed top-0 left-0 right-0 z-20 p-2 sm:p-3 flex flex-wrap items-start justify-between gap-2">
        {/* Left Status Pill */}
        <div className="pointer-events-auto flex items-center flex-wrap gap-1.5 bg-white/95 backdrop-blur border-2 border-amber-400 rounded-2xl px-2.5 py-1.5 shadow-lg max-w-full">
          <button
            id="hud-career-btn"
            type="button"
            onClick={onOpenCareer}
            className="flex items-center gap-1.5 bg-amber-50 hover:bg-amber-100 border border-amber-300 rounded-xl px-2 py-1 transition cursor-pointer"
            title="切換香港職業與外型"
          >
            <span className="text-xl leading-none">{career.icon}</span>
            <div className="text-left leading-tight">
              <div className="text-[10px] font-black text-indigo-700">{worldMeta.badge}</div>
              <div className="text-xs font-black text-slate-800 max-w-[115px] truncate">
                {currentZoneName}
              </div>
              <div className="text-[10px] font-bold text-emerald-700">{career.name}</div>
            </div>
          </button>

          <div
            className="flex items-center gap-1 bg-yellow-100 border border-yellow-400 rounded-xl px-2 py-1"
            title="累積星星（解鎖新區域）"
          >
            <span className="text-sm">⭐</span>
            <span id="hudStars" className="font-black text-yellow-900 text-sm">
              {state.stars}
            </span>
          </div>

          <div
            className="flex items-center gap-1 bg-orange-100 border border-orange-400 rounded-xl px-2 py-1"
            title="身上現金"
          >
            <span className="text-sm">🪙</span>
            <span id="hudCoins" className="font-black text-orange-800 text-sm">
              {state.coins}
            </span>
          </div>

          <button
            id="hud-bank-btn"
            type="button"
            onClick={onOpenBank}
            className="flex items-center gap-1 bg-emerald-100 hover:bg-emerald-200 border border-emerald-400 rounded-xl px-2 py-1 transition cursor-pointer"
            title="香港偵探銀行（過關自動派發複利息）"
          >
            <span className="text-sm">🏦</span>
            <span id="hudBank" className="font-black text-emerald-800 text-sm">
              {state.bankBalance}
            </span>
          </button>

          <button
            id="hud-stamina-btn"
            type="button"
            onClick={onWalkNearestFood}
            className="flex items-center gap-1.5 bg-lime-100 hover:bg-lime-200 border border-lime-500 rounded-xl px-2 py-1 transition cursor-pointer"
            title="體力／飽食度（點擊前往最近香港餐廳）"
          >
            <span className="text-sm">🍙</span>
            <div className="w-12 sm:w-16 h-2.5 bg-slate-200 rounded-full overflow-hidden border border-slate-300">
              <div
                className={`h-full transition-all duration-300 ${staminaBarColor}`}
                style={{ width: `${staminaPct}%` }}
              />
            </div>
            <span id="hudStaminaText" className="font-black text-lime-900 text-xs">
              {staminaPct}%
            </span>
          </button>
        </div>

        {/* Right Action Buttons */}
        <div className="pointer-events-auto flex items-center gap-1.5 flex-wrap justify-end">
          <button
            id="hud-transit-btn"
            type="button"
            onClick={onOpenTransitGuide}
            className="btn-3d bg-gradient-to-r from-red-600 to-rose-600 text-white font-black rounded-2xl px-2.5 sm:px-3 py-2 text-xs sm:text-sm flex items-center gap-1 border-2 border-red-300 cursor-pointer"
          >
            <span>🚇</span>
            <span className="hidden sm:inline">搭港鐵跨世界</span>
          </button>

          <button
            id="hud-bus-btn"
            type="button"
            onClick={onWalkNearestBus}
            className="btn-3d bg-amber-500 text-white font-black rounded-2xl px-2.5 sm:px-3 py-2 text-xs sm:text-sm flex items-center gap-1 border-2 border-amber-300 cursor-pointer"
          >
            <span>🚌</span>
            <span className="hidden md:inline">巴士站</span>
          </button>

          <button
            id="hud-career-action"
            type="button"
            onClick={onOpenCareer}
            className="btn-3d bg-emerald-600 text-white font-black rounded-2xl px-2.5 sm:px-3 py-2 text-xs sm:text-sm flex items-center gap-1 border-2 border-emerald-300 cursor-pointer"
          >
            <span>💼</span>
            <span className="hidden md:inline">職業</span>
          </button>

          <button
            id="hud-wardrobe-btn"
            type="button"
            onClick={onOpenWardrobe}
            className="btn-3d bg-violet-600 text-white font-black rounded-2xl px-2.5 sm:px-3 py-2 text-xs sm:text-sm flex items-center gap-1 border-2 border-violet-300 cursor-pointer"
          >
            <span>🎩</span>
            <span className="hidden lg:inline">衣櫃</span>
          </button>

          <button
            id="hud-pokedex-btn"
            type="button"
            onClick={onOpenPokedex}
            className="btn-3d bg-sky-600 text-white font-black rounded-2xl px-2.5 sm:px-3 py-2 text-xs sm:text-sm flex items-center gap-1 border-2 border-sky-300 cursor-pointer"
          >
            <span>📖</span>
            <span className="hidden lg:inline">圖鑑</span>
          </button>

          <button
            id="hud-review-btn"
            type="button"
            onClick={onStartReview}
            className="relative btn-3d bg-pink-600 text-white font-black rounded-2xl px-2.5 sm:px-3 py-2 text-xs sm:text-sm flex items-center gap-1 border-2 border-pink-300 cursor-pointer"
          >
            <span>🔄</span>
            <span className="hidden lg:inline">溫習</span>
            {reviewCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 bg-yellow-300 text-pink-900 text-[10px] font-black rounded-full min-w-[20px] h-5 px-1 flex items-center justify-center border border-pink-700">
                {reviewCount}
              </span>
            )}
          </button>

          <button
            id="hud-sound-btn"
            type="button"
            onClick={onToggleSound}
            className="btn-3d bg-white text-slate-800 font-black rounded-2xl px-2.5 py-2 text-sm border-2 border-slate-300 cursor-pointer"
            title="開關粵語語音與音效"
          >
            {state.soundOn ? '🔊' : '🔇'}
          </button>

          <button
            id="hud-parent-btn"
            type="button"
            onClick={onOpenParent}
            className="btn-3d bg-slate-700 text-white font-black rounded-2xl px-2.5 py-2 text-sm border-2 border-slate-500 cursor-pointer"
            title="家長設定"
          >
            ⚙️
          </button>
        </div>
      </header>

      {/* Collapsible Bottom-Right Real-Time City Mini-Map */}
      <div className="fixed bottom-3 right-3 z-20 bg-slate-900/90 border-2 border-amber-400 rounded-2xl p-1.5 shadow-xl">
        <div className="flex items-center justify-between gap-2 px-1 pb-1">
          <span className="text-[10px] font-black text-amber-300">🗺️ 香港城市地圖</span>
          <button
            type="button"
            onClick={() => setMiniMapCollapsed((v) => !v)}
            className="text-[10px] font-black text-slate-200 bg-slate-700 hover:bg-slate-600 px-1.5 py-0.5 rounded-lg cursor-pointer"
          >
            {miniMapCollapsed ? '展開' : '收起'}
          </button>
        </div>
        <canvas
          ref={miniMapCanvasRef}
          width={168}
          height={90}
          onClick={onOpenTransitGuide}
          className={`rounded-xl block border border-slate-700 cursor-pointer ${
            miniMapCollapsed ? 'hidden' : ''
          }`}
        />
      </div>

      {/* Optional On-Screen Virtual D-Pad for iPad / Touch Devices */}
      {state.showDpad && (
        <div className="fixed bottom-4 left-4 z-20 grid grid-cols-3 gap-1.5 w-36 h-36">
          <div />
          <button
            type="button"
            onPointerDown={() => setDir('up', true)}
            onPointerUp={() => setDir('up', false)}
            onPointerLeave={() => setDir('up', false)}
            onPointerCancel={() => setDir('up', false)}
            className="btn-3d bg-white/90 border-2 border-slate-400 rounded-2xl text-xl font-black flex items-center justify-center"
          >
            ▲
          </button>
          <div />
          <button
            type="button"
            onPointerDown={() => setDir('left', true)}
            onPointerUp={() => setDir('left', false)}
            onPointerLeave={() => setDir('left', false)}
            onPointerCancel={() => setDir('left', false)}
            className="btn-3d bg-white/90 border-2 border-slate-400 rounded-2xl text-xl font-black flex items-center justify-center"
          >
            ◀
          </button>
          <div className="bg-slate-800/40 rounded-2xl" />
          <button
            type="button"
            onPointerDown={() => setDir('right', true)}
            onPointerUp={() => setDir('right', false)}
            onPointerLeave={() => setDir('right', false)}
            onPointerCancel={() => setDir('right', false)}
            className="btn-3d bg-white/90 border-2 border-slate-400 rounded-2xl text-xl font-black flex items-center justify-center"
          >
            ▶
          </button>
          <div />
          <button
            type="button"
            onPointerDown={() => setDir('down', true)}
            onPointerUp={() => setDir('down', false)}
            onPointerLeave={() => setDir('down', false)}
            onPointerCancel={() => setDir('down', false)}
            className="btn-3d bg-white/90 border-2 border-slate-400 rounded-2xl text-xl font-black flex items-center justify-center"
          >
            ▼
          </button>
          <div />
        </div>
      )}

      {/* Toast Notification Banner */}
      <div
        className={`pointer-events-none fixed top-20 left-1/2 -translate-x-1/2 z-50 transition-all duration-300 ${
          toastText ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-3'
        }`}
      >
        <div className="bg-slate-900/95 text-amber-200 border-2 border-amber-400 rounded-2xl px-4 py-2 text-xs sm:text-sm font-black shadow-2xl whitespace-nowrap max-w-[92vw] truncate">
          {toastText || ''}
        </div>
      </div>
    </>
  );
}
