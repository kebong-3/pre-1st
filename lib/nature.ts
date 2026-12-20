/**
 * 마을 자연: 날마다 새로 나는 과일·조개·반짝이는 곳·곤충·물고기와 자연 도감.
 * 그리기와 분리해서 테스트한다. 같은 날에는 언제 열어도 같은 자리에 같은 것이 있다.
 */

import type { DayPart } from "./daypart";
import { eul, iGa } from "./josa";
import { inSeason, seasonOf } from "./season";
import { BEACH_Z, blocked, dist, ISLAND_R, nearPath, PIER, POND, reachablePoint, RIVER, seeded, TREES, WORLD_K, type Vec2 } from "./village";

export type NatureKind = "fruit" | "shell" | "treasure" | "bug" | "fish";
export type Water = "river" | "pond" | "sea";

export type NatureItem = {
  id: string;
  kind: NatureKind;
  name: string;
  emoji: string;
  /** 짧은 한 줄 이야기(읽어 준다) */
  fact: string;
  /** 물고기: 사는 물 */
  water?: Water;
  /** 곤충: 때마다 나오는 정도(0이면 안 나옴). 모든 곤충은 낮에도 나온다 */
  when?: Partial<Record<DayPart, number>>;
};

export const NATURE_ITEMS: NatureItem[] = [
  // 과일(과수원 나무를 흔들면)
  { id: "apple", kind: "fruit", name: "사과", emoji: "🍎", fact: "사과는 가을에 빨갛게 익어. 씨앗은 별 모양으로 들어 있어." },
  { id: "peach", kind: "fruit", name: "복숭아", emoji: "🍑", fact: "복숭아는 여름 과일이야. 껍질에 보송보송 털이 있어." },
  { id: "orange", kind: "fruit", name: "귤", emoji: "🍊", fact: "귤은 겨울에 맛있어. 껍질을 까면 작은 조각이 모여 있어." },
  // 바닷가 조개·돌
  { id: "scallop", kind: "shell", name: "가리비 껍데기", emoji: "🐚", fact: "가리비 껍데기에는 부채처럼 줄무늬가 있어." },
  { id: "conch", kind: "shell", name: "소라 껍데기", emoji: "🐚", fact: "소라 껍데기를 귀에 대면 쏴아 하는 소리가 들려." },
  { id: "pebble", kind: "shell", name: "동글 조약돌", emoji: "🪨", fact: "파도에 오래오래 굴러서 돌이 동글동글해졌어." },
  { id: "seaglass", kind: "shell", name: "바다 유리", emoji: "💎", fact: "깨진 유리가 바다에서 굴러 모서리가 둥글어졌어. 맨손으로 깨진 유리는 만지지 말자." },
  // 반짝이는 곳을 파면
  { id: "acorn", kind: "treasure", name: "도토리", emoji: "🌰", fact: "도토리는 참나무 열매야. 다람쥐가 좋아해." },
  { id: "fossil", kind: "treasure", name: "조개 화석", emoji: "🪨", fact: "아주아주 옛날 조개가 돌처럼 굳은 거야. 화석이라고 해." },
  { id: "marble", kind: "treasure", name: "반짝 구슬", emoji: "🔮", fact: "누가 잃어버린 구슬일까? 햇빛에 비추면 무지개색이 보여." },
  { id: "seed", kind: "treasure", name: "해바라기 씨앗", emoji: "🌻", fact: "해바라기 씨앗을 심으면 나보다 키가 큰 꽃이 자라." },
  // 곤충(돋보기로 보고 놓아준다)
  { id: "butterfly", kind: "bug", name: "노랑나비", emoji: "🦋", fact: "나비는 긴 입을 쭉 펴서 꽃의 꿀을 마셔.", when: { day: 3, evening: 2, night: 0.3 } },
  { id: "ladybug", kind: "bug", name: "무당벌레", emoji: "🐞", fact: "무당벌레는 식물을 아프게 하는 진딧물을 먹어 줘.", when: { day: 3, evening: 2, night: 1 } },
  { id: "bee", kind: "bug", name: "꿀벌", emoji: "🐝", fact: "꿀벌은 꽃가루를 옮겨서 열매가 열리게 도와줘. 가만히 보면 괜찮아.", when: { day: 3, evening: 1, night: 0.3 } },
  { id: "snail", kind: "bug", name: "달팽이", emoji: "🐌", fact: "달팽이는 집을 등에 지고 다녀. 비 온 뒤에 많이 나와.", when: { day: 1.5, evening: 3, night: 1.5 } },
  { id: "caterpillar", kind: "bug", name: "애벌레", emoji: "🐛", fact: "애벌레는 잎을 냠냠 먹고 자라서 나비가 돼.", when: { day: 2, evening: 1.5, night: 0.5 } },
  { id: "firefly", kind: "bug", name: "반딧불이", emoji: "✨", fact: "반딧불이는 밤에 꽁무니에서 빛이 나. 낮에는 잎 뒤에서 쉬어.", when: { day: 0.6, evening: 2, night: 4 } },
  { id: "cricket", kind: "bug", name: "귀뚜라미", emoji: "🦗", fact: "귀뚜라미는 날개를 비벼서 귀뚤귀뚤 노래해.", when: { day: 0.8, evening: 2, night: 3 } },
  { id: "sparrow", kind: "bug", name: "참새", emoji: "🐦", fact: "참새는 겨울에도 마을에 남아. 깃털을 동그랗게 부풀려서 몸을 따뜻하게 해.", when: { day: 2.5, evening: 1.5, night: 0 } },
  // 물고기·물속 친구(보고 놓아준다)
  { id: "minnow", kind: "fish", name: "송사리", emoji: "🐟", fact: "송사리는 맑은 냇물에 떼 지어 살아.", water: "river" },
  { id: "chub", kind: "fish", name: "피라미", emoji: "🐟", fact: "피라미는 몸이 반짝반짝 은색이야.", water: "river" },
  { id: "crayfish", kind: "fish", name: "가재", emoji: "🦞", fact: "가재는 돌 밑에 숨어 살아. 뒤로 휙 헤엄쳐.", water: "river" },
  { id: "tadpole", kind: "fish", name: "올챙이", emoji: "🐸", fact: "올챙이는 자라면 다리가 나오고 개구리가 돼.", water: "pond" },
  { id: "pufferfish", kind: "fish", name: "복어", emoji: "🐡", fact: "복어는 놀라면 물을 먹고 풍선처럼 부풀어.", water: "sea" },
  { id: "crab", kind: "fish", name: "꽃게", emoji: "🦀", fact: "꽃게는 옆으로 걸어. 집게가 두 개 있어.", water: "sea" },
];

