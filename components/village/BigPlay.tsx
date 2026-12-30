"use client";

/**
 * 큰 놀이터(3D): 폭신한 바닥, 용 미끄럼틀, 버섯 퐁퐁, 구름 승강기와 종, 볼풀, 반짝 분수.
 * 움직임 규칙은 lib/yard.ts, 여기는 그림만. 도형은 한 덩어리로 합쳐 그린다(휴대폰에서 가볍게).
 */
import { useFrame } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import Parts from "@/components/stage/Parts";
import { playSfx } from "@/lib/sfx";
import type { Part } from "@/lib/stage";
import { BIG, PLAYGROUND, STUMPS, YARD } from "@/lib/village";
import { jetOn, LIFT } from "@/lib/yard";
import { HitArea, tapper } from "./Playthings";
import { player } from "./playerState";
import { beginPlay, praisePlay } from "./playUi";
import { bellRung, climbOn } from "./yardPlay";

const RAIN = ["#FF8787", "#FFA94D", "#FFD43B", "#69DB7C", "#4DABF7", "#B197FC"];
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const [TX, TZ] = BIG.tower;
const TOP = 3.2;
const CX = YARD.pos[0] - PLAYGROUND[0];
const CZ = YARD.pos[1] - PLAYGROUND[1];

/** 폭신한 바닥: 큰 동그라미 위에 알록달록 조각과 놀이로 가는 발자국 길 */
const FLOOR: Part[] = [
  ["c", CX, 0.012, CZ, 21.2, 0.024, 21.2, "#FF922B"],
  ["c", CX, 0.018, CZ, 20.5, 0.036, 20.5, "#FFE8B5"],
  ["c", TX + 3, 0.028, TZ + 2.6, 7, 0.05, 7, "#B2F2BB"],
  ["c", BIG.mush[1][0] + 1.4, 0.03, BIG.mush[1][1], 6, 0.05, 6, "#FFC9C9"],
  ["c", BIG.jets[0][0], 0.032, BIG.jets[0][1], 4.6, 0.05, 4.6, "#A5D8FF"],
  ["c", 5.2, 0.028, -4.2, 6.2, 0.05, 6.2, "#D0BFFF"],
  ["c", 0, 0.034, -0.4, 6.6, 0.05, 6.6, "#FFD8A8"],
  ...range(9).map((i): Part => ["c", -0.6 - i * 0.72, 0.045, 3.2 - i * 0.72, 0.42, 0.05, 0.42, RAIN[i % 6]]),
];

