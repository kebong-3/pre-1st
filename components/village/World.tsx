"use client";

import { useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { usePetLook } from "@/components/game/usePetLook";
import type { DayPart } from "@/lib/daypart";
import { stageFromXp } from "@/lib/pet";
import { arriveSfx, playSfx, walkSfx } from "@/lib/sfx";
import { useAppStore } from "@/lib/store";
import { weatherOf, type Weather } from "@/lib/nature";
import { localDateKey } from "@/lib/pet";
import {
  BEACH_Z,
  blocked,
  BUILDINGS,
  buildingAtDoor,
  dist,
  doorOf,
  findPath,
  FOUNTAIN,
  off,
  SPAWN,
  groundY,
  inReserved,
  ISLAND_R,
  nearPath,
  PATHS,
  reachablePoint,
  RIVER,
  seeded,
  stepDirection,
  stoneAt,
  talkView,
  TREES,
  WALK_SPEED,
  type Building,
  type Vec2,
} from "@/lib/village";
import { actPose, isRide, seesawPoseAt, spinPoseAt, swingPoseAt } from "@/lib/playthings";
import { stepSeesaw, stepSpin, stepSwing, swingAngleOf, watchStuck } from "@/lib/minigames-village";
import { beginPlay, praisePlay, rides, usePlayUi } from "./playUi";
import BigPlay from "./BigPlay";
import PlayPark from "./PlayPark";
import { ambienceMix, shoreOf, startAmbience } from "@/lib/ambience";
import { precipOf } from "@/lib/season";
import Critters from "./Critters";
import Gather from "./Gather";
import { natureFx } from "./natureUi";
import Pet3D from "./Pet3D";
import Garden from "./Garden";
import { PAL, SEASON } from "./seasonNow";
import Winter from "./Winter";
import Christmas from "./Christmas";
import TaleWorld from "./TaleWorld";
import DreamIsle from "./DreamIsle";
import RegionSigns from "./RegionSigns";
import Treasures from "./Treasures";
import { SHOTS, useCinema } from "./cinema";
import Ant from "./Ant";
import { rampUp } from "@/lib/wings";
import { petShoe, useWearing, WingFx } from "./WingShoes";
import { useWingUi } from "./wingUi";
import Ocean from "./Ocean";
import Sparkles from "./Sparkles";
import { Glow, LightPool } from "./glow";
import Telescope from "./Telescope";
import Gates from "./Gates";
import Mailbox from "./Mailbox";
import NewsBoard from "./NewsBoard";
import Playthings from "./Playthings";
import { leapOff, yardFrame } from "./yardPlay";
import { yardBusy, yardFloor } from "@/lib/yard";
import { endTravel, player, wingNow, useVillageUi, walkTo } from "./playerState";
import { useStoryUi } from "./storyUi";
import Scenery, { onGroundTap } from "./Scenery";
import Still from "./Still";
import { labelTexture, setLook, Toon } from "./toon";
import SkyDome, { type SkyColors } from "./SkyDome";
import HideSeek from "./HideSeek";
import SoundSeek from "./SoundSeek";
import CloudRide from "./CloudRide";
import Theater from "./Theater";
import PalYard from "./PalYard";
import StoryWorld from "./StoryWorld";

const SKY: Record<DayPart, { bg: string; fog: string; hemiSky: string; hemiGround: string; hemi: number; sun: string; sunI: number; sunPos: [number, number, number] }> = {
  // 그늘이 살도록 채움빛(hemi)은 낮추고 햇빛은 올림 → 장난감처럼 또렷한 명암
  day: { bg: "#A8DEFF", fog: "#CDEBFF", hemiSky: "#ffffff", hemiGround: "#9BD08A", hemi: SEASON === "winter" ? 1.25 : 0.95, sun: SEASON === "winter" ? "#FFF8EA" : "#FFF1D0", sunI: SEASON === "winter" ? 1.95 : 1.9, sunPos: [12, 22, 10] },
  evening: { bg: "#FFC7A8", fog: "#FFD9C2", hemiSky: "#FFE0CC", hemiGround: "#B38A9E", hemi: 0.8, sun: "#FFB36B", sunI: 1.5, sunPos: [-20, 10, 6] },
  // 밤도 집·펫·길이 또렷하게: 달빛을 밝게(아이는 저녁에도 쓴다)
  night: { bg: "#4A56A6", fog: "#5D69B8", hemiSky: "#C5CCFF", hemiGround: "#5B5C99", hemi: 1.3, sun: "#D6DDFF", sunI: 1.25, sunPos: [-8, 20, -6] },
};

/** 하늘 돔 색: 위·지평선·아래·해(달)·해 방향. 지평선 색은 안개 색과 같게 해서 섬 끝이 하늘에 녹아들게 */
const DOME: Record<DayPart, Omit<SkyColors, "sunDir">> = {
  day: { top: SEASON === "winter" ? "#78B6F0" : "#5FB0FF", horizon: SEASON === "winter" ? "#E6F2FF" : "#D6EEFF", bottom: "#C4E4FF", sun: "#FFF1C2", sunSize: 1 },
  evening: { top: "#7C79D6", horizon: "#FFC9A6", bottom: "#FFD9C2", sun: "#FFB36B", sunSize: 1.3 },
  night: { top: "#232C78", horizon: "#5D69B8", bottom: "#4A56A6", sun: "#EEF1FF", sunSize: 0.8 },
};

/** 문 앞까지 걸어가기(도착하면 그 건물 안내). quick: 목표 카드·지도 단추로 가는 길(빨리, 한 번 더 누르면 바로 도착) */
export function goToBuilding(b: Building, quick = false) {
  walkTo(findPath(player.pos, doorOf(b)), null, { quick });
  useVillageUi.getState().setNear(null);
}

/** 흐린 날·비 오는 날은 하늘을 조금 차분하게 */
const DULL: Record<Weather, number> = { sunny: 0, cloudy: 0.18, drizzle: 0.32 };
function dull(hex: string, k: number) {
  return k ? `#${new THREE.Color(hex).lerp(new THREE.Color("#B8C4D6"), k).getHexString()}` : hex;
}

export default function World({ part, reduce }: { part: DayPart; reduce: boolean }) {
  const sky = SKY[part];
  const night = part === "night";
  const weather = useMemo(() => weatherOf(localDateKey()), []);
  const k = night ? 0 : DULL[weather];
  useLayoutEffect(() => setLook(part), [part]);
  const dome = DOME[part];
  const horizon = dull(dome.horizon, k);
  // 안개는 지평선보다 조금 더 파랗게: 먼 땅이 하얗게 날아가지 않고 하늘에 녹아든다
  const fogColor = `#${new THREE.Color(horizon).lerp(new THREE.Color(dull(dome.top, k)), 0.35).getHexString()}`;
  const domeColors: SkyColors = { ...dome, top: dull(dome.top, k), horizon, bottom: dull(dome.bottom, k), sun: dull(dome.sun, k * 1.5), sunDir: sky.sunPos };
  // 마을 소리: 바다 가까이 가면 파도가 커진다
  useEffect(() => {
    const precip = precipOf(SEASON, weather);
    return startAmbience(() => ambienceMix(part, SEASON, precip, shoreOf(player.pos, ISLAND_R, BEACH_Z)));
  }, [part, weather]);
  return (
    <>
      <color attach="background" args={[dull(sky.bg, k)]} />
      <fog attach="fog" args={[fogColor, 80, 210]} />
      <SkyDome colors={domeColors} />
      <hemisphereLight args={[sky.hemiSky, part === "day" ? PAL.hemiGround : sky.hemiGround, sky.hemi]} />
      <SunLight color={sky.sun} intensity={sky.sunI * (1 - k * 0.6)} offset={sky.sunPos} />
      {night && <Stars />}
      <Ocean night={night} reduce={reduce} />
      <Island />
      <Scenery night={night} reduce={reduce} />
      <Plaza night={night} reduce={reduce} />
      {BUILDINGS.map((b) => (
        <BuildingMesh key={b.id} b={b} night={night} />
      ))}
      <Trees reduce={reduce} />
      <Flowers />
      {!night && <Clouds reduce={reduce} weather={weather} />}
      {night && SEASON !== "winter" && <Fireflies reduce={reduce} />}
      <Critters night={night} evening={part === "evening"} weather={weather} reduce={reduce} />
      <Gather part={part} reduce={reduce} />
      <Playthings night={night} reduce={reduce} />
      <BigPlay reduce={reduce} />
      <WingFx reduce={reduce} />
      <PlayPark night={night} reduce={reduce} />
      <Garden reduce={reduce} />
      <Winter reduce={reduce} />
      <Christmas night={night} reduce={reduce} />
      <TaleWorld night={night} reduce={reduce} />
      <DreamIsle night={night} reduce={reduce} />
      <Ant reduce={reduce} />
      {SEASON === "winter" && <Sparkles reduce={reduce} />}
      <Telescope reduce={reduce} />
      <RegionSigns />
      <Treasures reduce={reduce} />
      <Gates reduce={reduce} />
      <Mailbox reduce={reduce} />
      <NewsBoard reduce={reduce} />
      <StoryWorld night={night} reduce={reduce} />
      <HideSeek reduce={reduce} />
      <SoundSeek reduce={reduce} />
      <CloudRide reduce={reduce} />
      <Theater reduce={reduce} />
      <PalYard reduce={reduce} />
      <Player />
      <TapMarker />
      <CameraRig />
      <Keyboard />
    </>
  );
}

/* ---------- 빛·하늘 ---------- */

function SunLight({ color, intensity, offset }: { color: string; intensity: number; offset: [number, number, number] }) {
  const light = useRef<THREE.DirectionalLight>(null);
  const { scene } = useThree();
  useLayoutEffect(() => {
    if (light.current) scene.add(light.current.target);
  }, [scene]);
  useFrame(() => {
    const l = light.current;
    if (!l) return;
    // 그림자 범위가 펫을 따라다니게(작은 그림자 지도로도 선명하게)
    l.position.set(player.pos[0] + offset[0], offset[1], player.pos[1] + offset[2]);
    l.target.position.set(player.pos[0], 0, player.pos[1]);
  });
  return (
    <directionalLight
      ref={light}
      color={color}
      intensity={intensity}
      castShadow
      shadow-mapSize={[1024, 1024]}
      shadow-camera-left={-20}
      shadow-camera-right={20}
      shadow-camera-top={20}
      shadow-camera-bottom={-20}
      shadow-camera-near={1}
      shadow-camera-far={70}
      shadow-bias={-0.0008}
    />
  );
}

function Stars() {
  const geo = useMemo(() => {
    const rnd = seeded(11);
    const pts: number[] = [];
    for (let i = 0; i < 260; i++) {
      const a = rnd() * Math.PI * 2;
      const e = 0.15 + rnd() * 1.2;
      const r = 120;
      pts.push(Math.cos(a) * Math.cos(e) * r, Math.sin(e) * r, Math.sin(a) * Math.cos(e) * r);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
    return g;
  }, []);
  return (
    <points geometry={geo}>
      <pointsMaterial color="#FFF6C8" size={1.4} sizeAttenuation fog={false} />
    </points>
  );
}

/* ---------- 바다·섬 ---------- */

function shapeOf(points: Vec2[]) {
  const s = new THREE.Shape();
  points.forEach(([x, z], i) => (i ? s.lineTo(x, -z) : s.moveTo(x, -z)));
  s.closePath();
  const g = new THREE.ShapeGeometry(s);
  g.rotateX(-Math.PI / 2);
  return g;
}

function Island() {
  const beach = useMemo(() => {
    const pts: Vec2[] = [];
    const a0 = Math.asin(BEACH_Z / ISLAND_R);
    for (let i = 0; i <= 40; i++) {
      const a = a0 + ((Math.PI - 2 * a0) * i) / 40;
      pts.push([Math.cos(a) * (ISLAND_R + 0.2), Math.sin(a) * (ISLAND_R + 0.2)]);
    }
    // 모래와 풀 경계는 물결 모양
    const w = Math.sqrt(ISLAND_R ** 2 - BEACH_Z ** 2);
    for (let i = 0; i <= 20; i++) {
      const x = -w + (2 * w * i) / 20;
      pts.push([x, BEACH_Z + Math.sin(i * 1.3) * 0.5 - 0.5]);
    }
    return shapeOf(pts);
  }, []);
  const river = useMemo(() => {
    const w0 = Math.sqrt(ISLAND_R ** 2 - RIVER.z0 ** 2) + 0.3;
    const w1 = Math.sqrt(ISLAND_R ** 2 - RIVER.z1 ** 2) + 0.3;
    const pts: Vec2[] = [];
    for (let i = 0; i <= 24; i++) pts.push([-w0 + (2 * w0 * i) / 24, RIVER.z0 + Math.sin(i * 0.9) * 0.15]);
    for (let i = 24; i >= 0; i--) pts.push([-w1 + (2 * w1 * i) / 24, RIVER.z1 + Math.cos(i * 0.8) * 0.15]);
    return shapeOf(pts);
  }, []);
  return (
    <group>
      {/* 섬 몸통(흙)과 모래 테두리 */}
      <mesh position={[0, -1.1, 0]} receiveShadow>
        <cylinderGeometry args={[ISLAND_R + 0.9, ISLAND_R + 2, 1.6, 72]} />
        <Toon color="#F3D9A4" />
      </mesh>
      <mesh position={[0, -0.25, 0]} receiveShadow onClick={onGroundTap}>
        <cylinderGeometry args={[ISLAND_R, ISLAND_R + 0.6, 0.5, 72]} />
        <Toon color={PAL.grass} />
      </mesh>
      <mesh geometry={beach} position={[0, 0.012, 0]} receiveShadow onClick={onGroundTap}>
        <Toon color="#FBE3B0" />
      </mesh>
      <mesh geometry={river} position={[0, 0.02, 0]} onClick={onGroundTap}>
        <meshToonMaterial color="#6CCBF5" />
      </mesh>
      <Still>
        <Bridge />
      </Still>
    </group>
  );
}

function Bridge() {
  const [x0, x1] = RIVER.bridge;
  const w = x1 - x0 + 0.6;
  const planks = useMemo(() => Array.from({ length: 9 }, (_, i) => RIVER.z0 - 0.7 + i * ((RIVER.z1 - RIVER.z0 + 1.4) / 8)), []);
  return (
    <group onClick={onGroundTap}>
      {planks.map((z, i) => (
        <mesh key={i} position={[0, 0.12 + Math.sin((i / 8) * Math.PI) * 0.25, z]} receiveShadow castShadow>
          <boxGeometry args={[w, 0.12, 0.36]} />
          <Toon color={i % 2 ? "#C98B5A" : "#D89A66"} />
        </mesh>
      ))}
      {[x0 - 0.2, x1 + 0.2].map((x) => (
        <group key={x}>
          {planks.filter((_, i) => i % 2 === 0).map((z, i) => (
            <mesh key={i} position={[x, 0.5 + Math.sin(((i * 2) / 8) * Math.PI) * 0.25, z]} castShadow>
              <cylinderGeometry args={[0.07, 0.07, 0.7, 8]} />
              <Toon color="#A86F45" />
            </mesh>
          ))}
          <mesh position={[x, 0.95, (RIVER.z0 + RIVER.z1) / 2]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.06, 0.06, RIVER.z1 - RIVER.z0 + 1.4, 8]} />
            <Toon color="#A86F45" />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/* ---------- 광장·길 ---------- */

function Plaza({ night, reduce }: { night: boolean; reduce: boolean }) {
  const drops = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!drops.current || reduce) return;
    drops.current.children.forEach((c, i) => {
      const t = (clock.elapsedTime * 0.9 + i / 6) % 1;
      const a = (i / 6) * Math.PI * 2;
      c.position.set(Math.cos(a) * t * 1.3, 1.9 + Math.sin(t * Math.PI) * 0.7 - t * 0.9, Math.sin(a) * t * 1.3);
    });
  });
  const [fx, fz] = FOUNTAIN.pos;
  return (
    <Still key={String(night)}>
      {PATHS.map(([a, b], i) => {
        const len = dist(a, b);
        const ang = Math.atan2(b[0] - a[0], b[1] - a[1]);
        return (
          <mesh key={i} position={[(a[0] + b[0]) / 2, 0.015, (a[1] + b[1]) / 2]} rotation={[-Math.PI / 2, 0, ang]} receiveShadow onClick={onGroundTap}>
            <planeGeometry args={[1.7, len]} />
            <Toon color="#F6E2B3" />
          </mesh>
        );
      })}
      <mesh position={[fx, 0.02, fz]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow onClick={onGroundTap}>
        <circleGeometry args={[5.2, 48]} />
        <Toon color="#F1DDB0" />
      </mesh>
      {/* 분수 */}
      <group position={[fx, 0, fz]}>
        <mesh castShadow receiveShadow position={[0, 0.3, 0]}>
          <cylinderGeometry args={[FOUNTAIN.r, FOUNTAIN.r + 0.15, 0.6, 36]} />
          <Toon color="#E9ECEF" />
        </mesh>
        <mesh position={[0, 0.58, 0]}>
          <cylinderGeometry args={[FOUNTAIN.r - 0.25, FOUNTAIN.r - 0.25, 0.06, 36]} />
          <meshToonMaterial color={night ? "#5C7CFA" : "#74C0FC"} />
        </mesh>
        <mesh castShadow position={[0, 1.2, 0]}>
          <cylinderGeometry args={[0.25, 0.4, 1.3, 16]} />
          <Toon color="#DEE2E6" />
        </mesh>
        <mesh position={[0, 1.9, 0]}>
          <sphereGeometry args={[0.35, 16, 12]} />
          <meshToonMaterial color="#A5D8FF" />
        </mesh>
        <group ref={drops} userData={{ live: true }}>
          {Array.from({ length: 6 }, (_, i) => (
            <mesh key={i}>
              <sphereGeometry args={[0.1, 8, 6]} />
              <meshBasicMaterial color="#D0EBFF" />
            </mesh>
          ))}
        </group>
      </group>
      {/* 가로등 */}
      {(
        [off(FOUNTAIN.pos, -4.5, 4.5), off(FOUNTAIN.pos, 4.5, 4.5), off(FOUNTAIN.pos, -4.5, -4.5), off(FOUNTAIN.pos, 4.5, -4.5), off(SPAWN, -3, 0.6), off(SPAWN, 3, 0.6)] as Vec2[]
      ).map(([x, z]) => (
        <group key={`${x}${z}`} position={[x, 0, z]}>
          <mesh castShadow position={[0, 1.2, 0]}>
            <cylinderGeometry args={[0.07, 0.09, 2.4, 8]} />
            <Toon color="#5C5F7A" />
          </mesh>
          <mesh position={[0, 2.5, 0]}>
            <sphereGeometry args={[0.24, 14, 10]} />
            <meshBasicMaterial color={night ? "#FFE8A3" : "#FFFFFF"} />
          </mesh>
          {night && (
            <>
              <pointLight position={[0, 2.4, 0]} color="#FFD58A" intensity={6} distance={7} decay={2} />
              <Glow position={[0, 2.5, 0]} color="#FFD58A" size={2.6} opacity={0.75} />
              <LightPool position={[0, 0.06, 0]} color="#FFC870" size={5.5} opacity={0.35} />
            </>
          )}
        </group>
      ))}
    </Still>
  );
}

/* ---------- 건물 ---------- */

function BuildingMesh({ b, night }: { b: Building; night: boolean }) {
  const [w, d, h] = b.size;
  const sign = useMemo(() => labelTexture(`${b.emoji} ${b.label}`), [b.emoji, b.label]);
  const onTap = (e: ThreeEvent<MouseEvent>) => {
    if (e.delta > 12) return;
    e.stopPropagation();
    goToBuilding(b);
    useVillageUi.getState().markWalked();
    playSfx("click");
  };
  const group = useRef<THREE.Group>(null);
  const fade = useRef(1);
  // 펫이 건물 뒤에 있으면 건물을 반투명하게(가려서 안 보이는 일 없게)
  useFrame((_, dt) => {
    const [px, pz] = player.pos;
    const behind = pz < b.pos[1] + d / 2 - 0.3 && pz > b.pos[1] - d / 2 - 8 && Math.abs(px - b.pos[0]) < w / 2 + 1.5;
    const want = behind ? 0.28 : 1;
    if (Math.abs(fade.current - want) < 0.01 || !group.current) return;
    fade.current += (want - fade.current) * Math.min(1, dt * 6);
    if (Math.abs(fade.current - want) < 0.01) fade.current = want;
    const o = fade.current;
    group.current.traverse((obj) => {
      const m = (obj as THREE.Mesh).material as THREE.Material | undefined;
      if (!m || (obj as THREE.Mesh).userData.sign) return;
      if (m.transparent !== o < 1) {
        m.transparent = o < 1;
        m.needsUpdate = true; // 불투명/투명 전환은 셰이더를 다시 만들어야 한다
      }
      m.opacity = o;
      m.depthWrite = o >= 1;
    });
  });
  const win = night ? "#FFE39A" : "#A5D8FF";
  const winEm = night ? 0.9 : 0;
  const front = d / 2;

  if (b.kind === "shelter") {
    return (
      <group position={[b.pos[0], 0, b.pos[1]]} onClick={onTap}>
        <Still>
        {[-w / 2 + 0.3, w / 2 - 0.3].map((x) =>
          [-d / 2 + 0.3, d / 2 - 0.3].map((z) => (
            <mesh key={`${x}${z}`} castShadow position={[x, h / 2, z]}>
              <cylinderGeometry args={[0.1, 0.1, h, 8]} />
              <Toon color="#495057" />
            </mesh>
          )),
        )}
        <mesh castShadow position={[0, h + 0.1, 0]} rotation={[0.08, 0, 0]}>
          <boxGeometry args={[w + 0.4, 0.2, d + 0.6]} />
          <Toon color={b.roof} />
        </mesh>
        <mesh castShadow position={[0, 0.5, -d / 2 + 0.5]}>
          <boxGeometry args={[w - 0.8, 0.15, 0.6]} />
          <Toon color="#D89A66" />
        </mesh>
        <mesh position={[0, h / 2 + 0.3, -d / 2 + 0.15]}>
          <boxGeometry args={[w - 0.4, h - 0.6, 0.06]} />
          <meshToonMaterial color="#C5F6FA" transparent opacity={0.55} />
        </mesh>
        {/* 정류장 표지판 */}
        <group position={[w / 2 + 0.8, 0, d / 2]}>
          <mesh castShadow position={[0, 1.3, 0]}>
            <cylinderGeometry args={[0.06, 0.06, 2.6, 8]} />
            <Toon color="#868E96" />
          </mesh>
          <mesh position={[0, 2.6, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.45, 0.45, 0.08, 24]} />
            <Toon color="#20C997" />
          </mesh>
        </group>
        </Still>
        <Sign tex={sign} y={h + 1.1} z={d / 2} />
      </group>
    );
  }

  if (b.id === "school") {
    return (
      <group ref={group} position={[b.pos[0], 0, b.pos[1]]} onClick={onTap}>
        <Still key={String(night)} own>
          <SchoolFront b={b} night={night} />
        </Still>
        <Sign tex={sign} y={h * 0.36} z={front + 1.72} />
      </group>
    );
  }
  return (
    <group ref={group} position={[b.pos[0], 0, b.pos[1]]} onClick={onTap}>
      <Still key={String(night)} own>
      {/* 벽 */}
      <mesh castShadow receiveShadow position={[0, h / 2, 0]}>
        <boxGeometry args={[w, h, d]} />
        <Toon color={b.wall} />
      </mesh>
      {/* 지붕 */}
      <mesh castShadow position={[0, h + h * 0.28, 0]} rotation={[0, Math.PI / 4, 0]} scale={[(w + 0.9) / Math.SQRT2, 1, (d + 0.9) / Math.SQRT2]}>
        <coneGeometry args={[1, h * 0.56, 4]} />
        <Toon color={b.roof} />
      </mesh>
      {/* 겨울: 지붕 꼭대기에 쌓인 눈(꼭짓점을 맞춘 작은 지붕) */}
      {PAL.snow && (
        <mesh position={[0, h + h * 0.56 - h * 0.56 * 0.55 * 0.5 + 0.03, 0]} rotation={[0, Math.PI / 4, 0]} scale={[((w + 0.9) / Math.SQRT2) * 0.57, 0.55, ((d + 0.9) / Math.SQRT2) * 0.57]}>
          <coneGeometry args={[1, h * 0.56, 4]} />
          <Toon color="#F8FBFD" />
        </mesh>
      )}
      {/* 문 */}
      <mesh position={[0, 0.85, front + 0.03]}>
        <boxGeometry args={[1.2, 1.7, 0.08]} />
        <Toon color="#B5754A" />
      </mesh>
      <mesh position={[0.4, 0.85, front + 0.09]}>
        <sphereGeometry args={[0.07, 8, 6]} />
        <Toon color={GOLDISH} />
      </mesh>
      {/* 창문 */}
      {[-1, 1].map((s) =>
        (w > 8 ? [w / 2 - 1.4, w / 2 - 3.4] : [w / 2 - 1.1]).map((x) => (
          <group key={`${s}${x}`} position={[s * x, h * 0.55, front + 0.03]}>
            <mesh>
              <boxGeometry args={[1, 0.9, 0.06]} />
              <meshToonMaterial color={win} emissive={night ? "#FFC94D" : "#000000"} emissiveIntensity={winEm} />
            </mesh>
            <mesh position={[0, 0, 0.04]}>
              <boxGeometry args={[1.1, 0.08, 0.04]} />
              <Toon color="#ffffff" />
            </mesh>
            <mesh position={[0, 0, 0.04]}>
              <boxGeometry args={[0.08, 1, 0.04]} />
              <Toon color="#ffffff" />
            </mesh>
          </group>
        )),
      )}
      {/* 건물마다 특징 */}
      {b.id === "radio" && (
        <group position={[w / 2 - 1, h, -0.5]}>
          <mesh castShadow position={[0, 2, 0]}>
            <cylinderGeometry args={[0.08, 0.18, 4, 8]} />
            <Toon color="#ADB5BD" />
          </mesh>
          <mesh position={[0, 4.1, 0]}>
            <sphereGeometry args={[0.22, 12, 10]} />
            <meshToonMaterial color="#FF6B6B" emissive="#FF6B6B" emissiveIntensity={night ? 0.9 : 0.3} />
          </mesh>
        </group>
      )}
      {b.id === "library" && (
        <group position={[-w / 2 - 0.2, 0, front + 0.8]}>
          {["#FF8787", "#74C0FC", "#FFD43B"].map((c, i) => (
            <mesh key={c} castShadow position={[0, 0.2 + i * 0.25, 0]} rotation={[0, i * 0.3, 0]}>
              <boxGeometry args={[0.9, 0.22, 0.65]} />
              <Toon color={c} />
            </mesh>
          ))}
        </group>
      )}
      {b.id === "quest" && (
        <group position={[w / 2 + 0.9, 0, front - 0.5]} rotation={[0, 0, -0.25]}>
          <mesh castShadow position={[0, 1.4, 0]}>
            <cylinderGeometry args={[0.22, 0.22, 2.4, 6]} />
            <Toon color="#FFD43B" />
          </mesh>
          <mesh position={[0, 0.05, 0]} rotation={[Math.PI, 0, 0]}>
            <coneGeometry args={[0.22, 0.4, 6]} />
            <Toon color="#F2C08A" />
          </mesh>
          <mesh position={[0, 2.7, 0]}>
            <cylinderGeometry args={[0.22, 0.22, 0.25, 6]} />
            <Toon color="#FF8FA3" />
          </mesh>
        </group>
      )}
      {b.id === "heart" && (
        <group position={[0, 0, front + 0.9]}>
          <mesh castShadow position={[0, 1.5, 0]}>
            <torusGeometry args={[1.3, 0.12, 8, 24, Math.PI]} />
            <Toon color="#F783AC" />
          </mesh>
          {[-1.3, 1.3].map((x) => (
            <mesh key={x} castShadow position={[x, 0.75, 0]}>
              <cylinderGeometry args={[0.12, 0.12, 1.5, 8]} />
              <Toon color="#F783AC" />
            </mesh>
          ))}
        </group>
      )}
      {b.id === "home" && (
        <group>
          <mesh castShadow position={[w / 2 - 1.2, h + 1.2, -0.6]}>
            <boxGeometry args={[0.6, 1.4, 0.6]} />
            <Toon color="#E8590C" />
          </mesh>
          <mesh position={[-1.6, 0.25, front + 0.7]}>
            <boxGeometry args={[1.6, 0.5, 0.6]} />
            <Toon color="#8CE99A" />
          </mesh>
          {[-2.1, -1.6, -1.1].map((x, i) => (
            <mesh key={x} position={[x, 0.6, front + 0.7]}>
              <sphereGeometry args={[0.16, 10, 8]} />
              <Toon color={["#FF8FB1", "#FFD43B", "#B197FC"][i]} />
            </mesh>
          ))}
        </group>
      )}
      </Still>
      <Sign tex={sign} y={Math.min(h * 0.55 + 1.35, h - 0.55)} z={front + 0.08} />
    </group>
  );
}
const GOLDISH = "#FFC93C";

/** 3층 학교: 층마다 창문 줄, 현관 지붕, 시계탑과 종루(종은 StoryWorld의 Bell이 건다) */
function SchoolFront({ b, night }: { b: Building; night: boolean }) {
  const [w, d, h] = b.size;
  const front = d / 2;
  const storey = h / 3;
  const cols = [-4.9, -3.3, -1.7, 1.7, 3.3, 4.9];
  return (
    <>
      <mesh castShadow receiveShadow position={[0, h / 2, 0]}>
        <boxGeometry args={[w, h, d]} />
        <Toon color={b.wall} />
      </mesh>
      {/* 1층 아랫단 벽돌색, 층 사이 띠 */}
      <mesh position={[0, 0.35, 0]}>
        <boxGeometry args={[w + 0.12, 0.7, d + 0.12]} />
        <Toon color="#E8A87C" />
      </mesh>
      {[1, 2].map((i) => (
        <mesh key={i} position={[0, storey * i, 0]}>
          <boxGeometry args={[w + 0.16, 0.18, d + 0.16]} />
          <Toon color={b.roof} />
        </mesh>
      ))}
      {/* 평평한 옥상과 난간 */}
      <mesh castShadow position={[0, h + 0.2, 0]}>
        <boxGeometry args={[w + 0.5, 0.4, d + 0.5]} />
        <Toon color={b.roof} />
      </mesh>
      {PAL.snow && (
        <mesh position={[0, h + 0.46, 0]}>
          <boxGeometry args={[w + 0.2, 0.14, d + 0.2]} />
          <Toon color="#F8FBFD" />
        </mesh>
      )}
      {/* 창문: 층마다 여섯 칸(1층 가운데는 현관) */}
      {[0, 1, 2].map((f) =>
        cols.map((x, i) => (
          <group key={`${f}${i}`} position={[x, storey * f + storey * 0.56, front + 0.03]}>
            <mesh>
              <boxGeometry args={[1.24, 1.3, 0.06]} />
              <Toon color="#ffffff" />
            </mesh>
            <mesh position={[0, 0, 0.03]}>
              <boxGeometry args={[1.06, 1.12, 0.05]} />
              <meshToonMaterial color={night ? "#FFE39A" : "#A5D8FF"} emissive={night ? "#FFC94D" : "#000000"} emissiveIntensity={night ? 0.9 : 0} />
            </mesh>
            <mesh position={[0, 0.05, 0.07]}>
              <boxGeometry args={[0.07, 1.12, 0.03]} />
              <Toon color="#ffffff" />
            </mesh>
          </group>
        )),
      )}
      {/* 현관: 유리문 둘, 기둥 둘, 차양 */}
      <mesh position={[0, 1.05, front + 0.04]}>
        <boxGeometry args={[2, 2.1, 0.08]} />
        <Toon color="#B5754A" />
      </mesh>
      {[-0.47, 0.47].map((x) => (
        <mesh key={x} position={[x, 1.05, front + 0.1]}>
          <boxGeometry args={[0.78, 1.84, 0.05]} />
          <meshToonMaterial color={night ? "#FFE39A" : "#C5F6FA"} emissive={night ? "#FFC94D" : "#000000"} emissiveIntensity={night ? 0.7 : 0} />
        </mesh>
      ))}
      <mesh castShadow position={[0, 2.5, front + 0.85]}>
        <boxGeometry args={[4, 0.26, 1.7]} />
        <Toon color={b.roof} />
      </mesh>
      {[-1.8, 1.8].map((x) => (
        <mesh key={x} castShadow position={[x, 1.2, front + 1.5]}>
          <cylinderGeometry args={[0.12, 0.12, 2.4, 10]} />
          <Toon color="#ffffff" />
        </mesh>
      ))}
      {/* 시계탑 + 종루 */}
      <mesh castShadow position={[0, h + 1.5, 0]}>
        <boxGeometry args={[2.8, 2.4, 2.6]} />
        <Toon color={b.wall} />
      </mesh>
      <mesh position={[0, h + 1.6, 1.33]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.85, 0.85, 0.08, 28]} />
        <Toon color="#ffffff" />
      </mesh>
      <mesh position={[0, h + 1.8, 1.4]}>
        <boxGeometry args={[0.09, 0.55, 0.04]} />
        <Toon color="#FF6B6B" />
      </mesh>
      <mesh position={[0.2, h + 1.6, 1.4]} rotation={[0, 0, Math.PI / 2]}>
        <boxGeometry args={[0.09, 0.44, 0.04]} />
        <Toon color="#3B2F5C" />
      </mesh>
      {[-1.25, 1.25].map((x) =>
        [-1.1, 1.1].map((z) => (
          <mesh key={`${x}${z}`} castShadow position={[x, h + 3.7, z]}>
            <cylinderGeometry args={[0.13, 0.13, 2, 8]} />
            <Toon color="#ffffff" />
          </mesh>
        )),
      )}
      <mesh castShadow position={[0, h + 5.5, 0]} rotation={[0, Math.PI / 4, 0]}>
        <coneGeometry args={[2.5, 1.7, 4]} />
        <Toon color={b.roof} />
      </mesh>
      <group userData={{ live: true }}>
        <Flag x={w / 2 + 1.2} z={front + 0.5} />
      </group>
    </>
  );
}

function Sign({ tex, y, z }: { tex: THREE.Texture; y: number; z: number }) {
  return (
    <mesh position={[0, y, z]} userData={{ sign: true }}>
      <planeGeometry args={[3.2, 1]} />
      <meshBasicMaterial map={tex} transparent toneMapped={false} />
    </mesh>
  );
}

function Flag({ x, z }: { x: number; z: number }) {
  const flag = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (flag.current) flag.current.rotation.y = Math.sin(clock.elapsedTime * 3) * 0.25;
  });
  return (
    <group position={[x, 0, z]}>
      <mesh castShadow position={[0, 2.5, 0]}>
        <cylinderGeometry args={[0.06, 0.06, 5, 8]} />
        <Toon color="#ADB5BD" />
      </mesh>
      <mesh ref={flag} position={[0.55, 4.5, 0]}>
        <boxGeometry args={[1.1, 0.7, 0.03]} />
        <Toon color="#FF6B8B" />
      </mesh>
    </group>
  );
}

/* ---------- 나무·꽃·풀 ---------- */

/** 나무마다 계절 잎 색을 돌아가며(같은 나무는 늘 같은 색) */
function leafTone(id: string) {
  let h = 0;
  for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) % 997;
  return h % PAL.leaves.length;
}

