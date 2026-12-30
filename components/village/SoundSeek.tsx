"use client";

/** 톡톡이와 소리 찾기 3D: 졸졸 따라다니는 아기 새, 보이지 않는 것의 소리, 찾으면 뿅 나타나는 모습 */

import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import * as THREE from "three";
import { playSfx, playSfxAt } from "@/lib/sfx";
import { hearAt, SOUND_REACH } from "@/lib/sound-seek";
import { isSpeaking } from "@/lib/tts";
import { dist, groundY, type Vec2 } from "@/lib/village";
import { player } from "./playerState";
import { chickSay, useSoundUi, useToktok } from "./soundUi";
import { labelTexture, Toon } from "./toon";

export default function SoundSeek({ reduce }: { reduce: boolean }) {
  const awake = useToktok();
  const on = useSoundUi((s) => s.on);
  useEffect(() => () => useSoundUi.getState().stop(), []);
  if (!awake) return null;
  return (
    <>
      <Chick reduce={reduce} />
      {on && <Things reduce={reduce} />}
    </>
  );
}

const CHIRPS = ["삐약!", "톡톡! 나야, 톡톡이!", "삐약, 안녕!", "같이 가!"];

function Chick({ reduce }: { reduce: boolean }) {
  const g = useRef<THREE.Group>(null);
  const wing = useRef<THREE.Group>(null);
  const st = useRef({ n: 0, hop: -9, ready: false });
  useFrame(({ clock }, raw) => {
    const o = g.current;
    if (!o) return;
    const dt = Math.min(raw, 0.05);
    const t = clock.elapsedTime;
    const ui = useSoundUi.getState();
    const goal = ui.on && !ui.won ? ui.list[ui.n]?.pos : undefined;
    const lead = goal && performance.now() < ui.leadUntil;
    // 평소에는 펫의 왼쪽 뒤, 길을 알려 줄 때는 네 걸음 앞에서 날갯짓
    let to: Vec2 = [player.pos[0] - Math.sin(player.ry) * 1.5 - Math.cos(player.ry) * 0.9, player.pos[1] - Math.cos(player.ry) * 1.5 + Math.sin(player.ry) * 0.9];
    if (lead) {
      const d = dist(player.pos, goal) || 1;
      const k = Math.min(d, 4) / d;
      to = [player.pos[0] + (goal[0] - player.pos[0]) * k, player.pos[1] + (goal[1] - player.pos[1]) * k];
    }
    if (!st.current.ready || dist([o.position.x, o.position.z], to) > 14) {
      st.current.ready = true;
      o.position.set(to[0], 0, to[1]);
    }
    const dx = to[0] - o.position.x;
    const dz = to[1] - o.position.z;
    const far = Math.hypot(dx, dz);
    const moving = far > 0.25;
    if (moving) {
      const v = Math.min(1, dt * (lead ? 4 : 3));
      o.position.x += dx * v;
      o.position.z += dz * v;
      o.rotation.y = Math.atan2(dx, dz);
    }
    const e = t - st.current.hop;
    const hop = e < 0.6 ? Math.sin((e / 0.6) * Math.PI) * 1.1 : 0;
    const up = lead ? 1.3 + Math.sin(t * 6) * 0.15 : moving && !reduce ? Math.abs(Math.sin(t * 11)) * 0.22 : 0;
    o.position.y += (groundY([o.position.x, o.position.z]) + up + hop - o.position.y) * Math.min(1, dt * 14);
    if (wing.current) wing.current.scale.x = lead || hop ? 1 + Math.abs(Math.sin(t * 22)) * 0.5 : 1;
    if (st.current.n < 0) {
      st.current.n = -st.current.n;
      st.current.hop = t;
    }
  });
  const tap = (e: ThreeEvent<MouseEvent>) => {
    if (e.delta > 12) return;
    e.stopPropagation();
    playSfx("squeak", 6);
    const n = Math.abs(st.current.n) + 1;
    st.current.n = -n;
    chickSay(CHIRPS[n % CHIRPS.length]);
  };
  return (
    <group ref={g} onClick={tap}>
      <mesh position-y={0.42} castShadow>
        <sphereGeometry args={[0.36, 16, 12]} />
        <Toon color="#FFE066" />
      </mesh>
      <group ref={wing} position-y={0.42}>
        {[-1, 1].map((s) => (
          <mesh key={s} position={[s * 0.36, 0, 0]} scale={[0.35, 0.8, 0.9]}>
            <sphereGeometry args={[0.2, 10, 8]} />
            <Toon color="#FFD43B" />
          </mesh>
        ))}
      </group>
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh position={[s * 0.14, 0.52, 0.3]}>
            <sphereGeometry args={[0.05, 8, 6]} />
            <meshBasicMaterial color="#2B2140" />
          </mesh>
          <mesh position={[s * 0.12, 0.06, 0.06]}>
            <boxGeometry args={[0.1, 0.06, 0.2]} />
            <Toon color="#FF922B" />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 0.43, 0.38]} rotation-x={Math.PI / 2}>
        <coneGeometry args={[0.07, 0.16, 8]} />
        <Toon color="#FF922B" />
      </mesh>
      {/* 껍데기 모자 */}
      <mesh position-y={0.62}>
        <sphereGeometry args={[0.3, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <Toon color="#FFF9DB" />
      </mesh>
      <mesh position={[0, 0.45, 0]} visible={false}>
        <sphereGeometry args={[0.9, 8, 6]} />
        <meshBasicMaterial />
      </mesh>
    </group>
  );
}

