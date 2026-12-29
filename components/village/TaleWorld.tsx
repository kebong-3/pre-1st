"use client";

/**
 * 2부 「배고픈 호떡이와 열두 그릇 떡국」이 마을에 보이는 것(섬 서쪽 눈꽃 언덕).
 * - 방아 할머니의 오두막: 통나무 벽, 눈 덮인 네모 지붕, 굴뚝 연기, 밤엔 동그란 창에 불빛, 문 옆 절구
 * - 2부가 열리기 전엔 문 앞에 눈이 수북(톡 → 언제 열리는지 알려 줌)
 * - 1장 동안: 광장에서 오두막까지 커다란 발자국
 * - 모으기 퀘스트: 마을 곳곳에 반짝이며 통통 뜨는 물건(털 뭉치·꽃무늬 그릇 …). 톡 → 걸어가서 쏙!
 * - 1장 뒤 호떡이가 나오기 전: 눈더미 뒤로 줄무늬 꼬리가 살랑살랑
 */

import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { playSfx } from "@/lib/sfx";
import { useAppStore } from "@/lib/store";
import { sceneAfter, tailPeeks, taleKey, type TaleItemModel, type TalePos } from "@/lib/tale";
import { COTTAGE, dist, findPath, PAW_TRAIL, reachablePoint, SNOW_MOUND, type Vec2 } from "@/lib/village";
import { Glow, LightPool } from "./glow";
import { player, useVillageUi, walkTo } from "./playerState";
import { useStoryUi } from "./storyUi";
import { walkToNpc } from "./StoryWorld";
import { talePosNow, useTaleOpen, useTalePos } from "./taleState";
import Still from "./Still";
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

