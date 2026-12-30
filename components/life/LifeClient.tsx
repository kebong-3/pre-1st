"use client";

import dynamic from "next/dynamic";
import { useState, type ComponentType } from "react";
import type { HearId, LifeId, SayId } from "@/lib/life";
import { useAppStore, useHydrated } from "@/lib/store";
import Link from "next/link";
import { LifeExit } from "./exit";

type GameProps = { onAgain: () => void };
const loading = () => <p className="font-display grid min-h-dvh place-items-center text-2xl text-slate-500">준비하는 중…</p>;

const SayGame = dynamic(() => import("./games/SayGame"), { ssr: false, loading });
/** 말 꺼내기 놀이 다섯은 한 화면을 함께 쓴다 */
function say(id: SayId): ComponentType<GameProps> {
  return function Say({ onAgain }: GameProps) {
    return <SayGame id={id} onAgain={onAgain} />;
  };
}

const HearGame = dynamic(() => import("./games/HearGame"), { ssr: false, loading });
/** 듣기 놀이 다섯도 한 화면을 함께 쓴다 */
function hear(id: HearId): ComponentType<GameProps> {
  return function Hear({ onAgain }: GameProps) {
    return <HearGame id={id} onAgain={onAgain} />;
  };
}

const GAMES: Record<LifeId, ComponentType<GameProps>> = {
  milk: dynamic(() => import("./games/MilkGame"), { ssr: false, loading }),
  shoes: dynamic(() => import("./games/ShoesGame"), { ssr: false, loading }),
  bag: dynamic(() => import("./games/BagGame"), { ssr: false, loading }),
  lunch: dynamic(() => import("./games/LunchGame"), { ssr: false, loading }),
  handwash: dynamic(() => import("./games/HandwashGame"), { ssr: false, loading }),
  crosswalk: dynamic(() => import("./games/CrosswalkGame"), { ssr: false, loading }),
  locker: dynamic(() => import("./games/LockerGame"), { ssr: false, loading }),
  raisehand: dynamic(() => import("./games/RaiseHandGame"), { ssr: false, loading }),
  chopstick: dynamic(() => import("./games/ChopstickGame"), { ssr: false, loading }),
  tube: dynamic(() => import("./games/TubeGame"), { ssr: false, loading }),
  yobottle: dynamic(() => import("./games/YoBottleGame"), { ssr: false, loading }),
  yocup: dynamic(() => import("./games/YoCupGame"), { ssr: false, loading }),
  kiwi: dynamic(() => import("./games/KiwiGame"), { ssr: false, loading }),
  apple: dynamic(() => import("./games/AppleGame"), { ssr: false, loading }),
  veggie: dynamic(() => import("./games/VeggieGame"), { ssr: false, loading }),
  spicy: dynamic(() => import("./games/SpicyGame"), { ssr: false, loading }),
  tray: dynamic(() => import("./games/TrayGame"), { ssr: false, loading }),
  wipe: dynamic(() => import("./games/WipeGame"), { ssr: false, loading }),
  urinal: dynamic(() => import("./games/UrinalGame"), { ssr: false, loading }),
  spill: dynamic(() => import("./games/SpillGame"), { ssr: false, loading }),
  hurt: dynamic(() => import("./games/HurtGame"), { ssr: false, loading }),
  pencilcase: dynamic(() => import("./games/PencilCaseGame"), { ssr: false, loading }),
  sharpen: dynamic(() => import("./games/SharpenGame"), { ssr: false, loading }),
  grip: dynamic(() => import("./games/GripGame"), { ssr: false, loading }),
  trace: dynamic(() => import("./games/TraceLineGame"), { ssr: false, loading }),
  draw: dynamic(() => import("./games/DrawShapeGame"), { ssr: false, loading }),
  scissors: dynamic(() => import("./games/ScissorsGame"), { ssr: false, loading }),
  "say-join": say("say-join"),
  "say-wait": say("say-wait"),
  "say-lost": say("say-lost"),
  "say-sorry": say("say-sorry"),
  "say-help": say("say-help"),
  "hear-alike": hear("hear-alike"),
  "hear-whole": hear("hear-whole"),
  "hear-size": hear("hear-size"),
  "hear-again": hear("hear-again"),
  "hear-tiny": hear("hear-tiny"),
};

/** onExit: 걸어 다니는 이야기 위에 겹쳐 열 때. 끝까지 했으면 true, 도중에 나오면 false */
export default function LifeClient({ id, onExit }: { id: LifeId; onExit?: (done: boolean) => void }) {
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
  return (
    <LifeExit.Provider value={onExit ?? null}>
      <Game key={round} onAgain={() => setRound((r) => r + 1)} />
    </LifeExit.Provider>
  );
}
