import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { alias: { "@": import.meta.dirname } },
  // 길 찾기를 수천 번 하는 검사는 바쁜 기계에서 5초를 넘긴다
  test: { include: ["tests/**/*.test.ts"], testTimeout: 30_000 },
});
