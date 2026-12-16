"use client";

/**
 * 학교 텃밭(학교 서쪽 빈터): 해바라기 6칸.
 * 톡 → 펫이 밭가로 걸어가서 → 심기·물 주기(물방울) → 쑥 자라는 모습 → 한 줄 말.
 * 물을 준 날마다 한 단계씩 자라고, 시들지 않는다. 핀 해바라기를 톡 하면 씨앗 둘.
 */

import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { BLOOM_DAYS, plotStage, PLOTS, seedsLeft, tendLine, type Plot } from "@/lib/garden";
import { weatherOf } from "@/lib/nature";
import { localDateKey } from "@/lib/pet";
import { precipOf } from "@/lib/season";
import { playSfx } from "@/lib/sfx";
import { useAppStore } from "@/lib/store";
import { dist, findPath, GARDEN, plotPos, plotStand } from "@/lib/village";
import { useNatureUi } from "./natureUi";
import { SEASON } from "./seasonNow";
import { player, useVillageUi, walkTo } from "./playerState";
import { useStoryUi } from "./storyUi";
import { labelTexture, Toon } from "./toon";

/** 오늘 하늘: 비·눈이면 하늘이 텃밭에 물을 준다 */
const SKY = precipOf(SEASON, weatherOf(localDateKey()));

/** 매 프레임 읽는 효과(React 상태 아님) */
const fx = { waterAt: -1, plot: -1, growAt: Array.from({ length: PLOTS }, () => -1) };

function tendNow(i: number) {
  if (player.act || useNatureUi.getState().busy || useStoryUi.getState().talk) return;
  playSfx("tick");
  const stand = plotStand(i);
  const act = () => {
    if (dist(player.pos, stand) > 1.3) return;
    const [px, pz] = plotPos(i);
    player.ry = Math.atan2(px - player.pos[0], pz - player.pos[1]);
    const r = useAppStore.getState().tendPlot(i);
    const now = performance.now();
    if (r.kind === "plant" || r.kind === "water") {
      fx.waterAt = now;
      fx.plot = i;
      fx.growAt[i] = now + 650;
      playSfx("splash");
      setTimeout(() => playSfx(r.stage >= BLOOM_DAYS ? "song" : "sparkle"), 650);
    } else if (r.kind === "harvest") {
      fx.growAt[i] = now;
      playSfx("sparkle");
    } else playSfx("pop");
    setTimeout(() => useStoryUi.getState().open({ lines: [{ who: "pet", text: tendLine(r.kind, r.stage, SKY) }] }), r.kind === "water" || r.kind === "plant" ? 1300 : 400);
  };
  if (dist(player.pos, stand) < 0.6) act();
  else walkTo(findPath(player.pos, stand), act);
}

const PLOT_TAPS = Array.from({ length: PLOTS }, (_, i) => (e: ThreeEvent<MouseEvent>) => {
  if (e.delta > 12) return;
  e.stopPropagation();
  useVillageUi.getState().markWalked();
  useVillageUi.getState().setNear(null);
  tendNow(i);
});

export default function Garden({ reduce }: { reduce: boolean }) {
  const plots = useAppStore((s) => s.garden.plots);
  const hasSeed = useAppStore((s) => seedsLeft(s.nature, s.garden) > 0);
  const today = localDateKey();
  const sign = useMemo(() => labelTexture("학교 텃밭", "#FFF9DB"), []);
  const [gx, gz] = GARDEN.pos;
  const [hw, hd] = GARDEN.half;
  return (
    <group>
      {/* 흙 밭과 통나무 테두리 */}
      <mesh position={[gx, 0.06, gz]} receiveShadow>
        <boxGeometry args={[hw * 2, 0.12, hd * 2]} />
        <Toon color="#B88A5A" />
      </mesh>
      {[
        [0, -hd, hw * 2 + 0.3, 0.28],
        [0, hd, hw * 2 + 0.3, 0.28],
        [-hw, 0, 0.28, hd * 2],
        [hw, 0, 0.28, hd * 2],
      ].map(([dx, dz, w, d], k) => (
        <mesh key={k} position={[gx + dx, 0.14, gz + dz]} castShadow receiveShadow>
          <boxGeometry args={[w, 0.26, d]} />
          <Toon color="#A0714A" />
        </mesh>
      ))}
      {/* 팻말 */}
      <group position={[gx + hw + 0.75, 0, gz - 0.6]}>
        <mesh position={[0, 0.6, 0]} castShadow>
          <cylinderGeometry args={[0.07, 0.07, 1.2, 6]} />
          <Toon color="#8B5E3C" />
        </mesh>
        <sprite position={[0, 1.45, 0]} scale={[2, 0.62, 1]}>
          <spriteMaterial map={sign} depthWrite={false} />
        </sprite>
      </group>
      <WateringCan pos={[gx - hw - 0.6, gz + 1.1]} />
      {Array.from({ length: PLOTS }, (_, i) => (
        <PlotView key={i} i={i} plot={plots[i] ?? null} watered={!!plots[i]?.watered.includes(today)} hasSeed={hasSeed} reduce={reduce} />
      ))}
      <WaterDrops reduce={reduce} />
    </group>
  );
}

