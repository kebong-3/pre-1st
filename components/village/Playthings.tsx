"use client";

/**
 * 마을 놀이 소품: 톡 하면 펫이 가서 논다. 점수·보상·실패 없음, 그냥 재미.
 * - 놀이터: 그네(밀기 단추를 누를수록 높이), 미끄럼틀, 트램펄린(마지막엔 공중제비). 시소·뺑뺑이는 PlayPark
 * - 음악 언덕 무지개 실로폰: 판을 밟고 지나가면 소리, 톡 하면 큰 건반 판(따라 치기)이 열린다
 * - 공: 톡 하면 차고, 걸어가며 밀면 데굴데굴(물·건물에 닿으면 튕긴다). 빗나가면 굴러 돌아온다
 * - 마을 운동장 골대: 가까우면 골대 쪽으로 도움 차기. 골인하면 꽃가루와 축하(점수 없음)
 * - 벤치 위 낮잠 고양이: 쓰다듬으면 그르릉, 하트 퐁퐁
 * - 분수: 톡 하면 물쇼와 작은 무지개
 */

import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import {
  ACT_MS,
  BALL_R,
  GOAL_AIM,
  GOAL_LINES,
  inGoal,
  kickBall,
  kickPlan,
  kickToward,
  isRide,
  PLAY_LINE,
  PLAY_STAND,
  RIDE_MS,
  songDone,
  stepBall,
  SWING_LEN,
  SWING_PIVOT_Y,
  XYLO_COLORS,
  XYLO_GAP,
  XYLO_SONG_LINE,
  XYLO_W,
  xyloBarAt,
  xyloBars,
  type ActKind,
  type Ball,
} from "@/lib/playthings";
import { playSfx } from "@/lib/sfx";
import { useAppStore } from "@/lib/store";
import { speak } from "@/lib/tts";
import { blocked, dist, findPath, FOUNTAIN, GOAL, PLAY, reachablePoint, SCENERY, STUMPS, type Vec2 } from "@/lib/village";
import { yardOn } from "@/lib/yard";
import { pushSwing, swingAngleOf, type PlayId } from "@/lib/minigames-village";
import { useNatureUi } from "./natureUi";
import { player, useVillageUi, walkTo } from "./playerState";
import { beginPlay, praisePlay, resetRides, rides, usePlayUi } from "./playUi";
import { climbOn } from "./yardPlay";
import Still from "./Still";
import { labelTexture, Toon } from "./toon";

/* ---------- 공통 ---------- */

export function tapper(fn: () => void) {
  return (e: ThreeEvent<MouseEvent>) => {
    if (e.delta > 12) return;
    e.stopPropagation();
    useVillageUi.getState().markWalked();
    useVillageUi.getState().setNear(null);
    fn();
  };
}

/** 가서 하기: 가까우면 바로, 멀면 걸어가서 */
export function goThen(stand: Vec2, fn: () => void, near = 0.5) {
  if (player.act || useNatureUi.getState().busy) return;
  if (dist(player.pos, stand) < near) fn();
  else
    walkTo(findPath(player.pos, stand), () => {
      if (dist(player.pos, stand) < 1.2) fn();
    });
}

export function HitArea({ pos = [0, 0, 0], r = 1, h = 2, onTap }: { pos?: [number, number, number]; r?: number; h?: number; onTap: (e: ThreeEvent<MouseEvent>) => void }) {
  return (
    <mesh position={pos} onClick={onTap}>
      <cylinderGeometry args={[r, r, h, 12]} />
      <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
    </mesh>
  );
}

const PLAY_OF: Partial<Record<ActKind, PlayId>> = { swing: "swing", seesaw: "seesaw", spin: "spin", slide: "slide", bounce: "bounce" };

