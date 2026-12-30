/** 학교 네 주 이야기를 적는 짧은 말들. 내용은 school-week.ts·school-week2.ts·school-week3.ts·school-week4.ts */
import type { BgmTrack } from "./bgm";
import type { CastId } from "./cast";
import type { PetColor } from "./pet";
import type { Species } from "./species";
import type { Npc, Part, Pick, Quest, Solid, Step, Thing } from "./stage";

export type Say = { who: CastId | "pet"; text: string };
export type Period = {
  /** 시계(정각·30분만: 1학년이 읽는 시각) */
  time: { hour: number; minute: number };
  title: string;
  emoji: string;
  start: [number, number];
  intro: Say[];
  quest: Quest;
  npcs: Npc[];
  things?: Thing[];
  /** 이 교시에만 있는 발판(통통 튀는 것, 걸어 다니는 것) */
  solids?: Solid[];
  /** 내 펫이 둥둥 떠 있는 교시 */
  air?: boolean;
  /** 내 펫의 귀가 산책 나간 교시(할 일을 이만큼 하면 돌아온다) */
  bare?: number;
  /** 이 교시의 음악(없으면 교실 음악) */
  bgm?: BgmTrack;
};
export type SchoolDay = {
  id: string;
  day: string;
  title: string;
  emoji: string;
  color: string;
  tease: string;
  /** 하루를 마치고 듣는 말 */
  bye: string;
  heart: string;
  home: string;
  /** 셋째 주: 오늘 꺼낸 말 */
  word?: string;
  /** 넷째 주: 오늘 끝까지 들은 말 */
  heard?: string;
  periods: Period[];
};

export const say = (who: Say["who"], text: string): Say => ({ who, text });
export const step = (to: string, emoji: string, tip: string, who: Say["who"], text: string, play?: Step["play"]): Step => ({ to, emoji, tip, who, text, ...(play ? { play } : {}) });
const pal = (species: Species, color: PetColor) => ({ species, color });
const PALS = [pal("puppy", "lemon"), pal("cat", "mint"), pal("bunny", "sky"), pal("dino", "peach"), pal("bear", "lavender")];
export const friends = (list: [emoji: string, x: number, y: number, z: number, text: string][]): Pick[] => list.map(([emoji, x, y, z, text], i) => ({ id: `f${i}`, emoji, x, y: y + 0.6, z, who: PALS[i % PALS.length], say: text }));
export const bits = (list: [emoji: string, x: number, y: number, z: number, text?: string][]): Pick[] => list.map(([emoji, x, y, z, text], i) => ({ id: `b${i}`, emoji, x, y: y + 0.6, z, say: text }));
export const own = (list: [emoji: string, x: number, z: number, to: string, toName: string, thanks: string][]): Pick[] => list.map(([emoji, x, z, to, toName, thanks], i) => ({ id: `o${i}`, emoji, x, y: 0.7, z, to, toName, thanks }));
export const item = (id: string, label: string, emoji: string, x: number, z: number, parts: Part[], line: string, sfx: Thing["sfx"], more: Partial<Thing> = {}): Thing => ({ id, label, emoji, x, z, parts, line, sfx, act: { t: "say" }, tag: true, ...more });
export const bin = (c: string): Part[] => [["c", 0, 0.45, 0, 1.5, 0.9, 1.5, c], ["t", 0, 0.9, 0, 1.5, 1.5, 0.8, "#FFFFFF", Math.PI / 2]];
export const steps = (name: string, emoji: string, list: Step[], done: Say[]): Quest => ({ kind: "steps", name, emoji, ask: list[0].tip, to: "", toName: "", items: [], steps: list, done });
