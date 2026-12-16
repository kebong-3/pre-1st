import { describe, expect, it } from "vitest";
import { scenarios } from "@/lib/content";
import { CHARACTERS } from "@/lib/cast";
import { feedbackMood, SCENE_IDS, sceneOf } from "@/lib/scene";

describe("이야기 장면 그림", () => {
  it("모든 이야기에 장면이 있고, 소품은 1~2개", () => {
    const ids = new Set(scenarios.map((s) => s.id));
    for (const id of SCENE_IDS) expect(ids.has(id), id).toBe(true);
    for (const s of scenarios) {
      expect(SCENE_IDS, s.id).toContain(s.id);
      const sc = sceneOf(s.id, s.category);
      expect(sc.props.length).toBeGreaterThanOrEqual(1);
      expect(sc.props.length).toBeLessThanOrEqual(2);
      if (sc.with && sc.with !== "friend" && sc.with !== "friends") expect(CHARACTERS[sc.with]).toBeTruthy();
    }
  });
  it("모르는 이야기는 장소 기본 장면", () => {
    expect(sceneOf("nope", "lunch").bg).toBe("lunch");
  });
  it("고른 뒤 얼굴은 활짝 또는 생각하는 얼굴(슬프지 않게)", () => {
    expect(feedbackMood(true)).toBe("happy");
    expect(["sad", "worried"]).not.toContain(feedbackMood(false));
  });
});
