import { describe, expect, it } from "vitest";
import { CHARACTERS } from "@/lib/cast";
import { BODY_GAMES } from "@/lib/life-body";
import { BODY_IDS, type LifeGame } from "@/lib/life";
import { circlePoints, fitTo, follow, guessShape, hull, inkLength, joinDots, judgeShape, looksLike, samplePath, toPath, type Pt } from "@/lib/shapes";
import { CORNER, SIDE, START, V, bladeY, toScene } from "@/components/life/games/body/cut";
import { DROPS, MILK, SPREAD, allIn, dropAt, gather, sweep } from "@/components/life/games/body/sweep";

const BANNED = ["틀렸", "빨리", "바보", "창피", "나쁜", "벌을", "착한 아이", "1등", "또래", "평균", "보다 낫", "받아쓰기", "늦", "뒤처", "큰일", "반드시", "실패", "점수", "못해", "혼나"];
const textsOf = (g: LifeGame) => [g.title, g.intro, g.calm, g.done, g.sticker.name, g.parentTip, g.vary ?? "", g.oops?.text ?? "", g.after?.text ?? "", ...g.steps.flatMap((s) => [s.say, s.praise])];

describe("몸·손끝 손놀이 내용", () => {
  it("열 가지가 정해진 순서대로 하나씩 있다", () => {
    expect(BODY_GAMES.map((g) => g.id)).toEqual([...BODY_IDS]);
  });

  it.each(BODY_GAMES.map((g) => [g.id, g] as const))("%s: 단계 3~6개, 이끄는 이·소동·한마디가 있다", (_, g) => {
    expect(g.steps.length).toBeGreaterThanOrEqual(3);
    expect(g.steps.length).toBeLessThanOrEqual(6);
    const host = ["wipe", "urinal", "spill", "hurt"].includes(g.id) ? ["somi", "banjjak"] : ["bori", "sagak"];
    expect(host).toContain(g.host);
    expect(g.oops?.emoji).toBeTruthy();
    expect(g.oops?.text).toContain("뚝딱");
    expect(["kongi", "sagak", "maekom", "popo", "hotteok"]).toContain(g.after?.who);
    expect(CHARACTERS[g.after!.who]).toBeDefined();
    expect(g.parentTip.length).toBeGreaterThan(20);
  });

  it("아이 말은 짧고, 쓰지 않는 말이 없다", () => {
    for (const g of BODY_GAMES) {
      for (const s of g.steps) {
        expect(s.say.length, s.say).toBeLessThanOrEqual(48);
        expect(s.praise.length, s.praise).toBeLessThanOrEqual(24);
      }
      expect(g.oops!.text.length, g.id).toBeLessThanOrEqual(80);
      expect(g.after!.text.length, g.id).toBeLessThanOrEqual(60);
      for (const t of textsOf(g)) for (const w of BANNED) expect(t, t).not.toContain(w);
    }
  });

  it("소동과 스티커는 놀이마다 다르다", () => {
    expect(new Set(BODY_GAMES.map((g) => g.oops!.text)).size).toBe(BODY_GAMES.length);
    expect(new Set(BODY_GAMES.map((g) => g.sticker.name)).size).toBe(BODY_GAMES.length);
  });

  it("필통 놀이는 담임 선생님 말씀이 먼저라고 꼭 알려 준다", () => {
    const g = BODY_GAMES.find((x) => x.id === "pencilcase")!;
    expect(g.done).toContain("담임 선생님이 다르게 말씀하시면 그 말씀이 맞아");
    expect(g.vary).toContain("그 말씀이 맞아");
  });
});

/* ---------- 도형 ---------- */

