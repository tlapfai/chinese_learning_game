import { useEffect, useRef, type MutableRefObject } from 'react';
import { getDistrictAt, WORLD_H, WORLD_W } from '../data/cityMap';
import { getVehicleSpec } from '../data/vehicles';
import { unlockAudioForMobile } from '../engine/audioEngine';
import {
  clamp,
  createAmbientTraffic,
  createPedestrians,
  detectNearbyPrompt,
  isOnAsphaltRoad,
  moveBoatWithSlide,
  moveWithWallSlide,
  updateAmbientTraffic,
  updateAutoRide,
  updatePedestrians,
  updateRobbers,
} from '../engine/openWorldEngine';
import { drawOpenWorld, drawOpenWorldMiniMap } from '../engine/openWorldRenderer';
import type {
  ActiveMission,
  AutoRideState,
  DistrictId,
  GameState,
  JailedRobberStatus,
  NearbyPrompt,
  PlayerState,
  RobberEntity,
  WorldVehicle,
} from '../types/game';
import type { DpadState } from './HUD';

interface GameCanvasProps {
  stateRef: MutableRefObject<GameState>;
  playerRef: MutableRefObject<PlayerState>;
  vehiclesRef: MutableRefObject<WorldVehicle[]>;
  robbersRef: MutableRefObject<RobberEntity[]>;
  missionRef: MutableRefObject<ActiveMission | null>;
  autoRideRef: MutableRefObject<AutoRideState>;
  ringingPhoneRef: MutableRefObject<string | null>;
  paused: boolean;
  miniMapCanvasRef: MutableRefObject<HTMLCanvasElement | null>;
  dpadRef: MutableRefObject<DpadState>;
  onDistrictChange: (d: DistrictId) => void;
  onNearbyChange: (prompt: NearbyPrompt | null) => void;
  onStaminaChange: (stamina: number) => void;
  onPrisonStatusChange: (jailed: JailedRobberStatus[]) => void;
  onAutoCollectPart: (partId: string) => void;
  onRobberHit: (robber: RobberEntity) => void;
  onPoliceCatchRobber: (robber: RobberEntity) => void;
  onRobberReleased: (robber: RobberEntity) => void;
  onAutoRideArrive: () => void;
  onDeliveryTimerTick: (newTimeLeft: number) => void;
  onDeliveryTimeout: () => void;
  onSafetyTip: (msg: string) => void;
  onSpaceAction: () => void;
  onToggleArrowKey: () => void;
}

const SAFETY_TIPS = [
  '🚦 交通安全小提醒：車子要開在馬路上，不要開上人行道喔！',
  '🐢 慢慢開！禮讓路邊的行人最棒了！',
  '🛑 小心障礙物！保護建築物和行車安全喔！',
];

