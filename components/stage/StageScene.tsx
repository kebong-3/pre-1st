"use client";

/** 걸어 다니는 공간 그리기: 방·놀이공원·달·바닷속. 데이터는 lib/stage*.ts, 움직임은 sim.ts */
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { useDayPart } from "@/components/game/useDayPart";
import { usePetLook } from "@/components/game/usePetLook";
import Pet3D from "@/components/village/Pet3D";
import QualityGuard from "@/components/village/Quality";
import { labelTexture, LOOK, setLook, toonGradient } from "@/components/village/toon";
import { castLook, CHARACTERS } from "@/lib/cast";
import { localDateKey, stageFromXp, type Stage as PetStage } from "@/lib/pet";
import { landKey, STAR_LANDS } from "@/lib/land-stars";
import { solidAt, type Floor, type Kid, type Npc, type Part, type Pick, type Pit, type Pitch, type Solid, type Stage, type Thing, type Zone } from "@/lib/stage";
import { playSfx } from "@/lib/sfx";
import { useAppStore } from "@/lib/store";
import Parts from "./Parts";
import { arrowTo, hides, kindOf, lineSpot, progressOf, tick, walkToSpot, type Ev, type Sim } from "./sim";

export type StageApi = { tap: (x: number, y: number) => void; burst: (emoji: string, n?: number, big?: boolean) => void };
type Ref<T> = { current: T };

const SKY = {
  room: { bg: "#FFE9D2", fog: null, ground: "#FFE0C2", sun: 2.2, hemi: 1.7, look: "day" },
  park: { bg: "#9ADCF7", fog: "#CDEFFB", ground: "#9BE08A", sun: 2.6, hemi: 1.6, look: "day" },
  sea: { bg: "#2CA6D8", fog: "#2CA6D8", ground: "#F5E3B0", sun: 1.8, hemi: 2, look: "day" },
  moon: { bg: "#231A5C", fog: "#231A5C", ground: "#D9D5F2", sun: 2, hemi: 1.6, look: "night" },
} as const;

/* ---------- 바닥 무늬 ---------- */

