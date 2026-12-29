/**
 * 놀이터 친구들(콩이·사각이·매콤이)이 노는 규칙. 그리기는 components/village/PalYard.
 * 평소에는 저마다 다르게 놀고, 같이 놀자고 하면 잡기·무궁화 꽃·차례차례 미끄럼이 열린다.
 * 이기고 지는 것이 없다: 친구는 점점 숨이 차서 꼭 잡히고, 들켜도 웃고 이어 간다.
 */
import { BIG, blocked, dist, findPath, lineClear, off, PLAYGROUND, YARD, type Vec2 } from "./village";

export type PalId = "kongi" | "sagak" | "maekom";
export const PAL_IDS: PalId[] = ["kongi", "sagak", "maekom"];
export type PalGame = "tag" | "freeze" | "turns";
export type P3 = [number, number, number];

/** 놀이터 안에서 서 있을 수 있는 자리들(기구에서 조금 떨어진 곳) */
export const PAL_SPOTS: Vec2[] = (() => {
  const out: Vec2[] = [];
  for (let x = -9.6; x <= 9.6; x += 1.2)
    for (let z = -9.6; z <= 9.6; z += 1.2) {
      if (Math.hypot(x, z) > YARD.r - 1.2) continue;
      const p = off(YARD.pos, x, z);
      if (!blocked(p[0], p[1], 0.35)) out.push(p);
    }
  return out;
})();
const nearestSpot = (p: Vec2, list = PAL_SPOTS): Vec2 => list.reduce((a, b) => (dist(b, p) < dist(a, p) ? b : a));
const v = (x: number, z: number): Vec2 => off(PLAYGROUND, x, z);

/** 사각이가 모래성을 쌓는 자리 */
export const SAND: Vec2 = nearestSpot(v(0.4, 6.4));
/** 무궁화 꽃: 술래가 서는 곳과 출발하는 곳(사이가 트여 있다) */
export const SEEK: { at: Vec2; from: Vec2 } = (() => {
  let best: { at: Vec2; from: Vec2 } = { at: PAL_SPOTS[0], from: PAL_SPOTS[1] };
  let far = 0;
  // 분수·볼풀을 가로지르면 붕 떠서 "얼음"을 할 수 없다
  const calm = (p: Vec2) => BIG.jets.every(([x, z]) => dist(p, v(x, z)) > 1.3) && dist(p, v(...BIG.balls)) > 3;
  const spots = PAL_SPOTS.filter(calm);
  for (const a of spots)
    for (const b of spots) {
      const d = dist(a, b);
      // 술래는 위쪽, 출발은 아래쪽(화면에서 앞으로 걸어간다)
      if (d <= far || d > 10 || b[1] - a[1] < d * 0.6) continue;
      const side = (dx: number) => lineClear(off(a, dx, 0), off(b, dx, 0)) && !blocked(...off(b, dx, 0));
      if (![0.25, 0.5, 0.75].every((k) => calm([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]))) continue;
      if (!lineClear(a, b) || !side(1.5) || !side(-1.5)) continue;
      far = d;
      best = { at: a, from: b };
    }
  return best;
})();
/** 용 미끄럼틀 줄 서는 곳: 계단 앞부터 뒤로 */
export const LINE: Vec2[] = (() => {
  const first = v(-6, -3.4);
  const picked: Vec2[] = [];
  for (const want of [first, off(first, 1.5, 0.5), off(first, 3, 0.9), off(first, 4.5, 1.2)]) picked.push(nearestSpot(want, PAL_SPOTS.filter((p) => picked.every((q) => dist(p, q) > 1.1))));
  return picked;
})();
/** 계단을 올라 용의 등을 타고 내려오는 길 */
const TOP = 3.2;
const RIDE: P3[] = [
  [v(-6, -4.4)[0], 0, v(-6, -4.4)[1]],
  [v(-6, -9.8)[0], TOP, v(-6, -9.8)[1]],
  [v(-4.9, BIG.tower[1])[0], TOP, v(-4.9, BIG.tower[1])[1]],
];
const SLIDE_END: P3 = [v(3.2, BIG.tower[1])[0], 0, v(3.2, BIG.tower[1])[1]];

export type Pal = {
  id: PalId;
  x: number;
  y: number;
  z: number;
  ry: number;
  moving: boolean;
  route: P3[];
  speed: number;
  /** 다음 길을 찾을 때까지(초) */
  wait: number;
  caught: boolean;
  /** 넘어져 데굴데굴(1 → 0) */
  roll: number;
  /** 폴짝(1 → 0) */
  hop: number;
  sliding: boolean;
};
export type PalEv =
  | { t: "say"; who: PalId; text: string }
  | { t: "caught"; who: PalId; left: number }
  | { t: "swap" }
  | { t: "sing" }
  | { t: "look" }
  | { t: "seen" }
  | { t: "tumble"; who: PalId }
  | { t: "whee"; who: PalId }
  | { t: "yourturn" }
  | { t: "won"; game: PalGame };

