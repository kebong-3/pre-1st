"use client";

/**
 * 바람의 날개 신발(3D): 발에 신은 신발과 날개, 달릴 때의 빛(마법진·빛 꼬리·깃털·번쩍 고리), 처음 선물 받는 장면.
 * 규칙은 lib/wings.ts, 상태는 wingUi.ts·playerState.ts. 눈 덮인 하얀 땅에서도 보이게 더하기 혼합 대신 진한 색으로 칠한다.
 */

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { playSfx } from "@/lib/sfx";
import { focusStep, SHOES, type WingView } from "@/lib/wings";
import { useAppStore } from "@/lib/store";
import { WINGS_KEY } from "@/lib/wings";
import { player, wingNow } from "./playerState";
import { Toon } from "./toon";
import { useWingUi, wingFx } from "./wingUi";

const noRaycast = () => null;

/* ---------- 모양 ---------- */

let wingGeo: THREE.ShapeGeometry | null = null;
/** 깃털 세 겹 만화 날개: 뿌리는 (0,0), 끝은 오른쪽 위 */
function wingShape() {
  if (wingGeo) return wingGeo;
  const s = new THREE.Shape();
  s.moveTo(0, 0.02);
  s.quadraticCurveTo(0.2, 0.78, 1.05, 0.92);
  s.quadraticCurveTo(1.0, 0.68, 0.86, 0.6);
  s.quadraticCurveTo(0.98, 0.56, 0.98, 0.48);
  s.quadraticCurveTo(0.84, 0.36, 0.68, 0.34);
  s.quadraticCurveTo(0.78, 0.28, 0.76, 0.2);
  s.quadraticCurveTo(0.5, 0.06, 0.3, 0.08);
  s.quadraticCurveTo(0.12, 0.0, 0, 0.02);
  return (wingGeo = new THREE.ShapeGeometry(s, 8));
}

let starGeo: THREE.ShapeGeometry | null = null;
function starShape() {
  if (starGeo) return starGeo;
  const s = new THREE.Shape();
  for (let i = 0; i < 8; i++) {
    const r = i % 2 ? 0.28 : 1;
    const a = (i / 8) * Math.PI * 2;
    if (i) s.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    else s.moveTo(r, 0);
  }
  return (starGeo = new THREE.ShapeGeometry(s));
}

let circleTex: THREE.CanvasTexture | null = null;
/** 바람 마법진: 겹고리 + 여덟 꼭지 별 + 소용돌이 */
function magicCircle() {
  if (circleTex) return circleTex;
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const g = c.getContext("2d")!;
  g.translate(256, 256);
  const glow = g.createRadialGradient(0, 0, 40, 0, 0, 250);
  glow.addColorStop(0, "rgba(255,224,102,.75)");
  glow.addColorStop(0.6, "rgba(255,169,77,.35)");
  glow.addColorStop(1, "rgba(255,146,43,0)");
  g.fillStyle = glow;
  g.beginPath();
  g.arc(0, 0, 250, 0, Math.PI * 2);
  g.fill();
  g.lineCap = "round";
  const ring = (r: number, w: number, color: string) => {
    g.strokeStyle = color;
    g.lineWidth = w;
    g.beginPath();
    g.arc(0, 0, r, 0, Math.PI * 2);
    g.stroke();
  };
  ring(236, 12, "#F59F00");
  ring(212, 4, "#FFF3BF");
  ring(150, 7, "#F76707");
  // 네모 둘을 엇갈려 여덟 꼭지 별
  for (const [turn, color] of [[0, "#FFFFFF"], [Math.PI / 4, "#FFD43B"]] as const) {
    g.strokeStyle = color;
    g.lineWidth = 8;
    g.beginPath();
    for (let i = 0; i <= 4; i++) {
      const a = turn + (i * Math.PI) / 2;
      if (i) g.lineTo(Math.cos(a) * 208, Math.sin(a) * 208);
      else g.moveTo(Math.cos(a) * 208, Math.sin(a) * 208);
    }
    g.stroke();
  }
  // 고리 사이 소용돌이 무늬 여덟
  for (let i = 0; i < 8; i++) {
    g.save();
    g.rotate((i * Math.PI) / 4 + Math.PI / 8);
    g.translate(181, 0);
    g.strokeStyle = i % 2 ? "#FFFFFF" : "#E8590C";
    g.lineWidth = 7;
    g.beginPath();
    for (let t = 0; t <= 1.001; t += 0.05) {
      const r = 3 + t * 17;
      const a = t * Math.PI * 3;
      if (t) g.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      else g.moveTo(r, 0);
    }
    g.stroke();
    g.restore();
  }
  circleTex = new THREE.CanvasTexture(c);
  circleTex.colorSpace = THREE.SRGBColorSpace;
  circleTex.anisotropy = 4;
  return circleTex;
}

