import { useCallback, useEffect, useRef, useState } from 'react';
import { CAREERS } from '../data/careers';
import { computeHonorLevel, resolveRewardCompletion } from '../engine/economyEngine';
import type {
  CareerId,
  GameState,
  GradeLevel,
  MissionCompletionSummary,
  MissionType,
  VehicleTypeId,
  WardrobeSlot,
} from '../types/game';

const STORAGE_KEY = 'city_word_adventure_gta_v1';

const DEFAULT_VEHICLES: VehicleTypeId[] = [
  'bike',
  'delivery_van',
  'ice_cream',
  'taxi_cab',
  'school_bus',
];

export function createDefaultState(): GameState {
  return {
    gradeLevel: 'low',
    showGuideArrow: true,
    stars: 0,
    honorLevel: 1,
    coins: 60,
    bankBalance: 0,
    bankLog: [],
    stamina: 100,
    totalClears: 0,
    career: 'detective',
    soundOn: true,
    unlockAllCareers: false,
    showDpad: false,
    equipped: { hat: 'detective', cape: 'none', acc: 'none', outfit: 'uniform' },
    owned: ['none', 'detective', 'uniform'],
    unlockedVehicles: [...DEFAULT_VEHICLES],
    mastery: {},
    completedMissionIds: [],
  };
}

function loadSavedState(): GameState {
  const def = createDefaultState();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return def;
    const p = JSON.parse(raw) as Partial<GameState>;
    const validGrade: GradeLevel =
      p.gradeLevel === 'low' || p.gradeLevel === 'mid' || p.gradeLevel === 'high'
        ? p.gradeLevel
        : 'low';
    const validCareer = CAREERS.some((c) => c.id === p.career)
      ? (p.career as CareerId)
      : 'detective';
    const stars = Number.isFinite(p.stars) ? Math.max(0, Math.floor(p.stars as number)) : 0;

    return {
      ...def,
      ...p,
      gradeLevel: validGrade,
      stars,
      honorLevel: computeHonorLevel(stars),
      coins: Number.isFinite(p.coins) ? Math.max(0, Math.floor(p.coins as number)) : 60,
      bankBalance: Number.isFinite(p.bankBalance)
        ? Math.max(0, Math.floor(p.bankBalance as number))
        : 0,
      bankLog: Array.isArray(p.bankLog) ? p.bankLog.slice(0, 15) : [],
      stamina: Number.isFinite(p.stamina)
        ? Math.max(0, Math.min(100, p.stamina as number))
        : 100,
      totalClears: Number.isFinite(p.totalClears)
        ? Math.max(0, Math.floor(p.totalClears as number))
        : 0,
      career: validCareer,
      equipped: { ...def.equipped, ...(p.equipped || {}) },
      owned: Array.isArray(p.owned)
        ? Array.from(new Set(['none', 'detective', 'uniform', ...p.owned]))
        : def.owned,
      unlockedVehicles: Array.isArray(p.unlockedVehicles)
        ? (Array.from(new Set([...DEFAULT_VEHICLES, ...p.unlockedVehicles])) as VehicleTypeId[])
        : def.unlockedVehicles,
      mastery: p.mastery && typeof p.mastery === 'object' ? p.mastery : {},
      completedMissionIds: Array.isArray(p.completedMissionIds) ? p.completedMissionIds : [],
    };
  } catch {
    return def;
  }
}

