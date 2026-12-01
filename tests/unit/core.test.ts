import { describe, it, expect } from 'vitest';
import {
  gradeWordBank,
  gradeFillBlank,
  gradeMatchPairs,
  gradeErrorSpotter,
  gradeTranslationMcq,
  gradeReorderDialogue,
  gradeMinimalPairListening,
  gradeListenType,
  gradeSpeakPhraseMatchCheck,
} from '@/lib/grading';
import { sm2Review, isCardDue, DEFAULT_SRS_STATE } from '@/lib/srs';
import {
  computeRegeneratedHearts,
  evaluateStreakOnRead,
  recordStreakActivity,
  generateDeterministicQuestsForDate,
  getLocalDateString,
  evaluateUnlockedAchievements,
} from '@/lib/gamification';
import {
  createPlacementSession,
  pickNextPlacementQuestion,
  recordPlacementAnswer,
  computePlacementResult,
} from '@/lib/placement';
import { buildPracticeLeague } from '@/lib/league';
import { loadCefrWordlist } from '../../scripts/validate-content';
import placementBank from '../../content/placement-bank.json';
import achievementsData from '../../content/achievements.json';
import { AchievementDef, PlacementQuestion } from '@/lib/types';

describe('Deterministic Grading Engine', () => {
  it('grades word_bank exact/normalized', () => {
    expect(gradeWordBank(['Good', 'morning', 'everyone'], 'Good morning, everyone!').correct).toBe(true);
    expect(gradeWordBank(['morning', 'Good', 'everyone'], 'Good morning, everyone!').correct).toBe(false);
  });

  it('grades fill_blank, error_spotter, translation_mcq, minimal_pair_listening', () => {
    expect(gradeFillBlank('is', 'is', 'She is a teacher.').correct).toBe(true);
    expect(gradeFillBlank('are', 'is', 'She is a teacher.').correct).toBe(false);
    expect(gradeErrorSpotter('She goes to work.', 'She goes to work.', 'She goes to work.').correct).toBe(true);
    expect(gradeTranslationMcq('Selamat pagi', 'Selamat pagi').correct).toBe(true);
    expect(gradeMinimalPairListening('sheep', 'sheep').correct).toBe(true);
    expect(gradeMinimalPairListening('ship', 'sheep').correct).toBe(false);
  });

  it('grades match_pairs and reorder_dialogue', () => {
    const pairs = [
      { left: 'hello', right: 'halo' },
      { left: 'thanks', right: 'terima kasih' },
    ];
    expect(gradeMatchPairs(pairs, pairs).correct).toBe(true);
    expect(
      gradeMatchPairs([{ left: 'hello', right: 'terima kasih' }, { left: 'thanks', right: 'halo' }], pairs)
        .correct
    ).toBe(false);

    const order = ['Hi, how are you?', 'I am fine, thanks. And you?', 'Doing great!'];
    expect(gradeReorderDialogue(order, order).correct).toBe(true);
    expect(gradeReorderDialogue([order[1], order[0], order[2]], order).correct).toBe(false);
  });

  it('grades listen_type with normalized token diff and per-word feedback', () => {
    const exact = gradeListenType('I drink coffee every morning', 'I drink coffee every morning.');
    expect(exact.correct).toBe(true);
    expect(exact.score).toBe(100);
    expect(exact.wordDiff?.length).toBe(5);

    const miss = gradeListenType('I drink tea', 'I drink coffee every morning.');
    expect(miss.correct).toBe(false);
    expect(miss.wordDiff?.some((w) => w.status === 'missed')).toBe(true);
  });

  it('grades speak_phrase as Match Check (never Pronunciation Score)', () => {
    const res = gradeSpeakPhraseMatchCheck('Where are you from', 'Where are you from?');
    expect(res.correct).toBe(true);
    expect(res.label).toContain('Match Check');
    expect(res.label.toLowerCase()).not.toContain('pronunciation score');
  });
});

describe('SM-2 Spaced Repetition', () => {
  it('progresses intervals on successful recalls and resets on lapse', () => {
    const t0 = new Date('2026-11-01T10:00:00Z');
    const r1 = sm2Review(DEFAULT_SRS_STATE, 4, t0);
    expect(r1.repetitions).toBe(1);
    expect(r1.intervalDays).toBe(1);

    const r2 = sm2Review(r1, 5, new Date(r1.nextReviewAt));
    expect(r2.repetitions).toBe(2);
    expect(r2.intervalDays).toBe(6);

    const r3 = sm2Review(r2, 4, new Date(r2.nextReviewAt));
    expect(r3.repetitions).toBe(3);
    expect(r3.intervalDays).toBeGreaterThanOrEqual(14);

    // Lapse resets repetitions and interval
    const r4 = sm2Review(r3, 1, new Date(r3.nextReviewAt));
    expect(r4.repetitions).toBe(0);
    expect(r4.intervalDays).toBe(1);
    expect(r4.lapses).toBe(1);
    expect(r4.easeFactor).toBeGreaterThanOrEqual(1.3);
  });

  it('detects due cards accurately', () => {
    const now = new Date('2026-11-10T12:00:00Z');
    expect(isCardDue('2026-11-09T12:00:00Z', now)).toBe(true);
    expect(isCardDue('2026-11-12T12:00:00Z', now)).toBe(false);
  });
});

