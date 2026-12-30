import { describe, expect, it } from "vitest";
import { kindOf } from "@/components/stage/sim";
import { FORBIDDEN_WORDS } from "@/lib/schema";
import { afterParty, SCHOOL_PARTY } from "@/lib/school-party";
import { periodStage, SCHOOL_WEEKS, WEEK_NAMES, weekOf } from "@/lib/school-week";
import { allSolids, floorUnder, inBounds, reachOf, route, standOf, wallAt } from "@/lib/stage";
import { playTale } from "./helpers/playTale";
import { traps } from "./helpers/traps";

const all = SCHOOL_PARTY.flatMap((d) => d.periods.map((p, n) => [`${d.day} ${p.title}`, periodStage(d, n)] as const));

describe.each(all)("잔치 %s", (_, st) => {
  const solids = allSolids(st);
  it("화살표를 따라가면 끝까지 간다", () => {
    const r = playTale(st);
    expect(r.done, `${Math.round(r.sec)}초`).toBe(true);
  });
  it("끼는 자리가 없다", () => expect(traps(st)).toEqual([]));
  it("모든 물건·인물·모을 것에 걸어서 닿는다", () => {
    expect(inBounds(st, ...st.start)).toBe(true);
    expect(wallAt(solids, st.start[0], st.start[1], 0, 0)).toBe(false);
    for (const t of st.things.filter((g) => !g.y || g.y < 0.5)) {
      const [x, z] = standOf(t);
      const end = route(st, solids, st.start, [x, z]).at(-1)!;
      expect(Math.hypot(end[0] - x, end[1] - z), `${t.id} 앞자리`).toBeLessThan(0.9);
      expect(Math.hypot(end[0] - t.x, end[1] - t.z), t.id).toBeLessThan(Math.max(reachOf(t), Math.hypot(x - t.x, z - t.z) + 0.6) + 0.01);
    }
    for (const n of st.npcs) {
      const end = route(st, solids, st.start, [n.x, n.z + 1.2]).at(-1)!;
      expect(Math.hypot(end[0] - n.x, end[1] - n.z), n.who).toBeLessThan(2);
    }
    for (const i of st.quest.items) {
      // 떠 있는 교시에는 "둥실"로 올라가 닿는다(천장은 9)
      expect(i.y - floorUnder(solids, i.x, i.z, i.y, 0).y, i.id).toBeLessThan(st.air ? 7 : 1.7);
      if (i.y > 1.1) continue;
      const end = route(st, solids, st.start, [i.x, i.z]).at(-1)!;
      expect(Math.hypot(end[0] - i.x, end[1] - i.z), `${i.id} 길`).toBeLessThan(1.35);
    }
  });
  it("할 일의 자리에 서면 그 단추가 뜬다(다른 이와 겹치지 않는다)", () => {
    const ids = [...st.things.map((g) => ({ id: g.id, x: g.x, z: g.z, s: standOf(g) })), ...st.npcs.map((n, i) => ({ id: `npc:${i}`, x: n.x, z: n.z, s: [n.x, n.z + 1.3] as [number, number] }))];
    const targets = new Set([st.quest.to, ...(st.quest.steps ?? []).map((s) => s.to), ...st.quest.items.map((i) => i.to ?? "")].filter(Boolean));
    for (const id of targets) {
      const me = ids.find((q) => q.id === id)!;
      const d = (q: (typeof ids)[number]) => Math.min(Math.hypot(q.x - me.s[0], q.z - me.s[1]), Math.hypot(q.s[0] - me.s[0], q.s[1] - me.s[1]) + 0.4);
      for (const q of ids) if (q.id !== id) expect(d(q), `${id} ↔ ${q.id}`).toBeGreaterThan(d(me));
    }
  });
  it("자리가 있고, 말은 짧고 다정하다", () => {
    const there = (id: string) => (id.startsWith("npc:") ? Boolean(st.npcs[Number(id.slice(4))]) : st.things.some((t) => t.id === id));
    if (kindOf(st) === "carry") for (const i of st.quest.items) expect(there(i.to!), i.to).toBe(true);
    else if (kindOf(st) === "steps") for (const s of st.quest.steps!) expect(there(s.to), s.to).toBe(true);
    else expect(there(st.quest.to)).toBe(true);
    expect(new Set(st.things.map((t) => t.id)).size).toBe(st.things.length);
    for (const l of [st.intro!, st.quest.done]) {
      expect(l.length).toBeGreaterThanOrEqual(2);
      expect(l.length).toBeLessThanOrEqual(4);
    }
    const texts = [st.name, st.quest.ask, ...st.intro!.map((l) => l.text), ...st.quest.done.map((l) => l.text), ...st.things.map((t) => t.line), ...st.npcs.flatMap((n) => n.lines), ...st.quest.items.flatMap((i) => [i.say ?? "", i.thanks ?? ""]), ...(st.quest.steps ?? []).flatMap((s) => [s.tip, s.text])];
    for (const t of texts) {
      expect(t.length, t).toBeLessThanOrEqual(56);
      expect(t).not.toMatch(/틀렸|실패|점수|등수|꼴찌|못해|바보|죽|빨리|창피|나쁜|벌을|착한 아이|1등|또래|평균|보다 낫|받아쓰기|늦|뒤처|큰일|반드시/);
      for (const w of FORBIDDEN_WORDS) expect(t.includes(w), `${w}: ${t}`).toBe(false);
    }
  });
});

describe("무지개 잔치 짜임", () => {
  const [day] = SCHOOL_PARTY;
  it("다섯 번째 자리에 있는 하루, 네 교시, 시계는 앞으로만", () => {
    expect(weekOf(day.id)).toBe(4);
    expect(WEEK_NAMES).toHaveLength(SCHOOL_WEEKS.length);
    const t = day.periods.map((p) => p.time.hour * 60 + p.time.minute);
    expect(t.every((v, i) => i === 0 || v > t[i - 1])).toBe(true);
    expect(new Set(day.periods.map((p) => p.quest.kind ?? "collect")).size).toBe(3);
  });
  it("네 주에 모은 네 가지가 모이고, 튀어나오고, 주인에게 돌아간다", () => {
    const four = ["⭐", "🌿", "🎈", "🔔"];
    for (const n of [0, 1, 2]) expect(day.periods[n].quest.items.map((i) => i.emoji)).toEqual(expect.arrayContaining(four));
    expect(new Set(day.periods[2].quest.items.map((i) => i.to)).size).toBe(4);
  });
  it("먹고 나면 배가 불룩하고, 마지막에 일곱 색 무지개가 뜬다", () => {
    const belly = (st: ReturnType<typeof periodStage>) => st.things.find((t) => t.id === "cloud")!.parts;
    const first = periodStage(day, 0);
    expect(belly(afterParty(first, 0)!)[0][4]).toBeGreaterThan(belly(first)[0][4]);
    const last = afterParty(periodStage(day, 3), 3)!;
    expect(new Set(belly(last).filter((p) => p[0] === "t").map((p) => p[7])).size).toBe(7);
    expect(afterParty(periodStage(day, 1), 1)).toBeUndefined();
  });
});
