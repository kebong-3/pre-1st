"use client";

/** 펫 방 선반: 마을에서 모은 것. 톡 → 이야기, 빈 칸 톡 → 어디서 얻는지 */

import { useState } from "react";
import { SpeakButton } from "@/components/ui";
import { playSfx } from "@/lib/sfx";
import { shelfIntro, shelfItems, type ShelfSlot } from "@/lib/shelf";
import { useAppStore } from "@/lib/store";
import { speak } from "@/lib/tts";

export default function Shelf({ petName }: { petName: string }) {
  const garden = useAppStore((s) => s.garden);
  const nature = useAppStore((s) => s.nature);
  const errand = useAppStore((s) => s.errand);
  const starsFound = useAppStore((s) => s.starsFound);
  const lettersRead = useAppStore((s) => s.lettersRead);
  const items = shelfItems({ garden, nature, errand, starsFound, lettersRead });
  const [open, setOpen] = useState<ShelfSlot | null>(null);
  const picked = items.find((i) => i.slot === open);
  const intro = shelfIntro(items, petName);
  const rows = [items.slice(0, 4), items.slice(4)];

  return (
    <section className="glass mt-4 rounded-[28px] p-4 shadow-[0_8px_24px_rgba(40,30,90,.12)]" aria-label="내 선반">
      <div className="flex items-center gap-2">
        <h2 className="font-display flex-1 text-xl text-slate-700">🪵 {petName}의 선반</h2>
        <SpeakButton text={intro} />
      </div>
      <p className="font-display mt-1 text-base leading-snug text-slate-600">{intro}</p>
      {rows.map((row, r) => (
        <div key={r} className="mt-2">
          <ul className="grid grid-cols-4 gap-2 px-1">
            {row.map((it) => (
              <li key={it.slot}>
                <button
                  type="button"
                  onClick={() => {
                    playSfx(it.filled ? "pop" : "tick");
                    setOpen(it.slot);
                    speak(it.line);
                  }}
                  aria-label={it.filled ? it.label : `빈 칸: ${it.label}`}
                  className={`flex min-h-[76px] w-full flex-col items-center justify-end rounded-2xl pb-1 ${it.filled ? "bg-white/80 shadow-sm" : "border-2 border-dashed border-amber-300/70 bg-amber-50/40"} ${open === it.slot ? "ring-4 ring-amber-300" : ""}`}
                >
                  <span className={`text-4xl leading-none ${it.filled ? "" : "opacity-25 grayscale"}`} aria-hidden>
                    {it.emoji}
                  </span>
                  <span className={`font-display mt-1 line-clamp-1 text-center text-[12px] leading-tight ${it.filled ? "text-slate-600" : "text-slate-400"}`}>
                    {it.filled ? it.label : "?"}
                  </span>
                </button>
              </li>
            ))}
          </ul>
          {/* 나무 선반 판 */}
          <div className="mx-0 mt-1 h-3 rounded-full bg-gradient-to-b from-amber-600 to-amber-800 shadow-[0_4px_6px_rgba(120,60,10,.25)]" aria-hidden />
        </div>
      ))}
      {picked && (
        <p className="font-display mt-3 rounded-2xl bg-amber-50 p-3 text-lg leading-snug text-slate-700" aria-live="polite">
          {picked.line}
        </p>
      )}
    </section>
  );
}
