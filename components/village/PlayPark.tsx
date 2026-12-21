"use client";

/**
 * 새 놀이 구역(3D): 점수·실패 없이 그냥 재미.
 * - 마을 운동장: 잔디 위 흰 줄·모서리 깃발(공·골대는 Playthings)
 * - 놀이터 더하기: 시소(펫과 곰 친구가 번갈아 쿵덕), 뺑뺑이(누를수록 빙글)
 * - 음악 언덕: 커다란 음표 조각, 비눗방울 받침대(불면 둥실, 톡 하면 퐁)
 * - 바람 꽃섬: 징검다리(건너면 깡총깡총), 꽃봉오리에 물 주기, 연 날리기
 * 휴대폰에서 가볍게: 작은 도형 몇 개, 징검돌은 한 묶음(InstancedMesh).
 */

import { useFrame } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import {
  BUBBLE_LIFE,
  BUBBLE_N,
  bubbleOffset,
  FLOWER_COLORS,
  FLOWER_FULL,
  flowerSpots,
  KITE_MS,
  kiteOffset,
  waterFlower,
} from "@/lib/minigames-village";
import { SEESAW_HALF, SEESAW_PIVOT_Y, seesawFriendAt, SPIN_R } from "@/lib/playthings";
import { playSfx } from "@/lib/sfx";
import { speak } from "@/lib/tts";
import { blocked, FIELD, ISLE, ISLE_STONES, MUSIC, off, PLAY, reachablePoint, stonePos, type Vec2 } from "@/lib/village";
import { ACT_TAPS, goThen, HitArea, tapper } from "./Playthings";
import { player } from "./playerState";
import { beginPlay, praisePlay, rides } from "./playUi";
import { onGroundTap } from "./Scenery";
import { labelTexture, Toon } from "./toon";

export default function PlayPark({ night, reduce }: { night: boolean; reduce: boolean }) {
  return (
    <>
      <Field />
      <Seesaw />
      <Spinner />
      <MusicNotes reduce={reduce} />
      <Bubbles reduce={reduce} />
      <Isle night={night} />
      <Stones />
      <Flowers reduce={reduce} />
      <Kite reduce={reduce} />
    </>
  );
}

/* ---------- 마을 운동장 ---------- */

function Line({ x, z, w, d }: { x: number; z: number; w: number; d: number }) {
  return (
    <mesh position={[x, 0.03, z]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[w, d]} />
      <meshBasicMaterial color="#FFFFFF" />
    </mesh>
  );
}

