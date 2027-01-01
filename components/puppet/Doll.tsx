"use client";

import MyPet from "@/components/game/MyPet";
import Pet, { type PetMood } from "@/components/game/Pet";
import { castLook, CHARACTERS } from "@/lib/cast";
import { localDateKey } from "@/lib/pet";
import type { Actor, Thing } from "@/lib/puppet";
import { useAppStore } from "@/lib/store";

/** 막대 끝의 배우 인형 */
export function Doll({ who, size, mood = "happy", talking = false }: { who: Actor; size: number; mood?: PetMood; talking?: boolean }) {
  const has = useAppStore((s) => s.pet !== null);
  if (who === "pet") return has ? <MyPet size={size} mood={mood} minStage={1} talking={talking} animate={false} /> : <Pet color="lemon" species="chick" stage={2} mood={mood} size={size} talking={talking} animate={false} />;
  const c = CHARACTERS[who];
  return <Pet color={c.color} species={c.species} stage={2} mood={mood} size={size} look={castLook(who, localDateKey())} talking={talking} animate={false} />;
}

/** 눈알이 달린 이상한 물건 */
export function Oddity({ thing, size }: { thing: Thing; size: number }) {
  return (
    <span className="relative block leading-none select-none" style={{ fontSize: size, width: size * 1.25, textAlign: "center" }} aria-hidden>
      {thing.emoji}
      {[38, 62].map((x, i) => (
        <span key={x} className="absolute grid place-items-center rounded-full border-2 border-slate-700 bg-white" style={{ width: size * 0.27, height: size * 0.27, left: `${x}%`, top: "26%", transform: "translate(-50%,0)" }}>
          <span className="rounded-full bg-slate-800" style={{ width: size * 0.13, height: size * 0.13, transform: `translate(${i ? -2 : 2}px,2px)` }} />
        </span>
      ))}
      {/* 말할 때 벌어지는 입 */}
      <span className="absolute left-1/2 rounded-[45%] bg-rose-700" style={{ top: "60%", width: size * 0.26, height: size * 0.22, transform: "translateX(-50%) scaleY(calc(.18 + var(--talk,0) * 1.5))", transformOrigin: "top" }} />
    </span>
  );
}
