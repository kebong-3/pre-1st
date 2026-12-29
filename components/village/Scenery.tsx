"use client";

/**
 * 마을 풍경(움직이지 않거나 아주 조금 움직이는 것):
 * 연못·부두·등대·바다 바위·돛단배, 야자수·덤불·바위·그루터기·벤치·파라솔·모래성,
 * 과수원 울타리, 꽃잎 꽃·풀 무늬·버섯·조약돌·징검돌.
 * 많은 것은 InstancedMesh 하나로 그린다(휴대폰에서도 가볍게).
 */

import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { playSfx } from "@/lib/sfx";
import {
  blocked,
  DREAM,
  FENCES,
  inReserved,
  findPath,
  ISLAND_R,
  nearPath,
  PIER,
  POND,
  RIVER,
  SCENERY,
  seeded,
  TREES,
  type Obstacle,
  type Vec2,
} from "@/lib/village";
import { player, useVillageUi, walkTo } from "./playerState";
import { PAL } from "./seasonNow";
import Still from "./Still";
import { Toon } from "./toon";

export function onGroundTap(e: ThreeEvent<MouseEvent>) {
  if (e.delta > 12) return; // 끌기는 무시
  e.stopPropagation();
  // 단추로 빨리 가는 중에는 땅 톡으로 길을 바꾸지 않는다(두 번 톡 = 바로 도착은 TravelPill이 맡는다)
  if (player.travel?.quick && player.path.length) return;
  const to: Vec2 = [e.point.x, e.point.z];
  walkTo(findPath(player.pos, to));
  player.marker = { pos: to, at: performance.now() };
  useVillageUi.getState().markWalked();
  playSfx("click");
}

export default function Scenery({ night, reduce }: { night: boolean; reduce: boolean }) {
  return (
    <>
      <GroundPatches />
      <SteppingStones />
      <Pond night={night} reduce={reduce} />
      <Pier night={night} />
      <Lighthouse night={night} reduce={reduce} />
      <SeaRocks />
      <Sailboat reduce={reduce} />
      <Fences />
      <Props />
      {PAL.flowers && <PetalFlowers />}
      {PAL.flowers && <Mushrooms />}
    </>
  );
}

/* ---------- 땅: 풀 무늬·징검돌 ---------- */

function useInstances(ref: React.RefObject<THREE.InstancedMesh | null>, list: { p: [number, number, number]; r?: [number, number, number]; s: [number, number, number]; c?: string }[]) {
  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    const mat = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const e = new THREE.Euler();
    const col = new THREE.Color();
    list.forEach((it, i) => {
      e.set(...(it.r ?? [0, 0, 0]));
      mat.compose(new THREE.Vector3(...it.p), q.setFromEuler(e), new THREE.Vector3(...it.s));
      m.setMatrixAt(i, mat);
      if (it.c) m.setColorAt(i, col.set(it.c));
    });
    m.count = list.length;
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    m.computeBoundingSphere();
  }, [ref, list]);
}

/** 풀밭 위 연하고 진한 둥근 무늬(평평한 초록을 덜 단조롭게) */
function GroundPatches() {
  const ref = useRef<THREE.InstancedMesh>(null);
  const list = useMemo(() => {
    const rnd = seeded(41);
    const out: { p: [number, number, number]; r: [number, number, number]; s: [number, number, number]; c: string }[] = [];
    const tones = PAL.patches;
    for (let i = 0; i < 400 && out.length < 70; i++) {
      const a = rnd() * Math.PI * 2;
      const r = Math.sqrt(rnd()) * (ISLAND_R - 3);
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      if (z > RIVER.z0 - 1.2 || nearPath(x, z, 1.6)) continue;
      const s = 1.2 + rnd() * 2.6;
      out.push({ p: [x, 0.006 + (i % 5) * 0.0015, z], r: [-Math.PI / 2, 0, rnd() * 3], s: [s, s * (0.6 + rnd() * 0.5), 1], c: tones[i % tones.length] });
    }
    return out;
  }, []);
  useInstances(ref, list);
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, list.length]} receiveShadow onClick={onGroundTap}>
      <circleGeometry args={[1, 18]} />
      <Toon color="#ffffff" />
    </instancedMesh>
  );
}

