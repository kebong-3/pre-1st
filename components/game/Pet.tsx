"use client";

import { hasEars } from "./earless";
import { useId } from "react";
import type { BagKind, PetLook } from "@/lib/decor";
import { PALETTES, type Palette, type PetColor, type Stage } from "@/lib/pet";
import type { Species } from "@/lib/species";
import { Accessories, Backdrop, HatLayer, hatCoversHead, sproutBase, TALL_HATS } from "./PetDecor";

export type PetMood =
  | "idle"
  | "happy"
  | "cheer"
  | "sleepy"
  | "worried"
  | "sad"
  | "shy"
  | "proud"
  | "surprised"
  | "love"
  | "giggle"
  | "yummy"
  | "curious"
  | "wink"
  | "sleeping"
  | "dizzy";

export const ALL_MOODS: PetMood[] = ["idle", "happy", "cheer", "sleepy", "worried", "sad", "shy", "proud", "surprised", "love", "giggle", "yummy", "curious", "wink", "sleeping", "dizzy"];

type Props = {
  color: PetColor;
  species?: Species;
  stage: Stage;
  mood?: PetMood;
  size?: number;
  animate?: boolean;
  silhouette?: boolean;
  className?: string;
  title?: string;
  /** 꾸미기 */
  look?: PetLook;
  /** 눈동자 방향(-1~1). 기본·궁금 표정일 때만 쓴다 */
  gaze?: { x: number; y: number };
  /** 배경 무대를 그릴지(홈·꾸미기에서만) */
  backdrop?: boolean;
  /** 말하는 얼굴: 부모의 --say(말하는 중 0/1)·--talk(입 벌림 0~1)에 맞춰 입을 움직인다(TalkFace) */
  talking?: boolean;
  /** 귀가 산책 나갔다(학교 넷째 주) */
  earless?: boolean;
};

export const INK = "#2B2140";
const SIL = "#3b3355";

/** 그릴 때 함께 쓰는 값 */
export type Paint = {
  p: Palette;
  sil: boolean;
  /** 그라데이션 id로 칠하기 */
  fill: (n: string) => string;
  /** 단색 칠하기(실루엣이면 어둡게) */
  flat: (c: string) => string;
  /** 외곽선 */
  line: string;
  animate: boolean;
};

/**
 * 「내일은 1학년」 오리지널 펫. 말랑한 몸은 같고 동물마다 귀·꼬리·코·무늬가 다르다.
 * 단계마다 새싹 → 노란 모자·책가방 → 이름표·반짝이 오라가 더해진다.
 */