const floorCache = new Map<string, THREE.CanvasTexture>();
function floorTexture(kind: Floor["kind"], color: string) {
  const key = kind + color;
  const hit = floorCache.get(key);
  if (hit) return hit;
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d")!;
  g.fillStyle = color;
  g.fillRect(0, 0, 256, 256);
  const r = (i: number) => Math.abs(Math.sin(i * 91.7) * 9301) % 1;
  if (kind === "wood") {
    for (let i = 0; i < 4; i++) {
      g.fillStyle = i % 2 ? "rgba(255,255,255,.12)" : "rgba(110,60,20,.08)";
      g.fillRect(0, i * 64, 256, 64);
      g.fillStyle = "rgba(100,55,20,.35)";
      g.fillRect(0, i * 64, 256, 2.5);
      g.fillRect((i * 101) % 256, i * 64, 2.5, 64);
      g.strokeStyle = "rgba(110,60,20,.13)";
      for (let k = 0; k < 3; k++) {
        g.beginPath();
        g.moveTo(0, i * 64 + 14 + k * 17);
        g.bezierCurveTo(80, i * 64 + 8 + k * 17, 170, i * 64 + 22 + k * 17, 256, i * 64 + 14 + k * 17);
        g.stroke();
      }
    }
  } else if (kind === "tile") {
    for (let i = 0; i < 4; i++) {
      g.fillStyle = (i % 3 === 0) ? "rgba(255,255,255,.55)" : "rgba(255,255,255,.15)";
      g.fillRect((i % 2) * 128 + 3, Math.floor(i / 2) * 128 + 3, 122, 122);
    }
  } else if (kind === "carpet") {
    for (let i = 0; i < 700; i++) {
      g.fillStyle = r(i) > 0.5 ? "rgba(255,255,255,.28)" : "rgba(60,40,90,.07)";
      g.fillRect(r(i + 1) * 256, r(i + 2) * 256, 3, 3);
    }
  } else if (kind === "grass" || kind === "road") {
    for (let i = 0; i < 90; i++) {
      g.fillStyle = kind === "grass" ? (r(i) > 0.5 ? "rgba(255,255,200,.22)" : "rgba(30,120,40,.14)") : r(i) > 0.5 ? "rgba(255,255,255,.4)" : "rgba(170,120,50,.16)";
      g.beginPath();
      g.ellipse(r(i + 1) * 256, r(i + 2) * 256, 3 + r(i + 3) * 7, 2 + r(i + 4) * 4, 0, 0, 7);
      g.fill();
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  floorCache.set(key, t);
  return t;
}
const UNIT = { wood: 3, tile: 2, carpet: 3, grass: 7, road: 4, plain: 4 };

function FloorMesh({ f }: { f: Floor }) {
  const geo = useMemo(() => {
    const g = f.w ? new THREE.PlaneGeometry(f.w, f.d) : new THREE.CircleGeometry(90, 48);
    const uv = g.attributes.uv;
    const p = g.attributes.position;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (p.getX(i) + f.x) / UNIT[f.kind], (p.getY(i) - f.z) / UNIT[f.kind]);
    return g;
  }, [f]);
  const map = useMemo(() => (f.kind === "plain" ? null : floorTexture(f.kind, f.color)), [f]);
  return (
    <mesh geometry={geo} position={[f.x, f.y ?? 0, f.z]} rotation-x={-Math.PI / 2} receiveShadow>
      <meshToonMaterial color={map ? "#FFFFFF" : f.color} map={map} gradientMap={toonGradient()} />
    </mesh>
  );
}

/* ---------- 그림 문자 ---------- */

const emojiCache = new Map<string, THREE.CanvasTexture>();
/** 산책 나간 귀 한 쌍: 다리가 달려 종종 걷는다. 색은 "👂#RRGGBB"처럼 준다 */
function drawEars(g: CanvasRenderingContext2D, color: string) {
  g.lineWidth = 4;
  g.strokeStyle = "#4A3B52";
  g.lineCap = "round";
  for (const s of [-1, 1]) {
    const x = 64 + s * 19;
    g.beginPath();
    g.moveTo(x - 5, 92);
    g.lineTo(x - 9, 108);
    g.moveTo(x + 6, 92);
    g.lineTo(x + 11, 106);
    g.stroke();
    g.beginPath();
    g.ellipse(x, 60, 16, 36, s * 0.16, 0, Math.PI * 2);
    g.fillStyle = color;
    g.fill();
    g.stroke();
    g.beginPath();
    g.ellipse(x, 52, 7, 20, s * 0.16, 0, Math.PI * 2);
    g.fillStyle = "#FFB3C6";
    g.fill();
    g.fillStyle = "#2B2140";
    for (const d of [-5, 5]) {
      g.beginPath();
      g.arc(x + d, 79, 2.8, 0, Math.PI * 2);
      g.fill();
    }
  }
}

function emojiTexture(e: string, glow = false) {
  const key = `${e}${glow}`;
  const hit = emojiCache.get(key);
  if (hit) return hit;
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  if (glow) {
    const a = g.createRadialGradient(64, 64, 24, 64, 64, 63);
    a.addColorStop(0, "rgba(255,255,255,.95)");
    a.addColorStop(0.75, "rgba(255,236,150,.8)");
    a.addColorStop(1, "rgba(255,236,150,0)");
    g.fillStyle = a;
    g.fillRect(0, 0, 128, 128);
  }
  if (e.startsWith("👂")) {
    drawEars(g, e.slice(2) || "#B2F2E0");
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    emojiCache.set(key, t);
    return t;
  }
  g.font = `${glow ? 74 : 96}px 'Apple Color Emoji','Noto Color Emoji','Segoe UI Emoji',sans-serif`;
  if (/^[ㄱ-ㅎ가-힣0-9]$/.test(e)) {
    // 글자·숫자 카드는 또렷한 큰 글씨로
    g.fillStyle = "#5F3DC4";
    g.font = "900 84px 'Jua','Apple SD Gothic Neo','Noto Sans KR',sans-serif";
  }
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(e, 64, 70);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  emojiCache.set(key, t);
  return t;
}

/* ---------- 물건·발판·인물 ---------- */

function ThingView({ g, simRef }: { g: Thing; simRef: Ref<Sim> }) {
  const root = useRef<THREE.Group>(null);
  const icon = useRef<THREE.Sprite>(null);
  const tag = useRef<THREE.Sprite>(null);
  const seat = useRef<THREE.Group>(null);
  const tall = useMemo(() => Math.min(4.6, Math.max(g.solid?.top ?? 0, ...g.parts.map((p) => p[2] + p[5] / 2), 1)), [g]);
  const swing = g.act.t === "swing";
  useFrame(() => {
    const s = simRef.current;
    const since = s.t - (s.poke.get(g.id) ?? -9);
    const r = root.current;
    if (r) {
      const k = since < 0.9 ? Math.exp(-since * 4) * Math.sin(since * 22) : 0;
      r.scale.set(1 + k * 0.1, 1 - k * 0.14, 1 + k * 0.1);
      r.visible = !(s.mode === "ride" && s.seat?.thing === g && g.act.t === "ride" && (g.act.ride.gone || (g.solid && g.parts.length < 14 && g.id !== "rocket")));
    }
    const i = icon.current;
    if (i) {
      const d = Math.hypot(g.x - s.b.x, g.z - s.b.z);
      const on = s.near === g.id;
      const want = s.mode !== "walk" || d > 9 ? 0 : on ? 1.15 : 0.62;
      const v = i.scale.x + (want - i.scale.x) * 0.2;
      i.scale.set(v, v, 1);
      i.visible = v > 0.03;
      i.position.y = tall + 0.55 + (on ? 0.25 : 0) + Math.sin(s.t * 3 + g.x) * 0.09;
    }
    // 카메라와 펫 사이에 낀 이름표는 화면을 가리므로 숨긴다
    if (tag.current) tag.current.visible = s.st.mode !== "room" || g.z < s.b.z + 1.5;
    if (seat.current) seat.current.rotation.x = s.seat?.thing === g ? -s.seat.a : Math.sin(s.t * 1.4 + g.x) * 0.12;
  });
  return (
    <group position={[g.x, g.y ?? 0, g.z]}>
      <group ref={root} rotation-y={g.ry ?? 0}>
        <Parts parts={g.parts} />
        {swing && (
          <group ref={seat} position-y={3.4}>
            <Parts parts={SWING_SEAT} />
          </group>
        )}
      </group>
      <sprite ref={icon} position={[0, tall + 0.6, g.act.t === "go" ? 0.6 : 0.2]} scale={0.01} renderOrder={5}>
        <spriteMaterial map={emojiTexture(g.emoji, true)} depthTest={false} transparent />
      </sprite>
      {g.tag && g.act.t !== "go" && (
        <sprite ref={tag} position={[0, tall + 1.9, 0.3]} scale={[2.9, 0.9, 1]} renderOrder={4}>
          <spriteMaterial map={labelTexture(g.label, "#FFF9DB")} transparent />
        </sprite>
      )}
    </group>
  );
}
const SWING_SEAT: Part[] = [["c", -0.5, -1.35, 0, 0.07, 2.7, 0.07, "#868E96"], ["c", 0.5, -1.35, 0, 0.07, 2.7, 0.07, "#868E96"], ["b", 0, -2.72, 0, 1.3, 0.16, 0.7, "#FFD43B"]];

function SolidView({ s: q, simRef }: { s: Solid; simRef: Ref<Sim> }) {
  const g = useRef<THREE.Group>(null);
  const squash = useRef(0);
  useFrame((_, dt) => {
    const s = simRef.current;
    const o = g.current;
    if (!o) return;
    const c = solidAt(q, s.t);
    o.position.set(c.x, c.dy, c.z);
    if (q.spin) o.rotation.y = q.spin * s.t;
    if (q.bounce) {
      if (s.b.vy > q.bounce * 0.85 && Math.hypot(s.b.x - c.x, s.b.z - c.z) < (q.r ?? 1) + 0.3 && s.b.y < q.top + c.dy + 1) squash.current = 1;
      squash.current *= Math.exp(-dt * 5);
      const k = squash.current * Math.cos(s.t * 26);
      o.scale.set(1 + k * 0.16, 1 - k * 0.24, 1 + k * 0.16);
    }
  });
  return (
    <group ref={g} position={[q.x, 0, q.z]}>
      <Parts parts={q.parts!} />
    </group>
  );
}

const angleTo = (from: number, to: number) => Math.atan2(Math.sin(to - from), Math.cos(to - from));

function NpcView({ n, i, simRef }: { n: Npc; i: number; simRef: Ref<Sim> }) {
  const g = useRef<THREE.Group>(null);
  const body = useRef<THREE.Group>(null);
  const joy = useRef(0);
  /** 내려앉기 시작한 뒤 흐른 초(음수면 아직 떠 있다) */
  const fall = useRef(-1);
  useFrame((_, dt) => {
    const s = simRef.current;
    const o = g.current;
    if (!o) return;
    const d = Math.hypot(s.b.x - n.x, s.b.z - n.z);
    const want = d < 6 ? Math.atan2(s.b.x - n.x, s.b.z - n.z) : (n.ry ?? 0) + Math.sin(s.t * 0.5 + i * 2) * 0.6;
    o.rotation.y += angleTo(o.rotation.y, want) * 0.1;
    joy.current = s.t - (s.poke.get(`npc:${i}`) ?? -9) < 1.2 || s.quest === "done" ? 1 : 0;
    const up = body.current;
    if (!up || !n.float) return;
    if (n.land !== undefined && s.step >= n.land && !s.paused && fall.current < LANDING) {
      if (fall.current < 0) {
        fall.current = 0;
        playSfx("toot");
      }
      fall.current = Math.min(LANDING, fall.current + dt);
    }
    // 뿌우웅: 바람 빠진 풍선처럼 이리저리 돌다가 제자리에 톡
    const u = Math.max(0, fall.current) / LANDING;
    const wild = Math.sin(Math.PI * u) * 2.6;
    const fat = 1 - u;
    up.position.set(Math.sin(u * 17) * wild, n.float * fat + (fat > 0 ? Math.sin(s.t * 1.7 + i) * 0.16 * fat : 0) + wild * 0.35, Math.cos(u * 13) * wild - wild);
    up.rotation.z = u > 0 && u < 1 ? u * Math.PI * 6 : Math.sin(s.t * 1.1 + i) * 0.12 * fat;
    up.scale.set(1 + 0.42 * fat, 1 + 0.22 * fat, 1 + 0.42 * fat);
    if (rope.current) rope.current.visible = u === 0;
  });
  const rope = useRef<THREE.Group>(null);
  if (n.who === "pet") return null;
  const c = CHARACTERS[n.who];
  return (
    <group ref={g} position={[n.x, n.y ?? 0, n.z]}>
      <group ref={body}>
        <Pet3D species={c.species} color={c.color} stage={2 as PetStage} look={castLook(n.who, localDateKey())} joy={() => joy.current} who={n.who} phase={i * 1.9} earless={n.bare ? () => progressOf(simRef.current) < n.bare! : undefined} />
      </group>
      {n.float && (
        <group ref={rope}>
          <Parts parts={[["c", 0, n.float / 2, 0, 0.05, n.float, 0.05, "#FFF3BF"], ["t", 0, 0.12, 0, 0.5, 0.5, 0.5, "#FFD43B", Math.PI / 2]]} shadow={false} />
        </group>
      )}
    </group>
  );
}
/** 뿌우웅 날아다니는 시간(초) */
const LANDING = 2.6;

function Items({ st, simRef }: { st: Stage; simRef: Ref<Sim> }) {
  const g = useRef<THREE.Group>(null);
  useFrame(() => {
    const s = simRef.current;
    g.current?.children.forEach((o, i) => {
      const it = st.quest.items[i];
      const got = s.picked.has(it.id);
      const kind = kindOf(st);
      const mine = kind === "carry" ? s.carry === i : kind === "line" && got;
      const k = o.scale.x + ((got && !mine ? 0 : 1.25 + Math.sin(s.t * 4 + i) * 0.08) - o.scale.x) * 0.2;
      o.scale.set(k, k, 1);
      o.visible = k > 0.03 && !it.who;
      if (kind === "carry" && mine) {
        // 머리 위에 번쩍 들고 간다
        o.position.set(s.b.x, s.b.y + 2.35 + Math.abs(Math.sin(s.t * 8)) * (s.b.moving ? 0.12 : 0.03), s.b.z);
      } else if (mine) {
        const [x, y, z] = lineSpot(s, [...s.picked].indexOf(it.id));
        o.position.lerp(SPOT.set(x, y + 0.7 + Math.sin(s.t * 6 + i) * 0.12, z), 0.2);
      } else {
        const r = s.at[i];
        const tired = r.tire < 0;
        o.position.set(r.x + (tired ? Math.sin(s.t * 30) * 0.05 : 0), r.y + (kind === "chase" ? 0 : Math.sin(s.t * 2.4 + i) * 0.14) + (got ? 1.4 - k : 0), r.z);
        if (tired) o.scale.set(k * 1.12, k * 0.82, 1);
      }
    });
  });
  return (
    <group ref={g}>
      {st.quest.items.map((it) => (
        <sprite key={it.id} position={[it.x, it.y, it.z]} scale={1.2}>
          <spriteMaterial map={emojiTexture(it.emoji, true)} transparent />
        </sprite>
      ))}
    </group>
  );
}

const SPOT = new THREE.Vector3();

/** 찾아 주면 한 줄로 졸졸 따라오는 친구들 */
function Buddies({ st, simRef }: { st: Stage; simRef: Ref<Sim> }) {
  return st.quest.items.map((it, i) => (it.who ? <Buddy key={it.id} it={it} i={i} simRef={simRef} /> : null));
}
function Buddy({ it, i, simRef }: { it: Pick; i: number; simRef: Ref<Sim> }) {
  const g = useRef<THREE.Group>(null);
  const bubble = useRef<THREE.Sprite>(null);
  const go = useRef(false);
  useFrame((_, dt) => {
    const s = simRef.current;
    const o = g.current;
    if (!o) return;
    const mine = s.picked.has(it.id);
    if (bubble.current) bubble.current.visible = !mine;
    if (!mine) {
      const d = Math.hypot(s.b.x - it.x, s.b.z - it.z);
      o.position.set(it.x, it.y - 0.6 + Math.abs(Math.sin(s.t * 5 + i)) * (d < 6 ? 0.35 : 0.08), it.z);
      if (d < 7) o.rotation.y += angleTo(o.rotation.y, Math.atan2(s.b.x - it.x, s.b.z - it.z)) * 0.1;
      go.current = false;
      return;
    }
    const [x, y, z] = lineSpot(s, [...s.picked].indexOf(it.id));
    const dx = x - o.position.x;
    const dz = z - o.position.z;
    const far = Math.hypot(dx, dz);
    go.current = far > 0.12;
    if (go.current) o.rotation.y += angleTo(o.rotation.y, Math.atan2(dx, dz)) * 0.25;
    const k = 1 - Math.exp(-dt * (far > 4 ? 14 : 7));
    o.position.set(o.position.x + dx * k, o.position.y + (y - o.position.y) * k, o.position.z + dz * k);
  });
  return (
    <group ref={g} position={[it.x, it.y - 0.6, it.z]} scale={0.85}>
      <Pet3D species={it.who!.species} color={it.who!.color} stage={2 as PetStage} look={{}} isMoving={() => go.current} joy={() => (simRef.current.quest === "done" ? 1 : 0)} phase={i * 1.3} />
      <sprite ref={bubble} position-y={2.5} scale={1}>
        <spriteMaterial map={emojiTexture(it.emoji, true)} transparent />
      </sprite>
    </group>
  );
}

/** 교실 문 위의 간판. 그 방에 들어가면 펫을 가리지 않게 사라진다 */
function DoorSign({ i, z, simRef }: { i: number; z: Zone; simRef: Ref<Sim> }) {
  const g = useRef<THREE.Group>(null);
  useFrame(() => {
    const o = g.current;
    if (!o) return;
    const inside = simRef.current.b.z < z.z1 + 0.4;
    o.scale.setScalar(o.scale.x + ((inside ? 0.001 : 1) - o.scale.x) * 0.2);
    o.visible = o.scale.x > 0.05;
  });
  return (
    <group ref={g} position={z.sign}>
      <sprite position-y={0.1} scale={[2.9, 0.9, 1]} renderOrder={4}>
        <spriteMaterial map={labelTexture(z.name, ["#FFF3BF", "#FFE3E3", "#E5DBFF", "#D3F9D8", "#D0EBFF"][i % 5])} transparent />
      </sprite>
      <sprite position-y={0.95} scale={0.85} renderOrder={5}>
        <spriteMaterial map={emojiTexture(z.emoji, true)} transparent />
      </sprite>
    </group>
  );
}

/** 두 자리를 오가는 친구. 펫이 가까이 오면 멈춰 서서 바라본다 */
function KidView({ k, i, simRef }: { k: Kid; i: number; simRef: Ref<Sim> }) {
  const g = useRef<THREE.Group>(null);
  const walk = useRef({ u: 0, dir: 1, wait: i, go: false });
  useFrame((_, dt) => {
    const o = g.current;
    const s = simRef.current;
    if (!o || s.paused) return;
    const w = walk.current;
    const near = Math.hypot(s.b.x - o.position.x, s.b.z - o.position.z) < 2.2;
    w.wait = Math.max(0, w.wait - dt);
    w.go = !near && w.wait === 0;
    const dx = k.to[0] - k.from[0];
    const dz = k.to[1] - k.from[1];
    if (w.go) {
      w.u += (w.dir * k.pace * dt) / Math.hypot(dx, dz);
      if (w.u <= 0 || w.u >= 1) {
        w.u = Math.max(0, Math.min(1, w.u));
        w.dir *= -1;
        w.wait = 1.6;
      }
    }
    const want = near ? Math.atan2(s.b.x - o.position.x, s.b.z - o.position.z) : Math.atan2(dx * w.dir, dz * w.dir);
    o.rotation.y += angleTo(o.rotation.y, want) * 0.12;
    o.position.set(k.from[0] + dx * w.u, 0, k.from[1] + dz * w.u);
  });
  return (
    <group ref={g} position={[k.from[0], 0, k.from[1]]} scale={0.85}>
      <Pet3D species={k.species} color={k.color} stage={2 as PetStage} look={{}} isMoving={() => walk.current.go} joy={() => 0} phase={i * 1.7} />
    </group>
  );
}

/* ---------- 찻길 · 별 가로등 ---------- */

const CAR_COLORS = ["#FF6B6B", "#4DABF7", "#FFD43B", "#51CF66"];
const LAMP_POLE: Part[] = [["c", 0, 1.9, 0, 0.18, 3.8, 0.18, "#495057"], ["b", 0, 3.9, 0, 0.9, 1.7, 0.5, "#343A40"]];
function Road({ light, simRef }: { light: NonNullable<Stage["light"]>; simRef: Ref<Sim> }) {
  const cars = useRef<THREE.Group>(null);
  const red = useRef<(THREE.MeshBasicMaterial | null)[]>([]);
  const green = useRef<(THREE.MeshBasicMaterial | null)[]>([]);
  const bodies = useMemo(() => CAR_COLORS.map((c): Part[] => [["b", 0, 0.65, 0, 1.6, 0.8, 3.2, c], ["b", 0, 1.3, -0.1, 1.4, 0.7, 1.8, "#D0EBFF"], ["b", 0, 1.7, -0.1, 1.45, 0.12, 1.9, c], ...[-0.8, 0.8].flatMap((x) => [-1, 1].map((z): Part => ["c", x, 0.35, z, 0.7, 0.24, 0.7, "#343A40", 0, 0, Math.PI / 2])), ["s", -0.45, 0.7, 1.6, 0.34, 0.34, 0.12, "*#FFF3BF"], ["s", 0.45, 0.7, 1.6, 0.34, 0.34, 0.12, "*#FFF3BF"]]), []);
  useFrame(() => {
    const s = simRef.current;
    cars.current?.children.forEach((o, i) => {
      const c = s.cars[i];
      o.position.set(c.x, 0, light.z + (c.dir > 0 ? 0.5 : -0.5) * light.hd);
      o.rotation.y = (c.dir * Math.PI) / 2;
    });
    for (const m of red.current) m?.color.set(s.lamp.green ? "#5C2B2B" : "#FF4D4D");
    for (const m of green.current) m?.color.set(s.lamp.green ? "#4DF08A" : "#1F4D33");
  });
  return (
    <>
      <group ref={cars}>
        {bodies.map((p, i) => (
          <group key={i}>
            <Parts parts={p} />
          </group>
        ))}
      </group>
      {[-1, 1].map((side, i) => (
        <group key={side} position={[side * 4.3, 0, light.z - light.hd - 0.7]}>
          <Parts parts={LAMP_POLE} />
          <mesh position={[0, 4.28, 0.28]}>
            <circleGeometry args={[0.32, 20]} />
            <meshBasicMaterial ref={(m) => void (red.current[i] = m)} color="#FF4D4D" toneMapped={false} />
          </mesh>
          <mesh position={[0, 3.52, 0.28]}>
            <circleGeometry args={[0.32, 20]} />
            <meshBasicMaterial ref={(m) => void (green.current[i] = m)} color="#1F4D33" toneMapped={false} />
          </mesh>
        </group>
      ))}
    </>
  );
}

/** 처음 별을 찾을 때마다 등굣길 가로등이 하나씩 켜진다 */
function StarPosts({ posts }: { posts: [number, number][] }) {
  const lit = useAppStore((s) => STAR_LANDS.filter((k) => s.storySeen.includes(landKey(k))).length);
  const parts = useMemo(
    () => posts.flatMap(([x, z], i): Part[] => {
      const c = i < lit ? "*#FFE066" : "#CED4DA";
      return [["c", x, 1.5, z, 0.16, 3, 0.16, "#5F3DC4"], ["s", x, 3.2, z, 0.62, 0.62, 0.3, c], ...[0, 1, 2, 3, 4].map((k): Part => ["k", x + Math.sin(k * 1.2566) * 0.36, 3.2 + Math.cos(k * 1.2566) * 0.36, z, 0.32, 0.42, 0.2, c, 0, 0, -k * 1.2566])];
    }),
    [posts, lit],
  );
  return <Parts parts={parts} />;
}

/** 물건·인물이 가까이 가면 흩어지는 공 풀장 */
function BallPit({ pit, simRef }: { pit: Pit; simRef: Ref<Sim> }) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const balls = useRef<{ x: number; y: number; z: number; vx: number; vy: number; vz: number; f: number }[]>([]);
  useEffect(() => {
    const c = new THREE.Color();
    const r = (i: number, k: number) => Math.abs(Math.sin(i * 12.9898 + k * 78.233) * 43758.5453) % 1;
    balls.current = Array.from({ length: pit.n }, (_, i) => ({ x: pit.x + (r(i, 1) - 0.5) * 2 * pit.hw, y: 2 + r(i, 2) * 3, z: pit.z + (r(i, 3) - 0.5) * 2 * pit.hd, vx: 0, vy: 0, vz: 0, f: 0.24 + r(i, 4) * 0.4 }));
    balls.current.forEach((_, i) => mesh.current?.setColorAt(i, c.set(["#FF6B6B", "#FFD43B", "#51CF66", "#4DABF7", "#9775FA", "#FF922B"][i % 6])));
    if (mesh.current?.instanceColor) mesh.current.instanceColor.needsUpdate = true;
  }, [pit]);
  const m = useMemo(() => new THREE.Matrix4(), []);
  useFrame((_, raw) => {
    const dt = Math.min(0.04, raw);
    const b = simRef.current.b;
    const o = mesh.current;
    if (!o) return;
    balls.current.forEach((p, i) => {
      const dx = p.x - b.x;
      const dz = p.z - b.z;
      const d = Math.hypot(dx, dz) || 1;
      if (d < 0.95 && Math.abs(p.y - b.y) < 1.4) {
        const push = b.moving || !b.ground ? 5 : 1.5;
        p.vx += (dx / d) * push * dt * 12;
        p.vz += (dz / d) * push * dt * 12;
        if (p.y < p.f + 0.1 && (b.moving || !b.ground)) p.vy = 2 + (i % 5) * 0.8;
      }
      p.vy -= 14 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      if (p.y < p.f) {
        p.y = p.f;
        p.vy = p.vy < -2 ? -p.vy * 0.4 : 0;
        p.vx *= 0.9;
        p.vz *= 0.9;
      }
      if (Math.abs(p.x - pit.x) > pit.hw) p.vx = -Math.sign(p.x - pit.x) * Math.abs(p.vx) * 0.6;
      if (Math.abs(p.z - pit.z) > pit.hd) p.vz = -Math.sign(p.z - pit.z) * Math.abs(p.vz) * 0.6;
      p.x = Math.max(pit.x - pit.hw, Math.min(pit.x + pit.hw, p.x));
      p.z = Math.max(pit.z - pit.hd, Math.min(pit.z + pit.hd, p.z));
      o.setMatrixAt(i, m.makeTranslation(p.x, p.y, p.z));
    });
    o.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, pit.n]} frustumCulled={false} castShadow>
      <sphereGeometry args={[0.27, 12, 9]} />
      <meshToonMaterial gradientMap={toonGradient()} />
    </instancedMesh>
  );
}

