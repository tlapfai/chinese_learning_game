import { CAREERS } from '../data/careers';
import type {
  CareerId,
  FactionId,
  GameState,
  MissionCompletionSummary,
  MissionType,
} from '../types/game';

export const BANK_ANNUAL_RATE = 0.07;

export function getBankInterestRate(_career?: CareerId): number {
  return BANK_ANNUAL_RATE;
}

export function getCareerClearBonus(
  career: CareerId,
  missionType: MissionType | 'quiz' | 'arrest' | 'sidejob' | 'event',
  baseCoins: number
): number {
  let bonus = 0;
  if (career === 'librarian') bonus += 10;
  if (career === 'pilot') bonus += 8;
  if (career === 'chef') bonus += 4;
  if (career === 'postman' && (missionType === 'delivery' || missionType === 'event')) {
    bonus += Math.round(baseCoins * 0.3);
  }
  if (career === 'detective' && (missionType === 'typo_patrol' || missionType === 'radical_hunt')) {
    bonus += Math.round(baseCoins * 0.2);
  }
  if (career === 'firefighter' && missionType === 'sidejob') {
    bonus += Math.round(baseCoins * 0.3);
  }
  return bonus;
}

/**
 * Returns a price multiplier based on friendly faction reputation (0..100).
 * >= 70 rep: 25% off (0.75); >= 35 rep: 15% off (0.85); else 1.0
 */
export function getFactionDiscountMultiplier(
  factionRep: Record<FactionId, number>,
  factionId?: FactionId
): number {
  if (!factionId) return 1;
  const rep = factionRep[factionId] ?? 0;
  if (rep >= 70) return 0.75;
  if (rep >= 35) return 0.85;
  return 1;
}

export function computeHonorLevel(totalStars: number): number {
  if (totalStars >= 15) return 5;
  if (totalStars >= 10) return 4;
  if (totalStars >= 6) return 3;
  if (totalStars >= 3) return 2;
  return 1;
}

export function canClaimFreeBiscuit(state: GameState): boolean {
  return state.coins < 8 && state.bankBalance < 8 && state.stamina < 25;
}

export const CAREER_EXP_THRESHOLDS = [0, 3, 7, 13, 20] as const;

export function getCareerMasteryLevel(exp = 0): 1 | 2 | 3 | 4 | 5 {
  if (exp >= 20) return 5;
  if (exp >= 13) return 4;
  if (exp >= 7) return 3;
  if (exp >= 3) return 2;
  return 1;
}

export function getCareerNextThreshold(exp = 0): number {
  for (const t of CAREER_EXP_THRESHOLDS) {
    if (exp < t) return t;
  }
  return 20;
}

export function getSchoolQuizMultiplier(schoolStage = 0): number {
  if (schoolStage >= 3) return 1.5;
  if (schoolStage === 2) return 1.3;
  if (schoolStage === 1) return 1.15;
  return 1.0;
}

export type DawnBankEvent =
  | { kind: 'none' }
  | { kind: 'interest'; credited: number; exactDaily: number; carriedFrac: number; balance: number }
  | { kind: 'cyber_attack'; pendingLost: number; remaining: number; bankBalance: number }
  | { kind: 'collapse'; pendingLost: number; remaining: number; wipedAll: boolean; bankBalance: number };

/**
 * Triggered every in-game morning when transitioning to daytime:
 * 1. Resets daily skip-pass purchase limit (max 3/day).
 * 2. Evaluates bank risk events (Cyber Attack / Bank Collapse) — returns pending crisis so player
 *    can answer 1 Traditional Chinese question to prevent loss!
 * 3. Otherwise pays exact daily interest = bankBalance * 7% * (1 / 365) with fractional carry.
 */
