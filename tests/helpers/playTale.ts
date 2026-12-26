import { arrowTo, bringsTo, doAct, kindOf, progressOf, startSimulation, tick, totalOf, walkToSpot } from "@/components/stage/sim";
import type { Stage } from "@/lib/stage";

/** 화살표만 따라가는 자동 조종으로 이야기를 끝까지 해 본다. 높은 곳은 위(폴짝 시험)에서 따로 본다 */
export function playTale(st: Stage): { done: boolean; sec: number; events: string[] } {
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
