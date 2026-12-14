"use client";

import { useSyncExternalStore } from "react";
import { create } from "zustand";
import { persist, type PersistStorage } from "zustand/middleware";
import { z } from "zod";
import {
  OptionProfileSchema,
  ProgressSchema,
  SubjectSchema,
  type OptionProfile,
  type Progress,
  type Subject,
} from "./schema";

export const ActivitySchema = z.object({
  kind: z.enum(["scenario", "quest"]),
  id: z.string(),
  at: z.string(),
  stars: z.number().int().min(0),
  subject: SubjectSchema.optional(),
  correct: z.number().int().min(0).optional(),
  total: z.number().int().min(0).optional(),
});
export type Activity = z.infer<typeof ActivitySchema>;

const MAX_LOG = 300;

/** JSON 파싱 실패·저장 공간 부족·사생활 보호 모드에서도 예외를 던지지 않는 저장소 */
const safeStorage: PersistStorage<PersistedState> = {
  getItem: (name) => {
    if (typeof window === "undefined") return null;
    try {
      const raw = localStorage.getItem(name);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return typeof parsed === "object" && parsed !== null && "state" in parsed
        ? parsed
        : { state: parsed, version: 1 };
    } catch {
      return null;
    }
  },
  setItem: (name, value) => {
    if (typeof window === "undefined") return;
    try {
      localStorage.setItem(name, JSON.stringify(value));
    } catch {
      /* 저장 실패는 무시: 앱 사용은 계속 가능 */
    }
  },
  removeItem: (name) => {
    if (typeof window === "undefined") return;
    try {
      localStorage.removeItem(name);
    } catch {
      /* noop */
    }
  },
};

export const EMPTY_PROGRESS: Progress = {
  completedScenarioIds: [],
  questResults: {},
  checklistDoneIds: [],
  stars: 0,
};

type PersistedState = {
  progress: Progress;
  profile: OptionProfile | null;
  activity: Activity[];
};

type Actions = {
  /** 시나리오를 처음 완료하면 별 1개. 받은 별 개수를 돌려준다 */
  completeScenario: (id: string) => number;
  /** 퀘스트 한 판 결과 저장. 한 판 끝까지 하면 별 1개 */
  recordQuest: (subject: Subject, correct: number, total: number) => number;
  toggleChecklist: (id: string) => void;
  setProfile: (profile: OptionProfile) => void;
  resetAll: () => void;
};

export type AppState = PersistedState & Actions;

const nowIso = () => new Date().toISOString();
const pushLog = (log: Activity[], a: Activity) => [...log, a].slice(-MAX_LOG);

/** localStorage 값이 손상돼도 앱이 깨지지 않도록 필드별로 검증 후 병합 */
export function sanitizePersisted(raw: unknown): PersistedState {
  const obj = (typeof raw === "object" && raw !== null ? raw : {}) as Record<string, unknown>;
  const progress = ProgressSchema.safeParse(obj.progress);
  const profile = OptionProfileSchema.safeParse(obj.profile);
  const activity = z.array(z.unknown()).safeParse(obj.activity);
  return {
    progress: progress.success
      ? {
          ...progress.data,
          completedScenarioIds: [...new Set(progress.data.completedScenarioIds)],
          checklistDoneIds: [...new Set(progress.data.checklistDoneIds)],
        }
      : EMPTY_PROGRESS,
    profile: profile.success ? profile.data : null,
    activity: activity.success
      ? activity.data.flatMap((a) => {
          const r = ActivitySchema.safeParse(a);
          return r.success ? [r.data] : [];
        }).slice(-MAX_LOG)
      : [],
  };
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      progress: EMPTY_PROGRESS,
      profile: null,
      activity: [],

      completeScenario: (id) => {
        const { progress, activity } = get();
        const first = !progress.completedScenarioIds.includes(id);
        const stars = first ? 1 : 0;
        set({
          progress: {
            ...progress,
            completedScenarioIds: first ? [...progress.completedScenarioIds, id] : progress.completedScenarioIds,
            stars: progress.stars + stars,
          },
          activity: pushLog(activity, { kind: "scenario", id, at: nowIso(), stars }),
        });
        return stars;
      },

      recordQuest: (subject, correct, total) => {
        const { progress, activity } = get();
        const prev = progress.questResults[subject];
        const at = nowIso();
        const stars = 1;
        set({
          progress: {
            ...progress,
            questResults: {
              ...progress.questResults,
              [subject]: {
                correct: (prev?.correct ?? 0) + correct,
                total: (prev?.total ?? 0) + total,
                lastPlayedAt: at,
              },
            },
            stars: progress.stars + stars,
          },
          activity: pushLog(activity, { kind: "quest", id: subject, subject, at, stars, correct, total }),
        });
        return stars;
      },

      toggleChecklist: (id) => {
        const { progress } = get();
        const done = progress.checklistDoneIds.includes(id);
        set({
          progress: {
            ...progress,
            checklistDoneIds: done
              ? progress.checklistDoneIds.filter((x) => x !== id)
              : [...progress.checklistDoneIds, id],
          },
        });
      },

      setProfile: (profile) => set({ profile }),

      resetAll: () => set({ progress: EMPTY_PROGRESS, profile: null, activity: [] }),
    }),
    {
      name: "tomorrow-first-grade",
      version: 1,
      storage: safeStorage,
      partialize: (s) => ({ progress: s.progress, profile: s.profile, activity: s.activity }),
      merge: (persisted, current) => ({ ...current, ...sanitizePersisted(persisted) }),
    },
  ),
);

/** localStorage 복원이 끝났는지. 서버 렌더·첫 렌더에서는 false */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    (cb) => useAppStore.persist.onFinishHydration(cb),
    () => useAppStore.persist.hasHydrated(),
    () => false,
  );
}
