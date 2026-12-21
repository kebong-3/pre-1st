import { describe, expect, it } from "vitest";
import { errandProgress } from "@/lib/errand";
import {
  FLOWER_FULL,
  FLOWER_N,
  PLAYS,
  SEESAW_FRIEND,
  SEESAW_TILT,
  SONGS,
  STUCK_SEC,
  SWING_MAX,
  firstTry,
  pathLength,
  playedList,
  pushSeesaw,
  pushSpin,
  pushSwing,
  songPress,
  stepSeesaw,
  stepSpin,
  stepSwing,
  swingLevel,
  travelSpeed,
  waterFlower,
  watchStuck,
  type SongPlay,
} from "@/lib/minigames-village";
import { regionAt } from "@/lib/regions";
import { sanitizePersisted } from "@/lib/store";
import { FIELD, ISLE, ISLE_STONES, MUSIC, PLACES, SPAWN, WALK_SPEED, blocked, findPath, onIsle, stoneAt, stonePos, type Vec2 } from "@/lib/village";

const near = (a: Vec2, b: Vec2, d: number) => Math.hypot(a[0] - b[0], a[1] - b[1]) < d;

describe("마을 놀이 목록", () => {
  it("놀이마다 이름·하는 법·칭찬이 있고 id가 겹치지 않는다", () => {
    expect(new Set(PLAYS.map((p) => p.id)).size).toBe(PLAYS.length);
    expect(PLAYS.length).toBeGreaterThanOrEqual(8);
    for (const p of PLAYS) {
      expect(p.how.length).toBeGreaterThan(4);
      expect(p.praise.length).toBeGreaterThan(2);
    }
  });
  it("처음 하는 놀이만 처음이고, 해 본 놀이 목록에 표시된다", () => {
    expect(firstTry([], "soccer")).toBe(true);
    expect(firstTry(["soccer"], "soccer")).toBe(false);
    const list = playedList(["xylo", "모르는것"]);
    expect(list.length).toBe(PLAYS.length);
    expect(list.filter((x) => x.done).map((x) => x.info.id)).toEqual(["xylo"]);
  });
});

describe("그네·뺑뺑이·시소", () => {
  it("그네는 밀 때마다 높아지지만 너무 높지는 않다", () => {
    let r = { phase: 0, amp: 0 };
    let last = 0;
    for (let i = 0; i < 4; i++) {
      r = pushSwing(r);
      expect(r.amp).toBeGreaterThan(last);
      last = r.amp;
    }
    for (let i = 0; i < 30; i++) r = pushSwing(r);
    expect(r.amp).toBeLessThanOrEqual(SWING_MAX);
    expect(swingLevel(r)).toBeLessThanOrEqual(1);
    // 안 밀면 천천히 낮아진다
    const later = Array.from({ length: 120 }).reduce<typeof r>((s) => stepSwing(s, 1 / 30), r);
    expect(later.amp).toBeLessThan(r.amp);
  });
  it("뺑뺑이는 밀면 돌고, 가만두면 멈춘다", () => {
    let r = pushSpin({ angle: 0, speed: 0 });
    expect(r.speed).toBeGreaterThan(0);
    for (let i = 0; i < 600; i++) r = stepSpin(r, 1 / 30);
    expect(r.angle).toBeGreaterThan(0);
    expect(r.speed).toBeLessThan(0.05);
  });
  it("시소: 펫이 쿵 하면 잠시 뒤 친구가 쿵(반대로)", () => {
    let r = pushSeesaw({ tilt: 0, vel: 0, target: 0, friendAt: -1 }, 10);
    let bumps = 0;
    let t = 10;
    let lowest = 0;
    for (let i = 0; i < 30; i++) {
      t += 1 / 60;
      const s = stepSeesaw(r, 1 / 60, t);
      r = s.ride;
      lowest = Math.max(lowest, r.tilt);
    }
    expect(lowest).toBeGreaterThan(SEESAW_TILT * 0.8);
    for (let i = 0; i < 120; i++) {
      t += 1 / 60;
      const s = stepSeesaw(r, 1 / 60, t);
      if (s.friendBump) {
        bumps++;
        expect(t).toBeGreaterThanOrEqual(10 + SEESAW_FRIEND);
      }
      r = s.ride;
    }
    expect(bumps).toBe(1);
    expect(r.tilt).toBeLessThan(-SEESAW_TILT * 0.8);
    expect(Math.abs(r.tilt)).toBeLessThanOrEqual(SEESAW_TILT);
  });
});

describe("실로폰 따라 치기", () => {
  it("노래는 0~7 건반만 쓰고, 맞게 치면 끝까지 간다", () => {
    for (const song of SONGS) {
      expect(song.notes.every((n) => n >= 0 && n <= 7)).toBe(true);
      let p: SongPlay = { song, at: 0 };
      let done = false;
      for (const n of song.notes) {
        const r = songPress(p, n);
        expect(r.right).toBe(true);
        p = r.next;
        done = r.done;
      }
      expect(done).toBe(true);
    }
  });
  it("다른 건반을 쳐도 벌점 없이 그 자리에서 다시", () => {
    const p: SongPlay = { song: SONGS[0], at: 2 };
    const r = songPress(p, 7);
    expect(r.right).toBe(false);
    expect(r.next.at).toBe(2);
  });
});

