"use client";

import Link from "next/link";
import { useMemo } from "react";
import { checklist, scenarioById, SUBJECT_META } from "@/lib/content";
import { matchesConditions } from "@/lib/conditions";
import { useAppStore } from "@/lib/store";
import type { Subject } from "@/lib/schema";

function isSameLocalDay(iso: string, now: Date) {
  const d = new Date(iso);
  return !Number.isNaN(d.getTime()) && d.toDateString() === now.toDateString();
}

export default function ReportView() {
  const activity = useAppStore((s) => s.activity);
  const progress = useAppStore((s) => s.progress);
  const profile = useAppStore((s) => s.profile);

  const report = useMemo(() => {
    const now = new Date();
    const today = activity.filter((a) => isSameLocalDay(a.at, now));
    const scenarioIds = [...new Set(today.filter((a) => a.kind === "scenario").map((a) => a.id))].filter((id) =>
      scenarioById.has(id),
    );
    const scenarios = scenarioIds.map((id) => scenarioById.get(id)!);
    const questSubjects = today.filter((a) => a.kind === "quest" && a.subject).map((a) => a.subject as Subject);
    const questCounts = questSubjects.reduce<Partial<Record<Subject, number>>>((m, s) => ({ ...m, [s]: (m[s] ?? 0) + 1 }), {});
    const starsToday = today.reduce((n, a) => n + a.stars, 0);
    const items = checklist.filter((c) => matchesConditions(c.conditions, profile));
    const done = items.filter((c) => progress.checklistDoneIds.includes(c.id)).length;
    return { now, scenarios, questCounts, starsToday, items: items.length, done, any: today.length > 0 };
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
        <Stat label="오늘 받은 별" value={`⭐ ${report.starsToday}`} />
        <Stat label="해 본 이야기" value={`${report.scenarios.length}개`} />
        <Stat label="한글·수·영어 놀이" value={`${Object.values(report.questCounts).reduce((a, b) => a + (b ?? 0), 0)}판`} />
        <Stat label="체크리스트" value={`${report.done}/${report.items}`} />
      </dl>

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
        <section className="rounded-2xl bg-white p-4 shadow-sm">
          <h2 className="text-lg font-bold">오늘 해 본 이야기</h2>
          <ul className="mt-2 flex flex-wrap gap-2">
            {report.scenarios.map((s) => (
              <li key={s.id} className="rounded-full bg-amber-100 px-3 py-1 font-medium">
                {s.title}
              </li>
            ))}
          </ul>
        </section>
      )}

      {report.scenarios.length > 0 && (
        <section className="rounded-2xl bg-white p-4 shadow-sm">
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
        <section className="rounded-2xl bg-white p-4 shadow-sm">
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

      <section className="rounded-2xl bg-white p-4 shadow-sm">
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

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-white p-3 text-center shadow-sm">
      <dt className="text-sm text-stone-600">{label}</dt>
      <dd className="mt-1 text-2xl font-extrabold">{value}</dd>
    </div>
  );
}
