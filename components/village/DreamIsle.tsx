"use client";

/**
 * 꿈 숲 섬(2부 끝에 열림): 호떡이와 방아 할머니가 몰래 만든 놀이터.
 * - 2부를 끝내기 전: 바다 건너 꽃나무 섬이 보이고, 다리 자리에 "뚝딱뚝딱 준비 중" 팻말
 * - 끝낸 뒤: 무지개 다리가 놓이고, 나무집 + 무지개 굴 미끄럼틀, 큰 그네, 모래성 쌓기, 파티 깃발
 * 꿈 숲에는 겨울에도 꽃이 핀다(계절과 상관없이 늘 봄).
 */

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { ACT_MS, BIG_SWING_LEN, BIG_SWING_PIVOT_Y, DREAM_SLIDE, nextSand, SAND_LEVELS, SAND_LINES, swingAngle, TREE_DECK_Y, TREE_LADDER } from "@/lib/playthings";
import { playSfx } from "@/lib/sfx";
import { useAppStore } from "@/lib/store";
import { speak } from "@/lib/tts";
import { DREAM, DREAM_BRIDGE, DREAM_PLAY, seeded, setDreamOpen, type Vec2 } from "@/lib/village";
import { Glow, LightPool } from "./glow";
import { ACT_TAPS, HitArea, startAct, tapper } from "./Playthings";
import { player } from "./playerState";
import { onGroundTap } from "./Scenery";
import { useStoryUi } from "./storyUi";
import { useTalePos } from "./taleState";
import Still from "./Still";
import { labelTexture, Toon } from "./toon";

const RAINBOW = ["#FF6B6B", "#FFA94D", "#FFE066", "#8CE99A", "#74C0FC", "#5C7CFA", "#B197FC"];
const BLOSSOM = ["#FFC9DE", "#D0BFFF", "#B2F2BB", "#FFEC99", "#A5D8FF"];
const WOOD = "#B07A4F";
const WOOD_DARK = "#8D5B3B";

/** 2부를 다 끝냈는지(무지개 다리) */
export function useDreamOpen() {
  return useAppStore((s) => s.taleDone.includes("t6"));
}

let welcomed = false;

export default function DreamIsle({ night, reduce }: { night: boolean; reduce: boolean }) {
  const open = useDreamOpen();
  useEffect(() => {
    setDreamOpen(open);
  }, [open]);
  // 처음 섬에 발을 디디면 환영 인사(한 번)
  useFrame(() => {
    if (!open || welcomed) return;
    if (player.fly || Math.hypot(player.pos[0] - DREAM.pos[0], player.pos[1] - DREAM.pos[1]) > DREAM.r - 1.6) return;
    welcomed = true;
    playSfx("song");
    const text = "호떡이와 할머니가 만든 놀이터야. 꿈 숲에는 겨울에도 꽃이 펴!";
    useStoryUi.getState().showToast({ icon: "🌳", title: "꿈 숲 놀이터에 온 걸 환영해!", text });
    speak(`꿈 숲 놀이터에 온 걸 환영해! ${text}`);
  });
  return (
    <group>
      <IsleGround />
      <Still key={String(open)}>
        <BlossomTrees />
        <Flowers />
        {open ? <RainbowBridge /> : <BridgeWork />}
        <Gate open={open} />
      </Still>
      <Still key={`h${night}${open}`}>
        <TreeHouse night={night} open={open} />
        <RainbowSlide />
      </Still>
      <BigSwing open={open} />
      <Sandbox open={open} />
      {open && <Bunting reduce={reduce} />}
      <SkyThread reduce={reduce} />
      <MongleCloud reduce={reduce} />
      <StarTrain reduce={reduce} />
      {night && <IsleLights />}
    </group>
  );
}

/* ---------- 땅 ---------- */

