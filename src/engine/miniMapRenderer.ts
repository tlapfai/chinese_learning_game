import {
  BRIDGES,
  CITY_ATMS,
  CITY_BUILDINGS,
  CIVIC_PED_BRIDGE,
  CURVED_ROADS,
  DISTRICT_LIST,
  H_ROADS,
  MAINLAND_COAST_SAMPLES,
  OCEAN_ISLANDS,
  PARK_LAKE,
  PHONE_BOOTHS,
  RESERVOIR_LAKE,
  VICTORIA_HARBOUR,
  V_ROADS,
  WOODEN_PIERS,
  WORLD_H,
  WORLD_W,
} from '../data/cityMap';
import { DISCOVERY_ZONES } from '../data/stageBData';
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
 * Real-time Expanded Hong Kong & 青衣島 Mini-Map.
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

  // Deep ocean background
  ctx.fillStyle = '#0284c7';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Indented Mainland shoreline polygon
  ctx.beginPath();
  ctx.moveTo(0, 0);
  for (const pt of MAINLAND_COAST_SAMPLES) {
    ctx.lineTo(pt.x * sx, pt.y * sy);
  }
  ctx.lineTo(0, canvas.height);
  ctx.closePath();
  ctx.fillStyle = '#dcfce7';
  ctx.fill();

  // Soft district tints on mainland
  for (const d of DISTRICT_LIST) {
    if (d.id === 'ocean') continue;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(0, 0);
    for (const pt of MAINLAND_COAST_SAMPLES) ctx.lineTo(pt.x * sx, pt.y * sy);
    ctx.lineTo(0, canvas.height);
    ctx.closePath();
    ctx.clip();
    ctx.fillStyle = d.groundColor;
    ctx.fillRect(d.bounds.x * sx, d.bounds.y * sy, d.bounds.w * sx, d.bounds.h * sy);
    ctx.restore();
  }

  // Victoria Harbour water cut-in
  ctx.fillStyle = '#0284c7';
  ctx.fillRect(
    VICTORIA_HARBOUR.x * sx,
    VICTORIA_HARBOUR.y * sy,
    VICTORIA_HARBOUR.w * sx,
    VICTORIA_HARBOUR.h * sy
  );

  // Enlarged 青衣島, 赤臘角航空島 & 大澳離島漁村
  for (const isl of OCEAN_ISLANDS) {
    ctx.fillStyle = isl.id === 'tsing_yi' ? '#bbf7d0' : '#fde68a';
    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = 0.8;
    ctx.fillRect(isl.x * sx, isl.y * sy, isl.w * sx, isl.h * sy);
    ctx.strokeRect(isl.x * sx, isl.y * sy, isl.w * sx, isl.h * sy);
  }

  // Cross-Harbour Bridges
  ctx.fillStyle = '#e2e8f0';
  for (const br of BRIDGES) {
    ctx.fillRect(br.x * sx, br.y * sy, Math.max(2, br.w * sx), Math.max(2, br.h * sy));
  }
  if (state.civicProjects?.includes('civic_ped_bridge')) {
    ctx.fillStyle = '#fde047';
    ctx.fillRect(
      CIVIC_PED_BRIDGE.x * sx,
      CIVIC_PED_BRIDGE.y * sy,
      Math.max(3, CIVIC_PED_BRIDGE.w * sx),
      Math.max(2, CIVIC_PED_BRIDGE.h * sy)
    );
  }

  // Wooden Piers
  ctx.fillStyle = '#b45309';
  for (const pier of WOODEN_PIERS) {
    ctx.fillRect(pier.x * sx, pier.y * sy, Math.max(2.5, pier.w * sx), Math.max(2, pier.h * sy));
  }

  // Core Kowloon grid roads
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 1.4;
  for (const ry of H_ROADS) {
    ctx.beginPath();
    ctx.moveTo(0, ry * sy);
    ctx.lineTo(2746 * sx, ry * sy);
    ctx.stroke();
  }
  for (const rx of V_ROADS) {
    ctx.beginPath();
    ctx.moveTo(rx * sx, 0);
    ctx.lineTo(rx * sx, 1950 * sy);
    ctx.stroke();
  }

  // Curved roads & narrow mountain trail
  for (const cr of CURVED_ROADS) {
    ctx.strokeStyle = cr.isNarrowTrail ? '#b45309' : cr.isTramway ? '#15803d' : '#334155';
    ctx.lineWidth = cr.isNarrowTrail ? 1.2 : 1.7;
    ctx.beginPath();
    cr.sampledPoints.forEach((p, idx) => {
      if (idx === 0) ctx.moveTo(p.x * sx, p.y * sy);
      else ctx.lineTo(p.x * sx, p.y * sy);
    });
    ctx.stroke();
  }

  // Park Lake & Country Park Reservoir
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(PARK_LAKE.x * sx, PARK_LAKE.y * sy, PARK_LAKE.w * sx, PARK_LAKE.h * sy);
  ctx.fillRect(
    RESERVOIR_LAKE.x * sx,
    RESERVOIR_LAKE.y * sy,
    RESERVOIR_LAKE.w * sx,
    RESERVOIR_LAKE.h * sy
  );

  // Buildings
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
    ctx.fillRect(b.x * sx, b.y * sy, Math.max(2.6, b.w * sx), Math.max(2.2, b.h * sy));
    if (isOwnedHouse || isOwnedShop || b.kind === 'airport') {
      ctx.strokeStyle = b.kind === 'airport' ? '#ffffff' : '#92400e';
      ctx.lineWidth = 0.9;
      ctx.strokeRect(
        b.x * sx - 0.5,
        b.y * sy - 0.5,
        Math.max(3.6, b.w * sx + 1),
        Math.max(3.2, b.h * sy + 1)
      );
    }
  }

  // ATMs
  for (const atm of CITY_ATMS) {
    ctx.fillStyle = '#14b8a6';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.arc(atm.x * sx, atm.y * sy, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  const bankBld = CITY_BUILDINGS.find((b) => b.id === 'bank');
  if (bankBld) {
    ctx.fillStyle = '#0f766e';
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 1.0;
    ctx.fillRect(bankBld.x * sx - 1, bankBld.y * sy - 1, bankBld.w * sx + 2, bankBld.h * sy + 2);
    ctx.strokeRect(bankBld.x * sx - 1, bankBld.y * sy - 1, bankBld.w * sx + 2, bankBld.h * sy + 2);
  }
  const policeBld = CITY_BUILDINGS.find((b) => b.id === 'police_station');
  if (policeBld) {
    ctx.fillStyle = '#1d4ed8';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.0;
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

  // Clean region labels
  ctx.font = '900 7px "Noto Sans TC", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(15,23,42,0.8)';
  ctx.fillText('九龍', 1400 * sx, 980 * sy);
  ctx.fillText('郊野水塘', 680 * sx, 2520 * sy);
  ctx.fillText('港島', 2280 * sx, 2600 * sy);
  ctx.fillStyle = '#064e3b';
  ctx.fillText('青衣島', 4490 * sx, 1020 * sy);
  ctx.fillStyle = '#ffffff';
  ctx.fillText('赤臘角', 4620 * sx, 2680 * sy);
  ctx.fillText('大澳', 3590 * sx, 2860 * sy);

  if (ringingPhoneId) {
    const pb = PHONE_BOOTHS.find((p) => p.id === ringingPhoneId);
    if (pb && Math.floor(nowMs / 350) % 2 === 0) {
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(pb.x * sx, pb.y * sy, 3.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  let target = getMissionGuideTarget(mission, player.x, player.y);
  if (!target && activeSideJob?.targetBuildingId) {
    const b = CITY_BUILDINGS.find((bb) => bb.id === activeSideJob.targetBuildingId);
    if (b) target = { x: b.doorX, y: b.doorY, label: b.shortSign };
  }
  if (target) {
    const pulse = 3.5 + Math.sin(nowMs / 180) * 1.3;
    ctx.fillStyle = '#facc15';
    ctx.strokeStyle = '#b45309';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(target.x * sx, target.y * sy, pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Soft exploration cloud fog over undiscovered remote zones
  if (state.discoveredZones) {
    ctx.fillStyle = 'rgba(241, 245, 249, 0.72)';
    for (const z of DISCOVERY_ZONES) {
      if (!state.discoveredZones.includes(z.id)) {
        ctx.fillRect(z.bounds.x * sx, z.bounds.y * sy, z.bounds.w * sx, z.bounds.h * sy);
        ctx.fillStyle = 'rgba(71, 85, 105, 0.75)';
        ctx.font = '900 7px "Noto Sans TC", sans-serif';
        ctx.fillText('☁️ 未探索', (z.bounds.x + z.bounds.w / 2) * sx, (z.bounds.y + z.bounds.h / 2) * sy);
        ctx.fillStyle = 'rgba(241, 245, 249, 0.72)';
      }
    }
  }

  // Co-op Partner dot
  if (remotePlayer && remotePlayer.connected) {
    ctx.fillStyle = '#ec4899';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(remotePlayer.x * sx, remotePlayer.y * sy, 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Local player dot
  ctx.fillStyle = '#2563eb';
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(player.x * sx, player.y * sy, 3.9, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}
