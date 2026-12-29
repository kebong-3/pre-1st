"use client";

import { Fragment, isValidElement, type ReactNode } from "react";
import * as THREE from "three";
import { Toon, toonGradient, toonLook } from "./toon";

/**
 * 조각 굽기: 움직이지 않는 <mesh> 묶음(JSX)을 색 입힌 그물 한 덩어리로 합친다.
 * 조각마다 따로 그리던 것을 한 번에 그려서 휴대폰이 가벼워진다. 생김새는 그대로다.
 * 읽을 수 있는 것: group·mesh·기본 도형·Toon·meshBasicMaterial, 그리고 훅을 쓰지 않는 컴포넌트.
 */

type Props = Record<string, unknown> & { children?: ReactNode };
type Node = { geo: THREE.BufferGeometry; at: THREE.Matrix4; color: THREE.Color; flat: boolean; line: boolean; back?: boolean };
/** 밑그림: 몸 그물과 외곽선 그물(작은 조각은 외곽선에서 뺀다) */
export type Baked = { solid: THREE.BufferGeometry; line: THREE.BufferGeometry | null };

/** 이보다 작은 조각은 외곽선을 붙이지 않는다(얼굴이 뭉개지지 않게) */
const MIN_RADIUS = 0.09;
const geoCache = new Map<string, THREE.BufferGeometry>();

function shapeOf(type: string, args: unknown[]): THREE.BufferGeometry {
  const key = `${type}${JSON.stringify(args)}`;
  let g = geoCache.get(key);
  if (!g) {
    const Make = (THREE as unknown as Record<string, new (...a: unknown[]) => THREE.BufferGeometry>)[type[0].toUpperCase() + type.slice(1)];
    if (!Make) throw new Error(`구울 수 없는 도형: ${type}`);
    g = new Make(...args);
    g.computeBoundingSphere();
    geoCache.set(key, g);
  }
  return g;
}

const num3 = (v: unknown, fill: number): [number, number, number] =>
  v instanceof THREE.Vector3 ? [v.x, v.y, v.z] : Array.isArray(v) ? [v[0] ?? fill, v[1] ?? fill, v[2] ?? fill] : typeof v === "number" ? [v, v, v] : [fill, fill, fill];

function localMatrix(p: Props) {
  const [x, y, z] = num3(p.position, 0);
  const [rx, ry, rz] = num3(p.rotation, 0);
  const [sx, sy, sz] = num3(p.scale, 1);
  const n = (k: string, d: number) => (typeof p[k] === "number" ? (p[k] as number) : d);
  return new THREE.Matrix4().compose(
    new THREE.Vector3(n("position-x", x), n("position-y", y), n("position-z", z)),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(n("rotation-x", rx), n("rotation-y", ry), n("rotation-z", rz))),
    new THREE.Vector3(sx, sy, sz),
  );
}

const elements = (n: ReactNode): { type: unknown; props: Props }[] =>
  Array.isArray(n) ? n.flatMap(elements) : isValidElement(n) ? (n.type === Fragment ? elements((n.props as Props).children) : [n as unknown as { type: unknown; props: Props }]) : [];

function walk(node: ReactNode, at: THREE.Matrix4, base: THREE.Color, out: Node[]) {
  for (const el of elements(node)) {
    const { type, props } = el;
    if (typeof type === "function") {
      walk((type as (p: Props) => ReactNode)(props), at, base, out);
      continue;
    }
    if (type !== "group" && type !== "mesh") throw new Error(`구울 수 없는 조각: ${String(type)}`);
    const m = at.clone().multiply(localMatrix(props));
    if (type === "group") {
      walk(props.children, m, base, out);
      continue;
    }
    let geo: THREE.BufferGeometry | null = null;
    let paint: { color: THREE.Color; flat: boolean; line: boolean } | null = null;
    let both = false;
    for (const c of elements(props.children)) {
      if (typeof c.type === "string" && c.type.endsWith("Geometry")) geo = shapeOf(c.type, (c.props.args as unknown[]) ?? []);
      else if (c.type === Toon || c.type === "meshBasicMaterial" || c.type === "meshToonMaterial") {
        const color = new THREE.Color((c.props.color as string) ?? "#ffffff");
        const see = c.props.transparent ? ((c.props.opacity as number) ?? 1) : 1;
        // 살짝 비치는 볼터치는 바탕색과 미리 섞는다
        if (see < 1) color.lerp(base, 1 - see);
        paint = { color, flat: c.type === "meshBasicMaterial", line: see === 1 };
        both = c.props.side === THREE.DoubleSide;
      } else if (typeof c.type === "string" && c.type !== "mesh" && c.type !== "group") throw new Error(`구울 수 없는 재질: ${c.type}`);
      else walk([c as unknown as ReactNode], m, base, out);
    }
    if (geo && paint) {
      out.push({ geo, at: m, ...paint, line: paint.line && !both });
      // 양면 조각은 안쪽 면을 하나 더
      if (both) out.push({ geo, at: m, ...paint, line: false, back: true });
    }
  }
}

