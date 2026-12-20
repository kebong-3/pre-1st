"use client";

/**
 * 2부 「배고픈 호떡이와 열두 그릇 떡국」이 마을에 보이는 것(섬 서쪽 눈꽃 언덕).
 * - 방아 할머니의 오두막: 통나무 벽, 눈 덮인 네모 지붕, 굴뚝 연기, 밤엔 동그란 창에 불빛, 문 옆 절구
 * - 2부가 열리기 전엔 문 앞에 눈이 수북(톡 → 언제 열리는지 알려 줌)
 * - 2부가 열리고 1장 전: 광장에서 오두막까지 커다란 발자국(톡 → 꼬깔이가 같이 따라가자고)
 * - 1장 뒤 2장 전: 눈더미 뒤로 줄무늬 꼬리가 살랑살랑
 */

import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { localDateKey } from "@/lib/pet";
import { playSfx } from "@/lib/sfx";
import { storyPos } from "@/lib/story";
import { useAppStore } from "@/lib/store";
import { taleInvite, taleOpen } from "@/lib/tale";
import { COTTAGE, PAW_TRAIL, SNOW_MOUND } from "@/lib/village";
import { Glow, LightPool } from "./glow";
import { useVillageUi } from "./playerState";
import { useStoryUi } from "./storyUi";
import { walkToNpc } from "./StoryWorld";
import { labelTexture, Toon } from "./toon";

/** 오두막 문이 섬 가운데(광장)를 보도록 */
const FACE = Math.atan2(-COTTAGE[0], -COTTAGE[1]);
const WOOD = "#C08457";
const WOOD_DARK = "#8F5B36";
const ROOF = "#B5473A";
const SNOW = "#FBFDFF";

function tapGuard(e: ThreeEvent<MouseEvent>) {
  if (e.delta > 12) return false;
  e.stopPropagation();
  useVillageUi.getState().markWalked();
  useVillageUi.getState().setNear(null);
  return true;
}

function taleState() {
  const st = useAppStore.getState();
  const today = localDateKey();
  const open = taleOpen(storyPos(st.chapterDone, st.storyStep).leaves, today);
  return { open, done: st.taleDone };
}

function tapCottage(e: ThreeEvent<MouseEvent>) {
  if (!tapGuard(e)) return;
  const { open } = taleState();
  if (open) {
    playSfx("tick");
    walkToNpc("bangah", "library");
    return;
  }
  playSfx("pop");
  useStoryUi.getState().open({
    lines: [
      { who: "pet", text: "눈이 너무 많이 쌓여서 아직은 못 가겠어." },
      { who: "ttaeng", text: "땡! 새해가 되거나 학교 종 잎 8장을 다 모으면 길이 열린대. 그때 같이 가 보자!" },
    ],
  });
}

function tapPaw(e: ThreeEvent<MouseEvent>) {
  if (!tapGuard(e)) return;
  const { open, done } = taleState();
  const inv = taleInvite("kkokkal", open, done);
  if (!inv) return;
  playSfx("sparkle");
  useStoryUi.getState().open({
    lines: [
      { who: "pet", text: "우와, 엄청 커다란 발자국이다! 누구 발자국일까?" },
      { who: "kkokkal", text: inv.text },
    ],
    go: { href: inv.href, label: inv.label },
  });
}

function tapMound(e: ThreeEvent<MouseEvent>) {
  if (!tapGuard(e)) return;
  const { done } = taleState();
  playSfx("pop");
  const peek = done.includes("t1") && !done.includes("t2");
  useStoryUi.getState().open({
    lines: peek
      ? [
          { who: "kkokkal", text: "쉿! 눈더미 뒤에서 줄무늬 꼬리가 살랑살랑… 부끄러운가 봐." },
          { who: "ttaeng", text: "땡! 다음 이야기에서 살짝 인사해 보자. 천천히, 다정하게!" },
        ]
      : [{ who: "pet", text: "폭신폭신 눈더미야. 차가워!" }],
  });
}

