import { startSimulation, tick } from "@/components/stage/sim";
import { allSolids, inBounds, wallAt, type Stage } from "@/lib/stage";

const CELL = 0.4;
/** 걸어서 안 닿는 빈칸 무리를 찾고, 무리마다 끌기·폴짝으로 나와 본다(tests/traps.test.ts와 같은 방식) */
export function traps(st: Stage): string[] {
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