const p = (x: number, y: number): Pt => ({ x, y });
/** 꼭짓점을 이은 선을 손떨림(±j)까지 넣어 그린다 */
const drawn = (corners: Pt[], j = 0) => samplePath(corners).pts.map((q, i) => p(q.x + Math.sin(i * 1.7) * j, q.y + Math.cos(i * 2.3) * j));
const TRI = [p(200, 100), p(310, 290), p(90, 300), p(200, 100)];
const SQR = [p(100, 110), p(290, 125), p(280, 300), p(95, 290), p(100, 110)];

describe("도형 판정", () => {
  it("삐뚤하게 그려도 그 도형으로 본다", () => {
    for (const j of [0, 5, 9]) {
      expect(looksLike(drawn(TRI, j), "triangle"), `세모 ${j}`).toBe(true);
      expect(looksLike(drawn(SQR, j), "square"), `네모 ${j}`).toBe(true);
      expect(looksLike(circlePoints(200, 200, 90).map((q, i) => p(q.x + Math.sin(i) * j, q.y + Math.cos(i * 1.3) * j)), "circle"), `동그라미 ${j}`).toBe(true);
    }
  });

  it("기울거나 길쭉하거나 덜 닫혀도 된다", () => {
    const turn = (q: Pt, a: number) => p(200 + (q.x - 200) * Math.cos(a) - (q.y - 200) * Math.sin(a), 200 + (q.x - 200) * Math.sin(a) + (q.y - 200) * Math.cos(a));
    for (const a of [0.3, 0.8, 1.9]) {
      expect(looksLike(drawn(SQR.map((q) => turn(q, a)), 4), "square")).toBe(true);
      expect(looksLike(drawn(TRI.map((q) => turn(q, a)), 4), "triangle")).toBe(true);
    }
    expect(looksLike(circlePoints(200, 200, 100).map((q) => p(q.x, 200 + (q.y - 200) * 0.6)), "circle")).toBe(true);
    expect(looksLike(circlePoints(200, 200, 100).slice(0, 60), "circle")).toBe(true);
    expect(looksLike(drawn(SQR.slice(0, 4), 3), "square")).toBe(true);
    expect(looksLike(drawn(TRI.slice(0, 3), 3), "triangle")).toBe(true);
  });

  it("세 번에 나눠 그은 세모, 점 네 개로 찍은 네모도 된다", () => {
    const three = [drawn([TRI[0], TRI[1]]), drawn([TRI[2], TRI[1]]), drawn([TRI[2], TRI[0]])];
    expect(judgeShape(three, "triangle").ok).toBe(true);
    const dots = joinDots(SQR.slice(0, 4).map((q) => [q]));
    expect(dots).toHaveLength(1);
    expect(judgeShape(dots, "square").ok).toBe(true);
  });

  it("전혀 다른 모양이면 무엇 같은지 말해 주고, 두 번째부터는 그대로 인정한다", () => {
    const circle = [circlePoints(200, 200, 90)];
    const first = judgeShape(circle, "triangle", 1);
    expect(first).toEqual({ ok: false, why: "other", guess: "circle" });
    expect(judgeShape(circle, "triangle", 2).ok).toBe(true);
    expect(guessShape(drawn(TRI, 3))).toBe("triangle");
    expect(guessShape(drawn(SQR, 3))).toBe("square");
    expect(judgeShape([drawn(TRI, 3)], "square", 1).ok).toBe(false);
    expect(judgeShape([[p(80, 200), p(320, 205)]], "circle", 1).ok).toBe(false);
  });

  it("콩알만 하면 조금 더 그리자고 하고, 마음대로 그리기는 무엇이든 된다", () => {
    expect(judgeShape([circlePoints(200, 200, 8)], "circle", 3).why).toBe("small");
    expect(judgeShape([], "any").ok).toBe(false);
    expect(judgeShape([drawn([p(80, 200), p(140, 90), p(200, 260), p(300, 100)])], "any").ok).toBe(true);
  });

  it("그린 모양을 자리로 옮겨도 찌그러지지 않는다", () => {
    const [st] = fitTo([drawn(SQR)], [10, 20, 100, 60]);
    expect(Math.min(...st.map((q) => q.x))).toBeGreaterThanOrEqual(10 - 1e-6);
    expect(Math.max(...st.map((q) => q.x))).toBeLessThanOrEqual(110 + 1e-6);
    expect(Math.max(...st.map((q) => q.y))).toBeCloseTo(80);
    expect(inkLength([[p(0, 0), p(3, 4)]])).toBe(5);
    expect(hull([p(0, 0), p(10, 0), p(5, 5), p(10, 10), p(0, 10)])).toHaveLength(4);
    expect(toPath([p(1, 2), p(3, 4)], true)).toBe("M1 2L3 4Z");
  });
});