/** 다리에서 부두까지 모래 위 징검돌 */
function SteppingStones() {
  const ref = useRef<THREE.InstancedMesh>(null);
  const list = useMemo(() => {
    const out: { p: [number, number, number]; s: [number, number, number]; r: [number, number, number] }[] = [];
    const a: Vec2 = [0.4, RIVER.z1 + 1.3];
    const b: Vec2 = [(PIER.x0 + PIER.x1) / 2, PIER.z0 - 0.3];
    const n = 9;
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const x = a[0] + (b[0] - a[0]) * t + Math.sin(i * 1.7) * 0.35;
      const z = a[1] + (b[1] - a[1]) * t;
      out.push({ p: [x, 0.03, z], s: [0.55 + (i % 3) * 0.08, 0.08, 0.45], r: [0, i * 0.7, 0] });
    }
    return out;
  }, []);
  useInstances(ref, list);
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, list.length]} receiveShadow onClick={onGroundTap}>
      <cylinderGeometry args={[1, 1, 1, 10]} />
      <Toon color="#E3D5C0" />
    </instancedMesh>
  );
}

/* ---------- 연못 ---------- */

function Pond({ night, reduce }: { night: boolean; reduce: boolean }) {
  const [px, pz] = POND.pos;
  const rim = useRef<THREE.InstancedMesh>(null);
  const rimList = useMemo(() => {
    const rnd = seeded(5);
    return Array.from({ length: 22 }, (_, i) => {
      const a = (i / 22) * Math.PI * 2;
      const r = POND.r + 0.25;
      const s = 0.28 + rnd() * 0.18;
      return { p: [px + Math.cos(a) * r, 0.08, pz + Math.sin(a) * r] as [number, number, number], s: [s, s * 0.7, s] as [number, number, number], c: i % 3 ? "#CED4DA" : "#ADB5BD" };
    });
  }, [px, pz]);
  useInstances(rim, rimList);
  const ripple = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (!ripple.current || reduce) return;
    const t = (clock.elapsedTime * 0.35) % 1;
    ripple.current.scale.setScalar(0.3 + t * 1.6);
    (ripple.current.material as THREE.MeshBasicMaterial).opacity = 0.5 * (1 - t);
  });
  const pads: [number, number, number][] = [
    [px + 0.9, pz - 0.6, 0.42],
    [px - 1.1, pz + 0.4, 0.36],
    [px + 0.2, pz + 1.2, 0.32],
  ];
  return (
    <group>
      <mesh position={[px, 0.02, pz]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[POND.r + 0.15, 40]} />
        <meshToonMaterial color={PAL.frozen ? (night ? "#8FA3D8" : "#D3EEF9") : night ? "#3F63C8" : "#5EC4EE"} />
      </mesh>
      <mesh position={[px, 0.025, pz]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[POND.r - 0.25, POND.r + 0.15, 40]} />
        <meshBasicMaterial color="#9EE0F7" transparent opacity={0.5} />
      </mesh>
      <mesh ref={ripple} position={[px - 0.5, 0.035, pz - 0.2]} rotation={[-Math.PI / 2, 0, 0]} visible={!PAL.frozen}>
        <ringGeometry args={[0.45, 0.5, 28]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={0.4} />
      </mesh>
      <instancedMesh ref={rim} args={[undefined, undefined, rimList.length]} castShadow>
        <dodecahedronGeometry args={[1, 0]} />
        <Toon color="#ffffff" />
      </instancedMesh>
      {PAL.frozen && <IceShine x={px} z={pz} />}
      {!PAL.frozen && pads.map(([x, z, r], i) => (
        <group key={i} position={[x, 0.05, z]} rotation={[0, i * 2.1, 0]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[r, 20, 0.4, Math.PI * 2 - 0.5]} />
            <Toon color="#5DBB63" />
          </mesh>
          {i === 1 && (
            <group position={[0.05, 0.08, 0]}>
              {[0, 1, 2, 3, 4].map((k) => (
                <mesh key={k} position={[Math.cos((k / 5) * Math.PI * 2) * 0.09, 0.04, Math.sin((k / 5) * Math.PI * 2) * 0.09]} rotation={[0.5, (k / 5) * Math.PI * 2, 0]}>
                  <sphereGeometry args={[0.09, 8, 6]} />
                  <Toon color="#FFB3C6" />
                </mesh>
              ))}
              <mesh position={[0, 0.08, 0]}>
                <sphereGeometry args={[0.06, 8, 6]} />
                <Toon color="#FFE066" />
              </mesh>
            </group>
          )}
        </group>
      ))}
      {/* 갈대 */}
      {[
        [px - POND.r - 0.2, pz - 0.9],
        [px - POND.r + 0.1, pz - 1.4],
        [px + POND.r + 0.1, pz + 0.8],
      ].map(([x, z], i) => (
        <group key={i} position={[x, 0, z]}>
          {[0, 1, 2].map((k) => (
            <group key={k} position={[k * 0.14 - 0.14, 0, (k % 2) * 0.1]} rotation={[0, 0, (k - 1) * 0.12]}>
              <mesh position={[0, 0.55, 0]}>
                <cylinderGeometry args={[0.025, 0.03, 1.1, 5]} />
                <Toon color="#6BAA5A" />
              </mesh>
              <mesh position={[0, 1.15, 0]}>
                <capsuleGeometry args={[0.05, 0.22, 3, 6]} />
                <Toon color="#9C6644" />
              </mesh>
            </group>
          ))}
        </group>
      ))}
    </group>
  );
}

