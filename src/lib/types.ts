import { CefrBaseLevel, CefrPlusLevel } from '@/db/schema';

export type ExerciseType =
  | 'word_bank'
  | 'listen_type'
  | 'speak_phrase'
  | 'fill_blank'
  | 'match_pairs'
  | 'error_spotter'
  | 'translation_mcq'
  | 'reorder_dialogue'
  | 'minimal_pair_listening'
  | 'dialogue_choice';

export interface MatchPair {
  left: string;
  right: string;
}

export interface DialogueLine {
  speaker: string;
  text: string;
}

export interface StageExercise {
  id: string;
  type: ExerciseType;
  prompt: string;
  targetSentence: string;
  hint?: string;
  wordTiles?: string[];
  options?: string[];
  correctOption?: string;
  pairs?: MatchPair[];
  flawedSentence?: string;
  dialogueLines?: DialogueLine[];
  correctOrder?: string[];
  minimalPair?: {
    targetWord: string;
    contrastWord: string;
    targetIpa: string;
    contrastIpa: string;
    phonemeContrast: string;
  };
  translationDirection?: 'id_to_en' | 'en_to_id';
  indonesianGloss?: string;
  explanation: string;
  phoneticTip?: string;
  scenarioContext?: string;
  npcLine?: string;
  isReview?: boolean;
  reviewFromStage?: number;
}

export interface StageVocabItem {
  word: string;
  pos?: string;
  ipa?: string;
  meaningEn: string;
  glossId: string;
  example: string;
}

export interface StageTipsCard {
  grammarTitle: string;
  grammarSummary: string;
  grammarFormula?: string;
  grammarExamples: string[];
  indonesianNote?: string;
  vocab: StageVocabItem[];
}

export interface StageContentFile {
  stageId: number;
  stageNumber: number;
  unitNumber: number;
  cefrLevel: CefrBaseLevel;
  cefrPlus: CefrPlusLevel;
  title: string;
  focusTag?: string;
  contentStatus?: 'authored' | 'draft';
  grammarFocus: string;
  vocabTheme: string;
  stageType: 'lesson' | 'speaking_drill' | 'boss_roleplay';
  tips: StageTipsCard;
  exercises: StageExercise[];
  reviewExercises: StageExercise[];
}

export interface PhonemeBreakdownItem {
  symbol: string;
  score: number;
  status: 'good' | 'warn' | 'miss';
}

export interface PronunciationWordBreakdown {
  word: string;
  status: 'accurate' | 'needs_work' | 'missed';
  phoneticHint?: string;
  ipa?: string;
  score?: number;
  phonemes?: PhonemeBreakdownItem[];
}

export interface AudioSpeechAnalysis {
  overall_score: number;
  pronunciation_score: number;
  intonation_score: number;
  stress_rhythm_score: number;
  fluency_score: number;
  transcript_heard: string;
  intonation_feedback: string;
  stress_rhythm_feedback: string;
  pronunciation_feedback: string;
  fluency_feedback: string;
  tricky_sounds: string[];
  word_breakdown: PronunciationWordBreakdown[];
}

export interface LiveFeedback {
  transcript_heard: string;
  scores: {
    pronunciation: number;
    intonation: number;
    fluency: number;
    grammar: number;
    vocabulary: number;
  };
  pronunciation_analysis: {
    fluency_score: number;
    summary: string;
    intonation_note: string;
    stress_rhythm_note: string;
    tricky_sounds: string[];
    word_breakdown: PronunciationWordBreakdown[];
  };
  grammar_correction: {
    has_error: boolean;
    original_phrase: string;
    corrected_phrase: string;
    explanation: string;
  };
  native_upgrade: {
    natural_phrase: string;
    why_it_sounds_native: string;
  };
  ai_reply: string;
}

export interface LiveMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
  feedback?: LiveFeedback;
  heardNativeAudio?: boolean;
}

export interface PlacementQuestion {
  id: string;
  cefrLevel: CefrBaseLevel;
  skill: 'grammar' | 'vocabulary' | 'pragmatics' | 'collocation';
  question: string;
  options: string[];
  correctAnswer: string;
  explanation: string;
}

export interface ExamMcqItem {
  id: string;
  section: 'listening' | 'reading' | 'grammar_vocab';
  partLabel: string;
  prompt: string;
  scriptOrPassage?: string;
  options: string[];
  correctOption: string;
  explanation: string;
}

export interface ExamSpeakingPrompt {
  id: string;
  partLabel: string;
  prompt: string;
  bulletPoints?: string[];
  prepSeconds: number;
  speakSeconds: number;
}

export interface ExamWritingPrompt {
  id: string;
  partLabel: string;
  prompt: string;
  contextText?: string;
  minWords: number;
  recommendedMinutes: number;
}

export interface ExamBankFile {
  testId: number;
  code: string;
  title: string;
  category: string;
  scoringScale: string;
  disclaimer: string;
  simplifiedFormatNote?: string;
  listeningItems: ExamMcqItem[];
  readingItems: ExamMcqItem[];
  grammarVocabItems: ExamMcqItem[];
  speakingPrompts: ExamSpeakingPrompt[];
  writingPrompts: ExamWritingPrompt[];
}

export interface ExamTask {
  id: string;
  partLabel: string;
  taskType: 'speaking' | 'writing' | 'mcq';
  section?: 'listening' | 'reading' | 'grammar_vocab' | 'speaking' | 'writing';
  prompt: string;
  contextText?: string;
  scriptOrPassage?: string;
  bulletPoints?: string[];
  prepSeconds?: number;
  speakSeconds?: number;
  minWords?: number;
  options?: string[];
  correctOption?: string;
  explanation?: string;
}

export interface ExamSubscores {
  pronunciation: number;
  intonation_prosody: number;
  fluency: number;
  grammar: number;
  vocabulary: number;
}

export interface ExamScoreReport {
  detected_cefr: CefrPlusLevel;
  score_label: string;
  score_range_label?: string;
  disclaimer?: string;
  numeric_score: number;
  mcq_correct?: number;
  mcq_total?: number;
  mcq_percentage?: number;
  ai_graded_open_responses?: boolean;
  estimated_ielts_band: number;
  estimated_toefl_score: number;
  estimated_toeic_score: number;
  subscores: ExamSubscores;
  overall_summary: string;
  strengths: string[];
  priority_improvements: string[];
  per_task_feedback: Array<{
    taskId: string;
    partLabel: string;
    isCorrect?: boolean;
    critique: string;
    audio_prosody_note: string;
    sample_band9_upgrade: string;
  }>;
  unlocked_stage_id?: number | null;
}

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  icon: string;
  category: 'streak' | 'stages' | 'xp' | 'mastery' | 'skills' | 'exams';
  target: number;
  metric: string;
}

export interface LeagueEntry {
  id: string;
  name: string;
  avatar: string;
  weeklyXp: number;
  isUser: boolean;
  isBot: boolean;
  badge: string;
}

export type SttEngine = 'web_speech' | 'whisper_browser' | 'local_server';
export type TtsEngine = 'studio' | 'browser' | 'local_server';

export interface AppSettings {
  geminiApiKey: string;
  ttsVoice: string;
  speechRate: number;
  dailyXpGoal: number;
  tutorAccent: 'US English' | 'UK English';
  theme: 'light' | 'dark';
  openLearning: boolean;
  unlimitedHearts: boolean;
  soundEffects: boolean;
  showIndonesianGloss: boolean;
  sttEngine: SttEngine;
  ttsEngine: TtsEngine;
  localSpeechUrl: string;
  timezone: string;
}
