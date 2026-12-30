"use client";

/** 숨바꼭질 3D: 변장하고 살금살금 움직이는 친구들. 가까이 가면 얼음! 들키면 변장이 날아가고 졸졸 따라온다 */

import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import * as THREE from "three";
import { castLook, CHARACTERS } from "@/lib/cast";
import type { Disguise, Hider } from "@/lib/hide";
import { localDateKey } from "@/lib/pet";
import { dist, findPath, groundY, type Vec2 } from "@/lib/village";
import { useHideUi } from "./hideUi";
import Pet3D from "./Pet3D";
import { player, useVillageUi, walkTo } from "./playerState";
import { labelTexture, Toon } from "./toon";

/** 펫이 지나온 자리(따라오는 친구들이 밟는다) */
const trail: Vec2[] = [];
const GAP = 7;

export default function HideSeek({ reduce }: { reduce: boolean }) {
  const list = useHideUi((s) => s.list);
  const on = useHideUi((s) => s.on);
  useEffect(() => () => useHideUi.getState().stop(), []);
  useFrame(() => {
    if (!on) return;
    const last = trail[trail.length - 1];
    if (!last || dist(last, player.pos) > 0.22) trail.push([...player.pos] as Vec2);
    if (trail.length > 80) trail.shift();
  });
  if (!on) return null;
  return (
    <>
      {list.map((h, i) => (
        <Friend key={h.who} h={h} i={i} reduce={reduce} />
      ))}
    </>
  );
}

function Friend({ h, i, reduce }: { h: Hider; i: number; reduce: boolean }) {
  const c = CHARACTERS[h.who];
  const g = useRef<THREE.Group>(null);
  const cover = useRef<THREE.Group>(null);
  const giggle = useRef<THREE.Sprite>(null);
  const me = useRef({ foundAt: -1, moving: false });

  useFrame(({ clock }, dt) => {
    const o = g.current;
    if (!o || !cover.current) return;
    const t = clock.elapsedTime + i * 2.3;
    const ui = useHideUi.getState();
    const n = ui.found.indexOf(h.who);
    if (n < 0) {
      const d = dist(player.pos, h.pos);
      // 멀리 있으면 살금살금 왔다 갔다, 가까이 오면 얼음! 하고 부르르
      const sneak = d > 6 && !reduce;
      const a = t * 0.9;
      const x = sneak ? h.pos[0] + Math.sin(a) * 0.55 : o.position.x;
      me.current.moving = sneak;
      o.position.x += (x - o.position.x) * 0.1;
      o.position.z = h.pos[1];
      o.position.y = groundY(h.pos) + (sneak ? Math.abs(Math.sin(t * 9)) * 0.08 : 0);
      o.rotation.z = sneak ? Math.sin(t * 9) * 0.05 : reduce ? 0 : Math.sin(t * 34) * 0.025;
      // 이따금 눈만 빼꼼
      const peek = Math.max(0, Math.sin(t * 1.3) - 0.45) * 1.1;
      cover.current.position.set(0, d < 6 ? 0 : peek, 0);
      if (giggle.current) giggle.current.visible = t % 5 < 1.6 && d < 24;
      if (d < 1.9) ui.find(h.who);
      return;
    }
    if (giggle.current) giggle.current.visible = false;
    const now = performance.now();
    if (me.current.foundAt < 0) me.current.foundAt = now;
    const e = (now - me.current.foundAt) / 1000;
    cover.current.visible = e < 1.1;
    cover.current.position.set(e * 1.6, 0.4 + e * 9 - e * e * 5, 0);
    cover.current.rotation.set(e * 7, 0, e * 5);
    if (e < 1.4) {
      o.rotation.z = 0;
      o.position.y = groundY(h.pos) + Math.abs(Math.sin(e * 7)) * (1.4 - e) * 1.1;
      o.rotation.y = e * 9 * (e < 0.7 ? 1 : 0);
      return;
    }
    // 찾은 순서대로 졸졸
    // 다 찾으면 펫을 가운데 두고 빙 둘러서서 폴짝폴짝
    const ring = (n / Math.max(1, ui.list.length - 1)) * Math.PI;
    const back: Vec2 = ui.won ? [player.pos[0] + Math.cos(ring) * 2.7, player.pos[1] + 0.4 + Math.sin(ring) * 2.3] : (trail[Math.max(0, trail.length - 1 - (n + 1) * GAP)] ?? h.pos);
    const dx = back[0] - o.position.x;
    const dz = back[1] - o.position.z;
    const far = Math.hypot(dx, dz);
    me.current.moving = far > 0.12;
    const k = Math.min(1, dt * 7);
    if (far > 0.05) {
      o.position.x += dx * k;
      o.position.z += dz * k;
      o.rotation.y = Math.atan2(dx, dz);
    }
    const party = ui.won && !reduce ? Math.abs(Math.sin(t * 7)) * 0.8 : 0;
    if (ui.won) o.rotation.y = 0;
    o.position.y = groundY([o.position.x, o.position.z]) + party;
  });

  const tap = (e: ThreeEvent<MouseEvent>) => {
    if (e.delta > 12) return;
    const ui = useHideUi.getState();
    if (ui.found.includes(h.who)) return;
    e.stopPropagation();
    useVillageUi.getState().markWalked();
    if (dist(player.pos, h.pos) < 7) {
      player.ry = Math.atan2(h.pos[0] - player.pos[0], h.pos[1] - player.pos[1]);
      ui.find(h.who);
    } else walkTo(findPath(player.pos, h.pos), () => ui.find(h.who));
  };

  return (
    <group ref={g} position={[h.pos[0], 0, h.pos[1]]} onClick={tap}>
      <group scale={1.25}>
        <Pet3D who={h.who} species={c.species} color={c.color} stage={2} look={castLook(h.who, localDateKey())} isMoving={() => me.current.moving} phase={i} />
      </group>
      <group ref={cover}>
        <Cover as={h.as} />
      </group>
      <sprite ref={giggle} position={[0.9, 3, 0]} scale={[1.9, 0.6, 1]} visible={false}>
        <spriteMaterial map={labelTexture("킥킥!", "#FFF3BF")} depthWrite={false} depthTest={false} />
      </sprite>
      <mesh position={[0, 1, 0]} visible={false}>
        <cylinderGeometry args={[1.5, 1.5, 2.6, 8]} />
        <meshBasicMaterial />
      </mesh>
    </group>
  );
}

