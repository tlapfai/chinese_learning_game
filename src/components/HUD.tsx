import { useState, type MutableRefObject } from 'react';
import { getCareerById } from '../data/careers';
import { DISTRICTS } from '../data/cityMap';
import type {
  ActiveMission,
  AutoRideState,
  DistrictId,
  GameState,
  NearbyPrompt,
} from '../types/game';

export interface DpadState {
  up: boolean;
  down: boolean;
  left: boolean;
  right: boolean;
}

interface HUDProps {
  state: GameState;
  currentDistrict: DistrictId;
  activeMission: ActiveMission | null;
  nearbyPrompt: NearbyPrompt | null;
  drivingLabel: string | null;
  autoRide: AutoRideState;
  reviewCount: number;
  toastText: string | null;
  miniMapCanvasRef: MutableRefObject<HTMLCanvasElement | null>;
  dpadRef: MutableRefObject<DpadState>;
  onActionPress: () => void;
  onReplayMissionVoice: () => void;
  onCancelMission: () => void;
  onToggleArrow: () => void;
  onOpenGarage: () => void;
  onOpenCareer: () => void;
  onOpenBank: () => void;
  onOpenWardrobe: () => void;
  onOpenPokedex: () => void;
  onStartReview: () => void;
  onToggleSound: () => void;
  onOpenParent: () => void;
}

const GRADE_LABEL = {
  low: '低年級',
  mid: '中年級',
  high: '高年級',
} as const;

