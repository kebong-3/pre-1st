"use client";

/** 새 나라 화면: 처음 오면 첫 이야기부터, 다시 오면 세 이야기 가운데 고른다 */
import { motion } from "motion/react";
import Link from "next/link";
import { useState } from "react";
import { SpeakButton } from "@/components/ui";
import { nextTale, TALES, talesDone, type LandId } from "@/lib/land-stars";
import { playSfx } from "@/lib/sfx";
import { LANDS } from "@/lib/stage-lands";
import { taleInfo, taleStage } from "@/lib/stage-tales";
import { useAppStore, useHydrated } from "@/lib/store";
import StageClient from "./StageClient";

export default function LandClient({ id }: { id: LandId }) {
  const hydrated = useHydrated();
  // 들어올 때 한 번만 정한다(이야기를 마쳐도 화면이 바뀌지 않게)
  if (!hydrated) return <main className="font-display fixed inset-0 grid place-items-center bg-sky-100 text-2xl text-slate-600">🚂 가는 중…</main>;
  return <Land key={id} id={id} />;
}

function Land({ id }: { id: LandId }) {
  const [n, setN] = useState<number | null>(() => (talesDone(useAppStore.getState().storySeen, id).some(Boolean) ? null : 0));
  if (n === null) return <Chooser id={id} onPick={setN} />;
  const st = taleStage(id, n);
  return <StageClient key={st.id} st={st} land onNext={n < TALES - 1 ? () => setN(n + 1) : undefined} />;
}

function Chooser({ id, onPick }: { id: LandId; onPick: (n: number) => void }) {
  const seen = useAppStore((s) => s.storySeen);
  const done = talesDone(seen, id);
  const next = nextTale(seen, id);
  const land = LANDS.find((l) => l.id === id)!;
  const ask = "어떤 이야기를 해 볼까?";
  return (
    <main className="fixed inset-0 flex flex-col overflow-y-auto px-3 pt-[max(10px,env(safe-area-inset-top))] pb-[max(16px,env(safe-area-inset-bottom))]" style={{ background: `linear-gradient(180deg, ${land.color}, #FFF9DB 70%)` }}>
      <Link href="/land" onClick={() => playSfx("door")} className="chunky font-display inline-flex min-h-16 w-fit items-center gap-1.5 rounded-[22px] bg-white px-4 text-xl text-slate-700 [--chunky:#e2e8f0]">
        🚂 기차역
      </Link>
      <div className="mx-auto my-auto w-full max-w-md py-3">
        <h1 className="font-display text-outline text-center text-4xl text-white">
          {land.emoji} {land.name}
        </h1>
        <div className="glass-strong my-3 flex items-center gap-2 rounded-[24px] p-3">
          <p className="font-display flex-1 text-xl text-slate-800">{ask}</p>
          <SpeakButton text={`${ask} ${Array.from({ length: TALES }, (_, i) => taleInfo(id, i).title).join(". ")}`} who="ttaeng" />
        </div>
        <div className="grid gap-3">
          {done.map((ok, i) => {
            const t = taleInfo(id, i);
            return (
              <motion.button
                key={i}
                type="button"
                initial={{ x: i % 2 ? 60 : -60, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                transition={{ type: "spring", stiffness: 260, damping: 20, delay: i * 0.07 }}
                onClick={() => {
                  playSfx("page");
                  onPick(i);
                }}
                className={`chunky font-display flex min-h-24 w-full items-center gap-3 rounded-[28px] bg-white p-3 text-left text-slate-800 [--chunky:#e2e8f0] ${i === next && !ok ? "btn-shine ring-4 ring-amber-400" : ""}`}
              >
                <span aria-hidden className="text-5xl">
                  {t.emoji}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-2xl leading-tight break-keep">{t.title}</span>
                  <span className="mt-1 block text-base leading-snug break-keep text-slate-500">{t.heart}</span>
                </span>
                <span className={`text-4xl ${ok ? "" : "opacity-25 grayscale"}`} role="img" aria-label={ok ? "처음 별을 찾았어" : "아직 숨어 있는 별"}>
                  ⭐
                </span>
              </motion.button>
            );
          })}
        </div>
      </div>
    </main>
  );
}