export default function Pet({
  color,
  species = "mochi",
  stage,
  mood = "idle",
  size = 220,
  animate = true,
  silhouette = false,
  className = "",
  title,
  look,
  gaze,
  backdrop = false,
  talking = false,
  earless = false,
}: Props) {
  const uid = useId().replace(/:/g, "");
  const p = PALETTES[color] ?? PALETTES.peach;
  const id = (n: string) => `${n}-${uid}`;
  const paint: Paint = {
    p,
    sil: silhouette,
    fill: (n) => (silhouette ? SIL : `url(#${id(n)})`),
    flat: (c) => (silhouette ? SIL : c),
    line: silhouette ? SIL : p.dark,
    animate,
  };
  const { fill, flat } = paint;
  const bare = earless && hasEars(species);

  const scale = stage === 1 ? 0.8 : stage === 2 ? 0.9 : 1;
  const hasHat = stage >= 3 || Boolean(look?.hat);
  const covered = hatCoversHead(look, stage);
  const hasBag = stage >= 3 || Boolean(look?.bag);
  const bodyAnim = !animate
    ? ""
    : mood === "cheer"
      ? "pet-jump"
      : mood === "giggle"
        ? "pet-giggle"
        : mood === "sleeping"
          ? "pet-breathe"
          : mood === "dizzy"
            ? "pet-sway"
            : mood === "love" || mood === "yummy"
              ? "pet-squish"
              : "pet-bob";
  const tilt = mood === "curious" ? -9 : mood === "dizzy" ? 6 : 0;

  return (
    <svg
      viewBox="0 0 240 240"
      width={size}
      height={size}
      className={`${className} overflow-visible`}
      role="img"
      aria-label={title ?? (stage === 0 ? "신비한 알" : "나의 펫")}
    >
      <defs>
        <radialGradient id={id("body")} cx="38%" cy="28%" r="82%">
          <stop offset="0%" stopColor={p.light} />
          <stop offset="55%" stopColor={p.base} />
          <stop offset="100%" stopColor={p.dark} />
        </radialGradient>
        <radialGradient id={id("belly")} cx="50%" cy="35%" r="70%">
          <stop offset="0%" stopColor="#fff" />
          <stop offset="100%" stopColor={p.belly} />
        </radialGradient>
        <linearGradient id={id("ear")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={p.light} />
          <stop offset="100%" stopColor={p.base} />
        </linearGradient>
        <linearGradient id={id("leaf")} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#B9F27C" />
          <stop offset="100%" stopColor="#4CB85C" />
        </linearGradient>
        <linearGradient id={id("hat")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFE873" />
          <stop offset="100%" stopColor="#FFB91F" />
        </linearGradient>
        <linearGradient id={id("bag")} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#7CC8FF" />
          <stop offset="100%" stopColor="#3D8BF2" />
        </linearGradient>
        <radialGradient id={id("aura")} cx="50%" cy="55%" r="50%">
          <stop offset="0%" stopColor="#FFF6C9" stopOpacity="0.95" />
          <stop offset="60%" stopColor="#FFE07A" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#FFE07A" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={id("egg")} x1="0.2" y1="0" x2="0.8" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="45%" stopColor={p.light} />
          <stop offset="100%" stopColor={p.base} />
        </linearGradient>
        <radialGradient id={id("shade")} cx="50%" cy="22%" r="85%">
          <stop offset="72%" stopColor={p.dark} stopOpacity="0" />
          <stop offset="100%" stopColor={p.dark} stopOpacity="0.32" />
        </radialGradient>
      </defs>

      {backdrop && !silhouette && <Backdrop kind={look?.bg} uid={uid} />}

      {/* 그림자 */}
      <ellipse cx="120" cy="216" rx={stage === 0 ? 50 : 62 * scale} ry="9" fill={INK} opacity="0.16" className={animate ? "pet-shadow" : ""} />

      {/* 1학년 오라 */}
      {stage === 4 && !silhouette && (
        <g>
          <circle cx="120" cy="140" r="112" fill={`url(#${id("aura")})`} className={animate ? "aura-pulse" : ""} />
          <g className={animate ? "sparkle-orbit" : ""} style={{ transformOrigin: "120px 140px" }}>
            {[0, 72, 144, 216, 288].map((deg) => (
              <g key={deg} transform={`rotate(${deg} 120 140) translate(120 32)`}>
                <path d="M0 -8 L2.2 -2.2 L8 0 L2.2 2.2 L0 8 L-2.2 2.2 L-8 0 L-2.2 -2.2Z" fill="#FFD43B" />
              </g>
            ))}
          </g>
        </g>
      )}

      {stage === 0 ? (
        <Egg paint={paint} fill={fill("egg")} species={species} />
      ) : (
        <g className={bodyAnim} style={{ transformOrigin: "120px 214px" }}>
          <g transform={`translate(120 214) scale(${scale}) rotate(${tilt}) translate(-120 -214)`}>
            {/* 꼬리(몸 뒤) */}
            <Tail species={species} stage={stage} paint={paint} />

            {/* 책가방(몸 뒤) */}
            {hasBag && (
              <g>
                <rect x="150" y="118" width="58" height="72" rx="18" fill={fill("bag")} stroke={flat("#2F74D6")} strokeOpacity="0.4" strokeWidth="2" />
                <rect x="160" y="150" width="40" height="22" rx="8" fill={flat("#2F74D6")} opacity="0.6" />
                {!silhouette && look?.bag && <BagPattern kind={look.bag} />}
              </g>
            )}

            {/* 귀·등 뿔(몸 뒤) */}
            {!bare && <BackParts species={species} stage={stage} paint={paint} hasHat={covered} />}

            {/* 몸 */}
            <path d={BODY} fill={fill("body")} stroke={paint.line} strokeOpacity={silhouette ? 1 : 0.35} strokeWidth="2.5" />
            {!silhouette && <path d={BODY} fill={`url(#${id("shade")})`} />}
            {/* 몸 무늬 */}
            {!silhouette && <Markings species={species} stage={stage} p={p} />}
            {/* 배 */}
            <ellipse cx="120" cy="178" rx="46" ry="30" fill={silhouette ? SIL : `url(#${id("belly")})`} opacity="0.95" />
            {!silhouette && species === "bear" && stage >= 2 && <path d="M100 170 Q120 190 140 170 Q120 181 100 170Z" fill="#fff" opacity="0.95" />}
            {!silhouette && species === "dino" && stage >= 2 && (
              <g stroke={p.dark} strokeOpacity="0.28" strokeWidth="2.5" fill="none" strokeLinecap="round">
                <path d="M92 170 Q120 164 148 170" />
                <path d="M88 182 Q120 176 152 182" />
                <path d="M92 194 Q120 189 148 194" />
              </g>
            )}
            {/* 윤기 */}
            {!silhouette && <ellipse cx="86" cy="100" rx="22" ry="11" fill="#fff" opacity="0.55" transform="rotate(-24 86 100)" />}
            {!silhouette && <ellipse cx="72" cy="118" rx="5" ry="4" fill="#fff" opacity="0.6" />}

            {/* 앞으로 늘어진 귀(강아지) */}
            {!bare && <FrontEars species={species} stage={stage} paint={paint} />}

            {/* 팔·날개 */}
            <Arms species={species} stage={stage} mood={mood} paint={paint} />

            {/* 발 */}
            <g fill={flat(BEAKED.includes(species) ? "#FFA62B" : p.dark)}>
              <ellipse cx="94" cy="212" rx="17" ry="9" />
              <ellipse cx="146" cy="212" rx="17" ry="9" />
            </g>
            {!silhouette && !BEAKED.includes(species) && (
              <g fill={p.belly} opacity="0.7">
                <ellipse cx="94" cy="210" rx="7" ry="3.5" />
                <ellipse cx="146" cy="210" rx="7" ry="3.5" />
              </g>
            )}

            {/* 책가방 끈 */}
            {hasBag && (
              <g>
                <path d="M58 124 C54 150 58 176 70 196" stroke={flat("#3D8BF2")} strokeWidth="8" fill="none" strokeLinecap="round" />
                <path d="M182 124 C186 150 182 176 170 196" stroke={flat("#3D8BF2")} strokeWidth="8" fill="none" strokeLinecap="round" />
              </g>
            )}

            {/* 주둥이(곰) */}
            {!silhouette && species === "bear" && <ellipse cx="120" cy="155" rx="25" ry="16" fill={p.belly} />}

            {/* 얼굴 */}
            {!silhouette && <Face mood={mood} cheek={p.cheek} animate={animate} beak={BEAKED.includes(species)} gaze={gaze} talking={talking} low={species === "koala"} />}
            {!silhouette && <Nose species={species} mood={mood} />}

            {/* 목·안경 꾸미기 */}
            {!silhouette && <Accessories look={look} />}

            {/* 이름표 */}
            {look?.sticker && !silhouette ? (
              <g transform={look.neck ? "translate(52 168) rotate(8)" : "translate(130 164) rotate(-6)"}>
                <rect x="0" y="0" width="40" height="32" rx="9" fill="#fff" stroke="#FFC233" strokeWidth="3" />
                <text x="20" y="23" fontSize="20" textAnchor="middle">
                  {look.sticker}
                </text>
              </g>
            ) : (
              stage === 4 &&
              !silhouette && (
                <g transform="translate(132 168) rotate(-6)">
                  <rect x="0" y="0" width="38" height="26" rx="7" fill="#fff" stroke="#FFC233" strokeWidth="3" />
                  <path d="M19 5 L21.6 10.4 L27.5 11 L23 15 L24.3 20.8 L19 17.8 L13.7 20.8 L15 15 L10.5 11 L16.4 10.4Z" fill="#FFC233" />
                </g>
              )
            )}

            {/* 병아리 머리털(모자 없을 때) */}
            {species === "chick" && !covered && <Tuft stage={stage} paint={paint} />}

            {/* 유니콘 뿔·갈기 */}
            {species === "unicorn" && <UnicornCrest stage={stage} paint={paint} covered={covered} />}

            {/* 모자 */}
            {hasHat && <HatLayer look={look} stage={stage} paint={paint} goldFill={fill("hat")} />}

            {/* 새싹 */}
            {stage >= 2 && !(hasHat && look?.hat?.shape && TALL_HATS.includes(look.hat.shape)) && <Sprout y={sproutBase(look, stage)} paint={paint} leaf={fill("leaf")} />}

            {/* 잠: Zz */}
            {!silhouette && mood === "sleeping" && (
              <g className={animate ? "zz-float" : ""} fill="#7C6CF0" fontWeight="900" fontFamily="sans-serif">
                <text x="172" y="78" fontSize="22">
                  z
                </text>
                <text x="188" y="56" fontSize="30">
                  Z
                </text>
              </g>
            )}
            {/* 빙글: 머리 위 별 */}
            {!silhouette && mood === "dizzy" && (
              <g className={animate ? "sparkle-orbit" : ""} style={{ transformOrigin: "120px 70px" }}>
                {[0, 120, 240].map((d) => (
                  <path key={d} transform={`rotate(${d} 120 70) translate(150 70) scale(.7)`} d="M0 -8 L2.2 -2.2 L8 0 L2.2 2.2 L0 8 L-2.2 2.2 L-8 0 L-2.2 -2.2Z" fill="#FFD43B" />
                ))}
              </g>
            )}
          </g>
        </g>
      )}
    </svg>
  );
}

/** 부리가 있는 동물(주황 부리·주황 발) */
const BEAKED: Species[] = ["chick", "penguin"];
const PANDA_INK = "#3E3656";
const RAINBOW = ["#FF8FAB", "#FFD43B", "#8CE99A", "#74C0FC", "#B197FC"];

function UnicornCrest({ stage, paint, covered }: { stage: Stage; paint: Paint; covered: boolean }) {
  const { flat, sil } = paint;
  const curls: [number, number][] = covered
    ? [
        [62, 118],
        [58, 136],
      ]
    : [
        [104, 80],
        [88, 86],
        [74, 98],
        [64, 114],
      ];
  return (
    <g>
      {curls.map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={stage >= 2 ? 12 : 10} fill={flat(RAINBOW[i % RAINBOW.length])} stroke={sil ? undefined : "#fff"} strokeOpacity="0.6" strokeWidth="2" />
      ))}
      {!covered && (
        <g transform="rotate(16 136 94)">
          <path d={stage >= 2 ? "M124 96 L136 36 L148 96Z" : "M127 96 L136 52 L145 96Z"} fill={flat("#FFE066")} stroke={flat("#F2B600")} strokeWidth="2.5" strokeLinejoin="round" />
          {!sil && (
            <g stroke="#F2B600" strokeWidth="2.5" strokeLinecap="round">
              <path d="M129 84 L143 78" />
              <path d="M131 72 L141 67" />
              {stage >= 2 && <path d="M133 58 L139 55" />}
            </g>
          )}
        </g>
      )}
    </g>
  );
}

const BODY = "M120 74 C172 74 200 114 200 158 C200 196 166 214 120 214 C74 214 40 196 40 158 C40 114 68 74 120 74Z";

