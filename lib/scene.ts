/**
 * 학교 탐험 이야기의 장면 그림: 배경 + 내 펫 + (선생님·친구) + 소품 1~2개.
 * 그림 파일 없이 SVG 배경과 펫 그림으로 그린다. 무서운 장면(모르는 어른 등)은 그리지 않고 소품만.
 */

import type { PetMood } from "@/components/game/Pet";
import type { CastId } from "./cast";
import type { ScenarioCategory } from "./schema";

export type SceneBg = "gate" | "classroom" | "hall" | "lunch" | "toilet" | "yard" | "road" | "home";

export type Scene = {
  bg: SceneBg;
  /** 소품 이모지(1~2개) */
  props: string[];
  /** 상황에서 내 펫 표정 */
  mood: PetMood;
  /** 함께 나오는 이: 이웃(선생님 등) 또는 반 친구 */
  with?: CastId | "friend" | "friends";
  /** 함께 나오는 이의 표정(없으면 웃는 얼굴) */
  withMood?: PetMood;
};

const BY_CATEGORY: Record<ScenarioCategory, Scene> = {
  morning: { bg: "gate", props: ["🎒"], mood: "curious" },
  classroom: { bg: "classroom", props: ["✏️"], mood: "curious" },
  lunch: { bg: "lunch", props: ["🍱"], mood: "curious" },
  toilet: { bg: "toilet", props: ["🧻"], mood: "curious" },
  friends: { bg: "yard", props: ["⚽"], mood: "curious", with: "friend" },
  teacher: { bg: "classroom", props: ["🙋"], mood: "curious", with: "bori" },
  safety: { bg: "road", props: ["🚸"], mood: "curious" },
  "after-school": { bg: "gate", props: ["🎒"], mood: "curious" },
  adapt: { bg: "home", props: ["🎒"], mood: "curious" },
};

const BY_ID: Record<string, Scene> = {
  "morning-shoes": { bg: "gate", props: ["👟", "🥿"], mood: "curious" },
  "morning-greeting": { bg: "classroom", props: ["👋"], mood: "shy", with: "bori" },
  "morning-schoolbus": { bg: "road", props: ["🚌"], mood: "curious" },
  "morning-goodbye": { bg: "gate", props: ["👋"], mood: "sad" },
  "classroom-missed-words": { bg: "classroom", props: ["❓"], mood: "worried", with: "bori" },
  "classroom-pencil": { bg: "classroom", props: ["✏️", "❓"], mood: "worried" },
  "classroom-coat-button": { bg: "hall", props: ["🧥"], mood: "curious" },
  "classroom-tidy-desk": { bg: "classroom", props: ["📚"], mood: "idle" },
  "classroom-bag-hook": { bg: "hall", props: ["🎒"], mood: "idle" },
  "classroom-sit-still": { bg: "classroom", props: ["⏰"], mood: "sleepy", with: "bori" },
  "classroom-notice-bag": { bg: "classroom", props: ["📒", "🎒"], mood: "curious" },
  "lunch-milk": { bg: "lunch", props: ["🥛"], mood: "curious" },
  "lunch-tray": { bg: "lunch", props: ["🍱"], mood: "worried" },
  "lunch-new-food": { bg: "lunch", props: ["🥦"], mood: "surprised", with: "nabi" },
  "lunch-chopsticks": { bg: "lunch", props: ["🥢"], mood: "worried" },
  "toilet-ask": { bg: "classroom", props: ["🚻"], mood: "worried", with: "bori" },
  "toilet-break-time": { bg: "hall", props: ["🚻", "⚽"], mood: "curious" },
  "toilet-wet-wipe": { bg: "toilet", props: ["🧻"], mood: "curious" },
  "friends-join-play": { bg: "classroom", props: ["🖍️"], mood: "curious", with: "friends" },
  "friends-eraser": { bg: "classroom", props: ["✏️"], mood: "surprised", with: "friend", withMood: "idle" },
  "friends-crying": { bg: "yard", props: ["💧"], mood: "worried", with: "friend", withMood: "sad" },
  "friends-sorry": { bg: "classroom", props: ["🎨", "💧"], mood: "surprised", with: "friend", withMood: "surprised" },
  "teacher-name-call": { bg: "classroom", props: ["🙋"], mood: "surprised", with: "bori" },
  "teacher-tummy-ache": { bg: "classroom", props: ["💦"], mood: "worried", with: "bori" },
  "safety-crosswalk": { bg: "road", props: ["🚦"], mood: "curious", with: "nuri" },
  "safety-stranger": { bg: "road", props: ["🚸"], mood: "worried" },
  "safety-candy": { bg: "road", props: ["🍬"], mood: "surprised" },
  "after-aftercare": { bg: "hall", props: ["🧸", "🎒"], mood: "curious" },
  "after-meet-spot": { bg: "gate", props: ["🌳"], mood: "worried" },
  "adapt-dont-want": { bg: "home", props: ["🛏️"], mood: "sad" },
  "adapt-new-partner": { bg: "classroom", props: ["🪑"], mood: "shy", with: "friend" },
  "adapt-lunch-left": { bg: "lunch", props: ["🍚"], mood: "worried", with: "bori" },
  "adapt-no-play": { bg: "yard", props: ["🧩"], mood: "sad", with: "friends" },
  "adapt-tomorrow-bag": { bg: "home", props: ["🎒", "📒"], mood: "curious" },
  "adapt-tired": { bg: "home", props: ["🛋️"], mood: "sleepy" },
};

export const SCENE_IDS = Object.keys(BY_ID);

export function sceneOf(id: string, category: ScenarioCategory): Scene {
  return BY_ID[id] ?? BY_CATEGORY[category];
}

/** 고른 뒤 그림: 권하는 걸 고르면 활짝, 아니면 "음…" 하고 생각(슬프거나 혼나는 얼굴 아님) */
export function feedbackMood(recommended: boolean): PetMood {
  return recommended ? "happy" : "curious";
}

export const BG_LABEL: Record<SceneBg, string> = {
  gate: "학교 현관",
  classroom: "교실",
  hall: "복도",
  lunch: "급식실",
  toilet: "화장실",
  yard: "운동장",
  road: "학교 가는 길",
  home: "우리 집",
};