export default function TaleWorld({ night, reduce }: { night: boolean; reduce: boolean }) {
  const today = useMemo(() => localDateKey(), []);
  const leaves = useAppStore((s) => storyPos(s.chapterDone, s.storyStep).leaves);
  const taleDone = useAppStore((s) => s.taleDone);
  const open = taleOpen(leaves, today);
  const trail = open && !taleDone.includes("t1");
  const peek = taleDone.includes("t1") && !taleDone.includes("t2");

  return (
    <>
      <Cottage night={night} reduce={reduce} open={open} />
      <Mound peek={peek} reduce={reduce} />
      {trail && <PawTrail reduce={reduce} />}
    </>
  );
}

/* ---------- 오두막 ---------- */

function Cottage({ night, reduce, open }: { night: boolean; reduce: boolean; open: boolean }) {
  const sign = useMemo(() => labelTexture("❄️ 눈꽃 언덕 오두막", "#FFF9DB"), []);
  const smoke = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    const g = smoke.current;
    if (!g) return;
    const t = clock.elapsedTime;
    g.children.forEach((c, i) => {
      // 굴뚝에서 몽글몽글 올라가며 커졌다가 사라짐
      const k = reduce ? 0.3 + i * 0.22 : (t * 0.28 + i / g.children.length) % 1;
      c.position.set(Math.sin(k * 5 + i) * 0.15 + k * 0.35, k * 1.6, 0);
      c.scale.setScalar(0.18 + k * 0.32 - (k > 0.8 ? (k - 0.8) * 2.2 : 0));
    });
  });

  return (
    <group position={[COTTAGE[0], 0, COTTAGE[1]]} rotation={[0, FACE, 0]} scale={1.2}>
      {/* 넓은 터치 영역 */}
      <mesh position={[0, 1.4, 0]} visible={false} onClick={tapCottage}>
        <boxGeometry args={[3.4, 3, 3]} />
        <meshBasicMaterial />
      </mesh>
      {/* 돌 받침 */}
      <mesh receiveShadow position={[0, 0.12, 0]}>
        <boxGeometry args={[3, 0.24, 2.6]} />
        <Toon color="#A5A9B8" />
      </mesh>
      {/* 통나무 벽 */}
      <mesh castShadow receiveShadow position={[0, 1.02, 0]}>
        <boxGeometry args={[2.7, 1.6, 2.3]} />
        <Toon color={WOOD} />
      </mesh>
      {[0.42, 0.82, 1.22, 1.62].map((y) => (
        <group key={y}>
          {[-1.16, 1.16].map((z) => (
            <mesh key={z} position={[0, y, z]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.07, 0.07, 2.8, 8]} />
              <Toon color={WOOD_DARK} />
            </mesh>
          ))}
        </group>
      ))}
      {/* 네모 지붕 + 눈 */}
      <mesh castShadow position={[0, 2.45, 0]} rotation={[0, Math.PI / 4, 0]}>
        <coneGeometry args={[2.35, 1.35, 4]} />
        <Toon color={ROOF} />
      </mesh>
      <mesh position={[0, 2.78, 0]} rotation={[0, Math.PI / 4, 0]}>
        <coneGeometry args={[1.55, 0.86, 4]} />
        <Toon color={SNOW} />
      </mesh>
      {/* 굴뚝과 연기 */}
      <mesh castShadow position={[0.75, 2.75, -0.45]}>
        <boxGeometry args={[0.34, 0.9, 0.34]} />
        <Toon color="#8C6E63" />
      </mesh>
      <mesh position={[0.75, 3.22, -0.45]}>
        <boxGeometry args={[0.42, 0.1, 0.42]} />
        <Toon color={SNOW} />
      </mesh>
      <group ref={smoke} position={[0.75, 3.35, -0.45]}>
        {[0, 1, 2, 3].map((i) => (
          <mesh key={i}>
            <sphereGeometry args={[1, 10, 8]} />
            <Toon color={night ? "#C5CAE9" : "#F1F3F5"} transparent opacity={0.85} />
          </mesh>
        ))}
      </group>
      {/* 문 */}
      <mesh position={[0, 0.82, 1.17]}>
        <boxGeometry args={[0.72, 1.18, 0.08]} />
        <Toon color="#6B3F24" />
      </mesh>
      <mesh position={[0.22, 0.82, 1.23]}>
        <sphereGeometry args={[0.05, 8, 6]} />
        <Toon color="#FFD43B" />
      </mesh>
      {/* 동그란 창(밤엔 불빛) */}
      <mesh position={[-0.85, 1.12, 1.17]}>
        <circleGeometry args={[0.3, 20]} />
        <meshBasicMaterial color={night ? "#FFD8A8" : "#A5D8FF"} toneMapped={false} />
      </mesh>
      <mesh position={[-0.85, 1.12, 1.16]}>
        <torusGeometry args={[0.3, 0.05, 6, 20]} />
        <Toon color={WOOD_DARK} />
      </mesh>
      {/* 절구와 공이 */}
      <group position={[0.95, 0, 1.55]}>
        <mesh castShadow position={[0, 0.28, 0]}>
          <cylinderGeometry args={[0.26, 0.2, 0.56, 12]} />
          <Toon color="#A0785A" />
        </mesh>
        <mesh position={[0, 0.56, 0]}>
          <cylinderGeometry args={[0.2, 0.2, 0.02, 12]} />
          <Toon color={SNOW} />
        </mesh>
        <mesh position={[0.05, 0.82, 0]} rotation={[0, 0, -0.35]}>
          <capsuleGeometry args={[0.06, 0.6, 4, 8]} />
          <Toon color="#D9A877" />
        </mesh>
      </group>
      {/* 2부 전: 문 앞을 막은 눈 */}
      {!open && (
        <group position={[0, 0, 1.75]}>
          <mesh position={[0, 0.2, 0]} scale={[1.4, 0.55, 0.8]}>
            <sphereGeometry args={[0.7, 14, 10]} />
            <Toon color={SNOW} />
          </mesh>
          <mesh position={[-0.6, 0.15, 0.2]} scale={[0.8, 0.45, 0.6]}>
            <sphereGeometry args={[0.6, 12, 8]} />
            <Toon color={SNOW} />
          </mesh>
        </group>
      )}
      {/* 표지판 */}
      <group position={[-1.75, 0, 1.7]}>
        <mesh position={[0, 0.6, 0]} castShadow>
          <cylinderGeometry args={[0.06, 0.06, 1.2, 6]} />
          <Toon color="#8D5B3B" />
        </mesh>
        <mesh position={[0, 1.35, 0]} userData={{ sign: true }}>
          <planeGeometry args={[2.1, 0.66]} />
          <meshBasicMaterial map={sign} transparent toneMapped={false} />
        </mesh>
      </group>
      {night && (
        <>
          <Glow position={[-0.85, 1.12, 1.3]} color="#FFC078" size={1.6} />
          <LightPool position={[-0.4, 0.03, 2.1]} color="#FFC078" size={3} />
        </>
      )}
    </group>
  );
}

