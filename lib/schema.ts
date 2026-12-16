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
  "adapt",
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

/** life는 미니게임만 있는 "생활 놀이" */
export const SubjectSchema = z.enum(["korean", "math", "english", "life"]);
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

export const PhaseSchema = z.enum(["d-90", "d-60", "d-30", "d-7", "first-week", "weeks-2-4"]);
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
  /** 바로 지난 판의 첫 시도 정답 수(난이도 조절용) */
  lastCorrect: z.number().int().min(0).optional(),
  lastTotal: z.number().int().min(0).optional(),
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

/* =====================================================================
 * 2차 확장: 미니게임 · 1학년의 하루 · 펫 라디오 · 그림책 · 감정
 * 규칙: 한 화면 터치 대상 3개 이하는 스키마(튜플·max)로 강제한다.
 * ===================================================================== */

const text = z.string().min(1);
const Index3Schema = z.union([z.literal(0), z.literal(1), z.literal(2)]);
const distinct3 = (xs: readonly unknown[]) => new Set(xs.map((x) => JSON.stringify(x))).size === xs.length;

/** 미니게임이 다루는 영역(추천·리포트에서 사용) */
export const AreaSchema = z.enum(["life", "korean", "math", "english", "emotion"]);
export type Area = z.infer<typeof AreaSchema>;

const MiniBase = {
  id: text,
  area: AreaSchema,
  level: DifficultySchema,
  /** 화면 지시문(읽어주기 대상) */
  prompt: text,
  /** 읽어주기를 다르게 하고 싶을 때(예: 영어 소리) */
  promptAudio: z.string().optional(),
  /** 끝까지 했을 때 펫의 칭찬 */
  praise: text,
};

const Num3 = z.tuple([z.number().int().min(0), z.number().int().min(0), z.number().int().min(0)]);
const Text3 = z.tuple([text, text, text]);
const emoji = text.max(16);

/** 사과 톡톡 세기 → 3개 중 개수 고르기 */
const CountSchema = z
  .object({ ...MiniBase, kind: z.literal("count"), item: emoji, count: z.number().int().min(1).max(20), choices: Num3 })
  .refine((g) => g.choices.includes(g.count) && distinct3(g.choices), { message: "count: 정답 포함·중복 없음" });

/** 두 접시 모으기 */
const CombineSchema = z
  .object({ ...MiniBase, kind: z.literal("combine"), item: emoji, a: z.number().int().min(0).max(9), b: z.number().int().min(0).max(9), choices: Num3 })
  .refine((g) => g.a + g.b <= 10, { message: "combine: 합은 10 이하" })
  .refine((g) => g.choices.includes(g.a + g.b) && distinct3(g.choices), { message: "combine: 정답 포함·중복 없음" });

/** 바둑돌 가르기: total 중 known 만큼 보이고 나머지 고르기 */
const SplitSchema = z
  .object({ ...MiniBase, kind: z.literal("split"), item: emoji, total: z.number().int().min(2).max(10), known: z.number().int().min(0), choices: Num3 })
  .refine((g) => g.known <= g.total, { message: "split: known ≤ total" })
  .refine((g) => g.choices.includes(g.total - g.known) && distinct3(g.choices), { message: "split: 정답 포함·중복 없음" });

/** 시계 보기: 정각·30분 */
const TimeSchema = z.object({ hour: z.number().int().min(1).max(12), minute: z.union([z.literal(0), z.literal(30)]) });
const ClockSchema = z
  .object({ ...MiniBase, kind: z.literal("clock"), time: TimeSchema, choices: z.tuple([TimeSchema, TimeSchema, TimeSchema]), answerIndex: Index3Schema })
  .refine((g) => distinct3(g.choices), { message: "clock: 선택지 중복" })
  .refine((g) => g.choices[g.answerIndex].hour === g.time.hour && g.choices[g.answerIndex].minute === g.time.minute, {
    message: "clock: answerIndex가 time과 다름",
  });

