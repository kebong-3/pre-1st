"use client";

import { useId } from "react";
import type { PetLook } from "@/lib/decor";
import { PALETTES, type PetColor, type Stage } from "@/lib/pet";

export type PetMood = "idle" | "happy" | "cheer" | "sleepy" | "worried" | "sad" | "shy" | "proud";

type Props = {
  color: PetColor;
  stage: Stage;
  mood?: PetMood;
  size?: number;
  animate?: boolean;
  silhouette?: boolean;
  className?: string;
  title?: string;
  /** 꾸미기(모자 색·가방 무늬·이름표 스티커) */
  look?: PetLook;
};

const INK = "#2B2140";

/**
 * 「내일은 1학년」 오리지널 펫. 말랑한 찹쌀떡 같은 몸에 귀가 자라고,
 * 단계마다 새싹 → 노란 모자·책가방 → 이름표·반짝이 오라가 더해진다.
 */
export default function Pet({ color, stage, mood = "idle", size = 220, animate = true, silhouette = false, className = "", title, look }: Props) {
  const uid = useId().replace(/:/g, "");
  const p = PALETTES[color];
  const id = (n: string) => `${n}-${uid}`;
  const fill = (n: string) => (silhouette ? "#3b3355" : `url(#${id(n)})`);
  const flat = (c: string) => (silhouette ? "#3b3355" : c);

  // 단계별 몸 크기
  const scale = stage === 1 ? 0.8 : stage === 2 ? 0.9 : 1;
  const hasHat = stage >= 3 || Boolean(look?.hat);
  const hasBag = stage >= 3 || Boolean(look?.bag);
  const hatTop = look?.hat?.top;
  const hatRim = look?.hat?.rim ?? "#FFB000";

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
        <radialGradient id={id("body")} cx="38%" cy="30%" r="80%">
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
      </defs>

      {/* 그림자 */}
      <ellipse cx="120" cy="216" rx={stage === 0 ? 50 : 62 * scale} ry="9" fill="#2B2140" opacity="0.16" className={animate ? "pet-shadow" : ""} />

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
        <Egg animate={animate} fill={fill("egg")} spot={flat(p.eggSpot)} silhouette={silhouette} />
      ) : (
        <g className={animate ? (mood === "cheer" ? "pet-jump" : "pet-bob") : ""} style={{ transformOrigin: "120px 214px" }}>
          <g transform={`translate(120 214) scale(${scale}) translate(-120 -214)`}>
            {/* 책가방(몸 뒤) */}
            {hasBag && (
              <g>
                <rect x="150" y="118" width="58" height="72" rx="18" fill={fill("bag")} />
                <rect x="160" y="150" width="40" height="22" rx="8" fill={flat("#2F74D6")} opacity="0.6" />
                {!silhouette && look?.bag && <BagPattern kind={look.bag} />}
              </g>
            )}

            {/* 귀 */}
            {stage === 1 && (
              <g>
                <ellipse cx="86" cy="86" rx="16" ry="18" fill={fill("ear")} transform="rotate(-20 86 86)" />
                <ellipse cx="154" cy="86" rx="16" ry="18" fill={fill("ear")} transform="rotate(20 154 86)" />
                <ellipse cx="87" cy="88" rx="8" ry="10" fill={flat(p.ear)} transform="rotate(-20 87 88)" />
                <ellipse cx="153" cy="88" rx="8" ry="10" fill={flat(p.ear)} transform="rotate(20 153 88)" />
              </g>
            )}
            {stage >= 2 && (
              <g className={animate ? "ear-wiggle" : ""} style={{ transformOrigin: "120px 100px" }}>
                <path d="M78 104 C60 70 62 34 80 30 C98 28 104 66 100 98Z" fill={fill("ear")} />
                <path d="M162 104 C180 70 178 34 160 30 C142 28 136 66 140 98Z" fill={fill("ear")} />
                <path d="M83 96 C72 72 72 46 81 42 C90 42 94 70 93 94Z" fill={flat(p.ear)} />
                <path d="M157 96 C168 72 168 46 159 42 C150 42 146 70 147 94Z" fill={flat(p.ear)} />
              </g>
            )}

            {/* 몸 */}
            <path d="M120 74 C172 74 200 114 200 158 C200 196 166 214 120 214 C74 214 40 196 40 158 C40 114 68 74 120 74Z" fill={fill("body")} />
            {/* 배 */}
            <ellipse cx="120" cy="178" rx="46" ry="30" fill={silhouette ? "#3b3355" : `url(#${id("belly")})`} opacity="0.95" />
            {/* 윤기 */}
            {!silhouette && <ellipse cx="86" cy="100" rx="22" ry="11" fill="#fff" opacity="0.55" transform="rotate(-24 86 100)" />}

            {/* 팔 */}
            {mood === "cheer" ? (
              <g>
                <ellipse cx="44" cy="120" rx="12" ry="20" fill={fill("body")} transform="rotate(-35 44 120)" />
                <ellipse cx="196" cy="120" rx="12" ry="20" fill={fill("body")} transform="rotate(35 196 120)" />
              </g>
            ) : (
              <g>
                <ellipse cx="44" cy="168" rx="11" ry="17" fill={fill("body")} transform="rotate(25 44 168)" />
                <ellipse cx="196" cy="168" rx="11" ry="17" fill={fill("body")} transform="rotate(-25 196 168)" />
              </g>
            )}

            {/* 발 */}
            <ellipse cx="94" cy="212" rx="17" ry="9" fill={flat(p.dark)} />
            <ellipse cx="146" cy="212" rx="17" ry="9" fill={flat(p.dark)} />

            {/* 책가방 끈 */}
            {hasBag && (
              <g>
                <path d="M58 124 C54 150 58 176 70 196" stroke={flat("#3D8BF2")} strokeWidth="8" fill="none" strokeLinecap="round" />
                <path d="M182 124 C186 150 182 176 170 196" stroke={flat("#3D8BF2")} strokeWidth="8" fill="none" strokeLinecap="round" />
              </g>
            )}

            {/* 얼굴 */}
            {!silhouette && <Face mood={mood} cheek={p.cheek} animate={animate} />}

            {/* 1학년 이름표 */}
            {look?.sticker && !silhouette ? (
              <g transform="translate(130 164) rotate(-6)">
                <rect x="0" y="0" width="40" height="32" rx="9" fill="#fff" stroke="#FFC233" strokeWidth="3" />
                <text x="20" y="23" fontSize="20" textAnchor="middle">
                  {look.sticker}
                </text>
              </g>
            ) : stage === 4 && !silhouette && (
              <g transform="translate(132 168) rotate(-6)">
                <rect x="0" y="0" width="38" height="26" rx="7" fill="#fff" stroke="#FFC233" strokeWidth="3" />
                <path d="M19 5 L21.6 10.4 L27.5 11 L23 15 L24.3 20.8 L19 17.8 L13.7 20.8 L15 15 L10.5 11 L16.4 10.4Z" fill="#FFC233" />
              </g>
            )}

            {/* 노란 모자 */}
            {hasHat && (
              <g>
                <path d="M70 92 C70 52 170 52 170 92 C150 84 90 84 70 92Z" fill={hatTop ? flat(hatTop) : fill("hat")} />
                <path d="M62 94 C90 82 150 82 178 94 C178 100 172 104 166 102 C140 94 100 94 74 102 C68 104 62 100 62 94Z" fill={flat(hatRim)} />
                {!silhouette && <ellipse cx="100" cy="66" rx="14" ry="6" fill="#fff" opacity="0.55" transform="rotate(-15 100 66)" />}
                {stage === 4 && <circle cx="120" cy="70" r="9" fill={flat("#FF7A59")} />}
              </g>
            )}

            {/* 새싹 */}
            {stage >= 2 && (
              <g className={animate ? "sprout-sway" : ""} style={{ transformOrigin: `120px ${hasHat ? 58 : 76}px` }}>
                <path d={`M120 ${hasHat ? 58 : 76} C120 ${hasHat ? 46 : 64} 121 ${hasHat ? 40 : 58} 122 ${hasHat ? 36 : 54}`} stroke={flat("#4CB85C")} strokeWidth="4" fill="none" strokeLinecap="round" />
                <path d={`M122 ${hasHat ? 40 : 58} C110 ${hasHat ? 26 : 44} 96 ${hasHat ? 32 : 50} 100 ${hasHat ? 42 : 60} C108 ${hasHat ? 46 : 64} 118 ${hasHat ? 44 : 62} 122 ${hasHat ? 40 : 58}Z`} fill={fill("leaf")} />
                <path d={`M122 ${hasHat ? 38 : 56} C134 ${hasHat ? 22 : 40} 150 ${hasHat ? 26 : 44} 146 ${hasHat ? 38 : 56} C138 ${hasHat ? 44 : 62} 128 ${hasHat ? 42 : 60} 122 ${hasHat ? 38 : 56}Z`} fill={fill("leaf")} />
              </g>
            )}
          </g>
        </g>
      )}
    </svg>
  );
}

