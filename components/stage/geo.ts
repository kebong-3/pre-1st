/** 모양 목록(Part[])을 색 입힌 한 덩어리 그물로 합친다: 물건이 많아도 그리는 횟수가 적다 */
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { Part } from "@/lib/stage";

const cache = new Map<string, THREE.BufferGeometry>();
function base(key: string, make: () => THREE.BufferGeometry) {
  if (!cache.has(key)) {
    const g = make();
    g.deleteAttribute("uv");
    cache.set(key, g.index ? g : mergeVertices(g));
  }
  return cache.get(key)!;
}

export type Built = { solid: THREE.BufferGeometry | null; glow: THREE.BufferGeometry | null };

export function buildParts(parts: Part[]): Built {
  const pos: number[][] = [[], []];
  const nor: number[][] = [[], []];
  const col: number[][] = [[], []];
  const idx: number[][] = [[], []];
  const v = new THREE.Vector3();
  const n = new THREE.Vector3();
  const e = new THREE.Euler();
  const q = new THREE.Quaternion();
  const c = new THREE.Color();
  for (const [shape, x, y, z, w, h, d, color, rx = 0, ry = 0, rz = 0] of parts) {
    const glow = color[0] === "*" ? 1 : 0;
    c.set(glow ? color.slice(1) : color);
    q.setFromEuler(e.set(rx, ry, rz, "YXZ"));
    const small = Math.min(w, h, d);
    const round = shape === "b" && small >= 0.16;
    const big = Math.max(w, h, d);
    let g: THREE.BufferGeometry;
    let k = [w, h, d];
    if (shape === "s") g = big < 0.6 ? base("s0", () => new THREE.SphereGeometry(0.5, 10, 7)) : base("s1", () => new THREE.SphereGeometry(0.5, big > 6 ? 28 : 18, 13));
    else if (shape === "c") g = big < 0.5 || w < 0.3 ? base("c0", () => new THREE.CylinderGeometry(0.5, 0.5, 1, 9)) : base(w > 5 ? "c2" : "c1", () => new THREE.CylinderGeometry(0.5, 0.5, 1, w > 5 ? 44 : 22));
    else if (shape === "k") g = base("k", () => new THREE.ConeGeometry(0.5, 1, 18));
    else if (shape === "t") {
      if (w > 2.5) {
        g = base(`t${w.toFixed(2)}`, () => new THREE.TorusGeometry(w / 2 - 0.17, 0.17, 8, 48));
        k = [1, h / w, 1];
      } else g = base("t", () => new THREE.TorusGeometry(0.41, 0.09, 9, 22));
    } else if (round) {
      g = base("b", () => new RoundedBoxGeometry(2, 2, 2, 1, 1));
      k = [1, 1, 1];
    } else g = base("h", () => new THREE.BoxGeometry(1, 1, 1));
    const P = g.attributes.position;
    const N = g.attributes.normal;
    const at = pos[glow].length / 3;
    const r = Math.min(0.12, small * 0.32);
    for (let i = 0; i < P.count; i++) {
      n.fromBufferAttribute(N, i);
      v.fromBufferAttribute(P, i);
      if (round) v.set(Math.sign(v.x) * (w / 2 - r) + v.x * r, Math.sign(v.y) * (h / 2 - r) + v.y * r, Math.sign(v.z) * (d / 2 - r) + v.z * r);
      else {
        v.set(v.x * k[0], v.y * k[1], v.z * k[2]);
        n.set(n.x / k[0], n.y / k[1], n.z / k[2]).normalize();
      }
      v.applyQuaternion(q);
      n.applyQuaternion(q);
      pos[glow].push(v.x + x, v.y + y, v.z + z);
      nor[glow].push(n.x, n.y, n.z);
      col[glow].push(c.r, c.g, c.b);
    }
    const I = g.index!;
    for (let i = 0; i < I.count; i++) idx[glow].push(I.getX(i) + at);
  }
  const out = [0, 1].map((k) => {
    if (!pos[k].length) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos[k], 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(nor[k], 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(col[k], 3));
    g.setIndex(idx[k]);
    return g;
  });
  return { solid: out[0], glow: out[1] };
}