describe('Timezone-Correct Streaks, Streak Freezes, Hearts Regen & Quests', () => {
  it('computes timezone-correct local date strings', () => {
    // 2026-11-30 22:00 UTC is already 2026-12-01 in Asia/Jakarta (+07:00)
    const utcLate = new Date('2026-11-30T22:00:00Z');
    expect(getLocalDateString(utcLate, 'UTC')).toBe('2026-11-30');
    expect(getLocalDateString(utcLate, 'Asia/Jakarta')).toBe('2026-12-01');
  });

  it('increments streak across consecutive days and consumes freeze on 1 missed day', () => {
    const day1 = new Date('2026-11-10T10:00:00Z');
    const s1 = recordStreakActivity(
      { streakDays: 0, longestStreak: 0, lastActiveDate: null, streakFreezes: 1, todayXp: 0 },
      25,
      day1,
      'UTC'
    );
    expect(s1.streakDays).toBe(1);
    expect(s1.todayXp).toBe(25);

    const day2 = new Date('2026-11-11T10:00:00Z');
    const s2 = recordStreakActivity(s1, 30, day2, 'UTC');
    expect(s2.streakDays).toBe(2);
    expect(s2.todayXp).toBe(30);

    // Skip day 3 (2026-11-12), check on day 4 (2026-11-13) -> freeze consumed!
    const day4 = new Date('2026-11-13T10:00:00Z');
    const checked = evaluateStreakOnRead(s2, day4, 'UTC');
    expect(checked.freezesConsumed).toBe(1);
    expect(checked.streakFreezes).toBe(0);
    expect(checked.streakDays).toBe(2);

    // Without freezes, missing a day resets streak
    const sNoFreeze = { ...s2, streakFreezes: 0 };
    const reset = evaluateStreakOnRead(sNoFreeze, day4, 'UTC');
    expect(reset.streakDays).toBe(0);
    expect(reset.streakReset).toBe(true);
  });

  it('regenerates hearts every 30 minutes deterministically', () => {
    const start = new Date('2026-11-10T10:00:00Z');
    const later = new Date('2026-11-10T11:05:00Z'); // 65 minutes -> +2 hearts
    const res = computeRegeneratedHearts(2, 5, start.toISOString(), later);
    expect(res.hearts).toBe(4);
    expect(res.nextRegenInMinutes).toBeLessThanOrEqual(30);
  });

  it('generates deterministic daily quests and evaluates achievements', () => {
    const q1 = generateDeterministicQuestsForDate('2026-11-30');
    const q2 = generateDeterministicQuestsForDate('2026-11-30');
    expect(q1).toEqual(q2);
    expect(q1.length).toBe(3);

    const unlocked = evaluateUnlockedAchievements(
      achievementsData as AchievementDef[],
      {
        streakDays: 3,
        longestStreak: 3,
        xp: 120,
        gems: 150,
        stagesCompleted: 1,
        legendaryStages: 0,
        totalCrowns: 1,
        perfectStages: 1,
        unit1Completed: 1,
        unit2Completed: 0,
        unit3Completed: 0,
        unit4Completed: 0,
        unit5Completed: 0,
        unit6Completed: 0,
        srsReviewsCompleted: 0,
        phonemeDrillsCompleted: 0,
        testsCompleted: 0,
        mistakesMastered: 0,
      },
      new Set()
    );
    expect(unlocked).toContain('streak_1');
    expect(unlocked).toContain('streak_3');
    expect(unlocked).toContain('stages_1');
    expect(unlocked).toContain('xp_100');
    expect(unlocked).toContain('perfect_1');
  });
});

describe('Adaptive Staircase Placement & Practice League', () => {
  it('steps up on 2 consecutive correct and steps down on wrong', () => {
    const bank = placementBank as PlacementQuestion[];
    expect(bank.length).toBeGreaterThanOrEqual(60);

    let state = createPlacementSession('B1', 6);
    const q1 = pickNextPlacementQuestion(bank, state)!;
    state = recordPlacementAnswer(state, q1, q1.correctAnswer).nextState;
    const q2 = pickNextPlacementQuestion(bank, state)!;
    state = recordPlacementAnswer(state, q2, q2.correctAnswer).nextState;
    expect(state.currentLevelIndex).toBe(3); // B1(2) -> B2(3)

    const q3 = pickNextPlacementQuestion(bank, state)!;
    const wrongOpt = q3.options.find((o) => o !== q3.correctAnswer)!;
    state = recordPlacementAnswer(state, q3, wrongOpt).nextState;
    expect(state.currentLevelIndex).toBe(2); // B2(3) -> B1(2)

    const result = computePlacementResult(state);
    expect(result.unlockStageId).toBeGreaterThanOrEqual(1);
  });

  it('builds Practice League with clearly labeled simulated bots', () => {
    const league = buildPracticeLeague('Alex', '🌱', 250, 500, new Date('2026-11-30T10:00:00Z'));
    expect(league.notice.toLowerCase()).toContain('bot');
    expect(league.entries.filter((e) => e.isBot).every((e) => e.badge.includes('Bot'))).toBe(true);
    expect(league.entries.some((e) => e.isUser)).toBe(true);
  });
});

describe('Static Content Validation Rules', () => {
  it('loads CEFR-J + Octanove wordlist (>5000 entries) and static banks', () => {
    const wl = loadCefrWordlist();
    expect(wl.size).toBeGreaterThan(5000);
    expect(placementBank.length).toBeGreaterThanOrEqual(60);
    expect(achievementsData.length).toBeGreaterThanOrEqual(30);
  });
});