/**
 * 나무는 부분별로 한 묶음(InstancedMesh)씩: 줄기 2 · 둥근 잎 2 · 뾰족 잎 3 = 그리기 7번.
 * (나무마다 따로 그리면 100번이 넘어 휴대폰이 힘들어한다)
 */
type TreePart = { tree: number; local: THREE.Matrix4; color: string };

const TREE_PARTS = (() => {
  const at = (x: number, y: number, z: number) => new THREE.Matrix4().makeTranslation(x, y, z);
  const trunkRound: TreePart[] = [];
  const trunkPine: TreePart[] = [];
  const leafBig: TreePart[] = [];
  const leafTop: TreePart[] = [];
  const cones: TreePart[][] = [[], [], []];
  TREES.forEach((t, i) => {
    if (t.kind === "pine") {
      trunkPine.push({ tree: i, local: at(0, 0.5, 0), color: "#A9764E" });
      cones.forEach((list, k) => list.push({ tree: i, local: at(0, 1.3 + k * 0.8, 0), color: k === 2 ? PAL.pine[1] : PAL.pine[0] }));
      return;
    }
    trunkRound.push({ tree: i, local: at(0, 0.7, 0), color: "#A9764E" });
    leafBig.push({ tree: i, local: at(0, 2.1, 0), color: t.kind === "fruit" ? PAL.fruitLeaf : PAL.leaves[leafTone(t.id)] });
    leafTop.push({ tree: i, local: at(0.55, 2.6, 0.3), color: t.kind === "fruit" && !PAL.snow ? PAL.fruitLeaf : PAL.leafTop[leafTone(t.id)] });
  });
  return { trunkRound, trunkPine, leafBig, leafTop, cones };
})();