/** 변장: 몸을 덮지만 발과 새싹이 삐죽 나온다 */
function Cover({ as }: { as: Disguise }) {
  if (as === "bush")
    return (
      <>
        {([[0, 1, 0, 0.95], [-0.7, 0.75, 0.1, 0.62], [0.7, 0.8, 0.1, 0.66], [0, 0.8, 0.62, 0.6]] as const).map(([x, y, z, r], i) => (
          <mesh key={i} position={[x, y, z]} castShadow>
            <sphereGeometry args={[r, 14, 10]} />
            <Toon color={i % 2 ? "#4FAF5C" : "#5DC16A"} />
          </mesh>
        ))}
        {[-0.4, 0.35, 0.05].map((x, i) => (
          <mesh key={x} position={[x, 0.9 + i * 0.3, 1 - i * 0.12]}>
            <sphereGeometry args={[0.1, 8, 6]} />
            <Toon color="#FF6B6B" />
          </mesh>
        ))}
      </>
    );
  if (as === "box")
    return (
      <>
        <mesh position={[0, 1.05, 0]} castShadow>
          <boxGeometry args={[1.75, 1.6, 1.75]} />
          <Toon color="#DA77F2" />
        </mesh>
        <mesh position={[0, 1.05, 0]}>
          <boxGeometry args={[0.32, 1.62, 1.78]} />
          <Toon color="#FFD43B" />
        </mesh>
        <mesh position={[0, 1.05, 0]}>
          <boxGeometry args={[1.78, 1.62, 0.32]} />
          <Toon color="#FFD43B" />
        </mesh>
        {[-0.3, 0.3].map((x) => (
          <mesh key={x} position={[x, 2.05, 0]} rotation={[0, 0, x * 2]}>
            <torusGeometry args={[0.26, 0.09, 8, 16]} />
            <Toon color="#FFD43B" />
          </mesh>
        ))}
      </>
    );
  if (as === "pot")
    return (
      <>
        <mesh position={[0, 0.85, 0]} castShadow>
          <cylinderGeometry args={[0.98, 0.72, 1.25, 18]} />
          <Toon color="#E8793A" />
        </mesh>
        <mesh position={[0, 1.5, 0]}>
          <cylinderGeometry args={[1.08, 1.08, 0.24, 18]} />
          <Toon color="#D9642A" />
        </mesh>
        <mesh position={[0, 2.1, 0]}>
          <cylinderGeometry args={[0.07, 0.07, 1.1, 8]} />
          <Toon color="#40C057" />
        </mesh>
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <mesh key={i} position={[Math.cos(i * 1.047) * 0.36, 2.75 + Math.sin(i * 1.047) * 0.36, 0]}>
            <sphereGeometry args={[0.24, 10, 8]} />
            <Toon color="#FF8FB1" />
          </mesh>
        ))}
        <mesh position={[0, 2.75, 0.12]}>
          <sphereGeometry args={[0.22, 10, 8]} />
          <Toon color="#FFD43B" />
        </mesh>
      </>
    );
  if (as === "stump")
    return (
      <>
        <mesh position={[0, 0.95, 0]} castShadow>
          <cylinderGeometry args={[0.92, 1.05, 1.6, 14]} />
          <Toon color="#9C6B43" />
        </mesh>
        <mesh position={[0, 1.76, 0]}>
          <cylinderGeometry args={[0.92, 0.92, 0.06, 14]} />
          <Toon color="#EBC99A" />
        </mesh>
        <mesh position={[0.95, 1.35, 0]} rotation={[0, 0, -0.9]}>
          <cylinderGeometry args={[0.1, 0.14, 0.7, 8]} />
          <Toon color="#9C6B43" />
        </mesh>
        <mesh position={[1.25, 1.65, 0]}>
          <sphereGeometry args={[0.26, 10, 8]} />
          <Toon color="#5DC16A" />
        </mesh>
      </>
    );
  return (
    <>
      <mesh position={[0, 0.9, 0]} castShadow>
        <sphereGeometry args={[1, 18, 14]} />
        <Toon color="#FFFFFF" />
      </mesh>
      <mesh position={[0, 2.1, 0]} castShadow>
        <sphereGeometry args={[0.66, 18, 14]} />
        <Toon color="#FFFFFF" />
      </mesh>
      {[-0.2, 0.2].map((x) => (
        <mesh key={x} position={[x, 2.22, 0.6]}>
          <sphereGeometry args={[0.08, 8, 6]} />
          <meshBasicMaterial color="#2B2140" />
        </mesh>
      ))}
      <mesh position={[0, 2.06, 0.8]} rotation={[Math.PI / 2, 0, 0]}>
        <coneGeometry args={[0.1, 0.5, 8]} />
        <Toon color="#FF922B" />
      </mesh>
      <mesh position={[0, 1.6, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.58, 0.13, 8, 20]} />
        <Toon color="#FF6B6B" />
      </mesh>
    </>
  );
}
