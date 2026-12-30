"use client";

/** 「썰매 대소동」 3D 그림: 굽이치는 눈 언덕, 썰매 기차, 눈사람, 뜀틀, 쫓아오는 눈덩이. 규칙은 lib/sled.ts */

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useRef, type ReactNode, type RefObject } from "react";
import * as THREE from "three";
import { usePetLook } from "@/components/game/usePetLook";
import Pet3D from "@/components/village/Pet3D";
import QualityGuard from "@/components/village/Quality";
import { setLook, Toon } from "@/components/village/toon";
import { castLook, CHARACTERS, type CastId } from "@/lib/cast";
import { localDateKey, stageFromXp, type Stage } from "@/lib/pet";
import { bendAt, hillAt, place, slopeAt, step, type Course, type RideId, type Sim, type SledEvent } from "@/lib/sled";
import { useAppStore } from "@/lib/store";

const SKIES = {
  day: { top: "#5BB8FF", low: "#D9F1FF", fog: "#D3EDFF", hemi: 1.35, hemiSky: "#EAF4FF", hemiGround: "#BFD8F5", sun: "#FFF9EE", sunI: 1.9, snow: "#FFFFFF", side: "#EAF3FF", pine: "#2FA06E" },
  night: { top: "#1D2466", low: "#7A6BD0", fog: "#5B5BB8", hemi: 1.5, hemiSky: "#B9C4FF", hemiGround: "#6B6FC4", sun: "#D9E2FF", sunI: 1.5, snow: "#DCE4FF", side: "#B9C3F5", pine: "#2A6F78" },
  sunset: { top: "#7D6BE0", low: "#FFC79A", fog: "#FFC9B0", hemi: 1.4, hemiSky: "#EDE8FF", hemiGround: "#D8C4EE", sun: "#FFE9D6", sunI: 1.75, snow: "#FFFFFF", side: "#FBE9F1", pine: "#3B8F78" },
} as const;

export type SledRun = {
  sim: Sim;
  running: boolean;
  /** 끝난 때(초, 화면 시계) */
  endAt: number;
};

type Props = { course: Course; ride: RideId; runRef: RefObject<SledRun>; reduce: boolean; hopK: number; onEvents: (e: SledEvent[]) => void };

export default function SledScene(props: Props) {
  const sky = SKIES[props.course.sky];
  return (
    <Canvas
      shadows
      dpr={[1, 1.5]}
      camera={{ fov: 52, near: 0.3, far: 220, position: [0, 5, 8] }}
      gl={{ antialias: true, powerPreference: "high-performance" }}
      style={{ touchAction: "none" }}
      aria-hidden
      onCreated={(st) => {
        st.gl.toneMapping = THREE.NeutralToneMapping;
        st.gl.toneMappingExposure = 1.05;
        st.gl.debug.checkShaderErrors = process.env.NODE_ENV !== "production";
      }}
    >
      <fog attach="fog" args={[sky.fog, 34, 120]} />
      <World {...props} />
      <QualityGuard />
    </Canvas>
  );
}

function World(props: Props) {
  const { course, runRef, reduce, onEvents, hopK } = props;
  const sky = SKIES[course.sky];
  useEffect(() => {
    setLook(course.sky === "night" ? "night" : course.sky === "sunset" ? "evening" : "day");
    return () => setLook("day");
  }, [course.sky]);
  const trail = useRef<{ s: number; x: number; y: number }[]>([]);
  const puffs = useRef<Puffs>(null);
  useFrame(({ clock }, raw) => {
    const r = runRef.current;
    if (!r) return;
    const m = r.sim;
    if (r.running && !m.done) {
      const all: SledEvent[] = [];
      // 느린 기기에서도 뜀틀을 지나치지 않게 잘게 나눠 계산
      let left = Math.min(raw, 0.12);
      while (left > 0) {
        const dt = Math.min(left, 1 / 50);
        all.push(...step(m, course, dt, hopK));
        left -= dt;
      }
      trail.current.push({ s: m.s, x: m.x, y: m.y });
      if (trail.current.length > 260) trail.current.shift();
      for (const e of all) {
        if (e.t === "crash") puffs.current?.(place(m.s + 0.5, course.items[e.i!].x, 1), 34, 5.5);
        if (e.t === "land") puffs.current?.(place(m.s, m.x, 0.1), 16, 3);
        if (e.t === "caught") puffs.current?.(place(m.s, m.x, 0.8), 40, 6);
        if (e.t === "finish") {
          r.endAt = clock.elapsedTime;
          puffs.current?.(place(course.length + 3, 0, 1.5), 70, 8);
        }
      }
      if (m.y === 0 && Math.random() < m.speed * 0.045) puffs.current?.(place(m.s - 0.9, m.x + (Math.random() - 0.5), 0.05), 1, 1.6);
      if (all.length) onEvents(all);
    }
  });
  return (
    <>
      <SkyDome top={sky.top} low={sky.low} night={course.sky === "night"} />
      <hemisphereLight args={[sky.hemiSky, sky.hemiGround, sky.hemi]} />
      <Sun runRef={runRef} color={sky.sun} intensity={sky.sunI} />
      <Ground course={course} />
      <Trees course={course} />
      <Items course={course} runRef={runRef} />
      <Goal course={course} />
      <Train {...props} trail={trail} />
      {course.ball && <Ball runRef={runRef} reduce={reduce} />}
      <PuffPool apiRef={puffs} color={sky.snow} />
      {!reduce && <Flurry />}
      <Rig runRef={runRef} reduce={reduce} />
    </>
  );
}

