/** 걸어 다니는 공간의 한 프레임. 화면(리액트)과 떨어져 있어 테스트할 수 있다 */
import { allSolids, moveBody, pathAt, reachOf, route, shoot, solidAt, standOf, startBall, startBody, stepSoccer, type BallState, type Body, type Solid, type Stage, type Thing } from "@/lib/stage";

export type Mode = "walk" | "ride" | "sit" | "swing";
export type Ev =
  | { t: "jump" | "bounce" | "land" | "trick" | "pump" | "off" | "touch" | "save" | "arrive" }
  | { t: "goal"; n: number }
  | { t: "near"; id: string | null }
  | { t: "pick"; i: number; left: number }
  | { t: "act"; thing: Thing }
  | { t: "talk"; npc: number }
  | { t: "exit" }
  | { t: "questdone" };

export type Sim = {
  st: Stage;
  solids: Solid[];
  b: Body;
  t: number;
  input: { x: number; z: number };
  jump: boolean;
  path: [number, number][];
  goal: string | null;
  mode: Mode;
  seat: { thing: Thing; at: number; amp: number; a: number } | null;
  near: string | null;
  picked: Set<string>;
  quest: "on" | "done";
  poke: Map<string, number>;
  ball: BallState | null;
  keeperZ: number;
  goals: number;
  resetAt: number;
  paused: boolean;
  dark: boolean;
  spin: number;
  slow: number;
};

export const GOALS = 5;

export function startSimulation(st: Stage): Sim {
  return { st, solids: allSolids(st), b: startBody(st), t: 0, input: { x: 0, z: 0 }, jump: false, path: [], goal: null, mode: "walk", seat: null, near: null, picked: new Set(), quest: "on", poke: new Map(), ball: st.pitch ? startBall(st.pitch) : null, keeperZ: 0, goals: 0, resetAt: 0, paused: false, dark: false, spin: 0, slow: 0 };
}

/** 화면 방향(오른쪽·아래쪽)을 무대 방향으로 */
export function steer(s: Sim, right: number, down: number): void {
  s.input = s.st.east ? { x: -down, z: right } : { x: right, z: down };
}

const npcId = (i: number) => `npc:${i}`;
/** id가 가리키는 자리(물건·인물) */
export function spotOf(s: Sim, id: string): { x: number; z: number; y: number; stand: [number, number]; reach: number } | null {
  if (id.startsWith("npc:")) {
    const n = s.st.npcs[Number(id.slice(4))];
    return n ? { x: n.x, z: n.z, y: n.y ?? 0, stand: [n.x, n.z + 1.3], reach: 2 } : null;
  }
  if (id === "exit") return { x: 0, z: s.st.hd - 0.8, y: 0, stand: [0, s.st.hd - 0.8], reach: 1 };
  const g = s.st.things.find((q) => q.id === id);
  return g ? { x: g.x, z: g.z, y: g.y ?? 0, stand: standOf(g), reach: reachOf(g) } : null;
}

/** 톡 한 곳으로 걸어가기. id가 있으면 도착해서 만진다 */
export function walkToSpot(s: Sim, to: [number, number], id: string | null): void {
  if (s.mode !== "walk") return;
  const spot = id ? spotOf(s, id) : null;
  s.path = route(s.st, s.solids, [s.b.x, s.b.z], spot ? spot.stand : to, s.b.y);
  s.goal = id;
  s.slow = 0;
}

function inReach(s: Sim, id: string): boolean {
  const p = spotOf(s, id);
  if (!p || Math.abs(p.y - s.b.y) > 1.5) return false;
  return Math.min(Math.hypot(p.x - s.b.x, p.z - s.b.z), Math.hypot(p.stand[0] - s.b.x, p.stand[1] - s.b.z) + p.reach - 1) < p.reach;
}

function nearest(s: Sim): string | null {
  const ids = [...s.st.things.map((g) => g.id), ...s.st.npcs.map((_, i) => npcId(i))];
  let best: string | null = null;
  let bd = Infinity;
  for (const id of ids) {
    if (!inReach(s, id)) continue;
    const p = spotOf(s, id)!;
    const d = Math.min(Math.hypot(p.x - s.b.x, p.z - s.b.z), Math.hypot(p.stand[0] - s.b.x, p.stand[1] - s.b.z) + 0.4);
    if (d < bd) [bd, best] = [d, id];
  }
  if (!best && s.st.mode === "room" && s.b.z > s.st.hd - 1.25 && Math.abs(s.b.x) < 1.2) return "exit";
  return best;
}

export const allPicked = (s: Sim) => s.picked.size >= s.st.quest.items.length;

