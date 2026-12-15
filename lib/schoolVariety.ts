/**
 * 생활 놀이를 판마다 조금씩 다르게: 실내화 갈아신기(운동화·실내화 주머니 색), 사물함 정리(교과서·공책·필통).
 * 뜻이 있는 색(왼발 하늘색·오른발 분홍, 큰 자리·작은 자리)은 바꾸지 않고, 운동화에는 하늘색·분홍을 쓰지 않는다. 바로 앞 판과는 겹치지 않게.
 */

type Rnd = () => number;

/** pool에서 하나(앞 판 id는 피함) */
function pickOther<T extends { id: string }>(pool: T[], rnd: Rnd, prevId?: string): T {
  const c = pool.filter((x) => x.id !== prevId);
  return c[Math.floor(rnd() * c.length) % c.length];
}

/* ---------- 실내화 갈아신기 ---------- */

export type SneakerLook = { id: string; name: string; fill: string; stroke: string; inner: string };
export const SNEAKERS: SneakerLook[] = [
  { id: "mint", name: "민트색", fill: "#96F2D7", stroke: "#20C997", inner: "#38D9A9" },
  { id: "yellow", name: "노란", fill: "#FFEC99", stroke: "#FAB005", inner: "#FFD43B" },
  { id: "coral", name: "산호색", fill: "#FFC9C9", stroke: "#FA5252", inner: "#FF8787" },
  { id: "violet", name: "보라색", fill: "#D0BFFF", stroke: "#7950F2", inner: "#9775FA" },
  { id: "orange", name: "주황색", fill: "#FFD8A8", stroke: "#FD7E14", inner: "#FFA94D" },
];

export type BagLook = { id: string; fill: string; stroke: string; tie: string };
export const SHOE_BAGS: BagLook[] = [
  { id: "orange", fill: "#FFD8A8", stroke: "#F59F00", tie: "#E8590C" },
  { id: "green", fill: "#C3FAE8", stroke: "#12B886", tie: "#087F5B" },
  { id: "purple", fill: "#E5DBFF", stroke: "#845EF7", tie: "#5F3DC4" },
];

export type ShoesRound = { sneaker: SneakerLook; bag: BagLook };

export function makeShoesRound(rnd: Rnd = Math.random, prev?: ShoesRound | null): ShoesRound {
  return { sneaker: pickOther(SNEAKERS, rnd, prev?.sneaker.id), bag: pickOther(SHOE_BAGS, rnd, prev?.bag.id) };
}

let lastShoes: ShoesRound | null = null;
export function nextShoesRound(rnd: Rnd = Math.random): ShoesRound {
  lastShoes = makeShoesRound(rnd, lastShoes);
  return lastShoes;
}

/* ---------- 사물함 정리 ---------- */

export type LockerBook = { id: string; title: string; big: boolean; color: string; band: string };

/** 1학년 교과서(큰 책) */
export const BIG_BOOKS: LockerBook[] = [
  { id: "korean", title: "국어", big: true, color: "#FFC9C9", band: "#FA5252" },
  { id: "math", title: "수학", big: true, color: "#B2F2BB", band: "#40C057" },
  { id: "school", title: "학교", big: true, color: "#FFE8CC", band: "#FD7E14" },
  { id: "people", title: "사람들", big: true, color: "#D0EBFF", band: "#339AF0" },
  { id: "explore", title: "탐험", big: true, color: "#E5DBFF", band: "#7950F2" },
  { id: "country", title: "우리나라", big: true, color: "#C3FAE8", band: "#12B886" },
];

/** 작은 공책 */
export const SMALL_BOOKS: LockerBook[] = [
  { id: "notice", title: "알림장", big: false, color: "#FFEC99", band: "#FAB005" },
  { id: "diary", title: "일기장", big: false, color: "#FCC2D7", band: "#E64980" },
  { id: "dictation", title: "받아쓰기", big: false, color: "#D3F9D8", band: "#2F9E44" },
  { id: "note", title: "공책", big: false, color: "#E7F5FF", band: "#1C7ED6" },
];

export type PencilLook = { id: string; fill: string; stroke: string; line: string; text: string };
export const PENCIL_CASES: PencilLook[] = [
  { id: "blue", fill: "#A5D8FF", stroke: "#4DABF7", line: "#1C7ED6", text: "#1864AB" },
  { id: "pink", fill: "#FCC2D7", stroke: "#F06595", line: "#D6336C", text: "#A61E4D" },
  { id: "yellow", fill: "#FFEC99", stroke: "#FAB005", line: "#F08C00", text: "#A85F00" },
  { id: "green", fill: "#B2F2BB", stroke: "#40C057", line: "#2F9E44", text: "#2B8A3E" },
];

/** books: [큰 책, 큰 책, 작은 책] 순서 */
export type LockerRound = { books: [LockerBook, LockerBook, LockerBook]; pencil: PencilLook };

const setKey = (r: LockerRound) =>
  r.books
    .map((b) => b.id)
    .sort()
    .join(",");

export function makeLockerRound(rnd: Rnd = Math.random, prev?: LockerRound | null): LockerRound {
  for (let tries = 0; ; tries++) {
    const a = BIG_BOOKS[Math.floor(rnd() * BIG_BOOKS.length) % BIG_BOOKS.length];
    const b = pickOther(BIG_BOOKS, rnd, a.id);
    const s = pickOther(SMALL_BOOKS, rnd, prev?.books[2].id);
    const r: LockerRound = { books: [a, b, s], pencil: pickOther(PENCIL_CASES, rnd, prev?.pencil.id) };
    if (!prev || setKey(r) !== setKey(prev) || tries > 20) return r;
  }
}

let lastLocker: LockerRound | null = null;
export function nextLockerRound(rnd: Rnd = Math.random): LockerRound {
  lastLocker = makeLockerRound(rnd, lastLocker);
  return lastLocker;
}

/** 책 제목 글자 크기: 긴 제목은 작게(책 너비 안에) */
export function titleSize(b: Pick<LockerBook, "title" | "big">): number {
  const n = b.title.length;
  if (b.big) return n <= 2 ? 17 : n === 3 ? 14 : 11;
  return n <= 3 ? 12 : 10;
}
