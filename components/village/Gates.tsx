"use client";

/** 새 나라로 가는 문 여섯 개 + 하늘을 도는 별빛 기차 + 떠다니는 열기구 */
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import Parts from "@/components/stage/Parts";
import { playSfx } from "@/lib/sfx";
import { put, type Part } from "@/lib/stage";
import * as K from "@/lib/stage-kit";
import { dist, findPath, GATES, gateStand, type Gate } from "@/lib/village";
import { useGateUi } from "./gateUi";
import { useHideUi } from "./hideUi";
import { player, useVillageUi, walkTo } from "./playerState";
import { labelTexture } from "./toon";

const C = K.RAINBOW;
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const car = (c: string, x: number): Part[] => [["b", x, 0.95, 0, 1.5, 1, 1.2, c], ["b", x, 1.55, 0, 1.6, 0.16, 1.3, "#FFFFFF"], ["b", x, 1.05, 0.61, 0.9, 0.46, 0.04, "*#FFF3BF"], ...[-0.45, 0.45].map((o): Part => ["c", x + o, 0.3, 0.5, 0.5, 0.16, 0.5, "#343A40", Math.PI / 2])];
const engine: Part[] = [["c", 0.2, 0.95, 0, 0.9, 1.7, 0.9, "#FF6B6B", 0, 0, Math.PI / 2], ["b", -0.75, 1.15, 0, 0.8, 1.5, 1.2, "#E03131"], ["b", -0.75, 1.98, 0, 1, 0.16, 1.4, "#FFD43B"], ["c", 0.7, 1.65, 0, 0.3, 0.7, 0.3, "#343A40"], ["k", 0.7, 2.05, 0, 0.5, 0.3, 0.5, "#FFD43B", Math.PI], ["s", 1.1, 0.95, 0, 0.5, 0.5, 0.5, "*#FFF3BF"], ...[-0.8, 0, 0.7].map((o): Part => ["c", o, 0.32, 0.52, 0.55, 0.16, 0.55, "#343A40", Math.PI / 2])];