function Sprout({ y, paint, leaf }: { y: number; paint: Paint; leaf: string }) {
  return (
    <g className={paint.animate ? "sprout-sway" : ""} style={{ transformOrigin: `120px ${y}px` }}>
      <path d={`M120 ${y} C120 ${y - 12} 121 ${y - 18} 122 ${y - 22}`} stroke={paint.flat("#4CB85C")} strokeWidth="4" fill="none" strokeLinecap="round" />
      <path d={`M122 ${y - 18} C110 ${y - 32} 96 ${y - 26} 100 ${y - 16} C108 ${y - 12} 118 ${y - 14} 122 ${y - 18}Z`} fill={leaf} />
      <path d={`M122 ${y - 20} C134 ${y - 36} 150 ${y - 32} 146 ${y - 20} C138 ${y - 14} 128 ${y - 16} 122 ${y - 20}Z`} fill={leaf} />
    </g>
  );
}

/* ---------------- 동물별 부품 ---------------- */

function BackParts({ species, stage, paint, hasHat }: { species: Species; stage: Stage; paint: Paint; hasHat: boolean }) {
  const { fill, flat, p, line, animate } = paint;
  const big = stage >= 2;
  const wiggle = animate ? "ear-wiggle" : "";
  const edge = { stroke: line, strokeOpacity: paint.sil ? 1 : 0.35, strokeWidth: 2.5 };

  switch (species) {
    case "mochi":
      return big ? (
        <g className={wiggle} style={{ transformOrigin: "120px 100px" }}>
          <path d="M78 104 C60 70 62 34 80 30 C98 28 104 66 100 98Z" fill={fill("ear")} {...edge} />
          <path d="M162 104 C180 70 178 34 160 30 C142 28 136 66 140 98Z" fill={fill("ear")} {...edge} />
          <path d="M83 96 C72 72 72 46 81 42 C90 42 94 70 93 94Z" fill={flat(p.ear)} />
          <path d="M157 96 C168 72 168 46 159 42 C150 42 146 70 147 94Z" fill={flat(p.ear)} />
        </g>
      ) : (
        <g>
          <ellipse cx="86" cy="86" rx="16" ry="18" fill={fill("ear")} transform="rotate(-20 86 86)" {...edge} />
          <ellipse cx="154" cy="86" rx="16" ry="18" fill={fill("ear")} transform="rotate(20 154 86)" {...edge} />
          <ellipse cx="87" cy="88" rx="8" ry="10" fill={flat(p.ear)} transform="rotate(-20 87 88)" />
          <ellipse cx="153" cy="88" rx="8" ry="10" fill={flat(p.ear)} transform="rotate(20 153 88)" />
        </g>
      );
    case "bunny": {
      const ry = big ? 40 : 24;
      const cy = big ? 46 : 62;
      const rx = big ? 14 : 11;
      const rot = stage >= 3 ? 16 : 9;
      return (
        <g className={wiggle} style={{ transformOrigin: "120px 90px" }}>
          <ellipse cx="98" cy={cy} rx={rx} ry={ry} fill={fill("ear")} transform={`rotate(-9 98 ${cy + ry})`} {...edge} />
          <ellipse cx="142" cy={cy} rx={rx} ry={ry} fill={fill("ear")} transform={`rotate(${rot} 142 ${cy + ry})`} {...edge} />
          <ellipse cx="98" cy={cy + 4} rx={rx / 2} ry={ry - 9} fill={flat(p.ear)} transform={`rotate(-9 98 ${cy + ry})`} />
          <ellipse cx="142" cy={cy + 4} rx={rx / 2} ry={ry - 9} fill={flat(p.ear)} transform={`rotate(${rot} 142 ${cy + ry})`} />
        </g>
      );
    }
    case "cat": {
      // 모자를 쓰면 귀가 모자 옆으로 삐져나오게 바깥으로 눕힌다
      const tl = hasHat ? "rotate(-30 92 98)" : undefined;
      const tr = hasHat ? "rotate(30 148 98)" : undefined;
      return big ? (
        <g className={wiggle} style={{ transformOrigin: "120px 100px" }}>
          <path d="M66 104 L76 44 L116 82Z" fill={fill("ear")} strokeLinejoin="round" transform={tl} {...edge} />
          <path d="M174 104 L164 44 L124 82Z" fill={fill("ear")} strokeLinejoin="round" transform={tr} {...edge} />
          <path d="M76 94 L81 60 L104 82Z" fill={flat(p.ear)} transform={tl} />
          <path d="M164 94 L159 60 L136 82Z" fill={flat(p.ear)} transform={tr} />
        </g>
      ) : (
        <g>
          <path d="M72 100 L82 62 L110 84Z" fill={fill("ear")} strokeLinejoin="round" transform={tl} {...edge} />
          <path d="M168 100 L158 62 L130 84Z" fill={fill("ear")} strokeLinejoin="round" transform={tr} {...edge} />
          <path d="M80 92 L85 72 L100 85Z" fill={flat(p.ear)} transform={tl} />
          <path d="M160 92 L155 72 L140 85Z" fill={flat(p.ear)} transform={tr} />
        </g>
      );
    }
    case "tiger": {
      // 동글 귀 + 안쪽은 밝게
      const r = big ? 17 : 13;
      const lx = hasHat ? 66 : big ? 80 : 84;
      const rx = hasHat ? 174 : big ? 160 : 156;
      const cy = hasHat ? 96 : big ? 84 : 88;
      return (
        <g>
          <circle cx={lx} cy={cy} r={r} fill={fill("ear")} {...edge} />
          <circle cx={rx} cy={cy} r={r} fill={fill("ear")} {...edge} />
          <circle cx={lx} cy={cy + 1} r={r * 0.55} fill={flat(p.belly)} />
          <circle cx={rx} cy={cy + 1} r={r * 0.55} fill={flat(p.belly)} />
        </g>
      );
    }
    case "bear": {
      const r = big ? 19 : 14;
      const lx = hasHat ? 64 : big ? 78 : 82;
      const rx = hasHat ? 176 : big ? 162 : 158;
      const cy = hasHat ? 96 : big ? 84 : 88;
      return (
        <g>
          <circle cx={lx} cy={cy} r={r} fill={fill("ear")} {...edge} />
          <circle cx={rx} cy={cy} r={r} fill={fill("ear")} {...edge} />
          <circle cx={lx} cy={cy + 1} r={r * 0.52} fill={flat(p.belly)} />
          <circle cx={rx} cy={cy + 1} r={r * 0.52} fill={flat(p.belly)} />
        </g>
      );
    }
    case "panda":
    case "hamster": {
      const panda = species === "panda";
      const r = panda ? (big ? 18 : 14) : big ? 13 : 11;
      const lx = hasHat ? 64 : panda ? (big ? 80 : 84) : 84;
      const rx = hasHat ? 176 : panda ? (big ? 160 : 156) : 156;
      const cy = hasHat ? 98 : panda ? (big ? 84 : 88) : 88;
      return (
        <g>
          <circle cx={lx} cy={cy} r={r} fill={panda ? flat(PANDA_INK) : fill("ear")} {...edge} />
          <circle cx={rx} cy={cy} r={r} fill={panda ? flat(PANDA_INK) : fill("ear")} {...edge} />
          {!panda && <circle cx={lx} cy={cy + 1} r={r * 0.55} fill={flat(p.ear)} />}
          {!panda && <circle cx={rx} cy={cy + 1} r={r * 0.55} fill={flat(p.ear)} />}
        </g>
      );
    }
    case "koala": {
      const r = big ? 32 : 26;
      return (
        <g className={wiggle} style={{ transformOrigin: "120px 100px" }}>
          <circle cx={60} cy={100} r={r} fill={fill("ear")} {...edge} />
          <circle cx={180} cy={100} r={r} fill={fill("ear")} {...edge} />
          <circle cx={62} cy={102} r={r * 0.58} fill={flat(p.belly)} />
          <circle cx={178} cy={102} r={r * 0.58} fill={flat(p.belly)} />
          {!paint.sil && (
            <g fill="#fff" opacity="0.8">
              <circle cx={48} cy={90} r={5} />
              <circle cx={192} cy={90} r={5} />
            </g>
          )}
        </g>
      );
    }
    case "fox":
    case "unicorn": {
      const tl = hasHat ? "rotate(-30 92 98)" : undefined;
      const tr = hasHat ? "rotate(30 148 98)" : undefined;
      const tall = species === "fox";
      const top = tall ? (big ? 30 : 42) : 58;
      return (
        <g className={wiggle} style={{ transformOrigin: "120px 100px" }}>
          <path d={`M64 106 L74 ${top} L114 80Z`} fill={fill("ear")} strokeLinejoin="round" transform={tl} {...edge} />
          <path d={`M176 106 L166 ${top} L126 80Z`} fill={fill("ear")} strokeLinejoin="round" transform={tr} {...edge} />
          <path d={`M75 96 L78 ${top + 22} L102 82Z`} fill={flat(p.ear)} transform={tl} />
          <path d={`M165 96 L162 ${top + 22} L138 82Z`} fill={flat(p.ear)} transform={tr} />
          {tall && !paint.sil && <path d={`M74 ${top} L70 ${top + 16} L84 ${top + 12}Z`} fill={PANDA_INK} transform={tl} />}
          {tall && !paint.sil && <path d={`M166 ${top} L170 ${top + 16} L156 ${top + 12}Z`} fill={PANDA_INK} transform={tr} />}
        </g>
      );
    }
    case "frog": {
      const r = big ? 24 : 20;
      return (
        <g>
          <circle cx={88} cy={86} r={r} fill={fill("body")} {...edge} />
          <circle cx={152} cy={86} r={r} fill={fill("body")} {...edge} />
          <circle cx={88} cy={84} r={r * 0.55} fill={flat(p.belly)} />
          <circle cx={152} cy={84} r={r * 0.55} fill={flat(p.belly)} />
        </g>
      );
    }
    case "lion": {
      const n = 14;
      const R = big ? 84 : 70;
      const cr = big ? 26 : 19;
      const lx = hasHat ? 66 : 82;
      const rx = hasHat ? 174 : 158;
      return (
        <g>
          <g fill={flat(p.dark)} opacity={paint.sil ? 1 : 0.92}>
            {Array.from({ length: n }, (_, i) => {
              const a = Math.PI + (i / (n - 1)) * Math.PI;
              return <circle key={i} cx={120 + Math.cos(a) * R} cy={140 + Math.sin(a) * R * 0.86} r={cr} />;
            })}
            {[-1, 1].map((s) => (
              <circle key={s} cx={120 + s * (R - 4)} cy={164} r={cr * 0.9} />
            ))}
          </g>
          <circle cx={lx} cy={90} r={14} fill={fill("ear")} {...edge} />
          <circle cx={rx} cy={90} r={14} fill={fill("ear")} {...edge} />
          <circle cx={lx} cy={91} r={7} fill={flat(p.belly)} />
          <circle cx={rx} cy={91} r={7} fill={flat(p.belly)} />
        </g>
      );
    }
    case "dino": {
      const plates: [number, number, number][] = big
        ? [
            [62, 104, -52],
            [80, 86, -32],
            [104, 76, -10],
            [136, 76, 10],
            [160, 86, 32],
            [178, 104, 52],
          ]
        : [
            [94, 80, -20],
            [120, 75, 0],
            [146, 80, 20],
          ];
      const h = big ? 28 : 18;
      return (
        <g>
          {plates.map(([x, y, a]) => (
            <path
              key={x}
              d={`M${-h * 0.6} 4 Q0 ${-h - 4} ${h * 0.6} 4Z`}
              transform={`translate(${x} ${y}) rotate(${a})`}
              fill={flat(p.dark)}
              stroke={line}
              strokeOpacity={paint.sil ? 1 : 0.4}
              strokeWidth="2"
              strokeLinejoin="round"
            />
          ))}
        </g>
      );
    }
    default:
      return null;
  }
}

