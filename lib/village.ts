/** 3D 새싹 마을: 지도·충돌·걷기 계산(그리기와 분리, 테스트 가능) */

/** [x, z] — x는 동쪽(오른쪽), z는 남쪽(화면 아래쪽) */
export type Vec2 = [number, number];

/**
 * 마을 넓이 배율: 시설 사이를 넓혀 걸어서 탐험하는 맛을 낸다.
 * 시설의 크기는 그대로 두고 "자리"만 넓힌다. 무엇에 붙어 있는 것(우체통·소식판 등)은 기준점에서 같은 거리에 둔다.
 */
export const WORLD_K = 1.8;
/** 예전 지도 좌표 → 넓어진 지도 좌표 */
export const at = (x: number, z: number): Vec2 => [x * WORLD_K, z * WORLD_K];
/** 기준점에서 그대로의 거리 */
export const off = (base: Vec2, dx: number, dz: number): Vec2 => [base[0] + dx, base[1] + dz];

export const ISLAND_R = 31 * WORLD_K;
/** 바닷가 모래가 시작되는 z */
export const BEACH_Z = 21 * WORLD_K;
/** 시냇물(z 범위)과 다리(x 범위) */
export const RIVER: { z0: number; z1: number; bridge: [number, number] } = { z0: 16.5 * WORLD_K, z1: 16.5 * WORLD_K + 3, bridge: [-1.8, 1.8] };
export const FOUNTAIN = { pos: at(0, -6), r: 2.4 };
/** 마을 운동장(광장 동쪽, 공부 놀이 마을 북쪽): 잔디 위 흰 줄 */
export const FIELD = { pos: [37, -10.5] as Vec2, half: [6.8, 4.4] as Vec2 };
/** 운동장 동쪽 끝 공 골대: 입구가 서쪽을 본다 */
export const GOAL = { pos: [FIELD.pos[0] + FIELD.half[0] - 1.8, FIELD.pos[1]] as Vec2, w: 3.8, depth: 1.6 };
/** 음악 언덕(집 서남쪽): 커다란 무지개 실로폰 길과 비눗방울 */
export const MUSIC = { pos: [-13, 22] as Vec2, r: 6 };
/** 바람 꽃섬(마을 서쪽 바다 위 작은 섬): 징검다리로 깡총깡총 건넌다 */
export const ISLE = { pos: [-(ISLAND_R + 13.5), 7] as Vec2, r: 6.5 };
/** 징검다리: z 한 줄, x1(섬 쪽 끝·마을 가장자리)에서 x0(꽃섬 쪽)까지 */
export const ISLE_STONES = { z: ISLE.pos[1], x0: ISLE.pos[0] + ISLE.r - 0.6, x1: -(ISLAND_R - 1.6), half: 1, n: 7 };
/** 넓어진 마을에 맞춰 조금 더 빠르게(먼 길은 travelSpeed로 더 빨리) */
export const WALK_SPEED = 6.4;

export type BuildingAction = { label: string; emoji: string; href: string };
export type Building = {
  id: string;
  label: string;
  emoji: string;
  pos: Vec2;
  /** 너비(x)·깊이(z)·높이 */
  size: [number, number, number];
  wall: string;
  roof: string;
  /** 문 앞에 섰을 때 말 */
  say: string;
  /** 들어가기 버튼(최대 2개 + "그만" = 3개) */
  actions: BuildingAction[];
  kind?: "house" | "shelter" | "garden";
};

export const BUILDINGS: Building[] = [
  {
    id: "school",
    label: "새싹 초등학교",
    emoji: "🏫",
    pos: at(0, -22),
    size: [12, 7, 6],
    wall: "#FFF4E0",
    roof: "#FF8C7A",
    say: "새싹 초등학교야! 안에 들어가서 학교를 탐험해 볼까?",
    actions: [
      { label: "학교 탐험", emoji: "🏫", href: "/play" },
      { label: "자유 교실", emoji: "🪑", href: "/classroom" },
    ],
  },
  {
    id: "library",
    label: "도서관",
    emoji: "📚",
    pos: at(-17, -14),
    size: [7, 5, 4.5],
    wall: "#E7F1FF",
    roof: "#5B8DEF",
    say: "조용조용 도서관이야. 그림책을 읽어 볼래?",
    actions: [{ label: "그림책 읽기", emoji: "📖", href: "/book" }],
  },
  {
    id: "radio",
    label: "방송국",
    emoji: "📻",
    pos: at(17, -14),
    size: [6, 5, 4.5],
    wall: "#FFF0F6",
    roof: "#B197FC",
    say: "펫 라디오를 만드는 방송국이야. 들어 볼까?",
    actions: [
      { label: "펫 라디오", emoji: "📻", href: "/radio" },
      { label: "목소리 놀이", emoji: "🎭", href: "/voice" },
    ],
  },
  {
    id: "quest",
    label: "공부 놀이터",
    emoji: "✏️",
    pos: at(21, 0),
    size: [6, 5, 4],
    wall: "#FFF9DB",
    roof: "#FF6B8B",
    say: "한글, 숫자, 영어로 노는 공부 놀이터야!",
    actions: [{ label: "공부 놀이", emoji: "✏️", href: "/quest" }],
  },
  {
    id: "bus",
    label: "버스 정류장",
    emoji: "🚌",
    pos: at(-21, 0),
    size: [5, 3, 3],
    wall: "#E6FCF5",
    roof: "#20C997",
    say: "학교 가는 버스 정류장이야. 1학년의 하루를 시작해 볼까?",
    actions: [{ label: "1학년의 하루", emoji: "🎒", href: "/day" }],
    kind: "shelter",
  },
  {
    id: "heart",
    label: "마음 정원",
    emoji: "🌈",
    pos: at(-15, 9),
    size: [5, 4, 3.5],
    wall: "#F3E8FF",
    roof: "#F783AC",
    say: "마음 정원이야. 마음 카드랑 그림책이 있어.",
    actions: [{ label: "마음 놀이터", emoji: "🌈", href: "/heart" }],
    kind: "garden",
  },
  {
    id: "home",
    label: "우리 집",
    emoji: "🏠",
    pos: at(0, 6.5),
    size: [6, 5, 4.5],
    wall: "#FFE8CC",
    roof: "#4DABF7",
    say: "우리 집이야! 들어가서 쉬거나 꾸며 볼까?",
    actions: [
      { label: "펫 방", emoji: "🛋️", href: "/room" },
      { label: "꾸미기", emoji: "🎨", href: "/closet" },
    ],
  },
];

