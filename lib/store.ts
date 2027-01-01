"use client";

import { PRACTICE_AREAS, type PracticeArea, type PracticeEntry, type PracticeKind } from "./practice";
import { DECOR_BY_ID } from "./decor";
import { useSyncExternalStore } from "react";
import { create } from "zustand";
import { persist, type PersistStorage } from "zustand/middleware";
import { z } from "zod";
import { HATCH_XP, PetSchema, XP, localDateKey, stageFromXp, type Pet, type PetColor, type Stage } from "./pet";
import { SpeciesSchema, type Species } from "./species";
import { CHAPTER_BY_ID, stepKey, storyPos } from "./story";
import { collectSpot, EMPTY_NATURE, NATURE_BY_ID, type NatureState, type Spot } from "./nature";
import { CONSTELLATION_BY_ID } from "./stars";
import { addSticker, isDateKey } from "./countdown";
import { EMPTY_LETTER, LETTER_BY_ID, todayLetter, type Letter, type LetterState } from "./letters";
import { EMPTY_ERRAND, errandToday, type ErrandState, type PlayWhat } from "./errand";
import { EMPTY_GARDEN, giveFruit, PLOTS, rainWater as rainGarden, tendPlot as tendGardenPlot, type GiftResult, type GardenState, type TendResult } from "./garden";
import { CHARACTERS, type VillageId } from "./cast";
import { nextTale, stepTotal, TALE_BY_ID } from "./tale";
import { FAIRY_BY_ID, type FairyId } from "./fairy";
import {
  OptionProfileSchema,
  ProgressSchema,
  SubjectSchema,
  type OptionProfile,
  type Progress,
  type Subject,
} from "./schema";

export const ActivitySchema = z.object({
  kind: z.enum(["scenario", "quest", "checklist", "daily", "day", "radio", "book", "life", "story"]),
  id: z.string(),
  at: z.string(),
  stars: z.number().int().min(0),
  xp: z.number().int().min(0).optional(),
  subject: SubjectSchema.optional(),
  correct: z.number().int().min(0).optional(),
  total: z.number().int().min(0).optional(),
});
/** 막힌 신호는 최근 것만 */
const MAX_PRACTICE = 300;

export type Activity = z.infer<typeof ActivitySchema>;

export type Gain = { key: number; xp: number; label: string };

export const MoodSchema = z.enum(["good", "okay", "worried"]);
export type Mood = z.infer<typeof MoodSchema>;
export const MoodEntrySchema = z.object({ date: z.string(), mood: MoodSchema });
export type MoodEntry = z.infer<typeof MoodEntrySchema>;
export const DayProgressSchema = z.object({ dayId: z.string(), sceneId: z.string() });
export type DayProgress = z.infer<typeof DayProgressSchema>;
const slot = z.string().nullable().catch(null);
/** 칸마다 따로 검증: 이전 버전(안경·목·배경 없음)도 빈 칸으로 채운다 */
export const OutfitSchema = z.object({ hat: slot, bag: slot, sticker: slot, glasses: slot, neck: slot, bg: slot });
export type Outfit = z.infer<typeof OutfitSchema>;
export const EMPTY_OUTFIT: Outfit = { hat: null, bag: null, sticker: null, glasses: null, neck: null, bg: null };

/** 모르는 id나 다른 칸의 id는 빈 칸으로 */
export function cleanOutfit(o: Partial<Outfit>): Outfit {
  const out = { ...EMPTY_OUTFIT };
  for (const part of Object.keys(EMPTY_OUTFIT) as (keyof Outfit)[]) {
    const id = o[part];
    out[part] = id && DECOR_BY_ID.get(id)?.part === part ? id : null;
  }
  return out;
}
export type LevelUp = { from: Stage; to: Stage };

/** 성장 앨범: 자랄 때마다 그때 모습을 기념 사진으로 */
export const AlbumEntrySchema = z.object({
  stage: z.number().int().min(1).max(4),
  at: z.string(),
  species: SpeciesSchema.catch("mochi"),
  color: PetSchema.shape.color,
  outfit: OutfitSchema.catch(EMPTY_OUTFIT),
});
export type AlbumEntry = z.infer<typeof AlbumEntrySchema>;
const MAX_ALBUM = 12;
/** 꼬물이 기록은 많아도 이만큼만(장면 수 + 하루 하나씩 넉넉히) */
const MAX_ANTS = 400;

const MAX_LOG = 300;

/** JSON 파싱 실패·저장 공간 부족·사생활 보호 모드에서도 예외를 던지지 않는 저장소 */
const safeStorage: PersistStorage<PersistedState> = {
  getItem: (name) => {
    if (typeof window === "undefined") return null;
    try {
      const raw = localStorage.getItem(name);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return typeof parsed === "object" && parsed !== null && "state" in parsed
        ? parsed
        : { state: parsed, version: 1 };
    } catch {
      return null;
    }
  },
  setItem: (name, value) => {
    if (typeof window === "undefined") return;
    try {
      localStorage.setItem(name, JSON.stringify(value));
    } catch {
      /* 저장 실패는 무시: 앱 사용은 계속 가능 */
    }
  },
  removeItem: (name) => {
    if (typeof window === "undefined") return;
    try {
      localStorage.removeItem(name);
    } catch {
      /* noop */
    }
  },
};

