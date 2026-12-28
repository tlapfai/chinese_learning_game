import {
  BRIDGES,
  CITY_ATMS,
  CITY_BUILDINGS,
  CITY_HOUSES,
  CITY_NPCS,
  CURVED_ROADS,
  distToSegmentSq,
  H_ROADS,
  isOnBridge,
  isOnNarrowTrail,
  isPointInMainland,
  MAIN_ROAD_W,
  OCEAN_ISLANDS,
  PARK_LAKE,
  PEDESTRIAN_BUBBLES,
  PHONE_BOOTHS,
  PRISON_CELL,
  RESERVOIR_LAKE,
  ROUNDABOUT,
  SUB_ROAD_W,
  TRANSIT_STOPS,
  V_ROADS,
  WOODEN_PIERS,
  WORLD_H,
  WORLD_W,
} from '../data/cityMap';
import { FACTION_GRAFFITI, STUNT_RAMPS } from '../data/sandboxData';
import { getVehicleSpec } from '../data/vehicles';
import type {
  ActiveMission,
  ActiveSideJob,
  AutoRideState,
  DistrictId,
  FlightAnimState,
  HouseDef,
  InspectorEntity,
  LostItemState,
  NearbyPrompt,
  OwnedShopState,
  PedestrianEntity,
  PierDef,
  PlayerRole,
  PlayerState,
  RemotePlayerState,
  RobberEntity,
  StreetRaceState,
  TrafficCarEntity,
  TransitStopDef,
  WorldVehicle,
} from '../types/game';

export function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function pointInBox(
  x: number,
  y: number,
  bx: number,
  by: number,
  bw: number,
  bh: number,
  pad = 0
): boolean {
  return x >= bx - pad && x <= bx + bw + pad && y >= by - pad && y <= by + bh + pad;
}

function roadHalfWidth(coord: number, isHorizontal: boolean): number {
  if (isHorizontal) {
    return coord === 100 || coord === 1000 || coord === 1900 ? MAIN_ROAD_W / 2 : SUB_ROAD_W / 2;
  }
  return coord === 100 || coord === 1400 || coord === 2700 ? MAIN_ROAD_W / 2 : SUB_ROAD_W / 2;
}

export function isOnAsphaltRoad(
  x: number,
  y: number,
  includeCivicPed = false,
  includeMacauShortcut = false
): boolean {
  if (isOnBridge(x, y, 0, includeCivicPed, includeMacauShortcut)) return true;

  const distRound = Math.hypot(x - ROUNDABOUT.x, y - ROUNDABOUT.y);
  if (distRound >= ROUNDABOUT.innerR && distRound <= ROUNDABOUT.outerR) return true;

  for (const ry of H_ROADS) {
    if (x <= 2746 && Math.abs(y - ry) <= roadHalfWidth(ry, true)) return true;
  }
  for (const rx of V_ROADS) {
    if (y <= 1950 && Math.abs(x - rx) <= roadHalfWidth(rx, false)) return true;
  }

  for (const cr of CURVED_ROADS) {
    const halfSq = (cr.width / 2 + 4) ** 2;
    const pts = cr.sampledPoints;
    for (let i = 0; i < pts.length - 1; i++) {
      if (distToSegmentSq(x, y, pts[i].x, pts[i].y, pts[i + 1].x, pts[i + 1].y) <= halfSq) {
        return true;
      }
    }
  }
  return false;
}

export function isWalkableTerrain(
  x: number,
  y: number,
  allowPiers = true,
  includeCivicPed = false,
  includeMacauShortcut = false
): boolean {
  if (x < 42 || x > WORLD_W - 42 || y < 42 || y > WORLD_H - 42) return false;
  if (isOnBridge(x, y, -4, includeCivicPed, includeMacauShortcut)) return true;
  if (isPointInMainland(x, y)) return true;
  if (allowPiers) {
    for (const pier of WOODEN_PIERS) {
      if (pointInBox(x, y, pier.x, pier.y, pier.w, pier.h, -4)) return true;
    }
  }
  for (const isl of OCEAN_ISLANDS) {
    if (pointInBox(x, y, isl.x, isl.y, isl.w, isl.h, -10)) return true;
  }
  return false;
}

export function isSailableOcean(x: number, y: number, radius = 18): boolean {
  if (
    x < 40 + radius ||
    x > WORLD_W - 24 - radius ||
    y < 34 + radius ||
    y > WORLD_H - 34 - radius
  ) {
    return false;
  }
  // Note: Bridges do NOT block boats — boats sail freely UNDER all cross-sea bridges!
  if (isPointInMainland(x, y)) return false;
  if (isPointInMainland(x - radius, y) && isPointInMainland(x + radius, y)) return false;
  for (const isl of OCEAN_ISLANDS) {
    const cx = clamp(x, isl.x, isl.x + isl.w);
    const cy = clamp(y, isl.y, isl.y + isl.h);
    if (Math.hypot(x - cx, y - cy) < radius + 4) return false;
  }
  for (const pier of WOODEN_PIERS) {
    const cx = clamp(x, pier.x, pier.x + pier.w);
    const cy = clamp(y, pier.y, pier.y + pier.h);
    if (Math.hypot(x - cx, y - cy) < radius - 2) return false;
  }
  return true;
}

export function collidesWithWorldObstacle(
  x: number,
  y: number,
  radius = 13,
  isLandVehicle = false,
  allowNarrowTrail = true,
  includeCivicPed = false,
  includeMacauShortcut = false
): boolean {
  if (!isWalkableTerrain(x, y, !isLandVehicle, includeCivicPed, includeMacauShortcut)) return true;

  // Block wide 4-wheeled cars from entering narrow mountain trail (walk / 單車 / 電單車 allowed!)
  if (isLandVehicle && !allowNarrowTrail && isOnNarrowTrail(x, y, 2)) {
    return true;
  }

  if (Math.hypot(x - ROUNDABOUT.x, y - ROUNDABOUT.y) < ROUNDABOUT.innerR + radius - 2) {
    return true;
  }

  const pcx = clamp(x, PRISON_CELL.x, PRISON_CELL.x + PRISON_CELL.w);
  const pcy = clamp(y, PRISON_CELL.y, PRISON_CELL.y + PRISON_CELL.h);
  if (Math.hypot(x - pcx, y - pcy) < radius) return true;

  const onBridge =
    !isLandVehicle &&
    y >= 1205 &&
    y <= 1250 &&
    x >= PARK_LAKE.x - 10 &&
    x <= PARK_LAKE.x + PARK_LAKE.w + 10;
  if (!onBridge) {
    const lcx = clamp(x, PARK_LAKE.x, PARK_LAKE.x + PARK_LAKE.w);
    const lcy = clamp(y, PARK_LAKE.y, PARK_LAKE.y + PARK_LAKE.h);
    if (Math.hypot(x - lcx, y - lcy) < radius) return true;
  }

  // Country Park Shing Mun Reservoir
  const rcx = clamp(x, RESERVOIR_LAKE.x, RESERVOIR_LAKE.x + RESERVOIR_LAKE.w);
  const rcy = clamp(y, RESERVOIR_LAKE.y, RESERVOIR_LAKE.y + RESERVOIR_LAKE.h);
  if (Math.hypot(x - rcx, y - rcy) < radius) return true;

  for (const b of CITY_BUILDINGS) {
    const cx = clamp(x, b.x, b.x + b.w);
    const cy = clamp(y, b.y, b.y + b.h);
    if (Math.hypot(x - cx, y - cy) < radius) return true;
  }

  return false;
}

export function moveWithWallSlide(
  x: number,
  y: number,
  dx: number,
  dy: number,
  radius: number,
  isLandVehicle = false,
  allowNarrowTrail = true,
  includeCivicPed = false,
  includeMacauShortcut = false
): { x: number; y: number; hitWall: boolean; hitNarrowTrail: boolean; glancingSlide: boolean } {
  let nx = x;
  let ny = y;
  let hitWall = false;
  let hitNarrowTrail = false;
  let xBlocked = false;
  let yBlocked = false;

  // Try full diagonal step first — avoids false bridge-edge clipping when crossing onto a bridge!
  if (
    dx !== 0 &&
    dy !== 0 &&
    !collidesWithWorldObstacle(
      nx + dx,
      ny + dy,
      radius,
      isLandVehicle,
      allowNarrowTrail,
      includeCivicPed,
      includeMacauShortcut
    )
  ) {
    return { x: nx + dx, y: ny + dy, hitWall: false, hitNarrowTrail: false, glancingSlide: false };
  }

  if (dx !== 0) {
    if (
      !collidesWithWorldObstacle(
        nx + dx,
        ny,
        radius,
        isLandVehicle,
        allowNarrowTrail,
        includeCivicPed,
        includeMacauShortcut
      )
    ) {
      nx += dx;
    } else {
      hitWall = true;
      xBlocked = true;
      if (isLandVehicle && !allowNarrowTrail && isOnNarrowTrail(nx + dx, ny, 2)) {
        hitNarrowTrail = true;
      }
    }
  }
  if (dy !== 0) {
    if (
      !collidesWithWorldObstacle(
        nx,
        ny + dy,
        radius,
        isLandVehicle,
        allowNarrowTrail,
        includeCivicPed,
        includeMacauShortcut
      )
    ) {
      ny += dy;
    } else {
      hitWall = true;
      yBlocked = true;
      if (isLandVehicle && !allowNarrowTrail && isOnNarrowTrail(nx, ny + dy, 2)) {
        hitNarrowTrail = true;
      }
    }
  }

  const wantedDist = Math.hypot(dx, dy);
  const movedDist = Math.hypot(nx - x, ny - y);
  const glancingSlide =
    hitWall && !(xBlocked && yBlocked) && wantedDist > 0.01 && movedDist >= wantedDist * 0.45;

  return { x: nx, y: ny, hitWall, hitNarrowTrail, glancingSlide };
}

export function moveBoatWithSlide(
  x: number,
  y: number,
  dx: number,
  dy: number,
  radius = 18
): { x: number; y: number; hitShore: boolean } {
  let nx = x;
  let ny = y;
  let hitShore = false;

  if (dx !== 0) {
    if (isSailableOcean(nx + dx, ny, radius)) {
      nx += dx;
    } else {
      hitShore = true;
    }
  }
  if (dy !== 0) {
    if (isSailableOcean(nx, ny + dy, radius)) {
      ny += dy;
    } else {
      hitShore = true;
    }
  }
  return { x: nx, y: ny, hitShore };
}

// =========================================================================
// STAGE 3: SOLID VEHICLE-TO-VEHICLE & BOAT-TO-BOAT PHYSICAL COLLISIONS
// Uses oriented 2-circle capsules so NO two vehicles/boats can ever overlap
// or pass through each other, while preventing wall-wedging or sticking!
// =========================================================================
interface CollisionCircle {
  x: number;
  y: number;
  r: number;
}

function getVehicleCircles(
  x: number,
  y: number,
  angle: number,
  w: number,
  h: number
): [CollisionCircle, CollisionCircle] {
  const r = Math.max(11, h * 0.5);
  const offset = Math.max(4, w * 0.5 - r);
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  return [
    { x: x + cos * offset, y: y + sin * offset, r },
    { x: x - cos * offset, y: y - sin * offset, r },
  ];
}