/* ---------- 하늘·빛·카메라 ---------- */

function SkyDome({ top, low, night }: { top: string; low: string; night: boolean }) {
  const g = useRef<THREE.Group>(null);
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: { a: { value: new THREE.Color(top) }, b: { value: new THREE.Color(low) } },
        vertexShader: "varying float h; void main(){ h = normalize(position).y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }",
        fragmentShader: "uniform vec3 a; uniform vec3 b; varying float h; void main(){ gl_FragColor = vec4(mix(b, a, smoothstep(-0.15, 0.4, h)), 1.); \n#include <colorspace_fragment>\n}",
      }),
    [top, low],
  );
  const stars = useMemo(() => {
    const a = new Float32Array(180 * 3);
    for (let i = 0; i < 180; i++) {
      const th = (i * 2.399) % (Math.PI * 2);
      const y = 0.08 + ((i * 37) % 100) / 130;
      const r = Math.sqrt(1 - Math.min(0.95, y) ** 2);
      a.set([Math.cos(th) * r * 170, y * 170, Math.sin(th) * r * 170], i * 3);
    }
    return a;
  }, []);
  useFrame(({ camera }) => g.current?.position.copy(camera.position));
  return (
    <group ref={g}>
      <mesh material={mat} renderOrder={-10}>
        <sphereGeometry args={[190, 24, 16]} />
      </mesh>
      {night && (
        <>
          <points>
            <bufferGeometry>
              <bufferAttribute attach="attributes-position" args={[stars, 3]} />
            </bufferGeometry>
            <pointsMaterial color="#FFF6C8" size={1.6} fog={false} />
          </points>
          <mesh position={[34, 42, -140]}>
            <sphereGeometry args={[10, 24, 16]} />
            <meshBasicMaterial color="#FFF3B8" fog={false} />
          </mesh>
        </>
      )}
    </group>
  );
}

function Sun({ runRef, color, intensity }: { runRef: RefObject<SledRun>; color: string; intensity: number }) {
  const l = useRef<THREE.DirectionalLight>(null);
  useFrame(() => {
    const m = runRef.current?.sim;
    if (!l.current || !m) return;
    const [x, y, z] = place(m.s + 8, 0);
    l.current.position.set(x + 9, y + 18, z + 10);
    l.current.target.position.set(x, y, z);
    l.current.target.updateMatrixWorld();
  });
  return (
    <directionalLight ref={l} color={color} intensity={intensity} castShadow shadow-mapSize={[1024, 1024]} shadow-bias={-0.0006} shadow-normalBias={0.05}>
      <orthographicCamera attach="shadow-camera" args={[-17, 17, 20, -20, 1, 60]} />
    </directionalLight>
  );
}

/** 썰매 뒤를 부드럽게 따라가는 카메라: 기차가 길어지면 조금 물러나고, 쌩쌩 달리면 넓게 보인다 */
function Rig({ runRef, reduce }: { runRef: RefObject<SledRun>; reduce: boolean }) {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const size = useThree((s) => s.size);
  const look = useRef(new THREE.Vector3());
  const cam = useRef(camera);
  const first = useRef(true);
  useFrame(({ clock }, dt) => {
    const r = runRef.current;
    if (!r) return;
    const m = r.sim;
    const c = cam.current;
    const t = clock.elapsedTime;
    const pos = new THREE.Vector3();
    const at = new THREE.Vector3();
    if (m.done) {
      // 도착: 앞쪽으로 돌아가 다 같이 눈 더미에 박힌 모습을 본다
      const a = Math.min(1, (t - r.endAt) / 1.6);
      const [x, y, z] = place(m.s + 3, 0);
      pos.set(x + 1.6 * a, y + 3.6 + (1 - a) * 1.5, z + 12);
      at.set(x, y + 0.6, z);
    } else {
      const back = 7.6 + m.riders.length * 0.55;
      const [cx, cy, cz] = place(m.s - back, m.x * 0.55);
      pos.set(cx, cy + 4.6 + m.riders.length * 0.28 + m.y * 0.35, cz);
      const [lx, ly, lz] = place(m.s + 5.5, m.x * 0.45);
      at.set(lx, ly + 0.7 + m.y * 0.3, lz);
      const shake = m.t - m.crashAt;
      if (shake < 0.35 && !reduce) pos.x += Math.sin(shake * 70) * 0.16 * (1 - shake / 0.35);
      if (!r.running && !reduce) pos.x += Math.sin(t * 0.6) * 0.8;
    }
    const k = first.current ? 1 : 1 - Math.exp(-dt * 7);
    first.current = false;
    c.position.lerp(pos, k);
    look.current.lerp(at, k);
    c.lookAt(look.current);
    const tall = size.height > size.width;
    const fov = (tall ? 60 : 46) + (m.t < m.boostUntil && !m.done && !reduce ? 10 : 0);
    if (Math.abs(c.fov - fov) > 0.05) {
      c.fov += (fov - c.fov) * Math.min(1, dt * 4);
      c.updateProjectionMatrix();
    }
  });
  return null;
}

/* ---------- 눈 언덕 ---------- */

