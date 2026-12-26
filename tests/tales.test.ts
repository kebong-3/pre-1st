import { describe, expect, it } from "vitest";
import { arrowTo, bringsTo, doAct, kindOf, lineSpot, progressOf, startSimulation, tick, totalOf, walkToSpot } from "@/components/stage/sim";
import { LAND_IDS, nextTale, STAR_LANDS, starsFound, TALES, taleId, talesDone } from "@/lib/land-stars";
import type { Stage } from "@/lib/stage";
import { landStage } from "@/lib/stage-lands";
import { taleInfo, taleStage } from "@/lib/stage-tales";

/** 화살표만 따라가는 자동 조종으로 이야기를 끝까지 해 본다. 높은 곳은 위(폴짝 시험)에서 따로 본다 */
function playTale(st: Stage): { done: boolean; sec: number; events: string[] } {
  const s = startSimulation(st);
  const events: string[] = [];
  let sec = 0;
  let aim = 0;
  while (s.quest === "on" && sec < 400) {
    const k = kindOf(st);
    const target = k === "steps" ? st.quest.steps![s.step].to : s.carry >= 0 ? st.quest.items[s.carry].to! : bringsTo(s, st.quest.to) ? st.quest.to : null;
    if (s.mode !== "walk") s.jump = true;
    else if (k === "chase" && !target) {
      // 손가락으로 끌어 쫓아가듯 곧장 달린다(걸리면 폴짝)
      const to = arrowTo(s)!;
      const d = Math.hypot(to[0] - s.b.x, to[2] - s.b.z) || 1;
      s.input = { x: (to[0] - s.b.x) / d, z: (to[2] - s.b.z) / d };
      if (Math.floor(sec) !== Math.floor(sec - 1 / 30)) s.jump = true;
    } else if (sec >= aim) {
      s.input = { x: 0, z: 0 };
      aim = sec + 12;
      const to = arrowTo(s)!;
      if (!target && to[1] > 1.2) Object.assign(s.b, { x: to[0], y: to[1] - 0.6, z: to[2], vy: 0 });
      else if (target && to[1] > 1.2) {
        Object.assign(s.b, { x: to[0], y: to[1], z: to[2] + 0.9, vy: 0, ground: true });
        doAct(s, target);
      }
      else walkToSpot(s, [to[0], to[2]], target);
    }
    const before = progressOf(s);
    for (const e of tick(s, 1 / 30)) events.push(e.t);
    if (progressOf(s) !== before || (s.carry >= 0 && !target)) aim = 0;
    sec += 1 / 30;
  }
  return { done: s.quest === "done" && progressOf(s) === totalOf(st), sec, events };
}

describe("이야기 열여덟 편", () => {
  const tales = LAND_IDS.flatMap((id) => Array.from({ length: TALES }, (_, n) => [taleId(id, n), taleStage(id, n)] as const)).filter(([, st]) => !st.pitch);
  it.each(tales)("%s: 화살표를 따라가면 끝까지 간다", (_, st) => {
    const r = playTale(st);
    expect(r.done, `${Math.round(r.sec)}초`).toBe(true);
  });
  it("나라마다 세 편이고 이름·마음·집에서 할 일이 모두 다르다", () => {
    const all = LAND_IDS.flatMap((id) => Array.from({ length: TALES }, (_, n) => taleInfo(id, n)));
    expect(new Set(all.map((t) => t.title)).size).toBe(18);
    expect(new Set(all.map((t) => t.heart)).size).toBe(18);
    for (const t of all) expect(t.home).not.toMatch(/늦|뒤처|큰일|반드시|또래/);
  });
  it("예전에 다녀온 나라는 첫 별로 쳐 주고, 다음 이야기를 권한다", () => {
    expect(STAR_LANDS.length).toBe(18);
    expect(talesDone(["land-park"], "park")).toEqual([true, false, false]);
    expect(nextTale(["land-park"], "park")).toBe(1);
    expect(starsFound(["land-park", "land-sea-3", "land-all", "opening"])).toBe(2);
  });
});

describe("찻길과 줄 서기", () => {
  it("빨간불에는 선 앞에서 기다리고, 초록불에 건너며, 건너는 동안 차가 건널목에 없다", () => {
    const s = startSimulation(landStage("campus"));
    Object.assign(s.b, { x: 0, z: 18.6 });
    s.lamp = { green: false, left: 5, said: -99 };
    const seen = new Set<string>();
    for (let i = 0; i < 30 * 3; i++) {
      s.input = { x: 0, z: -1 };
      tick(s, 1 / 30).forEach((e) => seen.add(e.t));
    }
    expect(s.b.z).toBeGreaterThan(17.6);
    expect(seen.has("wait")).toBe(true);
    for (let i = 0; i < 30 * 40; i++) {
      // 아주 천천히, 가다 서다 하며 건넌다
      s.input = { x: 0, z: i % 60 < 12 ? -1 : 0 };
      tick(s, 1 / 30).forEach((e) => seen.add(e.t));
      if (Math.abs(s.b.z - 15) < 2.6) {
        expect(s.lamp.green).toBe(true);
        for (const c of s.cars) expect(Math.abs(c.x)).toBeGreaterThan(3.5);
      }
    }
    expect(seen.has("green")).toBe(true);
    expect(s.b.z).toBeLessThan(12);
  });
  it("만난 친구들은 내가 지나온 길로 차례차례 따라온다", () => {
    const s = startSimulation(taleStage("park", 1));
    s.input = { x: 1, z: 0 };
    for (let i = 0; i < 60; i++) tick(s, 1 / 30);
    const d = [0, 1, 2].map((k) => Math.hypot(lineSpot(s, k)[0] - s.b.x, lineSpot(s, k)[2] - s.b.z));
    expect(d[0]).toBeGreaterThan(0.8);
    expect(d[1]).toBeGreaterThan(d[0] + 0.5);
    expect(d[2]).toBeGreaterThan(d[1] + 0.5);
  });
  it("다른 주인에게 주려 하면 물건은 그대로, 다정하게 알려 준다", () => {
    const s = startSimulation(taleStage("sea", 2));
    s.carry = 0;
    s.picked.add("o0");
    expect(doAct(s, "octopus")).toEqual([{ t: "wrong", i: 0 }]);
    expect(s.carry).toBe(0);
    expect(doAct(s, "shell")[0]).toEqual({ t: "give", i: 0, left: 3 });
  });
});