function tapCottage(e: ThreeEvent<MouseEvent>) {
  if (!tapGuard(e)) return;
  const st = useAppStore.getState();
  if (talePosNow() || st.taleDone.length) {
    playSfx("tick");
    walkToNpc("bangah", "home");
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
  const tp = talePosNow();
  if (!tp) return;
  playSfx("pop");
  if (tp.step.kind === "talk" && tp.step.npc === "kkokkal") {
    useStoryUi.getState().open({ lines: [{ who: "pet", text: "우와, 엄청 커다란 발자국이다! 꼬깔이가 부르는 것 같아. 트리로 가 보자!" }] });
    return;
  }
  const text = tp.step.kind === "fetch" ? "발자국 옆에 반짝이는 게 보여! 톡 해 볼까?" : "발자국이 오두막까지 쭉 이어져 있어.";
  useStoryUi.getState().open({ lines: [{ who: "pet", text }] });
}

function tapMound(e: ThreeEvent<MouseEvent>) {
  if (!tapGuard(e)) return;
  const st = useAppStore.getState();
  playSfx("pop");
  const peek = tailPeeks(st.taleDone, st.taleStep);
  useStoryUi.getState().open({
    lines: peek
      ? [
          { who: "kkokkal", text: "쉿! 눈더미 뒤에서 줄무늬 꼬리가 살랑살랑… 부끄러운가 봐." },
          { who: "ttaeng", text: "땡! 방아 할머니를 도와 드리다 보면 만날 수 있을 거야. 천천히, 다정하게!" },
        ]
      : [{ who: "pet", text: "폭신폭신 눈더미야. 차가워!" }],
  });
}

/** 집은 때(번호 → ms): 쏙 떠오르며 사라지는 모습을 매 프레임 그린다 */
const picked = new Map<string, number>();

function pickItem(key: string, i: number, spot: Vec2) {
  const take = () => {
    const tp = talePosNow();
    if (!tp || tp.step.kind !== "fetch") return;
    const s = tp.step;
    const n = useAppStore.getState().findTaleItem(i);
    if (n == null) return;
    picked.set(`${key}:${i}`, performance.now());
    playSfx("sparkle");
    player.ry = Math.atan2(spot[0] - player.pos[0], spot[1] - player.pos[1]);
    const total = s.spots.length;
    const line = { who: "pet" as const, text: `${s.found[Math.min(s.perSpot ? i : n - 1, s.found.length - 1)]} (${n}/${total})` };
    setTimeout(() => {
      if (n < total) useStoryUi.getState().open({ lines: [line] });
      else useStoryUi.getState().open({ lines: [line, ...s.done], key: taleKey(tp), go: sceneAfter(tp) ? { href: `/tale/${tp.chapter.id}`, label: "🎬 이야기 보러 가기" } : undefined });
    }, 650);
  };
  if (dist(player.pos, spot) < 1.7) take();
  else walkTo(findPath(player.pos, reachablePoint(player.pos, spot)), take);
}

export default function TaleWorld({ night, reduce }: { night: boolean; reduce: boolean }) {
  const open = useTaleOpen();
  const taleDone = useAppStore((s) => s.taleDone);
  const taleStep = useAppStore((s) => s.taleStep);
  const found = useAppStore((s) => s.taleFound);
  const tp = useTalePos();
  const trail = tp?.chapter.id === "t1";
  const peek = tailPeeks(taleDone, taleStep);

  return (
    <>
      <Cottage night={night} reduce={reduce} open={open} pounding={taleDone.includes("t3")} pouches={taleDone.includes("t5")} letter={taleDone.includes("t6")} />
      <Mound peek={peek} reduce={reduce} />
      {trail && <PawTrail reduce={reduce} />}
      {tp?.step.kind === "fetch" && <TaleItems tp={tp} found={found} reduce={reduce} />}
    </>
  );
}

/* ---------- 모으기 퀘스트 물건 ---------- */

function TaleItems({ tp, found, reduce }: { tp: TalePos; found: number[]; reduce: boolean }) {
  const s = tp.step;
  if (s.kind !== "fetch") return null;
  const key = `${tp.chapter.id}:${tp.index}`;
  return (
    <>
      {s.spots.map((p, i) => (
        <TaleItem key={`${key}:${i}`} id={`${key}:${i}`} model={s.item.model} pos={p} found={found.includes(i)} reduce={reduce} onTap={() => pickItem(key, i, p)} phase={i * 1.3} variant={i} />
      ))}
    </>
  );
}

function TaleItem({ id, model, pos, found, reduce, onTap, phase, variant }: { id: string; model: TaleItemModel; pos: Vec2; found: boolean; reduce: boolean; onTap: () => void; phase: number; variant: number }) {
  const g = useRef<THREE.Group>(null);
  const glow = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    const o = g.current;
    if (!o) return;
    const t = clock.elapsedTime + phase;
    const at = picked.get(id);
    if (found) {
      // 방금 집었으면 쏙 떠오르며 빙글 작아지고, 예전에 집은 건 안 보임
      const k = at ? (performance.now() - at) / 700 : 1;
      o.visible = k < 1;
      if (k < 1) {
        o.position.y = 0.5 + k * 1.8;
        o.rotation.y += 0.4;
        o.scale.setScalar(1.3 * (1 - k));
      }
      if (glow.current) glow.current.visible = false;
      return;
    }
    o.visible = true;
    o.position.y = 0.45 + (reduce ? 0 : Math.sin(t * 2.2) * 0.12);
    o.rotation.y = reduce ? 0.4 : t * 0.9;
    o.scale.setScalar(1.3);
    if (glow.current) {
      glow.current.visible = true;
      glow.current.scale.setScalar(reduce ? 1 : 0.85 + Math.sin(t * 3) * 0.15);
    }
  });
  const tap = (e: ThreeEvent<MouseEvent>) => {
    if (!tapGuard(e)) return;
    playSfx("tick");
    onTap();
  };
  return (
    <group position={[pos[0], 0, pos[1]]}>
      {!found && (
        <mesh position={[0, 0.6, 0]} visible={false} onClick={tap}>
          <cylinderGeometry args={[0.9, 0.9, 1.4, 10]} />
          <meshBasicMaterial />
        </mesh>
      )}
      <group ref={glow}>
        <Glow position={[0, 0.6, 0]} color="#FFE066" size={1.9} opacity={0.75} />
      </group>
      <group ref={g}>{model === "bowl" ? <Bowl /> : model === "rice" ? <RiceSack /> : model === "herb" ? <HoneyJar /> : model === "crayon" ? <Crayon color={CRAYON_COLORS[variant % CRAYON_COLORS.length]} /> : model === "yarn" ? <Yarn /> : model === "kit" ? <Kit variant={variant} /> : model === "star" ? <StarPiece color={STAR_COLORS[variant % STAR_COLORS.length]} /> : <Tuft />}</group>
      {!found && <SparkleRing reduce={reduce} />}
    </group>
  );
}

