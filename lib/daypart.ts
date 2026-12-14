/** 하루 때: 배경 하늘만 바꾼다(놀이·보상은 시간과 무관) */
export type DayPart = "day" | "evening" | "night";

export function dayPartOf(hour: number): DayPart {
  if (hour >= 19 || hour < 6) return "night";
  if (hour >= 17) return "evening";
  return "day";
}