export function useGameStore() {
  const [state, setStateRaw] = useState<GameState>(loadSavedState);
  const stateRef = useRef<GameState>(state);
  stateRef.current = state;

  const commit = useCallback((next: GameState) => {
    stateRef.current = next;
    setStateRaw(next);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage quota errors
    }
  }, [state]);

  const setGradeLevel = useCallback(
    (gradeLevel: GradeLevel, autoArrow?: boolean) => {
      const cur = stateRef.current;
      commit({
        ...cur,
        gradeLevel,
        showGuideArrow:
          autoArrow !== undefined ? autoArrow : gradeLevel === 'high' ? false : true,
      });
    },
    [commit]
  );

  const toggleGuideArrow = useCallback(() => {
    const cur = stateRef.current;
    commit({ ...cur, showGuideArrow: !cur.showGuideArrow });
  }, [commit]);

  const spendCoins = useCallback(
    (amount: number) => {
      const cur = stateRef.current;
      commit({ ...cur, coins: Math.max(0, cur.coins - amount) });
    },
    [commit]
  );

  const addCoins = useCallback(
    (amount: number) => {
      const cur = stateRef.current;
      commit({ ...cur, coins: Math.max(0, cur.coins + amount) });
    },
    [commit]
  );

  /**
   * Non-violent cartoon robber snatch: takes ~25% of carried coins (halved for Police).
   * Bank balance is always 100% protected!
   */
  const applyRobberSnatch = useCallback((): { lost: number; policeSaved: boolean } => {
    const cur = stateRef.current;
    if (cur.coins <= 0) return { lost: 0, policeSaved: false };
    const rawLoss = Math.max(4, Math.round(cur.coins * 0.25));
    const policeSaved = cur.career === 'police';
    const lost = Math.min(cur.coins, policeSaved ? Math.max(2, Math.floor(rawLoss / 2)) : rawLoss);
    commit({ ...cur, coins: cur.coins - lost });
    return { lost, policeSaved };
  }, [commit]);

  const setStamina = useCallback(
    (val: number) => {
      const clamped = Math.max(0, Math.min(100, val));
      const cur = stateRef.current;
      if (Math.abs(cur.stamina - clamped) < 0.01) return;
      commit({ ...cur, stamina: clamped });
    },
    [commit]
  );

  const eatFood = useCallback(
    (price: number, staminaGain: number): boolean => {
      const cur = stateRef.current;
      if (cur.coins < price) return false;
      const chefExtra = cur.career === 'chef' ? 15 : 0;
      commit({
        ...cur,
        coins: cur.coins - price,
        stamina: Math.min(100, Math.round(cur.stamina + staminaGain + chefExtra)),
      });
      return true;
    },
    [commit]
  );

  const claimFreeBiscuit = useCallback(() => {
    const cur = stateRef.current;
    commit({
      ...cur,
      stamina: Math.min(100, Math.round(cur.stamina + 35)),
    });
  }, [commit]);

  const depositBank = useCallback(
    (amount: number): boolean => {
      const cur = stateRef.current;
      const amt = Math.floor(amount);
      if (amt <= 0 || cur.coins < amt) return false;
      const nextBal = cur.bankBalance + amt;
      commit({
        ...cur,
        coins: cur.coins - amt,
        bankBalance: nextBal,
        bankLog: [`存入 +${amt} 🪙 → 結餘 ${nextBal}`, ...cur.bankLog].slice(0, 15),
      });
      return true;
    },
    [commit]
  );

  const withdrawBank = useCallback(
    (amount: number): boolean => {
      const cur = stateRef.current;
      const amt = Math.floor(amount);
      if (amt <= 0 || cur.bankBalance < amt) return false;
      const nextBal = cur.bankBalance - amt;
      commit({
        ...cur,
        coins: cur.coins + amt,
        bankBalance: nextBal,
        bankLog: [`提取 -${amt} 🪙 → 結餘 ${nextBal}`, ...cur.bankLog].slice(0, 15),
      });
      return true;
    },
    [commit]
  );

  const selectCareer = useCallback(
    (careerId: CareerId) => {
      commit({ ...stateRef.current, career: careerId });
    },
    [commit]
  );

  const buyOrEquipWardrobe = useCallback(
    (slot: WardrobeSlot, itemId: string, price: number): 'equipped' | 'bought' | 'insufficient' => {
      const cur = stateRef.current;
      const isOwned = cur.owned.includes(itemId) || price === 0;
      if (isOwned) {
        commit({ ...cur, equipped: { ...cur.equipped, [slot]: itemId } });
        return 'equipped';
      }
      if (cur.coins < price) return 'insufficient';
      commit({
        ...cur,
        coins: cur.coins - price,
        owned: [...cur.owned, itemId],
        equipped: { ...cur.equipped, [slot]: itemId },
      });
      return 'bought';
    },
    [commit]
  );

  const unlockVehicle = useCallback(
    (vehicleId: VehicleTypeId, price: number): 'owned' | 'bought' | 'insufficient' => {
      const cur = stateRef.current;
      if (cur.unlockedVehicles.includes(vehicleId) || price === 0) return 'owned';
      if (cur.coins < price) return 'insufficient';
      commit({
        ...cur,
        coins: cur.coins - price,
        unlockedVehicles: [...cur.unlockedVehicles, vehicleId],
      });
      return 'bought';
    },
    [commit]
  );

  const recordMastery = useCallback(
    (char: string | undefined, isCorrect: boolean, elapsedMs: number) => {
      if (!char) return;
      const cur = stateRef.current;
      const existing = cur.mastery[char] ?? { level: 0, wrong: 0, seen: 0 };
      const next = { ...existing, seen: existing.seen + 1 };
      if (isCorrect) {
        next.level = Math.min(3, next.level + 1);
        if (elapsedMs > 5500) next.wrong = Math.max(1, next.wrong);
        else next.wrong = Math.max(0, next.wrong - 1);
      } else {
        next.wrong = Math.min(5, next.wrong + 2);
      }
      commit({
        ...cur,
        mastery: { ...cur.mastery, [char]: next },
      });
    },
    [commit]
  );

  const completeReward = useCallback(
    (
      title: string,
      missionType: MissionType | 'quiz',
      baseCoins: number,
      starsEarned: number,
      missionId?: string,
      bonusNote?: string
    ): MissionCompletionSummary => {
      const outcome = resolveRewardCompletion(
        stateRef.current,
        title,
        missionType,
        baseCoins,
        starsEarned,
        missionId,
        bonusNote
      );
      commit(outcome.nextState);
      return outcome.summary;
    },
    [commit]
  );

  const toggleSound = useCallback(() => {
    const cur = stateRef.current;
    commit({ ...cur, soundOn: !cur.soundOn });
  }, [commit]);

  const toggleDpad = useCallback(() => {
    const cur = stateRef.current;
    commit({ ...cur, showDpad: !cur.showDpad });
  }, [commit]);

  const toggleUnlockAllCareers = useCallback(() => {
    const cur = stateRef.current;
    commit({ ...cur, unlockAllCareers: !cur.unlockAllCareers });
  }, [commit]);

  const resetSave = useCallback(() => {
    const def = createDefaultState();
    commit(def);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
  }, [commit]);

  return {
    state,
    stateRef,
    setGradeLevel,
    toggleGuideArrow,
    spendCoins,
    addCoins,
    applyRobberSnatch,
    setStamina,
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
  };
}
