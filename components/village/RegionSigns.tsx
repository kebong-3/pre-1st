"use client";
/** 지역 입구 나무 팻말: "📚 책 읽는 숲길" — 넓은 마을에서 어디로 가는지 알 수 있게 */
import { useMemo } from "react";
import { REGION_SIGNS } from "@/lib/regions";
import Still from "./Still";
import { labelTexture, Toon } from "./toon";

function RegionSign({ label, pos, face }: { label: string; pos: [number, number]; face: number }) {
  const tex = useMemo(() => labelTexture(label, "#FFF6E0"), [label]);
  return (
    <group position={[pos[0], 0, pos[1]]} rotation={[0, face, 0]}>
      <mesh position={[0, 0.85, 0]} castShadow>
        <cylinderGeometry args={[0.08, 0.1, 1.7, 6]} />
        <Toon color="#8D5B3B" />
      </mesh>
      <mesh position={[0, 1.75, -0.04]} castShadow>
        <boxGeometry args={[2.5, 0.82, 0.08]} />
        <Toon color="#B07A4F" />
      </mesh>
      <mesh position={[0, 1.75, 0.01]} userData={{ sign: true }}>
        <planeGeometry args={[2.36, 0.7]} />
        <meshBasicMaterial map={tex} transparent toneMapped={false} />
      </mesh>
      {/* 꼭대기 작은 눈 모자 */}
      <mesh position={[0, 2.18, -0.04]} scale={[1.3, 0.18, 0.12]}>
        <sphereGeometry args={[1, 12, 6]} />
        <Toon color="#FFFFFF" />
      </mesh>
    </group>
  );
}

export default function RegionSigns() {
  return (
    <Still>
      {REGION_SIGNS.map((s) => (
        <RegionSign key={s.id} label={s.label} pos={s.pos} face={s.face} />
      ))}
    </Still>
  );
}
