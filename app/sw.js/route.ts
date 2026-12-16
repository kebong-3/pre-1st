import { serviceWorkerSource } from "@/lib/offline";

/** /sw.js — 오프라인 지원 서비스 워커(빌드할 때 한 번 만든다) */
export function GET() {
  return new Response(serviceWorkerSource(), {
    headers: {
      "content-type": "application/javascript; charset=utf-8",
      "cache-control": "no-cache",
      "service-worker-allowed": "/",
    },
  });
}