/** 얼어붙은 연못 위 반짝이는 줄 */
function IceShine({ x, z }: { x: number; z: number }) {
  return (
    <group position={[x, 0.03, z]} rotation={[-Math.PI / 2, 0, 0]}>
      {[
        [-0.6, 0.3, 1.2, 0.5],
        [0.5, -0.4, 0.8, 0.5],
        [0.1, 0.9, 0.6, 0.5],
      ].map(([dx, dy, w, a], i) => (
        <mesh key={i} position={[dx, dy, 0]} rotation={[0, 0, a]}>
          <planeGeometry args={[w, 0.08]} />
          <meshBasicMaterial color="#FFFFFF" transparent opacity={0.85} />
        </mesh>
      ))}
    </group>
  );
}

/* ---------- 바다 쪽: 부두·등대·바위·돛단배 ---------- */

function Pier({ night }: { night: boolean }) {
  const { x0, x1, z0, z1 } = PIER;
  const w = x1 - x0;
  const planks = useMemo(() => {
    const out: number[] = [];
    for (let z = z0; z < z1; z += 0.42) out.push(z);
    return out;
  }, [z0, z1]);
  const ref = useRef<THREE.InstancedMesh>(null);
  const list = useMemo(() => planks.map((z, i) => ({ p: [(x0 + x1) / 2, 0.26, z + 0.2] as [number, number, number], s: [w, 0.1, 0.38] as [number, number, number], c: i % 2 ? "#C98B5A" : "#D89A66" })), [planks, w, x0, x1]);
  useInstances(ref, list);
  const posts: Vec2[] = [];
  for (let z = z0 + 1; z <= z1; z += 2.2) posts.push([x0 + 0.1, z], [x1 - 0.1, z]);
  return (
    <group>
      <instancedMesh ref={ref} args={[undefined, undefined, list.length]} receiveShadow castShadow onClick={onGroundTap}>
        <boxGeometry args={[1, 1, 1]} />
        <Toon color="#ffffff" />
      </instancedMesh>
      {posts.map(([x, z]) => (
        <mesh key={`${x}${z}`} position={[x, -0.1, z]} castShadow>
          <cylinderGeometry args={[0.11, 0.13, 1.4, 8]} />
          <Toon color="#8D5B3B" />
        </mesh>
      ))}
      {/* 끝에 작은 등과 밧줄 기둥 */}
      <group position={[x1 - 0.25, 0.3, z1 - 0.3]}>
        <mesh position={[0, 0.7, 0]} castShadow>
          <cylinderGeometry args={[0.06, 0.06, 1.4, 8]} />
          <Toon color="#5C5F7A" />
        </mesh>
        <mesh position={[0, 1.45, 0]}>
          <boxGeometry args={[0.28, 0.3, 0.28]} />
          <meshBasicMaterial color={night ? "#FFE8A3" : "#FFF9E6"} />
        </mesh>
        {night && <pointLight position={[0, 1.4, 0]} color="#FFD58A" intensity={5} distance={6} decay={2} />}
      </group>
      <mesh position={[x0 + 0.3, 0.5, z1 - 0.4]} castShadow>
        <cylinderGeometry args={[0.18, 0.2, 0.5, 10]} />
        <Toon color="#8D5B3B" />
      </mesh>
      <mesh position={[x0 + 0.3, 0.76, z1 - 0.4]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.16, 0.05, 6, 14]} />
        <Toon color="#E9D8A6" />
      </mesh>
    </group>
  );
}

const LIGHTHOUSE: Vec2 = [ISLAND_R * 0.62, ISLAND_R * 0.79];

