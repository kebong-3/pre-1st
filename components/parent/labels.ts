import type { ChecklistCategory } from "@/lib/schema";

export const CATEGORY_LABELS_CHECKLIST: Record<ChecklistCategory, string> = {
  supplies: "준비물",
  "self-care": "생활 자립",
  social: "관계·말하기",
  classroom: "교실 생활",
  academic: "기초 학습",
  admin: "행정·일정",
};
