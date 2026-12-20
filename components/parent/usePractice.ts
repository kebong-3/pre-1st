"use client";

import { useMemo } from "react";
import { scenarioById } from "@/lib/content";
import { lastDays, localDateKey } from "@/lib/pet";
import { doneAreas, practiceReport } from "@/lib/practice";
import { useAppStore } from "@/lib/store";

const dayOf = (iso: string) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? null : localDateKey(d);
};

/** 최근 7일: 집에서 연습하면 좋은 영역(최대 3)과 잘한 영역(최대 3). 보호자 화면 전용 */
export function usePracticeWeek() {
  const log = useAppStore((s) => s.practiceLog);
  const activity = useAppStore((s) => s.activity);
  return useMemo(() => {
    const days = lastDays(7);
    const set = new Set(days);
    const done = doneAreas(activity, (id) => scenarioById.get(id)?.category).filter((d) => {
      const k = dayOf(d.at);
      return k !== null && set.has(k);
    });
    return practiceReport(log, done, days, dayOf);
  }, [log, activity]);
}