function Lighthouse({ night, reduce }: { night: boolean; reduce: boolean }) {
  const beam = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    if (beam.current && !reduce) beam.current.rotation.y += dt * 0.6;
  });
  return (
    <group position={[LIGHTHOUSE[0], 0, LIGHTHOUSE[1]]}>
      <mesh position={[0, -0.2, 0]} scale={[2.4, 1.1, 2.2]} castShadow receiveShadow>
        <dodecahedronGeometry args={[1, 0]} />
        <Toon color="#9AA5B1" />
      </mesh>
      {[0, 1, 2, 3].map((i) => (
        <mesh key={i} position={[0, 1.1 + i * 0.9, 0]} castShadow>
          <cylinderGeometry args={[0.85 - (i + 1) * 0.08, 0.85 - i * 0.08, 0.9, 18]} />
          <Toon color={i % 2 ? "#FF6B6B" : "#FFFFFF"} />
        </mesh>
      ))}
      <mesh position={[0, 4.75, 0]}>
        <cylinderGeometry args={[0.62, 0.62, 0.2, 18]} />
        <Toon color="#495057" />
      </mesh>
      <mesh position={[0, 5.2, 0]}>
        <cylinderGeometry args={[0.42, 0.42, 0.7, 14]} />
        <meshToonMaterial color="#FFF3BF" emissive="#FFD43B" emissiveIntensity={night ? 1.2 : 0.25} />
      </mesh>
      <mesh position={[0, 5.8, 0]}>
        <coneGeometry args={[0.62, 0.6, 14]} />
        <Toon color="#FF6B6B" />
      </mesh>
      {night && (
        <group ref={beam} position={[0, 5.2, 0]}>
          <mesh position={[0, 0, 4.5]} rotation={[-Math.PI / 2, 0, 0]}>
            <coneGeometry args={[1.2, 9, 16, 1, true]} />
            <meshBasicMaterial color="#FFF3BF" transparent opacity={0.16} depthWrite={false} side={THREE.DoubleSide} fog={false} />
          </mesh>
        </group>
      )}
    </group>
  );
}

function SeaRocks() {
  const ref = useRef<THREE.InstancedMesh>(null);
  const list = useMemo(() => {
    const rnd = seeded(61);
    return Array.from({ length: 12 }, (_, i) => {
      const a = (i / 12) * Math.PI * 2 + rnd() * 0.4;
      const r = ISLAND_R + 3.5 + rnd() * 5;
      const s = 0.6 + rnd() * 1.2;
      return { p: [Math.cos(a) * r, -0.3, Math.sin(a) * r] as [number, number, number], r: [rnd(), rnd() * 3, 0] as [number, number, number], s: [s, s * 0.8, s] as [number, number, number], c: i % 2 ? "#8C99A6" : "#A3AEB9" };
    }).filter((o) => Math.hypot(o.p[0] - DREAM.pos[0], o.p[2] - DREAM.pos[1]) > DREAM.r + 4.5 && !(o.p[0] > 26 && Math.abs(o.p[2] - DREAM.pos[1]) < 3));
  }, []);
  useInstances(ref, list);
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, list.length]} castShadow>
      <dodecahedronGeometry args={[1, 0]} />
      <Toon color="#ffffff" />
    </instancedMesh>
  );
}

function Sailboat({ reduce }: { reduce: boolean }) {
  const g = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!g.current || reduce) return;
    const t = clock.elapsedTime * 0.05;
    g.current.position.set(Math.cos(t) * (ISLAND_R + 11), -0.35 + Math.sin(clock.elapsedTime * 1.4) * 0.08, Math.sin(t) * (ISLAND_R + 11));
    g.current.rotation.y = -t;
    g.current.rotation.z = Math.sin(clock.elapsedTime * 1.1) * 0.06;
  });
  return (
    <group ref={g} position={[-30, -0.35, 30]}>
      <mesh castShadow>
        <boxGeometry args={[0.9, 0.5, 2.6]} />
        <Toon color="#FFFFFF" />
      </mesh>
      <mesh position={[0, 0.3, 0]}>
        <boxGeometry args={[0.95, 0.12, 2.65]} />
        <Toon color="#4DABF7" />
      </mesh>
      <mesh position={[0, 1.6, 0]}>
        <cylinderGeometry args={[0.05, 0.05, 2.6, 6]} />
        <Toon color="#8D5B3B" />
      </mesh>
      <mesh position={[0, 1.6, 0.55]} rotation={[0, Math.PI / 2, 0]}>
        <coneGeometry args={[0.9, 2.2, 3]} />
        <Toon color="#FFF5F5" />
      </mesh>
    </group>
  );
}

/* ---------- 울타리 ---------- */

