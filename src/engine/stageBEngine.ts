import { CURVED_ROADS } from '../data/cityMap';
import { GOLDEN_RADICALS } from '../data/sandboxData';
import { NO_PARKING_ZONES, TOURIST_CLUES } from '../data/stageBData';
import type {
  OwnedPetState,
  ParkingTicketAlert,
  PlayerState,
  RivalTreasureEvent,
  RobberEntity,
  SpecialNpcEntity,
  WorldEnvState,
  WorldVehicle,
} from '../types/game';

export function createSpecialNpcs(): SpecialNpcEntity[] {
  const vendorRoad = CURVED_ROADS.find((r) => r.id === 'road_waterfront_curve');
  const vendorRoute =
    vendorRoad && vendorRoad.sampledPoints.length > 2
      ? vendorRoad.sampledPoints
      : [
          { x: 2450, y: 400 },
          { x: 2620, y: 800 },
          { x: 2560, y: 1200 },
          { x: 2400, y: 1600 },
        ];

  const t = TOURIST_CLUES[0];
  return [
    {
      id: 'snpc_informant_cafe',
      kind: 'informant',
      name: '報料街坊・芳姐',
      icon: '🧋',
      x: 1095,
      y: 895,
      vx: 0,
      vy: 0,
      angle: 0,
      walkPhase: 0,
      color: '#ec4899',
      bubbleText: '得閒飲茶！我幫你留意緊街上消息！',
      active: true,
      cooldownSec: 0,
    },
    {
      id: 'snpc_informant_ty',
      kind: 'informant',
      name: '青衣老闆娘・蘭姨',
      icon: '🍵',
      x: 4320,
      y: 940,
      vx: 0,
      vy: 0,
      angle: 0,
      walkPhase: 0,
      color: '#f97316',
      bubbleText: '青衣島今日好熱鬧，有冇見到條紋衫？',
      active: true,
      cooldownSec: 0,
    },
    {
      id: 'snpc_traffic_warden',
      kind: 'traffic_warden',
      name: '交通督導員',
      icon: '👮‍♂️',
      x: 1470,
      y: 945,
      vx: 0,
      vy: 0,
      angle: 0,
      walkPhase: 0,
      color: '#854d0e',
      bubbleText: '雙黃線咪亂泊車呀！',
      active: true,
      cooldownSec: 0,
    },
    {
      id: 'snpc_lost_student',
      kind: 'lost_student',
      name: '迷糊學生・樂仔',
      icon: '🎒',
      x: 520,
      y: 440,
      vx: 0,
      vy: 0,
      angle: 0,
      walkPhase: 0,
      color: '#3b82f6',
      bubbleText: '唉呀！我唔見咗學生手冊…',
      active: true,
      cooldownSec: 0,
      itemName: '學生手冊',
    },
    {
      id: 'snpc_riddle_master',
      kind: 'riddle_master',
      name: '書法阿伯・陳師傅',
      icon: '🖌️',
      x: 700,
      y: 1210,
      vx: 0,
      vy: 0,
      angle: 0,
      walkPhase: 0,
      color: '#7c2d12',
      bubbleText: '30 秒成語接龍擂台，敢唔敢挑戰？',
      active: true,
      cooldownSec: 0,
    },
    {
      id: 'snpc_stray_cat',
      kind: 'stray_pet',
      name: '走失花貓',
      icon: '🐱',
      x: 1750,
      y: 790,
      vx: 0,
      vy: 0,
      angle: 0,
      walkPhase: 0,
      color: '#f59e0b',
      bubbleText: '喵～肚餓呀，唔好揸車嚇我…',
      active: true,
      cooldownSec: 0,
      petSpecies: '花貓',
    },
    {
      id: 'snpc_stray_shiba',
      kind: 'stray_pet',
      name: '走失柴犬',
      icon: '🐕',
      x: 4160,
      y: 1220,
      vx: 0,
      vy: 0,
      angle: 0,
      walkPhase: 0,
      color: '#d97706',
      bubbleText: '汪！快啲落車請我食好嘢啦！',
      active: true,
      cooldownSec: 0,
      petSpecies: '柴犬',
    },
    {
      id: 'snpc_stray_monkey',
      kind: 'stray_pet',
      name: '公園小猴',
      icon: '🐒',
      x: 1090,
      y: 1410,
      vx: 0,
      vy: 0,
      angle: 0,
      walkPhase: 0,
      color: '#a16207',
      bubbleText: '吱吱！有冇香甜水果？',
      active: true,
      cooldownSec: 0,
      petSpecies: '公園小猴',
    },
    {
      id: 'snpc_tourist_kt',
      kind: 'tourist',
      name: '觀光攝影師・Ken',
      icon: '📸',
      x: 2560,
      y: 1840,
      vx: 0,
      vy: 0,
      angle: 0,
      walkPhase: 0,
      color: '#06b6d4',
      bubbleText: '可唔可以話我知呢個景點喺邊？',
      active: true,
      cooldownSec: 0,
      targetBuildingId: t.buildingId,
      clue: t.clue,
    },
    {
      id: 'snpc_street_vendor',
      kind: 'street_vendor',
      name: '流動雪糕魚蛋阿叔',
      icon: '🍧',
      x: vendorRoute[0].x,
      y: vendorRoute[0].y,
      vx: 0,
      vy: 0,
      angle: 0,
      walkPhase: 0,
      color: '#ef4444',
      bubbleText: '叮叮～醒神凍檸茶 🪙15 衝刺 10 秒！',
      active: true,
      cooldownSec: 0,
      route: vendorRoute,
      waypointIdx: 0,
      stoppedSec: 0,
    },
    {
      id: 'snpc_road_worker',
      kind: 'road_worker',
      name: '修路工人・強哥',
      icon: '🚧',
      x: 1400,
      y: 1220,
      vx: 0,
      vy: 0,
      angle: 0,
      walkPhase: 0,
      color: '#ea580c',
      bubbleText: '前方維修，請繞道！（工程師／消防可開通）',
      active: true,
      cooldownSec: 0,
      clearedUntil: 0,
    },
    {
      id: 'snpc_cleaner',
      kind: 'cleaner',
      name: '清潔阿姐・英姐',
      icon: '🧹',
      x: 1840,
      y: 520,
      vx: 0,
      vy: 0,
      angle: 0,
      walkPhase: 0,
      color: '#16a34a',
      bubbleText: '掃呀掃～咦，掃到一張字卡！',
      active: true,
      cooldownSec: 0,
    },
    {
      id: 'snpc_tycoon',
      kind: 'tycoon',
      name: '古董富豪・李先生',
      icon: '🎩',
      x: 2540,
      y: 2560,
      vx: 0,
      vy: 0,
      angle: 0,
      walkPhase: 0,
      color: '#1e1b4b',
      bubbleText: '答啱珍藏成語題，重賞 🪙85！',
      active: true,
      cooldownSec: 0,
    },
    {
      id: 'snpc_rival_detective',
      kind: 'rival_detective',
      name: '小偵探對手・阿朗',
      icon: '🧢',
      x: 880,
      y: 780,
      vx: 0,
      vy: 0,
      angle: 0,
      walkPhase: 0,
      color: '#2563eb',
      bubbleText: '限時寶箱係我先搵到！',
      active: true,
      cooldownSec: 0,
    },
  ];
}