const ANG = Math.atan2(TOP - 0.1, 7);
const LEN = Math.hypot(TOP - 0.1, 7);
const [SIN, COS] = [Math.sin(ANG), Math.cos(ANG)];
/** 미끄럼판 위의 자리: 위에서 u(0~1)만큼 내려온 곳, 판에서 h만큼 위 */
const onChute = (u: number, h: number): [number, number] => [-4.7 + u * 7 + h * SIN, TOP - u * (TOP - 0.1) + h * COS];
const DRAGON: Part[] = [
  // 무지개 계단
  ...range(10).map((i): Part => ["b", TX, (i + 1) * 0.16, -4.85 - i * 0.5, 1.6, (i + 1) * 0.32, 0.5, RAIN[i % 6]]),
  ...[-0.85, 0.85].flatMap((s): Part[] => [["b", TX + s, 2.1, -7.1, 0.08, 0.1, 5.95, "#FFFFFF", Math.atan2(TOP, 5)], ...range(4).map((i): Part => ["c", TX + s, 0.55 + i * 0.75, -5.2 - i * 1.3, 0.09, 1.3 + i * 0.2, 0.09, "#FFFFFF"])]),
  // 탑
  ["b", TX, TOP / 2 - 0.08, TZ, 2.4, TOP - 0.16, 1.8, "#51CF66"],
  ["b", TX, TOP - 0.06, TZ, 2.7, 0.14, 2.1, "#FFE066"],
  ...[-0.6, 0.6].map((s): Part => ["c", TX + s, 1.5, TZ + 0.92, 0.7, 0.06, 0.7, "#2F9E44", Math.PI / 2]),
  // 용 머리: 탑 뒤에서 고개를 내민다
  ["c", TX, TOP + 0.7, TZ - 1.15, 1, 1.8, 1, "#51CF66"],
  ["s", TX, TOP + 2, TZ - 0.95, 2.1, 1.7, 1.9, "#51CF66"],
  ["s", TX, TOP + 1.65, TZ - 0.1, 1.5, 0.95, 1.1, "#8CE99A"],
  ...[-1, 1].flatMap((s): Part[] => [
    ["s", TX + s * 0.55, TOP + 2.55, TZ - 0.35, 0.62, 0.66, 0.5, "#FFFFFF"],
    ["s", TX + s * 0.52, TOP + 2.55, TZ - 0.12, 0.3, 0.38, 0.2, "#2B2140"],
    ["s", TX + s * 0.25, TOP + 1.85, TZ + 0.42, 0.14, 0.14, 0.1, "#2F9E44"],
    ["s", TX + s * 0.78, TOP + 1.75, TZ - 0.1, 0.34, 0.22, 0.2, "#FF8FA3"],
    ["k", TX + s * 0.5, TOP + 3.05, TZ - 1.1, 0.36, 0.8, 0.36, "#FFD43B", 0, 0, -s * 0.35],
    ["b", TX + s * 1.5, TOP + 0.9, TZ - 1.2, 1.4, 0.9, 0.1, "#FFA94D", 0, 0, s * 0.45],
  ]),
  // 용의 등(긴 미끄럼판)과 비늘
  ["b", -1.2, (TOP + 0.1) / 2 - 0.1, TZ, LEN, 0.16, 1.1, "#8CE99A", 0, 0, -ANG],
  ...[-0.58, 0.58].map((s): Part => ["b", -1.2, (TOP + 0.1) / 2 + 0.06, TZ + s, LEN, 0.36, 0.12, "#40C057", 0, 0, -ANG]),
  ...range(8).map((i): Part => {
    const [x, y] = onChute(0.06 + i * 0.125, 0.36);
    return ["k", x, y, TZ - 0.6, 0.44, 0.42, 0.14, RAIN[i % 6], 0, 0, -ANG];
  }),
  ...[0.25, 0.55].flatMap((u): Part[] => {
    const [x, y] = onChute(u, -0.2);
    return [-0.4, 0.4].map((s): Part => ["c", x, y / 2, TZ + s, 0.16, y, 0.16, "#2F9E44"]);
  }),
];

const MUSH: Part[] = BIG.mush.flatMap(([x, z, top], i): Part[] => [
  ["c", x, (top - 0.2) / 2, z, 1.05, Math.max(0.2, top - 0.2), 1.05, "#FFF3DC"],
  ["s", x, top - 0.2, z, 2.05, 0.5, 2.05, ["#FF6B6B", "#FF922B", "#CC5DE8"][i]],
  ...range(6).map((k): Part => ["s", x + Math.cos(k * 1.05) * 0.62, top - 0.02, z + Math.sin(k * 1.05) * 0.62, 0.32, 0.12, 0.32, "#FFFFFF"]),
]);

const [BX, BZ] = BIG.bell;
const BELL_STAND: Part[] = [
  ["c", BX, 1.25, BZ, 1.9, 2.5, 1.9, "#91A7FF"],
  ...[0.6, 1.3, 2].map((y): Part => ["c", BX, y, BZ, 1.98, 0.16, 1.98, "#FFFFFF"]),
  ["c", BX, 2.53, BZ, 2.4, 0.14, 2.4, "#FFE066"],
  ...[-0.95, 0.95].map((s): Part => ["c", BX + s, 3.7, BZ - 0.45, 0.13, 2.3, 0.13, "#FF8787"]),
  ["b", BX, 4.85, BZ - 0.45, 2.3, 0.18, 0.2, "#FF8787"],
];
const BELL_BODY: Part[] = [
  ["h", 0, -0.75, 0, 1, 1.1, 1, "#FFD43B"],
  ["c", 0, -0.76, 0, 1.12, 0.12, 1.12, "#FAB005"],
  ["s", 0, -0.9, 0, 0.26, 0.26, 0.26, "#E8590C"],
];
const CLOUD: Part[] = [
  ["c", 0, -0.12, 0, 1.9, 0.24, 1.9, "#FFFFFF"],
  ...range(7).map((i): Part => ["s", Math.cos(i * 0.9) * 0.85, -0.14, Math.sin(i * 0.9) * 0.85, 0.85, 0.4, 0.85, i % 2 ? "#FFFFFF" : "#E7F5FF"]),
];
const [PX, PZ] = BIG.balls;
const PIT_R = 1.9;
const PIT: Part[] = [
  ["c", PX, 0.05, PZ, 3.9, 0.06, 3.9, "#74C0FC"],
  // 앞쪽은 낮게 터서 어디로든 드나든다
  ...range(20).map((i): Part => ["s", PX + Math.cos((i / 20) * 6.283) * 2.05, 0.14, PZ + Math.sin((i / 20) * 6.283) * 2.05, 0.7, 0.42, 0.7, RAIN[i % 6]]),
];

