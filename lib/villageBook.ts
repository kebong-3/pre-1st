/**
 * 도감의 "마을 살이 기록": 피운 해바라기, 이웃 친구(선물), 들어준 부탁.
 * 내 기록만 보여 준다(남과 비교·순위 없음).
 */

import { CHARACTERS, type VillageId } from "./cast";
import type { ErrandState } from "./errand";
import { FAVORITE, type GardenState } from "./garden";
import { LETTER_BY_ID } from "./letters";
import { NATURE_BY_ID } from "./nature";

export const NEIGHBORS: VillageId[] = ["bori", "popo", "tori", "nuri", "nabi", "ttaeng", "kkokkal", "bangah", "hotteok"];

export type NeighborCard = { id: VillageId; name: string; gifts: number; favorite: string | null; favoriteName: string | null };

/** 선물을 한 번이라도 한 이웃은 좋아하는 과일을 알게 된다 */
export function neighborCards(g: GardenState): NeighborCard[] {
  return NEIGHBORS.map((id) => {
    const gifts = g.gifts[id] ?? 0;
    const f = NATURE_BY_ID.get(FAVORITE[id])!;
    return { id, name: CHARACTERS[id].name, gifts, favorite: gifts ? f.emoji : null, favoriteName: gifts ? f.name : null };
  });
}

/** 이웃 카드를 톡 했을 때 */
export function neighborLine(c: NeighborCard): string {
  if (!c.gifts) return `${c.name}. 아직 선물을 안 했어. 바구니 과일을 선물해 볼까?`;
  return `${c.name}. 좋아하는 과일은 ${c.favoriteName}! 선물을 ${c.gifts}번 했어.`;
}

/** 해바라기 줄에 그릴 꽃(너무 길어지지 않게 10송이까지) */
export function sunflowerRow(bloomed: number): number {
  return Math.min(10, Math.max(0, bloomed));
}

/** 마을 살이 기록 첫 줄(읽어 주기) */
export function villageIntro(g: GardenState, e: ErrandState): string {
  const friends = NEIGHBORS.filter((id) => (g.gifts[id] ?? 0) > 0).length;
  if (!g.bloomed && !friends && !e.total) return "이웃에게 과일을 선물하고, 텃밭에 해바라기를 키우고, 이웃의 부탁을 들어주면 여기에 적혀.";
  const parts = [
    g.bloomed ? `해바라기 ${g.bloomed}송이를 피웠고` : null,
    friends ? `이웃 ${friends}명에게 선물했고` : null,
    e.total ? `부탁을 ${e.total}번 들어줬어` : null,
  ].filter(Boolean) as string[];
  // 마지막 말은 "~했어"로 끝나게
  const last = parts.length - 1;
  parts[last] = parts[last].replace(/피웠고$/, "피웠어").replace(/선물했고$/, "선물했어");
  return `${parts.join(", ")}. 멋진 마을 친구야!`;
}

/* ---------- 보호자 리포트: 마을 살이 ---------- */

export type VillageReport = { lines: string[]; ask: { from: string; text: string } | null };

/** 지금까지 마을에서 한 일(내 기록만) + 최근 편지에서 나온 집 대화 질문 */
export function villageReport(s: { garden: GardenState; errand: ErrandState; starsFound: string[]; lettersRead: string[] }): VillageReport {
  const friends = NEIGHBORS.filter((id) => (s.garden.gifts[id] ?? 0) > 0).length;
  const lines = [
    s.lettersRead.length ? `💌 이웃 편지 ${s.lettersRead.length}통을 읽고 편지 속 낱말을 찾아봤어요.` : "",
    s.errand.total ? `📮 이웃의 부탁을 ${s.errand.total}번 들어줬어요.` : "",
    friends ? `🍎 이웃 ${friends}명에게 과일을 선물했어요.` : "",
    s.garden.bloomed ? `🌻 텃밭에서 해바라기 ${s.garden.bloomed}송이를 피웠어요(며칠 동안 물을 주며 기다렸어요).` : "",
    s.starsFound.length ? `✨ 별자리 ${s.starsFound.length}개를 번호 순서대로 이어 봤어요.` : "",
  ].filter(Boolean);
  const last = LETTER_BY_ID.get(s.lettersRead.at(-1) ?? "");
  return { lines, ask: last ? { from: CHARACTERS[last.from].name, text: last.ask } : null };
}
