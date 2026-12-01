export interface WordDiffResult {
  targetWord: string;
  spokenWord: string | null;
  status: 'correct' | 'close' | 'missed';
  similarity: number;
}

export interface PronunciationDiffSummary {
  score: number; // 0 to 100
  words: WordDiffResult[];
  normalizedTarget: string;
  normalizedSpoken: string;
}

export function normalizeText(text: string): string {
  return text
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function levenshteinDistance(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;

  const dp: number[][] = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + cost
      );
    }
  }
  return dp[m][n];
}

// Lightweight phonetic skeleton for English consonant/sound similarity
function phoneticSkeleton(word: string): string {
  return word
    .toLowerCase()
    .replace(/ph/g, 'f')
    .replace(/th/g, 't')
    .replace(/sh/g, 's')
    .replace(/ch/g, 'c')
    .replace(/ck/g, 'k')
    .replace(/qu/g, 'kw')
    .replace(/[aeiouy]+/g, '')
    .replace(/(.)\1+/g, '$1');
}

export function wordSimilarity(target: string, spoken: string): number {
  const a = normalizeText(target);
  const b = normalizeText(spoken);
  if (!a || !b) return 0;
  if (a === b) return 1;

  const maxLen = Math.max(a.length, b.length);
  const charSim = 1 - levenshteinDistance(a, b) / maxLen;

  const skelA = phoneticSkeleton(a);
  const skelB = phoneticSkeleton(b);
  let phonSim = 0;
  if (skelA && skelB) {
    const pMax = Math.max(skelA.length, skelB.length);
    phonSim = 1 - levenshteinDistance(skelA, skelB) / pMax;
  }

  return Math.max(charSim, charSim * 0.6 + phonSim * 0.4);
}

export function computeWordDiff(target: string, spoken: string): PronunciationDiffSummary {
  const normalizedTarget = normalizeText(target);
  const normalizedSpoken = normalizeText(spoken);

  const rawTargetWords = target.trim().split(/\s+/).filter(Boolean);
  const targetTokens = normalizedTarget.split(' ').filter(Boolean);
  const spokenTokens = normalizedSpoken.split(' ').filter(Boolean);

  if (targetTokens.length === 0) {
    return { score: 0, words: [], normalizedTarget, normalizedSpoken };
  }

  const usedSpoken = new Set<number>();
  const results: WordDiffResult[] = [];
  let totalSim = 0;

  for (let i = 0; i < targetTokens.length; i++) {
    const tWord = targetTokens[i];
    const displayWord = rawTargetWords[i] || tWord;

    let bestIdx = -1;
    let bestSim = 0;

    // Search within a local window first, then fallback
    for (let j = 0; j < spokenTokens.length; j++) {
      if (usedSpoken.has(j)) continue;
      const distancePenalty = Math.abs(i - j) * 0.03;
      const sim = Math.max(0, wordSimilarity(tWord, spokenTokens[j]) - distancePenalty);
      if (sim > bestSim) {
        bestSim = sim;
        bestIdx = j;
      }
    }

    if (bestIdx !== -1 && bestSim >= 0.85) {
      usedSpoken.add(bestIdx);
      results.push({
        targetWord: displayWord,
        spokenWord: spokenTokens[bestIdx],
        status: 'correct',
        similarity: 1,
      });
      totalSim += 1;
    } else if (bestIdx !== -1 && bestSim >= 0.55) {
      usedSpoken.add(bestIdx);
      results.push({
        targetWord: displayWord,
        spokenWord: spokenTokens[bestIdx],
        status: 'close',
        similarity: bestSim,
      });
      totalSim += bestSim;
    } else {
      results.push({
        targetWord: displayWord,
        spokenWord: null,
        status: 'missed',
        similarity: 0,
      });
    }
  }

  const score = Math.round((totalSim / targetTokens.length) * 100);
  return {
    score,
    words: results,
    normalizedTarget,
    normalizedSpoken,
  };
}

export function speakText(
  text: string,
  options?: {
    rate?: number;
    voiceName?: string;
    accent?: 'US English' | 'UK English';
    onEnd?: () => void;
  }
) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    options?.onEnd?.();
    return;
  }

  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.rate = options?.rate ?? 1.0;

  const voices = window.speechSynthesis.getVoices();
  if (options?.voiceName) {
    const matched = voices.find((v) => v.name === options.voiceName);
    if (matched) utterance.voice = matched;
  } else if (voices.length > 0) {
    const targetLang = options?.accent === 'UK English' ? 'en-GB' : 'en-US';
    const langVoice =
      voices.find((v) => v.lang.startsWith(targetLang)) ||
      voices.find((v) => v.lang.startsWith('en'));
    if (langVoice) utterance.voice = langVoice;
  }

  utterance.lang = options?.accent === 'UK English' ? 'en-GB' : 'en-US';

  if (options?.onEnd) {
    utterance.onend = () => options.onEnd?.();
    utterance.onerror = () => options.onEnd?.();
  }

  window.speechSynthesis.speak(utterance);
}