/* ---------- 발에 신은 신발 ---------- */

/** 신발 한 짝 + 날개. open: 날개가 펼쳐진 만큼(매 프레임 읽는다) */
export function WingBoot({ side, open }: { side: -1 | 1; open: () => number }) {
  const wing = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    const w = wing.current;
    if (!w) return;
    const k = open();
    const s = 0.24 + k * 0.72;
    w.scale.set(s, s, s);
    // 접었을 때는 뒤로 눕고, 펼치면 옆으로 활짝. 달릴 때는 파닥파닥
    const flap = k > 0.9 ? Math.sin(clock.elapsedTime * 26) * 0.34 : Math.sin(clock.elapsedTime * 2.4) * 0.06;
    w.rotation.set(0, (1 - k) * 1.15 + 0.45 + flap * 0.6, flap);
  });
  return (
    <group scale={[side, 1, 1]}>
      <mesh position={[0, 0.02, 0.01]} scale={[1.12, 0.78, 1.28]} raycast={noRaycast}>
        <sphereGeometry args={[0.155, 14, 10]} />
        <Toon color="#38D9A9" />
      </mesh>
      <mesh position={[0, 0.11, -0.05]} rotation={[Math.PI / 2, 0, 0]} raycast={noRaycast}>
        <torusGeometry args={[0.1, 0.035, 8, 16]} />
        <Toon color="#FFD43B" />
      </mesh>
      <group ref={wing} position={[0.13, 0.1, -0.06]}>
        <mesh geometry={wingShape()} raycast={noRaycast}>
          <meshBasicMaterial color="#FFFDF0" side={THREE.DoubleSide} toneMapped={false} />
        </mesh>
        {/* 달릴 때는 뒷모습이 보인다: 뒤쪽에도 하얀 날개 */}
        <mesh geometry={wingShape()} position={[0, 0, -0.024]} raycast={noRaycast}>
          <meshBasicMaterial color="#FFFDF0" side={THREE.DoubleSide} toneMapped={false} />
        </mesh>
        <mesh geometry={wingShape()} position={[-0.03, -0.03, -0.012]} scale={1.1} raycast={noRaycast}>
          <meshBasicMaterial color="#F59F00" side={THREE.DoubleSide} />
        </mesh>
      </group>
    </group>
  );
}

/** 내 펫이 신은 신발(받은 다음부터) */
export const petShoe = (side: -1 | 1) => <WingBoot side={side} open={petWingOpen} />;
const petWingOpen = () => {
  const step = useWingUi.getState().step;
  return step === "open" ? 1 : step === "focus" ? wingFx.focus * 0.35 : wingNow().open;
};

/** 신발을 신고 있는지: 받았거나, 선물 장면에서 두 짝을 다 잡았을 때 */
export function useWearing(): boolean {
  const owned = useAppStore((s) => s.storySeen.includes(WINGS_KEY));
  const step = useWingUi((s) => s.step);
  return owned || step === "focus" || step === "open";
}

/* ---------- 달릴 때의 빛 ---------- */

const TRAIL = 34;
/** 빛 꼬리 가로 줄 색(무지개 다섯 줄) */
const BAND = ["#FF6B9D", "#FFA94D", "#FFE066", "#63E6BE", "#748FFC"].map((c) => new THREE.Color(c));
const FEATHERS = 26;
const STARS = 30;

