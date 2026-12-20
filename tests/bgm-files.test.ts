import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { BGM_FILES, bgmFileFor, type BgmTrack } from "@/lib/bgm";

describe("배경 음악 파일", () => {
  it("장면마다 곡 파일이 있고, 출처가 적혀 있다", () => {
    const credits = readFileSync("public/audio/CREDITS.md", "utf8");
    for (const list of Object.values(BGM_FILES))
      for (const f of list) {
        expect(existsSync(`public/audio/bgm/${f}.mp3`), f).toBe(true);
        expect(credits, f).toContain(`bgm/${f}.mp3`);
      }
    for (const f of ["xmas-deck", "xmas-wish"]) expect(existsSync(`public/audio/bgm/${f}.mp3`)).toBe(true);
  });
  it("같은 장면도 날마다 곡이 돌아가고, 12월 낮에는 가끔 캐럴", () => {
    const days = Array.from({ length: 6 }, (_, i) => new Date(2027, 2, 1 + i, 12));
    expect(new Set(days.map((d) => bgmFileFor("village-day", d))).size).toBeGreaterThan(1);
    const dec = Array.from({ length: 6 }, (_, i) => bgmFileFor("village-day", new Date(2026, 11, 10 + i, 12)));
    expect(dec.some((f) => f.startsWith("xmas"))).toBe(true);
    expect(dec.some((f) => f.startsWith("day"))).toBe(true);
    expect(bgmFileFor("village-day", new Date(2027, 0, 10))).not.toMatch(/^xmas/);
    for (const t of Object.keys(BGM_FILES) as BgmTrack[]) expect(BGM_FILES[t].length).toBeGreaterThan(0);
  });
  it("효과음 파일도 모두 있다", () => {
    for (const k of ["pop", "tick", "ding", "chime", "open", "close", "door", "page", "coin", "chest", "find", "yay", "discover", "treasure", "fanfare", "levelup"])
      expect(existsSync(`public/audio/sfx/${k}.mp3`), k).toBe(true);
  });
});
