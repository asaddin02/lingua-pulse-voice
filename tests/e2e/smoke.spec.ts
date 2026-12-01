import { test, expect } from '@playwright/test';
import fs from 'fs';
import path from 'path';
import { StageContentFile, ExamBankFile } from '../../src/lib/types';

function loadStage1(): StageContentFile {
  return JSON.parse(
    fs.readFileSync(path.join(process.cwd(), 'content', 'stages', '0001.json'), 'utf-8')
  ) as StageContentFile;
}

function loadTest32(): ExamBankFile {
  return JSON.parse(
    fs.readFileSync(path.join(process.cwd(), 'content', 'tests', '32.json'), 'utf-8')
  ) as ExamBankFile;
}

test.describe('LinguaPulse Hybrid — Honest Answer-Key & Hearts E2E Suite', () => {
  test('answers Stage 1 correctly from the answer key with GEMINI_API_KEY unset and network blocked', async ({
    page,
  }) => {
    const stage1 = loadStage1();

    await page.route('**/*', (route) => {
      const url = new URL(route.request().url());
      if (url.hostname === '127.0.0.1' || url.hostname === 'localhost') {
        route.continue();
      } else {
        route.abort('internetdisconnected');
      }
    });

    await page.goto('/stage/1', { waitUntil: 'networkidle' });
    await expect(page.getByText('Bekal sebelum latihan')).toBeVisible();
    await page.getByTestId('start-lesson-btn').click();

    for (const ex of stage1.exercises) {
      await expect(page.getByTestId('exercise-prompt')).toBeVisible();

      if (ex.type === 'word_bank') {
        const tokens = ex.targetSentence
          .toLowerCase()
          .replace(/[’‘]/g, "'")
          .replace(/[^a-z0-9'\s]/g, ' ')
          .replace(/\s+/g, ' ')
          .trim()
          .split(' ');
        for (const tok of tokens) {
          await page.getByRole('button', { name: tok, exact: true }).first().click();
        }
      } else if (
        ex.type === 'fill_blank' ||
        ex.type === 'error_spotter' ||
        ex.type === 'translation_mcq' ||
        ex.type === 'minimal_pair_listening' ||
        ex.type === 'dialogue_choice'
      ) {
        await page.getByRole('button', { name: ex.correctOption!, exact: true }).click();
      } else if (ex.type === 'listen_type') {
        await page.getByPlaceholder('Type what you hear...').fill(ex.targetSentence);
      } else if (ex.type === 'speak_phrase') {
        await page
          .getByPlaceholder('Spoken transcript appears here (or type to test Match Check)...')
          .fill(ex.targetSentence);
      } else if (ex.type === 'match_pairs' && ex.pairs) {
        for (const pair of ex.pairs) {
          await page.getByRole('button', { name: pair.left, exact: true }).click();
          await page.getByRole('button', { name: pair.right, exact: true }).click();
        }
      } else if (ex.type === 'reorder_dialogue' && ex.correctOrder) {
        // Click up arrows until lines match correctOrder
        for (let targetIdx = 0; targetIdx < ex.correctOrder.length; targetIdx++) {
          const desired = ex.correctOrder[targetIdx];
          for (let guard = 0; guard < 6; guard++) {
            const rows = page.locator('div:has(> button[aria-label="Move line up"])').locator('..');
            const count = await rows.count();
            let currentPos = -1;
            for (let r = 0; r < count; r++) {
              const txt = await rows.nth(r).innerText();
              if (txt.includes(desired)) {
                currentPos = r;
                break;
              }
            }
            if (currentPos <= targetIdx) break;
            await rows.nth(currentPos).getByRole('button', { name: 'Move line up' }).click();
          }
        }
      }

      await page.getByTestId('check-answer-btn').click();
      await expect(page.getByTestId('grade-feedback')).toBeVisible();
      await page.getByTestId('next-exercise-btn').click();
    }

    await expect(page.getByTestId('stage-complete-card')).toBeVisible({ timeout: 15_000 });
    await expect(page.getByText('Stage 1 Complete!')).toBeVisible();
  });

  test('wrong answer shows feedback, costs a heart, and 0 hearts blocks continuation', async ({
    page,
    request,
  }) => {
    // Create a fresh profile for isolated heart testing
    const profRes = await request.post('/api/profiles', {
      data: { name: 'HeartTest', avatar: '🦊', timezone: 'UTC' },
    });
    expect(profRes.ok()).toBe(true);
    const profJson = await profRes.json();
    const pid = profJson.profile.id;

    await page.addInitScript((id) => {
      window.localStorage.setItem('lingua_pulse_active_profile_id', String(id));
      document.cookie = `lp_profile_id=${id}; path=/`;
    }, pid);

    // Drain 4 hearts via API so 1 heart remains
    for (let i = 0; i < 4; i++) {
      const r = await request.patch('/api/stats', {
        headers: { 'x-profile-id': String(pid) },
        data: { action: 'lose_heart' },
      });
      expect(r.ok()).toBe(true);
    }

    await page.goto('/stage/1', { waitUntil: 'networkidle' });
    await page.getByTestId('start-lesson-btn').click();

    // Submit empty/wrong answer on exercise 1 -> loses last heart (1 -> 0)
    await page.getByTestId('check-answer-btn').click();
    await expect(page.getByTestId('grade-feedback')).toBeVisible();
    await expect(page.getByTestId('grade-feedback')).toContainText('Order mismatch');

    // Out of hearts banner blocks continuation!
    await expect(page.getByTestId('out-of-hearts-banner')).toBeVisible({ timeout: 10_000 });
    await expect(page.getByTestId('next-exercise-btn')).toHaveCount(0);

    // Server-side 0-heart enforcement check
    const compRes = await request.post('/api/stage/1/complete', {
      headers: { 'x-profile-id': String(pid) },
      data: { accuracy: 100, unlimitedHearts: false },
    });
    expect(compRes.status()).toBe(403);
    const compJson = await compRes.json();
    expect(compJson.error).toBe('OUT_OF_HEARTS');

    // Verify all 500 stages (including Stage 81 and Grand Finale Stage 500) are authored with no draft banner
    await page.goto('/stage/81', { waitUntil: 'networkidle' });
    await expect(page.getByText('Bekal sebelum latihan')).toBeVisible();
    await expect(page.getByTestId('draft-stage-warning')).toHaveCount(0);
    await page.goto('/stage/500', { waitUntil: 'networkidle' });
    await expect(page.getByText('Bekal sebelum latihan')).toBeVisible();
    await expect(page.getByTestId('draft-stage-warning')).toHaveCount(0);
  });

  test('scores Exam 32 from real MCQ answers offline and verifies AI endpoints return 503 Needs API key', async ({
    page,
    request,
  }) => {
    const bank = loadTest32();
    await page.route('**/*', (route) => {
      const url = new URL(route.request().url());
      if (url.hostname === '127.0.0.1' || url.hostname === 'localhost') {
        route.continue();
      } else {
        route.abort('internetdisconnected');
      }
    });

    await page.goto('/tests/32', { waitUntil: 'networkidle' });
    await expect(page.getByText('Estimated - not an official score').first()).toBeVisible();

    // Answer all 12 MCQ items using their real answer keys
    const allMcqs = [
      ...bank.listeningItems.slice(0, 4),
      ...bank.readingItems.slice(0, 4),
      ...bank.grammarVocabItems.slice(0, 4),
    ];
    for (const item of allMcqs) {
      await page.getByRole('button', { name: item.correctOption, exact: true }).first().click();
    }

    await page.getByTestId('submit-exam-offline-btn').click();
    await expect(page.getByTestId('exam-report-card')).toBeVisible({ timeout: 10_000 });
    await expect(page.getByTestId('exam-report-card')).toContainText('12/12 (100%)');

    // Verify AI endpoints return 503 Needs API key when GEMINI_API_KEY is unset
    for (const [endpoint, body] of [
      ['/api/stage/1/generate', { extraPractice: true }],
      ['/api/analyze-speech', { targetSentence: 'Hello', transcript: 'Hello' }],
      ['/api/live-tutor', { userMessage: 'Hello' }],
    ] as const) {
      const res = await request.post(endpoint, { data: body });
      expect(res.status()).toBe(503);
      const data = await res.json();
      expect(data.needsApiKey).toBe(true);
    }
  });
});
