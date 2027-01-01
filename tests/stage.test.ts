import { describe, expect, it } from "vitest";
import { INSIDE_IDS, INSIDES } from "@/lib/inside";
import { kindOf, startSimulation, tick } from "@/components/stage/sim";
import { TALES } from "@/lib/land-stars";
import { periodStage, SCHOOL_WEEK } from "@/lib/school-week";
import { taleStage } from "@/lib/stage-tales";
import { allSolids, floorUnder, inBounds, moveBody, reachOf, route, shoot, standOf, startBall, startBody, stepSoccer, topOf, wallAt, type Stage } from "@/lib/stage";
import { LAND_IDS, LANDS, landStage } from "@/lib/stage-lands";
import { FLOORS, floorStage } from "@/lib/school-house";
import { roomStage } from "@/lib/stage-rooms";

const all: [string, Stage][] = [...INSIDE_IDS.map((id): [string, Stage] => [`실내 ${id}`, roomStage(id)]), ...LAND_IDS.flatMap((id) => Array.from({ length: TALES }, (_, n): [string, Stage] => [`나라 ${id} ${n + 1}편`, taleStage(id, n)])), ...SCHOOL_WEEK.flatMap((d) => d.periods.map((p, n): [string, Stage] => [`${d.day} ${p.title}`, periodStage(d, n)]))];

describe.each(all)("%s", (_, st) => {
  const solids = allSolids(st);
  it("시작 자리가 비어 있다", () => {
    expect(inBounds(st, ...st.start)).toBe(true);
    expect(wallAt(solids, st.start[0], st.start[1], 0, 0)).toBe(false);
  });
  it("땅에 있는 모든 물건과 인물에게 걸어갈 수 있다", () => {
    for (const t of st.things.filter((g) => !g.y || g.y < 0.5)) {
      const [x, z] = standOf(t);
      const end = route(st, solids, st.start, [x, z]).at(-1)!;
      expect(Math.hypot(end[0] - t.x, end[1] - t.z), `${t.id} ${end}`).toBeLessThan(Math.max(reachOf(t), Math.hypot(x - t.x, z - t.z) + 0.6) + 0.01);
      expect(Math.hypot(end[0] - x, end[1] - z), `${t.id} 앞자리`).toBeLessThan(0.9);
    }
    for (const n of st.npcs) {
      const end = route(st, solids, st.start, [n.x, n.z + 1.2]).at(-1)!;
      expect(Math.hypot(end[0] - n.x, end[1] - n.z), `${n.who}`).toBeLessThan(2);
    }
  });
  it("모을 물건은 설 수 있는 곳 바로 위에 있다", () => {
    for (const i of st.quest.items) {
      expect(inBounds(st, i.x, i.z), i.id).toBe(true);
      const heights = Array.from({ length: 40 }, (_, k) => i.y - floorUnder(solids, i.x, i.z, i.y, k * 0.3).y);
      expect(Math.min(...heights), `${i.id}`).toBeLessThan(1.7);
      if (i.y <= 1.1) {
        const end = route(st, solids, st.start, [i.x, i.z]).at(-1)!;
        expect(Math.hypot(end[0] - i.x, end[1] - i.z), `${i.id} 길`).toBeLessThan(1.3);
      }
    }
  });
  it("모은 것을 가져갈 곳이 있고, 말은 짧고 다정하다", () => {
    const there = (id: string) => (id.startsWith("npc:") ? Boolean(st.npcs[Number(id.slice(4))]) : st.things.some((t) => t.id === id));
    if (kindOf(st) === "carry") for (const i of st.quest.items) expect(there(i.to!), i.to).toBe(true);
    else if (kindOf(st) === "steps") for (const s of st.quest.steps!) expect(there(s.to), s.to).toBe(true);
    else if (st.quest.items.length) expect(there(st.quest.to)).toBe(true);
    const texts = [st.hello.text, st.quest.ask, ...(st.intro ?? []).map((l) => l.text), ...st.quest.done.map((l) => l.text), ...st.things.map((t) => t.line), ...st.npcs.flatMap((n) => n.lines), ...st.quest.items.flatMap((i) => [i.say ?? "", i.thanks ?? ""]), ...(st.quest.steps ?? []).flatMap((s) => [s.tip, s.text])];
    for (const t of texts) {
      expect(t.length, t).toBeLessThanOrEqual(56);
      expect(t).not.toMatch(/틀렸|실패|점수|등수|꼴찌|못해|바보|죽/);
    }
    expect(new Set(st.things.map((t) => t.id)).size).toBe(st.things.length);
  });
});