const JET_RINGS: Part[] = BIG.jets.map(([x, z], i) => ["c", x, 0.05, z, 0.95, 0.08, 0.95, RAIN[i]]);

/* ---------- 볼풀 ---------- */

const N = 110;
const m4 = new THREE.Matrix4();
function Balls() {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const sim = useRef<{ x: number; y: number; z: number; vx: number; vy: number; vz: number; r: number }[]>([]);
  const last = useRef({ x: 0, z: 0, pop: 0, fun: 0 });
  useLayoutEffect(() => {
    // 나선으로 고르게 깔고, 가운데는 두 겹
    sim.current = range(N).map((i) => {
      const a = i * 2.4;
      const d = Math.sqrt((i % 80) / 80) * (PIT_R - 0.25);
      return { x: Math.cos(a) * d, y: i < 80 ? 0.24 : 0.5, z: Math.sin(a) * d, vx: 0, vy: 0, vz: 0, r: 0.2 + (i % 3) * 0.015 };
    });
    const c = new THREE.Color();
    sim.current.forEach((b, i) => {
      mesh.current!.setMatrixAt(i, m4.makeScale(b.r, b.r, b.r).setPosition(b.x, b.y, b.z));
      mesh.current!.setColorAt(i, c.set(RAIN[i % 6]));
    });
    mesh.current!.instanceMatrix.needsUpdate = true;
    mesh.current!.instanceColor!.needsUpdate = true;
  }, []);
  useFrame((_, raw) => {
    const px = player.pos[0] - PLAYGROUND[0] - PX;
    const pz = player.pos[1] - PLAYGROUND[1] - PZ;
    const l = last.current;
    const near = !player.fly && Math.hypot(px, pz) < PIT_R + 0.7;
    const speed = Math.hypot(px - l.x, pz - l.z);
    l.x = px;
    l.z = pz;
    const awake = near || sim.current.some((b) => Math.abs(b.vy) > 0.05 || Math.hypot(b.vx, b.vz) > 0.05);
    if (!awake || !mesh.current) return;
    const dt = Math.min(raw, 0.034);
    const py = player.yard.b.y;
    let hit = 0;
    sim.current.forEach((b, i) => {
      const dx = b.x - px;
      const dz = b.z - pz;
      const d = Math.hypot(dx, dz) || 0.01;
      if (near && d < 0.75 && b.y > py - 0.2 && b.y < py + 1.3) {
        const push = (0.75 - d) * 26;
        b.vx += (dx / d) * push * dt * 8;
        b.vz += (dz / d) * push * dt * 8;
        if (speed > 0.02 && b.vy < 1) b.vy += 1.6 + (i % 5) * 0.5;
        hit++;
      }
      b.vy -= 14 * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.z += b.vz * dt;
      // 바닥(가운데가 살짝 볼록하게 쌓인다)과 둘레에서 통통
      const floor = i < 80 ? 0.24 : 0.5;
      if (b.y < floor) {
        b.y = floor;
        b.vy = Math.abs(b.vy) > 1 ? -b.vy * 0.45 : 0;
        b.vx *= 0.9;
        b.vz *= 0.9;
      }
      const e = Math.hypot(b.x, b.z);
      if (e > PIT_R - 0.2) {
        b.x *= (PIT_R - 0.2) / e;
        b.z *= (PIT_R - 0.2) / e;
        b.vx *= -0.4;
        b.vz *= -0.4;
      }
      mesh.current!.setMatrixAt(i, m4.makeScale(b.r, b.r, b.r).setPosition(b.x, b.y, b.z));
    });
    mesh.current.instanceMatrix.needsUpdate = true;
    if (hit && speed > 0.02) {
      const now = performance.now();
      if (now - l.pop > 170) {
        l.pop = now;
        playSfx("pop");
        if (l.fun === 0) beginPlay("balls");
        if (++l.fun === 24) praisePlay("balls");
      }
    }
  });
  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, N]} position={[PX, 0, PZ]} frustumCulled={false}>
      <sphereGeometry args={[1, 10, 8]} />
      <meshLambertMaterial />
    </instancedMesh>
  );
}

