"use client";

import { useMemo } from "react";
import { basketItems, basketLine } from "@/lib/garden";
import { playSfx } from "@/lib/sfx";
import { useAppStore } from "@/lib/store";
import { speak } from "@/lib/tts";

/** 마을 화면 바구니: 남은 과일과 해바라기 씨앗. 톡 하면 읽어 주고 쓰는 곳을 알려 준다 */
export default function Basket() {
  const nature = useAppStore((s) => s.nature);
  const garden = useAppStore((s) => s.garden);
  const items = useMemo(() => basketItems(nature, garden), [nature, garden]);
  if (!items.length) return null;
  const line = basketLine(items);
  return (
    <button
      type="button"
      onClick={() => {
        playSfx("pop");
        speak(line);
      }}
      aria-label={line}
      className="glass font-display flex min-h-14 items-center gap-2 rounded-full px-4 text-lg text-slate-700 shadow"
    >
      <span className="text-2xl" aria-hidden>
        🧺
      </span>
      {items.map((it) => (
        <span key={it.id} className="flex items-center" aria-hidden>
          <span className="text-2xl">{it.emoji}</span>
          {it.n}
        </span>
      ))}
      <span className="text-base" aria-hidden>
        🔊
      </span>
    </button>
  );
}
