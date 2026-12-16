"use client";

/**
 * 마을이 살아 있게: 나비·갈매기·연못 개구리·바닷가 게·바다 물고기 그림자·굴뚝 연기·날리는 꽃잎,
 * 계절(봄 꽃잎·가을 단풍잎·겨울 눈, 겨울엔 나비와 개구리가 쉼), 날씨(보슬비·무지개). 누를 수는 없고 보기만 한다. 움직임 줄이기 설정이면 멈춘다.
 */

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import type { Weather } from "@/lib/nature";
import { precipOf } from "@/lib/season";
import { BEACH_Z, BUILDING_BY_ID, ISLAND_R, POND, seeded } from "@/lib/village";
import { player } from "./playerState";
import { PAL, SEASON } from "./seasonNow";
import { Toon } from "./toon";

export default function Critters({ night, evening, weather, reduce }: { night: boolean; evening: boolean; weather: Weather; reduce: boolean }) {
  const precip = precipOf(SEASON, weather);
  return (
    <>
      {!night && SEASON !== "winter" && <Butterflies reduce={reduce} count={weather === "drizzle" || SEASON === "autumn" ? 2 : 5} />}
      {!night && <Gulls reduce={reduce} />}
      {!PAL.frozen && <Frog reduce={reduce} />}
      <Crabs reduce={reduce} />
      <SeaFish reduce={reduce} />
      <ChimneySmoke reduce={reduce} />
      {!night && !evening && weather !== "drizzle" && PAL.drift && <Petals reduce={reduce} colors={PAL.drift.colors} size={PAL.drift.size} />}
      {precip === "rain" && !night && <Rain reduce={reduce} />}
      {precip === "rain" && !night && <Rainbow />}
      {precip === "snow" && <Snow reduce={reduce} heavy={weather === "drizzle"} />}
    </>
  );
}

/* ---------- 나비(그냥 날아다니는 친구들) ---------- */

const WING = ["#FFE066", "#FFFFFF", "#FFA8C5", "#B197FC", "#74C0FC"];

function Butterflies({ reduce, count }: { reduce: boolean; count: number }) {
  const g = useRef<THREE.Group>(null);
  const base = useMemo(() => {
    const rnd = seeded(19);
    return Array.from({ length: 5 }, () => {
      const a = rnd() * Math.PI * 2;
      const r = 6 + rnd() * 16;
      return [Math.cos(a) * r, Math.min(Math.sin(a) * r, 12)] as [number, number];
    });
  }, []);
  useFrame(({ clock }) => {
    if (!g.current) return;
    const t = clock.elapsedTime;
    g.current.children.forEach((c, i) => {
      const [x, z] = base[i];
      const k = reduce ? 0 : t * 0.25 + i;
      c.position.set(x + Math.sin(k) * 3 + Math.sin(k * 3.1) * 0.5, 1 + Math.sin(t * 2 + i) * 0.35, z + Math.cos(k * 0.8) * 2.5);
      c.rotation.y = -k + Math.PI / 2;
      const flap = reduce ? 0.4 : Math.sin(t * 14 + i) * 0.9;
      (c.children[0] as THREE.Object3D).rotation.z = 0.3 + flap;
      (c.children[1] as THREE.Object3D).rotation.z = -0.3 - flap;
    });
  });
  return (
    <group ref={g}>
      {base.slice(0, count).map((_, i) => (
        <group key={i} scale={1.4}>
          {[-1, 1].map((s) => (
            <group key={s}>
              <mesh position={[s * 0.1, 0, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                <circleGeometry args={[0.11, 10]} />
                <meshToonMaterial color={WING[i % WING.length]} side={THREE.DoubleSide} />
              </mesh>
            </group>
          ))}
        </group>
      ))}
    </group>
  );
}

/* ---------- 갈매기 ---------- */

function Gulls({ reduce }: { reduce: boolean }) {
  const g = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!g.current) return;
    const t = clock.elapsedTime;
    g.current.children.forEach((c, i) => {
      const k = reduce ? i * 2 : t * (0.18 + i * 0.03) + i * 2;
      const r = 8 + i * 3;
      c.position.set(6 + Math.cos(k) * r, 7 + i * 0.8 + Math.sin(t * 0.7 + i) * 0.4, ISLAND_R + 2 + Math.sin(k) * r * 0.5);
      c.rotation.y = -k;
      const flap = reduce ? 0.2 : Math.sin(t * 4 + i) * 0.5;
      (c.children[1] as THREE.Object3D).rotation.z = flap;
      (c.children[2] as THREE.Object3D).rotation.z = -flap;
    });
  });
  return (
    <group ref={g}>
      {[0, 1, 2].map((i) => (
        <group key={i}>
          <mesh rotation={[0, 0, Math.PI / 2]}>
            <capsuleGeometry args={[0.12, 0.35, 4, 8]} />
            <Toon color="#FFFFFF" />
          </mesh>
          <group>
            <mesh position={[0, 0, 0.45]} scale={[0.25, 0.04, 0.5]}>
              <boxGeometry args={[1, 1, 1.6]} />
              <Toon color="#E9ECEF" />
            </mesh>
          </group>
          <group>
            <mesh position={[0, 0, -0.45]} scale={[0.25, 0.04, 0.5]}>
              <boxGeometry args={[1, 1, 1.6]} />
              <Toon color="#E9ECEF" />
            </mesh>
          </group>
        </group>
      ))}
    </group>
  );
}

