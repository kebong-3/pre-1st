/**
 * 손바닥 나무(/tree): 요일 가지마다 달린 손놀이 잎, 나무 아래 두 사람의 말, 체크리스트 항목 → 손놀이 표.
 * 잎은 아이가 해 본 손놀이(lifeDone)로만 돋는다. 개수를 견주거나 재촉하는 말은 하지 않는다.
 */
import { LIFE_BY_ID, TREE_IDS, type LifeGame, type LifeId } from "./life";
import type { Part } from "./stage";

export type Branch = { id: string; day: string; emoji: string; title: string; leaves: LifeId[] };
/** 요일 가지: 둘째 주 이야기에서 그 요일에 만나는 손놀이 */
export const BRANCHES: Branch[] = [
  { id: "week2-mon", day: "월요일", emoji: "🌳", title: "우유와 수저", leaves: ["milk", "handwash", "chopstick"] },
  { id: "week2-tue", day: "화요일", emoji: "🚀", title: "요구르트와 걸레", leaves: ["tube", "yobottle", "yocup", "spill"] },
  { id: "week2-wed", day: "수요일", emoji: "🔥", title: "맛보기와 내 몸", leaves: ["veggie", "spicy", "hurt", "wipe", "urinal"] },
  { id: "week2-thu", day: "목요일", emoji: "✏️", title: "필통과 연필", leaves: ["pencilcase", "sharpen", "grip", "trace", "draw"] },
  { id: "week2-fri", day: "금요일", emoji: "🌸", title: "가위와 과일", leaves: ["scissors", "kiwi", "apple", "tray"] },
];
export const LEAVES: LifeId[] = BRANCHES.flatMap((b) => b.leaves);

/** 한 화면에 잎 세 장까지: 가지마다 세 장씩 나눈 쪽 */
export type LeafPage = { branch: Branch; leaves: LifeId[] };
export const LEAF_PAGES: LeafPage[] = BRANCHES.flatMap((branch) => Array.from({ length: Math.ceil(branch.leaves.length / 3) }, (_, i) => ({ branch, leaves: branch.leaves.slice(i * 3, i * 3 + 3) })));

type Done = Record<string, number>;
export const leafOut = (done: Done, id: LifeId): boolean => (done[id] ?? 0) > 0;
export const leavesOut = (done: Done): LifeId[] => LEAVES.filter((id) => leafOut(done, id));
export const inBloom = (done: Done): boolean => LEAVES.every((id) => leafOut(done, id));

/** 지난번에 본 뒤로 새로 돋은 잎(저장: storySeen의 leaf-<id>) */
export const leafKey = (id: LifeId) => `leaf-${id}`;
export const newLeaves = (done: Done, seen: readonly string[]): LifeId[] => leavesOut(done).filter((id) => !seen.includes(leafKey(id)));
/** 처음 펼칠 쪽: 새 잎이 돋은 쪽 → 봉오리가 있는 첫 쪽 → 처음 */
export function firstPage(done: Done, fresh: readonly LifeId[]): number {
  const at = (ok: (id: LifeId) => boolean) => LEAF_PAGES.findIndex((p) => p.leaves.some(ok));
  return Math.max(0, fresh.length ? at((id) => fresh.includes(id)) : at((id) => !leafOut(done, id)));
}

/* ---------- 나무 아래에서 하는 말 ---------- */

export type TreeSay = { who: "neuti" | "dahae" | "pet"; text: string };
type TreeNow = { done: Done; fresh: readonly LifeId[]; /** 둘째 주 금요일을 보냈는지(다해가 배운 뒤) */ taught: boolean };

