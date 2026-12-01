import { computeWordDiff, normalizeText, WordDiffResult } from './speech';
import { StageExercise } from './types';

export interface GradeResult {
  correct: boolean;
  score: number; // 0-100
  label: string;
  feedback: string;
  wordDiff?: WordDiffResult[];
  expectedDisplay: string;
  userDisplay: string;
}

export function normalizeForExactMatch(text: string): string {
  return text
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[^a-z0-9'\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function gradeWordBank(selectedTiles: string[], targetSentence: string): GradeResult {
  const userText = selectedTiles.join(' ').trim();
  const normUser = normalizeText(userText);
  const normTarget = normalizeText(targetSentence);
  const correct = normUser === normTarget;
  return {
    correct,
    score: correct ? 100 : 0,
    label: correct ? 'Exact match' : 'Order mismatch',
    feedback: correct
      ? 'Nice! Every word is in the right order.'
      : `Expected: "${targetSentence}"`,
    expectedDisplay: targetSentence,
    userDisplay: userText || '(empty)',
  };
}

export function gradeFillBlank(selectedOption: string, correctOption: string, targetSentence: string): GradeResult {
  const normUser = normalizeForExactMatch(selectedOption);
  const normCorrect = normalizeForExactMatch(correctOption);
  const correct = normUser === normCorrect && normCorrect.length > 0;
  return {
    correct,
    score: correct ? 100 : 0,
    label: correct ? 'Correct' : 'Incorrect',
    feedback: correct ? 'Spot on!' : `Correct answer: "${correctOption}"`,
    expectedDisplay: targetSentence || correctOption,
    userDisplay: selectedOption || '(none)',
  };
}

export function gradeErrorSpotter(selectedOption: string, correctOption: string, targetSentence: string): GradeResult {
  const normUser = normalizeForExactMatch(selectedOption);
  const normCorrect = normalizeForExactMatch(correctOption || targetSentence);
  const correct = normUser === normCorrect && normCorrect.length > 0;
  return {
    correct,
    score: correct ? 100 : 0,
    label: correct ? 'Error fixed' : 'Still contains error',
    feedback: correct ? 'Great catch!' : `Corrected sentence: "${correctOption || targetSentence}"`,
    expectedDisplay: correctOption || targetSentence,
    userDisplay: selectedOption || '(none)',
  };
}

export function gradeTranslationMcq(selectedOption: string, correctOption: string): GradeResult {
  const normUser = normalizeForExactMatch(selectedOption);
  const normCorrect = normalizeForExactMatch(correctOption);
  const correct = normUser === normCorrect && normCorrect.length > 0;
  return {
    correct,
    score: correct ? 100 : 0,
    label: correct ? 'Accurate translation' : 'Incorrect translation',
    feedback: correct ? 'Accurate translation!' : `Expected: "${correctOption}"`,
    expectedDisplay: correctOption,
    userDisplay: selectedOption || '(none)',
  };
}

export function gradeMinimalPairListening(selectedWord: string, correctOption: string): GradeResult {
  const normUser = normalizeForExactMatch(selectedWord);
  const normCorrect = normalizeForExactMatch(correctOption);
  const correct = normUser === normCorrect && normCorrect.length > 0;
  return {
    correct,
    score: correct ? 100 : 0,
    label: correct ? 'Sound identified' : 'Minimal pair mismatch',
    feedback: correct
      ? `You heard "${correctOption}" accurately.`
      : `The target word was "${correctOption}". Listen closely to the contrasting sound.`,
    expectedDisplay: correctOption,
    userDisplay: selectedWord || '(none)',
  };
}

export function gradeMatchPairs(
  userPairs: Array<{ left: string; right: string }>,
  expectedPairs: Array<{ left: string; right: string }>
): GradeResult {
  if (expectedPairs.length === 0) {
    return {
      correct: false,
      score: 0,
      label: 'No pairs',
      feedback: 'No pairs configured.',
      expectedDisplay: '',
      userDisplay: '',
    };
  }
  const expectedMap = new Map(
    expectedPairs.map((p) => [normalizeForExactMatch(p.left), normalizeForExactMatch(p.right)])
  );
  let matched = 0;
  for (const up of userPairs) {
    const exp = expectedMap.get(normalizeForExactMatch(up.left));
    if (exp && exp === normalizeForExactMatch(up.right)) {
      matched++;
    }
  }
  const score = Math.round((matched / expectedPairs.length) * 100);
  const correct = matched === expectedPairs.length;
  return {
    correct,
    score,
    label: correct ? 'All pairs matched' : `${matched}/${expectedPairs.length} matched`,
    feedback: correct
      ? 'All pairs matched cleanly!'
      : `Matched ${matched} of ${expectedPairs.length} pairs.`,
    expectedDisplay: expectedPairs.map((p) => `${p.left} -> ${p.right}`).join('; '),
    userDisplay: userPairs.map((p) => `${p.left} -> ${p.right}`).join('; '),
  };
}

export function gradeReorderDialogue(submittedOrder: string[], correctOrder: string[]): GradeResult {
  if (correctOrder.length === 0) {
    return {
      correct: false,
      score: 0,
      label: 'Invalid dialogue',
      feedback: 'Dialogue order missing.',
      expectedDisplay: '',
      userDisplay: '',
    };
  }
  let inPlace = 0;
  for (let i = 0; i < correctOrder.length; i++) {
    if (normalizeForExactMatch(submittedOrder[i] || '') === normalizeForExactMatch(correctOrder[i])) {
      inPlace++;
    }
  }
  const correct =
    submittedOrder.length === correctOrder.length && inPlace === correctOrder.length;
  const score = Math.round((inPlace / correctOrder.length) * 100);
  return {
    correct,
    score,
    label: correct ? 'Dialogue ordered' : `${inPlace}/${correctOrder.length} turns in order`,
    feedback: correct
      ? 'Natural conversation flow!'
      : 'Check the logical sequence of questions and responses.',
    expectedDisplay: correctOrder.join(' | '),
    userDisplay: submittedOrder.join(' | '),
  };
}

export function gradeListenType(typedText: string, targetSentence: string): GradeResult {
  const diff = computeWordDiff(targetSentence, typedText);
  const exact = diff.normalizedSpoken === diff.normalizedTarget && diff.normalizedTarget.length > 0;
  const correct = exact || diff.score >= 85;
  const missedCount = diff.words.filter((w) => w.status === 'missed').length;
  const closeCount = diff.words.filter((w) => w.status === 'close').length;

  let feedback = 'Exact match!';
  if (!exact && correct) {
    feedback = `Close match (${diff.score}%). Check spelling on highlighted words.`;
  } else if (!correct) {
    feedback = `${diff.score}% token match (${missedCount} missed, ${closeCount} close). Expected: "${targetSentence}"`;
  }

  return {
    correct,
    score: diff.score,
    label: exact ? 'Exact match' : correct ? 'Accepted (minor typo)' : 'Needs review',
    feedback,
    wordDiff: diff.words,
    expectedDisplay: targetSentence,
    userDisplay: typedText || '(empty)',
  };
}

/**
 * Deterministic local speech transcript alignment.
 * Explicitly labeled "Match Check" (NOT "Pronunciation Score") because Web Speech API
 * returns recognized words rather than acoustic phoneme scores.
 */
export function gradeSpeakPhraseMatchCheck(transcript: string, targetSentence: string): GradeResult {
  const diff = computeWordDiff(targetSentence, transcript);
  const correct = diff.score >= 70;
  const matchedWords = diff.words.filter((w) => w.status === 'correct').length;
  const totalWords = diff.words.length;

  return {
    correct,
    score: diff.score,
    label: `Match Check: ${diff.score}%`,
    feedback: correct
      ? `Word match check passed (${matchedWords}/${totalWords} words aligned). Use optional AI Coach for acoustic pronunciation & intonation feedback.`
      : `Word match check: ${matchedWords}/${totalWords} words aligned (${diff.score}%). Speak clearly and try again, or use optional AI Coach feedback.`,
    wordDiff: diff.words,
    expectedDisplay: targetSentence,
    userDisplay: transcript || '(no speech detected)',
  };
}

export function gradeDialogueChoice(selectedOption: string, correctOption: string): GradeResult {
  const normUser = normalizeForExactMatch(selectedOption);
  const normCorrect = normalizeForExactMatch(correctOption);
  const correct = normUser === normCorrect && normCorrect.length > 0;
  return {
    correct,
    score: correct ? 100 : 0,
    label: correct ? 'Pragmatically best reply' : 'Better reply available',
    feedback: correct
      ? 'Natural and appropriate reply for this situation.'
      : `Best reply: "${correctOption}"`,
    expectedDisplay: correctOption,
    userDisplay: selectedOption || '(none)',
  };
}

export function gradeExercise(
  exercise: StageExercise,
  submission: {
    selectedOption?: string;
    selectedTiles?: string[];
    typedText?: string;
    transcript?: string;
    userPairs?: Array<{ left: string; right: string }>;
    submittedOrder?: string[];
  }
): GradeResult {
  switch (exercise.type) {
    case 'word_bank':
      return gradeWordBank(submission.selectedTiles ?? [], exercise.targetSentence);
    case 'fill_blank':
      return gradeFillBlank(
        submission.selectedOption ?? '',
        exercise.correctOption ?? '',
        exercise.targetSentence
      );
    case 'error_spotter':
      return gradeErrorSpotter(
        submission.selectedOption ?? '',
        exercise.correctOption ?? exercise.targetSentence,
        exercise.targetSentence
      );
    case 'translation_mcq':
      return gradeTranslationMcq(submission.selectedOption ?? '', exercise.correctOption ?? '');
    case 'minimal_pair_listening':
      return gradeMinimalPairListening(
        submission.selectedOption ?? '',
        exercise.correctOption ?? exercise.minimalPair?.targetWord ?? ''
      );
    case 'match_pairs':
      return gradeMatchPairs(submission.userPairs ?? [], exercise.pairs ?? []);
    case 'reorder_dialogue':
      return gradeReorderDialogue(submission.submittedOrder ?? [], exercise.correctOrder ?? []);
    case 'listen_type':
      return gradeListenType(submission.typedText ?? '', exercise.targetSentence);
    case 'dialogue_choice':
      return gradeDialogueChoice(submission.selectedOption ?? '', exercise.correctOption ?? exercise.targetSentence);
    case 'speak_phrase':
      return gradeSpeakPhraseMatchCheck(submission.transcript ?? '', exercise.targetSentence);
    default:
      return {
        correct: false,
        score: 0,
        label: 'Unsupported type',
        feedback: 'Unsupported exercise type.',
        expectedDisplay: exercise.targetSentence,
        userDisplay: '',
      };
  }
}
