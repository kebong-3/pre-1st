"use client";

/**
 * 마을에서 찾는 것: 과일나무 흔들기, 조개 줍기, 반짝이는 곳 파기, 작은 친구·물속 친구 돋보기로 보기.
 * 톡 → 펫이 걸어가서 → 짧은 몸짓 → 찾은 카드. 같은 자리는 오늘 한 번만(내일 또 새로 난다).
 * 실패·시간 제한 없음.
 */

import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import type { DayPart } from "@/lib/daypart";
import type { EmoteTarget } from "@/lib/emote";
import { foundLine, NATURE_BY_ID, REACH, spotsFor, standPoint, takenToday, type Spot } from "@/lib/nature";
import { localDateKey } from "@/lib/pet";
import { playSfx } from "@/lib/sfx";
import { useAppStore } from "@/lib/store";
import { dist, findPath, TREES } from "@/lib/village";
import { natureFx, useNatureUi } from "./natureUi";
import PetEmote, { FIXED_TARGETS } from "./PetEmote";
import { player, useVillageUi, walkTo } from "./playerState";
import { Toon } from "./toon";

/** 걸어간 뒤 몸짓 시간(ms) */
const ACT_MS: Record<Spot["kind"], number> = { fruit: 1100, shell: 800, treasure: 1000, bug: 900, fish: 1000 };

export const ITEM_COLOR: Record<string, string> = {
  apple: "#FF5C5C",
  peach: "#FFA8A8",
  orange: "#FFA94D",
  scallop: "#FFC9C9",
  conch: "#FFE8CC",
  pebble: "#ADB5BD",
  seaglass: "#63E6BE",
  acorn: "#B5651D",
  fossil: "#CED4DA",
  marble: "#74C0FC",
  seed: "#FFD43B",
  butterfly: "#FFE066",
  sparrow: "#B08968",
  ladybug: "#FA5252",
  bee: "#FCC419",
  snail: "#E8B87A",
  caterpillar: "#8CE99A",
  firefly: "#F6FF9E",
  cricket: "#94D82D",
  minnow: "#ADB5BD",
  chub: "#DEE2E6",
  crayfish: "#E8590C",
  tadpole: "#495057",
  pufferfish: "#FFD43B",
  crab: "#FF6B6B",
};

const TREE_BY_ID = new Map(TREES.map((t) => [t.id, t]));

/** 시작한 몸짓(자리 id → 시작 시각) */
const acting = new Map<string, number>();

function begin(spot: Spot) {
  const ui = useNatureUi.getState();
  if (ui.busy || ui.found) return;
  const go = () => {
    if (dist(player.pos, spot.pos) > REACH[spot.kind] || useNatureUi.getState().busy) return;
    useNatureUi.getState().setBusy(spot.id);
    player.ry = Math.atan2(spot.pos[0] - player.pos[0], spot.pos[1] - player.pos[1]);
    const now = performance.now();
    acting.set(spot.id, now);
    if (spot.treeId) natureFx.shake.set(spot.treeId, now);
    playSfx(spot.kind === "fish" ? "splash" : spot.kind === "treasure" ? "crack" : spot.kind === "fruit" ? "whoosh" : "pop");
    setTimeout(() => finish(spot), ACT_MS[spot.kind]);
  };
  const stand = standPoint(player.pos, spot);
  useVillageUi.getState().setNear(null);
  useVillageUi.getState().markWalked();
  if (dist(player.pos, stand) < 0.35) go();
  else walkTo(findPath(player.pos, stand), go);
}

function finish(spot: Spot) {
  acting.delete(spot.id);
  const item = NATURE_BY_ID.get(spot.item);
  const r = item ? useAppStore.getState().collectNature(spot) : { ok: false, first: false };
  if (!item || !r.ok) {
    useNatureUi.getState().setBusy(null);
    return;
  }
  playSfx(r.first ? "sparkle" : "ding");
  useNatureUi.getState().show({ spot, item, first: r.first, line: foundLine(spot, item) });
}

function onSpotTap(spot: Spot) {
  return (e: ThreeEvent<MouseEvent>) => {
    if (e.delta > 12) return;
    e.stopPropagation();
    playSfx("tick");
    begin(spot);
  };
}

/** 0~1: 몸짓이 얼마나 지났는지(안 했으면 -1) */
function actT(id: string, kind: Spot["kind"]) {
  const at = acting.get(id);
  return at === undefined ? -1 : Math.min(1, (performance.now() - at) / ACT_MS[kind]);
}

