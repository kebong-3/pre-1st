/** 걸어 다니는 공간의 한 프레임. 화면(리액트)과 떨어져 있어 테스트할 수 있다 */
import { allSolids, inBounds, moveBody, pathAt, reachOf, route, shoot, solidAt, standOf, startBall, startBody, stepSoccer, wallAt, type BallState, type Body, type Solid, type Stage, type Thing } from "@/lib/stage";

export type Mode = "walk" | "ride" | "sit" | "swing";
export type Ev =
  | { t: "jump" | "bounce" | "land" | "trick" | "pump" | "off" | "touch" | "save" | "arrive" }
  | { t: "goal"; n: number }
  | { t: "near"; id: string | null }
  | { t: "pick"; i: number; left: number }
  | { t: "act"; thing: Thing }
  | { t: "talk"; npc: number }
  | { t: "exit" }
  | { t: "take"; i: number }
  | { t: "give"; i: number; left: number }
  | { t: "wrong"; i: number }
  | { t: "step"; i: number }
  | { t: "wait" }
  | { t: "green" }
  | { t: "questdone" }
  | { t: "zone"; i: number };

/** 도망 다니는 것(chase)의 지금 */
type Runner = { x: number; y: number; z: number; a: number; tire: number; hop: number };
export type Car = { x: number; dir: 1 | -1 };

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
  /** 걸려서 길을 다시 찾은 횟수 */
  retry: number;
  /** 모을 것들의 지금 자리 */
  at: Runner[];
  /** 들고 있는 물건 번호(-1이면 빈손), 다 건네준 물건 */
  carry: number;
  given: Set<string>;
  step: number;
  /** 지나온 자리(친구들이 이 길로 따라온다) */
  trail: [number, number, number][];
  lamp: { green: boolean; left: number; said: number };
  cars: Car[];
  /** 지금 있는 구역 번호(-1이면 아직) */
  zone: number;
};

export const GOALS = 5;

export function startSimulation(st: Stage): Sim {
  return { st, solids: allSolids(st), b: startBody(st), t: 0, input: { x: 0, z: 0 }, jump: false, path: [], goal: null, mode: "walk", seat: null, near: null, picked: new Set(), quest: "on", poke: new Map(), ball: st.pitch ? startBall(st.pitch) : null, keeperZ: 0, goals: 0, resetAt: 0, paused: false, dark: false, spin: 0, slow: 0,
    retry: 0,
    at: st.quest.items.map((i, k) => ({ x: i.x, y: i.y, z: i.z, a: k * 2.1, tire: 0, hop: 0 })), carry: -1, given: new Set(), step: 0, trail: [[st.start[0], 0, st.start[1]]],
    lamp: { green: false, left: 4, said: -99 }, cars: [{ x: -14, dir: 1 }, { x: 12, dir: 1 }, { x: -6, dir: -1 }, { x: 20, dir: -1 }], zone: -1 };
}

export const kindOf = (st: Stage) => st.quest.kind ?? "collect";
/** 채울 칸 수와 지금까지 한 수 */
export const totalOf = (st: Stage) => (st.pitch ? GOALS : kindOf(st) === "steps" ? st.quest.steps!.length : st.quest.items.length);
export function progressOf(s: Sim): number {
  if (s.st.pitch) return Math.min(GOALS, s.goals);
  const k = kindOf(s.st);
  return k === "steps" ? s.step : k === "carry" ? s.given.size : s.picked.size;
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
  s.retry = 0;
}

function inReach(s: Sim, id: string): boolean {
  const p = spotOf(s, id);
  // 친구 머리 위(1.6)로 폴짝 올라가도 그 친구와 이야기할 수 있게
  if (!p || Math.abs(p.y - s.b.y) > (id.startsWith("npc:") ? 1.9 : 1.5)) return false;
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
  if (!best && s.st.mode === "room" && !s.st.noExit && s.b.z > s.st.hd - 1.25 && Math.abs(s.b.x) < 1.2) return "exit";
  return best;
}