/** 달력: 기준 요일에서 offset일 뒤(어제 -1, 오늘 0, 내일 1, 모레 2) */
const Weekday = z.number().int().min(0).max(6); // 0=일요일
const CalendarSchema = z
  .object({ ...MiniBase, kind: z.literal("calendar"), baseDay: Weekday, offset: z.number().int().min(-1).max(2), choices: z.tuple([Weekday, Weekday, Weekday]) })
  .refine((g) => g.choices.includes((((g.baseDay + g.offset) % 7) + 7) % 7) && distinct3(g.choices), {
    message: "calendar: 정답 요일 포함·중복 없음",
  });

/** 듣고 고르기 받아쓰기 */
const ListenPickSchema = z
  .object({ ...MiniBase, kind: z.literal("listenPick"), word: text, emoji: emoji.optional(), choices: Text3, answerIndex: Index3Schema })
  .refine((g) => g.choices[g.answerIndex] === g.word && distinct3(g.choices), { message: "listenPick: 정답=word·중복 없음" });

/** 손가락 따라쓰기(정답 판정 없음) */
const TraceSchema = z.object({
  ...MiniBase,
  kind: z.literal("trace"),
  script: z.enum(["jamo", "syllable", "word", "digit", "alpha"]),
  glyph: text.max(4),
});

/** 짝 맞추기: 왼쪽 하나씩 보여 주고 오른쪽 3개 중 짝 고르기 */
const PairSchema = z.object({ left: text, right: text });
const MatchSchema = z
  .object({ ...MiniBase, kind: z.literal("match"), pairs: z.array(PairSchema).min(2).max(3) })
  .refine((g) => distinct3(g.pairs.map((p) => p.right)) && distinct3(g.pairs.map((p) => p.left)), { message: "match: 짝 중복" });

/** 순서 맞추기: steps 배열 순서가 정답. 화면에서는 섞어서 보여 준다 */
const OrderSchema = z
  .object({ ...MiniBase, kind: z.literal("order"), steps: z.array(z.object({ label: text, emoji })).min(2).max(3) })
  .refine((g) => distinct3(g.steps.map((s) => s.label)), { message: "order: 단계 중복" });

/** 다른 그림 찾기: 3개 중 하나 */
const OddSchema = z
  .object({ ...MiniBase, kind: z.literal("odd"), items: Text3, oddIndex: Index3Schema, reason: text })
  .refine((g) => distinct3(g.items), { message: "odd: 항목 중복" });

/** 그림자 맞추기: target의 그림자를 보고 3개 중 고르기 */
const ShadowSchema = z
  .object({ ...MiniBase, kind: z.literal("shadow"), target: emoji, choices: z.tuple([emoji, emoji, emoji]), answerIndex: Index3Schema })
  .refine((g) => g.choices[g.answerIndex] === g.target && distinct3(g.choices), { message: "shadow: 정답=target·중복 없음" });

/** 분류하기: 물건이 하나씩 나오고 바구니(2~3개)에 넣기 */
const SortSchema = z
  .object({
    ...MiniBase,
    kind: z.literal("sort"),
    bins: z.array(z.object({ label: text, emoji })).min(2).max(3),
    items: z.array(z.object({ label: text, emoji, bin: Index3Schema })).min(2).max(6),
  })
  .refine((g) => g.items.every((i) => i.bin < g.bins.length), { message: "sort: 없는 바구니" });

/** 패턴 잇기: unit을 반복해 shownLength개 보여 주고 다음 것 고르기 */
const PatternSchema = z
  .object({
    ...MiniBase,
    kind: z.literal("pattern"),
    unit: z.array(emoji).min(2).max(3),
    shownLength: z.number().int().min(3).max(6),
    choices: z.tuple([emoji, emoji, emoji]),
    answerIndex: Index3Schema,
  })
  .refine((g) => distinct3(g.choices), { message: "pattern: 선택지 중복" })
  .refine((g) => g.choices[g.answerIndex] === g.unit[g.shownLength % g.unit.length], { message: "pattern: 정답이 규칙과 다름" });

