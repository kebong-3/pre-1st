"use client";

import Link from "next/link";
import GameShell from "@/components/game/GameShell";
import { Speakable } from "@/components/ui";

export const HEART_TILES = [
  { href: "/feelings", emoji: "💗", label: "마음 카드", grad: "from-pink-300 to-rose-400", edge: "#c2304f" },
  { href: "/book", emoji: "📖", label: "그림책", grad: "from-amber-300 to-orange-400", edge: "#d9771c" },
  { href: "/radio", emoji: "📻", label: "펫 라디오", grad: "from-sky-300 to-blue-500", edge: "#2563c9" },
] as const;

/** 마음 놀이터: 마음 카드·그림책·펫 라디오 — 한 화면 3개 이하 */
export default function HeartHub() {
  return (
    <GameShell>
      <div className="flex flex-1 flex-col gap-4">
        <Speakable as="h1" text="🌈 마음 놀이터" speakText="마음 놀이터. 무엇을 해 볼까?" className="font-display text-3xl text-slate-700" />
        {HEART_TILES.map((t) => (
          <Link
            key={t.href}
            href={t.href}
            className={`chunky btn-shine flex min-h-24 items-center gap-4 rounded-[28px] bg-gradient-to-b ${t.grad} px-6 text-white`}
            style={{ ["--chunky" as string]: t.edge }}
          >
            <span className="text-5xl drop-shadow" aria-hidden>
              {t.emoji}
            </span>
            <span className="font-display text-outline text-3xl">{t.label}</span>
          </Link>
        ))}
      </div>
    </GameShell>
  );
}
