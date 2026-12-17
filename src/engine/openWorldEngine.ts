import {
  CITY_ATMS,
  CITY_BUILDINGS,
  CITY_HOUSES,
  CITY_NPCS,
  H_ROADS,
  MAIN_ROAD_W,
  OCEAN_ISLANDS,
  PARK_LAKE,
  PEDESTRIAN_BUBBLES,
  PHONE_BOOTHS,
  PRISON_CELL,
  ROUNDABOUT,
  SEA_START_X,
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
  PlayerState,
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

export function isOnAsphaltRoad(x: number, y: number): boolean {
  const distRound = Math.hypot(x - ROUNDABOUT.x, y - ROUNDABOUT.y);
  if (distRound >= ROUNDABOUT.innerR && distRound <= ROUNDABOUT.outerR) return true;

  for (const ry of H_ROADS) {
    if (x <= 2746 && Math.abs(y - ry) <= roadHalfWidth(ry, true)) return true;
  }
  for (const rx of V_ROADS) {
    if (Math.abs(x - rx) <= roadHalfWidth(rx, false)) return true;
  }
  return false;
}

export function isWalkableTerrain(x: number, y: number, allowPiers = true): boolean {
  if (x >= 46 && x <= SEA_START_X - 6 && y >= 46 && y <= WORLD_H - 46) return true;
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
    x < SEA_START_X + radius ||
    x > WORLD_W - 24 - radius ||
    y < 34 + radius ||
    y > WORLD_H - 34 - radius
  ) {
    return false;
  }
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
  isLandVehicle = false
): boolean {
  if (!isWalkableTerrain(x, y, !isLandVehicle)) return true;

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
  isLandVehicle = false
): { x: number; y: number; hitWall: boolean } {
  let nx = x;
  let ny = y;
  let hitWall = false;

  if (dx !== 0) {
    if (!collidesWithWorldObstacle(nx + dx, ny, radius, isLandVehicle)) {
      nx += dx;
    } else {
      hitWall = true;
    }
  }
  if (dy !== 0) {
    if (!collidesWithWorldObstacle(nx, ny + dy, radius, isLandVehicle)) {
      ny += dy;
    } else {
      hitWall = true;
    }
  }
  return { x: nx, y: ny, hitWall };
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
  return [
    { id: 't1', axis: 'h', laneCoord: 100 + 22, pos: 300, dir: 1, speed: 120, color: '#ef4444', kind: 'taxi' },
    { id: 't2', axis: 'h', laneCoord: 1000 - 22, pos: 2100, dir: -1, speed: 105, color: '#3b82f6', kind: 'sedan' },
    { id: 't3', axis: 'h', laneCoord: 1000 + 22, pos: 600, dir: 1, speed: 92, color: '#f59e0b', kind: 'bus' },
    { id: 't4', axis: 'h', laneCoord: 1900 - 22, pos: 1500, dir: -1, speed: 115, color: '#10b981', kind: 'sedan' },
    { id: 't5', axis: 'v', laneCoord: 1400 - 22, pos: 400, dir: 1, speed: 110, color: '#ef4444', kind: 'taxi' },
    { id: 't6', axis: 'v', laneCoord: 1400 + 22, pos: 1650, dir: -1, speed: 95, color: '#8b5cf6', kind: 'sedan' },
    { id: 't7', axis: 'v', laneCoord: 750 - 16, pos: 1200, dir: 1, speed: 100, color: '#ec4899', kind: 'sedan' },
    { id: 't8', axis: 'v', laneCoord: 2700 - 22, pos: 800, dir: 1, speed: 108, color: '#f59e0b', kind: 'bus' },
  ];
}