export function getDirectionHint(fromX: number, fromY: number, toX: number, toY: number): string {
  const dx = toX - fromX;
  const dy = toY - fromY;
  const ns = Math.abs(dy) > 90 ? (dy < 0 ? '北' : '南') : '';
  const ew = Math.abs(dx) > 90 ? (dx < 0 ? '西' : '東') : '';
  const combined = `${ew}${ns}`;
  return combined || '附近';
}

const parkingTimerByVeh = new Map<string, number>();

export function updateSpecialNpcs(
  npcs: SpecialNpcEntity[],
  dt: number,
  nowMs: number,
  player: PlayerState,
  vehicles: WorldVehicle[],
  env: WorldEnvState,
  parkingAlert: ParkingTicketAlert,
  rivalTreasure: RivalTreasureEvent,
  onRivalStoleChest: () => void,
  onParkingAlertChange: (alert: ParkingTicketAlert) => void
): void {
  const isNight = env.dayTime >= 0.7 || env.dayTime < 0.2;

  for (const npc of npcs) {
    npc.cooldownSec = Math.max(0, npc.cooldownSec - dt);
    if (npc.kind === 'road_worker') {
      npc.active = !npc.clearedUntil || nowMs >= npc.clearedUntil;
    }
    if (npc.kind === 'riddle_master') {
      npc.bubbleText = isNight
        ? '🌙 夜市限定！30 秒猜謎擂台雙倍氣氛！'
        : '30 秒成語接龍擂台，敢唔敢挑戰？';
    }

    // 1. Mobile Street Vendor along curved waterfront road
    if (npc.kind === 'street_vendor' && npc.route && npc.route.length >= 2) {
      if ((npc.stoppedSec ?? 0) > 0) {
        npc.stoppedSec = Math.max(0, (npc.stoppedSec ?? 0) - dt);
      } else {
        const idx = npc.waypointIdx ?? 0;
        const target = npc.route[idx];
        const dx = target.x - npc.x;
        const dy = target.y - npc.y;
        const d = Math.hypot(dx, dy);
        if (d < 16) {
          npc.waypointIdx = (idx + 1) % npc.route.length;
          if (Math.random() < 0.22) npc.stoppedSec = 4.5;
        } else {
          const spd = 62;
          npc.x += (dx / d) * spd * dt;
          npc.y += (dy / d) * spd * dt;
          npc.angle = Math.atan2(dy, dx);
          npc.walkPhase += dt * 4;
        }
      }
      continue;
    }

    // 2. Stray Pets get spooked if player approaches in a car/motorcycle!
    if (npc.kind === 'stray_pet' && npc.active && npc.cooldownSec <= 0) {
      const dist = Math.hypot(player.x - npc.x, player.y - npc.y);
      if (player.drivingVehicleUid && dist < 135) {
        const dx = npc.x - player.x;
        const dy = npc.y - player.y;
        const len = Math.max(1, Math.hypot(dx, dy));
        npc.x = Math.min(5200, Math.max(80, npc.x + (dx / len) * 95 * dt));
        npc.y = Math.min(3050, Math.max(80, npc.y + (dy / len) * 95 * dt));
        npc.walkPhase += dt * 11;
        npc.bubbleText = '呀！架車好大聲，快落車慢慢嚟！';
      } else {
        npc.bubbleText =
          npc.petSpecies === '花貓'
            ? '喵～有冇鮮魚呀？'
            : npc.petSpecies === '柴犬'
              ? '汪！請我食骨頭啦！'
              : '吱吱！有冇香甜香蕉？';
      }
      continue;
    }

    // 3. Rival Detective races toward active street treasure chest
    if (npc.kind === 'rival_detective' && rivalTreasure.active) {
      const dx = rivalTreasure.x - npc.x;
      const dy = rivalTreasure.y - npc.y;
      const d = Math.hypot(dx, dy);
      if (d < 28) {
        rivalTreasure.active = false;
        onRivalStoleChest();
      } else {
        const spd = 82;
        npc.x += (dx / d) * spd * dt;
        npc.y += (dy / d) * spd * dt;
        npc.angle = Math.atan2(dy, dx);
        npc.walkPhase += dt * 8;
        rivalTreasure.rivalX = npc.x;
        rivalTreasure.rivalY = npc.y;
      }
    }
  }

  // 4. Traffic Warden ("派牛肉乾") check on player's parked land vehicles
  let activeViolation: { v: WorldVehicle; zoneName: string } | null = null;
  for (const v of vehicles) {
    if (v.category !== 'land' || v.driverId || Math.abs(v.speed) > 10) {
      parkingTimerByVeh.delete(v.uid);
      continue;
    }
    const zone = NO_PARKING_ZONES.find((z) => Math.hypot(v.x - z.x, v.y - z.y) <= z.r);
    if (!zone) {
      parkingTimerByVeh.delete(v.uid);
      continue;
    }
    const onlyCountNearPlayer = Math.hypot(player.x - v.x, player.y - v.y) < 380;
    if (!onlyCountNearPlayer) continue;
    const prev = parkingTimerByVeh.get(v.uid) ?? 0;
    const next = prev + dt;
    parkingTimerByVeh.set(v.uid, next);
    if (next >= 8.5) {
      activeViolation = { v, zoneName: zone.name };
      break;
    }
  }

  const warden = npcs.find((n) => n.kind === 'traffic_warden');
  if (activeViolation) {
    const nextLeft = parkingAlert.active
      ? Math.max(0, parkingAlert.timeLeftSec - dt)
      : 15;
    if (warden) {
      const dx = activeViolation.v.x - warden.x;
      const dy = activeViolation.v.y - warden.y;
      const d = Math.hypot(dx, dy);
      if (d > 48) {
        warden.x += (dx / d) * 110 * dt;
        warden.y += (dy / d) * 110 * dt;
        warden.walkPhase += dt * 7;
      }
    }
    const nextAlert: ParkingTicketAlert = {
      active: true,
      vehicleUid: activeViolation.v.uid,
      wardenX: warden?.x ?? activeViolation.v.x,
      wardenY: warden?.y ?? activeViolation.v.y,
      timeLeftSec: nextLeft,
      zoneName: activeViolation.zoneName,
    };
    onParkingAlertChange(nextAlert);
  } else if (parkingAlert.active) {
    onParkingAlertChange({
      ...parkingAlert,
      active: false,
      timeLeftSec: 0,
    });
  }
}