export function HUD({
  state,
  currentDistrict,
  activeMission,
  nearbyPrompt,
  drivingLabel,
  autoRide,
  reviewCount,
  toastText,
  miniMapCanvasRef,
  dpadRef,
  onActionPress,
  onReplayMissionVoice,
  onCancelMission,
  onToggleArrow,
  onOpenGarage,
  onOpenCareer,
  onOpenBank,
  onOpenWardrobe,
  onOpenPokedex,
  onStartReview,
  onToggleSound,
  onOpenParent,
}: HUDProps) {
  const [miniMapCollapsed, setMiniMapCollapsed] = useState(false);

  const career = getCareerById(state.career);
  const district = DISTRICTS[currentDistrict];
  const staminaPct = Math.round(Math.max(0, Math.min(100, state.stamina)));
  const staminaBarColor =
    staminaPct >= 55 ? 'bg-emerald-500' : staminaPct >= 25 ? 'bg-amber-500' : 'bg-red-500 animate-pulse';

  const setDir = (dir: keyof DpadState, pressed: boolean) => {
    dpadRef.current[dir] = pressed;
  };

  // Mission progress pill text
  let missionProgressText = '';
  if (activeMission?.type === 'delivery' && activeMission.timeLeftSec !== undefined) {
    missionProgressText = `⏱️ 剩餘 ${Math.ceil(activeMission.timeLeftSec)} 秒`;
  } else if (activeMission?.type === 'radical_hunt' && activeMission.scatteredParts) {
    const got = activeMission.scatteredParts.filter((p) => p.isTarget && p.collected).length;
    missionProgressText = got >= 2 ? '✅ 零件齊全！請帶回指定建築拼裝' : `🧩 已收集正確部首 ${got} / 2`;
  } else if (activeMission?.type === 'typo_patrol' && activeMission.typoTargets) {
    const fixed = activeMission.typoTargets.filter((t) => t.fixed).length;
    missionProgressText = `🔍 已修復招牌 ${fixed} / ${activeMission.typoTargets.length}`;
  } else if (activeMission?.type === 'taxi_clue') {
    missionProgressText = '🚕 乘客已在車上／身邊，請前往正確建築';
  }

  return (
    <>
      {/* Top Responsive HUD */}
      <header className="pointer-events-none fixed top-0 left-0 right-0 z-20 p-2 sm:p-2.5 flex flex-wrap items-start justify-between gap-2">
        {/* Left Status Bar */}
        <div className="pointer-events-auto flex items-center flex-wrap gap-1.5 bg-white/95 backdrop-blur border-2 border-amber-400 rounded-2xl px-2.5 py-1.5 shadow-lg max-w-full">
          <button
            id="hud-career-btn"
            type="button"
            onClick={onOpenCareer}
            className="flex items-center gap-1.5 bg-amber-50 hover:bg-amber-100 border border-amber-300 rounded-xl px-2 py-1 transition cursor-pointer"
            title="切換職業與造型"
          >
            <span className="text-xl leading-none">{career.icon}</span>
            <div className="text-left leading-tight">
              <div className="text-[10px] font-black text-indigo-700">
                {GRADE_LABEL[state.gradeLevel]}・{career.name}
              </div>
              <div
                id="hudDistrictName"
                className="text-xs font-black text-slate-900 max-w-[130px] truncate"
              >
                📍 {district.name}
              </div>
            </div>
          </button>

          {/* 1-5 Honor Star Badge + Total Stars */}
          <div
            className="flex items-center gap-1 bg-yellow-100 border border-yellow-400 rounded-xl px-2 py-1"
            title={`小幫手榮譽星 ${state.honorLevel} 級（累計 ${state.stars} 顆星）`}
          >
            <span className="text-xs text-amber-500 tracking-tighter">
              {'★'.repeat(state.honorLevel)}
              {'☆'.repeat(5 - state.honorLevel)}
            </span>
            <span id="hudStars" className="font-black text-yellow-900 text-xs">
              {state.stars}
            </span>
          </div>

          <div
            className="flex items-center gap-1 bg-orange-100 border border-orange-400 rounded-xl px-2 py-1"
            title="身上城市金幣（注意街上劫匪，可存入銀行）"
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
            title="城市偵探銀行（存錢防劫匪兼享 5%+ 複利息）"
          >
            <span className="text-sm">🏦</span>
            <span id="hudBank" className="font-black text-emerald-800 text-sm">
              {state.bankBalance}
            </span>
          </button>

          <div
            className="hidden sm:flex items-center gap-1.5 bg-lime-100 border border-lime-500 rounded-xl px-2 py-1"
            title="體力（可至麵包店、大家樂或米線館補充）"
          >
            <span className="text-xs">🍙</span>
            <div className="w-11 h-2 bg-slate-200 rounded-full overflow-hidden border border-slate-300">
              <div
                className={`h-full transition-all duration-300 ${staminaBarColor}`}
                style={{ width: `${staminaPct}%` }}
              />
            </div>
            <span className="font-black text-lime-900 text-[11px]">{staminaPct}%</span>
          </div>

          {drivingLabel && (
            <div className="bg-sky-600 text-white text-[11px] font-black px-2.5 py-1 rounded-xl">
              🚗 駕駛中：{drivingLabel}
            </div>
          )}
        </div>

        {/* Right Quick Action Bar */}
        <div className="pointer-events-auto flex items-center gap-1.5 flex-wrap justify-end">
          <button
            id="hud-arrow-toggle"
            type="button"
            onClick={onToggleArrow}
            className={`btn-3d font-black rounded-2xl px-2.5 py-2 text-xs sm:text-sm flex items-center gap-1 border-2 cursor-pointer ${
              state.showGuideArrow
                ? 'bg-amber-400 text-slate-900 border-amber-200'
                : 'bg-slate-800 text-amber-200 border-slate-600'
            }`}
            title="開關動態指引箭頭（高年級可關閉，純看路名與招牌找路）"
          >
            <span>🧭</span>
            <span className="hidden md:inline">
              {state.showGuideArrow ? '箭頭：開' : '箭頭：關'}
            </span>
          </button>

          <button
            id="hud-garage-btn"
            type="button"
            onClick={onOpenGarage}
            className="btn-3d bg-cyan-600 text-white font-black rounded-2xl px-2.5 py-2 text-xs sm:text-sm flex items-center gap-1 border-2 border-cyan-300 cursor-pointer"
          >
            <span>🚗</span>
            <span className="hidden sm:inline">車庫</span>
          </button>

          <button
            id="hud-career-action"
            type="button"
            onClick={onOpenCareer}
            className="btn-3d bg-emerald-600 text-white font-black rounded-2xl px-2.5 py-2 text-xs sm:text-sm flex items-center gap-1 border-2 border-emerald-300 cursor-pointer"
          >
            <span>💼</span>
            <span className="hidden md:inline">職業</span>
          </button>

          <button
            id="hud-wardrobe-btn"
            type="button"
            onClick={onOpenWardrobe}
            className="btn-3d bg-violet-600 text-white font-black rounded-2xl px-2.5 py-2 text-xs sm:text-sm flex items-center gap-1 border-2 border-violet-300 cursor-pointer"
          >
            <span>🎩</span>
            <span className="hidden lg:inline">造型</span>
          </button>

          <button
            id="hud-pokedex-btn"
            type="button"
            onClick={onOpenPokedex}
            className="btn-3d bg-sky-600 text-white font-black rounded-2xl px-2.5 py-2 text-xs sm:text-sm flex items-center gap-1 border-2 border-sky-300 cursor-pointer"
          >
            <span>📖</span>
            <span className="hidden lg:inline">圖鑑</span>
          </button>

          <button
            id="hud-review-btn"
            type="button"
            onClick={onStartReview}
            className="relative btn-3d bg-pink-600 text-white font-black rounded-2xl px-2.5 py-2 text-xs sm:text-sm flex items-center gap-1 border-2 border-pink-300 cursor-pointer"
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
            title="開關語音與音效"
          >
            {state.soundOn ? '🔊' : '🔇'}
          </button>

          <button
            id="hud-parent-btn"
            type="button"
            onClick={onOpenParent}
            className="btn-3d bg-slate-700 text-white font-black rounded-2xl px-2.5 py-2 text-sm border-2 border-slate-500 cursor-pointer"
            title="年級與設定"
          >
            ⚙️
          </button>
        </div>
      </header>

      {/* Active Spatial Mission Banner (Top-Left below HUD) */}
      {activeMission && (
        <div
          id="activeMissionCard"
          className="fixed top-16 sm:top-18 left-2.5 z-20 max-w-md bg-slate-900/92 text-white border-2 border-amber-400 rounded-2xl p-3 shadow-2xl backdrop-blur"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="font-black text-xs sm:text-sm text-amber-300 leading-snug">
              {activeMission.title}
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={onReplayMissionVoice}
                className="bg-sky-600 hover:bg-sky-500 text-white text-[10px] font-black px-2 py-0.5 rounded-lg cursor-pointer"
              >
                🔊 重聽
              </button>
              <button
                type="button"
                onClick={onCancelMission}
                className="bg-slate-700 hover:bg-slate-600 text-slate-200 text-[10px] font-black px-2 py-0.5 rounded-lg cursor-pointer"
                title="放棄目前任務"
              >
                ✕
              </button>
            </div>
          </div>
          <p className="text-[11px] sm:text-xs font-bold text-slate-100 mt-1 leading-relaxed">
            {activeMission.brief}
          </p>
          {missionProgressText && (
            <div className="mt-1.5 inline-block bg-amber-400/20 border border-amber-400/60 text-amber-200 text-[11px] font-black px-2.5 py-0.5 rounded-lg">
              {missionProgressText}
            </div>
          )}
        </div>
      )}

      {/* Auto-Ride Public Transit Banner */}
      {autoRide.active && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-30 bg-amber-500 text-white border-2 border-white rounded-2xl px-5 py-2.5 shadow-2xl font-black text-sm animate-pulse">
          {autoRide.mode === 'bus' ? '🚌 搭乘公車沿路前進中' : '🚕 搭乘計程車前進中'} → 目的地：{autoRide.destinationName}
        </div>
      )}

      {/* Contextual Spacebar / Tap Interaction Button + Persistent Control Hint Bar */}
      <div className="pointer-events-none fixed bottom-2.5 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-1.5 max-w-[95vw]">
        {nearbyPrompt && !autoRide.active && (
          <button
            id="hud-context-action"
            type="button"
            onClick={onActionPress}
            className="pointer-events-auto btn-3d bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-white border-2 border-yellow-200 rounded-2xl px-5 py-2.5 shadow-2xl flex items-center gap-2.5 cursor-pointer animate-pop"
          >
            <span className="bg-slate-900/80 text-yellow-300 text-xs font-black px-2 py-0.5 rounded-lg">
              空白鍵
            </span>
            <span className="font-black text-sm sm:text-base">{nearbyPrompt.label}</span>
          </button>
        )}

        <div className="bg-slate-900/85 text-slate-100 border border-slate-600 rounded-xl px-3.5 py-1 text-[11px] font-bold shadow-lg whitespace-nowrap">
          ⬆️⬇️⬅️➡️ / WASD 移動與開車 ｜ 空白鍵 對話・上下車・互動 ｜ M 開關指引箭頭
        </div>
      </div>

      {/* Collapsible Real-Time 2D Open-World Mini-Map (Bottom-Right) */}
      <div className="fixed bottom-3 right-3 z-20 bg-slate-900/92 border-2 border-amber-400 rounded-2xl p-1.5 shadow-xl">
        <div className="flex items-center justify-between gap-2 px-1 pb-1">
          <span className="text-[10px] font-black text-amber-300">🗺️ 城市平面小地圖</span>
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
          width={186}
          height={132}
          className={`rounded-xl block border border-slate-700 ${miniMapCollapsed ? 'hidden' : ''}`}
        />
      </div>

      {/* Optional On-Screen Virtual D-Pad for iPad / Touch Devices */}
      {state.showDpad && (
        <div className="fixed bottom-12 left-4 z-20 grid grid-cols-3 gap-1.5 w-36 h-36">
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
          <button
            type="button"
            onClick={onActionPress}
            className="btn-3d bg-amber-400 border-2 border-amber-600 rounded-2xl text-xs font-black flex items-center justify-center text-slate-900"
          >
            互動
          </button>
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
