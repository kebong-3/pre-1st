import { describe, expect, it } from "vitest";
import { actPose, kickBall, PLAY_STAND, songDone, stepBall, xyloBarAt, xyloBars, XYLO_COLORS, type ActKind, type Ball } from "@/lib/playthings";
import { blocked, dist, findPath, lineClear, PLAY, SPAWN, type Vec2 } from "@/lib/village";

const KINDS: ActKind[] = ["swing", "slide", "bounce"];

const walk = (from: Vec2, to: Vec2) => {
  let cur = from;
  for (const wp of findPath(from, to)) {
    expect(lineClear(cur, wp)).toBe(true);
    cur = wp;
  }
  return cur;
};

describe("놀이터", () => {
  it("그네·미끄럼틀·트램펄린 앞 자리는 비어 있고, 집 앞에서 걸어갈 수 있다", () => {
    for (const k of KINDS) {
      const stand = PLAY_STAND[k];
      expect(blocked(...stand)).toBe(false);
      expect(dist(walk(SPAWN, stand), stand)).toBeLessThan(0.6);
    }
  });
  it("몸짓은 끊기지 않고 부드럽게 이어진다(한 번에 순간이동 없음)", () => {
    for (const k of KINDS) {
      let prev = actPose(k, 0);
      for (let i = 1; i <= 200; i++) {
        const p = actPose(k, i / 200);
        expect(Math.hypot(p.x - prev.x, p.y - prev.y, p.z - prev.z)).toBeLessThan(0.35);
        expect(p.y).toBeGreaterThanOrEqual(-0.01);
        prev = p;
      }
    }
  });
  it("미끄럼틀은 끝나면 내려선 자리, 트램펄린은 마지막에 한 바퀴 돈다", () => {
    const end = actPose("slide", 1);
    expect(dist([end.x, end.z], PLAY_STAND.slide)).toBeLessThan(0.05);
    expect(end.y).toBeLessThan(0.05);
    expect(actPose("bounce", 1).rx).toBeCloseTo(Math.PI * 2, 3);
    expect(actPose("bounce", 0.3).rx).toBe(0);
  });
  it("그네는 앞뒤로 흔들리고 높이 올라간다", () => {
    const zs = Array.from({ length: 100 }, (_, i) => actPose("swing", i / 100).z);
    expect(Math.max(...zs) - PLAY.swing[1]).toBeGreaterThan(0.8);
    expect(PLAY.swing[1] - Math.min(...zs)).toBeGreaterThan(0.8);
  });
});

describe("무지개 실로폰", () => {
  it("8개 판은 걸어 다닐 수 있는 곳이고, 판마다 위에 서면 그 판", () => {
    const bars = xyloBars();
    expect(bars.length).toBe(XYLO_COLORS.length);
    bars.forEach((b, i) => {
      expect(blocked(...b.pos)).toBe(false);
      expect(xyloBarAt(b.pos)).toBe(i);
    });
    expect(xyloBarAt([PLAY.xylo[0], PLAY.xylo[1] + 2])).toBe(-1);
  });
  it("도레미파솔라시도 순서로 치면 노래 완성(중간에 틀려도 다시 처음부터 치면 됨)", () => {
    expect(songDone([0, 1, 2, 3, 4, 5, 6, 7])).toBe(true);
    expect(songDone([3, 3, 0, 1, 2, 3, 4, 5, 6, 7])).toBe(true);
    expect(songDone([0, 1, 2, 4, 3, 5, 6, 7])).toBe(false);
    expect(songDone([0, 1, 2])).toBe(false);
  });
});

describe("공", () => {
  it("처음 자리는 광장 위", () => {
    expect(blocked(...PLAY.ball)).toBe(false);
  });
  it("찬 방향으로 굴러가고, 마찰로 멈춘다", () => {
    let b: Ball = kickBall({ pos: PLAY.ball, vel: [0, 0] }, [PLAY.ball[0] - 1, PLAY.ball[1]]);
    expect(b.vel[0]).toBeGreaterThan(0);
    for (let i = 0; i < 600; i++) b = stepBall(b, 1 / 60);
    expect(Math.hypot(...b.vel)).toBe(0);
  });
  it("어느 쪽으로 세게 차도 물·건물·나무 속으로 들어가지 않는다", () => {
    for (let a = 0; a < 16; a++) {
      const ang = (a / 16) * Math.PI * 2;
      let b: Ball = { pos: [...PLAY.ball] as Vec2, vel: [Math.cos(ang) * 12, Math.sin(ang) * 12] };
      for (let i = 0; i < 900; i++) {
        b = stepBall(b, 1 / 60);
        expect(blocked(...b.pos)).toBe(false);
      }
    }
  });
});
