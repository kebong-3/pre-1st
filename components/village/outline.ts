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

/** 외곽선 재질: bake.tsx가 구운 외곽선 그물에 입힌다 */
export const INK_LINE = ink;

/** 느린 기기(품질 2)에서는 외곽선을 끈다 */
export function setOutlineLevel(level: number) {
  ink.visible = level < 2;
}
