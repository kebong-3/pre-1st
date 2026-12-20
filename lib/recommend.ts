import { localDateKey } from "./pet";
import type { Area, Subject } from "./schema";

/** 추천에 쓰는 네 영역(생활·수·글·감정). 영어는 고르는 놀이로 두고 추천하지 않는다 */
export const REC_AREAS = ["life", "math", "korean", "emotion"] as const;
export type RecArea = (typeof REC_AREAS)[number];

type Log = { kind: string; id: string; at: string; subject?: Subject };

/** 기록 하나가 어느 영역인지 */
export function areaOfLog(a: Log): Area | null {
  switch (a.kind) {
    case "scenario":
    case "day":
    case "life":
      return "life";
    case "story":
      // 2부 이야기(tale-…)는 마음·관계, 1부 마을 이야기는 생활
      return a.id.startsWith("tale-") ? "emotion" : "life";
    case "radio":
    case "book":
      return "emotion";
    case "quest":
      return a.subject ?? null;
    default:
      return null;
  }
}

/** 주어진 날짜들 동안 영역별로 몇 번 했는지 */
export function areaCounts(activity: Log[], days: string[]): Record<Area, number> {
  const set = new Set(days);
  const out: Record<Area, number> = { life: 0, korean: 0, math: 0, english: 0, emotion: 0 };
  for (const a of activity) {
    const d = new Date(a.at);
    if (Number.isNaN(d.getTime()) || !set.has(localDateKey(d))) continue;
    const area = areaOfLog(a);
    if (area) out[area]++;
  }
  return out;
}

/**
 * 오늘 추천 3가지: 최근 7일 덜 해 본 영역부터.
 * 같은 횟수면 날짜에 따라 순서를 돌려 매일 조금씩 다르게(같은 날엔 같은 추천).
 */
export function recommendAreas(counts: Record<Area, number>, today: string, n = 3): RecArea[] {
  const seed = [...today].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
  const rot = seed % REC_AREAS.length;
  const order = REC_AREAS.map((a, i) => ({ a, tie: (i - rot + REC_AREAS.length) % REC_AREAS.length }));
  return order
    .sort((x, y) => counts[x.a] - counts[y.a] || x.tie - y.tie)
    .slice(0, n)
    .map((x) => x.a);
}

export type Recommendation = { area: RecArea; emoji: string; title: string; href: string; line: string };

export const REC_META: Record<RecArea, Recommendation> = {
  life: { area: "life", emoji: "🎒", title: "1학년의 하루", href: "/day", line: "교문부터 하교까지 같이 가 볼까?" },
  math: { area: "math", emoji: "🔢", title: "수 놀이", href: "/quest#math", line: "톡톡 세고 모아 보자!" },
  korean: { area: "korean", emoji: "가", title: "한글 놀이", href: "/quest#korean", line: "소리 듣고 글자 찾기!" },
  emotion: { area: "emotion", emoji: "🌈", title: "마음 놀이터", href: "/heart", line: "그림책이랑 라디오가 기다려." },
};

export const AREA_LABEL: Record<Area, { label: string; emoji: string }> = {
  life: { label: "생활", emoji: "🧺" },
  korean: { label: "한글", emoji: "가" },
  math: { label: "수", emoji: "🔢" },
  english: { label: "영어", emoji: "🔠" },
  emotion: { label: "마음", emoji: "💗" },
};

/** 영역별 이번 주 대화 질문(라디오 질문이 모자랄 때) */
export const AREA_QUESTIONS: Record<Area, string> = {
  life: "학교에서 혼자 해 보고 싶은 일이 하나 있다면 뭐야?",
  korean: "오늘 본 글자 중에 네 이름에 들어 있는 글자가 있었어?",
  math: "집에 있는 숟가락을 같이 세어 볼까? 몇 개일까?",
  english: "영어로 아는 말 하나만 알려 줄래?",
  emotion: "이번 주에 제일 기분 좋았던 순간은 언제였어?",
};
