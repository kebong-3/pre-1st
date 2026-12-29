/**
 * 마을 미니 놀이(점수·실패·시간 제한 없음): 계산만 여기에(그리기와 분리, 테스트 가능).
 * - 놀이 목록(처음 하면 "어떻게 하는지" 한 줄, 도감의 "해 본 놀이")
 * - 그네(누를 때마다 더 높이)·시소(펫과 친구가 번갈아 쿵덕)·뺑뺑이(누를 때마다 빙글)
 * - 실로폰 따라 치기(다음 칠 건반 반짝, 틀려도 그 소리만 난다)
 * - 꽃섬 꽃에 물 주기, 비눗방울, 연 날리기
 * - 빠른 이동(먼 길은 빨리)·막힘 지킴이(제자리 걸음 3초 안 넘게)
 */

import { PLAY, type Vec2 } from "./village";

/* ---------- 놀이 목록 ---------- */

export type PlayId = "soccer" | "xylo" | "swing" | "seesaw" | "spin" | "slide" | "bounce" | "bigslide" | "mush" | "bell" | "balls" | "jets" | "paltag" | "palfreeze" | "palturns" | "bubble" | "stones" | "flower" | "kite";

export type PlayInfo = { id: PlayId; emoji: string; name: string; where: string; how: string; praise: string };

export const PLAYS: PlayInfo[] = [
  { id: "soccer", emoji: "⚽", name: "공 차기", where: "마을 운동장", how: "공을 톡 누르면 펫이 뻥 차! 골대에 쏙 넣어 봐.", praise: "골인! 멋진 슛이었어!" },
  { id: "xylo", emoji: "🎹", name: "실로폰", where: "음악 언덕", how: "색 건반을 누르면 소리가 나. 반짝이는 건반을 따라 쳐 봐!", praise: "노래 완성! 정말 멋진 연주야!" },
  { id: "swing", emoji: "🛝", name: "그네", where: "신나는 놀이터", how: "'밀기'를 누를 때마다 그네가 더 높이 올라가!", praise: "우와, 구름까지 닿겠다!" },
  { id: "seesaw", emoji: "⚖️", name: "시소", where: "신나는 놀이터", how: "'쿵!'을 누르면 내려가고, 친구가 누르면 올라가. 번갈아 쿵덕쿵덕!", praise: "쿵덕쿵덕! 친구랑 번갈아 잘했어!" },
  { id: "spin", emoji: "🎠", name: "뺑뺑이", where: "신나는 놀이터", how: "판에 올라가서 '빙글'을 눌러 봐. 점점 빨라져!", praise: "빙글빙글! 어지러워도 재밌다!" },
  { id: "slide", emoji: "🎢", name: "미끄럼틀", where: "신나는 놀이터", how: "계단으로 걸어 올라가서 슈웅 내려와!", praise: "슈우웅! 신난다!" },
  { id: "bounce", emoji: "🤸", name: "트램펄린", where: "신나는 놀이터", how: "올라서면 퐁퐁! '더 높이'를 누르면 하늘까지!", praise: "퐁퐁! 하늘까지 닿겠다!" },
  { id: "bigslide", emoji: "🐉", name: "용 미끄럼틀", where: "신나는 놀이터", how: "무지개 계단을 올라가서 용 등을 타고 슈우웅!", praise: "크아앙! 용보다 빨랐어!" },
  { id: "mush", emoji: "🍄", name: "버섯 퐁퐁", where: "신나는 놀이터", how: "버섯을 밟으면 퐁! 다음 버섯으로 날아가 봐.", praise: "버섯 세 개를 다 밟았어! 퐁퐁퐁!" },
  { id: "bell", emoji: "🔔", name: "구름 종", where: "신나는 놀이터", how: "통나무를 폴짝폴짝! 구름을 타고 올라가서 종을 울려 봐.", praise: "댕댕! 온 마을에 종소리가 들려!" },
  { id: "balls", emoji: "🔴", name: "볼풀", where: "신나는 놀이터", how: "알록달록 공 속으로 풍덩! 마구 헤치고 다녀 봐.", praise: "공이 데굴데굴! 신난다!" },
  { id: "jets", emoji: "⛲", name: "반짝 분수", where: "신나는 놀이터", how: "반짝이가 솟을 때 올라서면 위로 휙!", praise: "반짝이 타고 붕 떴다!" },
  { id: "paltag", emoji: "🏃", name: "친구랑 잡기 놀이", where: "신나는 놀이터", how: "친구 셋을 쫓아가서 톡! 다 잡으면 친구들이 술래야.", praise: "하하하! 같이 뛰니까 더 신난다!" },
  { id: "palfreeze", emoji: "🌺", name: "무궁화 꽃이 피었습니다", where: "신나는 놀이터", how: "노래할 때 살금살금, 돌아보면 얼음! 사각이를 톡 치면 돼.", praise: "멈추기도 가기도 네 마음대로! 멋지다!" },
  { id: "palturns", emoji: "🐉", name: "차례차례 미끄럼", where: "신나는 놀이터", how: "친구들과 줄을 서서 차례로 용을 타고 슈웅!", praise: "차례로 타니까 네 배로 재밌다!" },
  { id: "bubble", emoji: "🫧", name: "비눗방울", where: "음악 언덕", how: "날아가는 비눗방울을 톡 눌러서 터뜨려 봐!", praise: "비눗방울을 다 터뜨렸어! 퐁퐁퐁!" },
  { id: "stones", emoji: "🪨", name: "징검다리", where: "바람 꽃섬 가는 길", how: "징검다리를 건너면 깡총깡총 뛰어가!", praise: "깡총깡총! 무사히 건넜어!" },
  { id: "flower", emoji: "🌷", name: "꽃에 물 주기", where: "바람 꽃섬", how: "꽃봉오리를 톡 누르면 물을 줘. 두 번 주면 활짝!", praise: "꽃밭이 활짝 피었어! 고마워!" },
  { id: "kite", emoji: "🪁", name: "연 날리기", where: "바람 꽃섬", how: "연을 톡 누르면 바람을 타고 높이 날아!", praise: "연이 하늘 높이 날았어!" },
];
export const PLAY_BY_ID = new Map(PLAYS.map((p) => [p.id, p]));
export const isPlayId = (id: string): id is PlayId => PLAY_BY_ID.has(id as PlayId);

