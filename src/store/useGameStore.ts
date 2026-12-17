import { useCallback, useEffect, useRef, useState } from 'react';
import { CAREERS } from '../data/careers';
import { FLASH_SALE_CANDIDATES, RADICAL_MILESTONES } from '../data/sandboxData';
import { computeHonorLevel, resolveRewardCompletion } from '../engine/economyEngine';
import type {
  CareerId,
  FactionId,
  GameState,
  GradeLevel,
  MissionCompletionSummary,
  MissionType,
  RadioChannelId,
  SavedHouseVehicle,
  StationeryItemId,
  VehicleCustomization,
  VehicleTypeId,
  WardrobeSlot,
} from '../types/game';

const STORAGE_KEY = 'city_word_adventure_stage2_v3';

const DEFAULT_VEHICLES: VehicleTypeId[] = [
  'bike',
  'sedan',
  'delivery_van',
  'ice_cream',
  'taxi_cab',
  'school_bus',
  'ambulance',
  'fire_truck',
  'speedboat',
  'fishing_boat',
  'tour_boat',
];

export function createDefaultState(): GameState {
  return {
    gradeLevel: 'low',
    showGuideArrow: true,
    stars: 0,
    honorLevel: 1,
    coins: 120,
    bankBalance: 0,
    bankLog: [],
    stamina: 100,
    totalClears: 0,
    arrestCount: 0,
    career: 'detective',
    ownedUniforms: ['detective'],
    soundOn: true,
    unlockAllCareers: false,
    showDpad: false,
    equipped: { hat: 'detective', cape: 'none', acc: 'none', outfit: 'uniform' },
    owned: ['none', 'detective', 'uniform'],
    unlockedVehicles: [...DEFAULT_VEHICLES],
    vehicleCustoms: {},
    ownedHouses: [],
    savedHouseVehicles: [],
    ownedShops: {},
    inventory: { magnifier: 1, hourglass: 1, skip_pass: 0 },
    factionRep: { book_club: 0, food_guild: 0, ocean_guard: 0 },
    cleanedGraffitiIds: [],
    collectedRadicalIds: [],
    claimedRadicalMilestones: [],
    whistleStars: 0,
    radioChannel: 'news',
    flashSaleBuildingId: 'fruit_stand',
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
      coins: Number.isFinite(p.coins) ? Math.max(0, Math.floor(p.coins as number)) : def.coins,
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
      arrestCount: Number.isFinite(p.arrestCount)
        ? Math.max(0, Math.floor(p.arrestCount as number))
        : 0,
      career: validCareer,
      ownedUniforms: Array.isArray(p.ownedUniforms)
        ? (Array.from(new Set(['detective', ...p.ownedUniforms])) as CareerId[])
        : def.ownedUniforms,
      equipped: { ...def.equipped, ...(p.equipped || {}) },
      owned: Array.isArray(p.owned)
        ? Array.from(new Set(['none', 'detective', 'uniform', ...p.owned]))
        : def.owned,
      unlockedVehicles: Array.isArray(p.unlockedVehicles)
        ? (Array.from(new Set([...DEFAULT_VEHICLES, ...p.unlockedVehicles])) as VehicleTypeId[])
        : def.unlockedVehicles,
      vehicleCustoms:
        p.vehicleCustoms && typeof p.vehicleCustoms === 'object' ? p.vehicleCustoms : {},
      ownedHouses: Array.isArray(p.ownedHouses) ? p.ownedHouses : [],
      savedHouseVehicles: Array.isArray(p.savedHouseVehicles) ? p.savedHouseVehicles : [],
      ownedShops: p.ownedShops && typeof p.ownedShops === 'object' ? p.ownedShops : {},
      inventory: {
        ...def.inventory,
        ...(p.inventory && typeof p.inventory === 'object' ? p.inventory : {}),
      },
      factionRep: {
        ...def.factionRep,
        ...(p.factionRep && typeof p.factionRep === 'object' ? p.factionRep : {}),
      },
      cleanedGraffitiIds: Array.isArray(p.cleanedGraffitiIds) ? p.cleanedGraffitiIds : [],
      collectedRadicalIds: Array.isArray(p.collectedRadicalIds) ? p.collectedRadicalIds : [],
      claimedRadicalMilestones: Array.isArray(p.claimedRadicalMilestones)
        ? p.claimedRadicalMilestones
        : [],
      whistleStars: Number.isFinite(p.whistleStars)
        ? Math.max(0, Math.min(5, Math.floor(p.whistleStars as number)))
        : 0,
      radioChannel:
        p.radioChannel === 'news' || p.radioChannel === 'riddle' || p.radioChannel === 'deals'
          ? p.radioChannel
          : 'news',
      flashSaleBuildingId:
        typeof p.flashSaleBuildingId === 'string' && p.flashSaleBuildingId.length > 0
          ? p.flashSaleBuildingId
          : 'fruit_stand',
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
    (amount: number): boolean => {
      const cur = stateRef.current;
      if (cur.coins < amount) return false;
      commit({ ...cur, coins: cur.coins - amount });
      return true;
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

  const applyRobberSnatch = useCallback((): { lost: number } => {
    const cur = stateRef.current;
    if (cur.coins <= 0) return { lost: 0 };
    const lost = Math.min(cur.coins, Math.max(5, Math.round(cur.coins * 0.25)));
    commit({ ...cur, coins: cur.coins - lost });
    return { lost };
  }, [commit]);

  const setStamina = useCallback(
    (val: number) => {
      const clamped = Math.max(0, Math.min(100, val));
      const cur = stateRef.current;
      if (Math.abs(cur.stamina - clamped) < 0.05) return;
      commit({ ...cur, stamina: clamped });
    },
    [commit]
  );

  const restAtHome = useCallback(() => {
    const cur = stateRef.current;
    commit({ ...cur, stamina: 100 });
  }, [commit]);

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

  const buyUniform = useCallback(
    (careerId: CareerId, price: number): 'equipped' | 'bought' | 'insufficient' => {
      const cur = stateRef.current;
      if (cur.ownedUniforms.includes(careerId) || price === 0) {
        commit({
          ...cur,
          career: careerId,
          ownedUniforms: cur.ownedUniforms.includes(careerId)
            ? cur.ownedUniforms
            : [...cur.ownedUniforms, careerId],
        });
        return 'equipped';
      }
      if (cur.coins < price) return 'insufficient';
      commit({
        ...cur,
        coins: cur.coins - price,
        ownedUniforms: [...cur.ownedUniforms, careerId],
        career: careerId,
      });
      return 'bought';
    },
    [commit]
  );

  const buyHouse = useCallback(
    (houseId: string, price: number): 'owned' | 'bought' | 'insufficient' => {
      const cur = stateRef.current;
      if (cur.ownedHouses.includes(houseId)) return 'owned';
      if (cur.coins < price) return 'insufficient';
      commit({
        ...cur,
        coins: cur.coins - price,
        ownedHouses: [...cur.ownedHouses, houseId],
      });
      return 'bought';
    },
    [commit]
  );

  const saveVehicleToHouse = useCallback(
    (
      houseId: string,
      slotIndex: number,
      typeId: VehicleTypeId,
      custom?: VehicleCustomization
    ) => {
      const cur = stateRef.current;
      const filtered = cur.savedHouseVehicles.filter(
        (sv) => !(sv.houseId === houseId && sv.slotIndex === slotIndex)
      );
      const nextSaved: SavedHouseVehicle[] = [
        ...filtered,
        { houseId, slotIndex, typeId, custom: custom ?? cur.vehicleCustoms[typeId] },
      ];
      commit({ ...cur, savedHouseVehicles: nextSaved });
    },
    [commit]
  );

  // ===== STAGE 2: ACQUIRABLE SHOPS & PASSIVE DIVIDENDS =====
  const buyShop = useCallback(
    (buildingId: string, price: number): 'owned' | 'bought' | 'insufficient' => {
      const cur = stateRef.current;
      if (cur.ownedShops[buildingId]) return 'owned';
      if (cur.coins < price) return 'insufficient';
      commit({
        ...cur,
        coins: cur.coins - price,
        ownedShops: {
          ...cur.ownedShops,
          [buildingId]: { buildingId, level: 1, pendingRent: 0 },
        },
      });
      return 'bought';
    },
    [commit]
  );

  const upgradeShop = useCallback(
    (buildingId: string) => {
      const cur = stateRef.current;
      const existing = cur.ownedShops[buildingId];
      if (!existing) return;
      commit({
        ...cur,
        ownedShops: {
          ...cur.ownedShops,
          [buildingId]: {
            ...existing,
            level: 2,
            pendingRent: existing.pendingRent + 35,
          },
        },
      });
    },
    [commit]
  );

  const tickShopDividends = useCallback(() => {
    const cur = stateRef.current;
    const keys = Object.keys(cur.ownedShops);
    if (keys.length === 0) return;
    const nextShops = { ...cur.ownedShops };
    let changed = false;
    for (const k of keys) {
      const s = nextShops[k];
      const inc = s.level >= 2 ? 32 : 14;
      const nextRent = Math.min(300, s.pendingRent + inc);
      if (nextRent !== s.pendingRent) {
        nextShops[k] = { ...s, pendingRent: nextRent };
        changed = true;
      }
    }
    if (changed) {
      commit({ ...cur, ownedShops: nextShops });
    }
  }, [commit]);

  const collectShopRent = useCallback(
    (buildingId: string): number => {
      const cur = stateRef.current;
      const shop = cur.ownedShops[buildingId];
      if (!shop || shop.pendingRent <= 0) return 0;
      const amount = shop.pendingRent;
      commit({
        ...cur,
        coins: cur.coins + amount,
        ownedShops: {
          ...cur.ownedShops,
          [buildingId]: { ...shop, pendingRent: 0 },
        },
      });
      return amount;
    },
    [commit]
  );

  // ===== STAGE 2: VEHICLE CUSTOMIZATION =====
  const applyVehicleCustom = useCallback(
    (typeId: VehicleTypeId, patch: Partial<VehicleCustomization>) => {
      const cur = stateRef.current;
      const prev: VehicleCustomization = cur.vehicleCustoms[typeId] ?? {
        speedLevel: 0,
        hornSound: 'classic',
      };
      const nextCustom: VehicleCustomization = { ...prev, ...patch };
      // Also keep any saved house vehicles of this type in sync
      const nextSaved = cur.savedHouseVehicles.map((sv) =>
        sv.typeId === typeId ? { ...sv, custom: nextCustom } : sv
      );
      commit({
        ...cur,
        vehicleCustoms: { ...cur.vehicleCustoms, [typeId]: nextCustom },
        savedHouseVehicles: nextSaved,
      });
    },
    [commit]
  );

  // ===== STAGE 2: STATIONERY LEARNING ITEMS =====
  const buyStationery = useCallback(
    (itemId: StationeryItemId, price: number): boolean => {
      const cur = stateRef.current;
      if (cur.coins < price) return false;
      commit({
        ...cur,
        coins: cur.coins - price,
        inventory: {
          ...cur.inventory,
          [itemId]: (cur.inventory[itemId] ?? 0) + 1,
        },
      });
      return true;
    },
    [commit]
  );

  const useStationery = useCallback(
    (itemId: StationeryItemId): boolean => {
      const cur = stateRef.current;
      const count = cur.inventory[itemId] ?? 0;
      if (count <= 0) return false;
      commit({
        ...cur,
        inventory: { ...cur.inventory, [itemId]: count - 1 },
      });
      return true;
    },
    [commit]
  );

  // ===== STAGE 2: FACTIONS & GRAFFITI =====
  const cleanGraffiti = useCallback(
    (graffitiId: string, factionId: FactionId): number => {
      const cur = stateRef.current;
      if (cur.cleanedGraffitiIds.includes(graffitiId)) return cur.factionRep[factionId];
      const nextRep = Math.min(100, (cur.factionRep[factionId] ?? 0) + 35);
      commit({
        ...cur,
        coins: cur.coins + 25,
        stars: cur.stars + 1,
        honorLevel: computeHonorLevel(cur.stars + 1),
        cleanedGraffitiIds: [...cur.cleanedGraffitiIds, graffitiId],
        factionRep: { ...cur.factionRep, [factionId]: nextRep },
      });
      return nextRep;
    },
    [commit]
  );

  // ===== STAGE 2: 20 GOLDEN RADICALS & MILESTONES =====
  const collectGoldenRadical = useCallback(
    (
      radicalId: string
    ): { already: boolean; total: number; milestone?: (typeof RADICAL_MILESTONES)[number] } => {
      const cur = stateRef.current;
      if (cur.collectedRadicalIds.includes(radicalId)) {
        return { already: true, total: cur.collectedRadicalIds.length };
      }
      const nextIds = [...cur.collectedRadicalIds, radicalId];
      const total = nextIds.length;
      const hitMilestone = RADICAL_MILESTONES.find(
        (m) => m.count === total && !cur.claimedRadicalMilestones.includes(m.count)
      );
      let nextCoins = cur.coins + 15;
      let nextInv = { ...cur.inventory };
      let nextVehicles = [...cur.unlockedVehicles];
      let nextClaimed = [...cur.claimedRadicalMilestones];
      if (hitMilestone) {
        nextCoins += hitMilestone.rewardCoins;
        nextClaimed.push(hitMilestone.count);
        if (hitMilestone.count === 10) {
          nextInv = {
            magnifier: nextInv.magnifier + 2,
            hourglass: nextInv.hourglass + 2,
            skip_pass: nextInv.skip_pass + 1,
          };
        }
        if (hitMilestone.count === 15 && !nextVehicles.includes('ev_sport')) {
          nextVehicles.push('ev_sport');
        }
      }
      commit({
        ...cur,
        coins: nextCoins,
        collectedRadicalIds: nextIds,
        claimedRadicalMilestones: nextClaimed,
        inventory: nextInv,
        unlockedVehicles: nextVehicles,
      });
      return { already: false, total, milestone: hitMilestone };
    },
    [commit]
  );

  // ===== STAGE 2: POLITE INSPECTOR WHISTLE STARS =====
  const addWhistleStar = useCallback(
    (delta = 1): number => {
      const cur = stateRef.current;
      const next = Math.max(0, Math.min(5, cur.whistleStars + delta));
      commit({ ...cur, whistleStars: next });
      return next;
    },
    [commit]
  );

  const clearWhistleStars = useCallback(() => {
    const cur = stateRef.current;
    if (cur.whistleStars === 0) return;
    commit({ ...cur, whistleStars: 0 });
  }, [commit]);

  // ===== STAGE 2: CITY RADIO & FLASH SALE =====
  const setRadioChannel = useCallback(
    (ch: RadioChannelId) => {
      commit({ ...stateRef.current, radioChannel: ch });
    },
    [commit]
  );

  const cycleRadioChannel = useCallback(() => {
    const order: RadioChannelId[] = ['news', 'riddle', 'deals'];
    const cur = stateRef.current;
    const idx = order.indexOf(cur.radioChannel);
    commit({ ...cur, radioChannel: order[(idx + 1) % order.length] });
  }, [commit]);

  const rotateFlashSale = useCallback(() => {
    const cur = stateRef.current;
    const idx = FLASH_SALE_CANDIDATES.indexOf(
      cur.flashSaleBuildingId as (typeof FLASH_SALE_CANDIDATES)[number]
    );
    const nextId = FLASH_SALE_CANDIDATES[(idx + 1) % FLASH_SALE_CANDIDATES.length];
    commit({ ...cur, flashSaleBuildingId: nextId });
  }, [commit]);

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
      missionType: MissionType | 'quiz' | 'arrest' | 'sidejob' | 'event',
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
  };
}