/** 몸 앞에 늘어지는 귀(강아지) */
function FrontEars({ species, stage, paint }: { species: Species; stage: Stage; paint: Paint }) {
  if (species !== "puppy") return null;
  const { flat, p, animate } = paint;
  const yEnd = stage >= 2 ? 150 : 128;
  return (
    <g className={animate ? "ear-flop" : ""} style={{ transformOrigin: "120px 86px" }}>
      <path d={`M84 80 C60 80 46 ${yEnd - 30} 54 ${yEnd} C62 ${yEnd + 10} 80 ${yEnd - 6} 88 ${yEnd - 36}Z`} fill={flat(p.dark)} />
      <path d={`M156 80 C180 80 194 ${yEnd - 30} 186 ${yEnd} C178 ${yEnd + 10} 160 ${yEnd - 6} 152 ${yEnd - 36}Z`} fill={flat(p.dark)} />
    </g>
  );
}

function Markings({ species, stage, p }: { species: Species; stage: Stage; p: Palette }) {
  if (species === "cat" && stage >= 2)
    return (
      <g stroke={p.dark} strokeOpacity="0.55" strokeWidth="4.5" strokeLinecap="round" fill="none">
        <path d="M106 84 L109 97" />
        <path d="M120 80 L120 95" />
        <path d="M134 84 L131 97" />
        <path d="M44 150 L58 152" />
        <path d="M196 150 L182 152" />
      </g>
    );
  if (species === "tiger")
    return (
      <g stroke={p.dark} strokeOpacity="0.75" strokeWidth={stage >= 2 ? 6 : 4.5} strokeLinecap="round" fill="none">
        <path d="M108 82 L112 96" />
        <path d="M120 78 L120 94" />
        <path d="M132 82 L128 96" />
        <path d="M42 128 Q54 132 60 142" />
        <path d="M40 150 L56 154" />
        <path d="M198 128 Q186 132 180 142" />
        <path d="M200 150 L184 154" />
        {stage >= 2 && <path d="M52 178 Q64 182 68 194" />}
        {stage >= 2 && <path d="M188 178 Q176 182 172 194" />}
      </g>
    );
  if (species === "puppy" && stage >= 2) return <ellipse cx="149" cy="134" rx="21" ry="19" fill={p.dark} opacity="0.42" />;
  if (species === "panda")
    return (
      <g fill={PANDA_INK} opacity="0.5">
        <ellipse cx="98" cy="138" rx="17" ry="21" transform="rotate(24 98 138)" />
        <ellipse cx="142" cy="138" rx="17" ry="21" transform="rotate(-24 142 138)" />
      </g>
    );
  if (species === "fox") return <path d="M70 140 Q96 128 120 150 Q144 128 170 140 Q164 180 120 184 Q76 180 70 140Z" fill="#fff" opacity="0.9" />;
  if (species === "penguin") return <path d="M120 112 C100 92 64 100 66 136 C68 166 98 178 120 168 C142 178 172 166 174 136 C176 100 140 92 120 112Z" fill="#fff" opacity="0.95" />;
  if (species === "hamster") {
    const rx = stage >= 2 ? 25 : 20;
    const ry = stage >= 2 ? 21 : 17;
    return (
      <g fill="#fff" stroke={p.dark} strokeOpacity="0.25" strokeWidth="2">
        <ellipse cx="74" cy="160" rx={rx} ry={ry} />
        <ellipse cx="166" cy="160" rx={rx} ry={ry} />
      </g>
    );
  }
  if (species === "frog" && stage >= 2)
    return (
      <g fill={p.dark} opacity="0.35">
        <circle cx="54" cy="140" r="7" />
        <circle cx="62" cy="122" r="4.5" />
        <circle cx="186" cy="140" r="7" />
        <circle cx="178" cy="122" r="4.5" />
        <circle cx="64" cy="176" r="5" />
        <circle cx="176" cy="176" r="5" />
      </g>
    );
  return null;
}