export const BUILDING_BY_ID = new Map(BUILDINGS.map((b) => [b.id, b]));
const HOME_POS = BUILDING_BY_ID.get("home")!.pos;
/** 처음 서는 자리: 우리 집 앞 */
export const SPAWN: Vec2 = off(HOME_POS, 0, 6.9);

/** 문 앞 서는 자리(모든 건물은 남쪽, 화면 쪽을 본다) */
export function doorOf(b: Building): Vec2 {
  return [b.pos[0], b.pos[1] + b.size[1] / 2 + 1.3];
}

/** 이만큼 가까우면 "문 앞" */
export const DOOR_NEAR = 1.6;

/* ---------- 나무 ---------- */

export type TreeKind = "round" | "pine" | "fruit";
export type Tree = { id: string; pos: Vec2; kind: TreeKind; scale: number; fruit?: "apple" | "peach" | "orange" };

/** 결정적 난수(같은 자리에 같은 나무) */
export function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const ORCHARD: Tree[] = [
  { id: "t-apple-1", pos: at(12, 7), kind: "fruit", scale: 1, fruit: "apple" },
  { id: "t-apple-2", pos: at(16.5, 6), kind: "fruit", scale: 1.05, fruit: "apple" },
  { id: "t-peach-1", pos: at(20, 9), kind: "fruit", scale: 0.95, fruit: "peach" },
  { id: "t-orange-1", pos: at(13.5, 12), kind: "fruit", scale: 1, fruit: "orange" },
  { id: "t-orange-2", pos: at(18, 12.8), kind: "fruit", scale: 0.95, fruit: "orange" },
];

/** 건물 둘레(margin)나 문 앞에 가까운지 */
function nearBuilding(p: Vec2, margin: number) {
  return BUILDINGS.some(
    (b) => (Math.abs(p[0] - b.pos[0]) < b.size[0] / 2 + margin && Math.abs(p[1] - b.pos[1]) < b.size[1] / 2 + margin) || dist(p, doorOf(b)) < 3,
  );
}

function borderTrees(): Tree[] {
  const rnd = seeded(7);
  const out: Tree[] = [];
  for (let i = 0; i < 150; i++) {
    const a = rnd() * Math.PI * 2;
    const r = (23 + rnd() * 5.5) * WORLD_K;
    const p: Vec2 = [Math.cos(a) * r, Math.sin(a) * r];
    if (p[1] > RIVER.z0 - 1.5) continue; // 시냇물·바닷가 쪽은 비운다
    if (nearBuilding(p, 2.2)) continue;
    if (out.some((t) => dist(t.pos, p) < 3)) continue;
    if (inSpots(p[0], p[1], 1)) continue;
    out.push({ id: `t-b-${i}`, pos: p, kind: rnd() < 0.45 ? "pine" : "round", scale: 0.85 + rnd() * 0.5 });
  }
  // 마을 안쪽 그늘 나무
  const inner: Vec2[] = [at(-7, -12), at(7, -12), at(-9, 2), at(9, 2.5), at(-6, 13), at(7, 14), at(-23, -9), at(24, -7)];
  // 새 놀이 구역(운동장·음악 언덕)에 걸리는 그늘 나무는 뺀다
  inner.forEach((p, i) => !inReserved(p[0], p[1], 0.8) && out.push({ id: `t-i-${i}`, pos: p, kind: i % 3 === 0 ? "pine" : "round", scale: 0.9 }));
  // 지역마다 작은 숲(길과 시설은 비켜서)
  for (const [c, n, kind] of GROVES) {
    for (let i = 0; i < n * 3 && out.filter((t) => t.id.startsWith(`t-g-${c.join("_")}`)).length < n; i++) {
      const a = rnd() * Math.PI * 2;
      const r = 1.5 + Math.sqrt(rnd()) * 6.5;
      const p: Vec2 = [c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r];
      if (Math.hypot(p[0], p[1]) > ISLAND_R - 3 || (p[1] > RIVER.z0 - 2 && p[1] < RIVER.z1 + 2)) continue;
      if (nearBuilding(p, 2.4) || nearPath(p[0], p[1], 2.2) || inReserved(p[0], p[1], 1.2)) continue;
      if (out.some((t) => dist(t.pos, p) < 2.6)) continue;
      out.push({ id: `t-g-${c.join("_")}-${i}`, pos: p, kind: kind === "mix" ? (rnd() < 0.5 ? "pine" : "round") : kind, scale: 0.8 + rnd() * 0.55 });
    }
  }
  return out;
}

/** 지역 숲: [가운데, 그루 수, 종류] */
const GROVES: [Vec2, number, TreeKind | "mix"][] = [
  [at(-24, -14), 9, "pine"],
  [at(-8, -27), 6, "mix"],
  [at(22, -20), 6, "round"],
  [at(25, 8), 6, "mix"],
  [at(-24, 10), 7, "pine"],
  [at(-11, -2), 4, "round"],
  [at(11, -9), 4, "mix"],
];


/* ---------- 충돌 ---------- */

export function dist(a: Vec2, b: Vec2) {
  return Math.hypot(a[0] - b[0], a[1] - b[1]);
}

const PLAYER_R = 0.6;

/** 길(광장에서 각 건물 문까지) + 새 놀이 구역으로 가는 길(운동장·음악 언덕·꽃섬 징검다리 앞) */
export const PATHS: [Vec2, Vec2][] = [...BUILDINGS.map((b): [Vec2, Vec2] => [FOUNTAIN.pos, doorOf(b)]), ...extraPaths()];
function extraPaths(): [Vec2, Vec2][] {
  const home = doorOf(BUILDING_BY_ID.get("home")!);
  const bus = doorOf(BUILDING_BY_ID.get("bus")!);
  return [
    [off(FOUNTAIN.pos, 5.4, 0.4), [FIELD.pos[0] - FIELD.half[0] - 0.6, FIELD.pos[1]]],
    [off(home, -1.2, 0.6), [MUSIC.pos[0] + 4.6, MUSIC.pos[1] - 0.6]],
    [off(bus, -1.4, 0.3), [ISLE_STONES.x1 + 1.4, ISLE_STONES.z]],
  ];
}
/** 광장(분수 둘레 포장된 곳) 반지름 */
export const PLAZA_R = 5.2;

function segDist([x, z]: Vec2, a: Vec2, b: Vec2) {
  const vx = b[0] - a[0];
  const vz = b[1] - a[1];
  const t = Math.max(0, Math.min(1, ((x - a[0]) * vx + (z - a[1]) * vz) / (vx * vx + vz * vz || 1)));
  return Math.hypot(x - (a[0] + vx * t), z - (a[1] + vz * t));
}

