import type { GradeLevel } from '../types/game';
import {
  buildInitialCities,
  buildInitialOfficers,
  EUROPEAN_COUNTRIES,
  FACILITY_SPECS,
  FACTION_PRESET_COLORS,
  getTerrainAt,
  isLandTerrain,
  MAP_COLS,
  MAP_ROWS,
  OFFICER_SKILLS,
  RECOMMENDED_START_COUNTRIES,
  STRATAGEMS,
  TACTICS_BY_UNIT,
  TECH_TREE,
  UNIT_SPECS,
} from './europeMapData';
import type {
  AptitudeGrade,
  CountryCity,
  DekadName,
  EuropeFaction,
  EuropeGameState,
  EuropeOfficer,
  EuropePlayMode,
  EuropeUnitType,
  FacilityType,
  FieldUnit,
  HexCoord,
  LobbyPlayerSlot,
  OfficerSkillId,
  SandboxFacility,
  StratagemId,
  TurnLogEntry,
  VisualFxEvent,
} from './types';

export const HEX_SIZE = 2.6; // World units (Three.js) radius of each pointy-top hex
export const DEKAD_NAMES: readonly DekadName[] = ['上旬', '中旬', '下旬'];

const APTITUDE_RANK: Record<AptitudeGrade, number> = { C: 0, B: 1, A: 2, S: 3 };
const APTITUDE_MULT: Record<AptitudeGrade, number> = { C: 0.85, B: 1.0, A: 1.12, S: 1.25 };

let uidCounter = 1;
function nextUid(prefix: string): string {
  uidCounter += 1;
  return `${prefix}_${Date.now().toString(36)}_${uidCounter}`;
}

export function hexKey(col: number, row: number): string {
  return `${col},${row}`;
}

export function oddRToCube(col: number, row: number): { x: number; y: number; z: number } {
  const x = col - ((row - (row & 1)) >> 1);
  const z = row;
  const y = -x - z;
  return { x, y, z };
}

export function hexDistance(a: HexCoord, b: HexCoord): number {
  const ca = oddRToCube(a.col, a.row);
  const cb = oddRToCube(b.col, b.row);
  return Math.max(Math.abs(ca.x - cb.x), Math.abs(ca.y - cb.y), Math.abs(ca.z - cb.z));
}

export function hexNeighbors(col: number, row: number): HexCoord[] {
  const isOdd = (row & 1) === 1;
  const dirs = isOdd
    ? [
        [1, 0],
        [1, -1],
        [0, -1],
        [-1, 0],
        [0, 1],
        [1, 1],
      ]
    : [
        [1, 0],
        [0, -1],
        [-1, -1],
        [-1, 0],
        [-1, 1],
        [0, 1],
      ];
  const out: HexCoord[] = [];
  for (const [dc, dr] of dirs) {
    const nc = col + dc;
    const nr = row + dr;
    if (nc >= 0 && nc < MAP_COLS && nr >= 0 && nr < MAP_ROWS) {
      out.push({ col: nc, row: nr });
    }
  }
  return out;
}

/** Pointy-top odd-r hex center in 3D world space (X, Z) */
export function hexToWorld(col: number, row: number): { x: number; z: number } {
  const w = Math.sqrt(3) * HEX_SIZE;
  const h = 1.5 * HEX_SIZE;
  const x = (col + (row & 1 ? 0.5 : 0)) * w - (MAP_COLS * w) / 2;
  const z = row * h - (MAP_ROWS * h) / 2;
  return { x, z };
}

export function worldToHex(wx: number, wz: number): HexCoord {
  const w = Math.sqrt(3) * HEX_SIZE;
  const h = 1.5 * HEX_SIZE;
  const row = Math.round((wz + (MAP_ROWS * h) / 2) / h);
  const clampedRow = Math.max(0, Math.min(MAP_ROWS - 1, row));
  const col = Math.round((wx + (MAP_COLS * w) / 2) / w - (clampedRow & 1 ? 0.5 : 0));
  const clampedCol = Math.max(0, Math.min(MAP_COLS - 1, col));
  // Check exact nearest among candidate + neighbors
  let best: HexCoord = { col: clampedCol, row: clampedRow };
  let bestDist = Infinity;
  const candidates = [best, ...hexNeighbors(clampedCol, clampedRow)];
  for (const c of candidates) {
    const p = hexToWorld(c.col, c.row);
    const d = (p.x - wx) ** 2 + (p.z - wz) ** 2;
    if (d < bestDist) {
      bestDist = d;
      best = c;
    }
  }
  return best;
}

export function cloneState(state: EuropeGameState): EuropeGameState {
  return structuredClone(state);
}

function pushLog(
  state: EuropeGameState,
  text: string,
  tone: TurnLogEntry['tone'] = 'info'
): void {
  state.logs.unshift({
    id: nextUid('log'),
    turn: state.turnNumber,
    text,
    tone,
  });
  if (state.logs.length > 40) state.logs.length = 40;
}

function pushFx(
  state: EuropeGameState,
  col: number,
  row: number,
  text: string,
  color: string,
  kind: VisualFxEvent['kind']
): void {
  state.fxEvents.push({
    id: nextUid('fx'),
    col,
    row,
    text,
    color,
    kind,
    createdAt: Date.now(),
  });
  if (state.fxEvents.length > 20) {
    state.fxEvents = state.fxEvents.slice(-20);
  }
}

export function getActiveFaction(state: EuropeGameState): EuropeFaction {
  return state.factions[state.activeFactionIndex] ?? state.factions[0];
}

export function getUnitOfficers(state: EuropeGameState, unit: FieldUnit): EuropeOfficer[] {
  const list: EuropeOfficer[] = [];
  const main = state.officers[unit.mainOfficerId];
  if (main) list.push(main);
  for (const sid of unit.subOfficerIds) {
    const sub = state.officers[sid];
    if (sub) list.push(sub);
  }
  return list;
}

export function unitHasSkill(state: EuropeGameState, unit: FieldUnit, skill: OfficerSkillId): boolean {
  return getUnitOfficers(state, unit).some((o) => o.skill === skill);
}

export function getUnitCombinedStats(state: EuropeGameState, unit: FieldUnit): {
  ldr: number;
  war: number;
  int: number;
  aptitude: AptitudeGrade;
} {
  const officers = getUnitOfficers(state, unit);
  if (officers.length === 0) return { ldr: 70, war: 70, int: 70, aptitude: 'B' };
  const main = officers[0];
  let ldr = main.ldr;
  let war = main.war;
  let int = main.int;
  let bestApt: AptitudeGrade = main.aptitude[unit.unitType];
  for (let i = 1; i < officers.length; i++) {
    const sub = officers[i];
    // RTK11 rule: highest stat / sub bonus & highest aptitude among 1+2 officers!
    ldr = Math.max(ldr, Math.round(sub.ldr * 0.95));
    war = Math.max(war, Math.round(sub.war * 0.95));
    int = Math.max(int, Math.round(sub.int * 0.95));
    if (APTITUDE_RANK[sub.aptitude[unit.unitType]] > APTITUDE_RANK[bestApt]) {
      bestApt = sub.aptitude[unit.unitType];
    }
  }
  return { ldr, war, int, aptitude: bestApt };
}

export function getCityAt(state: EuropeGameState, col: number, row: number): CountryCity | null {
  for (const c of Object.values(state.cities)) {
    if (c.col === col && c.row === row) return c;
  }
  return null;
}

export function getUnitAt(state: EuropeGameState, col: number, row: number): FieldUnit | null {
  for (const u of Object.values(state.units)) {
    if (u.col === col && u.row === row) return u;
  }
  return null;
}

export function areAllies(state: EuropeGameState, fA: string | null, fB: string | null): boolean {
  if (!fA || !fB) return false;
  if (fA === fB) return true;
  const fac = state.factions.find((f) => f.id === fA);
  return Boolean(fac && (fac.allies[fB] ?? 0) > 0);
}

export function getCityOfficers(
  state: EuropeGameState,
  cityId: string,
  includeActed = true
): EuropeOfficer[] {
  const city = state.cities[cityId];
  if (!city) return [];
  return Object.values(state.officers).filter(
    (o) =>
      o.cityId === cityId &&
      o.factionId === city.factionId &&
      o.inUnitId === null &&
      (includeActed || !o.acted)
  );
}

export function getFreeOfficersInCity(state: EuropeGameState, cityId: string): EuropeOfficer[] {
  return Object.values(state.officers).filter(
    (o) => o.cityId === cityId && o.factionId === null && o.inUnitId === null
  );
}

export function getNearbyFreeOfficers(state: EuropeGameState, cityId: string): EuropeOfficer[] {
  const city = state.cities[cityId];
  if (!city) return [];
  return Object.values(state.officers).filter((o) => {
    if (o.factionId !== null || o.inUnitId !== null) return false;
    const oc = state.cities[o.cityId];
    if (!oc) return false;
    return hexDistance(city, oc) <= 6;
  });
}

/** Valid land hexes around a city (distance 1-2) for building sandbox facilities */
export function getCityBuildableHexes(state: EuropeGameState, cityId: string): HexCoord[] {
  const city = state.cities[cityId];
  if (!city) return [];
  const res: HexCoord[] = [];
  const seen = new Set<string>();
  const ring1 = hexNeighbors(city.col, city.row);
  const candidates = [...ring1];
  for (const h1 of ring1) {
    for (const h2 of hexNeighbors(h1.col, h1.row)) {
      if (hexDistance(city, h2) === 2) candidates.push(h2);
    }
  }
  for (const h of candidates) {
    const k = hexKey(h.col, h.row);
    if (seen.has(k)) continue;
    seen.add(k);
    const t = getTerrainAt(h.col, h.row);
    if (!isLandTerrain(t) || t === 'city') continue;
    // Must be closer to this city than any other city
    const dThis = hexDistance(city, h);
    let closest = true;
    for (const other of Object.values(state.cities)) {
      if (other.id !== cityId && hexDistance(other, h) < dThis) {
        closest = false;
        break;
      }
    }
    if (!closest) continue;
    if (state.facilities[k]) continue;
    if (getUnitAt(state, h.col, h.row)) continue;
    res.push(h);
  }
  return res;
}