const treeMat = TREES.map(() => new THREE.Matrix4());
/** 묶음 7개(매 프레임 행렬을 다시 쓴다) */
const treeMeshes: (THREE.InstancedMesh | null)[] = [];
const TREE_SET = Array.from({ length: 7 }, (_, n) => (m: THREE.InstancedMesh | null) => {
  treeMeshes[n] = m;
});
const tmpM = new THREE.Matrix4();
const tmpQ = new THREE.Quaternion();
const tmpE = new THREE.Euler();
const tmpP = new THREE.Vector3();
const tmpS = new THREE.Vector3();

function TreeBatch({ parts, setRef, children }: { parts: TreePart[]; setRef: (m: THREE.InstancedMesh | null) => void; children: React.ReactNode }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    const c = new THREE.Color();
    parts.forEach((p, i) => m.setColorAt(i, c.set(p.color)));
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }, [parts]);
  if (!parts.length) return null;
  return (
    <instancedMesh
      ref={(m) => {
        ref.current = m;
        setRef(m);
      }}
      args={[undefined, undefined, parts.length]}
      castShadow
      frustumCulled={false}
    >
      {children}
      <Toon color="#ffffff" />
    </instancedMesh>
  );
}

function Trees({ reduce }: { reduce: boolean }) {
  const lists = [TREE_PARTS.trunkRound, TREE_PARTS.trunkPine, TREE_PARTS.leafBig, TREE_PARTS.leafTop, ...TREE_PARTS.cones];
  useFrame(({ clock }) => {
    const t = reduce ? 0 : clock.elapsedTime;
    const now = performance.now();
    TREES.forEach((tree, i) => {
      // 흔든 나무는 잠깐 크게 흔들린다
      const at = natureFx.shake.get(tree.id);
      const k = at === undefined ? 0 : (now - at) / 700;
      const big = k > 0 && k < 1 ? Math.sin(k * Math.PI * 6) * 0.09 * (1 - k) : 0;
      tmpE.set(0, 0, Math.sin(t * 1.2 + i) * 0.025 + big);
      treeMat[i].compose(tmpP.set(tree.pos[0], 0, tree.pos[1]), tmpQ.setFromEuler(tmpE), tmpS.setScalar(tree.scale));
    });
    lists.forEach((list, n) => {
      const m = treeMeshes[n];
      if (!m) return;
      list.forEach((p, i) => m.setMatrixAt(i, tmpM.multiplyMatrices(treeMat[p.tree], p.local)));
      m.instanceMatrix.needsUpdate = true;
    });
  });
  return (
    <>
      <TreeBatch parts={TREE_PARTS.trunkRound} setRef={TREE_SET[0]}>
        <cylinderGeometry args={[0.2, 0.28, 1.4, 8]} />
      </TreeBatch>
      <TreeBatch parts={TREE_PARTS.trunkPine} setRef={TREE_SET[1]}>
        <cylinderGeometry args={[0.18, 0.25, 1, 8]} />
      </TreeBatch>
      <TreeBatch parts={TREE_PARTS.leafBig} setRef={TREE_SET[2]}>
        <sphereGeometry args={[1.15, 18, 14]} />
      </TreeBatch>
      <TreeBatch parts={TREE_PARTS.leafTop} setRef={TREE_SET[3]}>
        <sphereGeometry args={[0.7, 14, 10]} />
      </TreeBatch>
      {TREE_PARTS.cones.map((list, k) => (
        <TreeBatch key={k} parts={list} setRef={TREE_SET[4 + k]}>
          <coneGeometry args={[1.3 - k * 0.32, 1.4, 10]} />
        </TreeBatch>
      ))}
    </>
  );
}