function IsleGround() {
  const [x, z] = DREAM.pos;
  return (
    <group position={[x, 0, z]}>
      <mesh position={[0, -1.1, 0]} receiveShadow>
        <cylinderGeometry args={[DREAM.r + 0.7, DREAM.r + 1.6, 1.6, 40]} />
        <Toon color="#F3D9A4" />
      </mesh>
      <mesh position={[0, -0.25, 0]} receiveShadow onClick={onGroundTap}>
        <cylinderGeometry args={[DREAM.r - 0.2, DREAM.r + 0.4, 0.5, 40]} />
        <Toon color="#9BE07A" />
      </mesh>
      {/* 가운데 둥근 잔디 마당 */}
      <mesh position={[-1.2, 0.012, 0.4]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow onClick={onGroundTap}>
        <circleGeometry args={[3.2, 32]} />
        <Toon color="#B5EB8F" />
      </mesh>
    </group>
  );
}

/** 섬 둘레 꽃나무(걸어 다니는 곳 바깥, 서쪽 입구는 비운다) */
function BlossomTrees() {
  const list = useMemo(() => {
    const rnd = seeded(41);
    const out: { p: Vec2; s: number; c: string }[] = [];
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2 + rnd() * 0.2;
      if (Math.abs(Math.atan2(Math.sin(a - Math.PI), Math.cos(a - Math.PI))) < 0.75) continue; // 다리 쪽
      if (Math.sin(a) > 0.4) continue; // 카메라 쪽(남쪽)은 비워서 놀이터가 보이게
      const r = DREAM.r - 0.9 + rnd() * 0.5;
      out.push({ p: [DREAM.pos[0] + Math.cos(a) * r, DREAM.pos[1] + Math.sin(a) * r], s: 0.85 + rnd() * 0.4, c: BLOSSOM[i % BLOSSOM.length] });
    }
    return out;
  }, []);
  return (
    <>
      {list.map(({ p, s, c }, i) => (
        <group key={i} position={[p[0], 0, p[1]]} scale={s}>
          <mesh position={[0, 0.7, 0]} castShadow>
            <cylinderGeometry args={[0.14, 0.2, 1.4, 7]} />
            <Toon color={WOOD_DARK} />
          </mesh>
          <mesh position={[0, 1.8, 0]} castShadow>
            <sphereGeometry args={[0.95, 12, 10]} />
            <Toon color={c} />
          </mesh>
          <mesh position={[0.5, 1.5, 0.3]}>
            <sphereGeometry args={[0.55, 10, 8]} />
            <Toon color={c} />
          </mesh>
          <mesh position={[-0.45, 1.55, -0.2]}>
            <sphereGeometry args={[0.5, 10, 8]} />
            <Toon color={c} />
          </mesh>
        </group>
      ))}
    </>
  );
}

/** 잔디 위 작은 꽃 */
function Flowers() {
  const list = useMemo(() => {
    const rnd = seeded(43);
    const out: { p: [number, number, number]; c: string }[] = [];
    for (let i = 0; i < 40; i++) {
      const a = rnd() * Math.PI * 2;
      const r = 1.5 + Math.sqrt(rnd()) * (DREAM.r - 2.4);
      out.push({ p: [DREAM.pos[0] + Math.cos(a) * r, 0.08, DREAM.pos[1] + Math.sin(a) * r], c: RAINBOW[i % RAINBOW.length] });
    }
    return out;
  }, []);
  return (
    <>
      {list.map(({ p, c }, i) => (
        <group key={i} position={p}>
          <mesh>
            <sphereGeometry args={[0.09, 6, 5]} />
            <Toon color={c} />
          </mesh>
          <mesh position={[0, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.16, 6]} />
            <Toon color="#FFFFFF" />
          </mesh>
        </group>
      ))}
    </>
  );
}

/* ---------- 다리 ---------- */

function RainbowBridge() {
  const { x0, x1, z, half } = DREAM_BRIDGE;
  const n = 14;
  const planks = useMemo(() => Array.from({ length: n }, (_, i) => x0 - 0.6 + ((x1 - x0 + 1.2) * (i + 0.5)) / n), [x0, x1]);
  const arch = (x: number) => 0.22 + Math.sin(((x - x0 + 0.6) / (x1 - x0 + 1.2)) * Math.PI) * 0.35;
  return (
    <group onClick={onGroundTap}>
      {planks.map((x, i) => (
        <mesh key={x} position={[x, arch(x), z]} castShadow receiveShadow>
          <boxGeometry args={[(x1 - x0 + 1.2) / n - 0.06, 0.12, half * 2 + 0.3]} />
          <Toon color={RAINBOW[i % RAINBOW.length]} />
        </mesh>
      ))}
      {[-1, 1].map((side) =>
        planks
          .filter((_, i) => i % 3 === 0)
          .map((x) => (
            <group key={`${side}${x}`}>
              <mesh position={[x, arch(x) + 0.35, z + side * (half + 0.12)]}>
                <cylinderGeometry args={[0.05, 0.05, 0.7, 6]} />
                <Toon color="#FFFFFF" />
              </mesh>
              <mesh position={[x, arch(x) + 0.72, z + side * (half + 0.12)]}>
                <sphereGeometry args={[0.08, 8, 6]} />
                <Toon color="#FFE066" />
              </mesh>
            </group>
          )),
      )}
      {/* 기둥은 물속까지 */}
      {[x0 + 0.5, (x0 + x1) / 2, x1 - 0.5].map((x) => (
        <mesh key={x} position={[x, -0.6, z]}>
          <cylinderGeometry args={[0.16, 0.16, 1.6, 8]} />
          <Toon color={WOOD_DARK} />
        </mesh>
      ))}
    </group>
  );
}

