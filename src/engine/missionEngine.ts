import { CITY_BUILDINGS, DISTRICTS, getBuildingById } from '../data/cityMap';
import {
  DELIVERY_TEMPLATES,
  RADICAL_HUNT_TEMPLATES,
  TAXI_CLUE_TEMPLATES,
  TYPO_TEMPLATES,
} from '../data/missions';
import type {
  ActiveMission,
  DistrictId,
  GradeLevel,
  MissionType,
  QuizQuestion,
  ScatteredPart,
  TypoTarget,
} from '../types/game';
import { QUIZ_BANKS, shuffle } from './quizEngine';

const DISTRICT_PART_SPOTS: Record<DistrictId, { x: number; y: number }[]> = {
  campus: [
    { x: 250, y: 430 },
    { x: 560, y: 455 },
    { x: 890, y: 450 },
    { x: 1210, y: 425 },
    { x: 280, y: 840 },
    { x: 960, y: 865 },
  ],
  market: [
    { x: 1580, y: 435 },
    { x: 1900, y: 455 },
    { x: 2230, y: 445 },
    { x: 2550, y: 440 },
    { x: 1620, y: 840 },
    { x: 2220, y: 845 },
  ],
  park: [
    { x: 260, y: 1320 },
    { x: 580, y: 1200 },
    { x: 560, y: 1620 },
    { x: 560, y: 1790 },
    { x: 940, y: 1765 },
    { x: 1240, y: 1620 },
  ],
  civic: [
    { x: 1580, y: 1310 },
    { x: 1860, y: 1320 },
    { x: 2240, y: 1315 },
    { x: 1865, y: 1790 },
    { x: 2240, y: 1790 },
    { x: 2540, y: 1790 },
  ],
  ocean: [
    { x: 2845, y: 475 },
    { x: 4060, y: 840 },
    { x: 4460, y: 980 },
    { x: 4860, y: 1120 },
    { x: 4520, y: 1420 },
    { x: 5820, y: 2850 },
  ],
  hk_island: [
    { x: 1740, y: 2390 },
    { x: 2050, y: 2450 },
    { x: 2360, y: 2400 },
    { x: 2200, y: 2840 },
    { x: 2560, y: 2880 },
    { x: 2740, y: 2520 },
  ],
  country_park: [
    { x: 200, y: 2240 },
    { x: 540, y: 2260 },
    { x: 960, y: 2590 },
    { x: 420, y: 2900 },
    { x: 860, y: 2860 },
    { x: 1160, y: 2300 },
  ],
  new_territories: [
    { x: 6120, y: 920 },
    { x: 6680, y: 880 },
    { x: 7240, y: 840 },
    { x: 7780, y: 1080 },
    { x: 6560, y: 1440 },
    { x: 7340, y: 1460 },
  ],
  macau: [
    { x: 9920, y: 1420 },
    { x: 10540, y: 1320 },
    { x: 11120, y: 1620 },
    { x: 10180, y: 3620 },
    { x: 10880, y: 3620 },
    { x: 11260, y: 4160 },
  ],
};

let missionCounter = 1;

function pickByGrade<T extends { grade: GradeLevel[] }>(
  pool: T[],
  grade: GradeLevel
): T[] {
  const matched = pool.filter((item) => item.grade.includes(grade));
  return matched.length > 0 ? matched : pool;
}

