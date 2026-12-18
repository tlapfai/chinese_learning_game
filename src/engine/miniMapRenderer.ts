import {
  CITY_ATMS,
  CITY_BUILDINGS,
  COASTLINE_X,
  DISTRICT_LIST,
  H_ROADS,
  OCEAN_ISLANDS,
  PARK_LAKE,
  PHONE_BOOTHS,
  SEA_START_X,
  V_ROADS,
  WOODEN_PIERS,
  WORLD_H,
  WORLD_W,
} from '../data/cityMap';
import type {
  ActiveMission,
  ActiveSideJob,
  GameState,
  PlayerState,
  RemotePlayerState,
} from '../types/game';
import { getMissionGuideTarget } from './missionEngine';

export function formatCountdown(sec: number): string {
  const s = Math.max(0, Math.ceil(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

/**
 * Real-time 5-zone Sea & Land Mini-Map.
 * STRICT RULE: NEVER receives or renders robbers (ZERO robber dots, icons, or hints!).
 * Shows Co-op Partner dot when connected in 2P mode!
 */
export function drawOpenWorldMiniMap(
  canvas: HTMLCanvasElement,
  state: GameState,
  player: PlayerState,
  mission: ActiveMission | null,
  ringingPhoneId: string | null,
  activeSideJob: ActiveSideJob | null,
  remotePlayer: RemotePlayerState | null,
  nowMs: number
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const sx = canvas.width / WORLD_W;
  const sy = canvas.height / WORLD_H;

  ctx.fillStyle = '#0284c7';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  for (const d of DISTRICT_LIST) {
    if (d.id === 'ocean') continue;
    ctx.fillStyle = d.groundColor;
    ctx.fillRect(d.bounds.x * sx, d.bounds.y * sy, d.bounds.w * sx, d.bounds.h * sy);
  }
  ctx.fillStyle = '#fef3c7';
  ctx.fillRect(COASTLINE_X * sx, 0, (SEA_START_X - COASTLINE_X) * sx, canvas.height);

  for (const isl of OCEAN_ISLANDS) {
    ctx.fillStyle = '#fde68a';
    ctx.fillRect(isl.x * sx, isl.y * sy, isl.w * sx, isl.h * sy);
  }
  ctx.fillStyle = '#b45309';
  for (const pier of WOODEN_PIERS) {
    ctx.fillRect(pier.x * sx, pier.y * sy, Math.max(3, pier.w * sx), Math.max(2.5, pier.h * sy));
  }

  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 1.8;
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

  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(PARK_LAKE.x * sx, PARK_LAKE.y * sy, PARK_LAKE.w * sx, PARK_LAKE.h * sy);

  for (const b of CITY_BUILDINGS) {
    const isOwnedHouse = Boolean(b.houseId && state.ownedHouses.includes(b.houseId));
    const isOwnedShop = Boolean(state.ownedShops[b.id]);
    ctx.fillStyle = isOwnedHouse
      ? '#facc15'
      : isOwnedShop
        ? '#10b981'
        : b.kind === 'airport'
          ? '#38bdf8'
          : b.roofColor;
    ctx.fillRect(b.x * sx, b.y * sy, Math.max(3.5, b.w * sx), Math.max(3, b.h * sy));
    if (isOwnedHouse || isOwnedShop || b.kind === 'airport') {
      ctx.strokeStyle = b.kind === 'airport' ? '#ffffff' : '#92400e';
      ctx.lineWidth = 1.1;
      ctx.strokeRect(
        b.x * sx - 1,
        b.y * sy - 1,
        Math.max(5.5, b.w * sx + 2),
        Math.max(5, b.h * sy + 2)
      );
    }
  }

  for (const atm of CITY_ATMS) {
    ctx.fillStyle = '#14b8a6';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(atm.x * sx, atm.y * sy, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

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
    ctx.fillRect(
      policeBld.x * sx - 1,
      policeBld.y * sy - 1,
      policeBld.w * sx + 2,
      policeBld.h * sy + 2
    );
    ctx.strokeRect(
      policeBld.x * sx - 1,
      policeBld.y * sy - 1,
      policeBld.w * sx + 2,
      policeBld.h * sy + 2
    );
  }

  ctx.font = '900 7.5px "Noto Sans TC", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const d of DISTRICT_LIST) {
    ctx.fillStyle = d.id === 'ocean' ? '#ffffff' : 'rgba(15,23,42,0.82)';
    ctx.fillText(
      d.id === 'ocean' ? '青衣島' : d.shortName,
      d.id === 'ocean' ? 3448 * sx : (d.bounds.x + d.bounds.w / 2) * sx,
      (d.bounds.y + d.bounds.h / 2) * sy
    );
  }

  if (ringingPhoneId) {
    const pb = PHONE_BOOTHS.find((p) => p.id === ringingPhoneId);
    if (pb && Math.floor(nowMs / 350) % 2 === 0) {
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(pb.x * sx, pb.y * sy, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  let target = getMissionGuideTarget(mission, player.x, player.y);
  if (!target && activeSideJob?.targetBuildingId) {
    const b = CITY_BUILDINGS.find((bb) => bb.id === activeSideJob.targetBuildingId);
    if (b) target = { x: b.doorX, y: b.doorY, label: b.shortSign };
  }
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

  // Co-op Partner dot (purple/pink dot with white ring)
  if (remotePlayer && remotePlayer.connected) {
    ctx.fillStyle = '#ec4899';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(remotePlayer.x * sx, remotePlayer.y * sy, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Local player position dot
  ctx.fillStyle = '#2563eb';
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(player.x * sx, player.y * sy, 4.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}