function Fences() {
  const posts = useRef<THREE.InstancedMesh>(null);
  const rails = useRef<THREE.InstancedMesh>(null);
  const { postList, railList } = useMemo(() => {
    const postList: { p: [number, number, number]; s: [number, number, number] }[] = [];
    const railList: { p: [number, number, number]; r: [number, number, number]; s: [number, number, number] }[] = [];
    for (const [a, b] of FENCES) {
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const n = Math.max(1, Math.round(len / 1.1));
      for (let i = 0; i <= n; i++) postList.push({ p: [a[0] + ((b[0] - a[0]) * i) / n, 0.42, a[1] + ((b[1] - a[1]) * i) / n], s: [1, 1, 1] });
      const ang = Math.atan2(b[0] - a[0], b[1] - a[1]);
      for (const y of [0.35, 0.65]) railList.push({ p: [(a[0] + b[0]) / 2, y, (a[1] + b[1]) / 2], r: [0, ang, 0], s: [1, 1, len] });
    }
    return { postList, railList };
  }, []);
  useInstances(posts, postList);
  useInstances(rails, railList);
  return (
    <>
      <instancedMesh ref={posts} args={[undefined, undefined, postList.length]} castShadow>
        <boxGeometry args={[0.16, 0.84, 0.16]} />
        <Toon color="#F1E3C8" />
      </instancedMesh>
      <instancedMesh ref={rails} args={[undefined, undefined, railList.length]} castShadow>
        <boxGeometry args={[0.07, 0.1, 1]} />
        <Toon color="#E5D3B3" />
      </instancedMesh>
    </>
  );
}

/* ---------- 놓인 것들: 야자수·덤불·바위·그루터기·벤치·파라솔·모래성 ---------- */

function Props() {
  const by = (k: Obstacle["kind"]) => SCENERY.filter((o) => o.kind === k);
  return (
    <group onClick={onGroundTap}>
      <Bushes list={by("bush")} />
      <Boulders list={by("boulder")} />
      <Still>
        <Stumps list={by("stump")} />
      {by("palm").map((o) => (
        <Palm key={o.id} o={o} />
      ))}
      {by("bench").map((o) => (
        <Bench key={o.id} o={o} />
      ))}
      {by("umbrella").map((o) => (
        <Umbrella key={o.id} o={o} />
      ))}
      {by("sandcastle").map((o) => (
        <Sandcastle key={o.id} o={o} />
      ))}
      </Still>
    </group>
  );
}

const BUSH_FLOWER = ["#FF8FB1", "#FFFFFF", "#FFD43B", "#B197FC"];

function Bushes({ list }: { list: Obstacle[] }) {
  const balls = useRef<THREE.InstancedMesh>(null);
  const dots = useRef<THREE.InstancedMesh>(null);
  const { ballList, dotList } = useMemo(() => {
    const ballList: { p: [number, number, number]; s: [number, number, number]; c: string }[] = [];
    const dotList: { p: [number, number, number]; s: [number, number, number]; c: string }[] = [];
    list.forEach((o, i) => {
      const s = o.scale;
      const parts: [number, number, number, number][] = [
        [0, 0.45, 0, 0.62],
        [0.45, 0.35, 0.15, 0.45],
        [-0.42, 0.33, 0.1, 0.45],
        [0.05, 0.75, -0.1, 0.42],
      ];
      parts.forEach(([x, y, z, r], k) => {
        const c = Math.cos(o.rot);
        const sn = Math.sin(o.rot);
        ballList.push({ p: [o.pos[0] + (x * c - z * sn) * s, y * s, o.pos[1] + (x * sn + z * c) * s], s: [r * s, r * s * 0.9, r * s], c: k === 3 ? PAL.bush[2] : k % 2 ? PAL.bush[1] : PAL.bush[0] });
      });
      if (i % 2 === 0 && PAL.flowers) {
        const col = BUSH_FLOWER[i % BUSH_FLOWER.length];
        for (let k = 0; k < 5; k++) {
          const a = o.rot + k * 1.3;
          dotList.push({ p: [o.pos[0] + Math.cos(a) * 0.5 * s, (0.5 + (k % 3) * 0.17) * s, o.pos[1] + Math.sin(a) * 0.5 * s + 0.12], s: [0.09, 0.09, 0.09], c: col });
        }
      }
    });
    return { ballList, dotList };
  }, [list]);
  useInstances(balls, ballList);
  useInstances(dots, dotList);
  return (
    <>
      <instancedMesh ref={balls} args={[undefined, undefined, ballList.length]} castShadow receiveShadow>
        <icosahedronGeometry args={[1, 1]} />
        <Toon color="#ffffff" />
      </instancedMesh>
      <instancedMesh ref={dots} args={[undefined, undefined, Math.max(1, dotList.length)]}>
        <sphereGeometry args={[1, 6, 5]} />
        <Toon color="#ffffff" />
      </instancedMesh>
    </>
  );
}

