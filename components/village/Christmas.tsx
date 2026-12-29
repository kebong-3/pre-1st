"use client";

/**
 * 광장 전나무(분수 남서쪽).
 * 일 년 내내 초록 전나무로 서 있다가, 12월엔 빨간 줄 장식·방울·전구·꼭대기 별로 꾸민 크리스마스 트리가 된다.
 * 24~25일엔 트리 아래 선물 상자. 톡 → 펫이 가서 → 전구가 반짝 + 별이 통통 + 크리스마스까지 남은 밤 이야기.
 */

import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { treeLine, xmasPhase } from "@/lib/christmas";
import { localDateKey } from "@/lib/pet";
import { playSfx } from "@/lib/sfx";
import { speak } from "@/lib/tts";
import { dist, findPath, XMAS_STAND, XMAS_TREE } from "@/lib/village";
import { useNatureUi } from "./natureUi";
import { player, useVillageUi, walkTo } from "./playerState";
import { SEASON } from "./seasonNow";
import { Glow } from "./glow";
import Still from "./Still";
import { Toon } from "./toon";

/** 오늘 몇 번 눌렀는지·마지막으로 반짝인 때(React 상태 아님: 매 프레임 읽는다) */
const tree = { day: "", n: 0, at: -1 };

function tapTree() {
  if (player.act || useNatureUi.getState().busy) return;
  const today = localDateKey();
  if (tree.day !== today) Object.assign(tree, { day: today, n: 0, at: -1 });
  playSfx("tick");
  const act = () => {
    if (dist(player.pos, XMAS_STAND) > 1.3) return;
    player.ry = Math.atan2(XMAS_TREE[0] - player.pos[0], XMAS_TREE[1] - player.pos[1]);
    tree.at = performance.now();
    playSfx(xmasPhase(today) === "none" ? "pop" : "chime");
    speak(treeLine(today, tree.n++));
  };
  if (dist(player.pos, XMAS_STAND) < 0.6) act();
  else walkTo(findPath(player.pos, XMAS_STAND), act);
}

const TREE_TAP = (e: ThreeEvent<MouseEvent>) => {
  if (e.delta > 12) return;
  e.stopPropagation();
  useVillageUi.getState().markWalked();
  useVillageUi.getState().setNear(null);
  tapTree();
};

const GREEN = "#2F9E6A";
const TIERS: { r: number; h: number; y: number }[] = [
  { r: 1.35, h: 1.4, y: 1.15 },
  { r: 1.05, h: 1.15, y: 1.95 },
  { r: 0.72, h: 0.95, y: 2.65 },
];
const TOP_Y = 3.2;
const BULB = ["#FFD43B", "#FF8FB1", "#74C0FC", "#B2F2BB", "#FFA94D"];

/** 그 높이에서 나무 겉면까지의 반지름(겹친 고깔 중 가장 넓은 것) */
function coneR(y: number) {
  let r = 0;
  for (const s of TIERS) {
    const top = s.y + s.h / 2;
    if (y >= s.y - s.h / 2 && y <= top) r = Math.max(r, (s.r * (top - y)) / s.h);
  }
  return r;
}

/** 나선(빨간 줄 장식이 지나가는 길): t 0→1 아래→위, 나무 겉면을 따라 감긴다 */
function spiral(t: number, out = 0.06): THREE.Vector3 {
  const y = 0.62 + t * 2.4;
  const r = coneR(y) + out;
  const a = t * Math.PI * 2 * 3.2;
  return new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r);
}

function starShape() {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
    const r = i % 2 ? 0.13 : 0.3;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i) s.lineTo(x, y);
    else s.moveTo(x, y);
  }
  s.closePath();
  return s;
}