describe("선 따라가기", () => {
  const path = samplePath(TRI);
  it("삐뚤게 따라가도 끝까지 가고, 여러 번 나눠 가도 이어진다", () => {
    let at = 0;
    const pts = drawn(TRI, 14);
    for (let i = 1; i < pts.length; i++) at = follow(path.pts, at, pts[i - 1], pts[i]);
    expect(at).toBe(path.pts.length - 1);
  });
  it("손가락이 성큼성큼 움직여도 놓치지 않는다", () => {
    let at = 0;
    const jump = path.pts.filter((_, i) => i % 7 === 0).concat(path.pts.at(-1)!);
    for (let i = 1; i < jump.length; i++) at = follow(path.pts, at, jump[i - 1], jump[i]);
    expect(at).toBe(path.pts.length - 1);
  });
  it("출발점과 도착점이 같아도 바로 끝나지 않고, 멀리서는 나아가지 않는다", () => {
    expect(follow(path.pts, 0, path.pts[0], path.pts[0])).toBeLessThan(3);
    expect(follow(path.pts, 0, p(380, 20), p(390, 30))).toBe(0);
  });
});

describe("가위질: 가위는 위로, 종이가 돈다", () => {
  it("변마다 시작은 출발 자리, 끝은 모퉁이 자리에 온다", () => {
    for (const e of [0, 1, 2]) {
      const a = toScene(V[e], e, 1);
      const b = toScene(V[(e + 1) % 3], e, 1);
      expect(a.x).toBeCloseTo(START.x);
      expect(a.y).toBeCloseTo(START.y);
      expect(b.x).toBeCloseTo(CORNER.x);
      expect(b.y).toBeCloseTo(CORNER.y);
    }
  });
  it("돌리는 동안 가위 끝은 모퉁이에 붙어 있고, 단계 사이에 튀지 않는다", () => {
    for (const e of [1, 2]) {
      for (const t of [0, 0.4, 1]) expect(toScene(V[e], e, t).y).toBeCloseTo(bladeY(e, t, 0));
      const before = toScene(V[0], e - 1, 1);
      const after = toScene(V[0], e, 0);
      expect(after.x).toBeCloseTo(before.x);
      expect(after.y).toBeCloseTo(before.y);
    }
    expect(bladeY(0, 1, 1)).toBeCloseTo(START.y - SIDE);
  });
});

describe("흘린 것 모으기", () => {
  it("바깥에서 안으로 닦으면 모이고, 밖으로 밀면 번지지만 끝이 있다", () => {
    let d = DROPS;
    for (const x of DROPS) d = sweep(d, dropAt({ ...x, r: x.r + 20 }), MILK);
    expect(allIn(d)).toBe(true);
    const out = sweep(DROPS, MILK, dropAt({ a: DROPS[0].a, r: 400 }));
    expect(out[0].r).toBeGreaterThan(DROPS[0].r);
    expect(out[0].r).toBeLessThanOrEqual(SPREAD);
  });
  it("톡톡 여섯 번이면 다 모인다", () => {
    let d = DROPS;
    for (let i = 0; i < DROPS.length; i++) d = gather(d, p(300, 300));
    expect(allIn(d)).toBe(true);
  });
});
