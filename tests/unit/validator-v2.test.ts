import { describe, it, expect } from 'vitest';
import { validateStageObject } from '../../scripts/validate-content';
import { FOCUS_TAXONOMY } from '@/lib/focus-taxonomy';
import { gradeDialogueChoice } from '@/lib/grading';

function makeValidStage1Fixture() {
  return {
    stageId: 1,
    stageNumber: 1,
    unitNumber: 1,
    cefrLevel: 'A1' as const,
    cefrPlus: 'A1' as const,
    title: 'First Greetings & Saying Hello',
    focusTag: 'verb_to_be',
    grammarFocus: 'Verb "to be" (I am / You are)',
    vocabTheme: 'Hello, hi, good morning, goodbye',
    stageType: 'lesson' as const,
    tips: {
      grammarTitle: 'Verb "to be" (I am / You are)',
      grammarSummary: 'Use "am" with I, "are" with you/we/they, and "is" with he/she/it to introduce yourself and greet people.',
      grammarFormula: FOCUS_TAXONOMY.verb_to_be.formula,
      grammarExamples: ['Hello! I am Dita.', 'Good morning! You are early today.', 'She is my new classmate.'],
      indonesianNote: 'Dalam bahasa Inggris, kata kerja "to be" (am/is/are) wajib ada saat memperkenalkan diri atau menyebut sifat, berbeda dengan bahasa Indonesia yang sering tanpa kopula.',
      vocab: [
        { word: 'hello', pos: 'interjection', meaningEn: 'A polite greeting when meeting someone', glossId: 'halo', example: 'Hello, I am glad to meet you.' },
        { word: 'good morning', pos: 'phrase', meaningEn: 'A greeting used before noon', glossId: 'selamat pagi', example: 'Good morning, Mr. Hadi!' },
        { word: 'goodbye', pos: 'interjection', meaningEn: 'A polite way to say farewell', glossId: 'selamat tinggal', example: 'Goodbye, see you tomorrow morning.' },
        { word: 'teacher', pos: 'noun', meaningEn: 'A person who teaches students', glossId: 'guru', example: 'She is our English teacher.' },
        { word: 'student', pos: 'noun', meaningEn: 'A person who studies at a school', glossId: 'murid', example: 'I am a new student here.' },
      ],
    },
    exercises: [
      { id: 'ex1', type: 'word_bank', prompt: 'Build the greeting sentence.', targetSentence: 'Hello I am a student', wordTiles: ['hello', 'i', 'am', 'a', 'student', 'are', 'she'], explanation: 'Use "am" with "I".' },
      { id: 'ex2', type: 'word_bank', prompt: 'Build the sentence.', targetSentence: 'You are my teacher', wordTiles: ['you', 'are', 'my', 'teacher', 'is', 'am'], explanation: 'Use "are" with "you".' },
      { id: 'ex3', type: 'word_bank', prompt: 'Build the morning greeting.', targetSentence: 'Good morning how are you', wordTiles: ['good', 'morning', 'how', 'are', 'you', 'is', 'night'], explanation: 'Use "are" with "you" in questions.' },
      { id: 'ex4', type: 'fill_blank', prompt: 'Complete: "I ___ from Bandung."', targetSentence: 'I am from Bandung.', options: ['am', 'is', 'are', 'be'], correctOption: 'am', explanation: 'Always pair "I" with "am".' },
      { id: 'ex5', type: 'fill_blank', prompt: 'Complete: "You ___ very kind."', targetSentence: 'You are very kind.', options: ['are', 'is', 'am', 'be'], correctOption: 'are', explanation: 'Use "are" with "you".' },
      { id: 'ex6', type: 'error_spotter', prompt: 'Fix the verb error.', flawedSentence: 'I is a new student.', targetSentence: 'I am a new student.', options: ['I am a new student.', 'I are a new student.', 'I be a new student.', 'I is new student.'], correctOption: 'I am a new student.', explanation: '"I" takes "am", never "is".' },
      { id: 'ex7', type: 'listen_type', prompt: 'Listen and type what you hear.', targetSentence: 'Good morning, I am ready for class.', explanation: 'Clear morning greeting with "I am".' },
      { id: 'ex8', type: 'speak_phrase', prompt: 'Say this greeting aloud.', targetSentence: 'Hello, I am happy to be here.', explanation: 'Stress "hello" and "happy".' },
      { id: 'ex9', type: 'translation_mcq', translationDirection: 'id_to_en', indonesianGloss: 'Halo, saya murid baru.', prompt: 'Translate to English: "Halo, saya murid baru."', targetSentence: 'Hello, I am a new student.', options: ['Hello, I am a new student.', 'Hello, you are a new student.', 'Goodbye, I am a teacher.', 'Hello, she is a new student.'], correctOption: 'Hello, I am a new student.', explanation: '"Saya" translates to "I am".' },
      { id: 'ex10', type: 'translation_mcq', translationDirection: 'en_to_id', prompt: 'Translate to Indonesian: "Good morning, you are early."', targetSentence: 'Selamat pagi, kamu datang lebih awal.', options: ['Selamat pagi, kamu datang lebih awal.', 'Selamat malam, kamu terlambat.', 'Selamat tinggal, saya pulang.', 'Selamat siang, dia guru baru.'], correctOption: 'Selamat pagi, kamu datang lebih awal.', explanation: '"Good morning" is "Selamat pagi".' },
      { id: 'ex11', type: 'match_pairs', prompt: 'Match each English word with its Indonesian meaning.', targetSentence: 'Matched greeting terms.', pairs: [{ left: 'hello', right: 'halo' }, { left: 'goodbye', right: 'selamat tinggal' }, { left: 'teacher', right: 'guru' }, { left: 'student', right: 'murid' }], explanation: 'Core greeting vocabulary.' },
      { id: 'ex12', type: 'reorder_dialogue', prompt: 'Order this first greeting.', targetSentence: 'A: Good morning! Are you a new student? B: Yes, I am. My name is Tono. A: Welcome! I am Ms. Rina.', dialogueLines: [{ speaker: 'B', text: 'Yes, I am. My name is Tono.' }, { speaker: 'A', text: 'Good morning! Are you a new student?' }, { speaker: 'A', text: 'Welcome! I am Ms. Rina.' }], correctOrder: ['A: Good morning! Are you a new student?', 'B: Yes, I am. My name is Tono.', 'A: Welcome! I am Ms. Rina.'], explanation: 'Greeting -> answer -> welcome.' },
    ],
    reviewExercises: [],
  };
}