/* ---------- 축구공·문지기 ---------- */

/** 골을 넣을 때마다 공이 이상해진다 */
const BALLS: { k: number; c: string; dot: string; stripe?: boolean }[] = [
  { k: 1, c: "#FFFFFF", dot: "#343A40" },
  { k: 2, c: "#FF6B6B", dot: "#FFFFFF" },
  { k: 1.5, c: "#40C057", dot: "#2B8A3E", stripe: true },
  { k: 1, c: "#FFD43B", dot: "#FF922B" },
  { k: 2.4, c: "#F783AC", dot: "#FFFFFF" },
];
function Soccer({ simRef, pitch: p }: { simRef: Ref<Sim>; pitch: Pitch }) {
  const keeper = p.keeper;
  const ball = useRef<THREE.Group>(null);
  const spin = useRef<THREE.Group>(null);
  const man = useRef<THREE.Group>(null);
  const [skin, setSkin] = useState(0);
  const at = useRef(0);
  const c = CHARACTERS[keeper];
  const parts = useMemo((): Part[] => {
    const b = BALLS[skin];
    const dots: [number, number, number][] = [[0, 1, 0], [0, -1, 0], [0.9, 0.2, 0.4], [-0.9, 0.2, 0.4], [0.2, 0.1, -1], [0.1, -0.2, 0.98], [0.6, -0.6, -0.5], [-0.6, 0.6, -0.55]];
    return [["s", 0, 0, 0, 0.8, 0.8, 0.8, b.c], ...(b.stripe ? [0, 1, 2, 3].map((i): Part => ["t", 0, 0, 0, 0.86, 0.86, 0.5, b.dot, 0, (i * Math.PI) / 4]) : dots.map(([x, y, z]): Part => ["s", x * 0.32, y * 0.32, z * 0.32, 0.26, 0.26, 0.26, b.dot]))];
  }, [skin]);
  useFrame((_, dt) => {
    const s = simRef.current;
    const want = (s.resetAt ? Math.max(0, s.goals - 1) : s.goals) % BALLS.length;
    if (want !== at.current) setSkin((at.current = want));
    const k = BALLS[want].k;
    const o = s.ball!;
    ball.current?.position.set(o.x, o.y + (k - 1) * 0.4, o.z);
    ball.current?.scale.setScalar(k);
    const v = Math.hypot(o.vx, o.vz);
    if (spin.current && v > 0.05) spin.current.rotateOnWorldAxis(AXIS.set(o.vz / v, 0, -o.vx / v), (v * dt) / (0.4 * k));
    if (man.current) {
      const dizzy = s.goals === 3 && !s.resetAt;
      const giant = s.goals === 4 ? 1.8 : 1.15;
      man.current.position.set(p.x + p.hw - 0.9, s.resetAt ? Math.abs(Math.sin(s.t * 9)) * 0.7 : 0, p.z + s.keeperZ);
      man.current.rotation.y = dizzy ? s.t * 7 : -Math.PI / 2;
      man.current.rotation.x = s.resetAt ? Math.sin(s.t * 8) * 0.3 : 0;
      man.current.scale.setScalar(man.current.scale.x + (giant - man.current.scale.x) * 0.08);
    }
  });
  return (
    <>
      <group ref={ball}>
        <group ref={spin}>
          <Parts parts={parts} />
        </group>
      </group>
      <group ref={man}>
        <Pet3D species={c.species} color={c.color} stage={2 as PetStage} look={castLook(keeper, localDateKey())} isMoving={() => true} />
      </group>
    </>
  );
}
const AXIS = new THREE.Vector3();