export function startAct(kind: ActKind, after?: () => void) {
  const stand = PLAY_STAND[kind];
  playSfx("tick");
  goThen(stand, () => {
    if (player.act) return;
    const id = PLAY_OF[kind];
    // 처음 하는 놀이면 어떻게 하는지 한 줄(읽어 주기), 아니면 신난 한마디
    const first = id ? beginPlay(id) : false;
    if (isRide(kind)) {
      // 탈것: 아래 단추를 누르는 만큼 움직인다
      resetRides();
      player.act = { kind, start: performance.now(), dur: RIDE_MS, exit: stand };
      if (kind === "swing") {
        useAppStore.getState().errandDid("swing");
        rides.swing = pushSwing(rides.swing);
      }
      playSfx(kind === "swing" ? "swing" : kind === "seesaw" ? "squeak" : "whoosh");
      usePlayUi.getState().open(kind);
      if (!first) setTimeout(() => speak(PLAY_LINE[kind]), 400);
      return;
    }
    player.act = { kind, start: performance.now(), dur: ACT_MS[kind], exit: stand };
    playSfx(kind === "bounce" ? "bounce" : kind === "sand" ? "tick" : kind === "slide" ? "slide" : "whoosh");
    if (kind === "bounce") for (let i = 1; i < 5; i++) setTimeout(() => playSfx(i === 4 ? "jump" : "bounce"), (ACT_MS.bounce / 5) * i);
    if (kind === "slide") setTimeout(() => playSfx("slide"), ACT_MS.slide * 0.5);
    if (kind === "tree") setTimeout(() => playSfx("slide"), ACT_MS.tree * 0.5);
    if (id && !first) setTimeout(() => praisePlay(id, undefined, false), ACT_MS[kind] + 150);
    if (after) after();
    else if (!first) setTimeout(() => speak(PLAY_LINE[kind]), 400);
  });
}

export const ACT_TAPS: Record<Exclude<ActKind, "sand">, (e: ThreeEvent<MouseEvent>) => void> = {
  swing: tapper(() => startAct("swing")),
  slide: tapper(() => climbOn("slide")),
  bounce: tapper(() => climbOn("bounce")),
  tree: tapper(() => startAct("tree")),
  bigswing: tapper(() => startAct("bigswing")),
  seesaw: tapper(() => startAct("seesaw")),
  spin: tapper(() => climbOn("spin")),
};

let heartTex: THREE.CanvasTexture | null = null;
function heartTexture() {
  if (heartTex) return heartTex;
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d")!;
  g.fillStyle = "#FF6B9A";
  g.beginPath();
  g.moveTo(32, 56);
  g.bezierCurveTo(4, 36, 6, 10, 22, 10);
  g.bezierCurveTo(28, 10, 32, 16, 32, 20);
  g.bezierCurveTo(32, 16, 36, 10, 42, 10);
  g.bezierCurveTo(58, 10, 60, 36, 32, 56);
  g.fill();
  heartTex = new THREE.CanvasTexture(c);
  heartTex.colorSpace = THREE.SRGBColorSpace;
  return heartTex;
}

export default function Playthings({ night, reduce }: { night: boolean; reduce: boolean }) {
  return (
    <>
      <Swing />
      <Still>
        <Slide />
      </Still>
      <Trampoline />
      <PlaySign />
      <Xylophone reduce={reduce} />
      <BallToy />
      <GoalNet reduce={reduce} />
      <Cat reduce={reduce} night={night} />
      <FountainShow reduce={reduce} />
    </>
  );
}

/* ---------- 놀이터 ---------- */

const WOOD = "#D89A66";
const POST = "#FF8787";

function Swing() {
  const seat = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!seat.current) return;
    const a = player.act;
    seat.current.rotation.x = a?.kind === "swing" ? -swingAngleOf(rides.swing) : Math.sin(clock.elapsedTime * 1.3) * 0.04;
  });
  const [x, z] = PLAY.swing;
  return (
    <group position={[x, 0, z]}>
      {[-1.3, 1.3].map((sx) => (
        <group key={sx} position={[sx, 0, 0]}>
          {[-0.55, 0.55].map((dz) => (
            <mesh key={dz} position={[0, SWING_PIVOT_Y / 2, dz / 2]} rotation={[dz > 0 ? -0.21 : 0.21, 0, 0]} castShadow>
              <cylinderGeometry args={[0.08, 0.09, SWING_PIVOT_Y + 0.2, 8]} />
              <Toon color={POST} />
            </mesh>
          ))}
        </group>
      ))}
      <mesh position={[0, SWING_PIVOT_Y, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.09, 0.09, 2.8, 8]} />
        <Toon color="#FFD43B" />
      </mesh>
      <group ref={seat} position={[0, SWING_PIVOT_Y, 0]}>
        {[-0.35, 0.35].map((rx) => (
          <mesh key={rx} position={[rx, -SWING_LEN / 2, 0]}>
            <cylinderGeometry args={[0.025, 0.025, SWING_LEN, 5]} />
            <Toon color="#868E96" />
          </mesh>
        ))}
        <mesh position={[0, -SWING_LEN, 0]} castShadow>
          <boxGeometry args={[0.85, 0.08, 0.4]} />
          <Toon color="#74C0FC" />
        </mesh>
      </group>
      <HitArea pos={[0, 1.2, 0.3]} r={1.5} h={2.6} onTap={ACT_TAPS.swing} />
    </group>
  );
}

