import { afterEach, describe, expect, it } from "vitest";
import { actPose, ACT_MS, nextSand, PLAY_STAND, SAND_LEVELS, SAND_LINES, type ActKind } from "@/lib/playthings";
import { blocked, dist, DREAM, DREAM_BRIDGE, DREAM_STAND, findPath, groundY, isDreamOpen, KKOKKAL_PARTY, setDreamOpen, SPAWN, talkView } from "@/lib/village";

const DREAM_ACTS: ActKind[] = ["tree", "bigswing", "sand"];

describe("꿈 숲 섬", () => {
  afterEach(() => setDreamOpen(false));

  it("다리가 놓이기 전에는 건너갈 수 없다", () => {
    expect(isDreamOpen()).toBe(false);
    expect(blocked(...DREAM_STAND)).toBe(true);
    const p = findPath(SPAWN, DREAM_STAND);
    expect(dist(p[p.length - 1], DREAM.pos)).toBeGreaterThan(DREAM.r);
  });

  it("다리가 놓이면 마을에서 섬의 놀이 자리까지 걸어갈 수 있다", () => {
    setDreamOpen(true);
    for (const at of [DREAM_STAND, KKOKKAL_PARTY, ...DREAM_ACTS.map((k) => PLAY_STAND[k])]) {
      expect(blocked(...at), String(at)).toBe(false);
      const p = findPath(SPAWN, at);
      expect(dist(p[p.length - 1], at), String(at)).toBeLessThan(0.3);
    }
    // 다리 위는 살짝 올라가 있다
    expect(groundY([(DREAM_BRIDGE.x0 + DREAM_BRIDGE.x1) / 2, DREAM.pos[1]])).toBeGreaterThan(0.2);
  });

  it("놀이 몸짓: 선 자리에서 시작해 선 자리로 끝나고, 값이 늘 숫자", () => {
    for (const k of DREAM_ACTS) {
      expect(ACT_MS[k]).toBeGreaterThan(1000);
      for (let i = 0; i <= 50; i++) {
        const p = actPose(k, i / 50);
        for (const v of [p.x, p.y, p.z, p.ry, p.rx]) expect(Number.isFinite(v), `${k} ${i}`).toBe(true);
        expect(p.y).toBeGreaterThanOrEqual(0);
      }
      if (k !== "bigswing") {
        const s = actPose(k, 0);
        const e = actPose(k, 1);
        expect(dist([s.x, s.z], PLAY_STAND[k]), k).toBeLessThan(0.05);
        expect(dist([e.x, e.z], PLAY_STAND[k]), k).toBeLessThan(0.05);
      }
    }
    // 나무집은 발판까지 올라간다
    expect(Math.max(...Array.from({ length: 50 }, (_, i) => actPose("tree", i / 50).y))).toBeGreaterThan(2.5);
  });

  it("모래성은 한 층씩, 다 쌓으면 다시 1층부터", () => {
    expect(SAND_LINES).toHaveLength(SAND_LEVELS);
    let l = 0;
    const seen = Array.from({ length: 5 }, () => (l = nextSand(l)));
    expect(seen).toEqual([1, 2, 3, 1, 2]);
  });
});

describe("마을 대화 카메라", () => {
  it("둘을 잇는 선의 옆(남쪽 편)에서 바라본다", () => {
    const [x, z] = talkView([0, 0], [2, 0]);
    expect(Math.hypot(x, z)).toBeCloseTo(1);
    expect(z).toBeGreaterThan(0.9);
    const [x2, z2] = talkView([0, 0], [0, -2]);
    expect(z2).toBeGreaterThan(0);
    expect(Math.abs(x2)).toBeGreaterThan(0.5);
    expect(talkView([0, 0], [0, 0]).every(Number.isFinite)).toBe(true);
  });
});