function Things({ reduce }: { reduce: boolean }) {
  const list = useSoundUi((s) => s.list);
  const n = useSoundUi((s) => s.n);
  const just = useSoundUi((s) => s.just);
  const next = useRef(0);
  const beat = useRef(0);
  useFrame(() => {
    const ui = useSoundUi.getState();
    const it = ui.list[ui.n];
    if (!it || ui.won || ui.just) return;
    if (dist(player.pos, it.pos) < SOUND_REACH) return ui.find();
    const now = performance.now();
    // 말하는 동안에는 소리를 쉰다(겹치면 둘 다 안 들린다)
    if (now < next.current || isSpeaking()) return;
    const h = hearAt(player.pos, it.pos);
    playSfxAt(it.sfx, h.gain, h.pan, beat.current++ % 3);
    ui.setHeard(h.near, h.pan);
    next.current = now + h.gap;
  });
  return (
    <>
      {list.map((it, i) => (i < n || it === just ? <Shown key={it.id} emoji={it.emoji} pos={it.pos} reduce={reduce} /> : null))}
    </>
  );
}

/** 찾은 것: 땅에서 뿅 튀어나와 통통 */
function Shown({ emoji, pos, reduce }: { emoji: string; pos: Vec2; reduce: boolean }) {
  const s = useRef<THREE.Sprite>(null);
  const t0 = useRef(-1);
  useFrame(({ clock }) => {
    if (!s.current) return;
    if (t0.current < 0) t0.current = clock.elapsedTime;
    const e = clock.elapsedTime - t0.current;
    const pop = Math.min(1, e * 3);
    const k = reduce ? 1 : pop * (1 + Math.exp(-e * 3) * Math.sin(e * 14) * 0.4);
    s.current.scale.set(4.4 * k, 1.38 * k, 1);
    s.current.position.y = groundY(pos) + 3.4 + (reduce ? 0 : Math.abs(Math.sin(e * 5)) * 0.8 * Math.exp(-e * 0.5));
  });
  return (
    <sprite ref={s} position={[pos[0], 3.4, pos[1]]} scale={0.01} renderOrder={6}>
      <spriteMaterial map={labelTexture(`${emoji} 찾았다!`, "#FFF3BF")} transparent depthTest={false} />
    </sprite>
  );
}