function Slide() {
  const [x, z] = PLAY.slide;
  const len = Math.hypot(2.9, 1.75);
  const ang = Math.atan2(1.75, 2.9);
  return (
    <group position={[x, 0, z]}>
      {/* 꼭대기 발판과 기둥 */}
      <mesh position={[0, 1.75, -1.25]} castShadow>
        <boxGeometry args={[1.1, 0.12, 0.8]} />
        <Toon color={WOOD} />
      </mesh>
      {[-0.5, 0.5].map((sx) =>
        [-1.6, -0.9].map((sz) => (
          <mesh key={`${sx}${sz}`} position={[sx, 0.9, sz]} castShadow>
            <cylinderGeometry args={[0.07, 0.07, 1.8, 8]} />
            <Toon color={POST} />
          </mesh>
        )),
      )}
      {/* 걸어 올라가는 계단 */}
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <mesh key={i} position={[0, (i + 1) * 0.15, -3.9 + i * 0.4]} castShadow receiveShadow>
          <boxGeometry args={[1.2, (i + 1) * 0.3, 0.4]} />
          <Toon color={XYLO_COLORS[i]} />
        </mesh>
      ))}
      {/* 통나무 디딤돌 */}
      {STUMPS.map(([sx, sz, r, h], i) => (
        <group key={i} position={[sx - 1.8, 0, sz + 0.4]}>
          <mesh position={[0, h / 2, 0]} castShadow>
            <cylinderGeometry args={[r, r * 1.05, h, 18]} />
            <Toon color={WOOD} />
          </mesh>
          <mesh position={[0, h + 0.01, 0]} receiveShadow>
            <cylinderGeometry args={[r * 0.92, r * 0.92, 0.05, 18]} />
            <Toon color={XYLO_COLORS[i + 2]} />
          </mesh>
        </group>
      ))}
      {/* 지붕 */}
      <mesh position={[0, 2.75, -1.25]} castShadow>
        <coneGeometry args={[0.85, 0.7, 4]} />
        <Toon color="#B197FC" />
      </mesh>
      {[-0.5, 0.5].map((sx) =>
        [-1.6, -0.9].map((sz) => (
          <mesh key={`r${sx}${sz}`} position={[sx, 2.1, sz]}>
            <cylinderGeometry args={[0.04, 0.04, 0.7, 6]} />
            <Toon color={POST} />
          </mesh>
        )),
      )}
      {/* 미끄럼판 */}
      <group position={[0, 0.95, 0.6]} rotation={[ang, 0, 0]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[0.9, 0.08, len]} />
          <Toon color="#FFA94D" />
        </mesh>
        {[-0.45, 0.45].map((sx) => (
          <mesh key={sx} position={[sx, 0.1, 0]}>
            <boxGeometry args={[0.07, 0.22, len]} />
            <Toon color="#FF922B" />
          </mesh>
        ))}
      </group>
      <HitArea pos={[0, 1.2, 0]} r={1.4} h={3} onTap={ACT_TAPS.slide} />
    </group>
  );
}

function Trampoline() {
  const mat = useRef<THREE.Mesh>(null);
  useFrame(() => {
    if (!mat.current) return;
    const y = player.yard;
    const h = Math.max(0, y.b.y - 0.5);
    const dip = yardOn(y) === "pong" && h < 0.4 && !y.b.ground ? (0.4 - h) * 0.55 : 0;
    mat.current.position.y = 0.48 - dip;
  });
  const [x, z] = PLAY.trampoline;
  return (
    <group position={[x, 0, z]}>
      <mesh position={[0, 0.5, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <torusGeometry args={[0.95, 0.09, 8, 28]} />
        <Toon color="#4DABF7" />
      </mesh>
      <mesh ref={mat} position={[0, 0.48, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.88, 28]} />
        <Toon color="#343A40" />
      </mesh>
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <mesh key={i} position={[Math.cos((i / 6) * Math.PI * 2) * 0.9, 0.25, Math.sin((i / 6) * Math.PI * 2) * 0.9]}>
          <cylinderGeometry args={[0.04, 0.04, 0.5, 6]} />
          <Toon color="#495057" />
        </mesh>
      ))}
      <HitArea pos={[0, 0.45, 0]} r={1.25} h={0.9} onTap={ACT_TAPS.bounce} />
    </group>
  );
}

