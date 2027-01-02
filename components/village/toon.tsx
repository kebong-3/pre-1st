"use client";

import { createContext, useContext } from "react";
import * as THREE from "three";

/** 이 안의 툰 재질은 제 색으로 은은히 빛난다(밤·그늘에서도 펫이 2D 화면과 같은 색으로 보이게) */
export const SelfGlow = createContext(0);

let grad: THREE.DataTexture | null = null;
/** 툰 셰이딩 3단 명암(부드러운 파스텔) */
export function toonGradient() {
  if (!grad) {
    grad = new THREE.DataTexture(new Uint8Array([120, 195, 255]), 3, 1, THREE.RedFormat);
    grad.minFilter = THREE.NearestFilter;
    grad.magFilter = THREE.NearestFilter;
    grad.needsUpdate = true;
  }
  return grad;
}

/**
 * 마을 전체가 함께 쓰는 "장난감 디오라마" 빛 설정(docs/WORLD-V2.md 5장).
 * 값 객체를 모든 툰 재질이 공유하므로, 여기 값만 바꾸면 마을 전체 색이 같이 바뀐다.
 */
export const LOOK = {
  /** 그늘 색(회색 대신 파랑·보라) */
  tint: { value: new THREE.Color("#6F8FD8") },
  /** 그늘 색을 얼마나 섞을지 0~1 */
  tintK: { value: 0.6 },
  /** 가장자리 빛(림라이트) */
  rim: { value: new THREE.Color("#FFF1C9") },
  rimK: { value: 0.28 },
};

export type LookPart = "day" | "evening" | "night";
const LOOK_BY_PART: Record<
  LookPart,
  { tint: string; rim: string; rimK: number }
> = {
  day: { tint: "#6F8FD8", rim: "#FFF1C9", rimK: 0.28 },
  evening: { tint: "#9A6FC8", rim: "#FFD3A8", rimK: 0.34 },
  night: { tint: "#3A3F8F", rim: "#BFD0FF", rimK: 0.3 },
};
const lookNow = { part: "day" as LookPart, level: 0 };
function applyLook() {
  const l = LOOK_BY_PART[lookNow.part];
  LOOK.tint.value.set(l.tint);
  LOOK.rim.value.set(l.rim);
  LOOK.rimK.value = lookNow.level >= 2 ? 0 : l.rimK;
}
/** 시간대에 맞춰 그늘·가장자리 빛 색을 바꾼다 */
export function setLook(part: LookPart) {
  lookNow.part = part;
  applyLook();
}
/** 느린 기기(품질 2)는 가장자리 빛을 끈다 */
export function setLookLevel(level: number) {
  lookNow.level = level;
  applyLook();
}

/** 툰 재질에 색 그림자와 림라이트를 넣는 셰이더 조각(모든 툰 재질이 같은 프로그램을 씀) */
export function toonLook(shader: THREE.WebGLProgramParametersWithUniforms) {
  shader.uniforms.uTint = LOOK.tint;
  shader.uniforms.uTintK = LOOK.tintK;
  shader.uniforms.uRim = LOOK.rim;
  shader.uniforms.uRimK = LOOK.rimK;
  shader.fragmentShader = shader.fragmentShader
    .replace(
      "#include <common>",
      "#include <common>\nuniform vec3 uTint;\nuniform float uTintK;\nuniform vec3 uRim;\nuniform float uRimK;",
    )
    .replace(
      "#include <opaque_fragment>",
      `{
        float baseL = max(dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114)), 0.001);
        float litL = dot(outgoingLight - totalEmissiveRadiance, vec3(0.299, 0.587, 0.114));
        float shade = clamp(1.0 - litL / baseL, 0.0, 1.0);
        outgoingLight = mix(outgoingLight, outgoingLight * mix(vec3(1.0), uTint * 1.7, uTintK), shade);
        float facing = clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0);
        outgoingLight += uRim * pow(1.0 - facing, 3.0) * uRimK * (1.0 - shade * 0.5);
      }
      #include <opaque_fragment>`,
    );
}
const lookKey = () => "toon-look-v1";

export function Toon({
  color,
  emissive,
  emissiveIntensity = 0,
  transparent,
  opacity,
}: {
  color: string;
  emissive?: string;
  emissiveIntensity?: number;
  transparent?: boolean;
  opacity?: number;
}) {
  const glow = useContext(SelfGlow);
  return (
    <meshToonMaterial
      color={color}
      gradientMap={toonGradient()}
      emissive={emissive ?? (glow > 0 ? color : "#000000")}
      emissiveIntensity={emissive ? emissiveIntensity : glow}
      transparent={transparent}
      opacity={opacity}
      onBeforeCompile={toonLook}
      customProgramCacheKey={lookKey}
    />
  );
}

const labelCache = new Map<string, THREE.CanvasTexture>();
/** 표지판 글씨(그림 문자 + 이름)를 그린 텍스처 */
export function labelTexture(text: string, bg = "#FFFFFF", fg = "#3B2F5C") {
  const key = `${text}|${bg}|${fg}`;
  const hit = labelCache.get(key);
  if (hit) return hit;
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 160;
  const g = c.getContext("2d")!;
  const paint = () => {
    g.clearRect(0, 0, c.width, c.height);
    g.fillStyle = bg;
    g.beginPath();
    g.roundRect(6, 6, 500, 148, 48);
    g.fill();
    g.lineWidth = 8;
    g.strokeStyle = "rgba(59,47,92,.25)";
    g.stroke();
    g.fillStyle = fg;
    g.font = "bold 64px 'Jua', 'Apple SD Gothic Neo', 'Malgun Gothic', sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(text, 256, 84, 470);
  };
  paint();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  labelCache.set(key, t);
  // 글꼴은 글자 묶음마다 따로 온다: 이 글자들이 오면 한 번 더 그린다(한 글자만 다른 글꼴로 남지 않게)
  void document.fonts
    ?.load("64px Jua", text)
    .then((got) => {
      if (got.length === 0) return;
      paint();
      t.needsUpdate = true;
    })
    .catch(() => undefined);
  return t;
}
