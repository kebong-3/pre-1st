"use client";

import * as THREE from "three";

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

export function Toon({ color, emissive, emissiveIntensity = 0, transparent, opacity }: { color: string; emissive?: string; emissiveIntensity?: number; transparent?: boolean; opacity?: number }) {
  return <meshToonMaterial color={color} gradientMap={toonGradient()} emissive={emissive ?? "#000000"} emissiveIntensity={emissiveIntensity} transparent={transparent} opacity={opacity} />;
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
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  labelCache.set(key, t);
  return t;
}
