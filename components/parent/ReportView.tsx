"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import WeeklyReport from "@/components/parent/WeeklyReport";
import { checklist, radioEpisodes, scenarioById, SUBJECT_META } from "@/lib/content";
import { matchesConditions } from "@/lib/conditions";
import { recentRadioIds } from "@/lib/radio";
import { PLAY_KIND_LABEL, playSummary } from "@/lib/report";
import { lastDays, localDateKey } from "@/lib/pet";
import MoodWeek from "@/components/parent/MoodWeek";
import { useAppStore, type Activity } from "@/lib/store";
import type { Subject } from "@/lib/schema";

function isSameLocalDay(iso: string, now: Date) {
  const d = new Date(iso);
  return !Number.isNaN(d.getTime()) && d.toDateString() === now.toDateString();
}

export default function ReportView() {
  const [tab, setTab] = useState<"today" | "week">("today");
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-2 print:hidden">
        <div className="flex flex-1 gap-2" role="tablist" aria-label="리포트 기간">
        {(
          [
            ["today", "오늘"],
            ["week", "이번 주"],
          ] as const
        ).map(([k, label]) => (
          <button
            key={k}
            type="button"
            role="tab"
            aria-selected={tab === k}
            onClick={() => setTab(k)}
            className={`min-h-14 flex-1 rounded-2xl text-lg font-bold ${tab === k ? "bg-amber-300 text-stone-900" : "bg-white text-stone-600 shadow-sm"}`}
          >
            {label}
          </button>
        ))}
        </div>
        <button type="button" onClick={() => window.print()} className="min-h-14 rounded-2xl bg-white px-4 text-lg shadow-sm" aria-label="인쇄하기">
          🖨️
        </button>
      </div>
      {tab === "today" ? <TodayReport /> : <WeeklyReport />}
    </div>
  );
}