/* ---------- 눈더미(와 살랑살랑 꼬리) ---------- */

function Mound({ peek, reduce }: { peek: boolean; reduce: boolean }) {
  const tail = useRef<THREE.Group>(null);
  const curve = useMemo(() => new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.15, 0.35, 0), new THREE.Vector3(0.05, 0.7, 0), new THREE.Vector3(-0.2, 0.9, 0)]), []);
  const tube = useMemo(() => new THREE.TubeGeometry(curve, 24, 0.09, 8), [curve]);
  const rings = useMemo(() => [0.3, 0.55, 0.8].map((t) => ({ p: curve.getPoint(t), q: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), curve.getTangent(t)) })), [curve]);

  useFrame(({ clock }) => {
    if (!tail.current) return;
    const t = clock.elapsedTime;
    tail.current.rotation.z = reduce ? 0.1 : Math.sin(t * 3) * 0.35;
  });

  return (
    <group position={[SNOW_MOUND[0], 0, SNOW_MOUND[1]]}>
      <mesh position={[0, 0.45, 0]} visible={false} onClick={tapMound}>
        <sphereGeometry args={[1.1, 8, 6]} />
        <meshBasicMaterial />
      </mesh>
      <mesh castShadow receiveShadow position={[0, 0.25, 0]} scale={[1, 0.62, 0.85]}>
        <sphereGeometry args={[0.8, 16, 12]} />
        <Toon color={SNOW} />
      </mesh>
      <mesh castShadow position={[0.55, 0.18, 0.25]} scale={[0.7, 0.5, 0.6]}>
        <sphereGeometry args={[0.6, 12, 10]} />
        <Toon color={SNOW} />
      </mesh>
      {peek && (
        <group ref={tail} position={[-0.45, 0.35, -0.35]}>
          <mesh geometry={tube}>
            <Toon color="#FFA94D" />
          </mesh>
          {rings.map((r, i) => (
            <mesh key={i} position={r.p} quaternion={r.q} rotation-x={Math.PI / 2}>
              <torusGeometry args={[0.095, 0.03, 6, 14]} />
              <Toon color="#3B2A20" />
            </mesh>
          ))}
          <mesh position={curve.getPoint(1)}>
            <sphereGeometry args={[0.11, 10, 8]} />
            <Toon color="#3B2A20" />
          </mesh>
        </group>
      )}
    </group>
  );
}

