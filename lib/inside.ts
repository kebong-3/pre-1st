/**
 * 건물 안(실내 장면): 마을의 건물 7채마다 테마에 맞는 방과 "누를 수 있는 물건".
 * - go: 기존 활동으로 가는 큰 물건(반짝임). 건물마다 1~2개(마을로 나가기까지 큰 선택 3개 이하)
 * - fun: 작은 재미(소리·흔들림·한 줄 말풍선 + 읽어 주기)
 * 그림은 components/inside, 여기는 데이터와 계산만(테스트 가능).
 */
import type { CastId } from "./cast";
import type { Sfx } from "./sfx";

export type InsideId = "school" | "library" | "radio" | "quest" | "bus" | "heart" | "home";
export const INSIDE_IDS: InsideId[] = ["school", "library", "radio", "quest", "bus", "heart", "home"];
export const isInsideId = (id: string): id is InsideId => (INSIDE_IDS as string[]).includes(id);

/** 장면 좌표(가로 400 × 세로 520). 누르는 곳도 이 좌표로 적는다 */
export const SCENE_W = 400;
export const SCENE_H = 520;
/** 가장 좁은 화면(320px)에서도 56px 이상이 되는 장면 단위 */
export const MIN_SPOT = Math.ceil((56 * SCENE_W) / 320);

export type SpotKind = "go" | "fun";
export type InsideSpot = {
  id: string;
  /** 짧은 이름(버튼 이름·큰 물건 꼬리표) */
  label: string;
  emoji: string;
  kind: SpotKind;
  /** go: 가는 활동(마을 건물의 actions href 중 하나) */
  href?: string;
  /** 눌렀을 때 말풍선(읽어 줌) */
  line: string;
  sfx: Sfx;
  /** 누르는 곳 [x, y, 너비, 높이] (장면 좌표) */
  box: [number, number, number, number];
};

export type InsideRoom = {
  id: InsideId;
  /** 방 이름(건물 이름과 함께 위에 보임) */
  place: string;
  /** 인사하는 사람: 등장인물 또는 내 펫 */
  host: CastId | "pet";
  hello: string;
  spots: InsideSpot[];
};