export const EMPTY_PROGRESS: Progress = {
  completedScenarioIds: [],
  questResults: {},
  checklistDoneIds: [],
  stars: 0,
};

export type PersistedState = {
  progress: Progress;
  profile: OptionProfile | null;
  activity: Activity[];
  pet: Pet | null;
  xp: number;
  hearts: number;
  checklistXpIds: string[];
  dailyClaimed: string[];
  levelUp: LevelUp | null;
  /** 1학년의 하루: 이어 하기 위치 */
  dayProgress: DayProgress | null;
  /** 하루 완주 도장 수 */
  dayStamps: number;
  /** 한 번이라도 끝까지 해 본 하루(id) */
  daysDone: string[];
  /** 찾은 숨은 개미 꼬물이(마을은 "v:날짜", 장면은 "s:장면 id") */
  ants: string[];
  /** 2부(호떡이 이야기) 끝낸 장 id */
  taleDone: string[];
  /** 2부 지금 장의 퀘스트 단계 · 그 단계(모으기)에서 찾은 것 번호 */
  taleStep: number;
  taleFound: number[];
  /** 가 본 마을 지역 id(처음 가면 "새로운 곳 발견!") */
  regionsSeen: string[];
  /** 찾은 숨은 보물(입학 준비물) id */
  treasures: string[];
  /** 마을에서 해 본 놀이 id(공 차기·실로폰·그네…). 도감 "해 본 놀이"에만 쓴다 */
  playsTried: string[];
  /** 놀이 중 막힌 신호(보호자 화면에서만 본다): 영역·종류·때 */
  practiceLog: PracticeEntry[];
  /** 하루 한 번 기분 체크인 */
  moods: MoodEntry[];
  radioDone: string[];
  booksRead: string[];
  outfit: Outfit;
  /** 꾸미기 화면에서 이미 본 새 꾸미기 id(새것 표시를 끄는 데만 쓴다) */
  seenDecor: string[];
  album: AlbumEntry[];
  /** 생활 미니게임: 끝까지 해 본 횟수 */
  lifeDone: Record<string, number>;
  /** 이야기: 끝낸 장 id */
  chapterDone: string[];
  /** 이야기: 이미 본 대화 id(다시 자동으로 띄우지 않음) */
  storySeen: string[];
  /** 이야기: 지금 장에서 몇 번째 목표인지 */
  storyStep: number;
  /** 장을 막 끝내서 마을에 돌아가면 보여 줄 축하(장 id) */
  pendingReward: string | null;
  /** 마을 자연: 오늘 가져간 자리와 자연 도감 */
  nature: NatureState;
  /** 마을 살이: 이웃 선물·학교 텃밭 */
  garden: GardenState;
  errand: ErrandState;
  /** 이어 본 별자리 */
  starsFound: string[];
  /** 이웃 편지함: 오늘 온 편지, 읽은 편지 */
  letter: LetterState;
  lettersRead: string[];
  /** 보호자가 고른 입학일(선택, YYYY-MM-DD) */
  entryDate: string | null;
  /** 입학까지 밤 스티커를 붙인 날 */
  nightStickers: string[];
  /** 이미 "만났어!" 알림을 본 새싹 요정 */
  fairiesSeen: string[];
};