function Tail({ species, stage, paint }: { species: Species; stage: Stage; paint: Paint }) {
  const { flat, p, line, animate, sil } = paint;
  const body = flat(p.base);
  const edge = sil ? SIL : line;
  const op = sil ? 1 : 0.35;
  switch (species) {
    case "bunny":
      return <circle cx="198" cy="194" r={stage >= 2 ? 15 : 12} fill={flat("#fff")} stroke={edge} strokeOpacity={op} strokeWidth="2" />;
    case "cat":
      return (
        <g className={animate ? "tail-swish" : ""} style={{ transformOrigin: "188px 194px" }}>
          <path d="M186 194 C222 188 228 150 214 124" stroke={edge} strokeWidth={stage >= 2 ? 17 : 14} strokeOpacity={sil ? 1 : 0.45} fill="none" strokeLinecap="round" />
          <path d="M186 194 C222 188 228 150 214 124" stroke={body} strokeWidth={stage >= 2 ? 13 : 10} fill="none" strokeLinecap="round" />
          {!sil && stage >= 2 && <circle cx="214" cy="126" r="6" fill={p.dark} opacity="0.6" />}
        </g>
      );
    case "tiger":
      return (
        <g className={animate ? "tail-swish" : ""} style={{ transformOrigin: "188px 194px" }}>
          <path d="M186 194 C222 188 228 150 214 124" stroke={edge} strokeWidth="17" strokeOpacity={sil ? 1 : 0.45} fill="none" strokeLinecap="round" />
          <path d="M186 194 C222 188 228 150 214 124" stroke={body} strokeWidth="13" fill="none" strokeLinecap="round" />
          {!sil && <path d="M186 194 C222 188 228 150 214 124" stroke={p.dark} strokeOpacity="0.8" strokeWidth="13" strokeDasharray="5 11" fill="none" />}
        </g>
      );
    case "puppy":
      return (
        <g className={animate ? "tail-wag" : ""} style={{ transformOrigin: "190px 186px" }}>
          <path d="M190 186 C208 176 214 158 206 146" stroke={edge} strokeWidth="15" strokeOpacity={sil ? 1 : 0.45} fill="none" strokeLinecap="round" />
          <path d="M190 186 C208 176 214 158 206 146" stroke={body} strokeWidth="11" fill="none" strokeLinecap="round" />
        </g>
      );
    case "bear":
      return <circle cx="196" cy="198" r="10" fill={body} stroke={edge} strokeOpacity={op} strokeWidth="2" />;
    case "chick":
      return <path d="M188 176 L214 166 L204 180 L218 184 L192 194Z" fill={body} stroke={edge} strokeOpacity={op} strokeWidth="2" strokeLinejoin="round" />;
    case "panda":
      return <circle cx="196" cy="198" r="10" fill={flat(PANDA_INK)} stroke={edge} strokeOpacity={op} strokeWidth="2" />;
    case "hamster":
      return <circle cx="194" cy="202" r="7" fill={body} stroke={edge} strokeOpacity={op} strokeWidth="2" />;
    case "penguin":
      return <path d="M186 196 L210 204 L188 210Z" fill={flat(p.dark)} stroke={edge} strokeOpacity={op} strokeWidth="2" strokeLinejoin="round" />;
    case "fox": {
      const big = stage >= 2;
      const d = big ? "M184 196 C214 196 238 160 226 112 C212 128 196 140 182 168Z" : "M184 194 C206 194 222 166 214 132 C204 144 192 154 182 172Z";
      return (
        <g className={animate ? "tail-swish" : ""} style={{ transformOrigin: "186px 194px" }}>
          <path d={d} fill={body} stroke={edge} strokeOpacity={op} strokeWidth="2.5" strokeLinejoin="round" />
          {!sil && <path d={big ? "M226 112 C228 124 226 134 222 140 C214 136 210 130 212 126Z" : "M214 132 C216 140 215 148 212 152 C206 150 203 146 204 142Z"} fill="#fff" />}
        </g>
      );
    }
    case "lion":
      return (
        <g className={animate ? "tail-swish" : ""} style={{ transformOrigin: "188px 194px" }}>
          <path d="M186 196 C214 196 224 176 218 150" stroke={edge} strokeWidth="10" strokeOpacity={sil ? 1 : 0.45} fill="none" strokeLinecap="round" />
          <path d="M186 196 C214 196 224 176 218 150" stroke={body} strokeWidth="7" fill="none" strokeLinecap="round" />
          <circle cx="218" cy="146" r={stage >= 2 ? 11 : 8} fill={flat(p.dark)} />
        </g>
      );
    case "unicorn": {
      const cols = stage >= 2 ? RAINBOW : RAINBOW.slice(0, 2);
      return (
        <g className={animate ? "tail-swish" : ""} style={{ transformOrigin: "188px 194px" }}>
          {cols.map((c, i) => (
            <path key={c} d={`M184 ${196 - i * 3} C${214 + i * 2} ${194 - i * 4} ${226 + i * 3} ${160 - i * 6} ${212 + i * 4} ${128 - i * 4}`} stroke={flat(c)} strokeWidth="9" fill="none" strokeLinecap="round" />
          ))}
        </g>
      );
    }
    case "dino":
      return (
        <path
          d={stage >= 2 ? "M178 178 C208 182 230 196 238 216 C216 218 196 212 172 204Z" : "M180 184 C200 188 216 198 222 214 C206 214 192 210 176 204Z"}
          fill={body}
          stroke={edge}
          strokeOpacity={op}
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
      );
    default:
      return null;
  }
}

function Arms({ species, stage, mood, paint }: { species: Species; stage: Stage; mood: PetMood; paint: Paint }) {
  const { fill, line, sil } = paint;
  const edge = { stroke: line, strokeOpacity: sil ? 1 : 0.3, strokeWidth: 2 };
  if (species === "penguin" && mood !== "cheer") {
    const ry = stage >= 2 ? 30 : 24;
    return (
      <g fill={paint.flat(paint.p.dark)} {...edge}>
        <ellipse cx="42" cy="160" rx="10" ry={ry} transform="rotate(18 42 160)" />
        <ellipse cx="198" cy="160" rx="10" ry={ry} transform="rotate(-18 198 160)" />
      </g>
    );
  }
  if (species === "panda" && stage >= 2) {
    // 까만 팔 무늬: 기본 팔 모양에 먹물 색
    const ink = paint.flat(PANDA_INK);
    if (mood === "cheer")
      return (
        <g fill={ink}>
          <ellipse cx="44" cy="120" rx="12" ry="20" transform="rotate(-35 44 120)" />
          <ellipse cx="196" cy="120" rx="12" ry="20" transform="rotate(35 196 120)" />
        </g>
      );
    return (
      <g fill={ink}>
        <ellipse cx="44" cy="168" rx="11" ry="17" transform="rotate(25 44 168)" />
        <ellipse cx="196" cy="168" rx="11" ry="17" transform="rotate(-25 196 168)" />
      </g>
    );
  }
  if (species === "chick" && stage >= 2 && mood !== "cheer") {
    return (
      <g fill={fill("body")} {...edge} strokeLinejoin="round">
        <path d="M52 142 C30 150 28 180 48 190 L52 180 L44 178 L56 170 L48 166 L60 158Z" />
        <path d="M188 142 C210 150 212 180 192 190 L188 180 L196 178 L184 170 L192 166 L180 158Z" />
      </g>
    );
  }
  if (mood === "cheer")
    return (
      <g>
        <ellipse cx="44" cy="120" rx="12" ry="20" fill={fill("body")} transform="rotate(-35 44 120)" {...edge} />
        <ellipse cx="196" cy="120" rx="12" ry="20" fill={fill("body")} transform="rotate(35 196 120)" {...edge} />
      </g>
    );
  if (mood === "love" || mood === "yummy" || mood === "shy")
    return (
      <g>
        <ellipse cx="72" cy="176" rx="11" ry="16" fill={fill("body")} transform="rotate(-50 72 176)" {...edge} />
        <ellipse cx="168" cy="176" rx="11" ry="16" fill={fill("body")} transform="rotate(50 168 176)" {...edge} />
      </g>
    );
  return (
    <g>
      <ellipse cx="44" cy="168" rx="11" ry="17" fill={fill("body")} transform="rotate(25 44 168)" {...edge} />
      <ellipse cx="196" cy="168" rx="11" ry="17" fill={fill("body")} transform="rotate(-25 196 168)" {...edge} />
    </g>
  );
}

