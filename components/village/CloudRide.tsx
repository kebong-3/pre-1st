"use client";

/** 구름 타기 3D: 풀밭에서 기다리는 깜빡이, 타고 나는 구름, 줄줄이 따라오는 아기 구름, 뿌웅 연기, 다 모은 뒤의 무지개 */

import { useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { BABIES, CATCH_R, CLOUD_REACH, CLOUD_SPOT, FLY_Y, stepFly } from "@/lib/cloud-ride";
import { playSfx } from "@/lib/sfx";
import { useAppStore } from "@/lib/store";
import { dist, findPath, FOUNTAIN, type Vec2 } from "@/lib/village";
import { useCloudHere, useFlyUi } from "./flyUi";
import { player, useVillageUi, walkTo } from "./playerState";
import { labelTexture, Toon } from "./toon";

const TRAIL: Vec2[] = [];
const GAP = 6;

/** 깜빡이에게 걸어가서 탄다 */
export function goCloud(quick = false) {
  const go = () => useFlyUi.getState().start();
  if (player.act || player.fly) return;
  if (dist(player.pos, CLOUD_SPOT) < CLOUD_REACH) go();
  else walkTo(findPath(player.pos, [CLOUD_SPOT[0], CLOUD_SPOT[1] + 1.4]), go, { quick });
}

export default function CloudRide({ reduce }: { reduce: boolean }) {
  const here = useCloudHere();
  useEffect(() => () => useFlyUi.getState().stop(), []);
  if (!here) return null;
  return <Ride reduce={reduce} />;
}

function Ride({ reduce }: { reduce: boolean }) {
  const on = useFlyUi((s) => s.on);
  const babies = useFlyUi((s) => s.babies);
  const won = useFlyUi((s) => s.won);
  const g = useRef<THREE.Group>(null);
  const setEvents = useThree((s) => s.setEvents);
  // 나는 동안에는 땅 위의 것이 눌리지 않게
  useEffect(() => {
    setEvents({ enabled: !on });
    TRAIL.length = 0;
    return () => setEvents({ enabled: true });
  }, [on, setEvents]);

  useFrame(({ clock }, raw) => {
    const o = g.current;
    if (!o) return;
    const t = clock.elapsedTime;
    const ui = useFlyUi.getState();
    const f = player.fly;
    if (!f) {
      o.position.set(CLOUD_SPOT[0], 0.35 + (reduce ? 0 : Math.sin(t * 1.6) * 0.16), CLOUD_SPOT[1]);
      o.rotation.set(0, 0, 0);
      o.scale.setScalar(1);
      ui.setNear(dist(player.pos, CLOUD_SPOT) < CLOUD_REACH);
      return;
    }
    const k = player.keys;
    const [sx, sz] = player.stick ?? [0, 0];
    const ix = sx + (k.has("ArrowRight") || k.has("KeyD") ? 1 : 0) - (k.has("ArrowLeft") || k.has("KeyA") ? 1 : 0);
    const iz = sz + (k.has("ArrowDown") || k.has("KeyS") ? 1 : 0) - (k.has("ArrowUp") || k.has("KeyW") ? 1 : 0);
    const n = stepFly(f, ix, iz, Math.min(raw, 0.05));
    if (n.phase === "down" && n.y <= 0.01) {
      player.pos = n.land;
      playSfx("bounce");
      ui.stop();
      return;
    }
    player.fly = n;
    player.pos = [n.x, n.z];
    player.ry = n.ry;
    const bob = reduce ? 0 : Math.sin(t * 2.2) * 0.18;
    o.position.set(n.x, n.y + bob, n.z);
    o.rotation.set(0, n.ry, reduce ? 0 : Math.sin(t * 1.7) * 0.05);
    // 뿌웅 할 때 길쭉해졌다가 돌아온다
    const s = n.puff > 0 && !reduce ? Math.sin((n.puff / 0.9) * Math.PI) : 0;
    o.scale.set(1 - s * 0.18, 1 - s * 0.14, 1 + s * 0.45);
    const last = TRAIL[TRAIL.length - 1];
    if (!last || dist(last, player.pos) > 0.34) TRAIL.push([...player.pos] as Vec2);
    if (TRAIL.length > 80) TRAIL.shift();
    if (n.phase === "fly" && !ui.won) {
      const i = ui.babies.findIndex((b, j) => !ui.caught.includes(j) && dist(b, player.pos) < CATCH_R);
      if (i >= 0) ui.meet(i);
    }
  });

  const tap = (e: ThreeEvent<MouseEvent>) => {
    if (e.delta > 12) return;
    e.stopPropagation();
    useVillageUi.getState().markWalked();
    playSfx("bubble");
    goCloud();
  };
  return (
    <>
      <group ref={g} position={[CLOUD_SPOT[0], 0.35, CLOUD_SPOT[1]]} onClick={tap}>
        <CloudBody />
      </group>
      {on && <Puffs />}
      {on && babies.map((b, i) => <Baby key={i} i={i} at={b} reduce={reduce} />)}
      {won && <Rainbow reduce={reduce} />}
    </>
  );
}

function CloudBody() {
  return (
    <>
      {([[0, 0.55, 0, 1.25], [-1.05, 0.45, 0.1, 0.85], [1.05, 0.45, 0.1, 0.85], [0, 0.5, -0.95, 0.9], [0.15, 0.4, 0.75, 0.85]] as const).map(([x, y, z, r], i) => (
        <mesh key={i} position={[x, y, z]} scale={[1, 0.72, 1]} castShadow>
          <sphereGeometry args={[r, 18, 12]} />
          <Toon color={i % 2 ? "#F1F8FF" : "#FFFFFF"} />
        </mesh>
      ))}
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh position={[s * 0.32 + 0.15, 0.62, 1.5]} scale={[1, 1.4, 0.6]}>
            <sphereGeometry args={[0.1, 10, 8]} />
            <meshBasicMaterial color="#343A40" />
          </mesh>
          <mesh position={[s * 0.6 + 0.15, 0.42, 1.38]} scale={[1.3, 0.8, 0.5]}>
            <sphereGeometry args={[0.14, 10, 8]} />
            <Toon color="#FFC9D9" />
          </mesh>
        </group>
      ))}
      <mesh position={[0.15, 0.42, 1.55]} scale={[1.3, 0.8, 0.5]}>
        <sphereGeometry args={[0.08, 10, 8]} />
        <Toon color="#F783AC" />
      </mesh>
    </>
  );
}