/** 처음 해 보는 놀이인지 */
export function firstTry(tried: readonly string[], id: PlayId): boolean {
  return !tried.includes(id);
}

/** 도감 "해 본 놀이": 해 본 것 먼저, 아직 안 해 본 것은 어디서 하는지 */
export function playedList(tried: readonly string[]): { info: PlayInfo; done: boolean }[] {
  return PLAYS.map((info) => ({ info, done: tried.includes(info.id) })).sort((a, b) => Number(b.done) - Number(a.done));
}

/* ---------- 그네: 누를 때마다 더 높이 ---------- */

export type SwingRide = { phase: number; amp: number };
export const SWING_MAX = 0.95;
/** 한 번 밀 때 더해지는 흔들림 */
export const SWING_PUSH = 0.17;
/** 한 번 왕복 시간(초) */
export const SWING_PERIOD = 1.7;

export function pushSwing(r: SwingRide): SwingRide {
  return { ...r, amp: Math.min(SWING_MAX, r.amp + SWING_PUSH) };
}
export function stepSwing(r: SwingRide, dt: number): SwingRide {
  return { phase: r.phase + (dt * Math.PI * 2) / SWING_PERIOD, amp: r.amp * Math.exp(-dt * 0.1) };
}
export const swingAngleOf = (r: SwingRide) => Math.sin(r.phase) * r.amp;
/** 그네 높이 0~1(화면 막대) */
export const swingLevel = (r: SwingRide) => Math.min(1, r.amp / SWING_MAX);

/* ---------- 뺑뺑이: 누를 때마다 빙글 ---------- */