function PlaySign() {
  const tex = useMemo(() => labelTexture("🛝 놀이터"), []);
  return (
    <group position={[PLAY.sign[0], 0, PLAY.sign[1]]}>
      <mesh position={[0, 0.7, 0]} castShadow>
        <cylinderGeometry args={[0.06, 0.06, 1.4, 6]} />
        <Toon color="#8D5B3B" />
      </mesh>
      <mesh position={[0, 1.55, 0]} userData={{ sign: true }}>
        <planeGeometry args={[2.9, 0.92]} />
        <meshBasicMaterial map={tex} transparent toneMapped={false} />
      </mesh>
    </group>
  );
}

/* ---------- 무지개 실로폰 ---------- */

const burst = { at: -1, pos: [0, 0] as Vec2 };
const XYLO_BARS = xyloBars();
const xylo = { hitAt: XYLO_BARS.map(() => -1), history: [] as number[], lastUnder: -1 };

/** 건반 하나 치기(3D 판을 밟거나, 아래 큰 건반 판을 누르거나) */
export function ringBar(i: number, checkSong = true) {
  playSfx("xylo", i);
  xylo.hitAt[i] = performance.now();
  useAppStore.getState().errandDid("xylo");
  xylo.history = [...xylo.history, i].slice(-16);
  if (checkSong && songDone(xylo.history)) {
    xylo.history = [];
    setTimeout(() => xyloCheer(XYLO_SONG_LINE), 500);
  }
}
/** 노래 완성: 꽃가루와 칭찬 */
export function xyloCheer(line: string) {
  playSfx("song");
  burst.at = performance.now();
  burst.pos = PLAY.xylo;
  praisePlay("xylo", line, false);
}
/** 실로폰 큰 건반 판 열기: 실로폰 옆으로 걸어가서 */
export function openXylo() {
  const stand = PLACES_XYLO;
  goThen(stand, () => {
    beginPlay("xylo", false);
    usePlayUi.getState().open("xylo");
  }, 1.2);
}
const PLACES_XYLO: Vec2 = [PLAY.xylo[0] + XYLO_GAP * 4.6, PLAY.xylo[1] + 0.4];
const BAR_TAPS = XYLO_BARS.map((_, i) =>
  tapper(() => {
    ringBar(i);
    openXylo();
  }),
);
const XYLO_PAD_TAP = tapper(() => openXylo());