export const INSIDES: Record<InsideId, InsideRoom> = {
  school: {
    id: "school",
    place: "1학년 교실",
    host: "bori",
    hello: "어서 와요! 여기는 1학년 교실이에요. 칠판이나 책상을 눌러 볼래요?",
    spots: [
      { id: "board", label: "학교 탐험", emoji: "🏫", kind: "go", href: "/play", line: "칠판에 오늘 할 일이 있어요. 학교를 탐험해 볼까요?", sfx: "chalk", box: [126, 58, 180, 116] },
      { id: "desk", label: "자유 교실", emoji: "🪑", kind: "go", href: "/classroom", line: "내 책상이에요. 자유 교실에서 마음껏 놀아요.", sfx: "click", box: [132, 322, 150, 102] },
      { id: "timetable", label: "시간표", emoji: "🗓️", kind: "fun", line: "오늘은 국어, 수학, 그리고 즐거운 생활!", sfx: "page", box: [306, 56, 76, 108] },
      { id: "locker", label: "사물함", emoji: "🗄️", kind: "fun", line: "내 사물함이야. 책이랑 크레파스를 넣어 둬요.", sfx: "shelf", box: [252, 190, 108, 96] },
      { id: "shoes", label: "신발장", emoji: "👟", kind: "fun", line: "교실에서는 실내화로 갈아 신어요.", sfx: "click", box: [0, 292, 84, 96] },
      { id: "plant", label: "교실 화분", emoji: "🪴", kind: "fun", line: "화분에 물을 주면 쑥쑥 자라요.", sfx: "rustle", box: [40, 196, 80, 92] },
    ],
  },
  library: {
    id: "library",
    place: "그림책 방",
    host: "bangah",
    hello: "어서 오렴. 오늘은 할머니가 그림책을 읽어 주는 날이란다.",
    spots: [
      { id: "book", label: "그림책 읽기", emoji: "📖", kind: "go", href: "/book", line: "그림책을 펼쳐 볼까? 같이 읽자꾸나.", sfx: "page", box: [138, 318, 132, 108] },
      { id: "shelf", label: "높은 책장", emoji: "📚", kind: "fun", line: "책이 정말 많지? 읽은 책은 제자리에 꽂아요.", sfx: "shelf", box: [40, 56, 112, 172] },
      { id: "ladder", label: "사다리", emoji: "🪜", kind: "fun", line: "높은 책은 어른이랑 같이 꺼내요.", sfx: "squeak", box: [284, 118, 78, 164] },
      { id: "quiet", label: "조용 표지판", emoji: "🤫", kind: "fun", line: "쉿! 도서관에서는 작은 목소리로 말해요.", sfx: "tick", box: [160, 194, 80, 74] },
      { id: "cushion", label: "방석", emoji: "🟣", kind: "fun", line: "푹신푹신 방석! 앉아서 책을 봐요.", sfx: "pop", box: [14, 326, 104, 78] },
    ],
  },
  radio: {
    id: "radio",
    place: "방송 스튜디오",
    host: "kkokkal",
    hello: "포항항! 방송국에 온 걸 환영해. 마이크를 누르면 펫 라디오가 시작돼!",
    spots: [
      { id: "mic", label: "펫 라디오", emoji: "🎙️", kind: "go", href: "/radio", line: "마이크 앞에 앉아 볼까? 펫 라디오 시작!", sfx: "bell", box: [214, 212, 102, 132] },
      { id: "onair", label: "온에어 불", emoji: "🔴", kind: "fun", line: "불이 켜지면 방송 중이야. 쉿!", sfx: "bell", box: [144, 30, 112, 74] },
      { id: "booth", label: "목소리 놀이", emoji: "🎭", kind: "go", href: "/voice", line: "커튼 뒤에서 누가 부르는데? 목소리 놀이 하러 가자!", sfx: "knock", box: [118, 110, 164, 98] },
      { id: "speaker", label: "스피커", emoji: "🔊", kind: "fun", line: "둥둥! 스피커에서 노래가 나와.", sfx: "drum", box: [36, 104, 82, 132] },
      { id: "mixer", label: "소리 버튼", emoji: "🎚️", kind: "fun", line: "버튼을 올리면 소리가 커져.", sfx: "click", box: [84, 300, 126, 80] },
    ],
  },
  quest: {
    id: "quest",
    place: "공부 놀이방",
    host: "tori",
    hello: "깡총! 여기는 공부 놀이방이야. 한글, 수, 영어 소리로 놀 수 있어.",
    spots: [
      { id: "table", label: "공부 놀이", emoji: "✏️", kind: "go", href: "/quest", line: "놀이 책을 펼쳐 볼까? 어떤 놀이든 골라도 돼.", sfx: "page", box: [134, 312, 140, 108] },
      { id: "abc", label: "알파벳 칠판", emoji: "🔤", kind: "fun", line: "에이, 비, 씨! 영어 소리 놀이도 있어.", sfx: "chalk", box: [44, 58, 130, 108] },
      { id: "blocks", label: "한글 블록", emoji: "🧱", kind: "fun", line: "가, 나, 다! 블록을 쌓으면 글자가 돼.", sfx: "xylo", box: [24, 250, 108, 92] },
      { id: "abacus", label: "숫자 주판", emoji: "🧮", kind: "fun", line: "주판 알을 하나, 둘, 셋 세어 봐.", sfx: "click", box: [268, 176, 104, 116] },
      { id: "basket", label: "생활 바구니", emoji: "🧺", kind: "fun", line: "칫솔이랑 손수건! 생활 놀이도 있어.", sfx: "rustle", box: [176, 186, 82, 84] },
    ],
  },
  bus: {
    id: "bus",
    place: "학교 가는 버스",
    host: "nuri",
    hello: "어서 타렴. 자리에 앉아서 1학년의 하루를 떠나 보자꾸나.",
    spots: [
      { id: "bag", label: "1학년의 하루", emoji: "🎒", kind: "go", href: "/day", line: "책가방을 메고 출발! 1학년의 하루를 시작해요.", sfx: "zip", box: [150, 316, 112, 110] },
      { id: "bell", label: "내리는 벨", emoji: "🔔", kind: "fun", line: "띵동! 내릴 때는 벨을 눌러요.", sfx: "bell", box: [304, 166, 78, 94] },
      { id: "straps", label: "손잡이", emoji: "🤚", kind: "fun", line: "흔들흔들 손잡이. 서 있을 땐 꼭 잡아요.", sfx: "swing", box: [104, 6, 196, 86] },
      { id: "window", label: "창밖 풍경", emoji: "🌳", kind: "fun", line: "창밖으로 나무가 휙휙 지나가요.", sfx: "whoosh", box: [4, 34, 94, 130] },
      { id: "seat", label: "버스 의자", emoji: "💺", kind: "fun", line: "버스가 움직일 때는 앉아서 가요.", sfx: "bounce", box: [8, 262, 108, 104] },
    ],
  },
  heart: {
    id: "heart",
    place: "마음 온실",
    host: "ttaeng",
    hello: "땡! 마음 온실에 온 걸 환영해. 감정 카드 나무에 마음 카드가 열렸어.",
    spots: [
      { id: "tree", label: "마음 놀이터", emoji: "🌈", kind: "go", href: "/heart", line: "카드마다 마음이 하나씩 있어. 같이 볼까?", sfx: "sparkle", box: [132, 68, 136, 196] },
      { id: "can", label: "물뿌리개", emoji: "🚿", kind: "fun", line: "물을 주면 꽃이 방긋 웃어.", sfx: "pour", box: [290, 300, 88, 80] },
      { id: "butterfly", label: "나비", emoji: "🦋", kind: "fun", line: "나비가 팔랑팔랑! 기분이 좋아 보여.", sfx: "chime", box: [290, 80, 84, 84] },
      { id: "flowers", label: "꽃밭", emoji: "🌷", kind: "fun", line: "꽃마다 색이 달라. 마음도 여러 색이야.", sfx: "rustle", box: [18, 246, 108, 90] },
      { id: "bench", label: "쉼 벤치", emoji: "🪑", kind: "fun", line: "속상할 땐 여기 앉아서 숨을 후 쉬어요.", sfx: "pop", box: [148, 300, 112, 74] },
    ],
  },
  home: {
    id: "home",
    place: "내 방",
    host: "pet",
    hello: "어서 와! 여기가 우리 방이야. 침대에서 같이 놀까, 옷장에서 꾸밀까?",
    spots: [
      { id: "bed", label: "펫 방", emoji: "🛏️", kind: "go", href: "/room", line: "폭신한 침대! 같이 놀자.", sfx: "bounce", box: [20, 232, 140, 116] },
      { id: "closet", label: "꾸미기", emoji: "🎨", kind: "go", href: "/closet", line: "옷장을 열어 볼까? 모자랑 안경이 있어.", sfx: "open", box: [276, 96, 104, 190] },
      { id: "toys", label: "장난감 상자", emoji: "🧸", kind: "fun", line: "장난감 상자! 다 놀면 정리해요.", sfx: "bounce", box: [170, 352, 96, 76] },
      { id: "clock", label: "시계", emoji: "⏰", kind: "fun", line: "똑딱똑딱. 일찍 자면 키가 쑥!", sfx: "tick", box: [184, 36, 72, 72] },
      { id: "curtain", label: "창문 커튼", emoji: "🪟", kind: "fun", line: "커튼이 살랑살랑. 바람이 시원해.", sfx: "rustle", box: [84, 96, 98, 108] },
    ],
  },
};