const FLOWER_COLORS = ["#FF8FB1", "#FFD43B", "#FFFFFF", "#B197FC", "#FF6B6B", "#74C0FC"];

function Flowers() {
  const grass = useRef<THREE.InstancedMesh>(null);
  const heads = useRef<THREE.InstancedMesh>(null);
  const spots = useMemo(() => {
    const rnd = seeded(23);
    const g: Vec2[] = [];
    const f: Vec2[] = [];
    for (let i = 0; i < 6000 && (g.length < 1800 || f.length < 110); i++) {
      const a = rnd() * Math.PI * 2;
      const r = Math.sqrt(rnd()) * (ISLAND_R - 1.5);
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      if (z > RIVER.z0 - 0.6 || blocked(x, z) || nearPath(x, z) || inReserved(x, z, 0.4)) continue;
      if (rnd() < 0.06 && f.length < 110) f.push([x, z]);
      else if (g.length < 1800) g.push([x, z]);
    }
    return { g, f };
  }, []);
  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const rnd = seeded(5);
    spots.g.forEach(([x, z], i) => {
      const s = 0.7 + rnd() * 0.6;
      m.compose(new THREE.Vector3(x, 0.12 * s, z), q.setFromEuler(new THREE.Euler(0, rnd() * 3, 0)), new THREE.Vector3(s, s, s));
      grass.current?.setMatrixAt(i, m);
    });
    const c = new THREE.Color();
    spots.f.forEach(([x, z], i) => {
      m.compose(new THREE.Vector3(x, 0.3, z), q.identity(), new THREE.Vector3(1, 0.75, 1));
      heads.current?.setMatrixAt(i, m);
      heads.current?.setColorAt(i, c.set(FLOWER_COLORS[i % FLOWER_COLORS.length]));
    });
    if (grass.current) grass.current.instanceMatrix.needsUpdate = true;
    if (heads.current) {
      heads.current.instanceMatrix.needsUpdate = true;
      if (heads.current.instanceColor) heads.current.instanceColor.needsUpdate = true;
    }
  }, [spots]);
  return (
    <>
      <instancedMesh ref={grass} args={[undefined, undefined, spots.g.length]} visible={PAL.tuft !== null}>
        <coneGeometry args={[0.12, 0.3, 4]} />
        <Toon color={PAL.tuft ?? "#5DBB63"} />
      </instancedMesh>
      <instancedMesh ref={heads} args={[undefined, undefined, spots.f.length]} visible={PAL.flowers}>
        <sphereGeometry args={[0.13, 8, 6]} />
        <meshToonMaterial />
      </instancedMesh>
    </>
  );
}

