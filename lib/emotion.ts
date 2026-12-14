import type { PetMood } from "@/components/game/Pet";
import type { PetFace } from "./schema";

/** 콘텐츠의 표정 → 펫 그림 표정 */
export const FACE_TO_MOOD: Record<PetFace, PetMood> = {
  happy: "happy",
  excited: "cheer",
  proud: "proud",
  calm: "idle",
  worried: "worried",
  sad: "sad",
  shy: "shy",
  surprised: "surprised",
  curious: "curious",
  love: "love",
};