/** Find absorbable pairs: two adjacent identical facilities belonging to cityId where target.level < 3 */
export function getAbsorbablePairs(
  state: EuropeGameState,
  cityId: string
): Array<{ target: SandboxFacility; sacrifice: SandboxFacility }> {
  const cityFacs = Object.values(state.facilities).filter(
    (f) => f.cityId === cityId && FACILITY_SPECS[f.type].absorbable && f.level < 3
  );
  const pairs: Array<{ target: SandboxFacility; sacrifice: SandboxFacility }> = [];
  const seen = new Set<string>();
  for (const a of cityFacs) {
    for (const n of hexNeighbors(a.col, a.row)) {
      const b = state.facilities[hexKey(n.col, n.row)];
      if (!b || b.cityId !== cityId || b.type !== a.type) continue;
      const pairKey = [a.key, b.key].sort().join('|');
      if (seen.has(pairKey)) continue;
      seen.add(pairKey);
      // Higher level absorbs lower level
      if (a.level >= b.level) pairs.push({ target: a, sacrifice: b });
      else pairs.push({ target: b, sacrifice: a });
    }
  }
  return pairs;
}

/** Compute expected monthly gold & annual July food output for a city (includes Mint/Granary +50% & levels!) */
export function computeCityEconomyPreview(state: EuropeGameState, cityId: string): {
  monthlyGold: number;
  julyFood: number;
  mintBonusCount: number;
  granaryBonusCount: number;
} {
  const city = state.cities[cityId];
  if (!city) return { monthlyGold: 0, julyFood: 0, mintBonusCount: 0, granaryBonusCount: 0 };
  const fac = state.factions.find((f) => f.id === city.factionId);
  let gold = 180; // base capital commerce
  let food = 900; // base harvest
  let mintBonusCount = 0;
  let granaryBonusCount = 0;

  for (const f of Object.values(state.facilities)) {
    if (f.cityId !== cityId) continue;
    const lvlMult = f.level === 3 ? 2.0 : f.level === 2 ? 1.5 : 1.0;
    if (f.type === 'market') {
      const adjMints = hexNeighbors(f.col, f.row).filter(
        (n) => state.facilities[hexKey(n.col, n.row)]?.type === 'mint'
      ).length;
      if (adjMints > 0) mintBonusCount += 1;
      gold += Math.round(130 * lvlMult * (1 + 0.5 * adjMints));
    } else if (f.type === 'farm') {
      const adjGranaries = hexNeighbors(f.col, f.row).filter(
        (n) => state.facilities[hexKey(n.col, n.row)]?.type === 'granary'
      ).length;
      if (adjGranaries > 0) granaryBonusCount += 1;
      food += Math.round(620 * lvlMult * (1 + 0.5 * adjGranaries));
    }
  }

  // Officer skills
  const offs = getCityOfficers(state, cityId, true);
  if (offs.some((o) => o.skill === 'rich')) gold += 250;
  if (offs.some((o) => o.skill === 'harvest')) food += 800;

  // Tech bonuses
  if (fac?.researchedTechs.includes('trade_boom')) gold = Math.round(gold * 1.25);
  if (fac?.researchedTechs.includes('harvest_boom')) food = Math.round(food * 1.25);

  return { monthlyGold: gold, julyFood: food, mintBonusCount, granaryBonusCount };
}

/**
 * Create a brand-new Europe RTK11 game state!
 */
export function createInitialEuropeState(options: {
  playMode: EuropePlayMode;
  humanSlots: LobbyPlayerSlot[];
  aiCount: number;
}): EuropeGameState {
  const cities = buildInitialCities();
  const officers = buildInitialOfficers();
  const facilities: Record<string, SandboxFacility> = {};
  const factions: EuropeFaction[] = [];

  const usedCountries = new Set<string>();
  const usedOfficers = new Set<string>();

  const pickBestOfficerForCity = (cityId: string): EuropeOfficer => {
    const local = Object.values(officers).find(
      (o) => o.cityId === cityId && !usedOfficers.has(o.id)
    );
    if (local) return local;
    const any = Object.values(officers).find((o) => !usedOfficers.has(o.id));
    return any ?? Object.values(officers)[0];
  };

  const setupFaction = (
    id: string,
    name: string,
    countryId: string,
    color: string,
    accentColor: string,
    isHuman: boolean,
    peerId: string | null,
    playerSlot: number,
    gradeLevel: GradeLevel
  ) => {
    let targetCountry = countryId;
    if (!cities[targetCountry] || usedCountries.has(targetCountry)) {
      targetCountry =
        RECOMMENDED_START_COUNTRIES.find((cid) => !usedCountries.has(cid)) ??
        EUROPEAN_COUNTRIES.find((c) => !usedCountries.has(c.id))?.id ??
        'fr';
    }
    usedCountries.add(targetCountry);
    const city = cities[targetCountry];
    city.factionId = id;
    city.gold += 600;
    city.food += 1800;
    city.troops += 2000;

    // Assign 3 starting officers to this faction's capital!
    const assignedIds: string[] = [];
    for (let k = 0; k < 3; k++) {
      const off = pickBestOfficerForCity(targetCountry);
      usedOfficers.add(off.id);
      off.factionId = id;
      off.cityId = targetCountry;
      off.loyalty = 100;
      assignedIds.push(off.id);
    }

    // Starter sandbox facilities (1 market + 1 farm) on adjacent land hexes
    const adjLand = hexNeighbors(city.col, city.row).filter((h) => {
      const t = getTerrainAt(h.col, h.row);
      return isLandTerrain(t) && t !== 'city' && !facilities[hexKey(h.col, h.row)];
    });
    if (adjLand[0]) {
      const k = hexKey(adjLand[0].col, adjLand[0].row);
      facilities[k] = { key: k, col: adjLand[0].col, row: adjLand[0].row, cityId: targetCountry, type: 'market', level: 1 };
    }
    if (adjLand[1]) {
      const k = hexKey(adjLand[1].col, adjLand[1].row);
      facilities[k] = { key: k, col: adjLand[1].col, row: adjLand[1].row, cityId: targetCountry, type: 'farm', level: 1 };
    }

    factions.push({
      id,
      name: name || `${city.name}聯盟`,
      color,
      accentColor,
      leaderOfficerId: assignedIds[0],
      isHuman,
      peerId,
      playerSlot,
      gradeLevel,
      ap: 140,
      maxAp: 255,
      techPoints: 80,
      researchedTechs: [],
      allies: {},
      defeated: false,
      quizzesAnswered: 0,
      quizzesCorrect: 0,
    });
  };

  // Setup human players (1..4)
  options.humanSlots.forEach((slot, idx) => {
    const preset = FACTION_PRESET_COLORS[idx % FACTION_PRESET_COLORS.length];
    const country = cities[slot.countryId] ?? cities['fr'];
    setupFaction(
      `fac_p${idx + 1}`,
      slot.name.trim() || `玩家${idx + 1}（${country.name}）`,
      slot.countryId,
      slot.color || preset.color,
      preset.accent,
      true,
      slot.peerId,
      slot.slot,
      slot.gradeLevel
    );
  });

  // Setup AI factions
  const totalAi = Math.max(0, Math.min(5, options.aiCount));
  for (let i = 0; i < totalAi; i++) {
    const preset = FACTION_PRESET_COLORS[(options.humanSlots.length + i) % FACTION_PRESET_COLORS.length];
    const nextCountry =
      RECOMMENDED_START_COUNTRIES.find((cid) => !usedCountries.has(cid)) ??
      EUROPEAN_COUNTRIES.find((c) => !usedCountries.has(c.id))?.id ??
      'pl';
    const city = cities[nextCountry];
    setupFaction(
      `fac_ai_${i + 1}`,
      `${city.name}文化團 (AI)`,
      nextCountry,
      preset.color,
      preset.accent,
      false,
      null,
      -1,
      'mid'
    );
  }

  // Remaining unassigned cities have modest neutral garrisons so conquering feels rewarding
  for (const c of Object.values(cities)) {
    if (!c.factionId) {
      c.troops = 2600;
      c.defense = 380;
      c.maxDefense = 600;
    }
  }

  const state: EuropeGameState = {
    year: 2027,
    month: 1,
    dekadIndex: 0,
    turnNumber: 1,
    activeFactionIndex: 0,
    factions,
    cities,
    officers,
    units: {},
    facilities,
    fireHexes: {},
    logs: [],
    fxEvents: [],
    winnerFactionId: null,
    playMode: options.playMode,
  };

  pushLog(
    state,
    `🎉 歐洲中文三國志開局！共 20 個歐洲國家，${factions.length} 個勢力角逐歐洲中文文化大聯盟！`,
    'good'
  );
  return state;
}

/**
 * Compute all reachable hexes for a FieldUnit (Dijkstra with terrain cost, sea boat switch, and ZOC!)
 */