/** 길 밖은 둔덕으로 올라간다 */
const bank = (x: number) => Math.max(0, Math.abs(x) - 4.6) ** 1.25 * 0.42;

function Ground({ course }: { course: Course }) {
  const sky = SKIES[course.sky];
  const geo = useMemo(() => {
    const xs = [-46, -30, -20, -13, -9, -6.4, -5, -4.4, -2, 0, 2, 4.4, 5, 6.4, 9, 13, 20, 30, 46];
    const from = -30;
    const rows = Math.ceil((course.length + 130 - from) / 1.6);
    const pos: number[] = [];
    const col: number[] = [];
    const idx: number[] = [];
    const road = new THREE.Color(sky.snow);
    const side = new THREE.Color(sky.side);
    const edge = new THREE.Color(sky.side).lerp(new THREE.Color(sky.top), 0.22);
    for (let r = 0; r <= rows; r++) {
      const s = from + r * 1.6;
      for (const x of xs) {
        const wob = Math.abs(x) > 6 ? Math.sin(s * 0.21 + x) * 0.45 + Math.sin(s * 0.07 + x * 0.6) * 0.9 : 0;
        const [px, py, pz] = place(s, x, bank(x) + wob);
        pos.push(px, py, pz);
        const c = Math.abs(x) <= 4.4 ? road : Math.abs(x) <= 5 ? edge : side;
        // 다져진 눈 결: 달릴 때 빠르기가 느껴지게 옅은 줄무늬
        const d = Math.abs(x) <= 4.4 && r % 4 < 2 ? 0.93 : 1;
        col.push(c.r * d, c.g * (d + (1 - d) * 0.35), c.b * (d + (1 - d) * 0.75));
      }
    }
    const w = xs.length;
    for (let r = 0; r < rows; r++)
      for (let i = 0; i < w - 1; i++) {
        const a = r * w + i;
        idx.push(a, a + 1, a + w, a + 1, a + w + 1, a + w);
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  }, [course, sky]);
  useEffect(() => () => geo.dispose(), [geo]);
  return (
    <mesh geometry={geo} receiveShadow>
      <meshLambertMaterial vertexColors emissive={sky.snow} emissiveIntensity={0.12} />
    </mesh>
  );
}

type Put = { p: [number, number, number]; s: [number, number, number]; ry?: number; color?: string };
function Many({ list, children, shadow }: { list: Put[]; children: ReactNode; shadow?: boolean }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    const o = new THREE.Object3D();
    const c = new THREE.Color();
    list.forEach((t, i) => {
      o.position.set(...t.p);
      o.scale.set(...t.s);
      o.rotation.set(0, t.ry ?? 0, 0);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
      if (t.color) m.setColorAt(i, c.set(t.color));
    });
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    m.computeBoundingSphere();
  }, [list]);
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, list.length]} castShadow={shadow}>
      {children}
    </instancedMesh>
  );
}

const FLAGS = ["#FF6B6B", "#FFD43B", "#4DABF7", "#69DB7C", "#DA77F2"];
function Trees({ course }: { course: Course }) {
  const sky = SKIES[course.sky];
  const { low, high, caps, trunks, poles, flags, bulbs } = useMemo(() => {
    const low: Put[] = [];
    const high: Put[] = [];
    const caps: Put[] = [];
    const trunks: Put[] = [];
    const poles: Put[] = [];
    const flags: Put[] = [];
    const bulbs: Put[] = [];
    for (let i = 0; i < Math.floor((course.length + 80) / 3.4); i++) {
      const s = -12 + i * 3.4;
      const dir = i % 2 ? 1 : -1;
      const x = dir * (8.2 + ((i * 7) % 11) * 1.5);
      const k = 0.9 + ((i * 13) % 7) * 0.16;
      const y = bank(x) - 0.4;
      const at = (h: number) => place(s, x, y + h * k);
      trunks.push({ p: at(0.6), s: [0.3 * k, 1.4 * k, 0.3 * k] });
      low.push({ p: at(2.1), s: [1.7 * k, 2.4 * k, 1.7 * k] });
      high.push({ p: at(3.6), s: [1.25 * k, 2 * k, 1.25 * k] });
      caps.push({ p: at(4.55), s: [0.72 * k, 1.1 * k, 0.72 * k] });
    }
    // 길가 깃발: 빠르기가 눈에 보이게
    for (let i = 0; i < Math.floor(course.length / 9); i++)
      for (const d of [-1, 1]) {
        const s = 6 + i * 9;
        poles.push({ p: place(s, d * 5, 0.9), s: [0.07, 1.9, 0.07] });
        const color = FLAGS[(i + (d > 0 ? 2 : 0)) % FLAGS.length];
        if (course.sky === "night") bulbs.push({ p: place(s, d * 5, 1.95), s: [0.26, 0.26, 0.26], color });
        else flags.push({ p: place(s, d * 5 - d * 0.34, 1.6), s: [0.62, 0.42, 0.05], color });
      }
    return { low, high, caps, trunks, poles, flags, bulbs };
  }, [course]);
  return (
    <>
      <Many list={trunks}>
        <cylinderGeometry args={[1, 1.1, 1, 7]} />
        <Toon color="#8A5A3C" />
      </Many>
      <Many list={low} shadow>
        <coneGeometry args={[1, 1, 9]} />
        <Toon color={sky.pine} />
      </Many>
      <Many list={high} shadow>
        <coneGeometry args={[1, 1, 9]} />
        <Toon color={sky.pine} />
      </Many>
      <Many list={caps}>
        <coneGeometry args={[1, 1, 9]} />
        <Toon color={sky.snow} />
      </Many>
      <Many list={poles}>
        <cylinderGeometry args={[1, 1, 1, 6]} />
        <Toon color="#FFFFFF" />
      </Many>
      {flags.length > 0 && (
        <Many list={flags}>
          <boxGeometry />
          <Toon color="#FFFFFF" />
        </Many>
      )}
      {bulbs.length > 0 && (
        <Many list={bulbs}>
          <sphereGeometry args={[1, 12, 8]} />
          <meshBasicMaterial color="#FFFFFF" />
        </Many>
      )}
    </>
  );
}

