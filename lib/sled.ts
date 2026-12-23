/**
 * 「썰매 대소동」: 손가락으로 직접 모는 눈썰매(계산만 여기에, 그리기는 components/sled).
 * - 제한 시간·점수·실패 없음. 눈사람에 부딪히면 눈사람 머리를 뒤집어쓰고(웃음) 계속 달린다.
 * - 못 태운 친구도 끝에는 배로 미끄러져 와서 다 만난다. 눈덩이에 잡혀도 데굴데굴 굴러 앞으로 나온다.
 * 길 위의 자리는 s(달린 거리)와 x(길 가운데에서 옆으로, 오른쪽이 +), y(눈에서 떠오른 높이).
 */
import type { CastId } from "./cast";

export type SledId = "s1" | "s2" | "s3";
export type RideId = "wood" | "donut" | "tub";

export const RIDES: { id: RideId; emoji: string; name: string; say: string; hop: number }[] = [
  { id: "wood", emoji: "🛷", name: "나무 썰매", say: "쌩쌩 나무 썰매!", hop: 1 },
  { id: "donut", emoji: "🍩", name: "도넛 썰매", say: "통통! 더 높이 뛰는 도넛 썰매!", hop: 1.25 },
  { id: "tub", emoji: "🛁", name: "욕조 썰매", say: "욕조로 썰매를 탄다고? 뽀글뽀글!", hop: 1.05 },
];

export type ItemKind = "friend" | "coin" | "snowman" | "ramp" | "boost";
export type Item = { kind: ItemKind; s: number; x: number; y?: number; who?: CastId; emoji?: string };
export type Line = { who: CastId | "pet"; text: string };

export type Course = {
  id: SledId;
  no: number;
  title: string;
  emoji: string;
  sky: "day" | "night" | "sunset";
  length: number;
  speed: number;
  /** 거대한 눈덩이가 쫓아오는지 */
  ball: boolean;
  intro: Line[];
  outro: Line[];
  items: Item[];
  /** 모으는 것 이름(끝 화면) */
  coinName: string;
};

export const HALF = 4;

/* ---------- 길 만들기 도우미 ---------- */

const line = (s: number, x: number, n: number, emoji: string, gap = 3): Item[] => Array.from({ length: n }, (_, i) => ({ kind: "coin", s: s + i * gap, x, emoji }));
/** 뱀처럼 구불구불 */
const weave = (s: number, n: number, amp: number, emoji: string, gap = 3): Item[] =>
  Array.from({ length: n }, (_, i) => ({ kind: "coin", s: s + i * gap, x: Math.round(Math.sin((i / (n - 1)) * Math.PI * 2) * amp * 100) / 100, emoji }));
/** 뜀틀 + 하늘에 뜬 것들 */
const jump = (s: number, x: number, emoji: string): Item[] => [
  { kind: "ramp", s, x },
  ...[3, 6, 9].map((d, i): Item => ({ kind: "coin", s: s + d, x, y: [1.7, 2.3, 1.7][i], emoji })),
];
const man = (s: number, ...xs: number[]): Item[] => xs.map((x) => ({ kind: "snowman", s, x }));
const pal = (s: number, x: number, who: CastId): Item => ({ kind: "friend", s, x, who });
const zoom = (s: number, x: number): Item => ({ kind: "boost", s, x });
const kit = ["✏️", "📒", "🎒", "🩴"];
const mixed = (list: Item[]) => list.map((it, i) => (it.kind === "coin" ? { ...it, emoji: kit[i % kit.length] } : it));
const sorted = (list: Item[]) => [...list].sort((a, b) => a.s - b.s);

