/**
 * 입학까지 남은 밤 세기(보호자가 입학일을 골랐을 때만).
 * 밤마다 스티커 한 장(하루 한 번). 지난 날 빈칸은 보여 주지 않는다(못 한 날이 눈에 띄지 않게).
 * 입학 뒤 4주 동안은 "입학한 지 N일째"로 바뀐다.
 */

import { iGa } from "./josa";

const DAY = 86400000;

/** YYYY-MM-DD → 그날 0시(지역 시간) */
function at(dateKey: string): number {
  const [y, m, d] = dateKey.split("-").map(Number);
  return new Date(y, m - 1, d).getTime();
}

export function isDateKey(s: unknown): s is string {
  if (typeof s !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const [y, m, d] = s.split("-").map(Number);
  const t = new Date(y, m - 1, d);
  return t.getFullYear() === y && t.getMonth() === m - 1 && t.getDate() === d;
}

/** 오늘에서 입학일까지 남은 밤(입학일 당일 0, 지나면 음수) */
export function nightsUntil(entry: string, today: string): number {
  return Math.round((at(entry) - at(today)) / DAY);
}

/** 보호자 설정에 먼저 넣어 둘 날: 오늘 뒤 가장 가까운 3월 2일 */
export function suggestEntry(today: string): string {
  const [y] = today.split("-").map(Number);
  const thisYear = `${y}-03-02`;
  return nightsUntil(thisYear, today) >= 0 ? thisYear : `${y + 1}-03-02`;
}

export type Countdown =
  | { kind: "before"; nights: number; line: string; moons: number }
  | { kind: "today"; line: string }
  | { kind: "after"; day: number; line: string };

/** 한 번에 보여 줄 달 그림은 많아야 14개(그보다 많으면 숫자만) */
export const MAX_MOONS = 14;

export function countdownOf(entry: string, today: string, petName: string): Countdown | null {
  const n = nightsUntil(entry, today);
  if (n > 0) {
    const line = n === 1 ? `내일이 입학식이야! 오늘 밤만 자면 돼. ${petName}도 두근두근!` : `입학까지 ${n}밤 남았어. 하룻밤 자면 하나씩 줄어들어!`;
    return { kind: "before", nights: n, line, moons: Math.min(n, MAX_MOONS) };
  }
  if (n === 0) return { kind: "today", line: `오늘은 입학식! 1학년이 된 걸 축하해. ${iGa(petName)} 응원할게!` };
  const day = -n + 1;
  if (day > 28) return null;
  return { kind: "after", day, line: `입학한 지 ${day}일째! 조금씩 익숙해지고 있어. 힘든 날은 쉬어도 괜찮아.` };
}

/** 오늘 밤 스티커 붙이기: 이미 붙였으면 그대로 */
export function addSticker(stickers: string[], today: string): string[] {
  return stickers.includes(today) ? stickers : [...stickers, today].slice(-60);
}

export const STICKERS = ["⭐", "🌙", "🌈", "🍀", "🎈", "🐣", "🌸"];

/** 날짜마다 정해진 스티커 모양 */
export function stickerOf(dateKey: string): string {
  const n = dateKey.split("-").reduce((a, b) => a + Number(b), 0);
  return STICKERS[n % STICKERS.length];
}
