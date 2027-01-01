import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CITY_ATMS,
  CITY_BUILDINGS,
  CITY_HOUSES,
  CITY_NPCS,
  DISTRICTS,
  getBuildingById,
  getHouseById,
  HZMB_TOLL_ZONE,
  PHONE_BOOTHS,
  PRISON_CELL,
  TRANSIT_STOPS,
  WOODEN_PIERS,
} from './data/cityMap';
import {
  AMBULANCE_PATIENTS,
  FACTION_GRAFFITI,
  FACTION_INFO,
  GOLDEN_RADICALS,
  STREET_RACE_COURSES,
} from './data/sandboxData';
import { createInitialParkedVehicles, getVehicleSpec } from './data/vehicles';
import {
  playHorn,
  playSFX,
  speakCantonese,
  stopSpeech,
  unlockAudioForMobile,
} from './engine/audioEngine';
import { buildArrestQuestion, createSpatialMission } from './engine/missionEngine';
import {
  createInitialRemotePlayer,
  PeerMultiplayerClient,
  round1,
  serializeAllVehiclesFull,
  serializeMovingVehiclesCompact,
  serializeRobbersCompact,
  type CompactPosPacket,
  type NetMessage,
  type PeerConnStatus,
} from './engine/multiplayerEngine';
import {
  buildRoadRoute,
  collidesWithWorldObstacle,
  createInspector,
  createRobbers,
  findOwnedHouseParkingAt,
  findSafeVehicleExitPosition,
} from './engine/openWorldEngine';
import {
  CAMERA_PRESETS,
  type CameraPreset,
} from './engine/openWorld3DRenderer';
import { buildFlagQuiz, buildReviewQuiz, buildStandardQuiz } from './engine/quizEngine';
import { useGameStore } from './store/useGameStore';
import { getCareerById } from './data/careers';
import {
  DISCOVERY_ZONES,
  PASSPORT_STAMPS,
  RAIN_WORD_POOL,
  TOURIST_CLUES,
} from './data/stageBData';
import { createSpecialNpcs, getDirectionHint, relocateStrayPet } from './engine/stageBEngine';
import type {
  ActiveMission,
  ActiveModal,
  ActiveSideJob,
  AutoRideState,
  DistrictId,
  FactionGraffitiDef,
  FlightAnimState,
  GradeLevel,
  HornSoundId,
  InspectorEntity,
  JailedRobberStatus,
  LostItemState,
  MissionType,
  MultiplayerMode,
  NearbyPrompt,
  ParkingTicketAlert,
  PierDef,
  PlayerRole,
  PlayerState,
  RemotePlayerState,
  RivalTreasureEvent,
  RobberEntity,
  SavedHouseVehicle,
  SpecialNpcEntity,
  StreetRaceState,
  TransitStopDef,
  VehicleTypeId,
  VoiceLang,
  WeatherKind,
  WorldEnvState,
  WorldVehicle,
} from './types/game';
import { AirportModal } from './components/AirportModal';
import { ArrestQuizModal } from './components/ArrestQuizModal';
import { AutoShopModal } from './components/AutoShopModal';
import { BankCrisisModal } from './components/BankCrisisModal';
import { BankModal } from './components/BankModal';
import { CanadaMatchModal } from './components/CanadaMatchModal';
import { CareerModal } from './components/CareerModal';
import { CityRadioBar } from './components/CityRadioBar';
import { CivicProjectsModal } from './components/CivicProjectsModal';
import { ClothingShopModal } from './components/ClothingShopModal';
import { DogManQuizModal } from './components/DogManQuizModal';
import { FerryModal } from './components/FerryModal';
import { GachaModal } from './components/GachaModal';
import { GameCanvas } from './components/GameCanvas';
import { GraffitiCleanModal } from './components/GraffitiCleanModal';
import { HelipadModal, type HelipadDest } from './components/HelipadModal';
import { HouseModal } from './components/HouseModal';
import { HUD, type DpadState } from './components/HUD';
import { InspectorQuizModal } from './components/InspectorQuizModal';
import { InteriorLayerModal } from './components/InteriorLayerModal';
import { MissionCompleteModal } from './components/MissionCompleteModal';
import { ParentSettingsModal } from './components/ParentSettingsModal';
import { PassportModal } from './components/PassportModal';
import { PetShopModal } from './components/PetShopModal';
import { PokedexModal } from './components/PokedexModal';
import { QuizModal } from './components/QuizModal';
import { RadicalAssembleModal } from './components/RadicalAssembleModal';
import { RestaurantModal } from './components/RestaurantModal';
import { RobberDefenseModal } from './components/RobberDefenseModal';
import { SchoolDonateModal } from './components/SchoolDonateModal';
import { ShopManageModal } from './components/ShopManageModal';
import { SideJobModal } from './components/SideJobModal';
import { SpecialNpcModal } from './components/SpecialNpcModal';
import { StationeryModal } from './components/StationeryModal';
import { TransitStopModal } from './components/TransitStopModal';
import { TypoFixModal } from './components/TypoFixModal';
import { VehicleShopModal } from './components/VehicleShopModal';
import { VenetianPrimeModal } from './components/VenetianPrimeModal';
import { WardrobeModal } from './components/WardrobeModal';
import { WelcomeModal } from './components/WelcomeModal';
import { EuropeStrategyGame } from './europe/EuropeStrategyGame';
import { isAnyWrongAnswerLockActive } from './hooks/useWrongAnswerLock';

const MISSION_TYPES: MissionType[] = ['delivery', 'radical_hunt', 'taxi_clue', 'typo_patrol'];

function buildInitialVehiclesWithHouseSaves(saved: SavedHouseVehicle[]): WorldVehicle[] {
  const list = createInitialParkedVehicles();
  for (const sv of saved) {
    const house = getHouseById(sv.houseId);
    const slot = house?.parkingZone?.slots[sv.slotIndex];
    if (!house || !slot) continue;
    list.push({
      uid: `v_house_${sv.houseId}_${sv.slotIndex}`,
      typeId: sv.typeId,
      category: 'land',
      x: slot.x,
      y: slot.y,
      angle: -Math.PI / 2,
      speed: 0,
      fuel: 100,
      hp: 100,
      jumpZ: 0,
      jumpVelZ: 0,
      district: house.district,
      spawnX: slot.x,
      spawnY: slot.y,
      savedHouseId: sv.houseId,
      custom: sv.custom,
      driverId: null,
      passengerId: null,
    });
  }
  return list;
}

