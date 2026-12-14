import { WORLD_BUILDINGS } from '../data/buildings';
import { WORLD_ZONES } from '../data/worlds';
import type { CareerId, GameState, TransitMode, WorldId } from '../types/game';
import { getSlotRect, getTransitRect, isZoneUnlocked } from './mapEngine';

export function getTransitFare(mode: TransitMode, career: CareerId): number {
  if (mode === 'bus') return 1;
  return career === 'driver' ? 0 : 2;
}

export function canTravelToDestination(
  state: GameState,
  worldId: WorldId,
  zoneId: number
): boolean {
  return isZoneUnlocked(state, zoneId, worldId);
}

export interface TransitDestination {
  worldId: WorldId;
  zoneId: number;
  x: number;
  y: number;
  arrivedName: string;
  buildingId: string | null;
}

export function resolveTransitDestination(
  worldId: WorldId,
  zoneId: number,
  mode: TransitMode,
  buildingId: string | null
): TransitDestination {
  const z = WORLD_ZONES[worldId][zoneId];
  let destRect = getTransitRect(zoneId, mode, worldId);
  let arrivedName = z ? z.name : '目的地';

  if (buildingId) {
    const b = (WORLD_BUILDINGS[worldId] || []).find((item) => item.id === buildingId);
    if (b) {
      destRect = getSlotRect(zoneId, b.slot, worldId);
      arrivedName = b.name;
    }
  }

  return {
    worldId,
    zoneId,
    x: destRect.doorX,
    y: destRect.doorY,
    arrivedName,
    buildingId,
  };
}
