import { useEffect, useRef, type MutableRefObject } from 'react';
import { WORLD_H, WORLD_NPCS, WORLD_W, WORLD_ZONES, ZONE_W } from '../data/worlds';
import { playSFX, unlockAudioForMobile } from '../engine/audioEngine';
import {
  clamp,
  createInitialVehicles,
  drawMiniMap,
  drawWorld,
  getActiveWorldBuildings,
  getBankRect,
  getTransitRect,
  getZoneAt,
  isZoneUnlocked,
  pointInRect,
  tryMovePlayer,
  updateVehicles,
} from '../engine/mapEngine';
import type {
  GameState,
  MissionNpcDef,
  PlayerMotion,
  TapRipple,
  TransitMode,
} from '../types/game';
import type { DpadState } from './HUD';

interface GameCanvasProps {
  stateRef: MutableRefObject<GameState>;
  playerRef: MutableRefObject<PlayerMotion>;
  paused: boolean;
  miniMapCanvasRef: MutableRefObject<HTMLCanvasElement | null>;
  dpadRef: MutableRefObject<DpadState>;
  onZoneChange: (zoneName: string) => void;
  onStaminaUpdate: (stamina: number) => void;
  onToast: (msg: string) => void;
  onInteractNpc: (npc: MissionNpcDef) => void;
  onInteractBuilding: (buildingId: string) => void;
  onInteractBank: () => void;
  onInteractTransit: (mode: TransitMode, zoneId: number) => void;
}

