"use client";

/** 도감 "마을 살이 기록" 안: 해 본 마을 놀이(내 기록만, 점수·순위 없음). 안 해 본 놀이는 어디서 하는지 */
import { useState } from "react";
import { eun } from "@/lib/josa";
import { playedList } from "@/lib/minigames-village";
import { playSfx } from "@/lib/sfx";
import { useAppStore } from "@/lib/store";
import { speak } from "@/lib/tts";

export default function PlayedList() {
  const tried = useAppStore((s) => s.playsTried);
  const list = playedList(tried);
  const n = list.filter((p) => p.done).length;
  const [open, setOpen] = useState<string | null>(null);
  const shown = list.find((p) => p.info.id === open);
  return (
    <>
      <h3 className="font-display mt-3 text-base text-slate-600">
        🎈 해 본 놀이 {n}/{list.length}
      </h3>
      <ul className="mt-1 flex flex-wrap gap-1.5 rounded-2xl bg-white/70 p-2">
        {list.map(({ info, done }) => (
          <li key={info.id}>
            <button
              type="button"
              aria-label={done ? `${info.name}, 해 봤어` : `${info.name}, 아직 안 해 봤어`}
              onClick={() => {
                playSfx("pop");
                setOpen(info.id);
                speak(done ? `${info.name}! ${info.where}에서 해 봤어.` : `${eun(info.name)} ${info.where}에서 할 수 있어.`);
              }}
              className={`grid size-14 place-items-center rounded-2xl text-3xl ${done ? "bg-amber-100 ring-2 ring-amber-300" : "bg-slate-100 opacity-50 grayscale"}`}
            >
              <span aria-hidden>{info.emoji}</span>
            </button>
          </li>
        ))}
      </ul>
      {shown && (
        <p className="mt-1 rounded-2xl bg-white/70 px-3 py-2 text-base text-slate-600">
          {shown.info.emoji} {shown.info.name} · {shown.info.where} — {shown.done ? "해 봤어!" : shown.info.how}
        </p>
      )}
    </>
  );
}
