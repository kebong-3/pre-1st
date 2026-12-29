"use client";

import { Canvas } from "@react-three/fiber";
import * as THREE from "three";
import type { DayPart } from "@/lib/daypart";
import QualityGuard from "./Quality";
import World from "./World";

export default function VillageCanvas({ part, reduce }: { part: DayPart; reduce: boolean }) {
  return (
    <Canvas
      shadows
      dpr={[1, 1.5]}
      camera={{ fov: 42, near: 0.5, far: 240, position: [0, 14, 26] }}
      gl={{ antialias: true, powerPreference: "high-performance" }}
      style={{ touchAction: "none" }}
      role="region"
      aria-label="새싹 마을. 가고 싶은 곳을 누르면 펫이 걸어가요"
      onCreated={(st) => {
        // ACES는 하늘·눈을 회색빛으로 바래게 해서, 색을 살리는 Neutral 톤매핑을 쓴다
        st.gl.toneMapping = THREE.NeutralToneMapping;
        st.gl.toneMappingExposure = 0.92;
        // 배포판에서는 셰이더 검사를 건너뛴다(처음 들어올 때 멈칫하는 시간을 줄임)
        st.gl.debug.checkShaderErrors = process.env.NODE_ENV !== "production";
        if (process.env.NODE_ENV !== "production") (window as unknown as { __r3f: typeof st }).__r3f = st;
      }}
    >
      <World part={part} reduce={reduce} />
      <QualityGuard />
    </Canvas>
  );
}
