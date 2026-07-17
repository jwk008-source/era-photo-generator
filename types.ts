// --- Dog Sound Translator Types ---

// Intents the human can "speak" back to the dog (사람 → 개)
export type Intent =
  | 'play'
  | 'come'
  | 'praise'
  | 'calm'
  | 'no'
  | 'walk'
  | 'food'
  | 'love';

// Result of interpreting a recorded dog sound (개 → 사람)
export interface DogInterpretation {
  /** 짧은 감정 라벨, 예: "경계/불안" */
  emotion: string;
  /** 감정을 나타내는 이모지, 예: "🐕" */
  emoji: string;
  /** 소리 종류, 예: "짖음", "낑낑", "으르렁", "하울링" */
  soundType: string;
  /** 개가 하려는 말 (한국어 한두 문장) */
  meaning: string;
  /** 추정 신뢰도 0-100 */
  confidence: number;
  /** 보호자를 위한 짧은 조언 */
  tip: string;
  /** 개 소리가 아니라고 판단되면 true */
  notADog?: boolean;
}

// One saved entry in the personal dog-sound dictionary
export interface SavedEntry {
  id: string;
  createdAt: number;
  /** data:audio/wav;base64 형태로 저장되어 새로고침 후에도 재생 가능 */
  audioDataUrl: string;
  interpretation: DogInterpretation;
}