export function createSpatialMission(
  type: MissionType,
  grade: GradeLevel,
  giverName: string,
  giverIcon: string,
  isEmergencyPhone = false,
  preferSeaDelivery = false
): ActiveMission {
  const uid = `m_${Date.now()}_${missionCounter++}`;
  const bonusCoins = isEmergencyPhone ? 14 : 0;
  const gradeBonus = grade === 'high' ? 10 : grade === 'mid' ? 5 : 0;

  if (type === 'delivery') {
    let candidates = pickByGrade(DELIVERY_TEMPLATES, grade);
    if (preferSeaDelivery) {
      const seaOnly = candidates.filter((t) => t.seaRoute || t.macauCrossSea);
      if (seaOnly.length > 0) candidates = seaOnly;
    }
    const tpl = shuffle(candidates)[0];
    const timeLimit = grade === 'high' ? Math.max(85, tpl.timeSec - 15) : tpl.timeSec;
    const prefix = tpl.macauCrossSea
      ? '🌉 港澳跨海高薪急件'
      : tpl.seaRoute
        ? '🚤 海陸限時快遞'
        : isEmergencyPhone
          ? '☎️ 緊急電話快遞'
          : '📦 海陸限時快遞';
    const baseDeliveryCoins = tpl.macauCrossSea ? 88 : tpl.seaRoute ? 40 : 28;
    return {
      id: uid,
      type: 'delivery',
      grade,
      title: `${prefix}：送達「${tpl.targetName}」`,
      brief: `請把「${tpl.item}」在限時內送到「${tpl.districtName}」的「${tpl.targetName}」！${
        tpl.macauCrossSea
          ? '可開車經「港珠澳大橋」、搭「港澳高速客輪」或自駕快艇直達（高薪 3 倍報酬！）'
          : tpl.seaRoute
            ? '請步行至海濱碼頭登船或過跨海大橋前往！'
            : '走路、騎單車、開車或搭巴士都可以喔！'
      }`,
      speakBrief: `接到快遞任務！請把${tpl.item}，送到${tpl.targetName}！`,
      giverName,
      giverIcon,
      rewardCoins: baseDeliveryCoins + bonusCoins + gradeBonus,
      rewardStars: tpl.macauCrossSea ? 3 : tpl.seaRoute || isEmergencyPhone ? 2 : 1,
      timeLimitSec: timeLimit,
      timeLeftSec: timeLimit,
      targetBuildingId: tpl.targetBuildingId,
      itemName: tpl.item,
    };
  }

  if (type === 'radical_hunt') {
    const candidates = pickByGrade(RADICAL_HUNT_TEMPLATES, grade);
    const tpl = shuffle(candidates)[0];
    const distName = DISTRICTS[tpl.district].name;
    const returnBld = getBuildingById(tpl.returnBuildingId) ?? CITY_BUILDINGS[0];

    const spots = shuffle(DISTRICT_PART_SPOTS[tpl.district]).slice(0, 4);
    const rawParts: { char: string; isTarget: boolean }[] = shuffle([
      { char: tpl.parts[0], isTarget: true },
      { char: tpl.parts[1], isTarget: true },
      { char: tpl.decoys[0], isTarget: false },
      { char: tpl.decoys[1], isTarget: false },
    ]);

    const scatteredParts: ScatteredPart[] = rawParts.map((p, i) => ({
      id: `part_${uid}_${i}`,
      char: p.char,
      isTarget: p.isTarget,
      collected: false,
      x: spots[i].x,
      y: spots[i].y,
    }));

    return {
      id: uid,
      type: 'radical_hunt',
      grade,
      title: `🧩 找字拼裝：修復「${tpl.targetChar}」字招牌`,
      brief: `大風吹散了「${tpl.signContext}」的「${tpl.targetChar}」字！請到「${distName}」街頭撿起正確的 2 個部首零件，帶回「${returnBld.name}」組裝修復！`,
      speakBrief: `招牌嘅${tpl.targetChar}字被風吹散咗！請去${distName}搵返兩個正確嘅部首零件，帶返${returnBld.name}拼裝！`,
      giverName,
      giverIcon,
      rewardCoins: 32 + bonusCoins + gradeBonus,
      rewardStars: 2,
      radicalTargetChar: tpl.targetChar,
      radicalRequired: tpl.parts,
      radicalExplain: tpl.explain,
      radicalReturnBuildingId: returnBld.id,
      scatteredParts,
      readyToAssemble: false,
    };
  }

  if (type === 'taxi_clue') {
    const candidates = pickByGrade(TAXI_CLUE_TEMPLATES, grade);
    const tpl = shuffle(candidates)[0];
    return {
      id: uid,
      type: 'taxi_clue',
      grade,
      title: `🚕 載客猜謎：送${tpl.passengerName}去目的地`,
      brief: `${tpl.passengerName}上車說：「${tpl.clue}」請開車（或步行帶領）送乘客到正確招牌的建築物！`,
      speakBrief: `乘客${tpl.passengerName}話：${tpl.clue}。請帶佢去啱嘅地方啦！`,
      giverName: tpl.passengerName,
      giverIcon: '🚕',
      rewardCoins: 30 + bonusCoins + gradeBonus,
      rewardStars: 2,
      targetBuildingId: tpl.targetBuildingId,
      passengerClue: tpl.clue,
      passengerPickedUp: true,
    };
  }

  // typo_patrol
  const candidates = pickByGrade(TYPO_TEMPLATES, grade);
  const count = grade === 'high' ? 3 : 2;
  const picked = shuffle(candidates).slice(0, Math.min(count, candidates.length));
  const typoTargets: TypoTarget[] = picked.map((t) => ({
    buildingId: t.buildingId,
    originalSign: t.originalSign,
    corruptedSign: t.corruptedSign,
    wrongChar: t.wrongChar,
    correctChar: t.correctChar,
    distractors: t.distractors,
    hint: t.hint,
    fixed: false,
  }));

  const shopList = typoTargets
    .map((t) => {
      const b = getBuildingById(t.buildingId);
      return b ? DISTRICTS[b.district].shortName : '';
    })
    .filter(Boolean);
  const uniqueDistricts = Array.from(new Set(shopList)).join('、');

  return {
    id: uid,
    type: 'typo_patrol',
    grade,
    title: `🔍 錯別字巡邏：修復 ${typoTargets.length} 個錯誤招牌`,
    brief: `調皮的「錯字小精靈」把【${uniqueDistricts}】的 ${typoTargets.length} 家店招牌改成了錯別字！請在城市中巡邏找出發紫光的異常招牌並將它們修好！`,
    speakBrief: `錯字小精靈改錯咗${uniqueDistricts}嘅${typoTargets.length}個招牌！快啲去巡邏搵出錯別字並修好佢啦！`,
    giverName,
    giverIcon,
    rewardCoins: 34 + bonusCoins + gradeBonus,
    rewardStars: 2,
    typoTargets,
  };
}