export const allPicked = (s: Sim) => s.picked.size >= s.st.quest.items.length;
/** 지금 이곳에 건네줄 게 있는지(다 모은 것 또는 들고 있는 물건) */
export function bringsTo(s: Sim, id: string): boolean {
  if (s.quest !== "on" || s.st.pitch) return false;
  const k = kindOf(s.st);
  if (k === "steps") return false;
  if (k === "carry") return s.carry >= 0 && s.st.quest.items[s.carry].to === id;
  return s.st.quest.items.length > 0 && id === s.st.quest.to && allPicked(s);
}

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
  const kind = kindOf(s.st);
  if (bringsTo(s, id)) {
    if (kind !== "carry") {
      s.quest = "done";
      return [{ t: "questdone" }];
    }
    const i = s.carry;
    s.given.add(s.st.quest.items[i].id);
    s.carry = -1;
    const left = s.st.quest.items.length - s.given.size;
    if (!left) s.quest = "done";
    return left ? [{ t: "give", i, left }] : [{ t: "give", i, left }, { t: "questdone" }];
  }
  if (kind === "carry" && s.carry >= 0 && s.st.quest.items.some((q) => q.to === id)) return [{ t: "wrong", i: s.carry }];
  const steps: Ev[] = [];
  if (kind === "steps" && s.quest === "on" && s.st.quest.steps![s.step].to === id) {
    steps.push({ t: "step", i: s.step });
    s.step++;
    if (s.step >= s.st.quest.steps!.length) {
      s.quest = "done";
      steps.push({ t: "questdone" });
    }
  }
  if (id.startsWith("npc:")) return steps.length ? steps : [{ t: "talk", npc: Number(id.slice(4)) }];
  const thing = s.st.things.find((g) => g.id === id)!;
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
  return [{ t: "act", thing }, ...steps];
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

/** 도망가는 것들: 다가가면 달아나고, 한참 달리면 헥헥 쉰다(그때 꼭 잡힌다) */
function runAway(s: Sim, dt: number): void {
  s.st.quest.items.forEach((it, i) => {
    if (s.picked.has(it.id)) return;
    const r = s.at[i];
    const dx = r.x - s.b.x;
    const dz = r.z - s.b.z;
    const d = Math.hypot(dx, dz) || 1;
    if (r.tire < 0) {
      r.tire = Math.min(0, r.tire + dt);
      r.y = it.y;
      return;
    }
    const scared = d < 4.6;
    if (scared) {
      r.a = Math.atan2(dx, dz) + Math.sin(s.t * 2.3 + i * 2) * 0.7;
      r.tire += dt;
      if (r.tire > 2.2) {
        r.tire = -2.4;
        return;
      }
    } else {
      r.tire = Math.max(0, r.tire - dt * 0.5);
      if (Math.hypot(r.x - it.x, r.z - it.z) > 7) r.a = Math.atan2(it.x - r.x, it.z - r.z);
      else r.a += Math.sin(s.t * 0.9 + i * 3) * dt * 1.6;
    }
    const v = (scared ? 4.3 : 1.1) * dt;
    const free = (x: number, z: number) => inBounds(s.st, x, z) && !wallAt(s.solids, x, z, 0, s.t);
    for (const turn of [0, 0.9, -0.9, 1.8, -1.8, 3.1]) {
      const x = r.x + Math.sin(r.a + turn) * v;
      const z = r.z + Math.cos(r.a + turn) * v;
      if (!free(x, z)) continue;
      r.x = x;
      r.z = z;
      r.a += turn;
      break;
    }
    r.hop += dt * (scared ? 13 : 5);
    r.y = it.y + Math.abs(Math.sin(r.hop)) * (scared ? 0.7 : 0.25);
  });
}