export const NATURE_BY_ID = new Map(NATURE_ITEMS.map((i) => [i.id, i]));

export const KIND_META: Record<NatureKind, { label: string; emoji: string }> = {
  fruit: { label: "과일", emoji: "🍎" },
  shell: { label: "바닷가 보물", emoji: "🐚" },
  treasure: { label: "땅속 보물", emoji: "✨" },
  bug: { label: "작은 친구", emoji: "🦋" },
  fish: { label: "물속 친구", emoji: "🐟" },
};
export const KIND_ORDER: NatureKind[] = ["fruit", "shell", "treasure", "bug", "fish"];

/* ---------- 날마다 바뀌는 것 ---------- */

/** 날짜 글자를 씨앗 수로 */
export function daySeed(dateKey: string, salt = 0): number {
  let h = 2166136261 ^ salt;
  for (let i = 0; i < dateKey.length; i++) {
    h ^= dateKey.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export type Weather = "sunny" | "cloudy" | "drizzle";
/** 오늘 날씨: 맑음이 가장 많고, 가끔 구름·보슬비(비 온 날엔 무지개) */
export function weatherOf(dateKey: string): Weather {
  const r = seeded(daySeed(dateKey, 7))();
  return r < 0.6 ? "sunny" : r < 0.85 ? "cloudy" : "drizzle";
}

export type Spot = {
  /** 오늘 안에서 겹치지 않는 이름(가져가면 오늘은 다시 안 나온다) */
  id: string;
  kind: NatureKind;
  pos: Vec2;
  item: string;
  count: number;
  /** 과일: 흔들 나무 */
  treeId?: string;
  water?: Water;
};

function pickWeighted<T>(rnd: () => number, list: T[], weight: (t: T) => number): T {
  const total = list.reduce((s, t) => s + weight(t), 0);
  let r = rnd() * total;
  for (const t of list) {
    r -= weight(t);
    if (r <= 0) return t;
  }
  return list[list.length - 1];
}

/** 모래밭에서 조개가 놓일 수 있는 자리 */
function beachPoint(rnd: () => number): Vec2 | null {
  const z = BEACH_Z + 1.4 + rnd() * 5.5;
  const w = Math.sqrt(Math.max(0, (ISLAND_R - 2.4) ** 2 - z * z));
  const x = (rnd() * 2 - 1) * w;
  return blocked(x, z) || (x > PIER.x0 - 0.8 && x < PIER.x1 + 0.8) ? null : [x, z];
}

/** 풀밭(길·광장 빼고) */
function grassPoint(rnd: () => number): Vec2 | null {
  const a = rnd() * Math.PI * 2;
  const r = 5 + Math.sqrt(rnd()) * 21;
  const p: Vec2 = [Math.cos(a) * r, Math.sin(a) * r];
  if (p[1] > RIVER.z0 - 1.6 || blocked(p[0], p[1]) || nearPath(p[0], p[1], 1.4)) return null;
  return p;
}

function spread(rnd: () => number, n: number, gen: (rnd: () => number) => Vec2 | null, away: Vec2[] = [], gap = 4): Vec2[] {
  const out: Vec2[] = [];
  for (let i = 0; i < 400 && out.length < n; i++) {
    const p = gen(rnd);
    if (p && [...out, ...away].every((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) > gap)) out.push(p);
  }
  return out;
}

const items = (kind: NatureKind) => NATURE_ITEMS.filter((i) => i.kind === kind);

/** 오늘(그리고 지금 때) 마을에 나 있는 것들 */
export function spotsFor(dateKey: string, part: DayPart): Spot[] {
  const out: Spot[] = [];
  // 과일: 과수원 나무마다 3개씩, 날마다 다시 열린다
  for (const t of TREES) if (t.fruit) out.push({ id: `fruit:${t.id}`, kind: "fruit", pos: t.pos, item: t.fruit, count: 3, treeId: t.id });

  const rs = seeded(daySeed(dateKey, 1));
  const shells = items("shell");
  spread(rs, 4, beachPoint).forEach((p, i) => out.push({ id: `shell:${i}`, kind: "shell", pos: p, item: shells[Math.floor(rs() * shells.length)].id, count: 1 }));

  const rt = seeded(daySeed(dateKey, 2));
  const treasures = items("treasure");
  spread(rt, 2, grassPoint, [], 8).forEach((p, i) => out.push({ id: `dig:${i}`, kind: "treasure", pos: p, item: treasures[Math.floor(rt() * treasures.length)].id, count: 1 }));

  // 곤충은 하루 때마다 새로(아침에 본 나비와 저녁의 잠자리는 다른 친구)
  const rb = seeded(daySeed(dateKey, 3 + ["day", "evening", "night"].indexOf(part)));
  // 계절에 맞는 친구만(겨울엔 나비·꿀벌·반딧불이는 쉬고 참새·무당벌레가 나온다)
  const season = seasonOf(dateKey);
  const bugs = items("bug").filter((b) => inSeason(b.id, season));
  const taken = out.map((s) => s.pos);
  spread(rb, 3, grassPoint, taken, 5).forEach((p, i) =>
    out.push({ id: `bug:${part}:${i}`, kind: "bug", pos: p, item: pickWeighted(rb, bugs, (b) => b.when?.[part] ?? 0).id, count: 1 }),
  );

  // 물고기: 시냇물 2, 연못 1, 부두 끝 바다 1
  const rf = seeded(daySeed(dateKey, 9));
  const fishOf = (w: Water) => {
    const list = items("fish").filter((f) => f.water === w);
    return list[Math.floor(rf() * list.length)].id;
  };
  const midZ = (RIVER.z0 + RIVER.z1) / 2;
  const rx = [-(5 + rf() * 9) * WORLD_K, (5 + rf() * 11) * WORLD_K];
  rx.forEach((x, i) => out.push({ id: `fish:river:${i}`, kind: "fish", pos: [x, midZ], item: fishOf("river"), count: 1, water: "river" }));
  const pa = rf() * Math.PI * 2;
  out.push({ id: "fish:pond", kind: "fish", pos: [POND.pos[0] + Math.cos(pa) * 1.1, POND.pos[1] + Math.sin(pa) * 1.1], item: fishOf("pond"), count: 1, water: "pond" });
  out.push({ id: "fish:sea", kind: "fish", pos: [(PIER.x0 + PIER.x1) / 2 + (rf() < 0.5 ? -2.2 : 2.2), PIER.z1 - 1.5], item: fishOf("sea"), count: 1, water: "sea" });
  return out;
}

/** 이만큼 가까이 서야 할 수 있다 */
export const REACH: Record<NatureKind, number> = { fruit: 3.2, shell: 2.4, treasure: 2.4, bug: 2.8, fish: 4 };

/** 둘레(반지름들 × 16방향)에서 걸을 수 있고 from에 가장 가까운 자리 */
function ringPoint(center: Vec2, radii: number[], from: Vec2): Vec2 | null {
  for (const r of radii) {
    let best: Vec2 | null = null;
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const p: Vec2 = [center[0] + Math.cos(a) * r, center[1] + Math.sin(a) * r];
      if (!blocked(p[0], p[1]) && (!best || dist(p, from) < dist(best, from))) best = p;
    }
    if (best) return best;
  }
  return null;
}

/** 펫이 서서 할 자리(from: 지금 펫 자리) */
export function standPoint(from: Vec2, spot: Pick<Spot, "kind" | "pos" | "water">): Vec2 {
  if (spot.water === "sea") return [(PIER.x0 + PIER.x1) / 2, PIER.z1 - 0.8];
  const radii =
    spot.water === "river"
      ? [2.3, 2.8, 3.3]
      : spot.water === "pond"
        ? [POND.r + 0.7, POND.r + 1.2, POND.r + 1.8]
        : spot.kind === "fruit"
          ? [1.6, 2.1, 2.6, 3]
          : spot.kind === "bug"
            ? [1.2, 1.7, 2.2]
            : [0.8, 1.3, 1.8];
  if (spot.kind !== "fruit" && !spot.water && dist(from, spot.pos) < radii[0] && !blocked(from[0], from[1])) return from;
  return ringPoint(spot.pos, radii, from) ?? reachablePoint(from, spot.pos);
}

/* ---------- 말 ---------- */

const COUNT_WORDS = ["하나", "둘", "셋", "넷", "다섯"];

/** 찾았을 때 펫이 하는 말(읽어 준다) */
export function foundLine(spot: Pick<Spot, "kind" | "count">, item: NatureItem): string {
  switch (spot.kind) {
    case "fruit":
      return `나무를 흔들었더니 ${item.name} ${spot.count}개가 떨어졌어! ${COUNT_WORDS.slice(0, spot.count).join(", ")}!`;
    case "shell":
      return `모래 속에서 ${eul(item.name)} 주웠어!`;
    case "treasure":
      return `반짝이는 곳을 파 보니 ${iGa(item.name)} 나왔어!`;
    case "bug":
      return `돋보기로 ${eul(item.name)} 가만히 봤어. 안녕, 잘 가!`;
    case "fish":
      return `물속에서 ${iGa(item.name)} 쏙 나왔다가 들어갔어!`;
  }
}

/** 도감에 처음 적을 때 덧붙이는 말 */
export const FIRST_LINE = "도감에 새로 적었어!";

/* ---------- 도감 저장값 ---------- */

export type NatureState = {
  /** taken이 어느 날 것인지 */
  day: string;
  /** 오늘 이미 가져간 자리 id */
  taken: string[];
  /** 아이템별 찾은 횟수 */
  found: Record<string, number>;
};
export const EMPTY_NATURE: NatureState = { day: "", taken: [], found: {} };

/** 오늘 이미 가져간 자리(날이 바뀌면 비어 있다) */
export function takenToday(n: NatureState, today: string): Set<string> {
  return new Set(n.day === today ? n.taken : []);
}

/** 한 자리 가져가기. 이미 가져갔으면 그대로 */
export function collectSpot(n: NatureState, today: string, spot: Pick<Spot, "id" | "item" | "count">): { next: NatureState; first: boolean; ok: boolean } {
  const taken = takenToday(n, today);
  if (taken.has(spot.id) || !NATURE_BY_ID.has(spot.item)) return { next: n, first: false, ok: false };
  const before = n.found[spot.item] ?? 0;
  return {
    next: { day: today, taken: [...taken, spot.id].slice(-60), found: { ...n.found, [spot.item]: before + spot.count } },
    first: before === 0,
    ok: true,
  };
}
