import { describe, expect, it } from "vitest";
import { kindOf } from "@/components/stage/sim";
import { LIFE_BY_ID, TREE_IDS } from "@/lib/life";
import { BRANCHES, palmParts } from "@/lib/palm-tree";
import { playTitle } from "@/lib/report";
import { FORBIDDEN_WORDS } from "@/lib/schema";
import { ALL_SCHOOL_DAYS, isWeekId, nextDayIndex, periodKey, periodStage, resumePeriod, SCHOOL_WEEK, SCHOOL_WEEKS, weekOf, withPalm } from "@/lib/school-week";
import { SCHOOL_WEEK2 } from "@/lib/school-week2";
import { allSolids, floorUnder, inBounds, reachOf, route, standOf, wallAt } from "@/lib/stage";
import { playTale } from "./helpers/playTale";
import { traps } from "./helpers/traps";

const all = SCHOOL_WEEK2.flatMap((d) => d.periods.map((p, n) => [`${d.day} ${p.title}`, periodStage(d, n)] as const));

describe.each(all)("둘째 주 %s", (_, st) => {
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
      expect(i.y - floorUnder(solids, i.x, i.z, i.y, 0).y, i.id).toBeLessThan(1.7);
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

describe("둘째 주 짜임", () => {
  const plays = (i: number) => SCHOOL_WEEK2[i].periods.flatMap((p) => (p.quest.steps ?? []).flatMap((s) => s.play ?? []));
  it("손놀이 스물하나가 기획한 요일에 한 번씩 나온다", () => {
    SCHOOL_WEEK2.forEach((d, i) => {
      expect(BRANCHES[i].id).toBe(d.id);
      expect([...plays(i)].sort()).toEqual([...BRANCHES[i].leaves].sort());
    });
    expect(SCHOOL_WEEK2.flatMap((_, i) => plays(i)).sort()).toEqual([...TREE_IDS].sort());
    for (const id of TREE_IDS) expect(LIFE_BY_ID.has(id)).toBe(true);
  });
  it("닷새, 하루 네 교시, 시계는 앞으로만, 놀이 방식은 하루에 셋 가까이", () => {
    expect(SCHOOL_WEEK2.map((d) => d.day)).toEqual(SCHOOL_WEEK.map((d) => d.day));
    for (const d of SCHOOL_WEEK2) {
      expect(d.periods).toHaveLength(4);
      const t = d.periods.map((p) => p.time.hour * 60 + p.time.minute);
      expect(t.every((v, i) => i === 0 || v > t[i - 1])).toBe(true);
      for (const p of d.periods) expect([0, 30]).toContain(p.time.minute);
      expect(new Set(d.periods.map((p) => p.quest.kind ?? "collect")).size, d.day).toBeGreaterThanOrEqual(3);
      expect(`${d.home}${d.heart}${d.bye}${d.tease}${d.title}`).not.toMatch(/늦|뒤처|큰일|반드시|또래|빨리/);
    }
  });
  it("교시마다 분위기에 맞는 음악이 있다", () => {
    const track = (d: number, n: number) => periodStage(SCHOOL_WEEK2[d], n).bgm;
    expect([track(0, 0), track(0, 1), track(0, 2), track(0, 3), track(4, 3)]).toEqual(["tree", "mischief", "school", "lunchroom", "bloom"]);
    expect(periodStage(SCHOOL_WEEK[0], 0).bgm).toBe("school");
  });
  it("사각이의 한 문장은 나흘에 걸쳐 이어진다", () => {
    const said = SCHOOL_WEEK2.slice(0, 4).map((d) => d.periods.flatMap((p) => p.quest.done).filter((l) => l.who === "sagak").map((l) => l.text));
    ["나무가", "네가", "손으로… 한 일만", "기억해"].forEach((w, i) => expect(said[i].some((t) => t.includes(w)), w).toBe(true));
  });
});

describe("두 주를 함께 쓰기", () => {
  const [mon2, tue2] = SCHOOL_WEEK2;
  it("id가 겹치지 않고, 두 주 모두 이어 하기·이름이 맞는다", () => {
    expect(new Set(ALL_SCHOOL_DAYS.map((d) => d.id)).size).toBe(ALL_SCHOOL_DAYS.length);
    expect(ALL_SCHOOL_DAYS).toHaveLength(20);
    for (const d of ALL_SCHOOL_DAYS) {
      expect(isWeekId(d.id)).toBe(true);
      expect(playTitle({ kind: "day", id: d.id })).toBe(d.title);
      d.periods.forEach((_, n) => expect(resumePeriod(d, { dayId: d.id, sceneId: periodKey(d, n) })).toBe(n));
    }
    expect(weekOf(SCHOOL_WEEK[2].id)).toBe(0);
    expect(weekOf(tue2.id)).toBe(1);
    expect(weekOf("day-1")).toBe(-1);
  });
  it("다음 요일은 고른 주 안에서만 권한다", () => {
    const p = { dayId: tue2.id, sceneId: periodKey(tue2, 1) };
    expect(nextDayIndex([], p, SCHOOL_WEEKS[1])).toBe(1);
    expect(nextDayIndex([], p, SCHOOL_WEEKS[0])).toBe(0);
    expect(nextDayIndex([mon2.id], null, SCHOOL_WEEKS[1])).toBe(1);
    expect(nextDayIndex(SCHOOL_WEEK.map((d) => d.id), null, SCHOOL_WEEKS[1])).toBe(0);
  });
  it("운동장 나무는 지금 모습으로 바뀌고 다른 물건은 그대로", () => {
    const st = periodStage(mon2, 0);
    const now = withPalm(st, palmParts(5, { top: true, bloom: true }));
    expect(now.things.length).toBe(st.things.length);
    expect(now.things.find((g) => g.id === "palm")!.parts.length).toBeGreaterThan(st.things.find((g) => g.id === "palm")!.parts.length);
    expect(withPalm(periodStage(SCHOOL_WEEK[0], 0), [])).toBe(periodStage(SCHOOL_WEEK[0], 0));
  });
});
