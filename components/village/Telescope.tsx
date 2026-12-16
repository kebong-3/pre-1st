"use client";

/** 바닷가 별 망원경: 톡 → 펫이 가서 → 별 잇기 창(낮에도 망원경 속 밤하늘) */

import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { useRef } from "react";
import * as THREE from "three";
import { dayPartOf } from "@/lib/daypart";
import { DAY_TELESCOPE } from "@/lib/stars";
import { playSfx } from "@/lib/sfx";
import { speak } from "@/lib/tts";
import { dist, findPath, TELESCOPE, TELESCOPE_STAND } from "@/lib/village";
import { useNatureUi } from "./natureUi";
import { player, useVillageUi, walkTo } from "./playerState";
import { useStarUi } from "./starUi";
import { useStoryUi } from "./storyUi";
import { Toon } from "./toon";

function lookThrough() {
  if (player.act || useNatureUi.getState().busy || useStoryUi.getState().talk) return;
  playSfx("tick");
  const act = () => {
    if (dist(player.pos, TELESCOPE_STAND) > 1.3) return;
    player.ry = Math.atan2(TELESCOPE[0] - player.pos[0], TELESCOPE[1] - player.pos[1]);
    playSfx("chime");
    if (dayPartOf(new Date().getHours()) === "day") speak(DAY_TELESCOPE);
    useStarUi.getState().show();
  };
  if (dist(player.pos, TELESCOPE_STAND) < 0.6) act();
  else walkTo(findPath(player.pos, TELESCOPE_STAND), act);
}

const TAP = (e: ThreeEvent<MouseEvent>) => {
  if (e.delta > 12) return;
  e.stopPropagation();
  useVillageUi.getState().markWalked();
  useVillageUi.getState().setNear(null);
  lookThrough();
};

export default function Telescope({ reduce }: { reduce: boolean }) {
  const glint = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (glint.current) glint.current.scale.setScalar(reduce ? 1 : 0.8 + Math.abs(Math.sin(clock.elapsedTime * 2)) * 0.5);
  });
  const [x, z] = TELESCOPE;
  return (
    <group position={[x, 0, z]} rotation={[0, 0.6, 0]} scale={1.35}>
      {/* 세 다리 */}
      {[0, 1, 2].map((i) => {
        const a = (i / 3) * Math.PI * 2;
        return (
          <mesh key={i} position={[Math.cos(a) * 0.25, 0.55, Math.sin(a) * 0.25]} rotation={[Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.35]} castShadow>
            <cylinderGeometry args={[0.04, 0.05, 1.15, 6]} />
            <Toon color="#8B5E3C" />
          </mesh>
        );
      })}
      {/* 몸통: 하늘을 향해 비스듬히 */}
      <group position={[0, 1.15, 0]} rotation={[0, 0, 0.75]}>
        <mesh castShadow>
          <cylinderGeometry args={[0.16, 0.12, 1.1, 14]} />
          <Toon color="#5C7CFA" />
        </mesh>
        <mesh position={[0, 0.56, 0]}>
          <cylinderGeometry args={[0.19, 0.19, 0.1, 14]} />
          <Toon color="#FFD43B" />
        </mesh>
        <mesh position={[0, -0.56, 0]}>
          <cylinderGeometry args={[0.09, 0.09, 0.12, 10]} />
          <Toon color="#FFD43B" />
        </mesh>
      </group>
      {/* 위에 반짝 별 하나(누를 수 있다는 표시) */}
      <mesh ref={glint} position={[0, 2.35, 0]}>
        <octahedronGeometry args={[0.16, 0]} />
        <meshBasicMaterial color="#FFE066" />
      </mesh>
      <mesh position={[0, 0.9, 0]} onClick={TAP}>
        <cylinderGeometry args={[1, 1, 2, 10]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
      </mesh>
    </group>
  );
}
