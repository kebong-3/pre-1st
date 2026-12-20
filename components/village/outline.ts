"use client";

import * as THREE from "three";

/**
 * 캐릭터 외곽선(뒤집은 껍데기 방식): 메시를 법선 방향으로 조금 부풀린 뒷면을 진한 색으로 그린다.
 * 배경에는 쓰지 않고 펫·이웃처럼 "누를 수 있는 것"에만 붙여서 한눈에 보이게 한다(docs/WORLD-V2.md 5장).
 */
export const OUTLINE = { thick: { value: 0.028 } };

const ink = new THREE.MeshBasicMaterial({
  color: "#3B2F5C",
  side: THREE.BackSide,
});
ink.onBeforeCompile = (s) => {
  s.uniforms.uThick = OUTLINE.thick;
  s.vertexShader = s.vertexShader
    .replace("#include <common>", "#include <common>\nuniform float uThick;")
    .replace(
      "#include <begin_vertex>",
      "#include <begin_vertex>\ntransformed += normalize(normal) * uThick;",
    );
};
ink.customProgramCacheKey = () => "outline-ink-v1";

/** 느린 기기(품질 2)에서는 외곽선을 끈다 */
export function setOutlineLevel(level: number) {
  ink.visible = level < 2;
}

const noRaycast = () => {};
/** 눈·코처럼 아주 작은 조각은 외곽선을 붙이지 않는다(얼굴이 뭉개지지 않게) */
const MIN_RADIUS = 0.09;

/** root 아래 메시마다 외곽선 껍데기를 한 번씩 붙인다. 이미 붙었거나 맞지 않는 메시는 건너뛴다 */
export function attachOutlines(root: THREE.Object3D) {
  root.traverse((o) => {
    if (!(o instanceof THREE.Mesh) || o.userData.isOutline) return;
    const shell = o.userData.outline as THREE.Mesh | null | undefined;
    if (shell) {
      if (shell.geometry !== o.geometry) shell.geometry = o.geometry;
      return;
    }
    if (shell === null) return;
    const mat = o.material as THREE.Material | THREE.Material[];
    const geo = o.geometry as THREE.BufferGeometry;
    if (
      Array.isArray(mat) ||
      mat.transparent ||
      mat.side === THREE.DoubleSide ||
      !geo.attributes.normal
    ) {
      o.userData.outline = null;
      return;
    }
    if (!geo.boundingSphere) geo.computeBoundingSphere();
    const s = o.scale;
    if (
      (geo.boundingSphere?.radius ?? 0) * Math.max(s.x, s.y, s.z) <
      MIN_RADIUS
    ) {
      o.userData.outline = null;
      return;
    }
    const m = new THREE.Mesh(geo, ink);
    m.userData.isOutline = true;
    m.raycast = noRaycast;
    o.add(m);
    o.userData.outline = m;
  });
}