/** 관람차: 칸 여덟 개가 늘 똑바로 매달려 돈다. 타는 동안 첫 칸이 내 자리 */
function Wheel({ w, simRef }: { w: NonNullable<Stage["wheel"]>; simRef: Ref<Sim> }) {
  const cabins = useRef<THREE.Group>(null);
  const turn = useRef(0);
  const spokes = useRef<THREE.Group>(null);
  const spokeParts = useMemo(() => [-1, 1].flatMap((x): Part[] => [["t", x, 0, 0, w.r * 2, w.r * 2, 1, "#F783AC", 0, Math.PI / 2], ...[0, 1, 2, 3].map((i): Part => ["c", x, 0, 0, 0.14, w.r * 2, 0.14, "#FFFFFF", (i * Math.PI) / 4])]), [w]);
  useFrame((_, dt) => {
    const s = simRef.current;
    const a = s.seat?.thing.act;
    const riding = a?.t === "ride" && s.seat?.thing.id === "wheel";
    turn.current = riding ? ((s.t - s.seat!.at) / a.ride.dur) * Math.PI * 2 : turn.current + dt * 0.25;
    if (spokes.current) spokes.current.rotation.x = turn.current * -1;
    cabins.current?.children.forEach((o, i) => {
      const k = turn.current + (i / 8) * Math.PI * 2;
      o.position.set(0, -Math.cos(k) * w.r - 0.2, Math.sin(k) * w.r);
      o.visible = !(riding && i === 0);
    });
  });
  return (
    <group position={[w.x, w.y, w.z]}>
      <group ref={spokes}>
        <Parts parts={spokeParts} />
      </group>
      <group ref={cabins}>
        {CABINS.map((p, i) => (
          <group key={i}>
            <Parts parts={p} />
          </group>
        ))}
      </group>
    </group>
  );
}
const CABINS: Part[][] = ["#FFD43B", "#FF8787", "#69DB7C", "#74C0FC", "#B197FC", "#FFA94D", "#F783AC", "#63E6BE"].map((c) => [["c", 0, -0.1, 0, 1.5, 0.7, 1.5, c], ["k", 0, 1.3, 0, 1.8, 0.6, 1.8, c], ["c", 0.6, 0.6, 0, 0.08, 1.2, 0.08, "#FFFFFF"], ["c", -0.6, 0.6, 0, 0.08, 1.2, 0.08, "#FFFFFF"]]);