/** 길이나 광장 위(또는 margin 안쪽)인지 */
export function nearPath(x: number, z: number, margin = 1.3): boolean {
  if (Math.hypot(x - FOUNTAIN.pos[0], z - FOUNTAIN.pos[1]) < PLAZA_R + margin - 0.85) return true;
  return PATHS.some(([a, b]) => segDist([x, z], a, b) < margin);
}

/* ---------- 풍경: 연못·부두·바위·덤불·야자수·벤치·울타리 ---------- */

/** 개구리와 연잎이 있는 연못(못 들어감) */
export const POND = { pos: at(-13, -4.8), r: 2.3 };
/** 바닷가에서 바다로 나간 나무 부두(걸을 수 있다) */
export const PIER = { x0: 8.9 * WORLD_K, x1: 8.9 * WORLD_K + 2.2, z0: ISLAND_R - 5.5, z1: ISLAND_R + 3 };
export function onPier(x: number, z: number) {
  return x > PIER.x0 + 0.45 && x < PIER.x1 - 0.45 && z > PIER.z0 && z < PIER.z1 - 0.5;
}

/** 놀이 소품 자리: 놀이터(학교 동쪽 빈터), 마을 운동장(광장 동쪽), 음악 언덕(집과 마음 정원 사이), 바람 꽃섬(서쪽 바다) */
/** 놀이터 가운데(학교 동쪽 빈터) */
export const PLAYGROUND: Vec2 = at(11.8, -19.2);
/** 놀이터 통나무 디딤돌(놀이터 가운데 기준 x, z, 반지름, 높이): 폴짝폴짝 미끄럼틀 꼭대기로 */
export const STUMPS: [number, number, number, number][] = [[5, -0.9, 0.7, 0.45], [6.2, -2.6, 0.7, 0.95], [4.9, -4, 0.7, 1.4]];
/** 놀이터 전체(북서쪽으로 넓힌 큰 놀이터): 이 안에서는 직접 뛰고 오를 수 있다 */
export const YARD = { pos: off(PLAYGROUND, -2.5, -2.5), r: 11 };
/** 큰 놀이 기구 자리(놀이터 가운데 기준) */
export const BIG = {
  tower: [-6, -10.6] as Vec2,
  mush: [[-9.5, -1.5, 0.5, 10], [-11.3, -4.5, 1.3, 10.5], [-10, -7.7, 2.1, 11]] as [number, number, number, number][],
  lift: [5.7, -5.9] as Vec2,
  bell: [5.4, -8.2] as Vec2,
  balls: [-8.6, 3.6] as Vec2,
  jets: [[-3.6, 6], [-2.4, 6], [-4.8, 6], [-3.6, 4.8], [-3.6, 7.2]] as Vec2[],
};
export const PLAY = {
  swing: off(PLAYGROUND, -1.5, -2.1),
  slide: off(PLAYGROUND, 1.8, -0.4),
  trampoline: off(PLAYGROUND, -1.2, 1.8),
  sign: off(PLAYGROUND, 0.8, 2.8),
  /** 시소(놀이터 동쪽)·뺑뺑이(놀이터 서쪽) */
  seesaw: off(PLAYGROUND, 5, 1.6),
  spin: off(PLAYGROUND, -5, 0.4),
  xylo: off(MUSIC.pos, -0.6, -0.4),
  /** 비눗방울 받침대(음악 언덕 동쪽) */
  bubble: off(MUSIC.pos, 4.4, 2.6),
  ball: off(FIELD.pos, -2.5, 0),
  /** 꽃섬: 꽃밭 가운데와 연 날리는 자리 */
  flowers: off(ISLE.pos, 0.8, 1.4),
  kite: off(ISLE.pos, -2.4, -2.6),
};
/** 골대 그물(옆 둘·뒤): 공과 펫이 지나가지 못한다 */
export const GOAL_WALLS: [Vec2, Vec2][] = (() => {
  const [x, z] = GOAL.pos;
  const h = GOAL.w / 2;
  const bx = x + GOAL.depth;
  return [
    [
      [x, z - h],
      [bx, z - h],
    ],
    [
      [x, z + h],
      [bx, z + h],
    ],
    [
      [bx, z - h],
      [bx, z + h],
    ],
  ];
})();
const GOAL_WALL_R = 0.12;

/** 학교 텃밭: 2줄 × 3칸 해바라기 밭(밭 자체는 못 들어감) */
export const GARDEN = { pos: at(-11, -20), half: [2.5, 1.5] as Vec2 };
/** 텃밭 칸 i의 가운데(0~2 뒷줄, 3~5 앞줄) */
export function plotPos(i: number): Vec2 {
  const col = i % 3;
  const row = Math.floor(i / 3);
  return [GARDEN.pos[0] + (col - 1) * 1.65, GARDEN.pos[1] + (row === 0 ? -0.75 : 0.75)];
}
/** 칸을 돌보러 설 자리: 뒷줄은 밭 북쪽, 앞줄은 남쪽 */
export function plotStand(i: number): Vec2 {
  const [x] = plotPos(i);
  return [x, GARDEN.pos[1] + (i < 3 ? -(GARDEN.half[1] + 0.95) : GARDEN.half[1] + 0.95)];
}

/**
 * 새 나라로 가는 문: 마을 곳곳에 하나씩 숨어 있다(기차역에서는 모두 갈 수 있다).
 * r은 못 지나가는 몸통, 펫은 남쪽(stand)에 선다.
 */
export type Gate = { id: string; emoji: string; label: string; say: string; href: string; pos: Vec2; r: number };
export const GATES: Gate[] = [
  { id: "station", emoji: "🚂", label: "새싹 기차역", say: "칙칙폭폭! 새 나라로 떠나는 기차역이야.", href: "/land", pos: [-27.5, 5], r: 2.6 },
  { id: "park", emoji: "🎡", label: "놀이 대공원 문", say: "우와, 미끄럼틀 성이랑 롤러코스터가 있대!", href: "/land/park", pos: [6.4, -28], r: 2 },
  { id: "soccer", emoji: "⚽", label: "통통 축구장 문", say: "호떡이가 문지기래. 직접 공을 몰아 보자!", href: "/land/soccer", pos: [25.5, 1.6], r: 1.9 },
  { id: "candy", emoji: "🍭", label: "과자 나라 문", say: "킁킁, 달콤한 냄새! 과자 나라로 가는 문이야.", href: "/land/candy", pos: [14, 16.2], r: 1.8 },
  { id: "sea", emoji: "🐠", label: "바닷속 잠수함", say: "꼬르륵! 잠수함을 타고 바닷속으로 가 볼까?", href: "/land/sea", pos: [9.8, 41], r: 1.8 },
  { id: "moon", emoji: "🚀", label: "달나라 로켓", say: "슈웅! 달에서는 둥실둥실 뛸 수 있대.", href: "/land/moon", pos: [3, 40.6], r: 1.6 },
];
export const gateStand = (g: Gate): Vec2 => [g.pos[0], g.pos[1] + g.r + 1.2];