export function updatePetCompanion(
  petPos: { x: number; y: number; angle: number; sniffTimer: number; barkTimer: number },
  dt: number,
  player: PlayerState,
  robbers: RobberEntity[],
  collectedRadicalIds: string[],
  activePet: OwnedPetState | null,
  onPetHint: (msg: string) => void
): void {
  if (!activePet) return;
  const followOffset = player.drivingVehicleUid ? 30 : 38;
  const targetX = player.x - Math.cos(player.angle || 0) * followOffset;
  const targetY = player.y - Math.sin(player.angle || 0) * followOffset;
  const alpha = 1 - Math.exp(-9 * dt);
  petPos.x += (targetX - petPos.x) * alpha;
  petPos.y += (targetY - petPos.y) * alpha;
  petPos.angle = Math.atan2(player.y - petPos.y, player.x - petPos.x);

  petPos.barkTimer = Math.max(0, petPos.barkTimer - dt);
  petPos.sniffTimer = Math.max(0, petPos.sniffTimer - dt);

  if (activePet.hasCollar && petPos.barkTimer <= 0) {
    const nearRobber = robbers.find(
      (r) => r.jailedSec <= 0 && Math.hypot(player.x - r.x, player.y - r.y) < 340
    );
    if (nearRobber) {
      petPos.barkTimer = 14;
      const dir = getDirectionHint(player.x, player.y, nearRobber.x, nearRobber.y);
      onPetHint(`🐾 識字項圈警訊！寵物感覺「${dir}方」有條紋衣可疑氣息，小心現金！`);
    }
  }

  if (petPos.sniffTimer <= 0) {
    const nearRad = GOLDEN_RADICALS.find(
      (g) => !collectedRadicalIds.includes(g.id) && Math.hypot(player.x - g.x, player.y - g.y) < 260
    );
    if (nearRad) {
      petPos.sniffTimer = 18;
      const dir = getDirectionHint(player.x, player.y, nearRad.x, nearRad.y);
      onPetHint(`✨ 寵物嗅到「${dir}方」有發光的黃金部首「${nearRad.char}」！`);
    }
  }
}