/**
 * Picks a zero-emoji Traditional Chinese challenge question tailored to grade level
 * when a Police-uniformed player catches one of the 2 city robbers!
 */
export function buildArrestQuestion(grade: GradeLevel): QuizQuestion {
  const prefix = grade === 'low' ? 'p1_' : grade === 'mid' ? 'p2_' : 'p3_';
  const keys = Object.keys(QUIZ_BANKS).filter((k) => k.startsWith(prefix));
  const pool = keys.flatMap((k) => QUIZ_BANKS[k]);
  const chosen = shuffle(pool)[0];
  return {
    ...chosen,
    options: shuffle(chosen.options),
  };
}

export function getMissionGuideTarget(
  mission: ActiveMission | null,
  playerX: number,
  playerY: number
): { x: number; y: number; label: string } | null {
  if (!mission) return null;

  if (mission.type === 'delivery' || mission.type === 'taxi_clue') {
    const b = mission.targetBuildingId ? getBuildingById(mission.targetBuildingId) : undefined;
    if (!b) return null;
    return {
      x: b.doorX,
      y: b.doorY,
      label: mission.type === 'taxi_clue' ? '乘客目的地' : b.shortSign,
    };
  }

  if (mission.type === 'radical_hunt') {
    const remainingTargets = (mission.scatteredParts || []).filter(
      (p) => p.isTarget && !p.collected
    );
    if (remainingTargets.length > 0) {
      remainingTargets.sort(
        (a, b) => Math.hypot(a.x - playerX, a.y - playerY) - Math.hypot(b.x - playerX, b.y - playerY)
      );
      return {
        x: remainingTargets[0].x,
        y: remainingTargets[0].y,
        label: '部首零件',
      };
    }
    const ret = mission.radicalReturnBuildingId
      ? getBuildingById(mission.radicalReturnBuildingId)
      : undefined;
    if (ret) return { x: ret.doorX, y: ret.doorY, label: `交回${ret.shortSign}` };
  }

  if (mission.type === 'typo_patrol') {
    const unfixed = (mission.typoTargets || []).filter((t) => !t.fixed);
    if (unfixed.length > 0) {
      const sorted = unfixed
        .map((t) => getBuildingById(t.buildingId))
        .filter((b): b is NonNullable<typeof b> => Boolean(b))
        .sort(
          (a, b) =>
            Math.hypot(a.doorX - playerX, a.doorY - playerY) -
            Math.hypot(b.doorX - playerX, b.doorY - playerY)
        );
      if (sorted[0]) {
        return { x: sorted[0].doorX, y: sorted[0].doorY, label: '異常招牌' };
      }
    }
  }

  return null;
}