/** 바닥에서 반짝 빛나는 고리(여기 있어!) */
function SparkleRing({ reduce }: { reduce: boolean }) {
  const ring = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (!ring.current || reduce) return;
    const t = clock.elapsedTime % 1.6;
    ring.current.scale.setScalar(0.6 + t * 0.6);
    (ring.current.material as THREE.MeshBasicMaterial).opacity = 0.7 * (1 - t / 1.6);
  });
  return (
    <mesh ref={ring} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.04, 0]}>
      <ringGeometry args={[0.45, 0.62, 28]} />
      <meshBasicMaterial color="#FFD43B" transparent opacity={0.6} depthWrite={false} />
    </mesh>
  );
}

/** 주황 털 뭉치(까만 줄무늬 한 가닥) */
function Tuft() {
  return (
    <group>
      {[
        [0, 0, 0, 0.22],
        [0.16, 0.05, 0.05, 0.16],
        [-0.15, 0.04, -0.04, 0.17],
        [0.02, 0.16, -0.06, 0.14],
      ].map(([x, y, z, r], i) => (
        <mesh key={i} position={[x, y, z]} castShadow>
          <sphereGeometry args={[r, 12, 10]} />
          <Toon color="#FFA94D" />
        </mesh>
      ))}
      <mesh position={[0.02, 0.06, 0.18]} rotation={[0.2, 0, 0.5]}>
        <capsuleGeometry args={[0.035, 0.2, 4, 6]} />
        <Toon color="#3B2A20" />
      </mesh>
    </group>
  );
}

/** 쌀자루(삼베 자루 + 묶은 끈 + 삐죽 나온 벼 이삭) */
function RiceSack() {
  return (
    <group position={[0, -0.1, 0]}>
      <mesh castShadow position={[0, 0.2, 0]} scale={[1, 1.1, 0.9]}>
        <sphereGeometry args={[0.25, 14, 12]} />
        <Toon color="#E3C08D" />
      </mesh>
      <mesh position={[0, 0.45, 0]}>
        <cylinderGeometry args={[0.08, 0.12, 0.12, 10]} />
        <Toon color="#C9A26B" />
      </mesh>
      <mesh position={[0, 0.43, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.1, 0.025, 6, 14]} />
        <Toon color="#E8505B" />
      </mesh>
      {[-0.06, 0, 0.06].map((x, i) => (
        <mesh key={i} position={[x, 0.6, 0]} rotation={[0, 0, x * 4]}>
          <capsuleGeometry args={[0.025, 0.18, 3, 6]} />
          <Toon color="#FFD43B" />
        </mesh>
      ))}
      <mesh position={[0, 0.2, 0.225]}>
        <circleGeometry args={[0.09, 14]} />
        <meshBasicMaterial color="#FFF9DB" />
      </mesh>
    </group>
  );
}

/** 차 재료 바구니(꿀단지 + 빨간 대추 + 생강) */
/** 빨간 실 매듭: 털실 뭉치 + 감긴 줄 + 풀린 실 끝 */
function Yarn() {
  return (
    <group position={[0, 0.1, 0]}>
      <mesh castShadow>
        <sphereGeometry args={[0.26, 16, 12]} />
        <Toon color="#E03131" emissive="#E03131" emissiveIntensity={0.25} />
      </mesh>
      {[0, 0.9, 1.8].map((r) => (
        <mesh key={r} rotation={[r, r * 0.7, 0]}>
          <torusGeometry args={[0.265, 0.02, 6, 24]} />
          <Toon color="#FF8787" />
        </mesh>
      ))}
      <mesh position={[0.28, -0.12, 0.1]} rotation={[0, 0, 1.2]}>
        <capsuleGeometry args={[0.02, 0.3, 4, 6]} />
        <Toon color="#E03131" />
      </mesh>
    </group>
  );
}

