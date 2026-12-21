"use client";

/** 이야기 장면 그림: SVG 배경 + 내 펫 + 함께 나오는 이 + 소품 */

import { motion, useReducedMotion } from "motion/react";
import { useEffect, useState, type ReactNode } from "react";
import { antFoundLine, sceneAntKey, sceneAntSpot } from "@/lib/ants";
import { playSfx } from "@/lib/sfx";
import { speak } from "@/lib/tts";
import Pet, { type PetMood } from "@/components/game/Pet";
import { usePetLook } from "@/components/game/usePetLook";
import { CHARACTERS, CLASSMATES } from "@/lib/cast";
import { stageFromXp, type Stage } from "@/lib/pet";
import { BG_LABEL, type Scene, type SceneBg } from "@/lib/scene";
import { useAppStore } from "@/lib/store";

/** antId가 있으면 그림 어딘가에 숨은 개미 꼬물이가 있다(찾아도, 안 찾아도 괜찮음) */
export default function SceneArt({ scene, mood, antId }: { scene: Scene; mood?: PetMood; antId?: string }) {
  const pet = useAppStore((s) => s.pet);
  const grown = stageFromXp(useAppStore((s) => s.xp));
  const stage: Stage = grown === 0 ? 1 : grown;
  const look = usePetLook();
  const reduce = useReducedMotion();
  const w = scene.with;
  const npc = w && w !== "friend" && w !== "friends" ? CHARACTERS[w] : null;
  const friends = w === "friends" ? CLASSMATES.slice(0, 2) : w === "friend" ? CLASSMATES.slice(1, 2) : [];

  return (
    <div className="relative h-32 w-full shrink-0 overflow-hidden rounded-3xl shadow-inner ring-4 ring-white/70">
      <div className="absolute inset-0" role="img" aria-label={`${BG_LABEL[scene.bg]} 그림`}>
      <svg viewBox="0 0 320 160" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full" aria-hidden>
        {BG[scene.bg]}
      </svg>
      {/* 소품 */}
      <div className="absolute top-2 left-1/2 flex -translate-x-1/2 gap-3" aria-hidden>
        {scene.props.slice(0, 2).map((p, i) => (
          <motion.span
            key={`${p}-${i}`}
            className="text-[36px] leading-none drop-shadow"
            animate={reduce ? undefined : { y: [0, -6, 0] }}
            transition={{ duration: 1.8, repeat: Infinity, delay: i * 0.4, ease: "easeInOut" }}
          >
            {p}
          </motion.span>
        ))}
      </div>
      {/* 내 펫 */}
      <div className="absolute bottom-[-10px] left-[6%]">
        <Pet color={pet?.color ?? "peach"} species={pet?.species ?? "mochi"} stage={stage} mood={mood ?? scene.mood} size={96} look={look} animate={!reduce} />
      </div>
      {/* 함께 나오는 이 */}
      {npc && (
        <div className="absolute right-[5%] bottom-[-8px]">
          <Pet color={npc.color} species={npc.species} stage={3} mood={scene.withMood ?? "happy"} size={96} look={npc.look} animate={!reduce} />
        </div>
      )}
      {/* 함께 나오는 이의 이름과 역할 */}
      {npc && (
        <span className="font-display absolute top-1.5 right-2 max-w-[46%] rounded-full bg-white/90 px-2.5 py-0.5 text-sm leading-tight text-violet-600 shadow break-keep">
          {npc.name} <span className="text-xs opacity-80">· {npc.tag}</span>
        </span>
      )}
      {friends.map((f, i) => (
        <div key={i} className="absolute bottom-[-8px]" style={{ right: `${4 + i * 22}%` }}>
          <Pet color={f.color} species={f.species} stage={3} mood={scene.withMood ?? (i ? "giggle" : "happy")} size={84} animate={!reduce} />
        </div>
      ))}
      </div>
      {antId && <HiddenAnt id={antId} />}
    </div>
  );
}