type Bit = { x: number; y: number; z: number; vx: number; vy: number; vz: number; at: number; life: number; size: number; spin: number };
const newBits = (n: number): Bit[] => Array.from({ length: n }, () => ({ x: 0, y: -9, z: 0, vx: 0, vy: 0, vz: 0, at: -9, life: 0.001, size: 0, spin: 0 }));

function trailGeometry() {
  const g = new THREE.BufferGeometry();
  const cols = BAND.length;
  g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(TRAIL * cols * 3), 3));
  const color = new Float32Array(TRAIL * cols * 4);
  for (let i = 0; i < TRAIL; i++) for (let j = 0; j < cols; j++) color.set([BAND[j].r, BAND[j].g, BAND[j].b, 0], (i * cols + j) * 4);
  g.setAttribute("color", new THREE.BufferAttribute(color, 4));
  const idx: number[] = [];
  for (let i = 0; i < TRAIL - 1; i++)
    for (let j = 0; j < cols - 1; j++) {
      const a = i * cols + j;
      idx.push(a, a + 1, a + cols, a + 1, a + cols + 1, a + cols);
    }
  g.setIndex(idx);
  return g;
}

export function WingFx({ reduce }: { reduce: boolean }) {
  const circle = useRef<THREE.Mesh>(null);
  const pulse = useRef<THREE.Mesh>(null);
  const beam = useRef<THREE.Mesh>(null);
  const trail = useRef<THREE.Mesh>(null);
  const feathers = useRef<THREE.InstancedMesh>(null);
  const stars = useRef<THREE.InstancedMesh>(null);
  const geo = useMemo(() => trailGeometry(), []);
  useEffect(() => () => geo.dispose(), [geo]);
  const mem = useRef({
    phase: "rest" as WingView["phase"],
    step: null as string | null,
    pts: [] as { x: number; z: number; at: number }[],
    f: newBits(FEATHERS),
    s: newBits(STARS),
    nf: 0,
    ns: 0,
    last: 0,
    /** 번쩍 고리: 시작한 때와 자리 */
    ringAt: -9,
    ring: [0, 0] as [number, number],
    beamAt: -9,
  });
  const tmp = useMemo(() => ({ o: new THREE.Object3D() }), []);

  useFrame(({ camera }, rawDt) => {
    const m = mem.current;
    const dt = Math.min(rawDt, 0.05);
    const now = performance.now() / 1000;
    const v = wingNow();
    const [px, pz] = player.pos;
    const gift = useWingUi.getState().step;
    const feather = (n: number, power: number) => {
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2;
        Object.assign(m.f[m.nf++ % FEATHERS], { x: px, y: 0.5 + Math.random() * 0.8, z: pz, vx: Math.cos(a) * power * (0.4 + Math.random()), vy: 1.5 + Math.random() * power, vz: Math.sin(a) * power * (0.4 + Math.random()), at: now, life: 1 + Math.random() * 0.7, size: 0.3 + Math.random() * 0.24, spin: (Math.random() - 0.5) * 9 });
      }
    };
    const burst = () => {
      m.ringAt = now;
      m.ring = [px, pz];
      m.beamAt = now;
      if (!reduce) feather(12, 3.4);
    };
    // 단계가 바뀌는 순간
    if (v.phase !== m.phase) {
      if (v.phase === "dash") {
        burst();
        playSfx("whoosh");
        m.pts = [];
        if (!reduce) useWingUi.setState({ dash: true });
      } else if (m.phase === "dash") {
        useWingUi.setState({ dash: false });
        if (v.phase === "land") {
          m.ringAt = now;
          m.ring = [px, pz];
          playSfx("sparkle");
          if (!reduce) feather(8, 2.2);
        }
      }
      m.phase = v.phase;
    }
    if (gift !== m.step) {
      if (gift === "open") {
        burst();
        playSfx("fanfare");
      }
      m.step = gift;
    }

    // 마법진: 숨을 모을수록 커지며 돌고, 튀어 나가면 확 퍼지며 사라진다
    const charge = gift === "focus" ? 0.25 + wingFx.focus * 0.75 : v.phase === "charge" ? v.k : 0;
    if (circle.current) {
      const mat = circle.current.material as THREE.MeshBasicMaterial;
      const out = (now - m.beamAt) / 0.45;
      const show = charge > 0 || (out >= 0 && out < 1);
      circle.current.visible = show;
      if (show) {
        const grow = charge > 0 ? 1 - (1 - Math.min(1, charge * 1.6)) ** 3 : 1 + out * 0.9;
        circle.current.scale.setScalar(Math.max(0.01, grow) * 5.6);
        circle.current.rotation.z += dt * (1.2 + charge * 7);
        mat.opacity = charge > 0 ? 0.95 : 0.95 * (1 - out);
        if (charge > 0) circle.current.position.set(px, 0.09, pz);
      }
    }
    // 번쩍 고리
    if (pulse.current) {
      const k = (now - m.ringAt) / 0.55;
      pulse.current.visible = k >= 0 && k < 1;
      if (k >= 0 && k < 1) {
        pulse.current.position.set(m.ring[0], 0.14, m.ring[1]);
        pulse.current.scale.setScalar(0.8 + (1 - (1 - k) ** 3) * 5.4);
        (pulse.current.material as THREE.MeshBasicMaterial).opacity = (1 - k) * 0.9;
      }
    }
    // 빛기둥
    if (beam.current) {
      const k = (now - m.beamAt) / 0.5;
      beam.current.visible = !reduce && k >= 0 && k < 1;
      if (beam.current.visible) {
        beam.current.position.set(m.ring[0], 3.2, m.ring[1]);
        beam.current.scale.set(1.5 - k * 0.9, 1, 1.5 - k * 0.9);
        (beam.current.material as THREE.MeshBasicMaterial).opacity = (1 - k) * 0.55;
      }
    }

    // 빛 꼬리: 지나온 자리를 이어 붙인 무지개 띠
    const head = m.pts[0];
    if (v.phase === "dash" && !reduce && (!head || Math.hypot(px - head.x, pz - head.z) > 0.45)) {
      m.pts.unshift({ x: px, z: pz, at: now });
      if (m.pts.length > TRAIL) m.pts.pop();
      if (now - m.last > 0.045) {
        m.last = now;
        feather(1, 1.2);
      }
    }
    if (trail.current) {
      const LIFE = 0.75;
      while (m.pts.length && now - m.pts[m.pts.length - 1].at > LIFE) m.pts.pop();
      const n = m.pts.length;
      trail.current.visible = n > 1;
      if (n > 1) {
        const cols = BAND.length;
        const shape = trail.current.geometry;
        const pos = shape.attributes.position as THREE.BufferAttribute;
        const col = shape.attributes.color as THREE.BufferAttribute;
        for (let i = 0; i < TRAIL; i++) {
          const p = m.pts[Math.min(i, n - 1)];
          const a = m.pts[Math.max(0, Math.min(i, n - 1) - 1)];
          const b = m.pts[Math.min(n - 1, i + 1)];
          let dx = a.x - b.x;
          let dz = a.z - b.z;
          const d = Math.hypot(dx, dz) || 1;
          dx /= d;
          dz /= d;
          const age = Math.min(1, (now - p.at) / LIFE);
          const width = 1.9 * (1 - age * 0.75);
          const wave = Math.sin(p.at * 30) * 0.06;
          for (let j = 0; j < cols; j++) {
            const off = (j / (cols - 1) - 0.5) * width;
            pos.setXYZ(i * cols + j, p.x - dz * off, 0.42 + wave + Math.abs(off) * 0.12, p.z + dx * off);
            col.setW(i * cols + j, i >= n ? 0 : (1 - age) ** 1.2 * 0.92);
          }
        }
        pos.needsUpdate = true;
        col.needsUpdate = true;
      }
    }

    // 숨 모으기: 별빛이 소용돌이치며 발로 모여든다
    if (charge > 0 && !reduce && now - m.last > 0.03) {
      m.last = now;
      const a = Math.random() * Math.PI * 2;
      Object.assign(m.s[m.ns++ % STARS], { x: a, y: 0.2 + Math.random() * 2.2, z: 2.6 + Math.random() * 0.8, at: now, life: 0.5, size: 0.12 + Math.random() * 0.13 });
    }
    const o = tmp.o;
    if (stars.current) {
      let any = false;
      m.s.forEach((b, i) => {
        const k = (now - b.at) / b.life;
        const on = k >= 0 && k < 1;
        any ||= on;
        const a = b.x + k * 2.6;
        const r = b.z * (1 - k) ** 1.4;
        o.position.set(px + Math.cos(a) * r, 0.3 + b.y * (1 - k), pz + Math.sin(a) * r);
        o.quaternion.copy(camera.quaternion);
        o.scale.setScalar(on ? b.size * Math.sin(Math.min(1, k * 1.15) * Math.PI) + 0.001 : 0.0001);
        o.updateMatrix();
        stars.current!.setMatrixAt(i, o.matrix);
      });
      stars.current.visible = any;
      stars.current.instanceMatrix.needsUpdate = any;
    }
    if (feathers.current) {
      let any = false;
      m.f.forEach((b, i) => {
        const t = now - b.at;
        const on = t >= 0 && t < b.life;
        if (on) {
          any = true;
          // 깃털은 금세 힘을 잃고 하늘하늘 내려온다
          const drag = Math.exp(-dt * 3.2);
          b.vx *= drag;
          b.vz *= drag;
          b.vy = b.vy * drag - dt * 1.9;
          b.x += (b.vx + Math.sin(t * 6 + i) * 0.5) * dt;
          b.y = Math.max(0.12, b.y + b.vy * dt);
          b.z += b.vz * dt;
        }
        o.position.set(b.x, b.y, b.z);
        o.rotation.set(0.5 + Math.sin(t * 5 + i) * 0.5, b.spin * 0.2, b.spin * t * 0.5);
        o.scale.setScalar(on ? b.size * Math.min(1, (1 - t / b.life) * 3) + 0.001 : 0.0001);
        o.updateMatrix();
        feathers.current!.setMatrixAt(i, o.matrix);
      });
      feathers.current.visible = any;
      feathers.current.instanceMatrix.needsUpdate = any;
    }
  });

  return (
    <>
      <mesh ref={circle} visible={false} rotation={[-Math.PI / 2, 0, 0]} renderOrder={2} raycast={noRaycast}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial map={magicCircle()} transparent depthWrite={false} toneMapped={false} />
      </mesh>
      <mesh ref={pulse} visible={false} rotation={[-Math.PI / 2, 0, 0]} renderOrder={3} raycast={noRaycast}>
        <ringGeometry args={[0.82, 1, 48]} />
        <meshBasicMaterial color="#FFD43B" transparent depthWrite={false} toneMapped={false} side={THREE.DoubleSide} />
      </mesh>
      <mesh ref={beam} visible={false} renderOrder={3} raycast={noRaycast}>
        <cylinderGeometry args={[1.1, 0.8, 6.4, 24, 1, true]} />
        <meshBasicMaterial color="#FFF3BF" transparent depthWrite={false} toneMapped={false} side={THREE.DoubleSide} />
      </mesh>
      <mesh ref={trail} visible={false} geometry={geo} frustumCulled={false} renderOrder={2} raycast={noRaycast}>
        <meshBasicMaterial vertexColors transparent depthWrite={false} toneMapped={false} side={THREE.DoubleSide} />
      </mesh>
      <instancedMesh ref={feathers} args={[wingShape(), undefined, FEATHERS]} visible={false} frustumCulled={false} raycast={noRaycast}>
        <meshBasicMaterial color="#FFF9DB" side={THREE.DoubleSide} toneMapped={false} />
      </instancedMesh>
      <instancedMesh ref={stars} args={[starShape(), undefined, STARS]} visible={false} frustumCulled={false} renderOrder={4} raycast={noRaycast}>
        <meshBasicMaterial color="#FF922B" side={THREE.DoubleSide} toneMapped={false} depthTest={false} transparent />
      </instancedMesh>
      <Gift reduce={reduce} />
    </>
  );
}