function Baby({ i, at, reduce }: { i: number; at: Vec2; reduce: boolean }) {
  const { color, cry } = BABIES[i];
  const g = useRef<THREE.Group>(null);
  const cloudCry = useRef<THREE.Sprite>(null);
  useFrame(({ clock }, raw) => {
    const o = g.current;
    if (!o) return;
    const t = clock.elapsedTime + i * 1.9;
    const ui = useFlyUi.getState();
    const n = ui.caught.indexOf(i);
    const y = FLY_Y + 0.5 + (reduce ? 0 : Math.sin(t * 2.4) * 0.3);
    const joined = n >= 0 && ui.just?.i === i ? (performance.now() - ui.just.at) / 1000 : 99;
    if (cloudCry.current) cloudCry.current.visible = n < 0 ? t % 4 < 1.5 : joined < 1.6;
    if (n < 0) {
      o.position.set(at[0], y, at[1]);
      o.rotation.y = Math.sin(t * 0.7) * 0.8;
      return;
    }
    const f = player.fly;
    // 다 모이면 깜빡이 둘레를 빙글빙글, 아니면 꼬리에 졸졸
    const a = clock.elapsedTime * 1.5 + (n / BABIES.length) * Math.PI * 2;
    const to: Vec2 = ui.won ? [player.pos[0] + Math.cos(a) * 3.6, player.pos[1] + Math.sin(a) * 3.6] : (TRAIL[Math.max(0, TRAIL.length - 1 - (n + 1) * GAP)] ?? player.pos);
    const k = Math.min(1, Math.min(raw, 0.05) * 8);
    const dx = to[0] - o.position.x;
    const dz = to[1] - o.position.z;
    o.position.x += dx * k;
    o.position.z += dz * k;
    o.position.y = (f ? f.y : FLY_Y) + 0.4 + (reduce ? 0 : Math.sin(t * 5) * 0.25 + (joined < 0.8 ? Math.sin((joined / 0.8) * Math.PI) * 1.8 : 0));
    if (Math.hypot(dx, dz) > 0.1) o.rotation.y = Math.atan2(dx, dz);
    if (joined < 0.8 && !reduce) o.rotation.y = joined * 16;
  });
  return (
    <group ref={g} position={[at[0], FLY_Y, at[1]]}>
      {([[0, 0, 0, 0.62], [-0.45, -0.05, -0.1, 0.42], [0.45, -0.05, -0.1, 0.42], [0, 0.1, -0.5, 0.42]] as const).map(([x, y, z, r], k) => (
        <mesh key={k} position={[x, y, z]}>
          <sphereGeometry args={[r, 14, 10]} />
          <Toon color={color} />
        </mesh>
      ))}
      <mesh position={[0, 0.05, 0.5]} scale={[1, 1.1, 0.7]}>
        <sphereGeometry args={[0.32, 12, 10]} />
        <Toon color="#FFF4E6" />
      </mesh>
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh position={[s * 0.12, 0.12, 0.72]}>
            <sphereGeometry args={[0.05, 8, 6]} />
            <meshBasicMaterial color="#343A40" />
          </mesh>
          <mesh position={[s * 0.36, 0.14, 0.44]} rotation-z={s * -0.5} scale={[1.7, 0.7, 0.6]}>
            <sphereGeometry args={[0.12, 8, 6]} />
            <Toon color="#FFF4E6" />
          </mesh>
          <mesh position={[s * 0.24, -0.66, 0.1]}>
            <cylinderGeometry args={[0.07, 0.07, 0.36, 8]} />
            <Toon color="#FFF4E6" />
          </mesh>
        </group>
      ))}
      <sprite ref={cloudCry} position={[0, 1.4, 0]} scale={[3.2, 1, 1]} visible={false}>
        <spriteMaterial map={labelTexture(cry, "#FFFFFF")} depthWrite={false} depthTest={false} />
      </sprite>
    </group>
  );
}