/** 숨은 개미: 작게 그려도 누르는 곳은 56px. 찾으면 하트가 뜨고 꼬깔이 말을 읽어 준다 */
function HiddenAnt({ id }: { id: string }) {
  const key = sceneAntKey(id);
  const found = useAppStore((s) => s.ants.includes(key));
  const [say, setSay] = useState<string | null>(null);
  const spot = sceneAntSpot(id);
  // 말풍선은 잠깐 보였다가 스르르(그림을 오래 가리지 않게)
  useEffect(() => {
    if (!say) return;
    const t = setTimeout(() => setSay(null), 6000);
    return () => clearTimeout(t);
  }, [say]);
  const tap = () => {
    const st = useAppStore.getState();
    const fresh = st.findAnt(key);
    playSfx(fresh ? "sparkle" : "pop");
    const line = fresh ? antFoundLine(useAppStore.getState().ants.length) : "여기 꼬물이가 있었지! 벌써 찾았어.";
    setSay(line);
    speak(line);
  };
  return (
    <>
      <button
        type="button"
        onClick={tap}
        aria-label={found ? "찾은 꼬물이" : "숨은 개미 꼬물이"}
        className="absolute grid size-14 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full"
        style={{ left: `${spot.left + 4}%`, top: `${spot.top + 6}%` }}
      >
        <svg viewBox="0 0 24 16" className={`h-3.5 w-5 ${found ? "" : "opacity-80"}`} aria-hidden>
          <g fill="#4A3428">
            <ellipse cx="6" cy="9" rx="4.2" ry="3.4" />
            <ellipse cx="12" cy="9" rx="2.4" ry="2" />
            <circle cx="17.5" cy="8.5" r="3" />
          </g>
          <g stroke="#4A3428" strokeWidth="1" strokeLinecap="round">
            <path d="M8 11 l-2 4 M12 11 l0 4 M14 11 l2 4 M19 6 l2 -5 M17 6 l-1 -5" />
          </g>
          <circle cx="18.6" cy="8" r="0.9" fill="#fff" />
        </svg>
        {found && (
          <span className="absolute -top-1 right-1 text-sm" aria-hidden>
            💗
          </span>
        )}
      </button>
      {say && (
        <p className="font-display absolute inset-x-2 top-2 rounded-2xl bg-white/90 px-3 py-1.5 text-base leading-snug text-slate-700 shadow" aria-live="polite">
          🐜 {say}
        </p>
      )}
    </>
  );
}

const floor = (c: string) => <rect x="0" y="118" width="320" height="42" fill={c} />;

