"use client";

import Link from "next/link";
import { useAppStore, useHydrated } from "@/lib/store";
import GameShell from "./GameShell";
import { PetHome } from "./HomeClient";

export default function RoomClient() {
  const hydrated = useHydrated();
  const pet = useAppStore((s) => s.pet);
  if (!hydrated) return <GameShell>{null}</GameShell>;
  if (!pet)
    return (
      <GameShell>
        <Link href="/" className="chunky font-display mt-10 flex min-h-16 items-center justify-center rounded-3xl bg-amber-300 text-2xl [--chunky:#d9771c]">
          🥚 먼저 펫을 만나러 가요
        </Link>
      </GameShell>
    );
  return <PetHome />;
}
