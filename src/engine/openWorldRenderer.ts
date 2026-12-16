import {
  CITY_ATMS,
  CITY_BUILDINGS,
  CITY_HOUSES,
  CITY_NPCS,
  COASTLINE_X,
  DISTRICT_LIST,
  H_ROADS,
  MAIN_ROAD_W,
  OCEAN_ISLANDS,
  PARK_LAKE,
  PARKING_LOTS,
  PHONE_BOOTHS,
  PRISON_CELL,
  ROAD_LABELS,
  ROUNDABOUT,
  SEA_START_X,
  SUB_ROAD_W,
  TRANSIT_STOPS,
  V_ROADS,
  WOODEN_PIERS,
  WORLD_H,
  WORLD_W,
} from '../data/cityMap';
import { getVehicleSpec } from '../data/vehicles';
import type {
  ActiveMission,
  AutoRideState,
  GameState,
  PedestrianEntity,
  PlayerState,
  RobberEntity,
  TrafficCarEntity,
  WorldVehicle,
} from '../types/game';
import { CanvasKit, drawDetective } from './avatarRenderer';
import { getMissionGuideTarget } from './missionEngine';

export function formatCountdown(sec: number): string {
  const s = Math.max(0, Math.ceil(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export function drawTopDownVehicle(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number,
  w: number,
  h: number,
  bodyColor: string,
  roofColor: string,
  accentColor: string,
  kind: string,
  nowMs: number,
  movingSpeed = 0
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);

  // ================= BOATS (Speedboat / Fishing Boat / Tour Boat) =================
  if (kind === 'speedboat' || kind === 'fishing_boat' || kind === 'tour_boat') {
    // Animated white water wake behind boat
    if (movingSpeed > 15) {
      const wave = Math.sin(nowMs / 100) * 3;
      ctx.strokeStyle = 'rgba(255,255,255,0.72)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-w / 2 - 4, -6);
      ctx.lineTo(-w / 2 - 22, -13 + wave);
      ctx.moveTo(-w / 2 - 4, 6);
      ctx.lineTo(-w / 2 - 22, 13 - wave);
      ctx.stroke();
    }

    // Shadow in water
    ctx.fillStyle = 'rgba(12, 74, 110, 0.35)';
    ctx.beginPath();
    ctx.moveTo(w / 2 + 6, 3);
    ctx.quadraticCurveTo(w * 0.2, -h / 2 + 2, -w / 2 + 2, -h / 2 + 5);
    ctx.lineTo(-w / 2 + 2, h / 2 + 5);
    ctx.quadraticCurveTo(w * 0.2, h / 2 + 6, w / 2 + 6, 3);
    ctx.closePath();
    ctx.fill();

    // Pointed Boat Hull
    ctx.fillStyle = bodyColor;
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(w / 2 + 4, 0);
    ctx.quadraticCurveTo(w * 0.2, -h / 2 - 1, -w / 2, -h / 2 + 3);
    ctx.lineTo(-w / 2, h / 2 - 3);
    ctx.quadraticCurveTo(w * 0.2, h / 2 + 1, w / 2 + 4, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Inner deck / cabin
    CanvasKit.solidBox(ctx, -w * 0.34, -h * 0.34, w * 0.52, h * 0.68, 5, roofColor, '#0f172a', 1.6);
    CanvasKit.solidBox(ctx, w * 0.14, -h * 0.26, w * 0.14, h * 0.52, 3, '#38bdf8', '#0f172a', 1.2);

    // Accent racing stripe or canopy stripe
    ctx.fillStyle = accentColor;
    ctx.fillRect(-w * 0.24, -3, w * 0.34, 6);

    ctx.restore();
    return;
  }

  // Drop shadow
  CanvasKit.solidBox(ctx, -w / 2 + 3, -h / 2 + 4, w, h, 6, 'rgba(15,23,42,0.28)', null);

  // ================= ENLARGED CAR-SIZED BICYCLE (44x24 — Same footprint as Sedan!) =================
  if (kind === 'bike') {
    // High-visibility oval base aura so kids spot the bike immediately
    CanvasKit.solidBox(ctx, -w / 2, -h / 2, w, h, 10, 'rgba(16,185,129,0.22)', '#065f46', 1.8);

    // Oversized sturdy front & rear tires (prominent car-scale proportions!)
    CanvasKit.solidBox(ctx, -w / 2 + 2, -5.5, 16, 11, 4, '#1e293b', '#0f172a', 2);
    CanvasKit.solidBox(ctx, w / 2 - 18, -5.5, 16, 11, 4, '#1e293b', '#0f172a', 2);

    // Thick bright emerald bicycle frame tube
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-w / 2 + 11, 0);
    ctx.lineTo(w / 2 - 11, 0);
    ctx.stroke();
    ctx.strokeStyle = bodyColor;
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(-w / 2 + 11, 0);
    ctx.lineTo(w / 2 - 11, 0);
    ctx.stroke();

    // Wide chunky handlebars with grips
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(w / 2 - 14, -h / 2 + 2);
    ctx.lineTo(w / 2 - 14, h / 2 - 2);
    ctx.stroke();
    ctx.fillStyle = '#facc15';
    ctx.fillRect(w / 2 - 16, -h / 2 + 1, 4, 5);
    ctx.fillRect(w / 2 - 16, h / 2 - 6, 4, 5);

    // Big cheerful front woven basket
    CanvasKit.solidBox(ctx, w / 2 - 10, -8, 10, 16, 3, '#fbbf24', '#78350f', 1.8);

    // Large cozy saddle seat
    CanvasKit.solidBox(ctx, -10, -6.5, 13, 13, 5, '#78350f', '#0f172a', 2);

    ctx.restore();
    return;
  }

  // ================= CARS / TRUCKS / BUSES =================
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(-w * 0.34, -h / 2 - 2, 10, 3);
  ctx.fillRect(w * 0.16, -h / 2 - 2, 10, 3);
  ctx.fillRect(-w * 0.34, h / 2 - 1, 10, 3);
  ctx.fillRect(w * 0.16, h / 2 - 1, 10, 3);

  CanvasKit.solidBox(ctx, -w / 2, -h / 2, w, h, 7, bodyColor, '#0f172a', 2.2);
  CanvasKit.solidBox(ctx, w * 0.12, -h * 0.38, w * 0.2, h * 0.76, 3, '#38bdf8', '#0f172a', 1.2);
  CanvasKit.solidBox(ctx, -w * 0.36, -h * 0.36, w * 0.14, h * 0.72, 2, '#7dd3fc', '#0f172a', 1);
  CanvasKit.solidBox(ctx, -w * 0.22, -h * 0.38, w * 0.36, h * 0.76, 4, roofColor, '#0f172a', 1.2);

  ctx.fillStyle = '#fef08a';
  ctx.fillRect(w / 2 - 3, -h * 0.36, 3, 4);
  ctx.fillRect(w / 2 - 3, h * 0.36 - 4, 3, 4);

  if (kind === 'patrol_car') {
    const flash = Math.floor(nowMs / 220) % 2 === 0;
    ctx.fillStyle = flash ? '#ef4444' : '#2563eb';
    ctx.fillRect(-2, -h * 0.3, 5, h * 0.28);
    ctx.fillStyle = flash ? '#2563eb' : '#ef4444';
    ctx.fillRect(-2, 1, 5, h * 0.28);
  } else if (kind === 'fire_truck') {
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(-w * 0.38, -4, w * 0.56, 8);
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1.5;
    for (let lx = -w * 0.34; lx < w * 0.16; lx += 6) {
      ctx.beginPath();
      ctx.moveTo(lx, -4);
      ctx.lineTo(lx, 4);
      ctx.stroke();
    }
  } else if (kind === 'taxi_cab' || kind === 'taxi') {
    CanvasKit.solidBox(ctx, -5, -4, 10, 8, 2, '#facc15', '#0f172a', 1.2);
  } else if (kind === 'ice_cream') {
    ctx.fillStyle = '#f43f5e';
    ctx.beginPath();
    ctx.arc(-2, 0, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(3, 0, 4, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = accentColor;
    ctx.fillRect(-w * 0.18, -2, w * 0.24, 4);
  }

  ctx.restore();
}

function drawCartoonRobber(ctx: CanvasRenderingContext2D, r: RobberEntity, isJailed: boolean): void {
  const bob = isJailed ? 0 : Math.abs(Math.sin(r.walkPhase)) * 2.6;
  ctx.fillStyle = 'rgba(15,23,42,0.28)';
  ctx.beginPath();
  ctx.ellipse(r.x, r.y + 14, 13, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  CanvasKit.solidBox(ctx, r.x - 11, r.y - 4 - bob, 22, 16, 6, '#ffffff', '#0f172a', 2.2);
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(r.x - 10, r.y - 1 - bob, 20, 3);
  ctx.fillRect(r.x - 10, r.y + 5 - bob, 20, 3);

  ctx.fillStyle = '#fde68a';
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(r.x, r.y - 13 - bob, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  CanvasKit.solidBox(ctx, r.x - 9, r.y - 16 - bob, 18, 5, 2, '#0f172a', null);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(r.x - 5, r.y - 14.5 - bob, 2.5, 2);
  ctx.fillRect(r.x + 2.5, r.y - 14.5 - bob, 2.5, 2);

  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.arc(r.x, r.y - 17 - bob, 9.5, Math.PI, 0);
  ctx.closePath();
  ctx.fill();

  if (isJailed) {
    CanvasKit.solidBox(ctx, r.x - 32, r.y + 15, 64, 17, 5, '#0f172a', '#facc15', 1.4);
    ctx.fillStyle = '#fde047';
    ctx.font = '900 10px "Noto Sans TC", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`🔒 ${formatCountdown(r.jailedSec)}`, r.x, r.y + 24);
  } else {
    CanvasKit.solidBox(ctx, r.x - 28, r.y + 16, 56, 15, 5, '#be123c', '#ffffff', 1.2);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 9.5px "Noto Sans TC", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('💰 劫匪', r.x, r.y + 24);

    if (r.taunt) {
      CanvasKit.solidBox(ctx, r.x - 70, r.y - 46 - bob, 140, 21, 7, '#fff1f2', '#e11d48', 1.8);
      ctx.fillStyle = '#9f1239';
      ctx.font = 'bold 10px "Noto Sans TC", sans-serif';
      ctx.fillText(r.taunt, r.x, r.y - 35 - bob);
    }
  }
}

export function drawOpenWorld(
  ctx: CanvasRenderingContext2D,
  vw: number,
  vh: number,
  camera: { x: number; y: number },
  state: GameState,
  player: PlayerState,
  vehicles: WorldVehicle[],
  traffic: TrafficCarEntity[],
  pedestrians: PedestrianEntity[],
  robbers: RobberEntity[],
  mission: ActiveMission | null,
  autoRide: AutoRideState,
  ringingPhoneId: string | null,
  nowMs: number
): void {
  const t = nowMs / 1000;

  ctx.fillStyle = '#0369a1';
  ctx.fillRect(0, 0, vw, vh);

  ctx.save();
  ctx.translate(-Math.round(camera.x), -Math.round(camera.y));

  // 1. Draw 4 Mainland Districts
  for (const d of DISTRICT_LIST) {
    if (d.id === 'ocean') continue;
    ctx.fillStyle = d.groundColor;
    ctx.fillRect(d.bounds.x, d.bounds.y, d.bounds.w, d.bounds.h);

    ctx.save();
    ctx.fillStyle = d.accentColor;
    ctx.globalAlpha = 0.1;
    ctx.font = '900 42px "Noto Sans TC", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(d.name, d.bounds.x + d.bounds.w / 2, d.bounds.y + d.bounds.h / 2);
    ctx.restore();
  }

  // 2. Seaside Beach Promenade & Vast Shimmering Azure Ocean!
  // Golden sand beach + seawall boardwalk (COASTLINE_X..SEA_START_X)
  ctx.fillStyle = '#fef3c7';
  ctx.fillRect(COASTLINE_X, 0, SEA_START_X - COASTLINE_X, WORLD_H);
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(COASTLINE_X, 0, 26, WORLD_H);
  ctx.fillStyle = '#fde68a';
  ctx.fillRect(SEA_START_X - 24, 0, 24, WORLD_H);

  // Open Azure Ocean (SEA_START_X..WORLD_W)
  const seaGrad = ctx.createLinearGradient(SEA_START_X, 0, WORLD_W, 0);
  seaGrad.addColorStop(0, '#38bdf8');
  seaGrad.addColorStop(0.25, '#0284c7');
  seaGrad.addColorStop(1, '#0369a1');
  ctx.fillStyle = seaGrad;
  ctx.fillRect(SEA_START_X, 0, WORLD_W - SEA_START_X, WORLD_H);

  // Animated shimmering ocean waves
  ctx.strokeStyle = 'rgba(224, 242, 254, 0.35)';
  ctx.lineWidth = 2.6;
  for (let wy = 50; wy < WORLD_H; wy += 80) {
    const drift = Math.sin(t * 1.8 + wy * 0.03) * 14;
    for (let wx = SEA_START_X + 36; wx < WORLD_W - 60; wx += 130) {
      ctx.beginPath();
      ctx.moveTo(wx + drift, wy);
      ctx.quadraticCurveTo(wx + 24 + drift, wy - 7, wx + 48 + drift, wy);
      ctx.stroke();
    }
  }
  ctx.save();
  ctx.fillStyle = 'rgba(255,255,255,0.24)';
  ctx.font = '900 32px "Noto Sans TC", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('海濱碼頭與大海區', 3230, 960);
  ctx.restore();

  // 3. Explorable Offshore Islands (燈塔小島 & 寶藏離島)
  for (const isl of OCEAN_ISLANDS) {
    // Shallow turquoise surf halo
    CanvasKit.solidBox(ctx, isl.x - 14, isl.y - 14, isl.w + 28, isl.h + 28, 46, 'rgba(125,211,252,0.45)', null);
    // Golden sandy beach
    CanvasKit.solidBox(ctx, isl.x, isl.y, isl.w, isl.h, 36, '#fde68a', '#d97706', 3);
    // Lush green inner turf
    CanvasKit.solidBox(ctx, isl.x + 18, isl.y + 18, isl.w - 36, isl.h - 36, 26, '#bbf7d0', null);

    ctx.fillStyle = '#065f46';
    ctx.font = '900 18px "Noto Sans TC", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`🏝️ ${isl.name}`, isl.x + isl.w / 2, isl.y + isl.h - 26);
  }

  // 4. 5 Wooden Piers (Mainland + Island Docks)
  for (const pier of WOODEN_PIERS) {
    CanvasKit.solidBox(ctx, pier.x + 3, pier.y + 5, pier.w, pier.h, 6, 'rgba(12,74,110,0.35)', null);
    CanvasKit.solidBox(ctx, pier.x, pier.y, pier.w, pier.h, 6, '#b45309', '#451a03', 2.4);
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 2;
    for (let px = pier.x + 14; px < pier.x + pier.w; px += 14) {
      ctx.beginPath();
      ctx.moveTo(px, pier.y + 2);
      ctx.lineTo(px, pier.y + pier.h - 2);
      ctx.stroke();
    }
    CanvasKit.solidBox(ctx, pier.x + pier.w / 2 - 42, pier.y - 18, 84, 18, 6, '#0f172a', '#fde047', 1.4);
    ctx.fillStyle = '#fde047';
    ctx.font = '900 10px "Noto Sans TC", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`⚓ ${pier.name}`, pier.x + pier.w / 2, pier.y - 9);
  }

  // 5. Mainland Sidewalks around City Blocks
  for (let c = 0; c < V_ROADS.length - 1; c++) {
    for (let r = 0; r < H_ROADS.length - 1; r++) {
      const x1 = V_ROADS[c] + (V_ROADS[c] === 100 || V_ROADS[c] === 1400 ? MAIN_ROAD_W / 2 : SUB_ROAD_W / 2);
      const x2 = V_ROADS[c + 1] - (V_ROADS[c + 1] === 1400 || V_ROADS[c + 1] === 2700 ? MAIN_ROAD_W / 2 : SUB_ROAD_W / 2);
      const y1 = H_ROADS[r] + (H_ROADS[r] === 100 || H_ROADS[r] === 1000 ? MAIN_ROAD_W / 2 : SUB_ROAD_W / 2);
      const y2 = H_ROADS[r + 1] - (H_ROADS[r + 1] === 1000 || H_ROADS[r + 1] === 1900 ? MAIN_ROAD_W / 2 : SUB_ROAD_W / 2);
      CanvasKit.solidBox(ctx, x1, y1, x2 - x1, y2 - y1, 14, '#cbd5e1', '#94a3b8', 2);

      const cx = (x1 + x2) / 2;
      const cy = (y1 + y2) / 2;
      const dist = DISTRICT_LIST.find(
        (dd) => cx >= dd.bounds.x && cx < dd.bounds.x + dd.bounds.w && cy >= dd.bounds.y && cy < dd.bounds.y + dd.bounds.h
      );
      CanvasKit.solidBox(ctx, x1 + 22, y1 + 22, x2 - x1 - 44, y2 - y1 - 44, 10, dist ? dist.plazaColor : '#f8fafc', null);
    }
  }

  // 6. Scenic Lake in Nature Park + Footbridge
  CanvasKit.solidBox(ctx, PARK_LAKE.x, PARK_LAKE.y, PARK_LAKE.w, PARK_LAKE.h, 36, '#38bdf8', '#0284c7', 4);
  CanvasKit.solidBox(ctx, PARK_LAKE.x - 6, 1208, PARK_LAKE.w + 12, 40, 6, '#d97706', '#78350f', 2.5);
  ctx.fillStyle = '#0c4a6e';
  ctx.font = '900 18px "Noto Sans TC", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('翠綠湖', PARK_LAKE.x + PARK_LAKE.w / 2, PARK_LAKE.y + 52);

  // Decorative Trees (including palm-like island trees!)
  const treeSpots = [
    [255, 845], [510, 1140], [635, 1190], [520, 1580], [625, 1650],
    [1220, 1560], [3225, 540], [3410, 540], [3225, 1630], [3410, 1630],
  ];
  for (const [tx, ty] of treeSpots) {
    ctx.fillStyle = 'rgba(15,23,42,0.18)';
    ctx.beginPath();
    ctx.ellipse(tx + 4, ty + 6, 19, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#16a34a';
    ctx.strokeStyle = '#14532d';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(tx, ty, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#4ade80';
    ctx.beginPath();
    ctx.arc(tx - 5, ty - 5, 6.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // 7. Public Parking Lots + Owned/Unowned Private House Parking Lots!
  for (const lot of PARKING_LOTS) {
    CanvasKit.solidBox(ctx, lot.x, lot.y, lot.w, lot.h, 8, '#475569', '#f8fafc', 2);
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 2;
    for (let px = lot.x + 56; px < lot.x + lot.w - 20; px += 56) {
      ctx.beginPath();
      ctx.moveTo(px, lot.y + 8);
      ctx.lineTo(px, lot.y + lot.h - 24);
      ctx.stroke();
    }
    ctx.fillStyle = '#fde047';
    ctx.font = '900 12px "Noto Sans TC", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`🅿️ ${lot.label}`, lot.x + lot.w / 2, lot.y + lot.h - 10);
  }

  for (const house of CITY_HOUSES) {
    if (!house.hasParking || !house.parkingZone) continue;
    const pz = house.parkingZone;
    const owned = state.ownedHouses.includes(house.id);
    CanvasKit.solidBox(
      ctx,
      pz.x,
      pz.y,
      pz.w,
      pz.h,
      9,
      owned ? '#0f766e' : '#64748b',
      owned ? '#fde047' : '#cbd5e1',
      2.5
    );
    ctx.strokeStyle = owned ? '#fde047' : '#e2e8f0';
    ctx.lineWidth = 1.8;
    ctx.setLineDash([6, 4]);
    pz.slots.forEach((s) => {
      ctx.strokeRect(s.x - 32, s.y - 22, 64, 44);
    });
    ctx.setLineDash([]);
    ctx.fillStyle = owned ? '#fef08a' : '#f1f5f9';
    ctx.font = '900 11px "Noto Sans TC", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(
      owned ? `🅿️ 私人車庫（停車可永久保存）` : `🔒 ${house.name}私人停車場`,
      pz.x + pz.w / 2,
      pz.y + pz.h - 8
    );
  }

  // 8. Two-Way Asphalt Road Network
  ctx.fillStyle = '#334155';
  for (const ry of H_ROADS) {
    const rw = ry === 100 || ry === 1000 || ry === 1900 ? MAIN_ROAD_W : SUB_ROAD_W;
    ctx.fillRect(54, ry - rw / 2, 2692, rw);
  }
  for (const rx of V_ROADS) {
    const rw = rx === 100 || rx === 1400 || rx === 2700 ? MAIN_ROAD_W : SUB_ROAD_W;
    ctx.fillRect(rx - rw / 2, 54, rw, WORLD_H - 108);
  }

  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 3;
  ctx.setLineDash([18, 14]);
  for (const ry of H_ROADS) {
    ctx.beginPath();
    ctx.moveTo(100, ry);
    ctx.lineTo(2700, ry);
    ctx.stroke();
  }
  for (const rx of V_ROADS) {
    ctx.beginPath();
    ctx.moveTo(rx, 100);
    ctx.lineTo(rx, WORLD_H - 100);
    ctx.stroke();
  }
  ctx.setLineDash([]);

  // Zebra Crossings & Traffic Lights
  const greenPhase = Math.floor(t / 4) % 2 === 0;
  for (const rx of V_ROADS) {
    for (const ry of H_ROADS) {
      if (rx === ROUNDABOUT.x && ry === ROUNDABOUT.y) continue;
      ctx.fillStyle = '#f8fafc';
      for (let s = -22; s <= 22; s += 11) {
        ctx.fillRect(rx - 52, ry + s - 2, 12, 4);
        ctx.fillRect(rx + 40, ry + s - 2, 12, 4);
        ctx.fillRect(rx + s - 2, ry - 52, 4, 12);
        ctx.fillRect(rx + s - 2, ry + 40, 4, 12);
      }
      if (rx > 100 && rx < 2700 && ry > 100 && ry < 1900) {
        const lx = rx - 46;
        const ly = ry - 46;
        CanvasKit.solidBox(ctx, lx - 5, ly - 12, 10, 20, 3, '#0f172a', '#64748b', 1.2);
        ctx.fillStyle = greenPhase ? '#450a0a' : '#ef4444';
        ctx.beginPath();
        ctx.arc(lx, ly - 6, 2.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = greenPhase ? '#22c55e' : '#052e16';
        ctx.beginPath();
        ctx.arc(lx, ly + 2, 2.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // 9. Civic Plaza Grand Roundabout
  ctx.fillStyle = '#334155';
  ctx.beginPath();
  ctx.arc(ROUNDABOUT.x, ROUNDABOUT.y, ROUNDABOUT.outerR, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 3;
  ctx.setLineDash([14, 12]);
  ctx.beginPath();
  ctx.arc(ROUNDABOUT.x, ROUNDABOUT.y, (ROUNDABOUT.outerR + ROUNDABOUT.innerR) / 2, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = '#22c55e';
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(ROUNDABOUT.x, ROUNDABOUT.y, ROUNDABOUT.innerR, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#38bdf8';
  ctx.beginPath();
  ctx.arc(ROUNDABOUT.x, ROUNDABOUT.y, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 12px "Noto Sans TC", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('市政圓環', ROUNDABOUT.x, ROUNDABOUT.y);

  // 10. Embedded Traditional Chinese Road Labels
  for (const rl of ROAD_LABELS) {
    ctx.save();
    ctx.translate(rl.x, rl.y);
    if (rl.orientation === 'v') ctx.rotate(-Math.PI / 2);
    CanvasKit.solidBox(ctx, -46, -13, 92, 26, 6, 'rgba(15,23,42,0.88)', '#f8fafc', 1.6);
    ctx.fillStyle = '#fef08a';
    ctx.font = '900 14px "Noto Sans TC", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(rl.name, 0, 1);
    ctx.restore();
  }

  // 11. Police Station Visible Prison Cell (附設監獄牢房!)
  CanvasKit.solidBox(ctx, PRISON_CELL.x + 5, PRISON_CELL.y + 6, PRISON_CELL.w, PRISON_CELL.h, 10, 'rgba(15,23,42,0.28)', null);
  CanvasKit.solidBox(ctx, PRISON_CELL.x, PRISON_CELL.y, PRISON_CELL.w, PRISON_CELL.h, 10, '#475569', '#0f172a', 3);
  CanvasKit.solidBox(ctx, PRISON_CELL.x + 10, PRISON_CELL.y + 28, PRISON_CELL.w - 20, PRISON_CELL.h - 38, 6, '#e2e8f0', '#334155', 2);

  // Draw any jailed robbers INSIDE the prison cell!
  const jailedRobbers = robbers.filter((r) => r.jailedSec > 0);
  for (const jr of jailedRobbers) {
    drawCartoonRobber(ctx, jr, true);
  }

  // Draw Iron Prison Bars OVER the jailed robbers so they look unmistakably locked inside!
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 3.5;
  for (let bx = PRISON_CELL.x + 22; bx < PRISON_CELL.x + PRISON_CELL.w - 14; bx += 18) {
    ctx.beginPath();
    ctx.moveTo(bx, PRISON_CELL.y + 28);
    ctx.lineTo(bx, PRISON_CELL.y + PRISON_CELL.h - 10);
    ctx.stroke();
  }
  CanvasKit.solidBox(ctx, PRISON_CELL.x + 16, PRISON_CELL.y + 5, PRISON_CELL.w - 32, 20, 6, '#1e3a8a', '#93c5fd', 1.4);
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 11px "Noto Sans TC", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`🚔 警察局監獄 (${jailedRobbers.length}/2)`, PRISON_CELL.x + PRISON_CELL.w / 2, PRISON_CELL.y + 15);

  // 12. Landmark Buildings (with Owned House Badges & Live Typo Signs)
  for (const b of CITY_BUILDINGS) {
    const typoTarget =
      mission?.type === 'typo_patrol'
        ? mission.typoTargets?.find((tt) => tt.buildingId === b.id && !tt.fixed)
        : undefined;

    const isMissionDest =
      (mission?.type === 'delivery' && mission.targetBuildingId === b.id) ||
      (mission?.type === 'taxi_clue' && mission.targetBuildingId === b.id) ||
      (mission?.type === 'radical_hunt' && mission.readyToAssemble && mission.radicalReturnBuildingId === b.id) ||
      Boolean(typoTarget);

    const houseDef = b.houseId ? CITY_HOUSES.find((h) => h.id === b.houseId) : undefined;
    const isOwnedHouse = Boolean(houseDef && state.ownedHouses.includes(houseDef.id));

    CanvasKit.solidBox(ctx, b.x + 7, b.y + 8, b.w, b.h, 12, 'rgba(15,23,42,0.28)', null);

    if (isMissionDest) {
      const pulse = 0.55 + Math.sin(t * 6) * 0.35;
      ctx.strokeStyle = typoTarget ? `rgba(192,38,211,${pulse})` : `rgba(250,204,21,${pulse})`;
      ctx.lineWidth = 6;
      CanvasKit.roundRect(ctx, b.x - 5, b.y - 5, b.w + 10, b.h + 10, 16);
      ctx.stroke();
    }

    CanvasKit.solidBox(
      ctx,
      b.x,
      b.y,
      b.w,
      b.h,
      12,
      isOwnedHouse ? '#f59e0b' : b.roofColor,
      '#0f172a',
      3
    );
    CanvasKit.solidBox(ctx, b.x + 10, b.y + 10, b.w - 20, b.h - 28, 8, b.trimColor, null);

    const displaySign = typoTarget ? typoTarget.corruptedSign : b.shortSign;
    const signBg = typoTarget ? '#701a75' : b.signBg;
    CanvasKit.solidBox(ctx, b.x + 14, b.y + 18, b.w - 28, 42, 10, signBg, '#ffffff', 2.4);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = typoTarget ? '#f0abfc' : '#ffffff';
    ctx.font = '900 18px "Noto Sans TC", sans-serif';
    ctx.fillText(`${b.icon} ${displaySign}`, b.x + b.w / 2, b.y + 39);

    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 11.5px "Noto Sans TC", sans-serif';
    const subText = typoTarget
      ? '⚡ 招牌好像寫錯字了！'
      : houseDef
        ? isOwnedHouse
          ? '⭐ 我的家（免費休息）'
          : `🏷️ 待售 🪙 ${houseDef.price}`
        : b.name;
    ctx.fillText(subText, b.x + b.w / 2, b.y + 78);

    CanvasKit.solidBox(ctx, b.doorX - 36, b.y + b.h - 14, 72, 18, 6, '#fde047', '#92400e', 2);
    ctx.fillStyle = '#78350f';
    ctx.font = '900 11px "Noto Sans TC", sans-serif';
    ctx.fillText(typoTarget ? '🔍 修復' : isOwnedHouse ? '🏠 回家' : '🚪 門口', b.doorX, b.y + b.h - 5);
  }

  // 13. 4 Street-Corner ATM Kiosks (特定提款機)
  for (const atm of CITY_ATMS) {
    CanvasKit.solidBox(ctx, atm.x - 24, atm.y - 20, 48, 40, 8, '#0f766e', '#fde047', 2.4);
    CanvasKit.solidBox(ctx, atm.x - 16, atm.y - 13, 32, 15, 3, '#99f6e4', '#134e4a', 1.2);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 10.5px "Noto Sans TC", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('ATM', atm.x, atm.y + 10);
    ctx.fillStyle = '#0f172a';
    ctx.font = '900 8.5px "Noto Sans TC", sans-serif';
    ctx.fillText('提款機', atm.x, atm.y - 5);
  }

  // 14. Public Bus Stops & Taxi Stands
  for (const stop of TRANSIT_STOPS) {
    const isBus = stop.mode === 'bus';
    CanvasKit.solidBox(ctx, stop.x - 42, stop.y - 16, 84, 32, 8, isBus ? '#d97706' : '#dc2626', '#ffffff', 2.2);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 11px "Noto Sans TC", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(isBus ? '🚌 公車站' : '🚕 計程車站', stop.x, stop.y - 3);
    ctx.font = 'bold 9px "Noto Sans TC", sans-serif';
    ctx.fillStyle = '#fef08a';
    ctx.fillText(stop.name.slice(0, 6), stop.x, stop.y + 9);
  }

  // 15. Red Public Phone Booths
  for (const pb of PHONE_BOOTHS) {
    const isRinging = ringingPhoneId === pb.id;
    const shakeX = isRinging ? Math.sin(t * 36) * 3 : 0;

    if (isRinging) {
      const ringR = 24 + ((t * 40) % 28);
      ctx.strokeStyle = 'rgba(239, 68, 68, 0.75)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(pb.x, pb.y, ringR, 0, Math.PI * 2);
      ctx.stroke();
    }

    CanvasKit.solidBox(ctx, pb.x - 16 + shakeX, pb.y - 18, 32, 36, 6, '#dc2626', '#0f172a', 2.4);
    CanvasKit.solidBox(ctx, pb.x - 10 + shakeX, pb.y - 12, 20, 16, 3, '#bae6fd', '#7f1d1d', 1.4);
    ctx.font = '15px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('☎️', pb.x + shakeX, pb.y + 8);

    if (isRinging) {
      CanvasKit.solidBox(ctx, pb.x - 52, pb.y - 44, 104, 22, 8, '#fef2f2', '#dc2626', 2);
      ctx.fillStyle = '#b91c1c';
      ctx.font = '900 11px "Noto Sans TC", sans-serif';
      ctx.fillText('☎️ 鈴鈴鈴！快接！', pb.x, pb.y - 33);
    }
  }

  // 16. Scattered Collectible Radical Parts
  if (mission?.type === 'radical_hunt' && mission.scatteredParts) {
    for (const part of mission.scatteredParts) {
      if (part.collected) continue;
      const bob = Math.sin(t * 5 + part.x) * 4;
      ctx.fillStyle = 'rgba(20, 184, 166, 0.25)';
      ctx.beginPath();
      ctx.arc(part.x, part.y, 26 + Math.sin(t * 4) * 3, 0, Math.PI * 2);
      ctx.fill();

      CanvasKit.solidBox(ctx, part.x - 20, part.y - 20 + bob, 40, 40, 10, '#ffffff', '#0d9488', 3);
      ctx.fillStyle = '#0f172a';
      ctx.font = '900 24px "Noto Sans TC", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(part.char, part.x, part.y + 1 + bob);
    }
  }

  // 17. Ambient Traffic Cars
  for (const tc of traffic) {
    const tx = tc.axis === 'h' ? tc.pos : tc.laneCoord;
    const ty = tc.axis === 'h' ? tc.laneCoord : tc.pos;
    const ang = tc.axis === 'h' ? (tc.dir > 0 ? 0 : Math.PI) : tc.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
    drawTopDownVehicle(
      ctx,
      tx,
      ty,
      ang,
      tc.kind === 'bus' ? 54 : 42,
      tc.kind === 'bus' ? 24 : 22,
      tc.color,
      '#f8fafc',
      '#fde047',
      tc.kind,
      nowMs
    );
  }

  // 18. Parked & Player-Driven Land Vehicles + Ocean Boats
  for (const v of vehicles) {
    const spec = getVehicleSpec(v.typeId);
    drawTopDownVehicle(
      ctx,
      v.x,
      v.y,
      v.angle,
      spec.width,
      spec.height,
      spec.bodyColor,
      spec.roofColor,
      spec.accentColor,
      v.typeId,
      nowMs,
      v.speed
    );
    if (v.uid !== player.drivingVehicleUid) {
      CanvasKit.solidBox(ctx, v.x - 36, v.y - spec.height / 2 - 22, 72, 16, 6, 'rgba(15,23,42,0.82)', null);
      ctx.fillStyle = v.savedHouseId ? '#6ee7b7' : '#fde047';
      ctx.font = 'bold 9.5px "Noto Sans TC", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(v.savedHouseId ? `⭐${spec.name}` : spec.name, v.x, v.y - spec.height / 2 - 14);
    }
  }

  // 19. Auto-Ride Public Bus / Taxi
  if (autoRide.active) {
    const isBus = autoRide.mode === 'bus';
    drawTopDownVehicle(
      ctx,
      autoRide.x,
      autoRide.y,
      autoRide.angle,
      isBus ? 58 : 44,
      isBus ? 26 : 23,
      isBus ? '#f59e0b' : '#ef4444',
      '#fef3c7',
      '#ffffff',
      isBus ? 'bus' : 'taxi',
      nowMs
    );
    CanvasKit.solidBox(ctx, autoRide.x - 56, autoRide.y - 38, 112, 20, 8, '#0f172a', '#facc15', 2);
    ctx.fillStyle = '#fde047';
    ctx.font = '900 10.5px "Noto Sans TC", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`前往：${autoRide.destinationName.slice(0, 6)}`, autoRide.x, autoRide.y - 28);
  }

  // 20. Pedestrians with Traditional Chinese Bubbles
  for (const p of pedestrians) {
    const bob = Math.abs(Math.sin(p.walkPhase)) * 2;
    ctx.fillStyle = 'rgba(15,23,42,0.22)';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + 11, 10, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    CanvasKit.solidBox(ctx, p.x - 8, p.y - 4 - bob, 16, 13, 5, p.shirtColor, '#0f172a', 1.8);
    ctx.fillStyle = '#fde68a';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(p.x, p.y - 10 - bob, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = p.hairColor;
    ctx.beginPath();
    ctx.arc(p.x, p.y - 12 - bob, 7, Math.PI, 0);
    ctx.fill();

    if (p.bubbleText) {
      ctx.font = 'bold 11px "Noto Sans TC", sans-serif';
      const tw = Math.min(185, ctx.measureText(p.bubbleText).width + 18);
      CanvasKit.solidBox(ctx, p.x - tw / 2, p.y - 42 - bob, tw, 22, 8, '#ffffff', '#64748b', 1.5);
      ctx.fillStyle = '#0f172a';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(p.bubbleText, p.x, p.y - 31 - bob);
    }
  }

  // 21. Free Street Robbers (only those NOT currently jailed!)
  for (const r of robbers) {
    if (r.jailedSec > 0) continue;
    drawCartoonRobber(ctx, r, false);
  }

  // 22. Fixed Mission NPCs
  for (const npc of CITY_NPCS) {
    const bounce = Math.sin(t * 4.8 + npc.x) * 3.5;
    ctx.fillStyle = 'rgba(15,23,42,0.22)';
    ctx.beginPath();
    ctx.ellipse(npc.x, npc.y + 18, 17, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fef3c7';
    ctx.strokeStyle = npc.shirtColor;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(npc.x, npc.y, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.font = '20px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(npc.icon, npc.x, npc.y + 1);

    ctx.fillStyle = '#ef4444';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(npc.x + 16, npc.y - 16 + bounce, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 13px "Noto Sans TC", sans-serif';
    ctx.fillText('!', npc.x + 16, npc.y - 15 + bounce);

    CanvasKit.solidBox(ctx, npc.x - 36, npc.y + 22, 72, 17, 6, 'rgba(15,23,42,0.88)', null);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 10px "Noto Sans TC", sans-serif';
    ctx.fillText(npc.role, npc.x, npc.y + 31);
  }

  // 23. Player Character
  if (!player.drivingVehicleUid && !autoRide.active) {
    if (player.robberImmunitySec > 0 && Math.floor(t * 10) % 2 === 0) {
      ctx.save();
      ctx.globalAlpha = 0.65;
      drawDetective(ctx, player.x, player.y, 1.05, player.facing, player.walkPhase, state.equipped, state.career);
      ctx.restore();
    } else {
      drawDetective(ctx, player.x, player.y, 1.05, player.facing, player.walkPhase, state.equipped, state.career);
    }

    if (state.stamina < 25) {
      const fy = Math.sin(t * 5) * 3;
      CanvasKit.solidBox(ctx, player.x - 42, player.y - 68 + fy, 84, 22, 8, '#fef2f2', '#dc2626', 2);
      ctx.fillStyle = '#b91c1c';
      ctx.font = '900 10.5px "Noto Sans TC", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('🍙 好肚餓呀！', player.x, player.y - 57 + fy);
    }
  }

  // 24. Dynamic Directional Guide Arrow orbiting player
  if (state.showGuideArrow && mission) {
    const guide = getMissionGuideTarget(mission, player.x, player.y);
    if (guide) {
      const dist = Math.hypot(guide.x - player.x, guide.y - player.y);
      if (dist > 75) {
        const ang = Math.atan2(guide.y - player.y, guide.x - player.x);
        const orbitR = 54;
        const ax = player.x + Math.cos(ang) * orbitR;
        const ay = player.y + Math.sin(ang) * orbitR;

        ctx.save();
        ctx.translate(ax, ay);
        ctx.rotate(ang);
        ctx.fillStyle = '#facc15';
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(15, 0);
        ctx.lineTo(-9, -10);
        ctx.lineTo(-4, 0);
        ctx.lineTo(-9, 10);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        const meters = Math.round(dist / 12);
        CanvasKit.solidBox(ctx, ax - 36, ay + 14, 72, 16, 6, 'rgba(15,23,42,0.85)', '#facc15', 1.2);
        ctx.fillStyle = '#fef08a';
        ctx.font = '900 9.5px "Noto Sans TC", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`${guide.label.slice(0, 4)} ${meters}m`, ax, ay + 22);
      }
    }
  }

  ctx.restore();
}

/**
 * Real-time 5-zone Sea & Land Mini-Map.
 * STRICT RULE: NEVER renders robbers (zero red dots, icons, or hints for robbers!).
 * Clearly shows: player, streets, coastline & islands, Bank HQ, ATMs, Police Station,
 * player's owned houses, ringing phone booth, and active mission target.
 */
export function drawOpenWorldMiniMap(
  canvas: HTMLCanvasElement,
  state: GameState,
  player: PlayerState,
  mission: ActiveMission | null,
  ringingPhoneId: string | null,
  nowMs: number
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const sx = canvas.width / WORLD_W;
  const sy = canvas.height / WORLD_H;

  ctx.fillStyle = '#0284c7';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // 4 Mainland Districts + Beach Strip
  for (const d of DISTRICT_LIST) {
    if (d.id === 'ocean') continue;
    ctx.fillStyle = d.groundColor;
    ctx.fillRect(d.bounds.x * sx, d.bounds.y * sy, d.bounds.w * sx, d.bounds.h * sy);
  }
  ctx.fillStyle = '#fef3c7';
  ctx.fillRect(COASTLINE_X * sx, 0, (SEA_START_X - COASTLINE_X) * sx, canvas.height);

  // Offshore Islands & Wooden Piers
  for (const isl of OCEAN_ISLANDS) {
    ctx.fillStyle = '#fde68a';
    ctx.fillRect(isl.x * sx, isl.y * sy, isl.w * sx, isl.h * sy);
  }
  ctx.fillStyle = '#b45309';
  for (const pier of WOODEN_PIERS) {
    ctx.fillRect(pier.x * sx, pier.y * sy, Math.max(3, pier.w * sx), Math.max(2, pier.h * sy));
  }

  // Road grid
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 2;
  for (const ry of H_ROADS) {
    ctx.beginPath();
    ctx.moveTo(0, ry * sy);
    ctx.lineTo(COASTLINE_X * sx, ry * sy);
    ctx.stroke();
  }
  for (const rx of V_ROADS) {
    ctx.beginPath();
    ctx.moveTo(rx * sx, 0);
    ctx.lineTo(rx * sx, canvas.height);
    ctx.stroke();
  }

  // Lake
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(PARK_LAKE.x * sx, PARK_LAKE.y * sy, PARK_LAKE.w * sx, PARK_LAKE.h * sy);

  // Buildings (highlight Bank HQ, Police Station, and Owned Houses!)
  for (const b of CITY_BUILDINGS) {
    const isOwned = Boolean(b.houseId && state.ownedHouses.includes(b.houseId));
    ctx.fillStyle = isOwned ? '#facc15' : b.roofColor;
    ctx.fillRect(b.x * sx, b.y * sy, Math.max(3.5, b.w * sx), Math.max(3, b.h * sy));
    if (isOwned) {
      ctx.strokeStyle = '#92400e';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(b.x * sx - 1, b.y * sy - 1, Math.max(5.5, b.w * sx + 2), Math.max(5, b.h * sy + 2));
    }
  }

  // Street-Corner ATM markers (bright teal diamonds)
  for (const atm of CITY_ATMS) {
    ctx.fillStyle = '#14b8a6';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(atm.x * sx, atm.y * sy, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Bank HQ & Police Station distinct Mini-Map badges
  const bankBld = CITY_BUILDINGS.find((b) => b.id === 'bank');
  if (bankBld) {
    ctx.fillStyle = '#0f766e';
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 1.2;
    ctx.fillRect(bankBld.x * sx - 1, bankBld.y * sy - 1, bankBld.w * sx + 2, bankBld.h * sy + 2);
    ctx.strokeRect(bankBld.x * sx - 1, bankBld.y * sy - 1, bankBld.w * sx + 2, bankBld.h * sy + 2);
  }
  const policeBld = CITY_BUILDINGS.find((b) => b.id === 'police_station');
  if (policeBld) {
    ctx.fillStyle = '#1d4ed8';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.2;
    ctx.fillRect(policeBld.x * sx - 1, policeBld.y * sy - 1, policeBld.w * sx + 2, policeBld.h * sy + 2);
    ctx.strokeRect(policeBld.x * sx - 1, policeBld.y * sy - 1, policeBld.w * sx + 2, policeBld.h * sy + 2);
  }

  // 5 Zone short labels
  ctx.font = '900 8px "Noto Sans TC", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const d of DISTRICT_LIST) {
    ctx.fillStyle = d.id === 'ocean' ? '#ffffff' : 'rgba(15,23,42,0.82)';
    ctx.fillText(
      d.shortName,
      (d.bounds.x + d.bounds.w / 2) * sx,
      (d.bounds.y + d.bounds.h / 2) * sy
    );
  }

  // Ringing Phone Booth beacon
  if (ringingPhoneId) {
    const pb = PHONE_BOOTHS.find((p) => p.id === ringingPhoneId);
    if (pb && Math.floor(nowMs / 350) % 2 === 0) {
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(pb.x * sx, pb.y * sy, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Active mission target pulsing beacon
  const target = getMissionGuideTarget(mission, player.x, player.y);
  if (target) {
    const pulse = 4 + Math.sin(nowMs / 180) * 1.5;
    ctx.fillStyle = '#facc15';
    ctx.strokeStyle = '#b45309';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(target.x * sx, target.y * sy, pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Player position dot
  ctx.fillStyle = '#2563eb';
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(player.x * sx, player.y * sy, 4.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}
