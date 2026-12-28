import { useCallback, useEffect, useRef, useState } from 'react';
import { CAREERS } from '../data/careers';
import { FLASH_SALE_CANDIDATES, RADICAL_MILESTONES } from '../data/sandboxData';
import {
  computeHonorLevel,
  processDawnBankEvents,
  resolveBankCrisisOutcome,
  resolveRewardCompletion,
  type DawnBankEvent,
} from '../engine/economyEngine';
import { setVoiceLang as applyAudioVoiceLang } from '../engine/audioEngine';
import type {
  CareerId,
  CivicProjectId,
  DiscoveryZoneId,
  DrivingTrailId,
  FactionId,
  FestivalMode,
  GameState,
  GradeLevel,
  HouseUpgradeId,
  MissionCompletionSummary,
  MissionType,
  OwnedPetState,
  PetId,
  RadioChannelId,
  SavedHouseVehicle,
  StationeryItemId,
  VehicleCustomization,
  VehicleTypeId,
  VoiceLang,
  WardrobeSlot,
} from '../types/game';
import { GACHA_POOL, COLLECTOR_VEHICLE_IDS } from '../data/stageBData';

export const MAX_SKIP_PASS_PER_DAY = 3;

const STORAGE_KEY = 'city_word_adventure_stage2_v3';

const DEFAULT_DISCOVERED_ZONES: DiscoveryZoneId[] = [
  'campus',
  'market',
  'park',
  'civic',
  'tsingyi',
];

const ALL_DISCOVERY_ZONES: DiscoveryZoneId[] = [
  'campus',
  'market',
  'park',
  'civic',
  'tsingyi',
  'cheklapkok_taio',
  'hk_island_park',
  'new_territories',
  'macau',
];