/** 다리 놓기 전: 물속 기둥 몇 개 + 팻말 */
function BridgeWork() {
  const { x0, x1, z } = DREAM_BRIDGE;
  const sign = useMemo(() => labelTexture("🔨 뚝딱뚝딱 준비 중", "#FFF3BF"), []);
  return (
    <group>
      {[x0 + 1.2, (x0 + x1) / 2, x1 - 0.6].map((x) => (
        <mesh key={x} position={[x, -0.3, z]}>
          <cylinderGeometry args={[0.16, 0.16, 1.2, 8]} />
          <Toon color={WOOD_DARK} />
        </mesh>
      ))}
      <group position={[x0 - 0.2, 0, z + 1.3]}>
        <mesh position={[0, 0.6, 0]} castShadow>
          <cylinderGeometry args={[0.06, 0.06, 1.2, 6]} />
          <Toon color={WOOD_DARK} />
        </mesh>
        <mesh position={[0, 1.35, 0]} rotation={[0, -Math.PI / 2, 0]}>
          <planeGeometry args={[2.1, 0.66]} />
          <meshBasicMaterial map={sign} transparent toneMapped={false} side={THREE.DoubleSide} />
        </mesh>
      </group>
    </group>
  );
}

/** 섬 입구 무지개 문 */
function Gate({ open }: { open: boolean }) {
  const [x, z] = DREAM_PLAY.gate;
  const sign = useMemo(() => labelTexture("🌳 꿈 숲 놀이터", "#FFFFFF"), []);
  return (
    <group position={[x, 0, z]}>
      {[-1.5, 1.5].map((dz) => (
        <mesh key={dz} position={[0, 1.1, dz]} castShadow>
          <cylinderGeometry args={[0.12, 0.14, 2.2, 8]} />
          <Toon color="#FFFFFF" />
        </mesh>
      ))}
      {RAINBOW.slice(0, 5).map((c, i) => (
        <mesh key={c} position={[0, 2.1, 0]} rotation={[0, Math.PI / 2, 0]}>
          <torusGeometry args={[1.5 - i * 0.09, 0.05, 6, 24, Math.PI]} />
          <Toon color={c} />
        </mesh>
      ))}
      <mesh position={[0.05, 2.55, 0]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[1.9, 0.6]} />
        <meshBasicMaterial map={sign} transparent toneMapped={false} side={THREE.DoubleSide} />
      </mesh>
      {!open && (
        // 아직이면 리본으로 묶어 둔다
        <mesh position={[0, 1, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.06, 0.06, 3, 6]} />
          <Toon color="#FF6B8B" />
        </mesh>
      )}
    </group>
  );
}

/* ---------- 나무집 + 무지개 굴 미끄럼틀 ---------- */