function Field() {
  const [cx, cz] = FIELD.pos;
  const [hw, hd] = FIELD.half;
  const t = 0.14;
  return (
    <group>
      {/* 잔디 줄무늬 */}
      {[-3, -2, -1, 0, 1, 2, 3].map((i) => (
        <mesh key={i} position={[cx + i * ((hw * 2) / 7), 0.018, cz]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow onClick={onGroundTap}>
          <planeGeometry args={[(hw * 2) / 7, hd * 2]} />
          <Toon color={i % 2 ? "#7DCB68" : "#8ED877"} />
        </mesh>
      ))}
      <Line x={cx} z={cz - hd} w={hw * 2} d={t} />
      <Line x={cx} z={cz + hd} w={hw * 2} d={t} />
      <Line x={cx - hw} z={cz} w={t} d={hd * 2} />
      <Line x={cx + hw} z={cz} w={t} d={hd * 2} />
      <Line x={cx} z={cz} w={t} d={hd * 2} />
      <mesh position={[cx, 0.03, cz]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.5, 1.5 + t, 32]} />
        <meshBasicMaterial color="#FFFFFF" />
      </mesh>
      {/* 공 놓는 점 */}
      <mesh position={[PLAY.ball[0], 0.03, PLAY.ball[1]]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.2, 12]} />
        <meshBasicMaterial color="#FFFFFF" />
      </mesh>
      {/* 모서리 깃발 */}
      {[
        [-1, -1],
        [1, -1],
        [-1, 1],
        [1, 1],
      ].map(([sx, sz], i) => (
        <group key={i} position={[cx + sx * hw, 0, cz + sz * hd]}>
          <mesh position={[0, 0.6, 0]}>
            <cylinderGeometry args={[0.04, 0.04, 1.2, 6]} />
            <Toon color="#F8F9FA" />
          </mesh>
          <mesh position={[0.18, 1.05, 0]}>
            <boxGeometry args={[0.36, 0.24, 0.02]} />
            <Toon color={i % 2 ? "#FF6B6B" : "#FFD43B"} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/* ---------- 놀이터: 시소 ---------- */

function Seesaw() {
  const board = useRef<THREE.Group>(null);
  const friend = useRef<THREE.Group>(null);
  useFrame(() => {
    const riding = player.act?.kind === "seesaw";
    const tilt = riding ? rides.seesaw.tilt : -0.32; // 아무도 안 타면 곰 친구 쪽이 내려가 있다
    if (board.current) board.current.rotation.z = tilt;
    if (friend.current) {
      const [fx, fy, fz] = seesawFriendAt(tilt);
      friend.current.position.set(fx - PLAY.seesaw[0], fy, fz - PLAY.seesaw[1]);
    }
  });
  const [x, z] = PLAY.seesaw;
  return (
    <group position={[x, 0, z]}>
      {/* 받침 */}
      <mesh position={[0, SEESAW_PIVOT_Y / 2, 0]} castShadow>
        <coneGeometry args={[0.42, SEESAW_PIVOT_Y, 4]} />
        <Toon color="#FFD43B" />
      </mesh>
      <group ref={board} position={[0, SEESAW_PIVOT_Y, 0]}>
        <mesh castShadow>
          <boxGeometry args={[SEESAW_HALF * 2, 0.1, 0.45]} />
          <Toon color="#4DABF7" />
        </mesh>
        {/* 손잡이 */}
        {[-1, 1].map((s) => (
          <mesh key={s} position={[s * (SEESAW_HALF - 0.55), 0.25, 0]}>
            <boxGeometry args={[0.06, 0.4, 0.4]} />
            <Toon color="#FF8787" />
          </mesh>
        ))}
      </group>
      {/* 곰 친구(늘 반대편에 앉아서 같이 쿵덕) */}
      <group ref={friend} scale={0.9}>
        <mesh position={[0, 0.3, 0]} castShadow>
          <sphereGeometry args={[0.32, 14, 10]} />
          <Toon color="#C8946A" />
        </mesh>
        <mesh position={[0, 0.78, 0]} castShadow>
          <sphereGeometry args={[0.26, 14, 10]} />
          <Toon color="#C8946A" />
        </mesh>
        {[-1, 1].map((s) => (
          <mesh key={s} position={[0, 1.0, s * 0.18]}>
            <sphereGeometry args={[0.09, 8, 6]} />
            <Toon color="#A9764E" />
          </mesh>
        ))}
        <mesh position={[-0.22, 0.75, 0]}>
          <sphereGeometry args={[0.1, 8, 6]} />
          <Toon color="#F1D3B3" />
        </mesh>
        {[-1, 1].map((s) => (
          <mesh key={`e${s}`} position={[-0.22, 0.86, s * 0.1]}>
            <sphereGeometry args={[0.035, 6, 4]} />
            <Toon color="#343A40" />
          </mesh>
        ))}
      </group>
      <HitArea pos={[0, 0.8, 0]} r={1.6} h={1.8} onTap={ACT_TAPS.seesaw} />
    </group>
  );
}

/* ---------- 놀이터: 뺑뺑이 ---------- */

const SPIN_COLORS = ["#FF6B6B", "#FFD43B", "#69DB7C", "#4DABF7", "#B197FC", "#FFA94D"];

function Spinner() {
  const top = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!top.current) return;
    const riding = player.act?.kind === "spin";
    top.current.rotation.y = riding ? -rides.spin.angle : clock.elapsedTime * 0.15;
  });
  const [x, z] = PLAY.spin;
  return (
    <group position={[x, 0, z]}>
      <mesh position={[0, 0.12, 0]}>
        <cylinderGeometry args={[0.3, 0.4, 0.24, 10]} />
        <Toon color="#868E96" />
      </mesh>
      <group ref={top}>
        {SPIN_COLORS.map((c, i) => (
          <mesh key={c} position={[0, 0.28, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[SPIN_R, SPIN_R, 0.1, 6, 1, false, (i / 6) * Math.PI * 2, Math.PI / 3]} />
            <Toon color={c} />
          </mesh>
        ))}
        {/* 가운데 기둥과 손잡이 */}
        <mesh position={[0, 0.85, 0]}>
          <cylinderGeometry args={[0.07, 0.07, 1.1, 8]} />
          <Toon color="#FFFFFF" />
        </mesh>
        {[0, 1, 2].map((i) => (
          <mesh key={i} position={[0, 1.15, 0]} rotation={[0, (i / 3) * Math.PI, Math.PI / 2]}>
            <cylinderGeometry args={[0.04, 0.04, SPIN_R * 1.7, 6]} />
            <Toon color="#FFFFFF" />
          </mesh>
        ))}
      </group>
      <HitArea pos={[0, 0.7, 0]} r={SPIN_R + 0.2} h={1.6} onTap={ACT_TAPS.spin} />
    </group>
  );
}

/* ---------- 음악 언덕: 음표 조각 ---------- */

function Note({ pos, color, s, phase, reduce }: { pos: Vec2; color: string; s: number; phase: number; reduce: boolean }) {
  const g = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (g.current && !reduce) g.current.rotation.z = Math.sin(clock.elapsedTime * 1.4 + phase) * 0.12;
  });
  return (
    <group ref={g} position={[pos[0], 0, pos[1]]} scale={s}>
      <mesh position={[0, 0.35, 0]} scale={[1.2, 0.85, 0.7]} rotation={[0, 0, 0.35]} castShadow>
        <sphereGeometry args={[0.38, 14, 10]} />
        <Toon color={color} />
      </mesh>
      <mesh position={[0.38, 1.3, 0]} castShadow>
        <cylinderGeometry args={[0.07, 0.07, 1.9, 8]} />
        <Toon color={color} />
      </mesh>
      <mesh position={[0.68, 2.05, 0]} rotation={[0, 0, -0.6]}>
        <boxGeometry args={[0.65, 0.2, 0.12]} />
        <Toon color={color} />
      </mesh>
    </group>
  );
}