const DEFAULT_VEHICLES: VehicleTypeId[] = [
  'bike',
  'motorcycle',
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
  'helicopter',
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
    careerExp: { detective: 0 },
    ownedUniforms: ['detective'],
    soundOn: true,
    voiceLang: 'yue-HK',
    unlockAllCareers: false,
    showDpad: false,
    equipped: { hat: 'detective', cape: 'none', acc: 'none', outfit: 'uniform' },
    owned: ['none', 'detective', 'uniform'],
    unlockedVehicles: [...DEFAULT_VEHICLES],
    vehicleCustoms: {},
    ownedHouses: [],
    houseUpgrades: {},
    savedHouseVehicles: [],
    ownedShops: {},
    inventory: { magnifier: 1, hourglass: 1, skip_pass: 0, anti_theft_pouch: 0 },
    skipPassBoughtToday: 0,
    bankInterestFrac: 0,
    factionRep: { book_club: 0, food_guild: 0, ocean_guard: 0 },
    cleanedGraffitiIds: [],
    collectedRadicalIds: [],
    claimedRadicalMilestones: [],
    civicProjects: [],
    schoolStage: 0,
    bridgeTollDividend: 0,
    ownedPets: {},
    activePetId: null,
    gachaOwnedIds: [],
    gachaShards: 0,
    gachaPity: 0,
    activeTrail: 'none',
    discoveredZones: [...DEFAULT_DISCOVERED_ZONES],
    passportStamps: ['campus_school'],
    festivalMode: 'none',
    riddleBestStreak: 0,
    collectorTitleUnlocked: false,
    chefMealsCount: 0,
    whistleStars: 0,
    radioChannel: 'news',
    flashSaleBuildingId: 'fruit_stand',
    mastery: {},
    completedMissionIds: [],
    dogManTotalCorrect: 0,
    dogManRecentIds: [],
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
    const totalClears = Number.isFinite(p.totalClears)
      ? Math.max(0, Math.floor(p.totalClears as number))
      : 0;
    const discoveredZones: DiscoveryZoneId[] = Array.isArray(p.discoveredZones)
      ? (Array.from(new Set([...DEFAULT_DISCOVERED_ZONES, ...p.discoveredZones])) as DiscoveryZoneId[])
      : totalClears >= 3
        ? [...ALL_DISCOVERY_ZONES]
        : [...DEFAULT_DISCOVERED_ZONES];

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
      totalClears,
      arrestCount: Number.isFinite(p.arrestCount)
        ? Math.max(0, Math.floor(p.arrestCount as number))
        : 0,
      career: validCareer,
      careerExp: p.careerExp && typeof p.careerExp === 'object' ? p.careerExp : {},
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
      houseUpgrades: p.houseUpgrades && typeof p.houseUpgrades === 'object' ? p.houseUpgrades : {},
      savedHouseVehicles: Array.isArray(p.savedHouseVehicles) ? p.savedHouseVehicles : [],
      ownedShops: p.ownedShops && typeof p.ownedShops === 'object' ? p.ownedShops : {},
      inventory: {
        ...def.inventory,
        ...(p.inventory && typeof p.inventory === 'object' ? p.inventory : {}),
      },
      voiceLang: p.voiceLang === 'zh-TW' ? 'zh-TW' : 'yue-HK',
      skipPassBoughtToday: Number.isFinite(p.skipPassBoughtToday)
        ? Math.max(0, Math.floor(p.skipPassBoughtToday as number))
        : 0,
      bankInterestFrac: Number.isFinite(p.bankInterestFrac)
        ? Math.max(0, Math.min(0.9999, p.bankInterestFrac as number))
        : 0,
      factionRep: {
        ...def.factionRep,
        ...(p.factionRep && typeof p.factionRep === 'object' ? p.factionRep : {}),
      },
      cleanedGraffitiIds: Array.isArray(p.cleanedGraffitiIds) ? p.cleanedGraffitiIds : [],
      collectedRadicalIds: Array.isArray(p.collectedRadicalIds) ? p.collectedRadicalIds : [],
      claimedRadicalMilestones: Array.isArray(p.claimedRadicalMilestones)
        ? p.claimedRadicalMilestones
        : [],
      civicProjects: Array.isArray(p.civicProjects) ? (p.civicProjects as CivicProjectId[]) : [],
      schoolStage: Number.isFinite(p.schoolStage)
        ? Math.max(0, Math.min(3, Math.floor(p.schoolStage as number)))
        : 0,
      bridgeTollDividend: Number.isFinite(p.bridgeTollDividend)
        ? Math.max(0, Math.floor(p.bridgeTollDividend as number))
        : 0,
      ownedPets: p.ownedPets && typeof p.ownedPets === 'object' ? p.ownedPets : {},
      activePetId: p.activePetId ?? null,
      gachaOwnedIds: Array.isArray(p.gachaOwnedIds) ? p.gachaOwnedIds : [],
      gachaShards: Number.isFinite(p.gachaShards) ? Math.max(0, Math.floor(p.gachaShards as number)) : 0,
      gachaPity: Number.isFinite(p.gachaPity) ? Math.max(0, Math.floor(p.gachaPity as number)) : 0,
      activeTrail: (p.activeTrail as DrivingTrailId) ?? 'none',
      discoveredZones,
      passportStamps: Array.isArray(p.passportStamps) ? p.passportStamps : ['campus_school'],
      festivalMode:
        p.festivalMode === 'cny' ||
        p.festivalMode === 'midautumn' ||
        p.festivalMode === 'dragonboat'
          ? p.festivalMode
          : 'none',
      riddleBestStreak: Number.isFinite(p.riddleBestStreak)
        ? Math.max(0, Math.floor(p.riddleBestStreak as number))
        : 0,
      collectorTitleUnlocked: Boolean(p.collectorTitleUnlocked),
      chefMealsCount: Number.isFinite(p.chefMealsCount)
        ? Math.max(0, Math.floor(p.chefMealsCount as number))
        : 0,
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
      dogManTotalCorrect: Number.isFinite(p.dogManTotalCorrect)
        ? Math.max(0, Math.floor(p.dogManTotalCorrect as number))
        : 0,
      dogManRecentIds: Array.isArray(p.dogManRecentIds)
        ? (p.dogManRecentIds.filter((x) => typeof x === 'number' && Number.isFinite(x)) as number[]).slice(-40)
        : [],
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
    applyAudioVoiceLang(state.voiceLang);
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

  const applyRobberSnatch = useCallback((): { lost: number; pouchProtected: boolean } => {
    const cur = stateRef.current;
    if (cur.coins <= 0) return { lost: 0, pouchProtected: false };
    const ratio = cur.career === 'detective' ? 0.12 : 0.25;
    const minLoss = cur.career === 'detective' ? 3 : 5;
    let lost = Math.min(cur.coins, Math.max(minLoss, Math.round(cur.coins * ratio)));
    const pouchProtected = (cur.inventory?.anti_theft_pouch ?? 0) > 0;
    if (pouchProtected) {
      lost = Math.max(1, Math.round(lost * 0.5));
    }
    commit({ ...cur, coins: cur.coins - lost });
    return { lost, pouchProtected };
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

  // ===== STAGE 2: ACQUIRABLE SHOPS & PASSIVE DIVIDENDS (+ MACAU SHORTCUT BRIDGE TOLLS!) =====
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
    const hasMacauShortcut = cur.civicProjects.includes('civic_macau_shortcut');
    if (keys.length === 0 && !hasMacauShortcut) return;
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
    let nextBridgeDiv = cur.bridgeTollDividend ?? 0;
    if (hasMacauShortcut) {
      const bumped = Math.min(2400, nextBridgeDiv + 120);
      if (bumped !== nextBridgeDiv) {
        nextBridgeDiv = bumped;
        changed = true;
      }
    }
    if (changed) {
      commit({ ...cur, ownedShops: nextShops, bridgeTollDividend: nextBridgeDiv });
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
      if (itemId === 'skip_pass' && (cur.skipPassBoughtToday ?? 0) >= MAX_SKIP_PASS_PER_DAY) {
        return false;
      }
      commit({
        ...cur,
        coins: cur.coins - price,
        skipPassBoughtToday:
          itemId === 'skip_pass'
            ? (cur.skipPassBoughtToday ?? 0) + 1
            : cur.skipPassBoughtToday ?? 0,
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
            ...nextInv,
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

  const setWhistleStars = useCallback(
    (stars: number) => {
      const cur = stateRef.current;
      const next = Math.max(0, Math.min(5, Math.floor(stars)));
      commit({ ...cur, whistleStars: next });
    },
    [commit]
  );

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
      bonusNote?: string,
      weatherMultiplier = 1
    ): MissionCompletionSummary => {
      const outcome = resolveRewardCompletion(
        stateRef.current,
        title,
        missionType,
        baseCoins,
        starsEarned,
        missionId,
        bonusNote,
        weatherMultiplier
      );
      commit(outcome.nextState);
      return outcome.summary;
    },
    [commit]
  );

  // ===== STAGE B ACTIONS =====
  const addCareerExp = useCallback(
    (careerId: CareerId, delta: number) => {
      const cur = stateRef.current;
      const prev = cur.careerExp[careerId] ?? 0;
      commit({
        ...cur,
        careerExp: { ...cur.careerExp, [careerId]: Math.max(0, prev + delta) },
      });
    },
    [commit]
  );

  const fundCivicProject = useCallback(
    (projectId: CivicProjectId, cost: number): 'owned' | 'bought' | 'insufficient' => {
      const cur = stateRef.current;
      if (cur.civicProjects.includes(projectId)) return 'owned';
      if (cur.coins < cost) return 'insufficient';
      commit({
        ...cur,
        coins: cur.coins - cost,
        civicProjects: [...cur.civicProjects, projectId],
      });
      return 'bought';
    },
    [commit]
  );

  const mergeCivicProjects = useCallback(
    (projects: CivicProjectId[]) => {
      const cur = stateRef.current;
      const merged = Array.from(new Set([...cur.civicProjects, ...projects])) as CivicProjectId[];
      if (merged.length === cur.civicProjects.length) return;
      commit({ ...cur, civicProjects: merged });
    },
    [commit]
  );

  const buyHouseUpgrade = useCallback(
    (houseId: string, upgradeId: HouseUpgradeId, cost: number): 'owned' | 'bought' | 'insufficient' => {
      const cur = stateRef.current;
      const list = cur.houseUpgrades[houseId] ?? [];
      if (list.includes(upgradeId)) return 'owned';
      if (cur.coins < cost) return 'insufficient';
      commit({
        ...cur,
        coins: cur.coins - cost,
        houseUpgrades: {
          ...cur.houseUpgrades,
          [houseId]: [...list, upgradeId],
        },
      });
      return 'bought';
    },
    [commit]
  );

  const buyPet = useCallback(
    (petId: PetId, price: number): 'owned' | 'bought' | 'insufficient' => {
      const cur = stateRef.current;
      if (cur.ownedPets[petId]) return 'owned';
      if (cur.coins < price) return 'insufficient';
      const entry: OwnedPetState = { id: petId, level: 1, happiness: 100, hasCollar: false };
      commit({
        ...cur,
        coins: cur.coins - price,
        ownedPets: { ...cur.ownedPets, [petId]: entry },
        activePetId: petId,
      });
      return 'bought';
    },
    [commit]
  );

  const equipPet = useCallback(
    (petId: PetId | null) => {
      const cur = stateRef.current;
      commit({ ...cur, activePetId: petId });
    },
    [commit]
  );

  const feedPet = useCallback(
    (petId: PetId, cost: number): boolean => {
      const cur = stateRef.current;
      const pet = cur.ownedPets[petId];
      if (!pet || cur.coins < cost) return false;
      commit({
        ...cur,
        coins: cur.coins - cost,
        ownedPets: {
          ...cur.ownedPets,
          [petId]: {
            ...pet,
            happiness: 100,
            level: Math.min(5, pet.level + 1),
          },
        },
      });
      return true;
    },
    [commit]
  );

  const buyPetCollar = useCallback(
    (petId: PetId, cost: number): 'owned' | 'bought' | 'insufficient' => {
      const cur = stateRef.current;
      const pet = cur.ownedPets[petId];
      if (!pet) return 'insufficient';
      if (pet.hasCollar) return 'owned';
      if (cur.coins < cost) return 'insufficient';
      commit({
        ...cur,
        coins: cur.coins - cost,
        ownedPets: {
          ...cur.ownedPets,
          [petId]: { ...pet, hasCollar: true },
        },
      });
      return 'bought';
    },
    [commit]
  );

  const pullGacha = useCallback(
    (cost: number): { ok: boolean; itemId?: string; isDuplicate?: boolean; usedPity?: boolean } => {
      const cur = stateRef.current;
      if (cur.coins < cost) return { ok: false };
      const unowned = GACHA_POOL.filter((g) => !cur.gachaOwnedIds.includes(g.id));
      let usedPity = false;
      let picked = GACHA_POOL[Math.floor(Math.random() * GACHA_POOL.length)];
      if (unowned.length > 0 && cur.gachaPity >= 9) {
        picked = unowned[Math.floor(Math.random() * unowned.length)];
        usedPity = true;
      } else {
        const roll = Math.random();
        const rarePool = GACHA_POOL.filter((g) => g.rarity === 'rare');
        const commonPool = GACHA_POOL.filter((g) => g.rarity === 'common');
        picked =
          roll < 0.35 && rarePool.length > 0
            ? rarePool[Math.floor(Math.random() * rarePool.length)]
            : commonPool[Math.floor(Math.random() * commonPool.length)] ?? GACHA_POOL[0];
      }
      const isDuplicate = cur.gachaOwnedIds.includes(picked.id);
      const nextOwned = isDuplicate ? cur.gachaOwnedIds : [...cur.gachaOwnedIds, picked.id];
      const nextShards = isDuplicate ? cur.gachaShards + 1 : cur.gachaShards;
      const nextPity = isDuplicate ? cur.gachaPity + 1 : 0;
      const nextTrail =
        picked.kind === 'trail' && picked.trailId && !isDuplicate ? picked.trailId : cur.activeTrail;
      commit({
        ...cur,
        coins: cur.coins - cost,
        gachaOwnedIds: nextOwned,
        gachaShards: nextShards,
        gachaPity: nextPity,
        activeTrail: nextTrail,
      });
      return { ok: true, itemId: picked.id, isDuplicate, usedPity };
    },
    [commit]
  );

  const redeemGachaShard = useCallback(
    (itemId: string, shardCost = 3): boolean => {
      const cur = stateRef.current;
      if (cur.gachaOwnedIds.includes(itemId) || cur.gachaShards < shardCost) return false;
      const item = GACHA_POOL.find((g) => g.id === itemId);
      commit({
        ...cur,
        gachaShards: cur.gachaShards - shardCost,
        gachaOwnedIds: [...cur.gachaOwnedIds, itemId],
        activeTrail: item?.kind === 'trail' && item.trailId ? item.trailId : cur.activeTrail,
      });
      return true;
    },
    [commit]
  );

  const setActiveTrail = useCallback(
    (trail: DrivingTrailId) => {
      commit({ ...stateRef.current, activeTrail: trail });
    },
    [commit]
  );

  const discoverZone = useCallback(
    (zoneId: DiscoveryZoneId): boolean => {
      const cur = stateRef.current;
      if (cur.discoveredZones.includes(zoneId)) return false;
      commit({
        ...cur,
        discoveredZones: [...cur.discoveredZones, zoneId],
      });
      return true;
    },
    [commit]
  );

  const addPassportStamp = useCallback(
    (stampId: string): boolean => {
      const cur = stateRef.current;
      if (cur.passportStamps.includes(stampId)) return false;
      commit({
        ...cur,
        passportStamps: [...cur.passportStamps, stampId],
        coins: cur.coins + 20,
      });
      return true;
    },
    [commit]
  );

  const setFestivalMode = useCallback(
    (mode: FestivalMode) => {
      commit({ ...stateRef.current, festivalMode: mode });
    },
    [commit]
  );

  const updateRiddleBestStreak = useCallback(
    (streak: number) => {
      const cur = stateRef.current;
      if (streak <= cur.riddleBestStreak) return;
      commit({ ...cur, riddleBestStreak: streak });
    },
    [commit]
  );

  const checkCollectorTitle = useCallback((): boolean => {
    const cur = stateRef.current;
    if (cur.collectorTitleUnlocked) return false;
    const hasAll = COLLECTOR_VEHICLE_IDS.every((id) => cur.unlockedVehicles.includes(id));
    if (!hasAll) return false;
    commit({ ...cur, collectorTitleUnlocked: true, coins: cur.coins + 300 });
    return true;
  }, [commit]);

  const addChefMeal = useCallback(() => {
    const cur = stateRef.current;
    commit({ ...cur, chefMealsCount: Math.min(5, cur.chefMealsCount + 1) });
  }, [commit]);

  const consumeChefMeal = useCallback((): boolean => {
    const cur = stateRef.current;
    if (cur.chefMealsCount <= 0) return false;
    commit({
      ...cur,
      chefMealsCount: cur.chefMealsCount - 1,
      stamina: Math.min(100, cur.stamina + 45),
    });
    return true;
  }, [commit]);

  const donateSchoolExpansion = useCallback(
    (stage: number, cost: number): 'done' | 'bought' | 'insufficient' => {
      const cur = stateRef.current;
      if ((cur.schoolStage ?? 0) >= stage) return 'done';
      if (cur.coins < cost) return 'insufficient';
      commit({
        ...cur,
        coins: cur.coins - cost,
        schoolStage: stage,
      });
      return 'bought';
    },
    [commit]
  );

  const syncSchoolStage = useCallback(
    (stage: number) => {
      const cur = stateRef.current;
      if (stage <= (cur.schoolStage ?? 0)) return;
      commit({ ...cur, schoolStage: Math.min(3, stage) });
    },
    [commit]
  );

  const processNewDayDawn = useCallback((): DawnBankEvent => {
    const cur = stateRef.current;
    const { nextState, event } = processDawnBankEvents(cur);
    commit(nextState);
    return event;
  }, [commit]);

  const resolveBankCrisis = useCallback(
    (crisisKind: 'cyber_attack' | 'collapse', pendingLost: number, saved: boolean) => {
      const cur = stateRef.current;
      const next = resolveBankCrisisOutcome(cur, crisisKind, pendingLost, saved);
      commit(next);
    },
    [commit]
  );

  const recordDogManRound = useCallback(
    (coinsEarned: number, correctCount: number, questionIds: number[]) => {
      const cur = stateRef.current;
      const mergedRecent = Array.from(
        new Set([...(cur.dogManRecentIds ?? []), ...questionIds])
      ).slice(-40);
      commit({
        ...cur,
        coins: Math.max(0, cur.coins + Math.max(0, Math.floor(coinsEarned))),
        dogManTotalCorrect: (cur.dogManTotalCorrect ?? 0) + Math.max(0, Math.floor(correctCount)),
        dogManRecentIds: mergedRecent,
      });
    },
    [commit]
  );

  const setVoiceLang = useCallback(
    (lang: VoiceLang) => {
      const cur = stateRef.current;
      applyAudioVoiceLang(lang);
      commit({ ...cur, voiceLang: lang });
    },
    [commit]
  );

  const toggleVoiceLang = useCallback((): VoiceLang => {
    const cur = stateRef.current;
    const next: VoiceLang = cur.voiceLang === 'yue-HK' ? 'zh-TW' : 'yue-HK';
    applyAudioVoiceLang(next);
    commit({ ...cur, voiceLang: next });
    return next;
  }, [commit]);

  const collectBridgeDividend = useCallback((): number => {
    const cur = stateRef.current;
    const amt = cur.bridgeTollDividend ?? 0;
    if (amt <= 0) return 0;
    commit({
      ...cur,
      coins: cur.coins + amt,
      bridgeTollDividend: 0,
    });
    return amt;
  }, [commit]);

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
    setWhistleStars,
    setRadioChannel,
    cycleRadioChannel,
    rotateFlashSale,
    selectCareer,
    buyOrEquipWardrobe,
    unlockVehicle,
    recordMastery,
    completeReward,
    addCareerExp,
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
    addChefMeal,
    consumeChefMeal,
    toggleSound,
    toggleDpad,
    toggleUnlockAllCareers,
    resetSave,
  };
}