export function computeVehicleOverlap(
  ax: number,
  ay: number,
  aAngle: number,
  aw: number,
  ah: number,
  bx: number,
  by: number,
  bAngle: number,
  bw: number,
  bh: number
): { overlap: number; nx: number; ny: number } | null {
  const ca = getVehicleCircles(ax, ay, aAngle, aw, ah);
  const cb = getVehicleCircles(bx, by, bAngle, bw, bh);
  let maxOverlap = 0;
  let bestNx = 1;
  let bestNy = 0;

  for (const p of ca) {
    for (const q of cb) {
      const dx = p.x - q.x;
      const dy = p.y - q.y;
      const dist = Math.hypot(dx, dy);
      const minDist = p.r + q.r;
      if (dist < minDist) {
        const ov = minDist - dist;
        if (ov > maxOverlap) {
          maxOverlap = ov;
          if (dist > 0.001) {
            bestNx = dx / dist;
            bestNy = dy / dist;
          } else {
            bestNx = Math.cos(aAngle);
            bestNy = Math.sin(aAngle);
          }
          // Always ensure separation normal points outward from vehicle B's center toward vehicle A's center!
          const cdx = ax - bx;
          const cdy = ay - by;
          const cd = Math.hypot(cdx, cdy);
          if (cd > 0.001 && bestNx * cdx + bestNy * cdy < 0) {
            bestNx = cdx / cd;
            bestNy = cdy / cd;
          }
        }
      }
    }
  }
  return maxOverlap > 0 ? { overlap: maxOverlap, nx: bestNx, ny: bestNy } : null;
}

function applySafeVehiclePush(
  veh: WorldVehicle,
  dx: number,
  dy: number,
  includeCivicPed = false,
  includeMacauShortcut = false
): boolean {
  if (veh.category === 'boat') {
    const moved = moveBoatWithSlide(veh.x, veh.y, dx, dy, 18);
    const actuallyMoved = Math.hypot(moved.x - veh.x, moved.y - veh.y) > 0.05;
    veh.x = moved.x;
    veh.y = moved.y;
    return actuallyMoved;
  }
  const moved = moveWithWallSlide(veh.x, veh.y, dx, dy, 16, true, true, includeCivicPed, includeMacauShortcut);
  const actuallyMoved = Math.hypot(moved.x - veh.x, moved.y - veh.y) > 0.05;
  veh.x = moved.x;
  veh.y = moved.y;
  return actuallyMoved;
}

/**
 * Resolves solid physical collisions for a moving vehicle/boat against all
 * other WorldVehicles (parked cars, car-sized bikes, boats, partner's car)
 * AND all ambient NPC TrafficCarEntities.
 */
export function resolveVehicleCollisions(
  moving: WorldVehicle,
  allVehicles: WorldVehicle[],
  ambientTraffic: TrafficCarEntity[],
  nowMs: number,
  shieldedVehicleUid: string | null = null,
  includeCivicPed = false,
  includeMacauShortcut = false
): { hitVehicle: boolean; hitPartnerVehicle: boolean; hitTraffic: boolean } {
  if (moving.jumpZ > 18) {
    return { hitVehicle: false, hitPartnerVehicle: false, hitTraffic: false };
  }

  const mSpec = getVehicleSpec(moving.typeId);
  let hitVehicle = false;
  let hitPartnerVehicle = false;
  let hitTraffic = false;

  // 1. Against all other WorldVehicles of the same domain (land-land or boat-boat)
  for (const other of allVehicles) {
    if (other.uid === moving.uid) continue;
    if (other.category !== moving.category) continue;
    if (other.jumpZ > 18) continue;

    if (Math.hypot(moving.x - other.x, moving.y - other.y) > 96) continue;

    const oSpec = getVehicleSpec(other.typeId);
    for (let iter = 0; iter < 4; iter++) {
      const hit = computeVehicleOverlap(
        moving.x,
        moving.y,
        moving.angle,
        mSpec.width,
        mSpec.height,
        other.x,
        other.y,
        other.angle,
        oSpec.width,
        oSpec.height
      );
      if (!hit) break;

      hitVehicle = true;
      if (other.driverId && other.driverId !== moving.driverId) {
        hitPartnerVehicle = true;
      }

      const otherShielded = other.uid === shieldedVehicleUid;
      const sep = hit.overlap + 1.5;
      const movingShare = otherShielded ? 1.0 : other.driverId ? 0.6 : 0.78;
      const otherShare = 1 - movingShare;

      const pushedSelf = applySafeVehiclePush(moving, hit.nx * sep * movingShare, hit.ny * sep * movingShare, includeCivicPed, includeMacauShortcut);
      if (otherShare > 0.01) {
        const pushedOther = applySafeVehiclePush(other, -hit.nx * sep * otherShare, -hit.ny * sep * otherShare, includeCivicPed, includeMacauShortcut);
        if (!pushedOther) {
          applySafeVehiclePush(moving, hit.nx * sep * otherShare, hit.ny * sep * otherShare, includeCivicPed, includeMacauShortcut);
        }
        other.dirtyUntil = nowMs + 900;
      }
      if (!pushedSelf && otherShare > 0) {
        applySafeVehiclePush(other, -hit.nx * sep * movingShare, -hit.ny * sep * movingShare, includeCivicPed, includeMacauShortcut);
      }
    }

    if (hitVehicle) {
      moving.speed = Math.min(moving.speed * 0.2, 35);
      moving.dirtyUntil = nowMs + 900;
    }
  }

  // 2. Against ambient NPC Traffic Cars (land vehicles only — supports BOTH straight & curved-road NPC traffic!)
  if (moving.category === 'land') {
    for (const tc of ambientTraffic) {
      const tx = tc.x !== undefined ? tc.x : tc.axis === 'h' ? tc.pos : tc.laneCoord;
      const ty = tc.y !== undefined ? tc.y : tc.axis === 'h' ? tc.laneCoord : tc.pos;
      if (Math.hypot(moving.x - tx, moving.y - ty) > 92) continue;

      const tang =
        tc.angle !== undefined
          ? tc.angle
          : tc.axis === 'h'
            ? tc.dir > 0
              ? 0
              : Math.PI
            : tc.dir > 0
              ? Math.PI / 2
              : -Math.PI / 2;
      const tw = tc.kind === 'bus' || tc.kind === 'tram' ? 54 : 42;
      const th = tc.kind === 'bus' || tc.kind === 'tram' ? 24 : 22;

      const hit = computeVehicleOverlap(
        moving.x,
        moving.y,
        moving.angle,
        mSpec.width,
        mSpec.height,
        tx,
        ty,
        tang,
        tw,
        th
      );
      if (!hit) continue;

      hitTraffic = true;
      const sep = hit.overlap + 2;
      applySafeVehiclePush(moving, hit.nx * sep, hit.ny * sep, includeCivicPed, includeMacauShortcut);
      moving.speed = Math.min(moving.speed * 0.18, 25);
      moving.dirtyUntil = nowMs + 900;
    }
  }

  return { hitVehicle, hitPartnerVehicle, hitTraffic };
}

/**
 * Global pairwise anti-overlap pass (used by Host to guarantee zero drift/overlap in 2P!).
 */
export function resolveGlobalVehiclePairs(vehicles: WorldVehicle[], nowMs: number): void {
  for (let i = 0; i < vehicles.length; i++) {
    const a = vehicles[i];
    if (!a.driverId && (!a.dirtyUntil || a.dirtyUntil < nowMs)) continue;
    for (let j = i + 1; j < vehicles.length; j++) {
      const b = vehicles[j];
      if (a.category !== b.category) continue;
      if (a.jumpZ > 18 || b.jumpZ > 18) continue;
      if (Math.hypot(a.x - b.x, a.y - b.y) > 90) continue;
      const sa = getVehicleSpec(a.typeId);
      const sb = getVehicleSpec(b.typeId);
      const hit = computeVehicleOverlap(a.x, a.y, a.angle, sa.width, sa.height, b.x, b.y, b.angle, sb.width, sb.height);
      if (!hit) continue;
      const sep = hit.overlap + 1;
      applySafeVehiclePush(a, hit.nx * sep * 0.5, hit.ny * sep * 0.5);
      applySafeVehiclePush(b, -hit.nx * sep * 0.5, -hit.ny * sep * 0.5);
      a.dirtyUntil = nowMs + 800;
      b.dirtyUntil = nowMs + 800;
    }
  }
}

export function collidesWithAmbientTraffic(
  px: number,
  py: number,
  personRadius: number,
  ambientTraffic: TrafficCarEntity[]
): TrafficCarEntity | null {
  for (const tc of ambientTraffic) {
    const tx = tc.x !== undefined ? tc.x : tc.axis === 'h' ? tc.pos : tc.laneCoord;
    const ty = tc.y !== undefined ? tc.y : tc.axis === 'h' ? tc.laneCoord : tc.pos;
    if (Math.hypot(px - tx, py - ty) > 76) continue;
    const tang =
      tc.angle !== undefined
        ? tc.angle
        : tc.axis === 'h'
          ? tc.dir > 0
            ? 0
            : Math.PI
          : tc.dir > 0
            ? Math.PI / 2
            : -Math.PI / 2;
    const tw = tc.kind === 'bus' || tc.kind === 'tram' ? 54 : 42;
    const th = tc.kind === 'bus' || tc.kind === 'tram' ? 24 : 22;
    const circles = getVehicleCircles(tx, ty, tang, tw, th);
    for (const c of circles) {
      if (Math.hypot(px - c.x, py - c.y) < c.r + personRadius - 1) {
        return tc;
      }
    }
  }
  return null;
}

/**
 * Checks if a walking or standing player is struck by any moving ambient NPC car,
 * gently pushes them clear of the car bumper, and reports hitTraffic = true!
 */
export function resolvePersonTrafficCollision(
  px: number,
  py: number,
  personRadius: number,
  vehicles: WorldVehicle[],
  ambientTraffic: TrafficCarEntity[],
  includeCivicPed = false,
  includeMacauShortcut = false
): { x: number; y: number; hitTraffic: boolean } {
  const hitCar = collidesWithAmbientTraffic(px, py, personRadius + 1, ambientTraffic);
  if (!hitCar) {
    return { x: px, y: py, hitTraffic: false };
  }
  const tx = hitCar.x !== undefined ? hitCar.x : hitCar.axis === 'h' ? hitCar.pos : hitCar.laneCoord;
  const ty = hitCar.y !== undefined ? hitCar.y : hitCar.axis === 'h' ? hitCar.laneCoord : hitCar.pos;
  const baseAng = Math.atan2(py - ty, px - tx);
  for (const dist of [18, 28, 40]) {
    for (let k = 0; k < 8; k++) {
      const ang = baseAng + (k * Math.PI) / 4;
      const candX = px + Math.cos(ang) * dist;
      const candY = py + Math.sin(ang) * dist;
      if (
        !collidesWithWorldObstacle(candX, candY, personRadius, false, true, includeCivicPed, includeMacauShortcut) &&
        !collidesWithAnyVehicle(candX, candY, personRadius, vehicles, ambientTraffic)
      ) {
        return { x: candX, y: candY, hitTraffic: true };
      }
    }
  }
  return { x: px, y: py, hitTraffic: true };
}

/**
 * STAGE A: Solid Person-vs-Vehicle physical collision.
 * Walking players & NPCs CANNOT walk through any parked car, moving car, bike, motorcycle, boat, or NPC traffic!
 */
export function collidesWithAnyVehicle(
  px: number,
  py: number,
  personRadius: number,
  vehicles: WorldVehicle[],
  ambientTraffic: TrafficCarEntity[],
  ignoreVehicleUid?: string
): boolean {
  for (const v of vehicles) {
    if (v.uid === ignoreVehicleUid) continue;
    if (v.jumpZ > 18) continue;
    if (Math.hypot(px - v.x, py - v.y) > 72) continue;
    const spec = getVehicleSpec(v.typeId);
    const circles = getVehicleCircles(v.x, v.y, v.angle, spec.width, spec.height);
    for (const c of circles) {
      if (Math.hypot(px - c.x, py - c.y) < c.r + personRadius - 2) {
        return true;
      }
    }
  }
  return Boolean(collidesWithAmbientTraffic(px, py, personRadius, ambientTraffic));
}

