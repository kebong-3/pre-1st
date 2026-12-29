import { createElement as h } from "react";
import * as THREE from "three";
import { describe, expect, it } from "vitest";
import { bake, joinMeshes } from "@/components/village/bake";
import { Toon } from "@/components/village/toon";

const ball = (r: number, props: object, color: string, basic = false) =>
  h("mesh", props, h("sphereGeometry", { args: [r, 8, 6] }), basic ? h("meshBasicMaterial", { color }) : h(Toon, { color }));

describe("조각 굽기", () => {
  it("여러 조각을 한 덩어리로 합치고 자리와 색을 지킨다", () => {
    const one = new THREE.SphereGeometry(1, 8, 6).attributes.position.count;
    const got = bake(h("group", { position: [10, 0, 0] }, ball(1, { key: 1 }, "#ff0000"), ball(1, { key: 2, position: [0, 5, 0] }, "#0000ff", true)))!;
    expect(got.solid.attributes.position.count).toBe(one * 2);
    got.solid.computeBoundingBox();
    expect(got.solid.boundingBox!.min.x).toBeCloseTo(9, 1);
    expect(got.solid.boundingBox!.max.y).toBeCloseTo(6, 1);
    const flat = got.solid.getAttribute("aFlat");
    expect([flat.getX(0), flat.getX(one)]).toEqual([0, 1]);
    expect(got.solid.getAttribute("color").getX(0)).toBeCloseTo(1);
  });
  it("작은 조각은 외곽선에서 뺀다", () => {
    expect(bake(ball(0.05, {}, "#fff"))!.line).toBeNull();
    expect(bake(ball(0.5, {}, "#fff"))!.line).not.toBeNull();
  });
  it("모르는 조각은 조용히 빠뜨리지 않고 알린다", () => {
    expect(() => bake(h("pointLight"))).toThrow();
  });
  it("거울처럼 뒤집힌 조각도 겉면이 바깥을 본다", () => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshToonMaterial());
    m.scale.x = -1;
    m.updateMatrixWorld();
    const g = joinMeshes([m], new THREE.Matrix4());
    const p = g.attributes.position;
    const [a, b, c] = [0, 1, 2].map((i) => new THREE.Vector3().fromBufferAttribute(p, g.index!.getX(i)));
    const face = b.clone().sub(a).cross(c.clone().sub(a)).normalize();
    expect(face.dot(new THREE.Vector3().fromBufferAttribute(g.attributes.normal, g.index!.getX(0)))).toBeGreaterThan(0.9);
  });
});
