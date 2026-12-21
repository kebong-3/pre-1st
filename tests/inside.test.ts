import { describe, expect, it } from "vitest";
import { CHARACTERS, castTag, type CastId } from "@/lib/cast";
import { fromParam, INSIDE_IDS, INSIDES, insideHref, isInsideId, MIN_SPOT, parseReturn, RETURN_TTL, returnPath, SCENE_H, SCENE_W } from "@/lib/inside";
import { OFFLINE_ROUTES } from "@/lib/offline";
import { BUILDINGS } from "@/lib/village";

describe("건물 안 장면 데이터", () => {
  it("마을 건물 7채마다 실내가 있다", () => {
    expect(INSIDE_IDS.sort()).toEqual(BUILDINGS.map((b) => b.id).sort());
    for (const b of BUILDINGS) expect(isInsideId(b.id)).toBe(true);
  });

  it("활동 물건은 마을 건물의 들어가기 활동과 똑같은 곳으로 간다(빠짐없이)", () => {
    for (const b of BUILDINGS) {
      const room = INSIDES[b.id as keyof typeof INSIDES];
      const goes = room.spots.filter((s) => s.kind === "go").map((s) => s.href);
      expect(goes.sort()).toEqual(b.actions.map((a) => a.href).sort());
    }
  });

  it("물건은 4~6개, 큰 활동은 1~2개(마을로 나가기까지 큰 선택 3개 이하)", () => {
    for (const id of INSIDE_IDS) {
      const spots = INSIDES[id].spots;
      expect(spots.length).toBeGreaterThanOrEqual(4);
      expect(spots.length).toBeLessThanOrEqual(6);
      const big = spots.filter((s) => s.kind === "go").length;
      expect(big).toBeGreaterThanOrEqual(1);
      expect(big + 1).toBeLessThanOrEqual(3);
      expect(new Set(spots.map((s) => s.id)).size).toBe(spots.length);
    }
  });

  it("누르는 곳은 장면 안, 320px 화면에서도 56px 이상, 서로 겹치지 않는다", () => {
    expect(MIN_SPOT).toBe(70);
    for (const id of INSIDE_IDS) {
      const spots = INSIDES[id].spots;
      for (const s of spots) {
        const [x, y, w, h] = s.box;
        expect(x).toBeGreaterThanOrEqual(0);
        expect(y).toBeGreaterThanOrEqual(0);
        expect(x + w).toBeLessThanOrEqual(SCENE_W);
        expect(y + h).toBeLessThanOrEqual(SCENE_H);
        expect(Math.min(w, h), `${id}/${s.id}`).toBeGreaterThanOrEqual(MIN_SPOT);
      }
      for (let i = 0; i < spots.length; i++)
        for (let j = i + 1; j < spots.length; j++) {
          const [ax, ay, aw, ah] = spots[i].box;
          const [bx, by, bw, bh] = spots[j].box;
          const overlap = ax < bx + bw && bx < ax + aw && ay < by + bh && by < ay + ah;
          expect(overlap, `${id}: ${spots[i].id} ↔ ${spots[j].id}`).toBe(false);
        }
    }
  });

  it("말은 짧고(7세가 읽을 길이), 금지어가 없다", () => {
    const banned = /틀렸|실패|감점|빨리|혼나|벌점|못했/;
    for (const id of INSIDE_IDS) {
      const r = INSIDES[id];
      expect(r.hello.length).toBeLessThanOrEqual(50);
      expect(r.hello).not.toMatch(banned);
      for (const s of r.spots) {
        expect(s.line.length, s.line).toBeLessThanOrEqual(32);
        expect(s.line).not.toMatch(banned);
        expect(s.label.length).toBeLessThanOrEqual(8);
      }
    }
  });

  it("인사하는 사람은 이야기 등장인물(또는 내 펫)", () => {
    for (const id of INSIDE_IDS) {
      const h = INSIDES[id].host;
      expect(h === "pet" || h in CHARACTERS).toBe(true);
    }
  });

  it("오프라인 목록에 건물 안 화면이 있다", () => {
    for (const id of INSIDE_IDS) expect(OFFLINE_ROUTES).toContain(`/inside/${id}`);
  });
});

describe("활동에서 건물로 돌아오기", () => {
  it("주소에 어느 건물에서 왔는지 붙이고(# 유지) 다시 읽는다", () => {
    expect(insideHref("/book", "library")).toBe("/book?from=inside-library");
    expect(insideHref("/quest#math", "quest")).toBe("/quest?from=inside-quest#math");
    expect(insideHref("/play?x=1", "school")).toBe("/play?x=1&from=inside-school");
    expect(fromParam("?from=inside-library")).toBe("library");
    expect(fromParam("?a=1&from=inside-bus")).toBe("bus");
    expect(fromParam("?from=inside-nowhere")).toBeNull();
    expect(fromParam("")).toBeNull();
  });

  it("그 건물의 활동 화면에서만, 시간이 오래 지나지 않았을 때만 돌아간다", () => {
    const now = 1_000_000_000;
    const ctx = { id: "library" as const, at: now - 1000 };
    expect(returnPath(ctx, "/book", now)).toBe("/inside/library");
    expect(returnPath(ctx, "/radio", now)).toBeNull();
    expect(returnPath(ctx, "/", now)).toBeNull();
    expect(returnPath({ id: "school", at: now }, "/play", now)).toBe("/inside/school");
    expect(returnPath({ id: "school", at: now }, "/classroom", now)).toBe("/inside/school");
    expect(returnPath({ id: "home", at: now }, "/closet", now)).toBe("/inside/home");
    expect(returnPath({ id: "library", at: now - RETURN_TTL - 1 }, "/book", now)).toBeNull();
    expect(returnPath(null, "/book", now)).toBeNull();
  });

  it("깨진 기억은 무시한다", () => {
    expect(parseReturn(null)).toBeNull();
    expect(parseReturn("{")).toBeNull();
    expect(parseReturn(JSON.stringify({ id: "mars", at: 1 }))).toBeNull();
    expect(parseReturn(JSON.stringify({ id: "bus" }))).toBeNull();
    expect(parseReturn(JSON.stringify({ id: "bus", at: 5 }))).toEqual({ id: "bus", at: 5 });
  });
});

describe("등장인물 이름·역할 꼬리표", () => {
  it("모든 인물에 짧은 역할 꼬리표가 있다", () => {
    for (const id of Object.keys(CHARACTERS) as CastId[]) {
      const c = CHARACTERS[id];
      expect(c.tag.length).toBeGreaterThan(1);
      expect(c.tag.length).toBeLessThanOrEqual(10);
      expect(castTag(id)).toBe(`${c.name} · ${c.tag}`);
    }
    expect(castTag("bori")).toBe("보리 선생님 · 담임 선생님");
  });
});