function TodayReport() {
  const activity = useAppStore((s) => s.activity);
  const progress = useAppStore((s) => s.progress);
  const profile = useAppStore((s) => s.profile);
  const moods = useAppStore((s) => s.moods);

  const report = useMemo(() => {
    const now = new Date();
    const today = activity.filter((a) => isSameLocalDay(a.at, now));
    // 이야기·생활 놀이·공부 놀이를 한 기준으로(저장된 기록에서 매번 다시 계산)
    const sum = playSummary(activity, [localDateKey(now)], (iso) => {
      const d = new Date(iso);
      return Number.isNaN(d.getTime()) ? null : localDateKey(d);
    });
    const scenarioIds = [...new Set(today.filter((a) => a.kind === "scenario").map((a) => a.id))].filter((id) =>
      scenarioById.has(id),
    );
    const scenarios = scenarioIds.map((id) => scenarioById.get(id)!);
    const questCounts = sum.quests as Partial<Record<Subject, number>>;
    const items = checklist.filter((c) => matchesConditions(c.conditions, profile));
    const done = items.filter((c) => progress.checklistDoneIds.includes(c.id)).length;
    return { now, sum, scenarios, questCounts, starsToday: sum.stars, items: items.length, done, any: sum.any };
  }, [activity, progress, profile]);

  const pct = report.items ? Math.round((report.done / report.items) * 100) : 0;
  const dateLabel = report.now.toLocaleDateString("ko-KR", { month: "long", day: "numeric", weekday: "short" });

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-2xl font-extrabold">오늘의 30초 요약</h1>
        <p className="text-stone-600">{dateLabel}</p>
      </div>

      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="해 본 이야기" value={`${report.sum.stories.length}개`} />
        <Stat label="생활 놀이" value={`${report.sum.life.length}개`} />
        <Stat label="공부 놀이" value={`${Object.values(report.questCounts).reduce((a, b) => a + (b ?? 0), 0)}판`} />
        <Stat label="체크리스트" value={`${report.done}/${report.items}`} />
      </dl>
      <p className="-mt-2 text-sm text-stone-600">
        오늘 끝까지 해 본 이야기(학교 탐험·마을 이야기·1학년의 하루·그림책·라디오)와 놀이를 모았어요. 같은 것을 여러 번 해도 한 번으로 세요. 오늘 받은 별 ⭐ {report.starsToday}
      </p>

      {(report.sum.stories.length > 0 || report.sum.life.length > 0) && (
        <section className="report-card rounded-2xl bg-white p-4 shadow-sm">
          <h2 className="text-lg font-bold">오늘 해 본 이야기와 놀이</h2>
          <ul className="mt-2 flex flex-wrap gap-2">
            {report.sum.stories.map((s) => (
              <li key={`${s.kind}:${s.id}`} className="rounded-full bg-amber-100 px-3 py-1 font-medium">
                <span className="text-sm text-amber-800">{PLAY_KIND_LABEL[s.kind]}</span> {s.title}
              </li>
            ))}
            {report.sum.life.map((s) => (
              <li key={`life:${s.id}`} className="rounded-full bg-lime-100 px-3 py-1 font-medium">
                <span className="text-sm text-lime-800">생활 놀이</span> {s.title}
              </li>
            ))}
          </ul>
        </section>
      )}

      {!report.any && (
        <p className="rounded-2xl bg-white p-4 shadow-sm">
          오늘은 아직 놀이 기록이 없어요. 쉬는 날도 괜찮아요! 함께 해 보고 싶다면{" "}
          <Link href="/play" className="underline underline-offset-4">
            학교 놀이
          </Link>
          부터 가볍게 시작해 보세요.
        </p>
      )}

      {report.scenarios.length > 0 && (
        <section className="report-card rounded-2xl bg-white p-4 shadow-sm">
          <h2 className="text-lg font-bold">🏠 집에서 이렇게 해 보세요</h2>
          <ul className="mt-2 flex flex-col gap-3">
            {report.scenarios.slice(0, 3).map((s) => (
              <li key={s.id}>
                <p className="text-sm font-semibold text-amber-800">{s.title}</p>
                <p>{s.parentTip}</p>
              </li>
            ))}
          </ul>
        </section>
      )}

      {Object.keys(report.questCounts).length > 0 && (
        <section className="report-card rounded-2xl bg-white p-4 shadow-sm">
          <h2 className="text-lg font-bold">오늘의 한글·수·영어 놀이</h2>
          <ul className="mt-2 flex flex-wrap gap-2">
            {(Object.entries(report.questCounts) as [Subject, number][]).map(([s, n]) => (
              <li key={s} className="rounded-full bg-sky-100 px-3 py-1 font-medium">
                {SUBJECT_META[s].label} 놀이 {n}판 끝까지 해냈어요
              </li>
            ))}
          </ul>
          <p className="mt-2 text-sm text-stone-600">점수보다 끝까지 해 본 과정을 칭찬해 주세요.</p>
        </section>
      )}

      <RadioQuestions activity={activity} />

      <MoodWeek moods={moods} />

      <section className="report-card rounded-2xl bg-white p-4 shadow-sm">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold">입학 준비 체크리스트</h2>
          <Link href="/parent/checklist" className="inline-flex min-h-14 items-center text-sm underline underline-offset-4">
            보러 가기
          </Link>
        </div>
        <div className="mt-1 h-3 overflow-hidden rounded-full bg-stone-200">
          <div className="h-full rounded-full bg-amber-400" style={{ width: `${pct}%` }} />
        </div>
        <p className="mt-2 text-sm text-stone-600">
          {report.done}개 완료 ({pct}%). 다 하지 않아도 괜찮아요.
        </p>
      </section>
    </div>
  );
}

/** 최근 7일 아이가 들은 펫 라디오와 대화 질문 */
function RadioQuestions({ activity }: { activity: Activity[] }) {
  const ids = recentRadioIds(activity, lastDays(7));
  const eps = ids.map((id) => radioEpisodes.find((e) => e.id === id)).filter((e): e is NonNullable<typeof e> => Boolean(e)).slice(0, 3);
  if (eps.length === 0) return null;
  return (
    <section className="report-card rounded-2xl bg-white p-4 shadow-sm">
      <h2 className="text-lg font-bold">📻 펫 라디오에서 들은 이야기</h2>
      <ul className="mt-2 flex flex-col gap-3">
        {eps.map((e) => (
          <li key={e.id}>
            <p className="text-sm font-semibold text-sky-800">
              {e.emoji} {e.title}
            </p>
            <ul className="mt-1 list-disc pl-5">
              {e.parentQuestions.map((q) => (
                <li key={q}>“{q}”</li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-sm text-stone-600">정답을 묻기보다 아이의 말을 들어 주는 질문이에요.</p>
    </section>
  );
}

export function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-white p-3 text-center shadow-sm">
      <dt className="text-sm text-stone-600">{label}</dt>
      <dd className="mt-1 text-2xl font-extrabold">{value}</dd>
    </div>
  );
}