export const MiniGameSchema = z.discriminatedUnion("kind", [
  CountSchema,
  CombineSchema,
  SplitSchema,
  ClockSchema,
  CalendarSchema,
  ListenPickSchema,
  TraceSchema,
  MatchSchema,
  OrderSchema,
  OddSchema,
  ShadowSchema,
  SortSchema,
  PatternSchema,
]);
export type MiniGame = z.infer<typeof MiniGameSchema>;
export type MiniGameKind = MiniGame["kind"];
export const MINIGAME_KINDS = MiniGameSchema.options.map((o) => o.shape.kind.value) as MiniGameKind[];

/* ---------- 1학년의 하루 ---------- */

export const PlaceSchema = z.enum(["home", "gate", "hallway", "classroom", "toilet", "lunchroom", "playground", "after"]);
export type Place = z.infer<typeof PlaceSchema>;

export const ActivityRefSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("scenario"), id: text }),
  z.object({ type: z.literal("minigame"), id: text }),
]);

export const DayScene = z.object({
  id: text,
  place: PlaceSchema,
  /** 시계 표시용 */
  time: TimeSchema,
  title: text,
  /** 펫이 들려주는 장면 소개 */
  narration: text,
  activity: ActivityRefSchema,
  /** 아이 설정에 따라 보여 줄 장면(예: 늘봄 vs 바로 귀가) */
  conditions: z.array(ConditionSchema).optional(),
});
export type DayScene = z.infer<typeof DayScene>;

export const DayFlowSchema = z.object({ id: text, title: text, scenes: z.array(DayScene).min(2) });
export type DayFlow = z.infer<typeof DayFlowSchema>;

/* ---------- 펫 라디오 ---------- */

export const RadioEpisodeSchema = z.object({
  id: text,
  title: text,
  emoji,
  /** 자막 한 줄 = 읽어주기 한 번 */
  lines: z.array(text).min(3),
  minigameId: z.string().optional(),
  parentQuestions: z.tuple([text, text]),
});
export type RadioEpisode = z.infer<typeof RadioEpisodeSchema>;

/* ---------- 그림책(소셜 스토리) ---------- */

export const PetFaceSchema = z.enum(["happy", "excited", "worried", "sad", "shy", "proud", "calm", "surprised", "curious", "love"]);
export type PetFace = z.infer<typeof PetFaceSchema>;

export const StoryPageSchema = z.object({ text, place: PlaceSchema, face: PetFaceSchema });
export const StorybookSchema = z.object({ id: text, title: text, pages: z.array(StoryPageSchema).min(2).max(12) });
export type Storybook = z.infer<typeof StorybookSchema>;

/* ---------- 감정 ---------- */

export const CheckinOptionSchema = z.object({ id: z.enum(["good", "okay", "worried"]), label: text, emoji, petReply: text });
export const EmotionCardSchema = z.object({ id: text, name: text, emoji, face: PetFaceSchema, when: text, say: text });
export const EmotionsFileSchema = z
  .object({
    checkin: z.tuple([CheckinOptionSchema, CheckinOptionSchema, CheckinOptionSchema]),
    cards: z.array(EmotionCardSchema).min(2),
  })
  .refine((f) => distinct3(f.checkin.map((c) => c.id)), { message: "checkin id 중복" });
export type EmotionsFile = z.infer<typeof EmotionsFileSchema>;

export const MiniGamesFileSchema = z.array(MiniGameSchema);
export const DayFlowFileSchema = z.array(DayFlowSchema).min(1);
export const RadioFileSchema = z.array(RadioEpisodeSchema);
export const StorybookFileSchema = z.array(StorybookSchema);

/** 아이 화면 문구에 쓰지 않는 말 */
export const FORBIDDEN_WORDS = ["시험", "틀렸", "점수", "꼴찌", "빨리", "등수", "탈락"];
