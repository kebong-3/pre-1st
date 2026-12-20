"use client";
/**
 * 지역마다 숨은 보물 상자(입학 준비물): 가까이 가야 반짝이는 별이 보인다.
 * 톡 하면 걸어가서 뚜껑이 열리고, 준비물이 쏙 나온다 → 카드.
 */
import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import * as THREE from "three";
import { playSfx } from "@/lib/sfx";
import { useAppStore } from "@/lib/store";
import { TREASURE_REACH, TREASURE_SEE, TREASURES, type Treasure } from "@/lib/treasure";
import { dist, findPath, reachablePoint } from "@/lib/village";
import { HitArea, tapper } from "./Playthings";
import { player, walkTo } from "./playerState";
import { Toon } from "./toon";
import { useTreasureUi } from "./treasureUi";

/** 뚜껑을 연 시각(열리는 움직임용) */
const openedAt = new Map<string, number>();

function open(t: Treasure) {
  if (openedAt.has(t.id) || player.act) return;
  const go = () => {
    if (dist(player.pos, t.pos) > TREASURE_REACH + 0.6 || openedAt.has(t.id)) return;
    player.ry = Math.atan2(t.pos[0] - player.pos[0], t.pos[1] - player.pos[1]);
    openedAt.set(t.id, performance.now());
    playSfx("chest");
    setTimeout(() => playSfx("treasure"), 550);
    setTimeout(() => {
      const n = useAppStore.getState().openTreasure(t.id);
      useTreasureUi.getState().show(t.id, n ?? useAppStore.getState().treasures.length);
    }, 900);
  };
  if (dist(player.pos, t.pos) < TREASURE_REACH) go();
  else {
    // 상자 바로 앞(펫 쪽)에 선다
    const d = dist(player.pos, t.pos) || 1;
    const stand = reachablePoint(player.pos, [t.pos[0] + ((player.pos[0] - t.pos[0]) / d) * 1.2, t.pos[1] + ((player.pos[1] - t.pos[1]) / d) * 1.2]);
    walkTo(findPath(player.pos, stand), go);
  }
}

function Chest({ t, reduce }: { t: Treasure; reduce: boolean }) {
  const root = useRef<THREE.Group>(null);
  const lid = useRef<THREE.Group>(null);
  const star = useRef<THREE.Group>(null);
  const item = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    const g = root.current;
    if (!g) return;
    const d = dist(player.pos, t.pos);
    const o = openedAt.get(t.id);
    g.visible = d < TREASURE_SEE + 4 || o !== undefined;
    if (!g.visible) return;
    const time = clock.elapsedTime;
    // 가까울수록 별이 크고 밝게
    const near = Math.max(0, Math.min(1, (TREASURE_SEE - d) / (TREASURE_SEE - 3)));
    if (star.current) {
      star.current.visible = o === undefined;
      star.current.position.y = 1.5 + (reduce ? 0 : Math.sin(time * 2.4) * 0.18);
      star.current.rotation.y = reduce ? 0 : time * 1.6;
      star.current.scale.setScalar(0.35 + near * 0.45);
    }
    if (o !== undefined) {
      const k = Math.min(1, (performance.now() - o) / 600);
      if (lid.current) lid.current.rotation.x = -k * 1.9;
      if (item.current) {
        item.current.visible = true;
        item.current.position.y = 0.4 + k * 1.1;
        item.current.rotation.y = time * 3;
      }
    } else if (lid.current && !reduce) {
      // 살짝 들썩: 안에 뭐가 있나?
      lid.current.rotation.x = -Math.max(0, Math.sin(time * 3 + t.pos[0])) * 0.12 * near;
    }
  });
  return (
    <group ref={root} position={[t.pos[0], 0, t.pos[1]]} rotation={[0, (t.pos[0] * 7) % 6.28, 0]} scale={1.35} visible={false}>
      {/* 눈 더미에 반쯤 묻힌 상자 */}
      <mesh position={[0, 0.05, 0]} scale={[1.2, 0.25, 1]}>
        <sphereGeometry args={[0.7, 14, 8]} />
        <Toon color="#FFFFFF" />
      </mesh>
      <mesh position={[0, 0.3, 0]} castShadow>
        <boxGeometry args={[0.9, 0.5, 0.6]} />
        <Toon color="#A0612F" />
      </mesh>
      <mesh position={[0, 0.3, 0.305]}>
        <boxGeometry args={[0.16, 0.5, 0.02]} />
        <Toon color="#FFC53D" />
      </mesh>
      <group ref={lid} position={[0, 0.55, -0.3]}>
        <mesh position={[0, 0.1, 0.3]} castShadow>
          <boxGeometry args={[0.94, 0.2, 0.64]} />
          <Toon color="#C47A3D" />
        </mesh>
        <mesh position={[0, 0.1, 0.62]}>
          <boxGeometry args={[0.18, 0.12, 0.04]} />
          <Toon color="#FFD43B" />
        </mesh>
      </group>
      {/* 열리면 위로 떠오르는 반짝 공 */}
      <group ref={item} visible={false}>
        <mesh>
          <icosahedronGeometry args={[0.28, 0]} />
          <meshBasicMaterial color="#FFE066" toneMapped={false} />
        </mesh>
      </group>
      <group ref={star}>
        <mesh rotation={[0, 0, Math.PI / 4]}>
          <octahedronGeometry args={[0.5, 0]} />
          <meshBasicMaterial color="#FFE066" toneMapped={false} transparent opacity={0.95} />
        </mesh>
      </group>
      <HitArea pos={[0, 0.8, 0]} r={1.1} h={2} onTap={tapper(() => open(t))} />
    </group>
  );
}

export default function Treasures({ reduce }: { reduce: boolean }) {
  const found = useAppStore((s) => s.treasures);
  return (
    <>
      {TREASURES.filter((t) => !found.includes(t.id) || openedAt.has(t.id)).map((t) => (
        <Chest key={t.id} t={t} reduce={reduce} />
      ))}
    </>
  );
}
