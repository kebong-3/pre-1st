"use client";

/** 광장 마을 소식판: 아직 안 한 소식만큼 노란 램프가 켜진다. 톡 → 펫이 가서 → 소식 창 */

import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { useRef } from "react";
import * as THREE from "three";
import { playSfx } from "@/lib/sfx";
import { dist, findPath, NEWSBOARD, NEWSBOARD_STAND } from "@/lib/village";
import { useNatureUi } from "./natureUi";
import { useNewsUi } from "./newsUi";
import { player, useVillageUi, walkTo } from "./playerState";
import { useStoryUi } from "./storyUi";
import { Toon } from "./toon";
import { useNews } from "./useNews";

export function goNewsBoard() {
  if (player.act || useNatureUi.getState().busy || useStoryUi.getState().talk) return;
  playSfx("tick");
  const act = () => {
    if (dist(player.pos, NEWSBOARD_STAND) > 1.3) return;
    player.ry = Math.atan2(NEWSBOARD[0] - player.pos[0], NEWSBOARD[1] - player.pos[1]);
    playSfx("chime");
    useNewsUi.getState().show();
  };
  if (dist(player.pos, NEWSBOARD_STAND) < 0.6) act();
  else walkTo(findPath(player.pos, NEWSBOARD_STAND), act);
}

const TAP = (e: ThreeEvent<MouseEvent>) => {
  if (e.delta > 12) return;
  e.stopPropagation();
  useVillageUi.getState().markWalked();
  useVillageUi.getState().setNear(null);
  goNewsBoard();
};

const PAPER = ["#FFF3BF", "#D0EBFF", "#D3F9D8"];

export default function NewsBoard({ reduce }: { reduce: boolean }) {
  const items = useNews();
  const lamps = useRef<(THREE.Mesh | null)[]>([]);
  useFrame(({ clock }) => {
    lamps.current.forEach((m, i) => {
      if (!m) return;
      const on = !items[i]?.done;
      m.scale.setScalar(on && !reduce ? 1 + Math.abs(Math.sin(clock.elapsedTime * 2.4 + i)) * 0.25 : 1);
    });
  });
  const [x, z] = NEWSBOARD;
  return (
    <group position={[x, 0, z]} rotation={[0, -0.35, 0]} scale={1.3}>
      {[-0.75, 0.75].map((px) => (
        <mesh key={px} position={[px, 0.75, 0]} castShadow>
          <boxGeometry args={[0.12, 1.5, 0.12]} />
          <Toon color="#8B5E3C" />
        </mesh>
      ))}
      {/* 판 + 지붕 */}
      <mesh position={[0, 1.35, 0]} castShadow>
        <boxGeometry args={[1.7, 1, 0.1]} />
        <Toon color="#C08552" />
      </mesh>
      <mesh position={[0, 1.95, 0]} rotation={[0, 0, Math.PI / 4]} scale={[1, 1, 1]}>
        <boxGeometry args={[0.18, 0.18, 0.3]} />
        <Toon color="#4DABF7" />
      </mesh>
      <mesh position={[0, 1.92, 0]}>
        <boxGeometry args={[1.95, 0.12, 0.3]} />
        <Toon color="#4DABF7" />
      </mesh>
      {/* 종이 세 장 + 램프 */}
      {PAPER.map((c, i) => (
        <group key={i} position={[-0.52 + i * 0.52, 1.32, 0.06]}>
          <mesh rotation={[0, 0, (i - 1) * 0.08]}>
            <boxGeometry args={[0.42, 0.6, 0.02]} />
            <Toon color={c} />
          </mesh>
          <mesh
            ref={(m) => {
              lamps.current[i] = m;
            }}
            position={[0, 0.25, 0.03]}
          >
            <sphereGeometry args={[0.07, 10, 8]} />
            <meshBasicMaterial color={items[i]?.done ? "#51CF66" : "#FFD43B"} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 1, 0.2]} onClick={TAP}>
        <boxGeometry args={[2, 2, 0.8]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
      </mesh>
    </group>
  );
}
