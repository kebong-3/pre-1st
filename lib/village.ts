/** 3D 새싹 마을: 지도·충돌·걷기 계산(그리기와 분리, 테스트 가능) */

/** [x, z] — x는 동쪽(오른쪽), z는 남쪽(화면 아래쪽) */
export type Vec2 = [number, number];

export const ISLAND_R = 31;
/** 바닷가 모래가 시작되는 z */
export const BEACH_Z = 21;
/** 시냇물(z 범위)과 다리(x 범위) */
export const RIVER: { z0: number; z1: number; bridge: [number, number] } = { z0: 16.5, z1: 19.5, bridge: [-1.8, 1.8] };
export const FOUNTAIN = { pos: [0, -6] as Vec2, r: 2.4 };
export const WALK_SPEED = 4.2;
export const SPAWN: Vec2 = [0, 13.4];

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
    pos: [0, -22],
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
    pos: [-17, -14],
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
    pos: [17, -14],
    size: [6, 5, 4.5],
    wall: "#FFF0F6",
    roof: "#B197FC",
    say: "펫 라디오를 만드는 방송국이야. 들어 볼까?",
    actions: [{ label: "펫 라디오", emoji: "📻", href: "/radio" }],
  },
  {
    id: "quest",
    label: "공부 놀이터",
    emoji: "✏️",
    pos: [21, 0],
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
    pos: [-21, 0],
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
    pos: [-15, 9],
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
    pos: [0, 6.5],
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
  { id: "t-apple-1", pos: [12, 7], kind: "fruit", scale: 1, fruit: "apple" },
  { id: "t-apple-2", pos: [16.5, 6], kind: "fruit", scale: 1.05, fruit: "apple" },
  { id: "t-peach-1", pos: [20, 9], kind: "fruit", scale: 0.95, fruit: "peach" },
  { id: "t-orange-1", pos: [13.5, 12], kind: "fruit", scale: 1, fruit: "orange" },
  { id: "t-orange-2", pos: [18, 12.8], kind: "fruit", scale: 0.95, fruit: "orange" },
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
  for (let i = 0; i < 46; i++) {
    const a = rnd() * Math.PI * 2;
    const r = 23 + rnd() * 5.5;
    const p: Vec2 = [Math.cos(a) * r, Math.sin(a) * r];
    if (p[1] > RIVER.z0 - 1.5) continue; // 시냇물·바닷가 쪽은 비운다
    if (nearBuilding(p, 2.2)) continue;
    if (out.some((t) => dist(t.pos, p) < 3)) continue;
    out.push({ id: `t-b-${i}`, pos: p, kind: rnd() < 0.45 ? "pine" : "round", scale: 0.85 + rnd() * 0.5 });
  }
  // 마을 안쪽 그늘 나무
  const inner: Vec2[] = [
    [-7, -12],
    [7, -12],
    [-9, 2],
    [9, 2.5],
    [-6, 13],
    [7, 14],
    [-23, -9],
    [24, -7],
  ];
  inner.forEach((p, i) => out.push({ id: `t-i-${i}`, pos: p, kind: i % 3 === 0 ? "pine" : "round", scale: 0.9 }));
  return out;
}

export const TREES: Tree[] = [...ORCHARD, ...borderTrees()];
export const TREE_R = 0.75;

/* ---------- 충돌 ---------- */

export function dist(a: Vec2, b: Vec2) {
  return Math.hypot(a[0] - b[0], a[1] - b[1]);
}

const PLAYER_R = 0.6;

/** 길(광장에서 각 건물 문까지) */
export const PATHS: [Vec2, Vec2][] = BUILDINGS.map((b) => [FOUNTAIN.pos, doorOf(b)]);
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
export const POND = { pos: [-13, -4.8] as Vec2, r: 2.3 };
/** 바닷가에서 바다로 나간 나무 부두(걸을 수 있다) */
export const PIER = { x0: 8.9, x1: 11.1, z0: 25.5, z1: 34 };
export function onPier(x: number, z: number) {
  return x > PIER.x0 + 0.45 && x < PIER.x1 - 0.45 && z > PIER.z0 && z < PIER.z1 - 0.5;
}

