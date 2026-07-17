import type { Intent } from './types';

export interface IntentDef {
  id: Intent;
  /** 버튼에 표시되는 한국어 라벨 */
  label: string;
  emoji: string;
  /** "이렇게 말하는 중" 문구 */
  phrase: string;
  /** 설명 */
  desc: string;
}

// 사람 → 개: 의도별로 재생할 합성음 정의
export const INTENTS: IntentDef[] = [
  { id: 'play',   label: '놀자!',     emoji: '🎾', phrase: '같이 놀자!',        desc: '신나는 놀이 초대 소리' },
  { id: 'come',   label: '이리 와',   emoji: '👋', phrase: '이리 와, 여기야!',   desc: '부드럽게 부르는 소리' },
  { id: 'praise', label: '잘했어',    emoji: '⭐', phrase: '아주 잘했어!',       desc: '칭찬하는 다정한 소리' },
  { id: 'calm',   label: '진정해',    emoji: '🧘', phrase: '괜찮아, 진정해.',    desc: '낮고 차분한 안심 소리' },
  { id: 'no',     label: '안 돼',     emoji: '✋', phrase: '안 돼, 그만.',       desc: '짧고 단호한 소리' },
  { id: 'walk',   label: '산책 갈까', emoji: '🦮', phrase: '산책 가자!',        desc: '들뜬 외출 신호' },
  { id: 'food',   label: '밥 먹자',   emoji: '🍖', phrase: '맛있는 거 먹자!',    desc: '밥 시간 부르는 소리' },
  { id: 'love',   label: '사랑해',    emoji: '❤️', phrase: '사랑해, 착하지.',    desc: '포근하고 애정 어린 소리' },
];