describe("꽃 물 주기", () => {
  it("꽃마다 두 번 물 주면 피고, 다 피면 끝", () => {
    let st = Array(FLOWER_N).fill(0) as number[];
    let all = false;
    for (let i = 0; i < FLOWER_N; i++)
      for (let k = 0; k < FLOWER_FULL; k++) {
        const r = waterFlower(st, i);
        st = r.stages;
        if (k === FLOWER_FULL - 1) expect(r.bloomed).toBe(true);
        all = r.allDone;
      }
    expect(all).toBe(true);
    // 다 핀 꽃에 또 줘도 다시 "다 피었다"가 되지 않는다
    expect(waterFlower(st, 0).allDone).toBe(false);
  });
});

describe("빠른 이동·막힘 지킴이", () => {
  it("먼 길은 빨리, 버튼으로 가는 길은 더 빨리(그래도 상한이 있다)", () => {
    expect(travelSpeed(3, WALK_SPEED, false)).toBe(WALK_SPEED);
    expect(travelSpeed(60, WALK_SPEED, false)).toBeGreaterThan(WALK_SPEED);
    expect(travelSpeed(60, WALK_SPEED, true)).toBeGreaterThan(travelSpeed(60, WALK_SPEED, false));
    expect(travelSpeed(9999, WALK_SPEED, true)).toBeLessThanOrEqual(34);
    // 아주 먼 곳(마을 끝에서 끝)도 버튼으로는 3초 남짓
    expect(120 / travelSpeed(120, WALK_SPEED, true)).toBeLessThan(3.6);
  });
  it("길이 계산", () => {
    expect(pathLength([0, 0], [[3, 4], [3, 10]])).toBeCloseTo(11);
  });
  it("제자리면 다시 찾고, 그래도 안 되면 바로 도착(3초 안)", () => {
    let w = { pos: [0, 0] as Vec2, since: 0, tries: 0 };
    let r = watchStuck(w, [0.1, 0], 0.5);
    expect(r.act).toBe("ok");
    r = watchStuck(w, [0.1, 0], STUCK_SEC + 0.01);
    expect(r.act).toBe("repath");
    w = r.watch;
    r = watchStuck(w, [0.1, 0], w.since + STUCK_SEC + 0.01);
    expect(r.act).toBe("warp");
    expect(r.watch.since).toBeLessThan(3);
    // 움직이면 다시 처음부터
    expect(watchStuck(w, [5, 5], 99).act).toBe("ok");
  });
});

describe("새 곳: 운동장·음악 언덕·바람 꽃섬", () => {
  it("지역 이름이 맞게 잡힌다", () => {
    expect(regionAt(FIELD.pos)?.id).toBe("field");
    expect(regionAt(MUSIC.pos)?.id).toBe("music");
    expect(regionAt(ISLE.pos)?.id).toBe("isle");
  });
  it("징검다리 돌 위는 걸을 수 있고 돌을 찾을 수 있다", () => {
    for (let i = 0; i < ISLE_STONES.n; i++) {
      const p = stonePos(i);
      expect(blocked(p[0], p[1])).toBe(false);
      expect(stoneAt(p[0], p[1])).toBe(i);
    }
    expect(onIsle(ISLE.pos[0], ISLE.pos[1])).toBe(true);
  });
  it("지도 장소(새 곳 포함)는 막히지 않았고 집 앞에서 갈 수 있다", () => {
    for (const id of ["goal", "xylo", "isle", "playground"]) {
      const pl = PLACES.find((p) => p.id === id)!;
      expect(pl, id).toBeTruthy();
      expect(blocked(pl.stand[0], pl.stand[1]), id).toBe(false);
      const path = findPath(SPAWN, pl.stand);
      expect(path.length, id).toBeGreaterThan(0);
      expect(near(path[path.length - 1], pl.stand, 1.2), id).toBe(true);
    }
  });
});

describe("부탁 추적 카드", () => {
  it("놀이 부탁은 그 놀이 자리로, 다 하면 이웃에게", () => {
    const e = { who: "bori", want: { kind: "play", what: "xylo" } } as const;
    const p = errandProgress(e as never, false);
    expect(p.goal).toEqual({ kind: "place", place: "xylo" });
    expect(p.have).toBe(0);
    const done = errandProgress(e as never, true);
    expect(done.goal).toEqual({ kind: "npc" });
    expect(done.have).toBe(done.need);
  });
  it("찾기 부탁은 자연 자리 이름으로", () => {
    const p = errandProgress({ who: "bori", want: { kind: "find", what: "shell" } } as never, false);
    expect(p.goal.kind).toBe("spot");
  });
});

describe("저장: 해 본 놀이", () => {
  it("없으면 빈 목록, 이상한 값은 걸러 내고 겹치지 않게", () => {
    expect(sanitizePersisted({}).playsTried).toEqual([]);
    expect(sanitizePersisted({ playsTried: "x" }).playsTried).toEqual([]);
    expect(sanitizePersisted({ playsTried: ["xylo", "xylo", "kite"] }).playsTried).toEqual(["xylo", "kite"]);
  });
});
