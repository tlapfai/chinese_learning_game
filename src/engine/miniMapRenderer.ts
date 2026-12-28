import {
  BRIDGES,
  CITY_ATMS,
  CITY_BUILDINGS,
  CIVIC_MACAU_BRIDGE,
  CIVIC_PED_BRIDGE,
  CURVED_ROADS,
  DISTRICT_LIST,
  H_ROADS,
  MAINLAND_COAST_SAMPLES,
  MAINLAND_MAX_Y,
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
  InspectorEntity,
  PlayerState,
  RemotePlayerState,
} from '../types/game';
import { LANDMARK_ART_LIST } from '../data/landmarkAssets';
import { getMissionGuideTarget } from './missionEngine';

const landmarkMiniMapCache = new Map<string, { img: HTMLImageElement; ready: boolean }>();

function getLandmarkMiniMapImg(id: string, url: string): HTMLImageElement | null {
  let entry = landmarkMiniMapCache.get(id);
  if (!entry && typeof Image !== 'undefined') {
    const img = new Image();
    entry = { img, ready: false };
    landmarkMiniMapCache.set(id, entry);
    img.onload = () => {
      if (entry) entry.ready = true;
    };
    img.src = url;
  }
  return entry?.ready ? entry.img : null;
}

export function formatCountdown(sec: number): string {
  const s = Math.max(0, Math.ceil(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

/**
 * Real-time Expanded Hong Kong, New Territories, Lantau & Macau Greater Bay Area Mini-Map.
 * STRICT RULE: NEVER receives or renders robbers (ZERO robber dots, icons, or hints!).
 * Shows Co-op Partner dot when connected in 2P mode and pursuing Polite Inspector cars/helicopters!
 */
export function drawOpenWorldMiniMap(
  canvas: HTMLCanvasElement,
  state: GameState,
  player: PlayerState,
  mission: ActiveMission | null,
  ringingPhoneId: string | null,
  activeSideJob: ActiveSideJob | null,
  remotePlayer: RemotePlayerState | null,
  nowMs: number,
  inspector?: InspectorEntity | null
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const sx = canvas.width / WORLD_W;
  const sy = canvas.height / WORLD_H;

  // Deep ocean background
  ctx.fillStyle = '#0284c7';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Indented Mainland shoreline polygon (ending cleanly at MAINLAND_MAX_Y)
  ctx.beginPath();
  ctx.moveTo(0, 0);
  for (const pt of MAINLAND_COAST_SAMPLES) {
    ctx.lineTo(pt.x * sx, pt.y * sy);
  }
  ctx.lineTo(0, MAINLAND_MAX_Y * sy);
  ctx.closePath();
  ctx.fillStyle = '#dcfce7';
  ctx.fill();

  // Soft district tints on mainland
  for (const d of DISTRICT_LIST) {
    if (d.id === 'ocean' || d.id === 'new_territories' || d.id === 'macau') continue;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(0, 0);
    for (const pt of MAINLAND_COAST_SAMPLES) ctx.lineTo(pt.x * sx, pt.y * sy);
    ctx.lineTo(0, MAINLAND_MAX_Y * sy);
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

  // Greater Bay Area Landmasses: 青衣島, 新界, 大嶼山, 大澳, 港珠澳雙人工島, 澳門半島 & 路氹城
  for (const isl of OCEAN_ISLANDS) {
    ctx.fillStyle =
      isl.id === 'tsing_yi' || isl.id === 'new_territories'
        ? '#bbf7d0'
        : isl.id === 'macau_peninsula' || isl.id === 'cotai'
          ? '#fef08a'
          : isl.id === 'hzmb_hk_port' || isl.id === 'hzmb_mid_island'
            ? '#cbd5e1'
            : '#fde68a';
    ctx.strokeStyle = isl.id === 'macau_peninsula' || isl.id === 'cotai' ? '#b45309' : '#0f766e';
    ctx.lineWidth = 0.7;
    ctx.fillRect(isl.x * sx, isl.y * sy, isl.w * sx, isl.h * sy);
    ctx.strokeRect(isl.x * sx, isl.y * sy, isl.w * sx, isl.h * sy);
  }

  // Cross-Harbour & Cross-Sea Bridges (incl. 港珠澳大橋)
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
  if (state.civicProjects?.includes('civic_macau_shortcut')) {
    ctx.fillStyle = '#facc15';
    ctx.fillRect(
      CIVIC_MACAU_BRIDGE.x * sx,
      CIVIC_MACAU_BRIDGE.y * sy,
      Math.max(4, CIVIC_MACAU_BRIDGE.w * sx),
      Math.max(2.5, CIVIC_MACAU_BRIDGE.h * sy)
    );
  }

  // Wooden Piers
  ctx.fillStyle = '#b45309';
  for (const pier of WOODEN_PIERS) {
    ctx.fillRect(pier.x * sx, pier.y * sy, Math.max(2.2, pier.w * sx), Math.max(1.8, pier.h * sy));
  }

  // Core Kowloon grid roads
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 1.1;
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

  // Curved roads & narrow mountain trails
  for (const cr of CURVED_ROADS) {
    ctx.strokeStyle = cr.isNarrowTrail ? '#b45309' : cr.isTramway ? '#15803d' : '#334155';
    ctx.lineWidth = cr.isNarrowTrail ? 1.0 : 1.3;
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
        : b.kind === 'airport' || b.kind === 'helipad'
          ? '#38bdf8'
          : b.roofColor;
    ctx.fillRect(b.x * sx, b.y * sy, Math.max(2.0, b.w * sx), Math.max(1.8, b.h * sy));
    if (isOwnedHouse || isOwnedShop || b.kind === 'airport' || b.kind === 'helipad') {
      ctx.strokeStyle = b.kind === 'airport' || b.kind === 'helipad' ? '#ffffff' : '#92400e';
      ctx.lineWidth = 0.8;
      ctx.strokeRect(
        b.x * sx - 0.5,
        b.y * sy - 0.5,
        Math.max(3.0, b.w * sx + 1),
        Math.max(2.6, b.h * sy + 1)
      );
    }
  }

  // ATMs
  for (const atm of CITY_ATMS) {
    ctx.fillStyle = '#14b8a6';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 0.6;
    ctx.beginPath();
    ctx.arc(atm.x * sx, atm.y * sy, 2.0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  const bankBld = CITY_BUILDINGS.find((b) => b.id === 'bank');
  if (bankBld) {
    ctx.fillStyle = '#0f766e';
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 0.9;
    ctx.fillRect(bankBld.x * sx - 1, bankBld.y * sy - 1, bankBld.w * sx + 2, bankBld.h * sy + 2);
    ctx.strokeRect(bankBld.x * sx - 1, bankBld.y * sy - 1, bankBld.w * sx + 2, bankBld.h * sy + 2);
  }
  const policeBld = CITY_BUILDINGS.find((b) => b.id === 'police_station');
  if (policeBld) {
    ctx.fillStyle = '#1d4ed8';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 0.9;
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
  const specialMarkers: { id: string; bg: string; border: string; icon: string }[] = [
    { id: 'dogman_comic_club', bg: '#ea580c', border: '#facc15', icon: '🐶' },
    { id: 'macau_canada_match', bg: '#dc2626', border: '#ffffff', icon: '🍁' },
    { id: 'venetian_macau', bg: '#d97706', border: '#fef08a', icon: '🏛️' },
  ];
  for (const sm of specialMarkers) {
    const bld = CITY_BUILDINGS.find((b) => b.id === sm.id);
    if (!bld) continue;
    const cxm = (bld.x + bld.w / 2) * sx;
    const cym = (bld.y + bld.h / 2) * sy;
    ctx.fillStyle = sm.bg;
    ctx.strokeStyle = sm.border;
    ctx.lineWidth = 1.2;
    ctx.fillRect(bld.x * sx - 1.5, bld.y * sy - 1.5, bld.w * sx + 3, bld.h * sy + 3);
    ctx.strokeRect(bld.x * sx - 1.5, bld.y * sy - 1.5, bld.w * sx + 3, bld.h * sy + 3);
    ctx.font = 'bold 8px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(sm.icon, cxm, cym);
  }

  for (const lm of LANDMARK_ART_LIST) {
    const bld = CITY_BUILDINGS.find((b) => b.id === lm.buildingId);
    const img = getLandmarkMiniMapImg(lm.buildingId, lm.imageUrl);
    if (!bld || !img) continue;
    const iconW = Math.max(10, bld.w * sx * lm.minimapScale);
    const iconH =
      iconW * ((img.naturalHeight || 512) / Math.max(1, img.naturalWidth || 512));
    const rx = (bld.x + bld.w / 2) * sx - iconW / 2;
    const ry = (bld.y + bld.h) * sy - iconH + 1.5;
    ctx.drawImage(img, rx, ry, iconW, iconH);
  }

  // Clean Greater Bay Area region labels
  ctx.font = '900 6.5px "Noto Sans TC", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(15,23,42,0.86)';
  ctx.fillText('九龍', 1400 * sx, 980 * sy);
  ctx.fillText('港島', 2250 * sx, 2860 * sy);
  ctx.fillStyle = '#064e3b';
  ctx.fillText('青衣島', 4490 * sx, 1020 * sy);
  ctx.fillText('新界', 6950 * sx, 980 * sy);
  ctx.fillStyle = '#78350f';
  ctx.fillText('大嶼山', 4650 * sx, 2600 * sy);
  ctx.fillText('澳門半島', 10800 * sx, 1540 * sy);
  ctx.fillText('路氹城', 10800 * sx, 3780 * sy);
  ctx.fillStyle = '#ffffff';
  ctx.fillText('港珠澳大橋', 7480 * sx, 3860 * sy);

  if (ringingPhoneId) {
    const pb = PHONE_BOOTHS.find((p) => p.id === ringingPhoneId);
    if (pb && Math.floor(nowMs / 350) % 2 === 0) {
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(pb.x * sx, pb.y * sy, 3.6, 0, Math.PI * 2);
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

  // Pursuing Polite Inspector Squad (Police Cars + Helicopters; robbers remain STRICTLY hidden!)
  if (inspector && inspector.active && inspector.units && inspector.units.length > 0) {
    const sirenRed = Math.floor(nowMs / 180) % 2 === 0;
    for (const u of inspector.units) {
      const ux = u.x * sx;
      const uy = u.y * sy;
      if (u.kind === 'heli') {
        ctx.fillStyle = sirenRed ? 'rgba(239,68,68,0.85)' : 'rgba(56,189,248,0.85)';
        ctx.beginPath();
        ctx.arc(ux, uy, 4.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.font = 'bold 8px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('🚁', ux, uy);
      } else {
        ctx.fillStyle = sirenRed ? '#ef4444' : '#3b82f6';
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.arc(ux, uy, 3.0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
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
