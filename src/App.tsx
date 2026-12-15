import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CITY_NPCS,
  DISTRICTS,
  getBuildingById,
  PHONE_BOOTHS,
  TRANSIT_STOPS,
} from './data/cityMap';
import { createInitialParkedVehicles, getVehicleSpec } from './data/vehicles';
import {
  playSFX,
  speakCantonese,
  stopSpeech,
  unlockAudioForMobile,
} from './engine/audioEngine';
import { createSpatialMission } from './engine/missionEngine';
import { buildRoadRoute } from './engine/openWorldEngine';
import { buildFlagQuiz, buildReviewQuiz, buildStandardQuiz } from './engine/quizEngine';
import { useGameStore } from './store/useGameStore';
import type {
  ActiveMission,
  ActiveModal,
  AutoRideState,
  DistrictId,
  GradeLevel,
  MissionType,
  NearbyPrompt,
  PlayerState,
  RobberEntity,
  TransitStopDef,
  VehicleTypeId,
  WorldVehicle,
} from './types/game';
import { BankModal } from './components/BankModal';
import { CareerModal } from './components/CareerModal';
import { GameCanvas } from './components/GameCanvas';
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

export default function App() {
  const {
    state,
    stateRef,
    setGradeLevel,
    toggleGuideArrow,
    addCoins,
    applyRobberSnatch,
    eatFood,
    claimFreeBiscuit,
    depositBank,
    withdrawBank,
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
  const vehiclesRef = useRef<WorldVehicle[]>(createInitialParkedVehicles());
  const autoRideRef = useRef<AutoRideState>({ ...autoRideUi });
  const playerRef = useRef<PlayerState>({
    x: 430,
    y: 445,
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
    toastTimerRef.current = setTimeout(() => setToastText(null), 3200);
  }, []);

  // Unlock iPad Safari audio & speech on first user gesture
  useEffect(() => {
    const unlock = () => unlockAudioForMobile();
    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, []);

  // Periodic GTA-style Red Public Phone Booth ringing when player has no active mission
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
          : '歡迎來到城市文字大冒險！走去和 NPC 對話或接聽紅色電話亭開始任務吧！';
      showToast(`🏙️ ${gradeMsg}`);
      speakCantonese('歡迎嚟到城市文字大冒險！四個城區無縫相連，快啲出發探索啦！', stateRef.current.soundOn);
    },
    [setGradeLevel, stateRef, showToast]
  );

  const assignMission = useCallback(
    (
      type: MissionType,
      giverName: string,
      giverIcon: string,
      isEmergencyPhone = false
    ) => {
      const m = createSpatialMission(
        type,
        stateRef.current.gradeLevel,
        giverName,
        giverIcon,
        isEmergencyPhone
      );
      setActiveMission(m);
      setRingingPhone(null);
      playSFX('magic', stateRef.current.soundOn);
      showToast(`${giverIcon} 新任務：${m.title}`);
      speakCantonese(m.speakBrief, stateRef.current.soundOn);

      // For taxi_clue, if player is not already in a car, park a friendly taxi right nearby if none is close!
      if (type === 'taxi_clue' && !playerRef.current.drivingVehicleUid) {
        const nearbyCar = vehiclesRef.current.find(
          (v) => Math.hypot(v.x - playerRef.current.x, v.y - playerRef.current.y) < 160
        );
        if (!nearbyCar) {
          vehiclesRef.current.push({
            uid: `v_mission_taxi_${Date.now()}`,
            typeId: 'taxi_cab',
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
        const msg = res.policeSaved
          ? `👮 遇上${robber.name}！幸好警察技能保護了一半，只被拿走 🪙 ${res.lost}（銀行存款安全！）`
          : `💰 哎呀！被${robber.name}搶走了 🪙 ${res.lost}！快開車避開他，或把金幣存進銀行喔！`;
        showToast(msg);
        speakCantonese(`哎呀！被劫匪搶走咗${res.lost}個金幣！記得把錢存入銀行最安全！`, stateRef.current.soundOn);
      } else {
        showToast(`😄 ${robber.name}翻了翻口袋發現你身上沒有現金，只好空手逃跑了！`);
      }
    },
    [applyRobberSnatch, stateRef, showToast]
  );

  const handleOpenBuilding = useCallback(
    (buildingId: string) => {
      const b = getBuildingById(buildingId);
      if (!b) return;
      const m = missionRef.current;

      // 1. Check active mission interactions at this building first!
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

      // 2. Normal open-world landmark interactions!
      if (b.kind === 'bank') {
        setModal({ type: 'bank' });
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

    if (prompt.kind === 'exit_car') {
      const veh = vehiclesRef.current.find((v) => v.uid === playerRef.current.drivingVehicleUid);
      playerRef.current.drivingVehicleUid = null;
      setDrivingLabel(null);
      if (veh) {
        veh.speed = 0;
        playerRef.current.x = veh.x;
        playerRef.current.y = veh.y + 28;
      }
      playSFX('coin', stateRef.current.soundOn);
      showToast('🚶 已停車下車，切換為步行模式！');
      return;
    }

    if (prompt.kind === 'vehicle') {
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
      playSFX('magic', stateRef.current.soundOn);
      showToast(`🚗 已坐上「${spec.name}」！用方向鍵／WASD 駕駛，按空白鍵隨時下車！`);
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
      assignMission(npc.preferredMission, npc.name, npc.icon, false);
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
  }, [assignMission, handleCollectPart, handleOpenBuilding, showToast, stateRef]);

  const handleStartAutoRide = useCallback(
    (fromStop: TransitStopDef, toStop: TransitStopDef) => {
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
    [closeModal, stateRef]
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

  const handleSummonVehicle = useCallback((vehicleTypeId: VehicleTypeId) => {
    const p = playerRef.current;
    const spawnX = Math.min(2650, p.x + 56);
    const spawnY = p.y;
    const existingIdx = vehiclesRef.current.findIndex((v) => v.uid === 'v_summoned_custom');
    const newVeh: WorldVehicle = {
      uid: 'v_summoned_custom',
      typeId: vehicleTypeId,
      x: spawnX,
      y: spawnY,
      angle: 0,
      speed: 0,
      district: currentDistrict,
      spawnX,
      spawnY,
    };
    if (existingIdx >= 0) {
      vehiclesRef.current[existingIdx] = newVeh;
    } else {
      vehiclesRef.current.push(newVeh);
    }
  }, [currentDistrict]);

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
    showToast('⏱️ 快遞時間到囉！別灰心，試著開車或搭公車再去接一次任務吧！');
    speakCantonese('快遞時間到喇，唔緊要，下次開車或者搭公車會更快！', stateRef.current.soundOn);
  }, [setActiveMission, showToast, stateRef]);

  const handleToggleArrow = useCallback(() => {
    const next = !stateRef.current.showGuideArrow;
    toggleGuideArrow();
    showToast(next ? '🧭 已開啟任務動態指引箭頭' : '🗺️ 已關閉箭頭：純靠路名與招牌找路挑戰模式！');
  }, [stateRef, toggleGuideArrow, showToast]);

  const activeRestaurantBuilding =
    modal.type === 'restaurant' ? getBuildingById(modal.buildingId) ?? null : null;

  return (
    <main className="relative w-full h-full overflow-hidden">
      <GameCanvas
        stateRef={stateRef}
        playerRef={playerRef}
        vehiclesRef={vehiclesRef}
        missionRef={missionRef}
        autoRideRef={autoRideRef}
        ringingPhoneRef={ringingPhoneRef}
        paused={showWelcome || modal.type !== 'none'}
        miniMapCanvasRef={miniMapCanvasRef}
        dpadRef={dpadRef}
        onDistrictChange={setCurrentDistrict}
        onNearbyChange={handleNearbyChange}
        onAutoCollectPart={handleCollectPart}
        onRobberHit={handleRobberHit}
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
        onOpenGarage={() => setModal({ type: 'garage' })}
        onOpenCareer={() => setModal({ type: 'career' })}
        onOpenBank={() => setModal({ type: 'bank' })}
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

      {modal.type === 'transit_stop' && (
        <TransitStopModal
          currentStopId={modal.stopId}
          mode={modal.mode}
          soundOn={state.soundOn}
          onSelectDestination={handleStartAutoRide}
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
          onOpenBank={() => setModal({ type: 'bank' })}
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
            playerRef.current.x = 430;
            playerRef.current.y = 445;
            playerRef.current.drivingVehicleUid = null;
            setDrivingLabel(null);
            vehiclesRef.current = createInitialParkedVehicles();
          }}
          onToast={showToast}
          onClose={closeModal}
        />
      )}
    </main>
  );
}
