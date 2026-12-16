import { beforeEach, describe, expect, it, vi } from "vitest";
import { arriveLine, EMPTY_LETTER, findLine, replyLine, hasNewLetter, letterBookLine, letterOf, LETTERS, piecesOf, todayLetter, wordTap } from "@/lib/letters";
import { XP } from "@/lib/pet";
import { sanitizePersisted, useAppStore } from "@/lib/store";
import { blocked, BUILDING_BY_ID, doorOf, DOOR_NEAR, dist, findPath, MAILBOX, MAILBOX_STAND, PLACES, reachablePoint, SPAWN } from "@/lib/village";
import { NEIGHBORS } from "@/lib/villageBook";

const st = () => useAppStore.getState();
const count = (text: string, w: string) => text.split(w).length - 1;

describe("이웃 편지함", () => {
  beforeEach(() => {
    vi.useRealTimers();
    st().resetAll();
  });

  it("짧은 편지, 톡 할 낱말 3개가 글 속에 한 번씩만 있다", () => {
    expect(new Set(LETTERS.map((l) => l.id)).size).toBe(LETTERS.length);
    for (const l of LETTERS) {
      const words = [l.word, ...l.others];
      expect(new Set(words).size, l.id).toBe(3);
      for (const w of words) expect(count(l.text, w), `${l.id}:${w}`).toBe(1);
      // 한 낱말이 다른 낱말 안에 들어 있지 않다(조각이 겹치지 않게)
      for (const a of words) for (const b of words) if (a !== b) expect(b.includes(a), `${l.id}:${a}<${b}`).toBe(false);
      const sentences = l.text.split(/[.!?]/).filter((x) => x.trim()).length;
      expect(sentences, l.id).toBeGreaterThanOrEqual(2);
      // 인사말("깡총!")까지 넷, 글자 수는 짧게
      expect(sentences, l.id).toBeLessThanOrEqual(4);
      expect(l.text.length, l.id).toBeLessThanOrEqual(60);
      const pieces = piecesOf(l);
      expect(pieces.map((p) => p.text).join(""), l.id).toBe(l.text);
      expect(pieces.filter((p) => p.tap).map((p) => p.tap).sort(), l.id).toEqual([...words].sort());
    }
  });

  it("이웃 여섯 모두 편지를 두 통 이상 보낸다", () => {
    for (const id of NEIGHBORS) expect(LETTERS.filter((l) => l.from === id).length, id).toBeGreaterThanOrEqual(2);
  });

  it("안 읽은 편지부터 차례로, 다 읽으면 날마다 돌아가며", () => {
    expect(letterOf("2026-12-16", []).id).toBe(LETTERS[0].id);
    expect(letterOf("2026-12-16", [LETTERS[0].id]).id).toBe(LETTERS[1].id);
    const all = LETTERS.map((l) => l.id);
    const a = letterOf("2026-12-16", all).id;
    expect(all).toContain(a);
    expect(letterOf("2026-12-16", all).id).toBe(a);
    // 오늘 이미 연 편지는 같은 편지
    expect(todayLetter({ day: "2026-12-16", id: LETTERS[5].id, found: false }, "2026-12-16", []).id).toBe(LETTERS[5].id);
    expect(todayLetter({ day: "2026-12-15", id: LETTERS[5].id, found: true }, "2026-12-16", []).id).toBe(LETTERS[0].id);
  });

  it("깃발: 오늘 편지를 아직 안 열었거나 낱말을 못 찾았으면 선다", () => {
    expect(hasNewLetter(EMPTY_LETTER, "2026-12-16")).toBe(true);
    expect(hasNewLetter({ day: "2026-12-16", id: "bori-1", found: false }, "2026-12-16")).toBe(true);
    expect(hasNewLetter({ day: "2026-12-16", id: "bori-1", found: true }, "2026-12-16")).toBe(false);
    expect(hasNewLetter({ day: "2026-12-15", id: "bori-1", found: true }, "2026-12-16")).toBe(true);
  });

  it("말: 조사가 낱말에 맞고, 틀려도 그 낱말을 읽어 줄 뿐", () => {
    const flower = LETTERS.find((l) => l.word === "꽃")!;
    const milk = LETTERS.find((l) => l.word === "우유")!;
    expect(findLine(flower)).toBe("편지 속에서 '꽃'을 찾아 톡 해 볼까?");
    expect(findLine(milk)).toBe("편지 속에서 '우유'를 찾아 톡 해 볼까?");
    expect(wordTap(flower, "교실")).toEqual({ ok: false, line: "이건 '교실'이야. '꽃'은 어디 있을까?" });
    expect(wordTap(milk, "오늘").line).toBe("이건 '오늘'이야. '우유'는 어디 있을까?");
    expect(wordTap(milk, "급식").line).toContain("'급식'이야");
    const sea = LETTERS.find((l) => l.others.includes("바다"))!;
    expect(wordTap(sea, "바다").line).toContain("'바다'야");
    expect(wordTap(milk, "우유").ok).toBe(true);
    expect(replyLine(flower, "고마워")).toBe("보리 선생님께 '고마워' 답장을 보냈어. 내일 또 편지가 올 거야!");
    expect(replyLine(milk, "고마워")).toContain("포포에게 ");
    expect(arriveLine(milk)).toBe("포포의 편지가 왔어! 봉투를 톡 열어 볼까?");
    for (const l of LETTERS) for (const w of [l.word, ...l.others]) expect(wordTap(l, w).line).not.toMatch(/틀|X|땡!/);
  });

  it("스토어: 편지를 열고, 낱말을 찾으면 처음 한 번만 경험치", () => {
    const l = st().openLetter();
    expect(l.id).toBe(LETTERS[0].id);
    expect(st().letter.id).toBe(l.id);
    expect(st().letter.found).toBe(false);
    const xp = st().xp;
    expect(st().readLetter(l.id)).toBe(true);
    expect(st().xp).toBe(xp + XP.letterFirst);
    expect(st().letter.found).toBe(true);
    expect(st().readLetter(l.id)).toBe(false);
    expect(st().xp).toBe(xp + XP.letterFirst);
    // 같은 날 다시 열면 같은 편지
    expect(st().openLetter().id).toBe(l.id);
    expect(st().letter.found).toBe(true);
    expect(letterBookLine(st().lettersRead)).toContain("1통");
  });

  it("다음 날에는 새 편지", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 16, 10));
    const a = st().openLetter();
    st().readLetter(a.id);
    vi.setSystemTime(new Date(2026, 11, 17, 10));
    const b = st().openLetter();
    expect(b.id).not.toBe(a.id);
    expect(st().letter.found).toBe(false);
    vi.useRealTimers();
  });

  it("저장값: 모르는 편지는 버린다", () => {
    const s = sanitizePersisted({ lettersRead: ["bori-1", "nope", "bori-1"], letter: { day: "2026-12-16", id: "nope", found: true } });
    expect(s.lettersRead).toEqual(["bori-1"]);
    expect(s.letter).toEqual(EMPTY_LETTER);
    expect(sanitizePersisted({ letter: { day: "2026-12-16", id: "popo-1", found: true } }).letter.id).toBe("popo-1");
  });

  it("우체통은 막혀 있고, 서는 자리는 갈 수 있으며 집 문 앞과 겹치지 않는다", () => {
    expect(blocked(...MAILBOX)).toBe(true);
    expect(blocked(...MAILBOX_STAND)).toBe(false);
    const start = reachablePoint(SPAWN, SPAWN);
    expect(findPath(start, MAILBOX_STAND).length).toBeGreaterThan(0);
    expect(dist(MAILBOX_STAND, doorOf(BUILDING_BY_ID.get("home")!))).toBeGreaterThan(DOOR_NEAR + 0.5);
    expect(PLACES.find((p) => p.id === "mailbox")?.stand).toEqual(MAILBOX_STAND);
  });
});