/** 길을 건널 때 차가 서는 거리 */
const CROSS = 5.5;
/** 신호등과 차. 건너는 중이면 초록불이 바뀌지 않는다 */
function traffic(s: Sim, dt: number, ev: Ev[]): void {
  const L = s.st.light!;
  const on = Math.abs(s.b.z - L.z) < L.hd + 0.3;
  s.lamp.left -= dt;
  const clearing = !s.lamp.green && s.lamp.left <= 0;
  for (const c of s.cars) {
    const ahead = -c.x * c.dir; // 건널목까지 남은 거리(지나갔으면 음수)
    if ((s.lamp.green || clearing) && ahead > CROSS && ahead < CROSS + 1.2) continue;
    c.x += c.dir * dt * 8;
    if (c.x * c.dir > 26) c.x = -26 * c.dir;
  }
  if (s.lamp.left > 0) return;
  if (s.lamp.green) {
    if (on) s.lamp.left = 1;
    else s.lamp = { ...s.lamp, green: false, left: 6 };
  } else if (s.cars.every((c) => Math.abs(c.x) > CROSS - 0.6)) {
    s.lamp = { ...s.lamp, green: true, left: 12 };
    if (Math.abs(s.b.z - L.z) < L.hd + 5) ev.push({ t: "green" });
  }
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
  if (s.st.zones) {
    const i = s.st.zones.findIndex((q) => s.b.x >= q.x0 && s.b.x <= q.x1 && s.b.z >= q.z0 && s.b.z <= q.z1);
    if (i >= 0 && i !== s.zone) {
      s.zone = i;
      ev.push({ t: "zone", i });
    }
  }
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
  const kind = kindOf(s.st);
  if (s.st.light) traffic(s, dt, ev);
  if (kind === "chase" && s.quest === "on") runAway(s, dt);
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
    if (s.st.light) {
      const L = s.st.light;
      const on = (z: number) => Math.abs(z - L.z) < L.hd;
      if (!s.lamp.green && on(b.z) && !on(bz)) {
        // 빨간불: 노란 선 앞에서 멈춰 기다린다(가던 길은 그대로 두었다가 초록불에 이어 간다)
        b.z = bz;
        b.fz = 0;
        b.moving = false;
        s.slow = -1;
        if (s.t - s.lamp.said > 7) {
          s.lamp.said = s.t;
          ev.push({ t: "wait" });
        }
      }
    }
    const last = s.trail[s.trail.length - 1];
    if (Math.hypot(b.x - last[0], b.y - last[1], b.z - last[2]) > 0.3) {
      s.trail.push([b.x, b.y, b.z]);
      if (s.trail.length > 60) s.trail.shift();
    }
    if (e) ev.push({ t: e });
    if (e === "bounce") s.spin = 1;
    if (s.path.length) {
      // 무언가에 걸리면 그 자리에서 길을 다시 찾고, 두 번 더 걸리면 그만 걷는다
      s.slow = Math.hypot(b.x - bx, b.z - bz) < 0.01 ? s.slow + dt : 0;
      if (s.slow > 0.4) {
        s.slow = 0;
        s.path = s.retry++ < 2 ? route(s.st, s.solids, [b.x, b.z], s.path[s.path.length - 1], b.y) : [];
      }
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
      if (s.picked.has(it.id) || (kind === "carry" && s.carry >= 0)) return;
      const p = s.at[i];
      if (Math.hypot(p.x - b.x, p.z - b.z) > (it.who ? 1.5 : 1.15) || Math.abs(p.y - b.y - 0.6) > 1.5) return;
      s.picked.add(it.id);
      if (kind === "carry") {
        s.carry = i;
        ev.push({ t: "take", i });
        return;
      }
      const left = s.st.quest.items.length - s.picked.size;
      ev.push({ t: "pick", i, left });
    });
  }
}

/** 화살표가 가리킬 곳: 가장 가까운 남은 물건, 다 모았으면 가져다줄 곳, 축구는 공 */
export function arrowTo(s: Sim): [number, number, number] | null {
  if (s.quest !== "on") return null;
  if (s.ball) return s.resetAt ? null : [s.ball.x, s.ball.y, s.ball.z];
  let best: [number, number, number] | null = null;
  let bd = Infinity;
  const kind = kindOf(s.st);
  if (kind !== "steps" && s.carry < 0)
    s.st.quest.items.forEach((it, i) => {
      if (s.picked.has(it.id)) return;
      const r = s.at[i];
      const d = Math.hypot(r.x - s.b.x, r.z - s.b.z);
      if (d < bd) [bd, best] = [d, [r.x, r.y, r.z]];
    });
  if (best) return best;
  const p = spotOf(s, kind === "steps" ? s.st.quest.steps![s.step].to : s.carry >= 0 ? s.st.quest.items[s.carry].to! : s.st.quest.to);
  return p ? [p.x, p.y, p.z] : null;
}

/** k번째로 만난 친구가 줄에서 설 자리 */
export function lineSpot(s: Sim, k: number): [number, number, number] {
  return s.trail[Math.max(0, s.trail.length - 1 - (k + 1) * 4)];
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
      // 머리 위에 뜬 보는 바로 위·아래로 지나가도 화면을 크게 가린다
      const over = (q.y0 ?? 0) > 2;
      if (py > q.top + c.dy + (over ? 1.4 : 0) || py < (q.y0 ?? 0) + c.dy - (over ? 1 : 0)) continue;
      if (q.r !== undefined ? Math.hypot(px - c.x, pz - c.z) < q.r : Math.abs(px - c.x) < q.hw! && Math.abs(pz - c.z) < q.hd!) return true;
    }
  }
  return false;
}