export const COURSES: Course[] = [
  {
    id: "s1",
    no: 1,
    title: "친구를 태워라!",
    emoji: "🛷",
    sky: "day",
    length: 300,
    speed: 10,
    ball: false,
    coinName: "쿠키",
    intro: [
      { who: "kkokkal", text: "포항항! 언덕 아래에 따끈한 코코아가 있대!" },
      { who: "pet", text: "친구들이 걸어가고 있네? 썰매에 다 태우자!" },
    ],
    outro: [
      { who: "popo", text: "삐약! 눈 속에 엉덩이가 박혔어!" },
      { who: "hotteok", text: "어흥! 또 타자, 또 타자! 근데 코코아부터!" },
    ],
    items: sorted([
      ...line(24, 0, 4, "🍪"),
      pal(44, 2, "popo"),
      ...line(54, -2, 4, "🍪"),
      ...jump(76, 0, "🍪"),
      pal(100, -2.4, "tori"),
      ...man(116, 1.8),
      ...weave(126, 9, 2.4, "🍪"),
      zoom(160, 0),
      ...line(166, 0, 4, "🍪"),
      ...man(188, -2.6, 0),
      pal(198, 2.4, "hotteok"),
      ...jump(216, 1, "🍪"),
      ...man(240, 2.4),
      pal(250, -1.6, "kkokkal"),
      zoom(266, 0),
      ...line(272, 0, 5, "🍪"),
    ]),
  },
  {
    id: "s2",
    no: 2,
    title: "별빛 방울 줍기",
    emoji: "🔔",
    sky: "night",
    length: 340,
    speed: 11,
    ball: false,
    coinName: "방울",
    intro: [
      { who: "ttaeng", text: "땡! 큰일이야. 재채기를 했더니 내 방울이 다 날아갔어!" },
      { who: "pet", text: "방울을 주울 때마다 노래가 나네? 달려 보자!" },
    ],
    outro: [
      { who: "ttaeng", text: "땡땡땡! 내 방울이 노래를 해! 고마워!" },
      { who: "nuri", text: "허허, 할아버지 수염에도 방울이 하나 붙었구나." },
    ],
    items: sorted([
      ...weave(22, 10, 2.6, "🔔"),
      pal(58, -2, "ttaeng"),
      ...man(70, 0),
      ...jump(82, -1.6, "🔔"),
      ...jump(100, 1.6, "🔔"),
      pal(122, 0, "nabi"),
      ...weave(130, 11, -2.8, "🔔"),
      zoom(166, 0),
      ...jump(182, 0, "🔔"),
      ...man(204, -2.4, 2.4),
      ...line(200, 0, 5, "🔔"),
      pal(224, 2.6, "nuri"),
      ...man(236, -1, 2.8),
      ...weave(244, 10, 2.8, "🔔"),
      pal(282, -2.2, "bangah"),
      zoom(294, 0),
      ...jump(304, 0, "🔔"),
      ...line(320, 0, 4, "🔔"),
    ]),
  },
  {
    id: "s3",
    no: 3,
    title: "눈덩이가 쫓아온다!",
    emoji: "☃️",
    sky: "sunset",
    length: 380,
    speed: 12,
    ball: true,
    coinName: "학교 준비물",
    intro: [
      { who: "hotteok", text: "나 코가 간질간질… 에, 에, 에취!!!" },
      { who: "tori", text: "으악! 재채기에 눈덩이가 굴러온다! 가방도 다 날아갔어!" },
      { who: "pet", text: "도망가자! 준비물도 주우면서!" },
    ],
    outro: [
      { who: "bori", text: "어서 와요! 학교 앞에 커다란 눈사람이 생겼네요?" },
      { who: "hotteok", text: "헤헤, 내가 재채기로 만들었어요!" },
    ],
    items: sorted([
      ...mixed(line(26, 0, 4, "✏️")),
      pal(44, 2.2, "hotteok"),
      ...man(56, 0),
      ...mixed(jump(68, 0, "✏️")),
      zoom(88, -2),
      ...mixed(line(94, -2, 4, "✏️")),
      pal(114, 2, "tori"),
      ...man(126, -2.4, 0),
      ...mixed(weave(134, 9, 2.6, "✏️")),
      ...mixed(jump(168, 1.6, "✏️")),
      ...man(188, 2.6, 0),
      zoom(196, -2.2),
      ...mixed(line(202, -2.2, 4, "✏️")),
      pal(222, 0, "popo"),
      ...mixed(jump(234, 0, "✏️")),
      ...mixed(jump(250, -1.4, "✏️")),
      ...man(270, -2.6, 2.6),
      ...mixed(weave(278, 9, -2.6, "✏️")),
      pal(312, 2.4, "kkokkal"),
      ...man(324, 0),
      zoom(334, 0),
      ...mixed(jump(346, 0, "✏️")),
      ...mixed(line(362, 0, 4, "✏️")),
    ]),
  },
];
export const COURSE_BY_ID = new Map(COURSES.map((c) => [c.id, c]));
export const sledKey = (id: SledId) => `sled:${id}`;
/** 앞 언덕을 한 번 타면 다음 언덕이 열린다 */
export const courseOpen = (seen: readonly string[], c: Course) => c.no === 1 || seen.includes(sledKey(COURSES[c.no - 2].id));

/** 방울·쿠키를 주울 때마다 이어지는 노래(실로폰 음 번호) */
export const SLED_SONG = [4, 2, 2, 2, 4, 2, 2, 2, 4, 5, 4, 3, 3, 1, 1, 3, 2, 1, 0, 2, 4, 4, 7, 7, 6, 5, 4, 4, 5, 4, 3, 2] as const;
export const songNote = (n: number) => SLED_SONG[n % SLED_SONG.length];

/* ---------- 달리기 ---------- */

export const GRAV = 17;
export const RAMP_V = 9;
export const HOP_V = 6.4;
export const BALL_GAP = 15;
/** 눈사람 머리를 쓰고 있는 시간(초) */
export const HAT_TIME = 3.4;

export type Sim = {
  t: number;
  s: number;
  x: number;
  tx: number;
  y: number;
  vy: number;
  speed: number;
  /** 뜀틀로 난 중(한 바퀴 돈다) */
  spin: boolean;
  airAt: number;
  boostUntil: number;
  hatUntil: number;
  crashAt: number;
  taken: Set<number>;
  riders: CastId[];
  coins: number;
  /** 눈덩이가 뒤에 떨어진 거리 */
  gap: number;
  rollUntil: number;
  done: boolean;
};

