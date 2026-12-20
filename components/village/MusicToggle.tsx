"use client";
import { useSyncExternalStore } from "react";
import { isBgmMuted, setBgmMuted, subscribeBgmMuted } from "@/lib/bgm";
import { playSfx } from "@/lib/sfx";

const noopSub = () => () => {};
/** 배경 음악 켜기·끄기 */
export default function MusicToggle({ className = "" }: { className?: string }) {
  const muted = useSyncExternalStore(subscribeBgmMuted ?? noopSub, isBgmMuted, () => false);
  return (
    <button
      type="button"
      onClick={() => {
        setBgmMuted(!muted);
        playSfx("tick");
      }}
      aria-label={muted ? "음악 켜기" : "음악 끄기"}
      aria-pressed={!muted}
      className={`chunky grid min-h-14 min-w-14 place-items-center rounded-2xl bg-white text-3xl [--chunky:#e2e8f0] ${className}`}
    >
      {muted ? "🔇" : "🎵"}
    </button>
  );
}
