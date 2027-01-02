/**
 * 오프라인 지원: 서비스 워커가 미리 담아 둘 화면 목록과 서비스 워커 코드.
 * 서버·분석 없음. 같은 사이트 파일만 기기 캐시에 담는다(개인정보는 여전히 localStorage에만).
 */

import { INSIDE_IDS } from "./inside";
import { LIFE_BY_ID } from "./life";
import { LAND_IDS } from "./stage-lands";

/** 미리 담아 둘 화면(앱 안의 모든 정적 화면) */
export const OFFLINE_ROUTES: string[] = [
  "/",
  "/book",
  "/classroom",
  "/closet",
  "/collection",
  "/day",
  "/ending",
  "/feelings",
  "/heart",
  "/notebook",
  "/play",
  "/quest",
  "/radio",
  "/voice",
  "/show",
  "/room",
  "/sled",
  "/land",
  "/school",
  "/week",
  "/tree",
  "/parent",
  "/parent/checklist",
  "/parent/profile",
  "/parent/report",
  ...[...LIFE_BY_ID.keys()].map((id) => `/life/${id}`),
  ...INSIDE_IDS.map((id) => `/inside/${id}`),
  ...LAND_IDS.map((id) => `/land/${id}`),
  // 목소리 일꾼(큰 목소리 파일은 일꾼이 따로 담는다)
  "/tts/worker.mjs",
  "/tts/vendor/korean-g2p.js",
  "/tts/vendor/ort.wasm.min.mjs",
  "/tts/vendor/ort-wasm-simd-threaded.mjs",
  "/manifest.webmanifest",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
];

/** 캐시 이름: 목록이 바뀌면 이름도 바뀌어 옛 캐시를 비운다 */
export function cacheName(routes: string[]): string {
  let h = 0;
  for (const ch of routes.join("|")) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return `pre1st-${h.toString(36)}`;
}

/** 서비스 워커 본문 */
export function serviceWorkerSource(routes: string[] = OFFLINE_ROUTES): string {
  // String.raw: 정규식의 역슬래시를 그대로 둔다
  return String.raw`/* 내일은 1학년 — 오프라인 지원 */
const CACHE = ${JSON.stringify(cacheName(routes))};
const ROUTES = ${JSON.stringify(routes)};
// 화면·코드 안에 적힌 빌드 파일 주소("/_next/static/…" 또는 나중에 불러오는 "static/chunks/…")
const ASSET = /(?:\/_next\/)?static\/(?:chunks|media|css)\/[^"'\s)\\]+/g;

function assetsIn(text) {
  return (text.match(ASSET) || []).map((m) => (m.startsWith("/_next/") ? m : "/_next/" + m).replace(/&amp;/g, "&"));
}

async function precache() {
  const cache = await caches.open(CACHE);
  const queue = [];
  const seen = new Set();
  const add = (list) => list.forEach((a) => !seen.has(a) && (seen.add(a), queue.push(a)));
  await Promise.allSettled(
    ROUTES.map(async (url) => {
      const res = await fetch(url, { cache: "reload" });
      if (!res.ok) return;
      await cache.put(url, res.clone());
      if ((res.headers.get("content-type") || "").includes("text/html")) add(assetsIn(await res.text()));
    }),
  );
  // 코드가 나중에 불러오는 조각까지 따라가며 담는다(마을 3D 화면 등)
  while (queue.length) {
    const batch = queue.splice(0, 12);
    await Promise.allSettled(
      batch.map(async (url) => {
        const res = await fetch(url);
        if (!res.ok) return;
        await cache.put(url, res.clone());
        if (/\.(js|css)$/.test(new URL(url, self.location.origin).pathname)) add(assetsIn(await res.text()));
      }),
    );
  }
}

self.addEventListener("install", (e) => {
  e.waitUntil(precache().then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("pre1st-") && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

async function networkFirst(req, fallbackUrl) {
  const cache = await caches.open(CACHE);
  try {
    const res = await fetch(req);
    if (res.ok) cache.put(req, res.clone());
    return res;
  } catch (err) {
    const hit = (await cache.match(req, { ignoreSearch: req.mode === "navigate" })) || (fallbackUrl && (await cache.match(fallbackUrl)));
    if (hit) return hit;
    throw err;
  }
}

async function cacheFirst(req) {
  const cache = await caches.open(CACHE);
  const hit = await cache.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  if (res.ok) cache.put(req, res.clone());
  return res;
}

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  // 배경 음악 파일은 브라우저가 조각(Range)으로 받으므로 그대로 둔다(담지 않음)
  if (url.pathname.startsWith("/audio/bgm/")) return;
  // 큰 목소리 파일은 목소리 일꾼(public/tts/worker.mjs)이 직접 담는다(두 번 담지 않게)
  if (url.pathname.startsWith("/tts/") && url.pathname.endsWith(".bin")) return;
  // 이름이 바뀌지 않는 빌드 파일과 친구들 녹음: 캐시 먼저
  if (url.pathname.startsWith("/_next/static/") || (url.pathname.startsWith("/voice/") && url.pathname.endsWith(".mp3"))) {
    e.respondWith(cacheFirst(req));
    return;
  }
  // 화면: 인터넷 먼저(늘 새것), 끊기면 담아 둔 화면, 그것도 없으면 첫 화면
  if (req.mode === "navigate") {
    e.respondWith(networkFirst(req, "/"));
    return;
  }
  // 화면 사이 이동 데이터·아이콘 등: 인터넷 먼저, 끊기면 담아 둔 것
  e.respondWith(networkFirst(req));
});
`;
}