/** 별 조각: 노랑·분홍·하늘색, 통통한 별(한 번 만든 모양을 같이 쓴다) */
const STAR_COLORS = ["#FFD43B", "#FF8FB8", "#74C0FC"];
let starGeo: THREE.ExtrudeGeometry | null = null;
function starGeometry() {
  if (starGeo) return starGeo;
  const sh = new THREE.Shape();
  for (let k = 0; k < 10; k++) {
    const a = Math.PI / 2 + (k * Math.PI) / 5;
    const r = k % 2 ? 0.14 : 0.32;
    if (k) sh.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    else sh.moveTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  sh.closePath();
  starGeo = new THREE.ExtrudeGeometry(sh, { depth: 0.1, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.04, bevelSegments: 2 });
  starGeo.center();
  return starGeo;
}
function StarPiece({ color }: { color: string }) {
  return (
    <group position={[0, 0.42, 0]}>
      <mesh castShadow geometry={starGeometry()}>
        <Toon color={color} emissive={color} emissiveIntensity={0.55} />
      </mesh>
    </group>
  );
}

/** 입학 준비물: 0 실내화 주머니(파란 복주머니) · 1 빈 이름표(노랑) · 2 필통(분홍 + 연필) */
function Kit({ variant }: { variant: number }) {
  const v = variant % 3;
  if (v === 0)
    return (
      <group position={[0, 0.2, 0]}>
        <mesh castShadow>
          <sphereGeometry args={[0.26, 16, 12]} />
          <Toon color="#4DABF7" />
        </mesh>
        <mesh position={[0, 0.24, 0]}>
          <cylinderGeometry args={[0.08, 0.16, 0.16, 12]} />
          <Toon color="#4DABF7" />
        </mesh>
        <mesh position={[0, 0.22, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.13, 0.025, 6, 20]} />
          <Toon color="#FFF9DB" />
        </mesh>
        <mesh position={[0, 0.02, 0.25]}>
          <sphereGeometry args={[0.07, 10, 8]} />
          <Toon color="#FFF9DB" emissive="#FFF9DB" emissiveIntensity={0.2} />
        </mesh>
      </group>
    );
  if (v === 1)
    return (
      <group position={[0, 0.32, 0]} rotation={[-0.2, 0, 0]}>
        <mesh castShadow>
          <boxGeometry args={[0.52, 0.34, 0.04]} />
          <Toon color="#FFD43B" />
        </mesh>
        <mesh position={[0, -0.03, 0.025]}>
          <boxGeometry args={[0.4, 0.14, 0.01]} />
          <Toon color="#FFFFFF" />
        </mesh>
        <mesh position={[0, 0.2, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.05, 0.012, 6, 14]} />
          <Toon color="#E03131" />
        </mesh>
      </group>
    );
  return (
    <group position={[0, 0.12, 0]} rotation={[0, 0.4, 0]}>
      <mesh castShadow rotation={[0, 0, Math.PI / 2]}>
        <capsuleGeometry args={[0.11, 0.42, 4, 10]} />
        <Toon color="#F783AC" />
      </mesh>
      <mesh position={[0.05, 0.12, 0]} rotation={[0, 0, Math.PI / 2 - 0.15]}>
        <capsuleGeometry args={[0.03, 0.5, 4, 6]} />
        <Toon color="#FCC419" />
      </mesh>
    </group>
  );
}

/** 크레파스: 빨강·노랑·파랑, 종이 띠를 두른 통통한 막대 */
const CRAYON_COLORS = ["#F03E3E", "#FCC419", "#339AF0"];
function Crayon({ color }: { color: string }) {
  return (
    <group rotation={[0, 0, 0.5]} position={[0, 0.05, 0]}>
      <mesh castShadow>
        <cylinderGeometry args={[0.1, 0.1, 0.5, 12]} />
        <Toon color={color} />
      </mesh>
      <mesh position={[0, 0.33, 0]}>
        <coneGeometry args={[0.1, 0.16, 12]} />
        <Toon color={color} />
      </mesh>
      <mesh>
        <cylinderGeometry args={[0.104, 0.104, 0.28, 12]} />
        <Toon color="#FFF9DB" />
      </mesh>
      <mesh>
        <cylinderGeometry args={[0.106, 0.106, 0.05, 12]} />
        <Toon color={color} />
      </mesh>
    </group>
  );
}

function HoneyJar() {
  return (
    <group position={[0, -0.1, 0]}>
      <mesh castShadow position={[0, 0.2, 0]} scale={[1, 0.95, 1]}>
        <sphereGeometry args={[0.22, 14, 12]} />
        <Toon color="#FFC233" />
      </mesh>
      <mesh position={[0, 0.4, 0]}>
        <cylinderGeometry args={[0.13, 0.15, 0.08, 14]} />
        <Toon color="#B07A4F" />
      </mesh>
      <mesh position={[0, 0.46, 0]}>
        <cylinderGeometry args={[0.16, 0.16, 0.05, 14]} />
        <Toon color="#E8505B" />
      </mesh>
      <mesh position={[0.2, 0.1, 0.12]}>
        <sphereGeometry args={[0.08, 10, 8]} />
        <Toon color="#C92A2A" />
      </mesh>
      <mesh position={[-0.2, 0.08, 0.1]} rotation={[0, 0, 0.6]} scale={[1.4, 0.8, 0.9]}>
        <sphereGeometry args={[0.07, 10, 8]} />
        <Toon color="#E9C46A" />
      </mesh>
      <mesh position={[0, 0.2, 0.215]}>
        <circleGeometry args={[0.08, 14]} />
        <meshBasicMaterial color="#FFF9DB" />
      </mesh>
    </group>
  );
}

/** 하얀 떡국 그릇(빨간 꽃무늬) */
function Bowl() {
  const geo = useMemo(() => {
    const pts = [
      [0.0, 0.0],
      [0.14, 0.0],
      [0.16, 0.03],
      [0.24, 0.1],
      [0.3, 0.22],
      [0.32, 0.3],
      [0.29, 0.3],
      [0.27, 0.22],
      [0.21, 0.12],
      [0.0, 0.08],
    ].map(([x, y]) => new THREE.Vector2(x, y));
    return new THREE.LatheGeometry(pts, 24);
  }, []);
  return (
    <group position={[0, -0.12, 0]}>
      <mesh geometry={geo} castShadow>
        <Toon color="#FFFFFF" />
      </mesh>
      {[0, 1, 2, 3, 4].map((k) => {
        const a = (k / 5) * Math.PI * 2;
        return (
          <mesh key={k} position={[Math.cos(a) * 0.285, 0.2, Math.sin(a) * 0.285]}>
            <sphereGeometry args={[0.045, 8, 6]} />
            <Toon color="#E8505B" />
          </mesh>
        );
      })}
    </group>
  );
}

/* ---------- 오두막 ---------- */

function Cottage({ night, reduce, open, pounding, pouches, letter }: { night: boolean; reduce: boolean; open: boolean; pounding: boolean; pouches: boolean; letter: boolean }) {
  const sign = useMemo(() => labelTexture("❄️ 눈꽃 언덕 오두막", "#FFF9DB"), []);
  const smoke = useRef<THREE.Group>(null);
  const pestle = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    // 3장 뒤: 공이가 쿵덕쿵덕(올라갔다가 콩 떨어짐)
    if (pestle.current) {
      const k = pounding && !reduce ? (t * 1.2) % 1 : 0;
      const up = k < 0.7 ? Math.sin((k / 0.7) * Math.PI * 0.5) : 1 - (k - 0.7) / 0.3;
      pestle.current.position.y = pounding ? 0.62 + up * 0.45 : 0.82;
      pestle.current.rotation.z = pounding ? -0.1 : -0.35;
    }
    const g = smoke.current;
    if (!g) return;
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
      <Still key={`${night}${open}${pounding}${pouches}${letter}`}>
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
      <group ref={smoke} userData={{ live: true }} position={[0.75, 3.35, -0.45]}>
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
      {pouches && <Pouches />}
      {letter && <LetterFrame />}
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
        <group ref={pestle} userData={{ live: true }} position={[0.05, 0.82, 0]} rotation={[0, 0, -0.35]}>
          <mesh>
            <capsuleGeometry args={[0.06, 0.6, 4, 8]} />
            <Toon color="#D9A877" />
          </mesh>
        </group>
        {pounding && (
          <>
            {/* 절구 속 하얀 떡 + 옆 쟁반에 쌓인 떡 */}
            <mesh position={[0, 0.58, 0]} scale={[1, 0.45, 1]}>
              <sphereGeometry args={[0.17, 12, 8]} />
              <Toon color="#F8F9FA" />
            </mesh>
            <group position={[0.55, 0, 0.1]}>
              <mesh position={[0, 0.06, 0]}>
                <cylinderGeometry args={[0.3, 0.3, 0.06, 16]} />
                <Toon color="#C08457" />
              </mesh>
              {[
                [0, 0.14, 0, "#F8F9FA"],
                [0.13, 0.14, 0.05, "#B2F2BB"],
                [-0.12, 0.14, 0.06, "#FFC9D6"],
                [0.02, 0.24, 0.02, "#F8F9FA"],
              ].map(([x, y, z, c], i) => (
                <mesh key={i} position={[x as number, y as number, z as number]} scale={[1, 0.6, 1]}>
                  <sphereGeometry args={[0.09, 10, 8]} />
                  <Toon color={c as string} />
                </mesh>
              ))}
            </group>
          </>
        )}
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
      </Still>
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

/** 설날 떡국을 나눈 뒤: 처마에 주렁주렁 복주머니 */
const POUCH_COLORS = ["#E64980", "#4DABF7", "#FAB005", "#BE4BDB"];
function Pouches() {
  return (
    <>
      {[-1.15, -0.55, 0.55, 1.15].map((x, i) => (
        <group key={x} position={[x, 1.6, 1.5]}>
          <mesh position={[0, 0.1, 0]}>
            <cylinderGeometry args={[0.012, 0.012, 0.2, 4]} />
            <Toon color="#F8F9FA" />
          </mesh>
          <mesh position={[0, -0.12, 0]} scale={[1, 0.9, 0.8]}>
            <sphereGeometry args={[0.13, 12, 10]} />
            <Toon color={POUCH_COLORS[i]} />
          </mesh>
          <mesh position={[0, 0.0, 0]}>
            <torusGeometry args={[0.06, 0.022, 6, 12]} />
            <Toon color="#FFD43B" emissive="#FFD43B" emissiveIntensity={0.25} />
          </mesh>
        </group>
      ))}
    </>
  );
}

/** 고마워 편지를 받은 뒤: 오두막 벽(문 오른쪽)에 편지 액자 */
function LetterFrame() {
  return (
    <group position={[0.85, 1.1, 1.2]}>
      <mesh>
        <boxGeometry args={[0.5, 0.36, 0.04]} />
        <Toon color="#C08457" />
      </mesh>
      <mesh position={[0, 0, 0.025]}>
        <planeGeometry args={[0.4, 0.27]} />
        <meshBasicMaterial color="#FFF9DB" />
      </mesh>
      <mesh position={[0.08, 0.02, 0.03]}>
        <circleGeometry args={[0.05, 12]} />
        <meshBasicMaterial color="#F03E3E" />
      </mesh>
      <mesh position={[-0.08, 0.04, 0.03]}>
        <circleGeometry args={[0.04, 12]} />
        <meshBasicMaterial color="#FCC419" />
      </mesh>
      <mesh position={[-0.02, -0.07, 0.03]}>
        <planeGeometry args={[0.24, 0.03]} />
        <meshBasicMaterial color="#339AF0" />
      </mesh>
    </group>
  );
}