export function movePersonWithCollision(
  x: number,
  y: number,
  dx: number,
  dy: number,
  radius: number,
  vehicles: WorldVehicle[],
  ambientTraffic: TrafficCarEntity[],
  includeCivicPed = false,
  includeMacauShortcut = false
): { x: number; y: number; hitWall: boolean; hitVehicle: boolean; hitTraffic: boolean } {
  let nx = x;
  let ny = y;
  let hitWall = false;
  let hitVehicle = false;
  let hitTraffic = false;

  if (dx !== 0) {
    if (collidesWithWorldObstacle(nx + dx, ny, radius, false, true, includeCivicPed, includeMacauShortcut)) {
      hitWall = true;
    } else if (collidesWithAmbientTraffic(nx + dx, ny, radius, ambientTraffic)) {
      hitVehicle = true;
      hitTraffic = true;
    } else if (collidesWithAnyVehicle(nx + dx, ny, radius, vehicles, ambientTraffic)) {
      hitVehicle = true;
    } else {
      nx += dx;
    }
  }
  if (dy !== 0) {
    if (collidesWithWorldObstacle(nx, ny + dy, radius, false, true, includeCivicPed, includeMacauShortcut)) {
      hitWall = true;
    } else if (collidesWithAmbientTraffic(nx, ny + dy, radius, ambientTraffic)) {
      hitVehicle = true;
      hitTraffic = true;
    } else if (collidesWithAnyVehicle(nx, ny + dy, radius, vehicles, ambientTraffic)) {
      hitVehicle = true;
    } else {
      ny += dy;
    }
  }

  // Failsafe escape if a moving car/partner vehicle nudges slightly into the standing player
  const overlappingTraffic = Boolean(collidesWithAmbientTraffic(nx, ny, radius - 1, ambientTraffic));
  if (overlappingTraffic) hitTraffic = true;
  if (overlappingTraffic || collidesWithAnyVehicle(nx, ny, radius - 1, vehicles, ambientTraffic)) {
    for (const dist of [12, 22, 34]) {
      for (let k = 0; k < 8; k++) {
        const ang = (k * Math.PI) / 4;
        const tx = nx + Math.cos(ang) * dist;
        const ty = ny + Math.sin(ang) * dist;
        if (
          !collidesWithWorldObstacle(tx, ty, radius, false, true, includeCivicPed, includeMacauShortcut) &&
          !collidesWithAnyVehicle(tx, ty, radius, vehicles, ambientTraffic)
        ) {
          return { x: tx, y: ty, hitWall, hitVehicle: true, hitTraffic };
        }
      }
    }
  }

  return { x: nx, y: ny, hitWall, hitVehicle, hitTraffic };
}

/**
 * STAGE A: Safe dismount position finder — guarantees the player steps out onto
 * clear, obstacle-free, vehicle-free ground beside the car/bike/motorcycle without getting stuck!
 */
export function findSafeVehicleExitPosition(
  veh: WorldVehicle,
  vehicles: WorldVehicle[],
  ambientTraffic: TrafficCarEntity[],
  includeCivicPed = false,
  includeMacauShortcut = false
): { x: number; y: number } {
  const perp = veh.angle + Math.PI / 2;
  const dirs = [
    perp, // left door
    perp + Math.PI, // right door
    veh.angle + Math.PI, // rear
    veh.angle, // front
    perp + Math.PI / 4,
    perp - Math.PI / 4,
    perp + (3 * Math.PI) / 4,
    perp - (3 * Math.PI) / 4,
  ];
  for (const dist of [40, 50, 62, 76, 92]) {
    for (const ang of dirs) {
      const cx = veh.x + Math.cos(ang) * dist;
      const cy = veh.y + Math.sin(ang) * dist;
      if (
        !collidesWithWorldObstacle(cx, cy, 13, false, true, includeCivicPed, includeMacauShortcut) &&
        !collidesWithAnyVehicle(cx, cy, 13, vehicles, ambientTraffic, veh.uid)
      ) {
        return { x: cx, y: cy };
      }
    }
  }
  return { x: veh.x, y: veh.y + 46 };
}

export function findNearestDockPier(x: number, y: number, maxDist = 140): PierDef | null {
  let best: PierDef | null = null;
  let bestD = maxDist;
  for (const pier of WOODEN_PIERS) {
    const d = Math.hypot(x - pier.boatSpotX, y - pier.boatSpotY);
    if (d < bestD) {
      bestD = d;
      best = pier;
    }
  }
  return best;
}

export function findOwnedHouseParkingAt(
  x: number,
  y: number,
  ownedHouses: string[]
): { house: HouseDef; slotIndex: number } | null {
  for (const house of CITY_HOUSES) {
    if (!house.hasParking || !house.parkingZone) continue;
    if (!ownedHouses.includes(house.id)) continue;
    const pz = house.parkingZone;
    if (pointInBox(x, y, pz.x, pz.y, pz.w, pz.h, 16)) {
      let bestSlot = 0;
      let bestDist = Infinity;
      pz.slots.forEach((s, idx) => {
        const d = Math.hypot(x - s.x, y - s.y);
        if (d < bestDist) {
          bestDist = d;
          bestSlot = idx;
        }
      });
      return { house, slotIndex: bestSlot };
    }
  }
  return null;
}

export function buildRoadRoute(
  fromStop: TransitStopDef,
  toStop: TransitStopDef
): { x: number; y: number }[] {
  const nearestIdx = (val: number, arr: readonly number[]) => {
    let best = 0;
    let bestDist = Infinity;
    arr.forEach((v, i) => {
      const d = Math.abs(v - val);
      if (d < bestDist) {
        bestDist = d;
        best = i;
      }
    });
    return best;
  };

  const getZone = (s: TransitStopDef) => {
    if (s.x >= 9350 && s.y >= 2850) return 'cotai';
    if (s.x >= 9350) return 'macau_north';
    if (s.x >= 5550 && s.y <= 1900) return 'nt';
    if (s.x >= 3950 && s.y >= 2050) return 'lantau';
    if (s.x >= 3650) return 'tsingyi';
    if (s.y >= 2100 && s.x >= 1450) return 'hk_island';
    return 'kowloon';
  };

  const zA = getZone(fromStop);
  const zB = getZone(toStop);

  if (zA !== 'kowloon' || zB !== 'kowloon') {
    const pts: { x: number; y: number }[] = [{ x: fromStop.roadX, y: fromStop.roadY }];
    // Hub graph: kowloon <-> tsingyi <-> { nt, lantau <-> cotai <-> macau_north }, kowloon <-> hk_island
    const bridgeTY = BRIDGES[0];
    const pushBridge = (from: string, to: string) => {
      if (from === 'hk_island' && to === 'kowloon') pts.push({ x: 1400, y: 2060 }, { x: 1400, y: 1900 });
      if (from === 'kowloon' && to === 'hk_island') pts.push({ x: 1400, y: 1900 }, { x: 1400, y: 2060 });
      if (from === 'kowloon' && to === 'tsingyi') pts.push({ x: 2700, y: 1000 }, { x: bridgeTY.x + bridgeTY.w - 20, y: 1000 });
      if (from === 'tsingyi' && to === 'kowloon') pts.push({ x: bridgeTY.x + bridgeTY.w - 20, y: 1000 }, { x: 2700, y: 1000 });
      if (from === 'tsingyi' && to === 'nt') pts.push({ x: 5210, y: 980 }, { x: 5680, y: 980 });
      if (from === 'nt' && to === 'tsingyi') pts.push({ x: 5680, y: 980 }, { x: 5210, y: 980 });
      if (from === 'tsingyi' && to === 'lantau') pts.push({ x: 4520, y: 1765 }, { x: 4520, y: 2235 });
      if (from === 'lantau' && to === 'tsingyi') pts.push({ x: 4520, y: 2235 }, { x: 4520, y: 1765 });
      if (from === 'lantau' && to === 'cotai') {
        pts.push({ x: 5110, y: 2960 }, { x: 5110, y: 3600 }, { x: 7480, y: 3600 }, { x: 9600, y: 3600 });
      }
      if (from === 'cotai' && to === 'lantau') {
        pts.push({ x: 9600, y: 3600 }, { x: 7480, y: 3600 }, { x: 5110, y: 3600 }, { x: 5110, y: 2960 });
      }
      if (from === 'cotai' && to === 'macau_north') pts.push({ x: 10740, y: 3000 }, { x: 10740, y: 2380 });
      if (from === 'macau_north' && to === 'cotai') pts.push({ x: 10740, y: 2380 }, { x: 10740, y: 3000 });
    };

    const adj: Record<string, string[]> = {
      hk_island: ['kowloon'],
      kowloon: ['hk_island', 'tsingyi'],
      tsingyi: ['kowloon', 'nt', 'lantau'],
      nt: ['tsingyi'],
      lantau: ['tsingyi', 'cotai'],
      cotai: ['lantau', 'macau_north'],
      macau_north: ['cotai'],
    };
    const q: string[] = [zA];
    const prevZ = new Map<string, string | null>([[zA, null]]);
    while (q.length > 0) {
      const c = q.shift()!;
      if (c === zB) break;
      for (const nxt of adj[c] ?? []) {
        if (!prevZ.has(nxt)) {
          prevZ.set(nxt, c);
          q.push(nxt);
        }
      }
    }
    const chain: string[] = [];
    let curZ: string | null = zB;
    while (curZ) {
      chain.unshift(curZ);
      curZ = prevZ.get(curZ) ?? null;
    }
    for (let i = 0; i < chain.length - 1; i++) {
      pushBridge(chain[i], chain[i + 1]);
    }
    pts.push({ x: toStop.roadX, y: toStop.roadY });
    return pts;
  }

  const startNode = `${nearestIdx(fromStop.roadX, V_ROADS)},${nearestIdx(fromStop.roadY, H_ROADS)}`;
  const endNode = `${nearestIdx(toStop.roadX, V_ROADS)},${nearestIdx(toStop.roadY, H_ROADS)}`;

  const queue: string[] = [startNode];
  const prev = new Map<string, string | null>([[startNode, null]]);

  while (queue.length > 0) {
    const cur = queue.shift()!;
    if (cur === endNode) break;
    const [ci, ri] = cur.split(',').map(Number);
    const neighbors = [
      [ci + 1, ri],
      [ci - 1, ri],
      [ci, ri + 1],
      [ci, ri - 1],
    ];
    for (const [ni, nr] of neighbors) {
      if (ni < 0 || ni >= V_ROADS.length || nr < 0 || nr >= H_ROADS.length) continue;
      const key = `${ni},${nr}`;
      if (!prev.has(key)) {
        prev.set(key, cur);
        queue.push(key);
      }
    }
  }

  const nodePath: { x: number; y: number }[] = [];
  let cursor: string | null = endNode;
  while (cursor) {
    const [ci, ri] = cursor.split(',').map(Number);
    nodePath.unshift({ x: V_ROADS[ci], y: H_ROADS[ri] });
    cursor = prev.get(cursor) ?? null;
  }

  const points: { x: number; y: number }[] = [
    { x: fromStop.roadX, y: fromStop.roadY },
    ...nodePath,
    { x: toStop.roadX, y: toStop.roadY },
  ];

  const refined: { x: number; y: number }[] = [];
  for (const pt of points) {
    if (pt.x === ROUNDABOUT.x && pt.y === ROUNDABOUT.y) {
      refined.push(
        { x: ROUNDABOUT.x - 82, y: ROUNDABOUT.y - 45 },
        { x: ROUNDABOUT.x + 82, y: ROUNDABOUT.y - 45 },
        { x: ROUNDABOUT.x + 82, y: ROUNDABOUT.y + 45 }
      );
    } else {
      refined.push(pt);
    }
  }
  return refined;
}

