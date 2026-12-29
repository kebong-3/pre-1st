import { describe, expect, it } from "vitest";
import { beginPals, LINE, PAL_IDS, PAL_SPOTS, SAND, SEEK, startPals, stepPals, stopPals, type Me, type PalEv, type PalSim } from "@/lib/yard-pals";
import { blocked, dist, findPath, lineClear, seeded, WALK_SPEED, YARD, type Vec2 } from "@/lib/village";

const DT = 0.05;
/** 길을 따라 걷는 아이(느리고 자주 쉰다) */
function chaser(s: PalSim, speed: number, limit: number, until: (ev: PalEv) => boolean) {
  const me: Me = { pos: [...SEEK.from] as Vec2, y: 0 };
  let path: Vec2[] = [];
  let plan = 0;
  const rand = seeded(7);
  const seen: PalEv[] = [];
  for (let t = 0; t < limit; t += DT) {
    if ((plan -= DT) <= 0) {
      const left = PAL_IDS.map((id) => s.pals[id]).filter((p) => !p.caught).sort((a, b) => dist(me.pos, [a.x, a.z]) - dist(me.pos, [b.x, b.z]));
      path = left.length ? findPath(me.pos, [left[0].x, left[0].z]) : [];
      plan = 0.8;
    }
    let step = speed * DT;
    while (path.length && step > 0) {
      const d = dist(me.pos, path[0]);
      if (d <= step) {
        me.pos = path.shift()!;
        step -= d;
      } else {
        me.pos = [me.pos[0] + ((path[0][0] - me.pos[0]) / d) * step, me.pos[1] + ((path[0][1] - me.pos[1]) / d) * step];
        step = 0;
      }
    }
    for (const e of stepPals(s, me, DT, rand)) {
      seen.push(e);
      if (until(e)) return { sec: t, seen };
    }
  }
  return { sec: limit, seen };
}

describe("놀이터 친구들", () => {
  it("설 자리는 모두 트여 있고, 무궁화 꽃 길은 앞이 트여 있다", () => {
    expect(PAL_SPOTS.length).toBeGreaterThan(60);
    for (const p of [...PAL_SPOTS, SAND, SEEK.at, SEEK.from, ...LINE]) {
      expect(blocked(p[0], p[1])).toBe(false);
      expect(dist(p, YARD.pos)).toBeLessThan(YARD.r);
    }
    expect(dist(SEEK.at, SEEK.from)).toBeGreaterThan(5);
    expect(lineClear(SEEK.from, SEEK.at)).toBe(true);
  });

  it("평소에 저마다 다르게 놀고, 놀이터를 벗어나지 않는다", () => {
    const s = startPals();
    const rand = seeded(3);
    let whee = 0;
    for (let t = 0; t < 60; t += DT) {
      for (const e of stepPals(s, { pos: SEEK.from, y: 0 }, DT, rand)) if (e.t === "whee") whee++;
      for (const id of PAL_IDS) expect(dist([s.pals[id].x, s.pals[id].z], YARD.pos), id).toBeLessThan(YARD.r + 3);
    }
    expect(whee).toBeGreaterThanOrEqual(2);
    expect(s.sand).toBeGreaterThanOrEqual(1);
  });

  it("잡기: 느린 아이도 다 잡고, 그다음엔 친구들이 술래가 되어 끝난다", () => {
    for (const speed of [WALK_SPEED, WALK_SPEED * 0.55]) {
      const s = startPals();
      beginPals(s, "tag");
      const r = chaser(s, speed, 120, (e) => e.t === "won");
      expect(r.seen.filter((e) => e.t === "caught")).toHaveLength(3);
      expect(r.seen.some((e) => e.t === "swap")).toBe(true);
      expect(r.seen.at(-1)).toEqual({ t: "won", game: "tag" });
      expect(r.sec).toBeLessThan(110);
    }
  });

  it("무궁화 꽃: 돌아볼 때 멈추면 안 들키고, 움직여도 이어진다", () => {
    for (const stops of [true, false]) {
      const s = startPals();
      beginPals(s, "freeze");
      const rand = seeded(5);
      const me: Me = { pos: [...SEEK.from] as Vec2, y: 0 };
      let seen = 0;
      let won = false;
      for (let t = 0; t < 90 && !won; t += DT) {
        for (const e of stepPals(s, me, DT, rand)) {
          if (e.t === "seen") seen++;
          if (e.t === "won") won = true;
        }
        if (s.phase === "sing" || (!stops && s.phase === "look")) {
          const d = dist(me.pos, SEEK.at);
          me.pos = [me.pos[0] + ((SEEK.at[0] - me.pos[0]) / d) * 0.7 * DT, me.pos[1] + ((SEEK.at[1] - me.pos[1]) / d) * 0.7 * DT];
        }
      }
      expect(won).toBe(true);
      if (stops) expect(seen).toBe(0);
      else expect(seen).toBeGreaterThan(0);
    }
  });

  it("차례차례 미끄럼: 셋이 차례로 타고 내 차례가 오면 타고 끝난다", () => {
    const s = startPals();
    beginPals(s, "turns", ["kongi", "maekom", "sagak"]);
    const who: string[] = [];
    let mine = false;
    let won = false;
    const me: Me = { pos: LINE[3], y: 0 };
    for (let t = 0; t < 60 && !won; t += DT) {
      for (const e of stepPals(s, me, DT, seeded(1))) {
        if (e.t === "whee") who.push(e.who);
        if (e.t === "yourturn") mine = true;
        if (e.t === "won") won = true;
      }
      if (mine) me.y = me.y === 0 && !s.high ? 3.2 : 0;
    }
    expect(who).toEqual(["kongi", "maekom", "sagak"]);
    expect(won).toBe(true);
  });

  it("도중에 그만둬도 다시 저마다 논다", () => {
    const s = startPals();
    beginPals(s, "tag");
    for (let i = 0; i < 40; i++) stepPals(s, { pos: SEEK.from, y: 0 }, DT, seeded(2));
    stopPals(s);
    let moved = false;
    for (let i = 0; i < 200; i++) {
      stepPals(s, { pos: SEEK.from, y: 0 }, DT, seeded(i + 1));
      moved ||= s.pals.kongi.moving;
    }
    expect(moved).toBe(true);
  });
});
