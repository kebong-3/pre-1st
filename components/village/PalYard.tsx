"use client";

/** 놀이터 친구들 3D: 콩이는 뛰고, 사각이는 모래성을 쌓고, 매콤이는 용 미끄럼틀을 탄다. 놀이터 가까이 갔을 때만 그린다 */
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import Parts from "@/components/stage/Parts";
import { castLook, CHARACTERS } from "@/lib/cast";
import { localDateKey } from "@/lib/pet";
import type { Part } from "@/lib/stage";
import { dist, findPath, YARD } from "@/lib/village";
import { yardBusy } from "@/lib/yard";
import { PAL_IDS, SAND, SEEK, startPals, stepPals, type PalId } from "@/lib/yard-pals";
import { useHideUi } from "./hideUi";
import { greet, onPal, pals, usePalUi } from "./palUi";
import Pet3D from "./Pet3D";
import { player, useVillageUi, walkTo } from "./playerState";
import { labelTexture } from "./toon";

const FAR = YARD.r + 16;

export default function PalYard({ reduce }: { reduce: boolean }) {
  const [here, setHere] = useState(false);
  const hiding = useHideUi((s) => s.on);
  useEffect(
    () => () => {
      usePalUi.getState().stop();
      pals.sim = startPals();
    },
    [],
  );
  useFrame((_, dt) => {
    const d = dist(player.pos, YARD.pos);
    if (d < FAR !== here) setHere(d < FAR);
    if (d >= FAR) {
      if (usePalUi.getState().game) usePalUi.getState().stop();
      return;
    }
    const me = { pos: player.pos, y: yardBusy(player.yard) ? player.yard.b.y : 0 };
    for (const e of stepPals(pals.sim, me, dt)) onPal(e);
    const ui = usePalUi.getState();
    if (ui.asking && dist(player.pos, [pals.sim.pals[ui.asking].x, pals.sim.pals[ui.asking].z]) > 9) ui.close();
  });
  if (!here || hiding) return null;
  return (
    <>
      {PAL_IDS.map((id, i) => (
        <PalBody key={id} id={id} i={i} reduce={reduce} />
      ))}
      <Castle />
      <SeekMark />
    </>
  );
}

function PalBody({ id, i, reduce }: { id: PalId; i: number; reduce: boolean }) {
  const c = CHARACTERS[id];
  const g = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    const o = g.current;
    if (!o) return;
    const p = pals.sim.pals[id];
    const hop = p.hop > 0 && !reduce ? Math.sin(p.hop * Math.PI) * 0.9 : 0;
    o.position.set(p.x, p.y + hop + (p.roll > 0 ? 0.35 : 0), p.z);
    const ui = usePalUi.getState();
    // 노래하는 사각이는 등을 돌리고, 돌아볼 때는 이쪽을 본다
    const singing = id === "sagak" && pals.sim.game === "freeze" && pals.sim.phase === "sing";
    const want = singing ? Math.PI : !p.moving && (ui.asking === id || ui.game || dist(player.pos, [p.x, p.z]) < 4) ? Math.atan2(player.pos[0] - p.x, player.pos[1] - p.z) : p.ry;
    const diff = Math.atan2(Math.sin(want - o.rotation.y), Math.cos(want - o.rotation.y));
    o.rotation.y += diff * 0.18;
    o.rotation.x = p.roll > 0 && !reduce ? (1 - p.roll) * Math.PI * 4 : p.sliding ? -0.45 : 0;
    // 사각이의 느린 끄덕임
    o.rotation.z = singing && !reduce ? Math.sin(clock.elapsedTime * 3) * 0.08 : 0;
    if (!player.fly && !ui.game && !ui.asking && dist(player.pos, [p.x, p.z]) < 5) greet(id);
  });
  const tap = (e: ThreeEvent<MouseEvent>) => {
    if (e.delta > 12) return;
    e.stopPropagation();
    useVillageUi.getState().markWalked();
    const ui = usePalUi.getState();
    if (ui.game) return;
    const p = pals.sim.pals[id];
    if (dist(player.pos, [p.x, p.z]) > 6 && !yardBusy(player.yard)) walkTo(findPath(player.pos, [p.x, p.z]), () => usePalUi.getState().ask(id));
    else ui.ask(id);
  };
  return (
    <group ref={g} onClick={tap}>
      <group scale={1.2}>
        <Pet3D who={id} species={c.species} color={c.color} stage={2} look={castLook(id, localDateKey())} isMoving={() => pals.sim.pals[id].moving && !pals.sim.pals[id].sliding} phase={i * 1.7} />
      </group>
      <sprite position={[0, 2.7, 0]} scale={[2.6, 0.82, 1]}>
        <spriteMaterial map={labelTexture(c.name, "#E3FAFC")} depthWrite={false} />
      </sprite>
      <mesh position={[0, 0.9, 0]} visible={false}>
        <cylinderGeometry args={[1.3, 1.3, 2.4, 8]} />
        <meshBasicMaterial />
      </mesh>
    </group>
  );
}

const LAYER: Part[][] = [
  [["c", 0, 0.16, 0, 1.5, 0.32, 1.5, "#F4D58D"]],
  [["c", 0, 0.45, 0, 1.1, 0.3, 1.1, "#F2CC7A"], ["c", 0.62, 0.42, 0, 0.4, 0.5, 0.4, "#F4D58D"], ["c", -0.62, 0.42, 0, 0.4, 0.5, 0.4, "#F4D58D"]],
  [["c", 0, 0.8, 0, 0.75, 0.42, 0.75, "#F4D58D"], ["k", 0.62, 0.84, 0, 0.46, 0.36, 0.46, "#FF8787"], ["k", -0.62, 0.84, 0, 0.46, 0.36, 0.46, "#FF8787"]],
  [["k", 0, 1.24, 0, 0.9, 0.5, 0.9, "#4DABF7"], ["b", 0, 0.5, 0.54, 0.3, 0.4, 0.08, "#8D6E63"]],
  [["c", 0, 1.7, 0, 0.05, 0.6, 0.05, "#8D6E63"], ["b", 0.18, 1.88, 0, 0.36, 0.22, 0.03, "#FFD43B"], ["s", 0.55, 0.36, 0.5, 0.2, 0.2, 0.2, "#FFC9C9"]],
];
/** 사각이의 모래성: 한 층씩 올라간다 */
function Castle() {
  const refs = useRef<(THREE.Group | null)[]>([]);
  useFrame((_, dt) => {
    refs.current.forEach((o, i) => {
      if (!o) return;
      const to = i < pals.sim.sand ? 1 : 0.001;
      o.scale.setScalar(o.scale.x + (to - o.scale.x) * Math.min(1, dt * 5));
    });
  });
  return (
    <group position={[SAND[0], 0.03, SAND[1]]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
        <circleGeometry args={[1.35, 24]} />
        <meshBasicMaterial color="#F7E2AE" />
      </mesh>
      {LAYER.map((parts, i) => (
        <group key={i} scale={0.001} ref={(o) => void (refs.current[i] = o)}>
          <Parts parts={parts} />
        </group>
      ))}
    </group>
  );
}

/** 무궁화 꽃 놀이의 출발 자리 */
function SeekMark() {
  const on = usePalUi((s) => s.game === "freeze" && !s.won);
  if (!on) return null;
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[SEEK.from[0], 0.09, SEEK.from[1]]}>
      <ringGeometry args={[1.1, 1.45, 28]} />
      <meshBasicMaterial color="#F06595" transparent opacity={0.85} />
    </mesh>
  );
}
