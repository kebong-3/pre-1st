"use client";

/** 우리 집 앞 우체통: 새 편지가 오면 빨간 깃발이 서고 편지가 살짝 들썩. 톡 → 펫이 가서 → 편지 창 */

import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { useRef } from "react";
import * as THREE from "three";
import { hasNewLetter } from "@/lib/letters";
import { localDateKey } from "@/lib/pet";
import { playSfx } from "@/lib/sfx";
import { useAppStore } from "@/lib/store";
import { dist, findPath, MAILBOX, MAILBOX_STAND } from "@/lib/village";
import { useLetterUi } from "./letterUi";
import { useNatureUi } from "./natureUi";
import { player, useVillageUi, walkTo } from "./playerState";
import { useStoryUi } from "./storyUi";
import { Toon } from "./toon";

/** 우체통으로 걸어가 편지 창 열기(소식판에서도 쓴다) */
export function goMailbox() {
  if (player.act || useNatureUi.getState().busy || useStoryUi.getState().talk) return;
  playSfx("tick");
  const act = () => {
    if (dist(player.pos, MAILBOX_STAND) > 1.3) return;
    player.ry = Math.atan2(MAILBOX[0] - player.pos[0], MAILBOX[1] - player.pos[1]);
    playSfx("chime");
    useAppStore.getState().openLetter();
    useLetterUi.getState().show();
  };
  if (dist(player.pos, MAILBOX_STAND) < 0.6) act();
  else walkTo(findPath(player.pos, MAILBOX_STAND), act);
}

const TAP = (e: ThreeEvent<MouseEvent>) => {
  if (e.delta > 12) return;
  e.stopPropagation();
  useVillageUi.getState().markWalked();
  useVillageUi.getState().setNear(null);
  goMailbox();
};

export default function Mailbox({ reduce }: { reduce: boolean }) {
  const letter = useAppStore((s) => s.letter);
  const fresh = hasNewLetter(letter, localDateKey());
  const flag = useRef<THREE.Group>(null);
  const env = useRef<THREE.Group>(null);
  useFrame(({ clock }, dt) => {
    const f = flag.current;
    if (f) f.rotation.z = THREE.MathUtils.damp(f.rotation.z, fresh ? 0 : -Math.PI / 2, 6, dt);
    const e = env.current;
    if (e) {
      e.visible = fresh;
      e.position.y = 1.32 + (reduce ? 0 : Math.abs(Math.sin(clock.elapsedTime * 3)) * 0.08);
    }
  });
  const [x, z] = MAILBOX;
  return (
    <group position={[x, 0, z]} rotation={[0, -0.5, 0]} scale={1.2}>
      {/* 기둥 */}
      <mesh position={[0, 0.5, 0]} castShadow>
        <boxGeometry args={[0.12, 1, 0.12]} />
        <Toon color="#8B5E3C" />
      </mesh>
      {/* 통(반원 지붕) */}
      <mesh position={[0, 1.12, 0]} castShadow>
        <boxGeometry args={[0.42, 0.3, 0.6]} />
        <Toon color="#FF6B6B" />
      </mesh>
      <mesh position={[0, 1.27, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.21, 0.21, 0.6, 14, 1, false, 0, Math.PI]} />
        <Toon color="#FF6B6B" />
      </mesh>
      {/* 앞 뚜껑 */}
      <mesh position={[0, 1.15, 0.305]}>
        <boxGeometry args={[0.36, 0.3, 0.02]} />
        <Toon color="#FA5252" />
      </mesh>
      {/* 옆 깃발: 새 편지면 선다 */}
      <group ref={flag} position={[0.23, 1.1, -0.1]}>
        <mesh position={[0, 0.2, 0]}>
          <boxGeometry args={[0.03, 0.42, 0.03]} />
          <Toon color="#FFD43B" />
        </mesh>
        <mesh position={[0, 0.36, 0.08]}>
          <boxGeometry args={[0.03, 0.14, 0.16]} />
          <Toon color="#FFD43B" />
        </mesh>
      </group>
      {/* 빼꼼 나온 편지 */}
      <group ref={env} position={[0, 1.32, 0.25]}>
        <mesh rotation={[-0.35, 0, 0]}>
          <boxGeometry args={[0.3, 0.2, 0.02]} />
          <Toon color="#FFFFFF" />
        </mesh>
        <mesh position={[0, 0.02, 0.012]} rotation={[-0.35, 0, 0]}>
          <circleGeometry args={[0.04, 10]} />
          <meshBasicMaterial color="#F783AC" />
        </mesh>
      </group>
      <mesh position={[0, 0.8, 0]} onClick={TAP}>
        <cylinderGeometry args={[0.8, 0.8, 1.8, 10]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
      </mesh>
    </group>
  );
}