function MusicNotes({ reduce }: { reduce: boolean }) {
  const [x, z] = MUSIC.pos;
  return (
    <>
      <Note pos={[x - 5.2, z - 2.4]} color="#FF8FB1" s={1.1} phase={0} reduce={reduce} />
      <Note pos={[x - 4.6, z + 2.6]} color="#74C0FC" s={0.85} phase={1.3} reduce={reduce} />
      <Note pos={[x + 1.4, z + 3.4]} color="#FFD43B" s={0.95} phase={2.4} reduce={reduce} />
      {/* 언덕 둥근 잔디 */}
      <mesh position={[x - 0.4, 0.014, z]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow onClick={onGroundTap}>
        <circleGeometry args={[MUSIC.r, 36]} />
        <Toon color="#A8E28C" />
      </mesh>
    </>
  );
}

/* ---------- 음악 언덕: 비눗방울 ---------- */

const bubble = { at: -1, popped: Array.from({ length: BUBBLE_N }, () => -1), done: false };
const BUBBLE_STAND: Vec2 = off(PLAY.bubble, -1.1, 0.9);

function blowBubbles() {
  const stand = blocked(...BUBBLE_STAND) ? reachablePoint(player.pos, BUBBLE_STAND) : BUBBLE_STAND;
  goThen(
    stand,
    () => {
      player.ry = Math.atan2(PLAY.bubble[0] - player.pos[0], PLAY.bubble[1] - player.pos[1]);
      bubble.at = performance.now();
      bubble.popped = bubble.popped.map(() => -1);
      bubble.done = false;
      playSfx("bubble");
      if (!beginPlay("bubble")) speak("후~ 비눗방울이 둥실둥실! 톡 눌러서 터뜨려 봐.");
    },
    1.2,
  );
}
const BLOW_TAP = tapper(blowBubbles);

function popBubble(i: number) {
  const now = performance.now();
  if (bubble.at < 0 || bubble.popped[i] > 0) return;
  bubble.popped[i] = now;
  playSfx("bubble");
  if (!bubble.done && bubble.popped.every((p) => p > 0)) {
    bubble.done = true;
    setTimeout(() => praisePlay("bubble"), 300);
  }
}
const POP_TAPS = Array.from({ length: BUBBLE_N }, (_, i) => tapper(() => popBubble(i)));
const BUBBLE_TINTS = ["#C5F6FA", "#FFDEEB", "#E5DBFF", "#FFF3BF", "#D3F9D8"];

function Bubbles({ reduce }: { reduce: boolean }) {
  const list = useRef<(THREE.Group | null)[]>([]);
  useFrame(() => {
    const now = performance.now();
    const t = (now - bubble.at) / 1000;
    const on = bubble.at > 0 && t < BUBBLE_LIFE;
    list.current.forEach((g, i) => {
      if (!g) return;
      const born = i * 0.35;
      const popped = bubble.popped[i];
      const pk = popped > 0 ? (now - popped) / 250 : 0;
      const live = on && t > born && pk < 1;
      g.visible = live;
      if (!live) return;
      const [ox, oy, oz] = bubbleOffset(i, reduce ? Math.min(t - born, 1) : t - born);
      g.position.set(PLAY.bubble[0] + ox, oy, PLAY.bubble[1] + oz);
      const grow = Math.min(1, (t - born) / 0.4);
      g.scale.setScalar(popped > 0 ? 1 + pk * 0.8 : grow * (0.85 + (i % 3) * 0.15));
    });
  });
  const [x, z] = PLAY.bubble;
  return (
    <>
      <group position={[x, 0, z]}>
        <mesh position={[0, 0.5, 0]} castShadow>
          <cylinderGeometry args={[0.32, 0.38, 1, 10]} />
          <Toon color="#B197FC" />
        </mesh>
        <mesh position={[0, 1.02, 0]}>
          <cylinderGeometry args={[0.34, 0.3, 0.12, 12]} />
          <meshToonMaterial color="#C5F6FA" />
        </mesh>
        <mesh position={[0, 1.45, 0]} rotation={[0, 0, 0]}>
          <torusGeometry args={[0.28, 0.04, 6, 18]} />
          <Toon color="#FF8FB1" />
        </mesh>
        <mesh position={[0, 1.1, 0]}>
          <cylinderGeometry args={[0.03, 0.03, 0.4, 5]} />
          <Toon color="#FF8FB1" />
        </mesh>
        <HitArea pos={[0, 0.9, 0]} r={0.9} h={1.9} onTap={BLOW_TAP} />
      </group>
      {Array.from({ length: BUBBLE_N }, (_, i) => (
        <group key={i} ref={(el) => void (list.current[i] = el)} visible={false}>
          <mesh onClick={POP_TAPS[i]}>
            <sphereGeometry args={[0.36, 14, 10]} />
            <meshBasicMaterial color={BUBBLE_TINTS[i % BUBBLE_TINTS.length]} transparent opacity={0.45} depthWrite={false} />
          </mesh>
          <mesh position={[-0.12, 0.14, 0.26]}>
            <sphereGeometry args={[0.07, 6, 4]} />
            <meshBasicMaterial color="#FFFFFF" transparent opacity={0.9} />
          </mesh>
          {/* 손가락으로 누르기 쉽게 보이지 않는 큰 공 */}
          <mesh onClick={POP_TAPS[i]}>
            <sphereGeometry args={[0.62, 8, 6]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
          </mesh>
        </group>
      ))}
    </>
  );
}

/* ---------- 바람 꽃섬 ---------- */

function Isle({ night }: { night: boolean }) {
  const [x, z] = ISLE.pos;
  const sign = useMemo(() => labelTexture("🌸 바람 꽃섬", "#FFF6E0"), []);
  return (
    <group>
      <group position={[x, 0, z]}>
        <mesh position={[0, -1.1, 0]} receiveShadow>
          <cylinderGeometry args={[ISLE.r + 0.7, ISLE.r + 1.6, 1.6, 36]} />
          <Toon color="#F3D9A4" />
        </mesh>
        <mesh position={[0, -0.25, 0]} receiveShadow onClick={onGroundTap}>
          <cylinderGeometry args={[ISLE.r - 0.2, ISLE.r + 0.4, 0.5, 36]} />
          <Toon color="#A3E07F" />
        </mesh>
        {/* 섬 둘레 작은 나무·풀숲(걷는 곳 바깥) */}
        {[0.9, 1.7, 2.6, 3.5, 4.4, 5.3].map((a, i) => (
          <group key={a} position={[Math.cos(a + 0.6) * (ISLE.r - 0.75), 0, Math.sin(a + 0.6) * (ISLE.r - 0.75)]} scale={0.8 + (i % 3) * 0.15}>
            <mesh position={[0, 0.45, 0]}>
              <cylinderGeometry args={[0.12, 0.16, 0.9, 6]} />
              <Toon color="#A9764E" />
            </mesh>
            <mesh position={[0, 1.25, 0]} castShadow>
              <sphereGeometry args={[0.7, 12, 9]} />
              <Toon color={i % 2 ? "#FFB3C6" : "#8CD870"} />
            </mesh>
          </group>
        ))}
        {night && <pointLight position={[0, 3, 0]} color="#FFD58A" intensity={4} distance={9} decay={2} />}
      </group>
      {/* 징검다리 입구 팻말(마을 쪽) */}
      <group position={[ISLE_STONES.x1 + 1.3, 0, ISLE_STONES.z - 1.6]}>
        <mesh position={[0, 0.85, 0]} castShadow>
          <cylinderGeometry args={[0.08, 0.1, 1.7, 6]} />
          <Toon color="#8D5B3B" />
        </mesh>
        <mesh position={[0, 1.75, 0.01]} userData={{ sign: true }}>
          <planeGeometry args={[2.36, 0.7]} />
          <meshBasicMaterial map={sign} transparent toneMapped={false} />
        </mesh>
      </group>
    </group>
  );
}

/** 징검돌 한 묶음 + 그 위를 톡 할 수 있는 투명 띠 */
function Stones() {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    const mat = new THREE.Matrix4();
    for (let i = 0; i < ISLE_STONES.n; i++) {
      const [sx, sz] = stonePos(i);
      const s = 0.95 + (i % 3) * 0.08;
      mat.compose(new THREE.Vector3(sx, 0.02, sz + Math.sin(i * 1.9) * 0.12), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, i * 1.1, 0)), new THREE.Vector3(s, 1, s * 0.9));
      m.setMatrixAt(i, mat);
    }
    m.instanceMatrix.needsUpdate = true;
  }, []);
  const x0 = ISLE_STONES.x0 - 0.6;
  const x1 = ISLE_STONES.x1 + 0.6;
  return (
    <>
      <instancedMesh ref={ref} args={[undefined, undefined, ISLE_STONES.n]} receiveShadow castShadow onClick={onGroundTap}>
        <cylinderGeometry args={[0.55, 0.62, 0.32, 9]} />
        <Toon color="#CED4DA" />
      </instancedMesh>
      <mesh position={[(x0 + x1) / 2, 0.06, ISLE_STONES.z]} rotation={[-Math.PI / 2, 0, 0]} onClick={onGroundTap}>
        <planeGeometry args={[x1 - x0, 1.4]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
      </mesh>
    </>
  );
}

