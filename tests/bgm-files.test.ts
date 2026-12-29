import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { BGM_FILES, BGM_META, bgmFileFor, bgmGain, bgmPlaylist, type BgmTrack } from "@/lib/bgm";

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
    for (const k of ["door", "page", "coin", "chest", "find", "yay", "discover", "treasure", "fanfare", "levelup"])
      expect(existsSync(`public/audio/sfx/${k}.mp3`), k).toBe(true);
  });
});

describe("음악 이어 가기와 크기", () => {
  const files = readdirSync("public/audio/bgm").map((f) => f.replace(/\.mp3$/, ""));

  it("쓰지 않는 곡이 남아 있지 않고, 모든 곡을 재어 두었다", () => {
    const used = new Set([...Object.values(BGM_FILES).flat(), "xmas-deck", "xmas-wish"]);
    expect(files.filter((f) => !used.has(f))).toEqual([]);
    for (const f of used) {
      const m = BGM_META[f];
      expect(m, f).toBeDefined();
      expect(m[2] - m[1], f).toBeGreaterThan(30);
    }
  });

  it("짧은 곡만 도는 장면이 없다(이어지는 곡을 합쳐 1분 반 이상)", () => {
    for (const t of Object.keys(BGM_FILES) as BgmTrack[]) {
      const sec = BGM_FILES[t].reduce((n, f) => n + BGM_META[f][2] - BGM_META[f][1], 0);
      expect(sec, t).toBeGreaterThan(90);
    }
  });

  it("오늘의 첫 곡부터 같은 장면의 곡을 빠짐없이 한 바퀴 돈다", () => {
    for (const t of Object.keys(BGM_FILES) as BgmTrack[]) {
      const d = new Date(2027, 2, 3, 12);
      const list = bgmPlaylist(t, d);
      expect(list[0]).toBe(bgmFileFor(t, d));
      expect([...list].sort()).toEqual([...BGM_FILES[t]].sort());
    }
    const xmas = Array.from({ length: 2 }, (_, i) => bgmPlaylist("village-day", new Date(2026, 11, 10 + i, 12))).find((l) => l[0].startsWith("xmas"));
    expect(xmas?.every((f) => f.startsWith("xmas"))).toBe(true);
  });

  it("화면마다 들리는 크기 차이가 작다(±3dB 안, 밤은 조금 더 조용히)", () => {
    for (const t of Object.keys(BGM_FILES) as BgmTrack[])
      for (const f of BGM_FILES[t]) {
        const heard = BGM_META[f][0] + 20 * Math.log10(bgmGain(f, t));
        expect(Math.abs(heard + 20), `${t}/${f}`).toBeLessThanOrEqual(3.01);
      }
  });

  it("새 다섯 장면은 저마다 다른 곡으로 시작한다", () => {
    const d = new Date(2027, 2, 3, 12);
    const first = (["lunchroom", "tree", "mischief", "bloom", "playground"] as const).map((t) => bgmFileFor(t, d));
    expect(new Set(first).size).toBe(5);
  });

  it("음악 전체 용량은 25MB를 넘지 않는다", () => {
    const sum = files.reduce((n, f) => n + statSync(`public/audio/bgm/${f}.mp3`).size, 0);
    expect(sum).toBeLessThan(25 * 1024 * 1024);
  });
});