export default function Gather({ part, reduce }: { part: DayPart; reduce: boolean }) {
  const nature = useAppStore((s) => s.nature);
  const today = useMemo(() => localDateKey(), []);
  const spots = useMemo(() => spotsFor(today, part), [today, part]);
  const taken = useMemo(() => takenToday(nature, today), [nature, today]);
  // 펫 말풍선 대상: 오늘 남은 작은 친구·보물(과일은 나무가 크게 보여서 뺀다)
  const targets = useMemo<EmoteTarget[]>(
    () => [
      ...spots.filter((s) => s.kind !== "fruit" && !taken.has(s.id)).map((s) => ({ key: s.id, kind: "find" as const, pos: s.pos, r: 2.4 })),
      ...FIXED_TARGETS,
    ],
    [spots, taken],
  );
  return (
    <>
      <PetEmote targets={targets} reduce={reduce} />
      {spots
        .filter((s) => !taken.has(s.id))
        .map((s) => {
          switch (s.kind) {
            case "fruit":
              return <FruitOnTree key={s.id} spot={s} />;
            case "shell":
            case "treasure":
              return <GroundFind key={s.id} spot={s} reduce={reduce} />;
            case "bug":
              return <Bug key={s.id} spot={s} reduce={reduce} night={part === "night"} />;
            case "fish":
              return <Fish key={s.id} spot={s} reduce={reduce} />;
          }
        })}
    </>
  );
}

/** 보이지 않는 넓은 누르기 자리(작은 것도 손가락으로 쉽게) */
function HitArea({ spot, r = 1.1, h = 1.6, y = 0.8 }: { spot: Spot; r?: number; h?: number; y?: number }) {
  return (
    <mesh position={[0, y, 0]} onClick={onSpotTap(spot)}>
      <cylinderGeometry args={[r, r, h, 12]} />
      <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
    </mesh>
  );
}

/** "여기 뭔가 있어!" 작은 반짝임 */
function Twinkle({ y = 0.9, reduce, phase = 0 }: { y?: number; reduce: boolean; phase?: number }) {
  const m = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!m.current) return;
    const t = clock.elapsedTime + phase;
    m.current.rotation.y = reduce ? 0 : t * 1.5;
    const s = reduce ? 1 : 0.75 + Math.abs(Math.sin(t * 2.2)) * 0.45;
    m.current.scale.setScalar(s);
    m.current.position.y = y + (reduce ? 0 : Math.sin(t * 1.8) * 0.08);
  });
  return (
    <group ref={m} position={[0, y, 0]}>
      <mesh scale={[0.07, 0.3, 0.07]}>
        <octahedronGeometry args={[1, 0]} />
        <meshBasicMaterial color="#FFFFFF" toneMapped={false} />
      </mesh>
      <mesh scale={[0.3, 0.07, 0.07]}>
        <octahedronGeometry args={[1, 0]} />
        <meshBasicMaterial color="#FFFFFF" toneMapped={false} />
      </mesh>
      <mesh scale={0.08}>
        <octahedronGeometry args={[1, 0]} />
        <meshBasicMaterial color="#FFF3BF" toneMapped={false} />
      </mesh>
    </group>
  );
}

/* ---------- 과일 ---------- */

const FRUIT_SPOTS: [number, number, number][] = [
  [0.7, 1.8, 0.75],
  [-0.8, 2.0, 0.55],
  [0.1, 1.55, 1.05],
];

