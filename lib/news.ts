/**
 * 광장 마을 소식판: 오늘 할 거리 세 칸(편지·부탁·텃밭).
 * 모두 하고 싶을 때만 하는 것. 다 한 칸은 ✓만 붙이고 재촉하지 않는다.
 */

import { CHARACTERS } from "./cast";
import { errandShort, type Errand, type ErrandState } from "./errand";
import { BLOOM_DAYS, plotStage, PLOTS, seedsLeft, type GardenState } from "./garden";
import { hasNewLetter, senderName, todayLetter, type LetterState } from "./letters";
import type { NatureState } from "./nature";

export type NewsId = "letter" | "errand" | "garden";
export type NewsItem = { id: NewsId; emoji: string; label: string; line: string; done: boolean };

export type NewsSource = {
  today: string;
  letter: LetterState;
  lettersRead: string[];
  errand: Errand;
  /** 오늘 기준 부탁 상태(errandToday) */
  errandState: ErrandState;
  /** 부탁한 것을 다 했는지(errandMet) */
  errandReady: boolean;
  garden: GardenState;
  nature: NatureState;
};

function letterNews(s: NewsSource): NewsItem {
  if (!hasNewLetter(s.letter, s.today)) return { id: "letter", emoji: "💌", label: "편지 읽었어", line: "오늘 편지는 다 읽었어. 내일 또 올 거야!", done: true };
  const l = todayLetter(s.letter, s.today, s.lettersRead);
  return { id: "letter", emoji: "💌", label: "새 편지", line: `우리 집 우체통에 ${senderName(l)}의 편지가 왔어!`, done: false };
}

function errandNews(s: NewsSource): NewsItem {
  const name = CHARACTERS[s.errand.who].name;
  if (s.errandState.done) return { id: "errand", emoji: "📮", label: "부탁 들어줬어", line: `${name}의 부탁을 들어줬어. 고마워했어!`, done: true };
  if (s.errandReady) return { id: "errand", emoji: "📮", label: "알려 주기", line: `부탁한 걸 다 했어! ${name}에게 알려 주러 가자.`, done: false };
  if (s.errandState.asked) return { id: "errand", emoji: "📮", label: "부탁 하는 중", line: `${errandShort(s.errand)}. 다 하면 ${name}에게 알려 주자!`, done: false };
  return { id: "errand", emoji: "📮", label: `${name.split(" ")[0]} 부탁`, line: `${name}에게 부탁이 있대. 만나러 가 볼까?`, done: false };
}

/** 텃밭: 핀 꽃 → 물 줄 칸 → 심을 칸 순서로 알려 준다 */
export function gardenNews(g: GardenState, n: NatureState, today: string): NewsItem {
  const plots = g.plots.filter((p) => p);
  const bloom = plots.filter((p) => plotStage(p) >= BLOOM_DAYS).length;
  if (bloom) return { id: "garden", emoji: "🌻", label: "꽃이 폈어", line: `텃밭에 해바라기가 ${bloom}송이 피었어! 씨앗을 받으러 가자.`, done: false };
  const thirsty = plots.filter((p) => p && !p.watered.includes(today)).length;
  if (thirsty) return { id: "garden", emoji: "🌱", label: `물 줄 칸 ${thirsty}`, line: `텃밭에 물을 기다리는 칸이 ${thirsty}개 있어.`, done: false };
  const empty = PLOTS - plots.length;
  if (empty && seedsLeft(n, g) > 0) return { id: "garden", emoji: "🌱", label: "씨앗 심기", line: "씨앗이 있어! 텃밭 빈칸에 심어 볼까?", done: false };
  if (plots.length) return { id: "garden", emoji: "🌱", label: "물 줬어", line: "텃밭은 오늘 물을 다 줬어. 내일 쑥 자라 있을 거야!", done: true };
  return { id: "garden", emoji: "🌱", label: "씨앗 찾기", line: "반짝이는 땅을 파면 해바라기 씨앗이 나올 때가 있어.", done: false };
}

export function newsItems(s: NewsSource): NewsItem[] {
  return [letterNews(s), errandNews(s), gardenNews(s.garden, s.nature, s.today)];
}

export function newsIntro(items: NewsItem[]): string {
  if (items.every((i) => i.done)) return "오늘 마을 일을 다 했어! 이제 마음껏 놀자.";
  return "오늘 마을 소식이야! 하고 싶은 걸 골라 봐. 고르면 펫이 그곳으로 가.";
}

/** 아직 안 한 칸 수(소식판 램프) */
export function newsLeft(items: NewsItem[]): number {
  return items.filter((i) => !i.done).length;
}