function Xylophone({ reduce }: { reduce: boolean }) {
  const bars = XYLO_BARS;
  const meshes = useRef<(THREE.Mesh | null)[]>([]);
  useFrame(() => {
    // 펫이 밟고 지나가도 소리가 난다
    const under = player.act || player.fly ? -1 : xyloBarAt(player.pos);
    if (under !== xylo.lastUnder) {
      xylo.lastUnder = under;
      if (under >= 0) ringBar(under);
    }
    const now = performance.now();
    meshes.current.forEach((m, i) => {
      if (!m) return;
      const k = (now - xylo.hitAt[i]) / 350;
      m.position.y = 0.09 + (k >= 0 && k < 1 && !reduce ? Math.sin(k * Math.PI) * 0.12 : 0);
    });
  });
  return (
    <group>
      {/* 받침 나무 */}
      {[-0.95, 0.95].map((dz) => (
        <mesh key={dz} position={[PLAY.xylo[0], 0.04, PLAY.xylo[1] + dz]} receiveShadow onClick={BAR_TAPS[0]}>
          <boxGeometry args={[XYLO_GAP * 8 + 0.4, 0.08, 0.22]} />
          <Toon color="#A9764E" />
        </mesh>
      ))}
      {/* 건반 사이 틈을 눌러도 큰 건반 판이 열리게: 건반 바로 아래 보이지 않는 판 */}
      <mesh position={[PLAY.xylo[0], 0.06, PLAY.xylo[1]]} rotation={[-Math.PI / 2, 0, 0]} onClick={XYLO_PAD_TAP}>
        <planeGeometry args={[XYLO_GAP * 8 + 0.6, 3.2]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
      </mesh>
      {bars.map((b, i) => (
        <mesh
          key={i}
          ref={(el) => void (meshes.current[i] = el)}
          position={[b.pos[0], 0.09, b.pos[1]]}
          castShadow
          receiveShadow
          onClick={BAR_TAPS[i]}
        >
          <boxGeometry args={[XYLO_W, 0.12, b.len]} />
          <Toon color={XYLO_COLORS[i]} />
        </mesh>
      ))}
      <Burst reduce={reduce} />
    </group>
  );
}

/** 노래 완성 축하 꽃가루 */
function Burst({ reduce }: { reduce: boolean }) {
  const g = useRef<THREE.Group>(null);
  const seeds = useMemo(() => Array.from({ length: 28 }, (_, i) => [Math.cos(i * 2.4) * (1 + (i % 4) * 0.5), 4 + (i % 5) * 0.8, Math.sin(i * 2.4) * (1 + (i % 3) * 0.5)] as [number, number, number]), []);
  useFrame(() => {
    if (!g.current) return;
    const k = (performance.now() - burst.at) / 1600;
    const on = burst.at > 0 && k < 1 && !reduce;
    g.current.visible = on;
    if (!on) return;
    g.current.position.set(burst.pos[0], 0.3, burst.pos[1]);
    g.current.children.forEach((c, i) => {
      const [vx, vy, vz] = seeds[i];
      c.position.set(vx * k * 1.6, vy * k - 5 * k * k, vz * k * 1.6);
      c.rotation.set(k * 9 + i, k * 7, 0);
    });
  });
  return (
    <group ref={g} visible={false}>
      {seeds.map((_, i) => (
        <mesh key={i} scale={[0.14, 0.14, 0.03]}>
          <boxGeometry args={[1, 1, 1]} />
          <meshBasicMaterial color={XYLO_COLORS[i % XYLO_COLORS.length]} side={THREE.DoubleSide} />
        </mesh>
      ))}
    </group>
  );
}

/* ---------- 공 ---------- */

const ball: Ball = { pos: [...PLAY.ball] as Vec2, vel: [0, 0] };
/** 골인 시각, 공 뒤로 걸어가는 동안(밀지 않기), 멀리서 멈춘 시각, 찬 시각(빗나가면 굴러 돌아오게) */
const goalFx = { at: -1, line: 0, walkUntil: -1, restSince: -1, kickedAt: -1, stillSince: -1 };

function kickNow() {
  playSfx("tick");
  beginPlay("soccer");
  const plan = kickPlan(ball.pos, player.pos);
  const stand = blocked(...plan.stand) ? reachablePoint(player.pos, plan.stand) : plan.stand;
  goalFx.walkUntil = performance.now() + 5000;
  goThen(
    stand,
    () => {
      goalFx.walkUntil = -1;
      if (dist(player.pos, ball.pos) > 2) return;
      // 살짝 빗나갈 때도 있다(빗나가면 공이 굴러 돌아와서 다시 찬다)
      const p = kickPlan(ball.pos, player.pos, (Math.random() - 0.5) * 0.4);
      player.ry = Math.atan2(p.dir[0], p.dir[1]);
      Object.assign(ball, kickToward(ball, p.dir, p.power));
      goalFx.kickedAt = performance.now();
      goalFx.stillSince = -1;
      playSfx("kick");
    },
    1.3,
  );
}

function resetBall() {
  ball.pos = [...PLAY.ball] as Vec2;
  ball.vel = [0, 0];
  goalFx.restSince = -1;
}
const KICK_TAP = tapper(kickNow);

function BallToy() {
  const g = useRef<THREE.Group>(null);
  const spin = useRef(new THREE.Quaternion());
  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    // 걸어가며 부딪히면 톡 밀린다
    const now = performance.now();
    const d = dist(player.pos, ball.pos);
    if (player.moving && now > goalFx.walkUntil && d < 0.95 && d > 0.01 && Math.hypot(...ball.vel) < 3) {
      Object.assign(ball, kickBall(ball, player.pos, 4));
      playSfx("tick");
    }
    const before = ball.pos;
    Object.assign(ball, stepBall(ball, dt));
    // 골인! 잠깐 뒤 공은 제자리로
    if (goalFx.at < 0 && inGoal(ball.pos)) {
      goalFx.at = now;
      goalFx.kickedAt = -1;
      useAppStore.getState().errandDid("goal");
      playSfx("goal");
      setTimeout(() => playSfx("cheer"), 350);
      burst.at = now;
      burst.pos = GOAL_AIM;
      // 펫도 폴짝폴짝 기뻐한다
      player.hopAt = now + 200;
      setTimeout(() => (player.hopAt = performance.now()), 900);
      praisePlay("soccer", GOAL_LINES[goalFx.line++ % GOAL_LINES.length], false);
    } else if (goalFx.at > 0 && now - goalFx.at > 2200) {
      goalFx.at = -1;
      resetBall();
      playSfx("pop");
    }
    // 빗나가서 멈춘 공은 잠깐 뒤 찬 자리로 데굴데굴 굴러 돌아온다
    const still = ball.vel[0] === 0 && ball.vel[1] === 0;
    if (goalFx.kickedAt > 0 && goalFx.at < 0 && still) {
      if (goalFx.stillSince < 0) goalFx.stillSince = now;
      else if (now - goalFx.stillSince > 1200) {
        goalFx.kickedAt = -1;
        const back = dist(ball.pos, PLAY.ball);
        if (back > 1.2) {
          const dir: Vec2 = [(PLAY.ball[0] - ball.pos[0]) / back, (PLAY.ball[1] - ball.pos[1]) / back];
          Object.assign(ball, kickToward(ball, dir, Math.min(11, 1.3 * back + 0.4)));
          playSfx("tick");
          speak("아깝다! 공이 다시 굴러왔어. 한 번 더 차 볼까?");
        }
      }
    }
    // 멀리 굴러가 멈춘 공은 한참 뒤 제자리로
    const resting = ball.vel[0] === 0 && ball.vel[1] === 0 && dist(ball.pos, PLAY.ball) > 15 && d > 8;
    if (!resting) goalFx.restSince = -1;
    else if (goalFx.restSince < 0) goalFx.restSince = now;
    else if (now - goalFx.restSince > 20000) resetBall();
    const mx = ball.pos[0] - before[0];
    const mz = ball.pos[1] - before[1];
    const moved = Math.hypot(mx, mz);
    if (moved > 1e-5) {
      const axis = new THREE.Vector3(mz, 0, -mx).normalize();
      spin.current.premultiply(new THREE.Quaternion().setFromAxisAngle(axis, moved / BALL_R));
    }
    if (g.current) {
      g.current.position.set(ball.pos[0], BALL_R, ball.pos[1]);
      g.current.quaternion.copy(spin.current);
    }
  });
  const patches = useMemo(
    () => [
      [0, 1, 0],
      [0, -1, 0],
      [1, 0, 0],
      [-1, 0, 0],
      [0, 0, 1],
      [0, 0, -1],
    ],
    [],
  );
  return (
    <group ref={g} position={[ball.pos[0], BALL_R, ball.pos[1]]}>
      <mesh castShadow>
        <sphereGeometry args={[BALL_R, 18, 14]} />
        <Toon color="#FFFFFF" />
      </mesh>
      {patches.map(([x, y, z], i) => (
        <mesh key={i} position={[x * BALL_R * 0.93, y * BALL_R * 0.93, z * BALL_R * 0.93]} scale={0.13}>
          <dodecahedronGeometry args={[1, 0]} />
          <Toon color={i % 2 ? "#FF6B6B" : "#4DABF7"} />
        </mesh>
      ))}
      <HitArea r={0.9} h={1.4} onTap={KICK_TAP} />
    </group>
  );
}

