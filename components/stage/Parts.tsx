"use client";

import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { toonGradient, toonLook } from "@/components/village/toon";
import type { Part } from "@/lib/stage";
import { buildParts } from "./geo";

const toonKey = () => "toon-look-v1";
let solidMat: THREE.MeshToonMaterial | null = null;
let glowMat: THREE.MeshBasicMaterial | null = null;
function mats() {
  if (!solidMat) {
    solidMat = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: toonGradient() });
    solidMat.onBeforeCompile = toonLook;
    solidMat.customProgramCacheKey = toonKey;
    glowMat = new THREE.MeshBasicMaterial({ vertexColors: true });
  }
  return { solid: solidMat, glow: glowMat! };
}

/** 모양 덩어리 */
export default function Parts({ parts, shadow = true }: { parts: Part[]; shadow?: boolean }) {
  const built = useMemo(() => buildParts(parts), [parts]);
  useEffect(
    () => () => {
      built.solid?.dispose();
      built.glow?.dispose();
    },
    [built],
  );
  const m = mats();
  return (
    <>
      {built.solid && <mesh geometry={built.solid} material={m.solid} castShadow={shadow} receiveShadow />}
      {built.glow && <mesh geometry={built.glow} material={m.glow} />}
    </>
  );
}