export default function App() {
  const {
    state,
    stateRef,
    setGradeLevel,
    toggleGuideArrow,
    spendCoins,
    addCoins,
    applyRobberSnatch,
    setStamina,
    restAtHome,
    eatFood,
    claimFreeBiscuit,
    depositBank,
    withdrawBank,
    buyUniform,
    buyHouse,
    saveVehicleToHouse,
    buyShop,
    upgradeShop,
    tickShopDividends,
    collectShopRent,
    applyVehicleCustom,
    buyStationery,
    useStationery,
    cleanGraffiti,
    collectGoldenRadical,
    addWhistleStar,
    clearWhistleStars,
    setWhistleStars,
    setRadioChannel,
    cycleRadioChannel,
    rotateFlashSale,
    selectCareer,
    buyOrEquipWardrobe,
    unlockVehicle,
    recordMastery,
    completeReward,
    fundCivicProject,
    mergeCivicProjects,
    donateSchoolExpansion,
    syncSchoolStage,
    processNewDayDawn,
    resolveBankCrisis,
    recordDogManRound,
    setVoiceLang,
    toggleVoiceLang,
    collectBridgeDividend,
    buyHouseUpgrade,
    buyPet,
    equipPet,
    feedPet,
    buyPetCollar,
    pullGacha,
    redeemGachaShard,
    setActiveTrail,
    discoverZone,
    addPassportStamp,
    setFestivalMode,
    updateRiddleBestStreak,
    checkCollectorTitle,
    toggleSound,
    toggleDpad,
    toggleUnlockAllCareers,
    resetSave,
  } = useGameStore();

  const [showWelcome, setShowWelcome] = useState(true);
  const [sixthSenseActive, setSixthSenseActive] = useState(false);
  const [modal, setModal] = useState<ActiveModal>({ type: 'none' });
  const [currentDistrict, setCurrentDistrict] = useState<DistrictId>('campus');
  const [activeMission, setActiveMissionState] = useState<ActiveMission | null>(null);
  const [activeSideJob, setActiveSideJobState] = useState<ActiveSideJob | null>(null);
  const [nearbyPrompt, setNearbyPrompt] = useState<NearbyPrompt | null>(null);
  const [drivingLabel, setDrivingLabel] = useState<string | null>(null);
  const [drivingCategory, setDrivingCategory] = useState<'land' | 'boat' | null>(null);
  const [drivingFuel, setDrivingFuel] = useState<number | null>(null);
  const [drivingHp, setDrivingHp] = useState<number | null>(null);
  const [drivingCanSideJob, setDrivingCanSideJob] = useState(false);
  const [isPassengerUi, setIsPassengerUi] = useState(false);
  const [jailedRobbers, setJailedRobbers] = useState<JailedRobberStatus[]>([]);
  const [toastText, setToastText] = useState<string | null>(null);

  // ===== STAGE 3: PEERJS 2-PLAYER MULTIPLAYER STATE =====
  const initialInviteCode = useMemo(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      return params.get('room') || '';
    } catch {
      return '';
    }
  }, []);
  const initialEuropeInviteCode = useMemo(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      return params.get('eu_room') || '';
    } catch {
      return '';
    }
  }, []);
  const [europeModeActive, setEuropeModeActive] = useState<boolean>(() => Boolean(initialEuropeInviteCode));
  const [mpMode, setMpMode] = useState<MultiplayerMode>('solo');
  const [peerStatus, setPeerStatus] = useState<PeerConnStatus>('idle');
  const [peerDetail, setPeerDetail] = useState<string>('');
  const [roomCode, setRoomCode] = useState<string>('');
  const [partnerConnected, setPartnerConnected] = useState(false);

  const mpModeRef = useRef<MultiplayerMode>('solo');
  mpModeRef.current = mpMode;
  const remotePlayerRef = useRef<RemotePlayerState>(createInitialRemotePlayer());
  const peerClientRef = useRef<PeerMultiplayerClient | null>(null);
  const lastNetTickAtRef = useRef(0);

  const [streetRaceUi, setStreetRaceUi] = useState<StreetRaceState>({
    active: false,
    checkpointIdx: 0,
    timeLeftSec: 0,
    boostSec: 0,
    checkpoints: [],
  });
  const [lostItemUi, setLostItemUi] = useState<LostItemState>({
    active: false,
    pickedUp: false,
    itemName: '',
    x: 0,
    y: 0,
    returnBuildingId: 'post_office',
    timeLeftSec: 0,
  });
  const [autoRideUi, setAutoRideUi] = useState<AutoRideState>({
    active: false,
    mode: 'bus',
    destinationStopId: '',
    destinationName: '',
    waypoints: [],
    waypointIdx: 0,
    x: 0,
    y: 0,
    angle: 0,
    speed: 380,
  });

  const missionRef = useRef<ActiveMission | null>(null);
  const activeSideJobRef = useRef<ActiveSideJob | null>(null);
  const ringingPhoneRef = useRef<string | null>('phone_campus');
  const nearbyPromptRef = useRef<NearbyPrompt | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const miniMapCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const cameraPresetCycleRef = useRef<(() => void) | null>(null);
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('standard');
  const dpadRef = useRef<DpadState>({ up: false, down: false, left: false, right: false });
  const vehiclesRef = useRef<WorldVehicle[]>(
    buildInitialVehiclesWithHouseSaves(state.savedHouseVehicles)
  );
  const robbersRef = useRef<RobberEntity[]>(createRobbers());
  const inspectorRef = useRef<InspectorEntity>(createInspector());
  const specialNpcsRef = useRef<SpecialNpcEntity[]>(createSpecialNpcs());
  const worldEnvRef = useRef<WorldEnvState>({
    dayTime: 0.42,
    weather: 'clear',
    festival: state.festivalMode,
    rainCards: [],
    festivalItems: [],
  });
  const petPosRef = useRef({ x: 390, y: 440, angle: 0, sniffTimer: 4, barkTimer: 4 });
  const policeHintRef = useRef<{ x: number; y: number; untilMs: number } | null>(null);
  const rivalTreasureRef = useRef<RivalTreasureEvent>({
    active: false,
    x: 0,
    y: 0,
    rivalX: 0,
    rivalY: 0,
    label: '限時寶箱',
  });
  const parkingAlertRef = useRef<ParkingTicketAlert>({
    active: false,
    vehicleUid: '',
    wardenX: 0,
    wardenY: 0,
    timeLeftSec: 0,
    zoneName: '',
  });
  const sprintBoostRef = useRef(0);
  const envTickCountRef = useRef(0);

  const [skillCooldownSec, setSkillCooldownSec] = useState(0);
  const [dayTimeUi, setDayTimeUi] = useState(0.42);
  const [weatherUi, setWeatherUi] = useState<WeatherKind>('clear');
  const [sprintBoostUi, setSprintBoostUi] = useState(0);
  const [parkingAlertUi, setParkingAlertUi] = useState<ParkingTicketAlert | null>(null);

  const streetRaceRef = useRef<StreetRaceState>({ ...streetRaceUi });
  const lostItemRef = useRef<LostItemState>({ ...lostItemUi });
  const raceInvitePosRef = useRef<{ x: number; y: number } | null>({ x: 560, y: 500 });
  const flightAnimRef = useRef<FlightAnimState>({
    active: false,
    fromName: '',
    toName: '',
    destBuildingId: 'airport_island',
    startX: 0,
    startY: 0,
    endX: 0,
    endY: 0,
    progress: 0,
  });
  const autoRideRef = useRef<AutoRideState>({ ...autoRideUi });
  const playerRef = useRef<PlayerState>({
    x: 420,
    y: 440,
    facing: 1,
    angle: 0,
    walkPhase: 0,
    targetX: null,
    targetY: null,
    drivingVehicleUid: null,
    passengerVehicleUid: null,
    shieldActive: false,
    bubbleText: null,
    bubbleExpiresAt: 0,
    robberImmunitySec: 4,
    safetyTipCooldown: 0,
    recklessCount: 0,
  });

  // Activate Quiz Shield automatically whenever player is answering a Chinese/English/Math quiz or crisis modal!
  useEffect(() => {
    const isQuizShieldModal =
      modal.type === 'quiz' ||
      modal.type === 'arrest_quiz' ||
      modal.type === 'inspector_quiz' ||
      modal.type === 'typo_fix' ||
      modal.type === 'graffiti_clean' ||
      modal.type === 'radical_assemble' ||
      modal.type === 'special_npc' ||
      modal.type === 'sidejob_fire' ||
      modal.type === 'sidejob_ambulance' ||
      modal.type === 'sidejob_icecream' ||
      modal.type === 'dogman_quiz' ||
      modal.type === 'canada_match' ||
      modal.type === 'venetian_prime' ||
      modal.type === 'robber_defense' ||
      modal.type === 'bank_crisis';
    playerRef.current.shieldActive = isQuizShieldModal;
  }, [modal.type]);

  const setActiveMission = useCallback((m: ActiveMission | null) => {
    missionRef.current = m;
    setActiveMissionState(m ? { ...m } : null);
  }, []);

  const setActiveSideJob = useCallback((job: ActiveSideJob | null) => {
    activeSideJobRef.current = job;
    setActiveSideJobState(job ? { ...job } : null);
  }, []);

  const setRingingPhone = useCallback((id: string | null) => {
    ringingPhoneRef.current = id;
  }, []);

  const showToast = useCallback((msg: string) => {
    setToastText(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToastText(null), 3800);
  }, []);

  const applyLocalRobbery = useCallback(
    (robberName: string, whileDriving: boolean) => {
      if (playerRef.current.shieldActive) return;
      playerRef.current.robberImmunitySec = 6.0;
      if (stateRef.current.coins <= 0) {
        playSFX('bonk', stateRef.current.soundOn);
        showToast(`😄 小偷翻了翻口袋發現你身上沒有現金，只好空手溜走了！`);
        return;
      }
      playSFX('alarm', stateRef.current.soundOn);
      const question = buildArrestQuestion(stateRef.current.gradeLevel);
      setModal({
        type: 'robber_defense',
        robberName,
        whileDriving,
        question,
      });
    },
    [showToast, stateRef]
  );

  const wasDayRef = useRef<boolean>(true);
  const handleCheckNewDayDawn = useCallback(
    (nextDayTime: number) => {
      const isDayNow = nextDayTime >= 0.18 && nextDayTime < 0.62;
      const enteredDay = !wasDayRef.current && isDayNow;
      wasDayRef.current = isDayNow;
      if (!enteredDay) return;

      // Randomly relocate distant stray animals on a new morning!
      if (mpModeRef.current !== 'guest') {
        for (const n of specialNpcsRef.current) {
          if (
            n.kind === 'stray_pet' &&
            Math.hypot(n.x - playerRef.current.x, n.y - playerRef.current.y) > 420
          ) {
            relocateStrayPet(n, specialNpcsRef.current);
          }
        }
      }

      const evt = processNewDayDawn();
      if (evt.kind === 'collapse' || evt.kind === 'cyber_attack') {
        playSFX('alarm', stateRef.current.soundOn);
        const question = buildArrestQuestion(stateRef.current.gradeLevel);
        setModal({
          type: 'bank_crisis',
          crisisKind: evt.kind,
          pendingLost: evt.pendingLost,
          wipedAll: evt.kind === 'collapse' ? evt.wipedAll : false,
          bankBalance: evt.bankBalance,
          question,
        });
      } else if (evt.kind === 'interest') {
        if (evt.credited > 0) {
          playSFX('coin', stateRef.current.soundOn);
          showToast(
            `☀️ 天亮了！香港銀行派發每日利息（存款 × 7% ÷ 365）：+🪙 ${evt.credited}！（跳題卷限購已重置為 3 張）`
          );
        } else {
          showToast(
            `☀️ 天亮了！香港銀行累計今日利息 +${evt.exactDaily.toFixed(2)}（存款 × 7% ÷ 365，累計 ${evt.carriedFrac.toFixed(2)} 元，滿 1 元自動入帳）`
          );
        }
      } else {
        showToast('☀️ 天亮了！新的一天開始，文具店跳題卷每日限購（3 張）已重置！');
      }
    },
    [processNewDayDawn, showToast, stateRef]
  );

  const handleSetVoiceLang = useCallback(
    (lang: VoiceLang) => {
      setVoiceLang(lang);
      playSFX('coin', stateRef.current.soundOn);
      const label = lang === 'zh-TW' ? '台灣國語' : '香港廣東話';
      showToast(`🗣️ 已切換語音為「${label}」！`);
      speakCantonese(
        lang === 'zh-TW' ? '已切換為台灣國語配音，歡迎暢遊港澳大冒險！' : '已經切換為香港廣東話配音，一齊暢遊港澳大冒險！',
        stateRef.current.soundOn
      );
    },
    [setVoiceLang, showToast, stateRef]
  );

  const handleToggleVoiceLang = useCallback(() => {
    const next = toggleVoiceLang();
    playSFX('coin', stateRef.current.soundOn);
    const label = next === 'zh-TW' ? '台灣國語' : '香港廣東話';
    showToast(`🗣️ 已切換語音為「${label}」！`);
    speakCantonese(
      next === 'zh-TW' ? '已切換為台灣國語配音！' : '已經切換為香港廣東話配音！',
      stateRef.current.soundOn
    );
  }, [toggleVoiceLang, showToast, stateRef]);

  // ===== PEERJS DUAL-CHANNEL MESSAGE HANDLER (HOST-AUTHORITATIVE) =====
  const handleNetMessage = useCallback(
    (msg: NetMessage) => {
      const role: PlayerRole = mpModeRef.current === 'guest' ? 'guest' : 'host';
      const now = performance.now();

      // ===== FAST UNRELIABLE CHANNEL (30Hz compact positions & deltas) =====
      if ('t' in msg) {
        if (msg.t === 'p') {
          const rp = remotePlayerRef.current;
          rp.connected = true;
          rp.targetX = msg.x;
          rp.targetY = msg.y;
          rp.targetAngle = msg.a;
          if (Math.hypot(rp.x - msg.x, rp.y - msg.y) > 360) {
            rp.x = msg.x;
            rp.y = msg.y;
            rp.angle = msg.a;
          }
          rp.facing = msg.f;
          rp.walkPhase = msg.w;
          rp.shieldActive = Boolean(msg.s);
          rp.drivingVehicleUid = msg.d ?? null;
          rp.passengerVehicleUid = msg.p ?? null;

          // Host receives Guest's predicted driven vehicle and applies smoothly
          if (role === 'host' && msg.v) {
            const dv = vehiclesRef.current.find((v) => v.uid === msg.v!.i);
            if (dv && dv.driverId === 'guest') {
              if (Math.hypot(dv.x - msg.v.x, dv.y - msg.v.y) > 220) {
                dv.x = msg.v.x;
                dv.y = msg.v.y;
                dv.angle = msg.v.a;
              }
              dv.netTargetX = msg.v.x;
              dv.netTargetY = msg.v.y;
              dv.netTargetAngle = msg.v.a;
              dv.speed = msg.v.v;
              dv.fuel = msg.v.u;
              dv.hp = msg.v.h;
              dv.jumpZ = msg.v.z ?? 0;
              dv.dirtyUntil = now + 500;
            }
          }
          return;
        }

        if (msg.t === 'w' && role === 'guest') {
          // Guest updates 2 Robbers targets (snaps immediately on >240px prison teleport!)
          for (const sr of msg.r) {
            const localR = robbersRef.current.find((r) => r.id === sr.i);
            if (localR) {
              if (Math.hypot(sr.x - localR.x, sr.y - localR.y) > 240) {
                localR.x = sr.x;
                localR.y = sr.y;
              }
              localR.netTargetX = sr.x;
              localR.netTargetY = sr.y;
              localR.walkPhase = sr.w;
              localR.jailedSec = sr.j;
              localR.taunt = sr.m ?? null;
              localR.tauntTimer = sr.k ?? 0;
            }
          }

          // Guest updates ONLY moving/dirty vehicles from compact delta
          if (msg.v) {
            for (const sv of msg.v) {
              const lv = vehiclesRef.current.find((v) => v.uid === sv.i);
              if (!lv) continue;
              const driverId: PlayerRole | null =
                sv.d === 'h' ? 'host' : sv.d === 'g' ? 'guest' : null;
              const passengerId: PlayerRole | null =
                sv.p === 'h' ? 'host' : sv.p === 'g' ? 'guest' : null;
              lv.driverId = driverId;
              lv.passengerId = passengerId;

              const iAmDrivingThis =
                playerRef.current.drivingVehicleUid === lv.uid && driverId === 'guest';
              if (!iAmDrivingThis) {
                if (Math.hypot(sv.x - lv.x, sv.y - lv.y) > 240) {
                  lv.x = sv.x;
                  lv.y = sv.y;
                  lv.angle = sv.a;
                }
                lv.netTargetX = sv.x;
                lv.netTargetY = sv.y;
                lv.netTargetAngle = sv.a;
                lv.speed = sv.v;
                lv.fuel = sv.u;
                lv.hp = sv.h;
                lv.jumpZ = sv.z ?? 0;
              } else {
                // Client-Side Prediction: never rubber-band unless Host resolved major collision (>40px drift!)
                const drift = Math.hypot(sv.x - lv.x, sv.y - lv.y);
                if (drift > 220) {
                  lv.x = sv.x;
                  lv.y = sv.y;
                } else if (drift > 40) {
                  lv.x += (sv.x - lv.x) * 0.35;
                  lv.y += (sv.y - lv.y) * 0.35;
                }
              }
            }
          }

          // Clear local passenger state if Host released passenger seat
          if (playerRef.current.passengerVehicleUid) {
            const pv = vehiclesRef.current.find((v) => v.uid === playerRef.current.passengerVehicleUid);
            if (!pv || pv.passengerId !== 'guest') {
              playerRef.current.passengerVehicleUid = null;
              setIsPassengerUi(false);
            }
          }
          return;
        }
        return;
      }

      // ===== RELIABLE EVENT CHANNEL (critical discrete state & events) =====
      if (msg.type === 'profile_sync') {
        const rp = remotePlayerRef.current;
        rp.connected = true;
        rp.role = msg.role;
        rp.name = msg.name;
        rp.career = msg.career;
        rp.equipped = msg.equipped;
        rp.ownedHouses = msg.ownedHouses;
        rp.savedHouseVehicles = msg.savedHouseVehicles;
        rp.activePetId = msg.activePetId ?? null;
        rp.activeTrail = msg.activeTrail ?? 'none';
        return;
      }

      if (msg.type === 'world_full' && role === 'guest') {
        for (const sr of msg.robbers) {
          const localR = robbersRef.current.find((r) => r.id === sr.i);
          if (localR) {
            localR.x = sr.x;
            localR.y = sr.y;
            localR.netTargetX = sr.x;
            localR.netTargetY = sr.y;
            localR.walkPhase = sr.w;
            localR.jailedSec = sr.j;
            localR.taunt = sr.m ?? null;
            localR.tauntTimer = sr.k ?? 0;
          }
        }
        for (const sv of msg.vehicles) {
          let lv = vehiclesRef.current.find((v) => v.uid === sv.uid);
          if (!lv) {
            lv = {
              uid: sv.uid,
              typeId: sv.typeId,
              category: sv.category,
              x: sv.x,
              y: sv.y,
              angle: sv.angle,
              speed: sv.speed,
              fuel: sv.fuel,
              hp: sv.hp,
              jumpZ: sv.jumpZ,
              jumpVelZ: 0,
              district: 'campus',
              spawnX: sv.x,
              spawnY: sv.y,
              savedHouseId: sv.savedHouseId,
              custom: sv.custom,
              driverId: sv.driverId,
              passengerId: sv.passengerId,
            };
            vehiclesRef.current.push(lv);
          } else {
            lv.driverId = sv.driverId;
            lv.passengerId = sv.passengerId;
            lv.custom = sv.custom;
            lv.savedHouseId = sv.savedHouseId;
            const iAmDrivingThis =
              playerRef.current.drivingVehicleUid === lv.uid && sv.driverId === 'guest';
            if (!iAmDrivingThis) {
              lv.netTargetX = sv.x;
              lv.netTargetY = sv.y;
              lv.netTargetAngle = sv.angle;
              if (Math.hypot(sv.x - lv.x, sv.y - lv.y) > 240) {
                lv.x = sv.x;
                lv.y = sv.y;
                lv.angle = sv.angle;
              }
              lv.speed = sv.speed;
              lv.fuel = sv.fuel;
              lv.hp = sv.hp;
              lv.jumpZ = sv.jumpZ;
            }
          }
        }
        return;
      }

      if (msg.type === 'vehicle_req' && role === 'host') {
        const v = vehiclesRef.current.find((x) => x.uid === msg.uid);
        if (msg.action === 'board') {
          if (!v) {
            peerClientRef.current?.send({
              type: 'vehicle_res',
              ok: false,
              uid: msg.uid,
              reason: '找不到該載具！',
            });
            return;
          }
          if (!v.driverId) {
            v.driverId = 'guest';
            v.dirtyUntil = now + 1500;
            peerClientRef.current?.send({
              type: 'vehicle_res',
              ok: true,
              uid: v.uid,
              seat: 'driver',
            });
          } else if (v.driverId === 'host' && !v.passengerId && v.typeId !== 'bike') {
            v.passengerId = 'guest';
            v.dirtyUntil = now + 1500;
            peerClientRef.current?.send({
              type: 'vehicle_res',
              ok: true,
              uid: v.uid,
              seat: 'passenger',
            });
            showToast('🤝 夥伴已坐上你的載具，一起出發吧！');
          } else {
            peerClientRef.current?.send({
              type: 'vehicle_res',
              ok: false,
              uid: v.uid,
              reason: v.typeId === 'bike' ? '🚲 單人單車已被佔用！' : '🚗 該載具座位已滿！',
            });
          }
        } else if (msg.action === 'exit' || msg.action === 'dock') {
          if (v) {
            if (v.driverId === 'guest') {
              v.driverId = null;
              v.speed = 0;
              if (msg.x !== undefined) v.x = msg.x;
              if (msg.y !== undefined) v.y = msg.y;
              if (msg.angle !== undefined) v.angle = msg.angle;
              // If Host was riding as passenger when Guest exited, keep vehicle in place
              if (v.passengerId === 'host') {
                v.passengerId = null;
                playerRef.current.passengerVehicleUid = null;
                setIsPassengerUi(false);
                showToast('🚶 夥伴已停車下車，你也跟著下車囉！');
              }
            } else if (v.passengerId === 'guest') {
              v.passengerId = null;
              showToast('🚶 夥伴已下車步行！');
            }
            v.dirtyUntil = now + 1500;
          }
        } else if (msg.action === 'customize' && msg.custom) {
          for (const veh of vehiclesRef.current) {
            if (veh.typeId === msg.typeId) {
              veh.custom = msg.custom;
              veh.dirtyUntil = now + 1500;
            }
          }
          peerClientRef.current?.sendReliable({
            type: 'world_full',
            robbers: serializeRobbersCompact(robbersRef.current),
            vehicles: serializeAllVehiclesFull(vehiclesRef.current),
          });
        } else if (msg.action === 'summon' && msg.typeId && msg.x !== undefined && msg.y !== undefined) {
          const idx = vehiclesRef.current.findIndex((x) => x.uid === msg.uid);
          const spawned: WorldVehicle = {
            uid: msg.uid,
            typeId: msg.typeId,
            category: 'land',
            x: msg.x,
            y: msg.y,
            angle: 0,
            speed: 0,
            fuel: 100,
            hp: 100,
            jumpZ: 0,
            jumpVelZ: 0,
            district: 'campus',
            spawnX: msg.x,
            spawnY: msg.y,
            custom: msg.custom,
            driverId: null,
            passengerId: null,
            dirtyUntil: now + 1500,
          };
          if (idx >= 0) vehiclesRef.current[idx] = spawned;
          else vehiclesRef.current.push(spawned);
          peerClientRef.current?.sendReliable({
            type: 'world_full',
            robbers: serializeRobbersCompact(robbersRef.current),
            vehicles: serializeAllVehiclesFull(vehiclesRef.current),
          });
        }
        return;
      }

      if (msg.type === 'vehicle_res' && role === 'guest') {
        if (!msg.ok) {
          playSFX('bonk', stateRef.current.soundOn);
          showToast(msg.reason || '🚗 該載具目前無法上車！');
          return;
        }
        const veh = vehiclesRef.current.find((v) => v.uid === msg.uid);
        if (!veh) return;
        const spec = getVehicleSpec(veh.typeId);
        if (msg.seat === 'driver') {
          veh.driverId = 'guest';
          playerRef.current.drivingVehicleUid = veh.uid;
          playerRef.current.passengerVehicleUid = null;
          setIsPassengerUi(false);
          setDrivingLabel(spec.name);
          setDrivingCategory(veh.category);
          setDrivingFuel(veh.fuel);
          setDrivingHp(veh.hp);
          setDrivingCanSideJob(Boolean(spec.sideJobKind));
          playSFX('magic', stateRef.current.soundOn);
          showToast(`🚗 已上車駕駛「${spec.name}」！`);
        } else if (msg.seat === 'passenger') {
          veh.passengerId = 'guest';
          playerRef.current.passengerVehicleUid = veh.uid;
          playerRef.current.drivingVehicleUid = null;
          setIsPassengerUi(true);
          playSFX('magic', stateRef.current.soundOn);
          showToast(`🤝 已坐上夥伴的「${spec.name}」一起出發！按空白鍵可隨時下車`);
        }
        return;
      }

      if (msg.type === 'robber_event') {
        if (msg.event === 'robbed_you') {
          applyLocalRobbery(msg.robberName || '條紋衣神秘人', Boolean(msg.whileDriving));
        } else if (msg.event === 'trigger_arrest_quiz' && msg.robberId) {
          const question = buildArrestQuestion(stateRef.current.gradeLevel);
          playSFX('magic', stateRef.current.soundOn);
          setModal({
            type: 'arrest_quiz',
            robberId: msg.robberId,
            robberName: msg.robberName || '條紋衣神秘人',
            question,
          });
        } else if (msg.event === 'arrest_result' && role === 'host' && msg.robberId) {
          const robber = robbersRef.current.find((r) => r.id === msg.robberId);
          if (msg.success && robber) {
            robber.jailedSec = 120;
            const slot = PRISON_CELL.slots[robber.cellSlot] ?? PRISON_CELL.slots[0];
            robber.x = slot.x;
            robber.y = slot.y;
            robber.taunt = null;
            setJailedRobbers(
              robbersRef.current
                .filter((r) => r.jailedSec > 0)
                .map((r) => ({ id: r.id, name: r.name, jailedSec: r.jailedSec }))
            );
            // Shared Co-op Arrest Bonus for Host too!
            addCoins(30);
            playSFX('win', stateRef.current.soundOn);
            showToast(`🚔 夥伴成功逮捕「${robber.name}」送進監獄 2 分鐘！你獲得雙人合作獎金 +30 🪙！`);
          } else if (robber) {
            robber.cooldown = 4.5;
            robber.patrolIdx = (robber.patrolIdx + 2) % robber.patrol.length;
          }
        } else if (msg.event === 'coop_arrest_bonus') {
          const bonus = msg.coins ?? 30;
          addCoins(bonus);
          playSFX('win', stateRef.current.soundOn);
          showToast(`🤝 夥伴成功將「${msg.robberName ?? '小偷'}」關進監獄 2 分鐘！共享破案合作獎金 +${bonus} 🪙！`);
        }
        return;
      }

      if (msg.type === 'chat_bubble') {
        remotePlayerRef.current.bubbleText = msg.text;
        remotePlayerRef.current.bubbleExpiresAt = performance.now() + 5500;
        playSFX('coin', stateRef.current.soundOn);
        showToast(`💬 夥伴說：「${msg.text}」`);
        return;
      }

      if (msg.type === 'bank_transfer' && msg.amount > 0) {
        addCoins(msg.amount);
        playSFX('win', stateRef.current.soundOn);
        showToast(`💸 收到來自夥伴「${msg.fromName}」的銀行轉帳 +🪙 ${msg.amount}！`);
        speakCantonese(`收到夥伴轉帳${msg.amount}個金幣！`, stateRef.current.soundOn);
        return;
      }

      if (msg.type === 'civic_sync') {
        mergeCivicProjects(msg.projects);
        if (typeof msg.schoolStage === 'number') {
          syncSchoolStage(msg.schoolStage);
        }
        return;
      }

      if (msg.type === 'env_sync' && role === 'guest') {
        worldEnvRef.current.dayTime = msg.dayTime;
        worldEnvRef.current.weather = msg.weather;
        worldEnvRef.current.festival = msg.festival;
        setDayTimeUi(msg.dayTime);
        setWeatherUi(msg.weather);
        handleCheckNewDayDawn(msg.dayTime);
        if (msg.riddleBestStreak !== undefined) updateRiddleBestStreak(msg.riddleBestStreak);
        return;
      }

      if (msg.type === 'skill_fx') {
        if (msg.skill === 'doctor_heal') {
          setStamina(Math.min(100, stateRef.current.stamina + (msg.value ?? 35)));
          showToast(`💊 夥伴「${msg.fromName}」施放愛心急救，幫你回復 +${msg.value ?? 35}% 體力！`);
          playSFX('magic', stateRef.current.soundOn);
        } else if (msg.skill === 'chef_boost') {
          sprintBoostRef.current = 10;
          setSprintBoostUi(10);
          showToast(`🥧 夥伴「${msg.fromName}」分享港式能量餐，獲得 10 秒衝刺加速！`);
          playSFX('win', stateRef.current.soundOn);
        } else if (msg.skill === 'detective_ping') {
          showToast(`🔍 夥伴偵探「${msg.fromName}」傳來可疑腳印情報！`);
          playSFX('coin', stateRef.current.soundOn);
        }
        return;
      }

      if (msg.type === 'special_npc_sync' && role === 'guest') {
        for (const sn of msg.npcs) {
          const target = specialNpcsRef.current.find((x) => x.id === sn.id);
          if (target) {
            target.x = sn.x;
            target.y = sn.y;
            target.active = sn.active;
          }
        }
      }
    },
    [addCoins, applyLocalRobbery, mergeCivicProjects, setStamina, showToast, stateRef, syncSchoolStage, updateRiddleBestStreak]
  );

  const handleNetMessageRef = useRef(handleNetMessage);
  handleNetMessageRef.current = handleNetMessage;

  const sendProfileSync = useCallback(() => {
    const client = peerClientRef.current;
    if (!client || !client.isConnected()) return;
    const role: PlayerRole = mpModeRef.current === 'guest' ? 'guest' : 'host';
    const st = stateRef.current;
    client.sendReliable({
      type: 'profile_sync',
      role,
      name: role === 'host' ? '房主夥伴' : '來訪夥伴',
      career: st.career,
      equipped: st.equipped,
      ownedHouses: st.ownedHouses,
      savedHouseVehicles: st.savedHouseVehicles,
      activePetId: st.activePetId,
      activeTrail: st.activeTrail,
    });
  }, [stateRef]);

  const sendProfileSyncRef = useRef(sendProfileSync);
  sendProfileSyncRef.current = sendProfileSync;

  const ensurePeerClient = useCallback(() => {
    if (!peerClientRef.current) {
      peerClientRef.current = new PeerMultiplayerClient({
        onStatusChange: (status, code, detail) => {
          setPeerStatus(status);
          setRoomCode(code);
          if (detail) setPeerDetail(detail);
        },
        onMessage: (msg) => handleNetMessageRef.current(msg),
        onPeerConnected: () => {
          remotePlayerRef.current.connected = true;
          setPartnerConnected(true);
          showToast('🤝 雙人連線成功！現在兩人在同一個港澳大灣區世界一起冒險囉！');
          // Exchange static profile data (career, outfit, owned houses) over reliable channel
          sendProfileSyncRef.current();
          // Host immediately sends initial full vehicle & robber snapshot over reliable channel
          if (mpModeRef.current === 'host') {
            peerClientRef.current?.sendReliable({
              type: 'world_full',
              robbers: serializeRobbersCompact(robbersRef.current),
              vehicles: serializeAllVehiclesFull(vehiclesRef.current),
            });
            peerClientRef.current?.sendReliable({
              type: 'civic_sync',
              projects: stateRef.current.civicProjects,
              schoolStage: stateRef.current.schoolStage,
            });
          }
        },
        onPeerDisconnected: () => {
          remotePlayerRef.current.connected = false;
          setPartnerConnected(false);
          // Release any vehicles held by disconnected partner
          for (const v of vehiclesRef.current) {
            if (mpModeRef.current === 'host') {
              if (v.driverId === 'guest') v.driverId = null;
              if (v.passengerId === 'guest') v.passengerId = null;
            }
          }
          showToast('⚠️ 夥伴已離線，仍可繼續在城市自由冒險！');
        },
      });
    }
    return peerClientRef.current;
  }, [showToast]);

  useEffect(() => {
    return () => {
      peerClientRef.current?.destroy();
    };
  }, []);

  // Re-sync profile over reliable channel ONLY when career, outfit, or owned houses change
  useEffect(() => {
    if (partnerConnected) {
      sendProfileSync();
    }
  }, [
    partnerConnected,
    state.career,
    state.equipped,
    state.ownedHouses,
    state.savedHouseVehicles,
    sendProfileSync,
  ]);

  // Fixed 30Hz (33.33ms) ultra-compact delta sender driven by GameCanvas rAF accumulator!
  const handleFastNetSyncTick = useCallback(() => {
    const client = peerClientRef.current;
    if (!client || !client.isConnected()) return;
    const now = performance.now();
    lastNetTickAtRef.current = now;

    const role: PlayerRole = mpModeRef.current === 'guest' ? 'guest' : 'host';
    const p = playerRef.current;
    const driven = p.drivingVehicleUid
      ? vehiclesRef.current.find((v) => v.uid === p.drivingVehicleUid)
      : undefined;

    const posPkt: CompactPosPacket = {
      t: 'p',
      x: Math.round(p.x),
      y: Math.round(p.y),
      a: round1(p.angle),
      f: p.facing,
      w: round1(p.walkPhase),
    };
    if (p.shieldActive) posPkt.s = 1;
    if (p.drivingVehicleUid) posPkt.d = p.drivingVehicleUid;
    if (p.passengerVehicleUid) posPkt.p = p.passengerVehicleUid;
    if (driven) {
      posPkt.v = {
        i: driven.uid,
        x: Math.round(driven.x),
        y: Math.round(driven.y),
        a: round1(driven.angle),
        v: Math.round(driven.speed),
        u: Math.round(driven.fuel),
        h: Math.round(driven.hp),
        ...(driven.jumpZ > 0.2 ? { z: round1(driven.jumpZ) } : {}),
      };
    }
    client.sendFast(posPkt);

    if (role === 'host') {
      const movingVehicles = serializeMovingVehiclesCompact(vehiclesRef.current, now);
      client.sendFast({
        t: 'w',
        r: serializeRobbersCompact(robbersRef.current),
        ...(movingVehicles.length > 0 ? { v: movingVehicles } : {}),
      });
    }
  }, []);

  // Anti-background-throttling fallback: keeps 30Hz sync alive even if a side-by-side browser tab is unfocused
  useEffect(() => {
    if (!partnerConnected) return;
    const watchdog = window.setInterval(() => {
      if (performance.now() - lastNetTickAtRef.current >= 48) {
        handleFastNetSyncTick();
      }
    }, 34);
    return () => {
      window.clearInterval(watchdog);
    };
  }, [partnerConnected, handleFastNetSyncTick]);

  const handleSelectSolo = useCallback(() => {
    peerClientRef.current?.destroy();
    remotePlayerRef.current.connected = false;
    setPartnerConnected(false);
    setMpMode('solo');
    setPeerStatus('idle');
    setPeerDetail('');
    setRoomCode('');
  }, []);

  const handleCreateHostRoom = useCallback(() => {
    setMpMode('host');
    const client = ensurePeerClient();
    client.createHostRoom();
  }, [ensurePeerClient]);

  const handleJoinRoom = useCallback(
    (code: string, preferRelay = false) => {
      setMpMode('guest');
      const client = ensurePeerClient();
      client.joinRoom(code, { preferRelay });
    },
    [ensurePeerClient]
  );

  const handleSendQuickChat = useCallback(
    (text: string) => {
      playerRef.current.bubbleText = text;
      playerRef.current.bubbleExpiresAt = performance.now() + 5500;
      peerClientRef.current?.send({ type: 'chat_bubble', text });
      playSFX('coin', stateRef.current.soundOn);
      speakCantonese(text, stateRef.current.soundOn);
    },
    [stateRef]
  );

  const handleTransferToPartner = useCallback(
    (amount: number, fromBank: boolean): boolean => {
      if (!partnerConnected || amount <= 0) return false;
      const ok = fromBank ? withdrawBank(amount) && spendCoins(amount) : spendCoins(amount);
      if (!ok) return false;
      peerClientRef.current?.send({
        type: 'bank_transfer',
        amount,
        fromName: mpModeRef.current === 'host' ? '房主夥伴' : '來訪夥伴',
      });
      return true;
    },
    [partnerConnected, withdrawBank, spendCoins]
  );

  useEffect(() => {
    const unlock = () => unlockAudioForMobile();
    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, []);

  useEffect(() => {
    const phoneIv = setInterval(() => {
      if (showWelcome || missionRef.current || ringingPhoneRef.current) return;
      const picked = PHONE_BOOTHS[Math.floor(Math.random() * PHONE_BOOTHS.length)];
      setRingingPhone(picked.id);
      playSFX('coin', stateRef.current.soundOn);
      showToast(`☎️ ${picked.label}響起來了！快去接聽突發緊急任務！`);
    }, 28000);

    const rentIv = setInterval(() => {
      if (showWelcome) return;
      tickShopDividends();
    }, 40000);

    const saleIv = setInterval(() => {
      if (showWelcome) return;
      rotateFlashSale();
    }, 75000);

    const encounterIv = setInterval(() => {
      if (showWelcome || streetRaceRef.current.active || lostItemRef.current.active) return;
      if (Math.random() < 0.55) {
        const spots = [
          { x: 960, y: 460, itemName: '遺失的精裝字典袋', ret: 'post_office' as const },
          { x: 1860, y: 460, itemName: '市民遺失的文具包', ret: 'police_station' as const },
          { x: 640, y: 1360, itemName: '裝滿零錢的失物袋', ret: 'police_station' as const },
        ];
        const s = spots[Math.floor(Math.random() * spots.length)];
        const nextLost: LostItemState = {
          active: true,
          pickedUp: false,
          itemName: s.itemName,
          x: s.x,
          y: s.y,
          returnBuildingId: s.ret,
          timeLeftSec: 80,
        };
        lostItemRef.current = nextLost;
        setLostItemUi({ ...nextLost });
        showToast(`🎒 街頭偶遇！路邊出現「${s.itemName}」，撿起並護送歸還可領高額獎金！`);
      } else {
        const course = STREET_RACE_COURSES[Math.floor(Math.random() * STREET_RACE_COURSES.length)];
        raceInvitePosRef.current = { x: course.startX + 40, y: course.startY - 48 };
        showToast(`🏁 街頭賽車手正在路口發出「${course.title}」邀請！`);
      }
    }, 44000);

    return () => {
      clearInterval(phoneIv);
      clearInterval(rentIv);
      clearInterval(saleIv);
      clearInterval(encounterIv);
    };
  }, [showWelcome, setRingingPhone, stateRef, showToast, tickShopDividends, rotateFlashSale]);

  // Sync Festival mode changes to worldEnvRef and spawn themed collectibles
  useEffect(() => {
    const mode = state.festivalMode;
    worldEnvRef.current.festival = mode;
    if (mode === 'cny') {
      worldEnvRef.current.festivalItems = [
        { id: 'cny_1', label: '新春利是燈謎', icon: '🧧', x: 640, y: 480, collected: false },
        { id: 'cny_2', label: '旺角利是燈謎', icon: '🧧', x: 1680, y: 920, collected: false },
        { id: 'cny_3', label: '青衣利是燈謎', icon: '🧧', x: 4320, y: 920, collected: false },
      ];
    } else if (mode === 'midautumn') {
      worldEnvRef.current.festivalItems = [
        { id: 'ma_1', label: '海濱拼字燈籠', icon: '🏮', x: 2560, y: 980, collected: false },
        { id: 'ma_2', label: '公園賞月燈籠', icon: '🏮', x: 780, y: 1320, collected: false },
        { id: 'ma_3', label: '青衣中秋燈籠', icon: '🏮', x: 4460, y: 1200, collected: false },
      ];
    } else if (mode === 'dragonboat') {
      worldEnvRef.current.festivalItems = [
        { id: 'db_1', label: '龍舟起點浮標', icon: '🐉', x: 3080, y: 1260, collected: false },
        { id: 'db_2', label: '龍舟中段浮標', icon: '🐉', x: 3320, y: 1260, collected: false },
        { id: 'db_3', label: '龍舟終點浮標', icon: '🏆', x: 3560, y: 1260, collected: false },
      ];
    } else {
      worldEnvRef.current.festivalItems = [];
    }
  }, [state.festivalMode]);

  // Stage B lightweight 1Hz tick: Day/Night cycle, T3 rain, cooldowns, fog unlock, parking fine, rival chest & 2P reliable sync
  useEffect(() => {
    const sbIv = window.setInterval(() => {
      if (showWelcome) return;
      envTickCountRef.current += 1;
      const tick = envTickCountRef.current;

      setSkillCooldownSec((c) => (c > 0 ? Math.max(0, c - 1) : 0));
      if (sprintBoostRef.current > 0) {
        sprintBoostRef.current = Math.max(0, sprintBoostRef.current - 1);
        setSprintBoostUi(sprintBoostRef.current);
      }

      // Advance Day/Night smoothly (Host authoritative in 2P)
      if (mpModeRef.current !== 'guest') {
        const env = worldEnvRef.current;
        env.dayTime = (env.dayTime + 1 / 240) % 1;
        setDayTimeUi(env.dayTime);
        handleCheckNewDayDawn(env.dayTime);

        // Periodic T3 Rain toggle every ~90s
        if (tick % 90 === 0) {
          const nextW: WeatherKind = env.weather === 'clear' && Math.random() < 0.45 ? 't3_rain' : 'clear';
          env.weather = nextW;
          setWeatherUi(nextW);
          if (nextW === 't3_rain') {
            env.rainCards = RAIN_WORD_POOL.slice(0, 4).map((rw, idx) => ({
              id: `rain_${tick}_${idx}`,
              label: `${rw.char}・${rw.word}`,
              icon: '🌈',
              char: rw.char,
              word: rw.word,
              x: 520 + idx * 540,
              y: 520 + (idx % 2) * 520,
              collected: false,
            }));
            showToast('🌧️ 三號風球／驟雨！海面起浪、路面微滑，街頭出現彩虹雨傘字卡且快遞 2×小費！');
          } else {
            env.rainCards = [];
          }
        }

        // Rival Detective street treasure chest every ~75s
        if (tick % 75 === 0 && !rivalTreasureRef.current.active) {
          const spots = [
            { x: 960, y: 780, label: '旺角街頭寶箱' },
            { x: 1840, y: 1220, label: '市政廣場寶箱' },
            { x: 4320, y: 1120, label: '青衣海濱寶箱' },
          ];
          const sp = spots[Math.floor(Math.random() * spots.length)];
          rivalTreasureRef.current = {
            active: true,
            x: sp.x,
            y: sp.y,
            rivalX: sp.x + 260,
            rivalY: sp.y + 80,
            label: sp.label,
          };
          const rival = specialNpcsRef.current.find((n) => n.kind === 'rival_detective');
          if (rival) {
            rival.x = sp.x + 260;
            rival.y = sp.y + 80;
          }
          showToast(`💎 限時懸賞！「${sp.label}」出現，小偵探對手阿朗正衝過去搶奪！`);
        }

        // Low-frequency reliable sync for 2P (NEVER touches 30Hz fast channel!)
        if (partnerConnected && mpModeRef.current === 'host') {
          if (tick % 4 === 0) {
            peerClientRef.current?.sendReliable({
              type: 'env_sync',
              dayTime: env.dayTime,
              weather: env.weather,
              festival: env.festival,
              riddleBestStreak: stateRef.current.riddleBestStreak,
            });
          }
          if (tick % 2 === 0) {
            peerClientRef.current?.sendReliable({
              type: 'special_npc_sync',
              npcs: specialNpcsRef.current.map((n) => ({
                id: n.id,
                x: Math.round(n.x),
                y: Math.round(n.y),
                active: n.active,
              })),
            });
          }
        }
      }

      // Check parking ticket timeout ("牛肉乾" fine — DOUBLE fine for Police uniform!)
      if (parkingAlertRef.current.active && parkingAlertRef.current.timeLeftSec <= 0) {
        const isPolice = stateRef.current.career === 'police';
        const baseFine = isPolice ? 50 : 25;
        const fine = Math.min(stateRef.current.coins, baseFine);
        if (fine > 0) spendCoins(fine);
        parkingAlertRef.current.active = false;
        setParkingAlertUi({ ...parkingAlertRef.current });
        playSFX('bonk', stateRef.current.soundOn);
        showToast(
          isPolice
            ? `🚔 警察知法犯法加倍處分！違例泊車「牛肉乾」罰單 -🪙 ${fine}！`
            : `📝 違例泊車逾時！收到交通督導員「牛肉乾」罰單 -🪙 ${fine}！`
        );
      }

      // Auto-discover fogged remote zones when player walks/drives/flies/sails in
      const px = playerRef.current.x;
      const py = playerRef.current.y;
      for (const z of DISCOVERY_ZONES) {
        if (
          !stateRef.current.discoveredZones.includes(z.id) &&
          px >= z.bounds.x &&
          px <= z.bounds.x + z.bounds.w &&
          py >= z.bounds.y &&
          py <= z.bounds.y + z.bounds.h
        ) {
          if (discoverZone(z.id)) {
            playSFX('win', stateRef.current.soundOn);
            showToast(`☁️ 雲層迷霧散開！已探索解鎖新區域「${z.icon} ${z.name}」！`);
          }
        }
      }
    }, 1000);
    return () => window.clearInterval(sbIv);
  }, [showWelcome, partnerConnected, discoverZone, spendCoins, showToast, stateRef]);

  const closeModal = useCallback(() => {
    if (isAnyWrongAnswerLockActive()) return;
    stopSpeech();
    setModal({ type: 'none' });
  }, []);

  useEffect(() => {
    if (modal.type === 'none') return;
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (
          modal.type === 'arrest_quiz' ||
          modal.type === 'inspector_quiz' ||
          modal.type === 'bank_crisis' ||
          modal.type === 'robber_defense'
        )
          return;
        if (isAnyWrongAnswerLockActive()) return;
        closeModal();
      }
    };
    window.addEventListener('keydown', onEsc);
    return () => window.removeEventListener('keydown', onEsc);
  }, [modal.type, closeModal]);

  const reviewChars = useMemo(
    () =>
      Object.entries(state.mastery)
        .filter(([, m]) => m.wrong > 0)
        .map(([char]) => char),
    [state.mastery]
  );

  const handleStartGame = useCallback(
    (grade: GradeLevel) => {
      unlockAudioForMobile();
      setGradeLevel(grade);
      setShowWelcome(false);
      playSFX('magic', stateRef.current.soundOn);
      showToast(
        grade === 'high'
          ? '🎓 高年級挑戰模式！暢遊港九新界、青衣島、大嶼山與澳門大三巴展開冒險吧！'
          : '🏙️ 歡迎來到《中文小偵探：港澳大冒險》！開車過港珠澳大橋或搭客輪直達澳門吧！'
      );
      speakCantonese('歡迎嚟到中文小偵探港澳大冒險！港九新界、青衣島同澳門任你自由探索！', stateRef.current.soundOn);
    },
    [setGradeLevel, stateRef, showToast]
  );

  const assignMission = useCallback(
    (
      type: MissionType,
      giverName: string,
      giverIcon: string,
      isEmergencyPhone = false,
      preferSeaDelivery = false
    ) => {
      const m = createSpatialMission(
        type,
        stateRef.current.gradeLevel,
        giverName,
        giverIcon,
        isEmergencyPhone,
        preferSeaDelivery
      );
      setActiveMission(m);
      setRingingPhone(null);
      playSFX('magic', stateRef.current.soundOn);
      showToast(`${giverIcon} 新任務：${m.title}`);
      speakCantonese(m.speakBrief, stateRef.current.soundOn);

      if (type === 'taxi_clue' && !playerRef.current.drivingVehicleUid) {
        const nearbyCar = vehiclesRef.current.find(
          (v) =>
            v.category === 'land' &&
            Math.hypot(v.x - playerRef.current.x, v.y - playerRef.current.y) < 160
        );
        if (!nearbyCar) {
          vehiclesRef.current.push({
            uid: `v_mission_taxi_${Date.now()}`,
            typeId: 'taxi_cab',
            category: 'land',
            x: playerRef.current.x + 56,
            y: playerRef.current.y,
            angle: 0,
            speed: 0,
            fuel: 100,
            hp: 100,
            jumpZ: 0,
            jumpVelZ: 0,
            district: currentDistrict,
            spawnX: playerRef.current.x + 56,
            spawnY: playerRef.current.y,
            driverId: null,
            passengerId: null,
            dirtyUntil: performance.now() + 1200,
          });
        }
      }
    },
    [stateRef, setActiveMission, setRingingPhone, showToast, currentDistrict]
  );

  const finishActiveMission = useCallback(
    (bonusNote?: string) => {
      const m = missionRef.current;
      if (!m) return;
      const wMult = m.type === 'delivery' && worldEnvRef.current.weather === 't3_rain' ? 2 : 1;
      const summary = completeReward(
        m.title,
        m.type,
        m.rewardCoins,
        m.rewardStars,
        m.id,
        bonusNote,
        wMult
      );
      setActiveMission(null);
      playSFX('win', stateRef.current.soundOn);
      speakCantonese(
        `任務完成！獲得${summary.coinsEarned}個城市金幣同${summary.starsEarned}粒榮譽星！`,
        stateRef.current.soundOn
      );
      setModal({ type: 'mission_complete', summary });
    },
    [completeReward, setActiveMission, stateRef]
  );

  const handleUseJobSkill = useCallback(() => {
    if (skillCooldownSec > 0) return;
    const career = getCareerById(stateRef.current.career);
    const cd = career.skillCooldownSec ?? 18;
    const p = playerRef.current;
    const id = stateRef.current.career;

    if (id === 'police') {
      const target = robbersRef.current.find((r) => r.jailedSec <= 0);
      if (!target) {
        showToast('🚔 2 名條紋衣小偷目前都在監獄裡關押中，市區超安全！');
        return;
      }
      const dir = getDirectionHint(p.x, p.y, target.x, target.y);
      policeHintRef.current = {
        x: p.x + (target.x - p.x) * 0.35,
        y: p.y + (target.y - p.y) * 0.35,
        untilMs: performance.now() + 6500,
      };
      showToast(`👣 巡邏提示：感覺「${dir}方」地面有剛留下的可疑腳印！（小地圖保持隱藏）`);
      playSFX('magic', stateRef.current.soundOn);
      setSkillCooldownSec(cd);
    } else if (id === 'detective') {
      const nearRad = GOLDEN_RADICALS.find((g) => !stateRef.current.collectedRadicalIds.includes(g.id));
      const freeRobber = robbersRef.current.find((r) => r.jailedSec <= 0);
      const tgt = nearRad ?? freeRobber;
      if (tgt) {
        policeHintRef.current = { x: tgt.x, y: tgt.y, untilMs: performance.now() + 8000 };
        const dir = getDirectionHint(p.x, p.y, tgt.x, tgt.y);
        showToast(`🔍 放大鏡視覺啟動！偵測到「${dir}方」有寶物微光與隱藏線索（8 秒）！`);
        if (partnerConnected) {
          peerClientRef.current?.send({
            type: 'skill_fx',
            skill: 'detective_ping',
            fromName: mpModeRef.current === 'host' ? '房主偵探' : '夥伴偵探',
          });
        }
      }
      playSFX('magic', stateRef.current.soundOn);
      setSkillCooldownSec(cd);
    } else if (id === 'doctor') {
      setStamina(Math.min(100, stateRef.current.stamina + 35));
      if (partnerConnected) {
        peerClientRef.current?.send({
          type: 'skill_fx',
          skill: 'doctor_heal',
          fromName: mpModeRef.current === 'host' ? '房主醫生' : '夥伴醫生',
          value: 35,
        });
      }
      playSFX('win', stateRef.current.soundOn);
      showToast('💊 愛心急救！自己（與雙人夥伴）立即免費回復 +35% 體力！');
      setSkillCooldownSec(cd);
    } else if (id === 'firefighter') {
      const rw = specialNpcsRef.current.find(
        (n) => n.kind === 'road_worker' && n.active && Math.hypot(n.x - p.x, n.y - p.y) < 320
      );
      if (rw) {
        rw.clearedUntil = performance.now() + 90000;
        rw.active = false;
        addCoins(40);
        showToast('💦 高壓水槍啟動！迅速清除前方冒煙路障並獲獎金 +40 🪙！');
      } else {
        addCoins(20);
        showToast('💦 高壓水槍演習！清洗街面錯字污漬獲得 +20 🪙 獎勵！');
      }
      playSFX('win', stateRef.current.soundOn);
      setSkillCooldownSec(cd);
    } else if (id === 'postman') {
      assignMission('delivery', '郵差順路急件', '📦', false, false);
      showToast('📦 已啟動「順路急件」！完成快遞可享郵差 +30% 獎金加成！');
      setSkillCooldownSec(cd);
    } else if (id === 'chef') {
      setModal({ type: 'special_npc', npcKind: 'chef_meal', npcId: 'chef_skill', npcName: '港式能量餐挑戰' });
      setSkillCooldownSec(cd);
    } else if (id === 'pilot') {
      const spawnX = Math.min(5200, Math.max(120, p.x + 68));
      const uid = 'v_pilot_plane_summon';
      const existingIdx = vehiclesRef.current.findIndex((v) => v.uid === uid);
      const plane: WorldVehicle = {
        uid,
        typeId: 'prop_plane',
        category: 'land',
        x: spawnX,
        y: p.y,
        angle: 0,
        speed: 0,
        fuel: 100,
        hp: 100,
        jumpZ: 0,
        jumpVelZ: 0,
        district: currentDistrict,
        spawnX,
        spawnY: p.y,
        driverId: null,
        passengerId: null,
      };
      if (existingIdx >= 0) vehiclesRef.current[existingIdx] = plane;
      else vehiclesRef.current.push(plane);
      playSFX('magic', stateRef.current.soundOn);
      showToast('✈️ 起飛巡航！已召喚「小型螺旋槳飛機」在身邊，機師可免費登機體驗！');
      setSkillCooldownSec(cd);
    } else if (id === 'engineer') {
      const activeVeh = p.drivingVehicleUid
        ? vehiclesRef.current.find((v) => v.uid === p.drivingVehicleUid)
        : null;
      const rw = specialNpcsRef.current.find(
        (n) => n.kind === 'road_worker' && n.active && Math.hypot(n.x - p.x, n.y - p.y) < 320
      );
      if (activeVeh) {
        activeVeh.hp = 100;
        activeVeh.fuel = 100;
        setDrivingHp(100);
        setDrivingFuel(100);
        showToast('🔧 極速搶修！座駕耐久與油量瞬間免費補滿 100%！');
      } else if (rw) {
        rw.clearedUntil = performance.now() + 90000;
        rw.active = false;
        addCoins(45);
        showToast('🔧 極速搶修！成功修復修路點打開捷徑，賺取維修費 +45 🪙！');
      } else {
        addCoins(25);
        showToast('🔧 搶修街頭故障紅綠燈完成！獲得市府維修津貼 +25 🪙！');
      }
      playSFX('win', stateRef.current.soundOn);
      setSkillCooldownSec(cd);
    } else {
      showToast('💼 切換至 8 大核心職業（按右上角「職業」）即可使用專屬主動技！');
    }
  }, [skillCooldownSec, stateRef, showToast, setStamina, partnerConnected, addCoins, assignMission, currentDistrict]);

  const assignNextSideJob = useCallback(
    (kind: 'fire' | 'ambulance' | 'icecream', streak: number) => {
      if (kind === 'fire') {
        const targets = CITY_BUILDINGS.filter(
          (b) => b.district !== 'ocean' && b.kind !== 'fire' && b.kind !== 'house'
        );
        const picked = targets[Math.floor(Math.random() * targets.length)];
        setActiveSideJob({
          kind: 'fire',
          streak,
          targetBuildingId: picked.id,
          targetName: picked.name,
          prompt: `冒煙警報！「${picked.name}」有文字火苗，快開消防車前往噴水滅火！`,
        });
        showToast(`🚒 消防副業開始！請開消防車前往「${picked.name}」滅火！`);
        speakCantonese(`消防警報！請快啲開消防車去${picked.name}滅火！`, stateRef.current.soundOn);
      } else if (kind === 'ambulance') {
        const p = AMBULANCE_PATIENTS[Math.floor(Math.random() * AMBULANCE_PATIENTS.length)];
        setActiveSideJob({
          kind: 'ambulance',
          streak,
          targetBuildingId: 'hospital',
          targetName: '瑪嘉烈醫院',
          patientName: p.patientName,
          symptom: p.symptom,
          correctClinic: p.correctClinic,
          prompt: `已接載「${p.patientName}」：「${p.symptom}」快送去瑪嘉烈醫院分診！`,
        });
        showToast(`🚑 救護副業！病患「${p.patientName}」上車，快送往「瑪嘉烈醫院」！`);
        speakCantonese(`救護任務！病患話${p.symptom}，快送去瑪嘉烈醫院！`, stateRef.current.soundOn);
      } else {
        setActiveSideJob({
          kind: 'icecream',
          streak,
          targetBuildingId: 'community_park',
          targetName: '櫻桃街公園／油蔴地天主教小學',
          prompt: '開到櫻桃街公園或油蔴地天主教小學附近，按 H 鍵鳴喇叭吸引路人排隊點單！',
        });
        showToast('🍦 冰淇淋車開工！開到櫻桃街公園或油蔴地天主教小學旁按 H 鍵就能出餐！');
        speakCantonese('冰淇淋車開工喇！去櫻桃街公園或者海泓道小學撳喇叭吸引客人啦！', stateRef.current.soundOn);
      }
    },
    [setActiveSideJob, showToast, stateRef]
  );

  const handleStartSideJob = useCallback(() => {
    const uid = playerRef.current.drivingVehicleUid;
    if (!uid) {
      showToast('🚒 請先坐上消防車、救護車或冰淇淋車，即可按 J 鍵上車開工副業！');
      return;
    }
    const veh = vehiclesRef.current.find((v) => v.uid === uid);
    const spec = veh ? getVehicleSpec(veh.typeId) : null;
    if (!spec?.sideJobKind) {
      showToast('🚗 這台車不是公務車喔！換乘「消防車／救護車／冰淇淋車」即可接載具副業！');
      return;
    }
    if (spec.sideJobKind === 'icecream') {
      const streak = activeSideJobRef.current?.kind === 'icecream' ? activeSideJobRef.current.streak : 0;
      setModal({ type: 'sidejob_icecream', streak });
      return;
    }
    assignNextSideJob(
      spec.sideJobKind,
      activeSideJobRef.current?.kind === spec.sideJobKind ? activeSideJobRef.current.streak : 0
    );
  }, [assignNextSideJob, showToast]);

  const handleHonkHorn = useCallback(() => {
    const uid = playerRef.current.drivingVehicleUid;
    if (!uid) return;
    const veh = vehiclesRef.current.find((v) => v.uid === uid);
    if (!veh || veh.category !== 'land') return;
    const horn = veh.custom?.hornSound ?? stateRef.current.vehicleCustoms[veh.typeId]?.hornSound ?? 'classic';
    playHorn(horn, stateRef.current.soundOn);
    if (veh.typeId === 'ice_cream') {
      const parkBld = getBuildingById('community_park');
      const schoolBld = getBuildingById('school');
      const nearHotspot =
        (parkBld && Math.hypot(veh.x - parkBld.doorX, veh.y - parkBld.doorY) < 260) ||
        (schoolBld && Math.hypot(veh.x - schoolBld.doorX, veh.y - schoolBld.doorY) < 260);
      if (nearHotspot || activeSideJobRef.current?.kind === 'icecream') {
        const streak = activeSideJobRef.current?.kind === 'icecream' ? activeSideJobRef.current.streak : 0;
        setModal({ type: 'sidejob_icecream', streak });
        return;
      }
      showToast('🍦 叮噹！開近「櫻桃街公園」或「油蔴地天主教小學」按喇叭就能吸引小朋友排隊買雪糕！');
      return;
    }
    showToast('📣 叭叭！禮貌鳴笛提醒前方注意安全！');
  }, [showToast, stateRef]);

  const handleCompleteSideJob = useCallback(
    (continueStreak: boolean) => {
      const curModal = modal;
      if (
        curModal.type !== 'sidejob_fire' &&
        curModal.type !== 'sidejob_ambulance' &&
        curModal.type !== 'sidejob_icecream'
      ) {
        return;
      }
      const kind =
        curModal.type === 'sidejob_fire'
          ? 'fire'
          : curModal.type === 'sidejob_ambulance'
            ? 'ambulance'
            : 'icecream';
      const nextStreak = curModal.streak + 1;
      const baseReward = 28 + curModal.streak * 10;
      const titleMap = {
        fire: `🚒 消防車滅火（${nextStreak} 連勝）`,
        ambulance: `🚑 救護車急救（${nextStreak} 連勝）`,
        icecream: `🍦 冰淇淋車出餐（${nextStreak} 連勝）`,
      };
      const summary = completeReward(
        titleMap[kind],
        'sidejob',
        baseReward,
        1,
        undefined,
        `🔥 公務車副業第 ${nextStreak} 連勝獎金！`
      );
      closeModal();
      if (continueStreak) {
        showToast(`🔥 ${titleMap[kind]} 完成！獲得 +${summary.coinsEarned} 🪙，馬上開始下一輪連勝！`);
        assignNextSideJob(kind, nextStreak);
      } else {
        setActiveSideJob(null);
        setModal({ type: 'mission_complete', summary });
      }
    },
    [modal, completeReward, closeModal, showToast, assignNextSideJob, setActiveSideJob]
  );

  const handleGoldenRadicalCollect = useCallback(
    (radicalId: string) => {
      const gr = GOLDEN_RADICALS.find((g) => g.id === radicalId);
      const res = collectGoldenRadical(radicalId);
      if (res.already || !gr) return;
      playSFX('win', stateRef.current.soundOn);
      if (res.milestone) {
        showToast(
          `🏆 黃金部首「${gr.char}」(${res.total}/20)！達成里程碑【${res.milestone.title}】+${res.milestone.rewardCoins} 🪙！`
        );
        speakCantonese(`搵到黃金部首「${gr.char}」，達成里程碑大獎！`, stateRef.current.soundOn);
      } else {
        showToast(`✨ 收集到發光黃金部首「${gr.char}」（${gr.meaning}）+15 🪙（${res.total}/20）！`);
        speakCantonese(`收集到黃金部首「${gr.char}」！`, stateRef.current.soundOn);
      }
    },
    [collectGoldenRadical, showToast, stateRef]
  );

  const handleRecklessBump = useCallback(() => {
    const isPolice = stateRef.current.career === 'police';
    const stars = addWhistleStar(isPolice ? 2 : 1);
    playSFX('alarm', stateRef.current.soundOn);
    showToast(
      isPolice
        ? `🚔 警察執勤違規雙倍紀律！禮貌督察一口氣亮起 ${stars} 顆哨子星（＋2）！請點右上角停車考題或噴漆消星！`
        : `🔔 連續擦撞障礙物！禮貌督察亮起 ${stars} 顆哨子星！可甩開追捕、噴漆換色或點右上角停車考題消星！`
    );
  }, [addWhistleStar, showToast, stateRef]);

  const handleSpamWrongPenalty = useCallback(() => {
    const stars = addWhistleStar(1);
    playSFX('alarm', stateRef.current.soundOn);
    showToast(`🔔 錯字糾察隊提醒：連續亂猜會增加哨子星喔！（目前 ${stars} 顆）`);
  }, [addWhistleStar, showToast, stateRef]);

  const handleInspectorCatch = useCallback(() => {
    if (modal.type !== 'none') return;
    playSFX('alarm', stateRef.current.soundOn);
    setModal({ type: 'inspector_quiz' });
  }, [modal.type]);

  const handleInspectorEvaded = useCallback(() => {
    clearWhistleStars();
    playSFX('win', stateRef.current.soundOn);
    showToast('💨 成功甩開禮貌督察追捕！哨子星已全部消除，記得安全駕駛喔！');
  }, [clearWhistleStars, showToast, stateRef]);

  const handleStuntLaunch = useCallback(
    (rampName: string) => {
      playSFX('magic', stateRef.current.soundOn);
      showToast(`⚡ 飛躍「${rampName}」！快在空中撞向正確繁體字牌！`);
    },
    [showToast, stateRef]
  );

  const handleStuntWordHit = useCallback(
    (rampName: string, isCorrect: boolean, word: string) => {
      if (isCorrect) {
        addCoins(35);
        playSFX('win', stateRef.current.soundOn);
        showToast(`🌟 完美特技！在「${rampName}」空中撞中正確詞「${word}」，獲得 +35 🪙！`);
        speakCantonese(`特技成功！撞中正確詞語${word}！`, stateRef.current.soundOn);
      } else {
        playSFX('bonk', stateRef.current.soundOn);
        showToast(`😅 撞到錯別字「${word}」囉！下次看準正確詞語飛過去！`);
      }
    },
    [addCoins, showToast, stateRef]
  );

  const handleStartStreetRace = useCallback(() => {
    const course = STREET_RACE_COURSES[Math.floor(Math.random() * STREET_RACE_COURSES.length)];
    raceInvitePosRef.current = null;
    const nextRace: StreetRaceState = {
      active: true,
      checkpointIdx: 0,
      timeLeftSec: 55,
      boostSec: 0,
      checkpoints: course.checkpoints,
    };
    streetRaceRef.current = nextRace;
    setStreetRaceUi({ ...nextRace });
    playSFX('magic', stateRef.current.soundOn);
    showToast(`🏁 「${course.title}」開跑！撞向正確詞語加速門衝線！`);
  }, [showToast, stateRef]);

  const handleRaceGateResult = useCallback(
    (correct: boolean, word: string) => {
      if (correct) {
        playSFX('correct', stateRef.current.soundOn);
        showToast(`🚀 撞破正確門「${word}」！獲得渦輪加速！`);
      } else {
        playSFX('bonk', stateRef.current.soundOn);
        showToast(`🐢 撞到錯字門「${word}」減速了！下一個門要看清楚喔！`);
      }
      setStreetRaceUi({ ...streetRaceRef.current });
    },
    [showToast, stateRef]
  );

  const handleRaceFinish = useCallback(
    (won: boolean) => {
      setStreetRaceUi({ ...streetRaceRef.current });
      if (won) {
        const summary = completeReward(
          '🏁 街頭文字加速賽冠軍！',
          'event',
          48,
          2,
          undefined,
          '⚡ 完美通過全部文字雙閘門檢查點！'
        );
        playSFX('win', stateRef.current.soundOn);
        setModal({ type: 'mission_complete', summary });
      } else {
        playSFX('bonk', stateRef.current.soundOn);
        showToast('⏱️ 街頭賽車時間到囉！下次再開快車挑戰！');
      }
    },
    [completeReward, showToast, stateRef]
  );

  const handleFlyAirport = useCallback(
    (destBuildingId: string, ticketPrice: number) => {
      if (!spendCoins(ticketPrice)) {
        playSFX('bonk', stateRef.current.soundOn);
        showToast(`🪙 隨身現金不足（需要 🪙 ${ticketPrice}）！`);
        return;
      }
      const destBld = getBuildingById(destBuildingId);
      if (!destBld) return;

      closeModal();
      playerRef.current.drivingVehicleUid = null;
      playerRef.current.passengerVehicleUid = null;
      setIsPassengerUi(false);
      setDrivingLabel(null);
      setDrivingCategory(null);
      setDrivingFuel(null);
      setDrivingHp(null);
      setDrivingCanSideJob(false);

      flightAnimRef.current = {
        active: true,
        fromName: '出發機場',
        toName: destBld.name,
        destBuildingId,
        startX: playerRef.current.x,
        startY: playerRef.current.y,
        endX: destBld.doorX,
        endY: destBld.doorY,
        progress: 0,
      };
      playSFX('magic', stateRef.current.soundOn);
      showToast(`🛫 航班起飛！正在飛往「${destBld.name}」！`);
      speakCantonese(`飛機起飛喇！即將降落${destBld.name}！`, stateRef.current.soundOn);
    },
    [spendCoins, closeModal, showToast, stateRef]
  );

  const handleFlyHelicopter = useCallback(
    (dest: HelipadDest, fee: number) => {
      if (fee > 0 && !spendCoins(fee)) {
        playSFX('bonk', stateRef.current.soundOn);
        showToast(`🪙 隨身現金不足（需要 🪙 ${fee}）！`);
        return;
      }
      closeModal();
      playerRef.current.drivingVehicleUid = null;
      playerRef.current.passengerVehicleUid = null;
      setIsPassengerUi(false);
      setDrivingLabel(null);
      setDrivingCategory(null);
      setDrivingFuel(null);
      setDrivingHp(null);
      setDrivingCanSideJob(false);

      flightAnimRef.current = {
        active: true,
        fromName: '直升機停機坪',
        toName: dest.name,
        destBuildingId: '',
        startX: playerRef.current.x,
        startY: playerRef.current.y,
        endX: dest.x,
        endY: dest.y,
        progress: 0,
      };
      playSFX('magic', stateRef.current.soundOn);
      showToast(`🚁 直升機起飛！正在俯瞰港珠澳飛往「${dest.name}」！`);
      speakCantonese(`直升機起飛喇！前往${dest.name}！`, stateRef.current.soundOn);
    },
    [spendCoins, closeModal, showToast, stateRef]
  );

  const handleTakeFerry = useCallback(
    (destPier: PierDef, fare: number) => {
      if (fare > 0 && !spendCoins(fare)) {
        playSFX('bonk', stateRef.current.soundOn);
        showToast(`🪙 隨身現金不足（船票需 🪙 ${fare}）！`);
        return;
      }
      closeModal();
      playerRef.current.drivingVehicleUid = null;
      playerRef.current.passengerVehicleUid = null;
      setIsPassengerUi(false);
      setDrivingLabel(null);
      setDrivingCategory(null);
      setDrivingFuel(null);
      setDrivingHp(null);
      setDrivingCanSideJob(false);

      playerRef.current.x = destPier.disembarkX;
      playerRef.current.y = destPier.disembarkY;
      playerRef.current.targetX = null;
      playerRef.current.targetY = null;
      playSFX('win', stateRef.current.soundOn);
      showToast(
        `⛴️ 港澳高速客輪已安全靠泊「${destPier.name}」${fare > 0 ? `（船票 🪙 ${fare}）` : '（郵差免費！）'}！`
      );
      speakCantonese(`高速客輪已經抵達${destPier.name}，祝你港澳旅程愉快！`, stateRef.current.soundOn);
    },
    [spendCoins, closeModal, showToast, stateRef]
  );

  const handleHzmbTollCross = useCallback(() => {
    const fee = HZMB_TOLL_ZONE.tollFee;
    if (stateRef.current.career === 'postman') {
      playSFX('coin', stateRef.current.soundOn);
      showToast('🛂 港珠澳大橋過關檢查站：📮 郵政急件公務免收過橋費！祝你順利跨橋前往澳門！');
      return;
    }
    if (spendCoins(fee)) {
      playSFX('coin', stateRef.current.soundOn);
      showToast(`🛂 港珠澳大橋香港口岸：已繳交過橋費 🪙 ${fee}！歡迎沿跨海大橋前往澳門！`);
      speakCantonese('已通過港珠澳大橋口岸，祝你旅途愉快！', stateRef.current.soundOn);
    } else {
      playSFX('bonk', stateRef.current.soundOn);
      showToast(`🛂 港珠澳大橋口岸提醒：過橋費原價 🪙 ${fee}（目前現金不足，破例發放小偵探體驗通行證一次！）`);
    }
  }, [spendCoins, showToast, stateRef]);

  const handleFlightArrive = useCallback(() => {
    const f = flightAnimRef.current;
    const destBld = f.destBuildingId ? getBuildingById(f.destBuildingId) : undefined;
    if (destBld) {
      playerRef.current.x = destBld.doorX;
      playerRef.current.y = destBld.doorY;
      playSFX('win', stateRef.current.soundOn);
      showToast(`🛬 平安降落「${destBld.name}」！祝你探險愉快！`);
    } else {
      playerRef.current.x = f.endX;
      playerRef.current.y = f.endY;
      playSFX('win', stateRef.current.soundOn);
      showToast(`🚁 直升機已平安降落「${f.toName}」！`);
    }
  }, [showToast, stateRef]);

  const handleCollectPart = useCallback(
    (partId: string) => {
      const m = missionRef.current;
      if (!m || m.type !== 'radical_hunt' || !m.scatteredParts) return;
      const part = m.scatteredParts.find((p) => p.id === partId && !p.collected);
      if (!part) return;

      if (part.isTarget) {
        part.collected = true;
        playSFX('correct', stateRef.current.soundOn);
        recordMastery(m.radicalTargetChar, true, 2200);
        const got = m.scatteredParts.filter((p) => p.isTarget && p.collected).length;
        if (got >= 2) {
          m.readyToAssemble = true;
          const ret = m.radicalReturnBuildingId ? getBuildingById(m.radicalReturnBuildingId) : null;
          showToast(`🧩 撿到「${part.char}」！2 個正確部首已集齊，快帶回「${ret?.name ?? '地標'}」拼裝！`);
          speakCantonese(`搵齊兩個部首喇！快啲帶返${ret?.name ?? '地標'}拼裝漢字啦！`, stateRef.current.soundOn);
        } else {
          showToast(`🧩 太棒了！撿到正確部首「${part.char}」（1 / 2），繼續尋找下一個！`);
          speakCantonese(`搵啱部首「${part.char}」！仲差一個！`, stateRef.current.soundOn);
        }
        setActiveMission({ ...m, scatteredParts: [...m.scatteredParts] });
      } else {
        part.collected = true;
        playSFX('bonk', stateRef.current.soundOn);
        recordMastery(m.radicalTargetChar, false, 2200);
        showToast(`😅 「${part.char}」不是組成「${m.radicalTargetChar}」的部首喔，再找找其他零件！`);
        setActiveMission({ ...m, scatteredParts: [...m.scatteredParts] });
      }
    },
    [stateRef, recordMastery, showToast, setActiveMission]
  );

  const handleRobberHit = useCallback(
    (robber: RobberEntity, actorId: 'local' | 'remote', whileDriving: boolean) => {
      if (actorId === 'remote') {
        peerClientRef.current?.send({
          type: 'robber_event',
          event: 'robbed_you',
          robberName: robber.name,
          whileDriving,
        });
        return;
      }
      applyLocalRobbery(robber.name, whileDriving);
    },
    [applyLocalRobbery]
  );

  const handlePoliceCatchRobber = useCallback(
    (robber: RobberEntity, actorId: 'local' | 'remote') => {
      if (robber.jailedSec > 0) return;
      if (actorId === 'remote') {
        peerClientRef.current?.send({
          type: 'robber_event',
          event: 'trigger_arrest_quiz',
          robberId: robber.id,
          robberName: robber.name,
        });
        return;
      }
      const question = buildArrestQuestion(stateRef.current.gradeLevel);
      playSFX('magic', stateRef.current.soundOn);
      setModal({
        type: 'arrest_quiz',
        robberId: robber.id,
        robberName: robber.name,
        question,
      });
    },
    [stateRef]
  );

  const handleArrestSuccess = useCallback(
    (robberId: string, robberName: string) => {
      if (mpModeRef.current === 'guest') {
        // Tell Host to authoritatively lock the robber into Prison Cell for 120 seconds!
        peerClientRef.current?.send({
          type: 'robber_event',
          event: 'arrest_result',
          robberId,
          robberName,
          success: true,
        });
      } else {
        const robber = robbersRef.current.find((r) => r.id === robberId);
        if (robber) {
          robber.jailedSec = 120;
          const slot = PRISON_CELL.slots[robber.cellSlot] ?? PRISON_CELL.slots[0];
          robber.x = slot.x;
          robber.y = slot.y;
          robber.taunt = null;
          setJailedRobbers(
            robbersRef.current
              .filter((r) => r.jailedSec > 0)
              .map((r) => ({ id: r.id, name: r.name, jailedSec: r.jailedSec }))
          );
        }
        if (partnerConnected) {
          peerClientRef.current?.send({
            type: 'robber_event',
            event: 'coop_arrest_bonus',
            robberName,
            coins: 30,
          });
        }
      }
      const summary = completeReward(
        `🚔 成功逮捕「${robberName}」！`,
        'arrest',
        45,
        1,
        undefined,
        partnerConnected
          ? '🔒 已押入警察局監獄關押 2 分鐘！夥伴亦同步獲得 +30 🪙 合作獎金！'
          : '🔒 已押入警察局監獄關押整整 2 分鐘！走去警察局就能看見他在牢房裡喔！'
      );
      setModal({ type: 'mission_complete', summary });
    },
    [completeReward, partnerConnected]
  );

  const handleArrestFailed = useCallback(
    (robberId: string, robberName: string) => {
      closeModal();
      if (mpModeRef.current === 'guest') {
        peerClientRef.current?.send({
          type: 'robber_event',
          event: 'arrest_result',
          robberId,
          robberName,
          success: false,
        });
      } else {
        const robber = robbersRef.current.find((r) => r.id === robberId);
        if (robber) {
          robber.cooldown = 4.5;
          robber.patrolIdx = (robber.patrolIdx + 2) % robber.patrol.length;
          robber.x = Math.min(2620, Math.max(180, robber.x + 110));
          robber.taunt = '哈哈答錯了，我先溜囉！';
          robber.tauntTimer = 3.2;
        }
      }
      showToast(`💨 哎呀！「${robberName}」趁亂逃跑了，快重新追捕他！`);
    },
    [closeModal, showToast]
  );

  const handleRobberReleased = useCallback(
    (robber: RobberEntity) => {
      showToast(`🚨 2 分鐘監禁期滿！「${robber.name}」已出獄並重新在街道遊蕩！`);
      speakCantonese(`${robber.name}已經出獄喇！`, stateRef.current.soundOn);
    },
    [showToast, stateRef]
  );

  const handleSaveVehicleToHouseSlot = useCallback(
    (houseId: string, slotIndex: number, typeId: VehicleTypeId) => {
      const custom = stateRef.current.vehicleCustoms[typeId];
      saveVehicleToHouse(houseId, slotIndex, typeId, custom);
      const house = getHouseById(houseId);
      const slot = house?.parkingZone?.slots[slotIndex];
      if (!house || !slot) return;
      const uid = `v_house_${houseId}_${slotIndex}`;
      const existingIdx = vehiclesRef.current.findIndex((v) => v.uid === uid);
      const parked: WorldVehicle = {
        uid,
        typeId,
        category: 'land',
        x: slot.x,
        y: slot.y,
        angle: -Math.PI / 2,
        speed: 0,
        fuel: 100,
        hp: 100,
        jumpZ: 0,
        jumpVelZ: 0,
        district: house.district,
        spawnX: slot.x,
        spawnY: slot.y,
        savedHouseId: houseId,
        custom,
        driverId: null,
        passengerId: null,
        dirtyUntil: performance.now() + 1200,
      };
      if (existingIdx >= 0) vehiclesRef.current[existingIdx] = parked;
      else vehiclesRef.current.push(parked);
    },
    [saveVehicleToHouse, stateRef]
  );

  const openNormalShopContent = useCallback(
    (buildingId: string) => {
      const b = getBuildingById(buildingId);
      if (!b) return;
      if (b.menu && b.menu.length > 0) {
        setModal({ type: 'restaurant', buildingId: b.id });
      } else if (b.quizBankKey) {
        const questions = buildStandardQuiz(b.quizBankKey, 6, stateRef.current.gradeLevel);
        if (questions.length === 0) {
          showToast(`📚 「${b.name}」的挑戰題正在準備中，先逛逛其他地標吧！`);
          return;
        }
        setModal({
          type: 'quiz',
          title: `${b.name}・中文挑戰站`,
          bg: 'bg-indigo-600',
          questions,
          mode: 'study',
        });
      } else {
        showToast(`📍 你來到了「${b.name}」！附近還有許多好玩的任務與商店喔！`);
      }
    },
    [showToast, stateRef]
  );

  const handleOpenBuilding = useCallback(
    (buildingId: string) => {
      const b = getBuildingById(buildingId);
      if (!b) return;

      const sj = activeSideJobRef.current;
      if (sj?.kind === 'fire' && sj.targetBuildingId === b.id) {
        setModal({ type: 'sidejob_fire', buildingName: b.name, streak: sj.streak });
        return;
      }
      if (sj?.kind === 'ambulance' && b.id === 'hospital' && sj.correctClinic) {
        setModal({
          type: 'sidejob_ambulance',
          patientName: sj.patientName ?? '市民',
          symptom: sj.symptom ?? '身體不舒服',
          correctClinic: sj.correctClinic,
          streak: sj.streak,
        });
        return;
      }

      if (
        lostItemRef.current.active &&
        lostItemRef.current.pickedUp &&
        lostItemRef.current.returnBuildingId === b.id
      ) {
        const itemName = lostItemRef.current.itemName;
        lostItemRef.current.active = false;
        lostItemRef.current.pickedUp = false;
        setLostItemUi({ ...lostItemRef.current });
        const summary = completeReward(
          `🎒 拾金不昧！歸還「${itemName}」`,
          'event',
          42,
          2,
          undefined,
          `已安全交回「${b.name}」！`
        );
        playSFX('win', stateRef.current.soundOn);
        setModal({ type: 'mission_complete', summary });
        return;
      }

      if (b.kind === 'gas_station') {
        const activeVeh = playerRef.current.drivingVehicleUid
          ? vehiclesRef.current.find((v) => v.uid === playerRef.current.drivingVehicleUid)
          : null;
        if (!activeVeh || activeVeh.category !== 'land') {
          showToast('⛽ 請開車過來「香港加油站」即可花 🪙 15 加滿油喔！');
          return;
        }
        if (activeVeh.typeId === 'bike') {
          showToast('🚲 單車超環保不用加油喔！可以去修車噴漆廠幫單車換色改裝！');
          return;
        }
        if (!spendCoins(15)) {
          playSFX('bonk', stateRef.current.soundOn);
          showToast('🪙 隨身現金不足 15 金幣加油！');
          return;
        }
        activeVeh.fuel = 100;
        setDrivingFuel(100);
        playSFX('coin', stateRef.current.soundOn);
        showToast('⛽ 加滿油囉！油箱 100% 滿滿動力！（-15 🪙）');
        return;
      }
      if (b.kind === 'auto_shop') {
        setModal({ type: 'auto_shop' });
        return;
      }
      if (b.kind === 'stationery') {
        setModal({ type: 'stationery_shop' });
        return;
      }
      // Auto-stamp Hong Kong Passport when visiting iconic landmarks!
      const stampDef = PASSPORT_STAMPS.find((ps) => ps.buildingId === b.id);
      if (stampDef && addPassportStamp(stampDef.id)) {
        showToast(`🛂 護照蓋章！「${stampDef.icon} ${stampDef.name}」+20 🪙！`);
      }

      if (b.kind === 'civic_board') {
        setModal({ type: 'civic_projects' });
        return;
      }
      if (b.kind === 'pet_shop') {
        setModal({ type: 'pet_shop' });
        return;
      }
      if (b.kind === 'school_donate') {
        setModal({ type: 'school_donate' });
        return;
      }
      if (b.kind === 'dogman_club') {
        setModal({ type: 'dogman_quiz' });
        return;
      }
      if (b.kind === 'canada_match') {
        setModal({ type: 'canada_match' });
        return;
      }
      if (b.kind === 'venetian_prime') {
        setModal({ type: 'venetian_prime' });
        return;
      }
      if (b.kind === 'helipad') {
        setModal({ type: 'helipad' });
        return;
      }
      if (b.kind === 'ferry_booth') {
        setModal({ type: 'ferry', fromBuildingId: b.id });
        return;
      }
      if (b.kind === 'toll_gate') {
        handleHzmbTollCross();
        return;
      }
      if (b.kind === 'airport') {
        setModal({ type: 'airport', fromBuildingId: b.id });
        return;
      }

      const m = missionRef.current;
      if (m?.type === 'delivery') {
        if (m.targetBuildingId === b.id) {
          finishActiveMission(`📦 準時把「${m.itemName}」送達「${b.name}」！`);
          return;
        }
        playSFX('bonk', stateRef.current.soundOn);
        showToast(`📦 這裡是「${b.name}」，不是訂單上的收件地址喔！請看清楚招牌！`);
        return;
      }
      if (m?.type === 'taxi_clue') {
        if (m.targetBuildingId === b.id) {
          finishActiveMission(`🚕 成功讀懂線索，安全把乘客送達「${b.name}」！`);
          return;
        }
        playSFX('bonk', stateRef.current.soundOn);
        showToast(`🚕 乘客說：「這裡是『${b.name}』，好像不是我想去的地方喔！」`);
        return;
      }
      if (m?.type === 'radical_hunt' && m.readyToAssemble && m.radicalReturnBuildingId === b.id) {
        setModal({ type: 'radical_assemble', mission: m });
        return;
      }
      if (m?.type === 'typo_patrol' && m.typoTargets) {
        const target = m.typoTargets.find((t) => t.buildingId === b.id && !t.fixed);
        if (target) {
          setModal({ type: 'typo_fix', buildingId: b.id, target });
          return;
        }
      }

      if (b.kind === 'bank') {
        setModal({ type: 'bank', sourceName: b.name });
        return;
      }
      if (b.kind === 'house' && b.houseId) {
        setModal({ type: 'house', houseId: b.houseId });
        return;
      }
      if (b.kind === 'clothing') {
        setModal({ type: 'clothing_shop' });
        return;
      }
      if (b.kind === 'garage') {
        setModal({ type: 'garage' });
        return;
      }
      if (b.interiorType) {
        setModal({ type: 'interior', scene: b.interiorType, entryBuildingId: b.id });
        return;
      }
      if (b.kind === 'flags') {
        setModal({
          type: 'quiz',
          title: `${b.name}・世界國旗配對`,
          bg: 'bg-blue-600',
          questions: buildFlagQuiz(8),
          mode: 'fun',
        });
        return;
      }
      if (b.menu && b.menu.length > 0) {
        setModal({ type: 'restaurant', buildingId: b.id });
        return;
      }
      if (b.acquirablePrice) {
        setModal({ type: 'shop_manage', buildingId: b.id });
        return;
      }
      openNormalShopContent(b.id);
    },
    [completeReward, finishActiveMission, openNormalShopContent, showToast, spendCoins, stateRef]
  );

  const handleSpaceAction = useCallback(() => {
    const prompt = nearbyPromptRef.current;
    if (!prompt || autoRideRef.current.active || flightAnimRef.current.active) return;

    const localRole: PlayerRole = mpModeRef.current === 'guest' ? 'guest' : 'host';

    if (prompt.kind === 'robber_arrest') {
      const r = robbersRef.current.find((x) => x.id === prompt.targetId);
      if (r) handlePoliceCatchRobber(r, 'local');
      return;
    }

    if (prompt.kind === 'graffiti') {
      const g = FACTION_GRAFFITI.find((x) => x.id === prompt.targetId);
      if (g) setModal({ type: 'graffiti_clean', graffiti: g });
      return;
    }

    if (prompt.kind === 'lost_item') {
      lostItemRef.current.pickedUp = true;
      setLostItemUi({ ...lostItemRef.current });
      playSFX('magic', stateRef.current.soundOn);
      const destName =
        lostItemRef.current.returnBuildingId === 'post_office' ? '郵局總站' : '市民警察局';
      showToast(`🎒 已撿起「${lostItemRef.current.itemName}」！請限時護送到「${destName}」！`);
      return;
    }

    if (prompt.kind === 'race_invite') {
      handleStartStreetRace();
      return;
    }

    // Exit passenger seat (from Partner's Car or Boat!)
    if (prompt.kind === 'exit_passenger') {
      const uid = playerRef.current.passengerVehicleUid;
      const veh = vehiclesRef.current.find((v) => v.uid === uid);
      playerRef.current.passengerVehicleUid = null;
      setIsPassengerUi(false);
      if (veh) {
        if (veh.category === 'boat') {
          const pier = WOODEN_PIERS.find((p) => p.id === prompt.targetId);
          if (pier) {
            playerRef.current.x = pier.disembarkX;
            playerRef.current.y = pier.disembarkY;
          }
        } else {
          const safePos = findSafeVehicleExitPosition(
            veh,
            vehiclesRef.current,
            [],
            stateRef.current.civicProjects.includes('civic_ped_bridge'),
            stateRef.current.civicProjects.includes('civic_macau_shortcut')
          );
          playerRef.current.x = safePos.x;
          playerRef.current.y = safePos.y;
        }
        if (localRole === 'guest') {
          peerClientRef.current?.send({ type: 'vehicle_req', action: 'exit', uid: veh.uid });
        } else if (veh.passengerId === 'host') {
          veh.passengerId = null;
          veh.dirtyUntil = performance.now() + 1200;
        }
      }
      playSFX('coin', stateRef.current.soundOn);
      showToast('🚶 已離開夥伴的載具，恢復步行！');
      return;
    }

    // Board partner's car or boat as passenger!
    if (prompt.kind === 'ride_passenger') {
      const veh = vehiclesRef.current.find((v) => v.uid === prompt.targetId);
      if (!veh) return;
      if (veh.typeId === 'bike') {
        playSFX('bonk', stateRef.current.soundOn);
        showToast('🚲 單人單車已被夥伴騎乘，請選擇雙人汽車或船隻共乘！');
        return;
      }
      if (localRole === 'guest') {
        peerClientRef.current?.send({ type: 'vehicle_req', action: 'board', uid: veh.uid });
        return;
      }
      // Host boarding Guest's driven vehicle as passenger
      if (!veh.passengerId) {
        veh.passengerId = 'host';
        veh.dirtyUntil = performance.now() + 1200;
        playerRef.current.passengerVehicleUid = veh.uid;
        setIsPassengerUi(true);
        playSFX('magic', stateRef.current.soundOn);
        showToast(`🤝 已坐上夥伴的「${getVehicleSpec(veh.typeId).name}」一起同乘出發！`);
      }
      return;
    }

    if (prompt.kind === 'dock_boat') {
      const pier = WOODEN_PIERS.find((p) => p.id === prompt.targetId);
      const boat = vehiclesRef.current.find((v) => v.uid === playerRef.current.drivingVehicleUid);
      if (pier && boat) {
        boat.x = pier.boatSpotX;
        boat.y = pier.boatSpotY;
        boat.speed = 0;
        boat.driverId = null;
        boat.passengerId = null;
        boat.dirtyUntil = performance.now() + 1400;
        playerRef.current.drivingVehicleUid = null;
        playerRef.current.x = pier.disembarkX;
        playerRef.current.y = pier.disembarkY;
        setDrivingLabel(null);
        setDrivingCategory(null);
        setDrivingFuel(null);
        setDrivingHp(null);
        setDrivingCanSideJob(false);
        if (localRole === 'guest') {
          peerClientRef.current?.send({
            type: 'vehicle_req',
            action: 'dock',
            uid: boat.uid,
            x: boat.x,
            y: boat.y,
            angle: boat.angle,
          });
        }
        playSFX('coin', stateRef.current.soundOn);
        showToast(`⚓ 已靠岸「${pier.name}」並下船步行！船隻停留在原地供隨時再出發！`);
      }
      return;
    }

    if (prompt.kind === 'exit_car') {
      const veh = vehiclesRef.current.find((v) => v.uid === playerRef.current.drivingVehicleUid);
      if (veh && (veh.typeId === 'prop_plane' || veh.typeId === 'helicopter')) {
        const hasPed = stateRef.current.civicProjects.includes('civic_ped_bridge');
        const hasMacau = stateRef.current.civicProjects.includes('civic_macau_shortcut');
        const blocked = collidesWithWorldObstacle(veh.x, veh.y, 18, true, true, hasPed, hasMacau);
        if (blocked) {
          playSFX('bonk', stateRef.current.soundOn);
          showToast(
            veh.typeId === 'helicopter'
              ? '🚁 直升機仍在海面或建築物上空！請飛至陸地空曠處再按空白鍵降落！'
              : '✈️ 飛機仍在海面或建築物上空！請飛至陸地空曠處再按空白鍵降落！'
          );
          return;
        }
        veh.jumpZ = 0;
        veh.jumpVelZ = 0;
      }
      playerRef.current.drivingVehicleUid = null;
      setDrivingLabel(null);
      setDrivingCategory(null);
      setDrivingFuel(null);
      setDrivingHp(null);
      setDrivingCanSideJob(false);
      if (veh) {
        veh.speed = 0;
        veh.driverId = null;
        veh.passengerId = null;
        veh.dirtyUntil = performance.now() + 1400;
        const parkingMatch = findOwnedHouseParkingAt(veh.x, veh.y, stateRef.current.ownedHouses);
        if (parkingMatch) {
          const slot = parkingMatch.house.parkingZone!.slots[parkingMatch.slotIndex];
          veh.x = slot.x;
          veh.y = slot.y;
          veh.angle = -Math.PI / 2;
          veh.savedHouseId = parkingMatch.house.id;
          const custom = veh.custom ?? stateRef.current.vehicleCustoms[veh.typeId];
          saveVehicleToHouse(parkingMatch.house.id, parkingMatch.slotIndex, veh.typeId, custom);
          playerRef.current.x = slot.x;
          playerRef.current.y = slot.y - 34;
          if (localRole === 'guest') {
            peerClientRef.current?.send({
              type: 'vehicle_req',
              action: 'exit',
              uid: veh.uid,
              x: veh.x,
              y: veh.y,
              angle: -Math.PI / 2,
            });
          }
          playSFX('win', stateRef.current.soundOn);
          showToast(
            `🅿️ 已將改裝愛車「${getVehicleSpec(veh.typeId).name}」永久停入「${parkingMatch.house.name}」私人停車場保存！`
          );
          return;
        }
        const safePos = findSafeVehicleExitPosition(
          veh,
          vehiclesRef.current,
          [],
          stateRef.current.civicProjects.includes('civic_ped_bridge'),
          stateRef.current.civicProjects.includes('civic_macau_shortcut')
        );
        playerRef.current.x = safePos.x;
        playerRef.current.y = safePos.y;
        if (localRole === 'guest') {
          peerClientRef.current?.send({
            type: 'vehicle_req',
            action: 'exit',
            uid: veh.uid,
            x: veh.x,
            y: veh.y,
            angle: veh.angle,
          });
        }
      }
      playSFX('coin', stateRef.current.soundOn);
      showToast('🚶 已停車下車，載具停在原地保留！');
      return;
    }

    if (prompt.kind === 'boat' || prompt.kind === 'vehicle') {
      const veh = vehiclesRef.current.find((v) => v.uid === prompt.targetId);
      if (!veh) return;
      const spec = getVehicleSpec(veh.typeId);
      const isPilotPlane = veh.typeId === 'prop_plane' && stateRef.current.career === 'pilot';
      if (!isPilotPlane && !stateRef.current.unlockedVehicles.includes(veh.typeId) && spec.price > 0) {
        playSFX('bonk', stateRef.current.soundOn);
        showToast(`🔒 「${spec.name}」需要先在城市載具車庫解鎖（🪙 ${spec.price}）！`);
        setModal({ type: 'garage' });
        return;
      }
      // In 2P Guest mode, ask Host to authoritatively grant Driver / Passenger seat (Anti-Hijack!)
      if (localRole === 'guest' && partnerConnected) {
        peerClientRef.current?.send({ type: 'vehicle_req', action: 'board', uid: veh.uid });
        return;
      }
      if (veh.driverId && veh.driverId !== localRole) {
        playSFX('bonk', stateRef.current.soundOn);
        showToast('🚗 夥伴正在駕駛這台載具喔！');
        return;
      }
      veh.driverId = localRole;
      veh.dirtyUntil = performance.now() + 1400;
      playerRef.current.drivingVehicleUid = veh.uid;
      playerRef.current.targetX = null;
      playerRef.current.targetY = null;
      setDrivingLabel(spec.name);
      setDrivingCategory(veh.category);
      setDrivingFuel(veh.fuel);
      setDrivingHp(veh.hp);
      setDrivingCanSideJob(Boolean(spec.sideJobKind));
      playSFX('magic', stateRef.current.soundOn);
      showToast(
        veh.category === 'boat'
          ? `🚤 已登上「${spec.name}」！車船廣播已開啟（按 R 換台），開往青衣島吧！`
          : spec.sideJobKind
            ? `🚨 已坐上「${spec.name}」！按 J 鍵立即開啟連勝公務副業，按 R 切換城市廣播！`
            : `🚗 已坐上「${spec.name}」！注意：開車撞到小偷也照樣會被偷錢喔！`
      );
      return;
    }

    if (prompt.kind === 'atm') {
      const atm = CITY_ATMS.find((a) => a.id === prompt.targetId);
      if (atm) setModal({ type: 'bank', sourceName: atm.name });
      return;
    }
    if (prompt.kind === 'part') {
      handleCollectPart(prompt.targetId);
      return;
    }
    if (prompt.kind === 'phone') {
      const randomType = MISSION_TYPES[Math.floor(Math.random() * MISSION_TYPES.length)];
      assignMission(randomType, '神秘電話總台', '☎️', true);
      return;
    }
    if (prompt.kind === 'npc') {
      const npc = CITY_NPCS.find((n) => n.id === prompt.targetId);
      if (!npc) return;
      assignMission(
        npc.preferredMission,
        npc.name,
        npc.icon,
        false,
        npc.id === 'npc_captain'
      );
      return;
    }
    if (prompt.kind === 'transit') {
      const stop = TRANSIT_STOPS.find((s) => s.id === prompt.targetId);
      if (!stop) return;
      setModal({ type: 'transit_stop', stopId: stop.id, mode: stop.mode });
      return;
    }
    if (prompt.kind === 'rain_card') {
      const card = worldEnvRef.current.rainCards.find((c) => c.id === prompt.targetId);
      if (card && !card.collected) {
        card.collected = true;
        addCoins(28);
        playSFX('win', stateRef.current.soundOn);
        showToast(`🌈 撿到雨天限定字卡「${card.label}」，獲得 +28 🪙！`);
      }
      return;
    }

    if (prompt.kind === 'festival_item') {
      const item = worldEnvRef.current.festivalItems.find((i) => i.id === prompt.targetId);
      if (!item || item.collected) return;
      if (stateRef.current.festivalMode === 'cny') {
        item.collected = true;
        setModal({ type: 'special_npc', npcKind: 'cny_riddle', npcId: item.id, npcName: '新春派利是燈謎' });
      } else if (stateRef.current.festivalMode === 'midautumn') {
        item.collected = true;
        setModal({ type: 'special_npc', npcKind: 'midautumn_lantern', npcId: item.id, npcName: '中秋燈籠拼字' });
      } else {
        item.collected = true;
        const left = worldEnvRef.current.festivalItems.filter((i) => !i.collected).length;
        if (left === 0) {
          addCoins(75);
          playSFX('win', stateRef.current.soundOn);
          showToast('🐉🏆 端午龍舟競速衝線成功！獲得冠軍獎金 +75 🪙！');
        } else {
          addCoins(20);
          playSFX('coin', stateRef.current.soundOn);
          showToast(`🐉 已通過「${item.label}」！還剩 ${left} 個浮標加油！`);
        }
      }
      return;
    }

    if (prompt.kind === 'rival_chest') {
      if (rivalTreasureRef.current.active) {
        rivalTreasureRef.current.active = false;
        addCoins(65);
        playSFX('win', stateRef.current.soundOn);
        showToast(`💎 搶在小偵探阿朗前面開啟「${rivalTreasureRef.current.label}」！獲得 +65 🪙！`);
      }
      return;
    }

    if (prompt.kind === 'roadwork') {
      const rw = specialNpcsRef.current.find((n) => n.id === prompt.targetId);
      if (!rw) return;
      if (stateRef.current.career === 'engineer' || stateRef.current.career === 'firefighter') {
        rw.clearedUntil = performance.now() + 90000;
        rw.active = false;
        addCoins(45);
        playSFX('win', stateRef.current.soundOn);
        showToast('🚧 成功搶修開通修路封路點！獲得市府獎金 +45 🪙！');
      } else {
        playSFX('bonk', stateRef.current.soundOn);
        showToast('🚧 前方維修中！換上「工程師」或「消防員」制服即可快速開通賺 +45 🪙！');
      }
      return;
    }

    if (prompt.kind === 'special_npc') {
      const npc = specialNpcsRef.current.find((n) => n.id === prompt.targetId);
      if (!npc) return;
      if (npc.kind === 'informant') {
        const free = robbersRef.current.find((r) => r.jailedSec <= 0);
        setStamina(Math.min(100, stateRef.current.stamina + 20));
        if (free) {
          const dir = getDirectionHint(playerRef.current.x, playerRef.current.y, free.x, free.y);
          showToast(`${npc.icon} ${npc.name}請你喝熱奶茶（+20%體力）：「剛才見到條紋衫朝『${dir}方』走去了，快存錢！」`);
        } else {
          showToast(`${npc.icon} ${npc.name}：「太棒了！那兩個壞傢伙現在都在警察局監獄裡呢！」`);
        }
        npc.cooldownSec = 10;
        playSFX('coin', stateRef.current.soundOn);
      } else if (npc.kind === 'cleaner') {
        addCoins(18);
        npc.cooldownSec = 18;
        playSFX('magic', stateRef.current.soundOn);
        showToast('🧹 清潔阿姐掃出了一張隱藏字卡，送給你 +18 🪙 獎勵！');
      } else if (npc.kind === 'street_vendor') {
        if (!spendCoins(15)) {
          playSFX('bonk', stateRef.current.soundOn);
          showToast('🪙 醒神凍檸茶需要 🪙 15！');
          return;
        }
        setStamina(Math.min(100, stateRef.current.stamina + 35));
        sprintBoostRef.current = 10;
        setSprintBoostUi(10);
        playSFX('win', stateRef.current.soundOn);
        showToast('🍋 買了一杯「醒神凍檸茶」！體力 +35% 並獲得 10 秒衝刺加速！');
      } else if (npc.kind === 'lost_student') {
        lostItemRef.current = {
          active: true,
          pickedUp: true,
          itemName: npc.itemName ?? '學生手冊',
          x: npc.x,
          y: npc.y,
          returnBuildingId: 'post_office',
          timeLeftSec: 90,
        };
        setLostItemUi({ ...lostItemRef.current });
        npc.cooldownSec = 25;
        playSFX('magic', stateRef.current.soundOn);
        showToast('🎒 幫迷糊學生找到「學生手冊」！快限時送到「郵局總站」領獎金！');
      } else if (npc.kind === 'tourist') {
        const clue = TOURIST_CLUES[Math.floor(Math.random() * TOURIST_CLUES.length)];
        assignMission('taxi_clue', npc.name, npc.icon, false, false);
        showToast(`📸 攝影師線索：${clue.clue}`);
        npc.cooldownSec = 15;
      } else {
        setModal({
          type: 'special_npc',
          npcKind: npc.kind,
          npcId: npc.id,
          npcName: npc.name,
          extra: npc.petSpecies ? { petSpecies: npc.petSpecies } : undefined,
        });
      }
      return;
    }

    if (prompt.kind === 'building') {
      handleOpenBuilding(prompt.targetId);
    }
  }, [
    assignMission,
    handleCollectPart,
    handleOpenBuilding,
    handlePoliceCatchRobber,
    handleStartStreetRace,
    partnerConnected,
    saveVehicleToHouse,
    showToast,
    stateRef,
  ]);

  const handleStartAutoRide = useCallback(
    (fromStop: TransitStopDef, toStop: TransitStopDef, fare: number) => {
      if (fare > 0 && !spendCoins(fare)) {
        playSFX('bonk', stateRef.current.soundOn);
        showToast(`🪙 現金唔夠付車費 🪙 ${fare}！`);
        return;
      }
      closeModal();
      const waypoints = buildRoadRoute(fromStop, toStop);
      const ride: AutoRideState = {
        active: true,
        mode: fromStop.mode,
        destinationStopId: toStop.id,
        destinationName: toStop.name,
        waypoints,
        waypointIdx: 1,
        x: waypoints[0].x,
        y: waypoints[0].y,
        angle: 0,
        speed: fromStop.mode === 'taxi' ? 430 : 350,
      };
      autoRideRef.current = ride;
      setAutoRideUi({ ...ride });
      playSFX('magic', stateRef.current.soundOn);
      speakCantonese(
        `出發喇！搭乘${fromStop.mode === 'bus' ? '巴士' : '的士'}前往${toStop.name}！`,
        stateRef.current.soundOn
      );
    },
    [closeModal, spendCoins, showToast, stateRef]
  );

  const handleAutoRideArrive = useCallback(() => {
    const destStop = TRANSIT_STOPS.find(
      (s) => s.id === autoRideRef.current.destinationStopId
    );
    autoRideRef.current.active = false;
    setAutoRideUi({ ...autoRideRef.current });
    if (destStop) {
      playerRef.current.x = destStop.x;
      playerRef.current.y = destStop.y;
      playSFX('win', stateRef.current.soundOn);
      showToast(`🚏 已抵達「${destStop.name}」（${DISTRICTS[destStop.district].name}）！`);
    }
  }, [showToast, stateRef]);

  const handleTypoFixed = useCallback(
    (buildingId: string) => {
      closeModal();
      const m = missionRef.current;
      if (!m || m.type !== 'typo_patrol' || !m.typoTargets) return;
      const updatedTargets = m.typoTargets.map((t) =>
        t.buildingId === buildingId ? { ...t, fixed: true } : t
      );
      const remaining = updatedTargets.filter((t) => !t.fixed).length;
      if (remaining === 0) {
        finishActiveMission('🔍 成功抓出所有錯字小精靈，全部城市招牌煥然一新！');
      } else {
        setActiveMission({ ...m, typoTargets: updatedTargets });
        showToast(`✅ 修復成功！城市裡還剩下 ${remaining} 個異常招牌等你巡邏修復！`);
      }
    },
    [closeModal, finishActiveMission, setActiveMission, showToast]
  );

  const handleGraffitiCleaned = useCallback(
    (g: FactionGraffitiDef) => {
      closeModal();
      const nextRep = cleanGraffiti(g.id, g.factionId);
      const faction = FACTION_INFO[g.factionId];
      showToast(
        `${faction.icon} 清理成功！「${faction.name}」聲望提升至 ${nextRep}/100，獲得 +25 🪙！`
      );
    },
    [closeModal, cleanGraffiti, showToast]
  );

  const handleSummonVehicle = useCallback(
    (vehicleTypeId: VehicleTypeId) => {
      const p = playerRef.current;
      const spawnX = Math.min(2660, Math.max(120, p.x + 56));
      const spawnY = p.y;
      const uid = mpModeRef.current === 'guest' ? 'v_summoned_guest' : 'v_summoned_custom';
      const custom = stateRef.current.vehicleCustoms[vehicleTypeId];
      if (mpModeRef.current === 'guest' && partnerConnected) {
        peerClientRef.current?.send({
          type: 'vehicle_req',
          action: 'summon',
          uid,
          typeId: vehicleTypeId,
          x: spawnX,
          y: spawnY,
          custom,
        });
      }
      const existingIdx = vehiclesRef.current.findIndex((v) => v.uid === uid);
      const newVeh: WorldVehicle = {
        uid,
        typeId: vehicleTypeId,
        category: 'land',
        x: spawnX,
        y: spawnY,
        angle: 0,
        speed: 0,
        fuel: 100,
        hp: 100,
        jumpZ: 0,
        jumpVelZ: 0,
        district: currentDistrict,
        spawnX,
        spawnY,
        custom,
        driverId: null,
        passengerId: null,
        dirtyUntil: performance.now() + 1400,
      };
      if (existingIdx >= 0) vehiclesRef.current[existingIdx] = newVeh;
      else vehiclesRef.current.push(newVeh);
      if (mpModeRef.current === 'host' && partnerConnected) {
        peerClientRef.current?.sendReliable({
          type: 'world_full',
          robbers: serializeRobbersCompact(robbersRef.current),
          vehicles: serializeAllVehiclesFull(vehiclesRef.current),
        });
      }
    },
    [currentDistrict, partnerConnected, stateRef]
  );

  const handleStartReview = useCallback(() => {
    if (reviewChars.length === 0) {
      showToast('✨ 太棒了！目前沒有需要重溫的錯字！');
      return;
    }
    setModal({
      type: 'quiz',
      title: '🔄 錯字間隔重複溫習',
      bg: 'bg-pink-600',
      questions: buildReviewQuiz(reviewChars, 8),
      mode: 'study',
    });
  }, [reviewChars, showToast]);

  const handleNearbyChange = useCallback((prompt: NearbyPrompt | null) => {
    nearbyPromptRef.current = prompt;
    setNearbyPrompt(prompt);
  }, []);

  const handleVehicleStatsChange = useCallback((fuel: number | null, hp: number | null) => {
    setDrivingFuel(fuel);
    setDrivingHp(hp);
  }, []);

  const handleDeliveryTimerTick = useCallback((newTimeLeft: number) => {
    if (!missionRef.current) return;
    setActiveMissionState((prev) => (prev ? { ...prev, timeLeftSec: newTimeLeft } : null));
  }, []);

  const handleDeliveryTimeout = useCallback(() => {
    playSFX('bonk', stateRef.current.soundOn);
    setActiveMission(null);
    showToast('⏱️ 快遞時間到囉！試著開車、搭飛機或使用時間沙漏再去挑戰吧！');
  }, [setActiveMission, showToast, stateRef]);

  const handleUseHourglass = useCallback(() => {
    const m = missionRef.current;
    if (!m || m.timeLeftSec === undefined) return;
    if (useStationery('hourglass')) {
      m.timeLeftSec += 30;
      setActiveMissionState({ ...m });
      playSFX('magic', stateRef.current.soundOn);
      showToast('⏳ 已使用「時間沙漏」，快遞任務時間額外增加 +30 秒！');
    }
  }, [useStationery, showToast, stateRef]);

  const handleToggleArrow = useCallback(() => {
    const next = !stateRef.current.showGuideArrow;
    toggleGuideArrow();
    showToast(next ? '🧭 已開啟任務動態指引箭頭' : '🗺️ 已關閉箭頭：純靠香港路名與招牌找路！');
  }, [stateRef, toggleGuideArrow, showToast]);

  const activeVehicleObj = playerRef.current.drivingVehicleUid
    ? vehiclesRef.current.find((v) => v.uid === playerRef.current.drivingVehicleUid) ?? null
    : null;
  const activeRestaurantBuilding =
    modal.type === 'restaurant' ? getBuildingById(modal.buildingId) ?? null : null;
  const activeHouseDef =
    modal.type === 'house' ? CITY_HOUSES.find((h) => h.id === modal.houseId) ?? null : null;

  if (europeModeActive) {
    return (
      <EuropeStrategyGame
        initialVoiceLang={state.voiceLang}
        initialInviteCode={initialEuropeInviteCode}
        onExitToMain={() => setEuropeModeActive(false)}
      />
    );
  }

  return (
    <main className="relative w-full h-full overflow-hidden">
      <GameCanvas
        stateRef={stateRef}
        playerRef={playerRef}
        remotePlayerRef={remotePlayerRef}
        mpModeRef={mpModeRef}
        vehiclesRef={vehiclesRef}
        robbersRef={robbersRef}
        missionRef={missionRef}
        autoRideRef={autoRideRef}
        ringingPhoneRef={ringingPhoneRef}
        activeSideJobRef={activeSideJobRef}
        inspectorRef={inspectorRef}
        streetRaceRef={streetRaceRef}
        lostItemRef={lostItemRef}
        raceInvitePosRef={raceInvitePosRef}
        flightAnimRef={flightAnimRef}
        paused={showWelcome || modal.type !== 'none'}
        miniMapCanvasRef={miniMapCanvasRef}
        dpadRef={dpadRef}
        onDistrictChange={setCurrentDistrict}
        onNearbyChange={handleNearbyChange}
        onStaminaChange={setStamina}
        onVehicleStatsChange={handleVehicleStatsChange}
        onPrisonStatusChange={setJailedRobbers}
        onAutoCollectPart={handleCollectPart}
        onGoldenRadicalCollect={handleGoldenRadicalCollect}
        onRobberHit={handleRobberHit}
        onPoliceCatchRobber={handlePoliceCatchRobber}
        onRobberReleased={handleRobberReleased}
        onSixthSenseChange={setSixthSenseActive}
        onHzmbTollCross={handleHzmbTollCross}
        onRecklessBump={handleRecklessBump}
        onInspectorCatch={handleInspectorCatch}
        onInspectorEvaded={handleInspectorEvaded}
        onStuntLaunch={handleStuntLaunch}
        onStuntWordHit={handleStuntWordHit}
        onRaceGateResult={handleRaceGateResult}
        onRaceFinish={handleRaceFinish}
        onRaceTimerTick={(sec) => setStreetRaceUi((prev) => ({ ...prev, timeLeftSec: sec }))}
        onLostItemTimerTick={(sec) => setLostItemUi((prev) => ({ ...prev, timeLeftSec: sec }))}
        onLostItemTimeout={() => {
          setLostItemUi({ ...lostItemRef.current });
          showToast('⏱️ 護送失物超時了，失主已經自己領回囉！');
        }}
        onFlightArrive={handleFlightArrive}
        onAutoRideArrive={handleAutoRideArrive}
        onDeliveryTimerTick={handleDeliveryTimerTick}
        onDeliveryTimeout={handleDeliveryTimeout}
        onSafetyTip={showToast}
        onSpaceAction={handleSpaceAction}
        onToggleArrowKey={handleToggleArrow}
        onHonkKey={handleHonkHorn}
        onSideJobKey={handleStartSideJob}
        onRadioCycleKey={() => {
          if (playerRef.current.drivingVehicleUid || playerRef.current.passengerVehicleUid) {
            cycleRadioChannel();
            playSFX('coin', stateRef.current.soundOn);
          }
        }}
        onNetSyncTick={handleFastNetSyncTick}
        specialNpcsRef={specialNpcsRef}
        worldEnvRef={worldEnvRef}
        petPosRef={petPosRef}
        policeHintRef={policeHintRef}
        rivalTreasureRef={rivalTreasureRef}
        parkingAlertRef={parkingAlertRef}
        sprintBoostRef={sprintBoostRef}
        onJobSkillKey={handleUseJobSkill}
        onParkingAlertChange={(a) => setParkingAlertUi({ ...a })}
        onRivalStoleChest={() => showToast('😅 哎呀！小偵探對手阿朗搶先開走街頭寶箱了，下次衝快一點！')}
        cameraPresetCycleRef={cameraPresetCycleRef}
        onCameraPresetChange={(preset) => {
          setCameraPreset(preset);
          showToast(`🎥 已切換 3D 視角：${CAMERA_PRESETS[preset].label}`);
        }}
      />

      <CityRadioBar
        visible={(Boolean(drivingLabel) || isPassengerUi) && !showWelcome && modal.type === 'none'}
        state={state}
        robbers={robbersRef.current}
        onSetChannel={(ch) => {
          setRadioChannel(ch);
          playSFX('coin', state.soundOn);
        }}
      />

      <HUD
        state={state}
        currentDistrict={currentDistrict}
        activeMission={activeMission}
        activeSideJob={activeSideJob}
        streetRace={streetRaceUi}
        lostItem={lostItemUi}
        nearbyPrompt={nearbyPrompt}
        drivingLabel={drivingLabel}
        drivingCategory={drivingCategory}
        drivingFuel={drivingFuel}
        drivingHp={drivingHp}
        drivingCanSideJob={drivingCanSideJob}
        isPassenger={isPassengerUi}
        jailedRobbers={jailedRobbers}
        autoRide={autoRideUi}
        reviewCount={reviewChars.length}
        toastText={toastText}
        mpMode={mpMode}
        peerStatus={peerStatus}
        roomCode={roomCode}
        partnerConnected={partnerConnected}
        cameraPresetLabel={CAMERA_PRESETS[cameraPreset].label}
        skillCooldownSec={skillCooldownSec}
        dayTime={dayTimeUi}
        weather={weatherUi}
        sprintBoostSec={sprintBoostUi}
        parkingAlert={parkingAlertUi}
        sixthSenseActive={sixthSenseActive}
        miniMapCanvasRef={miniMapCanvasRef}
        dpadRef={dpadRef}
        onCycleCameraPreset={() => {
          cameraPresetCycleRef.current?.();
        }}
        onUseJobSkill={handleUseJobSkill}
        onOpenPassport={() => setModal({ type: 'passport' })}
        onOpenCivicProjects={() => setModal({ type: 'civic_projects' })}
        onActionPress={handleSpaceAction}
        onStartSideJob={handleStartSideJob}
        onHonkHorn={handleHonkHorn}
        onSendQuickChat={handleSendQuickChat}
        onUseHourglass={handleUseHourglass}
        onOpenInspectorQuiz={() => setModal({ type: 'inspector_quiz' })}
        onReplayMissionVoice={() => {
          if (activeMission) speakCantonese(activeMission.speakBrief, state.soundOn);
        }}
        onCancelMission={() => {
          setActiveMission(null);
          showToast('📋 已取消目前任務，可隨時向其他 NPC 接取新任務！');
        }}
        onToggleArrow={handleToggleArrow}
        onBankHint={() => {
          playSFX('coin', state.soundOn);
          showToast('🏦 存提款與夥伴轉帳請親自前往「市政廣場・香港銀行」或各區街口「ATM 提款機」（看小地圖綠點）！');
        }}
        onOpenGarage={() => setModal({ type: 'garage' })}
        onOpenCareer={() => setModal({ type: 'career' })}
        onOpenWardrobe={() => setModal({ type: 'wardrobe' })}
        onOpenPokedex={() => setModal({ type: 'pokedex' })}
        onStartReview={handleStartReview}
        onToggleSound={() => {
          const next = !stateRef.current.soundOn;
          toggleSound();
          showToast(next ? '🔊 已開啟語音與音效' : '🔇 已靜音');
        }}
        onToggleVoiceLang={handleToggleVoiceLang}
        onOpenParent={() => setModal({ type: 'parent' })}
      />

      {showWelcome && (
        <WelcomeModal
          mpMode={mpMode}
          peerStatus={peerStatus}
          peerDetail={peerDetail}
          roomCode={roomCode}
          voiceLang={state.voiceLang}
          initialInviteCode={initialInviteCode}
          onSelectSolo={handleSelectSolo}
          onCreateHostRoom={handleCreateHostRoom}
          onJoinRoom={handleJoinRoom}
          onSetVoiceLang={handleSetVoiceLang}
          onStart={handleStartGame}
          onEnterEuropeMode={() => setEuropeModeActive(true)}
        />
      )}

      {modal.type === 'airport' && (
        <AirportModal
          fromBuildingId={modal.fromBuildingId}
          state={state}
          onFly={handleFlyAirport}
          onClose={closeModal}
        />
      )}

      {modal.type === 'auto_shop' && (
        <AutoShopModal
          state={state}
          activeVehicle={activeVehicleObj}
          onRepair={(cost) => {
            if (!spendCoins(cost) || !activeVehicleObj) return;
            activeVehicleObj.hp = 100;
            activeVehicleObj.fuel = 100;
            setDrivingHp(100);
            setDrivingFuel(100);
            playSFX('win', state.soundOn);
          }}
          onRepaint={(typeId, hex, cost) => {
            if (!spendCoins(cost)) return;
            applyVehicleCustom(typeId, { bodyColor: hex });
            const nextCustom = {
              ...(stateRef.current.vehicleCustoms[typeId] ?? { speedLevel: 0, hornSound: 'classic' as const }),
              bodyColor: hex,
            };
            for (const v of vehiclesRef.current) {
              if (v.typeId === typeId) {
                v.custom = nextCustom;
                v.dirtyUntil = performance.now() + 1500;
              }
            }
            if (mpModeRef.current === 'guest' && partnerConnected) {
              peerClientRef.current?.send({
                type: 'vehicle_req',
                action: 'customize',
                uid: activeVehicleObj?.uid ?? '',
                typeId,
                custom: nextCustom,
              });
            } else if (mpModeRef.current === 'host' && partnerConnected) {
              peerClientRef.current?.sendReliable({
                type: 'world_full',
                robbers: serializeRobbersCompact(robbersRef.current),
                vehicles: serializeAllVehiclesFull(vehiclesRef.current),
              });
            }
            if (stateRef.current.whistleStars > 0) {
              clearWhistleStars();
              inspectorRef.current.active = false;
              inspectorRef.current.units = [];
            }
            playSFX('magic', state.soundOn);
          }}
          onUpgradeSpeed={(typeId, cost) => {
            if (!spendCoins(cost)) return;
            applyVehicleCustom(typeId, { speedLevel: 1 });
            for (const v of vehiclesRef.current) {
              if (v.typeId === typeId) {
                v.custom = { ...(v.custom ?? { speedLevel: 0, hornSound: 'classic' }), speedLevel: 1 };
                v.dirtyUntil = performance.now() + 1500;
              }
            }
            playSFX('win', state.soundOn);
          }}
          onSetHorn={(typeId, horn: HornSoundId, cost) => {
            if (cost > 0 && !spendCoins(cost)) return;
            applyVehicleCustom(typeId, { hornSound: horn });
            for (const v of vehiclesRef.current) {
              if (v.typeId === typeId) {
                v.custom = { ...(v.custom ?? { speedLevel: 0, hornSound: 'classic' }), hornSound: horn };
                v.dirtyUntil = performance.now() + 1500;
              }
            }
          }}
          onClose={closeModal}
        />
      )}

      {modal.type === 'stationery_shop' && (
        <StationeryModal state={state} onBuy={buyStationery} onClose={closeModal} />
      )}

      {modal.type === 'shop_manage' && (
        <ShopManageModal
          buildingId={modal.buildingId}
          state={state}
          onBuyShop={buyShop}
          onUpgradeShop={upgradeShop}
          onCollectRent={collectShopRent}
          onEnterNormalShop={(bid) => {
            closeModal();
            openNormalShopContent(bid);
          }}
          onClose={closeModal}
        />
      )}

      {(modal.type === 'sidejob_fire' ||
        modal.type === 'sidejob_ambulance' ||
        modal.type === 'sidejob_icecream') && (
        <SideJobModal
          mode={
            modal.type === 'sidejob_fire'
              ? 'fire'
              : modal.type === 'sidejob_ambulance'
                ? 'ambulance'
                : 'icecream'
          }
          buildingName={modal.type === 'sidejob_fire' ? modal.buildingName : undefined}
          patientName={modal.type === 'sidejob_ambulance' ? modal.patientName : undefined}
          symptom={modal.type === 'sidejob_ambulance' ? modal.symptom : undefined}
          correctClinic={modal.type === 'sidejob_ambulance' ? modal.correctClinic : undefined}
          streak={modal.streak}
          state={state}
          onUseItem={useStationery}
          onComplete={handleCompleteSideJob}
          onCancel={() => {
            setActiveSideJob(null);
            closeModal();
          }}
        />
      )}

      {modal.type === 'inspector_quiz' && (
        <InspectorQuizModal
          whistleStars={state.whistleStars}
          soundOn={state.soundOn}
          onPass={() => {
            clearWhistleStars();
            inspectorRef.current.active = false;
            inspectorRef.current.units = [];
            closeModal();
            showToast('🎉 禮貌督察 3 題全對！免罰單直接消除全部哨子星放行！');
          }}
          onFail={() => {
            clearWhistleStars();
            inspectorRef.current.active = false;
            inspectorRef.current.units = [];
            const isPolice = stateRef.current.career === 'police';
            const fine = Math.min(stateRef.current.coins, isPolice ? 40 : 20);
            if (fine > 0) spendCoins(fine);
            closeModal();
            showToast(
              isPolice
                ? `🚔 警察知法犯法加倍罰款！繳交雙倍交通安全費 ${fine} 🪙 後已消除哨子星！`
                : `📝 時間到了！繳交交通安全宣導費 ${fine} 🪙 後已消除哨子星！`
            );
          }}
        />
      )}

      {modal.type === 'graffiti_clean' && (
        <GraffitiCleanModal
          graffiti={modal.graffiti}
          soundOn={state.soundOn}
          onCleaned={handleGraffitiCleaned}
          onClose={closeModal}
        />
      )}

      {modal.type === 'arrest_quiz' && (
        <ArrestQuizModal
          robberName={modal.robberName}
          question={modal.question}
          soundOn={state.soundOn}
          onArrestSuccess={() => handleArrestSuccess(modal.robberId, modal.robberName)}
          onArrestFailed={() => handleArrestFailed(modal.robberId, modal.robberName)}
          onRecordMastery={recordMastery}
        />
      )}

      {modal.type === 'house' && activeHouseDef && (
        <HouseModal
          house={activeHouseDef}
          state={state}
          remotePlayer={remotePlayerRef.current}
          onBuyHouse={buyHouse}
          onBuyHouseUpgrade={buyHouseUpgrade}
          onRooftopGardenBonus={() => addCoins(10)}
          onRestAtHome={restAtHome}
          onOpenHelipad={() => setModal({ type: 'helipad' })}
          onSaveVehicleToSlot={handleSaveVehicleToHouseSlot}
          onToast={showToast}
          onClose={closeModal}
        />
      )}

      {modal.type === 'clothing_shop' && (
        <ClothingShopModal
          state={state}
          onBuyUniform={buyUniform}
          onOpenWardrobe={() => setModal({ type: 'wardrobe' })}
          onToast={showToast}
          onClose={closeModal}
        />
      )}

      {modal.type === 'transit_stop' && (
        <TransitStopModal
          currentStopId={modal.stopId}
          mode={modal.mode}
          coins={state.coins}
          career={state.career}
          soundOn={state.soundOn}
          onSelectDestination={handleStartAutoRide}
          onToast={showToast}
          onClose={closeModal}
        />
      )}

      {modal.type === 'typo_fix' && (
        <TypoFixModal
          target={modal.target}
          soundOn={state.soundOn}
          onFixed={handleTypoFixed}
          onRecordMastery={recordMastery}
          onClose={closeModal}
        />
      )}

      {modal.type === 'radical_assemble' && (
        <RadicalAssembleModal
          mission={modal.mission}
          soundOn={state.soundOn}
          onComplete={() =>
            finishActiveMission(
              `🧩 成功找回並拼裝「${modal.mission.radicalTargetChar}」字招牌！`
            )
          }
          onClose={closeModal}
        />
      )}

      {modal.type === 'quiz' && (
        <QuizModal
          title={modal.title}
          bg={modal.bg}
          questions={modal.questions}
          mode={modal.mode}
          soundOn={state.soundOn}
          inventory={state.inventory}
          onUseItem={useStationery}
          onSpamWrongPenalty={handleSpamWrongPenalty}
          onRecordMastery={recordMastery}
          onCompleteStudy={(title, isPerfect) => {
            const summary = completeReward(
              `${title}完成！`,
              'quiz',
              isPerfect ? 36 : 24,
              2,
              undefined,
              isPerfect ? '🌟 全對完美通關！獲得 +50% 額外金幣獎賞' : undefined
            );
            playSFX('win', state.soundOn);
            setModal({ type: 'mission_complete', summary });
          }}
          onCompleteFun={(coinsWon) => addCoins(coinsWon)}
          onClose={closeModal}
        />
      )}

      {modal.type === 'mission_complete' && (
        <MissionCompleteModal
          summary={modal.summary}
          onOpenGarage={() => setModal({ type: 'garage' })}
          onClose={closeModal}
        />
      )}

      {modal.type === 'restaurant' && activeRestaurantBuilding && (
        <RestaurantModal
          building={activeRestaurantBuilding}
          state={state}
          onEatFood={eatFood}
          onClaimFreeBiscuit={claimFreeBiscuit}
          onOpenShopManage={() =>
            setModal({ type: 'shop_manage', buildingId: activeRestaurantBuilding.id })
          }
          onToast={showToast}
          onClose={closeModal}
        />
      )}

      {modal.type === 'interior' && (
        <InteriorLayerModal
          scene={modal.scene}
          entryBuildingId={modal.entryBuildingId}
          state={state}
          jailedRobbers={jailedRobbers}
          onTeleport={(tx, ty, label, fee, takeVehicle) => {
            if (fee > 0 && !spendCoins(fee)) {
              playSFX('bonk', stateRef.current.soundOn);
              showToast(`🪙 現金不足 ${fee} 金幣！可先前往香港銀行或 ATM 提款！`);
              return;
            }
            if (takeVehicle && playerRef.current.drivingVehicleUid) {
              const veh = vehiclesRef.current.find(
                (v) => v.uid === playerRef.current.drivingVehicleUid
              );
              if (veh && veh.category === 'land') {
                veh.x = tx;
                veh.y = ty;
                veh.speed = 0;
                veh.dirtyUntil = performance.now() + 1400;
              }
            } else if (playerRef.current.drivingVehicleUid) {
              // Stepping into MTR leaves vehicle behind safely
              const veh = vehiclesRef.current.find(
                (v) => v.uid === playerRef.current.drivingVehicleUid
              );
              if (veh) {
                veh.speed = 0;
                veh.driverId = null;
                veh.dirtyUntil = performance.now() + 1400;
              }
              playerRef.current.drivingVehicleUid = null;
              setDrivingLabel(null);
              setDrivingCategory(null);
              setDrivingFuel(null);
              setDrivingHp(null);
              setDrivingCanSideJob(false);
            }
            playerRef.current.x = tx;
            playerRef.current.y = ty;
            playerRef.current.targetX = null;
            playerRef.current.targetY = null;
            playSFX('magic', stateRef.current.soundOn);
            showToast(`✨ 已抵達「${label}」${fee > 0 ? `（扣除 🪙 ${fee}）` : '（免費！）'}！`);
          }}
          onOpenBank={() => setModal({ type: 'bank', sourceName: '商場 ATM 提款機' })}
          onOpenClothing={() => setModal({ type: 'clothing_shop' })}
          onOpenStationery={() => setModal({ type: 'stationery_shop' })}
          onOpenGacha={() => setModal({ type: 'gacha' })}
          onOpenPetShop={() => setModal({ type: 'pet_shop' })}
          onEatFood={eatFood}
          onToast={showToast}
          onClose={closeModal}
        />
      )}

      {modal.type === 'civic_projects' && (
        <CivicProjectsModal
          state={state}
          onFundProject={(id, cost) => {
            const res = fundCivicProject(id, cost);
            if (res === 'bought' && partnerConnected) {
              peerClientRef.current?.sendReliable({
                type: 'civic_sync',
                projects: stateRef.current.civicProjects,
                schoolStage: stateRef.current.schoolStage,
              });
            }
            return res;
          }}
          onCollectBridgeDividend={collectBridgeDividend}
          onOpenSchoolDonate={() => setModal({ type: 'school_donate' })}
          onToast={showToast}
          onClose={closeModal}
        />
      )}

      {modal.type === 'ferry' && (
        <FerryModal
          currentBuildingId={modal.fromBuildingId}
          coins={state.coins}
          career={state.career}
          onTakeFerry={handleTakeFerry}
          onClose={closeModal}
        />
      )}

      {modal.type === 'school_donate' && (
        <SchoolDonateModal
          coins={state.coins}
          schoolStage={state.schoolStage ?? 0}
          onDonate={(st) => {
            const res = donateSchoolExpansion(st.stage, st.cost);
            if (res === 'bought') {
              playSFX('win', stateRef.current.soundOn);
              showToast(
                `🏫 感謝捐款擴建母校「油蔴地天主教小學」——「${st.name}」永久落成！中文答題金幣永久 +${st.quizMultiplierBonusPct}%！`
              );
              speakCantonese(`母校油蔴地天主教小學${st.name}正式落成！答對中文題目金幣大幅增加！`, stateRef.current.soundOn);
              if (partnerConnected) {
                peerClientRef.current?.sendReliable({
                  type: 'civic_sync',
                  projects: stateRef.current.civicProjects,
                  schoolStage: stateRef.current.schoolStage,
                });
              }
            } else if (res === 'insufficient') {
              playSFX('bonk', stateRef.current.soundOn);
              showToast(`🪙 隨身現金不足 🪙 ${st.cost}！請先到香港銀行或 ATM 提款！`);
            }
          }}
          onClose={closeModal}
        />
      )}

      {modal.type === 'helipad' && (
        <HelipadModal
          coins={state.coins}
          career={state.career}
          ownsPeakVilla={state.ownedHouses.includes('house_peak_villa')}
          onFlyHelicopter={handleFlyHelicopter}
          onClose={closeModal}
        />
      )}

      {modal.type === 'pet_shop' && (
        <PetShopModal
          state={state}
          onBuyPet={buyPet}
          onEquipPet={equipPet}
          onFeedPet={feedPet}
          onBuyCollar={buyPetCollar}
          onToast={showToast}
          onClose={closeModal}
        />
      )}

      {modal.type === 'gacha' && (
        <GachaModal
          state={state}
          onPull={pullGacha}
          onRedeemShard={redeemGachaShard}
          onSetTrail={setActiveTrail}
          onToast={showToast}
          onClose={closeModal}
        />
      )}

      {modal.type === 'passport' && (
        <PassportModal state={state} onClose={closeModal} />
      )}

      {modal.type === 'special_npc' && (
        <SpecialNpcModal
          npcKind={modal.npcKind}
          npcName={modal.npcName}
          extra={modal.extra}
          state={state}
          onSuccessReward={(coins, msg, streak, chefBoost) => {
            if (coins > 0) addCoins(coins);
            if (streak !== undefined) updateRiddleBestStreak(streak);
            if (chefBoost) {
              setStamina(Math.min(100, stateRef.current.stamina + 45));
              sprintBoostRef.current = 10;
              setSprintBoostUi(10);
              if (partnerConnected) {
                peerClientRef.current?.send({
                  type: 'skill_fx',
                  skill: 'chef_boost',
                  fromName: mpModeRef.current === 'host' ? '房主大廚' : '夥伴大廚',
                });
              }
            }
            if (modal.npcKind === 'traffic_warden') {
              parkingAlertRef.current.active = false;
              setParkingAlertUi({ ...parkingAlertRef.current });
            }
            const targetNpc = specialNpcsRef.current.find((n) => n.id === modal.npcId);
            if (targetNpc) {
              targetNpc.cooldownSec = 20;
              if (targetNpc.kind === 'stray_pet' && mpModeRef.current !== 'guest') {
                relocateStrayPet(targetNpc, specialNpcsRef.current);
              }
            }
            showToast(msg);
            closeModal();
          }}
          onCancel={closeModal}
        />
      )}

      {modal.type === 'bank' && (
        <BankModal
          sourceName={modal.sourceName}
          state={state}
          partnerConnected={partnerConnected}
          partnerName={remotePlayerRef.current.name}
          onDeposit={depositBank}
          onWithdraw={withdrawBank}
          onTransferToPartner={handleTransferToPartner}
          onToast={showToast}
          onClose={closeModal}
        />
      )}

      {modal.type === 'dogman_quiz' && (
        <DogManQuizModal
          state={state}
          onFinishRound={(res) => {
            recordDogManRound(res.coinsEarned, res.correctCount, res.questionIds);
            const trophyNames = res.newlyUnlockedTrophies
              .map((t) => `${t.icon} ${t.name}`)
              .join('、');
            if (trophyNames) {
              showToast(
                `🐶 Dog Man 問答完成！獲得 +🪙 ${res.coinsEarned}，並解鎖新獎盃：${trophyNames}（可回家展示）！`
              );
            } else {
              showToast(
                `🐶 Dog Man 問答完成！答對 ${res.correctCount}/10 題，獲得 +🪙 ${res.coinsEarned}！`
              );
            }
          }}
          onClose={closeModal}
        />
      )}

      {modal.type === 'bank_crisis' && (
        <BankCrisisModal
          crisisKind={modal.crisisKind}
          pendingLost={modal.pendingLost}
          wipedAll={modal.wipedAll}
          bankBalance={modal.bankBalance}
          question={modal.question}
          soundOn={state.soundOn}
          onResolve={(saved) => {
            resolveBankCrisis(modal.crisisKind, modal.pendingLost, saved);
            if (saved) {
              showToast(
                modal.crisisKind === 'cyber_attack'
                  ? `🛡️ 成功答對中文題，攔截駭客網絡攻擊！銀行存款 🪙 ${modal.bankBalance} 毫髮無損！`
                  : `🛡️ 成功答對中文題，緊急撤資避開銀行倒閉風暴！存款 🪙 ${modal.bankBalance} 全數保住！`
              );
            } else {
              const rem = Math.max(0, modal.bankBalance - modal.pendingLost);
              showToast(
                modal.crisisKind === 'cyber_attack'
                  ? `💻 答錯題目！銀行遭駭客入侵損失 🪙 ${modal.pendingLost}，目前存款結餘 🪙 ${rem}。`
                  : `💥 答錯題目！銀行倒閉風暴導致損失 🪙 ${modal.pendingLost}，目前存款結餘 🪙 ${rem}。`
              );
            }
          }}
          onClose={closeModal}
        />
      )}

      {modal.type === 'robber_defense' && (
        <RobberDefenseModal
          robberName={modal.robberName}
          whileDriving={modal.whileDriving}
          currentCoins={state.coins}
          question={modal.question}
          soundOn={state.soundOn}
          onResolve={(saved) => {
            playerRef.current.robberImmunitySec = 5.5;
            if (saved) {
              recordMastery(modal.question.trackChar, true, 2200);
              showToast(
                `🛡️ 防盜成功！答對中文題嚇退「${modal.robberName}」，隨身現金 🪙 ${stateRef.current.coins} 毫髮無損！`
              );
              return { lost: 0, pouchProtected: false };
            }
            recordMastery(modal.question.trackChar, false, 2200);
            const res = applyRobberSnatch();
            const pouchNote = res.pouchProtected ? '（🛡️ 防盜腰包幫你保住一半現金！）' : '';
            showToast(
              modal.whileDriving
                ? `💰 答錯了！開車也被小偷摸走 🪙 ${res.lost}${pouchNote}，快去香港銀行或 ATM 存錢！`
                : `💰 答錯了！被「${modal.robberName}」偷走 🪙 ${res.lost}${pouchNote}，快去香港銀行或 ATM 存錢！`
            );
            return res;
          }}
          onClose={() => {
            playerRef.current.robberImmunitySec = 5.5;
            closeModal();
          }}
        />
      )}

      {modal.type === 'canada_match' && (
        <CanadaMatchModal
          soundOn={state.soundOn}
          onFinishRound={(res) => {
            addCoins(res.coinsEarned);
            showToast(
              `🍁 加拿大城市配對完成！答對 ${res.correctCount}/10 題，獲得 +🪙 ${res.coinsEarned}！`
            );
          }}
          onClose={closeModal}
        />
      )}

      {modal.type === 'venetian_prime' && (
        <VenetianPrimeModal
          soundOn={state.soundOn}
          onFinishRound={(res) => {
            addCoins(res.coinsEarned);
            showToast(
              `🏛️ 威尼斯人質數挑戰完成！答對 ${res.correctCount}/10 題，獲得 +🪙 ${res.coinsEarned}！`
            );
          }}
          onClose={closeModal}
        />
      )}

      {modal.type === 'garage' && (
        <VehicleShopModal
          state={state}
          onUnlockVehicle={(id, price) => {
            const res = unlockVehicle(id, price);
            if (res === 'bought' && checkCollectorTitle()) {
              showToast('👑 恭喜集齊 5 大香港典藏載具！榮獲「香港典藏車神」稱號並獎勵 +300 🪙！');
            }
            return res;
          }}
          onSummonVehicle={handleSummonVehicle}
          onToast={showToast}
          onClose={closeModal}
        />
      )}

      {modal.type === 'career' && (
        <CareerModal
          state={state}
          onSelectCareer={selectCareer}
          onToast={showToast}
          onClose={closeModal}
        />
      )}

      {modal.type === 'wardrobe' && (
        <WardrobeModal
          state={state}
          onBuyOrEquip={buyOrEquipWardrobe}
          onToast={showToast}
          onClose={closeModal}
        />
      )}

      {modal.type === 'pokedex' && (
        <PokedexModal
          state={state}
          reviewCount={reviewChars.length}
          onStartReview={handleStartReview}
          onClose={closeModal}
        />
      )}

      {modal.type === 'parent' && (
        <ParentSettingsModal
          state={state}
          onChangeGrade={(g) => setGradeLevel(g)}
          onSetVoiceLang={handleSetVoiceLang}
          onSetFestival={setFestivalMode}
          onSetEnvPreview={(dt, w) => {
            worldEnvRef.current.dayTime = dt;
            worldEnvRef.current.weather = w;
            setDayTimeUi(dt);
            setWeatherUi(w);
            handleCheckNewDayDawn(dt);
            if (w === 't3_rain') {
              worldEnvRef.current.rainCards = RAIN_WORD_POOL.slice(0, 4).map((rw, idx) => ({
                id: `rain_prev_${Date.now()}_${idx}`,
                label: `${rw.char}・${rw.word}`,
                icon: '🌈',
                char: rw.char,
                word: rw.word,
                x: 520 + idx * 540,
                y: 520 + (idx % 2) * 520,
                collected: false,
              }));
            } else {
              worldEnvRef.current.rainCards = [];
            }
          }}
          onSetWhistleStars={(lvl) => {
            setWhistleStars(lvl);
            if (lvl <= 0) {
              inspectorRef.current.active = false;
              inspectorRef.current.units = [];
            }
          }}
          onToggleArrow={handleToggleArrow}
          onToggleUnlockAllCareers={toggleUnlockAllCareers}
          onToggleDpad={toggleDpad}
          onToggleSound={() => {
            const next = !stateRef.current.soundOn;
            toggleSound();
            showToast(next ? '🔊 已開啟語音與音效' : '🔇 已靜音');
          }}
          onResetSave={() => {
            resetSave();
            setActiveMission(null);
            setActiveSideJob(null);
            inspectorRef.current.active = false;
            inspectorRef.current.units = [];
            playerRef.current.x = 420;
            playerRef.current.y = 440;
            playerRef.current.drivingVehicleUid = null;
            playerRef.current.passengerVehicleUid = null;
            setIsPassengerUi(false);
            setDrivingLabel(null);
            setDrivingCategory(null);
            setDrivingFuel(null);
            setDrivingHp(null);
            setDrivingCanSideJob(false);
            vehiclesRef.current = createInitialParkedVehicles();
            robbersRef.current = createRobbers();
            setJailedRobbers([]);
          }}
          onToast={showToast}
          onClose={closeModal}
        />
      )}
    </main>
  );
}
