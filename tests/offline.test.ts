import { readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { LIFE_IDS } from "@/lib/life";
import { cacheName, OFFLINE_ROUTES, serviceWorkerSource } from "@/lib/offline";

/** app 폴더의 page.tsx를 모두 찾아 주소로 바꾼다([id]는 건너뜀) */
function pages(dir = "app", base = ""): string[] {
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) {
      if (!name.startsWith("[")) out.push(...pages(p, `${base}/${name}`));
    } else if (name === "page.tsx") out.push(base || "/");
  }
  return out;
}

describe("오프라인 지원", () => {
  it("앱의 모든 화면과 생활 놀이를 미리 담는다", () => {
    for (const r of pages()) expect(OFFLINE_ROUTES).toContain(r);
    for (const id of LIFE_IDS) expect(OFFLINE_ROUTES).toContain(`/life/${id}`);
  });

  it("서비스 워커 코드는 문법이 맞고, 같은 사이트 GET만 다룬다", () => {
    const src = serviceWorkerSource();
    expect(() => new Function(src)).not.toThrow();
    expect(src).toContain('req.method !== "GET"');
    expect(src).toContain("url.origin !== self.location.origin");
  });

  it("목록이 바뀌면 캐시 이름도 바뀐다", () => {
    expect(cacheName(["/"])).not.toBe(cacheName(["/", "/a"]));
    expect(cacheName(OFFLINE_ROUTES)).toMatch(/^pre1st-/);
  });
});
