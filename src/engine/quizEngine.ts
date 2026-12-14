import { FLAGS_POOL, HK_FUN_RAW } from '../data/flags';
import { ALCHEMY_POOL, MONSTER_POOL, P1_QUIZ_RAW, STROKE_POOL } from '../data/p1Quiz';
import { P2_QUIZ_RAW } from '../data/p2Quiz';
import { P3_QUIZ_RAW } from '../data/p3Quiz';
import type { AlchemyItem, QuizQuestion, RawQuizTuple, StrokeItem } from '../types/game';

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

export function buildStandardQuiz(bankKey: string, count = 10): QuizQuestion[] {
  const bank = QUIZ_BANKS[bankKey] ?? [];
  return shuffle(bank)
    .slice(0, Math.min(count, bank.length))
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