/* ---------- 바깥 꾸밈: 별·물방울·물고기·버스 밖 ---------- */

function Around({ st, simRef, reduce }: { st: Stage; simRef: Ref<Sim>; reduce: boolean }) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const kind = st.drive ? "bus" : st.mode;
  const n = kind === "sea" ? 70 : kind === "moon" ? 260 : kind === "park" ? 26 : kind === "bus" ? 34 : 0;
  const m = useMemo(() => new THREE.Object3D(), []);
  useEffect(() => {
    const c = new THREE.Color();
    for (let i = 0; i < n; i++) mesh.current?.setColorAt(i, c.set(kind === "bus" ? ["#51CF66", "#94D82D", "#FF8787", "#FFD43B"][i % 4] : kind === "moon" ? ["#FFFFFF", "#FFF3BF", "#D0EBFF"][i % 3] : "#FFFFFF"));
    if (mesh.current?.instanceColor) mesh.current.instanceColor.needsUpdate = true;
  }, [n, kind]);
  useFrame(() => {
    const o = mesh.current;
    if (!o) return;
    const s = simRef.current;
    const t = reduce ? 0 : s.t;
    const r = (i: number, k: number) => Math.abs(Math.sin(i * 12.9898 + k * 78.233) * 43758.5453) % 1;
    for (let i = 0; i < n; i++) {
      if (kind === "sea") {
        const y = (r(i, 1) * 14 + t * (0.6 + r(i, 2))) % 14;
        m.position.set((r(i, 3) - 0.5) * 44 + Math.sin(t + i) * 0.3, y, (r(i, 4) - 0.5) * 36);
        m.scale.setScalar(0.08 + r(i, 5) * 0.2);
      } else if (kind === "moon") {
        const a = r(i, 1) * 6.283;
        const e = r(i, 2) * 1.4 - 0.05;
        m.position.set(Math.cos(a) * Math.cos(e) * 85, Math.sin(e) * 85, Math.sin(a) * Math.cos(e) * 85);
        m.scale.setScalar(0.12 + r(i, 3) * 0.3 * (1 + Math.sin(t * 2 + i) * 0.4));
      } else if (kind === "park") {
        m.position.set(((r(i, 1) * 160 + t * 0.7) % 160) - 80, 17 + r(i, 2) * 9, -46 - r(i, 3) * 26 + (i % 3) * 2);
        m.scale.set(5 + r(i, 4) * 6, 2.4 + r(i, 5) * 2, 3);
      } else {
        const side = i % 2 ? 1 : -1;
        m.position.set(side * (8 + r(i, 2) * 12), 1.6, ((r(i, 1) * 70 + t * 9) % 70) - 42);
        m.scale.set(1.8 + r(i, 3) * 2, 3 + r(i, 4) * 3, 1.8 + r(i, 3) * 2);
      }
      m.updateMatrix();
      o.setMatrixAt(i, m.matrix);
    }
    o.instanceMatrix.needsUpdate = true;
  });
  return (
    <>
      {n > 0 && (
        <instancedMesh ref={mesh} args={[undefined, undefined, n]} frustumCulled={false}>
          <sphereGeometry args={[0.5, 12, 9]} />
          {kind === "bus" ? <meshToonMaterial gradientMap={toonGradient()} /> : <meshBasicMaterial transparent opacity={kind === "sea" ? 0.5 : 0.92} fog={false} />}
        </instancedMesh>
      )}
      {kind === "sea" && FISH.map((f, i) => <Fish key={i} c={f} i={i} simRef={simRef} />)}
    </>
  );
}
const FISH = ["#FF922B", "#FFD43B", "#F783AC", "#9775FA", "#FF6B6B", "#63E6BE", "#FFFFFF"];
function Fish({ c, i, simRef }: { c: string; i: number; simRef: Ref<Sim> }) {
  const g = useRef<THREE.Group>(null);
  const parts = useMemo((): Part[] => [["s", 0, 0, 0, 0.5, 0.8, 1.2, c], ["k", 0, 0, -0.75, 0.2, 0.6, 0.7, c, 1.57], ["s", 0.2, 0.12, 0.36, 0.12, 0.16, 0.16, "#343A40"], ["s", -0.2, 0.12, 0.36, 0.12, 0.16, 0.16, "#343A40"], ["b", 0, 0, 0.08, 0.52, 0.7, 0.16, "#FFFFFF"]], [c]);
  useFrame(() => {
    const t = simRef.current.t * (0.22 + i * 0.03) + i * 1.3;
    const o = g.current;
    if (!o) return;
    const R = 6 + i * 2;
    const x = Math.cos(t) * R;
    const z = Math.sin(t) * R * 0.8;
    // 펫이 다가가면 깜짝 놀라 위로
    const near = Math.max(0, 1 - Math.hypot(x - simRef.current.b.x, z - simRef.current.b.z) / 3);
    o.position.set(x, 2 + (i % 4) * 1.2 + near * 1.6, z);
    o.rotation.set(0, -t, Math.sin(simRef.current.t * 6 + i) * 0.1);
  });
  return (
    <group ref={g} scale={1.1}>
      <Parts parts={parts} shadow={false} />
    </group>
  );
}

