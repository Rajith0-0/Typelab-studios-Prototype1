export type ThemeId =
  | 'neue-machina'
  | 'satoshi'
  | 'gilroy'
  | 'instrument-serif'
  | 'serika-dark';

export type NavTab = 'practice' | 'stats' | 'themes' | 'settings';

export type TestMode = 'time' | 'words' | 'quote' | 'zen';

export type WordBankId = 'english' | 'english1k' | 'code' | 'literature';

export type SoundPack = 'off' | 'thock' | 'creamy' | 'typewriter' | 'bubble';

export type CaretStyle = 'line' | 'block' | 'underline';

export type TypingFontMode = 'mono' | 'display' | 'sans';

export type GrainLevel = 'off' | 'subtle' | 'editorial';

export interface ThemeSpec {
  id: ThemeId;
  name: string;
  tagline: string;
  specimenLabel: string;
  isDark: boolean;
  metaThemeColor: string;
  swatches: string[];
  displayFont: string;
  uiFont: string;
  vars: {
    bg: string;
    surface: string;
    surfaceStrong: string;
    border: string;
    text: string;
    textTyped: string;
    textUntyped: string;
    muted: string;
    accent: string;
    accentSecondary: string;
    accentInk: string;
    error: string;
    errorExtra: string;
    chartWpm: string;
    chartRaw: string;
    caret: string;
  };
  mesh: {
    base: string;
    blobA: string;
    blobB: string;
    blobC: string;
    blendA: string;
    blendB: string;
    grainBlend: 'overlay' | 'soft-light' | 'multiply';
    defaultGrain: number;
  };
}

export interface TypingSettings {
  themeId: ThemeId;
  mode: TestMode;
  duration: number;
  wordCount: number;
  wordBank: WordBankId;
  punctuation: boolean;
  numbers: boolean;
  soundPack: SoundPack;
  soundVolume: number;
  caretStyle: CaretStyle;
  smoothCaret: boolean;
  typingFont: TypingFontMode;
  fontSize: 'sm' | 'md' | 'lg';
  grainLevel: GrainLevel;
  ambientMotion: boolean;
  showLiveWpm: boolean;
  blindMode: boolean;
  stopOnError: boolean;
  confidenceMode: boolean;
}

export interface SecondSample {
  second: number;
  wpm: number;
  raw: number;
  burst: number;
  errors: number;
}

export interface KeystrokeEvent {
  t: number; // ms since start
  k: string; // key typed or 'Backspace' | 'CtrlBackspace' | 'Space'
  w: number; // word index
  v: string; // full typed value of word after keystroke
  err: boolean;
}

export interface WordResult {
  target: string;
  typed: string;
  correct: boolean;
  hadError: boolean;
  extra: number;
  missed: number;
}

export interface CharBreakdown {
  correct: number;
  incorrect: number;
  extra: number;
  missed: number;
}

export interface TestResult {
  id: string;
  timestamp: number;
  mode: TestMode;
  modeValue: number; // seconds or words or quote length
  wordBank: WordBankId;
  punctuation: boolean;
  numbers: boolean;
  wpm: number;
  raw: number;
  acc: number;
  consistency: number;
  burst: number;
  elapsedSeconds: number;
  chars: CharBreakdown;
  timeline: SecondSample[];
  words: WordResult[];
  replay: KeystrokeEvent[];
  isPersonalBest?: boolean;
  quoteAuthor?: string;
}

export const DEFAULT_SETTINGS: TypingSettings = {
  themeId: 'neue-machina',
  mode: 'time',
  duration: 15,
  wordCount: 25,
  wordBank: 'english',
  punctuation: false,
  numbers: false,
  soundPack: 'thock',
  soundVolume: 0.45,
  caretStyle: 'line',
  smoothCaret: true,
  typingFont: 'mono',
  fontSize: 'md',
  grainLevel: 'editorial',
  ambientMotion: true,
  showLiveWpm: true,
  blindMode: false,
  stopOnError: false,
  confidenceMode: false,
};