export type SpinRide = { angle: number; speed: number };
export const SPIN_MAX = 5.5;
export function pushSpin(r: SpinRide): SpinRide {
  return { ...r, speed: Math.min(SPIN_MAX, r.speed + 1.5) };
}
export function stepSpin(r: SpinRide, dt: number): SpinRide {
  const speed = r.speed * Math.exp(-dt * 0.45);
  return { angle: r.angle + r.speed * dt, speed: speed < 0.05 ? 0 : speed };
}

/* ---------- 시소: 펫이 쿵 → 친구가 쿵(번갈아) ---------- */

/** tilt > 0 이면 펫 쪽이 내려간다 */
export type SeesawRide = { tilt: number; vel: number; target: number; friendAt: number };
export const SEESAW_TILT = 0.32;
/** 펫이 내려가고 이만큼 뒤에 친구가 쿵(초) */
export const SEESAW_FRIEND = 0.75;

export function pushSeesaw(r: SeesawRide, now: number): SeesawRide {
  return { ...r, target: SEESAW_TILT, friendAt: now + SEESAW_FRIEND };
}
/** 한 프레임: 목표 쪽으로 통통 튀며 기울고, 때가 되면 친구가 눌러 반대로 */
export function stepSeesaw(r: SeesawRide, dt: number, now: number): { ride: SeesawRide; friendBump: boolean } {
  let { target, friendAt } = r;
  let friendBump = false;
  if (friendAt > 0 && now >= friendAt) {
    target = -SEESAW_TILT;
    friendAt = -1;
    friendBump = true;
  }
  const acc = (target - r.tilt) * 60 - r.vel * 9;
  let vel = r.vel + acc * dt;
  let tilt = r.tilt + vel * dt;
  // 땅에 닿으면 쿵(멈춤)
  if (Math.abs(tilt) > SEESAW_TILT) {
    tilt = Math.sign(tilt) * SEESAW_TILT;
    vel = -vel * 0.25;
  }
  return { ride: { tilt, vel, target, friendAt }, friendBump };
}

/* ---------- 실로폰 따라 치기 ---------- */

export type Song = { id: string; emoji: string; name: string; notes: number[] };
/** 건반: 0 도 · 1 레 · 2 미 · 3 파 · 4 솔 · 5 라 · 6 시 · 7 높은 도. 오래된 동요(저작권 없음)와 계단만 */
export const SONGS: Song[] = [
  { id: "star", emoji: "⭐", name: "반짝반짝 작은 별", notes: [0, 0, 4, 4, 5, 5, 4, 3, 3, 2, 2, 1, 1, 0] },
  { id: "stairs", emoji: "🌈", name: "무지개 계단", notes: [0, 1, 2, 3, 4, 5, 6, 7, 7, 6, 5, 4, 3, 2, 1, 0] },
];

export type SongPlay = { song: Song; at: number };
/** 건반을 쳤을 때: 맞으면 다음으로, 틀리면 그대로(그 소리만 난다) */
export function songPress(p: SongPlay, key: number): { next: SongPlay; right: boolean; done: boolean } {
  const want = p.song.notes[p.at];
  if (key !== want) return { next: p, right: false, done: false };
  const at = p.at + 1;
  return { next: { ...p, at }, right: true, done: at >= p.song.notes.length };
}

/* ---------- 꽃섬: 꽃에 물 주기 ---------- */

export const FLOWER_N = 5;
/** 꽃 하나가 활짝 피려면 물 두 번 */
export const FLOWER_FULL = 2;
export const FLOWER_COLORS = ["#FF8FB1", "#FFD43B", "#B197FC", "#FF8787", "#74C0FC"];

