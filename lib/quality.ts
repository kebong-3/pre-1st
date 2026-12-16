/**
 * 마을 화면 품질 자동 조절: 느린 기기에서 프레임이 계속 낮으면 한 단계씩 낮춘다.
 * 0 기본 · 1 화면 해상도 1배 + 그림자 3프레임마다 · 2 그림자 끄기
 * 올리지는 않는다(왔다 갔다 하면 더 버벅인다). 저장하지 않고 들어올 때마다 다시 잰다
 * (한 번 잠깐 느렸다고 계속 낮은 화질로 남지 않게).
 */

export type Quality = 0 | 1 | 2;

/** 낮다고 볼 프레임(초당) */
export const LOW_FPS = 38;
/** 연속 몇 초 낮으면 내릴지 */
export const LOW_SECONDS = 3;
/** 처음 이만큼(초)은 불러오는 중이라 재지 않는다 */
export const WARMUP_SECONDS = 3;

export type QualityMeter = { level: Quality; lowRun: number; seconds: number };

export function startMeter(level: Quality): QualityMeter {
  return { level, lowRun: 0, seconds: 0 };
}

/** 1초마다 그 초의 프레임 수를 넣는다. 화면이 숨었던 초는 null(세지 않음) */
export function meterSecond(m: QualityMeter, fps: number | null): QualityMeter {
  const seconds = m.seconds + 1;
  if (fps === null || seconds <= WARMUP_SECONDS) return { ...m, seconds, lowRun: 0 };
  const lowRun = fps < LOW_FPS ? m.lowRun + 1 : 0;
  if (lowRun >= LOW_SECONDS && m.level < 2) return { level: (m.level + 1) as Quality, lowRun: 0, seconds: 0 };
  return { ...m, seconds, lowRun };
}