function lerpAngle(a: number, b: number, t: number): number {
  const diff = ((b - a + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
  return a + diff * Math.min(1, t);
}

export function GameCanvas({
  stateRef,
  playerRef,
  vehiclesRef,
  robbersRef,
  missionRef,
  autoRideRef,
  ringingPhoneRef,
  paused,
  miniMapCanvasRef,
  dpadRef,
  onDistrictChange,
  onNearbyChange,
  onStaminaChange,
  onPrisonStatusChange,
  onAutoCollectPart,
  onRobberHit,
  onPoliceCatchRobber,
  onRobberReleased,
  onAutoRideArrive,
  onDeliveryTimerTick,
  onDeliveryTimeout,
  onSafetyTip,
  onSpaceAction,
  onToggleArrowKey,
}: GameCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pausedRef = useRef(paused);
  pausedRef.current = paused;

  const cameraRef = useRef({ x: 0, y: 0 });
  const keysRef = useRef<Record<string, boolean>>({});
  const trafficRef = useRef(createAmbientTraffic());
  const pedestriansRef = useRef(createPedestrians());

  const lastDistrictRef = useRef<DistrictId>('campus');
  const lastPromptKeyRef = useRef('');
  const timerUiAccumRef = useRef(0);
  const staminaAccumRef = useRef(0);
  const prisonUiAccumRef = useRef(0);
  const lastPrisonKeyRef = useRef('');
  const liveStaminaRef = useRef(stateRef.current.stamina);
  const hungryWarnedRef = useRef(false);

  // Sync live stamina when meals/rest update state.stamina externally
  useEffect(() => {
    liveStaminaRef.current = stateRef.current.stamina;
  });

  const spaceActionRef = useRef(onSpaceAction);
  spaceActionRef.current = onSpaceAction;
  const toggleArrowRef = useRef(onToggleArrowKey);
  toggleArrowRef.current = onToggleArrowKey;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      unlockAudioForMobile();
      const k = e.key.toLowerCase();
      if (k === ' ' || k === 'e') {
        if (!pausedRef.current) {
          e.preventDefault();
          spaceActionRef.current();
        }
        return;
      }
      if (k === 'm' && !pausedRef.current) {
        toggleArrowRef.current();
        return;
      }
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) {
        e.preventDefault();
      }
      keysRef.current[k] = true;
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
      const vehicles = vehiclesRef.current;
      const robbers = robbersRef.current;
      const mission = missionRef.current;
      const autoRide = autoRideRef.current;
      const vw = canvas.clientWidth || window.innerWidth;
      const vh = canvas.clientHeight || window.innerHeight;

      updateAmbientTraffic(trafficRef.current, dt);

      if (!pausedRef.current) {
        player.robberImmunitySec = Math.max(0, player.robberImmunitySec - dt);
        player.safetyTipCooldown = Math.max(0, player.safetyTipCooldown - dt);

        if (autoRide.active) {
          updateAutoRide(autoRide, dt, onAutoRideArrive);
          player.x = autoRide.x;
          player.y = autoRide.y;
          player.targetX = null;
          player.targetY = null;
        } else {
          const keys = keysRef.current;
          const dpad = dpadRef.current;
          let ix = 0;
          let iy = 0;
          if (keys['arrowleft'] || keys['a'] || dpad.left) ix -= 1;
          if (keys['arrowright'] || keys['d'] || dpad.right) ix += 1;
          if (keys['arrowup'] || keys['w'] || dpad.up) iy -= 1;
          if (keys['arrowdown'] || keys['s'] || dpad.down) iy += 1;

          const activeVeh = player.drivingVehicleUid
            ? vehicles.find((v) => v.uid === player.drivingVehicleUid) ?? null
            : null;

          if (activeVeh && activeVeh.category === 'boat') {
            // ===== OCEAN BOATING MODE =====
            const spec = getVehicleSpec(activeVeh.typeId);
            let moveX = ix;
            let moveY = iy;
            if (moveX === 0 && moveY === 0 && player.targetX !== null && player.targetY !== null) {
              const dx = player.targetX - activeVeh.x;
              const dy = player.targetY - activeVeh.y;
              if (Math.hypot(dx, dy) < 24) {
                player.targetX = null;
                player.targetY = null;
              } else {
                moveX = dx;
                moveY = dy;
              }
            } else if (moveX !== 0 || moveY !== 0) {
              player.targetX = null;
              player.targetY = null;
            }

            if (moveX !== 0 || moveY !== 0) {
              const targetAngle = Math.atan2(moveY, moveX);
              activeVeh.angle = lerpAngle(activeVeh.angle, targetAngle, spec.turnRate * dt);
              activeVeh.speed = Math.min(spec.maxSpeed, activeVeh.speed + 460 * dt);
            } else {
              activeVeh.speed = Math.max(0, activeVeh.speed - 380 * dt);
            }

            if (activeVeh.speed > 5) {
              const vx = Math.cos(activeVeh.angle) * activeVeh.speed * dt;
              const vy = Math.sin(activeVeh.angle) * activeVeh.speed * dt;
              const res = moveBoatWithSlide(activeVeh.x, activeVeh.y, vx, vy, 18);
              activeVeh.x = res.x;
              activeVeh.y = res.y;
              if (res.hitShore) activeVeh.speed *= 0.45;
            }

            player.x = activeVeh.x;
            player.y = activeVeh.y;
            player.angle = activeVeh.angle;
          } else if (activeVeh) {
            // ===== LAND DRIVING MODE =====
            const spec = getVehicleSpec(activeVeh.typeId);
            const onRoad = isOnAsphaltRoad(activeVeh.x, activeVeh.y);
            const maxSpd = onRoad ? spec.maxSpeed : spec.maxSpeed * 0.56;

            let moveX = ix;
            let moveY = iy;
            if (moveX === 0 && moveY === 0 && player.targetX !== null && player.targetY !== null) {
              const dx = player.targetX - activeVeh.x;
              const dy = player.targetY - activeVeh.y;
              if (Math.hypot(dx, dy) < 22) {
                player.targetX = null;
                player.targetY = null;
              } else {
                moveX = dx;
                moveY = dy;
              }
            } else if (moveX !== 0 || moveY !== 0) {
              player.targetX = null;
              player.targetY = null;
            }

            if (moveX !== 0 || moveY !== 0) {
              const targetAngle = Math.atan2(moveY, moveX);
              activeVeh.angle = lerpAngle(activeVeh.angle, targetAngle, spec.turnRate * dt);
              activeVeh.speed = Math.min(maxSpd, activeVeh.speed + 520 * dt);
            } else {
              activeVeh.speed = Math.max(0, activeVeh.speed - 650 * dt);
            }

            if (activeVeh.speed > 5) {
              const vx = Math.cos(activeVeh.angle) * activeVeh.speed * dt;
              const vy = Math.sin(activeVeh.angle) * activeVeh.speed * dt;
              const res = moveWithWallSlide(activeVeh.x, activeVeh.y, vx, vy, 16, true);
              activeVeh.x = res.x;
              activeVeh.y = res.y;

              if (
                (res.hitWall || (!onRoad && activeVeh.speed > 135 && spec.id !== 'bike')) &&
                player.safetyTipCooldown <= 0
              ) {
                player.safetyTipCooldown = 5.5;
                if (res.hitWall) activeVeh.speed *= 0.35;
                onSafetyTip(SAFETY_TIPS[Math.floor(Math.random() * SAFETY_TIPS.length)]);
              }
            }

            player.x = activeVeh.x;
            player.y = activeVeh.y;
            player.angle = activeVeh.angle;
          } else {
            // ===== WALKING MODE =====
            const careerBoost = st.career === 'driver' || st.career === 'pilot' ? 1.2 : 1;
            const hungryPenalty = liveStaminaRef.current < 25 ? 0.72 : 1;
            const walkSpd = 228 * careerBoost * hungryPenalty;
            let moving = false;

            if (ix !== 0 || iy !== 0) {
              player.targetX = null;
              player.targetY = null;
              const len = Math.hypot(ix, iy);
              const res = moveWithWallSlide(
                player.x,
                player.y,
                (ix / len) * walkSpd * dt,
                (iy / len) * walkSpd * dt,
                13,
                false
              );
              player.x = res.x;
              player.y = res.y;
              moving = true;
              if (ix !== 0) player.facing = ix > 0 ? 1 : -1;
            } else if (player.targetX !== null && player.targetY !== null) {
              const dx = player.targetX - player.x;
              const dy = player.targetY - player.y;
              const dist = Math.hypot(dx, dy);
              if (dist < 12) {
                player.targetX = null;
                player.targetY = null;
              } else {
                const step = Math.min(dist, walkSpd * dt);
                const res = moveWithWallSlide(
                  player.x,
                  player.y,
                  (dx / dist) * step,
                  (dy / dist) * step,
                  13,
                  false
                );
                if (Math.hypot(res.x - player.x, res.y - player.y) > 0.5) {
                  player.x = res.x;
                  player.y = res.y;
                  moving = true;
                  if (Math.abs(dx) > 2) player.facing = dx > 0 ? 1 : -1;
                } else {
                  player.targetX = null;
                  player.targetY = null;
                }
              }
            }

            player.walkPhase = moving ? player.walkPhase + dt * 11 : 0;

            // Walking stamina drain (replenishable at restaurants or free at owned home!)
            if (moving) {
              liveStaminaRef.current = Math.max(0, liveStaminaRef.current - 0.9 * dt);
            } else {
              liveStaminaRef.current = Math.max(0, liveStaminaRef.current - 0.1 * dt);
            }
            staminaAccumRef.current += dt;
            if (staminaAccumRef.current >= 0.6) {
              staminaAccumRef.current = 0;
              onStaminaChange(liveStaminaRef.current);
              if (liveStaminaRef.current < 25 && !hungryWarnedRef.current) {
                hungryWarnedRef.current = true;
                onSafetyTip('🍙 體力低於 25% 囉！快去茶餐廳、麵包店買食物，或回家免費休息！');
              } else if (liveStaminaRef.current >= 35) {
                hungryWarnedRef.current = false;
              }
            }

            // Auto-collect scattered radical parts
            if (mission?.type === 'radical_hunt' && mission.scatteredParts) {
              for (const part of mission.scatteredParts) {
                if (!part.collected && Math.hypot(player.x - part.x, player.y - part.y) <= 30) {
                  onAutoCollectPart(part.id);
                  break;
                }
              }
            }
          }

          // Pedestrians + Exactly 2 Robbers (with 2-minute Prison Countdown & Police Pursuit!)
          updatePedestrians(pedestriansRef.current, dt, player, activeVeh);
          updateRobbers(
            robbers,
            dt,
            player,
            st.career === 'police',
            onRobberHit,
            onPoliceCatchRobber,
            onRobberReleased
          );

          // Push jailed robber 2-minute countdown to HUD every 0.5s
          prisonUiAccumRef.current += dt;
          if (prisonUiAccumRef.current >= 0.5) {
            prisonUiAccumRef.current = 0;
            const jailed = robbers
              .filter((r) => r.jailedSec > 0)
              .map((r) => ({ id: r.id, name: r.name, jailedSec: r.jailedSec }));
            const key = jailed.map((j) => `${j.id}:${Math.ceil(j.jailedSec)}`).join('|');
            if (key !== lastPrisonKeyRef.current) {
              lastPrisonKeyRef.current = key;
              onPrisonStatusChange(jailed);
            }
          }

          // Delivery Mission Countdown Timer
          if (mission?.type === 'delivery' && mission.timeLeftSec !== undefined) {
            mission.timeLeftSec = Math.max(0, mission.timeLeftSec - dt);
            timerUiAccumRef.current += dt;
            if (mission.timeLeftSec <= 0) {
              timerUiAccumRef.current = 0;
              onDeliveryTimeout();
            } else if (timerUiAccumRef.current >= 0.5) {
              timerUiAccumRef.current = 0;
              onDeliveryTimerTick(mission.timeLeftSec);
            }
          }

          // Contextual Spacebar Action Detector
          const prompt = detectNearbyPrompt(
            player,
            vehicles,
            robbers,
            mission,
            ringingPhoneRef.current,
            st.career === 'police',
            st.ownedHouses
          );
          const promptKey = prompt ? `${prompt.kind}:${prompt.targetId}:${prompt.label}` : '';
          if (promptKey !== lastPromptKeyRef.current) {
            lastPromptKeyRef.current = promptKey;
            onNearbyChange(prompt);
          }
        }
      }

      // Smooth Camera Centering
      const desiredX = clamp(player.x - vw / 2, 0, Math.max(0, WORLD_W - vw));
      const desiredY = clamp(player.y - vh / 2, 0, Math.max(0, WORLD_H - vh));
      cameraRef.current.x += (desiredX - cameraRef.current.x) * Math.min(1, dt * 8);
      cameraRef.current.y += (desiredY - cameraRef.current.y) * Math.min(1, dt * 8);

      const curDist = getDistrictAt(player.x, player.y);
      if (curDist !== lastDistrictRef.current) {
        lastDistrictRef.current = curDist;
        onDistrictChange(curDist);
      }

      // Render 5-Zone Sea & Land Open World
      const ctx = canvas.getContext('2d');
      if (ctx) {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        ctx.save();
        ctx.scale(dpr, dpr);
        drawOpenWorld(
          ctx,
          vw,
          vh,
          cameraRef.current,
          st,
          player,
          vehicles,
          trafficRef.current,
          pedestriansRef.current,
          robbers,
          mission,
          autoRide,
          ringingPhoneRef.current,
          nowMs
        );
        ctx.restore();
      }

      // Render Mini-Map (STRICTLY ZERO ROBBER MARKERS!)
      if (miniMapCanvasRef.current) {
        drawOpenWorldMiniMap(
          miniMapCanvasRef.current,
          st,
          player,
          mission,
          ringingPhoneRef.current,
          nowMs
        );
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
    vehiclesRef,
    robbersRef,
    missionRef,
    autoRideRef,
    ringingPhoneRef,
    miniMapCanvasRef,
    dpadRef,
    onDistrictChange,
    onNearbyChange,
    onStaminaChange,
    onPrisonStatusChange,
    onAutoCollectPart,
    onRobberHit,
    onPoliceCatchRobber,
    onRobberReleased,
    onAutoRideArrive,
    onDeliveryTimerTick,
    onDeliveryTimeout,
    onSafetyTip,
  ]);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    unlockAudioForMobile();
    if (pausedRef.current || autoRideRef.current.active) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const wx = clamp(e.clientX - rect.left + cameraRef.current.x, 48, WORLD_W - 48);
    const wy = clamp(e.clientY - rect.top + cameraRef.current.y, 48, WORLD_H - 48);
    playerRef.current.targetX = wx;
    playerRef.current.targetY = wy;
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