/* ---------- 바람 꽃섬: 꽃에 물 주기 ---------- */

const FLOWER_SPOTS = flowerSpots();
const garden = { stages: FLOWER_SPOTS.map(() => 0), wateredAt: FLOWER_SPOTS.map(() => -1) };

function waterAt(i: number) {
  const spot = FLOWER_SPOTS[i];
  const dx = spot[0] - PLAY.flowers[0];
  const dz = spot[1] - PLAY.flowers[1];
  const l = Math.hypot(dx, dz) || 1;
  const want: Vec2 = [spot[0] + (dx / l) * 1.1, spot[1] + (dz / l) * 1.1];
  const stand = blocked(...want) ? reachablePoint(player.pos, want) : want;
  goThen(
    stand,
    () => {
      player.ry = Math.atan2(spot[0] - player.pos[0], spot[1] - player.pos[1]);
      const r = waterFlower(garden.stages, i);
      // 다 핀 꽃밭에 또 물을 주면 처음부터 다시 봉오리로(또 키울 수 있게)
      if (garden.stages.every((s) => s >= FLOWER_FULL)) {
        garden.stages = garden.stages.map(() => 0);
        return waterAt(i);
      }
      garden.stages = r.stages;
      garden.wateredAt[i] = performance.now();
      playSfx("pour");
      const first = beginPlay("flower");
      if (r.bloomed) setTimeout(() => playSfx("sparkle"), 500);
      if (r.allDone) setTimeout(() => praisePlay("flower"), 900);
      else if (!first && r.bloomed) speak("활짝 피었다!");
    },
    1,
  );
}
const FLOWER_TAPS = FLOWER_SPOTS.map((_, i) => tapper(() => waterAt(i)));

