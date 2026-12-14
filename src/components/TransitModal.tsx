import { useEffect, useRef, useState } from 'react';
import { WORLD_BUILDINGS } from '../data/buildings';
import { WORLD_META, WORLD_NPCS, WORLD_ZONES } from '../data/worlds';
import { playSFX, speakCantonese } from '../engine/audioEngine';
import { getActiveWorldBuildings, isZoneUnlocked } from '../engine/mapEngine';
import {
  canTravelToDestination,
  getTransitFare,
  resolveTransitDestination,
  type TransitDestination,
} from '../engine/transitEngine';
import type { GameState, TransitMode, WorldId } from '../types/game';
import { ModalFrame, ModalHeader } from './ModalFrame';

interface TransitStationModalProps {
  mode: TransitMode;
  state: GameState;
  onArrive: (dest: TransitDestination, fare: number, mode: TransitMode) => void;
  onToast: (msg: string) => void;
  onClose: () => void;
}

export function TransitStationModal({
  mode,
  state,
  onArrive,
  onToast,
  onClose,
}: TransitStationModalProps) {
  const [viewWorld, setViewWorld] = useState<WorldId>(state.currentWorld);
  const [riding, setRiding] = useState<{
    destName: string;
    stage: number;
    dest: TransitDestination;
    fare: number;
  } | null>(null);

  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(() => {
    return () => {
      timersRef.current.forEach((t) => clearTimeout(t));
    };
  }, []);

  const isBus = mode === 'bus';
  const fare = getTransitFare(mode, state.career);

  const startRide = (worldId: WorldId, zoneId: number, buildingId: string | null) => {
    if (!canTravelToDestination(state, worldId, zoneId)) {
      const z = WORLD_ZONES[worldId][zoneId];
      playSFX('bonk', state.soundOn);
      onToast(`🔒 該目的地尚未解鎖！需要累積 ${z.reqStars} ⭐`);
      return;
    }

    const dest = resolveTransitDestination(worldId, zoneId, mode, buildingId);
    const z = WORLD_ZONES[worldId][zoneId];
    const spokenName = z.name.replace(/^[^\u4e00-\u9fff]+/, '');

    timersRef.current.forEach((t) => clearTimeout(t));
    timersRef.current = [];

    if (isBus) {
      playSFX('coin', state.soundOn);
      speakCantonese(`請喺巴士站耐心等候雙層巴士前往${spokenName}！`, state.soundOn);
      setRiding({ destName: dest.arrivedName, stage: 1, dest, fare });

      timersRef.current.push(
        setTimeout(() => setRiding((r) => (r ? { ...r, stage: 2 } : null)), 850),
        setTimeout(() => {
          playSFX('coin', state.soundOn);
          setRiding((r) => (r ? { ...r, stage: 3 } : null));
        }, 1650),
        setTimeout(() => onArrive(dest, fare, mode), 2350)
      );
    } else {
      playSFX('magic', state.soundOn);
      speakCantonese(
        `嘟嘟嘟，請勿靠近車門，港鐵列車正前往${spokenName}！`,
        state.soundOn
      );
      setRiding({ destName: dest.arrivedName, stage: 1, dest, fare });

      timersRef.current.push(setTimeout(() => onArrive(dest, fare, mode), 1200));
    }
  };

  if (riding) {
    if (isBus) {
      const msg =
        riding.stage === 1
          ? '雙層巴士將於 3 秒後埋站……'
          : riding.stage === 2
            ? '雙層巴士正在埋站！請排隊上車……'
            : '🚌 嘟八達通成功，開車出發！';
      const pct = riding.stage === 1 ? 25 : riding.stage === 2 ? 68 : 100;
      return (
        <ModalFrame maxWidthClass="max-w-md">
          <ModalHeader bgClass="bg-amber-600" title="🚌 正在香港巴士站等巴士……" onClose={onClose} />
          <div className="p-7 text-center bg-gradient-to-b from-amber-50 to-white">
            <div className="text-6xl mb-3 animate-float">🚌⏳</div>
            <div className="text-xl font-black text-amber-900 mb-1">
              目的地：{riding.destName}
            </div>
            <div className="text-base font-black text-amber-700 mb-4">{msg}</div>
            <div className="w-full max-w-xs mx-auto h-3 bg-amber-200 rounded-full overflow-hidden">
              <div
                className="h-full bg-amber-600 transition-all duration-700"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        </ModalFrame>
      );
    }

    return (
      <ModalFrame maxWidthClass="max-w-md">
        <ModalHeader bgClass="bg-red-700" title="🚇 港鐵列車高速行駛中……" onClose={onClose} />
        <div className="p-8 text-center bg-gradient-to-b from-slate-900 to-slate-800 text-white">
          <div className="text-6xl mb-3 animate-bounce">🚇💨</div>
          <div className="text-xl font-black text-amber-300 mb-1">
            下一站：{riding.destName}
          </div>
          <div className="text-sm font-bold text-slate-300">「請小心月台空隙」</div>
        </div>
      </ModalFrame>
    );
  }

  const zones = WORLD_ZONES[viewWorld];
  const blds = WORLD_BUILDINGS[viewWorld] || [];
  const npcs = WORLD_NPCS[viewWorld];

  return (
    <ModalFrame>
      <ModalHeader
        bgClass={isBus ? 'bg-amber-600' : 'bg-red-700'}
        title={
          isBus
            ? '🚌 香港巴士站候車亭（跨世界路線）'
            : '🚇 香港港鐵轉乘大堂（跨世界特快）'
        }
        onClose={onClose}
      />

      <div
        className={`px-4 pt-3 pb-2 ${
          isBus ? 'bg-amber-50' : 'bg-red-50'
        } flex flex-wrap items-center justify-between gap-2 border-b shrink-0`}
      >
        <div className="flex items-center gap-1.5">
          {(['p1', 'p2', 'p3'] as WorldId[]).map((w) => (
            <button
              key={w}
              type="button"
              onClick={() => setViewWorld(w)}
              className={`px-3.5 py-1.5 rounded-xl font-black text-xs sm:text-sm cursor-pointer ${
                viewWorld === w
                  ? isBus
                    ? 'bg-amber-600 text-white shadow'
                    : 'bg-red-600 text-white shadow'
                  : 'bg-white text-slate-600 border'
              }`}
            >
              {WORLD_META[w].badge}
            </button>
          ))}
        </div>
        <div className="text-xs font-black text-slate-600">
          車費：{fare === 0 ? '🚆 車長免費' : `🪙 ${fare}`}（只可前往已解鎖地點）
        </div>
      </div>

      <div className="p-4 overflow-y-auto nice-scroll bg-slate-50 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {zones.map((z) => {
          const unlocked = isZoneUnlocked(state, z.id, viewWorld);
          const zNpcs = npcs.filter((n) => n.zone === z.id);
          const doneCount = zNpcs.filter((n) => state.completedMissions.includes(n.id)).length;
          const zBlds = blds.filter((b) => b.zone === z.id);

          return (
            <div
              key={`${viewWorld}-${z.id}`}
              className={`rounded-2xl border-2 p-3 ${
                unlocked ? 'bg-white border-slate-300' : 'bg-slate-100 border-slate-200 opacity-70'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <div>
                  <div className="font-black text-sm text-slate-800">{z.name}</div>
                  <div className="text-[11px] font-bold text-slate-500">
                    {z.street}・已完成 {doneCount}/{zNpcs.length}
                  </div>
                </div>
                <button
                  type="button"
                  disabled={!unlocked}
                  onClick={() => startRide(viewWorld, z.id, null)}
                  className={`btn-3d px-3 py-1.5 rounded-xl text-xs font-black shrink-0 ${
                    unlocked
                      ? isBus
                        ? 'bg-amber-500 text-white cursor-pointer'
                        : 'bg-red-600 text-white cursor-pointer'
                      : 'bg-slate-300 text-slate-500 cursor-not-allowed'
                  }`}
                >
                  {unlocked ? (isBus ? '🚌 等車出發' : '🚇 搭地鐵') : `🔒 ${z.reqStars} ⭐`}
                </button>
              </div>
              {unlocked && zBlds.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1.5 border-t border-slate-100">
                  {zBlds.map((b) => (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => startRide(viewWorld, z.id, b.id)}
                      className="bg-sky-50 hover:bg-sky-100 border border-sky-300 text-sky-900 font-black text-[11px] px-2 py-1 rounded-lg cursor-pointer"
                    >
                      {b.icon} 直達{b.shortName}
                    </button>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </ModalFrame>
  );
}

interface TransitGuideModalProps {
  state: GameState;
  currentZoneName: string;
  onWalkNearestTransit: (mode: TransitMode) => void;
  onWalkToBuilding: (buildingId: string) => void;
  onToast: (msg: string) => void;
  onClose: () => void;
}

export function TransitGuideModal({
  state,
  currentZoneName,
  onWalkNearestTransit,
  onWalkToBuilding,
  onToast,
  onClose,
}: TransitGuideModalProps) {
  const blds = getActiveWorldBuildings(state.currentWorld);
  const zones = WORLD_ZONES[state.currentWorld];

  return (
    <ModalFrame>
      <ModalHeader
        bgClass="bg-indigo-700"
        title="🗺️ 香港城市交通與建築導航"
        onClose={onClose}
      />
      <div className="p-4 sm:p-5 bg-indigo-50/40 space-y-4 overflow-y-auto nice-scroll">
        <div className="bg-white border-2 border-indigo-200 rounded-2xl p-4">
          <div className="font-black text-indigo-900 mb-1">🚶 平面香港城市探索規則</div>
          <p className="text-xs sm:text-sm font-bold text-slate-600">
            人物只可於地面步行，絕對不可穿過建築物。要跨區或跨世界（小一 ⇄ 小二 ⇄ 小三），請行去路邊「🚇 港鐵站」或「🚌 巴士站」乘車！
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mt-3">
            <button
              type="button"
              onClick={() => onWalkNearestTransit('mtr')}
              className="btn-3d bg-red-600 hover:bg-red-500 text-white font-black py-3 px-4 rounded-2xl text-sm cursor-pointer"
            >
              🚇 步行去最近港鐵站（{currentZoneName}）
            </button>
            <button
              type="button"
              onClick={() => onWalkNearestTransit('bus')}
              className="btn-3d bg-amber-500 hover:bg-amber-400 text-white font-black py-3 px-4 rounded-2xl text-sm cursor-pointer"
            >
              🚌 步行去最近巴士站等巴士
            </button>
          </div>
        </div>

        <div className="bg-white border-2 border-orange-200 rounded-2xl p-4">
          <div className="font-black text-orange-800 text-sm mb-2">
            🏢 本世界 4 座真實香港建築（點擊步行前往）
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {blds.map((b) => {
              const ok = isZoneUnlocked(state, b.zone);
              return (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => {
                    if (ok) {
                      onWalkToBuilding(b.id);
                    } else {
                      playSFX('bonk', state.soundOn);
                      onToast(`🔒 該區尚未解鎖！需要 ${zones[b.zone].reqStars} ⭐`);
                    }
                  }}
                  className={`btn-3d text-left p-2.5 rounded-xl border-2 cursor-pointer ${
                    ok
                      ? 'bg-amber-50 hover:bg-amber-100 border-amber-300'
                      : 'bg-slate-100 border-slate-200 opacity-65'
                  }`}
                >
                  <div className="font-black text-xs sm:text-sm text-slate-800">
                    {b.icon} {b.name}
                  </div>
                  <div
                    className={`text-[11px] font-bold ${
                      ok ? 'text-emerald-700' : 'text-amber-700'
                    }`}
                  >
                    {ok
                      ? b.type === 'food'
                        ? '🍽️ 進食補充體力'
                        : '🎡 玩趣味遊戲賺金幣'
                      : `🔒 需要 ${zones[b.zone].reqStars} ⭐`}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </ModalFrame>
  );
}