export type SledEvent = { t: "friend" | "coin" | "crash" | "ramp" | "land" | "boost" | "caught" | "finish"; i?: number };

export function startSim(): Sim {
  return { t: 0, s: 0, x: 0, tx: 0, y: 0, vy: 0, speed: 3, spin: false, airAt: -9, boostUntil: -1, hatUntil: -1, crashAt: -9, taken: new Set(), riders: [], coins: 0, gap: BALL_GAP, rollUntil: -1, done: false };
}

const clampX = (x: number) => Math.max(-HALF + 0.4, Math.min(HALF - 0.4, x));
/** 손가락을 옆으로 민 만큼(칸) */
export function steer(m: Sim, dx: number) {
  m.tx = clampX(m.tx + dx);
}
/** 톡: 폴짝 */
export function hop(m: Sim, k = 1): boolean {
  if (m.done || m.y > 0.02) return false;
  m.vy = HOP_V * k;
  m.y = 0.03;
  m.airAt = m.t;
  m.spin = false;
  return true;
}

const reach: Record<ItemKind, number> = { friend: 1.7, coin: 1.15, snowman: 0.95, ramp: 1.5, boost: 1.6 };

/** 한 프레임(dt는 0.05초를 넘지 않게 나눠 부른다). 일어난 일을 돌려준다 */
export function step(m: Sim, c: Course, dt: number, hopK = 1): SledEvent[] {
  if (m.done) return [];
  const out: SledEvent[] = [];
  m.t += dt;
  const rolling = m.t < m.rollUntil;
  const goal = rolling ? c.speed * 1.5 : m.t < m.boostUntil ? c.speed * 1.75 : c.speed;
  m.speed += (goal - m.speed) * Math.min(1, dt * (goal > m.speed ? 1.6 : 1.1));
  const before = m.s;
  m.s += m.speed * dt;
  m.x += (m.tx - m.x) * Math.min(1, dt * 9);

  if (m.y > 0 || m.vy > 0) {
    m.vy -= GRAV * dt;
    m.y += m.vy * dt;
    if (m.y <= 0) {
      m.y = 0;
      m.vy = 0;
      m.spin = false;
      out.push({ t: "land" });
    }
  }

  c.items.forEach((it, i) => {
    if (m.taken.has(i) || it.s < before - 0.6 || it.s > m.s + 0.6) return;
    if (Math.abs(it.x - m.x) > reach[it.kind]) return;
    if (it.kind === "friend") {
      m.riders.push(it.who!);
      out.push({ t: "friend", i });
    } else if (it.kind === "coin") {
      if (Math.abs((it.y ?? 0) - m.y) > 1.5) return;
      m.coins++;
      out.push({ t: "coin", i });
    } else if (it.kind === "ramp") {
      if (m.y > 0.4) return;
      m.vy = RAMP_V * hopK;
      m.y = 0.05;
      m.spin = true;
      m.airAt = m.t;
      out.push({ t: "ramp", i });
    } else if (it.kind === "boost") {
      if (m.y > 0.6) return;
      m.boostUntil = m.t + 1.6;
      out.push({ t: "boost", i });
    } else {
      if (m.y > 0.45 || m.t - m.crashAt < 1.2) return;
      m.crashAt = m.t;
      m.hatUntil = m.t + HAT_TIME;
      // 눈덩이 속에서 굴러갈 때는 그대로 밀고 지나간다
      if (!rolling) m.speed = c.speed * 0.45;
      out.push({ t: "crash", i });
    }
    m.taken.add(i);
  });

  if (c.ball) {
    // 눈덩이는 늘 비슷한 빠르기: 쌩쌩 달리면 멀어지고, 부딪히면 가까워진다. 끝까지 뒤에서 데굴데굴
    m.gap = Math.min(BALL_GAP, m.gap + (m.speed - c.speed * 1.06) * dt);
    if (m.gap < 2.2 && !rolling) {
      m.rollUntil = m.t + 2.2;
      m.gap = BALL_GAP * 0.75;
      out.push({ t: "caught" });
    }
  }
  if (m.s >= c.length) {
    m.done = true;
    out.push({ t: "finish" });
  }
  return out;
}

/* ---------- 언덕 모양 ---------- */

/** 길 가운데가 옆으로 휘는 정도 */
export const bendAt = (s: number) => Math.sin(s * 0.028) * 5 * Math.min(1, Math.max(0, s) / 40);
/** 눈 바닥 높이(내리막 + 출렁출렁) */
export const hillAt = (s: number) => -0.2 * s + Math.sin(s * 0.075) * 0.9;
export const slopeAt = (s: number) => (hillAt(s + 0.5) - hillAt(s - 0.5)) / 1;
export const place = (s: number, x: number, y = 0): [number, number, number] => [bendAt(s) + x, hillAt(s) + y, -s];