function TreeHouse({ night, open }: { night: boolean; open: boolean }) {
  const [x, z] = DREAM_PLAY.tree;
  const lx = TREE_LADDER[0] - x;
  return (
    <group position={[x, 0, z]}>
      {/* 굵은 둥치와 뿌리 */}
      <mesh position={[0, 1.7, 0]} castShadow>
        <cylinderGeometry args={[0.6, 0.95, 3.4, 12]} />
        <Toon color={WOOD} />
      </mesh>
      {[0, 1.6, 3.2, 4.6].map((a) => (
        <mesh key={a} position={[Math.cos(a) * 0.9, 0.15, Math.sin(a) * 0.9]} rotation={[0, -a, 0.9]} castShadow>
          <capsuleGeometry args={[0.16, 0.6, 4, 8]} />
          <Toon color={WOOD_DARK} />
        </mesh>
      ))}
      {/* 둥근 발판과 난간 */}
      <mesh position={[0, TREE_DECK_Y - 0.08, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[1.75, 1.75, 0.16, 20]} />
        <Toon color="#D9A877" />
      </mesh>
      {Array.from({ length: 14 }, (_, i) => (i / 14) * Math.PI * 2)
        .filter((a) => Math.abs(a - Math.PI) > 0.3 && Math.abs(a - Math.PI / 2) > 0.35)
        .map((a) => (
          <mesh key={a} position={[Math.cos(a) * 1.65, TREE_DECK_Y + 0.25, Math.sin(a) * 1.65]}>
            <cylinderGeometry args={[0.04, 0.04, 0.5, 5]} />
            <Toon color="#FFFFFF" />
          </mesh>
        ))}
      <mesh position={[0, TREE_DECK_Y + 0.5, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.65, 0.04, 6, 32]} />
        <Toon color="#FFFFFF" />
      </mesh>
      {/* 작은 집: 둥근 창이 바다를 본다 */}
      <group position={[0.1, TREE_DECK_Y, -0.55]}>
        <mesh position={[0, 0.65, 0]} castShadow>
          <boxGeometry args={[1.5, 1.3, 1.1]} />
          <Toon color="#FFF3BF" />
        </mesh>
        <mesh position={[0, 1.65, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
          <coneGeometry args={[1.25, 0.8, 4]} />
          <Toon color="#FF8FB1" />
        </mesh>
        <mesh position={[0.35, 0.75, 0.56]}>
          <circleGeometry args={[0.26, 20]} />
          <meshBasicMaterial color={night ? "#FFD8A8" : "#A5D8FF"} toneMapped={false} />
        </mesh>
        <mesh position={[0.35, 0.75, 0.57]}>
          <torusGeometry args={[0.26, 0.05, 6, 20]} />
          <Toon color={WOOD_DARK} />
        </mesh>
        <mesh position={[-0.35, 0.5, 0.56]}>
          <boxGeometry args={[0.42, 0.75, 0.04]} />
          <Toon color="#B197FC" />
        </mesh>
        {night && <Glow position={[0.35, 0.75, 0.75]} color="#FFC078" size={1.4} />}
      </group>
      {/* 사다리(서쪽) */}
      <group position={[lx, 0, 0]}>
        {[-0.3, 0.3].map((dz) => (
          <mesh key={dz} position={[0.1, TREE_DECK_Y / 2, dz]} rotation={[0, 0, -0.08]}>
            <cylinderGeometry args={[0.05, 0.05, TREE_DECK_Y + 0.3, 6]} />
            <Toon color="#FFD43B" />
          </mesh>
        ))}
        {[0.35, 0.8, 1.25, 1.7, 2.15].map((y) => (
          <mesh key={y} position={[0.1 + y * 0.03, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.04, 0.04, 0.6, 5]} />
            <Toon color="#FFD43B" />
          </mesh>
        ))}
      </group>
      {/* 꽃 핀 우듬지 */}
      {(
        [
          [0, 5.2, 0, 1.8, "#8CE99A"],
          [1.2, 4.7, 0.4, 1.2, "#FFC9DE"],
          [-1.1, 4.8, -0.3, 1.25, "#B2F2BB"],
          [0.2, 4.6, -1.2, 1.1, "#D0BFFF"],
          [-0.3, 6.2, 0.2, 1.0, "#FFC9DE"],
        ] as const
      ).map(([px, py, pz, r, c], i) => (
        <mesh key={i} position={[px, py, pz]} castShadow>
          <sphereGeometry args={[r, 14, 12]} />
          <Toon color={c} />
        </mesh>
      ))}
      <mesh position={[0, 3.9, 0]}>
        <cylinderGeometry args={[0.35, 0.5, 1.8, 8]} />
        <Toon color={WOOD} />
      </mesh>
      {open && <HitArea pos={[0, 2.2, 0]} r={1.8} h={4.6} onTap={ACT_TAPS.tree} />}
    </group>
  );
}

/** 미끄럼판(띠) + 무지개 고리 굴 */
function RainbowSlide() {
  const { ribbon, hoops, posts } = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3(DREAM_SLIDE.map((p) => new THREE.Vector3(...p)));
    const n = 48;
    const up = new THREE.Vector3(0, 1, 0);
    const pos: number[] = [];
    const idx: number[] = [];
    for (let i = 0; i <= n; i++) {
      const u = i / n;
      const p = curve.getPointAt(u);
      const t = curve.getTangentAt(u);
      const side = new THREE.Vector3().crossVectors(t, up).normalize();
      const w = 0.42;
      const lip = 0.2;
      for (const [s, h] of [
        [-w - 0.06, lip],
        [-w, 0],
        [w, 0],
        [w + 0.06, lip],
      ])
        pos.push(p.x + side.x * s, p.y + h, p.z + side.z * s);
      if (i < n)
        for (let k = 0; k < 3; k++) {
          const a = i * 4 + k;
          const b = a + 4;
          idx.push(a, b, a + 1, a + 1, b, b + 1);
        }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    const hoops = RAINBOW.map((c, i) => {
      const u = 0.12 + (i / (RAINBOW.length - 1)) * 0.8;
      const p = curve.getPointAt(u);
      const t = curve.getTangentAt(u);
      const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), t);
      return { c, p: [p.x, p.y + 0.15, p.z] as [number, number, number], q: [q.x, q.y, q.z, q.w] as [number, number, number, number] };
    });
    const posts = [0.3, 0.55, 0.8].map((u) => curve.getPointAt(u)).map((p) => [p.x, p.y, p.z] as [number, number, number]);
    return { ribbon: g, hoops, posts };
  }, []);
  return (
    <group>
      <mesh geometry={ribbon} castShadow receiveShadow>
        <meshToonMaterial color="#FFF3BF" side={THREE.DoubleSide} />
      </mesh>
      {hoops.map(({ c, p, q }) => (
        <mesh key={c} position={p} quaternion={q}>
          <torusGeometry args={[0.62, 0.07, 6, 20, Math.PI * 1.2]} />
          <Toon color={c} />
        </mesh>
      ))}
      {posts.map((p, i) => (
        <mesh key={i} position={[p[0], p[1] / 2 - 0.05, p[2]]}>
          <cylinderGeometry args={[0.06, 0.06, p[1], 6]} />
          <Toon color="#FFFFFF" />
        </mesh>
      ))}
    </group>
  );
}

/* ---------- 큰 그네 ---------- */