type Actions = {
  /** 생활 미니게임 한 판 끝. 처음이면 성장 많이, 다시 하면 조금 */
  finishLife: (id: string) => { first: boolean };
  /** 이야기 장 끝(처음 한 번만 보상) */
  completeChapter: (id: string) => boolean;
  markStorySeen: (id: string) => void;
  /** 지금 목표가 key(visit:home 등)이면 다음 목표로. 장이 끝나면 보상 */
  advanceStory: (key: string) => boolean;
  clearReward: () => void;
  /** 마을에서 과일·조개·곤충 등을 찾음. 오늘 이미 가져간 자리면 ok=false */
  collectNature: (spot: Pick<Spot, "id" | "item" | "count">) => { ok: boolean; first: boolean };
  /** 이웃에게 바구니 과일 하나 선물(하루 한 번). 못 주면 null */
  giftFruit: (id: VillageId) => GiftResult | null;
  /** 텃밭 칸 돌보기: 심기·물 주기·씨앗 받기 */
  tendPlot: (i: number) => TendResult;
  /** 별자리를 다 이음. 처음이면 true */
  foundStars: (id: string) => boolean;
  /** 우체통에서 오늘 편지를 꺼냄(오늘 편지를 돌려준다) */
  openLetter: () => Letter;
  /** 편지 속 낱말을 찾음. 이 편지를 처음 다 읽었으면 true */
  readLetter: (id: string) => boolean;
  setEntryDate: (d: string | null) => void;
  /** 오늘 밤 스티커. 오늘 처음 붙였으면 true */
  stickNight: () => boolean;
  /** 새싹 요정 "만났어!" 알림을 봤다 */
  seeFairies: (ids: string[]) => void;
  /** 마을 놀이를 해 봤다고 적기. 처음이면 true */
  tryPlay: (id: string) => boolean;
  /** 썰매 언덕·숨바꼭질처럼 큰 놀이를 끝까지 했다. 처음이면 별 하나(true) */
  finishFun: (key: string) => boolean;
  /** 오늘의 부탁: 놀이(goal·xylo·swing)를 했다고 적기 */
  errandDid: (what: PlayWhat) => void;
  /** 오늘의 부탁을 들었다고 적기 */
  errandAsked: () => void;
  /** 다 한 부탁을 알려 주기: 씨앗 하나와 경험치. 이미 했으면 false */
  finishErrand: () => boolean;
  /** 비·눈 오는 날 텃밭에 물 주기. 물 준 칸 수 */
  rainWater: () => number;
  /** 시나리오 완료. 처음이면 별 1개. 받은 별 개수를 돌려준다 */
  completeScenario: (id: string) => number;
  /** 퀘스트 한 판 결과 저장. 한 판 끝까지 하면 별 1개 */
  recordQuest: (subject: Subject, correct: number, total: number) => number;
  toggleChecklist: (id: string) => void;
  setProfile: (profile: OptionProfile) => void;
  createPet: (name: string, color: PetColor, species?: Species) => void;
  /** 동물·색 바꾸기(성장·꾸미기는 그대로) */
  setPetForm: (species: Species, color: PetColor) => void;
  /** 펫 쓰다듬기: 하트 +1 (하루 최대 5) */
  cuddle: () => boolean;
  claimDaily: () => boolean;
  /** 닫을 때 기념 사진에 남길 꾸미기(받은 것만 걸러서 넘긴다). 없으면 지금 꾸미기 */
  dismissLevelUp: (shown?: Partial<Outfit>) => void;
  saveDayProgress: (p: DayProgress | null) => void;
  /** 하루 완주: 도장 +1, 큰 성장 */
  completeDay: (dayId: string) => void;
  /** 꼬물이를 찾음: 처음 찾은 것이면 true */
  findAnt: (key: string) => boolean;
  /** 2부 한 장을 끝까지: 처음이면 true(별·경험치) */
  completeTale: (id: string) => boolean;
  /** 2부 퀘스트 단계 하나 끝: "next"(다음 단계) · "done"(장 끝, 별·경험치) · null(지금 단계가 아님) */
  advanceTale: (id: string, index: number) => "next" | "done" | null;
  /** 모으기·배달 단계에서 하나 채우기: 채운 개수(이미 했으면 null) */
  findTaleItem: (i: number) => number | null;
  /** 처음 가 본 지역이면 기록하고 지금까지 찾은 수, 이미 가 봤으면 null */
  seeRegion: (id: string) => number | null;
  /** 숨은 보물을 열면 기록하고 지금까지 찾은 수, 이미 열었으면 null */
  openTreasure: (id: string) => number | null;
  /** 막힌 신호 적기(아이 화면에는 드러내지 않음) */
  notePractice: (area: PracticeArea, kind: PracticeKind) => void;
  /** 오늘 기분 기록(하루 1번, 다시 고르면 바꿈) */
  checkinMood: (mood: Mood) => void;
  /** 라디오 한 편 끝: 처음이면 성장 */
  finishRadio: (id: string) => void;
  /** 그림책 끝까지 읽기: 처음이면 성장 */
  finishBook: (id: string) => void;
  setOutfit: (part: keyof Outfit, value: string | null) => void;
  markDecorSeen: (ids: string[]) => void;
  /** 화면에 띄울 경험치 획득 알림(저장 안 함) */
  lastGain: Gain | null;
  resetAll: () => void;
};

export type AppState = PersistedState & Actions;

const nowIso = () => new Date().toISOString();
/** 끝낸 날·본 이야기는 놀이를 열고 별을 한 번만 주는 기준이라, 있는 것보다 넉넉히 남긴다(모자라면 첫날 기록부터 사라진다) */
const MAX_DAYS = 120;
const MAX_SEEN = 1000;
const pushLog = (log: Activity[], a: Activity) => [...log, a].slice(-MAX_LOG);
let gainKey = 0;

const INITIAL: PersistedState = {
  progress: EMPTY_PROGRESS,
  profile: null,
  activity: [],
  pet: null,
  xp: 0,
  hearts: 0,
  checklistXpIds: [],
  dailyClaimed: [],
  levelUp: null,
  dayProgress: null,
  dayStamps: 0,
  daysDone: [],
  ants: [],
  taleDone: [],
  taleStep: 0,
  taleFound: [],
  regionsSeen: [],
  treasures: [],
  playsTried: [],
  practiceLog: [],
  moods: [],
  radioDone: [],
  booksRead: [],
  outfit: EMPTY_OUTFIT,
  seenDecor: [],
  album: [],
  lifeDone: {},
  chapterDone: [],
  storySeen: [],
  storyStep: 0,
  pendingReward: null,
  nature: EMPTY_NATURE,
  garden: EMPTY_GARDEN,
  errand: EMPTY_ERRAND,
  starsFound: [],
  letter: EMPTY_LETTER,
  lettersRead: [],
  entryDate: null,
  nightStickers: [],
  fairiesSeen: [],
};

/** XP를 더하고, 단계가 오르면 levelUp 이벤트를 만든다 */
function withXp(state: PersistedState, amount: number, label: string) {
  const before = stageFromXp(state.xp);
  const xp = state.xp + amount;
  const after = stageFromXp(xp);
  return {
    xp,
    levelUp: after > before ? { from: state.levelUp?.from ?? before, to: after } : state.levelUp,
    lastGain: amount > 0 ? { key: ++gainKey, xp: amount, label } : null,
  };
}

const strArr = z.array(z.string());