export function createAmbientTraffic(): TrafficCarEntity[] {
  const waterfront = CURVED_ROADS.find((r) => r.id === 'road_waterfront_curve')?.sampledPoints;
  const tsRing = CURVED_ROADS.find((r) => r.id === 'road_tsingyi_ring')?.sampledPoints;
  const lantauRing = CURVED_ROADS.find((r) => r.id === 'road_lantau_ring')?.sampledPoints;
  const tramLine = CURVED_ROADS.find((r) => r.id === 'road_hk_tramway')?.sampledPoints;
  const westArc = CURVED_ROADS.find((r) => r.id === 'road_west_kowloon_arc')?.sampledPoints;
  const ntHighway = CURVED_ROADS.find((r) => r.id === 'road_nt_highway')?.sampledPoints;
  const macauRing = CURVED_ROADS.find((r) => r.id === 'road_macau_ring')?.sampledPoints;
  const cotaiRing = CURVED_ROADS.find((r) => r.id === 'road_cotai_ring')?.sampledPoints;

  const list: TrafficCarEntity[] = [
    { id: 't1', axis: 'h', laneCoord: 100 + 22, pos: 300, dir: 1, speed: 120, color: '#ef4444', kind: 'taxi' },
    { id: 't2', axis: 'h', laneCoord: 1000 - 22, pos: 2100, dir: -1, speed: 105, color: '#3b82f6', kind: 'sedan' },
    { id: 't3', axis: 'h', laneCoord: 1000 + 22, pos: 600, dir: 1, speed: 92, color: '#f59e0b', kind: 'bus' },
    { id: 't4', axis: 'h', laneCoord: 1900 - 22, pos: 1500, dir: -1, speed: 115, color: '#10b981', kind: 'sedan' },
    { id: 't5', axis: 'v', laneCoord: 1400 - 22, pos: 400, dir: 1, speed: 110, color: '#ef4444', kind: 'taxi' },
    { id: 't6', axis: 'v', laneCoord: 1400 + 22, pos: 1650, dir: -1, speed: 95, color: '#8b5cf6', kind: 'sedan' },
    { id: 't7', axis: 'v', laneCoord: 750 - 16, pos: 1200, dir: 1, speed: 100, color: '#ec4899', kind: 'sedan' },
  ];
  if (waterfront && waterfront.length > 2) {
    list.push({
      id: 'tc_wf',
      axis: 'v',
      laneCoord: 0,
      pos: 0,
      dir: 1,
      speed: 96,
      color: '#0ea5e9',
      kind: 'sedan',
      path: waterfront,
      segIdx: 0,
      segT: 0,
      x: waterfront[0].x,
      y: waterfront[0].y,
      angle: Math.PI / 2,
    });
  }
  if (tsRing && tsRing.length > 2) {
    list.push(
      {
        id: 'tc_ty1',
        axis: 'h',
        laneCoord: 0,
        pos: 0,
        dir: 1,
        speed: 112,
        color: '#f59e0b',
        kind: 'bus',
        path: tsRing,
        segIdx: 5,
        segT: 0,
        x: tsRing[5].x,
        y: tsRing[5].y,
        angle: 0,
      },
      {
        id: 'tc_ty2',
        axis: 'h',
        laneCoord: 0,
        pos: 0,
        dir: -1,
        speed: 124,
        color: '#ef4444',
        kind: 'taxi',
        path: tsRing,
        segIdx: Math.floor(tsRing.length / 2),
        segT: 0,
        x: tsRing[Math.floor(tsRing.length / 2)].x,
        y: tsRing[Math.floor(tsRing.length / 2)].y,
        angle: Math.PI,
      }
    );
  }
  if (lantauRing && lantauRing.length > 2) {
    list.push({
      id: 'tc_lantau1',
      axis: 'h',
      laneCoord: 0,
      pos: 0,
      dir: 1,
      speed: 106,
      color: '#0ea5e9',
      kind: 'bus',
      path: lantauRing,
      segIdx: 2,
      segT: 0,
      x: lantauRing[2].x,
      y: lantauRing[2].y,
      angle: 0,
    });
  }
  if (westArc && westArc.length > 2) {
    list.push({
      id: 'tc_wa',
      axis: 'v',
      laneCoord: 0,
      pos: 0,
      dir: 1,
      speed: 108,
      color: '#10b981',
      kind: 'sedan',
      path: westArc,
      segIdx: 0,
      segT: 0,
      x: westArc[0].x,
      y: westArc[0].y,
      angle: Math.PI / 2,
    });
  }
  if (tramLine && tramLine.length > 2) {
    list.push({
      id: 'tc_tram',
      axis: 'h',
      laneCoord: 0,
      pos: 0,
      dir: 1,
      speed: 78,
      color: '#15803d',
      kind: 'tram',
      path: tramLine,
      segIdx: 0,
      segT: 0,
      x: tramLine[0].x,
      y: tramLine[0].y,
      angle: 0,
    });
  }
  if (ntHighway && ntHighway.length > 2) {
    list.push({
      id: 'tc_nt1',
      axis: 'h',
      laneCoord: 0,
      pos: 0,
      dir: 1,
      speed: 118,
      color: '#16a34a',
      kind: 'taxi',
      path: ntHighway,
      segIdx: 2,
      segT: 0,
      x: ntHighway[2].x,
      y: ntHighway[2].y,
      angle: 0,
    });
  }
  if (macauRing && macauRing.length > 2) {
    list.push({
      id: 'tc_macau1',
      axis: 'h',
      laneCoord: 0,
      pos: 0,
      dir: 1,
      speed: 104,
      color: '#f59e0b',
      kind: 'bus',
      path: macauRing,
      segIdx: 3,
      segT: 0,
      x: macauRing[3].x,
      y: macauRing[3].y,
      angle: 0,
    });
  }
  if (cotaiRing && cotaiRing.length > 2) {
    list.push({
      id: 'tc_cotai1',
      axis: 'h',
      laneCoord: 0,
      pos: 0,
      dir: -1,
      speed: 116,
      color: '#eab308',
      kind: 'sedan',
      path: cotaiRing,
      segIdx: 6,
      segT: 0,
      x: cotaiRing[6].x,
      y: cotaiRing[6].y,
      angle: Math.PI,
    });
  }
  return list;
}

export function updateAmbientTraffic(
  cars: TrafficCarEntity[],
  dt: number,
  vehicles?: WorldVehicle[],
  sirenPos?: { x: number; y: number } | null
): void {
  for (const c of cars) {
    if (c.path && c.path.length >= 2) {
      const n = c.path.length;
      const idx = c.segIdx ?? 0;
      const curX = c.x ?? c.path[idx].x;
      const curY = c.y ?? c.path[idx].y;
      const yieldToSiren = Boolean(
        sirenPos && Math.hypot(curX - sirenPos.x, curY - sirenPos.y) < 195
      );
      let blockedAhead = yieldToSiren;
      if (vehicles && !blockedAhead) {
        const ang = c.angle ?? 0;
        const lx = curX + Math.cos(ang) * 44;
        const ly = curY + Math.sin(ang) * 44;
        for (const v of vehicles) {
          if (v.category !== 'land' || v.jumpZ > 15) continue;
          if (Math.hypot(v.x - lx, v.y - ly) < 36) {
            blockedAhead = true;
            break;
          }
        }
      }
      if (!blockedAhead) {
        let nextIdx = idx;
        let nextT = c.segT ?? 0;
        let remDist = c.speed * dt;
        let guard = 0;
        while (remDist > 0 && guard++ < 6) {
          const targetIdx = (nextIdx + c.dir + n) % n;
          const a = c.path[nextIdx];
          const b = c.path[targetIdx];
          const segLen = Math.max(1, Math.hypot(b.x - a.x, b.y - a.y));
          const leftInSeg = (1 - nextT) * segLen;
          if (remDist < leftInSeg) {
            nextT += remDist / segLen;
            remDist = 0;
          } else {
            remDist -= leftInSeg;
            nextT = 0;
            nextIdx = targetIdx;
          }
        }
        const targetIdx = (nextIdx + c.dir + n) % n;
        const a = c.path[nextIdx];
        const b = c.path[targetIdx];
        c.segIdx = nextIdx;
        c.segT = nextT;
        c.x = a.x + (b.x - a.x) * nextT;
        c.y = a.y + (b.y - a.y) * nextT;
        c.angle = Math.atan2(b.y - a.y, b.x - a.x);
      }
      continue;
    }

    const cx = c.axis === 'h' ? c.pos : c.laneCoord;
    const cy = c.axis === 'h' ? c.laneCoord : c.pos;
    // Pause NPC traffic briefly if a player vehicle is directly ahead or siren vehicle is near!
    const yieldToSiren = Boolean(
      sirenPos && Math.hypot(cx - sirenPos.x, cy - sirenPos.y) < 195
    );
    let blockedAhead = yieldToSiren;
    if (vehicles && !blockedAhead) {
      const lookX = cx + (c.axis === 'h' ? c.dir * 42 : 0);
      const lookY = cy + (c.axis === 'v' ? c.dir * 42 : 0);
      for (const v of vehicles) {
        if (v.category !== 'land' || v.jumpZ > 15) continue;
        if (Math.hypot(v.x - lookX, v.y - lookY) < 36) {
          blockedAhead = true;
          break;
        }
      }
    }
    if (!blockedAhead) {
      c.pos += c.dir * c.speed * dt;
    }
    const limit = c.axis === 'h' ? 2746 : 1950;
    if (c.pos > limit + 40) c.pos = 40;
    if (c.pos < 40) c.pos = limit + 40;
    c.x = c.axis === 'h' ? c.pos : c.laneCoord;
    c.y = c.axis === 'h' ? c.laneCoord : c.pos;
    c.angle =
      c.axis === 'h' ? (c.dir > 0 ? 0 : Math.PI) : c.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
  }
}

