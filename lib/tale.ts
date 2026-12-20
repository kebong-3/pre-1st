/**
 * 2부 「배고픈 호떡이와 열두 그릇 떡국」(docs/WORLD-V2.md 3장).
 * 가족이 보내 준 아이의 손그림책에서 출발한 이야기: 허락 구하기 → 사과 → 용서 → 아플 때 말하기 → 나누기 → 고마움 쓰기.
 * 장은 "말(대화) · 놀이(미니게임) · 고르기(시나리오)" 조각을 차례로 이어 붙인 것. 실패·시간 제한 없음.
 * 1부를 다 했거나 새해(1월)가 되면 열린다. 날짜로 잠그는 건 이것뿐이고, 열린 뒤엔 언제든 이어서·다시 할 수 있다.
 */
import type { CastId } from "./cast";

export type TaleBeat =
  | { kind: "line"; who: CastId | "pet"; text: string }
  /** content/minigames.json 의 id */
  | { kind: "mini"; id: string }
  /** content/scenarios.json 의 id */
  | { kind: "scenario"; id: string };

export type TaleChapter = {
  id: string;
  no: number;
  title: string;
  emoji: string;
  /** 마을에서 이 장을 열어 주는 이웃과 그 한마디 */
  host: CastId;
  hook: string;
  beats: TaleBeat[];
  stamp: { icon: string; label: string };
  /** 끝나면 마을에 생기는 것(한 줄) */
  change: string;
  /** 보호자에게(수첩·리포트) */
  parentTip: string;
};

export const TALE: TaleChapter[] = [
  {
    id: "t1",
    no: 1,
    title: "눈 위의 커다란 발자국",
    emoji: "🐾",
    host: "kkokkal",
    hook: "포항항! 큰일 났어! 눈 위에 엄청 커다란 발자국이 있어. 같이 따라가 볼래?",
    beats: [
      { kind: "line", who: "kkokkal", text: "포항항! 큰일 났어! 눈 위에 엄청 커다란 발자국이 생겼어!" },
      { kind: "line", who: "ttaeng", text: "땡! 발자국이 눈꽃 언덕 쪽으로 이어져 있어. 누구 발자국일까?" },
      { kind: "mini", id: "mg-tale-paw" },
      { kind: "line", who: "kkokkal", text: "호랑이 발자국이라니! 깜짝이야. 그래도 우리 같이 가면 안 무서워." },
      { kind: "line", who: "ttaeng", text: "낯선 길은 꼭 친구랑 같이! 길을 잃으면 그 자리에 멈춰서 '도와주세요' 하고 말하기. 약속!" },
      { kind: "line", who: "pet", text: "(새끼손가락을 쭉! 약속하는 몸짓)" },
      { kind: "mini", id: "mg-tale-trail" },
      { kind: "line", who: "bangah", text: "어이구, 손님들이구나. 나는 방아 할머니란다. 설날에 이웃들이랑 먹으려고 떡국을 끓이고 있지." },
      { kind: "line", who: "bangah", text: "그런데 요 며칠 밤마다 부엌에서 쿵쿵 소리가 나지 뭐냐. 누가 왔다 가는 것 같아." },
      { kind: "line", who: "hotteok", text: "(눈더미 뒤에서) 꼬르르륵… 배고파앙…" },
      { kind: "line", who: "kkokkal", text: "누, 누구야? 눈더미 뒤에서 줄무늬 꼬리가 살랑살랑!" },
      { kind: "line", who: "ttaeng", text: "오늘은 여기까지 해도 좋아. 다음엔 눈더미 뒤를 살짝 들여다보자!" },
    ],
    stamp: { icon: "🐾", label: "발자국 도장" },
    change: "눈꽃 언덕 오두막 가는 길에 커다란 발자국이 생겼어. 눈더미 뒤에 누가 숨어 있을까?",
    parentTip: "낯선 곳에서는 어른·친구와 같이 다니기, 길을 잃으면 그 자리에 멈춰 '도와주세요'라고 말하기를 함께 연습해 보세요. 하굣길 약속 장소를 정해 두면 더 든든해요.",
  },
];

export const TALE_BY_ID = new Map(TALE.map((c) => [c.id, c]));

/** 1부 장 수(새싹 종 잎 8장) */
export const PART1_CHAPTERS = 8;

/** 2부가 열렸는지: 1부를 다 했거나, 새해(1월 1일)가 지났으면 */
export function taleOpen(part1Done: number, dateKey: string): boolean {
  return part1Done >= PART1_CHAPTERS || dateKey >= "2027-01-01";
}

/** 다음에 할 2부 장(다 했으면 null) */
export function nextTale(taleDone: string[]): TaleChapter | null {
  return TALE.find((c) => !taleDone.includes(c.id)) ?? null;
}

/** 대화 조각에 나오는 등장인물(그림 미리 준비용) */
export function taleCast(c: TaleChapter): CastId[] {
  return [...new Set(c.beats.flatMap((b) => (b.kind === "line" && b.who !== "pet" ? [b.who] : [])))];
}

/** 마을 이웃을 톡 했을 때 2부로 이어 주는 말(이 이웃이 다음 장을 여는 이웃일 때만) */
export function taleInvite(id: CastId, open: boolean, taleDone: string[]): { text: string; href: string; label: string } | null {
  if (!open) return null;
  const c = nextTale(taleDone);
  if (!c || c.host !== id) return null;
  return { text: c.hook, href: `/tale/${c.id}`, label: `${c.emoji} 따라가 보기` };
}

/** 마을에 나와 있는 2부 이웃: 방아 할머니는 2부가 열리면, 호떡이는 2장에서 친구가 된 뒤에 */
export function taleNpcVisible(id: CastId, open: boolean, taleDone: string[]): boolean {
  if (id === "bangah") return open;
  if (id === "hotteok") return taleDone.includes("t2");
  return true;
}
