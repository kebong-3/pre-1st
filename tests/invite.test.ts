import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { INVITES, logInvite, nextInvite, PER_DAY, type InviteLog, type InviteSource } from "@/lib/invite";
import { LAND_IDS, landKey, taleId } from "@/lib/land-stars";
import { pulipCanRead } from "@/lib/pulip-voices";
import { STORIES } from "@/lib/puppet";
import { ALL_SCHOOL_DAYS } from "@/lib/school-week";
import { sanitizePersisted } from "@/lib/store";
import { seeded } from "@/lib/village";

const empty: InviteSource = { daysDone: [], storySeen: [], lifeDone: {}, schoolDays: ALL_SCHOOL_DAYS.map((d) => d.id) };
const all: InviteSource = {
  daysDone: [...empty.schoolDays, "sim-science"],
  storySeen: ["cloud", "hide", "sound", "pal-freeze", "voice:guess", ...STORIES.map((s) => `show:${s.id}`), ...LAND_IDS.flatMap((l) => [0, 1, 2].map((n) => landKey(taleId(l, n))))],
  lifeDone: {},
  schoolDays: empty.schoolDays,
};

describe("종이비행기 초대장", () => {
  it("하루에 셋까지, 같은 놀이도 같은 친구도 두 번 부르지 않는다", () => {
    for (let s = 1; s < 60; s++) {
      const rand = seeded(s);
      let log: InviteLog | null = { day: "2027-01-01", sent: ["hide", "show", "cloud"] };
      const got = [];
      for (let i = 0; i < 6; i++) {
        const n = nextInvite(empty, log, "2027-01-02", rand);
        if (!n) break;
        got.push(n);
        log = logInvite(log, "2027-01-02", n.id);
      }
      expect(got).toHaveLength(PER_DAY);
      expect(new Set(got.map((g) => g.id)).size).toBe(PER_DAY);
      expect(new Set(got.map((g) => g.who)).size).toBe(PER_DAY);
    }
  });
  it("아직 못 여는 놀이로는 부르지 않는다", () => {
    for (let s = 1; s < 80; s++) expect(["cloud", "sound"]).not.toContain(nextInvite(empty, null, "d", seeded(s))!.id);
  });
  it("안 해 본 놀이부터 부르고, 다 해 봤어도 또 부른다", () => {
    const but = { ...all, storySeen: all.storySeen.filter((k) => k !== "hide") };
    expect(nextInvite(but, null, "d")!.id).toBe("hide");
    expect(INVITES.every((i) => i.done(all))).toBe(true);
    expect(nextInvite(all, null, "d")).not.toBeNull();
  });
  it("갈 곳이 진짜 있고, 말은 짧고 읽을 수 있다", () => {
    const screen = readFileSync("components/village/VillageScreen.tsx", "utf8") + readFileSync("lib/village.ts", "utf8");
    for (const i of INVITES) {
      expect(Boolean(i.spot) !== Boolean(i.href), i.id).toBe(true);
      if (i.spot) expect(screen).toContain(`id: "${i.spot}"`);
      else expect(i.href!.startsWith("/land/") ? LAND_IDS.includes(i.href!.slice(6) as never) : existsSync(`app${i.href}/page.tsx`), i.id).toBe(true);
      expect(i.text.length, i.id).toBeLessThanOrEqual(48);
      expect(pulipCanRead(i.text)).toBe(true);
    }
  });
});

it("학교 날을 모두 끝내도 첫날 기록이 사라지지 않는다", () => {
  const daysDone = ["first", "rainy", "extra", ...ALL_SCHOOL_DAYS.map((d) => d.id)];
  expect(sanitizePersisted({ daysDone }).daysDone).toEqual(daysDone);
  const storySeen = Array.from({ length: 500 }, (_, i) => `k${i}`);
  expect(sanitizePersisted({ storySeen }).storySeen).toHaveLength(500);
});
