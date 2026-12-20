"use client";

import { useMemo } from "react";
import { lookOf, schoolBadgeCount, type DecorSnapshot, type PetLook } from "@/lib/decor";
import { stageFromXp } from "@/lib/pet";
import { useAppStore } from "@/lib/store";

/** 지금 받을 수 있는 꾸미기 조건 */
export function useDecorSnapshot(): DecorSnapshot {
  const xp = useAppStore((s) => s.xp);
  const books = useAppStore((s) => s.booksRead.length);
  const radio = useAppStore((s) => s.radioDone.length);
  const days = useAppStore((s) => s.dayStamps);
  const profile = useAppStore((s) => s.profile);
  const completed = useAppStore((s) => s.progress.completedScenarioIds);
  const stars = useAppStore((s) => s.progress.stars);
  const checkins = useAppStore((s) => s.moods.length);
  const tales = useAppStore((s) => s.taleDone);
  const schoolBadges = useMemo(() => schoolBadgeCount(profile, completed), [profile, completed]);
  return useMemo(() => ({ stage: stageFromXp(xp), books, radio, days, schoolBadges, stars, checkins, tales }), [xp, books, radio, days, schoolBadges, stars, checkins, tales]);
}

/** 저장된 꾸미기 중 실제로 그릴 모습 */
export function usePetLook(): PetLook {
  const outfit = useAppStore((s) => s.outfit);
  const snap = useDecorSnapshot();
  return useMemo(() => lookOf(outfit, snap), [outfit, snap]);
}
