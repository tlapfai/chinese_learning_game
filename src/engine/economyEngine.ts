import { CAREERS } from '../data/careers';
import type {
  CareerId,
  FactionId,
  GameState,
  MissionCompletionSummary,
  MissionType,
} from '../types/game';

export function getBankInterestRate(career: CareerId): number {
  if (career === 'banker') return 0.08;
  if (career === 'pilot') return 0.07;
  return 0.05;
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

export function resolveRewardCompletion(
  prevState: GameState,
  title: string,
  missionType: MissionType | 'quiz' | 'arrest' | 'sidejob' | 'event',
  baseCoins: number,
  starsEarned: number,
  missionId?: string,
  bonusNote?: string
): { nextState: GameState; summary: MissionCompletionSummary } {
  const careerBonus = getCareerClearBonus(prevState.career, missionType, baseCoins);
  const coinsEarned = baseCoins + careerBonus;

  const nextStars = prevState.stars + starsEarned;
  const nextHonorLevel = computeHonorLevel(nextStars);
  const nextCoins = prevState.coins + coinsEarned;
  const nextTotalClears = prevState.totalClears + 1;
  const nextArrestCount =
    missionType === 'arrest' ? prevState.arrestCount + 1 : prevState.arrestCount;
  const nextStamina = Math.max(10, Math.round(prevState.stamina - 4));

  const rate = getBankInterestRate(prevState.career);
  const interestRatePct = Math.round(rate * 100);
  let nextBankBalance = prevState.bankBalance;
  let nextBankLog = [...prevState.bankLog];
  let interestEarned = 0;

  if (nextBankBalance > 0) {
    interestEarned = Math.max(1, Math.round(nextBankBalance * rate));
    nextBankBalance += interestEarned;
    nextBankLog = [
      `+${interestEarned} 利息（${interestRatePct}%）→ 結餘 ${nextBankBalance}`,
      ...nextBankLog,
    ].slice(0, 15);
  }

  const newlyUnlockedCareer =
    CAREERS.find((c) => c.reqClears === nextTotalClears) ?? null;

  const nextCompleted =
    missionId && !prevState.completedMissionIds.includes(missionId)
      ? [...prevState.completedMissionIds, missionId]
      : prevState.completedMissionIds;

  const careerLabel =
    careerBonus > 0
      ? `制服加成 +${careerBonus} 🪙${bonusNote ? ` · ${bonusNote}` : ''}`
      : bonusNote;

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
