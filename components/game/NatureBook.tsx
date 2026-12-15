"use client";

import { useState } from "react";
import { SpeakButton } from "@/components/ui";
import { KIND_META, KIND_ORDER, NATURE_ITEMS, type NatureItem } from "@/lib/nature";
import { playSfx } from "@/lib/sfx";
import { speak } from "@/lib/tts";
import { useAppStore } from "@/lib/store";

/** 자연 도감: 마을에서 찾은 과일·조개·보물·작은 친구·물속 친구. 개수 경쟁 없이 "찾은 것"만 */
export default function NatureBook() {
  const found = useAppStore((s) => s.nature.found);
  const [open, setOpen] = useState<string | null>(null);
  const seen = NATURE_ITEMS.filter((i) => found[i.id]).length;
  const intro = seen === 0 ? "마을에서 과일나무를 흔들고, 바닷가에서 조개를 주워 봐. 찾은 것이 여기에 적혀." : `마을에서 찾은 것들이야. 그림을 누르면 이야기를 들려줄게.`;
  const tap = (i: NatureItem) => {
    if (!found[i.id]) return;
    playSfx("pop");
    setOpen(i.id);
    speak(`${i.name}. ${i.fact}`);
  };
  return (
    <section className="glass mt-3 rounded-[28px] p-4 shadow-[0_8px_24px_rgba(40,30,90,.12)]">
      <div className="flex items-center gap-2">
        <h2 className="font-display flex-1 text-xl text-slate-700">🌿 자연 도감</h2>
        <SpeakButton text={intro} />
      </div>
      <p className="mt-1 text-base text-slate-500">{intro}</p>
      {KIND_ORDER.map((k) => {
        const list = NATURE_ITEMS.filter((i) => i.kind === k);
        return (
          <div key={k} className="mt-3">
            <h3 className="font-display text-base text-slate-600">
              {KIND_META[k].emoji} {KIND_META[k].label}
            </h3>
            <ul className="mt-1 grid grid-cols-4 gap-2">
              {list.map((i) => {
                const n = found[i.id] ?? 0;
                const active = open === i.id;
                return (
                  <li key={i.id}>
                    <button
                      type="button"
                      onClick={() => tap(i)}
                      disabled={!n}
                      aria-label={n ? `${i.name}, 이야기 듣기` : "아직 못 찾음"}
                      className={`flex min-h-[88px] w-full flex-col items-center justify-center rounded-2xl p-1 ${n ? `bg-white shadow ${active ? "ring-4 ring-amber-300" : ""}` : "bg-slate-200/70"}`}
                    >
                      <span className={`text-4xl ${n ? "" : "opacity-30 grayscale"}`} aria-hidden>
                        {n ? i.emoji : "❔"}
                      </span>
                      <span className="font-display text-center text-[13px] leading-tight text-slate-600">{n ? i.name : "???"}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
            {open && list.some((i) => i.id === open) && (
              <p className="font-display mt-2 rounded-2xl bg-amber-50 p-3 text-lg leading-snug text-slate-700" aria-live="polite">
                {list.find((i) => i.id === open)?.fact}
              </p>
            )}
          </div>
        );
      })}
    </section>
  );
}
