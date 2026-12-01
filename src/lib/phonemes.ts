import phonemesData from '../../content/phonemes.json';

export interface MinimalPairItem {
  a: string;
  b: string;
  ipaA: string;
  ipaB: string;
  exampleA: string;
  exampleB: string;
}

export interface PhonemeModule {
  id: string;
  symbol: string;
  name: string;
  difficulty: 'Core' | 'Intermediate' | 'Advanced';
  mouthGuide: string;
  commonMistake: string;
  minimalPairs: MinimalPairItem[];
  drillSentences: string[];
}

export const PHONEME_MODULES: PhonemeModule[] = phonemesData as PhonemeModule[];
export const ELSA_PHONEME_MODULES = PHONEME_MODULES;

export function getAllMinimalPairs(): Array<MinimalPairItem & { moduleId: string; symbol: string; mouthGuide: string }> {
  return PHONEME_MODULES.flatMap((mod) =>
    mod.minimalPairs.map((pair) => ({
      ...pair,
      moduleId: mod.id,
      symbol: mod.symbol,
      mouthGuide: mod.mouthGuide,
    }))
  );
}