/** 놀이 소품 자리: 놀이터(학교 동쪽 빈터)와 무지개 실로폰(집과 과수원 사이) */
export const PLAY = {
  swing: [10.3, -21.3] as Vec2,
  slide: [13.6, -19.6] as Vec2,
  trampoline: [10.6, -17.4] as Vec2,
  sign: [12.6, -16.4] as Vec2,
  xylo: [7.5, 8.6] as Vec2,
  ball: [9.4, -4.4] as Vec2,
};

/** 광장 동쪽 공 골대: 입구가 서쪽(분수 쪽)을 본다 */
export const GOAL = { pos: [14.2, -4.5] as Vec2, w: 3.8, depth: 1.6 };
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
export const GARDEN = { pos: [-11, -20] as Vec2, half: [2.5, 1.5] as Vec2 };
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

/** 지도에 보이는 건물 아닌 장소: 고르면 펫이 그 앞으로 걸어간다 */
export type Place = { id: string; emoji: string; label: string; stand: Vec2 };
export const PLACES: Place[] = [
  { id: "garden", emoji: "🌻", label: "학교 텃밭", stand: plotStand(4) },
  { id: "orchard", emoji: "🍎", label: "과수원", stand: [15.6, 9.4] },
  { id: "goal", emoji: "⚽", label: "공 골대", stand: [PLAY.ball[0] - 1.6, PLAY.ball[1]] },
  { id: "playground", emoji: "🛝", label: "놀이터", stand: [12, -15] },
  { id: "xylo", emoji: "🎹", label: "무지개 실로폰", stand: [PLAY.xylo[0] - 2.6, PLAY.xylo[1] + 1] },
  { id: "pier", emoji: "🎣", label: "바닷가 부두", stand: [10, 27.5] },
  { id: "stars", emoji: "🔭", label: "별 망원경", stand: [5.1, 23.8] },
  { id: "news", emoji: "📰", label: "마을 소식판", stand: [3.2, 0.2] },
  { id: "mailbox", emoji: "💌", label: "우리 집 우체통", stand: [2.8, 11.5] },
];

/** 눈사람 자리(겨울), 다른 계절엔 꽃 화분. 펫은 앞(남서쪽)에 선다 */
export const SNOW_SPOT: Vec2 = [5, 1];
export const SNOW_STAND: Vec2 = [3.7, 2.1];

/** 바닷가 별 망원경(부두 서쪽 모래밭). 펫은 앞(북서쪽)에 선다 */
export const TELESCOPE: Vec2 = [6.2, 25];
export const TELESCOPE_STAND: Vec2 = [5.1, 23.8];

/** 우리 집 앞 우체통(문 오른쪽). 펫은 앞(남서쪽)에 선다 */
export const MAILBOX: Vec2 = [3.8, 10.2];
export const MAILBOX_STAND: Vec2 = [2.8, 11.5];

/** 광장 마을 소식판(분수 남동쪽). 펫은 앞(남쪽)에 선다 */
export const NEWSBOARD: Vec2 = [3.6, -1.4];
export const NEWSBOARD_STAND: Vec2 = [3.2, 0.2];

/** 광장 전나무(12월엔 크리스마스 트리, 분수 남서쪽). 펫은 앞(남쪽)에 선다 */
export const XMAS_TREE: Vec2 = [-4, 1.5];
export const XMAS_STAND: Vec2 = [-4, 3.2];
/** 꼬깔이가 서 있는 자리(전나무 왼쪽 앞: 집에 가리지 않게) */
export const KKOKKAL_SPOT: Vec2 = [-6.1, 2.6];

/** 눈꽃 언덕 방아 할머니 오두막(섬 북서쪽 빈터, 2부). 문은 남쪽 */
export const COTTAGE: Vec2 = [-21.6, -6.5];
export const BANGAH_SPOT: Vec2 = [-19.4, -4.1];
export const HOTTEOK_SPOT: Vec2 = [-18.4, -10.1];
/** 호떡이가 숨는 눈더미 */
export const SNOW_MOUND: Vec2 = [-20.2, -9.6];
/** 오두막 문 앞(지도에서 고르면 여기로) */
export const COTTAGE_STAND: Vec2 = [-18.7, -7.6];
/** 광장에서 오두막까지 이어진 커다란 발자국(2부 1장 전에만) */
export const PAW_TRAIL: Vec2[] = Array.from({ length: 11 }, (_, i) => {
  const t = i / 10;
  return [-6.5 + (-18.4 + 6.5) * t, -3.2 + Math.sin(t * Math.PI) * 1.4 + (-4.2 + 3.2) * t] as Vec2;
});

