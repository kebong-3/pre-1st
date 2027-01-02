import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { expect, it } from "vitest";
import { CHARACTERS } from "@/lib/cast";
import { lineKey } from "@/lib/recorded";

const keys = JSON.parse(readFileSync("public/voice/index.json", "utf8")) as string[];
const dirs = readdirSync("public/voice").filter((d) => statSync(`public/voice/${d}`).isDirectory());

it("이름표는 사람과 대사가 다르면 다르다", () => {
  const all = ["tori", "popo"].flatMap((w) => Array.from({ length: 3000 }, (_, i) => lineKey(w, `대사 ${i}`)));
  expect(new Set(all).size).toBe(all.length);
  expect(lineKey("tori", "안녕")).toBe(lineKey("tori", "안녕"));
});
it("목록에 있는 녹음은 파일이 있고, 파일은 모두 목록에 있다", () => {
  const files = dirs.flatMap((d) => readdirSync(`public/voice/${d}`).map((f) => f.replace(".mp3", "")));
  expect(files.sort()).toEqual([...keys].sort());
});
it("주인공·보리 선생님·해설은 풀잎TTS 목소리로만 말한다(녹음을 두지 않는다)", () => {
  for (const w of ["pet", "bori", "narrator", "guide"]) expect(existsSync(`public/voice/${w}`)).toBe(false);
  for (const d of dirs) expect(Object.keys(CHARACTERS).concat("mongle", "dj", "classmate")).toContain(d);
});
