"use client";

import Pet, { type PetMood } from "@/components/game/Pet";
import { usePetLook } from "@/components/game/usePetLook";
import { stageFromXp } from "@/lib/pet";
import { useAppStore } from "@/lib/store";

/** 내 펫 얼굴(장면 속 주인공) */
export function PetFace({ className = "", mood = "happy", size = 96, mustache = false }: { className?: string; mood?: PetMood; size?: number; mustache?: boolean }) {
  const pet = useAppStore((s) => s.pet);
  const xp = useAppStore((s) => s.xp);
  const look = usePetLook();
  if (!pet) return null;
  return (
    <div className={`pointer-events-none ${className}`} aria-hidden>
      <div className="relative">
        <Pet color={pet.color} species={pet.species} stage={stageFromXp(xp)} look={look} size={size} mood={mood} />
        {mustache && <span className="absolute left-1/2 -translate-x-1/2 text-xl" style={{ top: size * 0.62 }}>〰️</span>}
      </div>
    </div>
  );
}

/** 내 펫의 그림 스티커(신발장·사물함 칸 표시) */
export function useMySticker(): string {
  const pet = useAppStore((s) => s.pet);
  const map: Record<string, string> = { mochi: "🍡", bunny: "🐰", cat: "🐱", puppy: "🐶", bear: "🐻", chick: "🐥", dino: "🦕" };
  return pet ? (map[pet.species] ?? "⭐") : "⭐";
}
