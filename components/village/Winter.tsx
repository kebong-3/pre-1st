"use client";

/**
 * 광장 옆 눈사람 자리.
 * 겨울: 반짝이는 눈 더미를 톡 → 펫이 가서 → 눈덩이 하나씩(큰 몸 → 가운데 → 머리·당근 코·모자) → 완성 축하.
 * 다른 계절: 꽃 화분(계절 색)만 놓여 있다.
 * 눈사람은 마을을 떠났다 와도(같은 날) 그대로 있다.
 */

import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { localDateKey } from "@/lib/pet";
import { snowmanTap, SNOWMAN_PARTS } from "@/lib/season";
import { playSfx } from "@/lib/sfx";
import { speak } from "@/lib/tts";
import { dist, findPath, SNOW_SPOT, SNOW_STAND } from "@/lib/village";
import { useNatureUi } from "./natureUi";
import { player, useVillageUi, walkTo } from "./playerState";
import { PAL, SEASON } from "./seasonNow";
import { Toon } from "./toon";

/** 오늘의 눈사람(React 상태 아님: 매 프레임 읽는다) */
const snow = { day: "", stage: 0, popAt: -1, hello: 0, doneAt: -1 };

/** 오늘 눈사람을 다 만들었는지(펫 말풍선이 눈 더미를 가리키지 않게) */
export function snowmanBuilt() {
  return snow.day === localDateKey() && snow.stage >= SNOWMAN_PARTS;
}

function tapSnow() {
  if (player.act || useNatureUi.getState().busy) return;
  const today = localDateKey();
  if (snow.day !== today) Object.assign(snow, { day: today, stage: 0, popAt: -1, doneAt: -1 });
  playSfx("tick");
  const act = () => {
    if (dist(player.pos, SNOW_STAND) > 1.3) return;
    player.ry = Math.atan2(SNOW_SPOT[0] - player.pos[0], SNOW_SPOT[1] - player.pos[1]);
    const r = snowmanTap(snow.stage, snow.hello);
    const now = performance.now();
    if (r.done && !r.built) {
      snow.hello++;
      snow.popAt = now;
      playSfx("boing");
    } else {
      snow.stage = r.stage;
      snow.popAt = now;
      playSfx(r.built ? "song" : "pop");
      if (r.built) snow.doneAt = now;
    }
    speak(r.line);
  };
  if (dist(player.pos, SNOW_STAND) < 0.6) act();
  else walkTo(findPath(player.pos, SNOW_STAND), act);
}

const SNOW_TAP = (e: ThreeEvent<MouseEvent>) => {
  if (e.delta > 12) return;
  e.stopPropagation();
  useVillageUi.getState().markWalked();
  useVillageUi.getState().setNear(null);
  tapSnow();
};

export default function Winter({ reduce }: { reduce: boolean }) {
  return SEASON === "winter" ? <Snowman reduce={reduce} /> : <FlowerPot />;
}

const SNOWY = "#FBFDFF";

