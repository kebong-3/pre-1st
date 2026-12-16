import scenariosJson from "@/content/scenarios.json";
import questsJson from "@/content/quests.json";
import checklistJson from "@/content/checklist.json";
import minigamesJson from "@/content/minigames.json";
import dayflowJson from "@/content/dayflow.json";
import radioJson from "@/content/radio.json";
import storybookJson from "@/content/storybook.json";
import emotionsJson from "@/content/emotions.json";
import {
  ChecklistFileSchema,
  DayFlowFileSchema,
  EmotionsFileSchema,
  MiniGamesFileSchema,
  RadioFileSchema,
  StorybookFileSchema,
  QuestsFileSchema,
  ScenariosFileSchema,
  type ScenarioCategory,
  type Subject,
} from "./schema";

export const scenarios = ScenariosFileSchema.parse(scenariosJson);
export const quests = QuestsFileSchema.parse(questsJson);
export const checklist = ChecklistFileSchema.parse(checklistJson);

export const minigames = MiniGamesFileSchema.parse(minigamesJson);
export const dayflows = DayFlowFileSchema.parse(dayflowJson);
export const radioEpisodes = RadioFileSchema.parse(radioJson);
export const storybooks = StorybookFileSchema.parse(storybookJson);
export const emotions = EmotionsFileSchema.parse(emotionsJson);

export const scenarioById = new Map(scenarios.map((s) => [s.id, s]));
export const minigameById = new Map(minigames.map((g) => [g.id, g]));

export const CATEGORY_META: Record<ScenarioCategory, { label: string; emoji: string; color: string }> = {
  morning: { label: "아침 등교", emoji: "🌅", color: "bg-orange-100" },
  classroom: { label: "교실", emoji: "🏫", color: "bg-sky-100" },
  lunch: { label: "급식", emoji: "🍚", color: "bg-lime-100" },
  toilet: { label: "화장실", emoji: "🚻", color: "bg-cyan-100" },
  friends: { label: "친구", emoji: "🤝", color: "bg-pink-100" },
  teacher: { label: "선생님", emoji: "🧑‍🏫", color: "bg-violet-100" },
  safety: { label: "안전", emoji: "🦺", color: "bg-yellow-100" },
  "after-school": { label: "방과 후", emoji: "🎒", color: "bg-emerald-100" },
  adapt: { label: "학교랑 친해지기", emoji: "🌷", color: "bg-rose-100" },
};

export const CATEGORY_ORDER = Object.keys(CATEGORY_META) as ScenarioCategory[];

export const SUBJECT_META: Record<Subject, { label: string; emoji: string; color: string }> = {
  korean: { label: "한글", emoji: "가", color: "bg-rose-100" },
  math: { label: "수", emoji: "🔢", color: "bg-sky-100" },
  english: { label: "영어 소리", emoji: "🔤", color: "bg-amber-100" },
  life: { label: "생활", emoji: "🧺", color: "bg-lime-100" },
};
