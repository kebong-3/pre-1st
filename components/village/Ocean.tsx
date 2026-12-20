"use client";

/**
 * 바다(GPU 셰이더 하나): 정점 물결, 섬 가까이는 맑은 옥빛 → 멀리는 깊은 파랑,
 * 물가에서 밀려왔다 사라지는 거품 띠, 햇빛(달빛) 반짝임. 움직임 줄이기면 멈춘 바다.
 */

import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { DREAM, ISLAND_R } from "@/lib/village";

type OceanLook = { shallow: string; deep: string; foam: string; glint: string };
const LOOK: Record<"day" | "night", OceanLook> = {
  day: { shallow: "#6FE0E6", deep: "#2F8FE0", foam: "#FFFFFF", glint: "#FFF8DC" },
  night: { shallow: "#3E6CC8", deep: "#1B2A74", foam: "#C9D6FF", glint: "#DDE4FF" },
};

let mat: THREE.ShaderMaterial | null = null;
function oceanMaterial() {
  if (mat) return mat;
  mat = new THREE.ShaderMaterial({
    fog: true,
    uniforms: THREE.UniformsUtils.merge([
      THREE.UniformsLib.fog,
      {
        uTime: { value: 0 },
        uR: { value: ISLAND_R },
        uIsle: { value: new THREE.Vector3(DREAM.pos[0], DREAM.pos[1], DREAM.r) },
        uShallow: { value: new THREE.Color() },
        uDeep: { value: new THREE.Color() },
        uFoam: { value: new THREE.Color() },
        uGlint: { value: new THREE.Color() },
      },
    ]),
    vertexShader: /* glsl */ `
      uniform float uTime;
      varying vec2 vXZ;
      varying float vH;
      #include <fog_pars_vertex>
      void main() {
        // 평면은 눕혀서 쓴다: 로컬 x·y가 땅의 x·(-z), 로컬 z가 위쪽
        vec3 p = position;
        float wz = -p.y;
        float h = sin(p.x * 0.25 + uTime * 1.2) * 0.12 + cos(wz * 0.3 + uTime) * 0.1 + sin((p.x + wz) * 0.6 + uTime * 1.7) * 0.04;
        p.z += h;
        vH = h;
        vXZ = (modelMatrix * vec4(p, 1.0)).xz;
        vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: /* glsl */ `
      uniform float uTime; uniform float uR; uniform vec3 uIsle;
      uniform vec3 uShallow; uniform vec3 uDeep; uniform vec3 uFoam; uniform vec3 uGlint;
      varying vec2 vXZ;
      varying float vH;
      #include <fog_pars_fragment>
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p) {
        vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
      }
      void main() {
        float r = length(vXZ);
        // 큰 섬과 꿈 숲 섬 중 가까운 물가 기준
        vec2 rel = vXZ - uIsle.xy;
        float dIsle = length(rel) - uIsle.z;
        float d = min(r - uR, dIsle);
        float ang = dIsle < r - uR ? atan(rel.y, rel.x) : atan(vXZ.y, vXZ.x);
        // 얕은 물 → 깊은 물
        vec3 col = mix(uShallow, uDeep, smoothstep(0.5, 22.0, d));
        // 물결 꼭대기는 살짝 밝게
        col += vH * 0.6;
        // 물가 거품: 일렁이는 테두리 + 밀려오는 줄 두 개
        float edge = 1.6 + 0.5 * sin(ang * 9.0 + uTime * 0.8) + 0.3 * noise(vec2(ang * 6.0, uTime * 0.3));
        float foam = 1.0 - smoothstep(edge - 0.35, edge, d);
        float wave = fract(d * 0.28 - uTime * 0.25);
        float rings = smoothstep(0.0, 0.06, wave) * (1.0 - smoothstep(0.06, 0.16, wave)) * (1.0 - smoothstep(2.0, 7.0, d));
        rings *= step(0.45, noise(vec2(ang * 10.0, d * 0.5)));
        col = mix(col, uFoam, clamp(foam + rings * 0.7, 0.0, 1.0) * 0.9);
        // 반짝임: 작은 점이 깜빡깜빡
        float g = noise(vXZ * 1.7 + vec2(uTime * 0.35, -uTime * 0.2));
        float tw = 0.5 + 0.5 * sin(uTime * 3.0 + hash(floor(vXZ * 1.7)) * 6.28);
        col += uGlint * smoothstep(0.82, 0.9, g) * tw * 0.55 * smoothstep(1.5, 6.0, d);
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  });
  return mat;
}

function paintOcean(night: boolean, t: number) {
  const m = oceanMaterial();
  const l = LOOK[night ? "night" : "day"];
  m.uniforms.uTime.value = t;
  m.uniforms.uShallow.value.set(l.shallow);
  m.uniforms.uDeep.value.set(l.deep);
  m.uniforms.uFoam.value.set(l.foam);
  m.uniforms.uGlint.value.set(l.glint);
}

export default function Ocean({ night, reduce }: { night: boolean; reduce: boolean }) {
  const m = oceanMaterial();
  useFrame(({ clock }) => paintOcean(night, reduce ? 0 : clock.elapsedTime));
  return (
    <mesh material={m} position={[0, -0.55, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[480, 480, 120, 120]} />
    </mesh>
  );
}
