import type { Sfx } from "./sfx";

/** 자유놀이 교실 사물: 누르면 소리·흔들림·짧은 대사. 정답·보상 없음 */
export type ClassObject = {
  id: string;
  emoji: string;
  label: string;
  sfx: Sfx;
  /** 누를 때마다 번갈아 나오는 펫 대사 */
  lines: [string, string];
  /** 교실 그림 안 위치(%) */
  x: number;
  y: number;
};

export const CLASS_OBJECTS: ClassObject[] = [
  { id: "board", emoji: "🖍️", label: "칠판", sfx: "tick", x: 50, y: 14, lines: ["칠판에 오늘 날짜가 적혀 있어.", "선생님이 칠판에 그림을 그려 주실지도 몰라."] },
  { id: "clock", emoji: "🕘", label: "시계", sfx: "tick", x: 86, y: 12, lines: ["째깍째깍! 긴바늘이 12에 오면 '정각'이야.", "쉬는 시간은 시계를 보면 알 수 있어."] },
  { id: "books", emoji: "📚", label: "책꽂이", sfx: "pop", x: 12, y: 38, lines: ["읽고 싶은 책을 골라 볼까? 다 읽으면 제자리에!", "학급 문고에는 재밌는 책이 많아."] },
  { id: "plant", emoji: "🪴", label: "화분", sfx: "splash", x: 88, y: 40, lines: ["물을 주면 쑥쑥 자랄 거야. 나처럼!", "우리 반 식물 이름을 지어 줄까?"] },
  { id: "fish", emoji: "🐠", label: "어항", sfx: "splash", x: 14, y: 64, lines: ["뻐끔뻐끔! 물고기가 인사해.", "어항은 톡톡 두드리지 않고 눈으로만 봐."] },
  { id: "piano", emoji: "🎹", label: "피아노", sfx: "piano", x: 50, y: 54, lines: ["도레미파솔! 음악 시간에 노래할 거야.", "한 번 더 누르면 다른 소리가 나!"] },
  { id: "globe", emoji: "🌏", label: "지구본", sfx: "boing", x: 86, y: 66, lines: ["빙글빙글! 우리가 사는 지구야.", "바다가 정말 넓지?"] },
  { id: "locker", emoji: "🗄️", label: "사물함", sfx: "pop", x: 18, y: 88, lines: ["사물함에는 크레파스랑 색종이를 넣어 둬.", "내 사물함엔 이름표가 붙어 있어."] },
  { id: "drum", emoji: "🥁", label: "작은북", sfx: "drum", x: 82, y: 88, lines: ["둥둥! 박자에 맞춰 쳐 볼까?", "작은북은 살살 쳐도 소리가 커."] },
];