export function GameCanvas({
  stateRef,
  playerRef,
  paused,
  miniMapCanvasRef,
  dpadRef,
  onZoneChange,
  onStaminaUpdate,
  onToast,
  onInteractNpc,
  onInteractBuilding,
  onInteractBank,
  onInteractTransit,
}: GameCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pausedRef = useRef(paused);
  pausedRef.current = paused;

  const cameraRef = useRef({ x: 0, y: 0 });
  const keysRef = useRef<Record<string, boolean>>({});
  const vehiclesRef = useRef(createInitialVehicles());
  const ripplesRef = useRef<TapRipple[]>([]);
  const lastZoneRef = useRef('');
  const hungryWarnedRef = useRef(false);
  const staminaAccumRef = useRef(0);
  const liveStaminaRef = useRef(stateRef.current.stamina);

  // Keep live stamina ref in sync when meals/missions/reset change state.stamina
  useEffect(() => {
    liveStaminaRef.current = stateRef.current.stamina;
  });

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      unlockAudioForMobile();
      keysRef.current[e.key.toLowerCase()] = true;
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.key.toLowerCase()] = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const vw = canvas.clientWidth || window.innerWidth;
      const vh = canvas.clientHeight || window.innerHeight;
      canvas.width = Math.round(vw * dpr);
      canvas.height = Math.round(vh * dpr);
    };
    resize();
    window.addEventListener('resize', resize);

    let rafId = 0;
    let lastMs = performance.now();

    const frame = (nowMs: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (nowMs - lastMs) / 1000));
      lastMs = nowMs;

      const st = stateRef.current;
      const player = playerRef.current;
      const vw = canvas.clientWidth || window.innerWidth;
      const vh = canvas.clientHeight || window.innerHeight;

      // Always animate vehicles and ripples
      updateVehicles(vehiclesRef.current, dt);
      const ripples = ripplesRef.current;
      for (let i = ripples.length - 1; i >= 0; i--) {
        ripples[i].r += 48 * dt;
        ripples[i].alpha -= 1.8 * dt;
        if (ripples[i].alpha <= 0) ripples.splice(i, 1);
      }

      if (!pausedRef.current) {
        let spd =
          st.career === 'driver' || st.career === 'pilot'
            ? player.speed * 1.25
            : player.speed;
        if (st.stamina < 25) spd *= 0.65;

        const keys = keysRef.current;
        const dpad = dpadRef.current;
        let vx = 0;
        let vy = 0;
        if (keys['arrowleft'] || keys['a'] || dpad.left) vx -= 1;
        if (keys['arrowright'] || keys['d'] || dpad.right) vx += 1;
        if (keys['arrowup'] || keys['w'] || dpad.up) vy -= 1;
        if (keys['arrowdown'] || keys['s'] || dpad.down) vy += 1;

        let moving = false;
        if (vx !== 0 || vy !== 0) {
          player.targetX = null;
          player.targetY = null;
          player.pendingAction = null;
          const len = Math.hypot(vx, vy);
          moving = tryMovePlayer(player, (vx / len) * spd * dt, (vy / len) * spd * dt, st);
          if (vx !== 0) player.facing = vx > 0 ? 1 : -1;
        } else if (player.targetX !== null && player.targetY !== null) {
          const dx = player.targetX - player.x;
          const dy = player.targetY - player.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 14) {
            player.targetX = null;
            player.targetY = null;
            if (player.pendingAction) {
              const fn = player.pendingAction;
              player.pendingAction = null;
              fn();
            }
          } else {
            const step = Math.min(dist, spd * dt);
            if (tryMovePlayer(player, (dx / dist) * step, (dy / dist) * step, st)) {
              moving = true;
              if (Math.abs(dx) > 2) player.facing = dx > 0 ? 1 : -1;
            } else {
              // Smooth corner-slide around solid buildings
              const slideX = player.x % ZONE_W < ZONE_W / 2 ? -1 : 1;
              if (
                tryMovePlayer(player, slideX * spd * dt, 0, st) ||
                tryMovePlayer(player, 0, (dy >= 0 ? 1 : -1) * spd * dt, st) ||
                tryMovePlayer(player, -slideX * spd * dt, 0, st)
              ) {
                moving = true;
              } else {
                player.targetX = null;
                player.targetY = null;
                player.pendingAction = null;
              }
            }
          }
        }

        player.walkPhase = moving ? player.walkPhase + dt * 11 : 0;

        // Physiological Stamina Drain
        liveStaminaRef.current = Math.max(
          0,
          liveStaminaRef.current - (moving ? 0.85 : 0.2) * dt
        );
        staminaAccumRef.current += dt;
        if (staminaAccumRef.current >= 0.5) {
          staminaAccumRef.current = 0;
          onStaminaUpdate(liveStaminaRef.current);
          if (liveStaminaRef.current < 25 && !hungryWarnedRef.current) {
            hungryWarnedRef.current = true;
            onToast('🍙 肚餓喇！體力低於 25%，快去香港餐廳買美食補充體力！');
          } else if (liveStaminaRef.current >= 35) {
            hungryWarnedRef.current = false;
          }
        }
      }

      // Smooth Camera Tracking (with top HUD safe padding)
      const topPad = 76;
      const desiredX =
        vw >= WORLD_W
          ? -(vw - WORLD_W) / 2
          : clamp(player.x - vw / 2, -24, WORLD_W - vw + 24);
      const desiredY =
        vh >= WORLD_H + topPad
          ? -topPad - (vh - WORLD_H - topPad) / 2
          : clamp(player.y - vh / 2, -topPad, WORLD_H - vh + 24);
      cameraRef.current.x += (desiredX - cameraRef.current.x) * Math.min(1, dt * 8);
      cameraRef.current.y += (desiredY - cameraRef.current.y) * Math.min(1, dt * 8);

      const curZone = WORLD_ZONES[st.currentWorld][getZoneAt(player.x, player.y)];
      if (curZone && curZone.name !== lastZoneRef.current) {
        lastZoneRef.current = curZone.name;
        onZoneChange(curZone.name);
      }

      // Render City World
      const ctx = canvas.getContext('2d');
      if (ctx) {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        ctx.save();
        ctx.scale(dpr, dpr);
        drawWorld(
          ctx,
          vw,
          vh,
          cameraRef.current,
          st,
          player,
          vehiclesRef.current,
          ripplesRef.current,
          nowMs
        );
        ctx.restore();
      }

      if (miniMapCanvasRef.current) {
        drawMiniMap(miniMapCanvasRef.current, st, player);
      }

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [
    stateRef,
    playerRef,
    miniMapCanvasRef,
    dpadRef,
    onZoneChange,
    onStaminaUpdate,
    onToast,
  ]);

  const walkToAndRun = (doorX: number, doorY: number, action: () => void) => {
    const p = playerRef.current;
    if (Math.hypot(p.x - doorX, p.y - doorY) <= 52) {
      action();
    } else {
      p.targetX = doorX;
      p.targetY = doorY;
      p.pendingAction = action;
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    unlockAudioForMobile();
    if (pausedRef.current) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const wx = e.clientX - rect.left + cameraRef.current.x;
    const wy = e.clientY - rect.top + cameraRef.current.y;

    const st = stateRef.current;
    const clickedZoneId = getZoneAt(wx, wy);

    if (!isZoneUnlocked(st, clickedZoneId)) {
      const z = WORLD_ZONES[st.currentWorld][clickedZoneId];
      playSFX('bonk', st.soundOn);
      onToast(`🔒 「${z.name}」尚未解鎖，需要累積 ${z.reqStars} ⭐！`);
      return;
    }

    ripplesRef.current.push({ x: wx, y: wy, r: 6, alpha: 0.9 });

    // 1. Check Mission NPCs
    for (const npc of WORLD_NPCS[st.currentWorld]) {
      if (!isZoneUnlocked(st, npc.zone)) continue;
      if (Math.hypot(wx - npc.x, wy - npc.y) <= npc.r + 16) {
        walkToAndRun(npc.x, npc.y + 18, () => onInteractNpc(npc));
        return;
      }
    }

    // 2. Check HK Detective Bank
    const bankR = getBankRect();
    if (pointInRect(wx, wy, bankR, 8)) {
      walkToAndRun(bankR.doorX, bankR.doorY, onInteractBank);
      return;
    }

    // 3. Check 4 Real HK Buildings in Active World
    for (const b of getActiveWorldBuildings(st.currentWorld)) {
      if (!isZoneUnlocked(st, b.zone)) continue;
      if (pointInRect(wx, wy, b, 6)) {
        walkToAndRun(b.doorX, b.doorY, () => onInteractBuilding(b.id));
        return;
      }
    }

    // 4. Check MTR Stations & Bus Stops
    for (const z of WORLD_ZONES[st.currentWorld]) {
      if (!isZoneUnlocked(st, z.id)) continue;
      const mtrR = getTransitRect(z.id, 'mtr', st.currentWorld);
      if (pointInRect(wx, wy, mtrR, 6)) {
        walkToAndRun(mtrR.doorX, mtrR.doorY, () => onInteractTransit('mtr', z.id));
        return;
      }
      const busR = getTransitRect(z.id, 'bus', st.currentWorld);
      if (pointInRect(wx, wy, busR, 6)) {
        walkToAndRun(busR.doorX, busR.doorY, () => onInteractTransit('bus', z.id));
        return;
      }
    }

    // 5. Walk to tapped ground position
    playerRef.current.targetX = clamp(wx, 24, WORLD_W - 24);
    playerRef.current.targetY = clamp(wy, 28, WORLD_H - 24);
    playerRef.current.pendingAction = null;
  };

  return (
    <canvas
      id="gameCanvas"
      ref={canvasRef}
      onPointerDown={handlePointerDown}
      className="block w-full h-full cursor-pointer"
    />
  );
}
