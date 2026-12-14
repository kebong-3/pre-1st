import { z } from "zod";

/* ---------- 공통 ---------- */

/** OptionProfile의 필드 경로. 중첩 필드는 점(.)으로 표기 */
export const ConditionFieldSchema = z.enum([
  "commute",
  "afterSchool",
  "lunch",
  "readingLevel",
  "englishExposure",
  "selfCare.toiletAlone",
  "selfCare.dressAlone",
  "selfCare.useChopsticks",
  "selfCare.packBagAlone",
  "social.shyWithAdults",
  "social.slowToWarmUp",
]);
export type ConditionField = z.infer<typeof ConditionFieldSchema>;

export const ConditionSchema = z.object({
  field: ConditionFieldSchema,
  equals: z.union([z.string(), z.boolean()]),
});
export type Condition = z.infer<typeof ConditionSchema>;

/* ---------- OptionProfile ---------- */

export const CommuteSchema = z.enum(["walk", "school-bus", "car", "public-transit"]);
export const AfterSchoolSchema = z.enum(["none", "aftercare", "academy", "grandparents"]);
export const LunchSchema = z.enum(["school", "aftercare"]);
export const ReadingLevelSchema = z.enum(["pre-reader", "syllable", "sentence"]);
export const EnglishExposureSchema = z.enum(["none", "some", "phonics"]);

export const OptionProfileSchema = z.object({
  commute: CommuteSchema,
  afterSchool: AfterSchoolSchema,
  lunch: LunchSchema,
  readingLevel: ReadingLevelSchema,
  englishExposure: EnglishExposureSchema,
  selfCare: z.object({
    toiletAlone: z.boolean(),
    dressAlone: z.boolean(),
    useChopsticks: z.boolean(),
    packBagAlone: z.boolean(),
  }),
  social: z.object({
    shyWithAdults: z.boolean(),
    slowToWarmUp: z.boolean(),
  }),
});
export type OptionProfile = z.infer<typeof OptionProfileSchema>;

/* ---------- Scenario ---------- */

export const ScenarioCategorySchema = z.enum([
  "morning",
  "classroom",
  "lunch",
  "toilet",
  "friends",
  "teacher",
  "safety",
  "after-school",
]);
export type ScenarioCategory = z.infer<typeof ScenarioCategorySchema>;

export const ScenarioChoiceSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  feedback: z.string().min(1),
  isRecommended: z.boolean(),
  nextScenarioId: z.string().optional(),
});
export type ScenarioChoice = z.infer<typeof ScenarioChoiceSchema>;

export const DifficultySchema = z.union([z.literal(1), z.literal(2), z.literal(3)]);

export const ScenarioSchema = z
  .object({
    id: z.string().min(1),
    title: z.string().min(1),
    category: ScenarioCategorySchema,
    situation: z.string().min(1),
    choices: z.array(ScenarioChoiceSchema).min(2).max(3),
    skillTags: z.array(z.string().min(1)),
    parentTip: z.string().min(1),
    difficulty: DifficultySchema,
    conditions: z.array(ConditionSchema).optional(),
  })
  .refine((s) => s.choices.filter((c) => c.isRecommended).length === 1, {
    message: "isRecommended는 정확히 1개만 true여야 합니다",
  });
export type Scenario = z.infer<typeof ScenarioSchema>;

/* ---------- QuestItem ---------- */

export const SubjectSchema = z.enum(["korean", "math", "english"]);
export type Subject = z.infer<typeof SubjectSchema>;

export const QuestItemSchema = z
  .object({
    id: z.string().min(1),
    subject: SubjectSchema,
    skill: z.string().min(1),
    level: DifficultySchema,
    prompt: z.string().min(1),
    promptAudio: z.string().optional(),
    choices: z.tuple([z.string().min(1), z.string().min(1), z.string().min(1)]),
    answerIndex: z.union([z.literal(0), z.literal(1), z.literal(2)]),
    explanation: z.string().min(1),
    praise: z.string().min(1),
  })
  .refine((q) => new Set(q.choices).size === 3, { message: "선택지가 중복되면 안 됩니다" });
export type QuestItem = z.infer<typeof QuestItemSchema>;

/* ---------- ChecklistItem ---------- */

export const PhaseSchema = z.enum(["d-90", "d-60", "d-30", "d-7", "first-week"]);
export type Phase = z.infer<typeof PhaseSchema>;

export const ChecklistCategorySchema = z.enum([
  "supplies",
  "self-care",
  "social",
  "classroom",
  "academic",
  "admin",
]);
export type ChecklistCategory = z.infer<typeof ChecklistCategorySchema>;

export const ChecklistItemSchema = z.object({
  id: z.string().min(1),
  phase: PhaseSchema,
  category: ChecklistCategorySchema,
  title: z.string().min(1),
  why: z.string().min(1),
  howTo: z.string().min(1),
  linkedScenarioId: z.string().optional(),
  conditions: z.array(ConditionSchema).optional(),
});
export type ChecklistItem = z.infer<typeof ChecklistItemSchema>;

/* ---------- Progress ---------- */

export const QuestResultSchema = z.object({
  correct: z.number().int().min(0),
  total: z.number().int().min(0),
  lastPlayedAt: z.string(),
});
export type QuestResult = z.infer<typeof QuestResultSchema>;

export const ProgressSchema = z.object({
  completedScenarioIds: z.array(z.string()),
  questResults: z.partialRecord(SubjectSchema, QuestResultSchema),
  checklistDoneIds: z.array(z.string()),
  stars: z.number().int().min(0),
});
export type Progress = z.infer<typeof ProgressSchema>;

/* ---------- 콘텐츠 파일 단위 ---------- */

export const ScenariosFileSchema = z.array(ScenarioSchema);
export const QuestsFileSchema = z.array(QuestItemSchema);
export const ChecklistFileSchema = z.array(ChecklistItemSchema);
