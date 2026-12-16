"use client";

import { useEffect } from "react";

/** 배포 화면에서만 서비스 워커를 등록한다(개발 중에는 새로고침이 꼬이지 않게 끔) */
export default function ServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    const register = () => void navigator.serviceWorker.register("/sw.js").catch(() => undefined);
    if (document.readyState === "complete") register();
    else window.addEventListener("load", register, { once: true });
  }, []);
  return null;
}