export type PalSim = {
  t: number;
  pals: Record<PalId, Pal>;
  game: PalGame | null;
  /** 놀이 안의 대목: 잡기 chase→flee, 무궁화 ready→sing→look, 미끄럼 line→ride→mine, 끝 party */
  phase: string;
  /** 이 대목이 시작된 때 */
  since: number;
  /** 이 대목이 끝날 때(무궁화) */
  until: number;
  lookAt: Vec2;
  seen: boolean;
  order: PalId[];
  high: boolean;
  /** 사각이 모래성(0~5층) */
  sand: number;
};

const pal = (id: PalId, p: Vec2): Pal => ({ id, x: p[0], y: 0, z: p[1], ry: 0, moving: false, route: [], speed: 3, wait: 1, caught: false, roll: 0, hop: 0, sliding: false });
export const startPals = (): PalSim => ({
  t: 0,
  pals: { kongi: pal("kongi", nearestSpot(v(-3, 3))), sagak: pal("sagak", off(SAND, -1, 0)), maekom: pal("maekom", LINE[0]) },
  game: null, phase: "", since: 0, until: 0, lookAt: [0, 0], seen: false, order: [], high: false, sand: 0,
});

const posOf = (p: Pal): Vec2 => [p.x, p.z];
const flat = (path: Vec2[]): P3[] => path.map((q) => [q[0], 0, q[1]]);
function goTo(p: Pal, to: Vec2, speed: number) {
  p.speed = speed;
  p.route = dist(posOf(p), to) < 0.3 ? [] : p.y > 0.1 ? [[to[0], 0, to[1]]] : flat(findPath(posOf(p), to));
}
const rideNow = (p: Pal) => {
  p.route = [...RIDE.map((q): P3 => [...q]), [...SLIDE_END]];
  p.speed = 3.6;
};

export type Me = { pos: Vec2; y: number };

export function beginPals(s: PalSim, game: PalGame, order: PalId[] = ["maekom", "sagak", "kongi"]): void {
  s.game = game;
  s.since = s.t;
  s.seen = false;
  s.high = false;
  for (const p of Object.values(s.pals)) Object.assign(p, { caught: false, route: [], wait: 0, y: 0, roll: 0, sliding: false });
  if (game === "tag") s.phase = "chase";
  else if (game === "freeze") {
    s.phase = "ready";
    goTo(s.pals.sagak, SEEK.at, 5);
    goTo(s.pals.kongi, off(SEEK.from, -1.4, 0), 5);
    goTo(s.pals.maekom, off(SEEK.from, 1.4, 0), 5);
  } else {
    s.phase = "line";
    s.order = order;
    order.forEach((id, i) => goTo(s.pals[id], LINE[i], 5));
  }
}
export function stopPals(s: PalSim): void {
  s.game = null;
  s.phase = "";
  for (const p of Object.values(s.pals)) Object.assign(p, { caught: false, wait: 0.5, route: p.y > 0.1 ? p.route : [] });
}

/** 도망갈 곳: 펫에게서 멀고, 펫 쪽으로 달려가지 않는 자리 */
export function fleeSpot(p: Vec2, me: Vec2, rand: () => number): Vec2 {
  let best = PAL_SPOTS[0];
  let top = -Infinity;
  for (let i = 0; i < 14; i++) {
    const q = PAL_SPOTS[Math.floor(rand() * PAL_SPOTS.length)];
    const toward = ((q[0] - p[0]) * (me[0] - p[0]) + (q[1] - p[1]) * (me[1] - p[1])) / ((dist(p, q) || 1) * (dist(p, me) || 1));
    const score = dist(q, me) - Math.max(0, toward) * 9 - (dist(p, q) < 2 ? 4 : 0);
    if (score > top) [top, best] = [score, q];
  }
  return best;
}

/** 길을 따라 한 걸음 */
function walk(p: Pal, dt: number): void {
  let left = p.speed * dt;
  p.moving = p.route.length > 0;
  while (p.route.length && left > 0) {
    const [x, y, z] = p.route[0];
    p.sliding = p.y > 0.4 && y < p.y - 0.5;
    if (p.sliding) left *= 2.2;
    const d = Math.hypot(x - p.x, y - p.y, z - p.z);
    if (Math.hypot(x - p.x, z - p.z) > 0.05) p.ry = Math.atan2(x - p.x, z - p.z);
    if (d <= left) {
      [p.x, p.y, p.z] = [x, y, z];
      p.route.shift();
      left -= d;
    } else {
      p.x += ((x - p.x) / d) * left;
      p.y += ((y - p.y) / d) * left;
      p.z += ((z - p.z) / d) * left;
      left = 0;
    }
  }
  if (!p.route.length) p.sliding = false;
}