/** localStorage 값이 손상돼도 앱이 깨지지 않도록 필드별로 검증 후 병합 */
export function sanitizePersisted(raw: unknown): PersistedState {
  const obj = (typeof raw === "object" && raw !== null ? raw : {}) as Record<string, unknown>;
  const progress = ProgressSchema.safeParse(obj.progress);
  const profile = OptionProfileSchema.safeParse(obj.profile);
  const activity = z.array(z.unknown()).safeParse(obj.activity);
  const pet = PetSchema.safeParse(obj.pet);
  const xp = z.number().int().min(0).safeParse(obj.xp);
  const hearts = z.number().int().min(0).safeParse(obj.hearts);
  const checklistXpIds = strArr.safeParse(obj.checklistXpIds);
  const dailyClaimed = strArr.safeParse(obj.dailyClaimed);
  const levelUp = z
    .object({ from: z.number().int().min(0).max(4), to: z.number().int().min(0).max(4) })
    .safeParse(obj.levelUp);
  const dayProgress = DayProgressSchema.safeParse(obj.dayProgress);
  const dayStamps = z.number().int().min(0).safeParse(obj.dayStamps);
  const daysDone = strArr.safeParse(obj.daysDone);
  const ants = strArr.safeParse(obj.ants);
  const taleDone = strArr.safeParse(obj.taleDone);
  const taleStep = z.number().int().min(0).max(20).safeParse(obj.taleStep);
  const taleFound = z.array(z.number().int().min(0).max(20)).safeParse(obj.taleFound);
  const regionsSeen = strArr.safeParse(obj.regionsSeen);
  const treasures = strArr.safeParse(obj.treasures);
  const playsTried = strArr.safeParse(obj.playsTried);
  const practiceLog = z
    .array(z.object({ area: z.enum(PRACTICE_AREAS as [PracticeArea, ...PracticeArea[]]), kind: z.enum(["miss", "help", "pick"]), at: z.string() }))
    .safeParse(obj.practiceLog);
  const moods = z.array(z.unknown()).safeParse(obj.moods);
  const radioDone = strArr.safeParse(obj.radioDone);
  const booksRead = strArr.safeParse(obj.booksRead);
  const outfit = OutfitSchema.safeParse(obj.outfit);
  const seenDecor = strArr.safeParse(obj.seenDecor);
  const album = z.array(z.unknown()).safeParse(obj.album);
  const lifeDone = z.record(z.string(), z.number().int().min(0)).safeParse(obj.lifeDone);
  const chapterDone = strArr.safeParse(obj.chapterDone);
  const storySeen = strArr.safeParse(obj.storySeen);
  const storyStep = z.number().int().min(0).max(20).safeParse(obj.storyStep);
  const pendingReward = z.string().nullable().safeParse(obj.pendingReward);
  const nature = z
    .object({ day: z.string().catch(""), taken: strArr.catch([]), found: z.record(z.string(), z.number().int().min(0)).catch({}) })
    .safeParse(obj.nature);
  const count = z.number().int().min(0).max(100000).catch(0);
  // 한 항목이 망가져도 나머지는 살린다
  const tally = z
    .record(z.string(), z.unknown())
    .catch({})
    .transform((r) => Object.fromEntries(Object.entries(r).filter((e): e is [string, number] => Number.isInteger(e[1]) && (e[1] as number) >= 0)));
  const dayStr = z.string().max(20).catch("");
  const starsFound = strArr.safeParse(obj.starsFound);
  const lettersRead = strArr.safeParse(obj.lettersRead);
  const nightStickers = strArr.safeParse(obj.nightStickers);
  const fairiesSeen = strArr.safeParse(obj.fairiesSeen);
  const letter = z.object({ day: dayStr, id: z.string().max(40).catch(""), found: z.boolean().catch(false) }).safeParse(obj.letter);
  const errand = z
    .object({
      day: dayStr,
      did: strArr.catch([]),
      asked: z.boolean().catch(false),
      done: z.boolean().catch(false),
      total: count,
    })
    .safeParse(obj.errand);
  const plot = z.object({ planted: z.string().max(20), watered: z.array(z.string().max(20)).max(10) }).nullable().catch(null);
  const garden = z
    .object({
      given: tally,
      gifts: tally,
      giftDay: dayStr,
      giftedToday: strArr.catch([]),
      seedsGot: count,
      seedsUsed: count,
      bloomed: count,
      plots: z.array(plot).catch([]),
    })
    .safeParse(obj.garden);
  return {
    garden: garden.success
      ? {
          ...garden.data,
          given: Object.fromEntries(Object.entries(garden.data.given).filter(([id]) => NATURE_BY_ID.get(id)?.kind === "fruit")),
          gifts: Object.fromEntries(Object.entries(garden.data.gifts).filter(([id]) => id in CHARACTERS)),
          giftedToday: [...new Set(garden.data.giftedToday.filter((id) => id in CHARACTERS))],
          plots: Array.from({ length: PLOTS }, (_, i) => {
            const p = garden.data.plots[i];
            return p ? { planted: p.planted, watered: [...new Set(p.watered)] } : null;
          }),
        }
      : EMPTY_GARDEN,
    starsFound: starsFound.success ? [...new Set(starsFound.data.filter((id) => CONSTELLATION_BY_ID.has(id)))] : [],
    lettersRead: lettersRead.success ? [...new Set(lettersRead.data.filter((id) => LETTER_BY_ID.has(id)))] : [],
    letter: letter.success && LETTER_BY_ID.has(letter.data.id) ? letter.data : EMPTY_LETTER,
    entryDate: isDateKey(obj.entryDate) ? obj.entryDate : null,
    nightStickers: nightStickers.success ? [...new Set(nightStickers.data.filter(isDateKey))].slice(-60) : [],
    fairiesSeen: fairiesSeen.success ? [...new Set(fairiesSeen.data.filter((id) => FAIRY_BY_ID.has(id as FairyId)))] : [],
    errand: errand.success
      ? { ...errand.data, did: [...new Set(errand.data.did.filter((d) => d === "goal" || d === "xylo" || d === "swing"))] }
      : EMPTY_ERRAND,
    nature: nature.success
      ? {
          day: nature.data.day,
          taken: [...new Set(nature.data.taken)].slice(-60),
          found: Object.fromEntries(Object.entries(nature.data.found).filter(([id]) => NATURE_BY_ID.has(id))),
        }
      : EMPTY_NATURE,
    storyStep: storyStep.success ? storyStep.data : 0,
    pendingReward: pendingReward.success && pendingReward.data && CHAPTER_BY_ID.has(pendingReward.data) ? pendingReward.data : null,
    lifeDone: lifeDone.success ? lifeDone.data : {},
    chapterDone: chapterDone.success ? [...new Set(chapterDone.data)] : [],
    storySeen: storySeen.success ? [...new Set(storySeen.data)].slice(-MAX_SEEN) : [],
    progress: progress.success
      ? {
          ...progress.data,
          completedScenarioIds: [...new Set(progress.data.completedScenarioIds)],
          checklistDoneIds: [...new Set(progress.data.checklistDoneIds)],
        }
      : EMPTY_PROGRESS,
    profile: profile.success ? profile.data : null,
    activity: activity.success
      ? activity.data.flatMap((a) => {
          const r = ActivitySchema.safeParse(a);
          return r.success ? [r.data] : [];
        }).slice(-MAX_LOG)
      : [],
    pet: pet.success ? pet.data : null,
    // 이전 버전의 알 상태(경험치 20 미만)는 깨어난 모습으로
    xp: Math.max(xp.success ? xp.data : 0, pet.success ? HATCH_XP : 0),
    hearts: hearts.success ? hearts.data : 0,
    checklistXpIds: checklistXpIds.success ? [...new Set(checklistXpIds.data)] : [],
    dailyClaimed: dailyClaimed.success ? dailyClaimed.data.slice(-60) : [],
    levelUp: levelUp.success && levelUp.data.to > levelUp.data.from ? (levelUp.data as LevelUp) : null,
    dayProgress: dayProgress.success ? dayProgress.data : null,
    dayStamps: dayStamps.success ? dayStamps.data : 0,
    daysDone: daysDone.success ? [...new Set(daysDone.data)].slice(-MAX_DAYS) : [],
    ants: ants.success ? [...new Set(ants.data)].slice(-MAX_ANTS) : [],
    taleDone: taleDone.success ? [...new Set(taleDone.data)].slice(0, 30) : [],
    taleStep: taleStep.success ? taleStep.data : 0,
    taleFound: taleFound.success ? [...new Set(taleFound.data)].slice(0, 20) : [],
    regionsSeen: regionsSeen.success ? [...new Set(regionsSeen.data)].slice(0, 40) : [],
    treasures: treasures.success ? [...new Set(treasures.data)].slice(0, 40) : [],
    playsTried: playsTried.success ? [...new Set(playsTried.data)].slice(0, 40) : [],
    practiceLog: practiceLog.success ? practiceLog.data.slice(-MAX_PRACTICE) : [],
    moods: moods.success
      ? moods.data
          .flatMap((m) => {
            const r = MoodEntrySchema.safeParse(m);
            return r.success ? [r.data] : [];
          })
          .slice(-60)
      : [],
    radioDone: radioDone.success ? [...new Set(radioDone.data)] : [],
    booksRead: booksRead.success ? [...new Set(booksRead.data)] : [],
    outfit: outfit.success ? cleanOutfit(outfit.data) : EMPTY_OUTFIT,
    seenDecor: seenDecor.success ? [...new Set(seenDecor.data)].slice(-200) : [],
    album: album.success
      ? album.data
          .flatMap((a) => {
            const r = AlbumEntrySchema.safeParse(a);
            return r.success ? [{ ...r.data, outfit: cleanOutfit(r.data.outfit) }] : [];
          })
          .filter((a, i, all) => all.findIndex((b) => b.stage === a.stage) === i)
          .slice(-MAX_ALBUM)
      : [],
  };
}