describe('Validator v2 — Known-Bad Fixture Rejection Tests', () => {
  it('accepts a clean, hand-authored stage fixture', () => {
    const errors = validateStageObject(makeValidStage1Fixture(), '0001.json');
    expect(errors).toEqual([]);
  });

  it('FAILS on placeholder Indonesian gloss ("istilah untuk ...")', () => {
    const bad = makeValidStage1Fixture();
    bad.tips.vocab[0].glossId = 'istilah untuk "hello"';
    const errors = validateStageObject(bad, 'bad-gloss.json');
    expect(errors.some((e) => e.includes('placeholder Indonesian gloss'))).toBe(true);
  });

  it('FAILS when glossId equals headword outside loanword whitelist', () => {
    const bad = makeValidStage1Fixture();
    bad.tips.vocab[3].glossId = 'teacher';
    const errors = validateStageObject(bad, 'bad-same-gloss.json');
    expect(errors.some((e) => e.includes('glossId equals headword'))).toBe(true);
  });

  it('FAILS on placeholder English definition ("Key A1 expression related to ...")', () => {
    const bad = makeValidStage1Fixture();
    bad.tips.vocab[0].meaningEn = 'Key A1 expression related to first greetings';
    const errors = validateStageObject(bad, 'bad-meaning.json');
    expect(errors.some((e) => e.includes('placeholder English definition'))).toBe(true);
  });

  it('FAILS on mismatched grammarFormula vs focusTag', () => {
    const bad = makeValidStage1Fixture();
    bad.tips.grammarFormula = 'Subject + had + past participle';
    const errors = validateStageObject(bad, 'bad-formula.json');
    expect(errors.some((e) => e.includes('does not match focusTag'))).toBe(true);
  });

  it('FAILS on meta sentences ("Raka used \'hello\' naturally during ...")', () => {
    const bad = makeValidStage1Fixture();
    bad.tips.vocab[0].example = 'Raka used "hello" naturally during first greetings.';
    const errors = validateStageObject(bad, 'bad-meta.json');
    expect(errors.some((e) => e.includes('meta example sentence'))).toBe(true);
  });

  it('FAILS on mixed-language prompts ("di the park")', () => {
    const bad = makeValidStage1Fixture();
    bad.exercises[8].prompt = 'Translate: "Raka berbicara tentang halo di the park."';
    const errors = validateStageObject(bad, 'bad-mixed.json');
    expect(errors.some((e) => e.includes('mixed-language prompt'))).toBe(true);
  });

  it('FAILS on trivially absurd distractors ("Nobody needs ...")', () => {
    const bad = makeValidStage1Fixture();
    bad.exercises[8].options![2] = 'Nobody needs hello at the park.';
    const errors = validateStageObject(bad, 'bad-distractor.json');
    expect(errors.some((e) => e.includes('trivially absurd distractor'))).toBe(true);
  });

  it('FAILS when a speaking_drill stage lacks >=6 speak_phrase items', () => {
    const bad = { ...makeValidStage1Fixture(), stageType: 'speaking_drill' as const };
    const errors = validateStageObject(bad, 'bad-speaking-mix.json');
    expect(errors.some((e) => e.includes('speaking_drill stage requires >= 6 speak_phrase'))).toBe(true);
  });

  it('FAILS when a boss_roleplay stage lacks >=5 dialogue_choice turns', () => {
    const bad = { ...makeValidStage1Fixture(), stageType: 'boss_roleplay' as const };
    const errors = validateStageObject(bad, 'bad-boss-mix.json');
    expect(errors.some((e) => e.includes('boss_roleplay stage requires >= 5 dialogue_choice'))).toBe(true);
  });

  it('grades dialogue_choice deterministically', () => {
    const ok = gradeDialogueChoice('Nice to meet you, I am Rina.', 'Nice to meet you, I am Rina.');
    expect(ok.correct).toBe(true);
    const bad = gradeDialogueChoice('Go away.', 'Nice to meet you, I am Rina.');
    expect(bad.correct).toBe(false);
  });
});