function FruitOnTree({ spot }: { spot: Spot }) {
  const tree = TREE_BY_ID.get(spot.treeId ?? "");
  const fruits = useRef<(THREE.Mesh | null)[]>([]);
  const s = tree?.scale ?? 1;
  useFrame(() => {
    const t = actT(spot.id, "fruit");
    fruits.current.forEach((m, i) => {
      if (!m) return;
      const [x, y, z] = FRUIT_SPOTS[i];
      if (t < 0) {
        m.position.set(x * s, y * s, z * s);
        m.scale.setScalar(1);
        return;
      }
      // 흔들림 뒤 떨어지고, 통통 튀고, 펫 쪽으로 쏙
      const fall = Math.max(0, Math.min(1, (t - 0.15 - i * 0.08) / 0.35));
      const groundY = 0.17;
      const gx = x * s * 1.3;
      const gz = z * s * 1.3 + 0.4;
      const bounce = fall >= 1 ? Math.abs(Math.sin(Math.min(1, (t - 0.5 - i * 0.08) / 0.25) * Math.PI)) * 0.3 : 0;
      m.position.set(x * s + (gx - x * s) * fall, y * s + (groundY - y * s) * fall * fall + bounce, z * s + (gz - z * s) * fall);
      const shrink = Math.max(0, Math.min(1, (t - 0.82) / 0.18));
      m.scale.setScalar(1 - shrink);
    });
  });
  if (!tree) return null;
  return (
    <group position={[tree.pos[0], 0, tree.pos[1]]}>
      {FRUIT_SPOTS.map((p, i) => (
        <mesh key={i} ref={(el) => void (fruits.current[i] = el)} position={[p[0] * s, p[1] * s, p[2] * s]} castShadow>
          <sphereGeometry args={[0.2, 12, 10]} />
          <Toon color={ITEM_COLOR[spot.item] ?? "#FF5C5C"} />
        </mesh>
      ))}
      <HitArea spot={spot} r={1.5 * s} h={3.6 * s} y={1.6 * s} />
    </group>
  );
}

/* ---------- 조개·반짝이는 곳 ---------- */

function GroundFind({ spot, reduce }: { spot: Spot; reduce: boolean }) {
  const item = useRef<THREE.Group>(null);
  const mound = useRef<THREE.Mesh>(null);
  const color = ITEM_COLOR[spot.item] ?? "#ffffff";
  const dig = spot.kind === "treasure";
  useFrame(() => {
    const t = actT(spot.id, spot.kind);
    if (!item.current) return;
    if (t < 0) {
      item.current.position.y = dig ? -0.3 : 0.06;
      item.current.rotation.y = 0;
      item.current.scale.setScalar(1);
      if (mound.current) mound.current.scale.setScalar(0.001);
      return;
    }
    if (mound.current) mound.current.scale.setScalar(Math.min(1, t * 3));
    const up = dig ? Math.max(0, (t - 0.3) / 0.7) : t;
    item.current.position.y = (dig ? -0.3 : 0.06) + Math.sin(up * Math.PI * 0.8) * 1.3;
    item.current.rotation.y = up * 8;
    item.current.scale.setScalar(Math.max(0.01, 1.3 - Math.max(0, up - 0.7) * 4));
  });
  return (
    <group position={[spot.pos[0], 0, spot.pos[1]]}>
      {dig ? (
        <>
          {/* 땅이 살짝 갈라진 자리 */}
          <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0.4]}>
            <ringGeometry args={[0.08, 0.32, 5]} />
            <meshBasicMaterial color="#8B6B4A" transparent opacity={0.55} />
          </mesh>
          <mesh ref={mound} position={[0, 0, 0]} scale={0.001}>
            <sphereGeometry args={[0.45, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <Toon color="#A47551" />
          </mesh>
        </>
      ) : null}
      <group ref={item} position={[0, dig ? -0.3 : 0.06, 0]}>
        <FindModel id={spot.item} color={color} />
      </group>
      <Twinkle y={dig ? 0.35 : 0.75} reduce={reduce} phase={spot.pos[0]} />
      <HitArea spot={spot} />
    </group>
  );
}