/* ---------- 반짝 분수 ---------- */

const DROPS = 9;
function Jets() {
  const mesh = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const c = new THREE.Color();
    for (let i = 0; i < BIG.jets.length * DROPS; i++) mesh.current!.setColorAt(i, c.set(i % 3 ? "#E7F5FF" : RAIN[Math.floor(i / DROPS)]));
    mesh.current!.instanceColor!.needsUpdate = true;
  }, []);
  useFrame(() => {
    const t = player.yard.t;
    BIG.jets.forEach(([x, z], j) => {
      const on = jetOn(t, j);
      for (let k = 0; k < DROPS; k++) {
        const u = (t * 1.5 + k / DROPS) % 1;
        const s = on ? 0.13 * (1 - u * 0.5) : 0.0001;
        const a = k * 2.4;
        m4.makeScale(s, s * 1.5, s).setPosition(x + Math.cos(a) * u * 0.42, 0.1 + 4 * u * (1.15 - u) * 1.6, z + Math.sin(a) * u * 0.42);
        mesh.current?.setMatrixAt(j * DROPS + k, m4);
      }
    });
    if (mesh.current) mesh.current.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, BIG.jets.length * DROPS]} frustumCulled={false}>
      <sphereGeometry args={[1, 7, 6]} />
      <meshBasicMaterial toneMapped={false} />
    </instancedMesh>
  );
}

/* ---------- 구름 승강기와 종 ---------- */

function LiftAndBell({ reduce }: { reduce: boolean }) {
  const cloud = useRef<THREE.Group>(null);
  const bell = useRef<THREE.Group>(null);
  useFrame(() => {
    const m = LIFT.move!;
    cloud.current?.position.setY(LIFT.top + (m.dy! * (1 - Math.cos((player.yard.t / m.period) * Math.PI * 2))) / 2);
    const s = (performance.now() - bellRung.at) / 1000;
    if (bell.current) bell.current.rotation.z = s < 4 && !reduce ? Math.sin(s * 9) * 0.7 * Math.exp(-s * 0.9) : 0;
  });
  return (
    <>
      <group ref={cloud} position={[LIFT.x, LIFT.top, LIFT.z]}>
        <Parts parts={CLOUD} />
      </group>
      <group ref={bell} position={[BX, 4.75, BZ - 0.45]}>
        <Parts parts={BELL_BODY} />
      </group>
      <HitArea pos={[BX, 2.4, BZ]} r={1.5} h={5} onTap={GO.bell} />
    </>
  );
}

const GO = {
  bigslide: tapper(() => climbOn("bigslide")),
  mush: tapper(() => climbOn("mush")),
  bell: tapper(() => climbOn("bell")),
};

/** 통나무에서 구름으로 가는 길을 알려 주는 작은 별 */
const HINTS: Part[] = STUMPS.map(([x, z, , h]) => ["s", x, h + 0.9, z, 0.16, 0.16, 0.16, "*#FFD43B"]);

export default function BigPlay({ reduce }: { reduce: boolean }) {
  const still = useMemo<Part[]>(() => [...DRAGON, ...MUSH, ...BELL_STAND, ...PIT, ...JET_RINGS, ...HINTS], []);
  return (
    <group position={[PLAYGROUND[0], 0, PLAYGROUND[1]]}>
      <Parts parts={FLOOR} shadow={false} />
      <Parts parts={still} />
      <Balls />
      <Jets />
      <LiftAndBell reduce={reduce} />
      <HitArea pos={[TX, 2.6, TZ + 1.2]} r={1.6} h={5.4} onTap={GO.bigslide} />
      <HitArea pos={[-1.6, 1, TZ]} r={1.4} h={2.4} onTap={GO.bigslide} />
      {BIG.mush.map(([x, z, top]) => (
        <HitArea key={x} pos={[x, top / 2 + 0.2, z]} r={1.15} h={top + 0.6} onTap={GO.mush} />
      ))}
    </group>
  );
}
