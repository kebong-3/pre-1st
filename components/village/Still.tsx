"use client";

import { useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import * as THREE from "three";
import { bakedMaterial, joinMeshes, makeBaked } from "./bake";

/**
 * 움직이지 않는 묶음: 안에 든 불투명한 조각들을 처음 한 번 한 덩어리로 합쳐 그린다(휴대폰이 가벼워진다).
 * - 비치는 것·글씨 그림·많이 찍기(InstancedMesh)는 원래대로 둔다
 * - 안에서 움직이는 것은 userData={{ live: true }}로 표시한다
 * - 색이 바뀌는 조건(밤낮 등)이 있으면 key를 바꿔 다시 만들게 한다
 * 누르기는 원래 조각이 그대로 받는다(보이지 않아도 눌린다).
 */
export default function Still({ children, own = false }: { children: ReactNode; /** 묶음만의 재질(건물이 혼자 투명해질 때) */ own?: boolean }) {
  const inner = useRef<THREE.Group>(null);
  const [made, setMade] = useState<{ geo: THREE.BufferGeometry; cast: boolean; receive: boolean }[]>([]);

  const mat = useMemo(() => (own ? makeBaked(0) : bakedMaterial(0)), [own]);

  useLayoutEffect(() => {
    const g = inner.current;
    if (!g) return;
    g.updateWorldMatrix(true, true);
    const inv = g.matrixWorld.clone().invert();
    const take: Record<string, THREE.Mesh[]> = {};
    let left = 0;
    const look = (o: THREE.Object3D) => {
      if (!o.visible) return;
      if (o.userData.live) {
        left++;
        return;
      }
      if (o instanceof THREE.Mesh && canJoin(o)) (take[`${o.castShadow}${o.receiveShadow}`] ??= []).push(o);
      else if (o instanceof THREE.Mesh || o instanceof THREE.Points || o instanceof THREE.Line || o instanceof THREE.Light || o instanceof THREE.Sprite) left++;
      o.children.forEach(look);
    };
    look(g);
    const sets = Object.values(take);
    const out = sets.map((list) => ({ geo: joinMeshes(list, inv), cast: list[0].castShadow, receive: list[0].receiveShadow }));
    for (const m of sets.flat()) hide(m);
    // 남은 것이 없으면 묶음을 통째로 쉬게 한다
    if (!left) {
      g.visible = false;
      rest(g, true);
    }
    // 붙고 난 뒤에야 조각을 읽을 수 있다
    setMade(out);
    return () => {
      g.visible = true;
      rest(g, false);
      for (const m of sets.flat()) show(m);
      for (const o of out) o.geo.dispose();
    };
  }, []);

  return (
    <>
      <group ref={inner}>{children}</group>
      {made.map((m, i) => (
        <mesh key={i} geometry={m.geo} material={mat} castShadow={m.cast} receiveShadow={m.receive} raycast={noRaycast} />
      ))}
    </>
  );
}

const noRaycast = () => {};

function canJoin(m: THREE.Mesh) {
  if (m instanceof THREE.InstancedMesh || m instanceof THREE.SkinnedMesh || Array.isArray(m.material) || !m.geometry.attributes.normal || m.children.length) return false;
  const mat = m.material;
  if (!(mat instanceof THREE.MeshToonMaterial || mat instanceof THREE.MeshBasicMaterial)) return false;
  if (!mat.visible || mat.transparent || mat.map || mat.vertexColors || mat.side !== THREE.FrontSide || mat.toneMapped === false) return false;
  return mat instanceof THREE.MeshBasicMaterial || mat.emissiveIntensity === 0 || mat.emissive.getHex() === 0;
}

function hide(m: THREE.Mesh) {
  m.visible = false;
}
/** 다시 움직일 일이 없는 묶음의 위치 계산을 쉬게 한다(그물 자리는 이미 정해졌다) */
function rest(g: THREE.Object3D, on: boolean) {
  g.updateMatrixWorld = on ? () => {} : THREE.Object3D.prototype.updateMatrixWorld;
}
function show(m: THREE.Mesh) {
  m.visible = true;
}