/* ---------- 연못 개구리: 연잎 사이를 퐁퐁 ---------- */

function Frog({ reduce }: { reduce: boolean }) {
  const g = useRef<THREE.Group>(null);
  const [px, pz] = POND.pos;
  const pads: [number, number][] = [
    [px + 0.9, pz - 0.6],
    [px + 0.2, pz + 1.2],
    [px - POND.r - 0.7, pz + 0.6],
  ];
  useFrame(({ clock }) => {
    if (!g.current) return;
    const t = reduce ? 0 : clock.elapsedTime / 3.5;
    const i = Math.floor(t) % pads.length;
    const k = t % 1;
    const a = pads[i];
    const b = pads[(i + 1) % pads.length];
    const hop = k > 0.8 ? (k - 0.8) / 0.2 : 0;
    g.current.position.set(a[0] + (b[0] - a[0]) * hop, 0.1 + Math.sin(hop * Math.PI) * 0.6, a[1] + (b[1] - a[1]) * hop);
    g.current.rotation.y = Math.atan2(b[0] - a[0], b[1] - a[1]);
    g.current.scale.y = 1 + (k > 0.7 && k < 0.8 ? -0.15 : 0);
  });
  return (
    <group ref={g} position={[pads[0][0], 0.1, pads[0][1]]} scale={1.3}>
      <mesh position={[0, 0.1, 0]} scale={[0.2, 0.13, 0.22]}>
        <sphereGeometry args={[1, 12, 10]} />
        <Toon color="#69DB7C" />
      </mesh>
      {[-1, 1].map((s) => (
        <group key={s} position={[s * 0.09, 0.22, 0.1]}>
          <mesh>
            <sphereGeometry args={[0.055, 8, 6]} />
            <Toon color="#69DB7C" />
          </mesh>
          <mesh position={[0, 0.02, 0.04]}>
            <sphereGeometry args={[0.025, 6, 4]} />
            <Toon color="#212529" />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 0.06, 0.2]} scale={[0.12, 0.02, 0.03]}>
        <sphereGeometry args={[1, 8, 4]} />
        <Toon color="#FF8FA3" />
      </mesh>
    </group>
  );
}

/* ---------- 바닷가 게: 옆으로 종종 ---------- */

function Crabs({ reduce }: { reduce: boolean }) {
  const g = useRef<THREE.Group>(null);
  const homes: [number, number][] = [
    [-15, BEACH_Z + 3.2],
    [3, BEACH_Z + 5.6],
  ];
  useFrame(({ clock }) => {
    if (!g.current) return;
    const t = clock.elapsedTime;
    g.current.children.forEach((c, i) => {
      const [x, z] = homes[i];
      // 펫이 가까이 오면 모래 속으로 쏙
      const near = Math.hypot(player.pos[0] - x, player.pos[1] - z) < 2.2;
      c.position.set(x + (reduce ? 0 : Math.sin(t * 0.6 + i * 2) * 1.5), near ? -0.2 : 0.02, z);
      c.rotation.z = reduce ? 0 : Math.sin(t * 12) * 0.05;
    });
  });
  return (
    <group ref={g}>
      {homes.map((_, i) => (
        <group key={i} scale={1.3}>
          <mesh position={[0, 0.1, 0]} scale={[0.22, 0.1, 0.16]}>
            <sphereGeometry args={[1, 12, 8]} />
            <Toon color="#FF6B6B" />
          </mesh>
          {[-1, 1].map((s) => (
            <group key={s}>
              <mesh position={[s * 0.25, 0.14, 0.1]}>
                <sphereGeometry args={[0.07, 8, 6]} />
                <Toon color="#FA5252" />
              </mesh>
              <mesh position={[s * 0.06, 0.22, 0.12]}>
                <sphereGeometry args={[0.03, 6, 4]} />
                <Toon color="#212529" />
              </mesh>
            </group>
          ))}
        </group>
      ))}
    </group>
  );
}

/* ---------- 바다 물고기 그림자 ---------- */

function SeaFish({ reduce }: { reduce: boolean }) {
  const g = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!g.current) return;
    const t = clock.elapsedTime;
    g.current.children.forEach((c, i) => {
      const a = (reduce ? 0 : t * 0.08) + (i / 5) * Math.PI * 2;
      const r = ISLAND_R + 4 + (i % 2) * 2.5;
      c.position.set(Math.cos(a) * r, -0.3, Math.sin(a) * r);
      c.rotation.y = -a;
    });
  });
  return (
    <group ref={g}>
      {[0, 1, 2, 3, 4].map((i) => (
        <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} scale={[0.45, 1, 1]}>
          <circleGeometry args={[0.5, 14]} />
          <meshBasicMaterial color="#1B3A5C" transparent opacity={0.3} depthWrite={false} />
        </mesh>
      ))}
    </group>
  );
}

