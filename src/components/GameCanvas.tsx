import { useEffect, useRef, type MutableRefObject } from 'react';
import { getDistrictAt, HZMB_TOLL_ZONE, WORLD_H, WORLD_W } from '../data/cityMap';
import { GOLDEN_RADICALS } from '../data/sandboxData';
import { getVehicleSpec } from '../data/vehicles';
import { playSFX, unlockAudioForMobile } from '../engine/audioEngine';
import {
  collidesWithWorldObstacle,
  createAmbientTraffic,
  createPedestrians,
  detectNearbyPrompt,
  isOnAsphaltRoad,
  moveBoatWithSlide,
  movePersonWithCollision,
  moveWithWallSlide,
  resolveGlobalVehiclePairs,
  resolvePersonTrafficCollision,
  resolveVehicleCollisions,
  updateAmbientTraffic,
  updateAutoRide,
  updateFlightAnim,
  updateInspector,
  updatePedestrians,
  updateRobbers,
  updateStreetRace,
  updateVehicleJumpAndRamps,
  type RobberTargetActor,
} from '../engine/openWorldEngine';
import { drawOpenWorldMiniMap } from '../engine/miniMapRenderer';
import {
  detectStageBPrompt,
  updatePetCompanion,
  updateSpecialNpcs,
} from '../engine/stageBEngine';
import {
  OpenWorld3DRenderer,
  type CameraPreset,
} from '../engine/openWorld3DRenderer';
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
  MultiplayerMode,
  NearbyPrompt,
  ParkingTicketAlert,
  PlayerRole,
  PlayerState,
  RemotePlayerState,
  RivalTreasureEvent,
  RobberEntity,
  SpecialNpcEntity,
  StreetRaceState,
  WorldEnvState,
  WorldVehicle,
} from '../types/game';
import type { DpadState } from './HUD';

interface GameCanvasProps {
  stateRef: MutableRefObject<GameState>;
  playerRef: MutableRefObject<PlayerState>;
  remotePlayerRef: MutableRefObject<RemotePlayerState>;
  mpModeRef: MutableRefObject<MultiplayerMode>;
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
  specialNpcsRef?: MutableRefObject<SpecialNpcEntity[]>;
  worldEnvRef?: MutableRefObject<WorldEnvState>;
  petPosRef?: MutableRefObject<{ x: number; y: number; angle: number; sniffTimer: number; barkTimer: number }>;
  policeHintRef?: MutableRefObject<{ x: number; y: number; untilMs: number } | null>;
  rivalTreasureRef?: MutableRefObject<RivalTreasureEvent>;
  parkingAlertRef?: MutableRefObject<ParkingTicketAlert>;
  sprintBoostRef?: MutableRefObject<number>;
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
  onRobberHit: (robber: RobberEntity, actorId: 'local' | 'remote', whileDriving: boolean) => void;
  onPoliceCatchRobber: (robber: RobberEntity, actorId: 'local' | 'remote') => void;
  onRobberReleased: (robber: RobberEntity) => void;
  onSixthSenseChange?: (active: boolean) => void;
  onHzmbTollCross?: () => void;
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
  onJobSkillKey?: () => void;
  onParkingAlertChange?: (alert: ParkingTicketAlert) => void;
  onRivalStoleChest?: () => void;
  onNetSyncTick: () => void;
  cameraPresetCycleRef?: MutableRefObject<(() => void) | null>;
  onCameraPresetChange?: (preset: CameraPreset) => void;
}

const FAST_SYNC_STEP_MS = 1000 / 30; // 30Hz (33.33ms)

const SAFETY_TIPS = [
  '🚦 交通安全小提醒：車子要開在馬路上，不要開上人行道喔！',
  '🐢 慢慢開！禮讓路邊的行人最棒了！',
  '🛑 小心障礙物！連續擦撞會引起禮貌督察注意喔！',
];

const BUMPER_TIPS = [
  '🚗 碰碰車時間！小心保持安全車距喔！',
  '📣 叭叭！前面有車，請禮讓通行！',
  '⚓ 輕輕碰到了旁邊的船，保持航道距離最安全！',
];

function lerpAngle(a: number, b: number, t: number): number {
  let diff = b - a;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return a + diff * Math.min(1, Math.max(0, t));
}

