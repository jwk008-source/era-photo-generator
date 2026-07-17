import type { Intent } from '../types';

// Web Audio API로 개와 비슷한 소리를 합성합니다.
// 실제 "개 언어"는 아니지만, 의도별로 어울리는 톤/리듬의 소리를 만들어
// 강아지의 반응을 유도하는 재미 기능입니다. (별도 오디오 파일 불필요)

// 한 번의 "짖음/부름" 단위
interface Woof {
  at: number;        // 시작 시각(초, 상대)
  freq: number;      // 시작 주파수(Hz)
  freqEnd: number;   // 끝 주파수(Hz) — 억양(피치 컨투어)
  dur: number;       // 길이(초)
  gain: number;      // 음량 0~1
  noise: number;     // 거친 숨소리 성분 비율 0~1 (짖음은 높게, 낑낑은 낮게)
}

let sharedCtx: AudioContext | null = null;
const getCtx = (): AudioContext => {
  if (!sharedCtx) {
    const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    sharedCtx = new Ctor();
  }
  return sharedCtx;
};

// 짧은 잡음 버퍼(1초) — 숨/거친 성분용
let noiseBuffer: AudioBuffer | null = null;
const getNoiseBuffer = (ctx: AudioContext): AudioBuffer => {
  if (!noiseBuffer || noiseBuffer.sampleRate !== ctx.sampleRate) {
    const len = ctx.sampleRate;
    noiseBuffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  }
  return noiseBuffer;
};

const scheduleWoof = (ctx: AudioContext, out: GainNode, start: number, w: Woof) => {
  const t = start + w.at;
  const end = t + w.dur;

  // 톤 성분: 성대 진동을 흉내낸 sawtooth + 피치 컨투어
  const osc = ctx.createOscillator();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(w.freq, t);
  osc.frequency.exponentialRampToValueAtTime(Math.max(40, w.freqEnd), end);

  // 개 목소리 대역을 강조하는 밴드패스
  const band = ctx.createBiquadFilter();
  band.type = 'bandpass';
  band.frequency.setValueAtTime(w.freq * 1.5, t);
  band.Q.value = 2.5;

  const toneGain = ctx.createGain();
  const g = w.gain;
  toneGain.gain.setValueAtTime(0.0001, t);
  toneGain.gain.exponentialRampToValueAtTime(g, t + 0.012);          // 빠른 어택
  toneGain.gain.exponentialRampToValueAtTime(0.0001, end);           // 감쇠

  osc.connect(band).connect(toneGain).connect(out);
  osc.start(t);
  osc.stop(end + 0.02);

  // 거친 숨소리 성분: 필터링된 노이즈
  if (w.noise > 0.01) {
    const noise = ctx.createBufferSource();
    noise.buffer = getNoiseBuffer(ctx);
    const nBand = ctx.createBiquadFilter();
    nBand.type = 'bandpass';
    nBand.frequency.setValueAtTime(w.freq * 1.2, t);
    nBand.Q.value = 1.2;
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.0001, t);
    nGain.gain.exponentialRampToValueAtTime(g * w.noise, t + 0.01);
    nGain.gain.exponentialRampToValueAtTime(0.0001, end);
    noise.connect(nBand).connect(nGain).connect(out);
    noise.start(t);
    noise.stop(end + 0.02);
  }
};

// 의도별 소리 패턴 정의
const buildPattern = (intent: Intent): Woof[] => {
  switch (intent) {
    case 'play': // 신나는 높은 이중 짖음
      return [
        { at: 0.00, freq: 620, freqEnd: 520, dur: 0.16, gain: 0.5, noise: 0.6 },
        { at: 0.22, freq: 700, freqEnd: 560, dur: 0.16, gain: 0.55, noise: 0.6 },
        { at: 0.46, freq: 660, freqEnd: 500, dur: 0.18, gain: 0.5, noise: 0.55 },
      ];
    case 'walk': // 들뜬 빠른 연속 짖음
      return [
        { at: 0.00, freq: 640, freqEnd: 560, dur: 0.12, gain: 0.5, noise: 0.6 },
        { at: 0.16, freq: 680, freqEnd: 580, dur: 0.12, gain: 0.55, noise: 0.6 },
        { at: 0.32, freq: 720, freqEnd: 600, dur: 0.12, gain: 0.55, noise: 0.6 },
        { at: 0.48, freq: 700, freqEnd: 560, dur: 0.14, gain: 0.5, noise: 0.6 },
      ];
    case 'come': // 부드럽게 부르는 두 번의 상승 억양
      return [
        { at: 0.00, freq: 380, freqEnd: 520, dur: 0.28, gain: 0.45, noise: 0.25 },
        { at: 0.40, freq: 420, freqEnd: 600, dur: 0.30, gain: 0.5, noise: 0.25 },
      ];
    case 'food': // 기대에 찬 두 번의 짖음
      return [
        { at: 0.00, freq: 520, freqEnd: 440, dur: 0.16, gain: 0.5, noise: 0.5 },
        { at: 0.26, freq: 560, freqEnd: 460, dur: 0.18, gain: 0.55, noise: 0.5 },
      ];
    case 'praise': // 다정하게 내려가는 두 음
      return [
        { at: 0.00, freq: 480, freqEnd: 420, dur: 0.26, gain: 0.4, noise: 0.2 },
        { at: 0.34, freq: 440, freqEnd: 360, dur: 0.30, gain: 0.42, noise: 0.2 },
      ];
    case 'calm': // 낮고 긴 부드러운 소리
      return [
        { at: 0.00, freq: 240, freqEnd: 200, dur: 0.55, gain: 0.4, noise: 0.15 },
      ];
    case 'no': // 짧고 단호한 낮은 짖음
      return [
        { at: 0.00, freq: 300, freqEnd: 180, dur: 0.20, gain: 0.6, noise: 0.5 },
      ];
    case 'love': // 포근한 낑낑거림(부드러운 글라이드)
      return [
        { at: 0.00, freq: 420, freqEnd: 520, dur: 0.35, gain: 0.35, noise: 0.1 },
        { at: 0.38, freq: 500, freqEnd: 400, dur: 0.40, gain: 0.35, noise: 0.1 },
      ];
    default:
      return [{ at: 0, freq: 500, freqEnd: 400, dur: 0.2, gain: 0.5, noise: 0.5 }];
  }
};

// 의도에 맞는 개 소리를 재생합니다. 재생 총 길이(초)를 반환합니다.
export const playIntent = async (intent: Intent): Promise<number> => {
  const ctx = getCtx();
  if (ctx.state === 'suspended') {
    await ctx.resume();
  }
  const master = ctx.createGain();
  master.gain.value = 0.9;
  master.connect(ctx.destination);

  const pattern = buildPattern(intent);
  const start = ctx.currentTime + 0.05;
  pattern.forEach((w) => scheduleWoof(ctx, master, start, w));

  const last = pattern[pattern.length - 1];
  return last.at + last.dur + 0.1;
};