const spot = new THREE.Matrix4();
export default function Christmas({ night, reduce }: { night: boolean; reduce: boolean }) {
  const phase = useMemo(() => xmasPhase(localDateKey()), []);
  const dressed = phase !== "none";
  const snowy = SEASON === "winter";
  const garland = useMemo(() => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 60 }, (_, i) => spiral(i / 59))), 160, 0.05, 6), []);
  const star = useMemo(() => new THREE.ExtrudeGeometry(starShape(), { depth: 0.08, bevelEnabled: true, bevelSize: 0.025, bevelThickness: 0.025, bevelSegments: 1 }), []);
  const bulbs = useMemo(() => Array.from({ length: 18 }, (_, i) => ({ p: spiral((i + 0.5) / 18, 0.12), c: BULB[i % BULB.length] })), []);
  const balls = useMemo(() => Array.from({ length: 9 }, (_, i) => ({ p: spiral((i + 0.2) / 9.4, 0.02).add(new THREE.Vector3(0, -0.16, 0)), c: ["#E8505B", "#FFC93C", "#4DABF7"][i % 3] })), []);
  const lights = useRef<THREE.InstancedMesh>(null);
  const starRef = useRef<THREE.Group>(null);
  const body = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const k = tree.at > 0 ? (performance.now() - tree.at) / 1200 : 1;
    const burst = k < 1 ? 1 - k : 0;
    if (lights.current && dressed) {
      const L = lights.current;
      bulbs.forEach((b, i) => {
        // 천천히 차례로 깜빡(움직임 줄이기면 그대로 켜 둠), 누르면 한꺼번에 반짝
        const on = reduce ? 1 : 0.7 + 0.3 * Math.sin(t * 2.4 + i * 1.7);
        L.setMatrixAt(i, spot.makeScale(on + burst * 0.8, on + burst * 0.8, on + burst * 0.8).setPosition(b.p));
        if (!L.instanceColor || !L.userData.painted) L.setColorAt(i, new THREE.Color(b.c));
      });
      L.userData.painted = true;
      L.instanceMatrix.needsUpdate = true;
    }
    if (starRef.current) {
      starRef.current.rotation.y = reduce ? 0 : t * 0.6;
      starRef.current.position.y = TOP_Y + 0.28 + burst * Math.abs(Math.sin(k * Math.PI * 3)) * 0.35;
    }
    if (body.current) {
      // 누르면 살짝 흔들(눈이 털리는 느낌)
      body.current.rotation.z = burst * Math.sin(k * Math.PI * 6) * 0.05;
    }
  });

  return (
    <group position={[XMAS_TREE[0], 0, XMAS_TREE[1]]} scale={1.3}>
      {/* 넓은 터치 영역 */}
      <mesh position={[0, 1.6, 0]} visible={false} onClick={TREE_TAP}>
        <cylinderGeometry args={[1.5, 1.5, 3.6, 10]} />
        <meshBasicMaterial />
      </mesh>
      {/* 화분 받침 */}
      <mesh castShadow receiveShadow position={[0, 0.22, 0]}>
        <cylinderGeometry args={[0.55, 0.45, 0.44, 16]} />
        <Toon color={dressed ? "#C92A2A" : "#B07A4F"} />
      </mesh>
      <mesh position={[0, 0.46, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.55, 0.05, 6, 20]} />
        <Toon color={dressed ? "#FFC93C" : "#8A5A35"} />
      </mesh>
      <mesh position={[0, 0.6, 0]}>
        <cylinderGeometry args={[0.13, 0.16, 0.4, 8]} />
        <Toon color="#7A4F2E" />
      </mesh>
      <group ref={body}>
        <Still>
        {TIERS.map((s) => (
          <group key={s.y}>
            <mesh castShadow position={[0, s.y, 0]}>
              <coneGeometry args={[s.r, s.h, 18]} />
              <Toon color={GREEN} />
            </mesh>
            {snowy && (
              <mesh position={[0, s.y + s.h * 0.28, 0]}>
                <coneGeometry args={[s.r * 0.52, s.h * 0.42, 18]} />
                <Toon color="#FBFDFF" />
              </mesh>
            )}
          </group>
        ))}
        {dressed && (
          <>
            {/* 빨간 줄 장식(아이 그림의 빨간 실) */}
            <mesh geometry={garland}>
              <Toon color="#E8505B" />
            </mesh>
            {balls.map((b, i) => (
              <mesh key={i} position={b.p}>
                <sphereGeometry args={[0.1, 10, 8]} />
                <Toon color={b.c} />
              </mesh>
            ))}
          </>
        )}
        </Still>
        {dressed && (
          <instancedMesh ref={lights} args={[undefined, undefined, bulbs.length]} frustumCulled={false}>
            <sphereGeometry args={[0.095, 8, 6]} />
            <meshBasicMaterial toneMapped={false} />
          </instancedMesh>
        )}
      </group>
      {dressed && (
        <group ref={starRef} position={[0, TOP_Y + 0.28, 0]}>
          <mesh geometry={star} position={[0, 0, -0.04]}>
            <meshToonMaterial color="#FFD43B" emissive="#FFB000" emissiveIntensity={night ? 0.9 : 0.35} />
          </mesh>
        </group>
      )}
      {dressed && night && (
        <>
          <pointLight position={[0, 2, 1.2]} color="#FFD8A8" intensity={6} distance={7} decay={2} />
          <Glow position={[0, TOP_Y + 0.28, 0.1]} color="#FFD43B" size={1.8} />
          <Glow position={[0, 1.9, 0.2]} color="#FFB3C6" size={4.2} opacity={0.3} />
        </>
      )}
      {(phase === "eve" || phase === "day") && <Gifts />}
    </group>
  );
}

/** 트리 아래 선물 상자 세 개(리본 십자) */
function Gifts() {
  const boxes: { p: [number, number, number]; s: number; c: string; rib: string; ry: number }[] = [
    { p: [0.95, 0.22, 0.55], s: 0.44, c: "#4DABF7", rib: "#FFD43B", ry: 0.4 },
    { p: [-0.9, 0.17, 0.7], s: 0.34, c: "#FF8FB1", rib: "#FFFFFF", ry: -0.3 },
    { p: [0.15, 0.14, 1.05], s: 0.28, c: "#69DB7C", rib: "#E8505B", ry: 0.9 },
  ];
  return (
    <>
      {boxes.map((b) => (
        <group key={b.c} position={b.p} rotation={[0, b.ry, 0]}>
          <mesh castShadow>
            <boxGeometry args={[b.s, b.s, b.s]} />
            <Toon color={b.c} />
          </mesh>
          <mesh>
            <boxGeometry args={[b.s * 1.02, b.s * 1.02, b.s * 0.18]} />
            <Toon color={b.rib} />
          </mesh>
          <mesh>
            <boxGeometry args={[b.s * 0.18, b.s * 1.02, b.s * 1.02]} />
            <Toon color={b.rib} />
          </mesh>
          <mesh position={[0, b.s * 0.55, 0]}>
            <torusGeometry args={[b.s * 0.16, b.s * 0.05, 6, 12]} />
            <Toon color={b.rib} />
          </mesh>
        </group>
      ))}
    </>
  );
}
