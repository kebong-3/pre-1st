"use client";

import { useSyncExternalStore } from "react";
import { dayPartOf, type DayPart } from "@/lib/daypart";

const subscribe = (cb: () => void) => {
  const id = setInterval(cb, 60_000);
  return () => clearInterval(id);
};
const read = (): DayPart => dayPartOf(new Date().getHours());
/** 서버·첫 렌더는 낮, 이후 기기 시계로. 1분마다 다시 본다 */
export function useDayPart(): DayPart {
  return useSyncExternalStore(subscribe, read, () => "day");
}
