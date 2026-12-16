import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CITY_ATMS,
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
import { createInitialParkedVehicles, getVehicleSpec } from './data/vehicles';
import {
  playSFX,
  speakCantonese,
  stopSpeech,
  unlockAudioForMobile,
} from './engine/audioEngine';
import { buildArrestQuestion, createSpatialMission } from './engine/missionEngine';
import {
  buildRoadRoute,
  collidesWithWorldObstacle,
  createRobbers,
  findOwnedHouseParkingAt,
} from './engine/openWorldEngine';
import { buildFlagQuiz, buildReviewQuiz, buildStandardQuiz } from './engine/quizEngine';
import { useGameStore } from './store/useGameStore';
import type {
  ActiveMission,
  ActiveModal,
  AutoRideState,
  DistrictId,
  GradeLevel,
  JailedRobberStatus,
  MissionType,
  NearbyPrompt,
  PlayerState,
  RobberEntity,
  SavedHouseVehicle,
  TransitStopDef,
  VehicleTypeId,
  WorldVehicle,
} from './types/game';
import { ArrestQuizModal } from './components/ArrestQuizModal';
import { BankModal } from './components/BankModal';
import { CareerModal } from './components/CareerModal';
import { ClothingShopModal } from './components/ClothingShopModal';
import { GameCanvas } from './components/GameCanvas';
import { HouseModal } from './components/HouseModal';
import { HUD, type DpadState } from './components/HUD';
import { MissionCompleteModal } from './components/MissionCompleteModal';
import { ParentSettingsModal } from './components/ParentSettingsModal';
import { PokedexModal } from './components/PokedexModal';
import { QuizModal } from './components/QuizModal';
import { RadicalAssembleModal } from './components/RadicalAssembleModal';
import { RestaurantModal } from './components/RestaurantModal';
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
    const spec = getVehicleSpec(sv.typeId);
    list.push({
      uid: `v_house_${sv.houseId}_${sv.slotIndex}`,
      typeId: sv.typeId,
      category: 'land',
      x: slot.x,
      y: slot.y,
      angle: 0,
      speed: 0,
      district: house.district,
      spawnX: slot.x,
      spawnY: slot.y,
      savedHouseId: sv.houseId,
    });
    // ensure spec read so no unused import
    void spec;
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
    buyPoliceUniform,
    buyHouse,
    saveVehicleToHouse,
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
  const [nearbyPrompt, setNearbyPrompt] = useState<NearbyPrompt | null>(null);
  const [drivingLabel, setDrivingLabel] = useState<string | null>(null);
  const [drivingCategory, setDrivingCategory] = useState<'land' | 'boat' | null>(null);
  const [jailedRobbers, setJailedRobbers] = useState<JailedRobberStatus[]>([]);
  const [toastText, setToastText] = useState<string | null>(null);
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
  const ringingPhoneRef = useRef<string | null>('phone_campus');
  const nearbyPromptRef = useRef<NearbyPrompt | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const miniMapCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const dpadRef = useRef<DpadState>({ up: false, down: false, left: false, right: false });
  const vehiclesRef = useRef<WorldVehicle[]>(
    buildInitialVehiclesWithHouseSaves(state.savedHouseVehicles)
  );
  const robbersRef = useRef<RobberEntity[]>(createRobbers());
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
  });

  const setActiveMission = useCallback((m: ActiveMission | null) => {
    missionRef.current = m;
    setActiveMissionState(m ? { ...m } : null);
  }, []);

  const setRingingPhone = useCallback((id: string | null) => {
    ringingPhoneRef.current = id;
  }, []);

  const showToast = useCallback((msg: string) => {
    setToastText(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToastText(null), 3400);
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

  // Periodic GTA-style Red Public Phone Booth ringing
  useEffect(() => {
    const iv = setInterval(() => {
      if (showWelcome || missionRef.current || ringingPhoneRef.current) return;
      const picked = PHONE_BOOTHS[Math.floor(Math.random() * PHONE_BOOTHS.length)];
      setRingingPhone(picked.id);
      playSFX('coin', stateRef.current.soundOn);
      showToast(`☎️ ${picked.label}響起來了！快去接聽突發緊急任務！`);
    }, 26000);
    return () => clearInterval(iv);
  }, [showWelcome, setRingingPhone, stateRef, showToast]);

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
      const gradeMsg =
        grade === 'high'
          ? '高年級挑戰模式！預設關閉箭頭，靠看路名與招牌找路吧！'
          : '歡迎來到海陸開放世界！走路、開車或到海濱碼頭開船探索全城吧！';
      showToast(`🏙️ ${gradeMsg}`);
      speakCantonese('歡迎嚟到城市文字大冒險！五大海陸區域任你探索！', stateRef.current.soundOn);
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
        speakCantonese(`「${part.char}」唔係「${m.radicalTargetChar}」字嘅部首呀！`, stateRef.current.soundOn);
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
          `💰 哎呀！被${robber.name}搶走了 🪙 ${res.lost}！記得把金幣存進「銀行總行」或街口「ATM」，或去服裝店換上警察制服抓捕他！`
        );
        speakCantonese(
          `哎呀！被劫匪搶走咗${res.lost}個金幣！快去銀行或者ATM存錢，或者換上警察制服捉佢！`,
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
        robber.jailedSec = 120; // EXACTLY 2 MINUTES (120 seconds) in Prison Cell!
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
        '🔒 劫匪已被押入警察局監獄關押 2 分鐘！走去警察局就能看到他在牢房裡喔！'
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
      showToast(`🚨 2 分鐘監禁期滿！「${robber.name}」已出獄並重新在城市街道遊蕩！`);
      speakCantonese(`${robber.name}已經出獄，重新喺城市入面周圍走喇！`, stateRef.current.soundOn);
    },
    [showToast, stateRef]
  );

  const handleSaveVehicleToHouseSlot = useCallback(
    (houseId: string, slotIndex: number, typeId: VehicleTypeId) => {
      saveVehicleToHouse(houseId, slotIndex, typeId);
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
        district: house.district,
        spawnX: slot.x,
        spawnY: slot.y,
        savedHouseId: houseId,
      };
      if (existingIdx >= 0) vehiclesRef.current[existingIdx] = parked;
      else vehiclesRef.current.push(parked);
    },
    [saveVehicleToHouse]
  );

  const handleOpenBuilding = useCallback(
    (buildingId: string) => {
      const b = getBuildingById(buildingId);
      if (!b) return;
      const m = missionRef.current;

      if (m?.type === 'delivery') {
        if (m.targetBuildingId === b.id) {
          finishActiveMission(`📦 準時把「${m.itemName}」送達「${b.name}」！`);
          return;
        }
        playSFX('bonk', stateRef.current.soundOn);
        showToast(`📦 這裡是「${b.name}」，不是訂單上的收件地址喔！請看清楚招牌再找找！`);
        speakCantonese(`呢度係${b.name}，唔係送貨目的地呀！`, stateRef.current.soundOn);
        return;
      }

      if (m?.type === 'taxi_clue') {
        if (m.targetBuildingId === b.id) {
          finishActiveMission(`🚕 成功讀懂線索，安全把乘客送達「${b.name}」！`);
          return;
        }
        playSFX('bonk', stateRef.current.soundOn);
        showToast(`🚕 乘客說：「這裡是『${b.name}』，好像不是我想去的地方喔，再讀一次線索吧！」`);
        speakCantonese(`乘客話呢度係${b.name}，唔係佢想去嘅地方呀！`, stateRef.current.soundOn);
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
      if (b.quizBankKey) {
        setModal({
          type: 'quiz',
          title: `${b.name}・中文挑戰站`,
          bg: 'bg-indigo-600',
          questions: buildStandardQuiz(b.quizBankKey, 6),
          mode: 'study',
        });
      }
    },
    [finishActiveMission, stateRef, showToast]
  );

  const handleSpaceAction = useCallback(() => {
    const prompt = nearbyPromptRef.current;
    if (!prompt || autoRideRef.current.active) return;

    if (prompt.kind === 'robber_arrest') {
      const r = robbersRef.current.find((x) => x.id === prompt.targetId);
      if (r) handlePoliceCatchRobber(r);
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
      if (veh) {
        veh.speed = 0;
        // Check if parked inside an OWNED house's private parking lot -> persist it!
        const parkingMatch = findOwnedHouseParkingAt(veh.x, veh.y, stateRef.current.ownedHouses);
        if (parkingMatch) {
          const slot = parkingMatch.house.parkingZone!.slots[parkingMatch.slotIndex];
          veh.x = slot.x;
          veh.y = slot.y;
          veh.angle = 0;
          veh.savedHouseId = parkingMatch.house.id;
          saveVehicleToHouse(parkingMatch.house.id, parkingMatch.slotIndex, veh.typeId);
          playerRef.current.x = slot.x;
          playerRef.current.y = slot.y - 34;
          playSFX('win', stateRef.current.soundOn);
          showToast(
            `🅿️ 已將「${getVehicleSpec(veh.typeId).name}」永久停入「${parkingMatch.house.name}」私人停車場保存！`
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
      playSFX('magic', stateRef.current.soundOn);
      showToast(
        veh.category === 'boat'
          ? `🚤 已登上「${spec.name}」！用方向鍵在海面自由航行，靠近碼頭按空白鍵下船！`
          : `🚗 已坐上「${spec.name}」！用方向鍵／WASD 駕駛，按空白鍵隨時下車！`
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
        `出發喇！搭乘${fromStop.mode === 'bus' ? '公車' : '計程車'}沿路前往${toStop.name}！`,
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
        district: currentDistrict,
        spawnX,
        spawnY,
      };
      if (existingIdx >= 0) vehiclesRef.current[existingIdx] = newVeh;
      else vehiclesRef.current.push(newVeh);
    },
    [currentDistrict]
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

  const handleDeliveryTimerTick = useCallback((newTimeLeft: number) => {
    if (!missionRef.current) return;
    setActiveMissionState((prev) => (prev ? { ...prev, timeLeftSec: newTimeLeft } : null));
  }, []);

  const handleDeliveryTimeout = useCallback(() => {
    playSFX('bonk', stateRef.current.soundOn);
    setActiveMission(null);
    showToast('⏱️ 快遞時間到囉！別灰心，試著開車、開船或搭公車再去接一次任務吧！');
    speakCantonese('快遞時間到喇，唔緊要，下次開車或者開船會更快！', stateRef.current.soundOn);
  }, [setActiveMission, showToast, stateRef]);

  const handleToggleArrow = useCallback(() => {
    const next = !stateRef.current.showGuideArrow;
    toggleGuideArrow();
    showToast(next ? '🧭 已開啟任務動態指引箭頭' : '🗺️ 已關閉箭頭：純靠路名與招牌找路挑戰模式！');
  }, [stateRef, toggleGuideArrow, showToast]);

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
        paused={showWelcome || modal.type !== 'none'}
        miniMapCanvasRef={miniMapCanvasRef}
        dpadRef={dpadRef}
        onDistrictChange={setCurrentDistrict}
        onNearbyChange={handleNearbyChange}
        onStaminaChange={setStamina}
        onPrisonStatusChange={setJailedRobbers}
        onAutoCollectPart={handleCollectPart}
        onRobberHit={handleRobberHit}
        onPoliceCatchRobber={handlePoliceCatchRobber}
        onRobberReleased={handleRobberReleased}
        onAutoRideArrive={handleAutoRideArrive}
        onDeliveryTimerTick={handleDeliveryTimerTick}
        onDeliveryTimeout={handleDeliveryTimeout}
        onSafetyTip={showToast}
        onSpaceAction={handleSpaceAction}
        onToggleArrowKey={handleToggleArrow}
      />

      <HUD
        state={state}
        currentDistrict={currentDistrict}
        activeMission={activeMission}
        nearbyPrompt={nearbyPrompt}
        drivingLabel={drivingLabel}
        drivingCategory={drivingCategory}
        jailedRobbers={jailedRobbers}
        autoRide={autoRideUi}
        reviewCount={reviewChars.length}
        toastText={toastText}
        miniMapCanvasRef={miniMapCanvasRef}
        dpadRef={dpadRef}
        onActionPress={handleSpaceAction}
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
          showToast('🏦 存提款請親自前往「市政廣場・銀行總行」或各區街口「ATM 提款機」（看小地圖綠點）！');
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
          onBuyPoliceUniform={buyPoliceUniform}
          onSwitchDetective={() => selectCareer('detective')}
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
            playerRef.current.x = 420;
            playerRef.current.y = 440;
            playerRef.current.drivingVehicleUid = null;
            setDrivingLabel(null);
            setDrivingCategory(null);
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
