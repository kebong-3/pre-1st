import { describe, expect, it } from "vitest";
import { kindOf } from "@/components/stage/sim";
import { HEAR_IDS } from "@/lib/life";
import { HEAR_GAMES, HEAR_TALK } from "@/lib/life-hear";
import { FORBIDDEN_WORDS } from "@/lib/schema";
import { periodStage, SCHOOL_WEEK, weekOf } from "@/lib/school-week";
import { afterHearing, SCHOOL_WEEK4 } from "@/lib/school-week4";
import { allSolids, floorUnder, inBounds, reachOf, route, standOf, wallAt } from "@/lib/stage";
import { playTale } from "./helpers/playTale";
import { traps } from "./helpers/traps";

const all = SCHOOL_WEEK4.flatMap((d) => d.periods.map((p, n) => [`${d.day} ${p.title}`, periodStage(d, n)] as const));

describe.each(all)("넷째 주 %s", (_, st) => {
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

describe("넷째 주 짜임", () => {
  it("닷새, 하루 네 교시, 시계는 앞으로만, 놀이 방식은 하루에 셋 넘게", () => {
    expect(SCHOOL_WEEK4.map((d) => d.day)).toEqual(SCHOOL_WEEK.map((d) => d.day));
    for (const d of SCHOOL_WEEK4) {
      expect(weekOf(d.id)).toBe(3);
      expect(d.periods).toHaveLength(4);
      const t = d.periods.map((p) => p.time.hour * 60 + p.time.minute);
      expect(t.every((v, i) => i === 0 || v > t[i - 1])).toBe(true);
      for (const p of d.periods) expect([0, 30]).toContain(p.time.minute);
      expect(new Set(d.periods.map((p) => p.quest.kind ?? "collect")).size, d.day).toBeGreaterThanOrEqual(3);
      expect(`${d.home}${d.heart}${d.bye}${d.tease}${d.title}`).not.toMatch(/늦|뒤처|큰일|반드시|또래|빨리|꼴찌/);
    }
  });
  it("날마다 듣기 놀이 하나, 하루 끝에 끝까지 들은 말", () => {
    expect(SCHOOL_WEEK4.map((d) => d.periods.flatMap((p) => (p.quest.steps ?? []).flatMap((s) => s.play ?? [])))).toEqual(HEAR_IDS.map((id) => [id]));
    // 끝까지 들은 말은 그날 이야기에 정말로 나온다
    for (const d of SCHOOL_WEEK4) {
      const plain = (t: string) => t.replace(/[^가-힣]/g, "");
      expect(plain(JSON.stringify(d.periods)), d.day).toContain(plain(d.heard!));
    }
  });
  it("귀가 나간 이는 놀이를 마친 걸음에 귀가 돌아온다", () => {
    SCHOOL_WEEK4.slice(0, 4).forEach((d, i) => {
      const p = d.periods[3];
      const at = p.quest.steps!.findIndex((s) => s.play);
      const who = p.npcs[Number(p.quest.steps![at].to.slice(4))];
      expect(who.who).toBe(HEAR_TALK[HEAR_IDS[i]].who);
      expect(who.bare, d.day).toBe(at + 1);
    });
  });
  it("실마리: 월·화·수·목 끝에 돌아온 귀가 톡 소리를 듣고, 금요일에 까닭을 안다", () => {
    for (const d of SCHOOL_WEEK4.slice(0, 4)) expect(d.periods[3].quest.done.some((l) => l.text.includes("톡")), d.day).toBe(true);
    expect(SCHOOL_WEEK4[4].periods.map((p) => p.bare ?? 0)).toEqual([99, 3, 0, 0]);
  });
  it("날마다 방울이 하나씩 늘고, 금요일 끝에 톡톡이가 있다", () => {
    const size = (d: number, after: boolean) => {
      const st = periodStage(SCHOOL_WEEK4[d], 3);
      return (after ? afterHearing(st, d) : st).solids.find((q) => q.x === -5.6 && q.z === 5.4)!.parts!.length;
    };
    [0, 1, 2, 3].forEach((d) => expect(size(d, true)).toBe(size(d + 1, false)));
    expect(size(4, true)).toBeGreaterThan(size(4, false));
    expect(afterHearing(periodStage(SCHOOL_WEEK4[4], 3), 4).things.find((t) => t.id === "nest")!.label).toBe("톡톡이");
  });
});

describe.each(HEAR_GAMES.map((g) => [g.title, g] as const))("듣기 놀이 %s", (_, g) => {
  const talk = HEAR_TALK[g.id as (typeof HEAR_IDS)[number]];
  it("네 걸음, 짧은 말, 보호자 한마디", () => {
    expect(g.steps).toHaveLength(4);
    for (const s of g.steps) {
      expect(s.say.length, s.say).toBeLessThanOrEqual(48);
      expect(s.praise.length, s.praise).toBeLessThanOrEqual(24);
    }
    expect(g.parentTip.length).toBeGreaterThan(20);
    expect(g.parentTip).not.toMatch(/또래|평균|늦|뒤처|반드시|발달/);
  });
  it("문제 셋: 카드 셋이 서로 다르고, 다른 카드마다 웃긴 일이 있다", () => {
    expect(talk.rounds).toHaveLength(3);
    // 답이 늘 같은 자리면 귀 대신 자리로 고르게 된다
    expect(new Set(talk.rounds.map((r) => r.answer)).size).toBe(3);
    for (const r of talk.rounds) {
      expect(new Set(r.cards.map((c) => c.name)).size).toBe(3);
      expect(new Set(r.cards.map((c) => c.emoji)).size).toBe(3);
      r.cards.forEach((c, i) => {
        expect(Boolean(c.oops), c.name).toBe(i !== r.answer);
        expect(c.oops ?? "").not.toMatch(/틀렸|아니야, |땡!|못했|바보/);
        expect((c.oops ?? "").length).toBeLessThanOrEqual(28);
      });
      expect(r.yes.length).toBeLessThanOrEqual(20);
    }
  });
  it("차례 놀이는 화면에 놓인 차례와 다르게 들려준다", () => {
    const { seq, items, say } = talk.order;
    expect(items).toHaveLength(3);
    expect(new Set(seq).size).toBe(3);
    if (g.id !== "hear-size") expect(seq).not.toEqual([0, 1, 2]);
    expect(say.length).toBeLessThanOrEqual(30);
  });
});
