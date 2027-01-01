"use client";

import { hasEars } from "@/components/game/earless";
import { useFrame } from "@react-three/fiber";
import { useContext, useRef, type ReactNode } from "react";
import * as THREE from "three";
import type { PetLook } from "@/lib/decor";
import { PALETTES, type PetColor, type Stage } from "@/lib/pet";
import type { Species } from "@/lib/species";
import { talkLevel } from "@/lib/tts";
import { bake, bakedMaterial, type Baked } from "./bake";
import { INK_LINE } from "./outline";
import { SelfGlow, Toon } from "./toon";

const INK = "#3B2F5C";
const noRaycast = () => {};
const GOLD = "#FFC93C";
const BAG: Record<string, string> = { dots: "#4DABF7", stripes: "#FF922B", stars: "#845EF7", hearts: "#F06595", rainbow: "#FF6B6B" };

export type Pet3DProps = {
  /** 여러 마리가 같은 박자로 움직이지 않게 */
  phase?: number;
  species: Species;
  color: PetColor;
  stage: Stage;
  look?: PetLook;
  /** 걷는 중인지(매 프레임 읽음) */
  isMoving?: () => boolean;
  /** 기뻐서 폴짝(매 프레임 읽음, 0~1) */
  joy?: () => number;
  /** 누구인지: 이 인물의 목소리가 나는 동안 말하듯 들썩인다 */
  who?: string;
  /** 귀가 산책 나갔는지(매 프레임 읽음). 주면 귀를 따로 굽는다 */
  earless?: () => boolean;
  /** 발마다 신길 것(왼발 -1, 오른발 1). 발과 같이 움직인다 */
  shoe?: (side: -1 | 1) => ReactNode;
};

type Pieces = { body: Baked | null; eyes: Baked | null; smile: Baked | null; tail: Baked | null; foot: Baked | null; ears: Baked | null };
const pieceCache = new Map<string, Pieces>();

/** 따로 움직이는 네 부분(몸·눈·꼬리·발)을 저마다 한 덩어리로 굽는다. 같은 모습이면 다 같이 쓴다 */
function petPieces(species: Species, color: PetColor, stage: Stage, look?: PetLook, split = false): Pieces {
  const key = JSON.stringify([species, color, stage, look ?? null, split]);
  let got = pieceCache.get(key);
  if (!got) {
    const p = PALETTES[color];
    got =
      stage === 0
        ? { body: bake(eggShape(p), p.light), eyes: null, smile: null, tail: null, foot: null, ears: null }
        : {
            body: bake(bodyShape(species, stage, look, p, split), p.base),
            eyes: bake(eyeShape()),
            smile: bake(smileShape()),
            tail: bake(<Tail species={species} stage={stage} p={p} />),
            foot: bake(footShape(species, p)),
            ears: split ? bake(<Ears species={species} stage={stage} p={p} covered={coversHead(look, stage)} />) : null,
          };
    pieceCache.set(key, got);
  }
  return got;
}

/** 구운 조각 하나 + 외곽선. 그림자는 몸만 */
function Piece({ of, shadow = false }: { of: Baked | null; shadow?: boolean }) {
  const glow = useContext(SelfGlow);
  if (!of) return null;
  return (
    <>
      <mesh geometry={of.solid} material={bakedMaterial(glow)} castShadow={shadow} />
      {of.line && <mesh geometry={of.line} material={INK_LINE} raycast={noRaycast} />}
    </>
  );
}

/** 3D 펫: 2D 펫과 같은 동물·색·꾸미기를 둥근 기본 도형으로 조립 */
function Pet3DBody({ species, color, stage, look, isMoving, joy, who, phase = 0, earless, shoe }: Pet3DProps) {
  const body = useRef<THREE.Group>(null);
  const footL = useRef<THREE.Group>(null);
  const footR = useRef<THREE.Group>(null);
  const eyes = useRef<THREE.Group>(null);
  const smile = useRef<THREE.Group>(null);
  const said = useRef(0);
  const tail = useRef<THREE.Group>(null);
  const pieces = petPieces(species, color, stage, look, Boolean(earless) && hasEars(species));
  const ears = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime + phase;
    const moving = isMoving?.() ?? false;
    const j = joy?.() ?? 0;
    // 말하는 동안: 소리에 맞춰 통통
    said.current += ((who ? talkLevel(who) : 0) - said.current) * 0.4;
    const say = said.current;
    if (body.current) {
      const hop = moving ? Math.abs(Math.sin(t * 9)) * 0.16 : Math.sin(t * 2) * 0.02;
      body.current.position.y = hop + j * Math.abs(Math.sin(t * 12)) * 0.35;
      const squash = moving ? 1 - Math.abs(Math.cos(t * 9)) * 0.06 : 1 + Math.sin(t * 2) * 0.015 + say * 0.13;
      body.current.scale.set(1 / Math.sqrt(squash), squash, 1 / Math.sqrt(squash));
      body.current.rotation.z = moving ? Math.sin(t * 9) * 0.06 : say > 0.02 ? Math.sin(t * 5) * 0.05 * Math.min(1, say * 3) : 0;
    }
    if (footL.current && footR.current) {
      const s = moving ? Math.sin(t * 9) * 0.12 : 0;
      footL.current.position.z = 0.12 + s;
      footR.current.position.z = 0.12 - s;
    }
    if (eyes.current) {
      // 3.5초마다 깜빡
      const blink = (t % 3.5) < 0.12;
      eyes.current.scale.y = blink ? 0.15 : 1;
      // 기쁠 때는 웃는 눈(^^)
      eyes.current.visible = j < 0.3;
      if (smile.current) smile.current.visible = j >= 0.3;
    }
    if (ears.current && earless) {
      const k = ears.current.scale.x + ((earless() ? 0 : 1) - ears.current.scale.x) * 0.16;
      ears.current.scale.setScalar(k);
      ears.current.visible = k > 0.04;
    }
    if (tail.current) tail.current.rotation.y = Math.sin(t * (species === "puppy" ? 14 : 3)) * (species === "puppy" ? 0.5 : 0.25);
  });

  const scale = stage === 1 ? 0.8 : stage === 2 ? 0.9 : 1;
  return (
    <group scale={scale}>
      <group ref={body}>
        <Piece of={pieces.body} shadow />
        {pieces.ears && (
          <group ref={ears} position={[0, 0.62, 0]}>
            <group position={[0, -0.62, 0]}>
              <Piece of={pieces.ears} />
            </group>
          </group>
        )}
        <group ref={eyes} position={[0, 0.74, 0.47]}>
          <Piece of={pieces.eyes} />
        </group>
        <group ref={smile} position={[0, 0.74, 0.47]} visible={false}>
          <Piece of={pieces.smile} />
        </group>
        <group ref={tail} position={[0, 0.42, -0.48]}>
          <Piece of={pieces.tail} />
        </group>
      </group>
      <group ref={footL} position={[-0.22, 0.08, 0.12]}>
        <Piece of={pieces.foot} />
        {shoe?.(-1)}
      </group>
      <group ref={footR} position={[0.22, 0.08, 0.12]}>
        <Piece of={pieces.foot} />
        {shoe?.(1)}
      </group>
    </group>
  );
}