export function getReachableHexes(state: EuropeGameState, unitId: string): HexCoord[] {
  const unit = state.units[unitId];
  if (!unit || unit.movedThisTurn || unit.acted || unit.confusedTurns > 0) return [];
  const faction = state.factions.find((f) => f.id === unit.factionId);
  const spec = UNIT_SPECS[unit.unitType];
  let maxMove = spec.movePoints;
  if (unit.unitType === 'bike' && faction?.researchedTechs.includes('bike_turbo')) maxMove += 1;
  if (unit.unitType === 'sportscar' && faction?.researchedTechs.includes('car_turbo')) maxMove += 1;
  if (unit.unitType === 'boat' && faction?.researchedTechs.includes('navy_master')) maxMove += 1;

  const ignoreZoc = unitHasSkill(state, unit, 'flying');
  const bestCost = new Map<string, number>();
  const startKey = hexKey(unit.col, unit.row);
  bestCost.set(startKey, 0);

  const queue: Array<{ col: number; row: number; cost: number }> = [
    { col: unit.col, row: unit.row, cost: 0 },
  ];

  const isEnemyAdjacent = (col: number, row: number): boolean => {
    if (ignoreZoc) return false;
    for (const n of hexNeighbors(col, row)) {
      const occ = getUnitAt(state, n.col, n.row);
      if (occ && !areAllies(state, unit.factionId, occ.factionId)) return true;
    }
    return false;
  };

  while (queue.length > 0) {
    queue.sort((a, b) => a.cost - b.cost);
    const cur = queue.shift()!;
    const curKey = hexKey(cur.col, cur.row);
    if (cur.cost > (bestCost.get(curKey) ?? Infinity)) continue;

    // ZOC check: if we stepped adjacent to an enemy (not starting tile), we can't move further
    if (curKey !== startKey && isEnemyAdjacent(cur.col, cur.row)) {
      continue;
    }

    for (const n of hexNeighbors(cur.col, cur.row)) {
      const terrain = getTerrainAt(n.col, n.row);
      if (terrain === 'mountain') continue;
      // Cannot pass through enemy units or enemy cities
      const occUnit = getUnitAt(state, n.col, n.row);
      if (occUnit && occUnit.id !== unit.id) continue;
      const occCity = getCityAt(state, n.col, n.row);
      if (occCity && occCity.factionId !== unit.factionId) continue;

      let stepCost = 1;
      if (terrain === 'forest') stepCost = unit.unitType === 'sportscar' ? 2 : 1.5;
      else if (terrain === 'pass') stepCost = 1.5;
      else if (terrain === 'sea') stepCost = unit.unitType === 'boat' ? 1 : 2;
      else if (terrain === 'city') stepCost = 1;

      const nextCost = cur.cost + stepCost;
      if (nextCost > maxMove) continue;
      const nk = hexKey(n.col, n.row);
      if (nextCost < (bestCost.get(nk) ?? Infinity)) {
        bestCost.set(nk, nextCost);
        queue.push({ col: n.col, row: n.row, cost: nextCost });
      }
    }
  }

  const out: HexCoord[] = [];
  for (const [k] of bestCost.entries()) {
    if (k === startKey) continue;
    const [c, r] = k.split(',').map(Number);
    // Cannot end on friendly city unless using 回城 command (actually allowing ending on friendly city to garrison is handy!)
    out.push({ col: c, row: r });
  }
  return out;
}

/** Valid attack target hexes from unit's current position */
export function getAttackTargets(state: EuropeGameState, unitId: string): HexCoord[] {
  const unit = state.units[unitId];
  if (!unit || unit.acted || unit.confusedTurns > 0) return [];
  const spec = UNIT_SPECS[unit.unitType];
  const targets: HexCoord[] = [];

  for (const u of Object.values(state.units)) {
    if (areAllies(state, unit.factionId, u.factionId)) continue;
    const d = hexDistance(unit, u);
    if (d >= spec.rangeMin && d <= spec.rangeMax) {
      targets.push({ col: u.col, row: u.row });
    }
  }
  for (const c of Object.values(state.cities)) {
    if (c.factionId && areAllies(state, unit.factionId, c.factionId)) continue;
    const d = hexDistance(unit, c);
    if (d >= spec.rangeMin && d <= spec.rangeMax) {
      targets.push({ col: c.col, row: c.row });
    }
  }
  return targets;
}

/** Valid stratagem target hexes */
export function getStratagemTargets(
  state: EuropeGameState,
  unitId: string,
  stratagemId: StratagemId
): HexCoord[] {
  const unit = state.units[unitId];
  if (!unit || unit.acted || unit.confusedTurns > 0) return [];
  const spec = STRATAGEMS[stratagemId];
  const willCost = unitHasSkill(state, unit, 'hundred_plans') ? 1 : spec.willCost;
  if (unit.will < willCost) return [];
  if (stratagemId === 'ambush' && getTerrainAt(unit.col, unit.row) !== 'forest') {
    return [];
  }

  const out: HexCoord[] = [];
  if (stratagemId === 'encourage') {
    for (const u of Object.values(state.units)) {
      if (areAllies(state, unit.factionId, u.factionId) && hexDistance(unit, u) <= spec.range) {
        out.push({ col: u.col, row: u.row });
      }
    }
    return out;
  }

  for (const u of Object.values(state.units)) {
    if (!areAllies(state, unit.factionId, u.factionId) && hexDistance(unit, u) <= spec.range) {
      out.push({ col: u.col, row: u.row });
    }
  }
  if (stratagemId === 'fire') {
    for (const c of Object.values(state.cities)) {
      if ((!c.factionId || !areAllies(state, unit.factionId, c.factionId)) && hexDistance(unit, c) <= spec.range) {
        out.push({ col: c.col, row: c.row });
      }
    }
  }
  return out;
}

export function getAvailableTactics(state: EuropeGameState, unitId: string) {
  const unit = state.units[unitId];
  if (!unit) return [];
  const { aptitude } = getUnitCombinedStats(state, unit);
  const rank = APTITUDE_RANK[aptitude];
  return TACTICS_BY_UNIT[unit.unitType].filter(
    (t) => rank >= APTITUDE_RANK[t.minAptitude] && unit.will >= t.willCost
  );
}

// ============================================================
// SANDBOX DOMESTIC ACTIONS
// ============================================================

export function buildFacility(
  prev: EuropeGameState,
  cityId: string,
  officerId: string,
  facilityType: FacilityType,
  col: number,
  row: number,
  quizCorrect: boolean
): EuropeGameState {
  const state = cloneState(prev);
  const faction = getActiveFaction(state);
  const city = state.cities[cityId];
  const officer = state.officers[officerId];
  const spec = FACILITY_SPECS[facilityType];
  if (!city || !officer || city.factionId !== faction.id || officer.acted) return prev;
  const goldCost = officer.skill === 'fortify' ? Math.round(spec.goldCost * 0.7) : spec.goldCost;
  if (faction.ap < spec.apCost || city.gold < goldCost) return prev;
  const k = hexKey(col, row);
  if (state.facilities[k]) return prev;

  faction.ap -= spec.apCost;
  city.gold -= goldCost;
  officer.acted = true;
  faction.quizzesAnswered += 1;
  if (quizCorrect) faction.quizzesCorrect += 1;

  // Quiz bonus: correct answer gives Lv.2 immediately for absorbable buildings OR refunds 40% gold + P points!
  const startLevel: 1 | 2 = quizCorrect && spec.absorbable ? 2 : 1;
  state.facilities[k] = {
    key: k,
    col,
    row,
    cityId,
    type: facilityType,
    level: startLevel,
  };
  if (quizCorrect) {
    faction.techPoints += 25;
    if (!spec.absorbable) {
      city.gold += Math.round(goldCost * 0.35);
    }
    pushLog(
      state,
      `✨ ${officer.name}答對中文題，在${city.name}建起「${spec.emoji}${spec.name}${startLevel > 1 ? ' Lv.2' : ''}」！(+25 P點)`,
      'good'
    );
    pushFx(state, col, row, `${spec.emoji}${spec.name}${startLevel > 1 ? ' Lv.2!' : '!'}`, '#10b981', 'build');
  } else {
    pushLog(state, `🏗️ ${officer.name}在${city.name}建好了「${spec.emoji}${spec.name} Lv.1」。`, 'info');
    pushFx(state, col, row, `${spec.emoji}${spec.name}`, '#38bdf8', 'build');
  }
  return state;
}

export function absorbFacility(
  prev: EuropeGameState,
  cityId: string,
  officerId: string,
  targetKey: string,
  sacrificeKey: string,
  quizCorrect: boolean
): EuropeGameState {
  const state = cloneState(prev);
  const faction = getActiveFaction(state);
  const city = state.cities[cityId];
  const officer = state.officers[officerId];
  const target = state.facilities[targetKey];
  const sacrifice = state.facilities[sacrificeKey];
  if (!city || !officer || !target || !sacrifice || officer.acted) return prev;
  if (target.type !== sacrifice.type || target.level >= 3) return prev;
  if (faction.ap < 20 || city.gold < 150) return prev;

  faction.ap -= 20;
  city.gold -= 150;
  officer.acted = true;
  faction.quizzesAnswered += 1;
  if (quizCorrect) faction.quizzesCorrect += 1;

  delete state.facilities[sacrificeKey];
  const nextLvl = Math.min(3, target.level + (quizCorrect ? 2 : 1)) as 1 | 2 | 3;
  target.level = nextLvl;
  if (quizCorrect) faction.techPoints += 30;

  const spec = FACILITY_SPECS[target.type];
  pushLog(
    state,
    `⬆️ ${officer.name}進行吸收合併！${city.name}的「${spec.emoji}${spec.name}」升級至 Lv.${nextLvl}！`,
    'good'
  );
  pushFx(state, target.col, target.row, `Lv.${nextLvl} 合併升級!`, '#f59e0b', 'build');
  return state;
}

