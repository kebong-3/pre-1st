"use client";

import * as THREE from "three";

let tex: THREE.CanvasTexture | null = null;
/** 가운데가 밝고 가장자리로 사라지는 둥근 빛(가로등·별·창문 둘레에 겹쳐 그린다) */
export function glowTexture() {
  if (tex) return tex;
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d")!;
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, "rgba(255,255,255,1)");
  r.addColorStop(0.25, "rgba(255,255,255,0.55)");
  r.addColorStop(0.6, "rgba(255,255,255,0.15)");
  r.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = r;
  g.fillRect(0, 0, 64, 64);
  tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** 빛 번짐(가산 혼합 스프라이트): 블룸 후처리 없이 빛나는 것만 빛나 보이게 */
export function Glow({ position, color, size, opacity = 0.8 }: { position: [number, number, number]; color: string; size: number; opacity?: number }) {
  return (
    <sprite position={position} scale={[size, size, 1]} renderOrder={2}>
      <spriteMaterial map={glowTexture()} color={color} transparent opacity={opacity} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} fog={false} />
    </sprite>
  );
}

/** 땅에 고인 불빛(가로등 아래 동그란 빛 웅덩이) */
export function LightPool({ position, color, size, opacity = 0.45 }: { position: [number, number, number]; color: string; size: number; opacity?: number }) {
  return (
    <mesh position={position} rotation={[-Math.PI / 2, 0, 0]} renderOrder={1}>
      <planeGeometry args={[size, size]} />
      <meshBasicMaterial map={glowTexture()} color={color} transparent opacity={opacity} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
    </mesh>
  );
}