function BigSwing({ open }: { open: boolean }) {
  const seat = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!seat.current) return;
    const a = player.act;
    seat.current.rotation.x = a?.kind === "bigswing" ? -swingAngle((performance.now() - a.start) / a.dur) * 1.25 : Math.sin(clock.elapsedTime * 1.1) * 0.05;
  });
  const [x, z] = DREAM_PLAY.swing;
  return (
    <group position={[x, 0, z]}>
      {[-1.5, 1.5].map((sx) => (
        <group key={sx} position={[sx, 0, 0]}>
          {[-0.7, 0.7].map((dz) => (
            <mesh key={dz} position={[0, BIG_SWING_PIVOT_Y / 2, dz / 2]} rotation={[dz > 0 ? -0.2 : 0.2, 0, 0]} castShadow>
              <cylinderGeometry args={[0.09, 0.1, BIG_SWING_PIVOT_Y + 0.25, 8]} />
              <Toon color="#FFFFFF" />
            </mesh>
          ))}
        </group>
      ))}
      <mesh position={[0, BIG_SWING_PIVOT_Y, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.1, 0.1, 3.2, 8]} />
        <Toon color="#B197FC" />
      </mesh>
      {/* 꽃줄 */}
      {RAINBOW.map((c, i) => (
        <mesh key={c} position={[-1.35 + i * 0.45, BIG_SWING_PIVOT_Y + 0.12, 0]}>
          <sphereGeometry args={[0.11, 8, 6]} />
          <Toon color={c} />
        </mesh>
      ))}
      <group ref={seat} position={[0, BIG_SWING_PIVOT_Y, 0]}>
        {[-0.42, 0.42].map((rx) => (
          <mesh key={rx} position={[rx, -BIG_SWING_LEN / 2, 0]}>
            <cylinderGeometry args={[0.025, 0.025, BIG_SWING_LEN, 5]} />
            <Toon color="#FFC9DE" />
          </mesh>
        ))}
        <mesh position={[0, -BIG_SWING_LEN, 0]} castShadow>
          <boxGeometry args={[1, 0.1, 0.48]} />
          <Toon color="#FF8FB1" />
        </mesh>
      </group>
      {open && <HitArea pos={[0, 1.4, 0]} r={1.7} h={3} onTap={ACT_TAPS.bigswing} />}
    </group>
  );
}

/* ---------- 모래 놀이터 ---------- */

let sandLevel = 0;

function Sandbox({ open }: { open: boolean }) {
  const [level, setLevel] = useState(sandLevel);
  const flag = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (flag.current) flag.current.rotation.y = Math.sin(clock.elapsedTime * 2) * 0.3;
  });
  const tap = useMemo(
    () =>
      tapper(() =>
        startAct("sand", () => {
          setTimeout(() => {
            sandLevel = nextSand(sandLevel);
            setLevel(sandLevel);
            const done = sandLevel === SAND_LEVELS;
            playSfx(done ? "sparkle" : "pop");
            speak(SAND_LINES[sandLevel - 1]);
          }, ACT_MS.sand * 0.7);
        }),
      ),
    [],
  );
  const [x, z] = DREAM_PLAY.sand;
  return (
    <group position={[x, 0, z]}>
      {/* 나무 테두리 + 모래 */}
      {(
        [
          [0, -1.2, 2.5, 0.25],
          [0, 1.2, 2.5, 0.25],
          [-1.2, 0, 0.25, 2.5],
          [1.2, 0, 0.25, 2.5],
        ] as const
      ).map(([px, pz, w, d], i) => (
        <mesh key={i} position={[px, 0.15, pz]} castShadow>
          <boxGeometry args={[w, 0.3, d]} />
          <Toon color={WOOD} />
        </mesh>
      ))}
      <mesh position={[0, 0.1, 0]} receiveShadow>
        <boxGeometry args={[2.2, 0.18, 2.2]} />
        <Toon color="#FBE3B0" />
      </mesh>
      {/* 양동이와 삽 */}
      <mesh position={[0.75, 0.33, 0.7]} castShadow>
        <cylinderGeometry args={[0.2, 0.15, 0.3, 10]} />
        <Toon color="#74C0FC" />
      </mesh>
      <mesh position={[0.7, 0.25, -0.75]} rotation={[0, 0.6, 1.2]}>
        <boxGeometry args={[0.1, 0.5, 0.06]} />
        <Toon color="#FF6B6B" />
      </mesh>
      {/* 모래성: 톡 할 때마다 한 층 */}
      {level >= 1 && (
        <mesh position={[-0.15, 0.38, 0]} castShadow>
          <cylinderGeometry args={[0.6, 0.66, 0.4, 12]} />
          <Toon color="#F2C987" />
        </mesh>
      )}
      {level >= 2 && (
        <mesh position={[-0.15, 0.73, 0]} castShadow>
          <cylinderGeometry args={[0.4, 0.45, 0.32, 12]} />
          <Toon color="#F2C987" />
        </mesh>
      )}
      {level >= 3 && (
        <>
          <mesh position={[-0.15, 1.02, 0]} castShadow>
            <coneGeometry args={[0.3, 0.32, 12]} />
            <Toon color="#F2C987" />
          </mesh>
          <group ref={flag} position={[-0.15, 1.18, 0]}>
            <mesh position={[0, 0.25, 0]}>
              <cylinderGeometry args={[0.015, 0.015, 0.5, 4]} />
              <Toon color="#FFFFFF" />
            </mesh>
            <mesh position={[0.12, 0.42, 0]}>
              <boxGeometry args={[0.24, 0.15, 0.01]} />
              <Toon color="#FF6B8B" />
            </mesh>
          </group>
        </>
      )}
      {open && <HitArea pos={[0, 0.6, 0]} r={1.4} h={1.6} onTap={tap} />}
    </group>
  );
}

