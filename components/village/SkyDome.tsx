"use client";

import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import * as THREE from "three";

export type SkyColors = {
  top: string;
  horizon: string;
  bottom: string;
  sun: string;
  sunDir: [number, number, number];
  sunSize: number;
};

let dome: THREE.ShaderMaterial | null = null;
/** 하늘 돔 재질은 하나만 만들어 같이 쓴다 */
function domeMaterial() {
  if (!dome)
    dome = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: {
        uTop: { value: new THREE.Color() },
        uHorizon: { value: new THREE.Color() },
        uBottom: { value: new THREE.Color() },
        uSun: { value: new THREE.Color() },
        uSunDir: { value: new THREE.Vector3(0, 1, 0) },
        uSunSize: { value: 1 },
      },
      vertexShader: /* glsl */ `
          varying vec3 vDir;
          void main() {
            vDir = normalize(position);
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }`,
      fragmentShader: /* glsl */ `
          uniform vec3 uTop; uniform vec3 uHorizon; uniform vec3 uBottom; uniform vec3 uSun; uniform vec3 uSunDir; uniform float uSunSize;
          varying vec3 vDir;
          void main() {
            vec3 d = normalize(vDir);
            float h = d.y;
            vec3 col = h > 0.0 ? mix(uHorizon, uTop, pow(clamp(h, 0.0, 1.0), 0.55)) : mix(uHorizon, uBottom, clamp(-h * 4.0, 0.0, 1.0));
            // 지평선 바로 위 밝은 띠
            col += vec3(1.0) * 0.12 * exp(-abs(h) * 18.0);
            float s = max(dot(d, normalize(uSunDir)), 0.0);
            col += uSun * (pow(s, 6.0) * 0.22 + pow(s, 90.0 / uSunSize) * 0.5);
            col = mix(col, uSun * 1.1 + 0.2, smoothstep(0.9993 - 0.0012 * uSunSize, 0.9998 - 0.0012 * uSunSize, s));
            gl_FragColor = vec4(col, 1.0);
            #include <colorspace_fragment>
          }`,
    });
  return dome;
}

function paintDome(colors: SkyColors) {
  const u = domeMaterial().uniforms;
  u.uTop.value.set(colors.top);
  u.uHorizon.value.set(colors.horizon);
  u.uBottom.value.set(colors.bottom);
  u.uSun.value.set(colors.sun);
  u.uSunDir.value.set(...colors.sunDir);
  u.uSunSize.value = colors.sunSize;
}

/**
 * 하늘 돔: 단색 배경 대신 위→지평선 그라데이션, 해·달 둘레의 부드러운 빛, 지평선의 밝은 띠.
 * 카메라를 따라다니므로 섬이 어디서 보여도 하늘이 끝나지 않는다.
 */
export default function SkyDome({ colors }: { colors: SkyColors }) {
  const mesh = useRef<THREE.Mesh>(null);
  const mat = domeMaterial();
  useFrame(({ camera }) => {
    paintDome(colors);
    mesh.current?.position.copy(camera.position);
  });
  return (
    <mesh ref={mesh} material={mat} frustumCulled={false} renderOrder={-1}>
      <sphereGeometry args={[200, 32, 16]} />
    </mesh>
  );
}
