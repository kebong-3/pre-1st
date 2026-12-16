"use client";

/**
 * 펫 머리 위 작은 말풍선: 찾을 것(!)·고양이(하트)·실로폰(음표)·눈 더미(눈송이) 곁에 가면 한 번 퐁.
 * 무엇을 누르면 좋을지 글자 없이 알려 주는 표시. 상태는 매 프레임 바뀌므로 React 상태가 아니다.
 */

import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import * as THREE from "three";
import { EMPTY_EMOTE, emoteProgress, stepEmote, type Emote, type EmoteState, type EmoteTarget } from "@/lib/emote";
import { playSfx } from "@/lib/sfx";
import { PLAY, SCENERY, SNOW_SPOT } from "@/lib/village";
import { player } from "./playerState";
import { SEASON } from "./seasonNow";
import { snowmanBuilt } from "./Winter";

const BENCH = SCENERY.find((o) => o.kind === "bench");

/** 늘 그 자리에 있는 것들 */
export const FIXED_TARGETS: EmoteTarget[] = [
  ...(BENCH ? [{ key: "cat", kind: "heart" as const, pos: BENCH.pos, r: 3 }] : []),
  { key: "xylo", kind: "note", pos: PLAY.xylo, r: 3.2 },
  ...(SEASON === "winter" ? [{ key: "snow", kind: "snow" as const, pos: SNOW_SPOT, r: 2.8 }] : []),
];

let state: EmoteState = EMPTY_EMOTE;

export default function PetEmote({ targets, reduce }: { targets: EmoteTarget[]; reduce: boolean }) {
  const g = useRef<THREE.Group>(null);
  const sp = useRef<THREE.Sprite>(null);
  useFrame(({ clock }) => {
    const now = performance.now();
    if (!player.act) {
      const live = snowmanBuilt() ? targets.filter((t) => t.kind !== "snow") : targets;
      const next = stepEmote(state, player.pos, live, now);
      if (next.at !== state.at) playSfx("pop", 4);
      state = next;
    }
    const k = player.act ? -1 : emoteProgress(state, now);
    const o = g.current;
    if (!o || !sp.current) return;
    o.visible = k >= 0;
    if (k < 0 || !state.kind) return;
    // 퐁 커졌다가 둥실, 끝에 스르르
    const grow = reduce ? 1 : k < 0.15 ? Math.sin((k / 0.15) * Math.PI * 0.6) / Math.sin(Math.PI * 0.6) : 1;
    const s = 1.1 * Math.max(0.05, grow);
    sp.current.scale.set(s, s, 1);
    const m = sp.current.material;
    if (m.map !== emoteTexture(state.kind)) {
      m.map = emoteTexture(state.kind);
      m.needsUpdate = true;
    }
    m.opacity = k > 0.8 ? (1 - k) / 0.2 : 1;
    o.position.set(player.pos[0], 2.8 + (reduce ? 0 : Math.sin(clock.elapsedTime * 4) * 0.06), player.pos[1]);
  });
  return (
    <group ref={g} visible={false}>
      <sprite ref={sp} renderOrder={5}>
        <spriteMaterial transparent depthTest={false} depthWrite={false} />
      </sprite>
    </group>
  );
}

const COLOR: Record<Emote, string> = { find: "#F59F00", heart: "#F06595", note: "#7950F2", snow: "#4DABF7", ready: "#37B24D" };

const texCache = new Map<Emote, THREE.CanvasTexture>();
export function emoteTexture(kind: Emote) {
  const hit = texCache.get(kind);
  if (hit) return hit;
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  // 말풍선: 흰 동그라미 + 아래 꼬리
  g.fillStyle = "#FFFFFF";
  g.strokeStyle = COLOR[kind];
  g.lineWidth = 6;
  g.beginPath();
  g.arc(64, 56, 46, 0.62 * Math.PI, 0.38 * Math.PI);
  g.lineTo(64, 122);
  g.closePath();
  g.fill();
  g.stroke();
  g.fillStyle = COLOR[kind];
  g.strokeStyle = COLOR[kind];
  if (kind === "find") {
    g.beginPath();
    g.roundRect(55, 22, 18, 46, 9);
    g.fill();
    g.beginPath();
    g.arc(64, 82, 10, 0, Math.PI * 2);
    g.fill();
  } else if (kind === "heart") {
    g.beginPath();
    g.moveTo(64, 88);
    g.bezierCurveTo(30, 66, 30, 32, 52, 32);
    g.bezierCurveTo(60, 32, 64, 40, 64, 44);
    g.bezierCurveTo(64, 40, 68, 32, 76, 32);
    g.bezierCurveTo(98, 32, 98, 66, 64, 88);
    g.fill();
  } else if (kind === "note") {
    // 음표 두 개를 잇는 막대
    g.beginPath();
    g.ellipse(48, 78, 13, 10, -0.4, 0, Math.PI * 2);
    g.ellipse(84, 70, 13, 10, -0.4, 0, Math.PI * 2);
    g.fill();
    g.lineWidth = 7;
    g.beginPath();
    g.moveTo(59, 76);
    g.lineTo(59, 30);
    g.lineTo(95, 22);
    g.lineTo(95, 68);
    g.stroke();
  } else if (kind === "ready") {
    g.lineWidth = 13;
    g.lineCap = "round";
    g.lineJoin = "round";
    g.beginPath();
    g.moveTo(40, 58);
    g.lineTo(58, 76);
    g.lineTo(90, 38);
    g.stroke();
  } else {
    // 눈송이: 바퀴살 6개와 작은 가지
    g.lineWidth = 7;
    g.lineCap = "round";
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const ex = 64 + Math.cos(a) * 32;
      const ey = 56 + Math.sin(a) * 32;
      g.beginPath();
      g.moveTo(64, 56);
      g.lineTo(ex, ey);
      const mx = 64 + Math.cos(a) * 20;
      const my = 56 + Math.sin(a) * 20;
      for (const s of [-1, 1]) {
        g.moveTo(mx, my);
        g.lineTo(mx + Math.cos(a + s * 0.8) * 11, my + Math.sin(a + s * 0.8) * 11);
      }
      g.stroke();
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  texCache.set(kind, t);
  return t;
}
