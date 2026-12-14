import { localDateKey } from "./pet";

/** 자막만으로 들을 때 한 줄을 보여 주는 시간(글자 수 기준, 2.5~9초) */
export function subtitleMs(text: string): number {
  return Math.min(9000, Math.max(2500, [...text].length * 180));
}

/**
 * 음성이 너무 빨리 끝났을 때(음성 없음·오류) 자막을 읽을 시간을 더 기다린다.
 * 실제로 읽어 줬다면 보통 이미 충분히 지나 있으므로 거의 기다리지 않는다.
 */
export function extraWaitMs(text: string, elapsedMs: number): number {
  return Math.max(0, Math.round(subtitleMs(text) * 0.6) - elapsedMs);
}

/** 주어진 날짜들에 들은 라디오 id(최근 들은 순, 중복 없이) */
export function recentRadioIds(activity: { kind: string; id: string; at: string }[], days: string[]): string[] {
  const set = new Set(days);
  const ids = activity
    .filter((a) => {
      const d = new Date(a.at);
      return a.kind === "radio" && !Number.isNaN(d.getTime()) && set.has(localDateKey(d));
    })
    .map((a) => a.id)
    .reverse();
  return [...new Set(ids)];
}
