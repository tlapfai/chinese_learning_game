import {
  CITY_BUILDINGS,
  CITY_NPCS,
  H_ROADS,
  MAIN_ROAD_W,
  PARK_LAKE,
  PEDESTRIAN_BUBBLES,
  PHONE_BOOTHS,
  ROUNDABOUT,
  SUB_ROAD_W,
  TRANSIT_STOPS,
  V_ROADS,
  WORLD_H,
  WORLD_W,
} from '../data/cityMap';
import { getVehicleSpec } from '../data/vehicles';
import type {
  ActiveMission,
  AutoRideState,
  DistrictId,
  NearbyPrompt,
  PedestrianEntity,
  PlayerState,
  RobberEntity,
  TrafficCarEntity,
  TransitStopDef,
  WorldVehicle,
} from '../types/game';

export function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function roadHalfWidth(coord: number, isHorizontal: boolean): number {
  if (isHorizontal) {
    return coord === 100 || coord === 1000 || coord === 1900 ? MAIN_ROAD_W / 2 : SUB_ROAD_W / 2;
  }
  return coord === 100 || coord === 1400 || coord === 2700 ? MAIN_ROAD_W / 2 : SUB_ROAD_W / 2;
}

/**
 * Checks whether a point sits on drivable asphalt road or roundabout lanes.
 */
export function isOnAsphaltRoad(x: number, y: number): boolean {
  const distRound = Math.hypot(x - ROUNDABOUT.x, y - ROUNDABOUT.y);
  if (distRound >= ROUNDABOUT.innerR && distRound <= ROUNDABOUT.outerR) return true;

  for (const ry of H_ROADS) {
    if (Math.abs(y - ry) <= roadHalfWidth(ry, true)) return true;
  }
  for (const rx of V_ROADS) {
    if (Math.abs(x - rx) <= roadHalfWidth(rx, false)) return true;
  }
  return false;
}

/**
 * Checks strict circle-vs-AABB/circle collision against all buildings, lake, and roundabout island.
 */
export function collidesWithWorldObstacle(x: number, y: number, radius = 14): boolean {
  if (x < 46 + radius || x > WORLD_W - 46 - radius || y < 46 + radius || y > WORLD_H - 46 - radius) {
    return true;
  }

  // Roundabout central fountain monument
  if (Math.hypot(x - ROUNDABOUT.x, y - ROUNDABOUT.y) < ROUNDABOUT.innerR + radius - 2) {
    return true;
  }

  // Scenic Lake in Nature Park (leave a small central footbridge walkable at y: 1210..1246)
  const onBridge = y >= 1205 && y <= 1250 && x >= PARK_LAKE.x - 10 && x <= PARK_LAKE.x + PARK_LAKE.w + 10;
  if (!onBridge) {
    const lcx = clamp(x, PARK_LAKE.x, PARK_LAKE.x + PARK_LAKE.w);
    const lcy = clamp(y, PARK_LAKE.y, PARK_LAKE.y + PARK_LAKE.h);
    if (Math.hypot(x - lcx, y - lcy) < radius) return true;
  }

  // Solid 21 landmark buildings
  for (const b of CITY_BUILDINGS) {
    const cx = clamp(x, b.x, b.x + b.w);
    const cy = clamp(y, b.y, b.y + b.h);
    if (Math.hypot(x - cx, y - cy) < radius) return true;
  }

  return false;
}

/**
 * Smooth axis-separated wall-sliding movement for both walking and driving.
 */
export function moveWithWallSlide(
  x: number,
  y: number,
  dx: number,
  dy: number,
  radius: number
): { x: number; y: number; hitWall: boolean } {
  let nx = x;
  let ny = y;
  let hitWall = false;

  if (dx !== 0) {
    if (!collidesWithWorldObstacle(nx + dx, ny, radius)) {
      nx += dx;
    } else {
      hitWall = true;
    }
  }
  if (dy !== 0) {
    if (!collidesWithWorldObstacle(nx, ny + dy, radius)) {
      ny += dy;
    } else {
      hitWall = true;
    }
  }
  return { x: nx, y: ny, hitWall };
}

/**
 * Shortest-path BFS on the 5x5 road intersection grid for Bus / Taxi auto-ride animation!
 */