/* ---------- 꼬깔이 파티 깃발 ---------- */

function Bunting({ reduce }: { reduce: boolean }) {
  const g = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!g.current || reduce) return;
    g.current.children.forEach((c, i) => (c.rotation.x = Math.sin(clock.elapsedTime * 2.4 + i) * 0.25));
  });
  // 나무집 발판 → 그네 기둥 위로 늘어진 줄
  const a: [number, number, number] = [DREAM_PLAY.tree[0] - 1.4, TREE_DECK_Y + 0.6, DREAM_PLAY.tree[1] + 0.4];
  const b: [number, number, number] = [DREAM_PLAY.swing[0] + 1.5, BIG_SWING_PIVOT_Y, DREAM_PLAY.swing[1]];
  const n = 11;
  const flags = Array.from({ length: n }, (_, i) => {
    const t = (i + 0.5) / n;
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * 0.5, a[2] + (b[2] - a[2]) * t] as [number, number, number];
  });
  const yaw = Math.atan2(b[0] - a[0], b[2] - a[2]);
  return (
    <group ref={g}>
      {flags.map((p, i) => (
        <mesh key={i} position={p} rotation={[0, yaw + Math.PI / 2, 0]}>
          <coneGeometry args={[0.16, 0.34, 3]} />
          <Toon color={RAINBOW[i % RAINBOW.length]} />
        </mesh>
      ))}
    </group>
  );
}

/* ---------- 3부: 하늘로 이어진 빨간 실 ---------- */

/** 나무집 꼭대기에서 구름 위 별빛 기차역 쪽으로(매듭을 다 풀면 보인다) */
function SkyThread({ reduce }: { reduce: boolean }) {
  const taleDone = useAppStore((s) => s.taleDone);
  const tp = useTalePos();
  const show = taleDone.includes("t7") || (tp?.chapter.id === "t7" && tp.index >= 2) || (tp?.chapter.part === 3 && tp.chapter.id !== "t7");
  const { tube, bows } = useMemo(() => {
    const [x, z] = DREAM_PLAY.tree;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(x, 6.6, z),
      new THREE.Vector3(x + 1.5, 12, z - 4),
      new THREE.Vector3(x - 2, 22, z - 14),
      new THREE.Vector3(x - 8, 34, z - 30),
      new THREE.Vector3(x - 16, 46, z - 48),
    ]);
    const bows = [0.15, 0.32, 0.5, 0.68].map((u) => curve.getPointAt(u)).map((p) => [p.x, p.y, p.z] as [number, number, number]);
    return { tube: new THREE.TubeGeometry(curve, 80, 0.07, 6, false), bows };
  }, []);
  const glow = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!glow.current || reduce) return;
    glow.current.children.forEach((c, i) => c.scale.setScalar(1.6 + Math.sin(clock.elapsedTime * 2 + i) * 0.35));
  });
  if (!show) return null;
  return (
    <group>
      <mesh geometry={tube}>
        <meshBasicMaterial color="#FF4D5E" toneMapped={false} fog={false} />
      </mesh>
      <group ref={glow}>
        {bows.map((p, i) => (
          <Glow key={i} position={p} color="#FF8A8A" size={1.6} />
        ))}
      </group>
    </group>
  );
}

/* ---------- 3부 3장: 하늘을 빙글빙글 도는 별빛 기차 ---------- */

const TRAIN_CARS = ["#FF8FB8", "#74C0FC", "#FFD43B"];
const TRAIN_GAP = 0.045;