export function processDawnBankEvents(
  prevState: GameState,
  riskRoll?: number,
  severityRoll?: number
): { nextState: GameState; event: DawnBankEvent } {
  const baseReset: GameState = {
    ...prevState,
    skipPassBoughtToday: 0,
  };

  if (prevState.bankBalance <= 0) {
    return { nextState: baseReset, event: { kind: 'none' } };
  }

  const r = riskRoll ?? Math.random();
  const sev = severityRoll ?? Math.random();

  // 0.5% chance of sudden bank collapse (risk losing 75% - 100% unless player passes Chinese rescue quiz!)
  if (r < 0.005) {
    const lossRatio = sev < 0.5 ? 1.0 : 0.75 + sev * 0.25;
    const pendingLost = Math.min(
      prevState.bankBalance,
      Math.max(1, Math.round(prevState.bankBalance * lossRatio))
    );
    const remaining = Math.max(0, prevState.bankBalance - pendingLost);
    const wipedAll = remaining === 0;
    return {
      nextState: baseReset,
      event: {
        kind: 'collapse',
        pendingLost,
        remaining,
        wipedAll,
        bankBalance: prevState.bankBalance,
      },
    };
  }

  // 1.5% chance of Cyber Attack (risk losing 20% - 45% unless player passes Chinese rescue quiz!)
  if (r < 0.02) {
    const lossRatio = 0.2 + sev * 0.25;
    const pendingLost = Math.min(
      prevState.bankBalance,
      Math.max(1, Math.round(prevState.bankBalance * lossRatio))
    );
    const remaining = Math.max(0, prevState.bankBalance - pendingLost);
    return {
      nextState: baseReset,
      event: {
        kind: 'cyber_attack',
        pendingLost,
        remaining,
        bankBalance: prevState.bankBalance,
      },
    };
  }

  // Normal Dawn: Annual 7% interest paid daily = deposit * 7% * (1 / 365)
  const exactDaily = prevState.bankBalance * BANK_ANNUAL_RATE * (1 / 365);
  const totalAcc = (prevState.bankInterestFrac ?? 0) + exactDaily;
  const credited = Math.floor(totalAcc);
  const carriedFrac = totalAcc - credited;
  const nextBalance = prevState.bankBalance + credited;
  const nextLog =
    credited > 0
      ? [
          `+${credited} 每日利息（年利率 7% × 1/365）→ 結餘 ${nextBalance}`,
          ...prevState.bankLog,
        ].slice(0, 15)
      : prevState.bankLog;

  return {
    nextState: {
      ...baseReset,
      bankBalance: nextBalance,
      bankInterestFrac: carriedFrac,
      bankLog: nextLog,
    },
    event: {
      kind: 'interest',
      credited,
      exactDaily,
      carriedFrac,
      balance: nextBalance,
    },
  };
}

/**
 * Resolves a Bank Cyber Attack or Collapse crisis after the player answers the Chinese rescue quiz:
 * - saved === true: ZERO deposit loss! Logs successful defense.
 * - saved === false: Deducts pendingLost from bankBalance and logs the loss.
 */
export function resolveBankCrisisOutcome(
  prevState: GameState,
  crisisKind: 'cyber_attack' | 'collapse',
  pendingLost: number,
  saved: boolean
): GameState {
  const label = crisisKind === 'cyber_attack' ? '駭客網絡攻擊' : '銀行倒閉危機';
  if (saved) {
    const logMsg = `🛡️ 答題成功攔截「${label}」！免受損失，全額保住存款 🪙 ${prevState.bankBalance}`;
    return {
      ...prevState,
      bankLog: [logMsg, ...prevState.bankLog].slice(0, 15),
    };
  }
  const actualLost = Math.min(prevState.bankBalance, Math.max(0, pendingLost));
  const remaining = Math.max(0, prevState.bankBalance - actualLost);
  const wipedAll = remaining === 0;
  const logMsg =
    crisisKind === 'collapse'
      ? wipedAll
        ? `💥 銀行倒閉危機防護失敗！失去全部存款 🪙 ${actualLost} → 結餘 0`
        : `💥 銀行倒閉危機防護失敗！損失 🪙 ${actualLost} → 結餘 ${remaining}`
      : `💻 駭客網絡攻擊防護失敗！損失 🪙 ${actualLost} → 結餘 ${remaining}`;
  return {
    ...prevState,
    bankBalance: remaining,
    bankInterestFrac: wipedAll ? 0 : prevState.bankInterestFrac ?? 0,
    bankLog: [logMsg, ...prevState.bankLog].slice(0, 15),
  };
}