const ART: Record<string, Part[]> = {
  station: [
    ["b", 0, 0.2, 0, 6.4, 0.4, 3.6, "#E8B27A"],
    ["b", -1.7, 1.7, -0.7, 2.6, 2.8, 1.9, "#FFF3BF"],
    ["k", -1.7, 3.9, -0.7, 3.9, 1.8, 3.2, "#FF6B6B"],
    ["c", -1.7, 2.6, 0.28, 0.8, 0.1, 0.8, "#FFFFFF", Math.PI / 2],
    ["b", -1.7, 2.7, 0.36, 0.06, 0.26, 0.04, "#343A40"],
    ["b", -1.7, 1.1, 0.27, 0.9, 1.6, 0.08, "#4DABF7"],
    ...put(engine, 1.7, 0.35, 0.5, -0.15),
    ...[0.2, 3].map((x): Part => ["c", x, 1.9, -1.3, 0.14, 3.4, 0.14, "#FFFFFF"]),
    ...put(K.bunting(3), 1.6, 3.6, -1.3),
  ],
  park: [
    ...[-1.9, 1.9].flatMap((x, i): Part[] => [["c", x, 1.9, 0, 0.8, 3.8, 0.8, i ? "#F783AC" : "#9775FA"], ["k", x, 4.3, 0, 1.3, 1.2, 1.3, "#FFD43B"]]),
    ...range(9).map((i): Part => ["s", -1.7 + i * 0.42, 3.5 + Math.sin((i / 8) * Math.PI) * 1.1, 0, 0.56, 0.56, 0.4, C[i % 7]]),
    ["t", 0, 1.9, -0.8, 2.4, 2.4, 1, "#FF8787"],
    ...range(6).map((i): Part => ["s", Math.cos(i * 1.047) * 1.05, 1.9 + Math.sin(i * 1.047) * 1.05, -0.7, 0.4, 0.4, 0.4, C[i]]),
    ["b", 0, 0.08, 0, 4.4, 0.16, 2, "#FFDEEB"],
  ],
  soccer: [
    ...[-1.7, 1.7].map((x): Part => ["c", x, 1.3, 0, 0.18, 2.6, 0.18, "#FFFFFF"]),
    ["b", 0, 2.6, 0, 3.6, 0.18, 0.18, "#FFFFFF"],
    ...range(9).map((i): Part => ["h", -1.6 + i * 0.4, 1.3, -0.9, 0.04, 2.5, 0.04, "#E9ECEF"]),
    ...range(6).map((i): Part => ["h", 0, 0.2 + i * 0.46, -0.9, 3.3, 0.04, 0.04, "#E9ECEF"]),
    ["s", 0, 3.6, 0, 1.6, 1.6, 1.6, "#FFFFFF"],
    ...range(6).map((i): Part => ["s", Math.cos(i * 1.047) * 0.62, 3.6 + Math.sin(i * 1.047) * 0.62, 0.36, 0.42, 0.42, 0.42, "#343A40"]),
  ],
  candy: [
    ...[-1.5, 1.5].flatMap((x) => range(6).map((i): Part => ["c", x, 0.3 + i * 0.55, 0, 0.44, 0.56, 0.44, i % 2 ? "#FFFFFF" : "#FF6B6B"])),
    ["b", 0, 3.4, 0, 3.8, 0.5, 0.7, "#DDA15E"],
    ...range(7).map((i): Part => ["s", -1.6 + i * 0.53, 3.75, 0, 0.44, 0.44, 0.44, C[i]]),
    ["b", 0, 1.5, -0.1, 2.3, 3, 0.24, "#8B5A34"],
    ...range(6).map((i): Part => ["b", i % 2 ? 0.5 : -0.5, 0.6 + Math.floor(i / 2) * 0.92, 0.05, 0.8, 0.72, 0.12, "#A9713F"]),
    ["s", 0.85, 1.4, 0.2, 0.3, 0.3, 0.3, "#FFD43B"],
    ["c", 0, 4.9, 0, 1.6, 0.3, 1.6, "#F783AC", Math.PI / 2],
    ["t", 0, 4.9, 0.12, 1, 1, 0.8, "#FFFFFF"],
  ],
  sea: [
    ["s", 0, 1.2, 0, 3.6, 2.2, 2, "#FFD43B"],
    ["b", 0.1, 2.5, 0, 1.1, 0.8, 0.9, "#FFA94D"],
    ["c", 0.3, 3.2, 0, 0.16, 1, 0.16, "#868E96"],
    ["b", 0.5, 3.7, 0, 0.6, 0.2, 0.2, "#868E96"],
    ...[-0.9, 0, 0.9].flatMap((x): Part[] => [["c", x, 1.35, 0.94 - Math.abs(x) * 0.13, 0.66, 0.14, 0.66, "#FFFFFF", Math.PI / 2], ["c", x, 1.35, 1 - Math.abs(x) * 0.13, 0.5, 0.12, 0.5, "*#74C0FC", Math.PI / 2]]),
    ["b", -1.9, 1.2, 0, 0.16, 1.5, 0.5, "#FF922B"],
    ["b", -1.9, 1.2, 0, 0.16, 0.5, 1.5, "#FF922B"],
    ...put(K.coral("#FF8787"), 2, 0, 0.6, 0, 0.7),
  ],
  moon: [
    ["c", 0, 0.12, 0, 3.2, 0.24, 3.2, "#CED4DA"],
    ["c", 0, 2.1, 0, 1.5, 2.6, 1.5, "#FFFFFF"],
    ["k", 0, 4.2, 0, 1.6, 1.6, 1.6, "#845EF7"],
    ["s", 0, 2.5, 0.68, 0.8, 0.8, 0.3, "*#74C0FC"],
    ["t", 0, 2.5, 0.74, 0.96, 0.96, 0.8, "#FFD43B"],
    ...[0, 1, 2].map((i): Part => ["b", Math.sin(i * 2.094) * 0.95, 0.9, Math.cos(i * 2.094) * 0.95, 0.2, 1.5, 0.9, "#845EF7", 0, i * 2.094]),
    ["k", 0, 0.6, 0, 0.9, 0.7, 0.9, "#495057"],
  ],
};

function goGate(g: Gate) {
  if (player.act) return;
  playSfx("tick");
  walkTo(findPath(player.pos, gateStand(g)), null);
}