/* ---------- 길 위의 것들 ---------- */

const emojiCache = new Map<string, THREE.CanvasTexture>();
function emojiTexture(e: string) {
  const hit = emojiCache.get(e);
  if (hit) return hit;
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const glow = g.createRadialGradient(64, 64, 20, 64, 64, 62);
  glow.addColorStop(0, "rgba(255,255,255,.95)");
  glow.addColorStop(0.7, "rgba(255,240,170,.75)");
  glow.addColorStop(1, "rgba(255,240,170,0)");
  g.fillStyle = glow;
  g.fillRect(0, 0, 128, 128);
  g.font = "78px 'Apple Color Emoji','Noto Color Emoji','Segoe UI Emoji',sans-serif";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(e, 64, 70);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  emojiCache.set(e, t);
  return t;
}

export function SnowmanHead({ wear = false }: { wear?: boolean }) {
  return (
    <group>
      <mesh castShadow>
        <sphereGeometry args={[0.5, 18, 14]} />
        <Toon color="#FFFFFF" />
      </mesh>
      {[-0.17, 0.17].map((x) => (
        <mesh key={x} position={[x, 0.1, 0.45]}>
          <sphereGeometry args={[wear ? 0.075 : 0.06, 10, 8]} />
          <meshBasicMaterial color="#2B2140" />
        </mesh>
      ))}
      <mesh position={[0, -0.03, 0.62]} rotation={[Math.PI / 2, 0, 0]}>
        <coneGeometry args={[0.09, 0.4, 10]} />
        <Toon color="#FF922B" />
      </mesh>
      <mesh position={[0, 0.46, 0]} rotation={[0.1, 0, -0.18]} castShadow>
        <cylinderGeometry args={[0.3, 0.36, 0.42, 14]} />
        <Toon color="#FF6B6B" />
      </mesh>
    </group>
  );
}

