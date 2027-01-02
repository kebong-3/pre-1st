import { describe, expect, it } from "vitest";
import { doAct, startSimulation, tick } from "@/components/stage/sim";
import { flickStep, isLabId, LAB_IDS, lands, mixPaint } from "@/lib/labs";
import { LIFE_BY_ID, type LifeId } from "@/lib/life";
import { FLOORS, floorStage, landing, roomDoor, roomsOf } from "@/lib/school-house";
import { clubsOf, goalRoom, isClubTime, nextSim, phaseOf, resumeSim, SIM_DAYS, simKey, simStage, startOf, type ClubId, type SimDay } from "@/lib/school-sim";
import { allSolids, inBounds, reachOf, route, standOf, wallAt, type Stage } from "@/lib/stage";

const near = (st: Stage, to: [number, number]) => route(st, allSolids(st), st.start, to).at(-1)!;
const BAD = /틀렸|실패|점수|등수|꼴찌|못해|바보|죽/;

describe.each(FLOORS)("%d층", (f) => {
  const st = floorStage(f);
  const solids = allSolids(st);
  it("양쪽 계단과 모든 방 앞에 설 수 있다", () => {
    for (const p of [landing("w"), landing("e"), ...roomsOf(f).map((_, i) => roomDoor(f, i))]) {
      expect(inBounds(st, ...p), `${p}`).toBe(true);
      expect(wallAt(solids, p[0], p[1], 0, 0), `${p}`).toBe(false);
    }
  });
  it("모든 물건과 인물에게 걸어갈 수 있다", () => {
    for (const t of st.things) {
      const [x, z] = standOf(t);
      const end = near(st, [x, z]);
      expect(Math.hypot(end[0] - x, end[1] - z), `${t.id} ${end}`).toBeLessThan(0.9);
      expect(Math.hypot(x - t.x, z - t.z), `${t.id} 닿기`).toBeLessThan(Math.max(reachOf(t) + 2.8, 4));
    }
    for (const n of st.npcs) {
      const end = near(st, [n.x, n.z + 1.2]);
      expect(Math.hypot(end[0] - n.x, end[1] - n.z), n.who).toBeLessThan(2);
    }
    expect(new Set(st.things.map((t) => t.id)).size).toBe(st.things.length);
  });
  it("오가는 친구들의 길이 비어 있다", () => {
    for (const k of st.kids!) for (const u of [0, 0.25, 0.5, 0.75, 1]) expect(wallAt(solids, k.from[0] + (k.to[0] - k.from[0]) * u, k.from[1] + (k.to[1] - k.from[1]) * u, 0, 0)).toBe(false);
  });
});

it("방이 모두 있다", () => {
  const names = FLOORS.flatMap((f) => roomsOf(f).map((r) => r.name));
  for (const n of ["급식실", "보건실", "교무실", "과학실", "미술실", "음악실", "도서실", "방송실", "컴퓨터실", "영화방", "놀이방", "우리 반", "돌봄교실", "방과후 교실", "강당"]) expect(names).toContain(n);
  expect(names.filter((n) => n === "화장실")).toHaveLength(3);
});

