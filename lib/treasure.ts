/**
 * 지역마다 숨은 보물 상자(입학 준비물): 넓은 마을을 돌아다니며 찾는다. 하나씩 찾으면 끝(다시 생기지 않음).
 * 가까이 가야 반짝임이 보인다 → 길에서 조금 벗어난 구석에 숨어 있다.
 */
import { ALL_REGIONS, type Region } from "./regions";
import { blocked, dist, DREAM, FIELD, inReserved, ISLE, MUSIC, nearPath, type Vec2 } from "./village";

export type Treasure = { id: string; region: string; emoji: string; name: string; line: string; pos: Vec2 };

/** 지역 id → 준비물(1학년 생활과 이어지는 물건) */
const ITEMS: Record<string, { emoji: string; name: string; line: string }> = {
  plaza: { emoji: "⏰", name: "반짝 시계", line: "학교는 아침 9시까지! 시계를 보면 늦지 않아." },
  home: { emoji: "🪥", name: "별빛 칫솔", line: "점심 먹고 나서도 칫솔질 쓱쓱!" },
  school: { emoji: "🏷️", name: "1학년 이름표", line: "이름표를 달면 선생님이 금방 이름을 알아." },
  playground: { emoji: "🏅", name: "용기 메달", line: "처음이라 떨려도 괜찮아. 한 번 해 보면 용기가 쑥!" },
  garden: { emoji: "🪴", name: "새싹 화분", line: "교실에서 화분에 물 주는 당번도 있어." },
  library: { emoji: "🔖", name: "깃털 책갈피", line: "읽던 곳에 쏙 꽂아 두면 다음에 이어 읽을 수 있어." },
  radio: { emoji: "🎤", name: "작은 마이크", line: "발표할 땐 또박또박, 친구들 눈을 보며!" },
  quest: { emoji: "✏️", name: "무지개 연필", line: "연필은 이렇게 살짝 잡아. 손에 힘을 빼고!" },
  bus: { emoji: "🚸", name: "노란 안전 깃발", line: "길을 건널 땐 멈추고, 보고, 손 들고 건너." },
  cottage: { emoji: "🧤", name: "포근 털장갑", line: "추운 날 등굣길엔 장갑이랑 목도리!" },
  pond: { emoji: "🧼", name: "보글 비누", line: "밥 먹기 전, 화장실 다녀와서는 손을 깨끗이!" },
  heart: { emoji: "💌", name: "마음 편지", line: "속상한 마음도 말로 하면 선생님이 도와주셔." },
  orchard: { emoji: "🍱", name: "도시락 통", line: "급식은 골고루, 천천히 꼭꼭 씹어 먹자." },
  beach: { emoji: "🐚", name: "바다 소라", line: "귀에 대면 쏴아~ 친구 말도 이렇게 귀 기울여 들어 봐." },
  dream: { emoji: "🎒", name: "꿈 숲 책가방", line: "내일 가져갈 것은 전날 밤에 미리 챙겨 두자!" },
  field: { emoji: "👟", name: "달리기 운동화", line: "체육 시간엔 운동화! 끈은 단단히 묶자." },
  music: { emoji: "🎶", name: "노래 공책", line: "음악 시간엔 다 같이 노래해. 작은 목소리도 괜찮아." },
  isle: { emoji: "🧢", name: "노란 모자", line: "햇볕이 쨍쨍한 날엔 모자를 쓰고 나가자." },
};

/** 숨길 자리: 지역 안, 길에서 조금 떨어진 빈 곳(정해진 순서로 찾아서 늘 같은 자리) */
export function hideSpot(r: Region): Vec2 {
  if (r.id === "dream") return [DREAM.pos[0] - 3.2, DREAM.pos[1] - 2.6];
  if (r.id === "isle") return [ISLE.pos[0] - 1.2, ISLE.pos[1] + 3.6];
  // 놀이 구역(운동장·음악 언덕)은 한가운데가 놀이 자리라 가장자리 구석에
  if (r.id === "field") return [FIELD.pos[0] - 5.6, FIELD.pos[1] - FIELD.half[1] - 1.1];
  if (r.id === "music") return [MUSIC.pos[0] - 3.4, MUSIC.pos[1] + 4.6];
  if (r.id === "playground") return [r.center[0] + 7.8, r.center[1] - 0.8];
  if (r.id === "beach") return beachSpot();
  const k0 = (r.id.charCodeAt(0) * 37 + r.id.length * 11) % 360;
  for (const k of [0.62, 0.5, 0.75, 0.4, 0.85])
    for (let a = 0; a < 360; a += 24) {
      const t = ((a + k0) * Math.PI) / 180;
      const p: Vec2 = [r.center[0] + Math.cos(t) * r.r * k, r.center[1] + Math.sin(t) * r.r * k];
      if (!blocked(p[0], p[1]) && !blocked(p[0], p[1], 0.5) && !nearPath(p[0], p[1], 1.6) && !inReserved(p[0], p[1], 0.6)) return p;
    }
  return r.center;
}

function beachSpot(): Vec2 {
  for (let x = -24; x < 24; x += 1.5) {
    const p: Vec2 = [x, 46];
    if (!blocked(p[0], p[1], 0.5) && !nearPath(p[0], p[1], 1.6) && !inReserved(p[0], p[1], 0.6)) return p;
  }
  return [-10, 44];
}

export const TREASURES: Treasure[] = ALL_REGIONS.map((r) => ({ id: `tr-${r.id}`, region: r.id, ...ITEMS[r.id], pos: hideSpot(r) }));
export const TREASURE_BY_ID = new Map(TREASURES.map((t) => [t.id, t]));
export const TREASURE_TOTAL = TREASURES.length;

/** 반짝임이 보이는 거리(가까이 가야 보인다) */
export const TREASURE_SEE = 13;
/** 열 수 있는 거리 */
export const TREASURE_REACH = 1.6;

export function treasureNear(p: Vec2, found: string[]): Treasure | null {
  let best: Treasure | null = null;
  for (const t of TREASURES) if (!found.includes(t.id) && dist(p, t.pos) < TREASURE_SEE && (!best || dist(p, t.pos) < dist(p, best.pos))) best = t;
  return best;
}