/** 오늘의 퀘스트 달성 여부 */
export function dailyStatus(activity: Activity[], date = localDateKey()) {
  const today = activity.filter((a) => localDateKey(new Date(a.at)) === date);
  return {
    explore: today.some((a) => a.kind === "scenario"),
    study: today.some((a) => a.kind === "quest"),
    parent: today.some((a) => a.kind === "checklist"),
  };
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      ...INITIAL,
      lastGain: null,

      completeScenario: (id) => {
        const st = get();
        const { progress, activity } = st;
        const first = !progress.completedScenarioIds.includes(id);
        const stars = first ? 1 : 0;
        const xp = first ? XP.scenarioFirst : XP.scenarioReplay;
        set({
          progress: {
            ...progress,
            completedScenarioIds: first ? [...progress.completedScenarioIds, id] : progress.completedScenarioIds,
            stars: progress.stars + stars,
          },
          activity: pushLog(activity, { kind: "scenario", id, at: nowIso(), stars, xp }),
          ...withXp(st, xp, "학교 탐험"),
        });
        return stars;
      },

      recordQuest: (subject, correct, total) => {
        const st = get();
        const { progress, activity } = st;
        const prev = progress.questResults[subject];
        const at = nowIso();
        const stars = 1;
        set({
          progress: {
            ...progress,
            questResults: {
              ...progress.questResults,
              [subject]: {
                correct: (prev?.correct ?? 0) + correct,
                total: (prev?.total ?? 0) + total,
                lastPlayedAt: at,
                lastCorrect: correct,
                lastTotal: total,
              },
            },
            stars: progress.stars + stars,
          },
          activity: pushLog(activity, { kind: "quest", id: subject, subject, at, stars, correct, total, xp: XP.questRound }),
          ...withXp(st, XP.questRound, "공부 놀이"),
        });
        return stars;
      },

      toggleChecklist: (id) => {
        const st = get();
        const { progress } = st;
        const done = progress.checklistDoneIds.includes(id);
        const nextProgress = {
          ...progress,
          checklistDoneIds: done ? progress.checklistDoneIds.filter((x) => x !== id) : [...progress.checklistDoneIds, id],
        };
        // 처음 체크할 때만 XP (껐다 켰다 반복으로 쌓이지 않게)
        if (!done && !st.checklistXpIds.includes(id)) {
          set({
            progress: nextProgress,
            checklistXpIds: [...st.checklistXpIds, id],
            activity: pushLog(st.activity, { kind: "checklist", id, at: nowIso(), stars: 0, xp: XP.checklist }),
            ...withXp(st, XP.checklist, "보호자 준비"),
          });
        } else {
          set({ progress: nextProgress });
        }
      },

      setProfile: (profile) => set({ profile }),

      createPet: (name, color, species = "mochi") => {
        const st = get();
        if (st.pet) return;
        // 알을 고르면 바로 깨어난다: 아기 단계로 시작하고 첫 기념 사진을 남긴다
        const album = st.album.some((a) => a.stage === 1) ? st.album : [...st.album, { stage: 1, at: nowIso(), species, color, outfit: cleanOutfit(st.outfit) }];
        set({ pet: { name, color, species, hatchedAt: nowIso() }, xp: Math.max(st.xp, HATCH_XP), album: album.slice(-MAX_ALBUM) });
      },
      setPetForm: (species, color) => {
        const pet = get().pet;
        if (!pet) return;
        const ok = PetSchema.safeParse({ ...pet, species, color });
        if (ok.success) set({ pet: ok.data });
      },

      cuddle: () => {
        const st = get();
        const today = localDateKey();
        const n = st.activity.filter((a) => a.kind === "daily" && a.id === `cuddle-${today}`).length;
        if (n >= 5) return false;
        set({
          hearts: st.hearts + 1,
          activity: pushLog(st.activity, { kind: "daily", id: `cuddle-${today}`, at: nowIso(), stars: 0 }),
        });
        return true;
      },

      claimDaily: () => {
        const st = get();
        const today = localDateKey();
        const s = dailyStatus(st.activity, today);
        if (st.dailyClaimed.includes(today) || !(s.explore && s.study && s.parent)) return false;
        set({
          dailyClaimed: [...st.dailyClaimed, today].slice(-60),
          hearts: st.hearts + 3,
          activity: pushLog(st.activity, { kind: "daily", id: `chest-${today}`, at: nowIso(), stars: 0, xp: XP.daily }),
          ...withXp(st, XP.daily, "오늘의 보물상자"),
        });
        return true;
      },

      dismissLevelUp: (shown) => {
        const { levelUp, pet, album } = get();
        const outfit = cleanOutfit(shown ?? get().outfit);
        // 기념 사진: 같은 단계 사진이 이미 있으면 처음 것을 둔다
        const add =
          levelUp && pet && levelUp.to >= 1 && !album.some((a) => a.stage === levelUp.to)
            ? [{ stage: levelUp.to, at: nowIso(), species: pet.species, color: pet.color, outfit }]
            : [];
        set({ levelUp: null, album: [...album, ...add].slice(-MAX_ALBUM) });
      },
      saveDayProgress: (p) => set({ dayProgress: p }),
      completeDay: (dayId) => {
        const st = get();
        set({
          dayProgress: null,
          dayStamps: st.dayStamps + 1,
          daysDone: st.daysDone.includes(dayId) ? st.daysDone : [...st.daysDone, dayId],
          activity: pushLog(st.activity, { kind: "day", id: dayId, at: nowIso(), stars: 0, xp: XP.dayComplete }),
          ...withXp(st, XP.dayComplete, "하루 완주"),
        });
      },
      completeTale: (id) => {
        const st = get();
        if (st.taleDone.includes(id)) return false;
        set({
          taleDone: [...st.taleDone, id],
          taleStep: 0,
          taleFound: [],
          progress: { ...st.progress, stars: st.progress.stars + 1 },
          activity: pushLog(st.activity, { kind: "story", id: `tale-${id}`, at: nowIso(), stars: 1, xp: XP.chapter }),
          ...withXp(st, XP.chapter, "호떡이 이야기"),
        });
        return true;
      },
      advanceTale: (id, index) => {
        const st = get();
        const c = nextTale(st.taleDone);
        if (!c || c.id !== id || st.taleStep !== index) return null;
        if (index + 1 >= c.steps.length) {
          get().completeTale(id);
          return "done";
        }
        set({ taleStep: index + 1, taleFound: [], ...withXp(st, 4, "호떡이 이야기") });
        return "next";
      },
      findTaleItem: (i) => {
        const st = get();
        const c = nextTale(st.taleDone);
        const step = c ? TALE_BY_ID.get(c.id)?.steps[st.taleStep] : undefined;
        if (!step || i < 0 || i >= stepTotal(step) || st.taleFound.includes(i)) return null;
        const taleFound = [...st.taleFound, i];
        set({ taleFound });
        return taleFound.length;
      },
      seeRegion: (id) => {
        const st = get();
        if (st.regionsSeen.includes(id)) return null;
        const regionsSeen = [...st.regionsSeen, id];
        set({ regionsSeen, ...withXp(st, 2, "새로운 곳 발견") });
        return regionsSeen.length;
      },
      openTreasure: (id) => {
        const st = get();
        if (st.treasures.includes(id)) return null;
        const treasures = [...st.treasures, id];
        set({ treasures, ...withXp(st, 3, "숨은 보물") });
        return treasures.length;
      },
      notePractice: (area, kind) => {
        set({ practiceLog: [...get().practiceLog, { area, kind, at: nowIso() }].slice(-MAX_PRACTICE) });
      },
      findAnt: (key) => {
        const st = get();
        if (st.ants.includes(key)) return false;
        set({ ants: [...st.ants, key].slice(-MAX_ANTS) });
        return true;
      },
      checkinMood: (mood) => {
        const date = localDateKey();
        const moods = get().moods.filter((m) => m.date !== date);
        set({ moods: [...moods, { date, mood }].slice(-60) });
      },
      finishRadio: (id) => {
        const st = get();
        const first = !st.radioDone.includes(id);
        // 다시 들어도 기록은 남겨 부모 리포트 질문에 쓰고, 성장은 처음 한 번만
        set({
          radioDone: first ? [...st.radioDone, id] : st.radioDone,
          activity: pushLog(st.activity, { kind: "radio", id, at: nowIso(), stars: 0, xp: first ? XP.radio : 0 }),
          ...(first ? withXp(st, XP.radio, "펫 라디오") : {}),
        });
      },
      finishBook: (id) => {
        const st = get();
        if (st.booksRead.includes(id)) return;
        set({
          booksRead: [...st.booksRead, id],
          activity: pushLog(st.activity, { kind: "book", id, at: nowIso(), stars: 0, xp: XP.book }),
          ...withXp(st, XP.book, "그림책"),
        });
      },
      setOutfit: (part, value) => set({ outfit: cleanOutfit({ ...get().outfit, [part]: value }) }),
      markDecorSeen: (ids) => {
        const seen = get().seenDecor;
        const add = ids.filter((id) => !seen.includes(id));
        if (add.length) set({ seenDecor: [...seen, ...add].slice(-200) });
      },

      finishLife: (id) => {
        const st = get();
        const n = st.lifeDone[id] ?? 0;
        const xp = n === 0 ? XP.lifeFirst : XP.lifeReplay;
        set({
          lifeDone: { ...st.lifeDone, [id]: n + 1 },
          progress: n === 0 ? { ...st.progress, stars: st.progress.stars + 1 } : st.progress,
          activity: pushLog(st.activity, { kind: "life", id, at: nowIso(), stars: n === 0 ? 1 : 0, xp }),
          ...withXp(st, xp, "생활 놀이"),
        });
        return { first: n === 0 };
      },
      completeChapter: (id) => {
        const st = get();
        if (st.chapterDone.includes(id)) return false;
        set({
          chapterDone: [...st.chapterDone, id],
          progress: { ...st.progress, stars: st.progress.stars + 1 },
          activity: pushLog(st.activity, { kind: "story", id, at: nowIso(), stars: 1, xp: XP.chapter }),
          ...withXp(st, XP.chapter, "이야기"),
        });
        return true;
      },
      advanceStory: (key) => {
        const st = get();
        const pos = storyPos(st.chapterDone, st.storyStep);
        if (!pos.chapter || !pos.step || stepKey(pos.step) !== key) return false;
        if (pos.index + 1 < pos.chapter.steps.length) {
          set({ storyStep: pos.index + 1 });
          return true;
        }
        get().completeChapter(pos.chapter.id);
        set({ storyStep: 0, pendingReward: pos.chapter.id });
        return true;
      },
      clearReward: () => set({ pendingReward: null }),
      collectNature: (spot) => {
        const st = get();
        const r = collectSpot(st.nature, localDateKey(), spot);
        if (!r.ok) return { ok: false, first: false };
        set({ nature: r.next, ...(r.first ? withXp(st, XP.natureFirst, "자연 도감") : {}) });
        return { ok: true, first: r.first };
      },
      giftFruit: (id) => {
        const st = get();
        const r = giveFruit(st.nature, st.garden, localDateKey(), id);
        if (!r) return null;
        set({ garden: r.next, ...(r.firstEver ? withXp(st, XP.giftFirst, "이웃 선물") : {}) });
        return r;
      },
      tendPlot: (i) => {
        const st = get();
        const r = tendGardenPlot(st.nature, st.garden, localDateKey(), i);
        if (r.next !== st.garden) set({ garden: r.next, ...(r.firstBloom ? withXp(st, XP.bloomFirst, "해바라기") : {}) });
        return r;
      },
      foundStars: (id) => {
        const st = get();
        if (!CONSTELLATION_BY_ID.has(id) || st.starsFound.includes(id)) return false;
        set({ starsFound: [...st.starsFound, id], ...withXp(st, XP.starFirst, "별자리") });
        return true;
      },
      openLetter: () => {
        const st = get();
        const today = localDateKey();
        const l = todayLetter(st.letter, today, st.lettersRead);
        if (st.letter.day !== today || st.letter.id !== l.id) set({ letter: { day: today, id: l.id, found: false } });
        return l;
      },
      readLetter: (id) => {
        const st = get();
        if (!LETTER_BY_ID.has(id)) return false;
        const today = localDateKey();
        if (st.letter.day === today && st.letter.id === id && !st.letter.found) set({ letter: { ...st.letter, found: true } });
        if (st.lettersRead.includes(id)) return false;
        set({ lettersRead: [...st.lettersRead, id], ...withXp(get(), XP.letterFirst, "이웃 편지") });
        return true;
      },
      setEntryDate: (d) => set({ entryDate: d && isDateKey(d) ? d : null }),
      stickNight: () => {
        const st = get();
        const next = addSticker(st.nightStickers, localDateKey());
        if (next === st.nightStickers) return false;
        set({ nightStickers: next });
        return true;
      },
      seeFairies: (ids) => {
        const st = get();
        const add = ids.filter((id) => FAIRY_BY_ID.has(id as FairyId) && !st.fairiesSeen.includes(id));
        if (add.length) set({ fairiesSeen: [...st.fairiesSeen, ...add] });
      },
      tryPlay: (id) => {
        const st = get();
        if (st.playsTried.includes(id)) return false;
        set({ playsTried: [...st.playsTried, id].slice(0, 40) });
        return true;
      },
      finishFun: (key) => {
        const st = get();
        if (st.storySeen.includes(key)) return false;
        set({ storySeen: [...st.storySeen, key].slice(-MAX_SEEN), progress: { ...st.progress, stars: st.progress.stars + 1 } });
        return true;
      },
      errandDid: (what) => {
        const e = errandToday(get().errand, localDateKey());
        if (!e.did.includes(what)) set({ errand: { ...e, did: [...e.did, what] } });
      },
      errandAsked: () => {
        const e = errandToday(get().errand, localDateKey());
        if (!e.asked) set({ errand: { ...e, asked: true } });
      },
      finishErrand: () => {
        const st = get();
        const e = errandToday(st.errand, localDateKey());
        if (e.done) return false;
        set({
          errand: { ...e, asked: true, done: true, total: e.total + 1 },
          garden: { ...st.garden, seedsGot: st.garden.seedsGot + 1 },
          ...withXp(st, XP.errand, "오늘의 부탁"),
        });
        return true;
      },
      rainWater: () => {
        const st = get();
        const r = rainGarden(st.garden, localDateKey());
        if (r.n) set({ garden: r.next });
        return r.n;
      },
      markStorySeen: (id) => {
        const seen = get().storySeen;
        if (!seen.includes(id)) set({ storySeen: [...seen, id].slice(-MAX_SEEN) });
      },

      resetAll: () => set({ ...INITIAL, lastGain: null }),
    }),
    {
      name: "tomorrow-first-grade",
      version: 1,
      storage: safeStorage,
      partialize: (s): PersistedState => ({
        progress: s.progress,
        profile: s.profile,
        activity: s.activity,
        pet: s.pet,
        xp: s.xp,
        hearts: s.hearts,
        checklistXpIds: s.checklistXpIds,
        dailyClaimed: s.dailyClaimed,
        levelUp: s.levelUp,
        dayProgress: s.dayProgress,
        dayStamps: s.dayStamps,
        daysDone: s.daysDone,
        ants: s.ants,
        taleDone: s.taleDone,
        taleStep: s.taleStep,
        taleFound: s.taleFound,
        regionsSeen: s.regionsSeen,
        treasures: s.treasures,
        playsTried: s.playsTried,
        practiceLog: s.practiceLog,
        moods: s.moods,
        radioDone: s.radioDone,
        booksRead: s.booksRead,
        outfit: s.outfit,
        seenDecor: s.seenDecor,
        album: s.album,
        lifeDone: s.lifeDone,
        chapterDone: s.chapterDone,
        storySeen: s.storySeen,
        storyStep: s.storyStep,
        pendingReward: s.pendingReward,
        nature: s.nature,
        garden: s.garden,
        errand: s.errand,
        starsFound: s.starsFound,
        letter: s.letter,
        lettersRead: s.lettersRead,
        entryDate: s.entryDate,
        nightStickers: s.nightStickers,
        fairiesSeen: s.fairiesSeen,
      }),
      merge: (persisted, current) => ({ ...current, ...sanitizePersisted(persisted) }),
    },
  ),
);

/** localStorage 복원이 끝났는지. 서버 렌더·첫 렌더에서는 false */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    (cb) => useAppStore.persist.onFinishHydration(cb),
    () => useAppStore.persist.hasHydrated(),
    () => false,
  );
}
