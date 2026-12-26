import { describe, expect, it } from "vitest";
import { startSimulation, tick } from "@/components/stage/sim";
import { LAND_IDS } from "@/lib/land-stars";
import { periodStage, SCHOOL_WEEK } from "@/lib/school-week";
import { allSolids, inBounds, wallAt, type Stage } from "@/lib/stage";
import { landStage } from "@/lib/stage-lands";

const CELL = 0.4;
/** 높이 튀어 벽을 넘어도 갇히지 않는지: 걸어서 안 닿는 빈칸 무리를 찾고, 무리마다 끌기·폴짝으로 나와 본다 */
function traps(st: Stage): string[] {
  const solids = allSolids(st).filter((s) => !s.move);
  const nx = Math.floor((st.hw * 2) / CELL) + 1;
  const nz = Math.floor((st.hd * 2) / CELL) + 1;
  const at = (i: number): [number, number] => [(i % nx) * CELL - st.hw, Math.floor(i / nx) * CELL - st.hd];
  const free = Array.from({ length: nx * nz }, (_, i) => inBounds(st, ...at(i)) && !wallAt(solids, ...at(i), 0, 0));
  const group = new Int32Array(nx * nz).fill(-1);
  const groups: number[][] = [];
  free.forEach((ok, i) => {
    if (!ok || group[i] >= 0) return;
    const g = groups.length;
    const list = [i];
    group[i] = g;
    for (let q = 0; q < list.length; q++)
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const x = (list[q] % nx) + dx;
        const j = x + (Math.floor(list[q] / nx) + dz) * nx;
        if (x < 0 || x >= nx || !free[j] || group[j] >= 0) continue;
        group[j] = g;
        list.push(j);
      }
    groups.push(list);
  });
  const main = groups.reduce((a, b) => (b.length > a.length ? b : a));
  const home = group[main[0]];
  const bad: string[] = [];
  for (const g of groups) {
    if (g === main) continue;
    const from = at(g[Math.floor(g.length / 2)]);
    const out = [0, 1, 2, 3, 4, 5, 6, 7].some((k) => {
      const s = startSimulation(st);
      s.quest = "done";
      Object.assign(s.b, { x: from[0], z: from[1], y: 0, ground: true });
      for (let i = 0; i < 80; i++) {
        s.input = { x: Math.sin((k * Math.PI) / 4), z: Math.cos((k * Math.PI) / 4) };
        if (i % 12 === 0) s.jump = true;
        tick(s, 1 / 20);
        const j = Math.round((s.b.x + st.hw) / CELL) + Math.round((s.b.z + st.hd) / CELL) * nx;
        if (s.b.ground && s.b.y < 0.3 && group[j] === home) return true;
      }
      return false;
    });
    if (!out) bad.push(`${from.map((v) => v.toFixed(1))} (${g.length}칸)`);
  }
  return bad;
}

/** 톡 해서 걷기의 칸(lib/stage.ts route와 같은 간격)으로 볼 때, 서 있을 수 있는데 어디로도 못 가는 자리 */
function tapTraps(st: Stage): string[] {
  const C = 0.5;
  const solids = allSolids(st).filter((s) => !s.move);
  const nx = Math.ceil((st.hw * 2) / C) + 1;
  const nz = Math.ceil((st.hd * 2) / C) + 1;
  const free = (i: number, j: number) => i >= 0 && j >= 0 && i < nx && j < nz && inBounds(st, i * C - st.hw, j * C - st.hd) && !wallAt(solids, i * C - st.hw, j * C - st.hd, 0, 0);
  const seen = new Uint8Array(nx * nz);
  const list: [number, number][] = [[Math.round((st.start[0] + st.hw) / C), Math.round((st.start[1] + st.hd) / C)]];
  seen[list[0][0] + list[0][1] * nx] = 1;
  for (let q = 0; q < list.length; q++)
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const [i, j] = [list[q][0] + dx, list[q][1] + dz];
      if (!free(i, j) || seen[i + j * nx]) continue;
      seen[i + j * nx] = 1;
      list.push([i, j]);
    }
  const bad: string[] = [];
  for (let x = -st.hw; x <= st.hw; x += 0.15)
    for (let z = -st.hd; z <= st.hd; z += 0.3) {
      if (!inBounds(st, x, z) || wallAt(solids, x, z, 0, 0)) continue;
      const i = Math.round((x + st.hw) / C);
      const j = Math.round((z + st.hd) / C);
      let ok = false;
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) ok ||= i + a >= 0 && i + a < nx && j + b >= 0 && j + b < nz && seen[i + a + (j + b) * nx] === 1;
      if (!ok) bad.push(`${x.toFixed(1)},${z.toFixed(1)}`);
    }
  return bad;
}

describe("톡 해서 걷기로도 나올 수 있다", () => {
  it.each(LAND_IDS.filter((id) => !landStage(id).pitch).map((id) => [id, landStage(id)] as const))("%s", (_, st) => expect(tapTraps(st).slice(0, 12)).toEqual([]));
});

describe("끼는 자리가 없다", () => {
  it.each(LAND_IDS.filter((id) => !landStage(id).pitch).map((id) => [id, landStage(id)] as const))("%s", (_, st) => expect(traps(st)).toEqual([]));
  it.each(SCHOOL_WEEK.flatMap((d) => d.periods.map((p, n) => [`${d.day} ${p.title}`, periodStage(d, n)] as const)))("%s", (_, st) => expect(traps(st)).toEqual([]));
});
