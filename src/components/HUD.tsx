import { useState, type MutableRefObject } from 'react';
import { getCareerById } from '../data/careers';
import { DISTRICTS } from '../data/cityMap';
import { GOLDEN_RADICALS } from '../data/sandboxData';
import { getCareerMasteryLevel, getSchoolQuizMultiplier } from '../engine/economyEngine';
import {
  QUICK_CHAT_BUBBLES,
  type PeerConnStatus,
} from '../engine/multiplayerEngine';
import { formatCountdown } from '../engine/miniMapRenderer';
import type {
  ActiveMission,
  ActiveSideJob,
  AutoRideState,
  DistrictId,
  GameState,
  JailedRobberStatus,
  LostItemState,
  MultiplayerMode,
  NearbyPrompt,
  ParkingTicketAlert,
  StreetRaceState,
  WeatherKind,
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
  activeSideJob: ActiveSideJob | null;
  streetRace: StreetRaceState;
  lostItem: LostItemState;
  nearbyPrompt: NearbyPrompt | null;
  drivingLabel: string | null;
  drivingCategory: 'land' | 'boat' | null;
  drivingFuel: number | null;
  drivingHp: number | null;
  drivingCanSideJob: boolean;
  isPassenger: boolean;
  jailedRobbers: JailedRobberStatus[];
  autoRide: AutoRideState;
  reviewCount: number;
  toastText: string | null;
  mpMode: MultiplayerMode;
  peerStatus: PeerConnStatus;
  roomCode: string;
  partnerConnected: boolean;
  cameraPresetLabel: string;
  skillCooldownSec?: number;
  dayTime?: number;
  weather?: WeatherKind;
  sprintBoostSec?: number;
  parkingAlert?: ParkingTicketAlert | null;
  sixthSenseActive?: boolean;
  miniMapCanvasRef: MutableRefObject<HTMLCanvasElement | null>;
  dpadRef: MutableRefObject<DpadState>;
  onCycleCameraPreset: () => void;
  onUseJobSkill?: () => void;
  onOpenPassport?: () => void;
  onOpenCivicProjects?: () => void;
  onActionPress: () => void;
  onStartSideJob: () => void;
  onHonkHorn: () => void;
  onSendQuickChat: (text: string) => void;
  onUseHourglass: () => void;
  onOpenInspectorQuiz: () => void;
  onReplayMissionVoice: () => void;
  onCancelMission: () => void;
  onToggleArrow: () => void;
  onBankHint: () => void;
  onOpenGarage: () => void;
  onOpenCareer: () => void;
  onOpenWardrobe: () => void;
  onOpenPokedex: () => void;
  onStartReview: () => void;
  onToggleSound: () => void;
  onToggleVoiceLang: () => void;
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
  activeSideJob,
  streetRace,
  lostItem,
  nearbyPrompt,
  drivingLabel,
  drivingCategory,
  drivingFuel,
  drivingHp,
  drivingCanSideJob,
  isPassenger,
  jailedRobbers,
  autoRide,
  reviewCount,
  toastText,
  mpMode,
  peerStatus,
  roomCode,
  partnerConnected,
  cameraPresetLabel,
  skillCooldownSec = 0,
  dayTime = 0.42,
  weather = 'clear',
  sprintBoostSec = 0,
  parkingAlert = null,
  sixthSenseActive = false,
  miniMapCanvasRef,
  dpadRef,
  onCycleCameraPreset,
  onUseJobSkill,
  onOpenPassport,
  onOpenCivicProjects,
  onActionPress,
  onStartSideJob,
  onHonkHorn,
  onSendQuickChat,
  onUseHourglass,
  onOpenInspectorQuiz,
  onReplayMissionVoice,
  onCancelMission,
  onToggleArrow,
  onBankHint,
  onOpenGarage,
  onOpenCareer,
  onOpenWardrobe,
  onOpenPokedex,
  onStartReview,
  onToggleSound,
  onToggleVoiceLang,
  onOpenParent,
}: HUDProps) {
  const [miniMapCollapsed, setMiniMapCollapsed] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);

  const career = getCareerById(state.career);
  const masteryLv = getCareerMasteryLevel(state.careerExp?.[state.career] ?? 0);
  const hasAntiTheftPouch = (state.inventory?.anti_theft_pouch ?? 0) > 0;
  const schoolBonusPct = Math.round((getSchoolQuizMultiplier(state.schoolStage ?? 0) - 1) * 100);
  const isNight = dayTime >= 0.72 || dayTime < 0.18;
  const isDusk = dayTime >= 0.62 && dayTime < 0.72;
  const envBadgeText =
    weather === 't3_rain'
      ? '🌧️ 三號風球 2×小費'
      : isNight
        ? '🌙 夜市亮燈'
        : isDusk
          ? '🌇 維港黃昏'
          : '☀️ 晴朗白天';
  const district = DISTRICTS[currentDistrict];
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

  let missionProgressText = '';
  if (activeMission?.type === 'delivery' && activeMission.timeLeftSec !== undefined) {
    missionProgressText = `⏱️ 剩餘 ${Math.ceil(activeMission.timeLeftSec)} 秒`;
  } else if (activeMission?.type === 'radical_hunt' && activeMission.scatteredParts) {
    const got = activeMission.scatteredParts.filter((p) => p.isTarget && p.collected).length;
    missionProgressText =
      got >= 2 ? '✅ 零件齊全！請帶回指定建築拼裝' : `🧩 已收集正確部首 ${got} / 2`;
  } else if (activeMission?.type === 'typo_patrol' && activeMission.typoTargets) {
    const fixed = activeMission.typoTargets.filter((t) => t.fixed).length;
    missionProgressText = `🔍 已修復招牌 ${fixed} / ${activeMission.typoTargets.length}`;
  } else if (activeMission?.type === 'taxi_clue') {
    missionProgressText = '🚕 乘客已在車上／身邊，請前往正確建築';
  }

  return (
    <>
      {/* Detective Passive Sixth Sense Edge Ripple (NEVER reveals robber on mini-map!) */}
      {sixthSenseActive && (
        <div
          id="detective-sixth-sense-overlay"
          className="pointer-events-none fixed inset-0 z-10 border-[6px] border-amber-400/70 shadow-[inset_0_0_55px_rgba(245,158,11,0.45)] animate-pulse"
        >
          <div className="fixed top-20 left-1/2 -translate-x-1/2 bg-amber-950/90 text-amber-200 border-2 border-amber-400 px-4 py-1.5 rounded-full text-xs sm:text-sm font-black shadow-xl">
            🕵️ 第六感預警！附近街道感覺到條紋衣神秘人出沒，快繞道或通知警察夥伴！
          </div>
        </div>
      )}

      {/* Top Responsive Single-Row HUD */}
      <header className="pointer-events-none fixed top-0 left-0 right-0 z-20 p-2 sm:p-2.5 flex flex-wrap items-start justify-between gap-2">
        {/* Left Status Bar */}
        <div className="pointer-events-auto flex items-center flex-wrap gap-1.5 bg-white/95 backdrop-blur border-2 border-amber-400 rounded-2xl px-2.5 py-1.5 shadow-lg max-w-full">
          <button
            id="hud-career-btn"
            type="button"
            onClick={onOpenCareer}
            className={`flex items-center gap-1.5 border rounded-xl px-2 py-1 transition cursor-pointer ${
              state.career === 'police'
                ? 'bg-blue-50 hover:bg-blue-100 border-blue-400'
                : 'bg-amber-50 hover:bg-amber-100 border-amber-300'
            }`}
            title="檢視或切換職業身分"
          >
            <span className="text-xl leading-none">{career.icon}</span>
            <div className="text-left leading-tight">
              <div className="text-[10px] font-black text-indigo-700">
                {GRADE_LABEL[state.gradeLevel]}・{career.name} Lv.{masteryLv}
              </div>
              <div
                id="hudDistrictName"
                className="text-xs font-black text-slate-900 max-w-[138px] truncate"
              >
                📍 {district.name}
              </div>
            </div>
          </button>

          <div
            id="hud-env-pill"
            className={`text-[10px] font-black px-2 py-1 rounded-xl border ${
              weather === 't3_rain'
                ? 'bg-slate-700 border-sky-400 text-sky-100'
                : isNight
                  ? 'bg-indigo-950 border-amber-400 text-amber-200'
                  : 'bg-sky-50 border-sky-300 text-sky-900'
            }`}
          >
            {envBadgeText}
          </div>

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
            title="身上現金（請存入香港銀行或 ATM 防小偷！）"
          >
            <span className="text-sm">🪙</span>
            <span id="hudCoins" className="font-black text-orange-800 text-sm">
              {state.coins}
            </span>
          </div>

          <button
            id="hud-bank-info"
            type="button"
            onClick={onBankHint}
            className="flex items-center gap-1 bg-emerald-100 border border-emerald-400 rounded-xl px-2 py-1 cursor-pointer"
            title="香港銀行安全存款（請親自前往香港銀行或街口 ATM 辦理存提款與夥伴轉帳）"
          >
            <span className="text-sm">🏦</span>
            <span id="hudBank" className="font-black text-emerald-800 text-sm">
              {state.bankBalance}
            </span>
          </button>

          <div
            className="flex items-center gap-1.5 bg-lime-100 border border-lime-500 rounded-xl px-2 py-1"
            title="體力／飽食度"
          >
            <span className="text-xs">🍙</span>
            <div className="w-10 h-2.5 bg-slate-200 rounded-full overflow-hidden border border-slate-300">
              <div
                className={`h-full transition-all duration-300 ${staminaBarColor}`}
                style={{ width: `${staminaPct}%` }}
              />
            </div>
            <span id="hudStaminaText" className="font-black text-lime-900 text-[11px]">
              {staminaPct}%
            </span>
          </div>

          <div
            className="flex items-center gap-1 bg-amber-100 border border-amber-400 rounded-xl px-2 py-1 text-[11px] font-black text-amber-900"
            title="已收集的黃金部首（每集滿 5 個自動解鎖大獎！）"
          >
            <span>✨</span>
            <span>
              {state.collectedRadicalIds.length}/{GOLDEN_RADICALS.length}
            </span>
          </div>

          {hasAntiTheftPouch && (
            <div
              className="bg-teal-100 text-teal-900 border border-teal-400 text-[10px] font-black px-2 py-1 rounded-xl"
              title="已裝備防盜腰包，被偷金額永久減半！"
            >
              🛡️ 防盜腰包
            </div>
          )}

          {schoolBonusPct > 0 && (
            <div
              className="bg-amber-50 text-amber-900 border border-amber-400 text-[10px] font-black px-2 py-1 rounded-xl"
              title="捐款擴建母校油蔴地天主教小學的永久金幣加成！"
            >
              🏫 母校+{schoolBonusPct}%
            </div>
          )}

          {jailedRobbers.length > 0 && (
            <div
              id="hud-prison-status"
              className="bg-blue-900 text-yellow-200 border border-blue-400 text-[11px] font-black px-2.5 py-1 rounded-xl flex items-center gap-1.5"
            >
              <span>🚔 監獄：</span>
              {jailedRobbers.map((jr) => (
                <span key={jr.id} className="bg-blue-800 px-1.5 py-0.5 rounded-md">
                  {jr.name.replace('條紋衣・', '')} {formatCountdown(jr.jailedSec)}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Right Quick Action Bar */}
        <div className="pointer-events-auto flex items-center gap-1.5 flex-wrap justify-end">
          {onUseJobSkill && career.activeSkillName && (
            <button
              id="hud-job-skill-btn"
              type="button"
              onClick={onUseJobSkill}
              disabled={skillCooldownSec > 0}
              className={`btn-3d font-black rounded-2xl px-2.5 py-2 text-xs sm:text-sm flex items-center gap-1 border-2 ${
                skillCooldownSec > 0
                  ? 'bg-slate-600 text-slate-300 border-slate-400 cursor-not-allowed'
                  : 'bg-indigo-600 hover:bg-indigo-500 text-white border-amber-300 cursor-pointer'
              }`}
              title={`按 F 鍵施放職業技能：${career.activeSkillDesc ?? ''}`}
            >
              <span>{career.activeSkillIcon ?? '⚡'}</span>
              <span className="hidden sm:inline">
                {skillCooldownSec > 0 ? `${Math.ceil(skillCooldownSec)}s` : `${career.activeSkillName} (F)`}
              </span>
            </button>
          )}

          {onOpenPassport && (
            <button
              id="hud-passport-btn"
              type="button"
              onClick={onOpenPassport}
              className="btn-3d bg-teal-600 text-white font-black rounded-2xl px-2.5 py-2 text-xs sm:text-sm flex items-center gap-1 border-2 border-teal-300 cursor-pointer"
              title="香港打卡護照與探索迷霧進度"
            >
              <span>🛂</span>
              <span className="hidden xl:inline">護照</span>
            </button>
          )}

          {onOpenCivicProjects && (
            <button
              id="hud-civic-btn"
              type="button"
              onClick={onOpenCivicProjects}
              className="btn-3d bg-sky-700 text-white font-black rounded-2xl px-2.5 py-2 text-xs sm:text-sm flex items-center gap-1 border-2 border-sky-300 cursor-pointer"
              title="投資全城永久公共建設"
            >
              <span>🏗️</span>
              <span className="hidden xl:inline">公建</span>
            </button>
          )}

          {state.whistleStars > 0 && (() => {
            const s = state.whistleStars;
            const cars = s === 1 ? 1 : s <= 3 ? 2 : s === 4 ? 3 : 4;
            const helis = s <= 2 ? 0 : s <= 4 ? 1 : 2;
            return (
              <button
                id="hud-whistle-stars"
                type="button"
                onClick={onOpenInspectorQuiz}
                className="btn-3d bg-rose-600 hover:bg-rose-500 text-white font-black rounded-2xl px-2.5 py-1.5 text-xs flex items-center gap-1.5 border-2 border-yellow-300 animate-pulse cursor-pointer"
                title="點擊主動停車接受禮貌督察 3 題小測驗，免罰單消星！"
              >
                <span>{'🔔'.repeat(s)}</span>
                <span className="bg-slate-900/80 text-yellow-200 px-1.5 py-0.5 rounded-lg text-[10px]">
                  🚔×{cars}{helis > 0 ? ` 🚁×${helis}` : ''}
                </span>
                <span className="bg-yellow-300 text-rose-950 px-1.5 py-0.5 rounded-lg text-[10px]">
                  測驗消星
                </span>
              </button>
            );
          })()}

          <button
            id="hud-arrow-toggle"
            type="button"
            onClick={onToggleArrow}
            className={`btn-3d font-black rounded-2xl px-2.5 py-2 text-xs sm:text-sm flex items-center gap-1 border-2 cursor-pointer ${
              state.showGuideArrow
                ? 'bg-amber-400 text-slate-900 border-amber-200'
                : 'bg-slate-800 text-amber-200 border-slate-600'
            }`}
            title="開關動態指引箭頭"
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
            id="hud-lang-toggle"
            type="button"
            onClick={onToggleVoiceLang}
            className={`btn-3d font-black rounded-2xl px-2.5 py-2 text-xs sm:text-sm flex items-center gap-1 border-2 cursor-pointer ${
              state.voiceLang === 'zh-TW'
                ? 'bg-amber-500 text-white border-amber-200'
                : 'bg-white text-slate-800 border-slate-300'
            }`}
            title="隨時切換語音：廣東話（香港）⇄ 國語（台灣）"
          >
            <span>🗣️</span>
            <span>{state.voiceLang === 'zh-TW' ? '國語(台)' : '廣東話'}</span>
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

      {/* Left Stack: 2P Room Badge + Parking Ticket Alert + Sprint Boost + Active Mission */}
      <div className="pointer-events-none fixed top-24 sm:top-20 left-2.5 z-20 flex flex-col gap-2 max-w-sm">
        {parkingAlert?.active && (
          <div
            id="hud-parking-alert"
            className="pointer-events-auto rounded-2xl border-2 border-yellow-300 bg-rose-700/95 px-3 py-2 text-xs font-black text-white shadow-xl animate-pulse"
          >
            🚨 交通督導員派牛肉乾倒數 {Math.ceil(parkingAlert.timeLeftSec)} 秒！（{parkingAlert.zoneName}）快開走車輛或按空白鍵答題求情！
          </div>
        )}
        {sprintBoostSec > 0 && (
          <div className="pointer-events-auto inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-orange-600/95 px-2.5 py-1 text-[11px] font-black text-white w-fit">
            <span>⚡ 衝刺加速中 {Math.ceil(sprintBoostSec)}s</span>
          </div>
        )}
        {mpMode !== 'solo' && (
          <div
            id="hud-mp-badge"
            className={`pointer-events-auto inline-flex items-center gap-2 rounded-2xl border-2 px-3 py-1.5 text-xs font-black shadow-lg backdrop-blur w-fit ${
              partnerConnected
                ? 'bg-emerald-950/90 border-emerald-400 text-emerald-100'
                : 'bg-slate-900/90 border-sky-400 text-sky-100'
            }`}
          >
            <span>{mpMode === 'host' ? '🏠 房主' : '🔗 夥伴'}</span>
            <span className="rounded-lg bg-white/15 px-2 py-0.5 tracking-widest text-amber-300">
              房號 {roomCode}
            </span>
            <span>
              {partnerConnected
                ? '🟢 雙人同遊中'
                : peerStatus === 'waiting'
                  ? '⏳ 等待加入'
                  : '🔄 連線中'}
            </span>
          </div>
        )}

        {activeMission && (
          <div
            id="activeMissionCard"
            className="pointer-events-auto bg-slate-900/92 text-white border-2 border-amber-400 rounded-2xl p-3 shadow-2xl backdrop-blur"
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
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
              {missionProgressText && (
                <span className="bg-amber-400/20 border border-amber-400/60 text-amber-200 text-[11px] font-black px-2.5 py-0.5 rounded-lg">
                  {missionProgressText}
                </span>
              )}
              {activeMission.timeLeftSec !== undefined && (state.inventory.hourglass ?? 0) > 0 && (
                <button
                  type="button"
                  onClick={onUseHourglass}
                  className="bg-amber-400 text-slate-950 text-[10px] font-black px-2 py-0.5 rounded-lg hover:bg-amber-300 cursor-pointer"
                >
                  ⏳ 用沙漏 +30秒 ({state.inventory.hourglass})
                </button>
              )}
            </div>
          </div>
        )}

        {activeSideJob && (
          <div className="pointer-events-auto bg-rose-950/92 text-white border-2 border-rose-400 rounded-2xl px-3 py-2 shadow-xl text-xs font-bold">
            <div className="font-black text-rose-200">
              {activeSideJob.kind === 'fire' && `🚒 消防車滅火副業（連勝 ${activeSideJob.streak}）`}
              {activeSideJob.kind === 'ambulance' && `🚑 救護車急救副業（連勝 ${activeSideJob.streak}）`}
              {activeSideJob.kind === 'icecream' && `🍦 冰淇淋車餐車副業（連勝 ${activeSideJob.streak}）`}
            </div>
            <div className="mt-0.5 text-[11px] text-rose-50">{activeSideJob.prompt}</div>
          </div>
        )}

        {streetRace.active && (
          <div className="pointer-events-auto bg-indigo-950/92 text-white border-2 border-cyan-400 rounded-2xl px-3 py-2 shadow-xl text-xs font-black">
            🏁 街頭文字加速賽 · 檢查點 {streetRace.checkpointIdx + 1}/{streetRace.checkpoints.length} · ⏱️ {Math.ceil(streetRace.timeLeftSec)}秒
            <div className="text-[11px] font-bold text-cyan-200">
              撞向「正確繁體字」車道門可獲渦輪加速！
            </div>
          </div>
        )}

        {lostItem.active && lostItem.pickedUp && (
          <div className="pointer-events-auto bg-emerald-950/92 text-white border-2 border-emerald-400 rounded-2xl px-3 py-2 shadow-xl text-xs font-black">
            🎒 護送失物「{lostItem.itemName}」→ {lostItem.returnBuildingId === 'post_office' ? '郵局總站' : '市民警察局'}（⏱️ {Math.ceil(lostItem.timeLeftSec)}秒）
          </div>
        )}
      </div>

      {/* Auto-Ride Public Transit Banner */}
      {autoRide.active && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-30 bg-amber-500 text-white border-2 border-white rounded-2xl px-5 py-2.5 shadow-2xl font-black text-sm animate-pulse">
          {autoRide.mode === 'bus' ? '🚌 搭乘巴士沿路前進中' : '🚕 搭乘的士前進中'} → 目的地：{autoRide.destinationName}
        </div>
      )}

      {/* Contextual Spacebar Interaction Button + Persistent Control Hint Bar */}
      <div className="pointer-events-none fixed bottom-2.5 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-1.5 max-w-[95vw]">
        {nearbyPrompt && !autoRide.active && (
          <button
            id="hud-context-action"
            type="button"
            onClick={onActionPress}
            className={`pointer-events-auto btn-3d text-white border-2 rounded-2xl px-5 py-2.5 shadow-2xl flex items-center gap-2.5 cursor-pointer animate-pop ${
              nearbyPrompt.kind === 'robber_arrest'
                ? 'bg-gradient-to-r from-blue-600 to-indigo-600 border-blue-200'
                : 'bg-gradient-to-r from-amber-500 to-orange-500 border-yellow-200'
            }`}
          >
            <span className="bg-slate-900/80 text-yellow-300 text-xs font-black px-2 py-0.5 rounded-lg">
              空白鍵
            </span>
            <span className="font-black text-sm sm:text-base">{nearbyPrompt.label}</span>
          </button>
        )}

        <div className="bg-slate-900/85 text-slate-100 border border-slate-600 rounded-xl px-3.5 py-1 text-[11px] font-bold shadow-lg whitespace-nowrap">
          ⬆️⬇️⬅️➡️ / WASD 移動 ｜ 空白鍵 互動・上下車 ｜ V 切換3D視角 ｜ 滾輪縮放 ｜ J 副業 ｜ H 喇叭 ｜ R 電台
        </div>
      </div>

      {/* Bottom-Left Stack: Quick Traditional Chinese Chat Bubbles (2P) + Compact Driving Dock */}
      <div className="fixed bottom-3 left-3 z-20 flex flex-col items-start gap-2">
        {mpMode !== 'solo' && (
          <div className="flex flex-col items-start gap-1.5">
            {chatOpen && (
              <div className="bg-slate-900/95 border-2 border-sky-400 rounded-2xl p-2 shadow-2xl flex flex-wrap gap-1.5 max-w-[275px]">
                {QUICK_CHAT_BUBBLES.map((txt) => (
                  <button
                    key={txt}
                    type="button"
                    onClick={() => {
                      onSendQuickChat(txt);
                      setChatOpen(false);
                    }}
                    className="rounded-xl bg-sky-600 hover:bg-sky-500 text-white px-2.5 py-1 text-xs font-black cursor-pointer"
                  >
                    💬 {txt}
                  </button>
                ))}
              </div>
            )}
            <button
              id="hud-quick-chat-btn"
              type="button"
              onClick={() => setChatOpen((v) => !v)}
              className="btn-3d bg-sky-600 hover:bg-sky-500 text-white border-2 border-sky-300 rounded-2xl px-3 py-1.5 text-xs font-black shadow-lg cursor-pointer"
            >
              💬 快捷中文氣泡 {chatOpen ? '▾' : '▴'}
            </button>
          </div>
        )}

        {(drivingLabel || isPassenger) && (
          <div
            id="hud-driving-dock"
            className="flex items-center gap-1.5 bg-slate-900/92 text-white border-2 border-sky-400 rounded-2xl px-3 py-1.5 shadow-xl text-xs font-black"
          >
            <span>
              {isPassenger
                ? '🤝 乘客同乘中'
                : `${drivingCategory === 'boat' ? '🚤' : '🚗'} ${drivingLabel}`}
            </span>
            {!isPassenger && drivingCategory === 'land' && drivingFuel !== null && drivingHp !== null && (
              <span className="bg-slate-800 border border-slate-600 px-1.5 py-0.5 rounded-lg text-[10px] text-sky-200">
                ⛽{Math.round(drivingFuel)}% 🔧{Math.round(drivingHp)}%
              </span>
            )}
            {!isPassenger && drivingCategory === 'land' && (
              <button
                type="button"
                onClick={onHonkHorn}
                className="bg-amber-400 text-slate-950 px-2 py-0.5 rounded-lg text-[10px] hover:bg-amber-300 cursor-pointer"
                title="按喇叭 (H)"
              >
                📣 喇叭(H)
              </button>
            )}
            {!isPassenger && drivingCanSideJob && (
              <button
                type="button"
                onClick={onStartSideJob}
                className="bg-rose-500 text-white px-2 py-0.5 rounded-lg text-[10px] hover:bg-rose-400 cursor-pointer"
                title="上車即開工公務副業 (J)"
              >
                ⚡ 副業(J)
              </button>
            )}
          </div>
        )}
      </div>

      {/* Bottom-Right: Mini-Map (ZERO ROBBERS SHOWN! Clean UI without network diagnostics) */}
      <div className="fixed bottom-3 right-3 z-20 flex flex-col items-end gap-1.5">
        <div className="bg-slate-900/92 border-2 border-amber-400 rounded-2xl p-1.5 shadow-xl">
          <div className="flex items-center justify-between gap-1.5 px-1 pb-1">
            <span className="text-[10px] font-black text-amber-300">🗺️ 香港與青衣島小地圖</span>
            <div className="flex items-center gap-1">
              <button
                id="hud-camera-preset-btn"
                type="button"
                onClick={onCycleCameraPreset}
                className="text-[10px] font-black text-sky-100 bg-sky-700 hover:bg-sky-600 px-1.5 py-0.5 rounded-lg cursor-pointer"
                title="切換 3D 攝影機視角（快捷鍵 V）"
              >
                🎥 {cameraPresetLabel}
              </button>
              <button
                type="button"
                onClick={() => setMiniMapCollapsed((v) => !v)}
                className="text-[10px] font-black text-slate-200 bg-slate-700 hover:bg-slate-600 px-1.5 py-0.5 rounded-lg cursor-pointer"
              >
                {miniMapCollapsed ? '展開' : '收起'}
              </button>
            </div>
          </div>
          <canvas
            ref={miniMapCanvasRef}
            width={220}
            height={120}
            className={`rounded-xl block border border-slate-700 ${miniMapCollapsed ? 'hidden' : ''}`}
          />
          {!miniMapCollapsed && (
            <div className="flex items-center justify-center gap-2 text-[9px] font-bold text-slate-300 pt-1">
              <span>🔵我</span>
              {partnerConnected && <span>🩷夥伴</span>}
              <span>🟢ATM/銀行</span>
              <span>🟡住宅</span>
              <span>✈️機場</span>
            </div>
          )}
        </div>
      </div>

      {/* Optional On-Screen Virtual D-Pad */}
      {state.showDpad && (
        <div className="fixed bottom-16 left-4 z-20 grid grid-cols-3 gap-1.5 w-36 h-36">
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
        className={`pointer-events-none fixed top-28 left-1/2 -translate-x-1/2 z-50 transition-all duration-300 ${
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