function Boulders({ list }: { list: Obstacle[] }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const items = useMemo(
    () =>
      list.flatMap((o, i) => [
        { p: [o.pos[0], 0.25 * o.scale, o.pos[1]] as [number, number, number], r: [0.3, o.rot, 0.1] as [number, number, number], s: [0.75 * o.scale, 0.55 * o.scale, 0.65 * o.scale] as [number, number, number], c: i % 2 ? "#B5BEC6" : "#A3AEB9" },
        { p: [o.pos[0] + 0.55 * o.scale, 0.12, o.pos[1] + 0.3] as [number, number, number], r: [0, o.rot * 2, 0] as [number, number, number], s: [0.3 * o.scale, 0.22 * o.scale, 0.3 * o.scale] as [number, number, number], c: "#C3CBD3" },
      ]),
    [list],
  );
  useInstances(ref, items);
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, Math.max(1, items.length)]} castShadow receiveShadow>
      <dodecahedronGeometry args={[1, 0]} />
      <Toon color="#ffffff" />
    </instancedMesh>
  );
}

function Stumps({ list }: { list: Obstacle[] }) {
  return (
    <>
      {list.map((o) => (
        <group key={o.id} position={[o.pos[0], 0, o.pos[1]]} scale={o.scale} rotation={[0, o.rot, 0]}>
          <mesh position={[0, 0.22, 0]} castShadow>
            <cylinderGeometry args={[0.38, 0.46, 0.44, 12]} />
            <Toon color="#A9764E" />
          </mesh>
          <mesh position={[0, 0.445, 0]}>
            <cylinderGeometry args={[0.36, 0.36, 0.02, 12]} />
            <Toon color="#E8C79B" />
          </mesh>
          <mesh position={[0, 0.455, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.16, 0.2, 16]} />
            <Toon color="#C9A06E" />
          </mesh>
        </group>
      ))}
    </>
  );
}

/** 펫이 뒤(화면 위쪽)에 있으면 반투명하게: 가려서 안 보이는 일 없게 */
function useFadeWhenBehind(pos: Vec2, halfW: number, depth: number) {
  const group = useRef<THREE.Group>(null);
  const fade = useRef(1);
  useFrame((_, dt) => {
    const [px, pz] = player.pos;
    const behind = pz < pos[1] && pz > pos[1] - depth && Math.abs(px - pos[0]) < halfW;
    const want = behind ? 0.3 : 1;
    if (Math.abs(fade.current - want) < 0.01 || !group.current) return;
    fade.current += (want - fade.current) * Math.min(1, dt * 6);
    if (Math.abs(fade.current - want) < 0.01) fade.current = want;
    const op = fade.current;
    group.current.traverse((obj) => {
      const m = (obj as THREE.Mesh).material as THREE.Material | undefined;
      if (!m) return;
      if (m.transparent !== op < 1) {
        m.transparent = op < 1;
        m.needsUpdate = true;
      }
      m.opacity = op;
      m.depthWrite = op >= 1;
    });
  });
  return group;
}

function Palm({ o }: { o: Obstacle }) {
  const segs = 6;
  const group = useFadeWhenBehind(o.pos, 2.6, 7);
  return (
    <group ref={group} position={[o.pos[0], 0, o.pos[1]]} rotation={[0, o.rot, 0]} scale={o.scale}>
      {Array.from({ length: segs }, (_, i) => (
        <mesh key={i} position={[i * i * 0.025, 0.3 + i * 0.55, 0]} rotation={[0, 0, -i * 0.05]} castShadow>
          <cylinderGeometry args={[0.17 - i * 0.012, 0.2 - i * 0.012, 0.56, 8]} />
          <Toon color={i % 2 ? "#B98552" : "#C9955F"} />
        </mesh>
      ))}
      <group position={[0.9, 3.45, 0]}>
        {Array.from({ length: 7 }, (_, i) => (
          <group key={i} rotation={[0, (i / 7) * Math.PI * 2, 0]}>
            <mesh position={[0.95, -0.25, 0]} rotation={[0, 0, -0.45]} scale={[1.2, 0.08, 0.38]} castShadow>
              <sphereGeometry args={[1, 10, 6]} />
              <Toon color={i % 2 ? "#3FAE5B" : "#52BE6B"} />
            </mesh>
          </group>
        ))}
        {[0, 2.1, 4.2].map((a) => (
          <mesh key={a} position={[Math.cos(a) * 0.22, -0.28, Math.sin(a) * 0.22]}>
            <sphereGeometry args={[0.16, 10, 8]} />
            <Toon color="#7A5230" />
          </mesh>
        ))}
      </group>
    </group>
  );
}