export function patrolCity(
  prev: EuropeGameState,
  cityId: string,
  officerId: string,
  quizCorrect: boolean
): EuropeGameState {
  const state = cloneState(prev);
  const faction = getActiveFaction(state);
  const city = state.cities[cityId];
  const officer = state.officers[officerId];
  if (!city || !officer || city.factionId !== faction.id || officer.acted) return prev;
  if (faction.ap < 15 || city.gold < 80) return prev;

  faction.ap -= 15;
  city.gold -= 80;
  officer.acted = true;
  faction.quizzesAnswered += 1;
  if (quizCorrect) faction.quizzesCorrect += 1;

  let gain = Math.round(10 + officer.chr * 0.12);
  if (officer.skill === 'guard') gain = Math.round(gain * 1.5);
  if (quizCorrect) {
    gain = Math.round(gain * 1.5);
    faction.techPoints += 20;
  }
  city.order = Math.min(100, city.order + gain);
  // Also repair city defense a bit!
  const defGain = officer.skill === 'fortify' ? 120 : 60;
  city.defense = Math.min(city.maxDefense, city.defense + defGain);

  pushLog(
    state,
    `🚔 ${officer.name}巡查${city.name}，治安 +${gain}（目前 ${city.order}），城防修復 +${defGain}！`,
    'good'
  );
  pushFx(state, city.col, city.row, `治安 +${gain}`, '#22c55e', 'heal');
  return state;
}

export function recruitTroops(
  prev: EuropeGameState,
  cityId: string,
  officerId: string,
  quizCorrect: boolean
): EuropeGameState {
  const state = cloneState(prev);
  const faction = getActiveFaction(state);
  const city = state.cities[cityId];
  const officer = state.officers[officerId];
  if (!city || !officer || city.factionId !== faction.id || officer.acted) return prev;
  if (faction.ap < 20 || city.gold < 220) return prev;

  faction.ap -= 20;
  city.gold -= 220;
  officer.acted = true;
  faction.quizzesAnswered += 1;
  if (quizCorrect) faction.quizzesCorrect += 1;

  const barracksBonus = Object.values(state.facilities)
    .filter((f) => f.cityId === cityId && f.type === 'barracks')
    .reduce((acc, f) => acc + f.level * 350, 0);

  let amount = 1000 + Math.round(officer.chr * 10) + barracksBonus;
  if (officer.skill === 'fame') amount = Math.round(amount * 1.5);
  if (quizCorrect) {
    amount = Math.round(amount * 1.45);
    faction.techPoints += 20;
  }
  city.troops += amount;
  city.order = Math.max(20, city.order - (quizCorrect ? 5 : 10));

  pushLog(
    state,
    `👥 ${officer.name}在${city.name}招募了 ${amount} 名隊員！（治安降至 ${city.order}）`,
    'good'
  );
  pushFx(state, city.col, city.row, `隊員 +${amount}`, '#38bdf8', 'heal');
  return state;
}

export function produceEquipment(
  prev: EuropeGameState,
  cityId: string,
  officerId: string,
  unitType: EuropeUnitType,
  quizCorrect: boolean
): EuropeGameState {
  const state = cloneState(prev);
  const faction = getActiveFaction(state);
  const city = state.cities[cityId];
  const officer = state.officers[officerId];
  const spec = UNIT_SPECS[unitType];
  if (!city || !officer || city.factionId !== faction.id || officer.acted) return prev;
  if (faction.ap < 20 || city.gold < spec.equipCostGold) return prev;

  faction.ap -= 20;
  city.gold -= spec.equipCostGold;
  officer.acted = true;
  faction.quizzesAnswered += 1;
  if (quizCorrect) faction.quizzesCorrect += 1;

  let amount = spec.equipBatch + Math.round(officer.pol * 8);
  const matchingFac: FacilityType =
    unitType === 'sportscar'
      ? 'garage'
      : unitType === 'firetruck'
        ? 'workshop'
        : unitType === 'boat'
          ? 'shipyard'
          : 'smithy';
  const facLvl = Object.values(state.facilities)
    .filter((f) => f.cityId === cityId && f.type === matchingFac)
    .reduce((acc, f) => acc + f.level, 0);
  amount += facLvl * 450;

  if (officer.skill === 'craftsman') amount = Math.round(amount * 1.5);
  if (unitType === 'sportscar' && officer.skill === 'breeder') amount = Math.round(amount * 2);
  if (unitType === 'boat' && officer.skill === 'shipwright') amount = Math.round(amount * 2);
  if (quizCorrect) {
    amount = Math.round(amount * 1.45);
    faction.techPoints += 20;
  }

  city.equip[unitType] += amount;
  pushLog(
    state,
    `🔧 ${officer.name}在${city.name}造好了 ${amount} 輛「${spec.emoji}${spec.name}」！`,
    'good'
  );
  pushFx(state, city.col, city.row, `${spec.emoji}+${amount}`, '#f59e0b', 'build');
  return state;
}

export function recruitOfficer(
  prev: EuropeGameState,
  cityId: string,
  officerId: string,
  targetOfficerId: string,
  quizCorrect: boolean
): EuropeGameState {
  const state = cloneState(prev);
  const faction = getActiveFaction(state);
  const city = state.cities[cityId];
  const officer = state.officers[officerId];
  const target = state.officers[targetOfficerId];
  if (!city || !officer || !target || city.factionId !== faction.id || officer.acted) return prev;
  if (target.factionId !== null || faction.ap < 20 || city.gold < 120) return prev;

  faction.ap -= 20;
  city.gold -= 120;
  officer.acted = true;
  faction.quizzesAnswered += 1;
  if (quizCorrect) faction.quizzesCorrect += 1;

  const success = quizCorrect || officer.skill === 'orator' || Math.random() < 0.45;
  if (success) {
    target.factionId = faction.id;
    target.cityId = cityId;
    target.loyalty = 95;
    target.acted = false;
    faction.techPoints += 35;
    pushLog(
      state,
      `🤝 登庸成功！「${target.emoji}${target.name}（${OFFICER_SKILLS[target.skill].name}）」加入了${faction.name}！`,
      'good'
    );
    pushFx(state, city.col, city.row, `${target.name}加入!`, '#a855f7', 'capture');
  } else {
    pushLog(state, `😅 ${target.name}還在考慮中，答對中文題再來邀請一次吧！`, 'warn');
  }
  return state;
}

// ============================================================
// MILITARY: DISPATCH, MOVE, ATTACK, TACTIC, STRATAGEM, DUEL
// ============================================================

export function dispatchUnit(
  prev: EuropeGameState,
  cityId: string,
  mainOfficerId: string,
  subOfficerIds: string[],
  unitType: Exclude<EuropeUnitType, 'boat'>,
  troopsRequested: number
): EuropeGameState {
  const state = cloneState(prev);
  const faction = getActiveFaction(state);
  const city = state.cities[cityId];
  const main = state.officers[mainOfficerId];
  if (!city || !main || city.factionId !== faction.id || main.inUnitId || main.acted) return prev;
  if (faction.ap < 20) return prev;

  const troops = Math.min(troopsRequested, city.troops, city.equip[unitType], 6000);
  if (troops < 500) return prev;

  // Find open adjacent hex around city (empty land preferred, then land with facility, then sea)
  const neighbors = hexNeighbors(city.col, city.row);
  const spawnHex =
    neighbors.find((h) => {
      const t = getTerrainAt(h.col, h.row);
      return isLandTerrain(t) && t !== 'city' && !state.facilities[hexKey(h.col, h.row)] && !getUnitAt(state, h.col, h.row);
    }) ??
    neighbors.find((h) => {
      const t = getTerrainAt(h.col, h.row);
      return isLandTerrain(t) && t !== 'city' && !getUnitAt(state, h.col, h.row);
    }) ??
    neighbors.find((h) => getTerrainAt(h.col, h.row) === 'sea' && !getUnitAt(state, h.col, h.row));

  if (!spawnHex) return prev;

  const validSubs = subOfficerIds
    .slice(0, 2)
    .filter((sid) => {
      const s = state.officers[sid];
      return s && s.id !== main.id && s.cityId === cityId && s.factionId === faction.id && !s.inUnitId && !s.acted;
    });

  const foodCost = Math.min(city.food, Math.round(troops * 0.45));
  city.troops -= troops;
  city.equip[unitType] -= troops;
  city.food -= foodCost;
  faction.ap -= 20;

  const spawnTerrain = getTerrainAt(spawnHex.col, spawnHex.row);
  const maxWill = faction.researchedTechs.includes('drill_will') ? 120 : 100;
  const uid = nextUid('u');

  state.units[uid] = {
    id: uid,
    factionId: faction.id,
    mainOfficerId: main.id,
    subOfficerIds: validSubs,
    unitType: spawnTerrain === 'sea' ? 'boat' : unitType,
    baseLandType: unitType,
    col: spawnHex.col,
    row: spawnHex.row,
    troops,
    maxTroops: troops,
    will: maxWill,
    food: Math.max(400, foodCost),
    acted: false,
    movedThisTurn: false,
    confusedTurns: 0,
    facing: 0,
  };

  main.inUnitId = uid;
  main.acted = true;
  for (const sid of validSubs) {
    state.officers[sid].inUnitId = uid;
    state.officers[sid].acted = true;
  }

  const spec = UNIT_SPECS[unitType];
  const subText =
    validSubs.length > 0 ? `＋${validSubs.map((s) => state.officers[s].name).join('、')}` : '';
  pushLog(
    state,
    `🚩 ${main.name}${subText} 率領 ${troops} 人「${spec.emoji}${spec.name}」從${city.name}出發！`,
    'good'
  );
  pushFx(state, spawnHex.col, spawnHex.row, `${spec.emoji}出征!`, faction.color, 'build');
  return state;
}