function Tuft({ stage, paint }: { stage: Stage; paint: Paint }) {
  const { flat, p } = paint;
  return (
    <g stroke={flat(p.dark)} strokeWidth="4.5" fill="none" strokeLinecap="round">
      <path d="M114 78 C106 62 118 56 118 68" />
      <path d="M122 76 C124 58 138 60 130 72" />
      {stage >= 2 && <path d="M106 82 C94 70 102 60 108 72" />}
    </g>
  );
}

function Nose({ species, mood }: { species: Species; mood: PetMood }) {
  switch (species) {
    case "koala":
      return (
        <g>
          <ellipse cx="120" cy="150" rx="12" ry="14" fill={INK} />
          <ellipse cx="116" cy="145" rx="3.5" ry="2.5" fill="#fff" opacity="0.7" />
        </g>
      );
    case "lion":
      return (
        <g>
          <path d="M112 145 L128 145 L120 154Z" fill="#7A4A2A" strokeLinejoin="round" />
          {mood !== "sleeping" && (
            <g fill={INK} opacity="0.45">
              <circle cx="100" cy="156" r="1.8" />
              <circle cx="94" cy="151" r="1.8" />
              <circle cx="140" cy="156" r="1.8" />
              <circle cx="146" cy="151" r="1.8" />
            </g>
          )}
        </g>
      );
    case "fox":
    case "panda":
      return (
        <g>
          <ellipse cx="120" cy="147.5" rx="6.5" ry="5" fill={INK} />
          <ellipse cx="118" cy="146" rx="2" ry="1.3" fill="#fff" opacity="0.8" />
        </g>
      );
    case "frog":
      return (
        <g fill={INK} opacity="0.55">
          <circle cx="114" cy="148" r="1.9" />
          <circle cx="126" cy="148" r="1.9" />
        </g>
      );
    case "bunny":
    case "cat":
    case "tiger":
    case "hamster":
    case "unicorn":
      return (
        <g>
          <path d="M114.5 146 Q120 143.5 125.5 146 Q122.5 152 120 152.5 Q117.5 152 114.5 146Z" fill="#FF8FA3" />
          {(species === "cat" || species === "tiger") && mood !== "sleeping" && (
            <g stroke={INK} strokeOpacity="0.55" strokeWidth="2" strokeLinecap="round">
              <path d="M60 148 L82 153" />
              <path d="M60 160 L82 158" />
              <path d="M180 148 L158 153" />
              <path d="M180 160 L158 158" />
            </g>
          )}
        </g>
      );
    case "puppy":
    case "bear":
      return (
        <g>
          <ellipse cx="120" cy="147.5" rx="7.5" ry="5.5" fill={INK} />
          <ellipse cx="117.5" cy="145.8" rx="2.4" ry="1.5" fill="#fff" opacity="0.8" />
        </g>
      );
    case "dino":
      return (
        <g fill={INK} opacity="0.55">
          <circle cx="114" cy="148" r="1.9" />
          <circle cx="126" cy="148" r="1.9" />
        </g>
      );
    default:
      return null;
  }
}

/* ---------------- 얼굴(표정 16종) ---------------- */

const SMILE_EYES: PetMood[] = ["happy", "cheer", "shy", "proud", "yummy"];
const OPEN_BEAK: PetMood[] = ["happy", "cheer", "giggle", "surprised", "yummy", "love", "proud", "wink"];

