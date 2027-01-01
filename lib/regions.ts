/**
 * 마을의 지역들: 넓어진 섬을 여러 동네로 나눠서, 걸어 들어가면 "📍 학교 언덕"처럼 이름이 뜬다.
 * 처음 가 본 지역은 "새로운 곳 발견!"으로 모은다(탐험하는 재미).
 */
import { blocked, BUILDING_BY_ID, COTTAGE, DREAM, dist, FIELD, FOUNTAIN, GARDEN, inReserved, ISLAND_R, ISLE, MUSIC, nearPath, PLACES, PLAYGROUND, POND, RIVER, type Vec2 } from "./village";

export type Region = {
  id: string;
  emoji: string;
  name: string;
  /** 처음 왔을 때 들려주는 한 줄 */
  line: string;
  center: Vec2;
  r: number;
  /** 입구 팻말을 세울지(이미 팻말이 있는 곳은 false) */
  sign: boolean;
};

const bpos = (id: string) => BUILDING_BY_ID.get(id)!.pos;
const placeStand = (id: string) => PLACES.find((p) => p.id === id)!.stand;

export const REGIONS: Region[] = [
  { id: "plaza", emoji: "⛲", name: "새싹 광장", line: "마을 한가운데야. 분수가 퐁퐁!", center: FOUNTAIN.pos, r: 9, sign: false },
  { id: "home", emoji: "🏠", name: "우리 집 마당", line: "우리 집이야. 언제든 쉬러 와!", center: bpos("home"), r: 7.5, sign: false },
  { id: "school", emoji: "🏫", name: "학교 언덕", line: "새싹 초등학교가 있는 언덕이야. 두근두근!", center: bpos("school"), r: 11, sign: false },
  { id: "playground", emoji: "🛝", name: "신나는 놀이터", line: "용 미끄럼틀도 있고, 구름도 탈 수 있어!", center: PLAYGROUND, r: 10, sign: false },
  { id: "garden", emoji: "🌻", name: "학교 텃밭", line: "씨앗을 심고 물을 주는 곳이야.", center: GARDEN.pos, r: 6, sign: true },
  { id: "library", emoji: "📚", name: "책 읽는 숲길", line: "조용한 숲속 도서관이야. 쉿!", center: bpos("library"), r: 8.5, sign: true },
  { id: "radio", emoji: "📻", name: "방송국 언덕", line: "펫 라디오가 나오는 곳이야.", center: bpos("radio"), r: 8.5, sign: true },
  { id: "quest", emoji: "✏️", name: "공부 놀이 마을", line: "글자랑 숫자랑 놀 수 있어!", center: bpos("quest"), r: 8, sign: true },
  { id: "bus", emoji: "🚌", name: "정류장 거리", line: "버스를 타고 학교 가는 연습을 해!", center: bpos("bus"), r: 7.5, sign: true },
  { id: "cottage", emoji: "❄️", name: "눈꽃 언덕", line: "호떡이와 방아 할머니가 사는 곳이야.", center: COTTAGE, r: 7, sign: false },
  { id: "pond", emoji: "🐟", name: "연못가", line: "물고기가 사는 작은 연못이야.", center: POND.pos, r: 6, sign: true },
  { id: "heart", emoji: "🌈", name: "마음 정원", line: "마음이 쉬어 가는 정원이야.", center: bpos("heart"), r: 8, sign: true },
  { id: "orchard", emoji: "🍎", name: "과수원 들판", line: "사과랑 복숭아가 열리는 들판이야!", center: placeStand("orchard"), r: 9, sign: true },
  { id: "field", emoji: "⚽", name: "마을 운동장", line: "공을 뻥 차서 골대에 넣어 봐!", center: FIELD.pos, r: 8.5, sign: true },
  { id: "music", emoji: "🎵", name: "음악 언덕", line: "커다란 실로폰을 밟으면 노래가 나와!", center: MUSIC.pos, r: MUSIC.r + 0.5, sign: true },
];

/** 시냇물 건너 남쪽 바닷가(부두 포함) */
export const BEACH_REGION: Region = {
  id: "beach",
  emoji: "🏖️",
  name: "반짝 바닷가",
  line: "시냇물 다리를 건너면 바다야! 조개를 찾아봐.",
  center: [0, (RIVER.z1 + ISLAND_R) / 2],
  r: ISLAND_R,
  sign: false,
};