function Bench({ o }: { o: Obstacle }) {
  return (
    <group position={[o.pos[0], 0, o.pos[1]]} rotation={[0, o.rot, 0]}>
      <mesh position={[0, 0.48, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.8, 0.1, 0.55]} />
        <Toon color="#D89A66" />
      </mesh>
      <mesh position={[0, 0.85, -0.26]} castShadow>
        <boxGeometry args={[1.8, 0.4, 0.08]} />
        <Toon color="#C98B5A" />
      </mesh>
      {[-0.75, 0.75].map((x) => (
        <mesh key={x} position={[x, 0.24, 0]} castShadow>
          <boxGeometry args={[0.1, 0.48, 0.5]} />
          <Toon color="#5C5F7A" />
        </mesh>
      ))}
    </group>
  );
}

function Umbrella({ o }: { o: Obstacle }) {
  return (
    <group position={[o.pos[0], 0, o.pos[1]]}>
      <mesh position={[0.9, 0.02, 0.4]} rotation={[-Math.PI / 2, 0, 0.3]} receiveShadow>
        <planeGeometry args={[1.1, 2]} />
        <Toon color="#74C0FC" />
      </mesh>
      <mesh position={[0, 1.2, 0]} rotation={[0, 0, 0.1]} castShadow>
        <cylinderGeometry args={[0.05, 0.05, 2.4, 6]} />
        <Toon color="#F8F9FA" />
      </mesh>
      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
        <mesh key={i} position={[0.12, 2.35, 0]} rotation={[0, (i / 8) * Math.PI * 2, 0.1]} castShadow>
          <coneGeometry args={[1.5, 0.6, 3, 1, true, 0, Math.PI / 4]} />
          <meshToonMaterial color={i % 2 ? "#FFFFFF" : "#FF8787"} side={THREE.DoubleSide} />
        </mesh>
      ))}
    </group>
  );
}