export function createPedestrians(): PedestrianEntity[] {
  const routes: { district: DistrictId; pts: { x: number; y: number }[]; color: string }[] = [
    { district: 'campus', color: '#3b82f6', pts: [{ x: 165, y: 475 }, { x: 685, y: 475 }, { x: 685, y: 365 }, { x: 165, y: 365 }] },
    { district: 'campus', color: '#10b981', pts: [{ x: 815, y: 475 }, { x: 1250, y: 475 }, { x: 1250, y: 365 }, { x: 815, y: 365 }] },
    { district: 'campus', color: '#f59e0b', pts: [{ x: 165, y: 795 }, { x: 390, y: 795 }, { x: 390, y: 925 }, { x: 165, y: 925 }] },
    { district: 'market', color: '#ec4899', pts: [{ x: 1470, y: 475 }, { x: 1985, y: 475 }, { x: 1985, y: 355 }, { x: 1470, y: 355 }] },
    { district: 'market', color: '#8b5cf6', pts: [{ x: 2115, y: 475 }, { x: 2625, y: 475 }, { x: 2625, y: 355 }, { x: 2115, y: 355 }] },
    { district: 'market', color: '#ef4444', pts: [{ x: 1475, y: 795 }, { x: 1985, y: 795 }, { x: 1985, y: 920 }, { x: 1525, y: 920 }] },
    { district: 'park', color: '#22c55e', pts: [{ x: 170, y: 1285 }, { x: 680, y: 1285 }, { x: 680, y: 1385 }, { x: 170, y: 1385 }] },
    { district: 'park', color: '#0ea5e9', pts: [{ x: 170, y: 1715 }, { x: 620, y: 1715 }, { x: 620, y: 1825 }, { x: 170, y: 1825 }] },
    { district: 'park', color: '#eab308', pts: [{ x: 815, y: 1715 }, { x: 1110, y: 1715 }, { x: 1110, y: 1825 }, { x: 815, y: 1825 }] },
    { district: 'civic', color: '#6366f1', pts: [{ x: 1475, y: 1265 }, { x: 1965, y: 1265 }, { x: 1965, y: 1360 }, { x: 1475, y: 1360 }] },
    { district: 'civic', color: '#f97316', pts: [{ x: 2125, y: 1265 }, { x: 2625, y: 1265 }, { x: 2625, y: 1360 }, { x: 2125, y: 1360 }] },
    { district: 'civic', color: '#06b6d4', pts: [{ x: 1525, y: 1740 }, { x: 1940, y: 1740 }, { x: 1940, y: 1825 }, { x: 1525, y: 1825 }] },
    // Enlarged 青衣島 pedestrians
    { district: 'ocean', color: '#14b8a6', pts: [{ x: 3980, y: 610 }, { x: 4320, y: 610 }, { x: 4320, y: 840 }, { x: 3980, y: 840 }] },
    { district: 'ocean', color: '#0284c7', pts: [{ x: 4000, y: 1260 }, { x: 4360, y: 1260 }, { x: 4360, y: 1540 }, { x: 4000, y: 1540 }] },
    { district: 'ocean', color: '#f97316', pts: [{ x: 4460, y: 1430 }, { x: 4860, y: 1430 }, { x: 4860, y: 1620 }, { x: 4460, y: 1620 }] },
    // 港島摩天區 & 郊野公園 pedestrians
    { district: 'hk_island', color: '#6366f1', pts: [{ x: 1760, y: 2350 }, { x: 2360, y: 2350 }, { x: 2360, y: 2510 }, { x: 1760, y: 2510 }] },
    { district: 'country_park', color: '#16a34a', pts: [{ x: 520, y: 2280 }, { x: 900, y: 2280 }, { x: 900, y: 2820 }, { x: 520, y: 2820 }] },
    // 新界 & 澳門 pedestrians
    { district: 'new_territories', color: '#22c55e', pts: [{ x: 6120, y: 1020 }, { x: 6580, y: 1020 }, { x: 6580, y: 1220 }, { x: 6120, y: 1220 }] },
    { district: 'macau', color: '#f59e0b', pts: [{ x: 10040, y: 1500 }, { x: 10660, y: 1500 }, { x: 10660, y: 1640 }, { x: 10040, y: 1640 }] },
    { district: 'macau', color: '#eab308', pts: [{ x: 10240, y: 3680 }, { x: 10960, y: 3680 }, { x: 10960, y: 3840 }, { x: 10240, y: 3840 }] },
  ];

  const hairColors = ['#1e293b', '#78350f', '#451a03', '#334155'];
  return routes.map((r, i) => ({
    id: `ped_${i}`,
    x: r.pts[0].x,
    y: r.pts[0].y,
    vx: 0,
    vy: 0,
    speed: 44 + (i % 4) * 8,
    shirtColor: r.color,
    hairColor: hairColors[i % hairColors.length],
    district: r.district,
    bubbleText: i % 3 === 0 ? PEDESTRIAN_BUBBLES[i % PEDESTRIAN_BUBBLES.length] : null,
    bubbleTimer: 2 + (i % 5) * 2.5,
    dodgeCooldown: 0,
    walkPhase: i * 1.1,
    waypointIdx: 1,
    route: r.pts,
  }));
}

export function updatePedestrians(
  peds: PedestrianEntity[],
  dt: number,
  player: PlayerState,
  activeVehicle: WorldVehicle | null,
  allVehicles?: WorldVehicle[],
  ambientTraffic?: TrafficCarEntity[]
): void {
  for (const p of peds) {
    p.dodgeCooldown = Math.max(0, p.dodgeCooldown - dt);

    if (
      activeVehicle &&
      activeVehicle.category === 'land' &&
      activeVehicle.jumpZ <= 0 &&
      Math.hypot(p.x - activeVehicle.x, p.y - activeVehicle.y) < 74
    ) {
      const ang = Math.atan2(p.y - activeVehicle.y, p.x - activeVehicle.x);
      const moved = moveWithWallSlide(
        p.x,
        p.y,
        Math.cos(ang) * 145 * dt,
        Math.sin(ang) * 145 * dt,
        10,
        false
      );
      p.x = moved.x;
      p.y = moved.y;
      p.walkPhase += dt * 14;
      if (p.dodgeCooldown <= 0) {
        p.bubbleText = '哇！好險，開車要小心喔！';
        p.bubbleTimer = 2.6;
        p.dodgeCooldown = 4;
      }
      continue;
    }

    const wp = p.route[p.waypointIdx];
    const dx = wp.x - p.x;
    const dy = wp.y - p.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 10) {
      p.waypointIdx = (p.waypointIdx + 1) % p.route.length;
    } else {
      const step = Math.min(dist, p.speed * dt);
      const nx = p.x + (dx / dist) * step;
      const ny = p.y + (dy / dist) * step;
      const blockedByVeh =
        allVehicles &&
        ambientTraffic &&
        collidesWithAnyVehicle(nx, ny, 10, allVehicles, ambientTraffic);
      if (!blockedByVeh) {
        p.x = nx;
        p.y = ny;
        p.walkPhase += dt * 7;
      }
    }

    p.bubbleTimer -= dt;
    if (p.bubbleTimer <= 0) {
      if (p.bubbleText) {
        p.bubbleText = null;
        p.bubbleTimer = 4 + Math.random() * 6;
      } else if (Math.hypot(p.x - player.x, p.y - player.y) < 620) {
        p.bubbleText = PEDESTRIAN_BUBBLES[Math.floor(Math.random() * PEDESTRIAN_BUBBLES.length)];
        p.bubbleTimer = 4.2;
      } else {
        p.bubbleTimer = 3;
      }
    }
  }
}

/**
 * STRICT RULE: ALWAYS EXACTLY 2 ROBBERS across the entire open world!
 * Never shown on the Mini-Map, and NO "劫匪" text label drawn under them!
 */
export function createRobbers(): RobberEntity[] {
  return [
    {
      id: 'robber_1',
      name: '條紋衣・阿賊',
      x: 710,
      y: 440,
      vx: 0,
      vy: 0,
      speed: 82,
      walkPhase: 0,
      cooldown: 0,
      jailedSec: 0,
      cellSlot: 0,
      patrolIdx: 1,
      patrol: [
        { x: 710, y: 440 },
        { x: 1330, y: 440 },
        { x: 1330, y: 920 },
        { x: 710, y: 920 },
        { x: 710, y: 1380 },
        { x: 1330, y: 1380 },
      ],
      taunt: null,
      tauntTimer: 0,
    },
    {
      id: 'robber_2',
      name: '條紋衣・快手仔',
      x: 2010,
      y: 440,
      vx: 0,
      vy: 0,
      speed: 86,
      walkPhase: 1.8,
      cooldown: 0,
      jailedSec: 0,
      cellSlot: 1,
      patrolIdx: 1,
      patrol: [
        { x: 2010, y: 440 },
        { x: 2635, y: 440 },
        { x: 2635, y: 920 },
        { x: 1995, y: 920 },
        { x: 2010, y: 1340 },
        { x: 2635, y: 1340 },
      ],
      taunt: null,
      tauntTimer: 0,
    },
  ];
}

export interface RobberTargetActor {
  actorId: 'local' | 'remote';
  x: number;
  y: number;
  isPolice: boolean;
  shieldActive: boolean;
  isDriving: boolean;
  robberImmunitySec: number;
  isFastPostman?: boolean;
}

/**
 * STAGE 3 & 4 UPGRADE:
 * - Authoritative Host runs this across BOTH players (Solo = 1 actor, 2P = 2 actors).
 * - Driving NO LONGER grants robber immunity! Non-police players on bikes/cars/boats
 *   who touch a robber still get pickpocketed (with 4.5s immunity cooldown).
 * - Police players (on foot OR in a vehicle) NEVER get stolen from — they trigger Arrest Quiz!
 * - Quiz Shield (shieldActive) strictly grants full immunity from robbery!
 */
export function updateRobbers(
  robbers: RobberEntity[],
  dt: number,
  actors: RobberTargetActor[],
  onRobActor: (robber: RobberEntity, actorId: 'local' | 'remote', whileDriving: boolean) => void,
  onPoliceTouchRobber: (robber: RobberEntity, actorId: 'local' | 'remote') => void,
  onRobberReleased: (robber: RobberEntity) => void
): void {
  for (const r of robbers) {
    r.cooldown = Math.max(0, r.cooldown - dt);
    r.tauntTimer = Math.max(0, r.tauntTimer - dt);
    if (r.tauntTimer <= 0) r.taunt = null;

    // Jailed inside Police Station Prison Cell for 120 seconds!
    if (r.jailedSec > 0) {
      const slot = PRISON_CELL.slots[r.cellSlot] ?? PRISON_CELL.slots[0];
      r.x = slot.x;
      r.y = slot.y;
      r.jailedSec = Math.max(0, r.jailedSec - dt);
      if (r.jailedSec <= 0) {
        const wp = r.patrol[Math.floor(Math.random() * r.patrol.length)];
        r.x = wp.x;
        r.y = wp.y;
        r.cooldown = 4;
        r.taunt = '出獄啦！我又回來逛街囉！';
        r.tauntTimer = 3.2;
        onRobberReleased(r);
      }
      continue;
    }

    // 1. Check Police arrest contact FIRST (works on foot OR driving a police car/any vehicle!)
    let nearestPolice: { actor: RobberTargetActor; dist: number } | null = null;
    for (const a of actors) {
      if (!a.isPolice || a.shieldActive) continue;
      const d = Math.hypot(a.x - r.x, a.y - r.y);
      if (r.cooldown <= 0 && d < (a.isDriving ? 56 : 48)) {
        r.cooldown = 3.5;
        onPoliceTouchRobber(r, a.actorId);
        nearestPolice = { actor: a, dist: 0 };
        break;
      }
      if (!nearestPolice || d < nearestPolice.dist) {
        nearestPolice = { actor: a, dist: d };
      }
    }
    if (nearestPolice && nearestPolice.dist === 0) continue;

    // 2. Check Civilian Robbery contact for EVERY non-police, non-shielded actor (BOTH ON FOOT AND DRIVING!)
    let robbedAnyone = false;
    for (const a of actors) {
      if (a.isPolice || a.shieldActive || a.robberImmunitySec > 0) continue;
      const d = Math.hypot(a.x - r.x, a.y - r.y);
      const hitRadius = a.isFastPostman
        ? a.isDriving
          ? 28
          : 22
        : a.isDriving
          ? 46
          : 30;
      if (d < hitRadius && r.cooldown <= 0) {
        robbedAnyone = true;
        onRobActor(r, a.actorId, a.isDriving);
      }
    }
    if (robbedAnyone) {
      r.cooldown = 4.5;
      r.taunt = '哈哈！開車也逃不過我的快手！';
      r.tauntTimer = 3.2;
      r.patrolIdx = (r.patrolIdx + 2) % r.patrol.length;
      continue;
    }

    // 3. Flee from nearby Police
    if (nearestPolice && nearestPolice.dist < 210) {
      const away = Math.atan2(r.y - nearestPolice.actor.y, r.x - nearestPolice.actor.x);
      const fleeSpd = r.speed * 1.15;
      const moved = moveWithWallSlide(
        r.x,
        r.y,
        Math.cos(away) * fleeSpd * dt,
        Math.sin(away) * fleeSpd * dt,
        12,
        false
      );
      r.x = moved.x;
      r.y = moved.y;
      r.walkPhase += dt * 12;
      if (!r.taunt) {
        r.taunt = '糟了！警察來了，快逃！';
        r.tauntTimer = 2.5;
      }
      continue;
    }

    // 4. Chase nearby unshielded civilian (even if riding bike/driving slow!)
    let chaseTarget: { actor: RobberTargetActor; dist: number } | null = null;
    for (const a of actors) {
      if (a.isPolice || a.shieldActive || a.robberImmunitySec > 0) continue;
      const d = Math.hypot(a.x - r.x, a.y - r.y);
      const chaseRange = a.isFastPostman ? 95 : a.isDriving ? 135 : 175;
      if (r.cooldown <= 0 && d < chaseRange && (!chaseTarget || d < chaseTarget.dist)) {
        chaseTarget = { actor: a, dist: d };
      }
    }
    if (chaseTarget) {
      const dx = chaseTarget.actor.x - r.x;
      const dy = chaseTarget.actor.y - r.y;
      const d = Math.max(1, chaseTarget.dist);
      const moved = moveWithWallSlide(
        r.x,
        r.y,
        (dx / d) * r.speed * 1.22 * dt,
        (dy / d) * r.speed * 1.22 * dt,
        12,
        false
      );
      r.x = moved.x;
      r.y = moved.y;
      r.walkPhase += dt * 10;
      if (!r.taunt) {
        r.taunt = '嘿嘿！借我一點金幣！';
        r.tauntTimer = 2.2;
      }
      continue;
    }

    // 5. Standard street patrol
    const wp = r.patrol[r.patrolIdx];
    const dx = wp.x - r.x;
    const dy = wp.y - r.y;
    const d = Math.hypot(dx, dy);
    if (d < 16) {
      r.patrolIdx = (r.patrolIdx + 1) % r.patrol.length;
    } else {
      const moved = moveWithWallSlide(
        r.x,
        r.y,
        (dx / d) * r.speed * dt,
        (dy / d) * r.speed * dt,
        12,
        false
      );
      r.x = moved.x;
      r.y = moved.y;
      if (moved.hitWall) {
        r.patrolIdx = (r.patrolIdx + 1) % r.patrol.length;
      }
      r.walkPhase += dt * 8.5;
    }
  }
}