const enter = (s: PalSim, phase: string) => {
  s.phase = phase;
  s.since = s.t;
};
/** 끝: 펫 둘레에 모여 폴짝폴짝 */
function party(s: PalSim, ev: PalEv[], game: PalGame) {
  enter(s, "party");
  ev.push({ t: "won", game });
}

export function stepPals(s: PalSim, me: Me, raw: number, rand: () => number = Math.random): PalEv[] {
  const ev: PalEv[] = [];
  const dt = Math.min(0.1, raw);
  s.t += dt;
  const all = Object.values(s.pals);
  for (const p of all) {
    p.roll = Math.max(0, p.roll - dt / 0.9);
    p.hop = Math.max(0, p.hop - dt / 0.5);
    p.wait -= dt;
  }
  if (!s.game) free(s, ev, rand);
  else if (s.phase === "party") circle(s, me, rand);
  else if (s.game === "tag") tag(s, me, ev, rand);
  else if (s.game === "freeze") freeze(s, me, ev, rand);
  else turns(s, me, ev);
  for (const p of all) if (p.roll <= 0) walk(p, dt);
    else p.moving = false;
  return ev;
}

/* ---------- 저마다 노는 모습 ---------- */
function free(s: PalSim, ev: PalEv[], rand: () => number) {
  const { kongi, sagak, maekom } = s.pals;
  // 콩이: 쉬지 않고 뛰다가 이따금 제 발에 걸려 데굴
  if (!kongi.route.length && kongi.wait <= 0) {
    goTo(kongi, PAL_SPOTS[Math.floor(rand() * PAL_SPOTS.length)], 5.4);
    kongi.wait = 0.4;
    if (rand() < 0.25) {
      kongi.roll = 1;
      ev.push({ t: "tumble", who: "kongi" });
    }
  }
  // 사각이: 모래성 둘레를 천천히 돌며 한 층씩
  if (!sagak.route.length && sagak.wait <= 0) {
    if (dist(posOf(sagak), SAND) < 1.8) s.sand = s.sand >= 5 ? 1 : s.sand + 1;
    const a = rand() * Math.PI * 2;
    const q = off(SAND, Math.cos(a) * 1.15, Math.sin(a) * 1.15);
    goTo(sagak, blocked(...q) ? off(SAND, -1, 0) : q, 1.3);
    sagak.wait = 5 + rand() * 3;
  }
  // 매콤이: 용 미끄럼틀을 타고 또 탄다
  if (!maekom.route.length && maekom.wait <= 0) {
    if (dist(posOf(maekom), LINE[0]) < 0.6) {
      rideNow(maekom);
      ev.push({ t: "whee", who: "maekom" });
    } else goTo(maekom, LINE[0], 3.6);
    maekom.wait = 1.4;
  }
}

/* ---------- 잡기 놀이: 내가 술래 → 다 잡으면 친구들이 술래 ---------- */
export const TAG_R = 1.5;
function tag(s: PalSim, me: Me, ev: PalEv[], rand: () => number) {
  const age = s.t - s.since;
  const all = Object.values(s.pals);
  if (s.phase === "chase") {
    for (const p of all) {
      const d = dist(posOf(p), me.pos);
      if (p.caught) {
        // 잡힌 친구는 곁에서 응원
        if (d > 2.6 && p.wait <= 0) {
          goTo(p, me.y > 0.4 ? posOf(p) : me.pos, 5);
          p.wait = 0.7;
        } else if (d < 1.9) p.route = [];
        continue;
      }
      if (d < TAG_R && Math.abs(me.y - p.y) < 1.2 && age > 0.8) {
        p.caught = true;
        p.route = [];
        p.hop = 1;
        ev.push({ t: "caught", who: p.id, left: all.filter((q) => !q.caught).length });
        continue;
      }
      // 숨이 차서 점점 느려진다: 서툴러도 꼭 잡힌다
      const own = p.id === "kongi" ? 1.15 : p.id === "sagak" ? 0.72 : 0.95;
      p.speed = Math.max(1.4, (4.7 - age * 0.09) * own);
      if (p.wait <= 0 && (!p.route.length || d < 2.6)) {
        goTo(p, fleeSpot(posOf(p), me.pos, rand), p.speed);
        p.wait = 1.1;
      }
    }
    if (all.every((p) => p.caught)) {
      enter(s, "swap");
      ev.push({ t: "swap" });
    }
  } else if (s.phase === "swap") {
    if (age > 2.6) {
      enter(s, "flee");
      for (const p of all) p.wait = 0;
    }
  } else {
    // 친구들이 술래: 점점 빨라져서 꼭 잡는다(높은 데 있으면 아래에서 기다리다 끝낸다)
    for (const p of all) {
      const d = dist(posOf(p), me.pos);
      if ((d < 1.35 && me.y < 0.5) || (age > 12 && d < 3.2)) {
        for (const q of all) q.hop = 1;
        party(s, ev, "tag");
        return;
      }
      if (p.wait <= 0) {
        const near = me.y > 0.4 || blocked(...me.pos) ? nearestSpot(me.pos) : me.pos;
        goTo(p, near, Math.min(8.5, (3.6 + age * 0.35) * (p.id === "sagak" ? 0.75 : 1)));
        p.wait = 0.55;
      }
    }
  }
}

