import { describe, expect, it } from "vitest";
import { EAT_IDS, LIFE_BY_ID } from "@/lib/life";
import { EAT_GAMES } from "@/lib/life-eat";

/** 불안·비교·재촉하는 말은 쓰지 않는다 */
const BANNED = /틀렸|빨리|바보|창피|나쁜|벌을|착한 아이|1등|또래|평균|보다 낫|받아쓰기|늦|뒤처|큰일|반드시|실패|감점/;
const get = (id: string) => EAT_GAMES.find((g) => g.id === id)!;
const texts = (g: (typeof EAT_GAMES)[number]) => [g.title, g.intro, g.calm, g.oops?.text ?? "", ...g.steps.flatMap((s) => [s.say, s.praise]), g.done, g.sticker.name, g.after?.text ?? "", g.vary ?? "", g.parentTip];

describe("먹기 손놀이 아홉 가지", () => {
  it("정해진 아홉 가지가 순서대로 있고 목록에서 찾을 수 있다", () => {
    expect(EAT_GAMES.map((g) => g.id)).toEqual([...EAT_IDS]);
    for (const g of EAT_GAMES) expect(LIFE_BY_ID.get(g.id)).toBe(g);
  });

  it.each(EAT_GAMES.map((g) => [g.id, g] as const))("%s: 빠진 것 없이 채워져 있다", (_, g) => {
    expect(g.steps.length).toBeGreaterThanOrEqual(3);
    expect(g.steps.length).toBeLessThanOrEqual(6);
    expect(g.host).toBeTruthy();
    expect(g.oops?.emoji).toBeTruthy();
    expect(g.oops?.text).toBeTruthy();
    expect(["kongi", "sagak", "maekom", "popo", "hotteok"]).toContain(g.after?.who);
    for (const t of [g.title, g.intro, g.calm, g.done, g.sticker.emoji, g.sticker.name, g.after?.text, g.parentTip]) expect(t?.trim()).toBeTruthy();
    for (const s of g.steps) {
      expect(s.say.trim()).toBeTruthy();
      expect(s.praise.trim()).toBeTruthy();
    }
  });

  it.each(EAT_GAMES.map((g) => [g.id, g] as const))("%s: 쓰지 않기로 한 말이 없다", (_, g) => {
    for (const t of texts(g)) expect(t).not.toMatch(BANNED);
  });

  it.each(EAT_GAMES.map((g) => [g.id, g] as const))("%s: 아이가 듣는 말은 짧다", (_, g) => {
    for (const s of g.steps) {
      expect(s.say.length, s.say).toBeLessThanOrEqual(34);
      expect(s.praise.length, s.praise).toBeLessThanOrEqual(20);
    }
    for (const t of [g.intro, g.calm, g.done]) expect(t.length, t).toBeLessThanOrEqual(45);
    expect(g.after!.text.length).toBeLessThanOrEqual(45);
    expect(g.oops!.text.length).toBeLessThanOrEqual(100);
    expect(g.parentTip.length).toBeLessThanOrEqual(120);
  });

  it("우당탕 이야기와 도장은 놀이마다 다르다", () => {
    expect(new Set(EAT_GAMES.map((g) => g.oops!.text)).size).toBe(EAT_GAMES.length);
    expect(new Set(EAT_GAMES.map((g) => g.sticker.name)).size).toBe(EAT_GAMES.length);
  });

  it("식판은 몸 바깥쪽으로 기울이고, 집에서는 책 한 권으로 연습한다", () => {
    const g = get("tray");
    expect(g.steps.some((s) => /앞|바깥/.test(s.say) && /기울/.test(s.say))).toBe(true);
    expect(g.parentTip).toMatch(/책 한 권/);
  });

  it("새 음식은 억지로 먹이지 않고 양을 스스로 고른다", () => {
    for (const id of ["apple", "veggie", "spicy"]) expect(get(id).steps.some((s) => /얼마나|어디까지/.test(s.say)), id).toBe(true);
    expect(get("veggie").intro).toMatch(/먹지 않아도 돼/);
    for (const id of ["yocup", "kiwi", "veggie", "spicy"]) expect(get(id).parentTip, id).toMatch(/알레르기/);
  });
});
