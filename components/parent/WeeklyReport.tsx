"use client";

import { useMemo } from "react";
import MoodWeek from "@/components/parent/MoodWeek";
import { checklist } from "@/lib/content";
import { matchesConditions } from "@/lib/conditions";
import { lastDays } from "@/lib/pet";
import { AREA_LABEL, areaCounts, recommendAreas } from "@/lib/recommend";
import { nextWeekChecklist, weeklyQuestions } from "@/lib/report";
import { useAppStore } from "@/lib/store";
import { villageReport } from "@/lib/villageBook";
import type { Area } from "@/lib/schema";

/** 부모 주간 리포트: 잘 자란 영역·기분 흐름·대화 질문·다음 주 체크리스트. 비교·점수 없음 */
export default function WeeklyReport() {
  const activity = useAppStore((s) => s.activity);
  const moods = useAppStore((s) => s.moods);
  const profile = useAppStore((s) => s.profile);
  const doneIds = useAppStore((s) => s.progress.checklistDoneIds);
  const dayStamps = useAppStore((s) => s.dayStamps);
  const garden = useAppStore((s) => s.garden);
  const errand = useAppStore((s) => s.errand);
  const starsFound = useAppStore((s) => s.starsFound);
  const lettersRead = useAppStore((s) => s.lettersRead);
  const village = villageReport({ garden, errand, starsFound, lettersRead });

  const r = useMemo(() => {
    const days = lastDays(7);
    const counts = areaCounts(activity, days);
    const grown = (Object.keys(counts) as Area[]).filter((a) => counts[a] > 0).sort((a, b) => counts[b] - counts[a]);
    const least = recommendAreas(counts, days[6], 2);
    const items = checklist.filter((c) => matchesConditions(c.conditions, profile));
    return {
      range: `${days[0].slice(5).replace("-", "/")} ~ ${days[6].slice(5).replace("-", "/")}`,
      counts,
      grown,
      questions: weeklyQuestions(activity, days, counts),
      next: nextWeekChecklist(items, doneIds, least),
    };
  }, [activity, profile, doneIds]);

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-2xl font-extrabold">이번 주 이야기</h1>
        <p className="text-stone-600">{r.range} · 최근 7일</p>
      </div>

      <section className="report-card rounded-2xl bg-white p-4 shadow-sm">
        <h2 className="text-lg font-bold">🌱 이번 주에 자란 영역</h2>
        {r.grown.length === 0 ? (
          <p className="mt-2">이번 주는 아직 놀이 기록이 없어요. 쉬어 가는 주도 괜찮아요.</p>
        ) : (
          <>
            <p className="mt-2">
              이번 주에는 <strong>{AREA_LABEL[r.grown[0]].label}</strong> 놀이를 가장 많이 해 봤어요.
              {dayStamps > 0 && " 1학년의 하루 완주 도장도 모으고 있어요."}
            </p>
            <ul className="mt-3 flex flex-col gap-2">
              {r.grown.map((a) => (
                <li key={a} className="flex items-center gap-3">
                  <span className="w-20 shrink-0 font-semibold">
                    {AREA_LABEL[a].emoji} {AREA_LABEL[a].label}
                  </span>
                  <span className="text-lg tracking-tight" role="img" aria-label={`${r.counts[a]}번 해 봤어요`}>
                    {"🌱".repeat(Math.min(7, r.counts[a]))}
                    {r.counts[a] > 7 ? " +" : ""}
                  </span>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>

      <MoodWeek moods={moods} />

      <section className="report-card rounded-2xl bg-white p-4 shadow-sm">
        <h2 className="text-lg font-bold">💬 이번 주 대화 질문</h2>
        <ol className="mt-2 flex list-decimal flex-col gap-2 pl-6">
          {r.questions.map((q) => (
            <li key={q}>“{q}”</li>
          ))}
        </ol>
        <p className="mt-2 text-sm text-stone-600">정답을 확인하기보다, 아이가 고른 말을 그대로 들어 주세요.</p>
      </section>

      {village.lines.length > 0 && (
        <section className="report-card rounded-2xl bg-white p-4 shadow-sm">
          <h2 className="text-lg font-bold">🏡 지금까지의 마을 살이</h2>
          <ul className="mt-2 flex flex-col gap-1.5">
            {village.lines.map((l) => (
              <li key={l}>{l}</li>
            ))}
          </ul>
          {village.ask && (
            <p className="mt-3 rounded-xl bg-amber-50 p-3">
              최근 읽은 {village.ask.from}의 편지 이야기로 물어보세요: <strong>“{village.ask.text}”</strong>
            </p>
          )}
          <p className="mt-2 text-sm text-stone-600">마을 놀이는 기다리기·차례 지키기·도와주기를 놀이로 겪어 보는 곳이에요. 많이 했는지보다 아이가 고른 이야기를 들어 주세요.</p>
        </section>
      )}

      <section className="report-card rounded-2xl bg-white p-4 shadow-sm">
        <h2 className="text-lg font-bold">🗓️ 다음 주에 해 볼 만한 준비</h2>
        {r.next.length === 0 ? (
          <p className="mt-2">체크리스트를 모두 해 봤어요. 이제 편안하게 기다리면 돼요.</p>
        ) : (
          <ul className="mt-2 flex flex-col gap-3">
            {r.next.map((c) => (
              <li key={c.id}>
                <p className="font-semibold">☐ {c.title}</p>
                <p className="text-sm text-stone-600">{c.howTo}</p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