function Face({ mood, cheek, animate }: { mood: PetMood; cheek: string; animate: boolean }) {
  const happy = mood === "happy" || mood === "cheer" || mood === "shy" || mood === "proud";
  const brows = mood === "worried" || mood === "sad";
  return (
    <g>
      {/* 눈썹: 걱정·속상 */}
      {brows && (
        <g stroke={INK} strokeWidth="3.6" strokeLinecap="round" fill="none">
          <path d="M82 118 Q92 110 104 114" transform="rotate(-10 93 114)" />
          <path d="M136 114 Q148 110 158 118" transform="rotate(10 147 114)" />
        </g>
      )}
      {/* 눈 */}
      {mood === "sleepy" ? (
        <g stroke={INK} strokeWidth="4" strokeLinecap="round" fill="none">
          <path d="M86 140 Q95 146 104 140" />
          <path d="M136 140 Q145 146 154 140" />
        </g>
      ) : happy ? (
        <g stroke={INK} strokeWidth="5" strokeLinecap="round" fill="none">
          <path d="M84 142 Q95 128 106 142" />
          <path d="M134 142 Q145 128 156 142" />
        </g>
      ) : (
        <g className={animate ? "pet-blink" : ""} style={{ transformOrigin: "120px 138px" }}>
          <ellipse cx="95" cy="138" rx="11" ry="13.5" fill={INK} />
          <ellipse cx="145" cy="138" rx="11" ry="13.5" fill={INK} />
          <circle cx="91" cy="132" r="4.6" fill="#fff" />
          <circle cx="141" cy="132" r="4.6" fill="#fff" />
          <circle cx="99" cy="143" r="2.2" fill="#fff" opacity="0.9" />
          <circle cx="149" cy="143" r="2.2" fill="#fff" opacity="0.9" />
        </g>
      )}
      {/* 볼 */}
      <ellipse cx="76" cy="158" rx={mood === "shy" ? 16 : 12} ry={mood === "shy" ? 9 : 7} fill={cheek} opacity={mood === "shy" ? 0.9 : 0.55} />
      <ellipse cx="164" cy="158" rx={mood === "shy" ? 16 : 12} ry={mood === "shy" ? 9 : 7} fill={cheek} opacity={mood === "shy" ? 0.9 : 0.55} />
      {/* 눈물: 속상 */}
      {mood === "sad" && <path d="M154 150 Q160 162 154 166 Q148 162 154 150Z" fill="#7cc4ff" opacity="0.9" />}
      {/* 입 */}
      {mood === "worried" ? (
        <path d="M108 160 Q114 154 120 160 Q126 166 132 160" stroke={INK} strokeWidth="3.4" fill="none" strokeLinecap="round" />
      ) : mood === "sad" ? (
        <path d="M110 164 Q120 152 130 164" stroke={INK} strokeWidth="3.6" fill="none" strokeLinecap="round" />
      ) : mood === "shy" ? (
        <path d="M114 158 Q120 162 126 158" stroke={INK} strokeWidth="3.4" fill="none" strokeLinecap="round" />
      ) : mood === "proud" ? (
        <path d="M104 154 Q120 170 136 154" stroke={INK} strokeWidth="4" fill="none" strokeLinecap="round" />
      ) : happy ? (
        <g>
          <path d="M108 154 Q120 172 132 154Z" fill={INK} />
          <path d="M113 162 Q120 168 127 162 Q120 158 113 162Z" fill="#FF7A8A" />
        </g>
      ) : (
        <path d="M110 154 Q115 160 120 155 Q125 160 130 154" stroke={INK} strokeWidth="3.4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      )}
    </g>
  );
}

function BagPattern({ kind }: { kind: "dots" | "stripes" | "stars" }) {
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
  return (
    <g fill="#FFE066">
      {[[168, 134], [194, 132], [182, 184]].map(([x, y]) => (
        <path key={`${x}-${y}`} transform={`translate(${x} ${y}) scale(0.5)`} d="M0 -12 L3.5 -4 L12 -3.5 L5.5 2.5 L7.5 11 L0 6.5 L-7.5 11 L-5.5 2.5 L-12 -3.5 L-3.5 -4Z" />
      ))}
    </g>
  );
}

function Egg({ animate, fill, spot, silhouette }: { animate: boolean; fill: string; spot: string; silhouette: boolean }) {
  return (
    <g className={animate ? "egg-wobble" : ""} style={{ transformOrigin: "120px 212px" }}>
      <path d="M120 38 C162 38 188 100 188 146 C188 190 158 212 120 212 C82 212 52 190 52 146 C52 100 78 38 120 38Z" fill={fill} />
      {!silhouette && (
        <g>
          <ellipse cx="92" cy="128" rx="13" ry="10" fill={spot} opacity="0.5" />
          <ellipse cx="146" cy="104" rx="10" ry="8" fill={spot} opacity="0.45" />
          <ellipse cx="150" cy="168" rx="15" ry="11" fill={spot} opacity="0.5" />
          <ellipse cx="108" cy="182" rx="9" ry="7" fill={spot} opacity="0.4" />
          <ellipse cx="96" cy="82" rx="11" ry="24" fill="#fff" opacity="0.7" transform="rotate(-24 96 82)" />
          <path d="M66 150 L84 140 L96 154 L112 142 L126 156 L142 144 L158 156 L174 146" stroke="#fff" strokeWidth="3" fill="none" strokeLinejoin="round" opacity="0.6" />
        </g>
      )}
    </g>
  );
}