/* ---------- 커다란 발자국 ---------- */

const PAD = new THREE.MeshBasicMaterial({ color: "#8EA4D2", transparent: true, opacity: 0.75, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });

function PawTrail({ reduce }: { reduce: boolean }) {
  const ref = useRef<THREE.Group>(null);
  const prints = useMemo(
    () =>
      PAW_TRAIL.map((p, i) => {
        const q = PAW_TRAIL[Math.min(i + 1, PAW_TRAIL.length - 1)];
        const o = PAW_TRAIL[Math.max(i - 1, 0)];
        const a = Math.atan2(q[0] - o[0], q[1] - o[1]);
        // 왼발·오른발 번갈아 옆으로 살짝
        const side = i % 2 ? 0.28 : -0.28;
        return { x: p[0] + Math.cos(a) * side, z: p[1] - Math.sin(a) * side, a };
      }),
    [],
  );

  useFrame(({ clock }) => {
    if (!ref.current || reduce) return;
    const t = clock.elapsedTime;
    // 앞에서부터 차례로 살짝 숨 쉬듯(따라가 보라는 신호)
    ref.current.children.forEach((c, i) => c.scale.setScalar(1 + Math.max(0, Math.sin(t * 2.2 - i * 0.6)) * 0.12));
  });

  return (
    <group ref={ref}>
      {prints.map((p, i) => (
        <group key={i} position={[p.x, 0.025, p.z]} rotation={[0, p.a, 0]}>
          <mesh visible={false} position={[0, 0.2, 0]} onClick={tapPaw}>
            <boxGeometry args={[0.9, 0.4, 0.9]} />
            <meshBasicMaterial />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} scale={[1, 0.85, 1]} material={PAD}>
            <circleGeometry args={[0.22, 16]} />
          </mesh>
          {[-0.2, -0.07, 0.07, 0.2].map((x, k) => (
            <mesh key={k} rotation={[-Math.PI / 2, 0, 0]} position={[x, 0, 0.24 + (k === 1 || k === 2 ? 0.06 : 0)]} material={PAD}>
              <circleGeometry args={[0.075, 12]} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}
