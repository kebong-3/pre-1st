"use client";

/**
 * 숨은 개미 꼬물이: 하루에 한 곳(lib/ants.ts) 땅 위에서 작은 원을 그리며 꼬물꼬물 걷는다.
 * 톡 → 찾았다! 꼬깔이가 함께 기뻐한다(대화 창, 읽어 주기). 오늘 이미 찾았으면 다음 날 다른 곳에 숨는다는 말.
 */

import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { antFoundLine, antSpotOf, villageAntKey } from "@/lib/ants";
import { localDateKey } from "@/lib/pet";
import { playSfx } from "@/lib/sfx";
import { useAppStore } from "@/lib/store";
import { useVillageUi } from "./playerState";
import { useStoryUi } from "./storyUi";
import { Toon } from "./toon";

const BODY = "#4A3428";

function tapAnt(today: string) {
  const st = useAppStore.getState();
  const fresh = st.findAnt(villageAntKey(today));
  playSfx(fresh ? "sparkle" : "pop");
  const text = fresh ? antFoundLine(useAppStore.getState().ants.length) : "꼬물이는 오늘 벌써 찾았어! 내일은 다른 곳에 숨는대.";
  useStoryUi.getState().open({ lines: [{ who: "kkokkal", text }] });
}

export default function Ant({ reduce }: { reduce: boolean }) {
  const today = useMemo(() => localDateKey(), []);
  const spot = useMemo(() => antSpotOf(today), [today]);
  const found = useAppStore((s) => s.ants.includes(villageAntKey(today)));
  const walker = useRef<THREE.Group>(null);
  const legs = useRef<THREE.Group>(null);
  const hopAt = useRef(-1);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const w = walker.current;
    if (!w) return;
    if (!reduce) {
      // 작은 원을 따라 꼬물꼬물(가끔 멈춰 두리번)
      const a = t * 0.7;
      const pause = Math.sin(t * 0.5) > 0.75;
      if (!pause) {
        w.position.set(Math.cos(a) * 0.45, 0, Math.sin(a) * 0.45);
        w.rotation.y = -a;
      } else w.rotation.y += Math.sin(t * 6) * 0.02;
      if (legs.current) legs.current.rotation.x = pause ? 0 : Math.sin(t * 22) * 0.25;
    }
    const k = hopAt.current > 0 ? (performance.now() - hopAt.current) / 600 : 1;
    w.position.y = k < 1 ? Math.sin(k * Math.PI) * 0.5 : 0;
  });

  const onTap = (e: ThreeEvent<MouseEvent>) => {
    if (e.delta > 12) return;
    e.stopPropagation();
    useVillageUi.getState().markWalked();
    hopAt.current = performance.now();
    tapAnt(today);
  };

  return (
    <group position={[spot[0], 0, spot[1]]}>
      {/* 작은 개미라도 누르기 쉽게 넓은 터치 영역 */}
      <mesh position={[0, 0.4, 0]} visible={false} onClick={onTap}>
        <sphereGeometry args={[1.1, 10, 8]} />
        <meshBasicMaterial />
      </mesh>
      <group ref={walker} scale={1.25}>
        {/* 몸: 머리·가슴·배(앞이 +x 방향) */}
        <mesh castShadow position={[0.17, 0.16, 0]}>
          <sphereGeometry args={[0.085, 12, 10]} />
          <Toon color={BODY} />
        </mesh>
        <mesh position={[0.04, 0.14, 0]} scale={[1.2, 0.85, 0.85]}>
          <sphereGeometry args={[0.06, 10, 8]} />
          <Toon color={BODY} />
        </mesh>
        <mesh castShadow position={[-0.12, 0.15, 0]} scale={[1.3, 1, 1]}>
          <sphereGeometry args={[0.095, 12, 10]} />
          <Toon color={BODY} />
        </mesh>
        {/* 반짝 눈 */}
        {[-1, 1].map((s) => (
          <mesh key={s} position={[0.235, 0.185, s * 0.04]}>
            <sphereGeometry args={[0.022, 8, 6]} />
            <meshBasicMaterial color="#ffffff" />
          </mesh>
        ))}
        {/* 더듬이 */}
        {[-1, 1].map((s) => (
          <mesh key={s} position={[0.24, 0.27, s * 0.04]} rotation={[s * 0.5, 0, -0.6]}>
            <cylinderGeometry args={[0.008, 0.008, 0.14, 4]} />
            <Toon color={BODY} />
          </mesh>
        ))}
        {/* 다리 여섯 */}
        <group ref={legs} position={[0.04, 0.1, 0]}>
          {[-0.06, 0, 0.06].flatMap((x) =>
            [-1, 1].map((s) => (
              <mesh key={`${x}${s}`} position={[x, -0.04, s * 0.07]} rotation={[s * 0.9, 0, 0]}>
                <cylinderGeometry args={[0.008, 0.008, 0.14, 4]} />
                <Toon color={BODY} />
              </mesh>
            )),
          )}
        </group>
        {/* 찾은 날엔 머리 위에 작은 하트 */}
        {found && (
          <mesh position={[0.1, 0.45, 0]}>
            <sphereGeometry args={[0.05, 8, 6]} />
            <meshBasicMaterial color="#FF6B8B" />
          </mesh>
        )}
      </group>
    </group>
  );
}