function Items({ course, runRef }: { course: Course; runRef: RefObject<SledRun> }) {
  const refs = useRef<(THREE.Group | null)[]>([]);
  useFrame(({ clock }) => {
    const m = runRef.current?.sim;
    if (!m) return;
    const t = clock.elapsedTime;
    course.items.forEach((it, i) => {
      const g = refs.current[i];
      if (!g) return;
      // 가까운 것만 그린다
      g.visible = it.s > m.s - (it.kind === "coin" ? 1.5 : it.kind === "friend" ? 5 : 12) && it.s < m.s + 75 && !((it.kind === "coin" || it.kind === "friend" || it.kind === "snowman") && m.taken.has(i));
      if (!g.visible) return;
      if (it.kind === "coin") g.position.y = hillAt(it.s) + 0.75 + (it.y ?? 0) + Math.sin(t * 3 + i) * 0.1;
      if (it.kind === "snowman") g.rotation.z = Math.sin(t * 2.2 + i) * 0.07;
      if (it.kind === "friend") g.position.y = hillAt(it.s) + Math.abs(Math.sin(t * 6)) * 0.35;
    });
  });
  return (
    <>
      {course.items.map((it, i) => (
        <group key={i} ref={(el) => void (refs.current[i] = el)} position={place(it.s, it.x)} visible={false}>
          {it.kind === "coin" && (
            <sprite scale={1.15}>
              <spriteMaterial map={emojiTexture(it.emoji!)} transparent />
            </sprite>
          )}
          {it.kind === "snowman" && (
            <>
              <mesh position={[0, 0.5, 0]} castShadow>
                <sphereGeometry args={[0.7, 18, 14]} />
                <Toon color="#FFFFFF" />
              </mesh>
              <group position={[0, 1.4, 0]}>
                <SnowmanHead />
              </group>
              <mesh position={[0, 0.98, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.42, 0.1, 8, 20]} />
                <Toon color="#4DABF7" />
              </mesh>
            </>
          )}
          {it.kind === "ramp" && (
            <group rotation={[Math.atan(slopeAt(it.s)), 0, 0]}>
              <mesh position={[0, 0.35, 0]} rotation={[0.42, 0, 0]} castShadow receiveShadow>
                <boxGeometry args={[2.7, 0.24, 2.3]} />
                <Toon color="#FF8FB1" />
              </mesh>
              {[-0.55, 0.1, 0.75].map((z) => (
                <mesh key={z} position={[0, 0.49 - z * 0.44, z]} rotation={[0.42, 0, 0]}>
                  <boxGeometry args={[1.7, 0.03, 0.26]} />
                  <meshBasicMaterial color="#FFF3BF" />
                </mesh>
              ))}
            </group>
          )}
          {it.kind === "boost" && (
            <group rotation={[Math.atan(slopeAt(it.s)), 0, 0]}>
              {[0, 1.1, 2.2].map((z, k) => (
                <group key={z} position={[0, 0.07, -z]}>
                  {[-1, 1].map((d) => (
                    <mesh key={d} position={[d * 0.5, 0, 0]} rotation={[0, d * -0.75, 0]}>
                      <boxGeometry args={[1.45, 0.05, 0.4]} />
                      <meshBasicMaterial color={["#22B8CF", "#3BC9DB", "#66D9E8"][k]} />
                    </mesh>
                  ))}
                </group>
              ))}
            </group>
          )}
          {it.kind === "friend" && (
            <>
              <Buddy id={it.who!} />
              <mesh position={[0, 2.25, 0]} rotation={[Math.PI, 0, 0]}>
                <coneGeometry args={[0.3, 0.5, 4]} />
                <meshBasicMaterial color="#FFD43B" />
              </mesh>
              <mesh position={[0, 0.06, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                <ringGeometry args={[1.05, 1.35, 28]} />
                <meshBasicMaterial color="#FFD43B" transparent opacity={0.9} side={THREE.DoubleSide} />
              </mesh>
            </>
          )}
        </group>
      ))}
    </>
  );
}

function Buddy({ id, joy }: { id: CastId; joy?: () => number }) {
  const c = CHARACTERS[id];
  return <Pet3D who={id} species={c.species} color={c.color} stage={2 as Stage} look={castLook(id, localDateKey())} joy={joy} phase={id.length * 1.7} />;
}

/* ---------- 썰매와 기차 ---------- */

function RideBody({ ride }: { ride: RideId }) {
  if (ride === "donut")
    return (
      <group position={[0, 0.24, 0]}>
        <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
          <torusGeometry args={[0.62, 0.27, 14, 28]} />
          <Toon color="#E8B27A" />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0.1, 0]}>
          <torusGeometry args={[0.62, 0.23, 14, 28]} />
          <Toon color="#FF8FB1" />
        </mesh>
        {Array.from({ length: 12 }, (_, i) => {
          const a = i * 0.524;
          return (
            <mesh key={i} position={[Math.cos(a) * 0.64, 0.33, Math.sin(a) * 0.64]} rotation={[0, i, 1.2]}>
              <capsuleGeometry args={[0.03, 0.1, 3, 6]} />
              <meshBasicMaterial color={FLAGS[i % 5]} />
            </mesh>
          );
        })}
      </group>
    );
  if (ride === "tub")
    return (
      <group position={[0, 0.32, 0]}>
        <mesh scale={[0.78, 0.5, 1.05]} castShadow>
          <cylinderGeometry args={[1, 0.8, 1, 22, 1, true]} />
          <meshToonMaterial color="#F8FBFF" side={THREE.DoubleSide} />
        </mesh>
        <mesh scale={[0.78, 0.5, 1.05]} position={[0, -0.24, 0]}>
          <circleGeometry args={[0.8, 20]} />
          <Toon color="#A5D8FF" />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0.25, 0]} scale={[0.78, 1.05, 0.8]}>
          <torusGeometry args={[1, 0.08, 8, 26]} />
          <Toon color="#74C0FC" />
        </mesh>
        {Array.from({ length: 9 }, (_, i) => {
          const a = i * 0.7;
          return (
            <mesh key={i} position={[Math.cos(a) * 0.62, 0.3 + (i % 3) * 0.06, Math.sin(a) * 0.82]}>
              <sphereGeometry args={[0.13 + (i % 3) * 0.04, 10, 8]} />
              <Toon color={i % 2 ? "#FFFFFF" : "#D0EBFF"} />
            </mesh>
          );
        })}
      </group>
    );
  return (
    <group>
      {[-0.42, 0.42].map((x) => (
        <group key={x} position={[x, 0.07, 0]}>
          <mesh castShadow>
            <boxGeometry args={[0.1, 0.1, 1.7]} />
            <Toon color="#E8590C" />
          </mesh>
          <mesh position={[0, 0.17, -0.92]} rotation={[0.9, 0, 0]}>
            <boxGeometry args={[0.1, 0.1, 0.46]} />
            <Toon color="#E8590C" />
          </mesh>
        </group>
      ))}
      {[-0.36, 0, 0.36].map((x) => (
        <mesh key={x} position={[x, 0.27, 0]} castShadow>
          <boxGeometry args={[0.32, 0.09, 1.5]} />
          <Toon color="#D9A05B" />
        </mesh>
      ))}
    </group>
  );
}