/* ---------- 공 골대 ---------- */

let netTex: THREE.CanvasTexture | null = null;
function netTexture() {
  if (netTex) return netTex;
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d")!;
  g.strokeStyle = "rgba(255,255,255,0.9)";
  g.lineWidth = 3;
  g.strokeRect(0, 0, 64, 64);
  netTex = new THREE.CanvasTexture(c);
  netTex.wrapS = netTex.wrapT = THREE.RepeatWrapping;
  netTex.colorSpace = THREE.SRGBColorSpace;
  return netTex;
}

const GOAL_H = 1.5;

function GoalNet({ reduce }: { reduce: boolean }) {
  const net = useRef<THREE.Group>(null);
  const [x, z] = GOAL.pos;
  const hw = GOAL.w / 2;
  const dep = GOAL.depth;
  const tex = useMemo(() => {
    const t = netTexture().clone();
    t.repeat.set(8, 3);
    t.needsUpdate = true;
    return t;
  }, []);
  useFrame(() => {
    if (!net.current) return;
    const k = (performance.now() - goalFx.at) / 900;
    const wob = goalFx.at > 0 && k < 1 && !reduce ? Math.sin(k * Math.PI * 4) * (1 - k) * 0.12 : 0;
    net.current.position.x = wob;
  });
  const post = (px: number, pz: number, h: number, key: string) => (
    <mesh key={key} position={[px, h / 2, pz]} castShadow>
      <cylinderGeometry args={[0.09, 0.09, h, 8]} />
      <Toon color="#FFFFFF" />
    </mesh>
  );
  const netMat = <meshBasicMaterial map={tex} transparent alphaTest={0.2} side={THREE.DoubleSide} depthWrite={false} />;
  return (
    <group position={[x, 0, z]}>
      {post(0, -hw, GOAL_H, "a")}
      {post(0, hw, GOAL_H, "b")}
      {post(dep, -hw, GOAL_H * 0.7, "c")}
      {post(dep, hw, GOAL_H * 0.7, "d")}
      {/* 가로대 */}
      <mesh position={[0, GOAL_H, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.09, 0.09, GOAL.w + 0.1, 8]} />
        <Toon color="#FF8787" />
      </mesh>
      <group ref={net}>
        {/* 뒤 그물 */}
        <mesh position={[dep, GOAL_H * 0.35, 0]} rotation={[0, Math.PI / 2, 0]}>
          <planeGeometry args={[GOAL.w, GOAL_H * 0.7]} />
          {netMat}
        </mesh>
        {/* 지붕 그물(비스듬히) */}
        <mesh position={[dep / 2, GOAL_H * 0.85, 0]} rotation={[-Math.PI / 2, Math.atan2(GOAL_H * 0.3, dep), Math.PI / 2]}>
          <planeGeometry args={[GOAL.w, Math.hypot(dep, GOAL_H * 0.3)]} />
          {netMat}
        </mesh>
        {/* 옆 그물 */}
        {[-hw, hw].map((sz) => (
          <mesh key={sz} position={[dep / 2, GOAL_H * 0.42, sz]}>
            <planeGeometry args={[dep, GOAL_H * 0.84]} />
            {netMat}
          </mesh>
        ))}
      </group>
      {/* 골라인 */}
      <mesh position={[0.05, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.12, GOAL.w]} />
        <meshBasicMaterial color="#FFFFFF" />
      </mesh>
    </group>
  );
}