export function moveUnit(
  prev: EuropeGameState,
  unitId: string,
  toCol: number,
  toRow: number
): EuropeGameState {
  const state = cloneState(prev);
  const unit = state.units[unitId];
  if (!unit || unit.movedThisTurn || unit.acted || unit.confusedTurns > 0) return prev;

  const reachable = getReachableHexes(state, unitId);
  if (!reachable.some((h) => h.col === toCol && h.row === toRow)) return prev;

  const fromW = hexToWorld(unit.col, unit.row);
  const toW = hexToWorld(toCol, toRow);
  unit.facing = Math.atan2(toW.x - fromW.x, toW.z - fromW.z);

  // If moving onto own city, return troops & officers to city!
  const destCity = getCityAt(state, toCol, toRow);
  if (destCity && destCity.factionId === unit.factionId) {
    return recallUnitToCity(state, unitId, destCity.id);
  }

  unit.col = toCol;
  unit.row = toRow;
  unit.movedThisTurn = true;

  // Automatic boat <-> land vehicle transformation!
  const terrain = getTerrainAt(toCol, toRow);
  if (terrain === 'sea') {
    unit.unitType = 'boat';
  } else {
    unit.unitType = unit.baseLandType;
  }

  // Walking into burning hex deals minor fire damage unless Fire God
  const fk = hexKey(toCol, toRow);
  if (state.fireHexes[fk] && !unitHasSkill(state, unit, 'fire_god')) {
    const dmg = Math.min(unit.troops - 100, 260);
    if (dmg > 0) {
      unit.troops -= dmg;
      pushFx(state, toCol, toRow, `🔥-${dmg}`, '#f97316', 'fire');
    }
  }

  return state;
}

export function recallUnitToCity(
  prev: EuropeGameState,
  unitId: string,
  targetCityId?: string
): EuropeGameState {
  const state = cloneState(prev);
  const unit = state.units[unitId];
  if (!unit) return prev;

  let city = targetCityId ? state.cities[targetCityId] : null;
  if (!city) {
    // Nearest friendly city
    const friendly = Object.values(state.cities).filter((c) => c.factionId === unit.factionId);
    friendly.sort((a, b) => hexDistance(unit, a) - hexDistance(unit, b));
    city = friendly[0] ?? null;
  }
  if (!city) return prev;

  city.troops += unit.troops;
  city.food += unit.food;
  city.equip[unit.baseLandType] += Math.round(unit.troops * 0.85);

  for (const off of getUnitOfficers(state, unit)) {
    off.inUnitId = null;
    off.cityId = city.id;
    off.acted = true;
  }
  delete state.units[unitId];
  pushLog(state, `🏠 部隊已平安回到${city.name}休整！`, 'info');
  return state;
}

function disbandDefeatedUnit(
  state: EuropeGameState,
  defeated: FieldUnit,
  victorFactionId: string,
  victorUnit?: FieldUnit
): void {
  const victorFaction = state.factions.find((f) => f.id === victorFactionId);
  const hasCapture = victorUnit ? unitHasSkill(state, victorUnit, 'capture') : false;
  const victorCities = Object.values(state.cities).filter((c) => c.factionId === victorFactionId);
  const defenderCities = Object.values(state.cities).filter((c) => c.factionId === defeated.factionId);

  for (const off of getUnitOfficers(state, defeated)) {
    off.inUnitId = null;
    off.acted = true;
    // Capture / friendly recruitment chance!
    if ((hasCapture || Math.random() < 0.25) && victorCities[0] && victorFaction) {
      // Never capture another faction's leader if they still have cities
      const defFac = state.factions.find((f) => f.id === defeated.factionId);
      if (defFac && defFac.leaderOfficerId === off.id && defenderCities.length > 0) {
        off.cityId = defenderCities[0].id;
        continue;
      }
      off.factionId = victorFactionId;
      off.cityId = victorCities[0].id;
      off.loyalty = 90;
      pushLog(
        state,
        `🌟 ${off.name}佩服${victorFaction.name}的中文實力，開心加入了團隊！`,
        'good'
      );
    } else if (defenderCities[0]) {
      off.cityId = defenderCities[0].id;
    } else {
      off.factionId = null; // becomes free officer
    }
  }
  delete state.units[defeated.id];
}

function checkFactionEliminationAndVictory(state: EuropeGameState): void {
  for (const fac of state.factions) {
    if (fac.defeated) continue;
    const ownedCities = Object.values(state.cities).filter((c) => c.factionId === fac.id);
    if (ownedCities.length === 0) {
      fac.defeated = true;
      // Remove leftover field units
      for (const u of Object.values(state.units)) {
        if (u.factionId === fac.id) {
          for (const off of getUnitOfficers(state, u)) {
            off.inUnitId = null;
            off.factionId = null;
          }
          delete state.units[u.id];
        }
      }
      for (const o of Object.values(state.officers)) {
        if (o.factionId === fac.id) o.factionId = null;
      }
      pushLog(state, `🏳️ ${fac.name}的所有國家皆已加入新聯盟，官員們化為在野人才！`, 'warn');
    }
  }

  const aliveFactions = state.factions.filter((f) => !f.defeated);
  const ownedCounts = new Map<string, number>();
  for (const c of Object.values(state.cities)) {
    if (c.factionId) ownedCounts.set(c.factionId, (ownedCounts.get(c.factionId) ?? 0) + 1);
  }
  // Win if you control all 20 countries OR if all rival factions are defeated and you hold >= 10 countries (or all other factions defeated)
  for (const fac of aliveFactions) {
    const count = ownedCounts.get(fac.id) ?? 0;
    if (count >= EUROPEAN_COUNTRIES.length || (aliveFactions.length === 1 && count >= 1)) {
      state.winnerFactionId = fac.id;
      pushLog(state, `🏆 恭喜！${fac.name}成功統一歐洲中文文化大聯盟！`, 'good');
      break;
    }
  }
}

