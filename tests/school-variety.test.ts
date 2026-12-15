import { describe, expect, it } from "vitest";
import { seeded } from "@/lib/village";
import {
  BIG_BOOKS,
  makeLockerRound,
  makeShoesRound,
  nextLockerRound,
  nextShoesRound,
  PENCIL_CASES,
  SHOE_BAGS,
  SMALL_BOOKS,
  SNEAKERS,
  titleSize,
  type LockerRound,
  type ShoesRound,
} from "@/lib/schoolVariety";

const uniq = (xs: { id: string }[]) => new Set(xs.map((x) => x.id)).size === xs.length;

describe("실내화 갈아신기: 판마다 운동화·주머니 색", () => {
  it("목록 id가 겹치지 않고, 여러 판 하면 여러 색이 나온다", () => {
    expect(uniq(SNEAKERS) && uniq(SHOE_BAGS)).toBe(true);
    const rnd = seeded(5);
    const seen = new Set<string>();
    let prev: ShoesRound | null = null;
    for (let i = 0; i < 40; i++) {
      const r: ShoesRound = makeShoesRound(rnd, prev);
      if (prev) {
        expect(r.sneaker.id).not.toBe(prev.sneaker.id);
        expect(r.bag.id).not.toBe(prev.bag.id);
      }
      seen.add(r.sneaker.id);
      prev = r;
    }
    expect(seen.size).toBe(SNEAKERS.length);
  });

  it("다시 하기를 누르면 바로 앞 판과 다른 운동화", () => {
    const a = nextShoesRound();
    const b = nextShoesRound();
    expect(b.sneaker.id).not.toBe(a.sneaker.id);
  });
});

describe("사물함 정리: 판마다 교과서·공책·필통", () => {
  it("큰 책 둘(서로 다름) + 작은 공책 하나, 앞 판과 같은 묶음은 안 나온다", () => {
    expect(uniq([...BIG_BOOKS, ...SMALL_BOOKS]) && uniq(PENCIL_CASES)).toBe(true);
    const rnd = seeded(11);
    let prev: LockerRound | null = null;
    const titles = new Set<string>();
    for (let i = 0; i < 60; i++) {
      const r: LockerRound = makeLockerRound(rnd, prev);
      const [a, b, s] = r.books;
      expect(a.big && b.big && !s.big).toBe(true);
      expect(a.id).not.toBe(b.id);
      if (prev) {
        expect(r.books.map((x) => x.id).sort()).not.toEqual(prev.books.map((x) => x.id).sort());
        expect(r.pencil.id).not.toBe(prev.pencil.id);
        expect(s.id).not.toBe(prev.books[2].id);
      }
      r.books.forEach((x) => titles.add(x.title));
      prev = r;
    }
    expect(titles.size).toBe(BIG_BOOKS.length + SMALL_BOOKS.length);
  });

  it("긴 제목도 책 너비 안에 들어간다", () => {
    // 한글 한 글자 ≈ 글자 크기만큼 넓다. 큰 책 54, 작은 책 48(테두리 빼고)
    for (const b of [...BIG_BOOKS, ...SMALL_BOOKS]) {
      expect(b.title.length * titleSize(b)).toBeLessThanOrEqual((b.big ? 54 : 48) - 6);
    }
  });

  it("다시 하기를 누르면 바로 앞 판과 다른 묶음", () => {
    const a = nextLockerRound();
    const b = nextLockerRound();
    expect(b.books.map((x) => x.id).sort()).not.toEqual(a.books.map((x) => x.id).sort());
  });
});