/** 가까운 것을 만진다(버튼·도착) */
export function doAct(s: Sim, id: string): Ev[] {
  if (s.mode !== "walk") return [];
  if (id === "exit") return [{ t: "exit" }];
  const p = spotOf(s, id);
  if (!p) return [];
  s.poke.set(id, s.t);
  if (Math.hypot(p.x - s.b.x, p.z - s.b.z) > 0.2) s.b.ry = Math.atan2(p.x - s.b.x, p.z - s.b.z);
  s.path = [];
  s.goal = null;
  if (id.startsWith("npc:")) return [{ t: "talk", npc: Number(id.slice(4)) }];
  const thing = s.st.things.find((g) => g.id === id)!;
  if (s.quest === "on" && s.st.quest.items.length && id === s.st.quest.to && allPicked(s)) {
    s.quest = "done";
    return [{ t: "questdone" }];
  }
  const a = thing.act;
  if (a.t === "sit" || a.t === "ride" || a.t === "swing") {
    s.mode = a.t;
    s.seat = { thing, at: s.t, amp: 0.4, a: 0 };
    s.near = null;
  } else if (a.t === "launch") {
    s.b.vy = a.v[1];
    s.b.fx = a.v[0];
    s.b.fz = a.v[2];
    s.b.y += 0.05;
    s.b.ground = false;
    s.spin = 1;
  } else if (a.t === "lamp") s.dark = !s.dark;
  return [{ t: "act", thing }];
}

function leave(s: Sim): void {
  const seat = s.seat!;
  s.mode = "walk";
  s.seat = null;
  const b = s.b;
  b.fx = b.fz = 0;
  if (seat.thing.act.t === "swing") {
    b.vy = 4 + seat.amp * 6;
    b.fz = 2 + seat.amp * 7;
    s.spin = 1;
  } else if (seat.thing.act.t === "sit") {
    [b.x, b.z] = standOf(seat.thing);
    b.y = seat.thing.y ?? 0;
    b.vy = 3;
  }
  b.ground = false;
}

function seated(s: Sim, ev: Ev[]): void {
  const { thing, at } = s.seat!;
  const b = s.b;
  const age = s.t - at;
  const a = thing.act;
  const steer = Math.hypot(s.input.x, s.input.z) > 0.5;
  b.moving = false;
  if (a.t === "ride") {
    const u = age / a.ride.dur;
    if (s.jump) {
      s.spin = 1;
      ev.push({ t: "trick" });
    }
    if (u >= 1) {
      [b.x, b.y, b.z] = a.ride.path.at(-1)!;
      b.vy = a.ride.pop ?? 3;
      b.fx = b.fz = 0;
      b.ground = false;
      s.mode = "walk";
      s.seat = null;
      ev.push({ t: "off" });
      return;
    }
    const e = a.ride.dur > 6 ? u : u * u * (1.6 - 0.6 * u);
    const p = pathAt(a.ride.path, e);
    const q = pathAt(a.ride.path, Math.min(1, e + 0.01));
    [b.x, b.y, b.z] = p;
    if (Math.hypot(q[0] - p[0], q[2] - p[2]) > 0.01) b.ry = Math.atan2(q[0] - p[0], q[2] - p[2]) + (a.ride.twirl ? u * Math.PI * 8 : 0);
  } else if (a.t === "swing") {
    const seat = s.seat!;
    if (s.jump) {
      seat.amp = Math.min(1.25, seat.amp + 0.17);
      ev.push({ t: "pump" });
    }
    seat.a = Math.sin(age * 2.3) * seat.amp;
    b.x = thing.x;
    b.y = (thing.y ?? 0) + 3.4 - Math.cos(seat.a) * 2.75;
    b.z = thing.z + Math.sin(seat.a) * 2.75;
    b.ry = 0;
    if (steer && age > 0.8) {
      leave(s);
      ev.push({ t: "off" });
    }
  } else if (a.t === "sit") {
    [b.x, b.y, b.z] = a.at;
    b.ry = a.ry ?? 0;
    if ((s.jump || steer) && age > 0.5) {
      leave(s);
      ev.push({ t: "off" });
    }
  }
}
/** 그네·의자에서 내리기 버튼 */
export function getOff(s: Sim): boolean {
  if (!s.seat || s.mode === "ride") return false;
  leave(s);
  return true;
}

function soccer(s: Sim, dt: number, ev: Ev[]): void {
  const p = s.st.pitch!;
  const o = s.ball!;
  if (s.resetAt) {
    o.x += o.vx * dt * 0.2;
    if (s.t > s.resetAt) {
      s.resetAt = 0;
      s.ball = startBall(p);
      // 공이 하늘에서 통! 떨어진다
      s.ball.y = 9;
      if (Math.hypot(s.ball.x - s.b.x, s.ball.z - s.b.z) < 1.5) s.ball.z += 2.5;
    }
    return;
  }
  const dizzy = s.goals === 3;
  const lim = p.goalW / 2 - 0.5;
  const want = dizzy ? Math.sin(s.t * 1.2) * lim : Math.max(-lim, Math.min(lim, (o.x > p.x ? (o.z - p.z) * 0.75 : 0) + Math.sin(s.t * 1.6) * 0.9));
  s.keeperZ += Math.max(-2.6 * dt, Math.min(2.6 * dt, want - s.keeperZ));
  if (s.jump && shoot(o, p, s.b, p.z + s.keeperZ)) {
    s.jump = false;
    ev.push({ t: "touch" });
  }
  const r = stepSoccer(o, p, s.b, p.z + s.keeperZ, dt);
  if (r === "goal") {
    s.goals++;
    s.resetAt = s.t + 2.4;
    ev.push({ t: "goal", n: s.goals });
    if (s.goals === GOALS && s.quest === "on") {
      s.quest = "done";
      ev.push({ t: "questdone" });
    }
  } else if (r === "save") ev.push({ t: "save" });
}