export function updateAmbientTraffic(cars: TrafficCarEntity[], dt: number): void {
  for (const c of cars) {
    c.pos += c.dir * c.speed * dt;
    const limit = c.axis === 'h' ? 2746 : WORLD_H;
    if (c.pos > limit + 40) c.pos = 40;
    if (c.pos < 40) c.pos = limit + 40;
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
    { district: 'ocean', color: '#0284c7', pts: [{ x: 2810, y: 540 }, { x: 2890, y: 540 }, { x: 2890, y: 1460 }, { x: 2810, y: 1460 }] },
    { district: 'ocean', color: '#14b8a6', pts: [{ x: 3320, y: 520 }, { x: 3560, y: 520 }, { x: 3560, y: 1380 }, { x: 3320, y: 1380 }] },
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
  activeVehicle: WorldVehicle | null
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
      p.x += (dx / dist) * step;
      p.y += (dy / dist) * step;
      p.walkPhase += dt * 7;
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

export function updateRobbers(
  robbers: RobberEntity[],
  dt: number,
  player: PlayerState,
  isPolice: boolean,
  onRobPlayer: (robber: RobberEntity) => void,
  onPoliceTouchRobber: (robber: RobberEntity) => void,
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

    const distToPlayer = Math.hypot(player.x - r.x, player.y - r.y);

    if (isPolice) {
      if (r.cooldown <= 0 && distToPlayer < 48) {
        r.cooldown = 3.5;
        onPoliceTouchRobber(r);
        continue;
      }
      if (distToPlayer < 210) {
        const away = Math.atan2(r.y - player.y, r.x - player.x);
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
    } else {
      if (
        !player.drivingVehicleUid &&
        r.cooldown <= 0 &&
        player.robberImmunitySec <= 0 &&
        distToPlayer < 175
      ) {
        const dx = player.x - r.x;
        const dy = player.y - r.y;
        const d = Math.max(1, distToPlayer);
        const moved = moveWithWallSlide(
          r.x,
          r.y,
          (dx / d) * r.speed * 1.2 * dt,
          (dy / d) * r.speed * 1.2 * dt,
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
        if (distToPlayer < 28) {
          r.cooldown = 10;
          r.taunt = '哈哈！記得存進香港銀行或 ATM！';
          r.tauntTimer = 3.2;
          r.patrolIdx = (r.patrolIdx + 2) % r.patrol.length;
          onRobPlayer(r);
        }
        continue;
      }

      if (player.drivingVehicleUid && distToPlayer < 120) {
        const away = Math.atan2(r.y - player.y, r.x - player.x);
        const moved = moveWithWallSlide(
          r.x,
          r.y,
          Math.cos(away) * 130 * dt,
          Math.sin(away) * 130 * dt,
          12,
          false
        );
        r.x = moved.x;
        r.y = moved.y;
        r.walkPhase += dt * 11;
        continue;
      }
    }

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

// ===== STAGE 2: POLITE INSPECTOR PURSUIT AI =====
export function createInspector(): InspectorEntity {
  return {
    active: false,
    x: 1400,
    y: 1000,
    angle: 0,
    speed: 165,
    evadeTimerSec: 0,
  };
}

export function updateInspector(
  inspector: InspectorEntity,
  dt: number,
  whistleStars: number,
  player: PlayerState,
  onCaught: () => void,
  onEvaded: () => void
): void {
  if (whistleStars <= 0) {
    inspector.active = false;
    inspector.evadeTimerSec = 0;
    return;
  }

  if (!inspector.active) {
    // Spawn on a clear mainland road at ~380px from player
    const spawnCandidates = [
      { x: 1400, y: 550 },
      { x: 1400, y: 1450 },
      { x: 750, y: 1000 },
      { x: 2050, y: 550 },
    ];
    spawnCandidates.sort(
      (a, b) =>
        Math.abs(Math.hypot(a.x - player.x, a.y - player.y) - 420) -
        Math.abs(Math.hypot(b.x - player.x, b.y - player.y) - 420)
    );
    inspector.x = spawnCandidates[0].x;
    inspector.y = spawnCandidates[0].y;
    inspector.active = true;
    inspector.evadeTimerSec = 0;
  }

  const dist = Math.hypot(player.x - inspector.x, player.y - inspector.y);
  const playerAtSea = player.x > SEA_START_X - 10;

  // Evade if player drives far away (>560px) or escapes by boat/airplane to Tsing Yi!
  if (dist > 560 || playerAtSea) {
    inspector.evadeTimerSec += dt;
    if (inspector.evadeTimerSec >= 12) {
      inspector.active = false;
      inspector.evadeTimerSec = 0;
      onEvaded();
      return;
    }
  } else {
    inspector.evadeTimerSec = Math.max(0, inspector.evadeTimerSec - dt * 1.5);
  }

  if (!playerAtSea) {
    const chaseSpd = 140 + whistleStars * 16;
    const ang = Math.atan2(player.y - inspector.y, player.x - inspector.x);
    inspector.angle = ang;
    const moved = moveWithWallSlide(
      inspector.x,
      inspector.y,
      Math.cos(ang) * chaseSpd * dt,
      Math.sin(ang) * chaseSpd * dt,
      14,
      true
    );
    inspector.x = moved.x;
    inspector.y = moved.y;

    if (Math.hypot(player.x - inspector.x, player.y - inspector.y) < 42) {
      onCaught();
    }
  }
}

// ===== STAGE 2: STUNT RAMP LAUNCH & MID-AIR SKY WORD SIGN CHECK =====
export function updateVehicleJumpAndRamps(
  veh: WorldVehicle,
  dt: number,
  rampCooldownMap: Record<string, number>,
  onLaunch: (rampName: string) => void,
  onHitWordSign: (rampName: string, isCorrect: boolean, word: string) => void
): void {
  // Decay cooldowns
  for (const k of Object.keys(rampCooldownMap)) {
    rampCooldownMap[k] = Math.max(0, rampCooldownMap[k] - dt);
  }

  // Launch off ramp if moving fast enough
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

  // Airborne arc physics
  if (veh.jumpZ > 0) {
    veh.jumpVelZ -= 520 * dt;
    veh.jumpZ += veh.jumpVelZ * dt;

    // Check mid-air floating word sign hit!
    for (const ramp of STUNT_RAMPS) {
      const signKey = `sign_${ramp.id}`;
      if ((rampCooldownMap[signKey] ?? 0) > 0) continue;
      const cx = ramp.x + ramp.w / 2 + ramp.signOffsetX;
      const cy = ramp.y + ramp.h / 2 + ramp.signOffsetY;
      // Correct sign is placed slightly offset to one side, wrong sign on the other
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

// ===== STAGE 2: STREET RACE DUAL-GATE CHECKPOINTS =====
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

// ===== STAGE 2: AIRPLANE FLIGHT ANIMATION =====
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

/**
 * Single contextual interaction detector for Spacebar / Action Button!
 */
export function detectNearbyPrompt(
  player: PlayerState,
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
  // 0. If Police and near a free robber, prioritize Arrest!
  if (isPolice) {
    for (const r of robbers) {
      if (r.jailedSec <= 0 && Math.hypot(player.x - r.x, player.y - r.y) <= 72) {
        return {
          kind: 'robber_arrest',
          targetId: r.id,
          label: '🚔 抓捕條紋衣神秘人！',
          sublabel: '按空白鍵進行中文逮捕挑戰',
        };
      }
    }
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

    // Drive-through Active Side-Job building triggers (Fire Truck / Ambulance!)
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

    // Drive-through Gas Station & Auto Paint Shop!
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

    // Drive-through Lost Item return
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

    // Land vehicle near mission building -> drive-through delivery/drop-off
    if (mission) {
      for (const b of CITY_BUILDINGS) {
        if (Math.hypot(player.x - b.doorX, player.y - b.doorY) <= 84) {
          if (mission.type === 'delivery' && mission.targetBuildingId === b.id) {
            return {
              kind: 'building',
              targetId: b.id,
              label: `📦 送達「${b.shortSign}」`,
              sublabel: '按空白鍵交貨',
            };
          }
          if (mission.type === 'taxi_clue' && mission.targetBuildingId === b.id) {
            return {
              kind: 'building',
              targetId: b.id,
              label: `🚕 抵達「${b.shortSign}」`,
              sublabel: '按空白鍵讓乘客下車',
            };
          }
          if (
            mission.type === 'typo_patrol' &&
            mission.typoTargets?.some((t) => t.buildingId === b.id && !t.fixed)
          ) {
            return {
              kind: 'building',
              targetId: b.id,
              label: `🔍 修復「${b.shortSign}」招牌`,
              sublabel: '按空白鍵抓錯別字',
            };
          }
        }
      }
    }

    // Drive-through Street Race Invite
    if (raceInvitePos && Math.hypot(player.x - raceInvitePos.x, player.y - raceInvitePos.y) <= 78) {
      return {
        kind: 'race_invite',
        targetId: 'street_race',
        label: '🏁 接受「街頭文字加速賽」挑戰！',
        sublabel: '按空白鍵開賽（撞正確詞語門加速！）',
      };
    }

    const spec = veh ? getVehicleSpec(veh.typeId) : null;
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
        return {
          kind: 'part',
          targetId: part.id,
          label: `🧩 撿起部首「${part.char}」`,
          sublabel: '按空白鍵收集零件',
        };
      }
    }
  }

  // 2b. Lost Item street encounter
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

  // 2c. Faction Typo Graffiti cleanup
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

  // 3. Ringing Red Phone Booth
  if (ringingPhoneId) {
    const pb = PHONE_BOOTHS.find((p) => p.id === ringingPhoneId);
    if (pb && Math.hypot(player.x - pb.x, player.y - pb.y) <= 58) {
      return {
        kind: 'phone',
        targetId: pb.id,
        label: '☎️ 接聽紅色公共電話亭！',
        sublabel: '按空白鍵接取緊急任務',
      };
    }
  }

  // 4. Street-Corner ATM Kiosks
  for (const atm of CITY_ATMS) {
    if (Math.hypot(player.x - atm.x, player.y - atm.y) <= 54) {
      return {
        kind: 'atm',
        targetId: atm.id,
        label: `🏧 使用「${atm.name}」`,
        sublabel: '按空白鍵辦理存款／提款',
      };
    }
  }

  // 5. Mission NPCs
  for (const npc of CITY_NPCS) {
    if (Math.hypot(player.x - npc.x, player.y - npc.y) <= 56) {
      return {
        kind: 'npc',
        targetId: npc.id,
        label: `與${npc.role}「${npc.name}」對話`,
        sublabel: '按空白鍵接取任務',
      };
    }
  }

  // 6. Buildings
  for (const b of CITY_BUILDINGS) {
    if (Math.hypot(player.x - b.doorX, player.y - b.doorY) <= 58) {
      let label = `進入「${b.name}」`;
      const shopState = ownedShops[b.id];
      if (b.kind === 'house' && b.houseId) {
        label = ownedHouses.includes(b.houseId)
          ? `🏠 回到「${b.name}」（免費休息／車庫／黃金部首）`
          : `🏷️ 查看待售「${b.name}」`;
      } else if (b.kind === 'bank') {
        label = `🏦 進入「${b.name}」（存款／提款）`;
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
      } else if (shopState && shopState.pendingRent > 0) {
        label = `💰 「${b.name}」收租領取 +${shopState.pendingRent} 金幣！`;
      } else if (b.acquirablePrice) {
        label = shopState
          ? `🏪 管理我的「${b.name}」（Lv.${shopState.level}）`
          : `🏪 進入「${b.name}」（可消費或收購分紅）`;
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

  // 7. Public Bus / Taxi Stops
  for (const stop of TRANSIT_STOPS) {
    if (Math.hypot(player.x - stop.x, player.y - stop.y) <= 58) {
      return {
        kind: 'transit',
        targetId: stop.id,
        label: `${stop.mode === 'bus' ? '🚌 搭公車' : '🚕 搭計程車'}（${stop.name}）`,
        sublabel: '按空白鍵選擇繁體中文站名',
      };
    }
  }

  // 8. Moored Boats near Wooden Piers OR Parked Land Vehicles
  let nearestVeh: WorldVehicle | null = null;
  let bestDist = 88;
  for (const v of vehicles) {
    const limit = v.category === 'boat' ? 98 : 66;
    const d = Math.hypot(player.x - v.x, player.y - v.y);
    if (d < limit && d < bestDist) {
      bestDist = d;
      nearestVeh = v;
    }
  }
  if (nearestVeh) {
    const spec = getVehicleSpec(nearestVeh.typeId);
    if (nearestVeh.category === 'boat') {
      return {
        kind: 'boat',
        targetId: nearestVeh.uid,
        label: `🚤 登船駕駛「${spec.name}」`,
        sublabel: '按空白鍵出海航向青衣島',
      };
    }
    return {
      kind: 'vehicle',
      targetId: nearestVeh.uid,
      label: `🚗 上車駕駛「${spec.name}」`,
      sublabel: spec.sideJobKind ? '按空白鍵上車（上車按 J 接副業！）' : '按空白鍵上車',
    };
  }

  // 9. Street Race Invite on foot
  if (raceInvitePos && Math.hypot(player.x - raceInvitePos.x, player.y - raceInvitePos.y) <= 68) {
    return {
      kind: 'race_invite',
      targetId: 'street_race',
      label: '🏁 接受「街頭文字加速賽」邀請！',
      sublabel: '按空白鍵開始檢查點文字衝刺賽',
    };
  }

  // 10. Quiet Phone Booth
  for (const pb of PHONE_BOOTHS) {
    if (Math.hypot(player.x - pb.x, player.y - pb.y) <= 52) {
      return {
        kind: 'phone',
        targetId: pb.id,
        label: `☎️ 使用「${pb.label}」`,
        sublabel: '按空白鍵接聽電話任務',
      };
    }
  }

  return null;
}