function Heart({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return <path transform={`translate(${x} ${y}) scale(${s})`} d="M0 6 C-12 -3 -8 -12 0 -6 C8 -12 12 -3 0 6Z" fill="#FF4F7B" />;
}

function OpenEyes({ gaze, animate, big = false }: { gaze?: { x: number; y: number }; animate: boolean; big?: boolean }) {
  const gx = Math.max(-1, Math.min(1, gaze?.x ?? 0)) * 4;
  const gy = Math.max(-1, Math.min(1, gaze?.y ?? 0)) * 3;
  const rx = big ? 13 : 11;
  const ry = big ? 15.5 : 13.5;
  return (
    <g transform={`translate(${gx} ${gy})`}>
      <g className={animate ? "pet-blink" : ""} style={{ transformOrigin: "120px 138px" }}>
        <ellipse cx="95" cy="138" rx={rx} ry={ry} fill={INK} />
        <ellipse cx="145" cy="138" rx={rx} ry={ry} fill={INK} />
        <circle cx="91" cy="132" r={big ? 5.6 : 4.6} fill="#fff" />
        <circle cx="141" cy="132" r={big ? 5.6 : 4.6} fill="#fff" />
        <circle cx="99" cy="143" r="2.2" fill="#fff" opacity="0.9" />
        <circle cx="149" cy="143" r="2.2" fill="#fff" opacity="0.9" />
      </g>
    </g>
  );
}

function Face({ mood, cheek, animate, beak, gaze, talking, low }: { mood: PetMood; cheek: string; animate: boolean; beak: boolean; gaze?: { x: number; y: number }; talking: boolean; /** 코가 커서 입을 조금 아래에(코알라) */ low: boolean }) {
  const sad = mood === "worried" || mood === "sad";
  const blush = mood === "shy" || mood === "love" || mood === "giggle";
  return (
    <g>
      {/* 눈썹 */}
      {sad && (
        <g stroke={INK} strokeWidth="3.6" strokeLinecap="round" fill="none">
          <path d="M82 118 Q92 110 104 114" transform="rotate(-10 93 114)" />
          <path d="M136 114 Q148 110 158 118" transform="rotate(10 147 114)" />
        </g>
      )}
      {mood === "surprised" && (
        <g stroke={INK} strokeWidth="3.4" strokeLinecap="round" fill="none">
          <path d="M84 112 Q94 104 104 110" />
          <path d="M136 110 Q146 104 156 112" />
        </g>
      )}
      {mood === "curious" && <path d="M136 112 Q146 104 157 110" stroke={INK} strokeWidth="3.4" strokeLinecap="round" fill="none" />}

      {/* 눈 */}
      {mood === "sleepy" ? (
        <g stroke={INK} strokeWidth="4" strokeLinecap="round" fill="none">
          <path d="M86 140 Q95 146 104 140" />
          <path d="M136 140 Q145 146 154 140" />
        </g>
      ) : mood === "sleeping" ? (
        <g stroke={INK} strokeWidth="4" strokeLinecap="round" fill="none">
          <path d="M85 138 Q95 146 105 138" />
          <path d="M135 138 Q145 146 155 138" />
        </g>
      ) : SMILE_EYES.includes(mood) ? (
        <g stroke={INK} strokeWidth="5" strokeLinecap="round" fill="none">
          <path d="M84 142 Q95 128 106 142" />
          <path d="M134 142 Q145 128 156 142" />
        </g>
      ) : mood === "giggle" ? (
        <g stroke={INK} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <path d="M86 130 L102 138 L86 146" />
          <path d="M154 130 L138 138 L154 146" />
        </g>
      ) : mood === "love" ? (
        <g>
          <Heart x={95} y={139} s={1.25} />
          <Heart x={145} y={139} s={1.25} />
        </g>
      ) : mood === "wink" ? (
        <g>
          <ellipse cx="95" cy="138" rx="11" ry="13.5" fill={INK} />
          <circle cx="91" cy="132" r="4.6" fill="#fff" />
          <path d="M134 140 Q145 130 156 140" stroke={INK} strokeWidth="5" strokeLinecap="round" fill="none" />
        </g>
      ) : mood === "dizzy" ? (
        <g stroke={INK} strokeWidth="3.4" strokeLinecap="round" fill="none">
          <path d="M93 138 a2 2 0 1 1 4 0 a5 5 0 1 1 -10 0 a8 8 0 1 1 16 0 a11 11 0 1 1 -22 0" />
          <path d="M143 138 a2 2 0 1 1 4 0 a5 5 0 1 1 -10 0 a8 8 0 1 1 16 0 a11 11 0 1 1 -22 0" />
        </g>
      ) : (
        <OpenEyes gaze={mood === "idle" || mood === "curious" ? gaze : undefined} animate={animate} big={mood === "surprised"} />
      )}

      {/* 볼 */}
      <ellipse cx="76" cy="158" rx={blush ? 16 : 12} ry={blush ? 9 : 7} fill={cheek} opacity={blush ? 0.9 : 0.55} />
      <ellipse cx="164" cy="158" rx={blush ? 16 : 12} ry={blush ? 9 : 7} fill={cheek} opacity={blush ? 0.9 : 0.55} />
      {blush && (
        <g stroke="#fff" strokeOpacity="0.8" strokeWidth="1.8" strokeLinecap="round">
          <path d="M70 156 L74 160" />
          <path d="M78 156 L82 160" />
          <path d="M158 156 L162 160" />
          <path d="M166 156 L170 160" />
        </g>
      )}
      {/* 눈물: 속상 */}
      {mood === "sad" && <path d="M154 150 Q160 162 154 166 Q148 162 154 150Z" fill="#7cc4ff" opacity="0.9" />}
      {/* 땀방울: 놀람 */}
      {mood === "surprised" && <path d="M170 112 Q176 122 170 126 Q164 122 170 112Z" fill="#9AD8FF" />}

      {/* 입 */}
      {talking ? (
        <g transform={low ? "translate(0 13)" : undefined}>
          <g className="talk-rest">{beak ? <Beak open={OPEN_BEAK.includes(mood)} /> : <Mouth mood={mood} />}</g>
          <g className="talk-say">{beak ? <SayingBeak /> : <SayingMouth low={mood === "sad" || mood === "worried"} />}</g>
        </g>
      ) : beak ? (
        <Beak open={OPEN_BEAK.includes(mood)} />
      ) : (
        <Mouth mood={mood} />
      )}
    </g>
  );
}

function Mouth({ mood }: { mood: PetMood }) {
  const s = { stroke: INK, fill: "none", strokeLinecap: "round" as const };
  switch (mood) {
    case "worried":
      return <path d="M108 160 Q114 154 120 160 Q126 166 132 160" strokeWidth="3.4" {...s} />;
    case "sad":
      return <path d="M110 164 Q120 152 130 164" strokeWidth="3.6" {...s} />;
    case "shy":
      return <path d="M114 158 Q120 162 126 158" strokeWidth="3.4" {...s} />;
    case "proud":
      return <path d="M104 154 Q120 170 136 154" strokeWidth="4" {...s} />;
    case "surprised":
      return <ellipse cx="120" cy="162" rx="6.5" ry="8" fill={INK} />;
    case "sleeping":
      return <ellipse cx="120" cy="160" rx="4" ry="3" fill={INK} opacity="0.8" />;
    case "curious":
      return <ellipse cx="124" cy="160" rx="4" ry="3.5" fill={INK} />;
    case "dizzy":
      return <path d="M106 160 Q111 155 116 160 Q121 165 126 160 Q131 155 136 160" strokeWidth="3.2" {...s} />;
    case "yummy":
      return (
        <g>
          <path d="M106 154 Q120 168 134 154" strokeWidth="3.8" {...s} />
          <ellipse cx="127" cy="163" rx="6" ry="6.5" fill="#FF7A8A" />
          <path d="M127 159 L127 165" stroke="#E2546A" strokeWidth="1.5" strokeLinecap="round" />
        </g>
      );
    case "giggle":
      return (
        <g>
          <path d="M104 152 Q120 178 136 152Z" fill={INK} />
          <path d="M111 163 Q120 171 129 163 Q120 158 111 163Z" fill="#FF7A8A" />
        </g>
      );
    case "love":
    case "wink":
      return (
        <g>
          <path d="M110 154 Q120 168 130 154Z" fill={INK} />
          <path d="M114 160 Q120 165 126 160 Q120 157 114 160Z" fill="#FF7A8A" />
        </g>
      );
    case "happy":
    case "cheer":
      return (
        <g>
          <path d="M108 154 Q120 172 132 154Z" fill={INK} />
          <path d="M113 162 Q120 168 127 162 Q120 158 113 162Z" fill="#FF7A8A" />
        </g>
      );
    default:
      return <path d="M110 154 Q115 160 120 155 Q125 160 130 154" strokeWidth="3.4" strokeLinejoin="round" {...s} />;
  }
}

/** 말하는 입: 소리가 크면 크게 벌어진다 */
function SayingMouth({ low }: { low: boolean }) {
  return (
    <g className="talk-jaw">
      <path d={low ? "M110 160 Q120 150 130 160 Q132 170 120 172 Q108 170 110 160Z" : "M107 155 Q120 151 133 155 Q132 173 120 174 Q108 173 107 155Z"} fill={INK} />
      <path d="M112 168 Q120 162 128 168 Q125 173 120 173 Q115 173 112 168Z" fill="#FF7A8A" />
    </g>
  );
}

/** 말하는 부리: 아랫부리가 소리에 맞춰 열린다 */
function SayingBeak() {
  return (
    <g strokeLinejoin="round" stroke="#E07F00" strokeWidth="1.5">
      <path d="M112 154 L128 154 L126 160 L114 160Z" fill="#B3402A" stroke="none" className="talk-throat" />
      <path className="talk-lower" d="M111 155 L129 155 Q120 167 111 155Z" fill="#FF8A1F" />
      <path d="M108 151 Q120 140 132 151 L120 157Z" fill="#FFA62B" />
    </g>
  );
}

function Beak({ open }: { open: boolean }) {
  return open ? (
    <g strokeLinejoin="round">
      <path d="M108 150 Q120 140 132 150 L120 156Z" fill="#FFA62B" stroke="#E07F00" strokeWidth="1.5" />
      <path d="M110 158 L120 156 L130 158 Q120 170 110 158Z" fill="#FF8A1F" stroke="#E07F00" strokeWidth="1.5" />
      <path d="M113 158 L127 158 Q120 165 113 158Z" fill="#B3402A" opacity="0.6" />
    </g>
  ) : (
    <g strokeLinejoin="round">
      <path d="M108 151 Q120 141 132 151 Q120 166 108 151Z" fill="#FFA62B" stroke="#E07F00" strokeWidth="1.5" />
      <path d="M109 152 L131 152" stroke="#E07F00" strokeWidth="1.5" />
    </g>
  );
}

/* ---------------- 가방 무늬 ---------------- */

function BagPattern({ kind }: { kind: BagKind }) {
  if (kind === "dots")
    return (
      <g fill="#fff" opacity="0.85">
        {[[162, 130], [184, 128], [198, 142], [170, 184], [192, 180]].map(([x, y]) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r="4.5" />
        ))}
      </g>
    );
  if (kind === "stripes")
    return (
      <g stroke="#fff" strokeWidth="5" opacity="0.75" strokeLinecap="round">
        <path d="M156 132 H202" />
        <path d="M156 142 H202" />
        <path d="M156 180 H202" />
      </g>
    );
  if (kind === "hearts")
    return (
      <g fill="#FF8FB1">
        {[[166, 134], [192, 132], [182, 184]].map(([x, y]) => (
          <path key={`${x}-${y}`} transform={`translate(${x} ${y}) scale(.7)`} d="M0 6 C-12 -3 -8 -12 0 -6 C8 -12 12 -3 0 6Z" />
        ))}
      </g>
    );
  if (kind === "rainbow")
    return (
      <g fill="none" strokeWidth="4" strokeLinecap="round">
        <path d="M158 142 Q180 114 202 142" stroke="#FF6B6B" />
        <path d="M164 142 Q180 122 196 142" stroke="#FFD43B" />
        <path d="M170 142 Q180 130 190 142" stroke="#69DB7C" />
      </g>
    );
  return (
    <g fill="#FFE066">
      {[[168, 134], [194, 132], [182, 184]].map(([x, y]) => (
        <path key={`${x}-${y}`} transform={`translate(${x} ${y}) scale(0.5)`} d="M0 -12 L3.5 -4 L12 -3.5 L5.5 2.5 L7.5 11 L0 6.5 L-7.5 11 L-5.5 2.5 L-12 -3.5 L-3.5 -4Z" />
      ))}
    </g>
  );
}

