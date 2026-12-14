import { WORLD_BUILDINGS } from '../data/buildings';
import { WORLD_META, WORLD_NPCS, WORLD_W, WORLD_H, WORLD_ZONES, ZONE_H, ZONE_W } from '../data/worlds';
import type {
  BuildingSlot,
  GameState,
  PlacedBuilding,
  PlayerMotion,
  Rect,
  TapRipple,
  TransitMode,
  VehicleEntity,
  WorldId,
} from '../types/game';
import { CanvasKit, drawDetective } from './avatarRenderer';
import { getBankInterestRate } from './economyEngine';

export function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export function getZoneAt(x: number, y: number): number {
  return clamp(Math.floor(y / ZONE_H), 0, 1) * 4 + clamp(Math.floor(x / ZONE_W), 0, 3);
}

export function isZoneUnlocked(state: GameState, zoneId: number, worldId: WorldId = state.currentWorld): boolean {
  if (state.unlockAllZones) return true;
  const z = WORLD_ZONES[worldId][zoneId];
  return z ? state.stars >= z.reqStars : false;
}

export function getSlotRect(zoneId: number, slot: BuildingSlot, worldId: WorldId): Rect {
  const z = WORLD_ZONES[worldId][zoneId];
  const zx = z.col * ZONE_W;
  const zy = z.row * ZONE_H;
  const x = slot === 'left' ? zx + 40 : zx + 198;
  const w = slot === 'left' ? 138 : 142;
  const y = zy + 48;
  const h = 64;
  return { x, y, w, h, doorX: x + w / 2, doorY: y + h + 18 };
}

export function getTransitRect(zoneId: number, mode: TransitMode, worldId: WorldId): Rect {
  const z = WORLD_ZONES[worldId][zoneId];
  const zx = z.col * ZONE_W;
  const zy = z.row * ZONE_H;
  if (mode === 'mtr') {
    return { x: zx + 36, y: zy + 256, w: 64, h: 26, doorX: zx + 68, doorY: zy + 238 };
  }
  return { x: zx + 280, y: zy + 256, w: 62, h: 26, doorX: zx + 311, doorY: zy + 238 };
}

export function getBankRect(): Rect {
  return { x: 148, y: 242, w: 86, h: 40, doorX: 191, doorY: 224 };
}

export function getActiveWorldBuildings(worldId: WorldId): PlacedBuilding[] {
  return (WORLD_BUILDINGS[worldId] || []).map((b) => ({
    ...b,
    ...getSlotRect(b.zone, b.slot, worldId),
  }));
}

export function getWorldColliders(worldId: WorldId): Rect[] {
  const rects: Rect[] = [];
  WORLD_ZONES[worldId].forEach((z) => {
    rects.push(getSlotRect(z.id, 'left', worldId));
    rects.push(getSlotRect(z.id, 'right', worldId));
    rects.push(getTransitRect(z.id, 'mtr', worldId));
    rects.push(getTransitRect(z.id, 'bus', worldId));
  });
  rects.push(getBankRect());
  return rects;
}

export function collidesWithBuilding(px: number, py: number, worldId: WorldId): Rect | null {
  const r = 11.5;
  const fy = py + 8;
  for (const b of getWorldColliders(worldId)) {
    const cx = clamp(px, b.x, b.x + b.w);
    const cy = clamp(fy, b.y, b.y + b.h);
    if (Math.hypot(px - cx, fy - cy) < r) {
      return b;
    }
  }
  return null;
}

export function pointInRect(px: number, py: number, r: Rect, pad = 8): boolean {
  return px >= r.x - pad && px <= r.x + r.w + pad && py >= r.y - pad && py <= r.y + r.h + pad;
}

export function createInitialVehicles(): VehicleEntity[] {
  return [
    { type: 'taxi', axis: 'x', fixed: ZONE_H - 9, pos: 80, dir: 1, speed: 88 },
    { type: 'bus', axis: 'x', fixed: ZONE_H + 9, pos: 950, dir: -1, speed: 66 },
    { type: 'taxi', axis: 'y', fixed: ZONE_W - 9, pos: 100, dir: 1, speed: 80 },
    { type: 'bus', axis: 'y', fixed: ZONE_W * 2 + 9, pos: 450, dir: -1, speed: 62 },
    { type: 'taxi', axis: 'y', fixed: ZONE_W * 3 - 9, pos: 300, dir: 1, speed: 84 },
  ];
}

