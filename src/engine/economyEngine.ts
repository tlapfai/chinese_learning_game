import { CAREERS } from '../data/careers';
import { WORLD_NPCS } from '../data/worlds';
import type { CareerId, GameState, MissionCompletionSummary } from '../types/game';
import { shuffle } from './quizEngine';

export function getBankInterestRate(career: CareerId): number {
  if (career === 'banker') return 0.08;
  if (career === 'pilot') return 0.07;
  return 0.05;
}

export function getCareerClearBonus(career: CareerId): number {
  if (career === 'librarian') return 10;
  if (career === 'pilot') return 8;
  if (career === 'chef') return 4;
  return 0;
}

export function canClaimFreeBiscuit(state: GameState): boolean {
  return state.coins < 8 && state.bankBalance < 8 && state.stamina < 25;
}

export interface MissionOutcome {
  nextState: GameState;
  summary: MissionCompletionSummary;
}

/**
 * Resolves stage clear rewards (+50% perfect bonus), 5%/7%/8% compound bank interest,
 * career unlock detection, and hidden post-stage random events:
 * - 15% accident destroying 1..min(3, completedInWorld) stages (capped at 1 for Firefighter)
 * - 10% full cash robbery (Police recovers half)
 * - 10% half cash robbery (Police recovers half of loss)
 * - 10% lucky double cash
 * Bank balance is always 100% protected.
 */
export function resolveMissionCompletion(
  prevState: GameState,
  missionId: string | null,
  title: string,
  isPerfect: boolean
): MissionOutcome {
  const baseCoins = 24;
  const perfectBonus = isPerfect ? Math.round(baseCoins * 0.5) : 0;
  const careerBonus = getCareerClearBonus(prevState.career);
  const totalCoinsWon = baseCoins + perfectBonus + careerBonus;
  const starsEarned = 2;

  let nextCoins = prevState.coins + totalCoinsWon;
  const nextStars = prevState.stars + starsEarned;
  const nextStamina = Math.max(0, Math.round(prevState.stamina - 8));
  const nextTotalClears = prevState.totalClears + 1;

  let nextCompleted = [...prevState.completedMissions];
  if (missionId && !nextCompleted.includes(missionId)) {
    nextCompleted.push(missionId);
  }

  // Compound Bank Interest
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

  // Hidden 15% Accident Event (gracefully handles < 3 completed missions in current world)
  let accidentEvent: MissionCompletionSummary['accidentEvent'] = null;
  const worldDoneNpcs = WORLD_NPCS[prevState.currentWorld].filter((n) =>
    nextCompleted.includes(n.id)
  );
  if (worldDoneNpcs.length > 0 && Math.random() < 0.15) {
    const maxBreak =
      prevState.career === 'firefighter' ? 1 : Math.min(3, worldDoneNpcs.length);
    const breakCount = Math.floor(Math.random() * maxBreak) + 1;
    const hitNpcs = shuffle(worldDoneNpcs).slice(0, breakCount);
    const hitIds = new Set(hitNpcs.map((n) => n.id));
    nextCompleted = nextCompleted.filter((id) => !hitIds.has(id));

    const accTypes = ['突發火燭', '全區大停電', '突發八號風球', '神秘怪獸搗亂'];
    const pickedAcc = accTypes[Math.floor(Math.random() * accTypes.length)];
    const affectedLabels = hitNpcs.map((n) => n.label);
    accidentEvent = {
      type: pickedAcc,
      affectedLabels,
      message: `🚨 突發意外（${pickedAcc}）：本世界「${affectedLabels.join('、')}」遭到破壞，需要重新挑戰修復！（星星、金幣與銀行存款完全保留）`,
    };
  }

  // Hidden Cash Events (10% full robbery, 10% half robbery, 10% lucky double; bank is safe)
  let cashEvent: MissionCompletionSummary['cashEvent'] = null;
  const roll = Math.random();
  if (roll < 0.1 && nextCoins > 0) {
    if (prevState.career === 'police') {
      const lost = Math.floor(nextCoins / 2);
      nextCoins -= lost;
      cashEvent = {
        kind: 'rob_all',
        message: `🥷 遇上街頭劫案！幸好你係香港警探即時追回一半，最終只損失 🪙 ${lost}（銀行存款完全安全！）`,
      };
    } else {
      const lost = nextCoins;
      nextCoins = 0;
      cashEvent = {
        kind: 'rob_all',
        message: `🥷 遇上街頭搶劫！身上現金 🪙 ${lost} 全部被搶走！（記得多把金幣存入香港偵探銀行保障安全！）`,
      };
    }
  } else if (roll < 0.2 && nextCoins > 0) {
    let lost = Math.ceil(nextCoins / 2);
    if (prevState.career === 'police') lost = Math.floor(lost / 2);
    nextCoins = Math.max(0, nextCoins - lost);
    cashEvent = {
      kind: 'rob_half',
      message: `🥷 遇上扒手搶劫！身上現金被搶走 🪙 ${lost}${
        prevState.career === 'police' ? '（警探技能已即時追回一半！）' : '！（銀行存款完全不受影響）'
      }`,
    };
  } else if (roll < 0.3 && nextCoins > 0) {
    const gain = nextCoins;
    nextCoins += gain;
    cashEvent = {
      kind: 'lucky_double',
      message: `🍀 超級幸運事件！你抽中香港大抽獎，身上現金瞬間翻倍（額外獲得 +${gain} 🪙）！`,
    };
  }

  const newlyUnlockedCareer =
    CAREERS.find((c) => c.reqClears === nextTotalClears) ?? null;

  const nextState: GameState = {
    ...prevState,
    stars: nextStars,
    coins: nextCoins,
    bankBalance: nextBankBalance,
    bankLog: nextBankLog,
    stamina: nextStamina,
    totalClears: nextTotalClears,
    completedMissions: nextCompleted,
  };

  return {
    nextState,
    summary: {
      missionId,
      title,
      isPerfect,
      starsEarned,
      baseCoins,
      perfectBonus,
      careerBonus,
      totalCoinsWon,
      interestEarned,
      interestRatePct,
      newlyUnlockedCareer,
      accidentEvent,
      cashEvent,
    },
  };
}