function eggShape(p: Pal) {
  return (
    <>
          <mesh castShadow position={[0, 0.62, 0]} scale={[0.8, 1, 0.8]}>
            <sphereGeometry args={[0.6, 32, 24]} />
            <Toon color={p.light} />
          </mesh>
          {[
            [0.25, 0.75, 0.38],
            [-0.2, 0.5, 0.42],
            [0.05, 1.02, 0.3],
          ].map(([x, y, z], i) => (
            <mesh key={i} position={[x, y, z]} scale={[1, 1, 0.4]}>
              <sphereGeometry args={[0.09, 12, 8]} />
              <Toon color={p.eggSpot} />
            </mesh>
          ))}
    </>
  );
}

function eyeShape() {
  return (
    <>
          {[-0.19, 0.19].map((x) => (
            <group key={x} position={[x, 0, 0]}>
              <mesh>
                <sphereGeometry args={[0.075, 16, 12]} />
                <meshBasicMaterial color={INK} />
              </mesh>
              <mesh position={[0.025, 0.03, 0.06]}>
                <sphereGeometry args={[0.026, 8, 6]} />
                <meshBasicMaterial color="#ffffff" />
              </mesh>
            </group>
          ))}
    </>
  );
}

/** 웃는 눈: 위로 볼록한 반달 두 개 */
function smileShape() {
  return (
    <>
          {[-0.19, 0.19].map((x) => (
            <mesh key={x} position={[x, -0.03, 0.03]}>
              <torusGeometry args={[0.075, 0.021, 8, 14, Math.PI]} />
              <meshBasicMaterial color={INK} />
            </mesh>
          ))}
    </>
  );
}

function footShape(species: Species, p: Pal) {
  return (
    <mesh scale={[1, 0.55, 1.25]}>
      <sphereGeometry args={[0.15, 12, 10]} />
      <Toon color={species === "chick" || species === "penguin" ? "#FFA94D" : p.dark} />
    </mesh>
  );
}

/** 귀를 덮는 모자를 썼는지 */
function coversHead(look: PetLook | undefined, stage: Stage): boolean {
  const shape = look?.hat?.shape;
  return (Boolean(look?.hat) || stage >= 3) && ["cap", "beanie", "straw", "crown", "detective", "chef", "nurse", "nightcap", undefined].includes(shape);
}

