import { describe, expect, it } from "vitest";
import { pulipCanRead, toyPart } from "@/lib/pulip-voices";
import { dialVoice, FOUND, GUESS_LINES, GUESS_ROUNDS, HIDDEN, hiddenAt, makeGuess, NOT_ME, TONES, TOY_LINES, voiceGap } from "@/lib/voice-play";
import { CHARACTERS } from "@/lib/cast";

const seeded = (n: number) => () => ((n = (n * 16807) % 2147483647) - 1) / 2147483646;

describe("누구 목소리게?", () => {
  it("다섯 판 모두 서로 다른 세 친구 가운데 답이 하나 있고, 마지막은 내 펫이다", () => {
    for (let s = 1; s < 300; s++) {
      const g = makeGuess(seeded(s * 7919));
      expect(g).toHaveLength(GUESS_ROUNDS);
      for (const r of g) {
        expect(new Set(r.choices).size).toBe(3);
        expect(r.choices.filter((c) => c === r.answer)).toHaveLength(1);
      }
      expect(g.at(-1)!.answer).toBe("pet");
      expect(new Set(g.map((r) => r.answer)).size).toBe(GUESS_ROUNDS);
      expect(new Set(g.map((r) => r.line)).size).toBe(GUESS_ROUNDS);
    }
  });

  it("고르는 친구들 목소리는 귀로 가릴 만큼 다르다", () => {
    let low = 99;
    for (let s = 1; s < 300; s++) for (const r of makeGuess(seeded(s * 104729))) for (const c of r.choices) if (c !== r.answer) low = Math.min(low, voiceGap(r.answer, c));
    expect(low).toBeGreaterThan(4);
  });

  it("커튼 뒤에서 하는 말에는 이름이 나오지 않는다", () => {
    for (const t of GUESS_LINES) for (const c of Object.values(CHARACTERS)) expect(t).not.toContain(c.name);
  });
});

describe("목소리 요술 상자", () => {
  it("숨은 목소리 여섯이 저마다 제자리에서 나오고 서로 겹치지 않는다", () => {
    for (const h of HIDDEN) expect(hiddenAt(h.dial)?.id).toBe(h.id);
    for (const t of TONES) for (let x = -1; x <= 1; x += 0.1) for (let y = -1; y <= 1; y += 0.1) expect(HIDDEN.filter((h) => h.at({ x, y, tone: t.id })).length).toBeLessThanOrEqual(1);
  });

  it("위는 낮고 크게, 아래는 높고 작게, 오른쪽은 빠르게", () => {
    const v = (x: number, y: number) => dialVoice({ x, y, tone: "plain" });
    expect(v(0, 1).size).toBeLessThan(v(0, 0).size);
    expect(v(0, -1).size).toBeGreaterThan(v(0, 0).size);
    expect(v(1, 0).speed).toBeGreaterThan(v(-1, 0).speed);
    for (const x of [-1, 0, 1]) for (const y of [-1, 0, 1]) for (const t of TONES) {
      const p = toyPart("안녕!", dialVoice({ x, y, tone: t.id }));
      expect(p.speed).toBeGreaterThanOrEqual(0.5);
      expect(p.speed).toBeLessThanOrEqual(2);
      expect(Math.abs(p.pitch)).toBeLessThanOrEqual(8);
    }
  });

  it("모든 말을 풀잎이 읽을 수 있다", () => {
    for (const t of [...GUESS_LINES, ...NOT_ME, ...FOUND, ...TOY_LINES.map((l) => l.text), ...HIDDEN.flatMap((h) => [h.cheer, h.hint])]) expect(pulipCanRead(t), t).toBe(true);
  });
});