const v = new THREE.Vector3();
const nm = new THREE.Matrix3();
function join(nodes: Node[], paint: boolean) {
  const count = nodes.reduce((n, o) => n + o.geo.attributes.position.count, 0);
  const pos = new Float32Array(count * 3);
  const nor = new Float32Array(count * 3);
  const col = paint ? new Float32Array(count * 3) : null;
  const flat = paint ? new Float32Array(count) : null;
  const idx: number[] = [];
  let k = 0;
  for (const o of nodes) {
    const P = o.geo.attributes.position;
    const N = o.geo.attributes.normal;
    nm.getNormalMatrix(o.at);
    for (let i = 0; i < P.count; i++) {
      const j = (k + i) * 3;
      v.fromBufferAttribute(P, i).applyMatrix4(o.at).toArray(pos, j);
      v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize().multiplyScalar(o.back ? -1 : 1).toArray(nor, j);
      if (col && flat) {
        o.color.toArray(col, j);
        flat[k + i] = o.flat ? 1 : 0;
      }
    }
    const I = o.geo.index;
    // 뒤집힌 크기(거울)는 삼각형 방향도 뒤집는다
    const flip = o.at.determinant() < 0 !== Boolean(o.back);
    const n = I ? I.count : P.count;
    for (let i = 0; i < n; i += 3) {
      const a = I ? I.getX(i) : i;
      const b = I ? I.getX(i + 1) : i + 1;
      const c = I ? I.getX(i + 2) : i + 2;
      if (flip) idx.push(k + a, k + c, k + b);
      else idx.push(k + a, k + b, k + c);
    }
    k += P.count;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
  if (col && flat) {
    g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    g.setAttribute("aFlat", new THREE.BufferAttribute(flat, 1));
  }
  g.setIndex(idx);
  g.computeBoundingSphere();
  return g;
}

/** 순수한 JSX 묶음을 굽는다. base는 비치는 조각 아래에 깔린 색 */
export function bake(node: ReactNode, base = "#ffffff"): Baked | null {
  const out: Node[] = [];
  walk(node, new THREE.Matrix4(), new THREE.Color(base), out);
  if (!out.length) return null;
  const s = new THREE.Vector3();
  const thick = out.filter((o) => o.line && o.geo.boundingSphere!.radius * Math.max(...s.setFromMatrixScale(o.at).toArray()) >= MIN_RADIUS);
  return { solid: join(out, true), line: thick.length ? join(thick, false) : null };
}

/** 이미 붙어 있는 그물들을 한 덩어리로(inv: 묶음의 역행렬) */
export function joinMeshes(list: THREE.Mesh[], inv: THREE.Matrix4) {
  return join(
    list.map((m) => ({ geo: m.geometry, at: inv.clone().multiply(m.matrixWorld), color: (m.material as THREE.MeshToonMaterial).color, flat: m.material instanceof THREE.MeshBasicMaterial, line: false })),
    true,
  );
}

const mats = new Map<number, THREE.MeshToonMaterial>();
/** 다 같이 쓰는 구운 재질 */
export function bakedMaterial(glow: number) {
  let m = mats.get(glow);
  if (!m) mats.set(glow, (m = makeBaked(glow)));
  return m;
}

/** 구운 그물의 재질: 꼭짓점 색, 은은한 제빛(glow), 빛을 받지 않는 조각(눈·코) */
export function makeBaked(glow: number) {
  const m = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: toonGradient(), emissive: "#ffffff", emissiveIntensity: glow });
  m.onBeforeCompile = (s) => {
    toonLook(s);
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute float aFlat;\nvarying float vFlat;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvFlat = aFlat;");
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying float vFlat;")
      .replace("#include <emissivemap_fragment>", "totalEmissiveRadiance *= vColor.rgb;")
      .replace("#include <opaque_fragment>", "if (vFlat > 0.5) outgoingLight = vColor.rgb;\n#include <opaque_fragment>");
  };
  m.customProgramCacheKey = () => "toon-baked-v1";
  return m;
}