function PlotView({ i, plot, watered, hasSeed, reduce }: { i: number; plot: Plot | null; watered: boolean; hasSeed: boolean; reduce: boolean }) {
  const [x, z] = plotPos(i);
  const stage = plotStage(plot);
  const g = useRef<THREE.Group>(null);
  const hint = useRef<THREE.Group>(null);
  // 할 일 표시 높이: 식물 꼭대기보다 조금 위
  const hintY = 0.75 + STEM_H[stage] * 1.35 + (stage === 3 ? 0.35 : 0);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (g.current) {
      const k = (performance.now() - fx.growAt[i]) / 500;
      const pop = k >= 0 && k < 1 && !reduce ? Math.sin(k * Math.PI) * 0.3 : 0;
      g.current.scale.setScalar(1 + pop);
      g.current.rotation.z = reduce ? 0 : Math.sin(t * 1.4 + i) * 0.04 * stage;
    }
    if (hint.current) hint.current.position.y = hintY + (reduce ? 0 : Math.sin(t * 3 + i) * 0.1);
  });
  // 할 일이 있는 칸 위에 작은 표시: 씨앗(빈칸) / 물방울(오늘 아직) / 반짝(핀 꽃)
  const need = !plot ? (hasSeed ? "seed" : null) : stage >= BLOOM_DAYS ? null : watered ? null : "water";
  return (
    <group position={[x, 0.12, z]}>
      <mesh position={[0, 0.03, 0]} scale={[1, 0.35, 1]} receiveShadow>
        <sphereGeometry args={[0.55, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <Toon color={watered ? "#6E4A2C" : "#9A6B42"} />
      </mesh>
      <group ref={g}>
        <group scale={1.35}>{stage > 0 && <Sunflower stage={stage} />}</group>
      </group>
      {need && (
        <group ref={hint} position={[0, hintY, 0]}>
          <sprite scale={[0.62, 0.62, 1]}>
            <spriteMaterial map={hintTexture(need)} depthWrite={false} />
          </sprite>
        </group>
      )}
      <mesh position={[0, 0.9, 0]} onClick={PLOT_TAPS[i]}>
        <cylinderGeometry args={[0.78, 0.78, 2.2, 10]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
      </mesh>
    </group>
  );
}

/** 할 일 표시: 흰 동그라미 안에 씨앗(줄무늬) 또는 물방울 */
const hintTex = new Map<string, THREE.CanvasTexture>();
function hintTexture(kind: "seed" | "water") {
  const hit = hintTex.get(kind);
  if (hit) return hit;
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  g.fillStyle = "#FFFFFF";
  g.beginPath();
  g.arc(64, 64, 58, 0, Math.PI * 2);
  g.fill();
  g.lineWidth = 6;
  g.strokeStyle = kind === "seed" ? "#FAB005" : "#4DABF7";
  g.stroke();
  // 물방울/씨앗 모양(아래가 둥근 눈물방울)
  g.beginPath();
  g.moveTo(64, 22);
  g.bezierCurveTo(88, 52, 96, 70, 92, 84);
  g.arc(64, 82, 28, 0.05, Math.PI - 0.05);
  g.bezierCurveTo(32, 70, 40, 52, 64, 22);
  if (kind === "seed") {
    g.fillStyle = "#5C3A1E";
    g.fill();
    g.strokeStyle = "#F1E3C6";
    g.lineWidth = 5;
    for (const dx of [-12, 0, 12]) {
      g.beginPath();
      g.moveTo(64 + dx * 0.4, 36);
      g.lineTo(64 + dx, 104);
      g.stroke();
    }
  } else {
    g.fillStyle = "#4DABF7";
    g.fill();
    g.fillStyle = "rgba(255,255,255,.8)";
    g.beginPath();
    g.ellipse(54, 80, 6, 11, -0.3, 0, Math.PI * 2);
    g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  hintTex.set(kind, t);
  return t;
}

const STEM_H = [0, 0.22, 0.6, 1.05, 1.45];
const LEAF = "#51CF66";

function Leaf({ y, a, s }: { y: number; a: number; s: number }) {
  return (
    <mesh position={[Math.sin(a) * 0.14 * s, y, Math.cos(a) * 0.14 * s]} rotation={[0, a, 0.9]} scale={[0.22 * s, 0.05 * s, 0.12 * s]} castShadow>
      <sphereGeometry args={[1, 8, 6]} />
      <Toon color={LEAF} />
    </mesh>
  );
}

/** 1 싹 · 2 잎 · 3 꽃봉오리 · 4 해바라기 */
function Sunflower({ stage }: { stage: number }) {
  const h = STEM_H[stage];
  const petals = useMemo(() => Array.from({ length: 12 }, (_, k) => (k / 12) * Math.PI * 2), []);
  return (
    <group>
      <mesh position={[0, h / 2, 0]} castShadow>
        <cylinderGeometry args={[0.035 + stage * 0.008, 0.05 + stage * 0.01, h, 6]} />
        <Toon color="#40C057" />
      </mesh>
      <Leaf y={Math.min(h, 0.2)} a={0.6} s={stage === 1 ? 0.8 : 1} />
      <Leaf y={Math.min(h, 0.2)} a={0.6 + Math.PI} s={stage === 1 ? 0.8 : 1} />
      {stage >= 2 && (
        <>
          <Leaf y={h * 0.55} a={2.2} s={1.2} />
          <Leaf y={h * 0.55} a={2.2 + Math.PI} s={1.2} />
        </>
      )}
      {stage === 3 && (
        <mesh position={[0, h + 0.08, 0]} scale={[0.16, 0.2, 0.16]} castShadow>
          <sphereGeometry args={[1, 10, 8]} />
          <Toon color="#8CE99A" />
        </mesh>
      )}
      {stage >= 4 && (
        // 꽃은 화면 쪽(남쪽)을 보고 살짝 위로
        <group position={[0, h + 0.05, 0.05]} rotation={[-0.35, 0, 0]}>
          <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[0.24, 0.24, 0.08, 16]} />
            <Toon color="#7A4A1E" />
          </mesh>
          {petals.map((a) => (
            <mesh key={a} position={[Math.cos(a) * 0.36, Math.sin(a) * 0.36, -0.01]} rotation={[0, 0, a]} scale={[0.2, 0.08, 0.03]}>
              <sphereGeometry args={[1, 8, 6]} />
              <Toon color="#FFD43B" />
            </mesh>
          ))}
        </group>
      )}
    </group>
  );
}

function WateringCan({ pos }: { pos: [number, number] }) {
  return (
    <group position={[pos[0], 0, pos[1]]} rotation={[0, -0.6, 0]}>
      <mesh position={[0, 0.25, 0]} castShadow>
        <cylinderGeometry args={[0.22, 0.25, 0.45, 12]} />
        <Toon color="#4DABF7" />
      </mesh>
      <mesh position={[0.3, 0.33, 0]} rotation={[0, 0, -0.9]} castShadow>
        <cylinderGeometry args={[0.03, 0.05, 0.45, 6]} />
        <Toon color="#4DABF7" />
      </mesh>
      <mesh position={[-0.05, 0.55, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.13, 0.03, 6, 12, Math.PI]} />
        <Toon color="#339AF0" />
      </mesh>
    </group>
  );
}

/** 물 줄 때 칸 위로 떨어지는 물방울 */
function WaterDrops({ reduce }: { reduce: boolean }) {
  const g = useRef<THREE.Group>(null);
  const drops = useMemo(() => Array.from({ length: 10 }, (_, k) => [Math.cos(k * 2.4) * 0.3 * ((k % 3) + 1) * 0.5, (k % 4) * 0.12, Math.sin(k * 2.4) * 0.3 * ((k % 2) + 1) * 0.6] as const), []);
  useFrame(() => {
    const o = g.current;
    if (!o) return;
    const k = (performance.now() - fx.waterAt) / 900;
    const on = fx.waterAt > 0 && k >= 0 && k < 1 && !reduce;
    o.visible = on;
    if (!on) return;
    const [x, z] = plotPos(fx.plot);
    o.position.set(x, 0, z);
    o.children.forEach((c, n) => {
      const [dx, dy, dz] = drops[n];
      const f = (k * 2 + dy) % 1;
      c.position.set(dx, 1.6 - f * 1.5, dz);
    });
  });
  return (
    <group ref={g} visible={false}>
      {drops.map((_, n) => (
        <mesh key={n} scale={[0.06, 0.1, 0.06]}>
          <sphereGeometry args={[1, 8, 6]} />
          <meshBasicMaterial color="#74C0FC" />
        </mesh>
      ))}
    </group>
  );
}
