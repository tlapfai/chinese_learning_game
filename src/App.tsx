import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { WORLD_META, WORLD_ZONES } from './data/worlds';
import {
  playSFX,
  speakCantonese,
  stopSpeech,
  unlockAudioForMobile,
} from './engine/audioEngine';
import {
  getActiveWorldBuildings,
  getTransitRect,
  getZoneAt,
  isZoneUnlocked,
} from './engine/mapEngine';
import {
  buildFlagQuiz,
  buildHKFunQuiz,
  buildMonsterQuiz,
  buildReviewQuiz,
  buildStandardQuiz,
} from './engine/quizEngine';
import type { TransitDestination } from './engine/transitEngine';
import { useGameStore } from './store/useGameStore';
import type {
  ActiveModal,
  MissionNpcDef,
  PlayerMotion,
  TransitMode,
  WorldId,
} from './types/game';
import { AlchemyModal } from './components/AlchemyModal';
import { BankModal } from './components/BankModal';
import { CareerModal } from './components/CareerModal';
import { GameCanvas } from './components/GameCanvas';
import { HUD, type DpadState } from './components/HUD';
import { HungryModal } from './components/HungryModal';
import { MissionCompleteModal } from './components/MissionCompleteModal';
import { ParentSettingsModal } from './components/ParentSettingsModal';
import { PokedexModal } from './components/PokedexModal';
import { QuizModal } from './components/QuizModal';
import { RestaurantModal } from './components/RestaurantModal';
import { StrokeModal } from './components/StrokeModal';
import { TransitGuideModal, TransitStationModal } from './components/TransitModal';
import { WardrobeModal } from './components/WardrobeModal';
import { WelcomeModal } from './components/WelcomeModal';