/** 지도에 보이는 건물 아닌 장소: 고르면 펫이 그 앞으로 걸어간다 */
export type Place = { id: string; emoji: string; label: string; stand: Vec2 };
/** 눈사람 자리(겨울), 다른 계절엔 꽃 화분. 펫은 앞(남서쪽)에 선다 */
export const SNOW_SPOT: Vec2 = off(FOUNTAIN.pos, 5, 7);
export const SNOW_STAND: Vec2 = off(SNOW_SPOT, -1.3, 1.1);

/** 바닷가 별 망원경(부두 서쪽 모래밭). 펫은 앞(북서쪽)에 선다 */
export const TELESCOPE: Vec2 = [PIER.x0 - 2.7, PIER.z0 - 0.5];
export const TELESCOPE_STAND: Vec2 = off(TELESCOPE, -1.1, -1.2);

/** 우리 집 앞 우체통(문 오른쪽). 펫은 앞(남서쪽)에 선다 */
export const MAILBOX: Vec2 = off(HOME_POS, 3.8, 3.7);
export const MAILBOX_STAND: Vec2 = off(MAILBOX, -1, 1.3);

/** 광장 마을 소식판(분수 남동쪽). 펫은 앞(남쪽)에 선다 */
export const NEWSBOARD: Vec2 = off(FOUNTAIN.pos, 3.6, 4.6);
export const NEWSBOARD_STAND: Vec2 = off(NEWSBOARD, -0.4, 1.6);

/** 분수 북동쪽 인형 극장. 펫은 앞(남쪽)에 선다 */
export const THEATER: Vec2 = [9, -17];
export const THEATER_STAND: Vec2 = off(THEATER, 0, 3.2);

/** 광장 전나무(12월엔 크리스마스 트리, 분수 남서쪽). 펫은 앞(남쪽)에 선다 */
export const XMAS_TREE: Vec2 = off(FOUNTAIN.pos, -4, 7.5);
export const XMAS_STAND: Vec2 = off(XMAS_TREE, 0, 1.9);
/** 꼬깔이가 서 있는 자리(전나무 왼쪽 앞: 집에 가리지 않게) */
export const KKOKKAL_SPOT: Vec2 = off(XMAS_TREE, -2.1, 1.1);

/** 눈꽃 언덕 방아 할머니 오두막(섬 북서쪽 빈터, 2부). 문은 남쪽 */
export const COTTAGE: Vec2 = at(-21.6, -6.5);
export const BANGAH_SPOT: Vec2 = off(COTTAGE, 2.2, 2.4);
export const HOTTEOK_SPOT: Vec2 = off(COTTAGE, 3.2, -3.6);
/** 호떡이가 숨는 눈더미 */
export const SNOW_MOUND: Vec2 = off(COTTAGE, 1.4, -3.1);
/** 오두막 문 앞(지도에서 고르면 여기로) */
export const COTTAGE_STAND: Vec2 = off(COTTAGE, 2.9, -1.1);
/** 광장에서 오두막까지 이어진 커다란 발자국(2부 1장 전에만) */
export const PAW_TRAIL: Vec2[] = (() => {
  const a = off(FOUNTAIN.pos, -6.5, 2.8);
  const b = off(COTTAGE, 3.2, 2.3);
  const n = Math.max(10, Math.round(dist(a, b) / 1.25));
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n;
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + Math.sin(t * Math.PI) * 2.2] as Vec2;
  });
})();

export const PLACES: Place[] = [
  { id: "garden", emoji: "🌻", label: "학교 텃밭", stand: plotStand(4) },
  { id: "orchard", emoji: "🍎", label: "과수원", stand: at(15.6, 9.4) },
  { id: "goal", emoji: "⚽", label: "마을 운동장", stand: [PLAY.ball[0] - 1.6, PLAY.ball[1]] },
  { id: "playground", emoji: "🛝", label: "놀이터", stand: off(PLAYGROUND, 0.2, 4.2) },
  { id: "xylo", emoji: "🎹", label: "음악 언덕 실로폰", stand: [PLAY.xylo[0] + 4.6, PLAY.xylo[1] - 0.2] },
  { id: "isle", emoji: "🌸", label: "바람 꽃섬", stand: off(ISLE.pos, 3.4, 0.6) },
  { id: "pier", emoji: "🎣", label: "바닷가 부두", stand: [(PIER.x0 + PIER.x1) / 2, PIER.z0 + 2] },
  { id: "stars", emoji: "🔭", label: "별 망원경", stand: TELESCOPE_STAND },
  { id: "show", emoji: "🎪", label: "엉터리 인형극", stand: THEATER_STAND },
  { id: "news", emoji: "📰", label: "마을 소식판", stand: NEWSBOARD_STAND },
  { id: "mailbox", emoji: "💌", label: "우리 집 우체통", stand: MAILBOX_STAND },
];

/** 풍경·꽃을 놓지 않는 놀이 자리 */
/**
 * 꿈 숲 섬(2부가 끝나면 무지개 다리가 놓인다): 마을 동쪽 바다 위 작은 섬.
 * 다리가 놓이기 전에는 바다 건너 보이기만 한다(걸어갈 수 없음).
 */