function FindModel({ id, color }: { id: string; color: string }) {
  switch (id) {
    case "scallop":
      return (
        <mesh rotation={[-Math.PI / 2.4, 0, 0]} scale={[1, 1, 0.35]}>
          <coneGeometry args={[0.24, 0.26, 9, 1, false, -Math.PI / 2.4, Math.PI / 1.2]} />
          <meshToonMaterial color={color} side={THREE.DoubleSide} />
        </mesh>
      );
    case "conch":
      return (
        <mesh rotation={[0, 0, Math.PI / 2.3]} position={[0, 0.1, 0]}>
          <coneGeometry args={[0.13, 0.42, 10]} />
          <Toon color={color} />
        </mesh>
      );
    case "seaglass":
      return (
        <mesh position={[0, 0.06, 0]} scale={[0.17, 0.08, 0.13]}>
          <icosahedronGeometry args={[1, 0]} />
          <meshToonMaterial color={color} transparent opacity={0.8} />
        </mesh>
      );
    case "acorn":
      return (
        <group position={[0, 0.12, 0]}>
          <mesh scale={[0.12, 0.15, 0.12]}>
            <sphereGeometry args={[1, 10, 8]} />
            <Toon color={color} />
          </mesh>
          <mesh position={[0, 0.1, 0]} scale={[0.14, 0.08, 0.14]}>
            <sphereGeometry args={[1, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <Toon color="#7A4E2D" />
          </mesh>
        </group>
      );
    case "seed":
      return (
        <mesh position={[0, 0.08, 0]} scale={[0.08, 0.16, 0.05]}>
          <sphereGeometry args={[1, 8, 6]} />
          <Toon color="#343A40" />
        </mesh>
      );
    case "marble":
      return (
        <mesh position={[0, 0.12, 0]}>
          <sphereGeometry args={[0.13, 14, 10]} />
          <meshToonMaterial color={color} emissive={color} emissiveIntensity={0.25} />
        </mesh>
      );
    default:
      return (
        <mesh position={[0, 0.08, 0]} scale={[0.2, 0.1, 0.16]}>
          <dodecahedronGeometry args={[1, 0]} />
          <Toon color={color} />
        </mesh>
      );
  }
}

/* ---------- 작은 친구(곤충) ---------- */

const FLYING = new Set(["butterfly", "bee", "firefly"]);
/** 땅에서 콩콩 뛰는 친구 */
const HOPPING = new Set(["cricket", "sparrow"]);

function Bug({ spot, reduce, night }: { spot: Spot; reduce: boolean; night: boolean }) {
  const g = useRef<THREE.Group>(null);
  const wingL = useRef<THREE.Group>(null);
  const wingR = useRef<THREE.Group>(null);
  const fly = FLYING.has(spot.item);
  const phase = spot.pos[0] * 1.7 + spot.pos[1];
  useFrame(({ clock }) => {
    const c = g.current;
    if (!c) return;
    const t = clock.elapsedTime + phase;
    const a = actT(spot.id, "bug");
    let x = 0;
    let z = 0;
    let y = fly ? 0.9 : 0.05;
    if (!reduce) {
      if (fly) {
        x = Math.cos(t * 0.7) * 0.7;
        z = Math.sin(t * 0.9) * 0.5;
        y += Math.sin(t * 2.3) * 0.18;
      } else if (HOPPING.has(spot.item)) {
        const hop = (t * 0.6) % 1;
        x = Math.sin(Math.floor(t * 0.6)) * 0.4;
        y += hop < 0.25 ? Math.sin((hop / 0.25) * Math.PI) * 0.35 : 0;
      } else {
        x = Math.sin(t * 0.25) * 0.4;
      }
    }
    if (a >= 0) {
      // 보고 나면 훨훨(땅 친구는 풀숲으로 쏙)
      if (fly || HOPPING.has(spot.item)) {
        y += a * a * 4;
        x += a * 2.5;
      } else c.scale.setScalar(Math.max(0.01, 1 - a));
    }
    c.position.set(spot.pos[0] + x, y, spot.pos[1] + z);
    c.rotation.y = fly ? t * 0.8 : Math.cos(t * 0.25) > 0 ? Math.PI / 2 : -Math.PI / 2;
    const flap = Math.sin(t * (spot.item === "bee" ? 40 : 12)) * 0.9;
    if (wingL.current) wingL.current.rotation.z = 0.2 + flap;
    if (wingR.current) wingR.current.rotation.z = -0.2 - flap;
  });
  const col = ITEM_COLOR[spot.item];
  const s = 1.6;
  return (
    <>
      <group ref={g} position={[spot.pos[0], 0.9, spot.pos[1]]}>
        <group scale={s}>
          {spot.item === "butterfly" && (
            <>
              <mesh rotation={[0, 0, Math.PI / 2]}>
                <capsuleGeometry args={[0.025, 0.14, 3, 6]} />
                <Toon color="#495057" />
              </mesh>
              <group ref={wingL}>
                <mesh position={[-0.12, 0, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                  <circleGeometry args={[0.13, 12]} />
                  <meshToonMaterial color={col} side={THREE.DoubleSide} />
                </mesh>
              </group>
              <group ref={wingR}>
                <mesh position={[0.12, 0, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                  <circleGeometry args={[0.13, 12]} />
                  <meshToonMaterial color={col} side={THREE.DoubleSide} />
                </mesh>
              </group>
            </>
          )}
          {spot.item === "bee" && (
            <>
              <mesh rotation={[0, 0, Math.PI / 2]}>
                <capsuleGeometry args={[0.07, 0.1, 4, 8]} />
                <Toon color={col} />
              </mesh>
              <mesh rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.073, 0.073, 0.04, 10]} />
                <Toon color="#343A40" />
              </mesh>
              <group ref={wingL} position={[0, 0.08, 0]}>
                <mesh position={[-0.05, 0, 0]} scale={[1, 0.3, 0.6]}>
                  <sphereGeometry args={[0.06, 6, 4]} />
                  <meshBasicMaterial color="#ffffff" transparent opacity={0.8} />
                </mesh>
              </group>
              <group ref={wingR} position={[0, 0.08, 0]}>
                <mesh position={[0.05, 0, 0]} scale={[1, 0.3, 0.6]}>
                  <sphereGeometry args={[0.06, 6, 4]} />
                  <meshBasicMaterial color="#ffffff" transparent opacity={0.8} />
                </mesh>
              </group>
            </>
          )}
          {spot.item === "firefly" && (
            <>
              <mesh>
                <sphereGeometry args={[0.05, 8, 6]} />
                <Toon color="#343A40" />
              </mesh>
              <mesh position={[0.07, 0, 0]}>
                <sphereGeometry args={[0.06, 10, 8]} />
                <meshBasicMaterial color={col} toneMapped={false} />
              </mesh>
              {night && <pointLight color="#F6FF9E" intensity={1.2} distance={2} decay={2} />}
            </>
          )}
          {spot.item === "ladybug" && (
            <group position={[0, 0.05, 0]}>
              <mesh scale={[0.1, 0.07, 0.12]}>
                <sphereGeometry args={[1, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
                <Toon color={col} />
              </mesh>
              <mesh position={[0, 0.01, 0.12]}>
                <sphereGeometry args={[0.045, 8, 6]} />
                <Toon color="#212529" />
              </mesh>
              {[
                [0.04, 0.05, 0.02],
                [-0.04, 0.05, -0.03],
                [0.03, 0.045, -0.06],
              ].map(([x, y, z], i) => (
                <mesh key={i} position={[x, y, z]}>
                  <sphereGeometry args={[0.018, 6, 4]} />
                  <Toon color="#212529" />
                </mesh>
              ))}
            </group>
          )}
          {spot.item === "snail" && (
            <group position={[0, 0.04, 0]}>
              <mesh position={[0, 0, 0.02]} rotation={[Math.PI / 2, 0, 0]}>
                <capsuleGeometry args={[0.035, 0.16, 3, 6]} />
                <Toon color="#D8C3A5" />
              </mesh>
              <mesh position={[0, 0.08, -0.02]} rotation={[0, Math.PI / 2, 0]}>
                <torusGeometry args={[0.055, 0.04, 8, 14]} />
                <Toon color={col} />
              </mesh>
              {[-0.02, 0.02].map((x) => (
                <mesh key={x} position={[x, 0.07, 0.12]}>
                  <cylinderGeometry args={[0.006, 0.006, 0.07, 4]} />
                  <Toon color="#D8C3A5" />
                </mesh>
              ))}
            </group>
          )}
          {spot.item === "caterpillar" &&
            [0, 1, 2, 3].map((i) => (
              <mesh key={i} position={[0, 0.05 + (i === 3 ? 0.02 : 0), -0.09 + i * 0.065]}>
                <sphereGeometry args={[i === 3 ? 0.05 : 0.042, 8, 6]} />
                <Toon color={i === 3 ? "#69DB7C" : col} />
              </mesh>
            ))}
          {spot.item === "sparrow" && (
            <group position={[0, 0.1, 0]} scale={1.3}>
              <mesh scale={[0.09, 0.08, 0.12]}>
                <sphereGeometry args={[1, 10, 8]} />
                <Toon color={col} />
              </mesh>
              <mesh position={[0, -0.02, 0.02]} scale={[0.07, 0.05, 0.08]}>
                <sphereGeometry args={[1, 8, 6]} />
                <Toon color="#F1E3D3" />
              </mesh>
              <mesh position={[0, 0.07, 0.08]} scale={0.055}>
                <sphereGeometry args={[1, 10, 8]} />
                <Toon color="#7F5539" />
              </mesh>
              <mesh position={[0, 0.065, 0.135]} rotation={[Math.PI / 2, 0, 0]}>
                <coneGeometry args={[0.014, 0.035, 5]} />
                <Toon color="#495057" />
              </mesh>
              {[-1, 1].map((sd) => (
                <mesh key={sd} position={[sd * 0.025, 0.085, 0.125]} scale={0.009}>
                  <sphereGeometry args={[1, 6, 4]} />
                  <meshBasicMaterial color="#212529" />
                </mesh>
              ))}
              <mesh position={[0, 0.02, -0.13]} rotation={[-0.5, 0, 0]} scale={[0.04, 0.012, 0.06]}>
                <boxGeometry args={[1, 1, 1]} />
                <Toon color="#7F5539" />
              </mesh>
            </group>
          )}
          {spot.item === "cricket" && (
            <group position={[0, 0.05, 0]}>
              <mesh rotation={[Math.PI / 2, 0, 0]}>
                <capsuleGeometry args={[0.04, 0.14, 3, 6]} />
                <Toon color={col} />
              </mesh>
              {[-1, 1].map((sd) => (
                <mesh key={sd} position={[sd * 0.05, 0.03, -0.04]} rotation={[0.9, 0, sd * 0.3]}>
                  <cylinderGeometry args={[0.008, 0.008, 0.16, 4]} />
                  <Toon color="#5C940D" />
                </mesh>
              ))}
            </group>
          )}
        </group>
        <HitArea spot={spot} r={0.9} h={1.8} y={fly ? -0.2 : 0.6} />
      </group>
      {!fly && <Twinkle y={0.7} reduce={reduce} phase={phase} />}
    </>
  );
}

/* ---------- 물속 친구 ---------- */

function Fish({ spot, reduce }: { spot: Spot; reduce: boolean }) {
  const shadow = useRef<THREE.Group>(null);
  const jump = useRef<THREE.Group>(null);
  const ring = useRef<THREE.Mesh>(null);
  const phase = spot.pos[0];
  const r = spot.water === "pond" ? 0.5 : 0.8;
  const surface = spot.water === "sea" ? -0.35 : 0.04;
  useFrame(({ clock }) => {
    const t = clock.elapsedTime * 0.8 + phase;
    const a = actT(spot.id, "fish");
    const x = reduce ? 0 : Math.cos(t) * r;
    const z = reduce ? 0 : Math.sin(t) * r * 0.5;
    if (shadow.current) {
      shadow.current.position.set(x, surface + 0.01, z);
      shadow.current.rotation.y = -t + Math.PI;
      shadow.current.visible = a < 0.1;
    }
    if (jump.current) {
      jump.current.visible = a >= 0.1;
      if (a >= 0.1) {
        const k = (a - 0.1) / 0.9;
        jump.current.position.set(x + k * 0.6, surface + Math.sin(k * Math.PI) * 1.4, z);
        jump.current.rotation.z = -k * Math.PI;
      }
    }
    if (ring.current) {
      const k = a < 0 ? ((clock.elapsedTime * 0.5 + phase) % 1) : a;
      ring.current.position.set(x, surface + 0.02, z);
      ring.current.scale.setScalar(0.4 + k * (a < 0 ? 0.8 : 2));
      (ring.current.material as THREE.MeshBasicMaterial).opacity = (a < 0 ? 0.35 : 0.8) * (1 - k);
    }
  });
  const col = ITEM_COLOR[spot.item];
  return (
    <group position={[spot.pos[0], 0, spot.pos[1]]}>
      <group ref={shadow}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} scale={[1, spot.item === "crab" ? 1 : 0.45, 1]}>
          <circleGeometry args={[0.32, 16]} />
          <meshBasicMaterial color="#1B3A5C" transparent opacity={0.45} depthWrite={false} />
        </mesh>
        <mesh position={[0.36, 0, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.12, 3]} />
          <meshBasicMaterial color="#1B3A5C" transparent opacity={0.45} depthWrite={false} />
        </mesh>
      </group>
      <group ref={jump} visible={false}>
        <mesh scale={spot.item === "pufferfish" ? [0.3, 0.3, 0.3] : [0.34, 0.16, 0.12]}>
          <sphereGeometry args={[1, 12, 10]} />
          <Toon color={col} />
        </mesh>
        <mesh position={[0.36, 0, 0]} rotation={[0, 0, Math.PI / 2]} scale={[1, 1, 0.4]}>
          <coneGeometry args={[0.14, 0.2, 3]} />
          <Toon color={col} />
        </mesh>
        <mesh position={[-0.2, 0.05, 0.1]}>
          <sphereGeometry args={[0.035, 6, 4]} />
          <Toon color="#212529" />
        </mesh>
      </group>
      <mesh ref={ring} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.42, 0.5, 24]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={0.3} depthWrite={false} />
      </mesh>
      <HitArea spot={spot} r={1.3} h={1.4} y={surface + 0.3} />
    </group>
  );
}