/* ---------- 활동에서 다시 건물로 ---------- */

/** 활동 주소에 "어느 건물에서 왔는지"를 붙인다(#은 뒤에 그대로) */
export function insideHref(href: string, id: InsideId): string {
  const [path, hash] = href.split("#");
  const sep = path.includes("?") ? "&" : "?";
  return `${path}${sep}from=inside-${id}${hash !== undefined ? `#${hash}` : ""}`;
}

/** ?from=inside-library 같은 주소에서 건물 찾기 */
export function fromParam(search: string): InsideId | null {
  const m = /[?&]from=inside-([a-z]+)/.exec(search);
  return m && isInsideId(m[1]) ? m[1] : null;
}

export type InsideReturn = { id: InsideId; at: number };
/** 이만큼 지나면 건물로 돌아가기를 잊는다 */
export const RETURN_TTL = 60 * 60 * 1000;

/** 건물 안에서 고른 활동이면 그 건물로 돌아갈 주소, 아니면 null */
export function returnPath(ctx: InsideReturn | null, pathname: string, now: number): string | null {
  if (!ctx || !isInsideId(ctx.id) || now - ctx.at > RETURN_TTL || now < ctx.at - 60_000) return null;
  const room = INSIDES[ctx.id];
  const hit = room.spots.some((s) => {
    if (!s.href) return false;
    const p = s.href.split(/[?#]/)[0];
    return pathname === p || pathname.startsWith(`${p}/`);
  });
  return hit ? `/inside/${ctx.id}` : null;
}

/** sessionStorage에 적힌 문자열 → 돌아가기 정보(깨졌으면 null) */
export function parseReturn(raw: string | null): InsideReturn | null {
  if (!raw) return null;
  try {
    const v = JSON.parse(raw) as Partial<InsideReturn>;
    return typeof v?.id === "string" && isInsideId(v.id) && typeof v.at === "number" ? { id: v.id, at: v.at } : null;
  } catch {
    return null;
  }
}
