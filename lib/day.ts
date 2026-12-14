import { matchesConditions } from "./conditions";
import type { DayFlow, OptionProfile, Place } from "./schema";

/** 아이 설정에 맞는 장면만 순서대로 */
export function scenesFor(flow: DayFlow, profile: OptionProfile | null) {
  return flow.scenes.filter((s) => matchesConditions(s.conditions, profile));
}

/** 이어 하기: 저장된 장면이 지금 목록에 없으면 처음부터 */
export function resumeIndex(flow: DayFlow, profile: OptionProfile | null, sceneId: string | undefined): number {
  if (!sceneId) return 0;
  const i = scenesFor(flow, profile).findIndex((s) => s.id === sceneId);
  return i < 0 ? 0 : i;
}

export const PLACE_META: Record<Place, { label: string; emoji: string; deco: string; from: string; to: string }> = {
  home: { label: "우리 집", emoji: "🏠", deco: "🛏️🪥👕", from: "from-amber-100", to: "to-orange-200" },
  gate: { label: "교문", emoji: "🏫", deco: "🚸🌳👨‍👩‍👧", from: "from-sky-100", to: "to-emerald-200" },
  hallway: { label: "복도·신발장", emoji: "👟", deco: "🗄️🪟🚪", from: "from-slate-100", to: "to-sky-200" },
  classroom: { label: "교실", emoji: "🧑‍🏫", deco: "📚✏️🪑", from: "from-yellow-100", to: "to-amber-200" },
  toilet: { label: "화장실", emoji: "🚻", deco: "🧼🧻🚰", from: "from-cyan-100", to: "to-sky-200" },
  lunchroom: { label: "급식실", emoji: "🍱", deco: "🥛🥢🍚", from: "from-lime-100", to: "to-green-200" },
  playground: { label: "운동장", emoji: "⚽", deco: "🛝🌳🏃", from: "from-green-100", to: "to-emerald-200" },
  after: { label: "방과 후", emoji: "🎒", deco: "🏠🧸📒", from: "from-violet-100", to: "to-pink-200" },
};
