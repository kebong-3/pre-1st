"use client";

import Link from "next/link";
import { useMemo } from "react";
import { SpeakButton } from "@/components/ui";
import { lastDays, localDateKey } from "@/lib/pet";
import { areaCounts, REC_META, recommendAreas } from "@/lib/recommend";
import { useAppStore } from "@/lib/store";

/** 펫의 "오늘 추천 3가지": 최근 7일 덜 해 본 영역부터 */
export default function TodayPicks({ petName }: { petName: string }) {
  const activity = useAppStore((s) => s.activity);
  const picks = useMemo(() => {
    const today = localDateKey();
    return recommendAreas(areaCounts(activity, lastDays(7)), today).map((a) => REC_META[a]);
  }, [activity]);
  const speech = `${petName}의 오늘 추천! ${picks.map((p, i) => `${i + 1}번, ${p.title}. ${p.line}`).join(" ")}`;

  return (
    <section className="glass mt-5 rounded-[28px] p-4 shadow-[0_8px_24px_rgba(40,30,90,.12)]" aria-label="오늘 추천">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-display text-xl text-slate-700">✨ {petName}의 오늘 추천</h2>
        <SpeakButton text={speech} />
      </div>
      <ul className="mt-3 grid grid-cols-3 gap-2">
        {picks.map((p) => (
          <li key={p.area}>
            <Link href={p.href} className="chunky flex min-h-28 flex-col items-center justify-center gap-1 rounded-3xl bg-white px-1 text-center [--chunky:#e2e8f0]">
              <span className="font-display text-4xl text-rose-500" aria-hidden>
                {p.emoji}
              </span>
              <span className="font-display text-base leading-tight text-slate-700">{p.title}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