/* ---------- 벤치 위 낮잠 고양이 ---------- */

const CAT_LINES = ["그르릉, 고양이가 기분 좋대!", "야옹! 쓰다듬어 줘서 고마워.", "고양이는 살살 쓰다듬는 걸 좋아해."];
const CAT_BENCH = SCENERY.find((o) => o.kind === "bench");
const cat = { pettedAt: -1, line: 0 };

function petCat() {
  const bench = CAT_BENCH;
  if (!bench) return;
  playSfx("tick");
  const want: Vec2 = [bench.pos[0] + Math.sin(bench.rot) * 1.5, bench.pos[1] + Math.cos(bench.rot) * 1.5];
  const stand = blocked(...want) ? reachablePoint(player.pos, want) : want;
  goThen(stand, () => {
    player.ry = Math.atan2(bench.pos[0] - player.pos[0], bench.pos[1] - player.pos[1]);
    cat.pettedAt = performance.now();
    playSfx("nom");
    setTimeout(() => playSfx("chime"), 300);
    speak(CAT_LINES[cat.line++ % CAT_LINES.length]);
  });
}
const CAT_TAP = tapper(petCat);

function Cat({ reduce, night }: { reduce: boolean; night: boolean }) {
  const bench = CAT_BENCH;
  const body = useRef<THREE.Group>(null);
  const head = useRef<THREE.Group>(null);
  const tail = useRef<THREE.Mesh>(null);
  const hearts = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const k = (performance.now() - cat.pettedAt) / 2200;
    const awake = cat.pettedAt > 0 && k < 1;
    if (body.current) body.current.scale.y = 1 + (reduce ? 0 : Math.sin(t * 1.6) * 0.04);
    if (head.current) head.current.rotation.x = awake ? -0.35 : 0.35;
    if (tail.current) tail.current.rotation.z = awake && !reduce ? Math.sin(t * 9) * 0.5 : 0.2;
    if (hearts.current) {
      hearts.current.visible = awake;
      hearts.current.children.forEach((c, i) => {
        const kk = Math.max(0, k * 1.4 - i * 0.18);
        c.position.set(Math.sin(i * 2 + kk * 6) * 0.25, 0.7 + kk * 1.4, 0);
        c.scale.setScalar(kk > 0 && kk < 1 ? 0.35 * Math.sin(kk * Math.PI) : 0.001);
      });
    }
  });
  if (!bench) return null;
  const dir: Vec2 = [Math.sin(bench.rot), Math.cos(bench.rot)];
  const fur = night ? "#E8A86B" : "#F4A261";
  return (
    <group position={[bench.pos[0] + dir[0] * 0.05 - dir[1] * 0.45, 0.53, bench.pos[1] + dir[1] * 0.05 + dir[0] * 0.45]} rotation={[0, bench.rot + Math.PI / 2, 0]} scale={1.6}>
      <group ref={body}>
        <mesh position={[0, 0.14, 0]} scale={[0.36, 0.17, 0.2]} castShadow>
          <sphereGeometry args={[1, 14, 10]} />
          <Toon color={fur} />
        </mesh>
        {[-0.12, 0.05, 0.2].map((x) => (
          <mesh key={x} position={[x, 0.29, 0]} scale={[0.04, 0.02, 0.16]}>
            <boxGeometry args={[1, 1, 1]} />
            <Toon color="#E76F51" />
          </mesh>
        ))}
      </group>
      <group ref={head} position={[0.33, 0.22, 0]}>
        <mesh scale={[0.16, 0.14, 0.16]} castShadow>
          <sphereGeometry args={[1, 14, 10]} />
          <Toon color={fur} />
        </mesh>
        {[-1, 1].map((s) => (
          <group key={s}>
            <mesh position={[0.02, 0.13, s * 0.08]} rotation={[s * 0.3, 0, 0]}>
              <coneGeometry args={[0.05, 0.1, 4]} />
              <Toon color={fur} />
            </mesh>
            {/* 감은 눈 */}
            <mesh position={[0.15, 0.03, s * 0.06]} scale={[0.01, 0.012, 0.04]}>
              <boxGeometry args={[1, 1, 1]} />
              <Toon color="#343A40" />
            </mesh>
          </group>
        ))}
        <mesh position={[0.16, -0.02, 0]}>
          <sphereGeometry args={[0.018, 6, 4]} />
          <Toon color="#FF8FA3" />
        </mesh>
      </group>
      <mesh ref={tail} position={[-0.36, 0.12, 0]} rotation={[0, 0, 0.2]}>
        <capsuleGeometry args={[0.035, 0.3, 3, 6]} />
        <Toon color={fur} />
      </mesh>
      <group ref={hearts} visible={false}>
        {[0, 1, 2].map((i) => (
          <sprite key={i} scale={0.001}>
            <spriteMaterial map={heartTexture()} transparent depthWrite={false} />
          </sprite>
        ))}
      </group>
      <HitArea pos={[0, 0.2, 0]} r={0.8} h={1.2} onTap={CAT_TAP} />
    </group>
  );
}