/* ---------- 팡! 터지는 그림 ---------- */

type Bit = { x: number; y: number; z: number; vx: number; vy: number; vz: number; at: number; life: number; k: number };
const BITS = 44;
function Bursts({ simRef, burstRef }: { simRef: Ref<Sim>; burstRef: Ref<StageApi["burst"]> }) {
  const g = useRef<THREE.Group>(null);
  const bits = useRef<Bit[]>(Array.from({ length: BITS }, () => ({ x: 0, y: -99, z: 0, vx: 0, vy: 0, vz: 0, at: -99, life: 1, k: 0.6 })));
  const next = useRef(0);
  useEffect(() => {
    burstRef.current = (emoji, n = 9, big = false) => {
      const s = simRef.current;
      const list = [...emoji.matchAll(/\p{Extended_Pictographic}\uFE0F?/gu)].map((m) => m[0]);
      for (let i = 0; i < n; i++) {
        const j = next.current++ % BITS;
        const a = Math.random() * 6.283;
        const v = big ? 3 + Math.random() * 6 : 1 + Math.random() * 2.4;
        bits.current[j] = { x: s.b.x + (big ? (Math.random() - 0.5) * 8 : 0), y: s.b.y + 1.4, z: s.b.z + (big ? (Math.random() - 0.5) * 5 : 0), vx: Math.cos(a) * v, vy: (big ? 8 : 5) + Math.random() * 4, vz: Math.sin(a) * v, at: s.t + (big ? Math.random() * 1.4 : 0), life: big ? 2.6 : 1.4, k: big ? 1 : 0.6 };
        const sp = g.current?.children[j] as THREE.Sprite | undefined;
        if (sp) {
          sp.material.map = emojiTexture(list[i % list.length] ?? "✨");
          sp.material.needsUpdate = true;
        }
      }
    };
  }, [burstRef, simRef]);
  useFrame((_, dt) => {
    const t = simRef.current.t;
    g.current?.children.forEach((o, i) => {
      const b = bits.current[i];
      const age = t - b.at;
      o.visible = age > 0 && age < b.life;
      if (!o.visible) return;
      b.vy -= 9 * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.z += b.vz * dt;
      const k = b.k * Math.min(1, age * 8) * Math.min(1, (b.life - age) * 3);
      o.position.set(b.x, b.y, b.z);
      o.scale.set(k, k, 1);
    });
  });
  return (
    <group ref={g}>
      {Array.from({ length: BITS }, (_, i) => (
        <sprite key={i} visible={false}>
          <spriteMaterial map={emojiTexture("✨")} transparent depthWrite={false} />
        </sprite>
      ))}
    </group>
  );
}

/* ---------- 펫·카메라·한 프레임 ---------- */