function Train({ course, ride, runRef, reduce, trail }: Props & { trail: RefObject<{ s: number; x: number; y: number }[]> }) {
  const pet = useAppStore((s) => s.pet);
  const stage = Math.max(1, stageFromXp(useAppStore((s) => s.xp))) as Stage;
  const look = usePetLook();
  const lead = useRef<THREE.Group>(null);
  const spinner = useRef<THREE.Group>(null);
  const me = useRef<THREE.Group>(null);
  const hat = useRef<THREE.Group>(null);
  const roll = useRef<THREE.Group>(null);
  const cars = useRef<(THREE.Group | null)[]>([]);
  const crew = useMemo(() => course.items.filter((i) => i.kind === "friend").map((i) => i.who!), [course]);
  const joyful = () => {
    const m = runRef.current?.sim;
    return m && (m.y > 0.2 || m.t < m.boostUntil) ? 0.7 : 0;
  };

  useFrame(({ clock }, dt) => {
    const r = runRef.current;
    if (!r || !lead.current || !me.current) return;
    const m = r.sim;
    const t = clock.elapsedTime;
    const k = Math.min(1, dt * 12);
    if (m.done) {
      // 눈 더미에 쿵! 모두 거꾸로 박혀 다리를 버둥버둥 → 하나씩 쏙 나와 만세
      const e = t - r.endAt;
      const seat = (g: THREE.Group, i: number, n: number) => {
        const a = ((i + 0.5) / n - 0.5) * 2.2;
        const out = e - 1.7 - i * 0.28;
        const fly = Math.min(1, Math.max(0, e / 0.55 - i * 0.05));
        const [x, y, z] = place(course.length + 3, 0);
        const px = x + Math.sin(a) * 2.7;
        const pz = z + Math.cos(a) * 1.7 + 1.1;
        g.position.set(THREE.MathUtils.lerp(g.position.x, px, fly), 0, THREE.MathUtils.lerp(g.position.z, pz, fly));
        if (out < 0) {
          g.position.y = y + 1.75 + Math.sin(fly * Math.PI) * 2;
          g.rotation.set(Math.PI + (reduce ? 0 : Math.sin(t * 16 + i * 2) * 0.16), 0, reduce ? 0 : Math.cos(t * 13 + i) * 0.12);
        } else {
          const u = Math.min(1, out / 0.45);
          g.rotation.set(Math.PI * (1 - u), 0, 0);
          g.position.y = y + 1.75 * (1 - u) + 0.15 + Math.sin(u * Math.PI) * 1.5 + (u === 1 && !reduce ? Math.abs(Math.sin(t * 7 + i)) * 0.4 : 0);
        }
        g.visible = true;
      };
      const n = crew.length + 1;
      const mid = Math.floor(n / 2);
      let slot = 0;
      crew.forEach((_, i) => {
        if (slot === mid) slot++;
        const g = cars.current[i];
        if (g) seat(g, slot, n);
        slot++;
      });
      lead.current.rotation.set(0, 0, 0);
      if (spinner.current) spinner.current.rotation.set(0, 0, 0);
      lead.current.scale.setScalar(1);
      if (roll.current) roll.current.visible = false;
      if (hat.current) hat.current.visible = false;
      seat(lead.current, mid, n);
      const body = lead.current.getObjectByName("ride");
      if (body) body.visible = false;
      me.current.rotation.y = 0;
      me.current.position.y = 0;
      return;
    }
    const body = lead.current.getObjectByName("ride");
    if (body) body.visible = true;
    lead.current.position.set(...place(m.s, m.x, m.y));
    const lean = (m.tx - m.x) * 0.22;
    lead.current.rotation.x += (Math.atan(slopeAt(m.s)) + (m.y > 0 ? m.vy * 0.045 : 0) - lead.current.rotation.x) * k;
    lead.current.rotation.z += (-lean - lead.current.rotation.z) * k;
    lead.current.rotation.y = -Math.atan(bendAt(m.s + 1) - bendAt(m.s)) - lean * 0.8;
    const air = m.t - m.airAt;
    const rolling = m.t < m.rollUntil;
    if (spinner.current) spinner.current.rotation.y = m.spin && !reduce ? Math.min(1, air / 0.95) * Math.PI * 2 : 0;
    // 친구를 태우거나 부딪히면 뒤돌아 얼굴을 보여 준다. 달리기 전에도 이쪽을 본다
    const wearing = m.t < m.hatUntil;
    const face = !r.running || wearing || m.t < 0.4 ? 0 : Math.PI;
    me.current.rotation.y += (face - me.current.rotation.y) * Math.min(1, dt * 7);
    me.current.rotation.z = m.t - m.crashAt < 0.9 && !reduce ? Math.sin((m.t - m.crashAt) * 22) * 0.35 : 0;
    if (hat.current) {
      hat.current.visible = wearing;
      const left = m.hatUntil - m.t;
      hat.current.position.y = 1.06 + (left < 0.35 ? (0.35 - left) * 7 : 0);
      hat.current.rotation.z = reduce ? 0 : Math.sin(t * 8) * 0.14;
    }
    if (roll.current && spinner.current) {
      roll.current.visible = rolling;
      if (rolling) roll.current.rotation.x -= dt * 9;
      spinner.current.visible = !rolling;
    }
    // 뒤에 탄 친구들은 썰매가 지나간 길을 그대로 따라온다(뱀처럼 휘고, 차례로 뛴다)
    crew.forEach((who, i) => {
      const g = cars.current[i];
      if (!g) return;
      const n = m.riders.indexOf(who);
      g.visible = n >= 0;
      if (n < 0) return;
      const back = m.s - (n + 1) * 1.55 - 0.25;
      const tr = trail.current;
      let p = tr[0];
      for (let j = tr.length - 1; j >= 0; j--)
        if (tr[j].s <= back) {
          p = tr[j];
          break;
        }
      const s = Math.max(back, p?.s ?? back);
      g.position.set(...place(s, p?.x ?? m.x, p?.y ?? 0));
      g.rotation.set(Math.atan(slopeAt(s)), -Math.atan(bendAt(s + 1) - bendAt(s)), reduce ? 0 : Math.sin(t * 5 + n) * 0.06);
    });
  });
  if (!pet) return null;
  return (
    <>
      <group ref={lead}>
        <group ref={spinner}>
          <group name="ride">
            <RideBody ride={ride} />
          </group>
          <group position={[0, ride === "tub" ? 0.2 : 0.3, 0.05]}>
            <group ref={me}>
              <Pet3D who="pet" species={pet.species} color={pet.color} stage={stage} look={look} joy={joyful} />
              <group ref={hat} visible={false} scale={1.25}>
                <SnowmanHead wear />
              </group>
            </group>
          </group>
        </group>
        {/* 눈덩이에 잡혔을 때: 눈덩이 속에서 발만 쏙 */}
        <group ref={roll} position={[0, 1.25, 0]} visible={false}>
          <mesh castShadow>
            <sphereGeometry args={[1.3, 22, 16]} />
            <Toon color="#FFFFFF" />
          </mesh>
          <group position={[0, 0.75, 0.2]} scale={0.95}>
            <Pet3D species={pet.species} color={pet.color} stage={stage} look={look} />
          </group>
          {[-0.4, 0.4].map((x) => (
            <mesh key={x} position={[x, -1.35, 0]}>
              <sphereGeometry args={[0.24, 12, 10]} />
              <Toon color="#FFD8B8" />
            </mesh>
          ))}
        </group>
      </group>
      {crew.map((who, i) => (
        <group key={who} ref={(el) => void (cars.current[i] = el)} visible={false}>
          <mesh position={[0, 0.17, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <torusGeometry args={[0.5, 0.17, 10, 22]} />
            <Toon color={FLAGS[i % 5]} />
          </mesh>
          <group position={[0, 0.16, 0]} scale={0.86}>
            <Buddy id={who} joy={joyful} />
          </group>
        </group>
      ))}
    </>
  );
}

/* ---------- 쫓아오는 눈덩이 ---------- */

function Ball({ runRef, reduce }: { runRef: RefObject<SledRun>; reduce: boolean }) {
  const g = useRef<THREE.Group>(null);
  const inner = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    const m = runRef.current?.sim;
    if (!m || !g.current || !inner.current) return;
    // 카메라 앞쪽 길 옆으로 살짝 비껴 굴러와 앞이 가려지지 않는다
    const near = 1 - m.gap / 15;
    const s = m.s - 4.4 + near * 1.6;
    const side = m.x > 0 ? -1 : 1;
    const want = m.done ? 0 : side * 4.3;
    g.current.userData.x = THREE.MathUtils.lerp(g.current.userData.x ?? want, want, Math.min(1, dt * 1.6));
    const r = 1.35 + near * 0.6;
    g.current.visible = m.t > 0.2 && !m.done && m.t > m.rollUntil;
    g.current.position.set(...place(s, g.current.userData.x, r * 0.92 + (reduce ? 0 : Math.abs(Math.sin(m.t * 5)) * 0.3)));
    g.current.scale.setScalar(r);
    inner.current.rotation.x -= dt * m.speed * 0.5;
  });
  return (
    <group ref={g} visible={false}>
      <group ref={inner}>
        <mesh castShadow>
          <sphereGeometry args={[1, 24, 18]} />
          <Toon color="#FFFFFF" />
        </mesh>
        {/* 굴러오며 붙은 것들: 나뭇가지·모자·당근 */}
        <mesh position={[0.5, 0.85, 0]} rotation={[0, 0, -0.5]}>
          <cylinderGeometry args={[0.03, 0.05, 0.6, 6]} />
          <Toon color="#8A5A3C" />
        </mesh>
        <mesh position={[-0.3, -0.75, 0.6]} rotation={[-0.9, 0, 0]}>
          <coneGeometry args={[0.1, 0.4, 8]} />
          <Toon color="#FF922B" />
        </mesh>
        <mesh position={[-0.2, 0.6, 0.78]} rotation={[0.9, 0, 0.2]}>
          <cylinderGeometry args={[0.18, 0.24, 0.25, 12]} />
          <Toon color="#7048E8" />
        </mesh>
      </group>
    </group>
  );
}