export default function Gates({ reduce }: { reduce: boolean }) {
  const lights = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    lights.current?.children.forEach((o, i) => {
      const g = GATES[i];
      const d = dist(player.pos, g.pos);
      o.visible = d < 26;
      if (o.visible) o.position.y = 5.9 + (reduce ? 0 : Math.sin(t * 2 + i) * 0.15);
    });
    const at = useHideUi.getState().on || player.act || player.fly ? undefined : GATES.find((g) => dist(player.pos, gateStand(g)) < 1.3);
    const far = GATES.every((g) => dist(player.pos, gateStand(g)) > 2);
    if (at && !player.moving) useGateUi.getState().set(at.id);
    else if (far) useGateUi.getState().set(null);
  });
  return (
    <>
      {GATES.map((g) => (
        <group
          key={g.id}
          position={[g.pos[0], 0, g.pos[1]]}
          onClick={(e: ThreeEvent<MouseEvent>) => {
            if (e.delta > 12) return;
            e.stopPropagation();
            useVillageUi.getState().markWalked();
            useVillageUi.getState().setNear(null);
            goGate(g);
          }}
        >
          <Parts parts={ART[g.id]} />
        </group>
      ))}
      <group ref={lights}>
        {GATES.map((g) => (
          <sprite key={g.id} position={[g.pos[0], 5.9, g.pos[1] + 0.4]} scale={[3.4, 1.06, 1]}>
            <spriteMaterial map={labelTexture(`${g.emoji} ${g.label}`, "#FFF9DB")} transparent />
          </sprite>
        ))}
      </group>
      <SkyTrain reduce={reduce} />
      <Balloons reduce={reduce} />
    </>
  );
}

/** 하늘을 나는 것이 카메라 코앞을 지나가며 화면을 가리지 않게, 가까워지면 머리 위로 넘어간다(올릴 높이) */
const hopOver = (x: number, z: number, cam: THREE.Camera) => {
  const k = Math.min(1, Math.max(0, (20 - Math.hypot(x - cam.position.x, z - cam.position.z)) / 10));
  return k * k * (3 - 2 * k) * 12;
};

/** 별빛 기차: 하늘 위 무지개 길을 따라 마을을 한 바퀴 돈다 */
function SkyTrain({ reduce }: { reduce: boolean }) {
  const cars = useRef<THREE.Group>(null);
  const list = useMemo(() => [engine, car("#FFD43B", 0), car("#69DB7C", 0), car("#74C0FC", 0), car("#B197FC", 0)], []);
  const trail = useMemo(() => range(16).map((i): Part[] => [["s", 0, 1, 0, 0.5 - i * 0.02, 0.5 - i * 0.02, 0.5 - i * 0.02, `*${C[i % 7]}`]]), []);
  useFrame(({ clock, camera }) => {
    const t = reduce ? 1 : clock.elapsedTime;
    cars.current?.children.forEach((o, i) => {
      const a = t * 0.11 - (i < 5 ? i * 0.052 : 0.25 + (i - 5) * 0.022);
      const R = 40;
      const x = Math.cos(a) * R;
      const z = Math.sin(a) * R - 6;
      o.position.set(x, 13.5 + Math.sin(a * 5) * 1.6 + hopOver(x, z, camera), z);
      o.rotation.y = -a - Math.PI / 2;
      // 위아래로 흐르는 길에 맞춰 기울기
      o.rotation.z = Math.cos(a * 5) * 0.2;
    });
  });
  return (
    <group ref={cars}>
      {[...list, ...trail].map((p, i) => (
        <group key={i} scale={i < 5 ? 1.25 : 1}>
          <Parts parts={p} shadow={false} />
        </group>
      ))}
    </group>
  );
}

const balloon = (a: string, b: string): Part[] => [["s", 0, 4, 0, 4, 4.4, 4, a], ...range(4).map((i): Part => ["t", 0, 4, 0, 4.1, 4.5, 1, b, 0, (i * Math.PI) / 4]), ["b", 0, 0.4, 0, 1.2, 0.9, 1.2, "#C98F5C"], ...[[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]].map(([x, z]): Part => ["c", x, 1.5, z, 0.05, 1.8, 0.05, "#8A5A3C"])];
function Balloons({ reduce }: { reduce: boolean }) {
  const g = useRef<THREE.Group>(null);
  const list = useMemo(() => [balloon("#FF8787", "#FFF3BF"), balloon("#74C0FC", "#FFFFFF"), balloon("#FFD43B", "#FF922B")], []);
  useFrame(({ clock }) => {
    const t = reduce ? 0 : clock.elapsedTime;
    g.current?.children.forEach((o, i) => o.position.set(-34 + i * 30 + Math.sin(t * 0.08 + i * 2) * 8, 14 + i * 2.4 + Math.sin(t * 0.5 + i) * 0.8, -48 + i * 7));
  });
  return (
    <group ref={g}>
      {list.map((p, i) => (
        <group key={i}>
          <Parts parts={p} shadow={false} />
        </group>
      ))}
    </group>
  );
}
