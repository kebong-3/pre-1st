"use client";

import { createContext } from "react";
import type { Species } from "@/lib/species";

/** 귀가 따로 달린 동물만 귀를 뗄 수 있다(다른 동물은 그대로 그린다) */
const EARED: ReadonlySet<Species> = new Set<Species>(["bunny", "cat", "puppy", "bear", "tiger", "panda", "fox", "hamster", "koala"]);
export const hasEars = (s: Species) => EARED.has(s);

/** 지금 귀가 산책 나간 인물(학교 넷째 주). 대화 얼굴이 이것을 보고 귀 없이 그린다 */
export const Earless = createContext<(who: string) => boolean>(() => false);