type Case = [string, SimDay, number, ClubId];
const CASES = SIM_DAYS.flatMap((d) => d.phases.flatMap((_, n): Case[] => (isClubTime(d, n) ? clubsOf(d).map((c): Case => [`${d.title} ${n + 1} ${c.id}`, d, n, c.id]) : [[`${d.title} ${n + 1}`, d, n, "cook"]])));
describe.each(CASES)("%s", (_, day, n, club) => {
  const p = phaseOf(day, n, club);
  it("계단을 따라가면 할 일을 모두 마칠 수 있다", () => {
    const s0 = startOf(day, n, club);
    let f = s0.f;
    let side: Parameters<typeof simStage>[5] = s0.side;
    let i = 0;
    for (let hop = 0; hop < 12 && i < p.steps.length; hop++) {
      const st = simStage(day, n, club, i, f, side);
      const s = startSimulation(st);
      for (const step of st.quest.steps!) {
        const to = step.to.startsWith("npc:") ? st.npcs[Number(step.to.slice(4))] : st.things.find((t) => t.id === step.to)!;
        expect(to, `${step.to}`).toBeTruthy();
        const spot: [number, number] = step.to.startsWith("npc:") ? [to.x, to.z + 1.3] : standOf(to as Stage["things"][number]);
        const end = route(st, s.solids, [s.b.x, s.b.z], spot).at(-1)!;
        expect(Math.hypot(end[0] - spot[0], end[1] - spot[1]), `${step.to} 길`).toBeLessThan(0.9);
        s.mode = "walk";
        s.seat = null;
        [s.b.x, s.b.z] = end;
        const ev = doAct(s, step.to);
        expect(ev.some((e) => e.t === "step"), step.to).toBe(true);
        const act = ev.find((e) => e.t === "act");
        if (act?.t === "act" && act.thing.act.t === "floor") {
          f = act.thing.act.to;
          side = act.thing.id.slice(-1) as "w" | "e";
        } else i++;
      }
    }
    expect(i).toBe(p.steps.length);
  });
  it("말은 짧고 다정하고, 손놀이가 진짜 있다", () => {
    const texts = [...p.intro, ...p.done].map((l) => l.text).concat(p.steps.flatMap((s) => [s.tip, s.text]), (p.npcs ?? []).flatMap((e) => e.n.lines), p.gag?.line ?? "");
    for (const t of texts) {
      expect(t.length, t).toBeLessThanOrEqual(56);
      expect(t).not.toMatch(BAD);
    }
    for (const s of p.steps) if (s.play) expect(isLabId(s.play) || LIFE_BY_ID.has(s.play as LifeId), s.play).toBe(true);
    for (let i = 0; i < p.steps.length; i++) expect(goalRoom(day, n, club, i)!.f).toBe(p.steps[i].f);
  });
  it("물건과 인물이 서로 겹치지 않는다", () => {
    for (const f of FLOORS) {
      const st = simStage(day, n, club, 0, f, "w");
      st.npcs.forEach((a, i) => {
        expect(wallAt(allSolids(st).filter((q) => q.x !== a.x || q.z !== a.z), a.x, a.z, 0, 0), `${f}층 ${a.who}`).toBe(false);
        for (const b of st.npcs.slice(i + 1)) expect(Math.hypot(a.x - b.x, a.z - b.z), `${a.who} ${b.who}`).toBeGreaterThan(1.3);
      });
      expect(new Set(st.npcs.map((q) => q.who)).size).toBe(st.npcs.length);
    }
  });
});

it("하던 시간부터 이어 하고, 낯선 기록은 처음부터", () => {
  const d = SIM_DAYS[1];
  expect(resumeSim({ dayId: d.id, sceneId: simKey(d, 5, "gym") })).toEqual({ day: d, n: 5, club: "gym" });
  expect(resumeSim({ dayId: d.id, sceneId: `${d.id}:99:gym` })).toBeNull();
  expect(resumeSim({ dayId: "week-mon", sceneId: "x" })).toBeNull();
  expect(resumeSim(null)).toBeNull();
  expect(nextSim([SIM_DAYS[0].id])).toBe(1);
  expect(nextSim(SIM_DAYS.map((q) => q.id))).toBe(0);
});
it("방에 들어서면 방 이름을 알린다", () => {
  const st = floorStage(2);
  const s = startSimulation(st);
  expect(tick(s, 0.02).some((e) => e.t === "zone")).toBe(true);
  [s.b.x, s.b.z] = [-17, 0];
  const e = tick(s, 0.02).find((q) => q.t === "zone");
  expect(e?.t === "zone" && st.zones![e.i].name).toBe("과학실");
});
it("물감은 진짜처럼 섞이고, 블록은 걸치면 쌓인다", () => {
  expect(mixPaint(1, 1, 0).name).toBe("주황");
  expect(mixPaint(0, 1, 1).name).toBe("초록");
  expect(mixPaint(1, 0, 1).name).toBe("보라");
  expect(mixPaint(1, 1, 1).name).toBe("똥색");
  expect(lands(20, 0)).toBe(true);
  expect(lands(80, 0)).toBe(false);
  expect(LAB_IDS).toHaveLength(6);
});

it("알까기: 민 돌은 미끄러지다 서고, 맞은 돌은 밀려난다", () => {
  const a = { x: 0, y: 0, vx: 900, vy: 0, r: 26, mine: true };
  const b = { x: 120, y: 0, vx: 0, vy: 0, r: 24, mine: false };
  let hit = 0;
  for (let i = 0; i < 240; i++) hit = Math.max(hit, flickStep([a, b], 1 / 60));
  expect(hit).toBeGreaterThan(400);
  expect(b.x).toBeGreaterThan(260);
  expect(Math.hypot(a.vx, a.vy, b.vx, b.vy)).toBe(0);
  expect(Math.hypot(b.x - a.x, b.y - a.y)).toBeGreaterThanOrEqual(49.9);
});
it("방과후 교실은 날마다 셋이고, 다섯 가지를 모두 만난다", () => {
  for (const d of SIM_DAYS) expect(clubsOf(d)).toHaveLength(3);
  expect(new Set(SIM_DAYS.flatMap((d) => clubsOf(d).map((c) => c.id))).size).toBe(5);
});
