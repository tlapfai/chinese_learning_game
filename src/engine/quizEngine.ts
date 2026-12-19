import { FLAGS_POOL, HK_FUN_RAW } from '../data/flags';
import { ALCHEMY_POOL, MONSTER_POOL, P1_QUIZ_RAW, STROKE_POOL } from '../data/p1Quiz';
import { P2_QUIZ_RAW } from '../data/p2Quiz';
import { P3_QUIZ_RAW } from '../data/p3Quiz';
import type { AlchemyItem, GradeLevel, QuizQuestion, RawQuizTuple, StrokeItem } from '../types/game';

/**
 * Maps semantic building quizBankKey values from cityMap.ts to topic-matched
 * P1 (low) / P2 (mid) / P3 (high) question bank keys so pressing Space/E at
 * any building ALWAYS opens real Traditional Chinese questions.
 */
export const QUIZ_BANK_ALIASES: Record<string, { low: string[]; mid: string[]; high: string[] }> = {
  school: { low: ['p1_library', 'p1_fountain'], mid: ['p2_museum', 'p2_wongtaisin'], high: ['p3_jao', 'p3_palace'] },
  library: { low: ['p1_library'], mid: ['p2_museum', 'p2_avenue'], high: ['p3_jao', 'p3_palace'] },
  park: { low: ['p1_fountain', 'p1_peak'], mid: ['p2_wetland', 'p2_ngongping'], high: ['p3_lionrock', 'p3_stanley'] },
  bakery: { low: ['p1_cafe'], mid: ['p2_avenue', 'p2_museum'], high: ['p3_stanley', 'p3_taio'] },
  flower: { low: ['p1_fountain', 'p1_peak'], mid: ['p2_wetland', 'p2_wongtaisin'], high: ['p3_lionrock', 'p3_chekung'] },
  bookstore: { low: ['p1_library'], mid: ['p2_museum'], high: ['p3_jao', 'p3_palace'] },
  pharmacy: { low: ['p1_cafe', 'p1_fountain'], mid: ['p2_wongtaisin', 'p2_museum'], high: ['p3_chekung', 'p3_icc'] },
  zoo: { low: ['p1_zoo'], mid: ['p2_wetland'], high: ['p3_lionrock', 'p3_taio'] },
  botanical: { low: ['p1_peak', 'p1_zoo'], mid: ['p2_wetland', 'p2_ngongping'], high: ['p3_lionrock', 'p3_stanley'] },
  police: { low: ['p1_mtr', 'p1_fountain'], mid: ['p2_tsingma', 'p2_kaitak'], high: ['p3_icc', 'p3_tram'] },
  post: { low: ['p1_mtr', 'p1_harbour'], mid: ['p2_airport', 'p2_kaitak'], high: ['p3_tram', 'p3_icc'] },
  hospital: { low: ['p1_cafe', 'p1_library'], mid: ['p2_wongtaisin', 'p2_museum'], high: ['p3_chekung', 'p3_palace'] },
  bus: { low: ['p1_mtr', 'p1_harbour'], mid: ['p2_tsingma', 'p2_kaitak'], high: ['p3_tram', 'p3_icc'] },
  fire: { low: ['p1_harbour', 'p1_mtr'], mid: ['p2_tsingma', 'p2_airport'], high: ['p3_icc', 'p3_lionrock'] },
  culture: { low: ['p1_library', 'p1_fountain'], mid: ['p2_museum', 'p2_wongtaisin'], high: ['p3_palace', 'p3_jao'] },
  ocean: { low: ['p1_ocean', 'p1_harbour'], mid: ['p2_tsingma', 'p2_airport'], high: ['p3_taio', 'p3_stanley'] },
};