export function neutiSays({ done, fresh }: TreeNow): string[] {
  if (inBloom(done)) return ["호호, 꽃이 활짝 피었구나. 모두 네 손이 한 일이란다.", "천천히 자라는 나무가 뿌리가 깊단다. 너처럼 말이야."];
  if (fresh.length) return [`호호, 보이니? ‘${LIFE_BY_ID.get(fresh[0])!.title}’ 잎이 방금 돋았구나!`, "새잎은 아주 말랑하단다. 살살 흔들어 보렴."];
  if (!leavesOut(done).length) return ["이 나무는 손이 처음 해낸 일을 기억한단다.", "봉오리마다 놀이가 하나씩 들어 있지. 톡 해 보렴."];
  return ["호호, 천천히 자라는 나무가 뿌리가 깊단다.", "해 본 놀이를 또 하면 잎이 더 반짝인단다.", "봉오리는 언제까지나 기다려 준단다. 쉬었다 와도 좋아."];
}
export function dahaeSays({ done, taught }: TreeNow): string[] {
  if (inBloom(done)) return ["꽃이다! 내가 한 게 아니야. 네가 했어! 으하하하!", "나는 옆에서 응원만 했지. 그게 내 새 일이거든!"];
  if (taught) return ["네가 해 봐. 나는 여기 있을게!", "내 첫 잎은 꼭대기에 있어. 볼 때마다 코가 찡해.", "기다리는 거, 해 보니까 꽤 재밌다!"];
  if (!leavesOut(done).length) return ["잎이 없네? 내가 다 해 줄게! 뚝딱! …어? 이게 아닌데.", "이상하다. 내가 뚝딱하면 왜 안 돋을까?"];
  return ["우와, 잎이다! 나도 하나 돋게 해 볼까? 뚝딱! …안 되네.", "간질간질… 도와주고 싶어서 손이 간질간질해!", "내 양말 한 짝 못 봤어? 줄무늬인데."];
}
/** 꽃이 처음 피는 날의 이야기 */
export const BLOOM_TALK: TreeSay[] = [
  { who: "neuti", text: "어머나, 들리니? 뽁, 뽁, 뽁! 꽃봉오리가 웃는구나." },
  { who: "dahae", text: "백 년 동안 기다린 꽃이야! 내가 뚝딱한 게 아니라고!" },
  { who: "neuti", text: "서툴러도 손은 날마다 배우고 있었단다. 바로 네 손이." },
  { who: "pet", text: "잎마다 네 이야기가 들어 있어. 또 놀러 오자!" },
];

/* ---------- 보호자: 체크리스트 항목 → 손놀이 ---------- */

/** 항목 id → 함께 해 볼 손놀이(lib/schema.ts의 항목 모양은 그대로 두고 여기서 잇는다) */
export const CHECK_LIFE: Record<string, LifeId> = {
  "cl-hand-spoon": "chopstick", "cl-hand-tube": "tube", "cl-hand-yobottle": "yobottle", "cl-hand-yocup": "yocup", "cl-hand-kiwi": "kiwi",
  "cl-hand-apple": "apple", "cl-hand-veggie": "veggie", "cl-hand-spicy": "spicy", "cl-hand-tray": "tray", "cl-hand-spill": "spill",
  "cl-hand-wash": "handwash", "cl-hand-wipe": "wipe", "cl-hand-urinal": "urinal", "cl-hand-hurt": "hurt", "cl-hand-pencilcase": "pencilcase",
  "cl-hand-sharpen": "sharpen", "cl-hand-grip": "grip", "cl-hand-trace": "trace", "cl-hand-draw": "draw", "cl-hand-scissors": "scissors",
  // 전부터 있던 항목
  "cl-milk-carton": "milk", "cl-chopsticks": "chopstick", "cl-toilet-alone": "handwash", "cl-tray-carry": "lunch", "cl-bag-pack": "bag", "cl-bag-self": "bag",
  "cl-indoor-shoes": "shoes", "cl-wet-wipe": "wipe", "cl-help-words": "raisehand", "cl-route-walk": "crosswalk", "cl-supplies-rule": "pencilcase",
};
export const gameForCheck = (checkId: string): LifeGame | undefined => LIFE_BY_ID.get(CHECK_LIFE[checkId]);
/** 끝나고 돌아올 자리: 나무에 달린 놀이면 나무로 */
export const playHref = (id: LifeId): string => `/life/${id}${TREE_IDS.includes(id) ? "?from=tree" : ""}`;

/** 보호자 카드: 해 본 손놀이와, 집에서 해 볼 한 가지(해 본 것 가운데 날마다 하나씩) */
export function treeReport(done: Done, day = 0): { tried: LifeGame[]; home: LifeGame | null } {
  const tried = leavesOut(done).map((id) => LIFE_BY_ID.get(id)!);
  return { tried, home: tried.length ? tried[day % tried.length] : null };
}
/* ---------- 학교 운동장에 서 있는 3D 나무 ---------- */