function bodyShape(species: Species, stage: Stage, look: PetLook | undefined, p: Pal, split = false) {
  const hasHat = Boolean(look?.hat) || stage >= 3;
  const hat = look?.hat ?? { shape: "cap" as const, top: "#FFD43B", rim: "#FFB000" };
  const covers = coversHead(look, stage);
  const hasBag = Boolean(look?.bag) || stage >= 3;
  const headTop = 1.14;

  return (
    <>
        {/* 몸 */}
        <mesh castShadow position={[0, 0.62, 0]} scale={[1, 0.95, 0.92]}>
          <sphereGeometry args={[0.55, 32, 24]} />
          <Toon color={p.base} />
        </mesh>
        <mesh position={[0, 0.5, 0.3]} scale={[1, 1, 0.55]}>
          <sphereGeometry args={[0.36, 24, 16]} />
          <Toon color={p.belly} />
        </mesh>

        {/* 얼굴 */}
        {[-0.33, 0.33].map((x) => (
          <mesh key={x} position={[x, 0.6, 0.39]} scale={[1, 0.6, 0.35]}>
            <sphereGeometry args={[0.09, 12, 8]} />
            <meshBasicMaterial color={p.cheek} transparent opacity={0.85} />
          </mesh>
        ))}
        {species === "chick" || species === "penguin" ? (
          <mesh position={[0, 0.62, 0.56]} rotation={[Math.PI / 2, 0, 0]}>
            <coneGeometry args={[0.08, 0.16, 12]} />
            <Toon color="#FFA94D" />
          </mesh>
        ) : (
          <mesh position={[0, 0.62, 0.515]} rotation={[0, 0, Math.PI]}>
            <torusGeometry args={[0.05, 0.016, 6, 16, Math.PI]} />
            <meshBasicMaterial color={INK} />
          </mesh>
        )}
        {species === "tiger" && (
          <>
            {/* 이마 줄무늬 셋 + 옆구리 줄무늬 */}
            {[-0.13, 0, 0.13].map((x) => (
              <mesh key={x} position={[x, 0.98, 0.33]} rotation={[-0.75, 0, -x * 1.6]} scale={[0.32, 1, 0.32]}>
                <capsuleGeometry args={[0.035, 0.12, 4, 8]} />
                <Toon color={p.dark} />
              </mesh>
            ))}
            {[-1, 1].map((s) =>
              [0.72, 0.52].map((y) => (
                <mesh key={`${s}${y}`} position={[s * 0.52, y, 0.08]} rotation={[0.2, 0, s * 1.2]} scale={[0.4, 1, 0.4]}>
                  <capsuleGeometry args={[0.04, 0.16, 4, 8]} />
                  <Toon color={p.dark} />
                </mesh>
              )),
            )}
          </>
        )}
        {(species === "cat" || species === "tiger") &&
          [-1, 1].map((s) =>
            [0.64, 0.6].map((y, i) => (
              <mesh key={`${s}${i}`} position={[s * 0.33, y, 0.42]} rotation={[0, 0, s * (i ? -0.15 : 0.15)]}>
                <boxGeometry args={[0.18, 0.012, 0.012]} />
                <meshBasicMaterial color={INK} />
              </mesh>
            )),
          )}
        {species === "puppy" && stage >= 2 && (
          <mesh position={[0.19, 0.76, 0.43]} scale={[1, 1, 0.3]}>
            <sphereGeometry args={[0.15, 12, 10]} />
            <Toon color={p.dark} />
          </mesh>
        )}
        {species === "bear" && (
          <mesh position={[0, 0.6, 0.47]} scale={[1, 0.75, 0.5]}>
            <sphereGeometry args={[0.15, 14, 10]} />
            <Toon color={p.belly} />
          </mesh>
        )}

        <Face3D species={species} stage={stage} p={p} covered={covers} />

        {!split && <Ears species={species} stage={stage} p={p} covered={covers} />}

        {/* 팔 */}
        {[-1, 1].map((s) =>
          (species === "chick" && stage >= 2) || species === "penguin" ? (
            <mesh key={s} position={[s * 0.52, 0.56, 0]} rotation={[0, 0, s * -0.4]} scale={[0.4, species === "penguin" ? 1.3 : 1, 0.9]}>
              <sphereGeometry args={[0.2, 12, 10]} />
              <Toon color={p.dark} />
            </mesh>
          ) : (
            <mesh key={s} castShadow position={[s * 0.5, 0.48, 0.12]}>
              <sphereGeometry args={[0.13, 12, 10]} />
              <Toon color={species === "panda" && stage >= 2 ? PANDA_INK : p.base} />
            </mesh>
          ),
        )}


        {/* 등 뿔(공룡) */}
        {species === "dino" &&
          (stage >= 2 ? [0.95, 0.65, 0.35, 0.05] : [0.9, 0.6]).map((a, i) => (
            <mesh key={i} position={[0, 0.62 + Math.cos(a) * 0.53, -Math.sin(a) * 0.5]} rotation={[-a, 0, 0]}>
              <coneGeometry args={[stage >= 2 ? 0.13 : 0.09, stage >= 2 ? 0.28 : 0.18, 4]} />
              <Toon color={p.dark} />
            </mesh>
          ))}
        {species === "chick" && !covers && (
          <group position={[0, headTop, 0]}>
            {[-0.35, 0, 0.35].map((r, i) => (
              <mesh key={i} rotation={[0, 0, r]} position={[r * -0.12, 0.08, 0]}>
                <coneGeometry args={[0.05, 0.2, 8]} />
                <Toon color={p.dark} />
              </mesh>
            ))}
          </group>
        )}

        {/* 가방 */}
        {hasBag && (
          <group position={[0, 0.6, -0.5]}>
            <mesh castShadow>
              <boxGeometry args={[0.55, 0.5, 0.25]} />
              <Toon color={look?.bag ? BAG[look.bag] : "#FF6B6B"} />
            </mesh>
            <mesh position={[0, 0.12, 0.02]}>
              <boxGeometry args={[0.57, 0.22, 0.27]} />
              <Toon color={look?.bag === "rainbow" ? "#FFD43B" : "#ffffff"} />
            </mesh>
            {[-0.2, 0.2].map((x) => (
              <mesh key={x} position={[x, 0.05, 0.45]} rotation={[0, 0, 0]}>
                <torusGeometry args={[0.32, 0.025, 6, 20, Math.PI]} />
                <Toon color="#4DABF7" />
              </mesh>
            ))}
          </group>
        )}

        {/* 목 */}
        {look?.neck === "scarf" && (
          <group position={[0, 0.36, 0]}>
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.44, 0.07, 10, 28]} />
              <Toon color="#FF6B6B" />
            </mesh>
            <mesh position={[0.22, -0.15, 0.36]} rotation={[0.2, 0, 0.2]}>
              <boxGeometry args={[0.12, 0.3, 0.05]} />
              <Toon color="#FF6B6B" />
            </mesh>
          </group>
        )}
        {look?.neck === "bowtie" && (
          <group position={[0, 0.4, 0.5]}>
            {[-1, 1].map((s) => (
              <mesh key={s} position={[s * 0.09, 0, 0]} rotation={[0, 0, (s * Math.PI) / 2]}>
                <coneGeometry args={[0.07, 0.16, 4]} />
                <Toon color="#FF5C7A" />
              </mesh>
            ))}
            <mesh>
              <sphereGeometry args={[0.04, 8, 6]} />
              <Toon color="#D93D5D" />
            </mesh>
          </group>
        )}
        {look?.neck === "kerchief" && (
          <mesh position={[0, 0.36, 0.44]} rotation={[0.3, 0, Math.PI]}>
            <coneGeometry args={[0.22, 0.3, 3]} />
            <Toon color="#FFD43B" />
          </mesh>
        )}

        {/* 안경 */}
        {look?.glasses && (
          <group position={[0, 0.74, 0.53]}>
            {[-0.19, 0.19].map((x) => (
              <mesh key={x} position={[x, 0, 0]}>
                <torusGeometry args={[0.12, 0.022, 8, look.glasses === "round" ? 24 : look.glasses === "star" ? 5 : 3]} />
                <Toon color={look.glasses === "round" ? INK : look.glasses === "star" ? "#F5A700" : "#F0679A"} />
              </mesh>
            ))}
            <mesh>
              <boxGeometry args={[0.14, 0.02, 0.02]} />
              <Toon color={INK} />
            </mesh>
          </group>
        )}

        {/* 모자 */}
        {hasHat && <Hat3D hat={hat} stage={stage} y={headTop - 0.14} />}

        {/* 새싹 */}
        {stage >= 2 && !(hasHat && (hat.shape === "party" || hat.shape === "chef" || hat.shape === "nightcap")) && (
          <group position={[0, covers ? headTop + (hat.shape === "straw" ? 0.3 : 0.32) : headTop - 0.02, 0]}>
            <mesh position={[0, 0.1, 0]}>
              <cylinderGeometry args={[0.02, 0.025, 0.2, 6]} />
              <Toon color="#4CB85C" />
            </mesh>
            {[-1, 1].map((s) => (
              <mesh key={s} position={[s * 0.1, 0.22, 0]} rotation={[0, 0, s * -0.5]} scale={[1, 0.45, 0.6]}>
                <sphereGeometry args={[0.1, 10, 8]} />
                <Toon color="#69DB7C" />
              </mesh>
            ))}
          </group>
        )}
    </>
  );
}

