"use client";

/**
 * 내 펫을 그리는 공용 부품: 고른 동물·색·성장 단계·꾸미기를 저장된 그대로 쓴다.
 * 화면마다 따로 Pet을 조립하다 꾸미기가 빠지는 일이 없게, 내 펫은 이것으로 그린다.
 */
import Pet, { type PetMood } from "./Pet";
import { usePetLook } from "./usePetLook";
import { stageFromXp, type Stage } from "@/lib/pet";
import { useAppStore } from "@/lib/store";

export default function MyPet({
  size,
  mood,
  animate = true,
  minStage,
  backdrop = false,
  className,
  talking,
  earless,
}: {
  size: number;
  mood?: PetMood;
  animate?: boolean;
  /** 알(0단계)이 어색한 장면에서는 최소 단계를 준다 */
  minStage?: Stage;
  backdrop?: boolean;
  className?: string;
  talking?: boolean;
  earless?: boolean;
}) {
  const pet = useAppStore((s) => s.pet);
  const grown = stageFromXp(useAppStore((s) => s.xp));
  const look = usePetLook();
  if (!pet) return null;
  const stage = (minStage !== undefined ? Math.max(minStage, grown) : grown) as Stage;
  return <Pet color={pet.color} species={pet.species} stage={stage} mood={mood ?? (stage === 0 ? "idle" : "happy")} size={size} animate={animate} look={look} backdrop={backdrop} className={className} talking={talking} earless={earless} />;
}
