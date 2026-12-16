"use client";

/** 마을 소식 창: 세 칸(편지·부탁·텃밭). 고르면 창을 닫고 펫이 그곳으로 간다 */

import { motion } from "motion/react";
import { SpeakButton } from "@/components/ui";
import { newsIntro, type NewsId } from "@/lib/news";
import { playSfx } from "@/lib/sfx";
import { speak, stopSpeaking } from "@/lib/tts";
import { findPath, PLACES } from "@/lib/village";
import { goErrand } from "./ErrandChip";
import { goMailbox } from "./Mailbox";
import { useNewsUi } from "./newsUi";
import { player, useVillageUi, walkTo } from "./playerState";
import { useNews } from "./useNews";

const GARDEN_STAND = PLACES.find((p) => p.id === "garden")!.stand;

export default function NewsSheet() {
  const open = useNewsUi((s) => s.open);
  if (!open) return null;
  return <Sheet />;
}

function Sheet() {
  const hide = useNewsUi((s) => s.hide);
  const items = useNews();
  const intro = newsIntro(items);
  const close = () => {
    playSfx("pop");
    stopSpeaking();
    hide();
  };
  const pick = (id: NewsId, line: string) => {
    hide();
    useVillageUi.getState().markWalked();
    if (id === "errand") {
      goErrand(line);
      return;
    }
    playSfx("pop");
    speak(line);
    if (id === "letter") goMailbox();
    else {
      useVillageUi.getState().setNear(null);
      walkTo(findPath(player.pos, GARDEN_STAND));
    }
  };
  return (
    <div className="absolute inset-0 z-40 grid place-items-end bg-slate-900/30 p-3 pb-[calc(12px+env(safe-area-inset-bottom))]" onClick={close}>
      <motion.div
        initial={{ y: 60, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="glass-strong mx-auto w-full max-w-md rounded-[28px] p-4 shadow-xl"
        role="dialog"
        aria-label="마을 소식"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2">
          <p className="font-display flex-1 text-xl leading-snug text-slate-700">📰 {intro}</p>
          <SpeakButton text={intro} />
        </div>
        <ul className="mt-3 grid grid-cols-3 gap-2">
          {items.map((it) => (
            <li key={it.id}>
              <button
                type="button"
                onClick={() => (it.done ? (playSfx("tick"), speak(it.line)) : pick(it.id, it.line))}
                aria-label={it.line}
                className={`chunky font-display relative flex min-h-28 w-full flex-col items-center justify-center gap-1 rounded-3xl px-1 text-base ${it.done ? "bg-emerald-50 text-emerald-700 [--chunky:#b2f2bb]" : "bg-white text-slate-700 [--chunky:#e2e8f0]"}`}
              >
                <span className="text-4xl" aria-hidden>
                  {it.emoji}
                </span>
                {it.label}
                {it.done && (
                  <span className="absolute top-1.5 right-1.5 grid size-7 place-items-center rounded-full bg-emerald-400 text-base text-white" aria-hidden>
                    ✓
                  </span>
                )}
              </button>
            </li>
          ))}
        </ul>
        <button type="button" onClick={close} className="font-display mt-2 min-h-14 w-full rounded-2xl text-lg text-slate-500">
          닫기
        </button>
      </motion.div>
    </div>
  );
}