export function flowerSpots(): Vec2[] {
  return Array.from({ length: FLOWER_N }, (_, i) => {
    const a = (i / FLOWER_N) * Math.PI * 2 - Math.PI / 2;
    return [PLAY.flowers[0] + Math.cos(a) * 0.75, PLAY.flowers[1] + Math.sin(a) * 0.75] as Vec2;
  });
}
export function waterFlower(stages: number[], i: number): { stages: number[]; bloomed: boolean; allDone: boolean } {
  const before = stages[i] ?? 0;
  const next = stages.map((s, j) => (j === i ? Math.min(FLOWER_FULL, s + 1) : s));
  return { stages: next, bloomed: before < FLOWER_FULL && next[i] === FLOWER_FULL, allDone: before < FLOWER_FULL && next.every((s) => s >= FLOWER_FULL) };
}

/* ---------- 비눗방울 ---------- */

export const BUBBLE_N = 9;
/** 비눗방울 i가 불고 나서 t초 뒤 자리(받침대 기준): 둥실둥실 위로, 옆으로 살랑 */
export function bubbleOffset(i: number, t: number): [number, number, number] {
  const a = i * 2.39996;
  const spread = 0.6 + (i % 3) * 0.35;
  const k = Math.min(t, 9);
  return [Math.cos(a) * spread * Math.min(1, k) + Math.sin(k * 1.3 + i) * 0.35, 1.3 + k * (0.32 + (i % 4) * 0.05), Math.sin(a) * spread * Math.min(1, k) + Math.cos(k * 1.1 + i) * 0.3];
}
/** 불고 나서 이만큼 지나면 저절로 퐁 */
export const BUBBLE_LIFE = 9;

/* ---------- 연 날리기 ---------- */

export const KITE_MS = 9000;
/** 연 높이·자리(t: 0~1): 올라가서 빙글 한 바퀴, 살랑살랑 내려온다 */
export function kiteOffset(t: number): [number, number, number] {
  const k = Math.max(0, Math.min(1, t));
  const up = k < 0.25 ? k / 0.25 : k > 0.85 ? (1 - k) / 0.15 : 1;
  const ease = up * up * (3 - 2 * up);
  const loop = k > 0.4 && k < 0.6 ? (k - 0.4) / 0.2 : 0;
  return [Math.sin(k * Math.PI * 3) * 1.2 + Math.sin(loop * Math.PI * 2) * 1.2, 0.6 + ease * 4.6 + (1 - Math.cos(loop * Math.PI * 2)) * 0.7, -ease * 2.2];
}

/* ---------- 빠른 이동·막힘 지킴이 ---------- */

/** 길이 → 걷는 빠르기: 먼 길일수록 빨리(오래 걸어도 2.5초 남짓), 버튼으로 가는 길은 더 빨리 */
export function travelSpeed(len: number, walk: number, quick: boolean): number {
  const most = quick ? 2.2 : 3.2;
  return Math.min(quick ? 34 : 24, Math.max(quick ? walk * 1.5 : walk, len / most));
}

/** 길 전체 길이 */
export function pathLength(from: Vec2, path: Vec2[]): number {
  let len = 0;
  let cur = from;
  for (const p of path) {
    len += Math.hypot(p[0] - cur[0], p[1] - cur[1]);
    cur = p;
  }
  return len;
}

/**
 * 제자리 걸음 지킴이: 길이 남았는데 이만큼(초) 동안 거의 못 갔으면
 * 1번째는 길을 다시 찾고(repath), 2번째는 목적지로 바로(warp). 둘을 합쳐 3초를 넘지 않는다.
 */
export const STUCK_SEC = 1.1;
export type StuckWatch = { pos: Vec2; since: number; tries: number };
export function watchStuck(w: StuckWatch, pos: Vec2, now: number): { watch: StuckWatch; act: "ok" | "repath" | "warp" } {
  if (Math.hypot(pos[0] - w.pos[0], pos[1] - w.pos[1]) > 0.35) return { watch: { pos, since: now, tries: w.tries }, act: "ok" };
  if (now - w.since < STUCK_SEC) return { watch: w, act: "ok" };
  const tries = w.tries + 1;
  return { watch: { pos, since: now, tries }, act: tries >= 2 ? "warp" : "repath" };
}