export function detectStageBPrompt(
  player: PlayerState,
  specialNpcs: SpecialNpcEntity[],
  env: WorldEnvState,
  parkingAlert: ParkingTicketAlert,
  rivalTreasure: RivalTreasureEvent
): import('../types/game').NearbyPrompt | null {
  if (parkingAlert.active && Math.hypot(player.x - parkingAlert.wardenX, player.y - parkingAlert.wardenY) < 160) {
    return {
      kind: 'special_npc',
      targetId: 'snpc_traffic_warden',
      label: `🚨 向交通督導員答題求情免罰單！（${Math.ceil(parkingAlert.timeLeftSec)}s）`,
      sublabel: '按空白鍵挑戰交通安全中文題',
    };
  }

  if (rivalTreasure.active && Math.hypot(player.x - rivalTreasure.x, player.y - rivalTreasure.y) < 62) {
    return {
      kind: 'rival_chest',
      targetId: 'rival_chest',
      label: `💎 搶先開啟「${rivalTreasure.label}」！`,
      sublabel: '比小偵探對手阿朗更快按空白鍵！',
    };
  }

  for (const rc of env.rainCards) {
    if (!rc.collected && Math.hypot(player.x - rc.x, player.y - rc.y) < 52) {
      return {
        kind: 'rain_card',
        targetId: rc.id,
        label: `🌧️ 撿起雨天限定字卡「${rc.word}」`,
        sublabel: '按空白鍵收集 +28 🪙',
      };
    }
  }

  for (const fi of env.festivalItems) {
    if (!fi.collected && Math.hypot(player.x - fi.x, player.y - fi.y) < 56) {
      return {
        kind: 'festival_item',
        targetId: fi.id,
        label: `${fi.icon} 互動節日彩蛋「${fi.label}」`,
        sublabel: '按空白鍵領取節日驚喜',
      };
    }
  }

  for (const npc of specialNpcs) {
    if (!npc.active) continue;
    const dist = Math.hypot(player.x - npc.x, player.y - npc.y);
    if (npc.kind === 'stray_pet' && player.drivingVehicleUid) continue; // Must dismount!
    if (npc.kind === 'road_worker' && dist < 68) {
      return {
        kind: 'roadwork',
        targetId: npc.id,
        label: `🚧 ${npc.name}（前方修路）`,
        sublabel: '工程師／消防員可按空白鍵快速開通賺獎金！',
      };
    }
    if (npc.kind === 'traffic_warden' && !parkingAlert.active) continue;
    if (npc.kind === 'rival_detective') continue;
    if (dist < 62 && npc.cooldownSec <= 0) {
      return {
        kind: 'special_npc',
        targetId: npc.id,
        label: `${npc.icon} ${npc.name}`,
        sublabel: npc.bubbleText ?? '按空白鍵互動',
      };
    }
  }
  return null;
}