type Pal = (typeof PALETTES)[PetColor];

const PANDA_INK = "#3E3656";
const RAINBOW = ["#FF8FAB", "#FFD43B", "#8CE99A", "#74C0FC", "#B197FC"];

/** 얼굴·몸 무늬(새 동물들) */
function Face3D({ species, stage, p, covered }: { species: Species; stage: Stage; p: Pal; covered: boolean }) {
  const big = stage >= 2;
  switch (species) {
    case "panda":
      return (
        <>
          {[-1, 1].map((s) => (
            <mesh key={s} position={[s * 0.19, 0.73, 0.45]} rotation={[0, 0, s * -0.4]} scale={[0.85, 1.15, 0.35]}>
              <sphereGeometry args={[0.13, 14, 10]} />
              <Toon color={PANDA_INK} />
            </mesh>
          ))}
          <mesh position={[0, 0.63, 0.52]} scale={[1, 0.7, 0.5]}>
            <sphereGeometry args={[0.05, 10, 8]} />
            <meshBasicMaterial color={INK} />
          </mesh>
        </>
      );
    case "fox":
      return (
        <mesh position={[0, 0.58, 0.4]} scale={[1.3, 0.75, 0.55]}>
          <sphereGeometry args={[0.2, 16, 12]} />
          <Toon color="#ffffff" />
        </mesh>
      );
    case "penguin":
      return (
        <mesh position={[0, 0.7, 0.34]} scale={[1.15, 0.85, 0.5]}>
          <sphereGeometry args={[0.36, 20, 14]} />
          <Toon color="#ffffff" />
        </mesh>
      );
    case "hamster":
      return (
        <>
          {[-1, 1].map((s) => (
            <mesh key={s} position={[s * 0.34, 0.56, 0.32]} scale={[1, 0.85, 0.7]}>
              <sphereGeometry args={[big ? 0.18 : 0.15, 14, 10]} />
              <Toon color={p.belly} />
            </mesh>
          ))}
        </>
      );
    case "koala":
      return (
        <mesh position={[0, 0.62, 0.52]} scale={[0.8, 1.05, 0.55]}>
          <sphereGeometry args={[0.1, 14, 10]} />
          <Toon color={INK} />
        </mesh>
      );
    case "frog":
      return big ? (
        <>
          {[-1, 1].map((s) =>
            [0.66, 0.46].map((y) => (
              <mesh key={`${s}${y}`} position={[s * 0.5, y, 0.1]} scale={[0.4, 1, 1]}>
                <sphereGeometry args={[0.06, 10, 8]} />
                <Toon color={p.dark} />
              </mesh>
            )),
          )}
        </>
      ) : null;
    case "lion":
      return (
        <group position={[0, 0.68, -0.12]}>
          {Array.from({ length: 14 }, (_, i) => {
            const a = (i / 14) * Math.PI * 2;
            const r = big ? 0.56 : 0.5;
            return (
              <mesh key={i} castShadow position={[Math.cos(a) * r, Math.sin(a) * r * 0.9, 0]}>
                <sphereGeometry args={[big ? 0.2 : 0.16, 12, 10]} />
                <Toon color={p.dark} />
              </mesh>
            );
          })}
        </group>
      );
    case "unicorn":
      return (
        <>
          {!covered && (
            <mesh castShadow position={[0.1, 1.2, 0.26]} rotation={[0.2, 0, -0.3]}>
              <coneGeometry args={[0.09, big ? 0.46 : 0.36, 12]} />
              <Toon color="#FFE066" />
            </mesh>
          )}
          {RAINBOW.slice(0, 4).map((c, i) => (
            <mesh key={c} position={[-0.16 - i * 0.11, 1.08 - i * 0.12, 0.2 - i * 0.04]}>
              <sphereGeometry args={[0.11, 10, 8]} />
              <Toon color={c} />
            </mesh>
          ))}
        </>
      );
    default:
      return null;
  }
}