export const DREAM = { pos: [ISLAND_R + 18, -0.5] as Vec2, r: 7.5 };
export const DREAM_BRIDGE = { z: DREAM.pos[1], x0: ISLAND_R - 1.8, x1: DREAM.pos[0] - DREAM.r + 1.4, half: 0.95 };
/** 꿈 숲 놀이 소품 자리 */
export const DREAM_PLAY = {
  tree: off(DREAM.pos, 2.4, -2.7),
  swing: off(DREAM.pos, -2.4, 3.9),
  sand: off(DREAM.pos, 3.2, 3.1),
  gate: [DREAM.pos[0] - DREAM.r + 1.2, DREAM.pos[1]] as Vec2,
};
export const DREAM_STAND: Vec2 = off(DREAM.pos, -3.6, 0);
/** 2부가 끝나면 꼬깔이가 여기서 파티를 연다 */
export const KKOKKAL_PARTY: Vec2 = off(DREAM.pos, -1.8, -2.1);
let dreamOpen = false;
/** 다리를 놓거나 거둔다(길찾기 지도도 다시 만든다) */
export function setDreamOpen(v: boolean) {
  if (v === dreamOpen) return;
  dreamOpen = v;
  grid = null;
}
export const isDreamOpen = () => dreamOpen;
/** 꿈 숲 섬·무지개 다리 위(걸을 수 있는 곳)인지 */
/** 바람 꽃섬·징검다리 위(걸을 수 있는 곳)인지 */
export function onIsle(x: number, z: number): boolean {
  if (Math.hypot(x - ISLE.pos[0], z - ISLE.pos[1]) < ISLE.r - 1.2) return true;
  return x > ISLE_STONES.x0 - 1 && x < ISLE_STONES.x1 + 1.2 && Math.abs(z - ISLE_STONES.z) < ISLE_STONES.half - 0.35;
}
/** 징검돌 i의 자리(마을 쪽 0 → 꽃섬 쪽 n-1) */
export function stonePos(i: number): Vec2 {
  const { x0, x1, n, z } = ISLE_STONES;
  return [x1 - 0.5 - ((x1 - 0.5 - (x0 + 0.4)) * i) / (n - 1), z];
}
/** 징검다리 위에서 몇 번째 돌 가까이에 있는지(다리 밖이면 -1) */
export function stoneAt(x: number, z: number): number {
  const { x0, x1, n } = ISLE_STONES;
  if (Math.abs(z - ISLE_STONES.z) > ISLE_STONES.half || x < x0 + 0.4 - 0.7 || x > x1 - 0.5 + 0.7) return -1;
  const a = stonePos(0)[0];
  const b = stonePos(n - 1)[0];
  return Math.max(0, Math.min(n - 1, Math.round(((a - x) / (a - b)) * (n - 1))));
}

export function onDream(x: number, z: number): boolean {
  if (!dreamOpen) return false;
  if (Math.hypot(x - DREAM.pos[0], z - DREAM.pos[1]) < DREAM.r - 1.2) return true;
  return x > DREAM_BRIDGE.x0 - 1 && x < DREAM_BRIDGE.x1 + 1 && Math.abs(z - DREAM_BRIDGE.z) < DREAM_BRIDGE.half - 0.35;
}

export const RESERVED: { pos: Vec2; r: number }[] = [
  // 예전 놀이터 자리(숲 나무의 차례가 바뀌지 않게 그대로 둔다. 넓힌 자리는 YARD)
  { pos: off(PLAYGROUND, 0, 0.4), r: 7.4 },
  { pos: MUSIC.pos, r: MUSIC.r + 0.6 },
  { pos: FIELD.pos, r: 8.6 },
  { pos: [ISLE_STONES.x1 + 2.2, ISLE_STONES.z], r: 3.2 },
  { pos: GARDEN.pos, r: 4.4 },
  { pos: SNOW_SPOT, r: 1.6 },
  { pos: TELESCOPE, r: 1.6 },
  { pos: MAILBOX, r: 1.2 },
  { pos: NEWSBOARD, r: 1.4 },
  { pos: THEATER, r: 2.6 },
  { pos: XMAS_TREE, r: 1.8 },
  { pos: COTTAGE, r: 4.2 },
];
/** 문 둘레에는 덤불·바위를 놓지 않는다(나무 자리는 그대로) */
const nearGate = (p: Vec2, pad: number) => GATES.some((g) => dist(p, g.pos) < g.r + pad || dist(p, gateStand(g)) < 1.4 + pad);
function inSpots(x: number, z: number, pad = 0) {
  return RESERVED.some((q) => Math.hypot(x - q.pos[0], z - q.pos[1]) < q.r + pad);
}

const inBigYard = (x: number, z: number, pad = 0) => Math.hypot(x - YARD.pos[0], z - YARD.pos[1]) < YARD.r + pad;
export const inReserved = (x: number, z: number, pad = 0) => inSpots(x, z, pad) || inBigYard(x, z, pad);

export const TREES: Tree[] = [...ORCHARD, ...borderTrees()].filter((t) => !inBigYard(t.pos[0], t.pos[1], 1));
export const TREE_R = 0.75;

export type ObstacleKind = "boulder" | "bush" | "palm" | "bench" | "stump" | "umbrella" | "sandcastle" | "play";
export type Obstacle = { id: string; kind: ObstacleKind; pos: Vec2; r: number; rot: number; scale: number };

/** 낮은 나무 울타리(과수원 둘레) */
export const FENCES: [Vec2, Vec2][] = [
  [at(10.4, 4.6), at(15.2, 4.6)],
  [at(17.4, 4.6), at(19.2, 4.6)],
  [at(10.4, 4.6), at(10.4, 8.4)],
  [at(10.4, 11.2), at(10.4, 14.6)],
];
const FENCE_R = 0.2;

/** 건물·시냇물·분수·나무·연못·울타리만 본 충돌(풍경을 놓을 자리 고르기용) */
function baseBlocked(x: number, z: number, pad = PLAYER_R): boolean {
  if (Math.hypot(x, z) > ISLAND_R - 1.2 && !onPier(x, z) && !onDream(x, z) && !onIsle(x, z)) return true;
  if (z > RIVER.z0 - pad && z < RIVER.z1 + pad && (x < RIVER.bridge[0] + pad || x > RIVER.bridge[1] - pad)) return true;
  if (Math.hypot(x - FOUNTAIN.pos[0], z - FOUNTAIN.pos[1]) < FOUNTAIN.r + pad) return true;
  if (Math.hypot(x - POND.pos[0], z - POND.pos[1]) < POND.r + pad) return true;
  for (const b of BUILDINGS) {
    const hw = b.size[0] / 2 + pad;
    const hd = b.size[1] / 2 + pad;
    if (Math.abs(x - b.pos[0]) < hw && Math.abs(z - b.pos[1]) < hd) return true;
  }
  for (const t of TREES) if (Math.hypot(x - t.pos[0], z - t.pos[1]) < TREE_R * t.scale + pad) return true;
  for (const [a, b] of FENCES) if (segDist([x, z], a, b) < FENCE_R + pad) return true;
  for (const [a, b] of GOAL_WALLS) if (segDist([x, z], a, b) < GOAL_WALL_R + pad) return true;
  if (Math.abs(x - GARDEN.pos[0]) < GARDEN.half[0] + pad * 0.5 && Math.abs(z - GARDEN.pos[1]) < GARDEN.half[1] + pad * 0.5) return true;
  return false;
}