// ===== GTA-STYLE ESCALATING POLITE INSPECTOR PURSUIT SQUAD (1★..5★: CARS + POLICE HELICOPTERS!) =====
export interface InspectorSquadPlan {
  cars: number;
  helis: number;
  evadeSec: number;
  carSpeed: number;
  heliSpeed: number;
}

export function getInspectorSquadPlan(whistleStars: number): InspectorSquadPlan {
  const s = Math.max(0, Math.min(5, Math.floor(whistleStars)));
  if (s === 0) return { cars: 0, helis: 0, evadeSec: 10, carSpeed: 0, heliSpeed: 0 };
  if (s === 1) return { cars: 1, helis: 0, evadeSec: 10, carSpeed: 185, heliSpeed: 0 };
  if (s === 2) return { cars: 2, helis: 0, evadeSec: 14, carSpeed: 210, heliSpeed: 0 };
  if (s === 3) return { cars: 2, helis: 1, evadeSec: 18, carSpeed: 230, heliSpeed: 250 };
  if (s === 4) return { cars: 3, helis: 1, evadeSec: 22, carSpeed: 250, heliSpeed: 275 };
  return { cars: 4, helis: 2, evadeSec: 26, carSpeed: 275, heliSpeed: 305 };
}

export function createInspector(): InspectorEntity {
  return {
    active: false,
    x: 1400,
    y: 1000,
    angle: 0,
    speed: 185,
    evadeTimerSec: 0,
    units: [],
  };
}

function findSpawnPointNearPlayer(
  px: number,
  py: number,
  angleSeed: number,
  isHeli: boolean
): { x: number; y: number } {
  const dist = isHeli ? 520 : 450;
  if (isHeli) {
    return {
      x: clamp(px + Math.cos(angleSeed) * dist, 120, WORLD_W - 120),
      y: clamp(py + Math.sin(angleSeed) * dist, 120, WORLD_H - 120),
    };
  }
  // Search concentric ring of angles for a valid open land spot near the player
  for (let attempt = 0; attempt < 16; attempt++) {
    const ang = angleSeed + (attempt * Math.PI) / 8;
    const r = dist - (attempt % 3) * 55;
    const cx = clamp(px + Math.cos(ang) * r, 100, WORLD_W - 100);
    const cy = clamp(py + Math.sin(ang) * r, 100, WORLD_H - 100);
    if (!collidesWithWorldObstacle(cx, cy, 16, true, false, false, false)) {
      return { x: cx, y: cy };
    }
  }
  const fallback = [
    { x: 1400, y: 550 },
    { x: 1400, y: 1450 },
    { x: 750, y: 1000 },
    { x: 2050, y: 550 },
    { x: 4520, y: 960 },
    { x: 10680, y: 1520 },
    { x: 10680, y: 3600 },
  ];
  fallback.sort((a, b) => Math.hypot(a.x - px, a.y - py) - Math.hypot(b.x - px, b.y - py));
  return fallback[0];
}

export function updateInspector(
  inspector: InspectorEntity,
  dt: number,
  whistleStars: number,
  player: PlayerState,
  onCaught: () => void,
  onEvaded: () => void,
  playerAirborne = false
): void {
  if (whistleStars <= 0 || player.shieldActive) {
    if (whistleStars <= 0) {
      inspector.active = false;
      inspector.evadeTimerSec = 0;
      inspector.units = [];
    }
    return;
  }

  const plan = getInspectorSquadPlan(whistleStars);
  if (!inspector.units) inspector.units = [];

  // Reconcile police car count to match star level (1..4 cars)
  const carFlanks = [0, 0.55, -0.55, Math.PI * 0.72];
  let cars = inspector.units.filter((u) => u.kind === 'car');
  while (cars.length < plan.cars) {
    const idx = cars.length;
    const seed = player.angle + carFlanks[idx % carFlanks.length] + idx * 1.4;
    const pt = findSpawnPointNearPlayer(player.x, player.y, seed, false);
    const u = {
      id: `ins_car_${idx + 1}`,
      kind: 'car' as const,
      x: pt.x,
      y: pt.y,
      z: 0,
      angle: Math.atan2(player.y - pt.y, player.x - pt.x),
      speed: plan.carSpeed,
      flankOffsetAngle: carFlanks[idx % carFlanks.length],
    };
    inspector.units.push(u);
    cars.push(u);
  }
  if (cars.length > plan.cars) {
    const keepIds = new Set(cars.slice(0, plan.cars).map((c) => c.id));
    inspector.units = inspector.units.filter((u) => u.kind !== 'car' || keepIds.has(u.id));
    cars = inspector.units.filter((u) => u.kind === 'car');
  }

  // Reconcile police helicopter count to match star level (0..2 helicopters, starts at 3★!)
  const heliFlanks = [0.42, -0.42];
  let helis = inspector.units.filter((u) => u.kind === 'heli');
  while (helis.length < plan.helis) {
    const idx = helis.length;
    const seed = player.angle + Math.PI + (idx === 0 ? 0.5 : -0.5);
    const pt = findSpawnPointNearPlayer(player.x, player.y, seed, true);
    const u = {
      id: `ins_heli_${idx + 1}`,
      kind: 'heli' as const,
      x: pt.x,
      y: pt.y,
      z: 96,
      angle: Math.atan2(player.y - pt.y, player.x - pt.x),
      speed: plan.heliSpeed,
      flankOffsetAngle: heliFlanks[idx % heliFlanks.length],
      lockTimerSec: 0,
    };
    inspector.units.push(u);
    helis.push(u);
  }
  if (helis.length > plan.helis) {
    const keepIds = new Set(helis.slice(0, plan.helis).map((h) => h.id));
    inspector.units = inspector.units.filter((u) => u.kind !== 'heli' || keepIds.has(u.id));
    helis = inspector.units.filter((u) => u.kind === 'heli');
  }

  inspector.active = inspector.units.length > 0;
  if (!inspector.active) return;

  const playerOnLand = isWalkableTerrain(player.x, player.y, true, false, false);
  let minThreatDist = Infinity;
  let caughtNow = false;

  // 1. Update Police Cars (flanking pincer pursuit + inter-car separation + cross-island reposition)
  for (let i = 0; i < cars.length; i++) {
    const c = cars[i];
    const dist = Math.hypot(player.x - c.x, player.y - c.y);

    // If car is stuck far away (e.g. player flew/drove to another island), redeploy ahead on player's landmass!
    if (dist > 1050 && playerOnLand && !playerAirborne) {
      const pt = findSpawnPointNearPlayer(player.x, player.y, player.angle + c.flankOffsetAngle, false);
      c.x = pt.x;
      c.y = pt.y;
    }

    if (playerOnLand) {
      const toPlayerAng = Math.atan2(player.y - c.y, player.x - c.x);
      // Wide flank when far, converge tightly when close (< 170px)
      const flankWeight = dist > 170 ? 1 : Math.max(0, (dist - 70) / 100);
      let desiredAng = toPlayerAng + c.flankOffsetAngle * flankWeight;

      // Keep police cars separated so 4 cars look like a true GTA pursuit convoy
      let repX = 0;
      let repY = 0;
      for (let j = 0; j < cars.length; j++) {
        if (i === j) continue;
        const dx = c.x - cars[j].x;
        const dy = c.y - cars[j].y;
        const d = Math.hypot(dx, dy);
        if (d > 0.1 && d < 54) {
          repX += (dx / d) * (54 - d) * 2.2;
          repY += (dy / d) * (54 - d) * 2.2;
        }
      }
      const spd = plan.carSpeed + (i % 2 === 0 ? 8 : -4);
      c.speed = spd;
      const vx = (Math.cos(desiredAng) * spd + repX) * dt;
      const vy = (Math.sin(desiredAng) * spd + repY) * dt;
      c.angle = Math.atan2(vy, vx);
      const moved = moveWithWallSlide(c.x, c.y, vx, vy, 14, true, false, false, false);
      c.x = moved.x;
      c.y = moved.y;
    }

    const postDist = Math.hypot(player.x - c.x, player.y - c.y);
    if (!playerAirborne) {
      minThreatDist = Math.min(minThreatDist, postDist);
      if (postDist < 42 && playerOnLand) {
        caughtNow = true;
      }
    }
  }

  // 2. Update Police Helicopters (true aerial chase over buildings, bridges & ocean!)
  for (let i = 0; i < helis.length; i++) {
    const h = helis[i];
    const dist = Math.hypot(player.x - h.x, player.y - h.y);
    if (dist > 1400) {
      const pt = findSpawnPointNearPlayer(player.x, player.y, player.angle + Math.PI + h.flankOffsetAngle, true);
      h.x = pt.x;
      h.y = pt.y;
    }

    const toPlayerAng = Math.atan2(player.y - h.y, player.x - h.x);
    const flankWeight = dist > 150 ? 1 : Math.max(0, (dist - 55) / 95);
    const desiredAng = toPlayerAng + h.flankOffsetAngle * flankWeight;

    let repX = 0;
    let repY = 0;
    for (let j = 0; j < helis.length; j++) {
      if (i === j) continue;
      const dx = h.x - helis[j].x;
      const dy = h.y - helis[j].y;
      const d = Math.hypot(dx, dy);
      if (d > 0.1 && d < 82) {
        repX += (dx / d) * (82 - d) * 2.5;
        repY += (dy / d) * (82 - d) * 2.5;
      }
    }

    const spd = plan.heliSpeed + (playerAirborne ? 35 : 0);
    h.speed = spd;
    const vx = (Math.cos(desiredAng) * spd + repX) * dt;
    const vy = (Math.sin(desiredAng) * spd + repY) * dt;
    h.angle = Math.atan2(vy, vx);
    h.x = clamp(h.x + vx, 90, WORLD_W - 90);
    h.y = clamp(h.y + vy, 90, WORLD_H - 90);
    h.z = 96;

    const postDist = Math.hypot(player.x - h.x, player.y - h.y);
    minThreatDist = Math.min(minThreatDist, postDist);

    if (playerAirborne) {
      // Mid-air helicopter intercept!
      if (postDist < 54) caughtNow = true;
    } else if (postDist < 52) {
      // Spotlight lock-on from overhead police helicopter!
      h.lockTimerSec = (h.lockTimerSec ?? 0) + dt;
      if (h.lockTimerSec >= 1.8) {
        h.lockTimerSec = 0;
        caughtNow = true;
      }
    } else {
      h.lockTimerSec = Math.max(0, (h.lockTimerSec ?? 0) - dt * 1.4);
    }
  }

  // Keep legacy primary fields synced to first unit for compatibility
  const lead = inspector.units[0];
  if (lead) {
    inspector.x = lead.x;
    inspector.y = lead.y;
    inspector.angle = lead.angle;
    inspector.speed = lead.speed;
  }

  if (caughtNow) {
    onCaught();
    return;
  }

  // Evade timer: only counts up when player escapes ALL cars AND helicopters!
  const escapedNow =
    minThreatDist > 580 || (plan.helis === 0 && !playerOnLand);
  if (escapedNow) {
    inspector.evadeTimerSec += dt;
    if (inspector.evadeTimerSec >= plan.evadeSec) {
      inspector.active = false;
      inspector.evadeTimerSec = 0;
      inspector.units = [];
      onEvaded();
      return;
    }
  } else {
    inspector.evadeTimerSec = Math.max(0, inspector.evadeTimerSec - dt * 1.5);
  }
}