/** 풍경·꽃을 놓지 않는 놀이 자리 */
/**
 * 꿈 숲 섬(2부가 끝나면 무지개 다리가 놓인다): 마을 동쪽 바다 위 작은 섬.
 * 다리가 놓이기 전에는 바다 건너 보이기만 한다(걸어갈 수 없음).
 */
export const DREAM = { pos: [41, -0.5] as Vec2, r: 7.5 };
export const DREAM_BRIDGE = { z: DREAM.pos[1], x0: 29.2, x1: DREAM.pos[0] - DREAM.r + 1.4, half: 0.95 };
/** 꿈 숲 놀이 소품 자리 */
export const DREAM_PLAY = {
  tree: [43.4, -3.2] as Vec2,
  swing: [38.6, 3.4] as Vec2,
  sand: [44.2, 2.6] as Vec2,
  gate: [DREAM.pos[0] - DREAM.r + 1.2, DREAM.pos[1]] as Vec2,
};
export const DREAM_STAND: Vec2 = [37.4, -0.5];
/** 2부가 끝나면 꼬깔이가 여기서 파티를 연다 */
export const KKOKKAL_PARTY: Vec2 = [39.2, -2.6];
let dreamOpen = false;
/** 다리를 놓거나 거둔다(길찾기 지도도 다시 만든다) */
export function setDreamOpen(v: boolean) {
  if (v === dreamOpen) return;
  dreamOpen = v;
  grid = null;
}
export const isDreamOpen = () => dreamOpen;
/** 꿈 숲 섬·무지개 다리 위(걸을 수 있는 곳)인지 */
export function onDream(x: number, z: number): boolean {
  if (!dreamOpen) return false;
  if (Math.hypot(x - DREAM.pos[0], z - DREAM.pos[1]) < DREAM.r - 1.2) return true;
  return x > DREAM_BRIDGE.x0 - 1 && x < DREAM_BRIDGE.x1 + 1 && Math.abs(z - DREAM_BRIDGE.z) < DREAM_BRIDGE.half - 0.35;
}

export const RESERVED: { pos: Vec2; r: number }[] = [
  { pos: [11.8, -19.2], r: 4.2 },
  { pos: PLAY.xylo, r: 2.6 },
  { pos: [12.6, -4.5], r: 3.8 },
  { pos: GARDEN.pos, r: 4.4 },
  { pos: SNOW_SPOT, r: 1.6 },
  { pos: TELESCOPE, r: 1.6 },
  { pos: MAILBOX, r: 1.2 },
  { pos: NEWSBOARD, r: 1.4 },
  { pos: XMAS_TREE, r: 1.8 },
  { pos: COTTAGE, r: 4.2 },
];
export function inReserved(x: number, z: number, pad = 0) {
  return RESERVED.some((q) => Math.hypot(x - q.pos[0], z - q.pos[1]) < q.r + pad);
}

export type ObstacleKind = "boulder" | "bush" | "palm" | "bench" | "stump" | "umbrella" | "sandcastle" | "play";
export type Obstacle = { id: string; kind: ObstacleKind; pos: Vec2; r: number; rot: number; scale: number };

/** 낮은 나무 울타리(과수원 둘레) */
export const FENCES: [Vec2, Vec2][] = [
  [
    [10.4, 4.6],
    [15.2, 4.6],
  ],
  [
    [17.4, 4.6],
    [19.2, 4.6],
  ],
  [
    [10.4, 4.6],
    [10.4, 8.4],
  ],
  [
    [10.4, 11.2],
    [10.4, 14.6],
  ],
];
const FENCE_R = 0.2;