const BG: Record<SceneBg, ReactNode> = {
  gate: (
    <>
      <rect width="320" height="160" fill="#FFF4E0" />
      <rect x="110" y="20" width="100" height="98" rx="6" fill="#FFD8A8" />
      <rect x="125" y="34" width="70" height="84" rx="4" fill="#A5D8FF" />
      <line x1="160" y1="34" x2="160" y2="118" stroke="#74C0FC" strokeWidth="3" />
      <rect x="14" y="44" width="70" height="74" rx="4" fill="#E9C9A0" />
      {[0, 1, 2].map((r) => [0, 1, 2].map((c) => <rect key={`${r}${c}`} x={19 + c * 22} y={49 + r * 22} width="18" height="18" rx="2" fill="#D4A373" />))}
      <rect x="236" y="44" width="70" height="74" rx="4" fill="#E9C9A0" />
      {[0, 1, 2].map((r) => [0, 1, 2].map((c) => <rect key={`b${r}${c}`} x={241 + c * 22} y={49 + r * 22} width="18" height="18" rx="2" fill="#D4A373" />))}
      {floor("#E8D5B9")}
    </>
  ),
  classroom: (
    <>
      <rect width="320" height="160" fill="#FFF9DB" />
      <rect x="70" y="16" width="180" height="70" rx="6" fill="#2F9E44" stroke="#B08968" strokeWidth="6" />
      <path d="M90 40 q10 -10 20 0 t20 0" fill="none" stroke="#fff" strokeWidth="2" opacity="0.7" />
      <text x="196" y="50" fontSize="16" fill="#fff" opacity="0.75">가 1 2</text>
      <rect x="10" y="20" width="44" height="54" rx="4" fill="#A5D8FF" stroke="#fff" strokeWidth="4" />
      <rect x="266" y="20" width="44" height="54" rx="4" fill="#A5D8FF" stroke="#fff" strokeWidth="4" />
      {floor("#E3C4A0")}
      <rect x="120" y="104" width="80" height="12" rx="3" fill="#C08552" />
      <rect x="126" y="116" width="6" height="22" fill="#8B5E3C" />
      <rect x="188" y="116" width="6" height="22" fill="#8B5E3C" />
    </>
  ),
  hall: (
    <>
      <rect width="320" height="160" fill="#E7F5FF" />
      <rect x="0" y="70" width="320" height="48" fill="#D0EBFF" />
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <g key={i}>
          <circle cx={30 + i * 52} cy="62" r="4" fill="#868E96" />
          <rect x={22 + i * 52} y="66" width="16" height="22" rx="4" fill={["#FF8787", "#74C0FC", "#FFD43B", "#8CE99A", "#B197FC", "#FFA8A8"][i]} />
        </g>
      ))}
      <rect x="250" y="14" width="50" height="40" rx="4" fill="#FFF" opacity="0.8" />
      {floor("#CED4DA")}
    </>
  ),
  lunch: (
    <>
      <rect width="320" height="160" fill="#FFF0F6" />
      <rect x="0" y="40" width="320" height="34" fill="#FFDEEB" />
      <rect x="20" y="52" width="280" height="22" rx="4" fill="#DEE2E6" />
      {[0, 1, 2, 3].map((i) => (
        <ellipse key={i} cx={60 + i * 66} cy="50" rx="22" ry="8" fill="#ADB5BD" />
      ))}
      {floor("#F8F0E3")}
      <rect x="90" y="106" width="140" height="12" rx="4" fill="#FFC9C9" />
      <rect x="132" y="98" width="56" height="10" rx="3" fill="#E9ECEF" stroke="#ADB5BD" />
    </>
  ),
  toilet: (
    <>
      <rect width="320" height="160" fill="#E3FAFC" />
      {Array.from({ length: 8 }, (_, i) => (
        <line key={i} x1={i * 40} y1="0" x2={i * 40} y2="118" stroke="#C5F6FA" strokeWidth="2" />
      ))}
      {Array.from({ length: 3 }, (_, i) => (
        <line key={`h${i}`} x1="0" y1={i * 40} x2="320" y2={i * 40} stroke="#C5F6FA" strokeWidth="2" />
      ))}
      <rect x="40" y="20" width="56" height="98" rx="4" fill="#99E9F2" />
      <rect x="104" y="20" width="56" height="98" rx="4" fill="#99E9F2" />
      <rect x="230" y="70" width="60" height="14" rx="6" fill="#fff" />
      <rect x="256" y="56" width="6" height="16" fill="#ADB5BD" />
      {floor("#C3FAE8")}
    </>
  ),
  yard: (
    <>
      <rect width="320" height="160" fill="#D0EBFF" />
      <circle cx="280" cy="28" r="16" fill="#FFE066" />
      <ellipse cx="70" cy="30" rx="30" ry="10" fill="#fff" />
      <rect x="0" y="96" width="320" height="64" fill="#F4D6A0" />
      {/* 미끄럼틀: 사다리 + 비탈 */}
      <line x1="256" y1="50" x2="256" y2="96" stroke="#868E96" strokeWidth="3" />
      <line x1="270" y1="50" x2="270" y2="96" stroke="#868E96" strokeWidth="3" />
      {[60, 70, 80, 90].map((y) => (
        <line key={y} x1="256" y1={y} x2="270" y2={y} stroke="#868E96" strokeWidth="2" />
      ))}
      <rect x="250" y="46" width="26" height="6" rx="2" fill="#FA5252" />
      <path d="M252 50 Q232 60 214 94" fill="none" stroke="#FF8787" strokeWidth="9" strokeLinecap="round" />
      <rect x="0" y="84" width="320" height="14" fill="#8CE99A" />
    </>
  ),
  road: (
    <>
      <rect width="320" height="160" fill="#D0EBFF" />
      <rect x="0" y="70" width="320" height="20" fill="#B2F2BB" />
      <rect x="0" y="90" width="320" height="70" fill="#868E96" />
      {[0, 1, 2, 3, 4, 5, 6].map((i) => (
        <rect key={i} x={70 + i * 26} y="98" width="16" height="56" fill="#F8F9FA" />
      ))}
      <rect x="282" y="26" width="6" height="64" fill="#495057" />
      <rect x="270" y="14" width="30" height="20" rx="4" fill="#343A40" />
      <circle cx="279" cy="24" r="5" fill="#FF6B6B" opacity="0.5" />
      <circle cx="292" cy="24" r="5" fill="#51CF66" />
    </>
  ),
  home: (
    <>
      <rect width="320" height="160" fill="#FFF4E6" />
      <rect x="128" y="16" width="64" height="52" rx="4" fill="#A5D8FF" stroke="#fff" strokeWidth="5" />
      <line x1="160" y1="16" x2="160" y2="68" stroke="#fff" strokeWidth="4" />
      <path d="M128 16 q16 28 0 52" fill="#FFC9C9" opacity="0.8" />
      <path d="M192 16 q-16 28 0 52" fill="#FFC9C9" opacity="0.8" />
      <rect x="20" y="30" width="40" height="30" rx="3" fill="#FFE066" />
      <rect x="250" y="40" width="44" height="34" rx="3" fill="#B2F2BB" />
      {floor("#E6C9A8")}
      <ellipse cx="160" cy="138" rx="90" ry="12" fill="#FFD8A8" />
    </>
  ),
};