function Flowers({ reduce }: { reduce: boolean }) {
  const buds = useRef<(THREE.Group | null)[]>([]);
  const drops = useRef<(THREE.Group | null)[]>([]);
  useFrame(({ clock }) => {
    const now = performance.now();
    buds.current.forEach((g, i) => {
      if (!g) return;
      const st = garden.stages[i];
      const k = Math.min(1, (now - garden.wateredAt[i]) / 600);
      const want = st === 0 ? 0.45 : st === 1 ? 0.75 : 1;
      const prev = st === 0 ? 0.45 : st === 1 ? 0.45 : 0.75;
      const s = garden.wateredAt[i] > 0 ? prev + (want - prev) * k : want;
      g.scale.setScalar(s);
      g.rotation.z = reduce ? 0 : Math.sin(clock.elapsedTime * 1.6 + i) * 0.06;
      // 꽃잎은 활짝 피었을 때만
      const petals = g.children[2];
      if (petals) petals.visible = st >= FLOWER_FULL;
      const bud = g.children[1];
      if (bud) bud.visible = st < FLOWER_FULL;
    });
    drops.current.forEach((g, i) => {
      if (!g) return;
      const k = (now - garden.wateredAt[i]) / 700;
      g.visible = garden.wateredAt[i] > 0 && k < 1 && !reduce;
      if (g.visible) g.children.forEach((c, j) => c.position.set(Math.sin(j * 2.1) * 0.18, 1.4 - ((k * 1.6 + j * 0.25) % 1) * 1.2, Math.cos(j * 2.1) * 0.18));
    });
  });
  return (
    <group>
      {/* 꽃밭 흙 */}
      <mesh position={[PLAY.flowers[0], 0.03, PLAY.flowers[1]]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[1.2, 24]} />
        <Toon color="#B08968" />
      </mesh>
      {FLOWER_SPOTS.map((p, i) => (
        <group key={i} position={[p[0], 0, p[1]]}>
          <group ref={(el) => void (buds.current[i] = el)}>
            <mesh position={[0, 0.45, 0]}>
              <cylinderGeometry args={[0.04, 0.05, 0.9, 5]} />
              <Toon color="#51CF66" />
            </mesh>
            <mesh position={[0, 0.98, 0]} scale={[0.8, 1.1, 0.8]}>
              <sphereGeometry args={[0.2, 10, 8]} />
              <Toon color="#69DB7C" />
            </mesh>
            <group position={[0, 1, 0]}>
              {[0, 1, 2, 3, 4].map((j) => (
                <mesh key={j} position={[Math.cos((j / 5) * Math.PI * 2) * 0.22, 0, Math.sin((j / 5) * Math.PI * 2) * 0.22]} scale={[1, 0.45, 1]}>
                  <sphereGeometry args={[0.17, 8, 6]} />
                  <Toon color={FLOWER_COLORS[i % FLOWER_COLORS.length]} />
                </mesh>
              ))}
              <mesh>
                <sphereGeometry args={[0.13, 8, 6]} />
                <Toon color="#FFE066" />
              </mesh>
            </group>
          </group>
          <group ref={(el) => void (drops.current[i] = el)} visible={false}>
            {[0, 1, 2].map((j) => (
              <mesh key={j}>
                <sphereGeometry args={[0.06, 6, 4]} />
                <meshBasicMaterial color="#74C0FC" />
              </mesh>
            ))}
          </group>
          <HitArea pos={[0, 0.6, 0]} r={0.42} h={1.4} onTap={FLOWER_TAPS[i]} />
        </group>
      ))}
    </group>
  );
}