/** 입학식 날(3부 3장 장면부터) 꿈 숲 섬 하늘에 별빛 기차역과 기차가 생긴다 */
function StarTrain({ reduce }: { reduce: boolean }) {
  const taleDone = useAppStore((s) => s.taleDone);
  const tp = useTalePos();
  const show = taleDone.includes("t9") || (tp?.chapter.id === "t9" && tp.index >= 3);
  const { curve, rail, stars, station } = useMemo(() => {
    const [cx, cz] = [DREAM.pos[0], DREAM.pos[1] - 1.2];
    const pts = Array.from({ length: 16 }, (_, k) => {
      const a = (k / 16) * Math.PI * 2;
      return new THREE.Vector3(cx + Math.cos(a) * 6.4, 6.4 + Math.sin(a * 2) * 0.5, cz + Math.sin(a) * 4.6);
    });
    const curve = new THREE.CatmullRomCurve3(pts, true);
    const stars = [0.06, 0.19, 0.31, 0.44, 0.56, 0.69, 0.81, 0.94].map((u) => curve.getPointAt(u)).map((p) => [p.x, p.y - 0.12, p.z] as [number, number, number]);
    const sp = curve.getPointAt(0.75);
    return { curve, rail: new THREE.TubeGeometry(curve, 120, 0.05, 5, true), stars, station: [sp.x, sp.y, sp.z] as [number, number, number] };
  }, []);
  const cars = useRef<(THREE.Group | null)[]>([]);
  const puffs = useRef<THREE.Group>(null);
  const tmp = useMemo(() => ({ p: new THREE.Vector3(), q: new THREE.Vector3() }), []);
  useFrame(({ clock }) => {
    if (!show) return;
    const t = clock.elapsedTime;
    // 역(0.75)에서 잠깐 쉬었다가 한 바퀴(움직임 줄이기면 역에 서 있다)
    const lap = 26;
    const ph = reduce ? 0 : (t % lap) / lap;
    const head = 0.75 + (ph < 0.15 ? 0 : (ph - 0.15) / 0.85);
    cars.current.forEach((g, k) => {
      if (!g) return;
      const u = (((head - k * TRAIN_GAP) % 1) + 1) % 1;
      curve.getPointAt(u, tmp.p);
      curve.getPointAt((u + 0.01) % 1, tmp.q);
      g.position.copy(tmp.p);
      g.lookAt(tmp.q);
    });
    if (puffs.current && cars.current[0]) {
      puffs.current.position.copy(cars.current[0].position);
      puffs.current.children.forEach((c, k) => {
        const f = reduce ? 0.5 : ((t * 0.8 + k / 3) % 1);
        c.position.set(0, 0.55 + f * 0.9, 0);
        c.scale.setScalar(0.12 + f * 0.22);
      });
    }
  });
  if (!show) return null;
  return (
    <group>
      <mesh geometry={rail}>
        <meshBasicMaterial color="#FFE8A3" toneMapped={false} fog={false} />
      </mesh>
      {stars.map((p, i) => (
        <Glow key={i} position={p} color="#FFE066" size={0.9} />
      ))}
      <StarStation pos={station} />
      {[0, 1, 2, 3].map((k) => (
        <group key={k} ref={(g) => { cars.current[k] = g; }}>
          {k === 0 ? <Engine /> : <TrainCar color={TRAIN_CARS[(k - 1) % TRAIN_CARS.length]} />}
        </group>
      ))}
      <group ref={puffs}>
        {[0, 1, 2].map((k) => (
          <mesh key={k}>
            <sphereGeometry args={[1, 10, 8]} />
            <meshBasicMaterial color="#FFFFFF" transparent opacity={0.85} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

/** 기관차: 남색 몸통 + 금빛 굴뚝 + 별 헤드라이트(앞 = +z) */
function Engine() {
  return (
    <group position={[0, 0.18, 0]}>
      <mesh castShadow position={[0, 0.12, 0.12]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.2, 0.2, 0.62, 14]} />
        <Toon color="#4C6EF5" />
      </mesh>
      <mesh castShadow position={[0, 0.22, -0.26]}>
        <boxGeometry args={[0.44, 0.5, 0.34]} />
        <Toon color="#3B5BDB" />
      </mesh>
      <mesh position={[0, 0.5, -0.26]}>
        <boxGeometry args={[0.52, 0.06, 0.42]} />
        <Toon color="#FFD43B" />
      </mesh>
      <mesh position={[0, 0.42, 0.28]}>
        <cylinderGeometry args={[0.07, 0.05, 0.22, 10]} />
        <Toon color="#FFD43B" />
      </mesh>
      <mesh position={[0, 0.12, 0.44]}>
        <sphereGeometry args={[0.07, 10, 8]} />
        <meshBasicMaterial color="#FFF3BF" toneMapped={false} />
      </mesh>
      {[-0.17, 0.17].map((x) => [-0.22, 0.2].map((z) => (
        <mesh key={`${x}${z}`} position={[x * 1.3, -0.1, z]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.09, 0.09, 0.05, 12]} />
          <Toon color="#FF6B6B" />
        </mesh>
      )))}
    </group>
  );
}

/** 객차: 파스텔 몸통 + 노랗게 빛나는 창문 */
function TrainCar({ color }: { color: string }) {
  return (
    <group position={[0, 0.18, 0]}>
      <mesh castShadow position={[0, 0.16, 0]}>
        <boxGeometry args={[0.44, 0.42, 0.56]} />
        <Toon color={color} />
      </mesh>
      <mesh position={[0, 0.4, 0]}>
        <boxGeometry args={[0.5, 0.06, 0.62]} />
        <Toon color="#FFFFFF" />
      </mesh>
      {[-1, 1].map((sx) => (
        <mesh key={sx} position={[sx * 0.225, 0.2, 0]}>
          <boxGeometry args={[0.01, 0.14, 0.34]} />
          <meshBasicMaterial color="#FFF3BF" toneMapped={false} />
        </mesh>
      ))}
      {[-0.17, 0.17].map((x) => [-0.18, 0.18].map((z) => (
        <mesh key={`${x}${z}`} position={[x * 1.3, -0.08, z]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.08, 0.08, 0.05, 12]} />
          <Toon color="#495057" />
        </mesh>
      )))}
    </group>
  );
}

/** 구름 위 역: 솜구름 승강장 + 표지판 */
function StarStation({ pos }: { pos: [number, number, number] }) {
  const sign = useMemo(() => labelTexture("🚂 별빛 기차역", "#FFF9DB"), []);
  return (
    <group position={[pos[0], pos[1] - 0.35, pos[2]]}>
      {(
        [
          [0, 0, 0, 0.7],
          [-0.8, 0.05, 0.2, 0.55],
          [0.8, 0.05, -0.1, 0.6],
          [0.2, -0.1, 0.6, 0.5],
        ] as const
      ).map(([x, y, z, r], i) => (
        <mesh key={i} position={[x, y, z]} scale={[1, 0.5, 1]}>
          <sphereGeometry args={[r, 14, 10]} />
          <Toon color="#FFFFFF" emissive="#FFFFFF" emissiveIntensity={0.4} />
        </mesh>
      ))}
      <mesh position={[0.9, 0.7, 0.4]}>
        <cylinderGeometry args={[0.03, 0.03, 0.9, 6]} />
        <Toon color="#FFD43B" />
      </mesh>
      <sprite position={[0.9, 1.3, 0.4]} scale={[1.6, 0.5, 1]}>
        <spriteMaterial map={sign} transparent depthWrite={false} />
      </sprite>
    </group>
  );
}

const MONGLE_Y = 4.8;

/** 3부 2장을 마치면: 하얀 솜구름이 된 몽글이가 나무집 위에 둥실(걱정을 들어 준 기억) */
function MongleCloud({ reduce }: { reduce: boolean }) {
  const done = useAppStore((s) => s.taleDone.includes("t8"));
  const g = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!g.current || reduce) return;
    const t = clock.elapsedTime;
    g.current.position.y = MONGLE_Y + Math.sin(t * 0.9) * 0.35;
    g.current.rotation.y = Math.sin(t * 0.3) * 0.3;
  });
  if (!done) return null;
  const [x, z] = DREAM_PLAY.tree;
  return (
    <group ref={g} position={[x - 2, MONGLE_Y, z + 1.4]} scale={0.8}>
      {(
        [
          [0, 0, 0, 0.9],
          [-0.8, -0.2, 0.1, 0.65],
          [0.8, -0.15, 0, 0.7],
          [0, -0.35, 0.35, 0.7],
        ] as const
      ).map(([px, py, pz, r], i) => (
        <mesh key={i} position={[px, py, pz]}>
          <sphereGeometry args={[r, 16, 12]} />
          <Toon color="#FFFFFF" emissive="#FFFFFF" emissiveIntensity={0.5} />
        </mesh>
      ))}
      {[-0.3, 0.3].map((ex) => (
        <mesh key={ex} position={[ex, 0.05, 0.86]} scale={[1, 0.55, 0.5]}>
          <sphereGeometry args={[0.08, 8, 6]} />
          <meshBasicMaterial color="#3B2F5C" />
        </mesh>
      ))}
      {[-0.55, 0.55].map((ex) => (
        <mesh key={ex} position={[ex, -0.15, 0.8]}>
          <sphereGeometry args={[0.1, 8, 6]} />
          <meshBasicMaterial color="#FFB3C7" />
        </mesh>
      ))}
    </group>
  );
}

/** 밤: 꽃나무 사이 반딧불 같은 등불 */
function IsleLights() {
  const pts = useMemo(() => {
    const rnd = seeded(47);
    return Array.from({ length: 8 }, (_, i) => {
      const a = (i / 8) * Math.PI * 2 + rnd() * 0.3;
      const r = 3 + rnd() * 2.5;
      return [DREAM.pos[0] + Math.cos(a) * r, 1.2 + rnd() * 1.2, DREAM.pos[1] + Math.sin(a) * r] as [number, number, number];
    });
  }, []);
  return (
    <>
      {pts.map((p, i) => (
        <Glow key={i} position={p} color={i % 2 ? "#FFE066" : "#FFC9DE"} size={0.9} />
      ))}
      <LightPool position={[DREAM_PLAY.tree[0], 0.03, DREAM_PLAY.tree[1] + 1.5]} color="#FFC078" size={4} />
    </>
  );
}
