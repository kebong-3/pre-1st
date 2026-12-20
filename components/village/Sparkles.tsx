"use client";

/**
 * 겨울 눈밭 반짝임: 섬 땅 위 작은 점들이 하나씩 번갈아 반짝(십자 빛).
 * 점 하나 그리기(Points)라서 가볍다. 움직임 줄이기면 은은하게 켜 둔 채 멈춤.
 */

import { useFrame } from "@react-three/fiber";
import { useMemo } from "react";
import * as THREE from "three";
import { ISLAND_R, seeded } from "@/lib/village";

let mat: THREE.ShaderMaterial | null = null;
function sparkleMaterial() {
  if (mat) return mat;
  mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uStill: { value: 0 } },
    vertexShader: /* glsl */ `
      attribute float aSeed;
      uniform float uTime; uniform float uStill;
      varying float vA;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        float s = sin(uTime * (1.2 + aSeed) + aSeed * 40.0);
        vA = mix(pow(max(s, 0.0), 10.0), 0.35, uStill);
        gl_PointSize = (10.0 + aSeed * 8.0) * vA * (60.0 / -mv.z) + 0.5;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      varying float vA;
      void main() {
        vec2 p = gl_PointCoord - 0.5;
        // 십자 반짝 + 가운데 동그란 빛
        float cross = max(0.0, 1.0 - abs(p.x) * 18.0) * max(0.0, 1.0 - abs(p.y) * 2.2) + max(0.0, 1.0 - abs(p.y) * 18.0) * max(0.0, 1.0 - abs(p.x) * 2.2);
        float core = max(0.0, 1.0 - length(p) * 5.0);
        float a = clamp(cross * 0.8 + core, 0.0, 1.0) * vA;
        if (a < 0.02) discard;
        gl_FragColor = vec4(vec3(1.0, 0.98, 0.92) * a, a);
      }`,
  });
  return mat;
}

function tickSparkles(t: number, still: boolean) {
  const m = sparkleMaterial();
  m.uniforms.uTime.value = t;
  m.uniforms.uStill.value = still ? 1 : 0;
}

export default function Sparkles({ reduce, count = 260 }: { reduce: boolean; count?: number }) {
  const geo = useMemo(() => {
    const rnd = seeded(311);
    const pos = new Float32Array(count * 3);
    const seed = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const a = rnd() * Math.PI * 2;
      const r = Math.sqrt(rnd()) * (ISLAND_R - 2);
      pos.set([Math.cos(a) * r, 0.09, Math.sin(a) * r], i * 3);
      seed[i] = rnd();
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
    return g;
  }, [count]);
  const m = sparkleMaterial();
  useFrame(({ clock }) => tickSparkles(clock.elapsedTime, reduce));
  return <points geometry={geo} material={m} frustumCulled={false} renderOrder={3} />;
}