export function attackTarget(
  prev: EuropeGameState,
  unitId: string,
  targetCol: number,
  targetRow: number,
  tacticId: string | null,
  quizCorrect: boolean
): EuropeGameState {
  const state = cloneState(prev);
  const attacker = state.units[unitId];
  if (!attacker || attacker.acted || attacker.confusedTurns > 0) return prev;
  const attFac = state.factions.find((f) => f.id === attacker.factionId)!;
  const attSpec = UNIT_SPECS[attacker.unitType];
  const attStats = getUnitCombinedStats(state, attacker);

  const tactic = tacticId
    ? TACTICS_BY_UNIT[attacker.unitType].find((t) => t.id === tacticId) ?? null
    : null;

  if (tactic) {
    if (attacker.will < tactic.willCost) return prev;
    attacker.will = Math.max(0, attacker.will - tactic.willCost);
    attFac.quizzesAnswered += 1;
    if (quizCorrect) attFac.quizzesCorrect += 1;
  }

  // Face target
  const aw = hexToWorld(attacker.col, attacker.row);
  const tw = hexToWorld(targetCol, targetRow);
  attacker.facing = Math.atan2(tw.x - aw.x, tw.z - aw.z);
  attacker.acted = true;

  // Nearby drum platform (+20% ATK)
  const hasDrum = Object.values(state.facilities).some(
    (f) =>
      f.type === 'drum' &&
      state.cities[f.cityId]?.factionId === attacker.factionId &&
      hexDistance(attacker, f) <= 2
  );

  // Tech bonuses
  let techAtkMult = 1.0;
  if (attacker.unitType === 'bike' && attFac.researchedTechs.includes('bike_turbo')) techAtkMult += 0.18;
  if (attacker.unitType === 'sportscar' && attFac.researchedTechs.includes('car_turbo')) techAtkMult += 0.18;
  if (attacker.unitType === 'boat' && attFac.researchedTechs.includes('navy_master')) techAtkMult += 0.2;

  const isCrit =
    Boolean(tactic && quizCorrect) ||
    (unitHasSkill(state, attacker, 'hegemon') && quizCorrect) ||
    (unitHasSkill(state, attacker, 'water_god') && attacker.unitType === 'boat' && Boolean(tactic));

  const targetUnit = getUnitAt(state, targetCol, targetRow);
  const targetCity = getCityAt(state, targetCol, targetRow);

  if (targetUnit && !areAllies(state, attacker.factionId, targetUnit.factionId)) {
    const defSpec = UNIT_SPECS[targetUnit.unitType];
    const defStats = getUnitCombinedStats(state, targetUnit);
    const defFac = state.factions.find((f) => f.id === targetUnit.factionId);

    // Rock-paper-scissors counter!
    let counterMult = 1.0;
    if (attSpec.counters === targetUnit.unitType) counterMult = 1.3;
    else if (defSpec.counters === attacker.unitType) counterMult = 0.85;

    // Forest bonus for Bike Pikemen
    const attTerrain = getTerrainAt(attacker.col, attacker.row);
    const defTerrain = getTerrainAt(targetUnit.col, targetUnit.row);
    if (attacker.unitType === 'bike' && attTerrain === 'forest') counterMult += 0.15;

    let defTerrainBonus = 1.0;
    if (defTerrain === 'pass') defTerrainBonus = 1.25;
    else if (defTerrain === 'forest') defTerrainBonus = 1.12;
    if (
      (targetUnit.unitType === 'van' || targetUnit.unitType === 'watergun') &&
      defFac?.researchedTechs.includes('van_shield')
    ) {
      defTerrainBonus += 0.22;
    }

    const baseOffense =
      (attSpec.baseAtk + attStats.war * 0.7) *
      APTITUDE_MULT[attStats.aptitude] *
      (0.7 + attacker.will / 250) *
      Math.sqrt(Math.max(400, attacker.troops) / 2500);

    const baseDefense =
      (defSpec.baseDef + defStats.ldr * 0.65) *
      APTITUDE_MULT[defStats.aptitude] *
      defTerrainBonus;

    let mult =
      counterMult *
      techAtkMult *
      (hasDrum ? 1.2 : 1.0) *
      (tactic ? (quizCorrect ? tactic.powerMult * 1.28 : tactic.powerMult * 0.72) : 1.0);

    if (unitHasSkill(state, attacker, 'flying') && attStats.war > defStats.war) {
      mult *= 1.2;
    }
    if (unitHasSkill(state, attacker, 'hegemon') && isCrit) {
      mult *= 1.15;
    }

    let dmg = Math.max(180, Math.round((baseOffense / Math.max(45, baseDefense)) * 780 * mult));
    if (unitHasSkill(state, targetUnit, 'diamond') && dmg < 750) {
      dmg = Math.round(dmg * 0.45);
    }

    targetUnit.troops = Math.max(0, targetUnit.troops - dmg);
    targetUnit.will = Math.max(0, targetUnit.will - (isCrit ? 12 : 5));
    if (isCrit) attFac.techPoints += 25;

    const mainName = state.officers[attacker.mainOfficerId]?.name ?? '部隊';
    const defName = state.officers[targetUnit.mainOfficerId]?.name ?? '敵軍';

    // Special tactic / skill effects!
    if (
      (tactic?.effect === 'confuse' && quizCorrect) ||
      (attacker.unitType === 'sportscar' && unitHasSkill(state, attacker, 'sprint') && !unitHasSkill(state, targetUnit, 'divine_plan'))
    ) {
      targetUnit.confusedTurns = Math.max(targetUnit.confusedTurns, 1);
      pushFx(state, targetCol, targetRow, '💫混亂!', '#a855f7', 'confuse');
    }

    // AoE splash for Van Sweep/Whirl, Watergun Rain, Firetruck Mega, Boat Fire
    if (tactic?.effect === 'aoe' && quizCorrect) {
      const splashDmg = Math.round(dmg * 0.55);
      for (const n of hexNeighbors(targetCol, targetRow)) {
        const adjEnemy = getUnitAt(state, n.col, n.row);
        if (adjEnemy && !areAllies(state, attacker.factionId, adjEnemy.factionId) && adjEnemy.id !== targetUnit.id) {
          adjEnemy.troops = Math.max(0, adjEnemy.troops - splashDmg);
          pushFx(state, n.col, n.row, `💥-${splashDmg}`, '#f97316', 'crit');
          if (adjEnemy.troops <= 0) {
            disbandDefeatedUnit(state, adjEnemy, attacker.factionId, attacker);
          }
        }
      }
    }

    pushFx(
      state,
      targetCol,
      targetRow,
      `${isCrit ? '⚡會心! ' : ''}-${dmg}`,
      isCrit ? '#f59e0b' : '#ef4444',
      isCrit ? 'crit' : 'hit'
    );
    pushLog(
      state,
      `${isCrit ? '⚡會心一擊！' : '⚔️ '}${mainName}${tactic ? `使出「${tactic.name}」` : '攻擊'}${defName}，擊退 ${dmg} 人！`,
      'battle'
    );

    if (targetUnit.troops <= 0) {
      pushLog(state, `🏳️ ${defName}部隊舉白旗撤回，${mainName}大獲全勝！`, 'good');
      disbandDefeatedUnit(state, targetUnit, attacker.factionId, attacker);
      attFac.techPoints += 35;
    } else if (
      hexDistance(attacker, targetUnit) === 1 &&
      attacker.unitType !== 'watergun' &&
      targetUnit.confusedTurns === 0
    ) {
      // Melee counterattack
      const counterDmg = Math.max(100, Math.round(dmg * 0.34));
      attacker.troops = Math.max(0, attacker.troops - counterDmg);
      pushFx(state, attacker.col, attacker.row, `-${counterDmg}`, '#fb7185', 'hit');
      if (attacker.troops <= 0) {
        disbandDefeatedUnit(state, attacker, targetUnit.factionId, targetUnit);
      }
    }
  } else if (targetCity && (!targetCity.factionId || !areAllies(state, attacker.factionId, targetCity.factionId))) {
    // Siege attack on European Country City!
    let siegeMult = attacker.unitType === 'firetruck' ? 2.1 : 1.0;
    if (attacker.unitType === 'firetruck' && attFac.researchedTechs.includes('siege_master')) {
      siegeMult *= 1.3;
    }
    if (tactic) siegeMult *= quizCorrect ? tactic.powerMult * 1.25 : 0.75;
    if (hasDrum) siegeMult *= 1.2;

    const basePow = (attSpec.baseAtk + attStats.war * 0.65) * Math.sqrt(Math.max(500, attacker.troops) / 2500);
    const troopDmg = Math.max(220, Math.round(basePow * 5.2 * siegeMult));
    const defDmg = Math.max(55, Math.round(basePow * 1.5 * siegeMult));

    targetCity.troops = Math.max(0, targetCity.troops - troopDmg);
    targetCity.defense = Math.max(0, targetCity.defense - defDmg);

    const mainName = state.officers[attacker.mainOfficerId]?.name ?? '部隊';
    pushFx(
      state,
      targetCol,
      targetRow,
      `${isCrit ? '🔥暴擊! ' : ''}城防-${defDmg} 兵-${troopDmg}`,
      '#f97316',
      isCrit ? 'crit' : 'hit'
    );
    pushLog(
      state,
      `🏰 ${mainName}進攻「${targetCity.name}」（城防 -${defDmg}，守軍 -${troopDmg}）！`,
      'battle'
    );

    if (targetCity.troops <= 0 || targetCity.defense <= 0) {
      // CAPTURE THE EUROPEAN COUNTRY!
      const oldFactionId = targetCity.factionId;
      targetCity.factionId = attacker.factionId;
      targetCity.defense = Math.round(targetCity.maxDefense * 0.5);
      targetCity.troops = Math.max(1200, Math.round(attacker.troops * 0.4));
      targetCity.order = 80;
      attFac.techPoints += 80;

      // Capture idle officers in that city (except enemy leader if they still have another city)
      if (oldFactionId) {
        const otherOldCities = Object.values(state.cities).filter(
          (c) => c.factionId === oldFactionId && c.id !== targetCity.id
        );
        const oldFac = state.factions.find((f) => f.id === oldFactionId);
        for (const off of Object.values(state.officers)) {
          if (off.cityId === targetCity.id && off.factionId === oldFactionId && !off.inUnitId) {
            if (otherOldCities[0] && (oldFac?.leaderOfficerId === off.id || Math.random() < 0.5)) {
              off.cityId = otherOldCities[0].id;
            } else {
              off.factionId = attacker.factionId;
              off.loyalty = 88;
              pushLog(state, `🤝 原駐守${targetCity.name}的「${off.name}」加入了${attFac.name}！`, 'good');
            }
          }
        }
      }

      pushFx(state, targetCol, targetRow, `🎉佔領${targetCity.name}!`, '#22c55e', 'capture');
      pushLog(state, `🎉 ${attFac.name}成功邀請「${targetCity.name}（${targetCity.capital}）」加入文化聯盟！(+80 P點)`, 'good');
      checkFactionEliminationAndVictory(state);
    } else if (hexDistance(attacker, targetCity) === 1 && attacker.unitType !== 'watergun') {
      // City counter-fire
      const cDmg = Math.max(90, Math.round(180 + targetCity.defense * 0.2));
      attacker.troops = Math.max(0, attacker.troops - cDmg);
      pushFx(state, attacker.col, attacker.row, `-${cDmg}`, '#fb7185', 'hit');
      if (attacker.troops <= 0) {
        disbandDefeatedUnit(state, attacker, targetCity.factionId ?? 'neutral');
      }
    }
  }

  return state;
}

