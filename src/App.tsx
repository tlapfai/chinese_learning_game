import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CITY_ATMS,
  CITY_BUILDINGS,
  CITY_HOUSES,
  CITY_NPCS,
  DISTRICTS,
  getBuildingById,
  getHouseById,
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
  buildRoadRoute,
  collidesWithWorldObstacle,
  createInspector,
  createRobbers,
  findOwnedHouseParkingAt,
} from './engine/openWorldEngine';
import { buildFlagQuiz, buildReviewQuiz, buildStandardQuiz } from './engine/quizEngine';
import { useGameStore } from './store/useGameStore';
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
  NearbyPrompt,
  PlayerState,
  RobberEntity,
  SavedHouseVehicle,
  StreetRaceState,
  TransitStopDef,
  VehicleTypeId,
  WorldVehicle,
} from './types/game';
import { AirportModal } from './components/AirportModal';
import { ArrestQuizModal } from './components/ArrestQuizModal';
import { AutoShopModal } from './components/AutoShopModal';
import { BankModal } from './components/BankModal';
import { CareerModal } from './components/CareerModal';
import { CityRadioBar } from './components/CityRadioBar';
import { ClothingShopModal } from './components/ClothingShopModal';
import { GameCanvas } from './components/GameCanvas';
import { GraffitiCleanModal } from './components/GraffitiCleanModal';
import { HouseModal } from './components/HouseModal';
import { HUD, type DpadState } from './components/HUD';
import { InspectorQuizModal } from './components/InspectorQuizModal';
import { MissionCompleteModal } from './components/MissionCompleteModal';
import { ParentSettingsModal } from './components/ParentSettingsModal';
import { PokedexModal } from './components/PokedexModal';
import { QuizModal } from './components/QuizModal';
import { RadicalAssembleModal } from './components/RadicalAssembleModal';
import { RestaurantModal } from './components/RestaurantModal';
import { ShopManageModal } from './components/ShopManageModal';
import { SideJobModal } from './components/SideJobModal';
import { StationeryModal } from './components/StationeryModal';
import { TransitStopModal } from './components/TransitStopModal';
import { TypoFixModal } from './components/TypoFixModal';
import { VehicleShopModal } from './components/VehicleShopModal';
import { WardrobeModal } from './components/WardrobeModal';
import { WelcomeModal } from './components/WelcomeModal';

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
      angle: 0,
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
    setRadioChannel,
    cycleRadioChannel,
    rotateFlashSale,
    selectCareer,
    buyOrEquipWardrobe,
    unlockVehicle,
    recordMastery,
    completeReward,
    toggleSound,
    toggleDpad,
    toggleUnlockAllCareers,
    resetSave,
  } = useGameStore();

  const [showWelcome, setShowWelcome] = useState(true);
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
  const [jailedRobbers, setJailedRobbers] = useState<JailedRobberStatus[]>([]);
  const [toastText, setToastText] = useState<string | null>(null);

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
  const dpadRef = useRef<DpadState>({ up: false, down: false, left: false, right: false });
  const vehiclesRef = useRef<WorldVehicle[]>(
    buildInitialVehiclesWithHouseSaves(state.savedHouseVehicles)
  );
  const robbersRef = useRef<RobberEntity[]>(createRobbers());
  const inspectorRef = useRef<InspectorEntity>(createInspector());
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
    robberImmunitySec: 4,
    safetyTipCooldown: 0,
    recklessCount: 0,
  });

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

  useEffect(() => {
    const unlock = () => unlockAudioForMobile();
    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, []);

  // Periodic GTA Phone Booth ringing + Shop passive dividends + Flash sale rotation + Street random encounters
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

  const closeModal = useCallback(() => {
    stopSpeech();
    setModal({ type: 'none' });
  }, []);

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
          ? '🎓 高年級挑戰模式！看彌敦道、櫻桃街、青衣島招牌展開冒險吧！'
          : '🏙️ 歡迎來到香港海陸沙盒世界！收購店鋪、開公務車副業、飛往青衣島吧！'
      );
      speakCantonese('歡迎嚟到城市文字大冒險！香港街區同青衣島任你自由探索！', stateRef.current.soundOn);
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
            x: playerRef.current.x + 52,
            y: playerRef.current.y,
            angle: 0,
            speed: 0,
            fuel: 100,
            hp: 100,
            jumpZ: 0,
            jumpVelZ: 0,
            district: currentDistrict,
            spawnX: playerRef.current.x + 52,
            spawnY: playerRef.current.y,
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
      const summary = completeReward(
        m.title,
        m.type,
        m.rewardCoins,
        m.rewardStars,
        m.id,
        bonusNote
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

  // ===== STAGE 2: VEHICLE SIDE-JOBS (FIRE / AMBULANCE / ICE CREAM) =====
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
          targetName: '市立醫院',
          patientName: p.patientName,
          symptom: p.symptom,
          correctClinic: p.correctClinic,
          prompt: `已接載「${p.patientName}」：「${p.symptom}」快送去市立醫院分診！`,
        });
        showToast(`🚑 救護副業！病患「${p.patientName}」上車，快送往「市立醫院」！`);
        speakCantonese(`救護任務！病患話${p.symptom}，快送去市立醫院！`, stateRef.current.soundOn);
      } else {
        setActiveSideJob({
          kind: 'icecream',
          streak,
          targetBuildingId: 'community_park',
          targetName: '櫻桃街公園／陽光小學',
          prompt: '開到櫻桃街公園或陽光小學附近，按 H 鍵鳴喇叭吸引路人排隊點單！',
        });
        showToast('🍦 冰淇淋車開工！開到櫻桃街公園或陽光小學旁按 H 鍵（或點喇叭）就能出餐！');
        speakCantonese('冰淇淋車開工喇！去櫻桃街公園或者陽光小學撳喇叭吸引客人啦！', stateRef.current.soundOn);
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
      // Allow opening ice cream customer queue immediately!
      const streak = activeSideJobRef.current?.kind === 'icecream' ? activeSideJobRef.current.streak : 0;
      setModal({ type: 'sidejob_icecream', streak });
      return;
    }
    assignNextSideJob(spec.sideJobKind, activeSideJobRef.current?.kind === spec.sideJobKind ? activeSideJobRef.current.streak : 0);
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
      showToast('🍦 叮噹！開近「櫻桃街公園」或「陽光小學」按喇叭就能吸引小朋友排隊買雪糕！');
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

  // ===== STAGE 2: GOLDEN RADICALS, STUNTS, INSPECTOR, STREET RACE, FLIGHT =====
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
    const stars = addWhistleStar(1);
    playSFX('alarm', stateRef.current.soundOn);
    showToast(
      `🔔 連續擦撞障礙物！禮貌督察亮起 ${stars} 顆哨子星！可甩開追捕、噴漆換色或點右上角停車考題消星！`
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
      const fromId = destBuildingId === 'airport_island' ? 'airport_main' : 'airport_island';
      const fromBld = getBuildingById(fromId);
      const destBld = getBuildingById(destBuildingId);
      if (!fromBld || !destBld) return;

      closeModal();
      playerRef.current.drivingVehicleUid = null;
      setDrivingLabel(null);
      setDrivingCategory(null);
      setDrivingFuel(null);
      setDrivingHp(null);
      setDrivingCanSideJob(false);

      flightAnimRef.current = {
        active: true,
        fromName: fromBld.name,
        toName: destBld.name,
        destBuildingId,
        startX: fromBld.doorX,
        startY: fromBld.doorY,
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

  const handleFlightArrive = useCallback(() => {
    const destBld = getBuildingById(flightAnimRef.current.destBuildingId);
    if (destBld) {
      playerRef.current.x = destBld.doorX;
      playerRef.current.y = destBld.doorY;
      playSFX('win', stateRef.current.soundOn);
      showToast(`🛬 平安降落「${destBld.name}」！祝你探險愉快！`);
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
    (robber: RobberEntity) => {
      playerRef.current.robberImmunitySec = 6.5;
      const res = applyRobberSnatch();
      playSFX('alarm', stateRef.current.soundOn);
      if (res.lost > 0) {
        showToast(
          `💰 哎呀！被${robber.name}搶走了 🪙 ${res.lost}！記得去「香港銀行」或街口「ATM」存錢，或換警察制服抓捕他！`
        );
        speakCantonese(
          `哎呀！被條紋衣小偷搶走咗${res.lost}個金幣！快去香港銀行或者ATM存錢！`,
          stateRef.current.soundOn
        );
      } else {
        showToast(`😄 ${robber.name}翻了翻口袋發現你身上沒有現金，只好空手溜走了！`);
      }
    },
    [applyRobberSnatch, stateRef, showToast]
  );

  const handlePoliceCatchRobber = useCallback(
    (robber: RobberEntity) => {
      if (robber.jailedSec > 0) return;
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
      const robber = robbersRef.current.find((r) => r.id === robberId);
      if (robber) {
        robber.jailedSec = 120; // EXACTLY 2 MINUTES in Police Station Prison Cell!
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
      const summary = completeReward(
        `🚔 成功逮捕「${robberName}」！`,
        'arrest',
        45,
        1,
        undefined,
        '🔒 已押入警察局監獄關押整整 2 分鐘！走去警察局就能看見他在牢房裡喔！'
      );
      setModal({ type: 'mission_complete', summary });
    },
    [completeReward]
  );

  const handleArrestFailed = useCallback(
    (robberId: string, robberName: string) => {
      closeModal();
      const robber = robbersRef.current.find((r) => r.id === robberId);
      if (robber) {
        robber.cooldown = 4.5;
        robber.patrolIdx = (robber.patrolIdx + 2) % robber.patrol.length;
        robber.x = Math.min(2620, Math.max(180, robber.x + 110));
        robber.taunt = '哈哈答錯了，我先溜囉！';
        robber.tauntTimer = 3.2;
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
        angle: 0,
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
      };
      if (existingIdx >= 0) vehiclesRef.current[existingIdx] = parked;
      else vehiclesRef.current.push(parked);
    },
    [saveVehicleToHouse, stateRef]
  );

  const openNormalShopContent = useCallback((buildingId: string) => {
    const b = getBuildingById(buildingId);
    if (!b) return;
    if (b.menu && b.menu.length > 0) {
      setModal({ type: 'restaurant', buildingId: b.id });
    } else if (b.quizBankKey) {
      setModal({
        type: 'quiz',
        title: `${b.name}・中文挑戰站`,
        bg: 'bg-indigo-600',
        questions: buildStandardQuiz(b.quizBankKey, 6),
        mode: 'study',
      });
    }
  }, []);

  const handleOpenBuilding = useCallback(
    (buildingId: string) => {
      const b = getBuildingById(buildingId);
      if (!b) return;

      // 0a. Active Side-Job building triggers (Fire Truck / Ambulance)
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

      // 0b. Lost Item Return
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

      // 0c. Gas Station & Auto Shop
      if (b.kind === 'gas_station') {
        const activeVeh = playerRef.current.drivingVehicleUid
          ? vehiclesRef.current.find((v) => v.uid === playerRef.current.drivingVehicleUid)
          : null;
        if (!activeVeh || activeVeh.category !== 'land') {
          showToast('⛽ 請開車過來「香港加油站」即可花 🪙 15 加滿油喔！');
          return;
        }
        if (activeVeh.typeId === 'bike') {
          showToast('🚲 自行車超環保不用加油喔！可以去修車噴漆廠幫單車換色改裝！');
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
      if (b.kind === 'airport') {
        setModal({ type: 'airport', fromBuildingId: b.id });
        return;
      }

      // 1. Active Main Missions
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

      // 2. Standard & Acquirable Buildings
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

    if (prompt.kind === 'robber_arrest') {
      const r = robbersRef.current.find((x) => x.id === prompt.targetId);
      if (r) handlePoliceCatchRobber(r);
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

    if (prompt.kind === 'dock_boat') {
      const pier = WOODEN_PIERS.find((p) => p.id === prompt.targetId);
      const boat = vehiclesRef.current.find((v) => v.uid === playerRef.current.drivingVehicleUid);
      if (pier && boat) {
        boat.x = pier.boatSpotX;
        boat.y = pier.boatSpotY;
        boat.speed = 0;
        playerRef.current.drivingVehicleUid = null;
        playerRef.current.x = pier.disembarkX;
        playerRef.current.y = pier.disembarkY;
        setDrivingLabel(null);
        setDrivingCategory(null);
        setDrivingFuel(null);
        setDrivingHp(null);
        setDrivingCanSideJob(false);
        playSFX('coin', stateRef.current.soundOn);
        showToast(`⚓ 已靠岸「${pier.name}」並下船步行！`);
      }
      return;
    }

    if (prompt.kind === 'exit_car') {
      const veh = vehiclesRef.current.find((v) => v.uid === playerRef.current.drivingVehicleUid);
      playerRef.current.drivingVehicleUid = null;
      setDrivingLabel(null);
      setDrivingCategory(null);
      setDrivingFuel(null);
      setDrivingHp(null);
      setDrivingCanSideJob(false);
      if (veh) {
        veh.speed = 0;
        const parkingMatch = findOwnedHouseParkingAt(veh.x, veh.y, stateRef.current.ownedHouses);
        if (parkingMatch) {
          const slot = parkingMatch.house.parkingZone!.slots[parkingMatch.slotIndex];
          veh.x = slot.x;
          veh.y = slot.y;
          veh.angle = 0;
          veh.savedHouseId = parkingMatch.house.id;
          const custom = veh.custom ?? stateRef.current.vehicleCustoms[veh.typeId];
          saveVehicleToHouse(parkingMatch.house.id, parkingMatch.slotIndex, veh.typeId, custom);
          playerRef.current.x = slot.x;
          playerRef.current.y = slot.y - 34;
          playSFX('win', stateRef.current.soundOn);
          showToast(
            `🅿️ 已將改裝愛車「${getVehicleSpec(veh.typeId).name}」永久停入「${parkingMatch.house.name}」私人停車場保存！`
          );
          return;
        }
        const offsets = [
          [0, 30],
          [0, -30],
          [-32, 0],
          [32, 0],
          [-26, 26],
          [26, 26],
          [-26, -26],
          [26, -26],
        ];
        const safe = offsets.find(
          ([ox, oy]) => !collidesWithWorldObstacle(veh.x + ox, veh.y + oy, 13, false)
        );
        playerRef.current.x = safe ? veh.x + safe[0] : veh.x;
        playerRef.current.y = safe ? veh.y + safe[1] : veh.y;
      }
      playSFX('coin', stateRef.current.soundOn);
      showToast('🚶 已停車下車，切換為步行模式！');
      return;
    }

    if (prompt.kind === 'boat' || prompt.kind === 'vehicle') {
      const veh = vehiclesRef.current.find((v) => v.uid === prompt.targetId);
      if (!veh) return;
      const spec = getVehicleSpec(veh.typeId);
      if (!stateRef.current.unlockedVehicles.includes(veh.typeId) && spec.price > 0) {
        playSFX('bonk', stateRef.current.soundOn);
        showToast(`🔒 「${spec.name}」需要先在城市載具車庫解鎖（🪙 ${spec.price}）！`);
        setModal({ type: 'garage' });
        return;
      }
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
            : `🚗 已坐上「${spec.name}」！城市廣播已啟動（按 R 換台 · H 喇叭）！`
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
    if (prompt.kind === 'building') {
      handleOpenBuilding(prompt.targetId);
    }
  }, [
    assignMission,
    handleCollectPart,
    handleOpenBuilding,
    handlePoliceCatchRobber,
    handleStartStreetRace,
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
        `出發喇！搭乘${fromStop.mode === 'bus' ? '公車' : '的士'}前往${toStop.name}！`,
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
      const existingIdx = vehiclesRef.current.findIndex((v) => v.uid === 'v_summoned_custom');
      const newVeh: WorldVehicle = {
        uid: 'v_summoned_custom',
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
        custom: stateRef.current.vehicleCustoms[vehicleTypeId],
      };
      if (existingIdx >= 0) vehiclesRef.current[existingIdx] = newVeh;
      else vehiclesRef.current.push(newVeh);
    },
    [currentDistrict, stateRef]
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

  return (
    <main className="relative w-full h-full overflow-hidden">
      <GameCanvas
        stateRef={stateRef}
        playerRef={playerRef}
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
          if (playerRef.current.drivingVehicleUid) {
            cycleRadioChannel();
            playSFX('coin', stateRef.current.soundOn);
          }
        }}
      />

      {/* GTA-style Car/Boat 3-Channel City Radio Ticker */}
      <CityRadioBar
        visible={Boolean(drivingLabel) && !showWelcome && modal.type === 'none'}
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
        jailedRobbers={jailedRobbers}
        autoRide={autoRideUi}
        reviewCount={reviewChars.length}
        toastText={toastText}
        miniMapCanvasRef={miniMapCanvasRef}
        dpadRef={dpadRef}
        onActionPress={handleSpaceAction}
        onStartSideJob={handleStartSideJob}
        onHonkHorn={handleHonkHorn}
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
          showToast('🏦 存提款請親自前往「市政廣場・香港銀行」或各區街口「ATM 提款機」（看小地圖綠點）！');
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
        onOpenParent={() => setModal({ type: 'parent' })}
      />

      {showWelcome && <WelcomeModal onStart={handleStartGame} />}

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
            for (const v of vehiclesRef.current) {
              if (v.typeId === typeId) {
                v.custom = { ...(v.custom ?? { speedLevel: 0, hornSound: 'classic' }), bodyColor: hex };
              }
            }
            if (stateRef.current.whistleStars > 0) {
              clearWhistleStars();
              inspectorRef.current.active = false;
            }
            playSFX('magic', state.soundOn);
          }}
          onUpgradeSpeed={(typeId, cost) => {
            if (!spendCoins(cost)) return;
            applyVehicleCustom(typeId, { speedLevel: 1 });
            for (const v of vehiclesRef.current) {
              if (v.typeId === typeId) {
                v.custom = { ...(v.custom ?? { speedLevel: 0, hornSound: 'classic' }), speedLevel: 1 };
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
            closeModal();
            showToast('🎉 禮貌督察 3 題全對！免罰單直接消除全部哨子星放行！');
          }}
          onFail={() => {
            clearWhistleStars();
            inspectorRef.current.active = false;
            const fine = Math.min(stateRef.current.coins, 20);
            if (fine > 0) spendCoins(fine);
            closeModal();
            showToast(`📝 時間到了！繳交交通安全宣導費 ${fine} 🪙 後已消除哨子星！`);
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
          onBuyHouse={buyHouse}
          onRestAtHome={restAtHome}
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
          onToast={showToast}
          onClose={closeModal}
        />
      )}

      {modal.type === 'bank' && (
        <BankModal
          sourceName={modal.sourceName}
          state={state}
          onDeposit={depositBank}
          onWithdraw={withdrawBank}
          onToast={showToast}
          onClose={closeModal}
        />
      )}

      {modal.type === 'garage' && (
        <VehicleShopModal
          state={state}
          onUnlockVehicle={unlockVehicle}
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
            playerRef.current.x = 420;
            playerRef.current.y = 440;
            playerRef.current.drivingVehicleUid = null;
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
