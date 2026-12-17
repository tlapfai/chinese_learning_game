import { useEffect, useRef, type MutableRefObject } from 'react';
import { getDistrictAt, WORLD_H, WORLD_W } from '../data/cityMap';
import { GOLDEN_RADICALS } from '../data/sandboxData';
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
  updateFlightAnim,
  updateInspector,
  updatePedestrians,
  updateRobbers,
  updateStreetRace,
  updateVehicleJumpAndRamps,
} from '../engine/openWorldEngine';
import { drawOpenWorld, drawOpenWorldMiniMap } from '../engine/openWorldRenderer';
import type {
  ActiveMission,
  ActiveSideJob,
  AutoRideState,
  DistrictId,
  FlightAnimState,
  GameState,
  InspectorEntity,
  JailedRobberStatus,
  LostItemState,
  NearbyPrompt,
  PlayerState,
  RobberEntity,
  StreetRaceState,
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
  activeSideJobRef: MutableRefObject<ActiveSideJob | null>;
  inspectorRef: MutableRefObject<InspectorEntity>;
  streetRaceRef: MutableRefObject<StreetRaceState>;
  lostItemRef: MutableRefObject<LostItemState>;
  raceInvitePosRef: MutableRefObject<{ x: number; y: number } | null>;
  flightAnimRef: MutableRefObject<FlightAnimState>;
  paused: boolean;
  miniMapCanvasRef: MutableRefObject<HTMLCanvasElement | null>;
  dpadRef: MutableRefObject<DpadState>;
  onDistrictChange: (d: DistrictId) => void;
  onNearbyChange: (prompt: NearbyPrompt | null) => void;
  onStaminaChange: (stamina: number) => void;
  onVehicleStatsChange: (fuel: number | null, hp: number | null) => void;
  onPrisonStatusChange: (jailed: JailedRobberStatus[]) => void;
  onAutoCollectPart: (partId: string) => void;
  onGoldenRadicalCollect: (radicalId: string) => void;
  onRobberHit: (robber: RobberEntity) => void;
  onPoliceCatchRobber: (robber: RobberEntity) => void;
  onRobberReleased: (robber: RobberEntity) => void;
  onRecklessBump: () => void;
  onInspectorCatch: () => void;
  onInspectorEvaded: () => void;
  onStuntLaunch: (rampName: string) => void;
  onStuntWordHit: (rampName: string, isCorrect: boolean, word: string) => void;
  onRaceGateResult: (correct: boolean, word: string) => void;
  onRaceFinish: (won: boolean) => void;
  onRaceTimerTick: (sec: number) => void;
  onLostItemTimerTick: (sec: number) => void;
  onLostItemTimeout: () => void;
  onFlightArrive: () => void;
  onAutoRideArrive: () => void;
  onDeliveryTimerTick: (newTimeLeft: number) => void;
  onDeliveryTimeout: () => void;
  onSafetyTip: (msg: string) => void;
  onSpaceAction: () => void;
  onToggleArrowKey: () => void;
  onHonkKey: () => void;
  onSideJobKey: () => void;
  onRadioCycleKey: () => void;
}