export function updateVehicleJumpAndRamps(
  veh: WorldVehicle,
  dt: number,
  rampCooldownMap: Record<string, number>,
  onLaunch: (rampName: string) => void,
  onHitWordSign: (rampName: string, isCorrect: boolean, word: string) => void
): void {
  for (const k of Object.keys(rampCooldownMap)) {
    rampCooldownMap[k] = Math.max(0, rampCooldownMap[k] - dt);
  }

  if (veh.category === 'land' && veh.jumpZ <= 0 && Math.abs(veh.speed) >= 135) {
    for (const ramp of STUNT_RAMPS) {
      if ((rampCooldownMap[ramp.id] ?? 0) > 0) continue;
      if (pointInBox(veh.x, veh.y, ramp.x, ramp.y, ramp.w, ramp.h, 8)) {
        veh.jumpZ = 2;
        veh.jumpVelZ = 245;
        rampCooldownMap[ramp.id] = 4.5;
        onLaunch(ramp.name);
        break;
      }
    }
  }

  if (veh.jumpZ > 0) {
    veh.jumpVelZ -= 520 * dt;
    veh.jumpZ += veh.jumpVelZ * dt;

    for (const ramp of STUNT_RAMPS) {
      const signKey = `sign_${ramp.id}`;
      if ((rampCooldownMap[signKey] ?? 0) > 0) continue;
      const cx = ramp.x + ramp.w / 2 + ramp.signOffsetX;
      const cy = ramp.y + ramp.h / 2 + ramp.signOffsetY;
      const isHoriz = ramp.dir === 'east' || ramp.dir === 'west';
      const corrX = isHoriz ? cx : cx - 26;
      const corrY = isHoriz ? cy - 22 : cy;
      const wrongX = isHoriz ? cx : cx + 26;
      const wrongY = isHoriz ? cy + 22 : cy;

      if (Math.hypot(veh.x - corrX, veh.y - corrY) < 42) {
        rampCooldownMap[signKey] = 5;
        onHitWordSign(ramp.name, true, ramp.correctWord);
      } else if (Math.hypot(veh.x - wrongX, veh.y - wrongY) < 38) {
        rampCooldownMap[signKey] = 5;
        onHitWordSign(ramp.name, false, ramp.wrongWord);
      }
    }

    if (veh.jumpZ <= 0) {
      veh.jumpZ = 0;
      veh.jumpVelZ = 0;
    }
  }
}

export function updateStreetRace(
  race: StreetRaceState,
  dt: number,
  x: number,
  y: number,
  onGateResult: (correct: boolean, word: string) => void,
  onFinish: (won: boolean) => void
): void {
  if (!race.active) return;
  race.timeLeftSec -= dt;
  race.boostSec = Math.max(0, race.boostSec - dt);
  if (race.timeLeftSec <= 0) {
    race.active = false;
    onFinish(false);
    return;
  }

  const cp = race.checkpoints[race.checkpointIdx];
  if (!cp) {
    race.active = false;
    onFinish(true);
    return;
  }

  if (Math.abs(x - cp.x) < 42 && Math.abs(y - cp.y) < 76) {
    const passedTop = y < cp.y;
    const isCorrect =
      (cp.correctSide === 'top' && passedTop) || (cp.correctSide === 'bottom' && !passedTop);
    if (isCorrect) {
      race.boostSec = 2.6;
      onGateResult(true, cp.correctWord);
    } else {
      onGateResult(false, cp.wrongWord);
    }
    race.checkpointIdx++;
    if (race.checkpointIdx >= race.checkpoints.length) {
      race.active = false;
      onFinish(true);
    }
  }
}

export function updateFlightAnim(
  flight: FlightAnimState,
  dt: number,
  onArrive: () => void
): void {
  if (!flight.active) return;
  flight.progress = Math.min(1, flight.progress + dt / 2.6);
  if (flight.progress >= 1) {
    flight.active = false;
    onArrive();
  }
}

export function updateAutoRide(
  ride: AutoRideState,
  dt: number,
  onArrive: () => void
): void {
  if (!ride.active) return;
  const wp = ride.waypoints[ride.waypointIdx];
  if (!wp) {
    ride.active = false;
    onArrive();
    return;
  }
  const dx = wp.x - ride.x;
  const dy = wp.y - ride.y;
  const dist = Math.hypot(dx, dy);
  const step = ride.speed * dt;
  if (dist <= step + 8) {
    ride.x = wp.x;
    ride.y = wp.y;
    ride.waypointIdx++;
    if (ride.waypointIdx >= ride.waypoints.length) {
      ride.active = false;
      onArrive();
    }
  } else {
    ride.angle = Math.atan2(dy, dx);
    ride.x += (dx / dist) * step;
    ride.y += (dy / dist) * step;
  }
}