it("모든 건물의 물건(inside.ts)이 3D 방에도 있다", () => {
  for (const id of INSIDE_IDS) for (const s of INSIDES[id].spots) {
    // 학교는 세 층에 나뉘어 있다
    const t = (id === "school" ? FLOORS.map((f) => floorStage(f)) : [roomStage(id)]).flatMap((st) => st.things).find((g) => g.id === s.id);
    expect(t, `${id}/${s.id}`).toBeTruthy();
    if (s.kind === "go") expect(t!.act).toEqual({ t: "go", href: s.href });
  }
});
it("여행지 목록과 나라가 맞는다", () => expect(LANDS.map((l) => l.id).sort()).toEqual([...LAND_IDS].sort()));

describe("움직임", () => {
  const st = landStage("park");
  const solids = allSolids(st);
  const run = (b: ReturnType<typeof startBody>, input: { x: number; z: number; jump: boolean }, sec: number) => {
    const ev = [];
    for (let t = 0; t < sec; t += 0.02) ev.push(moveBody(b, st, solids, input, 0.02, t));
    return ev;
  };
  it("비탈을 걸어서 미끄럼틀 성 꼭대기에 오른다", () => {
    const b = { ...startBody(st), x: -22, z: 0 };
    run(b, { x: 0, z: -1, jump: false }, 2.6);
    expect(b.y).toBeCloseTo(5.6, 1);
  });
  it("한 번 폴짝하면 무지개 산 한 층을 오른다", () => {
    const b = { ...startBody(st), x: 0, z: 0 };
    const seen: number[] = [];
    for (let i = 0; i < 5; i++) {
      run(b, { x: 0, z: -1, jump: true }, 0.7);
      run(b, { x: 0, z: 0, jump: false }, 0.6);
      seen.push(b.y);
    }
    expect(Math.max(...seen)).toBeGreaterThan(4.9);
  });
  it("버섯은 튕기고, 도는 발판은 데려간다", () => {
    const b = { ...startBody(st), x: -8, z: 11, y: 3, ground: false };
    expect(run(b, { x: 0, z: 0, jump: false }, 1)).toContain("bounce");
    const c = { ...startBody(st), x: 20, z: 14, y: 0.45 };
    run(c, { x: 0, z: 0, jump: false }, 1);
    expect(Math.abs(c.z - 14)).toBeGreaterThan(1);
  });
  it("벽은 뚫지 못하고 비탈 높이는 끝에서 맞는다", () => {
    const s = roomStage("home");
    const w = allSolids(s);
    const b = startBody(s);
    for (let t = 0; t < 12; t += 0.02) moveBody(b, s, w, { x: Math.sin(t * 2), z: -1, jump: false }, 0.02, t);
    expect(inBounds(s, b.x, b.z)).toBe(true);
    const ramp = solids.find((q) => q.ramp)!;
    expect(topOf(ramp, ramp.x, ramp.z - ramp.hd!, 0)).toBeCloseTo(ramp.top);
  });
});

describe("축구", () => {
  const p = landStage("soccer").pitch!;
  it("달려가면 공이 굴러가고, 뻥 차면 골이 된다", () => {
    const o = startBall(p);
    const b = { x: o.x - 1, z: 0, y: 0, moving: true, ry: Math.PI / 2 };
    stepSoccer(o, p, b, 0, 0.02);
    b.x += 0.3;
    stepSoccer(o, p, b, 0, 0.02);
    expect(o.vx).toBeGreaterThan(0);
    o.x = 9;
    o.z = 4;
    expect(shoot(o, p, { x: 8, z: 4, ry: 0 })).toBe(true);
    const out = [];
    for (let i = 0; i < 100; i++) {
      const e = stepSoccer(o, p, { x: 0, z: 0, y: 0, moving: false }, -2, 0.02);
      out.push(e);
      if (e === "goal") break;
    }
    expect(out).toContain("goal");
  });
  it("문지기가 정면이면 튕겨 내고, 공은 늘 운동장 안에 있다", () => {
    const o = { ...startBall(p), x: 12, z: 0, vx: 14 };
    let saved = false;
    for (let i = 0; i < 300; i++) {
      saved ||= stepSoccer(o, p, { x: -10, z: 8, y: 0, moving: false }, 0, 0.02) === "save";
      expect(Math.abs(o.x)).toBeLessThanOrEqual(p.hw + 0.5);
      expect(Math.abs(o.z)).toBeLessThanOrEqual(p.hd);
    }
    expect(saved).toBe(true);
  });
});

