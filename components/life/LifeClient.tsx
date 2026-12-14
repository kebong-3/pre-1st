"use client";

import dynamic from "next/dynamic";
import { useState, type ComponentType } from "react";
import type { LifeId } from "@/lib/life";
import { useAppStore, useHydrated } from "@/lib/store";
import Link from "next/link";

type GameProps = { onAgain: () => void };
const loading = () => <p className="font-display grid min-h-dvh place-items-center text-2xl text-slate-500">준비하는 중…</p>;

const GAMES: Record<LifeId, ComponentType<GameProps>> = {
  milk: dynamic(() => import("./games/MilkGame"), { ssr: false, loading }),
  shoes: dynamic(() => import("./games/ShoesGame"), { ssr: false, loading }),
  bag: dynamic(() => import("./games/BagGame"), { ssr: false, loading }),
  lunch: dynamic(() => import("./games/LunchGame"), { ssr: false, loading }),
  handwash: dynamic(() => import("./games/HandwashGame"), { ssr: false, loading }),
  crosswalk: dynamic(() => import("./games/CrosswalkGame"), { ssr: false, loading }),
  locker: dynamic(() => import("./games/LockerGame"), { ssr: false, loading }),
  raisehand: dynamic(() => import("./games/RaiseHandGame"), { ssr: false, loading }),
};

export default function LifeClient({ id }: { id: LifeId }) {
  const hydrated = useHydrated();
  const pet = useAppStore((s) => s.pet);
  const [round, setRound] = useState(0);
  if (!hydrated) return loading();
  if (!pet) {
    return (
      <main className="grid min-h-dvh place-items-center p-6 text-center">
        <Link href="/" className="chunky font-display rounded-3xl bg-amber-300 px-8 py-5 text-2xl [--chunky:#d9771c]">
          먼저 펫 친구를 만나러 가요 🥚
        </Link>
      </main>
    );
  }
  const Game = GAMES[id];
  return <Game key={round} onAgain={() => setRound((r) => r + 1)} />;
}
