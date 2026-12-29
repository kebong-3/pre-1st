import { describe, expect, it } from "vitest";
import { checklist } from "@/lib/content";
import { HAND_GAMES, LIFE_BY_ID, TREE_IDS } from "@/lib/life";
import { BLOOM_TALK, BRANCHES, CHECK_LIFE, dahaeSays, firstPage, gameForCheck, inBloom, leafKey, LEAF_PAGES, LEAVES, leavesOut, neutiSays, newLeaves, palmParts, playHref, treeReport } from "@/lib/palm-tree";
import { FORBIDDEN_WORDS } from "@/lib/schema";
import type { LifeId } from "@/lib/life";

const did = (ids: readonly LifeId[]) => Object.fromEntries(ids.map((id) => [id, 1]));

describe("손바닥 나무", () => {
  it("잎은 스물한 장, 한 쪽에 세 장까지", () => {
    expect([...LEAVES].sort()).toEqual([...TREE_IDS].sort());
    expect(new Set(LEAVES).size).toBe(21);
    expect(LEAF_PAGES.flatMap((p) => p.leaves)).toEqual(LEAVES);
    for (const p of LEAF_PAGES) expect(p.leaves.length >= 1 && p.leaves.length <= 3).toBe(true);
    for (const id of LEAVES) expect(LIFE_BY_ID.get(id)?.title).toBeTruthy();
  });
  it("해 본 것에만 잎이 돋고, 새 잎은 한 번만 뽁", () => {
    const done = { ...did(["milk", "spill"]), shoes: 3 };
    expect(leavesOut(done)).toEqual(["milk", "spill"]);
    expect(newLeaves(done, [leafKey("milk")])).toEqual(["spill"]);
    expect(LEAF_PAGES[firstPage(done, ["spill"])].leaves).toContain("spill");
    expect(firstPage({}, [])).toBe(0);
    expect(firstPage(did(LEAVES), [])).toBe(0);
    expect(inBloom(done)).toBe(false);
    expect(inBloom(did(LEAVES))).toBe(true);
  });
  it("두 사람의 말은 상황마다 있고 짧고 다정하다(재촉·비교·개수 없음)", () => {
    const cases = [{}, did(["milk"]), did(LEAVES)].flatMap((done) => [[], ["milk" as LifeId]].flatMap((fresh) => [true, false].map((taught) => ({ done, fresh, taught }))));
    const texts = [...cases.flatMap((c) => [...neutiSays(c), ...dahaeSays(c)]), ...BLOOM_TALK.map((l) => l.text), ...BRANCHES.map((b) => b.title)];
    for (const c of cases) expect(neutiSays(c).length > 0 && dahaeSays(c).length > 0).toBe(true);
    for (const t of texts) {
      expect(t.length, t).toBeLessThanOrEqual(56);
      expect(t).not.toMatch(/틀렸|실패|점수|빨리|바보|창피|나쁜|늦|뒤처|또래|평균|반드시|남았|더 해야|몇 장|\d/);
      for (const w of FORBIDDEN_WORDS) expect(t.includes(w), `${w}: ${t}`).toBe(false);
    }
  });
  it("3D 나무는 잎 수·꽃에 따라 자란다", () => {
    const n = [palmParts(0), palmParts(10), palmParts(21), palmParts(21, { top: true }), palmParts(21, { top: true, bloom: true })].map((p) => p.length);
    expect(n.every((v, i) => i === 0 || v > n[i - 1])).toBe(true);
    for (const p of palmParts(21, { top: true, bloom: true })) expect(p.slice(1, 7).every((v) => Number.isFinite(v))).toBe(true);
  });
});

describe("보호자 체크리스트 → 손놀이", () => {
  it("표의 항목과 놀이가 모두 있다", () => {
    const ids = new Set(checklist.map((c) => c.id));
    for (const [id, life] of Object.entries(CHECK_LIFE)) {
      expect(ids.has(id), id).toBe(true);
      expect(LIFE_BY_ID.has(life), life).toBe(true);
      expect(gameForCheck(id)?.id).toBe(life);
    }
    expect(gameForCheck("cl-admin-docs")).toBeUndefined();
  });
  it("손놀이 스물하나마다 언제나 보이는 항목이 하나씩 있다", () => {
    for (const id of TREE_IDS) expect(checklist.some((c) => CHECK_LIFE[c.id] === id && !c.conditions?.length), id).toBe(true);
  });
  it("새 항목 말은 불안을 자극하지 않는다", () => {
    const mine = checklist.filter((c) => c.id.startsWith("cl-hand-"));
    expect(mine).toHaveLength(20);
    for (const c of mine) expect(`${c.title}${c.why}${c.howTo}`).not.toMatch(/늦|뒤처|큰일|반드시|또래|평균|보다 낫|받아쓰기|창피|벌을|나쁜|빨리|꼭 해야/);
  });
  it("돌아올 자리와 집에서 해 볼 한 가지", () => {
    expect(playHref("kiwi")).toBe("/life/kiwi?from=tree");
    expect(playHref("bag")).toBe("/life/bag");
    expect(treeReport({})).toEqual({ tried: [], home: null });
    const r = treeReport(did(["milk", "kiwi"]), 5);
    expect(r.tried.map((g) => g.id)).toEqual(["milk", "kiwi"]);
    expect(r.tried).toContain(r.home);
    for (const g of HAND_GAMES) expect(g.parentTip.length).toBeGreaterThan(10);
  });
});