/* ---------------- 알(동물마다 무늬가 다르다) ---------------- */

export const EGG_PATH = "M120 38 C162 38 188 100 188 146 C188 190 158 212 120 212 C82 212 52 190 52 146 C52 100 78 38 120 38Z";

function Egg({ paint, fill, species }: { paint: Paint; fill: string; species: Species }) {
  const { sil, p, animate } = paint;
  return (
    <g className={animate ? "egg-wobble" : ""} style={{ transformOrigin: "120px 212px" }}>
      <path d={EGG_PATH} fill={fill} stroke={sil ? SIL : p.dark} strokeOpacity={sil ? 1 : 0.3} strokeWidth="2.5" />
      {!sil && (
        <g>
          <EggPattern species={species} spot={p.eggSpot} />
          <ellipse cx="96" cy="82" rx="11" ry="24" fill="#fff" opacity="0.7" transform="rotate(-24 96 82)" />
        </g>
      )}
    </g>
  );
}

export function EggPattern({ species, spot }: { species: Species; spot: string }) {
  switch (species) {
    case "bunny":
      return (
        <g fill={spot} opacity="0.55">
          {[[92, 130, 1.1], [148, 104, 0.9], [150, 172, 1.2], [106, 182, 0.8]].map(([x, y, s]) => (
            <path key={x} transform={`translate(${x} ${y}) scale(${s})`} d="M0 6 C-12 -3 -8 -12 0 -6 C8 -12 12 -3 0 6Z" />
          ))}
        </g>
      );
    case "cat":
      return (
        <g stroke={spot} strokeWidth="7" strokeLinecap="round" opacity="0.5" fill="none">
          <path d="M66 120 Q80 126 92 120" />
          <path d="M60 150 Q76 156 90 150" />
          <path d="M150 116 Q164 122 176 116" />
          <path d="M152 148 Q166 154 180 148" />
        </g>
      );
    case "puppy":
      return (
        <g fill={spot} opacity="0.5">
          {[[96, 140], [146, 112], [140, 176]].map(([x, y]) => (
            <g key={x} transform={`translate(${x} ${y})`}>
              <ellipse cx="0" cy="4" rx="8" ry="7" />
              <circle cx="-9" cy="-6" r="3.6" />
              <circle cx="-2" cy="-10" r="3.6" />
              <circle cx="6" cy="-9" r="3.6" />
              <circle cx="11" cy="-2" r="3.4" />
            </g>
          ))}
        </g>
      );
    case "bear":
      return (
        <g fill={spot} opacity="0.45">
          <circle cx="92" cy="136" r="17" />
          <circle cx="150" cy="110" r="12" />
          <circle cx="146" cy="172" r="19" />
        </g>
      );
    case "chick":
      return (
        <g>
          <path d="M60 140 L76 128 L90 142 L106 128 L120 142 L134 128 L150 142 L164 128 L180 140" stroke={spot} strokeWidth="6" fill="none" strokeLinejoin="round" opacity="0.6" />
          <circle cx="98" cy="170" r="6" fill={spot} opacity="0.45" />
          <circle cx="142" cy="96" r="6" fill={spot} opacity="0.45" />
        </g>
      );
    case "panda":
      return (
        <g fill={PANDA_INK} opacity="0.4">
          {[[90, 120], [150, 104], [146, 168], [100, 178]].map(([x, y]) => (
            <g key={x}>
              <circle cx={x - 6} cy={y} r="6" />
              <circle cx={x + 6} cy={y} r="6" />
            </g>
          ))}
        </g>
      );
    case "fox":
      return (
        <g fill={spot} opacity="0.55">
          {[[92, 126, -20], [150, 106, 20], [146, 170, -10], [100, 182, 15]].map(([x, y, a]) => (
            <path key={x} transform={`translate(${x} ${y}) rotate(${a})`} d="M0 -12 L4 -4 L12 -6 L7 2 L10 10 L0 6 L-10 10 L-7 2 L-12 -6 L-4 -4Z" />
          ))}
        </g>
      );
    case "penguin":
      return (
        <g stroke={spot} strokeWidth="6" fill="none" strokeLinecap="round" opacity="0.55">
          <path d="M62 128 Q74 118 86 128 T110 128" />
          <path d="M132 112 Q144 102 156 112 T180 112" />
          <path d="M66 172 Q80 162 94 172 T122 172 T150 172" />
        </g>
      );
    case "hamster":
      return (
        <g fill={spot} opacity="0.55">
          {[[90, 120, -30], [148, 104, 20], [152, 168, -15], [104, 178, 30], [126, 140, 0]].map(([x, y, a]) => (
            <ellipse key={x} cx={x} cy={y} rx="5" ry="9" transform={`rotate(${a} ${x} ${y})`} />
          ))}
        </g>
      );
    case "koala":
      return (
        <g fill={spot} opacity="0.5">
          {[[92, 126, -35], [150, 106, 35], [148, 168, -20], [102, 180, 25]].map(([x, y, a]) => (
            <g key={x} transform={`rotate(${a} ${x} ${y})`}>
              <ellipse cx={x} cy={y} rx="7" ry="14" />
            </g>
          ))}
        </g>
      );
    case "frog":
      return (
        <g opacity="0.55">
          {[[92, 128, 12], [150, 106, 9], [146, 168, 14], [102, 182, 8]].map(([x, y, r]) => (
            <g key={x}>
              <circle cx={x} cy={y} r={r} fill={spot} />
              <circle cx={x} cy={y} r={r * 0.45} fill="#fff" />
            </g>
          ))}
        </g>
      );
    case "lion":
      return (
        <g fill={spot} opacity="0.55">
          {[[96, 130], [148, 106], [144, 172]].map(([x, y]) => (
            <g key={x} transform={`translate(${x} ${y})`}>
              <circle r="8" />
              {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
                <rect key={a} x="-2" y="-16" width="4" height="6" rx="2" transform={`rotate(${a})`} />
              ))}
            </g>
          ))}
        </g>
      );
    case "unicorn":
      return (
        <g>
          {RAINBOW.slice(0, 4).map((c, i) => (
            <path key={c} d={`M${70 + i * 6} 160 Q120 ${96 + i * 6} ${170 - i * 6} 160`} stroke={c} strokeWidth="5" fill="none" opacity="0.6" />
          ))}
          {[[94, 112], [150, 100], [120, 186]].map(([x, y]) => (
            <path key={x} transform={`translate(${x} ${y})`} d="M0 -8 L2.2 -2.2 L8 0 L2.2 2.2 L0 8 L-2.2 2.2 L-8 0 L-2.2 -2.2Z" fill="#FFD43B" opacity="0.8" />
          ))}
        </g>
      );
    case "dino":
      return (
        <g fill={spot} opacity="0.5">
          {[[88, 128], [150, 104], [148, 166], [102, 180]].map(([x, y]) => (
            <path key={x} transform={`translate(${x} ${y})`} d="M-10 6 L0 -10 L10 6Z" />
          ))}
        </g>
      );
    default:
      return (
        <g>
          <ellipse cx="92" cy="128" rx="13" ry="10" fill={spot} opacity="0.5" />
          <ellipse cx="146" cy="104" rx="10" ry="8" fill={spot} opacity="0.45" />
          <ellipse cx="150" cy="168" rx="15" ry="11" fill={spot} opacity="0.5" />
          <ellipse cx="108" cy="182" rx="9" ry="7" fill={spot} opacity="0.4" />
          <path d="M66 150 L84 140 L96 154 L112 142 L126 156 L142 144 L158 156 L174 146" stroke="#fff" strokeWidth="3" fill="none" strokeLinejoin="round" opacity="0.6" />
        </g>
      );
  }
}