/** 풍경 하나를 놓아도 되는 자리: 길·문 앞·다른 것과 떨어져서 */
function freeFor(p: Vec2, r: number, placed: Obstacle[], onPathOk = false) {
  if (baseBlocked(p[0], p[1], r + 0.5)) return false;
  if (inReserved(p[0], p[1], r + 0.3) || nearGate(p, r + 0.3)) return false;
  if (!onPathOk && nearPath(p[0], p[1], 0.85 + r + 0.35)) return false;
  if (BUILDINGS.some((b) => dist(p, doorOf(b)) < 2.6 + r)) return false;
  if (dist(p, SPAWN) < 2 + r) return false;
  return placed.every((o) => dist(o.pos, p) > o.r + r + 0.9);
}

function makeScenery(): Obstacle[] {
  // 놀이 기구 몸통(그리기는 Playthings에서)
  const play = (id: string, p: Vec2, r: number): Obstacle => ({ id, kind: "play", pos: p, r, rot: 0, scale: 1 });
  const out: Obstacle[] = [
    play("swing-l", [PLAY.swing[0] - 1.3, PLAY.swing[1]], 0.3),
    play("swing-r", [PLAY.swing[0] + 1.3, PLAY.swing[1]], 0.3),
    play("slide-top", [PLAY.slide[0], PLAY.slide[1] - 1.5], 0.6),
    play("slide-mid", [PLAY.slide[0], PLAY.slide[1]], 0.45),
    play("slide-step", [PLAY.slide[0], PLAY.slide[1] - 2.85], 0.6),
    ...STUMPS.map((s, i) => play(`stump-${i}`, off(PLAYGROUND, s[0], s[1]), s[2])),
    // 큰 놀이터: 용 미끄럼틀(계단·탑·긴 판), 버섯, 종 받침
    ...[0, 1, 2, 3, 4].map((i) => play(`yard-step-${i}`, off(PLAYGROUND, BIG.tower[0], -5.3 - i * 1), 0.75)),
    play("yard-tower", off(PLAYGROUND, ...BIG.tower), 1.3),
    ...[0, 1, 2, 3, 4, 5, 6, 7].map((i) => play(`yard-chute-${i}`, off(PLAYGROUND, -4.3 + i * 0.88, BIG.tower[1]), 0.6)),
    ...BIG.mush.map(([x, z], i) => play(`yard-mush-${i}`, off(PLAYGROUND, x, z), 0.95)),
    play("yard-bell", off(PLAYGROUND, ...BIG.bell), 1.15),
    play("slide-end", [PLAY.slide[0], PLAY.slide[1] + 1.2], 0.4),
    play("trampoline", PLAY.trampoline, 1),
    // 시소 받침·뺑뺑이 판·비눗방울 받침대·꽃섬 꽃밭·연 말뚝
    play("seesaw", PLAY.seesaw, 0.45),
    play("spin", PLAY.spin, 1.25),
    play("bubble", PLAY.bubble, 0.45),
    play("flowers", PLAY.flowers, 1.1),
    play("kite", PLAY.kite, 0.3),
    play("snowman", SNOW_SPOT, 0.6),
    play("telescope", TELESCOPE, 0.5),
    ...GATES.map((g) => play(`gate-${g.id}`, g.pos, g.r)),
    play("mailbox", MAILBOX, 0.35),
    play("newsboard", NEWSBOARD, 0.6),
    play("theater-l", off(THEATER, -1, 0), 1),
    play("theater-r", off(THEATER, 1, 0), 1),
    play("xmas-tree", XMAS_TREE, 1.1),
    play("cottage", COTTAGE, 1.9),
    play("snow-mound", SNOW_MOUND, 0.7),
    // 꿈 숲 섬: 나무집 둥치·그네 기둥·모래 놀이터 테두리
    play("dream-tree", DREAM_PLAY.tree, 1.2),
    play("dream-swing-l", [DREAM_PLAY.swing[0] - 1.5, DREAM_PLAY.swing[1]], 0.3),
    play("dream-swing-r", [DREAM_PLAY.swing[0] + 1.5, DREAM_PLAY.swing[1]], 0.3),
    play("dream-sand", DREAM_PLAY.sand, 0.9),
    play("dream-gate-l", [DREAM_PLAY.gate[0], DREAM_PLAY.gate[1] - 1.5], 0.2),
    play("dream-gate-r", [DREAM_PLAY.gate[0], DREAM_PLAY.gate[1] + 1.5], 0.2),
  ];
  const add = (kind: ObstacleKind, p: Vec2, r: number, rot = 0, scale = 1) => {
    if (freeFor(p, r, out)) out.push({ id: `${kind}-${out.length}`, kind, pos: p, r, rot, scale });
  };
  // 바닷가: 야자수, 파라솔, 모래성
  [at(-13, 22.6), at(-5.5, 25.6), at(3.6, 27.2), at(15.6, 22.3), at(-18.5, 21.8), at(-9, 27), at(20, 24), at(-22, 25), at(9, 22.4)].forEach((p, i) =>
    add("palm", p, 0.45, i * 1.3, 0.9 + (i % 3) * 0.12),
  );
  add("umbrella", at(-7.6, 26.2), 0.35);
  add("umbrella", at(-16, 24.6), 0.35);
  add("sandcastle", at(-2.6, 24.4), 0.7);
  // 광장 벤치(분수를 보고 앉는다)
  for (const deg of [-62, -118, 18, 162]) {
    const a = (deg * Math.PI) / 180;
    const p: Vec2 = [FOUNTAIN.pos[0] + Math.cos(a) * 6.6, FOUNTAIN.pos[1] + Math.sin(a) * 6.6];
    add("bench", p, 0.85, Math.atan2(FOUNTAIN.pos[0] - p[0], FOUNTAIN.pos[1] - p[1]));
  }
  // 큰 바위, 덤불, 그루터기: 정해진 씨앗으로 흩뿌린다
  const rnd = seeded(97);
  for (let i = 0; i < 900 && out.filter((o) => o.kind === "bush").length < 60; i++) {
    const a = rnd() * Math.PI * 2;
    const r = (6 + Math.sqrt(rnd()) * 20) * WORLD_K;
    const p: Vec2 = [Math.cos(a) * r, Math.sin(a) * r];
    if (p[1] > RIVER.z0 - 1) continue;
    const k = rnd();
    const n = (kind: ObstacleKind) => out.filter((o) => o.kind === kind).length;
    if (k < 0.66) add("bush", p, 0.6, rnd() * 6, 0.8 + rnd() * 0.45);
    else if (k < 0.86) {
      if (n("boulder") < 24) add("boulder", p, 0.7, rnd() * 6, 0.7 + rnd() * 0.6);
    } else if (n("stump") < 16) add("stump", p, 0.45, rnd() * 6, 0.8 + rnd() * 0.3);
  }
  return out;
}