const PUFF_N = 28;
/** 뿌웅 연기: 잔치를 마쳤으면 일곱 색 */
function Puffs() {
  const party = useAppStore((s) => s.daysDone.includes("party-sat"));
  const m = useRef<THREE.InstancedMesh>(null);
  const fx = useRef({ next: 0, last: 0, p: Array.from({ length: PUFF_N }, () => ({ x: 0, y: 0, z: 0, at: -9 })) });
  const tmp = useMemo(() => new THREE.Matrix4(), []);
  useFrame(({ clock }) => {
    const o = m.current;
    if (!o) return;
    const t = clock.elapsedTime;
    const f = player.fly;
    const s = fx.current;
    if (f && f.phase === "fly" && Math.hypot(f.vx, f.vz) > 3 && t - s.last > (f.puff > 0 ? 0.035 : 0.22)) {
      const i = s.next++ % PUFF_N;
      s.p[i] = { x: f.x - Math.sin(f.ry) * 1.7, y: f.y + 0.4, z: f.z - Math.cos(f.ry) * 1.7, at: t };
      s.last = t;
      const white = !party;
      o.setColorAt(i, new THREE.Color(white ? "#FFFFFF" : BABIES[(s.next - 1) % 7].color));
      if (o.instanceColor) o.instanceColor.needsUpdate = true;
    }
    s.p.forEach((q, i) => {
      const e = (t - q.at) / 1.1;
      const k = e < 1 ? 0.35 + Math.sin(Math.min(1, e * 1.2) * Math.PI) * 0.6 : 0;
      tmp.makeScale(k, k, k).setPosition(q.x, q.y + e * 0.8, q.z);
      o.setMatrixAt(i, tmp);
    });
    o.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh ref={m} args={[undefined, undefined, PUFF_N]} frustumCulled={false}>
      <sphereGeometry args={[0.7, 10, 8]} />
      <meshBasicMaterial transparent opacity={0.8} depthWrite={false} />
    </instancedMesh>
  );
}

function Rainbow({ reduce }: { reduce: boolean }) {
  const g = useRef<THREE.Group>(null);
  const at = useRef(-1);
  useFrame(({ clock }) => {
    if (!g.current) return;
    if (at.current < 0) at.current = clock.elapsedTime;
    const e = reduce ? 1 : Math.min(1, (clock.elapsedTime - at.current) / 1.4);
    g.current.scale.setScalar(Math.max(0.01, 1 - (1 - e) ** 3));
  });
  return (
    <group ref={g} position={[FOUNTAIN.pos[0], -1, FOUNTAIN.pos[1] - 6]} scale={0.01}>
      {BABIES.map(({ color }, i) => (
        <mesh key={color}>
          <torusGeometry args={[19 - i * 0.85, 0.46, 8, 56, Math.PI]} />
          <meshBasicMaterial color={color} transparent opacity={0.85} />
        </mesh>
      ))}
    </group>
  );
}