function Snowman({ reduce }: { reduce: boolean }) {
  const parts = useRef<(THREE.Group | null)[]>([]);
  const pile = useRef<THREE.Group>(null);
  const whole = useRef<THREE.Group>(null);
  const sparkle = useRef<THREE.Group>(null);
  const sparks = useMemo(() => Array.from({ length: 10 }, (_, i) => (i / 10) * Math.PI * 2), []);
  useFrame(({ clock }) => {
    const today = localDateKey();
    const stage = snow.day === today ? snow.stage : 0;
    const now = performance.now();
    const k = (now - snow.popAt) / 450;
    parts.current.forEach((g, i) => {
      if (!g) return;
      g.visible = i < stage;
      // 방금 올린 덩이는 퐁 하고 커진다
      const pop = i === stage - 1 && k >= 0 && k < 1 && !reduce ? 1 - Math.pow(1 - k, 3) : 1;
      g.scale.setScalar(Math.max(0.05, pop));
    });
    if (pile.current) {
      pile.current.visible = stage < SNOWMAN_PARTS;
      pile.current.scale.setScalar(1 - stage * 0.22);
    }
    if (whole.current) {
      // 다 만든 뒤 톡 하면 흔들 인사
      const w = stage >= SNOWMAN_PARTS && k >= 0 && k < 1.6 && !reduce ? Math.sin(k * Math.PI * 3) * 0.12 * (1 - k / 1.6) : 0;
      whole.current.rotation.z = w;
    }
    if (sparkle.current) {
      const d = (now - snow.doneAt) / 1400;
      const on = snow.doneAt > 0 && d >= 0 && d < 1 && !reduce;
      sparkle.current.visible = on;
      if (on)
        sparkle.current.children.forEach((c, i) => {
          const a = sparks[i] + d * 2;
          c.position.set(Math.cos(a) * (0.8 + d * 1.6), 1 + d * 2.2 - d * d * 1.6, Math.sin(a) * (0.8 + d * 1.6));
        });
    }
    if (pile.current && !reduce) pile.current.children[1]?.rotateY(0.02 + Math.sin(clock.elapsedTime) * 0.001);
  });
  const [x, z] = SNOW_SPOT;
  return (
    <group position={[x, 0, z]}>
      {/* 눈 더미(아직 남은 눈) + 반짝 */}
      <group ref={pile}>
        <mesh position={[0.9, 0.05, 0.4]} scale={[1, 0.45, 0.8]} castShadow receiveShadow>
          <sphereGeometry args={[0.7, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <Toon color={SNOWY} />
        </mesh>
        <mesh position={[0.9, 0.55, 0.4]}>
          <octahedronGeometry args={[0.13, 0]} />
          <meshBasicMaterial color="#A5D8FF" />
        </mesh>
      </group>
      <group ref={whole}>
        {/* 몸 */}
        <group ref={(el) => void (parts.current[0] = el)} visible={false}>
          <mesh position={[0, 0.55, 0]} castShadow>
            <sphereGeometry args={[0.6, 18, 14]} />
            <Toon color={SNOWY} />
          </mesh>
        </group>
        {/* 가운데 + 단추 + 목도리 */}
        <group ref={(el) => void (parts.current[1] = el)} visible={false}>
          <mesh position={[0, 1.35, 0]} castShadow>
            <sphereGeometry args={[0.45, 16, 12]} />
            <Toon color={SNOWY} />
          </mesh>
          {[1.2, 1.42].map((y) => (
            <mesh key={y} position={[0, y, 0.43]} scale={0.055}>
              <sphereGeometry args={[1, 8, 6]} />
              <Toon color="#343A40" />
            </mesh>
          ))}
          <mesh position={[0, 1.68, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.33, 0.08, 8, 20]} />
            <Toon color="#FF6B6B" />
          </mesh>
          <mesh position={[0.18, 1.5, 0.3]} rotation={[0.3, 0, -0.2]}>
            <boxGeometry args={[0.14, 0.3, 0.06]} />
            <Toon color="#FF6B6B" />
          </mesh>
          {/* 나뭇가지 팔 */}
          {[-1, 1].map((sd) => (
            <mesh key={sd} position={[sd * 0.62, 1.48, 0]} rotation={[0, 0, sd * -1.0]}>
              <cylinderGeometry args={[0.025, 0.035, 0.6, 5]} />
              <Toon color="#8B5E3C" />
            </mesh>
          ))}
        </group>
        {/* 머리 + 눈 + 당근 코 + 모자 */}
        <group ref={(el) => void (parts.current[2] = el)} visible={false}>
          <mesh position={[0, 2.02, 0]} castShadow>
            <sphereGeometry args={[0.34, 16, 12]} />
            <Toon color={SNOWY} />
          </mesh>
          {[-1, 1].map((sd) => (
            <mesh key={sd} position={[sd * 0.11, 2.1, 0.3]} scale={0.045}>
              <sphereGeometry args={[1, 8, 6]} />
              <meshBasicMaterial color="#212529" />
            </mesh>
          ))}
          <mesh position={[0, 2.0, 0.42]} rotation={[Math.PI / 2, 0, 0]}>
            <coneGeometry args={[0.06, 0.26, 8]} />
            <Toon color="#FF922B" />
          </mesh>
          <mesh position={[0, 2.34, 0]}>
            <cylinderGeometry args={[0.36, 0.36, 0.05, 16]} />
            <Toon color="#4DABF7" />
          </mesh>
          <mesh position={[0, 2.5, 0]}>
            <cylinderGeometry args={[0.22, 0.25, 0.3, 16]} />
            <Toon color="#4DABF7" />
          </mesh>
        </group>
      </group>
      <group ref={sparkle} visible={false}>
        {sparks.map((a) => (
          <mesh key={a}>
            <octahedronGeometry args={[0.09, 0]} />
            <meshBasicMaterial color="#D0EBFF" />
          </mesh>
        ))}
      </group>
      {/* 넓은 터치 영역 */}
      <mesh position={[0.3, 1.1, 0.2]} onClick={SNOW_TAP}>
        <cylinderGeometry args={[1.3, 1.3, 2.4, 10]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
      </mesh>
    </group>
  );
}

/** 봄·여름·가을: 계절 색 꽃 화분 */
function FlowerPot() {
  const [x, z] = SNOW_SPOT;
  const cols = PAL.leaves;
  return (
    <group position={[x, 0, z]}>
      <mesh position={[0, 0.3, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.55, 0.42, 0.6, 14]} />
        <Toon color="#E8A87C" />
      </mesh>
      <mesh position={[0, 0.62, 0]}>
        <cylinderGeometry args={[0.5, 0.5, 0.06, 14]} />
        <Toon color="#8B5E3C" />
      </mesh>
      {[0, 1, 2, 3, 4].map((i) => {
        const a = (i / 5) * Math.PI * 2;
        return (
          <mesh key={i} position={[Math.cos(a) * 0.25, 0.85 + (i % 2) * 0.12, Math.sin(a) * 0.25]} castShadow>
            <sphereGeometry args={[0.16, 10, 8]} />
            <Toon color={i % 2 ? "#FF8FB1" : SEASON === "autumn" ? cols[i % cols.length] : "#FFD43B"} />
          </mesh>
        );
      })}
    </group>
  );
}