export function detectNearbyPrompt(
  player: PlayerState,
  localRole: PlayerRole,
  remotePlayer: RemotePlayerState,
  vehicles: WorldVehicle[],
  robbers: RobberEntity[],
  mission: ActiveMission | null,
  ringingPhoneId: string | null,
  isPolice: boolean,
  ownedHouses: string[],
  ownedShops: Record<string, OwnedShopState>,
  cleanedGraffitiIds: string[],
  activeSideJob: ActiveSideJob | null,
  lostItem: LostItemState,
  raceInvitePos: { x: number; y: number } | null
): NearbyPrompt | null {
  // 0a. If Police and near a free robber, prioritize Arrest!
  if (isPolice) {
    for (const r of robbers) {
      if (r.jailedSec <= 0 && Math.hypot(player.x - r.x, player.y - r.y) <= 74) {
        return {
          kind: 'robber_arrest',
          targetId: r.id,
          label: '🚔 抓捕條紋衣神秘人！',
          sublabel: '按空白鍵進行中文逮捕挑戰',
        };
      }
    }
  }

  // 0b. If riding as a passenger inside partner's car/boat
  if (player.passengerVehicleUid) {
    const veh = vehicles.find((v) => v.uid === player.passengerVehicleUid);
    const spec = veh ? getVehicleSpec(veh.typeId) : null;
    if (veh?.category === 'boat') {
      const pier = findNearestDockPier(veh.x, veh.y, 150);
      if (pier) {
        return {
          kind: 'exit_passenger',
          targetId: pier.id,
          label: `⚓ 在「${pier.name}」離開夥伴的船`,
          sublabel: '按空白鍵登上碼頭',
        };
      }
      return null;
    }
    return {
      kind: 'exit_passenger',
      targetId: player.passengerVehicleUid,
      label: `🚶 離開夥伴的「${spec?.name ?? '載具'}」`,
      sublabel: '按空白鍵隨時下車',
    };
  }

  // 1. If driving a boat or land vehicle
  if (player.drivingVehicleUid) {
    const veh = vehicles.find((v) => v.uid === player.drivingVehicleUid);
    if (veh?.category === 'boat') {
      const pier = findNearestDockPier(veh.x, veh.y, 145);
      if (pier) {
        return {
          kind: 'dock_boat',
          targetId: pier.id,
          label: `⚓ 靠岸下船（${pier.name}）`,
          sublabel: '按空白鍵登上碼頭步行',
        };
      }
      return null;
    }

    if (activeSideJob && activeSideJob.targetBuildingId) {
      const tb = CITY_BUILDINGS.find((b) => b.id === activeSideJob.targetBuildingId);
      if (tb && Math.hypot(player.x - tb.doorX, player.y - tb.doorY) <= 92) {
        return {
          kind: 'building',
          targetId: tb.id,
          label:
            activeSideJob.kind === 'fire'
              ? `🚒 在「${tb.shortSign}」噴水滅火！`
              : `🚑 送病患進入「${tb.shortSign}」！`,
          sublabel: '按空白鍵開始副業挑戰',
        };
      }
    }

    for (const b of CITY_BUILDINGS) {
      if (
        (b.kind === 'gas_station' || b.kind === 'auto_shop') &&
        Math.hypot(player.x - b.doorX, player.y - b.doorY) <= 88
      ) {
        return {
          kind: 'building',
          targetId: b.id,
          label:
            b.kind === 'gas_station'
              ? '⛽ 駛入「香港加油站」加滿油 (🪙15)'
              : '🔧 駛入「潮流修車噴漆廠」維修／換色消星',
          sublabel: '按空白鍵直接辦理',
        };
      }
    }

    if (lostItem.active && lostItem.pickedUp) {
      const rb = CITY_BUILDINGS.find((b) => b.id === lostItem.returnBuildingId);
      if (rb && Math.hypot(player.x - rb.doorX, player.y - rb.doorY) <= 85) {
        return {
          kind: 'building',
          targetId: rb.id,
          label: `🎒 歸還失物「${lostItem.itemName}」至「${rb.shortSign}」`,
          sublabel: '按空白鍵領取拾金不昧獎金',
        };
      }
    }

    if (mission) {
      for (const b of CITY_BUILDINGS) {
        if (Math.hypot(player.x - b.doorX, player.y - b.doorY) <= 84) {
          if (mission.type === 'delivery' && mission.targetBuildingId === b.id) {
            return { kind: 'building', targetId: b.id, label: `📦 送達「${b.shortSign}」`, sublabel: '按空白鍵交貨' };
          }
          if (mission.type === 'taxi_clue' && mission.targetBuildingId === b.id) {
            return { kind: 'building', targetId: b.id, label: `🚕 抵達「${b.shortSign}」`, sublabel: '按空白鍵讓乘客下車' };
          }
          if (
            mission.type === 'typo_patrol' &&
            mission.typoTargets?.some((t) => t.buildingId === b.id && !t.fixed)
          ) {
            return { kind: 'building', targetId: b.id, label: `🔍 修復「${b.shortSign}」招牌`, sublabel: '按空白鍵抓錯別字' };
          }
        }
      }
    }

    if (raceInvitePos && Math.hypot(player.x - raceInvitePos.x, player.y - raceInvitePos.y) <= 78) {
      return {
        kind: 'race_invite',
        targetId: 'street_race',
        label: '🏁 接受「街頭文字加速賽」挑戰！',
        sublabel: '按空白鍵開賽（撞正確詞語門加速！）',
      };
    }

    const spec = veh ? getVehicleSpec(veh.typeId) : null;
    if (veh && (veh.typeId === 'prop_plane' || veh.typeId === 'helicopter')) {
      const icon = veh.typeId === 'helicopter' ? '🚁' : '✈️';
      const labelName = veh.typeId === 'helicopter' ? '觀光直升機' : '螺旋槳飛機';
      return {
        kind: 'exit_car',
        targetId: player.drivingVehicleUid,
        label:
          veh.jumpZ > 12
            ? `${icon} 飛行中（高度 ${Math.round(veh.jumpZ)}m）· 飛回陸地空曠處按空白鍵降落`
            : `${icon} 降落並下機（${spec?.name ?? labelName}）`,
        sublabel:
          veh.typeId === 'helicopter'
            ? '方向鍵空中自由飛行與懸停，飛越建築、維港與澳門！'
            : veh.jumpZ > 12
              ? '方向鍵空中自由翱翔，飛越建築與大海！'
              : '按空白鍵下機步行',
      };
    }
    const parkingMatch = veh ? findOwnedHouseParkingAt(veh.x, veh.y, ownedHouses) : null;
    return {
      kind: 'exit_car',
      targetId: player.drivingVehicleUid,
      label: parkingMatch
        ? `🅿️ 停入「${parkingMatch.house.name}」私人車位並下車`
        : `停車下車（${spec?.name ?? '載具'}）`,
      sublabel: spec?.sideJobKind ? '按空白鍵下車 · 按 J 鍵開啟載具副業' : '按空白鍵下車步行',
    };
  }

  // 2. Scattered radical parts
  if (mission?.type === 'radical_hunt' && mission.scatteredParts) {
    for (const part of mission.scatteredParts) {
      if (!part.collected && Math.hypot(player.x - part.x, player.y - part.y) <= 48) {
        return { kind: 'part', targetId: part.id, label: `🧩 撿起部首「${part.char}」`, sublabel: '按空白鍵收集零件' };
      }
    }
  }

  if (
    lostItem.active &&
    !lostItem.pickedUp &&
    Math.hypot(player.x - lostItem.x, player.y - lostItem.y) <= 56
  ) {
    return {
      kind: 'lost_item',
      targetId: 'lost_item',
      label: `🎒 撿起路邊失物「${lostItem.itemName}」`,
      sublabel: '按空白鍵觸發限時護送獎勵挑戰',
    };
  }

  for (const g of FACTION_GRAFFITI) {
    if (cleanedGraffitiIds.includes(g.id)) continue;
    if (Math.hypot(player.x - g.x, player.y - g.y) <= 56) {
      return {
        kind: 'graffiti',
        targetId: g.id,
        label: `🎨 清理錯字塗鴉「${g.corruptedWord}」`,
        sublabel: '按空白鍵幫友善陣營淨化街區＋賺聲望',
      };
    }
  }

  if (ringingPhoneId) {
    const pb = PHONE_BOOTHS.find((p) => p.id === ringingPhoneId);
    if (pb && Math.hypot(player.x - pb.x, player.y - pb.y) <= 58) {
      return { kind: 'phone', targetId: pb.id, label: '☎️ 接聽紅色公共電話亭！', sublabel: '按空白鍵接取緊急任務' };
    }
  }

  for (const atm of CITY_ATMS) {
    if (Math.hypot(player.x - atm.x, player.y - atm.y) <= 54) {
      return { kind: 'atm', targetId: atm.id, label: `🏧 使用「${atm.name}」`, sublabel: '按空白鍵存款／提款／轉帳' };
    }
  }

  for (const npc of CITY_NPCS) {
    if (Math.hypot(player.x - npc.x, player.y - npc.y) <= 56) {
      return { kind: 'npc', targetId: npc.id, label: `與${npc.role}「${npc.name}」對話`, sublabel: '按空白鍵接取任務' };
    }
  }

  for (const b of CITY_BUILDINGS) {
    if (Math.hypot(player.x - b.doorX, player.y - b.doorY) <= 58) {
      let label = `進入「${b.name}」`;
      const shopState = ownedShops[b.id];
      const partnerOwnsHouse = Boolean(
        remotePlayer.connected && b.houseId && remotePlayer.ownedHouses.includes(b.houseId)
      );
      if (b.kind === 'house' && b.houseId) {
        if (ownedHouses.includes(b.houseId)) {
          label = `🏠 回到「${b.name}」（免費休息／車庫／黃金部首）`;
        } else if (partnerOwnsHouse) {
          label = `🤝 參觀夥伴的「${b.name}」（或自己買下）`;
        } else {
          label = `🏷️ 查看待售「${b.name}」`;
        }
      } else if (b.kind === 'bank') {
        label = `🏦 進入「${b.name}」（存提款／夥伴轉帳）`;
      } else if (b.kind === 'clothing') {
        label = `👔 進入「${b.name}」（多職業制服／造型）`;
      } else if (b.kind === 'stationery') {
        label = `✏️ 進入「${b.name}」（學習道具）`;
      } else if (b.kind === 'gas_station') {
        label = '⛽ 「香港加油站」（請開車進來加油）';
      } else if (b.kind === 'auto_shop') {
        label = '🔧 進入「潮流修車噴漆廠」（改裝／換色消星）';
      } else if (b.kind === 'airport') {
        label = `✈️ 進入「${b.name}」（搭飛機 🪙100）`;
      } else if (b.kind === 'civic_board') {
        label = `🏗️ 進入「${b.name}」（投資全城公共建設）`;
      } else if (b.kind === 'pet_shop') {
        label = `🐾 進入「${b.name}」（領養識字寵物）`;
      } else if (b.kind === 'school_donate') {
        label = `🏫 進入「${b.name}」（捐款永久擴建油蔴地天主教小學）`;
      } else if (b.kind === 'dogman_club') {
        label = `🐶 進入「${b.name}」（Dog Man 英文漫畫問答挑戰！）`;
      } else if (b.kind === 'canada_match') {
        label = `🍁 進入「${b.name}」（加拿大城市英文配對：猜省／區！）`;
      } else if (b.kind === 'venetian_prime') {
        label = `🏛️ 進入「${b.name}」（判斷 150 以內數字是否質數！）`;
      } else if (b.kind === 'helipad') {
        label = `🚁 使用「${b.name}」（起降觀光直升機飛越港澳）`;
      } else if (b.kind === 'ferry_booth') {
        label = `⛴️ 進入「${b.name}」（搭乘港澳高速客輪往返香港／澳門）`;
      } else if (b.kind === 'toll_gate') {
        label = `🛂 經過「${b.name}」（港珠澳大橋口岸 · 過橋費 🪙200）`;
      } else if (b.interiorType) {
        label = `${b.icon} 進入「${b.name}」（${b.interiorLabel ?? '室內空間'}）`;
      } else if (shopState && shopState.pendingRent > 0) {
        label = `💰 進入「${b.name}」（可消費／右上收租 +${shopState.pendingRent}）`;
      } else if (b.acquirablePrice) {
        label = shopState
          ? `🍽️ 進入「${b.name}」（右上管理店鋪 Lv.${shopState.level}）`
          : `🍽️ 進入「${b.name}」（消費購物／右上收購）`;
      }

      if (lostItem.active && lostItem.pickedUp && lostItem.returnBuildingId === b.id) {
        label = `🎒 歸還失物「${lostItem.itemName}」至「${b.shortSign}」`;
      } else if (mission?.type === 'delivery' && mission.targetBuildingId === b.id) {
        label = `📦 交貨給「${b.shortSign}」`;
      } else if (mission?.type === 'taxi_clue' && mission.targetBuildingId === b.id) {
        label = `🚕 帶乘客抵達「${b.shortSign}」`;
      } else if (
        mission?.type === 'radical_hunt' &&
        mission.readyToAssemble &&
        mission.radicalReturnBuildingId === b.id
      ) {
        label = `🧩 在「${b.shortSign}」拼裝漢字`;
      } else if (
        mission?.type === 'typo_patrol' &&
        mission.typoTargets?.some((t) => t.buildingId === b.id && !t.fixed)
      ) {
        label = `🔍 修復「${b.shortSign}」錯誤招牌`;
      }
      return { kind: 'building', targetId: b.id, label, sublabel: '按空白鍵互動' };
    }
  }

  for (const stop of TRANSIT_STOPS) {
    if (Math.hypot(player.x - stop.x, player.y - stop.y) <= 58) {
      return {
        kind: 'transit',
        targetId: stop.id,
        label: `${stop.mode === 'bus' ? '🚌 搭巴士' : '🚕 搭的士'}（${stop.name}）`,
        sublabel: '按空白鍵選擇繁體中文站名',
      };
    }
  }

  // 8. Boats & Vehicles (including Co-Riding Partner's Car or Boat!)
  let nearestVeh: WorldVehicle | null = null;
  let bestDist = 94;
  for (const v of vehicles) {
    const limit = v.category === 'boat' ? 102 : 70;
    const d = Math.hypot(player.x - v.x, player.y - v.y);
    if (d < limit && d < bestDist) {
      bestDist = d;
      nearestVeh = v;
    }
  }
  if (nearestVeh) {
    const spec = getVehicleSpec(nearestVeh.typeId);
    const drivenByPartner = Boolean(nearestVeh.driverId && nearestVeh.driverId !== localRole);
    if (drivenByPartner) {
      if (nearestVeh.typeId === 'bike' || nearestVeh.typeId === 'motorcycle') {
        return {
          kind: 'ride_passenger',
          targetId: nearestVeh.uid,
          label: `${spec.icon} 夥伴正在騎「${spec.name}」（單人座）`,
          sublabel: '單人座騎無法共乘',
        };
      }
      return {
        kind: 'ride_passenger',
        targetId: nearestVeh.uid,
        label:
          nearestVeh.category === 'boat'
            ? `🤝 登上夥伴的「${spec.name}」同船出海！`
            : `🤝 坐上夥伴的「${spec.name}」當乘客！`,
        sublabel: '按空白鍵一起同乘出發',
      };
    }

    if (nearestVeh.category === 'boat') {
      return { kind: 'boat', targetId: nearestVeh.uid, label: `🚤 登船駕駛「${spec.name}」`, sublabel: '按空白鍵出海航向青衣島／大澳／澳門' };
    }
    return {
      kind: 'vehicle',
      targetId: nearestVeh.uid,
      label: `🚗 上車駕駛「${spec.name}」`,
      sublabel: spec.sideJobKind ? '按空白鍵上車（上車按 J 接副業！）' : '按空白鍵上車',
    };
  }

  if (raceInvitePos && Math.hypot(player.x - raceInvitePos.x, player.y - raceInvitePos.y) <= 68) {
    return { kind: 'race_invite', targetId: 'street_race', label: '🏁 接受「街頭文字加速賽」邀請！', sublabel: '按空白鍵開始檢查點文字衝刺賽' };
  }

  for (const pb of PHONE_BOOTHS) {
    if (Math.hypot(player.x - pb.x, player.y - pb.y) <= 52) {
      return { kind: 'phone', targetId: pb.id, label: `☎️ 使用「${pb.label}」`, sublabel: '按空白鍵接聽電話任務' };
    }
  }

  return null;
}