/* ---------- 바람 꽃섬: 연 날리기 ---------- */

const kite = { at: -1 };
const KITE_STAND: Vec2 = off(PLAY.kite, 0.9, 0.9);

function flyKite() {
  if (kite.at > 0 && performance.now() - kite.at < KITE_MS) return;
  goThen(
    KITE_STAND,
    () => {
      kite.at = performance.now();
      player.ry = Math.atan2(PLAY.kite[0] - player.pos[0], PLAY.kite[1] - player.pos[1]);
      playSfx("whoosh");
      setTimeout(() => playSfx("whoosh"), KITE_MS * 0.45);
      if (!beginPlay("kite")) speak("바람아 불어라! 연이 높이높이 올라가!");
      setTimeout(() => praisePlay("kite", undefined, false), KITE_MS * 0.6);
    },
    1.2,
  );
}
const KITE_TAP = tapper(flyKite);
const UP = new THREE.Vector3(0, 1, 0);

function Kite({ reduce }: { reduce: boolean }) {
  const body = useRef<THREE.Group>(null);
  const line = useRef<THREE.Mesh>(null);
  const tmp = useMemo(() => ({ a: new THREE.Vector3(), b: new THREE.Vector3(), d: new THREE.Vector3() }), []);
  useFrame(({ clock }) => {
    const t = (performance.now() - kite.at) / KITE_MS;
    const flying = kite.at > 0 && t < 1;
    const [ox, oy, oz] = flying ? kiteOffset(t) : [0, 0.95, 0];
    const sway = reduce ? 0 : Math.sin(clock.elapsedTime * 2.2) * 0.15;
    if (body.current) {
      body.current.position.set(PLAY.kite[0] + ox, oy, PLAY.kite[1] + oz);
      body.current.rotation.set(flying ? -0.5 : -1.2, 0, sway);
    }
    if (line.current) {
      tmp.a.set(PLAY.kite[0], 0.9, PLAY.kite[1]);
      tmp.b.set(PLAY.kite[0] + ox, oy, PLAY.kite[1] + oz);
      tmp.d.subVectors(tmp.b, tmp.a);
      const len = tmp.d.length();
      line.current.visible = flying && len > 0.3;
      line.current.position.copy(tmp.a).addScaledVector(tmp.d, 0.5);
      line.current.scale.set(1, len, 1);
      line.current.quaternion.setFromUnitVectors(UP, tmp.d.normalize());
    }
  });
  return (
    <group>
      {/* 연 말뚝(실 감개) */}
      <mesh position={[PLAY.kite[0], 0.45, PLAY.kite[1]]} castShadow>
        <cylinderGeometry args={[0.07, 0.09, 0.9, 6]} />
        <Toon color="#8D5B3B" />
      </mesh>
      <mesh ref={line} visible={false}>
        <cylinderGeometry args={[0.012, 0.012, 1, 3]} />
        <meshBasicMaterial color="#FFFFFF" />
      </mesh>
      <group ref={body}>
        <mesh rotation={[0, 0, Math.PI / 4]} scale={[1, 1, 0.08]} castShadow>
          <boxGeometry args={[0.75, 0.75, 1]} />
          <Toon color="#FF6B8B" />
        </mesh>
        <mesh position={[0, 0, 0.05]} rotation={[0, 0, Math.PI / 4]} scale={[0.5, 0.5, 0.06]}>
          <boxGeometry args={[0.75, 0.75, 1]} />
          <Toon color="#FFD43B" />
        </mesh>
        {/* 꼬리 리본 */}
        {[0, 1, 2].map((i) => (
          <mesh key={i} position={[0, -0.65 - i * 0.32, 0]} rotation={[0, 0, (i % 2 ? 1 : -1) * 0.5]}>
            <boxGeometry args={[0.2, 0.08, 0.02]} />
            <Toon color={["#74C0FC", "#69DB7C", "#B197FC"][i]} />
          </mesh>
        ))}
      </group>
      <group position={[PLAY.kite[0], 0, PLAY.kite[1]]}>
        <HitArea pos={[0, 0.9, 0]} r={0.9} h={2} onTap={KITE_TAP} />
      </group>
    </group>
  );
}