/** 건물·시냇물·분수·나무·연못·울타리만 본 충돌(풍경을 놓을 자리 고르기용) */
function baseBlocked(x: number, z: number, pad = PLAYER_R): boolean {
  if (Math.hypot(x, z) > ISLAND_R - 1.2 && !onPier(x, z) && !onDream(x, z)) return true;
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
  if (inReserved(p[0], p[1], r + 0.3)) return false;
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
    play("slide-end", [PLAY.slide[0], PLAY.slide[1] + 1.2], 0.4),
    play("trampoline", PLAY.trampoline, 1),
    play("snowman", SNOW_SPOT, 0.6),
    play("telescope", TELESCOPE, 0.5),
    play("mailbox", MAILBOX, 0.35),
    play("newsboard", NEWSBOARD, 0.6),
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
  (
    [
      [-13, 22.6],
      [-5.5, 25.6],
      [3.6, 27.2],
      [15.6, 22.3],
      [-18.5, 21.8],
    ] as Vec2[]
  ).forEach((p, i) => add("palm", p, 0.45, i * 1.3, 0.9 + (i % 3) * 0.12));
  add("umbrella", [-7.6, 26.2], 0.35);
  add("sandcastle", [-2.6, 24.4], 0.7);
  // 광장 벤치(분수를 보고 앉는다)
  for (const deg of [-62, -118, 18, 162]) {
    const a = (deg * Math.PI) / 180;
    const p: Vec2 = [FOUNTAIN.pos[0] + Math.cos(a) * 6.6, FOUNTAIN.pos[1] + Math.sin(a) * 6.6];
    add("bench", p, 0.85, Math.atan2(FOUNTAIN.pos[0] - p[0], FOUNTAIN.pos[1] - p[1]));
  }
  // 큰 바위, 덤불, 그루터기: 정해진 씨앗으로 흩뿌린다
  const rnd = seeded(97);
  for (let i = 0; i < 260 && out.filter((o) => o.kind === "bush").length < 22; i++) {
    const a = rnd() * Math.PI * 2;
    const r = 6 + Math.sqrt(rnd()) * 20;
    const p: Vec2 = [Math.cos(a) * r, Math.sin(a) * r];
    if (p[1] > RIVER.z0 - 1) continue;
    const k = rnd();
    const n = (kind: ObstacleKind) => out.filter((o) => o.kind === kind).length;
    if (k < 0.66) add("bush", p, 0.6, rnd() * 6, 0.8 + rnd() * 0.45);
    else if (k < 0.86) {
      if (n("boulder") < 10) add("boulder", p, 0.7, rnd() * 6, 0.7 + rnd() * 0.6);
    } else if (n("stump") < 7) add("stump", p, 0.45, rnd() * 6, 0.8 + rnd() * 0.3);
  }
  return out;
}

export const SCENERY: Obstacle[] = makeScenery();

/** 걸을 수 없는 곳인지: 바다·시냇물(다리 빼고)·건물·분수·나무·연못·울타리·풍경 */
export function blocked(x: number, z: number): boolean {
  if (baseBlocked(x, z)) return true;
  for (const o of SCENERY) if (Math.hypot(x - o.pos[0], z - o.pos[1]) < o.r + PLAYER_R) return true;
  return false;
}

/** 다리·부두 위에서는 살짝 올라간다 */
export function groundY([x, z]: Vec2): number {
  if (x > RIVER.bridge[0] - 0.4 && x < RIVER.bridge[1] + 0.4 && z > RIVER.z0 - 0.8 && z < RIVER.z1 + 0.8) {
    const t = (z - (RIVER.z0 - 0.8)) / (RIVER.z1 - RIVER.z0 + 1.6);
    return 0.18 + Math.sin(t * Math.PI) * 0.25;
  }
  if (x > PIER.x0 && x < PIER.x1 && z > PIER.z0 && z < PIER.z1) return 0.32;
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
const MIN = -ISLAND_R - 4;
// 동쪽 꿈 숲 섬까지 덮는다
const N = Math.ceil((DREAM.pos[0] + DREAM.r + 1 - MIN) / CELL);
let grid: Uint8Array | null = null;

function blockedGrid(): Uint8Array {
  if (grid) return grid;
  grid = new Uint8Array(N * N);
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) grid[j * N + i] = blocked(MIN + (i + 0.5) * CELL, MIN + (j + 0.5) * CELL) ? 1 : 0;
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