/* ---------- 분수 물쇼 ---------- */

const RAINBOW = ["#FF6B6B", "#FFA94D", "#FFE066", "#8CE99A", "#74C0FC", "#B197FC"];
const fountain = { showAt: -1 };
const FOUNTAIN_TAP = tapper(() => {
  fountain.showAt = performance.now();
  playSfx("splash");
  setTimeout(() => playSfx("sparkle"), 600);
  speak("와, 분수가 춤을 춰! 무지개도 떴어!");
});

function FountainShow({ reduce }: { reduce: boolean }) {
  const jets = useRef<THREE.Group>(null);
  const bow = useRef<THREE.Group>(null);
  useFrame(() => {
    const k = (performance.now() - fountain.showAt) / 3500;
    const on = fountain.showAt > 0 && k < 1;
    if (jets.current) {
      jets.current.visible = on && !reduce;
      if (on)
        jets.current.children.forEach((c, i) => {
          const a = (i / 16) * Math.PI * 2 + k * 3;
          const u = (k * 5 + i / 16) % 1;
          const r = FOUNTAIN.r * 0.9 * u;
          c.position.set(Math.cos(a) * r, 0.7 + Math.sin(u * Math.PI) * (2.6 + (i % 3) * 0.6), Math.sin(a) * r);
        });
    }
    if (bow.current) {
      bow.current.visible = on;
      bow.current.scale.setScalar(on ? Math.min(1, k * 3) : 0.01);
    }
  });
  return (
    <group position={[FOUNTAIN.pos[0], 0, FOUNTAIN.pos[1]]}>
      <HitArea pos={[0, 1, 0]} r={FOUNTAIN.r + 0.1} h={2.6} onTap={FOUNTAIN_TAP} />
      <group ref={jets} visible={false}>
        {Array.from({ length: 16 }, (_, i) => (
          <mesh key={i}>
            <sphereGeometry args={[0.14, 8, 6]} />
            <meshBasicMaterial color="#D0EBFF" />
          </mesh>
        ))}
      </group>
      <group ref={bow} visible={false} position={[0, 1.2, -0.6]}>
        {RAINBOW.map((c, i) => (
          <mesh key={c}>
            <torusGeometry args={[2.4 - i * 0.16, 0.08, 6, 36, Math.PI]} />
            <meshBasicMaterial color={c} transparent opacity={0.75} />
          </mesh>
        ))}
      </group>
    </group>
  );
}