describe("높은 곳도 정말 걷고 뛰어서 간다(자동 조종)", () => {
  /** 디딤돌을 차례로 향해 걷고, 벽이나 턱이 있으면 폴짝. 마지막 물건을 주우면 성공 */
  const climb = (st: Stage, from: [number, number], stones: [number, number][], item: { x: number; y: number; z: number }) => {
    const solids = allSolids(st);
    const b = { ...startBody(st), x: from[0], z: from[1] };
    let k = 0;
    for (let t = 0; t < 60; t += 0.02) {
      const goal: [number, number] = stones[k] ?? [item.x, item.z];
      const d = Math.hypot(goal[0] - b.x, goal[1] - b.z);
      if (k < stones.length && d < 0.7 && b.ground) k++;
      if (k < stones.length && d < 0.7 && solids.some((s) => s.bounce && Math.hypot(s.x - b.x, s.z - b.z) < 1 && b.vy > 5)) k++;
      const s = d > 0.15 ? 1 : 0;
      moveBody(b, st, solids, { x: ((goal[0] - b.x) / (d || 1)) * s, z: ((goal[1] - b.z) / (d || 1)) * s, jump: st.swim ? b.y < item.y - 0.4 && b.vy < 1 : b.ground }, 0.02, t);
      if (Math.hypot(item.x - b.x, item.z - b.z) < 1.15 && Math.abs(item.y - b.y - 0.6) < 1.5) return true;
    }
    return false;
  };
  const cases: ["park" | "moon" | "candy" | "sea" | "campus", number, [number, number], [number, number][], number?][] = [
    ["park", 0, [-22, 1], [[-22, -10]]],
    ["park", 1, [0, 1], []],
    ["park", 2, [-5.6, 9], [[-8, 11]]],
    ["moon", 0, [4, -5], [[4, -9]]],
    ["moon", 1, [4, -5], [[4, -9], [8, -12], [12.6, -10.6]]],
    ["moon", 2, [-13, 8], []],
    ["moon", 4, [3, 5], []],
    ["candy", 0, [-6, 9], [[-9, 9]]],
    ["candy", 1, [6, 9], [[9, 9.6]]],
    ["candy", 2, [12, -1], [[12, -4]]],
    ["candy", 5, [12, -1], [[12, -4], [15.6, -8]]],
    ["sea", 0, [-3, -8], []],
    ["sea", 1, [15, 0], []],
    ["sea", 2, [8, -4], []],
    ["sea", 3, [-10, -5], []],
    ["sea", 5, [13, 7], []],
    ["park", 4, [-22, 1], [[-22, -10]], 1],
    ["candy", 4, [0, -2], [], 1],
    ["sea", 3, [8, -4], [], 1],
    ["campus", 2, [-13, 6], [[-13, 3], [-11.4, 1.2], [-13, -0.8]], 1],
  ];
  it.each(cases)("%s %i번", (id, i, from, stones, tale = 0) => {
    const st = taleStage(id, tale);
    expect(climb(st, from, stones, st.quest.items[i])).toBe(true);
  });
  it("케이크 산 꼭대기 촛불까지 폴짝폴짝 올라간다", () => {
    const st = landStage("candy");
    expect(climb(st, [0, -2], [], { x: 0, y: 5.8, z: -11 })).toBe(true);
  });
  it("도서관 다락의 책은 계단으로 올라가서 줍는다", () => {
    const st = roomStage("library");
    expect(climb(st, [-10.4, 1.4], [[-10.4, -5.6]], st.quest.items[0])).toBe(true);
  });
});

it("공만 쫓아다니는 서툰 조종으로도 축구 골이 들어간다", () => {
  for (let run = 0; run < 6; run++) {
    const s = startSimulation(landStage("soccer"));
    s.b.z = -4 + run * 1.4;
    s.t = run * 0.77;
    let seed = run + 1;
    let noise = 0;
    let first = 0;
    for (let i = 0; i < 60 * 90; i++) {
      seed = (seed * 16807) % 2147483647;
      if (i % 20 === 0) noise = (seed / 2147483647 - 0.5) * 0.7;
      const a = Math.atan2(s.ball!.x - s.b.x, s.ball!.z - s.b.z) + noise;
      s.input = { x: Math.sin(a), z: Math.cos(a) };
      if (i % 25 === 0) s.jump = true;
      tick(s, 1 / 60);
      if (s.goals && !first) first = i / 60;
    }
    expect(s.goals, `${run}`).toBeGreaterThanOrEqual(2);
    expect(first).toBeLessThan(60);
  }
});