function Sandcastle({ o }: { o: Obstacle }) {
  const sand = "#F2D38E";
  return (
    <group position={[o.pos[0], 0, o.pos[1]]}>
      <mesh position={[0, 0.25, 0]} castShadow>
        <cylinderGeometry args={[0.55, 0.65, 0.5, 10]} />
        <Toon color={sand} />
      </mesh>
      {[
        [-0.5, -0.3],
        [0.5, -0.3],
        [0, 0.5],
      ].map(([x, z], i) => (
        <group key={i} position={[x, 0, z]}>
          <mesh position={[0, 0.4, 0]} castShadow>
            <cylinderGeometry args={[0.22, 0.25, 0.8, 8]} />
            <Toon color={sand} />
          </mesh>
          <mesh position={[0, 0.95, 0]}>
            <coneGeometry args={[0.26, 0.35, 8]} />
            <Toon color="#E8C276" />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 0.85, 0]}>
        <cylinderGeometry args={[0.02, 0.02, 0.7, 4]} />
        <Toon color="#8D5B3B" />
      </mesh>
      <mesh position={[0.13, 1.1, 0]}>
        <boxGeometry args={[0.24, 0.16, 0.02]} />
        <Toon color="#FF6B8B" />
      </mesh>
    </group>
  );
}

/* ---------- 꽃잎 꽃·버섯·조약돌 ---------- */

const PETAL_COLORS = ["#FF8FB1", "#FFD43B", "#FFFFFF", "#B197FC", "#FF6B6B", "#74C0FC", "#FFA94D"];

/** 다섯 장 꽃잎을 하나의 모양으로 */
function petalGeometry() {
  const s = new THREE.Shape();
  for (let i = 0; i <= 100; i++) {
    const a = (i / 100) * Math.PI * 2;
    const r = 0.55 + 0.45 * Math.abs(Math.cos((a * 5) / 2));
    if (i) s.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    else s.moveTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  const g = new THREE.ShapeGeometry(s, 1);
  g.rotateX(-Math.PI / 2);
  return g;
}

function PetalFlowers() {
  const stems = useRef<THREE.InstancedMesh>(null);
  const heads = useRef<THREE.InstancedMesh>(null);
  const hearts = useRef<THREE.InstancedMesh>(null);
  const geo = useMemo(() => petalGeometry(), []);
  const { stemList, headList, heartList } = useMemo(() => {
    const rnd = seeded(77);
    const spots: Vec2[] = [];
    // 무리 지어 핀 꽃밭
    for (let i = 0; i < 900 && spots.length < 150; i++) {
      const a = rnd() * Math.PI * 2;
      const r = 4 + Math.sqrt(rnd()) * (ISLAND_R - 6);
      const cx = Math.cos(a) * r;
      const cz = Math.sin(a) * r;
      const n = 3 + Math.floor(rnd() * 4);
      for (let k = 0; k < n; k++) {
        const x = cx + (rnd() - 0.5) * 1.6;
        const z = cz + (rnd() - 0.5) * 1.6;
        if (z > RIVER.z0 - 0.8 || blocked(x, z) || nearPath(x, z, 1.1) || inReserved(x, z)) continue;
        spots.push([x, z]);
      }
    }
    const stemList: { p: [number, number, number]; s: [number, number, number] }[] = [];
    const headList: { p: [number, number, number]; r: [number, number, number]; s: [number, number, number]; c: string }[] = [];
    const heartList: { p: [number, number, number]; s: [number, number, number] }[] = [];
    spots.forEach(([x, z], i) => {
      const h = 0.28 + rnd() * 0.18;
      const col = PETAL_COLORS[Math.floor(i / 4) % PETAL_COLORS.length];
      stemList.push({ p: [x, h / 2, z], s: [1, h, 1] });
      headList.push({ p: [x, h + 0.01, z], r: [0.25, rnd() * 6, 0], s: [0.16, 0.16, 0.16], c: col });
      heartList.push({ p: [x, h + 0.03, z], s: [0.055, 0.04, 0.055] });
    });
    return { stemList, headList, heartList };
  }, []);
  useInstances(stems, stemList);
  useInstances(heads, headList);
  useInstances(hearts, heartList);
  return (
    <>
      <instancedMesh ref={stems} args={[undefined, undefined, stemList.length]}>
        <cylinderGeometry args={[0.02, 0.025, 1, 4]} />
        <Toon color="#4CAF50" />
      </instancedMesh>
      <instancedMesh ref={heads} args={[undefined, undefined, headList.length]} geometry={geo}>
        <meshToonMaterial side={THREE.DoubleSide} />
      </instancedMesh>
      <instancedMesh ref={hearts} args={[undefined, undefined, heartList.length]}>
        <sphereGeometry args={[1, 6, 5]} />
        <Toon color="#FFD43B" />
      </instancedMesh>
    </>
  );
}

function Mushrooms() {
  const caps = useRef<THREE.InstancedMesh>(null);
  const legs = useRef<THREE.InstancedMesh>(null);
  const pebbles = useRef<THREE.InstancedMesh>(null);
  const { capList, legList, pebbleList } = useMemo(() => {
    const rnd = seeded(13);
    const capList: { p: [number, number, number]; s: [number, number, number]; c: string }[] = [];
    const legList: { p: [number, number, number]; s: [number, number, number] }[] = [];
    // 숲 가장자리 나무 밑동 옆에
    TREES.filter((t) => !t.fruit)
      .filter((_, i) => i % 3 === 0)
      .forEach((t, i) => {
        for (let k = 0; k < 2; k++) {
          const a = rnd() * Math.PI * 2;
          const x = t.pos[0] + Math.cos(a) * 1.15;
          const z = t.pos[1] + Math.sin(a) * 1.15;
          const s = 0.7 + rnd() * 0.5;
          legList.push({ p: [x, 0.09 * s, z], s: [s, s, s] });
          capList.push({ p: [x, 0.2 * s, z], s: [0.16 * s, 0.11 * s, 0.16 * s], c: i % 3 === 0 ? "#F4A261" : "#FF6B6B" });
        }
      });
    const pebbleList: { p: [number, number, number]; s: [number, number, number]; c: string }[] = [];
    for (let i = 0; i < 300 && pebbleList.length < 60; i++) {
      const a = rnd() * Math.PI * 2;
      const r = Math.sqrt(rnd()) * (ISLAND_R - 2);
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      if (blocked(x, z) && !(z > RIVER.z1 + 1)) continue;
      if (Math.hypot(x, z) > ISLAND_R - 1.5) continue;
      const s = 0.06 + rnd() * 0.08;
      pebbleList.push({ p: [x, s * 0.4, z], s: [s, s * 0.6, s], c: z > RIVER.z1 ? "#FFF0F6" : "#CED4DA" });
    }
    return { capList, legList, pebbleList };
  }, []);
  useInstances(caps, capList);
  useInstances(legs, legList);
  useInstances(pebbles, pebbleList);
  return (
    <>
      <instancedMesh ref={legs} args={[undefined, undefined, Math.max(1, legList.length)]}>
        <cylinderGeometry args={[0.04, 0.05, 0.18, 6]} />
        <Toon color="#FFF8E7" />
      </instancedMesh>
      <instancedMesh ref={caps} args={[undefined, undefined, Math.max(1, capList.length)]}>
        <sphereGeometry args={[1, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <Toon color="#ffffff" />
      </instancedMesh>
      <instancedMesh ref={pebbles} args={[undefined, undefined, pebbleList.length]}>
        <dodecahedronGeometry args={[1, 0]} />
        <Toon color="#ffffff" />
      </instancedMesh>
    </>
  );
}