/* ---------- 무궁화 꽃이 피었습니다: 멈추기 ---------- */
function freeze(s: PalSim, me: Me, ev: PalEv[], rand: () => number) {
  const { kongi, sagak, maekom } = s.pals;
  const d = dist(me.pos, posOf(sagak));
  if (s.phase === "ready") {
    if (!sagak.route.length && dist(me.pos, SEEK.from) < 2.2) {
      sing(s, ev, rand);
    }
    return;
  }
  if (d < 1.9) {
    for (const p of [kongi, sagak, maekom]) p.hop = 1;
    party(s, ev, "freeze");
    return;
  }
  if (s.phase === "sing") {
    if (!kongi.route.length && dist(posOf(kongi), posOf(sagak)) > 2.6) stepUp(kongi, sagak, -0.9, 3.4);
    if (!maekom.route.length && dist(posOf(maekom), posOf(sagak)) > 3.4) stepUp(maekom, sagak, 1.1, 1.9);
    if (s.t >= s.until) {
      enter(s, "look");
      s.until = s.t + 2.4;
      s.lookAt = [...me.pos] as Vec2;
      s.seen = false;
      kongi.route = [];
      maekom.route = [];
      ev.push({ t: "look" });
      // 콩이는 꼭 못 멈추고 데굴
      if (rand() < 0.6) {
        kongi.roll = 1;
        ev.push({ t: "tumble", who: "kongi" });
      }
    }
    return;
  }
  // 돌아본 뒤 잠깐은 봐준다(0.5초)
  if (s.t - s.since < 0.5) s.lookAt = [...me.pos] as Vec2;
  else if (!s.seen && dist(me.pos, s.lookAt) > 0.35) {
    s.seen = true;
    ev.push({ t: "seen" });
  }
  if (s.t >= s.until) sing(s, ev, rand);
}
function sing(s: PalSim, ev: PalEv[], rand: () => number) {
  enter(s, "sing");
  s.until = s.t + 2.6 + rand() * 1.8;
  ev.push({ t: "sing" });
}
const stepUp = (p: Pal, to: Pal, dx: number, speed: number) => {
  p.speed = speed;
  p.route = [[p.x + (to.x + dx - p.x) * 0.45, 0, p.z + (to.z - p.z) * 0.3]];
};

/* ---------- 차례차례 용 미끄럼 ---------- */
function turns(s: PalSim, me: Me, ev: PalEv[]) {
  const next = s.order[0];
  if (s.phase === "line") {
    if (s.order.every((id) => !s.pals[id].route.length) && s.t - s.since > 1) enter(s, "ride");
  } else if (s.phase === "ride") {
    if (!next) {
      enter(s, "mine");
      ev.push({ t: "yourturn" });
      return;
    }
    const p = s.pals[next];
    if (!p.caught) {
      p.caught = true;
      rideNow(p);
      ev.push({ t: "whee", who: next });
    } else if (!p.route.length) {
      // 내려온 친구는 끝에서 기다려 주고, 남은 친구는 한 칸씩 앞으로
      goTo(p, nearestSpot(off([SLIDE_END[0], SLIDE_END[2]], 1.2 - s.order.length * 0.4, 1.4 + s.order.length * 0.7)), 4);
      p.caught = false;
      s.order = s.order.slice(1);
      s.order.forEach((id, i) => goTo(s.pals[id], LINE[i], 3));
    }
  } else {
    if (me.y > 2.4) s.high = true;
    if (s.high && me.y < 0.4) party(s, ev, "turns");
  }
}

function circle(s: PalSim, me: Me, rand: () => number) {
  Object.values(s.pals).forEach((p, i) => {
    const a = (i / 3) * Math.PI * 2 + 0.6;
    const q = off(me.pos, Math.cos(a) * 1.9, Math.sin(a) * 1.9);
    if (!p.route.length && p.y < 0.1 && dist(posOf(p), q) > 0.9 && p.wait <= 0 && !blocked(...q)) {
      goTo(p, q, 5);
      p.wait = 0.8;
    }
    if (!p.route.length && p.hop <= 0 && rand() < 0.06) p.hop = 1;
  });
}
