"use client";

/**
 * 건물 안에서 고른 활동을 마치고 "뒤로/홈"을 누르면 그 건물 안으로 돌아오게 하는 작은 기억.
 * 탭(세션)이 닫히면 잊는다. 개인정보 없음(건물 이름과 시각만).
 */
import { useSyncExternalStore } from "react";
import { BUILDING_BY_ID } from "@/lib/village";
import { fromParam, parseReturn, returnPath, RETURN_TTL, type InsideId } from "@/lib/inside";

const KEY = "inside-return";
const listeners = new Set<() => void>();

function read(): string | null {
  try {
    return window.sessionStorage.getItem(KEY);
  } catch {
    return null;
  }
}

function emit() {
  listeners.forEach((l) => l());
}

export function rememberInside(id: InsideId) {
  try {
    window.sessionStorage.setItem(KEY, JSON.stringify({ id, at: Date.now() }));
  } catch {
    /* 저장이 막혀 있으면 마을로 돌아가면 된다 */
  }
  emit();
}

export function forgetInside() {
  try {
    window.sessionStorage.removeItem(KEY);
  } catch {
    /* 무시 */
  }
  emit();
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

/** 주소에 ?from=inside-… 가 붙어 들어오면 기억해 둔다(새로 고침·직접 열기) */
function snapshot(): string | null {
  const raw = read();
  if (!raw) {
    const id = fromParam(window.location.search);
    if (id) {
      try {
        window.sessionStorage.setItem(KEY, JSON.stringify({ id, at: Date.now() }));
      } catch {
        return null;
      }
      return read();
    }
    return null;
  }
  // 오래된 기억은 잊는다
  const ctx = parseReturn(raw);
  if (!ctx || Date.now() - ctx.at > RETURN_TTL) return null;
  return raw;
}

/** 지금 화면에서 돌아갈 건물(없으면 null): { href: "/inside/library", label: "도서관" } */
export function useInsideReturn(pathname: string): { href: string; label: string; emoji: string } | null {
  const raw = useSyncExternalStore(subscribe, snapshot, () => null);
  const ctx = parseReturn(raw);
  const href = returnPath(ctx, pathname, ctx?.at ?? 0);
  if (!href || !ctx) return null;
  const b = BUILDING_BY_ID.get(ctx.id);
  return { href, label: b?.label ?? "건물", emoji: b?.emoji ?? "🚪" };
}
