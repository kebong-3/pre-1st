import { describe, expect, it } from "vitest";
import { ALL_MOODS } from "@/components/game/Pet";
import { CHARACTERS } from "@/lib/cast";
import { feelOf } from "@/lib/feel";

const mood = (t: string, who?: string) => feelOf(t, who).mood;

describe("말에 맞는 얼굴", () => {
  it("말 속의 마음을 얼굴로 고른다", () => {
    expect(mood("정말 고마워요!")).toBe("love");
    expect(mood("(꿀꺽) 나는… 아직…", "sagak")).toBe("worried");
    expect(mood("어? 바닥에 붙었어!")).toBe("surprised");
    expect(mood("속상해서 눈물이 났어.")).toBe("sad");
    expect(mood("완성! 제일 높은 탑이야!")).toBe("cheer");
    expect(mood("히히, 간지러워.")).toBe("giggle");
    expect(mood("누구 발자국일까?")).toBe("curious");
  });

  it("아니라고 하는 말은 그 마음으로 읽지 않는다", () => {
    expect(mood("같이 가면 하나도 안 무서워.")).not.toBe("worried");
    expect(mood("이제 안 떨려!")).not.toBe("worried");
  });

  it("입버릇 웃음보다 말의 마음이 먼저다", () => {
    expect(mood("포항항! 큰일 났어, 큰일!", "kkokkal")).toBe("surprised");
    expect(mood("허허, 얼굴이 환하네!", "nuri")).toBe("giggle");
  });

  it("인물마다 평소 얼굴이 있고, 늘 그릴 수 있는 얼굴만 나온다", () => {
    expect(mood("같이 가자.", "popo")).toBe("shy");
    expect(mood("같이 가자!", "popo")).toBe("happy");
    for (const c of Object.values(CHARACTERS)) for (const t of c.idle) expect(ALL_MOODS).toContain(mood(t, c.id));
  });
});
