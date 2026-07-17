// 녹음된 오디오를 Gemini가 확실히 이해하는 16kHz mono WAV(base64)로 변환합니다.
// MediaRecorder는 브라우저마다 webm/ogg 등 다른 포맷을 만들기 때문에,
// 디코딩 후 WAV로 재인코딩해 호환성을 높입니다.

type AudioContextCtor = typeof AudioContext;

const getAudioContext = (): AudioContext => {
  const Ctor: AudioContextCtor =
    window.AudioContext || (window as unknown as { webkitAudioContext: AudioContextCtor }).webkitAudioContext;
  return new Ctor();
};

const arrayBufferToBase64 = (buffer: ArrayBuffer): string => {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  const chunkSize = 0x8000; // 스택 초과 방지를 위해 나눠서 처리
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode.apply(null, Array.from(chunk));
  }
  return btoa(binary);
};

// AudioBuffer(mono) → 16-bit PCM WAV
const encodeWav = (samples: Float32Array, sampleRate: number): ArrayBuffer => {
  const buffer = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(buffer);

  const writeString = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
  };

  writeString(0, 'RIFF');
  view.setUint32(4, 36 + samples.length * 2, true);
  writeString(8, 'WAVE');
  writeString(12, 'fmt ');
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // PCM format
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true); // byte rate
  view.setUint16(32, 2, true); // block align
  view.setUint16(34, 16, true); // bits per sample
  writeString(36, 'data');
  view.setUint32(40, samples.length * 2, true);

  let offset = 44;
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    offset += 2;
  }
  return buffer;
};

const TARGET_RATE = 16000;

export interface WavResult {
  base64: string;
  dataUrl: string;
  durationSec: number;
}

export const blobToWav = async (blob: Blob): Promise<WavResult> => {
  const arrayBuffer = await blob.arrayBuffer();
  const ctx = getAudioContext();
  let decoded: AudioBuffer;
  try {
    decoded = await ctx.decodeAudioData(arrayBuffer.slice(0));
  } finally {
    // Safari는 close가 Promise를 반환하지 않을 수 있어 방어적으로 처리
    ctx.close().catch(() => {});
  }

  // 16kHz mono로 리샘플링
  const frameCount = Math.max(1, Math.ceil(decoded.duration * TARGET_RATE));
  const OfflineCtor =
    window.OfflineAudioContext ||
    (window as unknown as { webkitOfflineAudioContext: typeof OfflineAudioContext }).webkitOfflineAudioContext;
  const offline = new OfflineCtor(1, frameCount, TARGET_RATE);
  const source = offline.createBufferSource();
  source.buffer = decoded;
  source.connect(offline.destination);
  source.start(0);
  const rendered = await offline.startRendering();

  const samples = rendered.getChannelData(0);
  const wav = encodeWav(samples, TARGET_RATE);
  const base64 = arrayBufferToBase64(wav);

  return {
    base64,
    dataUrl: `data:audio/wav;base64,${base64}`,
    durationSec: decoded.duration,
  };
};