const MORE_CLOUDS: [number, number, number][] = [
  [-8, 12, -26],
  [22, 15, -10],
  [-26, 13, -18],
  [0, 17, -44],
  [36, 14, 12],
];

function Clouds({ reduce, weather }: { reduce: boolean; weather: Weather }) {
  const g = useRef<THREE.Group>(null);
  useFrame(({ camera }, dt) => {
    if (!g.current) return;
    g.current.children.forEach((c, i) => {
      if (!reduce) {
        c.position.x += dt * (0.4 + i * 0.1);
        if (c.position.x > 45) c.position.x = -45;
      }
      // 카메라가 구름 속으로 들어가지 않게: 가까워지면 작아지며 사라진다
      const d = c.position.distanceTo(camera.position);
      const s = Math.min(1, Math.max(0, (d - 5) / 5));
      c.scale.setScalar(s);
      c.visible = s > 0.02;
    });
  });
  return (
    <group ref={g}>
      {(
        [
          [-20, 14, -30],
          [10, 16, -38],
          [30, 13, -20],
          [-35, 15, 5],
          ...(weather === "sunny" ? [] : MORE_CLOUDS),
        ] as [number, number, number][]
      ).map((p, i) => (
        <group key={i} position={p}>
          {[
            [0, 0, 0, 2.2],
            [2, -0.3, 0.3, 1.6],
            [-2, -0.4, 0, 1.5],
            [0.8, 0.9, -0.2, 1.4],
          ].map(([x, y, z, r], j) => (
            <mesh key={j} position={[x, y, z]}>
              <sphereGeometry args={[r, 14, 10]} />
              <meshToonMaterial color={weather === "drizzle" ? "#DDE3EC" : "#ffffff"} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

function Fireflies({ reduce }: { reduce: boolean }) {
  const g = useRef<THREE.Group>(null);
  const base = useMemo(() => {
    const rnd = seeded(31);
    return Array.from({ length: 26 }, () => [(rnd() - 0.5) * 44, 0.6 + rnd() * 1.4, (rnd() - 0.5) * 34] as [number, number, number]);
  }, []);
  useFrame(({ clock }) => {
    if (!g.current || reduce) return;
    const t = clock.elapsedTime;
    g.current.children.forEach((c, i) => {
      const [x, y, z] = base[i];
      c.position.set(x + Math.sin(t * 0.7 + i) * 0.8, y + Math.sin(t * 1.3 + i * 2) * 0.4, z + Math.cos(t * 0.6 + i) * 0.8);
      c.scale.setScalar(0.6 + Math.abs(Math.sin(t * 2 + i)) * 0.6);
    });
  });
  return (
    <group ref={g}>
      {base.map((p, i) => (
        <mesh key={i} position={p}>
          <sphereGeometry args={[0.08, 6, 4]} />
          <meshBasicMaterial color="#F6FF9E" toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
}

/* ---------- 펫(플레이어)·카메라·입력 ---------- */

function Player() {
  const pet = useAppStore((s) => s.pet);
  const xp = useAppStore((s) => s.xp);
  const look = usePetLook();
  const wearing = useWearing();
  const g = useRef<THREE.Group>(null);
  const shadow = useRef<THREE.Mesh>(null);
  const setNear = useVillageUi((s) => s.setNear);

  const lastStone = useRef(-1);
  useFrame((_, rawDt) => {
    // 깜빡이를 타고 나는 중: 구름(CloudRide)이 자리를 정하고, 펫은 등에 앉아 있다
    if (player.fly) {
      const f = player.fly;
      player.moving = false;
      if (g.current) {
        g.current.position.set(f.x, f.y + 1.05 + Math.sin(performance.now() / 450) * 0.18, f.z);
        g.current.rotation.set(f.puff > 0 ? -0.22 : 0, f.ry, 0);
      }
      if (shadow.current) {
        shadow.current.position.set(f.x, 0.05, f.z);
        shadow.current.scale.setScalar(2.2);
      }
      setNear(null);
      return;
    }
    if (shadow.current) shadow.current.scale.setScalar(1);
    const act = player.act;
    // 그네·시소·뺑뺑이: 아이가 단추를 누르는 만큼 움직인다(그만 누르거나 한참 가만히 있으면 내린다)
    if (act && isRide(act.kind)) {
      const now = performance.now();
      const fdt = Math.min(rawDt, 0.05);
      let p;
      if (act.kind === "swing") {
        rides.swing = stepSwing(rides.swing, fdt);
        p = swingPoseAt(swingAngleOf(rides.swing));
      } else if (act.kind === "spin") {
        rides.spin = stepSpin(rides.spin, fdt);
        p = spinPoseAt(rides.spin.angle);
      } else {
        const r = stepSeesaw(rides.seesaw, fdt, now / 1000);
        rides.seesaw = r.ride;
        if (r.friendBump) setTimeout(() => playSfx("bounce"), 180);
        p = seesawPoseAt(rides.seesaw.tilt);
      }
      if (!rides.leave && now - rides.lastPush < 15000) {
        player.moving = false;
        player.path = [];
        player.ry = p.ry;
        if (g.current) {
          g.current.position.set(p.x, p.y, p.z);
          g.current.rotation.set(p.rx, p.ry, 0);
        }
        if (shadow.current) shadow.current.position.set(p.x, 0.03, p.z);
        return;
      }
      rides.leave = false;
      player.pos = act.exit;
      player.act = null;
      usePlayUi.getState().close();
      if (act.kind === "swing") leapOff(p);
    }
    // 미끄럼틀·트램펄린·꿈 숲 놀이: 정해진 몸짓을 따라간다
    if (act && !isRide(act.kind)) {
      const t = (performance.now() - act.start) / act.dur;
      if (t < 1) {
        const p = actPose(act.kind, t);
        player.moving = false;
        player.path = [];
        player.ry = p.ry;
        if (g.current) {
          g.current.position.set(p.x, p.y, p.z);
          g.current.rotation.set(p.rx, p.ry, 0);
        }
        if (shadow.current) shadow.current.position.set(p.x, 0.03, p.z);
        return;
      }
      player.pos = act.exit;
      player.act = null;
    }
    if (g.current) g.current.rotation.x = 0;
    const dt = Math.min(rawDt, 0.25);
    const trip = player.travel;
    const gift = useWingUi.getState().step;
    if (gift) {
      // 신발을 받는 동안에는 그 자리에서 화면을 본다
      player.stick = null;
      player.path = [];
      player.ry += Math.atan2(Math.sin(-player.ry), Math.cos(-player.ry)) * Math.min(1, dt * 8);
    }
    const sinceGo = trip ? (performance.now() - trip.goAt) / 1000 : 0;
    const step = trip ? (sinceGo < 0 ? 0 : trip.speed * (trip.wing ? rampUp(sinceGo) : 1)) * dt : WALK_SPEED * dt;
    const k = player.keys;
    const [sx, sz] = player.stick ?? [0, 0];
    const kx = sx + (k.has("ArrowRight") || k.has("KeyD") ? 1 : 0) - (k.has("ArrowLeft") || k.has("KeyA") ? 1 : 0);
    const kz = sz + (k.has("ArrowDown") || k.has("KeyS") ? 1 : 0) - (k.has("ArrowUp") || k.has("KeyW") ? 1 : 0);
    const prev = player.pos;
    const yarding = !player.act && yardFrame(kx, kz, Math.min(rawDt, 0.1));
    if (yarding) {
      // 놀이터: 직접 뛰고 오른다
    } else if (kx || kz) {
      player.path = [];
      player.onArrive = null;
      player.pos = stepDirection(player.pos, kx, kz, step);
    } else if (player.path.length && sinceGo < 0) {
      // 숨을 모으는 중: 갈 쪽을 바라본다
      const aim = player.path[player.path.length > 1 && dist(player.path[0], player.pos) < 0.6 ? 1 : 0];
      const turn = Math.atan2(aim[0] - player.pos[0], aim[1] - player.pos[1]) - player.ry;
      player.ry += Math.atan2(Math.sin(turn), Math.cos(turn)) * Math.min(1, dt * 9);
    } else if (player.path.length) {
      let remain = step;
      // 한 프레임에 여러 지점을 지나갈 수도 있다
      while (remain > 0 && player.path.length) {
        const wp = player.path[0];
        const d = dist(player.pos, wp);
        if (d <= remain) {
          player.pos = wp;
          player.path.shift();
          remain -= d;
        } else {
          const t = remain / d;
          const next: Vec2 = [player.pos[0] + (wp[0] - player.pos[0]) * t, player.pos[1] + (wp[1] - player.pos[1]) * t];
          if (blocked(...next)) {
            // 막혔다: 길을 다시 찾는다(그래도 막히면 아래 지킴이가 목적지로 데려다준다)
            const goal = player.path[player.path.length - 1];
            const again = findPath(player.pos, goal);
            const fresh = again.length && dist(again[again.length - 1], goal) < 1.5 && !(again.length === 1 && dist(again[0], player.pos) < 0.05);
            player.path = fresh ? again : [];
            if (!fresh) warpTo(goal);
            break;
          }
          player.pos = next;
          remain = 0;
        }
      }
      // 제자리 걸음 지킴이: 1초 넘게 못 가면 길을 다시 찾고, 또 못 가면 바로 도착(3초를 넘기지 않음)
      if (player.path.length) {
        const w = watchStuck(player.watch, player.pos, performance.now() / 1000);
        player.watch = w.watch;
        const goal = player.path[player.path.length - 1];
        if (w.act === "repath") player.path = findPath(player.pos, goal);
        else if (w.act === "warp") warpTo(goal);
      }
      if (!player.path.length) {
        arriveSfx();
        const cb = player.onArrive;
        player.onArrive = null;
        endTravel(true);
        cb?.();
      }
    } else if (player.travel) endTravel();
    // 징검다리: 돌마다 깡총 소리
    const st = stoneAt(player.pos[0], player.pos[1]);
    if (st !== lastStone.current) {
      if (st >= 0 && lastStone.current >= 0) playSfx("jump");
      if (st >= 0 && lastStone.current < 0) onStones();
      lastStone.current = st;
    }
    const dx = player.pos[0] - prev[0];
    const dz = player.pos[1] - prev[1];
    player.moving = Math.hypot(dx, dz) > 1e-4;
    walkSfx(player.moving && (!yarding || player.yard.b.ground), Math.hypot(dx, dz), player.pos, SEASON === "winter");
    if (player.moving) {
      const target = Math.atan2(dx, dz);
      let diff = target - player.ry;
      diff = Math.atan2(Math.sin(diff), Math.cos(diff));
      player.ry += diff * Math.min(1, dt * 12);
    }
    if (g.current) {
      // 제자리 폴짝
      const hk = (performance.now() - player.hopAt) / 600;
      const hop = player.hopAt > 0 && hk >= 0 && hk < 1 ? Math.sin(hk * Math.PI) * 0.9 : 0;
      const y = player.yard;
      const up = yarding && yardBusy(y);
      g.current.position.set(player.pos[0], up ? y.b.y : groundY(player.pos) + hop, player.pos[1]);
      g.current.rotation.y = player.ry;
      if (up && y.flip > 0 && !y.b.ground) g.current.rotation.x = (1 - y.flip) ** 2 * (1 + 2 * y.flip) * Math.PI * 2;
      g.current.rotation.z = y.dizzy > 0 ? Math.sin(y.t * 11) * 0.22 : 0;
      // 날개 신발: 숨을 모을 때는 웅크려 바들바들, 달릴 때는 살짝 떠서 앞으로 기울인다
      const w = wingNow();
      const sq = w.phase === "charge" ? 1 - Math.sin(Math.min(1, w.k * 1.25) * Math.PI) * 0.2 : w.phase === "dash" ? 1.06 : w.phase === "land" ? 1 - Math.sin(Math.min(1, w.k * 2) * Math.PI) * 0.14 : 1;
      g.current.scale.set(1.5 / Math.sqrt(sq), 1.5 * sq, 1.5 / Math.sqrt(sq));
      if (w.phase === "charge") g.current.position.x += Math.sin(performance.now() / 18) * 0.03 * w.k;
      if (w.phase === "dash") {
        const k = Math.min(1, w.k * 6);
        g.current.position.y += 0.5 * k;
        g.current.rotation.x = 0.34 * k;
      } else if (w.open > 0) g.current.position.y += 0.35 * w.open;
    }
    if (shadow.current) shadow.current.position.set(player.pos[0], (yarding ? yardFloor(player.yard) : groundY(player.pos)) + 0.03, player.pos[1]);
    const b = buildingAtDoor(player.pos);
    setNear(!player.moving && b ? b.id : player.moving && b ? useVillageUi.getState().near : null);
  });

  if (!pet) return null;
  return (
    <>
      <group ref={g} scale={1.5}>
        <Pet3D who="pet" species={pet.species} color={pet.color} stage={stageFromXp(xp)} look={look} isMoving={() => player.moving} shoe={wearing ? petShoe : undefined} />
      </group>
      <mesh ref={shadow} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.75, 24]} />
        <meshBasicMaterial color="#000000" transparent opacity={0.12} />
      </mesh>
    </>
  );
}

/** 막혀서 못 가는 목적지: 가장 가까운 걸을 수 있는 곳으로 바로(순간 이동) */
function warpTo(goal: Vec2) {
  player.pos = blocked(...goal) ? reachablePoint(player.pos, goal) : goal;
  player.path = [];
}

/** 징검다리에 처음 올라서면 한 줄 안내(처음 한 번), 건너면 칭찬 */
let stonesAt = 0;
function onStones() {
  const now = performance.now();
  if (now - stonesAt < 4000) return;
  stonesAt = now;
  if (!beginPlay("stones")) setTimeout(() => praisePlay("stones", undefined, false), 2200);
}

function TapMarker() {
  const m = useRef<THREE.Mesh>(null);
  useFrame(() => {
    const mk = player.marker;
    if (!m.current) return;
    if (!mk) {
      m.current.visible = false;
      return;
    }
    const age = (performance.now() - mk.at) / 600;
    if (age > 1) {
      player.marker = null;
      m.current.visible = false;
      return;
    }
    m.current.visible = true;
    m.current.position.set(mk.pos[0], 0.05, mk.pos[1]);
    m.current.scale.setScalar(0.6 + age * 0.8);
    (m.current.material as THREE.MeshBasicMaterial).opacity = 0.8 * (1 - age);
  });
  return (
    <mesh ref={m} rotation={[-Math.PI / 2, 0, 0]} visible={false}>
      <ringGeometry args={[0.35, 0.5, 28]} />
      <meshBasicMaterial color="#ffffff" transparent opacity={0.8} />
    </mesh>
  );
}

/** 대화 카메라: 둘의 가운데에서 이만큼 위·앞 */
const TALK_CAM = { y: 5.2, dist: 8.6, lookY: 1.0, look: 1.1 };

function CameraRig() {
  const look = useRef(new THREE.Vector3(player.pos[0], 0.8, player.pos[1]));
  const first = useRef(true);
  useFrame(({ camera, size }, dt) => {
    // 세로 화면은 더 넓은 화각으로 조금 더 멀리서
    const portrait = size.width / size.height < 0.8;
    const far = portrait ? 1.35 : 1;
    const cam = camera as THREE.PerspectiveCamera;
    // 날개 신발로 튀어 나갈 때는 화각이 확 넓어졌다 돌아온다
    const w = wingNow();
    const base = portrait ? 58 : 42;
    const goal = base + (w.phase === "dash" ? 11 : w.phase === "charge" ? -5 * w.k : 0);
    const fov = Math.abs(cam.fov - goal) < 0.05 || first.current ? goal : cam.fov + (goal - cam.fov) * (1 - Math.exp(-dt * 9));
    if (cam.fov !== fov) {
      cam.fov = fov;
      cam.updateProjectionMatrix();
    }
    let want = new THREE.Vector3(player.pos[0], 13 * far, player.pos[1] + 13.5 * far);
    let lookAt = new THREE.Vector3(player.pos[0], 0.8, player.pos[1] - 1.2);
    // 구름을 타면 카메라도 같이 올라가 조금 더 멀리서 본다
    if (player.fly) {
      want.y += player.fly.y * 0.95;
      want.z += player.fly.y * 0.35;
      lookAt.y += player.fly.y * 0.7;
    }
    // 빨리 가는 길에서는 카메라도 더 바짝 따라간다
    let speed = (player.travel && player.travel.speed > 9) || player.fly ? 9 : 4;
    // 첫 장면 카메라 투어: 정해진 자리로 천천히 날아간다
    const shot = useCinema.getState().shot;
    if (shot !== null) {
      const s = SHOTS[shot];
      want = new THREE.Vector3(...s.cam);
      lookAt = new THREE.Vector3(...s.look);
      speed = 1.1;
    }
    // 날개 신발을 받는 장면: 낮게 다가가고, 아래 카드에 가리지 않게 펫을 화면 위쪽에
    if (shot === null && useWingUi.getState().step) {
      want = new THREE.Vector3(player.pos[0], 6.4 * far, player.pos[1] + 9.4 * far);
      lookAt = new THREE.Vector3(player.pos[0], portrait ? -0.9 : 0.2, player.pos[1] + 0.6);
      speed = 2.6;
    }
    // 이웃과 이야기하는 중: 둘 사이로 다가가 낮게(아래 대화창에 가리지 않게 둘을 화면 위쪽에)
    const ui = useStoryUi.getState();
    if (shot === null && ui.talk && ui.talkAt && !player.path.length) {
      const [dx, dz] = talkView(player.pos, ui.talkAt);
      const mx = (player.pos[0] + ui.talkAt[0]) / 2;
      const mz = (player.pos[1] + ui.talkAt[1]) / 2;
      want = new THREE.Vector3(mx + dx * TALK_CAM.dist * far, TALK_CAM.y * far, mz + dz * TALK_CAM.dist * far);
      lookAt = new THREE.Vector3(mx + dx * TALK_CAM.look, TALK_CAM.lookY, mz + dz * TALK_CAM.look);
      speed = 2.6;
    }
    const k = first.current ? 1 : 1 - Math.exp(-dt * speed);
    first.current = false;
    camera.position.lerp(want, k);
    look.current.lerp(lookAt, k);
    camera.lookAt(look.current);
    // 개발 중 확인용(배포 빌드에는 들어가지 않음): 화면 좌표 계산
    if (process.env.NODE_ENV !== "production") (window as unknown as { __cam: THREE.Camera }).__cam = camera;
  });
  return null;
}

function Keyboard() {
  useEffect(() => {
    const codes = ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "KeyW", "KeyA", "KeyS", "KeyD"];
    const down = (e: KeyboardEvent) => {
      if (!codes.includes(e.code)) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      e.preventDefault();
      player.keys.add(e.code);
      useVillageUi.getState().markWalked();
    };
    const up = (e: KeyboardEvent) => player.keys.delete(e.code);
    const clear = () => player.keys.clear();
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", clear);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", clear);
      clear();
    };
  }, []);
  return null;
}