export function GameCanvas({
  stateRef,
  playerRef,
  remotePlayerRef,
  mpModeRef,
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
  specialNpcsRef,
  worldEnvRef,
  petPosRef,
  policeHintRef,
  rivalTreasureRef,
  parkingAlertRef,
  sprintBoostRef,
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
  onSixthSenseChange,
  onHzmbTollCross,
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
  onJobSkillKey,
  onParkingAlertChange,
  onRivalStoleChest,
  onNetSyncTick,
  cameraPresetCycleRef,
  onCameraPresetChange,
}: GameCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const renderer3DRef = useRef<OpenWorld3DRenderer | null>(null);
  const pausedRef = useRef(paused);
  pausedRef.current = paused;
  const onNetSyncTickRef = useRef(onNetSyncTick);
  onNetSyncTickRef.current = onNetSyncTick;
  const onCameraPresetChangeRef = useRef(onCameraPresetChange);
  onCameraPresetChangeRef.current = onCameraPresetChange;
  const jobSkillKeyRef = useRef(onJobSkillKey);
  jobSkillKeyRef.current = onJobSkillKey;
  const stageBRefs = useRef({
    specialNpcsRef,
    worldEnvRef,
    petPosRef,
    policeHintRef,
    rivalTreasureRef,
    parkingAlertRef,
    sprintBoostRef,
  });
  stageBRefs.current = {
    specialNpcsRef,
    worldEnvRef,
    petPosRef,
    policeHintRef,
    rivalTreasureRef,
    parkingAlertRef,
    sprintBoostRef,
  };

  const cbRef = useRef({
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
    onSixthSenseChange,
    onHzmbTollCross,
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
    onParkingAlertChange,
    onRivalStoleChest,
  });
  cbRef.current = {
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
    onSixthSenseChange,
    onHzmbTollCross,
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
    onParkingAlertChange,
    onRivalStoleChest,
  };

  const keysRef = useRef<Record<string, boolean>>({});
  const trafficRef = useRef(createAmbientTraffic());
  const pedestriansRef = useRef(createPedestrians());
  const rampCooldownRef = useRef<Record<string, number>>({});
  const bumpSoundCooldownRef = useRef(0);
  const trafficHitCooldownRef = useRef(0);
  const remoteRobberImmunityRef = useRef(0);
  const tollCooldownRef = useRef(0);
  const lastSixthSenseRef = useRef(false);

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
      if (k === 'f' && !e.repeat && !pausedRef.current) {
        jobSkillKeyRef.current?.();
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
      if (k === 'v' && !e.repeat && !pausedRef.current) {
        const nextPreset = renderer3DRef.current?.cycleCameraPreset();
        if (nextPreset) onCameraPresetChangeRef.current?.(nextPreset);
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
    const container = containerRef.current;
    if (!container) return;

    const renderer3D = new OpenWorld3DRenderer(container);
    renderer3DRef.current = renderer3D;

    if (cameraPresetCycleRef) {
      cameraPresetCycleRef.current = () => {
        const next = renderer3D.cycleCameraPreset();
        onCameraPresetChangeRef.current?.(next);
      };
    }

    const resize = () => {
      renderer3D.resize();
    };
    const onWheel = (e: WheelEvent) => {
      if (pausedRef.current) return;
      e.preventDefault();
      renderer3D.adjustZoom(e.deltaY);
    };
    resize();
    window.addEventListener('resize', resize);
    container.addEventListener('wheel', onWheel, { passive: false });

    let rafId = 0;
    let lastMs = performance.now();
    let netSyncAccumMs = 0;

    const frame = (nowMs: number) => {
      const rawDtMs = Math.max(0, Math.min(100, nowMs - lastMs));
      const dt = Math.min(0.05, Math.max(0.001, rawDtMs / 1000));
      lastMs = nowMs;

      const st = stateRef.current;
      const player = playerRef.current;
      const remote = remotePlayerRef.current;
      const mpMode = mpModeRef.current;
      const localRole: PlayerRole = mpMode === 'guest' ? 'guest' : 'host';
      const vehicles = vehiclesRef.current;
      const robbers = robbersRef.current;
      const mission = missionRef.current;
      const autoRide = autoRideRef.current;
      const flight = flightAnimRef.current;
      const sideJob = activeSideJobRef.current;
      const inspector = inspectorRef.current;
      const race = streetRaceRef.current;
      const lostItem = lostItemRef.current;

      bumpSoundCooldownRef.current = Math.max(0, bumpSoundCooldownRef.current - dt);
      remoteRobberImmunityRef.current = Math.max(0, remoteRobberImmunityRef.current - dt);

      // Frame-rate-independent snappy exponential interpolation (zero sluggish trailing!)
      if (remote.connected) {
        const netAlpha = 1 - Math.exp(-22 * dt);

        // 1. Remote partner avatar + shortest-path 360° angle
        remote.x += (remote.targetX - remote.x) * netAlpha;
        remote.y += (remote.targetY - remote.y) * netAlpha;
        remote.angle = lerpAngle(remote.angle, remote.targetAngle, netAlpha);

        // 2. 2 Robbers smooth interpolation on Guest (Host simulates directly)
        if (mpMode === 'guest') {
          for (const r of robbers) {
            if (r.netTargetX !== undefined && r.netTargetY !== undefined) {
              r.x += (r.netTargetX - r.x) * netAlpha;
              r.y += (r.netTargetY - r.y) * netAlpha;
            }
          }
        }

        // 3. Remote-controlled vehicles & boats (Guest's non-local vehicles, and Guest's driven vehicle on Host)
        for (const v of vehicles) {
          if (v.netTargetX === undefined || v.netTargetY === undefined) continue;
          const isLocallyDriven =
            player.drivingVehicleUid === v.uid &&
            ((mpMode === 'guest' && v.driverId === 'guest') ||
              (mpMode === 'host' && v.driverId === 'host'));
          if (isLocallyDriven) {
            v.netTargetX = undefined;
            v.netTargetY = undefined;
            v.netTargetAngle = undefined;
            continue;
          }
          // On Host, only interpolate vehicles actively driven by Guest (Host owns physics for others)
          if (mpMode === 'host' && v.driverId !== 'guest') {
            v.netTargetX = undefined;
            v.netTargetY = undefined;
            v.netTargetAngle = undefined;
            continue;
          }
          v.x += (v.netTargetX - v.x) * netAlpha;
          v.y += (v.netTargetY - v.y) * netAlpha;
          if (v.netTargetAngle !== undefined) {
            v.angle = lerpAngle(v.angle, v.netTargetAngle, netAlpha);
          }
        }
      }

      const curDriven = player.drivingVehicleUid
        ? vehicles.find((v) => v.uid === player.drivingVehicleUid) ?? null
        : null;
      const sirenPos =
        curDriven &&
        ((curDriven.typeId === 'patrol_car' && st.career === 'police') ||
          (curDriven.typeId === 'ambulance' && st.career === 'doctor'))
          ? { x: curDriven.x, y: curDriven.y }
          : null;
      updateAmbientTraffic(trafficRef.current, dt, vehicles, sirenPos);

      if (!pausedRef.current) {
        player.robberImmunitySec = Math.max(0, player.robberImmunitySec - dt);
        player.safetyTipCooldown = Math.max(0, player.safetyTipCooldown - dt);
        trafficHitCooldownRef.current = Math.max(0, trafficHitCooldownRef.current - dt);

        if (flight.active) {
          updateFlightAnim(flight, dt, cbRef.current.onFlightArrive);
          const p = flight.progress;
          player.x = flight.startX + (flight.endX - flight.startX) * p;
          player.y = flight.startY + (flight.endY - flight.startY) * p;
          player.targetX = null;
          player.targetY = null;
        } else if (autoRide.active) {
          updateAutoRide(autoRide, dt, cbRef.current.onAutoRideArrive);
          player.x = autoRide.x;
          player.y = autoRide.y;
          player.targetX = null;
          player.targetY = null;
        } else if (player.passengerVehicleUid) {
          // ===== PASSENGER CO-RIDING MODE (Car or Boat with Partner!) =====
          const rideVeh = vehicles.find((v) => v.uid === player.passengerVehicleUid);
          if (rideVeh) {
            player.x = rideVeh.x;
            player.y = rideVeh.y;
            player.angle = rideVeh.angle;
          } else {
            player.passengerVehicleUid = null;
          }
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
          const shieldedVehUid =
            remote.connected && remote.shieldActive ? remote.drivingVehicleUid : null;

          if (activeVeh && activeVeh.category === 'boat') {
            // ===== OCEAN BOATING MODE (with solid Boat-vs-Boat Collision!) =====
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
              const envRain = stageBRefs.current.worldEnvRef?.current.weather === 't3_rain';
              const pilotBoost = st.career === 'pilot' ? 1.45 : 1;
              const rainFactor = envRain ? (st.career === 'pilot' ? 0.96 : 0.82) : 1;
              const maxBoatSpd = spec.maxSpeed * pilotBoost * rainFactor;
              activeVeh.angle = lerpAngle(activeVeh.angle, targetAngle, spec.turnRate * dt);
              activeVeh.speed = Math.min(maxBoatSpd, activeVeh.speed + 480 * dt);
              if (envRain) {
                activeVeh.angle += Math.sin(nowMs / 240) * (st.career === 'pilot' ? 0.12 : 0.45) * dt;
              }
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
              activeVeh.dirtyUntil = nowMs + 600;
            }

            // Solid Boat-vs-Boat physical collision check!
            const col = resolveVehicleCollisions(
              activeVeh,
              vehicles,
              trafficRef.current,
              nowMs,
              shieldedVehUid
            );
            if (col.hitVehicle && bumpSoundCooldownRef.current <= 0) {
              bumpSoundCooldownRef.current = 1.6;
              playSFX('bonk', st.soundOn);
              if (player.safetyTipCooldown <= 0) {
                player.safetyTipCooldown = 3.2;
                cbRef.current.onSafetyTip(BUMPER_TIPS[2]);
              }
            }

            player.x = activeVeh.x;
            player.y = activeVeh.y;
            player.angle = activeVeh.angle;
          } else if (activeVeh && (activeVeh.typeId === 'prop_plane' || activeVeh.typeId === 'helicopter')) {
            // ===== TRUE AIRBORNE FLIGHT MODE (Prop Plane + VTOL Hover Helicopter!) =====
            const isHeli = activeVeh.typeId === 'helicopter';
            const spec = getVehicleSpec(activeVeh.typeId);
            const custom = activeVeh.custom ?? st.vehicleCustoms[activeVeh.typeId];
            const hasCivicPed = Boolean(st.civicProjects?.includes('civic_ped_bridge'));
            const hasMacauShortcut = Boolean(st.civicProjects?.includes('civic_macau_shortcut'));
            const turboMult = custom && custom.speedLevel >= 1 ? 1.16 : 1;
            const pilotBoost = st.career === 'pilot' ? 1.18 : 1;
            const sprintMult = (stageBRefs.current.sprintBoostRef?.current ?? 0) > 0 ? 1.2 : 1;
            const maxAirSpd = spec.maxSpeed * turboMult * pilotBoost * sprintMult;

            let moveX = ix;
            let moveY = iy;
            if (moveX === 0 && moveY === 0 && player.targetX !== null && player.targetY !== null) {
              const dx = player.targetX - activeVeh.x;
              const dy = player.targetY - activeVeh.y;
              if (Math.hypot(dx, dy) < 28) {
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
              activeVeh.speed = Math.min(maxAirSpd, activeVeh.speed + (isHeli ? 520 : 440) * dt);
              activeVeh.fuel = Math.max(0, activeVeh.fuel - 0.55 * dt);
            } else {
              activeVeh.speed = Math.max(0, activeVeh.speed - (isHeli ? 320 : 210) * dt);
            }

            // Helicopter: VTOL vertical lift-off immediately and steady hover in mid-air!
            // Prop Plane: climbs when accelerating and lands gently on clear open land when slowed.
            const canLandHere = !collidesWithWorldObstacle(
              activeVeh.x,
              activeVeh.y,
              18,
              true,
              true,
              hasCivicPed,
              hasMacauShortcut
            );
            const targetAlt = isHeli
              ? 104
              : activeVeh.speed > 45
                ? 108
                : canLandHere
                  ? 0
                  : Math.max(52, activeVeh.jumpZ);
            if (activeVeh.jumpZ < targetAlt) {
              activeVeh.jumpZ = Math.min(targetAlt, activeVeh.jumpZ + (isHeli ? 92 : 78) * dt);
            } else if (activeVeh.jumpZ > targetAlt) {
              activeVeh.jumpZ = Math.max(targetAlt, activeVeh.jumpZ - 64 * dt);
            }

            if (activeVeh.speed > 5) {
              const vx = Math.cos(activeVeh.angle) * activeVeh.speed * dt;
              const vy = Math.sin(activeVeh.angle) * activeVeh.speed * dt;
              if (activeVeh.jumpZ > 12) {
                // Airborne: soar freely over ALL buildings, hills, bridges, and ocean!
                activeVeh.x = Math.max(90, Math.min(WORLD_W - 90, activeVeh.x + vx));
                activeVeh.y = Math.max(90, Math.min(WORLD_H - 90, activeVeh.y + vy));
              } else {
                // Short takeoff roll on runway before liftoff
                const res = moveWithWallSlide(
                  activeVeh.x,
                  activeVeh.y,
                  vx,
                  vy,
                  16,
                  true,
                  true,
                  hasCivicPed,
                  hasMacauShortcut
                );
                activeVeh.x = res.x;
                activeVeh.y = res.y;
              }
              activeVeh.dirtyUntil = nowMs + 600;
            } else if (isHeli && activeVeh.jumpZ > 12) {
              activeVeh.dirtyUntil = nowMs + 600;
            }

            vehStatAccumRef.current += dt;
            if (vehStatAccumRef.current >= 0.5) {
              vehStatAccumRef.current = 0;
              cbRef.current.onVehicleStatsChange(activeVeh.fuel, activeVeh.hp);
            }

            player.x = activeVeh.x;
            player.y = activeVeh.y;
            player.angle = activeVeh.angle;
          } else if (activeVeh) {
            // ===== LAND DRIVING MODE (with Solid Vehicle-vs-Vehicle & Traffic Collisions!) =====
            const spec = getVehicleSpec(activeVeh.typeId);
            const custom = activeVeh.custom ?? st.vehicleCustoms[activeVeh.typeId];
            const hasCivicPed = Boolean(st.civicProjects?.includes('civic_ped_bridge'));
            const hasMacauShortcut = Boolean(st.civicProjects?.includes('civic_macau_shortcut'));
            const onRoad = isOnAsphaltRoad(activeVeh.x, activeVeh.y, hasCivicPed, hasMacauShortcut);
            const turboMult = custom && custom.speedLevel >= 1 ? 1.18 : 1;
            const raceBoostMult = race.active && race.boostSec > 0 ? 1.25 : 1;
            const lowFuelMult = activeVeh.typeId !== 'bike' && activeVeh.fuel <= 1 ? 0.45 : 1;
            const lowHpMult = activeVeh.hp <= 15 ? 0.65 : 1;
            const sprintMult = (stageBRefs.current.sprintBoostRef?.current ?? 0) > 0 ? 1.24 : 1;
            const postmanSpeedMult =
              st.career === 'postman' ? (activeVeh.typeId === 'bike' ? 1.28 : 1.12) : 1;
            const maxSpd =
              (onRoad ? spec.maxSpeed : spec.maxSpeed * 0.58) *
              turboMult *
              raceBoostMult *
              lowFuelMult *
              lowHpMult *
              sprintMult *
              postmanSpeedMult;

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
              const envRain = stageBRefs.current.worldEnvRef?.current.weather === 't3_rain';
              activeVeh.speed = Math.max(0, activeVeh.speed - (envRain ? 440 : 650) * dt);
            }

            if (activeVeh.speed > 5) {
              const allowNarrowTrail =
                activeVeh.typeId === 'bike' || activeVeh.typeId === 'motorcycle';
              const vx = Math.cos(activeVeh.angle) * activeVeh.speed * dt;
              const vy = Math.sin(activeVeh.angle) * activeVeh.speed * dt;
              const res = moveWithWallSlide(
                activeVeh.x,
                activeVeh.y,
                vx,
                vy,
                16,
                true,
                allowNarrowTrail,
                hasCivicPed && allowNarrowTrail,
                hasMacauShortcut
              );
              activeVeh.x = res.x;
              activeVeh.y = res.y;
              activeVeh.dirtyUntil = nowMs + 600;

              if (res.hitNarrowTrail) {
                activeVeh.speed *= 0.25;
                if (player.safetyTipCooldown <= 0) {
                  player.safetyTipCooldown = 3.5;
                  cbRef.current.onSafetyTip(
                    '🚶🚲 窄山徑／郊野單車徑汽車進不去喔！請下車步行或改騎單車／電單車！'
                  );
                }
              } else if (res.glancingSlide) {
                // Smooth guardrail slide on bridges & curves — NO patrol car stuttering or stall!
                activeVeh.speed *= 0.96;
              } else if (res.hitWall) {
                activeVeh.speed *= 0.44;
                activeVeh.hp = Math.max(10, activeVeh.hp - 5);
                if (player.safetyTipCooldown <= 0) {
                  player.safetyTipCooldown = 3.2;
                  player.recklessCount += 1;
                  if (player.recklessCount >= 3) {
                    player.recklessCount = 0;
                    cbRef.current.onRecklessBump();
                  } else {
                    cbRef.current.onSafetyTip(SAFETY_TIPS[Math.floor(Math.random() * SAFETY_TIPS.length)]);
                  }
                }
              } else if (!onRoad && activeVeh.speed > 140 && spec.id !== 'bike' && player.safetyTipCooldown <= 0) {
                player.safetyTipCooldown = 5.5;
                cbRef.current.onSafetyTip(SAFETY_TIPS[0]);
              }
            }

            // Solid Vehicle-vs-Vehicle & Vehicle-vs-NPC Traffic Collision!
            const col = resolveVehicleCollisions(
              activeVeh,
              vehicles,
              trafficRef.current,
              nowMs,
              shieldedVehUid,
              hasCivicPed,
              hasMacauShortcut
            );
            if (col.hitVehicle || col.hitTraffic) {
              activeVeh.hp = Math.max(10, activeVeh.hp - 2);
              if (col.hitTraffic && !player.shieldActive && trafficHitCooldownRef.current <= 0) {
                trafficHitCooldownRef.current = 1.8;
                liveStaminaRef.current = Math.max(0, liveStaminaRef.current - 6);
                cbRef.current.onStaminaChange(liveStaminaRef.current);
                playSFX('bonk', st.soundOn);
                cbRef.current.onSafetyTip(
                  '🚗 哎呀！駕車撞到路上的 NPC 車輛，能量 -6%！請小心看路駕駛！'
                );
              } else if (bumpSoundCooldownRef.current <= 0) {
                bumpSoundCooldownRef.current = 1.4;
                playSFX('bonk', st.soundOn);
                if (player.safetyTipCooldown <= 0) {
                  player.safetyTipCooldown = 3.4;
                  cbRef.current.onSafetyTip(
                    col.hitPartnerVehicle
                      ? '🤝 碰碰車！差點撞到夥伴的座駕囉，小心駕駛！'
                      : BUMPER_TIPS[Math.floor(Math.random() * 2)]
                  );
                }
              }
            }

            updateVehicleJumpAndRamps(
              activeVeh,
              dt,
              rampCooldownRef.current,
              cbRef.current.onStuntLaunch,
              cbRef.current.onStuntWordHit
            );

            vehStatAccumRef.current += dt;
            if (vehStatAccumRef.current >= 0.5) {
              vehStatAccumRef.current = 0;
              cbRef.current.onVehicleStatsChange(activeVeh.fuel, activeVeh.hp);
            }

            player.x = activeVeh.x;
            player.y = activeVeh.y;
            player.angle = activeVeh.angle;
          } else {
            // ===== WALKING MODE =====
            const careerBoost = st.career === 'driver' || st.career === 'pilot' ? 1.2 : 1;
            const sprintMult = (stageBRefs.current.sprintBoostRef?.current ?? 0) > 0 ? 1.32 : 1;
            const hungryPenalty = liveStaminaRef.current < 25 ? 0.72 : 1;
            const walkSpd = 228 * careerBoost * sprintMult * hungryPenalty;
            const hasCivicPed = Boolean(st.civicProjects?.includes('civic_ped_bridge'));
            const hasMacauShortcut = Boolean(st.civicProjects?.includes('civic_macau_shortcut'));
            let moving = false;
            let walkHitTraffic = false;

            if (ix !== 0 || iy !== 0) {
              player.targetX = null;
              player.targetY = null;
              const len = Math.hypot(ix, iy);
              const res = movePersonWithCollision(
                player.x,
                player.y,
                (ix / len) * walkSpd * dt,
                (iy / len) * walkSpd * dt,
                13,
                vehicles,
                trafficRef.current,
                hasCivicPed,
                hasMacauShortcut
              );
              player.x = res.x;
              player.y = res.y;
              moving = true;
              if (res.hitTraffic) walkHitTraffic = true;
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
                const res = movePersonWithCollision(
                  player.x,
                  player.y,
                  (dx / dist) * step,
                  (dy / dist) * step,
                  13,
                  vehicles,
                  trafficRef.current,
                  hasCivicPed,
                  hasMacauShortcut
                );
                if (res.hitTraffic) walkHitTraffic = true;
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

            // Also detect if an oncoming NPC car hits a standing or walking player!
            const trafficPush = resolvePersonTrafficCollision(
              player.x,
              player.y,
              13,
              vehicles,
              trafficRef.current,
              hasCivicPed,
              hasMacauShortcut
            );
            if (trafficPush.hitTraffic) {
              player.x = trafficPush.x;
              player.y = trafficPush.y;
              walkHitTraffic = true;
            }
            if (walkHitTraffic && !player.shieldActive && trafficHitCooldownRef.current <= 0) {
              trafficHitCooldownRef.current = 1.8;
              liveStaminaRef.current = Math.max(0, liveStaminaRef.current - 10);
              cbRef.current.onStaminaChange(liveStaminaRef.current);
              playSFX('bonk', st.soundOn);
              cbRef.current.onSafetyTip(
                '🚨 小心馬路！被路上的 NPC 車輛撞到了，能量 -10%！過馬路要看清楚車輛喔！'
              );
            }

            player.walkPhase = moving ? player.walkPhase + dt * 11 : 0;

            const drainMult = st.career === 'doctor' ? 0.5 : 1;
            if (moving) {
              liveStaminaRef.current = Math.max(0, liveStaminaRef.current - 0.85 * drainMult * dt);
            } else {
              liveStaminaRef.current = Math.max(0, liveStaminaRef.current - 0.08 * drainMult * dt);
            }
            staminaAccumRef.current += dt;
            if (staminaAccumRef.current >= 0.6) {
              staminaAccumRef.current = 0;
              cbRef.current.onStaminaChange(liveStaminaRef.current);
              if (liveStaminaRef.current < 25 && !hungryWarnedRef.current) {
                hungryWarnedRef.current = true;
                cbRef.current.onSafetyTip('🍙 體力低於 25% 囉！快去聖安娜、茶餐廳補充體力，或回家免費休息！');
              } else if (liveStaminaRef.current >= 35) {
                hungryWarnedRef.current = false;
              }
            }

            if (mission?.type === 'radical_hunt' && mission.scatteredParts) {
              for (const part of mission.scatteredParts) {
                if (!part.collected && Math.hypot(player.x - part.x, player.y - part.y) <= 30) {
                  cbRef.current.onAutoCollectPart(part.id);
                  break;
                }
              }
            }
          }

          // HZMB Hong Kong Port $200 Toll Gate Checkpoint detection!
          tollCooldownRef.current = Math.max(0, tollCooldownRef.current - dt);
          if (
            tollCooldownRef.current <= 0 &&
            player.x >= HZMB_TOLL_ZONE.x &&
            player.x <= HZMB_TOLL_ZONE.x + HZMB_TOLL_ZONE.w &&
            player.y >= HZMB_TOLL_ZONE.y &&
            player.y <= HZMB_TOLL_ZONE.y + HZMB_TOLL_ZONE.h
          ) {
            tollCooldownRef.current = 18;
            cbRef.current.onHzmbTollCross?.();
          }

          // Auto-collect any of the 20 glowing Golden Radicals
          for (const gr of GOLDEN_RADICALS) {
            if (st.collectedRadicalIds.includes(gr.id)) continue;
            if (Math.hypot(player.x - gr.x, player.y - gr.y) <= 34) {
              cbRef.current.onGoldenRadicalCollect(gr.id);
              break;
            }
          }

          // Pedestrians
          const curVeh = player.drivingVehicleUid
            ? vehicles.find((v) => v.uid === player.drivingVehicleUid) ?? null
            : null;
          updatePedestrians(pedestriansRef.current, dt, player, curVeh, vehicles, trafficRef.current);

          // Host-Authoritative Global Vehicle Separation & Robber Simulation!
          // (Guest receives exact robber & prison countdown snapshots from Host!)
          const localAirborne = Boolean(
            curVeh &&
              (curVeh.typeId === 'prop_plane' || curVeh.typeId === 'helicopter') &&
              curVeh.jumpZ > 15
          );
          if (mpMode !== 'guest') {
            if (mpMode === 'host' && remote.connected) {
              resolveGlobalVehiclePairs(vehicles, nowMs);
            }
            const remoteVeh = remote.drivingVehicleUid
              ? vehicles.find((v) => v.uid === remote.drivingVehicleUid) ?? null
              : null;
            const remoteAirborne = Boolean(
              remoteVeh &&
                (remoteVeh.typeId === 'prop_plane' || remoteVeh.typeId === 'helicopter') &&
                remoteVeh.jumpZ > 15
            );
            const actors: RobberTargetActor[] = [
              {
                actorId: 'local',
                x: player.x,
                y: player.y,
                isPolice: st.career === 'police',
                shieldActive: player.shieldActive || localAirborne,
                isDriving: Boolean(player.drivingVehicleUid || player.passengerVehicleUid),
                robberImmunitySec: player.robberImmunitySec,
                isFastPostman: st.career === 'postman',
              },
            ];
            if (remote.connected) {
              actors.push({
                actorId: 'remote',
                x: remote.x,
                y: remote.y,
                isPolice: remote.career === 'police',
                shieldActive: remote.shieldActive || remoteAirborne,
                isDriving: Boolean(remote.drivingVehicleUid || remote.passengerVehicleUid),
                robberImmunitySec: remoteRobberImmunityRef.current,
                isFastPostman: remote.career === 'postman',
              });
            }
            updateRobbers(
              robbers,
              dt,
              actors,
              (robber, actorId, whileDriving) => {
                if (actorId === 'remote') remoteRobberImmunityRef.current = 4.5;
                cbRef.current.onRobberHit(robber, actorId, whileDriving);
              },
              cbRef.current.onPoliceCatchRobber,
              cbRef.current.onRobberReleased
            );
          }

          // Detective Passive Sixth Sense (detects nearby hidden robbers within 420px without showing on mini-map!)
          const sixthSenseNow =
            st.career === 'detective' &&
            robbers.some((r) => r.jailedSec <= 0 && Math.hypot(r.x - player.x, r.y - player.y) < 420);
          if (sixthSenseNow !== lastSixthSenseRef.current) {
            lastSixthSenseRef.current = sixthSenseNow;
            cbRef.current.onSixthSenseChange?.(sixthSenseNow);
          }

          updateInspector(
            inspector,
            dt,
            st.whistleStars,
            player,
            cbRef.current.onInspectorCatch,
            cbRef.current.onInspectorEvaded,
            localAirborne
          );

          if (race.active) {
            updateStreetRace(
              race,
              dt,
              player.x,
              player.y,
              (correct, word) => {
                if (!correct && curVeh) curVeh.speed *= 0.45;
                cbRef.current.onRaceGateResult(correct, word);
              },
              cbRef.current.onRaceFinish
            );
          }

          if (lostItem.active && lostItem.pickedUp) {
            lostItem.timeLeftSec = Math.max(0, lostItem.timeLeftSec - dt);
            if (lostItem.timeLeftSec <= 0) {
              lostItem.active = false;
              lostItem.pickedUp = false;
              cbRef.current.onLostItemTimeout();
            }
          }

          // Push jailed robber 2-minute countdown to HUD every 0.5s (for BOTH Host & Guest!)
          prisonUiAccumRef.current += dt;
          if (prisonUiAccumRef.current >= 0.5) {
            prisonUiAccumRef.current = 0;
            const jailed = robbers
              .filter((r) => r.jailedSec > 0)
              .map((r) => ({ id: r.id, name: r.name, jailedSec: r.jailedSec }));
            const key = jailed.map((j) => `${j.id}:${Math.ceil(j.jailedSec)}`).join('|');
            if (key !== lastPrisonKeyRef.current) {
              lastPrisonKeyRef.current = key;
              cbRef.current.onPrisonStatusChange(jailed);
            }
            if (race.active) cbRef.current.onRaceTimerTick(race.timeLeftSec);
            if (lostItem.active && lostItem.pickedUp) cbRef.current.onLostItemTimerTick(lostItem.timeLeftSec);
          }

          if (mission?.type === 'delivery' && mission.timeLeftSec !== undefined) {
            mission.timeLeftSec = Math.max(0, mission.timeLeftSec - dt);
            timerUiAccumRef.current += dt;
            if (mission.timeLeftSec <= 0) {
              timerUiAccumRef.current = 0;
              cbRef.current.onDeliveryTimeout();
            } else if (timerUiAccumRef.current >= 0.5) {
              timerUiAccumRef.current = 0;
              cbRef.current.onDeliveryTimerTick(mission.timeLeftSec);
            }
          }

          const sb = stageBRefs.current;
          if (
            sb.specialNpcsRef &&
            sb.worldEnvRef &&
            sb.parkingAlertRef &&
            sb.rivalTreasureRef
          ) {
            updateSpecialNpcs(
              sb.specialNpcsRef.current,
              dt,
              nowMs,
              player,
              vehicles,
              sb.worldEnvRef.current,
              sb.parkingAlertRef.current,
              sb.rivalTreasureRef.current,
              () => cbRef.current.onRivalStoleChest?.(),
              (nextAlert) => {
                const prev = sb.parkingAlertRef!.current;
                sb.parkingAlertRef!.current = nextAlert;
                if (
                  prev.active !== nextAlert.active ||
                  Math.ceil(prev.timeLeftSec) !== Math.ceil(nextAlert.timeLeftSec)
                ) {
                  cbRef.current.onParkingAlertChange?.(nextAlert);
                }
              }
            );
          }
          if (sb.petPosRef && st.activePetId && st.ownedPets?.[st.activePetId]) {
            updatePetCompanion(
              sb.petPosRef.current,
              dt,
              player,
              robbers,
              st.collectedRadicalIds,
              st.ownedPets[st.activePetId],
              (msg) => cbRef.current.onSafetyTip(msg)
            );
          }

          let prompt = detectNearbyPrompt(
            player,
            localRole,
            remote,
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
          if (
            (!prompt || (prompt.kind !== 'robber_arrest' && prompt.kind !== 'exit_car' && prompt.kind !== 'dock_boat')) &&
            sb.specialNpcsRef &&
            sb.worldEnvRef &&
            sb.parkingAlertRef &&
            sb.rivalTreasureRef
          ) {
            const sbPrompt = detectStageBPrompt(
              player,
              sb.specialNpcsRef.current,
              sb.worldEnvRef.current,
              sb.parkingAlertRef.current,
              sb.rivalTreasureRef.current
            );
            if (sbPrompt && (!prompt || sbPrompt.kind === 'rival_chest' || sbPrompt.kind === 'rain_card' || sbPrompt.kind === 'festival_item' || sbPrompt.kind === 'roadwork' || sb.parkingAlertRef.current.active)) {
              prompt = sbPrompt;
            }
          }
          const promptKey = prompt ? `${prompt.kind}:${prompt.targetId}:${prompt.label}` : '';
          if (promptKey !== lastPromptKeyRef.current) {
            lastPromptKeyRef.current = promptKey;
            cbRef.current.onNearbyChange(prompt);
          }
        }
      } else if (mpMode === 'host' && remote.connected) {
        // Even while Host is inside a quiz modal (with Quiz Shield active!), keep the world alive for Guest!
        const actors: RobberTargetActor[] = [
          {
            actorId: 'local',
            x: player.x,
            y: player.y,
            isPolice: st.career === 'police',
            shieldActive: true,
            isDriving: Boolean(player.drivingVehicleUid || player.passengerVehicleUid),
            robberImmunitySec: 99,
          },
          {
            actorId: 'remote',
            x: remote.x,
            y: remote.y,
            isPolice: remote.career === 'police',
            shieldActive: remote.shieldActive,
            isDriving: Boolean(remote.drivingVehicleUid || remote.passengerVehicleUid),
            robberImmunitySec: remoteRobberImmunityRef.current,
          },
        ];
        updateRobbers(
          robbers,
          dt,
          actors,
          (robber, actorId, whileDriving) => {
            if (actorId === 'remote') remoteRobberImmunityRef.current = 4.5;
            cbRef.current.onRobberHit(robber, actorId, whileDriving);
          },
          cbRef.current.onPoliceCatchRobber,
          cbRef.current.onRobberReleased
        );
      }

      // Fixed 30Hz (33.33ms) accumulator inside rAF loop — sends freshest post-physics frame with zero interval drift!
      netSyncAccumMs += rawDtMs;
      if (netSyncAccumMs >= FAST_SYNC_STEP_MS) {
        netSyncAccumMs = Math.min(netSyncAccumMs - FAST_SYNC_STEP_MS, FAST_SYNC_STEP_MS);
        onNetSyncTickRef.current();
      }

      const curDist = getDistrictAt(player.x, player.y);
      if (curDist !== lastDistrictRef.current) {
        lastDistrictRef.current = curDist;
        cbRef.current.onDistrictChange(curDist);
      }

      const sb = stageBRefs.current;
      renderer3D.render(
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
          remotePlayer: remote,
          specialNpcs: sb.specialNpcsRef?.current,
          worldEnv: sb.worldEnvRef?.current,
          petPos: sb.petPosRef?.current,
          policeHintPos: sb.policeHintRef?.current,
          rivalTreasure: sb.rivalTreasureRef?.current,
          parkingAlert: sb.parkingAlertRef?.current,
        },
        nowMs,
        dt
      );

      if (miniMapCanvasRef.current) {
        drawOpenWorldMiniMap(
          miniMapCanvasRef.current,
          st,
          player,
          mission,
          ringingPhoneRef.current,
          sideJob,
          remote,
          nowMs,
          inspector
        );
      }

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      container.removeEventListener('wheel', onWheel);
      if (cameraPresetCycleRef) cameraPresetCycleRef.current = null;
      renderer3D.dispose();
      if (renderer3DRef.current === renderer3D) {
        renderer3DRef.current = null;
      }
    };
  }, [
    stateRef,
    playerRef,
    remotePlayerRef,
    mpModeRef,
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
    cameraPresetCycleRef,
  ]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    unlockAudioForMobile();
    if (
      pausedRef.current ||
      autoRideRef.current.active ||
      flightAnimRef.current.active ||
      playerRef.current.passengerVehicleUid
    ) {
      return;
    }
    const worldPt = renderer3DRef.current?.screenToWorld(e.clientX, e.clientY);
    if (!worldPt) return;
    playerRef.current.targetX = worldPt.x;
    playerRef.current.targetY = worldPt.y;
  };

  return (
    <div
      id="game3DContainer"
      ref={containerRef}
      onPointerDown={handlePointerDown}
      className="relative w-full h-full overflow-hidden cursor-pointer"
    />
  );
}