/* ---------- 도착: 커다란 눈 더미 ---------- */

function Goal({ course }: { course: Course }) {
  const L = course.length;
  const school = course.id === "s3";
  return (
    <>
      {/* 도착 문 */}
      <group position={place(L - 8, 0)}>
        {[-4.9, 4.9].map((x) => (
          <mesh key={x} position={[x, 2, 0]} castShadow>
            <cylinderGeometry args={[0.2, 0.2, 4.6, 10]} />
            <Toon color="#FF6B6B" />
          </mesh>
        ))}
        {Array.from({ length: 13 }, (_, i) => (
          <mesh key={i} position={[-4.8 + i * 0.8, 4.2 - Math.sin((i / 12) * Math.PI) * 0.7, 0]} rotation={[Math.PI, 0, 0]}>
            <coneGeometry args={[0.34, 0.75, 4]} />
            <Toon color={FLAGS[i % 5]} />
          </mesh>
        ))}
      </group>
      <group position={place(L + 3, 0)}>
        <mesh position={[0, -0.7, -1.2]} scale={[5.4, 2.6, 3]} receiveShadow castShadow>
          <sphereGeometry args={[1, 26, 18]} />
          <Toon color="#FFFFFF" />
        </mesh>
        <mesh position={[3.6, -0.6, -0.4]} scale={[2.5, 1.7, 2]} receiveShadow>
          <sphereGeometry args={[1, 20, 14]} />
          <Toon color="#FFFFFF" />
        </mesh>
        <mesh position={[-3.7, -0.6, -0.3]} scale={[2.4, 1.6, 2]} receiveShadow>
          <sphereGeometry args={[1, 20, 14]} />
          <Toon color="#FFFFFF" />
        </mesh>
        {school ? (
          <group position={[0, 0.6, -11]}>
            {/* 학교와 커다란 눈사람 */}
            <mesh position={[0, 2.6, -2]} castShadow>
              <boxGeometry args={[15, 6.4, 4]} />
              <Toon color="#FFE8B8" />
            </mesh>
            <mesh position={[0, 6.4, -2]} rotation={[0, Math.PI / 4, 0]}>
              <coneGeometry args={[3.4, 2.4, 4]} />
              <Toon color="#FF8787" />
            </mesh>
            {[-5.6, -3.4, 3.4, 5.6].flatMap((x) =>
              [1.6, 4].map((y) => (
                <mesh key={`${x}${y}`} position={[x, y, 0.05]}>
                  <boxGeometry args={[1.3, 1.3, 0.1]} />
                  <meshBasicMaterial color="#FFF3A8" />
                </mesh>
              )),
            )}
            <group position={[0, 1.2, 5.4]} scale={2.6}>
              <mesh castShadow>
                <sphereGeometry args={[0.75, 20, 16]} />
                <Toon color="#FFFFFF" />
              </mesh>
              <group position={[0, 0.98, 0]}>
                <SnowmanHead />
              </group>
            </group>
          </group>
        ) : (
          <group position={[0, 0.4, -10]}>
            {/* 김이 모락모락 나는 커다란 코코아 */}
            <mesh position={[0, 1.6, 0]} castShadow>
              <cylinderGeometry args={[2.1, 1.7, 3.6, 26]} />
              <Toon color={course.id === "s2" ? "#845EF7" : "#FF8787"} />
            </mesh>
            <mesh position={[0, 3.42, 0]}>
              <cylinderGeometry args={[1.9, 1.9, 0.05, 26]} />
              <Toon color="#7A4A2B" />
            </mesh>
            <mesh position={[2.3, 1.7, 0]}>
              <torusGeometry args={[0.85, 0.24, 10, 22]} />
              <Toon color={course.id === "s2" ? "#845EF7" : "#FF8787"} />
            </mesh>
            {[-0.8, 0.2, 0.9].map((x, i) => (
              <mesh key={x} position={[x, 3.6, 0.5 - i * 0.5]} rotation={[0.3, i, 0.2]}>
                <boxGeometry args={[0.7, 0.5, 0.7]} />
                <Toon color="#FFF9F0" />
              </mesh>
            ))}
          </group>
        )}
      </group>
    </>
  );
}