export default function App() {
  const {
    state,
    stateRef,
    setCurrentWorld,
    spendCoins,
    addCoins,
    setStamina,
    eatFood,
    claimFreeBiscuit,
    depositBank,
    withdrawBank,
    selectCareer,
    buyOrEquipWardrobe,
    recordMastery,
    completeMission,
    toggleSound,
    toggleDpad,
    toggleUnlockAllZones,
    toggleUnlockAllCareers,
    resetSave,
  } = useGameStore();

  const [showWelcome, setShowWelcome] = useState(true);
  const [modal, setModal] = useState<ActiveModal>({ type: 'none' });
  const [currentZoneName, setCurrentZoneName] = useState(
    () => WORLD_ZONES[state.currentWorld][0].name
  );
  const [toastText, setToastText] = useState<string | null>(null);

  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const miniMapCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const dpadRef = useRef<DpadState>({ up: false, down: false, left: false, right: false });
  const playerRef = useRef<PlayerMotion>({
    x: 190,
    y: 206,
    speed: 255,
    facing: 1,
    targetX: null,
    targetY: null,
    pendingAction: null,
    walkPhase: 0,
  });

  // Unlock iPad Safari audio & speech on first user interaction anywhere
  useEffect(() => {
    const unlock = () => unlockAudioForMobile();
    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, []);

  const showToast = useCallback((msg: string) => {
    setToastText(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToastText(null), 2900);
  }, []);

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

  const walkToAndRun = useCallback((doorX: number, doorY: number, action: () => void) => {
    const p = playerRef.current;
    if (Math.hypot(p.x - doorX, p.y - doorY) <= 52) {
      action();
    } else {
      p.targetX = doorX;
      p.targetY = doorY;
      p.pendingAction = action;
    }
  }, []);

  const handleStartAdventure = useCallback(
    (worldId: WorldId) => {
      unlockAudioForMobile();
      setCurrentWorld(worldId);
      playerRef.current.x = 190;
      playerRef.current.y = 206;
      playerRef.current.targetX = null;
      playerRef.current.targetY = null;
      playerRef.current.pendingAction = null;
      setCurrentZoneName(WORLD_ZONES[worldId][0].name);
      setShowWelcome(false);
      playSFX('magic', stateRef.current.soundOn);
      showToast(`🌏 歡迎來到 ${WORLD_META[worldId].title}！`);
      speakCantonese(`歡迎嚟到${WORLD_META[worldId].shortLabel}！`, stateRef.current.soundOn);
    },
    [setCurrentWorld, showToast, stateRef]
  );

  const handleOpenBuilding = useCallback(
    (buildingId: string) => {
      const b = getActiveWorldBuildings(stateRef.current.currentWorld).find(
        (x) => x.id === buildingId
      );
      if (!b) return;
      if (b.type === 'food') {
        setModal({ type: 'restaurant', buildingId: b.id });
      } else if (b.type === 'flags') {
        setModal({
          type: 'quiz',
          missionId: null,
          title: `${b.name}・世界國旗配對`,
          bg: 'bg-blue-600',
          questions: buildFlagQuiz(10),
          mode: 'fun',
        });
      } else {
        setModal({
          type: 'quiz',
          missionId: null,
          title: `${b.name}・香港趣味挑戰`,
          bg: 'bg-purple-600',
          questions: buildHKFunQuiz(10),
          mode: 'fun',
        });
      }
    },
    [stateRef]
  );

  const handleWalkNearestRestaurant = useCallback(() => {
    const st = stateRef.current;
    const foods = getActiveWorldBuildings(st.currentWorld).filter(
      (b) => b.type === 'food' && isZoneUnlocked(st, b.zone)
    );
    if (!foods.length) return;
    const p = playerRef.current;
    foods.sort(
      (a, b) => Math.hypot(a.doorX - p.x, a.doorY - p.y) - Math.hypot(b.doorX - p.x, b.doorY - p.y)
    );
    closeModal();
    showToast(`🚶 正在步行前往「${foods[0].name}」補充體力！`);
    walkToAndRun(foods[0].doorX, foods[0].doorY, () => handleOpenBuilding(foods[0].id));
  }, [stateRef, closeModal, showToast, walkToAndRun, handleOpenBuilding]);

  const handleWalkNearestTransit = useCallback(
    (mode: TransitMode) => {
      const st = stateRef.current;
      const p = playerRef.current;
      const curZ = getZoneAt(p.x, p.y);
      const zId = isZoneUnlocked(st, curZ) ? curZ : 0;
      const rect = getTransitRect(zId, mode, st.currentWorld);
      closeModal();
      showToast(mode === 'bus' ? '🚶 步行前往最近巴士站等巴士！' : '🚶 步行前往最近港鐵站！');
      walkToAndRun(rect.doorX, rect.doorY, () =>
        setModal({ type: 'transit_station', mode, fromZone: zId })
      );
    },
    [stateRef, closeModal, showToast, walkToAndRun]
  );

  const handleWalkToBuilding = useCallback(
    (buildingId: string) => {
      const b = getActiveWorldBuildings(stateRef.current.currentWorld).find(
        (x) => x.id === buildingId
      );
      if (!b) return;
      closeModal();
      showToast(`🚶 正在步行前往「${b.name}」！`);
      walkToAndRun(b.doorX, b.doorY, () => handleOpenBuilding(b.id));
    },
    [stateRef, closeModal, showToast, walkToAndRun, handleOpenBuilding]
  );

  const checkStaminaForStudy = useCallback((): boolean => {
    if (stateRef.current.stamina >= 1) return true;
    playSFX('bonk', stateRef.current.soundOn);
    speakCantonese(
      '你太肚餓無體力喇！先去香港餐廳買嘢食補充體力先再挑戰啦！',
      stateRef.current.soundOn
    );
    setModal({ type: 'hungry' });
    return false;
  }, [stateRef]);

  const handleInteractNpc = useCallback(
    (npc: MissionNpcDef) => {
      if (!checkStaminaForStudy()) return;

      if (npc.specialType === 'alchemy') {
        setModal({ type: 'alchemy', missionId: npc.id, title: npc.title });
        return;
      }
      if (npc.specialType === 'stroke') {
        setModal({ type: 'stroke', missionId: npc.id, title: npc.title });
        return;
      }
      if (npc.specialType === 'monster') {
        setModal({
          type: 'quiz',
          missionId: npc.id,
          title: npc.title,
          bg: npc.bg,
          questions: buildMonsterQuiz(10),
          mode: 'study',
        });
        return;
      }
      if (npc.bankKey) {
        setModal({
          type: 'quiz',
          missionId: npc.id,
          title: npc.title,
          bg: npc.bg,
          questions: buildStandardQuiz(npc.bankKey, 10),
          mode: 'study',
        });
      }
    },
    [checkStaminaForStudy]
  );

  const handleCompleteStudy = useCallback(
    (missionId: string | null, title: string, isPerfect: boolean) => {
      const summary = completeMission(missionId, title, isPerfect);
      const hasNegativeEvent =
        Boolean(summary.accidentEvent) ||
        summary.cashEvent?.kind === 'rob_all' ||
        summary.cashEvent?.kind === 'rob_half';
      playSFX(hasNegativeEvent ? 'alarm' : 'win', stateRef.current.soundOn);
      speakCantonese(
        isPerfect
          ? '太厲害喇！完美無錯通關，仲有額外百分之五十金幣獎勵！'
          : '恭喜你成功通關！繼續努力呀！',
        stateRef.current.soundOn
      );
      setModal({ type: 'mission_complete', summary });
    },
    [completeMission, stateRef]
  );

  const handleStartReview = useCallback(() => {
    if (reviewChars.length === 0) {
      showToast('✨ 太棒了！目前沒有需要重溫的錯字！');
      return;
    }
    if (!checkStaminaForStudy()) return;
    setModal({
      type: 'quiz',
      missionId: null,
      title: '🔄 錯字間隔重複溫習',
      bg: 'bg-pink-600',
      questions: buildReviewQuiz(reviewChars, 8),
      mode: 'study',
    });
  }, [reviewChars, showToast, checkStaminaForStudy]);

  const handleTransitArrive = useCallback(
    (dest: TransitDestination, fare: number, mode: TransitMode) => {
      if (fare > 0 && stateRef.current.coins >= fare) {
        spendCoins(fare);
      }
      setCurrentWorld(dest.worldId);
      playerRef.current.x = dest.x;
      playerRef.current.y = dest.y;
      playerRef.current.targetX = null;
      playerRef.current.targetY = null;
      playerRef.current.pendingAction = null;
      setCurrentZoneName(WORLD_ZONES[dest.worldId][dest.zoneId].name);
      closeModal();
      playSFX('magic', stateRef.current.soundOn);
      showToast(`${mode === 'bus' ? '🚌 雙層巴士' : '🚇 港鐵列車'}已抵達「${dest.arrivedName}」！`);
      if (dest.buildingId) {
        const bId = dest.buildingId;
        setTimeout(() => handleOpenBuilding(bId), 240);
      }
    },
    [stateRef, spendCoins, setCurrentWorld, closeModal, showToast, handleOpenBuilding]
  );

  const handleToggleSound = useCallback(() => {
    const next = !stateRef.current.soundOn;
    toggleSound();
    showToast(next ? '🔊 已開啟粵語語音與音效' : '🔇 已靜音');
  }, [stateRef, toggleSound, showToast]);

  const activeRestaurantBuilding =
    modal.type === 'restaurant'
      ? getActiveWorldBuildings(state.currentWorld).find((b) => b.id === modal.buildingId) ?? null
      : null;

  return (
    <main className="relative w-full h-full overflow-hidden">
      <GameCanvas
        stateRef={stateRef}
        playerRef={playerRef}
        paused={showWelcome || modal.type !== 'none'}
        miniMapCanvasRef={miniMapCanvasRef}
        dpadRef={dpadRef}
        onZoneChange={setCurrentZoneName}
        onStaminaUpdate={setStamina}
        onToast={showToast}
        onInteractNpc={handleInteractNpc}
        onInteractBuilding={handleOpenBuilding}
        onInteractBank={() => setModal({ type: 'bank' })}
        onInteractTransit={(mode, zoneId) =>
          setModal({ type: 'transit_station', mode, fromZone: zoneId })
        }
      />

      <HUD
        state={state}
        currentZoneName={currentZoneName}
        reviewCount={reviewChars.length}
        toastText={toastText}
        miniMapCanvasRef={miniMapCanvasRef}
        dpadRef={dpadRef}
        onOpenCareer={() => setModal({ type: 'career' })}
        onOpenBank={() => setModal({ type: 'bank' })}
        onWalkNearestFood={handleWalkNearestRestaurant}
        onOpenTransitGuide={() => setModal({ type: 'transit_guide' })}
        onWalkNearestBus={() => handleWalkNearestTransit('bus')}
        onOpenWardrobe={() => setModal({ type: 'wardrobe' })}
        onOpenPokedex={() => setModal({ type: 'pokedex' })}
        onStartReview={handleStartReview}
        onToggleSound={handleToggleSound}
        onOpenParent={() => setModal({ type: 'parent' })}
      />

      {showWelcome && <WelcomeModal onSelectWorld={handleStartAdventure} />}

      {modal.type === 'quiz' && (
        <QuizModal
          missionId={modal.missionId}
          title={modal.title}
          bg={modal.bg}
          questions={modal.questions}
          mode={modal.mode}
          soundOn={state.soundOn}
          onRecordMastery={recordMastery}
          onCompleteStudy={handleCompleteStudy}
          onCompleteFun={(coinsWon) => addCoins(coinsWon)}
          onClose={closeModal}
        />
      )}

      {modal.type === 'alchemy' && (
        <AlchemyModal
          missionId={modal.missionId}
          title={modal.title}
          soundOn={state.soundOn}
          onRecordMastery={recordMastery}
          onComplete={handleCompleteStudy}
          onClose={closeModal}
        />
      )}

      {modal.type === 'stroke' && (
        <StrokeModal
          missionId={modal.missionId}
          title={modal.title}
          soundOn={state.soundOn}
          onRecordMastery={recordMastery}
          onComplete={handleCompleteStudy}
          onClose={closeModal}
        />
      )}

      {modal.type === 'mission_complete' && (
        <MissionCompleteModal
          summary={modal.summary}
          onOpenBank={() => setModal({ type: 'bank' })}
          onClose={closeModal}
        />
      )}

      {modal.type === 'hungry' && (
        <HungryModal onWalkNearestFood={handleWalkNearestRestaurant} onClose={closeModal} />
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

      {modal.type === 'transit_station' && (
        <TransitStationModal
          mode={modal.mode}
          state={state}
          onArrive={handleTransitArrive}
          onToast={showToast}
          onClose={closeModal}
        />
      )}

      {modal.type === 'transit_guide' && (
        <TransitGuideModal
          state={state}
          currentZoneName={currentZoneName}
          onWalkNearestTransit={handleWalkNearestTransit}
          onWalkToBuilding={handleWalkToBuilding}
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
          onToggleUnlockAllZones={toggleUnlockAllZones}
          onToggleUnlockAllCareers={toggleUnlockAllCareers}
          onToggleDpad={toggleDpad}
          onToggleSound={handleToggleSound}
          onResetSave={() => {
            resetSave();
            playerRef.current.x = 190;
            playerRef.current.y = 206;
            setCurrentZoneName(WORLD_ZONES.p1[0].name);
          }}
          onToast={showToast}
          onClose={closeModal}
        />
      )}
    </main>
  );
}