function Ears({ species, stage, p, covered }: { species: Species; stage: Stage; p: Pal; covered: boolean }) {
  const big = stage >= 2;
  switch (species) {
    case "bunny":
      return (
        <>
          {[-1, 1].map((s) => (
            <group key={s} position={[s * 0.2, 1.22, -0.04]} rotation={[-0.1, 0, s * -0.18]}>
              <mesh castShadow>
                <capsuleGeometry args={[0.1, big ? 0.5 : 0.32, 6, 12]} />
                <Toon color={p.base} />
              </mesh>
              <mesh position={[0, 0, 0.06]} scale={[0.55, 0.85, 0.4]}>
                <capsuleGeometry args={[0.1, big ? 0.5 : 0.32, 6, 12]} />
                <Toon color={p.ear} />
              </mesh>
            </group>
          ))}
        </>
      );
    case "cat":
      return (
        <>
          {[-1, 1].map((s) => (
            <mesh key={s} castShadow position={[s * (covered ? 0.4 : 0.3), covered ? 1.02 : 1.08, 0]} rotation={[0, 0, s * (covered ? -0.9 : -0.35)]}>
              <coneGeometry args={[0.16, 0.32, 12]} />
              <Toon color={p.base} />
            </mesh>
          ))}
        </>
      );
    case "puppy":
      return (
        <>
          {[-1, 1].map((s) => (
            <mesh key={s} castShadow position={[s * 0.5, 0.82, 0]} rotation={[0, 0, s * 0.35]} scale={[0.55, 1.2, 0.45]}>
              <sphereGeometry args={[0.22, 14, 10]} />
              <Toon color={p.dark} />
            </mesh>
          ))}
        </>
      );
    case "tiger":
    case "bear":
      return (
        <>
          {[-1, 1].map((s) => (
            <group key={s} position={[s * (covered ? 0.44 : 0.34), covered ? 0.98 : 1.06, -0.02]} scale={species === "tiger" ? 0.88 : 1}>
              <mesh castShadow>
                <sphereGeometry args={[0.15, 14, 10]} />
                <Toon color={p.base} />
              </mesh>
              <mesh position={[0, 0, 0.08]} scale={[1, 1, 0.4]}>
                <sphereGeometry args={[0.09, 10, 8]} />
                <Toon color={p.ear} />
              </mesh>
            </group>
          ))}
        </>
      );
    case "panda":
    case "hamster":
    case "lion":
      return (
        <>
          {[-1, 1].map((s) => (
            <group key={s} position={[s * (covered ? 0.44 : 0.34), covered ? 0.98 : 1.06, -0.02]} scale={species === "hamster" ? 0.72 : 0.92}>
              <mesh castShadow>
                <sphereGeometry args={[0.15, 14, 10]} />
                <Toon color={species === "panda" ? PANDA_INK : p.base} />
              </mesh>
              {species !== "panda" && (
                <mesh position={[0, 0, 0.08]} scale={[1, 1, 0.4]}>
                  <sphereGeometry args={[0.09, 10, 8]} />
                  <Toon color={p.ear} />
                </mesh>
              )}
            </group>
          ))}
        </>
      );
    case "koala":
      return (
        <>
          {[-1, 1].map((s) => (
            <group key={s} position={[s * 0.5, 0.98, -0.02]} scale={big ? 1.15 : 1}>
              <mesh castShadow>
                <sphereGeometry args={[0.22, 16, 12]} />
                <Toon color={p.base} />
              </mesh>
              <mesh position={[0, 0, 0.1]} scale={[1, 1, 0.45]}>
                <sphereGeometry args={[0.14, 12, 10]} />
                <Toon color={p.belly} />
              </mesh>
            </group>
          ))}
        </>
      );
    case "fox":
    case "unicorn":
      return (
        <>
          {[-1, 1].map((s) => (
            <group key={s} position={[s * (covered ? 0.4 : 0.3), covered ? 1.04 : 1.1, 0]} rotation={[0, 0, s * (covered ? -0.9 : -0.3)]}>
              <mesh castShadow>
                <coneGeometry args={[0.15, species === "fox" ? (big ? 0.46 : 0.38) : 0.26, 12]} />
                <Toon color={p.base} />
              </mesh>
              {species === "fox" && (
                <mesh position={[0, big ? 0.17 : 0.13, 0]}>
                  <coneGeometry args={[0.06, 0.12, 10]} />
                  <Toon color={PANDA_INK} />
                </mesh>
              )}
            </group>
          ))}
        </>
      );
    case "frog":
      return (
        <>
          {[-1, 1].map((s) => (
            <group key={s} position={[s * 0.24, 1.04, 0.1]}>
              <mesh castShadow>
                <sphereGeometry args={[big ? 0.17 : 0.15, 14, 10]} />
                <Toon color={p.base} />
              </mesh>
              <mesh position={[0, 0.02, 0.1]} scale={[1, 1, 0.5]}>
                <sphereGeometry args={[0.09, 10, 8]} />
                <Toon color={p.belly} />
              </mesh>
            </group>
          ))}
        </>
      );
    case "mochi":
      return (
        <>
          {[-1, 1].map((s) =>
            big ? (
              <mesh key={s} castShadow position={[s * 0.48, 0.9, -0.02]} rotation={[0, 0, s * 1.0]}>
                <capsuleGeometry args={[0.09, 0.32, 6, 10]} />
                <Toon color={p.base} />
              </mesh>
            ) : (
              <mesh key={s} position={[s * 0.26, 1.08, 0]}>
                <sphereGeometry args={[0.09, 10, 8]} />
                <Toon color={p.base} />
              </mesh>
            ),
          )}
        </>
      );
    default:
      return null;
  }
}