function Hero({ simRef, bubble, round, bare }: { simRef: Ref<Sim>; bubble: boolean; /** 할 일을 이만큼 할 때까지 귀가 없다 */ bare: number; /** 말을 삼켜 배가 빵빵한지 */ round: boolean }) {
  const pet = useAppStore((s) => s.pet);
  const grown = stageFromXp(useAppStore((s) => s.xp));
  const look = usePetLook();
  const g = useRef<THREE.Group>(null);
  const tilt = useRef<THREE.Group>(null);
  const vehicle = useRef<THREE.Group>(null);
  const shade = useRef<THREE.Mesh>(null);
  const arrow = useRef<THREE.Group>(null);
  const [car, setCar] = useState<Part[] | null>(null);
  const carNow = useRef<Part[] | null>(null);
  useFrame((_, dt) => {
    const s = simRef.current;
    const o = g.current;
    if (!o) return;
    o.position.set(s.b.x, s.b.y, s.b.z);
    o.rotation.y = s.b.ry;
    // 말을 삼키면 배가 빵빵, 꺼내면(할 일을 마치면) 뿌우웅 홀쭉
    if (tilt.current && round) {
      const now = tilt.current.scale.x;
      const to = s.quest === "done" && s.st.quest.steps?.some((q) => q.play) ? 1 : 1.42;
      if (to === 1 && now > 1.4) playSfx("toot");
      const k = now + (to - now) * Math.min(1, dt * 2.2);
      tilt.current.scale.set(k, 1 + (k - 1) * 0.5, k);
    }
    const a = s.seat?.thing.act;
    const want = a?.t === "ride" ? (a.ride.vehicle ?? null) : null;
    if (want !== carNow.current) setCar((carNow.current = want));
    if (tilt.current) {
      const e = 1 - s.spin;
      // 튕기면 공중제비, 그네에서는 같이 기울기, 잘 때는 눕기
      tilt.current.rotation.x = s.mode === "swing" ? -(s.seat?.a ?? 0) : a?.t === "sit" && a.sleep ? -1.25 : s.spin > 0 && !s.b.ground ? e * e * (3 - 2 * e) * Math.PI * 2 : 0;
      tilt.current.position.y = a?.t === "sit" && a.sleep ? 0.35 : want ? 0.35 : round ? Math.max(0, tilt.current.scale.x - 1) * (1.5 + Math.sin(s.t * 2.2) * 0.4) : 0;
    }
    if (shade.current) {
      shade.current.visible = s.mode === "walk" && !s.b.ground;
      shade.current.position.y = 0.06 - s.b.y + groundBelow(s);
    }
    if (arrow.current) {
      const to = s.mode === "walk" && !s.paused ? arrowTo(s) : null;
      const d = to ? Math.hypot(to[0] - s.b.x, to[2] - s.b.z) : 0;
      arrow.current.visible = Boolean(to) && d > 3;
      if (to) {
        arrow.current.position.set(0, 2.7 + Math.sin(s.t * 5) * 0.12, 0);
        arrow.current.rotation.y = Math.atan2(to[0] - s.b.x, to[2] - s.b.z) - s.b.ry;
      }
    }
  });
  if (!pet) return null;
  return (
    <group ref={g}>
      <group ref={tilt}>
        <Pet3D species={pet.species} color={pet.color} stage={Math.max(1, grown) as PetStage} look={look} isMoving={() => simRef.current.b.moving && simRef.current.mode === "walk" && simRef.current.b.ground} joy={() => (simRef.current.mode === "ride" ? 0.5 : 0)} who="pet" earless={bare ? () => progressOf(simRef.current) < bare : undefined} />
      </group>
      <group ref={vehicle}>{car && <Parts parts={car} />}</group>
      <mesh ref={shade} rotation-x={-Math.PI / 2}>
        <circleGeometry args={[0.55, 20]} />
        <meshBasicMaterial color="#1C2B4A" transparent opacity={0.28} depthWrite={false} />
      </mesh>
      <group ref={arrow} visible={false}>
        <Parts parts={ARROW} shadow={false} />
      </group>
      {bubble && (
        <mesh position-y={1}>
          <sphereGeometry args={[1.35, 24, 18]} />
          <meshBasicMaterial color="#E3FAFC" transparent opacity={0.16} depthWrite={false} />
        </mesh>
      )}
    </group>
  );
}
const ARROW: Part[] = [["k", 0, 0, 0.3, 0.52, 0.5, 0.3, "*#FF6B6B", Math.PI / 2], ["b", 0, 0, -0.1, 0.2, 0.16, 0.42, "*#FF6B6B"]];
function groundBelow(s: Sim): number {
  let top = 0;
  for (const q of s.solids) {
    const c = solidAt(q, s.t);
    const y = q.top + c.dy;
    if (!q.ramp && y > top && y <= s.b.y + 0.1 && (q.r !== undefined ? Math.hypot(s.b.x - c.x, s.b.z - c.z) < q.r : Math.abs(s.b.x - c.x) < q.hw! && Math.abs(s.b.z - c.z) < q.hd!)) top = y;
  }
  return top;
}

type V3 = [number, number, number];
function Loop({ simRef, onEvents, apiRef, burstRef, sunRef, reduce }: { simRef: Ref<Sim>; onEvents: (e: Ev[]) => void; apiRef: Ref<StageApi | null>; burstRef: Ref<StageApi["burst"]>; sunRef: Ref<THREE.DirectionalLight | null>; reduce: boolean }) {
  const { camera, size } = useThree();
  const pos = useRef(new THREE.Vector3());
  const look = useRef(new THREE.Vector3());
  const ready = useRef(false);
  const view = useRef(0);
  const viewAt = useRef(0);
  // 아래쪽 단추·말풍선에 가리지 않게 펫을 화면 가운데보다 조금 위에 둔다
  useEffect(() => {
    const cam = camera as THREE.PerspectiveCamera;
    cam.setViewOffset(size.width, size.height, 0, size.height * 0.1, size.width, size.height);
    return () => cam.clearViewOffset();
  }, [camera, size]);
  useEffect(() => {
    const ray = new THREE.Raycaster();
    const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    const v = new THREE.Vector3();
    apiRef.current = {
      burst: (...a) => burstRef.current(...a),
      tap: (x, y) => {
        const s = simRef.current;
        // 그림 가까이를 누르면 그 물건·인물에게
        let best: string | null = null;
        let bd = 58;
        const test = (id: string, px: number, py: number, pz: number) => {
          v.set(px, py, pz).project(camera);
          if (v.z > 1) return;
          const d = Math.hypot(((v.x + 1) / 2) * size.width - x, ((1 - v.y) / 2) * size.height - y);
          if (d < bd) [bd, best] = [d, id];
        };
        for (const g of s.st.things) for (const h of [0.5, Math.min(3, (g.solid?.top ?? 1) + 0.6)]) test(g.id, g.x, (g.y ?? 0) + h, g.z);
        s.st.npcs.forEach((n, i) => {
          test(`npc:${i}`, n.x, (n.y ?? 0) + 0.8, n.z);
          if (n.float) test(`npc:${i}`, n.x, n.float + 0.8, n.z);
        });
        plane.constant = -s.b.y;
        ray.setFromCamera(new THREE.Vector2((x / size.width) * 2 - 1, 1 - (y / size.height) * 2), camera);
        const hit = ray.ray.intersectPlane(plane, v) ? ([v.x, v.z] as [number, number]) : null;
        if (best || hit) walkToSpot(s, hit ?? [s.b.x, s.b.z], best);
      },
    };
    return () => void (apiRef.current = null);
  }, [apiRef, burstRef, camera, simRef, size]);

  useFrame((_, raw) => {
    const s = simRef.current;
    const ev = tick(s, raw);
    if (ev.length) onEvents(ev);
    const tall = size.height / size.width > 1.25;
    const k = tall ? 1.14 : 0.95;
    const room = s.st.mode === "room";
    const views: V3[] = room ? [[0, 7 * k, 9.4 * k], [0, 3.2, 9.6 * k], [0, 5, 6.2], [0, 13, 1.8]] : [[0, 5.3 * k, 11.4 * k], [0, 2.6, 11 * k], [0, 6, 6], [0, 15, 2.5]].map((v) => turned(v as V3, s.st.east));
    const a = s.seat?.thing.act;
    const b = s.b;
    let off: V3;
    if (a?.t === "ride" && a.ride.chase && !reduce) off = [-Math.sin(b.ry) * 7.5, 4, -Math.cos(b.ry) * 7.5];
    else if (a?.t === "ride") off = [0, 5, 12];
    else {
      if (s.t - viewAt.current > 0.35) {
        viewAt.current = s.t;
        const open = views.findIndex((q) => !hides(s, q));
        view.current = open < 0 ? views.length - 1 : open;
      }
      off = views[view.current];
    }
    const e = ready.current ? 1 - Math.exp(-raw * (a?.t === "ride" ? 5 : 4.5)) : 1;
    ready.current = true;
    pos.current.lerp(TMP.set(b.x + off[0], b.y + off[1], b.z + off[2]), e);
    look.current.lerp(TMP.set(b.x + (s.st.east ? 2 : 0), b.y + (room ? 1.1 : 1.7), b.z - (room ? 0.6 : s.st.east ? 0 : 1)), Math.min(1, e * 1.6));
    camera.position.copy(pos.current);
    camera.lookAt(look.current);
    const sun = sunRef.current;
    if (sun) {
      sun.position.set(b.x + 6, b.y + 16, b.z + 7);
      sun.target.position.set(b.x, b.y, b.z);
      sun.target.updateMatrixWorld();
    }
  }, -1);
  return null;
}
/** 동쪽을 보는 무대에서는 카메라를 서쪽에 둔다 */
const turned = (v: V3, east?: boolean): V3 => (east ? [-v[2], v[1], v[0]] : v);
const TMP = new THREE.Vector3();

