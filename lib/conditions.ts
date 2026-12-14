import type { Condition, OptionProfile } from "./schema";

export function getProfileValue(profile: OptionProfile, field: Condition["field"]): string | boolean {
  const [head, tail] = field.split(".") as [keyof OptionProfile, string | undefined];
  const v = profile[head];
  if (tail && typeof v === "object" && v !== null) return (v as Record<string, boolean>)[tail];
  return v as string | boolean;
}

/**
 * conditions가 없으면 항상 노출. 있으면 프로필이 모든 조건을 만족할 때만 노출.
 * 프로필이 아직 없으면 조건 달린 콘텐츠는 숨긴다(아이 상황을 모르므로).
 */
export function matchesConditions(
  conditions: Condition[] | undefined,
  profile: OptionProfile | null,
): boolean {
  if (!conditions || conditions.length === 0) return true;
  if (!profile) return false;
  return conditions.every((c) => getProfileValue(profile, c.field) === c.equals);
}