export const DREAM_REGION: Region = { id: "dream", emoji: "🌳", name: "꿈 숲 섬", line: "무지개 다리 건너 꿈 숲이야!", center: DREAM.pos, r: DREAM.r + 2, sign: false };

/** 서쪽 바다 위 바람 꽃섬(징검다리 포함) */
export const ISLE_REGION: Region = { id: "isle", emoji: "🌸", name: "바람 꽃섬", line: "징검다리 건너 꽃섬이야! 꽃에 물을 주고 연도 날려 봐.", center: ISLE.pos, r: ISLE.r + 4.5, sign: false };

export const ALL_REGIONS: Region[] = [...REGIONS, BEACH_REGION, DREAM_REGION, ISLE_REGION];
export const REGION_BY_ID = new Map(ALL_REGIONS.map((r) => [r.id, r]));

/** 이 자리가 속한 지역(어느 지역도 아니면 null: 지역 사이 길) */
export function regionAt(p: Vec2): Region | null {
  if (dist(p, DREAM.pos) < DREAM_REGION.r) return DREAM_REGION;
  if (dist(p, ISLE.pos) < ISLE_REGION.r) return ISLE_REGION;
  if (p[1] > RIVER.z1 + 0.5 && Math.hypot(p[0], p[1]) < ISLAND_R + 6) return BEACH_REGION;
  let best: Region | null = null;
  let bestD = Infinity;
  for (const r of REGIONS) {
    const d = dist(p, r.center) / r.r;
    if (d < 1 && d < bestD) {
      best = r;
      bestD = d;
    }
  }
  return best;
}

/**
 * 지역이 바뀌었는지(경계에서 깜빡이지 않게): 지금 지역 안이면 r의 1.25배까지는 그대로.
 * 길로 나와도 마지막 지역을 기억한다(null로 바꾸지 않음) → 다른 지역에 들어갈 때만 바뀐다.
 */
export function nextRegion(cur: string | null, p: Vec2): string | null {
  if (cur) {
    const r = REGION_BY_ID.get(cur);
    if (r && r.id !== "beach" && r.id !== "dream" && r.id !== "isle" && dist(p, r.center) < r.r * 1.25) return cur;
    if (r && r === regionAt(p)) return cur;
  }
  const r = regionAt(p);
  return r ? r.id : cur;
}

/** 팻말 자리: 지역 가장자리에서 광장 쪽, 길은 막지 않고 길 옆에(나무·건물과 겹치지 않게) */
export function signSpot(r: Region): Vec2 {
  const dx = FOUNTAIN.pos[0] - r.center[0];
  const dz = FOUNTAIN.pos[1] - r.center[1];
  const len = Math.hypot(dx, dz) || 1;
  const ux = dx / len;
  const uz = dz / len;
  for (const k of [0.72, 0.6, 0.85, 0.5, 1])
    for (const side of [1.9, -1.9, 2.8, -2.8, 3.8, -3.8]) {
      const p: Vec2 = [r.center[0] + ux * r.r * k - uz * side, r.center[1] + uz * r.r * k + ux * side];
      if (!blocked(p[0], p[1]) && !nearPath(p[0], p[1], 0.9) && !inReserved(p[0], p[1], 0.3)) return p;
    }
  return [r.center[0] + ux * r.r * 0.72, r.center[1] + uz * r.r * 0.72];
}

export const REGION_SIGNS: { id: string; label: string; pos: Vec2; face: number }[] = REGIONS.filter((r) => r.sign).map((r) => {
  const pos = signSpot(r);
  // 카메라는 늘 남쪽에서 보므로 팻말은 남쪽을 보되, 광장 쪽으로 살짝 고개를 돌린다
  const yaw = Math.atan2(FOUNTAIN.pos[0] - pos[0], FOUNTAIN.pos[1] - pos[1]);
  return { id: r.id, label: `${r.emoji} ${r.name}`, pos, face: Math.max(-0.5, Math.min(0.5, yaw)) };
});

export const REGION_TOTAL = ALL_REGIONS.length;