function Lights({ st, simRef, sunRef }: { st: Stage; simRef: Ref<Sim>; sunRef: Ref<THREE.DirectionalLight | null> }) {
  const sky = SKY[st.mode];
  const part = useDayPart();
  const hemi = useRef<THREE.HemisphereLight>(null);
  const night = st.mode === "room" && (part === "night" || part === "evening");
  useEffect(() => {
    setLook(sky.look);
    // 실내는 그늘도 따뜻하게
    if (st.mode === "room") LOOK.tint.value.set(night ? "#B98AD0" : "#D9A5A0");
    return () => setLook("day");
  }, [sky, st, night]);
  useFrame(() => {
    const dark = simRef.current.dark;
    const k = dark ? 0.3 : 1;
    if (hemi.current) hemi.current.intensity += (sky.hemi * k - hemi.current.intensity) * 0.1;
    if (sunRef.current) sunRef.current.intensity += (sky.sun * (dark ? 0.12 : 1) - sunRef.current.intensity) * 0.1;
  });
  return (
    <>
      <hemisphereLight ref={hemi} args={[st.mode === "room" ? "#FFF6E8" : "#FFFFFF", st.mode === "sea" ? "#7FD6F0" : "#FFE0C2", sky.hemi]} />
      <directionalLight ref={sunRef} intensity={sky.sun} color={night ? "#FFD9A8" : "#FFF8E8"} castShadow shadow-mapSize={[1024, 1024]} shadow-camera-left={-14} shadow-camera-right={14} shadow-camera-top={14} shadow-camera-bottom={-14} shadow-camera-near={1} shadow-camera-far={44} shadow-bias={-0.0006} shadow-normalBias={0.07} />
    </>
  );
}

export type StageSceneProps = { st: Stage; simRef: Ref<Sim>; apiRef: Ref<StageApi | null>; onEvents: (e: Ev[]) => void; reduce: boolean; /** 위에 다른 화면이 겹쳐 있으면 그리기를 쉰다 */ rest?: boolean };

export default function StageScene({ st, simRef, apiRef, onEvents, reduce, rest = false }: StageSceneProps) {
  const sky = SKY[st.mode];
  const burstRef = useRef<StageApi["burst"]>(() => {});
  const sunRef = useRef<THREE.DirectionalLight | null>(null);
  // 움직이지 않는 발판은 배경과 한 덩어리로
  const still = useMemo(() => [...st.decor, ...st.solids.filter((q) => q.parts && !q.move && !q.spin && !q.bounce).flatMap((q) => q.parts!.map((p): Part => [p[0], p[1] + q.x, p[2], p[3] + q.z, p[4], p[5], p[6], p[7], p[8], p[9], p[10]]))], [st]);
  const lively = useMemo(() => st.solids.filter((q) => q.parts && (q.move || q.spin || q.bounce)), [st]);
  return (
    <Canvas
      shadows
      frameloop={rest ? "never" : "always"}
      dpr={[1, 1.5]}
      camera={{ fov: 52, near: 0.3, far: 190, position: [0, 9, 20] }}
      gl={{ antialias: true, powerPreference: "high-performance" }}
      style={{ touchAction: "none" }}
      aria-hidden
      onCreated={(s) => {
        s.gl.toneMapping = THREE.NeutralToneMapping;
        s.gl.toneMappingExposure = 1.02;
        s.gl.debug.checkShaderErrors = process.env.NODE_ENV !== "production";
        if (process.env.NODE_ENV !== "production") (window as unknown as { __r3f: typeof s }).__r3f = s;
      }}
    >
      <color attach="background" args={[sky.bg]} />
      {sky.fog && <fog attach="fog" args={[sky.fog, st.mode === "sea" ? 12 : 34, st.mode === "sea" ? 46 : 110]} />}
      <Lights st={st} simRef={simRef} sunRef={sunRef} />
      <mesh rotation-x={-Math.PI / 2} position-y={-0.05} receiveShadow>
        <circleGeometry args={[130, 40]} />
        <meshToonMaterial color={st.drive ? "#A9E09A" : sky.ground} gradientMap={toonGradient()} />
      </mesh>
      {st.floors.map((f, i) => (
        <FloorMesh key={i} f={f} />
      ))}
      <Parts parts={still} />
      {lively.map((q, i) => (
        <SolidView key={i} s={q} simRef={simRef} />
      ))}
      {st.things.map((g) => (
        <ThingView key={g.id} g={g} simRef={simRef} />
      ))}
      {st.npcs.map((n, i) => (
        <NpcView key={i} n={n} i={i} simRef={simRef} />
      ))}
      <Items st={st} simRef={simRef} />
      <Buddies st={st} simRef={simRef} />
      {st.zones?.map((z, i) => (z.sign ? <DoorSign key={i} i={i} z={z} simRef={simRef} /> : null))}
      {st.kids?.map((k, i) => (
        <KidView key={i} k={k} i={i} simRef={simRef} />
      ))}
      {st.light && <Road light={st.light} simRef={simRef} />}
      {st.posts && <StarPosts posts={st.posts} />}
      {st.wheel && <Wheel w={st.wheel} simRef={simRef} />}
      {st.pit && <BallPit pit={st.pit} simRef={simRef} />}
      {st.pitch && <Soccer simRef={simRef} pitch={st.pitch} />}
      <Around st={st} simRef={simRef} reduce={reduce} />
      <Bursts simRef={simRef} burstRef={burstRef} />
      <Hero simRef={simRef} bubble={st.mode === "sea"} round={Boolean(st.air)} bare={st.bare ?? 0} />
      <Loop simRef={simRef} onEvents={onEvents} apiRef={apiRef} burstRef={burstRef} sunRef={sunRef} reduce={reduce} />
      <QualityGuard />
    </Canvas>
  );
}