function Tail({ species, stage, p }: { species: Species; stage: Stage; p: Pal }) {
  const big = stage >= 2;
  const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0.15, -0.3), new THREE.Vector3(0, 0.5, -0.4), new THREE.Vector3(0, big ? 0.8 : 0.6, -0.3)]);
  switch (species) {
    case "cat":
      return (
        <mesh castShadow>
          <tubeGeometry args={[curve, 20, 0.06, 8]} />
          <Toon color={p.dark} />
        </mesh>
      );
    case "tiger":
      return (
        <group>
          <mesh castShadow>
            <tubeGeometry args={[curve, 20, 0.07, 8]} />
            <Toon color={p.base} />
          </mesh>
          {[0.3, 0.55, 0.8, 0.97].map((u) => {
            const q = curve.getPointAt(u);
            const tan = curve.getTangentAt(u);
            return (
              <mesh key={u} position={q} quaternion={new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), tan)}>
                <torusGeometry args={[0.068, 0.022, 6, 12]} />
                <Toon color={p.dark} />
              </mesh>
            );
          })}
        </group>
      );
    case "puppy":
      return (
        <mesh position={[0, 0.12, -0.1]} rotation={[-0.8, 0, 0]}>
          <capsuleGeometry args={[0.07, 0.2, 4, 8]} />
          <Toon color={p.dark} />
        </mesh>
      );
    case "bunny":
      return (
        <mesh>
          <sphereGeometry args={[0.13, 12, 10]} />
          <Toon color="#ffffff" />
        </mesh>
      );
    case "bear":
      return (
        <mesh>
          <sphereGeometry args={[0.09, 10, 8]} />
          <Toon color={p.base} />
        </mesh>
      );
    case "dino":
      return (
        <mesh castShadow position={[0, -0.1, -0.25]} rotation={[-Math.PI / 2 - 0.3, 0, 0]}>
          <coneGeometry args={[0.2, big ? 0.7 : 0.5, 12]} />
          <Toon color={p.base} />
        </mesh>
      );
    case "chick":
    case "penguin":
      return (
        <mesh position={[0, 0.1, -0.05]} rotation={[-1, 0, 0]}>
          <coneGeometry args={[0.1, 0.22, 6]} />
          <Toon color={p.dark} />
        </mesh>
      );
    case "panda":
    case "hamster":
      return (
        <mesh>
          <sphereGeometry args={[species === "panda" ? 0.1 : 0.07, 10, 8]} />
          <Toon color={species === "panda" ? PANDA_INK : p.base} />
        </mesh>
      );
    case "fox":
      return (
        <group position={[0, 0.2, -0.15]} rotation={[-0.7, 0, 0]} scale={big ? 1.25 : 1}>
          <mesh castShadow scale={[0.8, 1.6, 0.8]}>
            <sphereGeometry args={[0.18, 14, 10]} />
            <Toon color={p.base} />
          </mesh>
          <mesh position={[0, 0.26, 0]} scale={[0.75, 0.9, 0.75]}>
            <sphereGeometry args={[0.12, 12, 10]} />
            <Toon color="#ffffff" />
          </mesh>
        </group>
      );
    case "lion":
      return (
        <group rotation={[-1.4, 0, 0]} scale={0.8}>
          <mesh castShadow>
            <tubeGeometry args={[curve, 20, 0.045, 8]} />
            <Toon color={p.base} />
          </mesh>
          <mesh position={curve.getPointAt(1)}>
            <sphereGeometry args={[big ? 0.12 : 0.09, 10, 8]} />
            <Toon color={p.dark} />
          </mesh>
        </group>
      );
    case "unicorn":
      return (
        <group rotation={[-1.4, 0, 0]} scale={0.8}>
          {(big ? RAINBOW : RAINBOW.slice(0, 2)).map((c, i) => (
            <mesh key={c} position={[(i - (big ? 2 : 0.5)) * 0.06, 0, 0]}>
              <tubeGeometry args={[curve, 16, 0.045, 6]} />
              <Toon color={c} />
            </mesh>
          ))}
        </group>
      );
    default:
      return null;
  }
}