export function useStratagem(
  prev: EuropeGameState,
  unitId: string,
  stratagemId: StratagemId,
  targetCol: number,
  targetRow: number,
  quizCorrect: boolean
): EuropeGameState {
  const state = cloneState(prev);
  const unit = state.units[unitId];
  if (!unit || unit.acted || unit.confusedTurns > 0) return prev;
  const fac = state.factions.find((f) => f.id === unit.factionId)!;
  const spec = STRATAGEMS[stratagemId];
  const willCost = unitHasSkill(state, unit, 'hundred_plans') ? 1 : spec.willCost;
  if (unit.will < willCost) return prev;

  unit.will -= willCost;
  unit.acted = true;
  fac.quizzesAnswered += 1;
  if (quizCorrect) fac.quizzesCorrect += 1;

  const mainName = state.officers[unit.mainOfficerId]?.name ?? '軍師';
  const casterInt = getUnitCombinedStats(state, unit).int;

  if (stratagemId === 'encourage') {
    const ally = getUnitAt(state, targetCol, targetRow);
    if (ally && areAllies(state, unit.factionId, ally.factionId)) {
      const maxWill = fac.researchedTechs.includes('drill_will') ? 120 : 100;
      const gain = quizCorrect ? 35 : 15;
      ally.will = Math.min(maxWill, ally.will + gain);
      ally.confusedTurns = 0;
      if (quizCorrect) fac.techPoints += 20;
      pushFx(state, targetCol, targetRow, `📣氣力+${gain}`, '#22c55e', 'heal');
      pushLog(state, `📣 ${mainName}施展「加油鼓舞」，友軍氣力 +${gain}！`, 'good');
    }
    return state;
  }

  const applyToEnemy = (enemy: FieldUnit) => {
    const enemyInt = getUnitCombinedStats(state, enemy).int;
    const isDivine = unitHasSkill(state, unit, 'divine_plan') && casterInt >= enemyInt;
    const enemyImmune = unitHasSkill(state, enemy, 'divine_plan') && enemyInt > casterInt;
    const hitChance = enemyImmune ? 0.1 : isDivine || quizCorrect ? 0.98 : 0.35;
    if (Math.random() > hitChance) {
      pushFx(state, enemy.col, enemy.row, '計略識破!', '#94a3b8', 'confuse');
      pushLog(state, `😅 ${mainName}的「${spec.name}」被對手看穿了！`, 'warn');
      return;
    }

    if (stratagemId === 'fire') {
      if (unitHasSkill(state, enemy, 'fire_god')) {
        pushFx(state, enemy.col, enemy.row, '🔥火神免疫!', '#f97316', 'fire');
        return;
      }
      const mult = unitHasSkill(state, unit, 'fire_god') ? 2.0 : unitHasSkill(state, unit, 'storm') ? 1.65 : 1.0;
      const dmg = Math.round((420 + casterInt * 4) * mult);
      enemy.troops = Math.max(0, enemy.troops - dmg);
      state.fireHexes[hexKey(enemy.col, enemy.row)] = 2;
      pushFx(state, enemy.col, enemy.row, `🎇火計 -${dmg}`, '#f97316', 'fire');
      pushLog(state, `🎇 ${mainName}施放「煙火火計」命中，造成 ${dmg} 傷害！`, 'battle');
      if (enemy.troops <= 0) disbandDefeatedUnit(state, enemy, unit.factionId, unit);
    } else if (stratagemId === 'confuse') {
      enemy.confusedTurns = 2;
      pushFx(state, enemy.col, enemy.row, '💫混亂2回合!', '#a855f7', 'confuse');
      pushLog(state, `💫 ${mainName}施展「迷糊混亂」成功！敵軍 2 回合無法行動！`, 'good');
    } else if (stratagemId === 'misinform') {
      enemy.will = Math.max(0, enemy.will - 30);
      enemy.confusedTurns = Math.max(enemy.confusedTurns, 1);
      pushFx(state, enemy.col, enemy.row, '📢偽報 氣力-30!', '#eab308', 'confuse');
      pushLog(state, `📢 ${mainName}施展「假消息偽報」，敵軍軍心大亂（氣力 -30）！`, 'good');
    } else if (stratagemId === 'ambush') {
      const dmg = Math.round(520 + casterInt * 4.5);
      enemy.troops = Math.max(0, enemy.troops - dmg);
      enemy.confusedTurns = Math.max(enemy.confusedTurns, 1);
      pushFx(state, enemy.col, enemy.row, `🌲伏兵 -${dmg}!`, '#16a34a', 'crit');
      pushLog(state, `🌲 ${mainName}從森林發動「伏兵」奇襲！擊退 ${dmg} 人並令敵軍混亂！`, 'battle');
      if (enemy.troops <= 0) disbandDefeatedUnit(state, enemy, unit.factionId, unit);
    }
    if (quizCorrect) fac.techPoints += 25;
  };

  const targetUnit = getUnitAt(state, targetCol, targetRow);
  const targetCity = getCityAt(state, targetCol, targetRow);

  if (targetUnit && !areAllies(state, unit.factionId, targetUnit.factionId)) {
    applyToEnemy(targetUnit);
    // Chain skill (小月 連環): splash stratagem to 1 adjacent enemy!
    if (unitHasSkill(state, unit, 'chain') || (stratagemId === 'fire' && unitHasSkill(state, unit, 'storm'))) {
      for (const n of hexNeighbors(targetCol, targetRow)) {
        const adj = getUnitAt(state, n.col, n.row);
        if (adj && !areAllies(state, unit.factionId, adj.factionId) && adj.id !== targetUnit.id) {
          applyToEnemy(adj);
          pushLog(state, `🔗 連環特技發動！計略波及相鄰敵軍！`, 'good');
          break;
        }
      }
    }
  } else if (stratagemId === 'fire' && targetCity && targetCity.factionId !== unit.factionId) {
    const mult = unitHasSkill(state, unit, 'fire_god') ? 1.8 : 1.0;
    const dmg = Math.round((quizCorrect ? 520 : 250) * mult);
    targetCity.troops = Math.max(0, targetCity.troops - dmg);
    targetCity.defense = Math.max(0, targetCity.defense - Math.round(dmg * 0.25));
    state.fireHexes[hexKey(targetCol, targetRow)] = 2;
    pushFx(state, targetCol, targetRow, `🎇煙火攻城 -${dmg}`, '#f97316', 'fire');
    pushLog(state, `🎇 ${mainName}對${targetCity.name}施放「煙火火計」造成 ${dmg} 傷害！`, 'battle');
  }

  return state;
}

export function resolveDuel(
  prev: EuropeGameState,
  attackerUnitId: string,
  defenderUnitId: string,
  attackerWon: boolean,
  quizCorrectCount: number
): EuropeGameState {
  const state = cloneState(prev);
  const att = state.units[attackerUnitId];
  const def = state.units[defenderUnitId];
  if (!att || !def) return prev;
  const attFac = state.factions.find((f) => f.id === att.factionId)!;
  att.acted = true;
  attFac.quizzesAnswered += 3;
  attFac.quizzesCorrect += quizCorrectCount;

  const attName = state.officers[att.mainOfficerId]?.name ?? '我軍';
  const defName = state.officers[def.mainOfficerId]?.name ?? '敵軍';

  if (attackerWon) {
    const loss = Math.round(def.troops * 0.38);
    def.troops = Math.max(0, def.troops - loss);
    def.will = Math.max(0, def.will - 30);
    def.confusedTurns = 2;
    const maxWill = attFac.researchedTechs.includes('drill_will') ? 120 : 100;
    att.will = Math.min(maxWill, att.will + 30);
    attFac.techPoints += 50;
    pushFx(state, def.col, def.row, `🏆單挑勝! -${loss}`, '#f59e0b', 'capture');
    pushLog(state, `🤺 漢字單挑勝利！${attName}擊敗${defName}，敵軍氣力大降並混亂！(+50 P點)`, 'good');
    if (def.troops <= 0) disbandDefeatedUnit(state, def, att.factionId, att);
  } else {
    const loss = Math.round(att.troops * 0.22);
    att.troops = Math.max(100, att.troops - loss);
    att.will = Math.max(0, att.will - 15);
    pushFx(state, att.col, att.row, `😅單挑惜敗 -${loss}`, '#fb7185', 'hit');
    pushLog(state, `🤺 ${attName}在漢字單挑中惜敗給${defName}，下次再接再厲！`, 'warn');
  }
  return state;
}

// ============================================================
// DIPLOMACY & TECH TREE
// ============================================================

export function performDiplomacy(
  prev: EuropeGameState,
  targetFactionId: string,
  kind: 'ally' | 'surrender',
  quizCorrect: boolean
): EuropeGameState {
  const state = cloneState(prev);
  const fac = getActiveFaction(state);
  const target = state.factions.find((f) => f.id === targetFactionId);
  if (!target || target.defeated || target.id === fac.id) return prev;
  if (fac.ap < 25) return prev;

  const myCities = Object.values(state.cities).filter((c) => c.factionId === fac.id);
  const targetCities = Object.values(state.cities).filter((c) => c.factionId === target.id);
  if (!myCities[0] || myCities[0].gold < 300) return prev;

  fac.ap -= 25;
  myCities[0].gold -= 300;
  fac.quizzesAnswered += 1;
  if (quizCorrect) fac.quizzesCorrect += 1;

  if (kind === 'ally') {
    if (quizCorrect) {
      fac.allies[target.id] = 12;
      target.allies[fac.id] = 12;
      fac.techPoints += 30;
      pushLog(state, `🤝 外交成功！${fac.name}與${target.name}締結 12 旬友好同盟！`, 'good');
    } else {
      pushLog(state, `😅 ${target.name}婉拒了同盟提案，答對中文題再來試試！`, 'warn');
    }
  } else if (kind === 'surrender') {
    const canSurrender = targetCities.length <= 1 && myCities.length >= 3;
    if (canSurrender && quizCorrect) {
      for (const c of targetCities) {
        c.factionId = fac.id;
      }
      for (const o of Object.values(state.officers)) {
        if (o.factionId === target.id) {
          o.factionId = fac.id;
          o.loyalty = 95;
        }
      }
      for (const u of Object.values(state.units)) {
        if (u.factionId === target.id) {
          u.factionId = fac.id;
        }
      }
      pushLog(state, `🕊️ 和平勸降大成功！${target.name}全體開心併入${fac.name}！`, 'good');
      checkFactionEliminationAndVictory(state);
    } else {
      pushLog(
        state,
        `💬 勸降需要對方只剩 1 座城市且我方擁有至少 3 座城市，並答對中文辯論題！`,
        'warn'
      );
    }
  }
  return state;
}

export function researchTech(
  prev: EuropeGameState,
  techId: string,
  quizCorrect: boolean
): EuropeGameState {
  const state = cloneState(prev);
  const fac = getActiveFaction(state);
  const tech = TECH_TREE.find((t) => t.id === techId);
  if (!tech || fac.researchedTechs.includes(techId)) return prev;
  const myCity = Object.values(state.cities).find((c) => c.factionId === fac.id && c.gold >= tech.goldCost);
  if (!myCity || fac.techPoints < tech.pCost || fac.ap < 20) return prev;

  fac.ap -= 20;
  fac.quizzesAnswered += 1;
  if (quizCorrect) fac.quizzesCorrect += 1;

  if (quizCorrect) {
    fac.techPoints -= tech.pCost;
    myCity.gold -= tech.goldCost;
    fac.researchedTechs.push(techId);
    pushLog(state, `📖 技巧研發成功！全勢力永久習得「${tech.emoji}${tech.name}」：${tech.desc}`, 'good');
    pushFx(state, myCity.col, myCity.row, `${tech.emoji}${tech.name}!`, '#6366f1', 'capture');
  } else {
    pushLog(state, `😅 研發驗收未通過（不扣資源），再答對一次中文題就能完成「${tech.name}」！`, 'warn');
  }
  return state;
}

// ============================================================
// TURN & DEKAD PROGRESSION + SMART AI
// ============================================================