/* ---------- 선물 받는 장면 ---------- */

const BOX_AT: [number, number] = [1.75, 1.3];

/** 날개 달린 상자가 살랑살랑 내려오고, 열리면 신발 두 짝이 펫 둘레를 혼자 뛰어다닌다 */
function Gift({ reduce }: { reduce: boolean }) {
  const step = useWingUi((s) => s.step);
  const caught = useWingUi((s) => s.caught);
  const box = useRef<THREE.Group>(null);
  const shoes = useRef<(THREE.Group | null)[]>([]);
  const landed = useRef(false);
  const v3 = useMemo(() => new THREE.Vector3(), []);
  useFrame(({ camera, size, clock }, dt) => {
    if (!step) {
      landed.current = false;
      return;
    }
    const t = (performance.now() - wingFx.stepAt) / 1000;
    const [px, pz] = player.pos;
    if (step === "focus") {
      const before = wingFx.focus;
      wingFx.focus = focusStep(before, wingFx.holding, Math.min(dt, 0.05));
      if (wingFx.focus >= 1 && before < 1) useWingUi.getState().go("open");
    }
    if (box.current) {
      const k = reduce ? 1 : Math.min(1, t / 2.6);
      const y = (1 - k) ** 1.5 * 11;
      const sway = reduce ? 0 : Math.sin(t * 2.6) * (1 - k);
      // 살랑살랑 내려와 통 튕긴다
      const hop = k >= 1 && !reduce ? Math.abs(Math.sin((t - 2.6) * 7)) * 0.5 * Math.exp(-(t - 2.6) * 3) : 0;
      box.current.position.set(px + BOX_AT[0] + sway * 1.7, 0.62 + y + hop, pz + BOX_AT[1]);
      box.current.rotation.set(0, sway * 0.5, sway * 0.35);
      if (k >= 1 && !landed.current) {
        landed.current = true;
        playSfx("bounce");
      }
    }
    shoes.current.forEach((g, i) => {
      if (!g) return;
      // 깡충깡충 펫 둘레를 돈다. 시간이 지나면 지쳐서 느려진다
      const pace = reduce ? 0.25 : Math.max(0.45, 1.5 - t * 0.09);
      const a = i * Math.PI + clock.elapsedTime * pace * (i ? 1 : 1.15);
      const x = px + Math.cos(a) * 1.9;
      const z = pz + 0.9 + Math.sin(a) * 1.5;
      const y = 0.25 + Math.abs(Math.sin(clock.elapsedTime * 8 + i)) * (reduce ? 0 : 0.5);
      g.position.set(x, y, z);
      g.rotation.y = -a;
      v3.set(x, y + 0.3, z).project(camera);
      wingFx.shoe[i] = [(v3.x * 0.5 + 0.5) * size.width, (-v3.y * 0.5 + 0.5) * size.height];
    });
  });
  if (!step) return null;
  return (
    <>
      {step === "fall" && (
        <group ref={box} position={[0, 40, 0]}>
          <mesh>
            <boxGeometry args={[1.2, 0.95, 1.2]} />
            <Toon color="#748FFC" />
          </mesh>
          <mesh position={[0, 0.55, 0]}>
            <boxGeometry args={[1.34, 0.26, 1.34]} />
            <Toon color="#FFD43B" />
          </mesh>
          {[0, Math.PI / 2].map((r) => (
            <mesh key={r} rotation={[0, r, 0]}>
              <boxGeometry args={[0.24, 1.0, 1.24]} />
              <Toon color="#FFFFFF" />
            </mesh>
          ))}
          {[-1, 1].map((s) => (
            <group key={s} position={[s * 0.6, 0.25, 0]} scale={[s * 1.1, 1.1, 1.1]}>
              <mesh geometry={wingShape()}>
                <meshBasicMaterial color="#FFFDF0" side={THREE.DoubleSide} toneMapped={false} />
              </mesh>
              <mesh geometry={wingShape()} position={[-0.03, -0.03, -0.02]} scale={1.1}>
                <meshBasicMaterial color="#F59F00" side={THREE.DoubleSide} />
              </mesh>
            </group>
          ))}
        </group>
      )}
      {step === "chase" &&
        Array.from({ length: SHOES }, (_, i) => (
          <group key={i} ref={(g) => void (shoes.current[i] = g)} visible={!caught.includes(i)} scale={2.6}>
            <WingBoot side={i ? 1 : -1} open={halfOpen} />
          </group>
        ))}
    </>
  );
}
const halfOpen = () => 0.45;