const SAFETY_TIPS = [
  '🚦 交通安全小提醒：車子要開在馬路上，不要開上人行道喔！',
  '🐢 慢慢開！禮讓路邊的行人最棒了！',
  '🛑 小心障礙物！連續擦撞會引起禮貌督察注意喔！',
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
  activeSideJobRef,
  inspectorRef,
  streetRaceRef,
  lostItemRef,
  raceInvitePosRef,
  flightAnimRef,
  paused,
  miniMapCanvasRef,
  dpadRef,
  onDistrictChange,
  onNearbyChange,
  onStaminaChange,
  onVehicleStatsChange,
  onPrisonStatusChange,
  onAutoCollectPart,
  onGoldenRadicalCollect,
  onRobberHit,
  onPoliceCatchRobber,
  onRobberReleased,
  onRecklessBump,
  onInspectorCatch,
  onInspectorEvaded,
  onStuntLaunch,
  onStuntWordHit,
  onRaceGateResult,
  onRaceFinish,
  onRaceTimerTick,
  onLostItemTimerTick,
  onLostItemTimeout,
  onFlightArrive,
  onAutoRideArrive,
  onDeliveryTimerTick,
  onDeliveryTimeout,
  onSafetyTip,
  onSpaceAction,
  onToggleArrowKey,
  onHonkKey,
  onSideJobKey,
  onRadioCycleKey,
}: GameCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pausedRef = useRef(paused);
  pausedRef.current = paused;

  const cameraRef = useRef({ x: 0, y: 0 });
  const keysRef = useRef<Record<string, boolean>>({});
  const trafficRef = useRef(createAmbientTraffic());
  const pedestriansRef = useRef(createPedestrians());
  const rampCooldownRef = useRef<Record<string, number>>({});

  const lastDistrictRef = useRef<DistrictId>('campus');
  const lastPromptKeyRef = useRef('');
  const timerUiAccumRef = useRef(0);
  const staminaAccumRef = useRef(0);
  const vehStatAccumRef = useRef(0);
  const prisonUiAccumRef = useRef(0);
  const lastPrisonKeyRef = useRef('');
  const liveStaminaRef = useRef(stateRef.current.stamina);
  const hungryWarnedRef = useRef(false);

  useEffect(() => {
    liveStaminaRef.current = stateRef.current.stamina;
  });

  const spaceActionRef = useRef(onSpaceAction);
  spaceActionRef.current = onSpaceAction;
  const toggleArrowRef = useRef(onToggleArrowKey);
  toggleArrowRef.current = onToggleArrowKey;
  const honkRef = useRef(onHonkKey);
  honkRef.current = onHonkKey;
  const sideJobKeyRef = useRef(onSideJobKey);
  sideJobKeyRef.current = onSideJobKey;
  const radioCycleRef = useRef(onRadioCycleKey);
  radioCycleRef.current = onRadioCycleKey;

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
      if (k === 'h' && !pausedRef.current) {
        honkRef.current();
        return;
      }
      if (k === 'j' && !pausedRef.current) {
        sideJobKeyRef.current();
        return;
      }
      if (k === 'r' && !pausedRef.current) {
        radioCycleRef.current();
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
      const flight = flightAnimRef.current;
      const sideJob = activeSideJobRef.current;
      const inspector = inspectorRef.current;
      const race = streetRaceRef.current;
      const lostItem = lostItemRef.current;
      const vw = canvas.clientWidth || window.innerWidth;
      const vh = canvas.clientHeight || window.innerHeight;

      updateAmbientTraffic(trafficRef.current, dt);

      if (!pausedRef.current) {
        player.robberImmunitySec = Math.max(0, player.robberImmunitySec - dt);
        player.safetyTipCooldown = Math.max(0, player.safetyTipCooldown - dt);

        if (flight.active) {
          // ===== ANIMATED AIRPLANE FLIGHT =====
          updateFlightAnim(flight, dt, onFlightArrive);
          const p = flight.progress;
          player.x = flight.startX + (flight.endX - flight.startX) * p;
          player.y = flight.startY + (flight.endY - flight.startY) * p;
          player.targetX = null;
          player.targetY = null;
        } else if (autoRide.active) {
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
            // ===== LAND DRIVING MODE (Fuel, HP, Turbo, Race Boost, Stunt Ramps!) =====
            const spec = getVehicleSpec(activeVeh.typeId);
            const custom = activeVeh.custom ?? st.vehicleCustoms[activeVeh.typeId];
            const onRoad = isOnAsphaltRoad(activeVeh.x, activeVeh.y);
            const turboMult = custom && custom.speedLevel >= 1 ? 1.18 : 1;
            const raceBoostMult = race.active && race.boostSec > 0 ? 1.25 : 1;
            const lowFuelMult = activeVeh.typeId !== 'bike' && activeVeh.fuel <= 1 ? 0.45 : 1;
            const lowHpMult = activeVeh.hp <= 15 ? 0.65 : 1;
            const maxSpd =
              (onRoad ? spec.maxSpeed : spec.maxSpeed * 0.58) *
              turboMult *
              raceBoostMult *
              lowFuelMult *
              lowHpMult;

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
              activeVeh.speed = Math.min(maxSpd, activeVeh.speed + 540 * dt);
              if (activeVeh.typeId !== 'bike') {
                activeVeh.fuel = Math.max(0, activeVeh.fuel - 0.85 * dt);
              }
            } else {
              activeVeh.speed = Math.max(0, activeVeh.speed - 650 * dt);
            }

            if (activeVeh.speed > 5) {
              const vx = Math.cos(activeVeh.angle) * activeVeh.speed * dt;
              const vy = Math.sin(activeVeh.angle) * activeVeh.speed * dt;
              const res = moveWithWallSlide(activeVeh.x, activeVeh.y, vx, vy, 16, true);
              activeVeh.x = res.x;
              activeVeh.y = res.y;

              if (res.hitWall) {
                activeVeh.speed *= 0.38;
                activeVeh.hp = Math.max(10, activeVeh.hp - 5);
                if (player.safetyTipCooldown <= 0) {
                  player.safetyTipCooldown = 3.2;
                  player.recklessCount += 1;
                  if (player.recklessCount >= 3) {
                    player.recklessCount = 0;
                    onRecklessBump();
                  } else {
                    onSafetyTip(SAFETY_TIPS[Math.floor(Math.random() * SAFETY_TIPS.length)]);
                  }
                }
              } else if (!onRoad && activeVeh.speed > 140 && spec.id !== 'bike' && player.safetyTipCooldown <= 0) {
                player.safetyTipCooldown = 5.5;
                onSafetyTip(SAFETY_TIPS[0]);
              }
            }

            // Stunt Ramp Launch & Floating Sky Word Sign Check!
            updateVehicleJumpAndRamps(
              activeVeh,
              dt,
              rampCooldownRef.current,
              onStuntLaunch,
              onStuntWordHit
            );

            vehStatAccumRef.current += dt;
            if (vehStatAccumRef.current >= 0.5) {
              vehStatAccumRef.current = 0;
              onVehicleStatsChange(activeVeh.fuel, activeVeh.hp);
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

            if (moving) {
              liveStaminaRef.current = Math.max(0, liveStaminaRef.current - 0.85 * dt);
            } else {
              liveStaminaRef.current = Math.max(0, liveStaminaRef.current - 0.08 * dt);
            }
            staminaAccumRef.current += dt;
            if (staminaAccumRef.current >= 0.6) {
              staminaAccumRef.current = 0;
              onStaminaChange(liveStaminaRef.current);
              if (liveStaminaRef.current < 25 && !hungryWarnedRef.current) {
                hungryWarnedRef.current = true;
                onSafetyTip('🍙 體力低於 25% 囉！快去聖安娜、茶餐廳補充體力，或回家免費休息！');
              } else if (liveStaminaRef.current >= 35) {
                hungryWarnedRef.current = false;
              }
            }

            // Auto-collect mission radical parts
            if (mission?.type === 'radical_hunt' && mission.scatteredParts) {
              for (const part of mission.scatteredParts) {
                if (!part.collected && Math.hypot(player.x - part.x, player.y - part.y) <= 30) {
                  onAutoCollectPart(part.id);
                  break;
                }
              }
            }
          }

          // Auto-collect any of the 20 glowing Golden Radicals (walking or driving!)
          for (const gr of GOLDEN_RADICALS) {
            if (st.collectedRadicalIds.includes(gr.id)) continue;
            if (Math.hypot(player.x - gr.x, player.y - gr.y) <= 34) {
              onGoldenRadicalCollect(gr.id);
              break;
            }
          }

          // Pedestrians + Exactly 2 Robbers + Polite Inspector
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
          updateInspector(
            inspector,
            dt,
            st.whistleStars,
            player,
            onInspectorCatch,
            onInspectorEvaded
          );

          // Street Race Checkpoint Updates
          if (race.active) {
            updateStreetRace(
              race,
              dt,
              player.x,
              player.y,
              (correct, word) => {
                if (!correct && activeVeh) activeVeh.speed *= 0.45;
                onRaceGateResult(correct, word);
              },
              onRaceFinish
            );
          }

          // Lost Item Escort Timer
          if (lostItem.active && lostItem.pickedUp) {
            lostItem.timeLeftSec = Math.max(0, lostItem.timeLeftSec - dt);
            if (lostItem.timeLeftSec <= 0) {
              lostItem.active = false;
              lostItem.pickedUp = false;
              onLostItemTimeout();
            }
          }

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
            if (race.active) onRaceTimerTick(race.timeLeftSec);
            if (lostItem.active && lostItem.pickedUp) onLostItemTimerTick(lostItem.timeLeftSec);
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
            st.ownedHouses,
            st.ownedShops,
            st.cleanedGraffitiIds,
            sideJob,
            lostItem,
            raceInvitePosRef.current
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

      // Render 5-Zone Hong Kong & Tsing Yi Open World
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
          {
            activeSideJob: sideJob,
            inspector,
            streetRace: race,
            lostItem,
            raceInvitePos: raceInvitePosRef.current,
            flightAnim: flight,
          },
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
          sideJob,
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
    activeSideJobRef,
    inspectorRef,
    streetRaceRef,
    lostItemRef,
    raceInvitePosRef,
    flightAnimRef,
    miniMapCanvasRef,
    dpadRef,
    onDistrictChange,
    onNearbyChange,
    onStaminaChange,
    onVehicleStatsChange,
    onPrisonStatusChange,
    onAutoCollectPart,
    onGoldenRadicalCollect,
    onRobberHit,
    onPoliceCatchRobber,
    onRobberReleased,
    onRecklessBump,
    onInspectorCatch,
    onInspectorEvaded,
    onStuntLaunch,
    onStuntWordHit,
    onRaceGateResult,
    onRaceFinish,
    onRaceTimerTick,
    onLostItemTimerTick,
    onLostItemTimeout,
    onFlightArrive,
    onAutoRideArrive,
    onDeliveryTimerTick,
    onDeliveryTimeout,
    onSafetyTip,
  ]);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    unlockAudioForMobile();
    if (pausedRef.current || autoRideRef.current.active || flightAnimRef.current.active) return;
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