export const SCENERY: Obstacle[] = makeScenery();

/** 걸을 수 없는 곳인지: 바다·시냇물(다리 빼고)·건물·분수·나무·연못·울타리·풍경 */
export function blocked(x: number, z: number, extra = 0): boolean {
  if (baseBlocked(x, z, PLAYER_R + extra)) return true;
  for (const o of SCENERY) if (Math.hypot(x - o.pos[0], z - o.pos[1]) < o.r + PLAYER_R + extra) return true;
  return false;
}

const YARD_TOYS = /^(yard-|swing|slide|stump|trampoline|seesaw|spin)/;
/** 놀이터 안에서 놀이 기구 말고 다른 것에 막혔는지(기구 위로는 직접 올라갈 수 있다) */
export function blockedOutside(x: number, z: number): boolean {
  return baseBlocked(x, z, PLAYER_R) || SCENERY.some((o) => !YARD_TOYS.test(o.id) && Math.hypot(x - o.pos[0], z - o.pos[1]) < o.r + PLAYER_R);
}

/** 다리·부두 위에서는 살짝 올라간다 */
export function groundY([x, z]: Vec2): number {
  if (x > RIVER.bridge[0] - 0.4 && x < RIVER.bridge[1] + 0.4 && z > RIVER.z0 - 0.8 && z < RIVER.z1 + 0.8) {
    const t = (z - (RIVER.z0 - 0.8)) / (RIVER.z1 - RIVER.z0 + 1.6);
    return 0.18 + Math.sin(t * Math.PI) * 0.25;
  }
  if (x > PIER.x0 && x < PIER.x1 && z > PIER.z0 && z < PIER.z1) return 0.32;
  // 징검돌 위: 돌과 돌 사이는 깡총 뛰어오른다
  if (x > ISLE_STONES.x0 - 0.6 && x < ISLE_STONES.x1 + 0.2 && Math.abs(z - ISLE_STONES.z) < ISLE_STONES.half && Math.hypot(x, z) > ISLAND_R - 0.8) {
    const a = stonePos(0)[0];
    const b = stonePos(ISLE_STONES.n - 1)[0];
    const u = ((a - x) / (a - b)) * (ISLE_STONES.n - 1);
    if (u > -0.5 && u < ISLE_STONES.n - 0.5) return 0.12 + Math.abs(Math.sin(u * Math.PI)) * 0.55;
  }
  // 무지개 다리: 살짝 둥글게
  const { x0, x1 } = DREAM_BRIDGE;
  if (dreamOpen && x > x0 - 0.6 && x < x1 + 0.6 && Math.abs(z - DREAM_BRIDGE.z) < DREAM_BRIDGE.half + 0.2) return 0.28 + Math.sin(((x - x0 + 0.6) / (x1 - x0 + 1.2)) * Math.PI) * 0.35;
  return 0;
}

/** 걸을 수 없는 곳을 톡 하면: 그 점에서 펫 쪽으로 다가오며 처음 걸을 수 있는 곳 */
export function reachablePoint(from: Vec2, to: Vec2): Vec2 {
  if (!blocked(to[0], to[1])) return to;
  const d = dist(from, to);
  const n = Math.max(1, Math.ceil(d / 0.2));
  for (let i = 1; i <= n; i++) {
    const t = i / n;
    const p: Vec2 = [to[0] + (from[0] - to[0]) * t, to[1] + (from[1] - to[1]) * t];
    if (!blocked(p[0], p[1])) return p;
  }
  return from;
}

/** 한 프레임 걷기: 막히면 벽을 따라 미끄러진다. 못 가면 멈춤 */
export function stepToward(pos: Vec2, target: Vec2, maxStep: number): { pos: Vec2; arrived: boolean; stuck: boolean } {
  const dx = target[0] - pos[0];
  const dz = target[1] - pos[1];
  const d = Math.hypot(dx, dz);
  if (d <= maxStep || d < 0.05) {
    if (!blocked(target[0], target[1])) return { pos: target, arrived: true, stuck: false };
  }
  const k = Math.min(1, maxStep / (d || 1));
  const tries: Vec2[] = [
    [pos[0] + dx * k, pos[1] + dz * k],
    [pos[0] + Math.sign(dx) * Math.min(Math.abs(dx), maxStep), pos[1]],
    [pos[0], pos[1] + Math.sign(dz) * Math.min(Math.abs(dz), maxStep)],
  ];
  for (const p of tries) {
    if ((p[0] !== pos[0] || p[1] !== pos[1]) && !blocked(p[0], p[1])) return { pos: p, arrived: false, stuck: false };
  }
  return { pos, arrived: true, stuck: true };
}

/** 방향키 걷기(dx, dz는 -1~1) */
export function stepDirection(pos: Vec2, dx: number, dz: number, maxStep: number): Vec2 {
  const len = Math.hypot(dx, dz);
  if (len === 0) return pos;
  return stepToward(pos, [pos[0] + (dx / len) * 5, pos[1] + (dz / len) * 5], maxStep).pos;
}

/** 이 점 가까이에 문이 있는 건물 */
export function buildingAtDoor(p: Vec2): Building | null {
  for (const b of BUILDINGS) if (dist(p, doorOf(b)) < DOOR_NEAR) return b;
  return null;
}

/* ---------- 길찾기(A*): 건물·나무를 돌아서, 시냇물은 다리로 ---------- */

const CELL = 0.5;
// 서쪽 바람 꽃섬부터 동쪽 꿈 숲 섬까지 덮는다
const MIN = ISLE.pos[0] - ISLE.r - 1;
const N = Math.ceil((DREAM.pos[0] + DREAM.r + 1 - MIN) / CELL);
let grid: Uint8Array | null = null;

let walk: { from: Uint8Array; seen: Uint8Array } | null = null;
/** 우리 집 앞에서 걸어서 닿는 땅인지(한 번 칠해 두고 찾아보기만 한다) */
export function onFoot([x, z]: Vec2): boolean {
  const g = blockedGrid();
  if (walk?.from !== g) {
    const seen = new Uint8Array(N * N);
    const todo = [toCell(SPAWN[0]) + toCell(SPAWN[1]) * N];
    seen[todo[0]] = 1;
    while (todo.length) {
      const c = todo.pop()!;
      const ci = c % N;
      for (const n of [ci > 0 ? c - 1 : -1, ci < N - 1 ? c + 1 : -1, c - N, c + N]) {
        if (n < 0 || n >= N * N || seen[n] || g[n]) continue;
        seen[n] = 1;
        todo.push(n);
      }
    }
    walk = { from: g, seen };
  }
  return walk.seen[toCell(x) + toCell(z) * N] === 1;
}

