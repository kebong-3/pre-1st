"use client";

/** 분수 옆 인형 극장: 인형 둘이 티격태격 까딱까딱. 톡 → 펫이 앞으로 가면 "인형극 보기!" 단추가 뜬다 */

import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { motion } from "motion/react";
import Link from "next/link";
import { useEffect, useRef } from "react";
import * as THREE from "three";
import { create } from "zustand";
import { playSfx } from "@/lib/sfx";
import { dist, findPath, THEATER, THEATER_STAND } from "@/lib/village";
import { player, useVillageUi, walkTo } from "./playerState";
import { labelTexture, Toon } from "./toon";

export const useTheaterUi = create<{ near: boolean }>(() => ({ near: false }));
const STRIPES = 7;

export default function Theater({ reduce }: { reduce: boolean }) {
  const dolls = useRef<(THREE.Group | null)[]>([]);
  useEffect(() => () => useTheaterUi.setState({ near: false }), []);
  useFrame(({ clock }) => {
    const near = !player.fly && !player.act && dist(player.pos, THEATER_STAND) < 2;
    if (near !== useTheaterUi.getState().near) useTheaterUi.setState({ near });
    if (reduce) return;
    const t = clock.elapsedTime;
    dolls.current.forEach((g, i) => {
      if (!g) return;
      // 번갈아 말하듯 까딱
      const on = Math.sin(t * 0.9) * (i ? -1 : 1) > 0;
      g.position.y = 2.15 + (on ? Math.abs(Math.sin(t * 7)) * 0.22 : 0);
      g.rotation.z = on ? Math.sin(t * 7) * 0.2 : 0;
    });
  });
  const tap = (e: ThreeEvent<MouseEvent>) => {
    if (e.delta > 12 || player.act || player.fly) return;
    e.stopPropagation();
    useVillageUi.getState().markWalked();
    playSfx("squeak");
    walkTo(findPath(player.pos, THEATER_STAND), () => {
      player.ry = Math.PI;
    });
  };
  return (
    <group position={[THEATER[0], 0, THEATER[1]]} onClick={tap}>
      {/* 줄무늬 아랫단 */}
      {Array.from({ length: STRIPES }, (_, i) => (
        <mesh key={i} position={[(i - 3) * 0.48, 0.8, 0.5]} castShadow>
          <boxGeometry args={[0.48, 1.6, 0.16]} />
          <Toon color={i % 2 ? "#FFF5F5" : "#FF6B6B"} />
        </mesh>
      ))}
      <mesh position={[0, 1.65, 0.55]} castShadow>
        <boxGeometry args={[3.7, 0.16, 0.5]} />
        <Toon color="#FFD43B" />
      </mesh>
      {/* 안쪽 벽과 기둥 */}
      <mesh position={[0, 1.9, -0.45]} castShadow>
        <boxGeometry args={[3.4, 3.8, 0.14]} />
        <Toon color="#5F3DC4" />
      </mesh>
      {[-1.72, 1.72].map((x) => (
        <mesh key={x} position={[x, 1.9, 0.05]} castShadow>
          <boxGeometry args={[0.18, 3.8, 1.1]} />
          <Toon color="#FF8787" />
        </mesh>
      ))}
      {/* 묶은 막 */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 1.38, 2.75, 0.35]} rotation-z={s * 0.16} scale={[0.34, 1, 0.3]}>
          <sphereGeometry args={[1.05, 12, 10]} />
          <Toon color="#E64980" />
        </mesh>
      ))}
      {/* 지붕: 물결 술과 깃발 */}
      <group position={[0, 4.25, 0]} scale={[1, 1, 0.5]}>
        <mesh rotation-y={Math.PI / 4} castShadow>
          <coneGeometry args={[2.75, 1.1, 4]} />
          <Toon color="#FF6B6B" />
        </mesh>
      </group>
      {Array.from({ length: STRIPES }, (_, i) => (
        <mesh key={i} position={[(i - 3) * 0.5, 3.72, 0.62]} scale={[1, 1, 0.4]}>
          <sphereGeometry args={[0.26, 10, 8]} />
          <Toon color={i % 2 ? "#FFF5F5" : "#FFD43B"} />
        </mesh>
      ))}
      {(["#FFE066", "#74C0FC"] as const).map((c, i) => (
        <group
          key={c}
          ref={(g) => {
            dolls.current[i] = g;
          }}
          position={[i ? 0.62 : -0.62, 2.15, 0.15]}
        >
          <mesh castShadow>
            <sphereGeometry args={[0.42, 14, 12]} />
            <Toon color={c} />
          </mesh>
          {[-1, 1].map((s) => (
            <group key={s}>
              <mesh position={[s * 0.24, 0.4, 0]}>
                <sphereGeometry args={[0.14, 8, 6]} />
                <Toon color={c} />
              </mesh>
              <mesh position={[s * 0.14, 0.07, 0.39]}>
                <sphereGeometry args={[0.055, 8, 6]} />
                <meshBasicMaterial color="#343A40" />
              </mesh>
            </group>
          ))}
        </group>
      ))}
      <sprite position={[0, 5.3, 0]} scale={[3.4, 1.06, 1]}>
        <spriteMaterial map={labelTexture("엉터리 인형극", "#FFFFFF")} depthWrite={false} />
      </sprite>
    </group>
  );
}

/** 극장 앞에 서면 뜨는 단추 */
export function TheaterInvite() {
  return (
    <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} className="mb-2 w-fit">
      <Link href="/show" className="chunky btn-shine font-display flex min-h-20 items-center justify-center gap-2 rounded-[26px] bg-gradient-to-b from-pink-400 to-rose-600 px-5 text-2xl text-white text-outline [--chunky:#a61e4d]">
        <span className="text-4xl" aria-hidden>
          🎪
        </span>
        인형극 하기!
      </Link>
    </motion.div>
  );
}