function advanceDekadWorldTick(state: EuropeGameState): void {
  state.dekadIndex = ((state.dekadIndex + 1) % 3) as 0 | 1 | 2;
  if (state.dekadIndex === 0) {
    state.month += 1;
    if (state.month > 12) {
      state.month = 1;
      state.year += 1;
    }
  }
  state.turnNumber += 1;

  // Decay fire hexes
  for (const [k, rem] of Object.entries(state.fireHexes)) {
    if (rem <= 1) delete state.fireHexes[k];
    else state.fireHexes[k] = rem - 1;
  }

  // Decay alliances
  for (const fac of state.factions) {
    for (const [otherId, turns] of Object.entries(fac.allies)) {
      if (turns <= 1) delete fac.allies[otherId];
      else fac.allies[otherId] = turns - 1;
    }
  }

  // Watchtower auto-defense against adjacent enemies
  for (const f of Object.values(state.facilities)) {
    if (f.type !== 'tower') continue;
    const ownerId = state.cities[f.cityId]?.factionId;
    if (!ownerId) continue;
    for (const n of hexNeighbors(f.col, f.row)) {
      const enemy = getUnitAt(state, n.col, n.row);
      if (enemy && !areAllies(state, ownerId, enemy.factionId)) {
        const dmg = 260;
        enemy.troops = Math.max(0, enemy.troops - dmg);
        pushFx(state, enemy.col, enemy.row, `🗼箭樓-${dmg}`, '#f97316', 'hit');
        if (enemy.troops <= 0) disbandDefeatedUnit(state, enemy, ownerId);
      }
    }
  }

  // Monthly 上旬 income & upkeep
  if (state.dekadIndex === 0) {
    for (const city of Object.values(state.cities)) {
      if (!city.factionId) continue;
      const eco = computeCityEconomyPreview(state, city.id);
      const officerCount = Object.values(state.officers).filter(
        (o) => o.factionId === city.factionId && o.cityId === city.id
      ).length;
      const upkeep = officerCount * 35;
      city.gold = Math.max(0, city.gold + eco.monthlyGold - upkeep);

      // Low public order prankster event
      const hasGuard = getCityOfficers(state, city.id, true).some((o) => o.skill === 'guard');
      if (city.order < 70 && !hasGuard && Math.random() < 0.35) {
        const lost = Math.min(city.gold, 150);
        city.gold -= lost;
        pushLog(state, `🦝 ${city.name}治安偏低(${city.order})，被搗蛋小偷拿走 ${lost} 金幣，快去巡查！`, 'warn');
      }
    }
    pushLog(state, `🪙 ${state.year}年${state.month}月上旬：各國市場金幣已入庫！`, 'info');
  }

  // Annual July 7月上旬 Autumn Harvest (RTK11 classic!)
  if (state.month === 7 && state.dekadIndex === 0) {
    for (const city of Object.values(state.cities)) {
      if (!city.factionId) continue;
      const eco = computeCityEconomyPreview(state, city.id);
      city.food += eco.julyFood;
      pushFx(state, city.col, city.row, `🌾秋收+${eco.julyFood}`, '#84cc16', 'heal');
    }
    pushLog(state, `🌾 七月秋收大豐收！所有歐洲農場與穀倉發放滿滿糧草！`, 'good');
  }
}

export function beginFactionTurn(state: EuropeGameState): void {
  const fac = getActiveFaction(state);
  if (!fac || fac.defeated) return;

  // Recover AP (RTK11 cap 255)
  const myOfficers = Object.values(state.officers).filter((o) => o.factionId === fac.id);
  const bestPol = myOfficers.reduce((m, o) => Math.max(m, o.pol), 70);
  const apGain = Math.round(32 + bestPol * 0.45);
  fac.ap = Math.min(fac.maxAp, fac.ap + apGain);

  // Reset officer acted flags & benevolence loyalty
  for (const off of myOfficers) {
    off.acted = false;
    if (off.loyalty < 100) {
      const hasBen = myOfficers.some((o) => o.cityId === off.cityId && o.skill === 'benevolence');
      if (hasBen) off.loyalty = Math.min(100, off.loyalty + 4);
    }
  }

  // Reset field units + music willpower regen + modest food consumption
  const maxWill = fac.researchedTechs.includes('drill_will') ? 120 : 100;
  for (const u of Object.values(state.units)) {
    if (u.factionId !== fac.id) continue;
    u.acted = false;
    u.movedThisTurn = false;
    if (u.confusedTurns > 0) u.confusedTurns -= 1;

    // Food consumption
    const foodUse = Math.max(40, Math.round(u.troops * 0.03));
    u.food = Math.max(0, u.food - foodUse);
    if (u.food === 0) {
      u.will = Math.max(10, u.will - 15);
    }

    // Music platform & Music skill willpower regen
    const nearMusic = Object.values(state.facilities).some(
      (f) => f.type === 'music' && state.cities[f.cityId]?.factionId === fac.id && hexDistance(u, f) <= 2
    );
    const hasMusician =
      unitHasSkill(state, u, 'music') ||
      Object.values(state.units).some(
        (ally) => ally.factionId === fac.id && unitHasSkill(state, ally, 'music') && hexDistance(u, ally) <= 2
      );
    if (nearMusic || hasMusician) {
      u.will = Math.min(maxWill, u.will + 12);
    }
  }
}

export function endFactionTurn(prev: EuropeGameState): EuropeGameState {
  const state = cloneState(prev);
  if (state.winnerFactionId) return state;

  const total = state.factions.length;
  let nextIdx = state.activeFactionIndex;
  let wrapped = false;

  for (let step = 0; step < total; step++) {
    nextIdx = (nextIdx + 1) % total;
    if (nextIdx === 0) wrapped = true;
    if (!state.factions[nextIdx].defeated) break;
  }

  if (wrapped) {
    advanceDekadWorldTick(state);
  }
  state.activeFactionIndex = nextIdx;
  beginFactionTurn(state);
  return state;
}

/**
 * Smart, fast AI turn execution for non-human factions!
 */
export function runAiFactionTurn(prev: EuropeGameState): EuropeGameState {
  let state = cloneState(prev);
  const fac = getActiveFaction(state);
  if (!fac || fac.isHuman || fac.defeated || state.winnerFactionId) return state;

  const myCities = Object.values(state.cities).filter((c) => c.factionId === fac.id);

  // 1. Domestic actions in each AI city
  for (const city of myCities) {
    const idleOffs = getCityOfficers(state, city.id, false);
    if (idleOffs.length === 0) continue;
    const off = idleOffs[0];

    // Recruit free officers nearby first
    const free = getNearbyFreeOfficers(state, city.id);
    if (free[0] && fac.ap >= 20 && city.gold >= 150) {
      state = recruitOfficer(state, city.id, off.id, free[0].id, Math.random() < 0.7);
      continue;
    }

    // Patrol if order low
    if (city.order < 78 && fac.ap >= 15 && city.gold >= 100) {
      state = patrolCity(state, city.id, off.id, Math.random() < 0.7);
      continue;
    }

    // Build market / farm / mint / granary
    const buildable = getCityBuildableHexes(state, city.id);
    const cityFacs = Object.values(state.facilities).filter((f) => f.cityId === city.id);
    if (buildable.length > 0 && cityFacs.length < 5 && fac.ap >= 25 && city.gold >= 480) {
      const markets = cityFacs.filter((f) => f.type === 'market').length;
      const farms = cityFacs.filter((f) => f.type === 'farm').length;
      const hasMint = cityFacs.some((f) => f.type === 'mint');
      const nextType: FacilityType =
        markets < 2 ? 'market' : farms < 2 ? 'farm' : !hasMint ? 'mint' : 'barracks';
      const spot = buildable[0];
      state = buildFacility(state, city.id, off.id, nextType, spot.col, spot.row, Math.random() < 0.65);
      continue;
    }

    // Recruit troops if low
    if (city.troops < 6500 && fac.ap >= 20 && city.gold >= 300) {
      state = recruitTroops(state, city.id, off.id, Math.random() < 0.65);
      continue;
    }

    // Dispatch a field unit if city is strong and faction has < 3 active units
    const activeUnits = Object.values(state.units).filter((u) => u.factionId === fac.id);
    const currentOffs = getCityOfficers(state, city.id, false);
    if (activeUnits.length < 3 && city.troops >= 4500 && currentOffs.length >= 2 && fac.ap >= 20) {
      const bestType: Exclude<EuropeUnitType, 'boat'> =
        city.equip.sportscar >= 2500
          ? 'sportscar'
          : city.equip.bike >= 2500
            ? 'bike'
            : city.equip.van >= 2500
              ? 'van'
              : 'firetruck';
      if (city.equip[bestType] >= 2000) {
        state = dispatchUnit(state, city.id, currentOffs[0].id, [], bestType, 2800);
      }
    }
  }

  // 2. Move & attack with AI field units
  const unitIds = Object.values(state.units)
    .filter((u) => u.factionId === fac.id)
    .map((u) => u.id);

  for (const uid of unitIds) {
    const unit = state.units[uid];
    if (!unit || unit.acted || unit.confusedTurns > 0) continue;

    // Pick nearest non-allied city or enemy unit as goal
    const enemyTargets: HexCoord[] = [
      ...Object.values(state.cities)
        .filter((c) => !c.factionId || !areAllies(state, fac.id, c.factionId))
        .map((c) => ({ col: c.col, row: c.row })),
      ...Object.values(state.units)
        .filter((u) => !areAllies(state, fac.id, u.factionId))
        .map((u) => ({ col: u.col, row: u.row })),
    ];
    if (enemyTargets.length === 0) continue;
    enemyTargets.sort((a, b) => hexDistance(unit, a) - hexDistance(unit, b));
    const goal = enemyTargets[0];

    // Move closer if not yet in attack range
    let atkTargets = getAttackTargets(state, uid);
    if (atkTargets.length === 0) {
      const reach = getReachableHexes(state, uid);
      if (reach.length > 0) {
        reach.sort((a, b) => hexDistance(a, goal) - hexDistance(b, goal));
        const dest = reach[0];
        if (hexDistance(dest, goal) < hexDistance(unit, goal)) {
          state = moveUnit(state, uid, dest.col, dest.row);
        }
      }
      atkTargets = getAttackTargets(state, uid);
    }

    // Attack if in range!
    if (atkTargets.length > 0 && state.units[uid]) {
      const target = atkTargets[0];
      const tactics = getAvailableTactics(state, uid);
      const useTac = tactics.length > 0 && Math.random() < 0.45 ? tactics[0].id : null;
      state = attackTarget(state, uid, target.col, target.row, useTac, Math.random() < 0.6);
    }
  }

  return state;
}