/** 한 프레임. dt는 초(크면 나눠서 계산) */
export function tick(s: Sim, raw: number): Ev[] {
  const ev: Ev[] = [];
  if (s.paused) {
    s.jump = false;
    return ev;
  }
  const n = Math.max(1, Math.ceil(Math.min(0.12, raw) / 0.025));
  const dt = Math.min(0.12, raw) / n;
  for (let i = 0; i < n; i++) step(s, dt, ev);
  s.spin = Math.max(0, s.spin - raw * 1.4);
  if (s.mode === "walk") {
    const near = nearest(s);
    if (near !== s.near) {
      s.near = near;
      ev.push({ t: "near", id: near });
    }
  }
  return ev;
}

function step(s: Sim, dt: number, ev: Ev[]): void {
  s.t += dt;
  const b = s.b;
  if (s.mode !== "walk") {
    seated(s, ev);
    s.jump = false;
  } else {
    let { x, z } = s.input;
    if (Math.hypot(x, z) > 0.1) {
      s.path = [];
      s.goal = null;
    } else if (s.path.length) {
      const [px, pz] = s.path[0];
      const d = Math.hypot(px - b.x, pz - b.z);
      if (d < 0.28) s.path.shift();
      else {
        const k = Math.min(1, 0.35 + d);
        x = ((px - b.x) / d) * k;
        z = ((pz - b.z) / d) * k;
      }
    }
    if (s.ball) soccer(s, dt, ev);
    const bx = b.x;
    const bz = b.z;
    const e = moveBody(b, s.st, s.solids, { x, z, jump: s.jump }, dt, s.t);
    s.jump = false;
    if (e) ev.push({ t: e });
    if (e === "bounce") s.spin = 1;
    if (s.path.length) {
      // 무언가에 걸리면 그만 걷는다
      s.slow = Math.hypot(b.x - bx, b.z - bz) < 0.01 ? s.slow + dt : 0;
      if (s.slow > 0.7) s.path = [];
    }
    if (!s.path.length && s.goal) {
      const id = s.goal;
      s.goal = null;
      if (inReach(s, id)) ev.push(...doAct(s, id));
      else ev.push({ t: "arrive" });
    }
  }
  if (s.quest === "on") {
    s.st.quest.items.forEach((it, i) => {
      if (s.picked.has(it.id) || Math.hypot(it.x - b.x, it.z - b.z) > 1.15 || Math.abs(it.y - b.y - 0.6) > 1.5) return;
      s.picked.add(it.id);
      ev.push({ t: "pick", i, left: s.st.quest.items.length - s.picked.size });
    });
  }
}

/** 화살표가 가리킬 곳: 가장 가까운 남은 물건, 다 모았으면 가져다줄 곳, 축구는 공 */
export function arrowTo(s: Sim): [number, number, number] | null {
  if (s.quest !== "on") return null;
  if (s.ball) return s.resetAt ? null : [s.ball.x, s.ball.y, s.ball.z];
  let best: [number, number, number] | null = null;
  let bd = Infinity;
  for (const it of s.st.quest.items) {
    if (s.picked.has(it.id)) continue;
    const d = Math.hypot(it.x - s.b.x, it.z - s.b.z);
    if (d < bd) [bd, best] = [d, [it.x, it.y, it.z]];
  }
  if (best) return best;
  const p = spotOf(s, s.st.quest.to);
  return p ? [p.x, p.y, p.z] : null;
}

/** 카메라와 펫 사이를 무언가 가리는지 */
export function hides(s: Sim, cam: readonly [number, number, number]): boolean {
  const { x, y, z } = s.b;
  for (let i = 2; i < 14; i++) {
    const k = i / 14;
    const px = x + cam[0] * k;
    const py = y + 0.9 + (cam[1] - 0.9) * k;
    const pz = z + cam[2] * k;
    for (const q of s.solids) {
      const c = solidAt(q, s.t);
      if (py > q.top + c.dy || py < (q.y0 ?? 0) + c.dy) continue;
      if (q.r !== undefined ? Math.hypot(px - c.x, pz - c.z) < q.r : Math.abs(px - c.x) < q.hw! && Math.abs(pz - c.z) < q.hd!) return true;
    }
  }
  return false;
}
