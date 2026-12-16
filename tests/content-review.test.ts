import { describe, expect, it } from "vitest";
import { CLASS_OBJECTS } from "@/lib/classroom";
import { dayflows, emotions, minigames, quests, radioEpisodes, scenarios, storybooks } from "@/lib/content";
import { DECOR, needHint } from "@/lib/decor";
import { PET_TIPS, STAGE_LINES } from "@/lib/pet";
import { REC_META } from "@/lib/recommend";
import { FORBIDDEN_WORDS } from "@/lib/schema";
import { arriveLine, findLine, LETTERS, REPLIES, replyLine, wordTap } from "@/lib/letters";
import { shelfItems } from "@/lib/shelf";
import { countdownOf } from "@/lib/countdown";
import { EMPTY_GARDEN } from "@/lib/garden";
import { EMPTY_NATURE } from "@/lib/nature";
import { EMPTY_ERRAND } from "@/lib/errand";

/** 아이 화면에 나오는 모든 문장 */
function childTexts(): string[] {
  const t: string[] = [];
  for (const s of scenarios) t.push(s.title, s.situation, ...s.choices.flatMap((c) => [c.label, c.feedback]));
  for (const q of quests) t.push(q.prompt, q.praise, ...q.choices.map(String));
  for (const g of minigames) {
    t.push(g.prompt, g.praise);
    if (g.kind === "odd") t.push(g.reason, ...g.items);
  }
  for (const f of dayflows) for (const s of f.scenes) t.push(s.title, s.narration);
  for (const e of radioEpisodes) t.push(e.title, ...e.lines);
  for (const b of storybooks) t.push(b.title, ...b.pages.map((p) => p.text));
  t.push(...emotions.checkin.flatMap((c) => [c.label, c.petReply]), ...emotions.cards.flatMap((c) => [c.name, c.when, c.say]));
  t.push(...CLASS_OBJECTS.flatMap((o) => o.lines));
  t.push(...DECOR.flatMap((d) => [d.label, needHint(d, "말랑이"), needHint(d, "콩콩")]));
  t.push(...PET_TIPS, ...Object.values(STAGE_LINES).flat());
  t.push(...Object.values(REC_META).flatMap((r) => [r.title, r.line]));
  // 마을: 편지·답장·도감·선반·카운트다운
  for (const l of LETTERS) t.push(l.text, l.ask, arriveLine(l), findLine(l), ...[l.word, ...l.others].map((w) => wordTap(l, w).line), ...REPLIES.map((r) => replyLine(l, r.label)));
  t.push(...shelfItems({ garden: EMPTY_GARDEN, nature: EMPTY_NATURE, errand: EMPTY_ERRAND, starsFound: [], lettersRead: [] }).map((i) => i.line));
  for (const d of ["2027-02-01", "2027-03-01", "2027-03-02", "2027-03-10"]) {
    const c = countdownOf("2027-03-02", d, "콩콩");
    if (c) t.push(c.line);
  }
  return t;
}

describe("콘텐츠 검수", () => {
  const texts = childTexts();
  it("검사 대상이 충분히 모였다", () => {
    expect(texts.length).toBeGreaterThan(800);
  });
  it("아이 화면 금지어 없음", () => {
    const hits = texts.filter((t) => FORBIDDEN_WORDS.some((w) => t.includes(w)));
    expect(hits).toEqual([]);
  });
  it("조사 자리표시(을(를)·이(가) 등)가 남아 있지 않다", () => {
    const hits = texts.filter((t) => /\((을|를|이|가|은|는|와|과|으)\)/.test(t));
    expect(hits).toEqual([]);
  });
  it("숫자 뒤 조사가 읽는 소리와 맞다(예: 3개를·5은 금지)", () => {
    // 1·3·6·7·8·10(받침 있음) 뒤에 는/를/가/와/로, 2·4·5·9(받침 없음) 뒤에 은/을/이/과/으로가 오면 어색
    const wrong = /(?:^|[^\d])(?:[136780]|10)(?:는|를|가|와)(?=\s|[.,!?]|$)|(?:^|[^\d])[2459](?:은|을|이|과|으로)(?=\s|[.,!?]|$)/;
    const hits = texts.filter((t) => wrong.test(t));
    expect(hits).toEqual([]);
  });
  it("빈칸·겹친 띄어쓰기 없음", () => {
    expect(texts.filter((t) => !t.trim() || / {2,}/.test(t))).toEqual([]);
  });
  it("번역투 표현 없음", () => {
    const pats = [/에 대하여/, /되어지/, /하는 것은 중요/, /을 가지고 있/, /에 있어서/];
    expect(texts.filter((t) => pats.some((p) => p.test(t)))).toEqual([]);
  });
});