const GREENS = ["#51CF66", "#69DB7C", "#94D82D", "#40C057"];
/** 가지가 뻗은 쪽(위쪽이 0) */
const RAYS = [-1.15, -0.58, 0, 0.58, 1.15];
/** 손바닥 모양 잎 한 장 */
function hand(x: number, y: number, z: number, k: number, turn: number, c: string): Part[] {
  const at = (a: number, r: number): [number, number] => [x + Math.sin(a + turn) * r * k, y + Math.cos(a + turn) * r * k];
  return [
    ["s", x, y, z, 0.5 * k, 0.5 * k, 0.16 * k, c],
    ...[-1.25, -0.6, 0, 0.6, 1.25].map((a, i): Part => {
      const [px, py] = at(a, 0.38);
      return ["s", px, py, z, 0.17 * k, (i === 0 || i === 4 ? 0.4 : 0.52) * k, 0.14 * k, c, 0, 0, -(a + turn)];
    }),
  ];
}
/** leaves: 돋은 잎 수, top: 꼭대기에 다해의 첫 잎, bloom: 꽃 */
export function palmParts(leaves: number, { top = false, bloom = false }: { top?: boolean; bloom?: boolean } = {}): Part[] {
  // /tree 그림과 같은 다섯 가지에 잎을 단다
  const spots = BRANCHES.flatMap(({ leaves: on }, k) =>
    on.map((_, i): [number, number, number, number] => {
      const a = RAYS[k];
      const r = (0.5 + (i / (on.length - 1)) * 0.55) * 2.1;
      const side = i === on.length - 1 ? 0 : i % 2 ? 1 : -1;
      return [Math.sin(a) * r + Math.cos(a) * side * 0.36, 2.35 + Math.cos(a) * r - Math.sin(a) * side * 0.36, 0.3 + (i % 2) * 0.14, a + side * 0.6];
    }),
  );
  const spot = (i: number) => spots[Math.floor(i) % spots.length];
  return [
    ["c", 0, 0.12, 0, 1.5, 0.24, 1.5, "#C98B4F"],
    ["c", 0, 1.15, 0, 0.8, 2.3, 0.8, "#A9713F"], ["s", 0, 2.3, 0, 0.86, 0.6, 0.86, "#A9713F"],
    ["s", -0.15, 1.45, 0.38, 0.12, 0.17, 0.08, "#343A40"], ["s", 0.15, 1.45, 0.38, 0.12, 0.17, 0.08, "#343A40"], ["s", -0.24, 1.3, 0.35, 0.14, 0.08, 0.06, "#FF8787"], ["s", 0.24, 1.3, 0.35, 0.14, 0.08, 0.06, "#FF8787"], ["s", 0, 1.22, 0.4, 0.16, 0.09, 0.06, "#5C3A1E"],
    ...RAYS.map((a): Part => ["c", Math.sin(a) * 1.05, 2.35 + Math.cos(a) * 1.05, 0, 0.26, 2.1, 0.26, "#A9713F", 0, 0, -a]),
    ...LEAVES.flatMap((_, i): Part[] => {
      const [x, y, z, turn] = spot(i);
      return i < leaves ? hand(x, y, z, 0.92, turn, GREENS[i % 4]) : [["s", x, y, z, 0.2, 0.28, 0.2, "#C0EB75"]];
    }),
    ...(top ? hand(0, 5, 0.45, 1.3, 0, "*#FFD43B") : []),
    ...(bloom
      ? Array.from({ length: 13 }, (_, i) => spot(i * 1.6)).flatMap(([x, y, z], i): Part[] => [
          ...[0, 1, 2, 3, 4].map((k): Part => ["s", x + Math.cos(k * 1.257) * 0.17, y + 0.1 + Math.sin(k * 1.257) * 0.17, z + 0.26, 0.24, 0.24, 0.12, i % 2 ? "#FF8FB1" : "#FFDEEB"]),
          ["s", x, y + 0.1, z + 0.34, 0.17, 0.17, 0.12, "*#FFE066"],
        ])
      : []),
  ];
}