function blockedGrid(): Uint8Array {
  if (grid) return grid;
  grid = new Uint8Array(N * N);
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) grid[j * N + i] = blocked(MIN + (i + 0.5) * CELL, MIN + (j + 0.5) * CELL, 0.12) ? 1 : 0; // 칸 사이 대각선이 벽을 스치지 않게 살짝 여유
  return grid;
}
const toCell = (v: number) => Math.max(0, Math.min(N - 1, Math.floor((v - MIN) / CELL)));
const toWorld = (c: number) => MIN + (c + 0.5) * CELL;

/** 두 점 사이를 곧장 걸어갈 수 있는지 */
export function lineClear(a: Vec2, b: Vec2): boolean {
  const n = Math.max(1, Math.ceil(dist(a, b) / 0.2));
  for (let i = 1; i <= n; i++) {
    const t = i / n;
    if (blocked(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)) return false;
  }
  return true;
}

/** from → to 걸어갈 지점들(to 포함). 갈 수 없으면 가장 가까이 갈 수 있는 곳까지 */
export function findPath(from: Vec2, to: Vec2): Vec2[] {
  const goal = reachablePoint(from, to);
  if (lineClear(from, goal)) return [goal];
  const g = blockedGrid();
  const s = toCell(from[0]) + toCell(from[1]) * N;
  let t = toCell(goal[0]) + toCell(goal[1]) * N;
  if (g[t]) {
    // 목표 칸이 벽에 붙어 있으면 이웃 빈칸으로
    const ti = t % N;
    const tj = Math.floor(t / N);
    outer: for (let r = 1; r < 4; r++)
      for (let dj = -r; dj <= r; dj++)
        for (let di = -r; di <= r; di++) {
          const c = ti + di + (tj + dj) * N;
          if (c >= 0 && c < N * N && !g[c]) {
            t = c;
            break outer;
          }
        }
  }
  const gScore = new Float32Array(N * N).fill(Infinity);
  const came = new Int32Array(N * N).fill(-1);
  const closed = new Uint8Array(N * N);
  const tx = t % N;
  const ty = Math.floor(t / N);
  const h = (c: number) => Math.hypot((c % N) - tx, Math.floor(c / N) - ty);
  // 작은 이진 힙
  const heap: [number, number][] = [];
  const push = (f: number, c: number) => {
    heap.push([f, c]);
    let i = heap.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (heap[p][0] <= heap[i][0]) break;
      [heap[p], heap[i]] = [heap[i], heap[p]];
      i = p;
    }
  };
  const pop = () => {
    const top = heap[0];
    const last = heap.pop()!;
    if (heap.length) {
      heap[0] = last;
      let i = 0;
      for (;;) {
        const l = 2 * i + 1;
        const r = l + 1;
        let m = i;
        if (l < heap.length && heap[l][0] < heap[m][0]) m = l;
        if (r < heap.length && heap[r][0] < heap[m][0]) m = r;
        if (m === i) break;
        [heap[m], heap[i]] = [heap[i], heap[m]];
        i = m;
      }
    }
    return top;
  };
  gScore[s] = 0;
  push(h(s), s);
  // 물건에 바짝 붙어 서 있으면 칸으로는 갇힌 것처럼 보일 수 있다: 곧장 보이는 둘레 칸에서도 출발한다
  const si = s % N;
  const sj = Math.floor(s / N);
  for (let dj = -2; dj <= 2; dj++)
    for (let di = -2; di <= 2; di++) {
      const c = si + di + (sj + dj) * N;
      if ((!di && !dj) || si + di < 0 || si + di >= N || c < 0 || c >= N * N || g[c]) continue;
      if (!lineClear(from, [toWorld(si + di), toWorld(sj + dj)])) continue;
      gScore[c] = Math.hypot(di, dj);
      push(gScore[c] + h(c), c);
    }
  let best = s;
  while (heap.length) {
    const [, c] = pop();
    if (closed[c]) continue;
    closed[c] = 1;
    if (c === t) {
      best = t;
      break;
    }
    if (h(c) < h(best)) best = c;
    const ci = c % N;
    const cj = Math.floor(c / N);
    for (let dj = -1; dj <= 1; dj++)
      for (let di = -1; di <= 1; di++) {
        if (!di && !dj) continue;
        const ni = ci + di;
        const nj = cj + dj;
        if (ni < 0 || nj < 0 || ni >= N || nj >= N) continue;
        const n = ni + nj * N;
        if (g[n] || closed[n]) continue;
        if (di && dj && (g[ci + di + cj * N] || g[ci + (cj + dj) * N])) continue; // 모서리 끼기 금지
        const ng = gScore[c] + (di && dj ? Math.SQRT2 : 1);
        if (ng < gScore[n]) {
          gScore[n] = ng;
          came[n] = c;
          push(ng + h(n), n);
        }
      }
  }
  const cells: Vec2[] = [];
  for (let c = best; c !== -1 && c !== s; c = came[c]) cells.push([toWorld(c % N), toWorld(Math.floor(c / N))]);
  cells.reverse();
  if (best === t) cells.push(goal);
  // 줄 당기기: 곧장 갈 수 있는 지점은 건너뛴다
  const out: Vec2[] = [];
  let cur = from;
  let i = 0;
  while (i < cells.length) {
    let j = cells.length - 1;
    while (j > i && !lineClear(cur, cells[j])) j--;
    out.push(cells[j]);
    cur = cells[j];
    i = j + 1;
  }
  return out.length ? out : [from];
}

/** 대화 카메라 방향: 둘을 잇는 선의 옆(서로 마주 보는 옆모습) + 늘 보던 남쪽을 섞어서 */
export function talkView(a: Vec2, b: Vec2): [number, number] {
  const ax = b[0] - a[0];
  const az = b[1] - a[1];
  const l = Math.hypot(ax, az) || 1;
  let px = -az / l;
  let pz = ax / l;
  if (pz < 0) {
    px = -px;
    pz = -pz;
  }
  const x = px * 0.6;
  const z = pz * 0.6 + 0.4;
  const m = Math.hypot(x, z);
  return [x / m, z / m];
}