export function shuffle<T>(arr: readonly T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function parseBank(rows: RawQuizTuple[]): QuizQuestion[] {
  return rows.map(([prompt, answer, distractors, speak, trackChar, answerSpeak]) => ({
    prompt,
    speak: speak || prompt,
    trackChar: trackChar || answer.slice(0, 1),
    answerSpeak: answerSpeak || `答啱喇！答案係：${answer}`,
    correctLabel: answer,
    options: [
      { label: answer, correct: true },
      ...distractors.map((d) => ({ label: d, correct: false })),
    ],
  }));
}

export const QUIZ_BANKS: Record<string, QuizQuestion[]> = Object.fromEntries([
  ...Object.entries(P1_QUIZ_RAW).map(([k, rows]) => [k, parseBank(rows)]),
  ...Object.entries(P2_QUIZ_RAW).map(([k, rows]) => [k, parseBank(rows)]),
  ...Object.entries(P3_QUIZ_RAW).map(([k, rows]) => [k, parseBank(rows)]),
]);

export const HK_FUN_BANK: QuizQuestion[] = parseBank(HK_FUN_RAW);

export function resolveQuizBankPool(bankKey: string, gradeLevel: GradeLevel = 'low'): QuizQuestion[] {
  if (QUIZ_BANKS[bankKey] && QUIZ_BANKS[bankKey].length > 0) {
    return QUIZ_BANKS[bankKey];
  }
  const alias = QUIZ_BANK_ALIASES[bankKey];
  if (alias) {
    const keys = alias[gradeLevel] ?? alias.low;
    const combined = keys.flatMap((k) => QUIZ_BANKS[k] ?? []);
    if (combined.length > 0) return combined;
  }
  const prefix = gradeLevel === 'high' ? 'p3_' : gradeLevel === 'mid' ? 'p2_' : 'p1_';
  const gradePool = Object.entries(QUIZ_BANKS)
    .filter(([k]) => k.startsWith(prefix))
    .flatMap(([, qs]) => qs);
  if (gradePool.length > 0) return gradePool;
  return Object.values(QUIZ_BANKS).flat();
}

export function buildStandardQuiz(
  bankKey: string,
  count = 10,
  gradeLevel: GradeLevel = 'low'
): QuizQuestion[] {
  const pool = resolveQuizBankPool(bankKey, gradeLevel);
  return shuffle(pool)
    .slice(0, Math.min(count, pool.length))
    .map((q) => ({ ...q, options: shuffle(q.options) }));
}

export function buildMonsterQuiz(count = 10): QuizQuestion[] {
  return shuffle(MONSTER_POOL)
    .slice(0, Math.min(count, MONSTER_POOL.length))
    .map((item) => ({
      prompt: `「${item.word}」裡面藏著一隻偽裝成「${item.targetChar}」的錯字怪獸，請找出哪一個是假字！`,
      speak: `請喺三個字入面，搵出偽裝成「${item.targetChar}」嘅錯字怪獸！`,
      trackChar: item.targetChar,
      answerSpeak: `打敗怪獸喇！${item.hint}`,
      correctLabel: item.fake,
      options: shuffle([
        { label: item.fake, correct: true, mirror: item.mirror },
        { label: item.targetChar, correct: false, mirror: false },
        { label: item.targetChar, correct: false, mirror: false },
      ]),
    }));
}

export function buildFlagQuiz(count = 10): QuizQuestion[] {
  return shuffle(FLAGS_POOL)
    .slice(0, Math.min(count, FLAGS_POOL.length))
    .map((item) => {
      const distractors = shuffle(FLAGS_POOL.filter((f) => f.code !== item.code))
        .slice(0, 3)
        .map((f) => f.name);
      return {
        flagCode: item.code,
        subHint: `所屬地區：${item.region}`,
        prompt: '請觀察上方國旗圖案，選出正確的繁體中文名稱。',
        speak: '請睇下呢支國旗，選出正確嘅中文名稱！',
        answerSpeak: `答案係：${item.name}`,
        correctLabel: item.name,
        options: shuffle([
          { label: item.name, correct: true },
          ...distractors.map((d) => ({ label: d, correct: false })),
        ]),
      };
    });
}

export function buildHKFunQuiz(count = 10): QuizQuestion[] {
  return shuffle(HK_FUN_BANK)
    .slice(0, Math.min(count, HK_FUN_BANK.length))
    .map((q) => ({ ...q, options: shuffle(q.options) }));
}

export function buildReviewQuiz(reviewChars: string[], count = 8): QuizQuestion[] {
  const allQs = Object.values(QUIZ_BANKS).flat();
  const matched = allQs.filter((q) => q.trackChar && reviewChars.includes(q.trackChar));
  const pool = matched.length >= 3 ? matched : allQs;
  return shuffle(pool)
    .slice(0, Math.min(count, pool.length))
    .map((q) => ({ ...q, options: shuffle(q.options) }));
}

export function buildAlchemySession(count = 10): AlchemyItem[] {
  return shuffle(ALCHEMY_POOL).slice(0, Math.min(count, ALCHEMY_POOL.length));
}

export function buildStrokeSession(count = 10): StrokeItem[] {
  return shuffle(STROKE_POOL).slice(0, Math.min(count, STROKE_POOL.length));
}