/* ---------- 우리 집 굴뚝 연기 ---------- */

function ChimneySmoke({ reduce }: { reduce: boolean }) {
  const home = BUILDING_BY_ID.get("home");
  const g = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!g.current || reduce) return;
    g.current.children.forEach((c, i) => {
      const k = (clock.elapsedTime * 0.25 + i / 4) % 1;
      c.position.set(Math.sin(k * 4 + i) * 0.25 + k * 0.6, k * 2.6, 0);
      c.scale.setScalar(0.2 + k * 0.4);
      ((c as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = 0.5 * (1 - k);
    });
  });
  if (!home) return null;
  const [w, , h] = home.size;
  return (
    <group ref={g} position={[home.pos[0] + w / 2 - 1.2, h + 2.1, home.pos[1] - 0.6]}>
      {[0, 1, 2, 3].map((i) => (
        <mesh key={i}>
          <sphereGeometry args={[0.5, 10, 8]} />
          <meshBasicMaterial color="#F8F9FA" transparent opacity={0.6} depthWrite={false} />
        </mesh>
      ))}
    </group>
  );
}

/* ---------- 바람에 날리는 꽃잎 ---------- */

/** 봄엔 벚꽃잎, 가을엔 단풍잎 */
function Petals({ reduce, colors, size }: { reduce: boolean; colors: string[]; size: number }) {
  const g = useRef<THREE.Group>(null);
  const seeds = useMemo(() => {
    const rnd = seeded(3);
    return Array.from({ length: 14 }, () => [rnd() * 30 - 15, rnd() * 4, rnd() * 20 - 10, rnd()] as [number, number, number, number]);
  }, []);
  useFrame(({ clock }) => {
    if (!g.current || reduce) return;
    const t = clock.elapsedTime;
    g.current.children.forEach((c, i) => {
      const [x, y, z, p] = seeds[i];
      const k = (t * 0.06 + p) % 1;
      // 펫 둘레에서 흩날린다
      c.position.set(player.pos[0] + x + k * 8, 0.2 + ((y + 4 - k * 4) % 4), player.pos[1] + z + Math.sin(t + i) * 0.6);
      c.rotation.set(t * 1.3 + i, t * 0.9, t * 1.1);
    });
  });
  return (
    <group ref={g}>
      {seeds.map((_, i) => (
        <mesh key={i} scale={[0.09 * size, 0.06 * size, 0.01]}>
          <sphereGeometry args={[1, 6, 4]} />
          <meshBasicMaterial color={colors[i % colors.length]} side={THREE.DoubleSide} />
        </mesh>
      ))}
    </group>
  );
}