function Hat3D({ hat, stage, y }: { hat: NonNullable<PetLook["hat"]>; stage: Stage; y: number }) {
  const top = hat.top;
  switch (hat.shape) {
    case "beanie":
      return (
        <group position={[0, y, 0]}>
          <mesh castShadow>
            <sphereGeometry args={[0.44, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <Toon color={top ?? "#FF8FA3"} />
          </mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.43, 0.06, 8, 28]} />
            <Toon color={hat.rim ?? "#FFD3DC"} />
          </mesh>
          <mesh position={[0, 0.46, 0]}>
            <sphereGeometry args={[0.11, 12, 10]} />
            <Toon color="#ffffff" />
          </mesh>
        </group>
      );
    case "straw":
      return (
        <group position={[0, y + 0.02, 0]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.78, 0.78, 0.04, 32]} />
            <Toon color="#F5D78E" />
          </mesh>
          <mesh position={[0, 0.02, 0]}>
            <sphereGeometry args={[0.38, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <Toon color={top ?? "#F2C76B"} />
          </mesh>
          <mesh position={[0, 0.07, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.37, 0.04, 8, 28]} />
            <Toon color={hat.rim ?? "#FF6B6B"} />
          </mesh>
        </group>
      );
    case "crown":
      return (
        <group position={[0, y + 0.08, 0]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.3, 0.32, 0.2, 20, 1, true]} />
            <meshToonMaterial color={GOLD} side={THREE.DoubleSide} emissive="#7a5200" emissiveIntensity={0.15} />
          </mesh>
          {Array.from({ length: 5 }, (_, i) => {
            const a = (i / 5) * Math.PI * 2;
            return (
              <mesh key={i} position={[Math.sin(a) * 0.3, 0.17, Math.cos(a) * 0.3]}>
                <coneGeometry args={[0.07, 0.16, 6]} />
                <Toon color={GOLD} />
              </mesh>
            );
          })}
          <mesh position={[0, 0, 0.32]}>
            <sphereGeometry args={[0.05, 10, 8]} />
            <Toon color="#FF6B8B" />
          </mesh>
        </group>
      );
    case "detective": {
      // 탐정 모자: 체크무늬 둥근 모자 + 앞뒤 챙 + 꼭대기 리본
      const rim = hat.rim ?? "#7A4E2D";
      return (
        <group position={[0, y, 0]}>
          <mesh castShadow>
            <sphereGeometry args={[0.44, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <Toon color={top ?? "#B07A4F"} />
          </mesh>
          {[0.6, -0.6].map((a, i) => (
            <mesh key={i} position={[0, 0.02, i === 0 ? 0.4 : -0.4]} rotation={[a * 0.4, 0, 0]} scale={[1, 0.25, 0.7]}>
              <sphereGeometry args={[0.22, 16, 8]} />
              <Toon color={rim} />
            </mesh>
          ))}
          {[-1, 1].map((s) => (
            <mesh key={s} position={[s * 0.07, 0.45, 0]} scale={[1, 0.6, 0.6]}>
              <sphereGeometry args={[0.07, 10, 8]} />
              <Toon color={rim} />
            </mesh>
          ))}
        </group>
      );
    }
    case "chef":
      // 요리사 모자: 흰 띠 + 몽실몽실
      return (
        <group position={[0, y + 0.06, 0]}>
          <mesh castShadow position={[0, 0.06, 0]}>
            <cylinderGeometry args={[0.36, 0.38, 0.2, 24]} />
            <Toon color="#ffffff" />
          </mesh>
          {[
            [0, 0.36, 0, 0.3],
            [-0.2, 0.28, 0.05, 0.22],
            [0.2, 0.28, 0.05, 0.22],
            [0, 0.28, -0.2, 0.22],
          ].map(([x, yy, z, r], i) => (
            <mesh key={i} castShadow position={[x, yy, z]}>
              <sphereGeometry args={[r, 16, 12]} />
              <Toon color="#ffffff" />
            </mesh>
          ))}
        </group>
      );
    case "nurse":
      // 보건실 모자: 작은 흰 모자 + 앞의 분홍 하트
      return (
        <group position={[0, y + 0.04, 0]}>
          <mesh castShadow position={[0, 0.08, 0]}>
            <cylinderGeometry args={[0.3, 0.4, 0.22, 24]} />
            <Toon color="#ffffff" />
          </mesh>
          {[-1, 1].map((s) => (
            <mesh key={s} position={[s * 0.035, 0.1, 0.36]} rotation={[0, 0, s * 0.6]} scale={[1, 1.4, 0.5]}>
              <sphereGeometry args={[0.045, 10, 8]} />
              <Toon color={hat.rim ?? "#FF6B8B"} />
            </mesh>
          ))}
        </group>
      );
    case "nightcap":
      // 잠꼬깔: 옆으로 축 늘어진 고깔 + 털 방울
      return (
        <group position={[0, y + 0.06, 0]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.4, 0.07, 8, 28]} />
            <Toon color="#ffffff" />
          </mesh>
          <mesh castShadow position={[0.08, 0.24, 0]} rotation={[0, 0, -0.5]}>
            <coneGeometry args={[0.38, 0.6, 20]} />
            <Toon color={top ?? "#5C7CFA"} />
          </mesh>
          <mesh castShadow position={[0.4, 0.3, 0]} rotation={[0, 0, -1.6]}>
            <coneGeometry args={[0.12, 0.3, 12]} />
            <Toon color={top ?? "#5C7CFA"} />
          </mesh>
          <mesh position={[0.56, 0.24, 0]}>
            <sphereGeometry args={[0.1, 12, 10]} />
            <Toon color={hat.rim ?? "#FFD43B"} />
          </mesh>
        </group>
      );
    case "party": {
      // 꼬깔모자: 줄무늬 고깔 + 꼭대기 하얀 방울(살짝 기울임)
      const rim = hat.rim ?? "#FFD43B";
      return (
        <group position={[0.04, y + 0.12, 0]} rotation={[0, 0, -0.14]}>
          <mesh castShadow position={[0, 0.3, 0]}>
            <coneGeometry args={[0.25, 0.62, 20]} />
            <Toon color={top ?? "#FF8FB1"} />
          </mesh>
          {[0.12, 0.32].map((h) => {
            const r = 0.25 * (1 - h / 0.62) + 0.012;
            return (
              <mesh key={h} position={[0, h, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[r, 0.035, 6, 22]} />
                <Toon color={rim} />
              </mesh>
            );
          })}
          <mesh position={[0, 0.64, 0]}>
            <sphereGeometry args={[0.1, 12, 10]} />
            <Toon color="#ffffff" />
          </mesh>
        </group>
      );
    }
    case "antlers":
      // 루돌프 머리띠: 빨간 띠 + 갈색 뿔 두 개 + 작은 방울
      return (
        <group position={[0, y + 0.06, 0]}>
          {/* 띠는 머리(몸통 구) 둘레를 따라 넘어간다 */}
          <mesh position={[0, -0.44, 0]}>
            <torusGeometry args={[0.56, 0.035, 6, 24, Math.PI]} />
            <Toon color="#E8505B" />
          </mesh>
          {[-1, 1].map((s) => (
            <group key={s} position={[s * 0.3, 0.02, 0]} rotation={[0, 0, s * -0.35]}>
              <mesh position={[0, 0.16, 0]}>
                <cylinderGeometry args={[0.035, 0.05, 0.34, 8]} />
                <Toon color="#A0703C" />
              </mesh>
              <mesh position={[s * 0.08, 0.2, 0]} rotation={[0, 0, s * -0.9]}>
                <cylinderGeometry args={[0.028, 0.035, 0.18, 8]} />
                <Toon color="#A0703C" />
              </mesh>
              <mesh position={[0, 0.34, 0]}>
                <sphereGeometry args={[0.045, 8, 6]} />
                <Toon color="#A0703C" />
              </mesh>
            </group>
          ))}
          <mesh position={[0.4, -0.1, 0.1]}>
            <sphereGeometry args={[0.06, 10, 8]} />
            <Toon color={GOLD} />
          </mesh>
        </group>
      );
    case "ribbon":
      return (
        <group position={[0.28, y + 0.1, 0.1]} rotation={[0, 0, -0.4]}>
          {[-1, 1].map((s) => (
            <mesh key={s} position={[s * 0.12, 0, 0]} rotation={[0, 0, (s * Math.PI) / 2]}>
              <coneGeometry args={[0.1, 0.22, 4]} />
              <Toon color={top ?? "#FF6B8B"} />
            </mesh>
          ))}
          <mesh>
            <sphereGeometry args={[0.06, 8, 6]} />
            <Toon color={hat.rim ?? "#E84A6E"} />
          </mesh>
        </group>
      );
    case "flower":
      return (
        <group position={[0, y + 0.05, 0]}>
          {["#FF8FB1", "#FFD43B", top ?? "#FF6B8B", "#B197FC", "#FF8FB1", "#69DB7C", "#FFD43B", "#B197FC"].map((c, i) => {
            const a = (i / 8) * Math.PI * 2;
            return (
              <mesh key={i} position={[Math.sin(a) * 0.4, 0, Math.cos(a) * 0.4]}>
                <sphereGeometry args={[0.08, 10, 8]} />
                <Toon color={c} />
              </mesh>
            );
          })}
        </group>
      );
    default:
      // 캡 모자(기본 노란 모자 포함)
      return (
        <group position={[0, y, 0]}>
          <mesh castShadow>
            <sphereGeometry args={[0.42, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <Toon color={top ?? "#FFD43B"} />
          </mesh>
          <mesh position={[0, 0.01, 0.36]} scale={[1, 1, 0.75]}>
            <cylinderGeometry args={[0.3, 0.3, 0.035, 24]} />
            <Toon color={hat.rim ?? "#FFB000"} />
          </mesh>
          {stage === 4 && (
            <mesh position={[0, 0.43, 0]}>
              <sphereGeometry args={[0.08, 10, 8]} />
              <Toon color="#FF7A59" />
            </mesh>
          )}
        </group>
      );
  }
}

/** 펫: 밤·그늘에서도 제 색이 보이게 재질을 은은히 빛낸다 */
export default function Pet3D(props: Pet3DProps) {
  return (
    <SelfGlow.Provider value={0.3}>
      <Pet3DBody {...props} />
    </SelfGlow.Provider>
  );
}