export function buildRoadRoute(fromStop: TransitStopDef, toStop: TransitStopDef): { x: number; y: number }[] {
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

  // Expand roundabout node (2050, 1450) smoothly so transit vehicles skirt around the monument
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
    const limit = c.axis === 'h' ? WORLD_W : WORLD_H;
    if (c.pos > limit + 60) c.pos = -60;
    if (c.pos < -60) c.pos = limit + 60;
  }
}

export function createPedestrians(): PedestrianEntity[] {
  const routes: { district: DistrictId; pts: { x: number; y: number }[]; color: string }[] = [
    { district: 'campus', color: '#3b82f6', pts: [{ x: 165, y: 485 }, { x: 685, y: 485 }, { x: 685, y: 375 }, { x: 165, y: 375 }] },
    { district: 'campus', color: '#10b981', pts: [{ x: 815, y: 485 }, { x: 1320, y: 485 }, { x: 1320, y: 375 }, { x: 815, y: 375 }] },
    { district: 'campus', color: '#f59e0b', pts: [{ x: 165, y: 815 }, { x: 690, y: 815 }, { x: 690, y: 925 }, { x: 165, y: 925 }] },
    { district: 'market', color: '#ec4899', pts: [{ x: 1470, y: 485 }, { x: 1985, y: 485 }, { x: 1985, y: 365 }, { x: 1470, y: 365 }] },
    { district: 'market', color: '#8b5cf6', pts: [{ x: 2115, y: 485 }, { x: 2625, y: 485 }, { x: 2625, y: 365 }, { x: 2115, y: 365 }] },
    { district: 'market', color: '#ef4444', pts: [{ x: 1475, y: 810 }, { x: 1985, y: 810 }, { x: 1985, y: 920 }, { x: 1475, y: 920 }] },
    { district: 'market', color: '#14b8a6', pts: [{ x: 2115, y: 615 }, { x: 2620, y: 615 }, { x: 2620, y: 825 }, { x: 2115, y: 825 }] },
    { district: 'park', color: '#22c55e', pts: [{ x: 170, y: 1290 }, { x: 680, y: 1290 }, { x: 680, y: 1385 }, { x: 170, y: 1385 }] },
    { district: 'park', color: '#0ea5e9', pts: [{ x: 170, y: 1715 }, { x: 680, y: 1715 }, { x: 680, y: 1825 }, { x: 170, y: 1825 }] },
    { district: 'park', color: '#eab308', pts: [{ x: 815, y: 1715 }, { x: 1320, y: 1715 }, { x: 1320, y: 1825 }, { x: 815, y: 1825 }] },
    { district: 'civic', color: '#6366f1', pts: [{ x: 1475, y: 1270 }, { x: 1965, y: 1270 }, { x: 1965, y: 1365 }, { x: 1475, y: 1365 }] },
    { district: 'civic', color: '#f97316', pts: [{ x: 2125, y: 1270 }, { x: 2625, y: 1270 }, { x: 2625, y: 1365 }, { x: 2125, y: 1365 }] },
    { district: 'civic', color: '#06b6d4', pts: [{ x: 1500, y: 1740 }, { x: 1940, y: 1740 }, { x: 1940, y: 1825 }, { x: 1500, y: 1825 }] },
    { district: 'civic', color: '#84cc16', pts: [{ x: 2190, y: 1740 }, { x: 2625, y: 1740 }, { x: 2625, y: 1825 }, { x: 2190, y: 1825 }] },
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

    // Friendly pedestrian dodge when a driven car gets close (never any injury!)
    if (activeVehicle && Math.hypot(p.x - activeVehicle.x, p.y - activeVehicle.y) < 72) {
      const ang = Math.atan2(p.y - activeVehicle.y, p.x - activeVehicle.x);
      const moved = moveWithWallSlide(p.x, p.y, Math.cos(ang) * 145 * dt, Math.sin(ang) * 145 * dt, 10);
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

    // Periodic Traditional Chinese environmental speech bubbles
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
 * 3 Cartoon Roaming Robbers patrolling across the open world (non-violent coin snatchers!)
 */
export function createRobbers(): RobberEntity[] {
  return [
    {
      id: 'robber_1',
      name: '調皮劫匪・阿賊',
      x: 685,
      y: 860,
      vx: 0,
      vy: 0,
      speed: 78,
      walkPhase: 0,
      cooldown: 0,
      patrolIdx: 1,
      patrol: [
        { x: 685, y: 860 },
        { x: 1330, y: 860 },
        { x: 1330, y: 430 },
        { x: 790, y: 430 },
      ],
      taunt: null,
      tauntTimer: 0,
    },
    {
      id: 'robber_2',
      name: '調皮劫匪・快手仔',
      x: 2010,
      y: 440,
      vx: 0,
      vy: 0,
      speed: 84,
      walkPhase: 1.5,
      cooldown: 0,
      patrolIdx: 1,
      patrol: [
        { x: 2010, y: 440 },
        { x: 2635, y: 440 },
        { x: 2635, y: 920 },
        { x: 1475, y: 920 },
      ],
      taunt: null,
      tauntTimer: 0,
    },
    {
      id: 'robber_3',
      name: '調皮劫匪・閃電賊',
      x: 685,
      y: 1750,
      vx: 0,
      vy: 0,
      speed: 80,
      walkPhase: 3,
      cooldown: 0,
      patrolIdx: 1,
      patrol: [
        { x: 685, y: 1750 },
        { x: 1340, y: 1750 },
        { x: 1960, y: 1750 },
        { x: 1960, y: 1300 },
        { x: 1340, y: 1300 },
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
  onRobPlayer: (robber: RobberEntity) => void
): void {
  for (const r of robbers) {
    r.cooldown = Math.max(0, r.cooldown - dt);
    r.tauntTimer = Math.max(0, r.tauntTimer - dt);
    if (r.tauntTimer <= 0) r.taunt = null;

    const distToPlayer = Math.hypot(player.x - r.x, player.y - r.y);

    // If player is on foot nearby and robber is not on cooldown, playfully chase slightly
    let targetX = r.patrol[r.patrolIdx].x;
    let targetY = r.patrol[r.patrolIdx].y;
    let spd = r.speed;

    if (!player.drivingVehicleUid && r.cooldown <= 0 && player.robberImmunitySec <= 0 && distToPlayer < 175) {
      targetX = player.x;
      targetY = player.y;
      spd = r.speed * 1.25;
      if (!r.taunt) {
        r.taunt = '嘿嘿！借我一點金幣！';
        r.tauntTimer = 2.2;
      }
    } else if (player.drivingVehicleUid && distToPlayer < 120) {
      // Robbers run away from cars!
      const away = Math.atan2(r.y - player.y, r.x - player.x);
      const moved = moveWithWallSlide(r.x, r.y, Math.cos(away) * 130 * dt, Math.sin(away) * 130 * dt, 12);
      r.x = moved.x;
      r.y = moved.y;
      r.walkPhase += dt * 11;
      continue;
    }

    const dx = targetX - r.x;
    const dy = targetY - r.y;
    const d = Math.hypot(dx, dy);
    if (d < 14) {
      r.patrolIdx = (r.patrolIdx + 1) % r.patrol.length;
    } else {
      const moved = moveWithWallSlide(r.x, r.y, (dx / d) * spd * dt, (dy / d) * spd * dt, 12);
      r.x = moved.x;
      r.y = moved.y;
      if (moved.hitWall) {
        r.patrolIdx = (r.patrolIdx + 1) % r.patrol.length;
      }
      r.walkPhase += dt * 9;
    }

    // Contact check (only when walking on foot!)
    if (!player.drivingVehicleUid && r.cooldown <= 0 && player.robberImmunitySec <= 0 && distToPlayer < 28) {
      r.cooldown = 10;
      r.taunt = '哈哈！記得把錢存進銀行喔！';
      r.tauntTimer = 3.2;
      r.patrolIdx = (r.patrolIdx + 2) % r.patrol.length;
      onRobPlayer(r);
    }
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
 * Single contextual action detector for Space / Action button!
 */
export function detectNearbyPrompt(
  player: PlayerState,
  vehicles: WorldVehicle[],
  mission: ActiveMission | null,
  ringingPhoneId: string | null
): NearbyPrompt | null {
  // 1. If currently driving, check if stopped near a mission building first (allow drive-through delivery/drop-off!)
  if (player.drivingVehicleUid) {
    if (mission) {
      for (const b of CITY_BUILDINGS) {
        if (Math.hypot(player.x - b.doorX, player.y - b.doorY) <= 78) {
          if (mission.type === 'delivery' && mission.targetBuildingId === b.id) {
            return { kind: 'building', targetId: b.id, label: `送達「${b.shortSign}」`, sublabel: '按空白鍵交貨' };
          }
          if (mission.type === 'taxi_clue' && mission.targetBuildingId === b.id) {
            return { kind: 'building', targetId: b.id, label: `抵達「${b.shortSign}」`, sublabel: '按空白鍵讓乘客下車' };
          }
          if (
            mission.type === 'typo_patrol' &&
            mission.typoTargets?.some((t) => t.buildingId === b.id && !t.fixed)
          ) {
            return { kind: 'building', targetId: b.id, label: `修復「${b.shortSign}」招牌`, sublabel: '按空白鍵抓錯別字' };
          }
        }
      }
    }
    const veh = vehicles.find((v) => v.uid === player.drivingVehicleUid);
    const spec = veh ? getVehicleSpec(veh.typeId) : null;
    return {
      kind: 'exit_car',
      targetId: player.drivingVehicleUid,
      label: `停車下車（${spec?.name ?? '載具'}）`,
      sublabel: '按空白鍵下車步行',
    };
  }

  // 2. Walking near a scattered radical part
  if (mission?.type === 'radical_hunt' && mission.scatteredParts) {
    for (const part of mission.scatteredParts) {
      if (!part.collected && Math.hypot(player.x - part.x, player.y - part.y) <= 48) {
        return {
          kind: 'part',
          targetId: part.id,
          label: `撿起部首「${part.char}」`,
          sublabel: '按空白鍵收集零件',
        };
      }
    }
  }

  // 3. Walking near a ringing Red Phone Booth
  if (ringingPhoneId) {
    const pb = PHONE_BOOTHS.find((p) => p.id === ringingPhoneId);
    if (pb && Math.hypot(player.x - pb.x, player.y - pb.y) <= 58) {
      return {
        kind: 'phone',
        targetId: pb.id,
        label: '接聽紅色公共電話亭！',
        sublabel: '按空白鍵接取緊急任務',
      };
    }
  }

  // 4. Walking near any Mission NPC
  for (const npc of CITY_NPCS) {
    if (Math.hypot(player.x - npc.x, player.y - npc.y) <= 56) {
      return {
        kind: 'npc',
        targetId: npc.id,
        label: `與${npc.role}「${npc.name}」對話`,
        sublabel: '按空白鍵接任務',
      };
    }
  }

  // 5. Walking near a Building Entrance
  for (const b of CITY_BUILDINGS) {
    if (Math.hypot(player.x - b.doorX, player.y - b.doorY) <= 58) {
      let label = `進入「${b.name}」`;
      if (mission?.type === 'delivery' && mission.targetBuildingId === b.id) {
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

  // 6. Walking near a Public Bus Stop or Taxi Stand
  for (const stop of TRANSIT_STOPS) {
    if (Math.hypot(player.x - stop.x, player.y - stop.y) <= 58) {
      return {
        kind: 'transit',
        targetId: stop.id,
        label: `${stop.mode === 'bus' ? '🚌 搭公車' : '🚕 搭計程車'}（${stop.name}）`,
        sublabel: '按空白鍵選擇目的地',
      };
    }
  }

  // 7. Walking near any Parked Drivable Vehicle
  let nearestVeh: WorldVehicle | null = null;
  let bestDist = 62;
  for (const v of vehicles) {
    const d = Math.hypot(player.x - v.x, player.y - v.y);
    if (d < bestDist) {
      bestDist = d;
      nearestVeh = v;
    }
  }
  if (nearestVeh) {
    const spec = getVehicleSpec(nearestVeh.typeId);
    return {
      kind: 'vehicle',
      targetId: nearestVeh.uid,
      label: `上車駕駛「${spec.name}」`,
      sublabel: '按空白鍵上車',
    };
  }

  // 8. Walking near a quiet Phone Booth (can still pick up a surprise call!)
  for (const pb of PHONE_BOOTHS) {
    if (Math.hypot(player.x - pb.x, player.y - pb.y) <= 52) {
      return {
        kind: 'phone',
        targetId: pb.id,
        label: `使用「${pb.label}」`,
        sublabel: '按空白鍵接聽電話任務',
      };
    }
  }

  return null;
}