/* ---------- 날씨: 보슬비·무지개 ---------- */

function Rain({ reduce }: { reduce: boolean }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const drops = useMemo(() => {
    const rnd = seeded(29);
    return Array.from({ length: 220 }, () => [rnd() * 36 - 18, rnd() * 12, rnd() * 30 - 18, 0.7 + rnd() * 0.6] as [number, number, number, number]);
  }, []);
  const m = useMemo(() => new THREE.Matrix4(), []);
  useFrame(({ clock }) => {
    const mesh = ref.current;
    if (!mesh) return;
    const t = reduce ? 0 : clock.elapsedTime;
    drops.forEach(([x, y, z, s], i) => {
      const yy = (((y - t * 9 * s) % 12) + 12) % 12;
      m.makeTranslation(player.pos[0] + x, yy, player.pos[1] + z);
      mesh.setMatrixAt(i, m);
    });
    mesh.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, drops.length]} frustumCulled={false}>
      <boxGeometry args={[0.03, 0.45, 0.03]} />
      <meshBasicMaterial color="#D0EBFF" transparent opacity={0.55} />
    </instancedMesh>
  );
}

/** 겨울 눈: 천천히 흔들리며 내린다. 눈 오는 날(흐림)은 조금, 펑펑 오는 날은 많이 */
function Snow({ reduce, heavy }: { reduce: boolean; heavy: boolean }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const flakes = useMemo(() => {
    const rnd = seeded(31);
    return Array.from({ length: heavy ? 260 : 120 }, () => [rnd() * 36 - 18, rnd() * 12, rnd() * 30 - 18, 0.6 + rnd() * 0.8, rnd() * 6] as [number, number, number, number, number]);
  }, [heavy]);
  const m = useMemo(() => new THREE.Matrix4(), []);
  useFrame(({ clock }) => {
    const mesh = ref.current;
    if (!mesh) return;
    const t = reduce ? 0 : clock.elapsedTime;
    flakes.forEach(([x, y, z, s, p], i) => {
      const yy = (((y - t * 1.1 * s) % 12) + 12) % 12;
      m.makeScale(s, s, s).setPosition(player.pos[0] + x + Math.sin(t * 0.8 + p) * 0.5, yy, player.pos[1] + z + Math.cos(t * 0.6 + p) * 0.3);
      mesh.setMatrixAt(i, m);
    });
    mesh.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, flakes.length]} frustumCulled={false}>
      <sphereGeometry args={[0.07, 6, 4]} />
      <meshBasicMaterial color="#FFFFFF" />
    </instancedMesh>
  );
}

const BOW = ["#FF6B6B", "#FFA94D", "#FFE066", "#8CE99A", "#74C0FC", "#9775FA"];

function Rainbow() {
  return (
    <group position={[0, -4, -70]}>
      {BOW.map((c, i) => (
        <mesh key={c}>
          <torusGeometry args={[34 - i * 1.3, 0.65, 6, 64, Math.PI]} />
          <meshBasicMaterial color={c} transparent opacity={0.5} fog={false} depthWrite={false} />
        </mesh>
      ))}
    </group>
  );
}