export function updateVehicles(vehicles: VehicleEntity[], dt: number): void {
  for (const v of vehicles) {
    v.pos += v.dir * v.speed * dt;
    const limit = v.axis === 'x' ? WORLD_W : WORLD_H;
    if (v.pos > limit + 40) v.pos = -40;
    if (v.pos < -40) v.pos = limit + 40;
  }
}

/**
 * Axis-separated circle-vs-AABB wall-sliding movement.
 * Strictly blocks entering locked zones or any solid building.
 */
export function tryMovePlayer(
  player: PlayerMotion,
  dx: number,
  dy: number,
  state: GameState
): boolean {
  let moved = false;
  const nx = clamp(player.x + dx, 20, WORLD_W - 20);
  if (
    isZoneUnlocked(state, getZoneAt(nx, player.y)) &&
    !collidesWithBuilding(nx, player.y, state.currentWorld)
  ) {
    player.x = nx;
    moved = true;
  }

  const ny = clamp(player.y + dy, 26, WORLD_H - 22);
  if (
    isZoneUnlocked(state, getZoneAt(player.x, ny)) &&
    !collidesWithBuilding(player.x, ny, state.currentWorld)
  ) {
    player.y = ny;
    moved = true;
  }
  return moved;
}

export function drawWorld(
  ctx: CanvasRenderingContext2D,
  vw: number,
  vh: number,
  camera: { x: number; y: number },
  state: GameState,
  player: PlayerMotion,
  vehicles: VehicleEntity[],
  ripples: TapRipple[],
  nowMs: number
): void {
  const t = nowMs / 1000;
  const worldMeta = WORLD_META[state.currentWorld];

  // 1. Victoria Harbour Water Backdrop
  const skyGrad = ctx.createLinearGradient(0, 0, 0, vh);
  skyGrad.addColorStop(0, worldMeta.skyTop);
  skyGrad.addColorStop(1, worldMeta.skyBottom);
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, vw, vh);

  // Shimmering Victoria Harbour wave lines in background
  ctx.strokeStyle = 'rgba(186, 230, 253, 0.16)';
  ctx.lineWidth = 2;
  for (let wy = 24; wy < vh; wy += 44) {
    ctx.beginPath();
    const drift = Math.sin(t * 1.4 + wy * 0.05) * 14;
    for (let wx = -40; wx < vw + 40; wx += 90) {
      ctx.moveTo(wx + drift, wy);
      ctx.quadraticCurveTo(wx + 24 + drift, wy - 5, wx + 48 + drift, wy);
    }
    ctx.stroke();
  }

  ctx.save();
  ctx.translate(-Math.round(camera.x), -Math.round(camera.y));

  // 2. Asphalt City Road Grid & Lane Markings
  CanvasKit.solidBox(ctx, -16, -16, WORLD_W + 32, WORLD_H + 32, 20, '#334155', '#475569', 3);

  // Double Yellow Lines (HK roadside style) along outer perimeter road edge
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 1.6;
  ctx.strokeRect(-8, -8, WORLD_W + 16, WORLD_H + 16);
  ctx.strokeRect(-4, -4, WORLD_W + 8, WORLD_H + 8);

  // Dashed Center Road Lines
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 2.5;
  ctx.setLineDash([12, 10]);
  ctx.beginPath();
  ctx.moveTo(0, ZONE_H);
  ctx.lineTo(WORLD_W, ZONE_H);
  ctx.stroke();
  for (let c = 1; c <= 3; c++) {
    ctx.beginPath();
    ctx.moveTo(c * ZONE_W, 0);
    ctx.lineTo(c * ZONE_W, WORLD_H);
    ctx.stroke();
  }
  ctx.setLineDash([]);

  // White Zebra Crossings & Traffic Lights at Intersections
  const lightGreen = Math.floor(t / 3.5) % 2 === 0;
  for (let c = 1; c <= 3; c++) {
    ctx.fillStyle = '#e2e8f0';
    for (let s = -12; s <= 12; s += 6) {
      ctx.fillRect(c * ZONE_W - 22, ZONE_H + s, 10, 3);
      ctx.fillRect(c * ZONE_W + 12, ZONE_H + s, 10, 3);
    }
    // Mini traffic light poles at intersection corners
    const ix = c * ZONE_W - 22;
    const iy = ZONE_H - 22;
    CanvasKit.solidBox(ctx, ix - 4, iy - 12, 8, 16, 2, '#0f172a', '#475569', 1);
    ctx.fillStyle = lightGreen ? '#450a0a' : '#ef4444';
    ctx.beginPath();
    ctx.arc(ix, iy - 8, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = lightGreen ? '#22c55e' : '#052e16';
    ctx.beginPath();
    ctx.arc(ix, iy - 1, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // 3. Draw 8 Compact Top-Down HK City Blocks
  const ROAD_HALF = 22;
  const activeZones = WORLD_ZONES[state.currentWorld];
  const activeBuildings = getActiveWorldBuildings(state.currentWorld);

  activeZones.forEach((z) => {
    const zx = z.col * ZONE_W;
    const zy = z.row * ZONE_H;
    const bx = zx + ROAD_HALF;
    const by = zy + ROAD_HALF;
    const bw = ZONE_W - ROAD_HALF * 2;
    const bh = ZONE_H - ROAD_HALF * 2;
    const unlocked = isZoneUnlocked(state, z.id);

    // Sidewalk Curb + Plaza
    CanvasKit.solidBox(ctx, bx - 4, by - 4, bw + 8, bh + 8, 10, '#cbd5e1', '#64748b', 2);
    CanvasKit.solidBox(ctx, bx + 4, by + 4, bw - 8, bh - 8, 7, z.bg, null);

    // Hong Kong Grey Pedestrian Railings along top/bottom sidewalk edge
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(bx + 14, by - 1);
    ctx.lineTo(bx + 68, by - 1);
    ctx.moveTo(bx + bw - 68, by - 1);
    ctx.lineTo(bx + bw - 14, by - 1);
    ctx.stroke();

    // Two Solid Architectural Rooftops per Zone
    (['left', 'right'] as BuildingSlot[]).forEach((slot) => {
      const r = getSlotRect(z.id, slot, state.currentWorld);
      const special = activeBuildings.find((b) => b.zone === z.id && b.slot === slot);
      // Drop shadow
      CanvasKit.solidBox(ctx, r.x + 5, r.y + 6, r.w, r.h, 7, 'rgba(15,23,42,0.28)', null);

      if (special) {
        CanvasKit.solidBox(ctx, r.x, r.y, r.w, r.h, 7, special.roofColor, '#0f172a', 2.5);
        CanvasKit.solidBox(ctx, r.x + 8, r.y + 8, r.w - 16, r.h - 24, 5, special.trimColor, null);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = '18px sans-serif';
        ctx.fillText(special.icon, r.x + 26, r.y + 28);
        ctx.fillStyle = '#0f172a';
        ctx.font = '900 12px "Noto Sans TC", sans-serif';
        ctx.fillText(special.shortName, r.x + r.w / 2 + 12, r.y + 28);

        // Entrance Door Mat
        CanvasKit.solidBox(
          ctx,
          r.x + r.w / 2 - 26,
          r.y + r.h - 12,
          52,
          14,
          4,
          '#fde047',
          '#92400e',
          1.5
        );
        ctx.fillStyle = '#78350f';
        ctx.font = '900 9.5px "Noto Sans TC", sans-serif';
        ctx.fillText('🚪 進入', r.x + r.w / 2, r.y + r.h - 5);
      } else {
        CanvasKit.solidBox(ctx, r.x, r.y, r.w, r.h, 6, '#94a3b8', '#334155', 2.2);
        CanvasKit.solidBox(ctx, r.x + 7, r.y + 7, r.w - 14, r.h - 14, 4, '#e2e8f0', null);
        ctx.fillStyle = '#64748b';
        ctx.fillRect(r.x + 14, r.y + 14, 22, 16);
        ctx.fillRect(r.x + r.w - 38, r.y + 14, 22, 16);
        ctx.fillStyle = z.accent;
        ctx.font = 'bold 10.5px "Noto Sans TC", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(z.name.slice(2).trim(), r.x + r.w / 2, r.y + r.h - 16);
      }
    });

    // Solid MTR Station
    const mtrR = getTransitRect(z.id, 'mtr', state.currentWorld);
    CanvasKit.solidBox(ctx, mtrR.x + 3, mtrR.y + 3, mtrR.w, mtrR.h, 5, 'rgba(15,23,42,0.25)', null);
    CanvasKit.solidBox(ctx, mtrR.x, mtrR.y, mtrR.w, mtrR.h, 5, '#dc2626', '#ffffff', 2);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 10px "Noto Sans TC", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🚇 港鐵站', mtrR.x + mtrR.w / 2, mtrR.y + mtrR.h / 2 + 1);

    // Solid Bus Stop
    const busR = getTransitRect(z.id, 'bus', state.currentWorld);
    CanvasKit.solidBox(ctx, busR.x + 3, busR.y + 3, busR.w, busR.h, 5, 'rgba(15,23,42,0.25)', null);
    CanvasKit.solidBox(ctx, busR.x, busR.y, busR.w, busR.h, 5, '#d97706', '#fef08a', 2);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 10px "Noto Sans TC", sans-serif';
    ctx.fillText('🚌 巴士站', busR.x + busR.w / 2, busR.y + busR.h / 2 + 1);

    // Zone Header Pill & Authentic HK Black-and-White Street Plaque
    CanvasKit.solidBox(ctx, zx + 74, zy + 18, 232, 24, 12, '#ffffff', z.accent, 2.2);
    ctx.fillStyle = z.accent;
    ctx.font = '900 12px "Noto Sans TC", sans-serif';
    ctx.fillText(z.name, zx + ZONE_W / 2, zy + 30);

    CanvasKit.solidBox(ctx, zx + ZONE_W / 2 - 46, zy + ZONE_H - 18, 92, 14, 3, '#ffffff', '#0f172a', 1.3);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 9px "Noto Sans TC", sans-serif';
    ctx.fillText(z.street, zx + ZONE_W / 2, zy + ZONE_H - 11);

    if (!unlocked) {
      CanvasKit.solidBox(ctx, bx - 4, by - 4, bw + 8, bh + 8, 10, 'rgba(15,23,42,0.48)', null);
      CanvasKit.solidBox(ctx, zx + 85, zy + ZONE_H / 2 - 20, 210, 40, 14, '#1e293b', '#fbbf24', 2);
      ctx.fillStyle = '#fbbf24';
      ctx.font = 'bold 14px "Noto Sans TC", sans-serif';
      ctx.fillText(`🔒 需要 ${z.reqStars} ⭐ 解鎖`, zx + ZONE_W / 2, zy + ZONE_H / 2);
    }
  });

  // 4. Hong Kong Red Taxis & Double-Decker Buses
  vehicles.forEach((v) => {
    const vx = v.axis === 'x' ? v.pos : v.fixed;
    const vy = v.axis === 'x' ? v.fixed : v.pos;
    ctx.save();
    ctx.translate(vx, vy);
    if (v.axis === 'y') ctx.rotate(Math.PI / 2);
    if (v.type === 'taxi') {
      CanvasKit.solidBox(ctx, -12, -7, 24, 14, 4, '#dc2626', '#0f172a', 1.4);
      CanvasKit.solidBox(ctx, -6, -5, 12, 10, 2, '#e2e8f0', null);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(-3, -2, 6, 4);
    } else {
      CanvasKit.solidBox(ctx, -16, -8, 32, 16, 4, '#d97706', '#0f172a', 1.4);
      ctx.fillStyle = '#fef3c7';
      ctx.fillRect(-12, -5, 24, 10);
    }
    ctx.restore();
  });

  // 5. Tap Ripples & Central Hong Kong Detective Bank
  ripples.forEach((rp) => {
    ctx.strokeStyle = `rgba(245,158,11,${rp.alpha})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
    ctx.stroke();
  });

  const bankR = getBankRect();
  CanvasKit.solidBox(ctx, bankR.x + 3, bankR.y + 4, bankR.w, bankR.h, 7, 'rgba(15,23,42,0.25)', null);
  CanvasKit.solidBox(ctx, bankR.x, bankR.y, bankR.w, bankR.h, 7, '#0f766e', '#fef08a', 2.5);
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 11px "Noto Sans TC", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const ratePct = Math.round(getBankInterestRate(state.career) * 100);
  ctx.fillText(`🏦 銀行 ${ratePct}%`, bankR.x + bankR.w / 2, bankR.y + bankR.h / 2);

  // 6. Mission NPCs (Red bouncing ! when pending, Green ✓ immediately on clear!)
  WORLD_NPCS[state.currentWorld].forEach((npc) => {
    if (!isZoneUnlocked(state, npc.zone)) return;
    const done = state.completedMissions.includes(npc.id);
    const bounce = Math.sin(t * 4.5 + npc.x) * 3.5;

    ctx.fillStyle = 'rgba(15,23,42,0.22)';
    ctx.beginPath();
    ctx.ellipse(npc.x, npc.y + 20, 18, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = done ? '#dcfce7' : '#fef3c7';
    ctx.strokeStyle = done ? '#16a34a' : '#d97706';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(npc.x, npc.y, npc.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.font = '21px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(npc.icon, npc.x, npc.y + 1);

    // Status badge: Red ! vs Green ✓
    ctx.fillStyle = done ? '#16a34a' : '#ef4444';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(npc.x + 17, npc.y - 17 + (done ? 0 : bounce), 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 12px "Noto Sans TC", sans-serif';
    ctx.fillText(done ? '✓' : '!', npc.x + 17, npc.y - 16 + (done ? 0 : bounce));

    // Label Pill
    CanvasKit.solidBox(ctx, npc.x - 36, npc.y + 24, 72, 17, 6, 'rgba(15,23,42,0.88)', null);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 10px "Noto Sans TC", sans-serif';
    ctx.fillText(npc.label, npc.x, npc.y + 33);
  });

  // 7. Player Character (Instant solid vector career appearance!)
  drawDetective(
    ctx,
    player.x,
    player.y,
    1.08,
    player.facing,
    player.walkPhase,
    state.equipped,
    state.career
  );

  // Hungry indicator bubble when stamina < 25%
  if (state.stamina < 25) {
    const fy = Math.sin(t * 5) * 3;
    CanvasKit.solidBox(ctx, player.x - 42, player.y - 68 + fy, 84, 22, 8, '#fef2f2', '#dc2626', 2);
    ctx.fillStyle = '#b91c1c';
    ctx.font = '900 10.5px "Noto Sans TC", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🍙 好肚餓呀！', player.x, player.y - 57 + fy);
  }

  ctx.restore();
}

export function drawMiniMap(
  canvas: HTMLCanvasElement,
  state: GameState,
  player: PlayerMotion
): void {
  const mctx = canvas.getContext('2d');
  if (!mctx) return;
  const sx = canvas.width / WORLD_W;
  const sy = canvas.height / WORLD_H;

  mctx.fillStyle = '#1e293b';
  mctx.fillRect(0, 0, canvas.width, canvas.height);

  WORLD_ZONES[state.currentWorld].forEach((z) => {
    mctx.fillStyle = isZoneUnlocked(state, z.id) ? z.bg : '#475569';
    mctx.fillRect(
      z.col * ZONE_W * sx + 2,
      z.row * ZONE_H * sy + 2,
      ZONE_W * sx - 4,
      ZONE_H * sy - 4
    );
  });

  getActiveWorldBuildings(state.currentWorld).forEach((b) => {
    if (!isZoneUnlocked(state, b.zone)) return;
    mctx.fillStyle = b.roofColor;
    mctx.fillRect(b.x * sx, b.y * sy, Math.max(4, b.w * sx), Math.max(3, b.h * sy));
  });

  const br = getBankRect();
  mctx.fillStyle = '#14b8a6';
  mctx.beginPath();
  mctx.arc(br.doorX * sx, br.doorY * sy, 3, 0, Math.PI * 2);
  mctx.fill();

  WORLD_NPCS[state.currentWorld].forEach((npc) => {
    if (!isZoneUnlocked(state, npc.zone)) return;
    mctx.fillStyle = state.completedMissions.includes(npc.id) ? '#16a34a' : '#ef4444';
    mctx.beginPath();
    mctx.arc(npc.x * sx, npc.y * sy, 2.8, 0, Math.PI * 2);
    mctx.fill();
  });

  mctx.fillStyle = '#facc15';
  mctx.strokeStyle = '#0f172a';
  mctx.lineWidth = 1.5;
  mctx.beginPath();
  mctx.arc(player.x * sx, player.y * sy, 4, 0, Math.PI * 2);
  mctx.fill();
  mctx.stroke();
}