/* ---------- 눈가루 ---------- */

type Puffs = (at: [number, number, number], n: number, power: number) => void;
const POOL = 160;
function PuffPool({ apiRef, color }: { apiRef: RefObject<Puffs | null>; color: string }) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const bits = useRef(Array.from({ length: POOL }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3(), life: 0, size: 0 })));
  const next = useRef(0);
  const o = useMemo(() => new THREE.Object3D(), []);
  useEffect(() => {
    apiRef.current = (at, n, power) => {
      for (let i = 0; i < n; i++) {
        const b = bits.current[next.current++ % POOL];
        const a = Math.random() * Math.PI * 2;
        const f = power * (0.4 + Math.random() * 0.6);
        b.p.set(at[0], at[1], at[2]);
        b.v.set(Math.cos(a) * f * 0.7, f, Math.sin(a) * f * 0.7);
        b.life = 0.9;
        b.size = n === 1 ? 0.13 : 0.12 + Math.random() * 0.2;
      }
    };
  }, [apiRef]);
  useFrame((_, raw) => {
    const m = mesh.current;
    if (!m) return;
    const dt = Math.min(raw, 0.05);
    bits.current.forEach((b, i) => {
      if (b.life > 0) {
        b.life -= dt;
        b.v.y -= 13 * dt;
        b.p.addScaledVector(b.v, dt);
      }
      o.position.copy(b.p);
      o.scale.setScalar(Math.max(0, b.life) * b.size * 1.2);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, POOL]} frustumCulled={false}>
      <sphereGeometry args={[1, 8, 6]} />
      <meshBasicMaterial color={color} />
    </instancedMesh>
  );
}

/** 얼굴 앞으로 날리는 눈송이 */
function Flurry() {
  const pts = useRef<THREE.Points>(null);
  const seed = useMemo(() => Float32Array.from({ length: 140 * 3 }, (_, i) => (((Math.sin(i * 127.1 + 3.7) * 43758.5453) % 1 + 1) % 1 - 0.5) * [30, 18, 44][i % 3]), []);
  useFrame(({ camera, clock }) => {
    if (!pts.current) return;
    const t = clock.elapsedTime;
    pts.current.position.set(camera.position.x, camera.position.y - ((t * 1.4) % 6) + 3, Math.round(camera.position.z / 11) * 11 - 12);
  });
  return (
    <points ref={pts} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[seed, 3]} />
      </bufferGeometry>
      <pointsMaterial color="#FFFFFF" size={0.16} transparent opacity={0.85} depthWrite={false} />
    </points>
  );
}