export function resolveRewardCompletion(
  prevState: GameState,
  title: string,
  missionType: MissionType | 'quiz' | 'arrest' | 'sidejob' | 'event',
  baseCoins: number,
  starsEarned: number,
  missionId?: string,
  bonusNote?: string,
  weatherMultiplier = 1
): { nextState: GameState; summary: MissionCompletionSummary } {
  const curExp = prevState.careerExp?.[prevState.career] ?? 0;
  const masteryLv = getCareerMasteryLevel(curExp);
  const rawCareerBonus = getCareerClearBonus(prevState.career, missionType, baseCoins);
  const careerBonus = Math.round(rawCareerBonus * (1 + (masteryLv - 1) * 0.08));
  const luxuryPrisonBonus =
    missionType === 'arrest' && prevState.civicProjects?.includes('civic_luxury_prison') ? 20 : 0;

  // Job Anti-Theft Rebalance: Police earn prime money from arrests, slightly less on regular errands
  const policeRegularScale =
    prevState.career === 'police' && missionType !== 'arrest' ? 0.78 : 1;

  // Alma Mater expansion permanent quiz/mission coin multiplier
  const schoolMult = getSchoolQuizMultiplier(prevState.schoolStage ?? 0);

  const effectiveBase =
    missionType === 'delivery'
      ? Math.round(baseCoins * weatherMultiplier * policeRegularScale)
      : Math.round(baseCoins * policeRegularScale);
  const rawEarned = effectiveBase + careerBonus + luxuryPrisonBonus;
  const coinsEarned = Math.round(rawEarned * schoolMult);
  const schoolBonusCoins = Math.max(0, coinsEarned - rawEarned);

  const isMatchingJob =
    (prevState.career === 'police' && missionType === 'arrest') ||
    (prevState.career === 'detective' && (missionType === 'typo_patrol' || missionType === 'radical_hunt')) ||
    (prevState.career === 'postman' && (missionType === 'delivery' || missionType === 'event')) ||
    (prevState.career === 'firefighter' && missionType === 'sidejob') ||
    (prevState.career === 'chef' && missionType === 'sidejob') ||
    (prevState.career === 'doctor' && missionType === 'sidejob') ||
    (prevState.career === 'pilot' && missionType === 'delivery') ||
    (prevState.career === 'engineer' && missionType === 'event');
  const expGain = isMatchingJob ? 2 : 1;
  const nextExp = curExp + expGain;
  const nextLv = getCareerMasteryLevel(nextExp);
  const nextCareerExp = { ...(prevState.careerExp ?? {}), [prevState.career]: nextExp };

  const nextStars = prevState.stars + starsEarned;
  const nextHonorLevel = computeHonorLevel(nextStars);

  // Postman anti-theft perk: 50% of mission earnings auto-deposited straight into Hong Kong Bank!
  const autoBanked = prevState.career === 'postman' ? Math.floor(coinsEarned * 0.5) : 0;
  const cashPortion = coinsEarned - autoBanked;

  const nextCoins = prevState.coins + cashPortion;
  const nextTotalClears = prevState.totalClears + 1;
  const nextArrestCount =
    missionType === 'arrest' ? prevState.arrestCount + 1 : prevState.arrestCount;
  const nextStamina = Math.max(10, Math.round(prevState.stamina - (prevState.career === 'doctor' ? 2 : 4)));

  const interestRatePct = Math.round(BANK_ANNUAL_RATE * 100);
  const nextBankBalance = prevState.bankBalance + autoBanked;
  let nextBankLog = [...prevState.bankLog];
  const interestEarned = 0; // Bank interest is now paid daily at dawn (7% annual / 365)!

  if (autoBanked > 0) {
    nextBankLog = [
      `+${autoBanked} 郵差自動入帳（防盜 50%）→ 結餘 ${nextBankBalance}`,
      ...nextBankLog,
    ].slice(0, 15);
  }

  const newlyUnlockedCareer =
    CAREERS.find((c) => c.reqClears === nextTotalClears) ?? null;

  const nextCompleted =
    missionId && !prevState.completedMissionIds.includes(missionId)
      ? [...prevState.completedMissionIds, missionId]
      : prevState.completedMissionIds;

  const notes: string[] = [];
  if (careerBonus > 0) notes.push(`Lv.${masteryLv} 制服加成 +${careerBonus} 🪙`);
  if (schoolBonusCoins > 0) {
    notes.push(`母校擴建加成 +${Math.round((schoolMult - 1) * 100)}% (+${schoolBonusCoins} 🪙)`);
  }
  if (autoBanked > 0) notes.push(`📮 郵差防盜：${autoBanked} 🪙 已自動直存銀行！`);
  if (luxuryPrisonBonus > 0) notes.push(`豪華監倉獎勵 +${luxuryPrisonBonus} 🪙`);
  if (weatherMultiplier > 1 && missionType === 'delivery') notes.push('三號風球 2×快遞小費！');
  if (nextLv > masteryLv) notes.push(`🎖️ 職業熟練度升至 Lv.${nextLv}！`);
  if (bonusNote) notes.push(bonusNote);
  const careerLabel = notes.length > 0 ? notes.join(' · ') : undefined;

  const nextState: GameState = {
    ...prevState,
    stars: nextStars,
    honorLevel: nextHonorLevel,
    coins: nextCoins,
    bankBalance: nextBankBalance,
    bankLog: nextBankLog,
    stamina: nextStamina,
    totalClears: nextTotalClears,
    arrestCount: nextArrestCount,
    careerExp: nextCareerExp,
    completedMissionIds: nextCompleted,
  };

  return {
    nextState,
    summary: {
      title,
      missionType,
      starsEarned,
      coinsEarned,
      interestEarned,
      interestRatePct,
      honorLevel: nextHonorLevel,
      newlyUnlockedCareer,
      bonusNote: careerLabel,
    },
  };
}
