import { describe, expect, it } from "vitest";
import { ACTORS, beatsOf, fill, nextIn, PUPPET_VOICES, shuffleCast, STORIES, thingAt, THINGS, WAKE_AT, TAP_SHAKE, type Cast } from "@/lib/puppet";
import { pulipCanRead } from "@/lib/pulip-voices";
import { blocked, dist, findPath, seeded, SPAWN, THEATER_STAND } from "@/lib/village";

const names = { a: "포포", b: "콩이", t: THINGS[0].name, cry: THINGS[0].cry };

describe("엉터리 인형극", () => {
  it("섞을 때마다 두 배우와 두 목소리가 다르고, 앞 공연과도 다르다", () => {
    const rand = seeded(3);
    let c: Cast | undefined;
    const seen = new Set<string>();
    for (let i = 0; i < 400; i++) {
      const n = shuffleCast(c, rand);
      expect(n.a).not.toBe(n.b);
      expect(n.va).not.toBe(n.vb);
      expect(ACTORS).toContain(n.b);
      expect(PUPPET_VOICES[n.vb]).toBeDefined();
      if (c) expect([n.a === c.a, n.va === c.va, n.t === c.t]).toEqual([false, false, false]);
      seen.add(`${n.a}${n.t}`);
      c = n;
    }
    expect(seen.size).toBeGreaterThan(70);
  });
  it("하나씩 바꿔도 짝과 겹치지 않고 끝까지 한 바퀴 돈다", () => {
    for (const slot of ["a", "b", "va", "vb", "t"] as const) {
      let c: Cast = { a: "pet", b: "bori", va: 0, vb: 1, t: 0 };
      const all = new Set<unknown>();
      for (let i = 0; i < 40; i++) {
        c = nextIn(c, slot);
        expect(c.a).not.toBe(c.b);
        expect(c.va).not.toBe(c.vb);
        all.add(c[slot]);
      }
      expect(all.size).toBe(slot === "t" ? THINGS.length : (slot === "a" || slot === "b" ? ACTORS.length : PUPPET_VOICES.length) - 1);
    }
  });
  it("토씨가 이름의 받침을 따라간다", () => {
    expect(fill("{t|랍}", { ...names, t: "화난 달걀" })).toBe("화난 달걀이랍니다");
    expect(fill("{t|랍}", { ...names, t: "간지럼 문어" })).toBe("간지럼 문어랍니다");
    expect([fill("{a|예}", { ...names, a: "토리 선배" }), fill("{a|예}", { ...names, a: "보리 선생님" })]).toEqual(["토리 선배예요", "보리 선생님이에요"]);
    expect(fill("{a|은} {b|을}", names)).toBe("포포는 콩이를");
  });
  it("모든 대사는 짧고, 빈 괄호가 없고, 목소리로 읽을 수 있다", () => {
    for (const s of STORIES)
      for (const k of [0, 1, 2])
        for (const t of THINGS)
          for (const b of beatsOf(s, k)) {
            const line = fill(b.say, { a: "느티 교장 선생님", b: "방아 할머니", t: t.name, cry: t.cry });
            expect(line, line).not.toMatch(/[{}|]|undefined/);
            expect(line.length, line).toBeLessThanOrEqual(56);
            expect(pulipCanRead(line), line).toBe(true);
          }
  });
  it("물건은 고르기 전에 나타나고, 끝에는 보통 크기로 가운데에 온다", () => {
    for (const s of STORIES) {
      expect(thingAt(s.open, 0).put).toBe("off");
      expect(thingAt(s.open, s.open.length - 1).put).not.toBe("off");
      for (const k of [0, 1, 2]) {
        const all = beatsOf(s, k);
        expect(thingAt(all, all.length - 1)).toEqual({ put: "mid", big: 1 });
      }
      expect(s.open.filter((b) => b.wake)).toHaveLength(1);
      // 물건은 나온 뒤에만 말한다
      s.open.forEach((b, i) => b.who === "t" && expect(thingAt(s.open, i).put).not.toBe("off"));
    }
  });
  it("톡톡 누르기만 해도 다섯 번이면 깨어난다", () => expect(Math.ceil(WAKE_AT / TAP_SHAKE)).toBeLessThanOrEqual(5));
  it("마을 극장 앞까지 걸어갈 수 있다", () => {
    expect(blocked(...THEATER_STAND)).toBe(false);
    expect(dist(findPath(SPAWN, THEATER_STAND).at(-1)!, THEATER_STAND)).toBeLessThan(0.5);
  });
});
