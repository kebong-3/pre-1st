"use client";

import Link from "next/link";
import { useMemo } from "react";
import MoodWeek from "@/components/parent/MoodWeek";
import { checklist } from "@/lib/content";
import { matchesConditions } from "@/lib/conditions";
import { lastDays, localDateKey } from "@/lib/pet";
import { AREA_LABEL, areaCounts, recommendAreas } from "@/lib/recommend";
import { nextWeekChecklist, playSummary, weeklyQuestions } from "@/lib/report";
import { useAppStore } from "@/lib/store";
import { ALL_SCHOOL_DAYS } from "@/lib/school-week";
import { SIM_DAYS } from "@/lib/school-sim";
import { talesFinished } from "@/lib/stage-tales";
import { villageReport } from "@/lib/villageBook";
import { PRACTICE } from "@/lib/practice";
import { usePracticeWeek } from "./usePractice";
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
  const storySeen = useAppStore((s) => s.storySeen);
  const tales = talesFinished(storySeen);
  const daysDone = useAppStore((s) => s.daysDone);
  const weekDone = ALL_SCHOOL_DAYS.filter((d) => daysDone.includes(d.id));
  const simDone = SIM_DAYS.filter((d) => daysDone.includes(d.id));
  const pw = usePracticeWeek();

  const r = useMemo(() => {
    const days = lastDays(7);
    const counts = areaCounts(activity, days);
    const grown = (Object.keys(counts) as Area[]).filter((a) => counts[a] > 0).sort((a, b) => counts[b] - counts[a]);
    const least = recommendAreas(counts, days[6], 2);
    const items = checklist.filter((c) => matchesConditions(c.conditions, profile));
    const sum = playSummary(activity, days, (iso) => {
      const d = new Date(iso);
      return Number.isNaN(d.getTime()) ? null : localDateKey(d);
    });
    return {
      sum,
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
        <p className="mt-1 text-sm text-stone-600">
          이번 주에 끝까지 해 본 이야기와 놀이를 모았어요: 이야기 {r.sum.stories.length}개 · 생활 놀이 {r.sum.life.length}개 · 공부 놀이{" "}
          {Object.values(r.sum.quests).reduce((a, b) => a + b, 0)}판
        </p>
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

      {(pw.practice.length > 0 || pw.good.length > 0) && (
        <section className="report-card rounded-2xl bg-white p-4 shadow-sm">
          {pw.good.length > 0 && (
            <>
              <h2 className="text-lg font-bold">👏 이번 주 잘한 것</h2>
              <ul className="mt-2 flex flex-col gap-1">
                {pw.good.map((a) => (
                  <li key={a}>
                    {PRACTICE[a].emoji} {PRACTICE[a].good}
                  </li>
                ))}
              </ul>
            </>
          )}
          {pw.practice.length > 0 && (
            <>
              <h2 className={`text-lg font-bold ${pw.good.length ? "mt-4" : ""}`}>🏠 이번 주 집에서 연습하면 좋은 것</h2>
              <ul className="mt-2 flex flex-col gap-3">
                {pw.practice.map((a) => (
                  <li key={a}>
                    <p className="text-sm font-semibold text-sky-800">
                      {PRACTICE[a].emoji} {PRACTICE[a].label}
                    </p>
                    <p>{PRACTICE[a].tip}</p>
                  </li>
                ))}
              </ul>
              <p className="mt-2 text-sm text-stone-600">놀이에서 같은 곳을 여러 번 다시 해 보거나 선생님 도움을 받은 영역이에요. 아이에게는 보이지 않아요. 잘못이 아니라 연습할 기회예요.</p>
              <Link href="/parent/checklist" className="mt-1 inline-flex min-h-12 items-center text-sm underline underline-offset-4">
                체크리스트에서 보기
              </Link>
            </>
          )}
        </section>
      )}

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

      {weekDone.length > 0 && (
        <section className="report-card rounded-2xl bg-white p-4 shadow-sm">
          <h2 className="text-lg font-bold">🏫 걸어서 보낸 학교</h2>
          <p className="mt-1 text-sm text-stone-600">아이가 새싹 초등학교 안을 직접 걸어 다니며 보낸 날이에요. 집에서는 이렇게 이어 보세요.</p>
          <ul className="mt-2 flex flex-col gap-3">
            {weekDone.map((d) => (
              <li key={d.id} className="rounded-xl bg-sky-50 p-3">
                <strong>
                  {d.emoji} {d.day} · {d.title}
                </strong>
                <span className="block text-sm text-stone-600">{d.heart}</span>
                <span className="mt-1 block">{d.home}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {simDone.length > 0 && (
        <section className="report-card rounded-2xl bg-white p-4 shadow-sm">
          <h2 className="text-lg font-bold">🗺️ 3층 학교에서 보낸 하루</h2>
          <p className="mt-1 text-sm text-stone-600">등교부터 수업, 급식, 돌봄교실, 방과후 교실, 어른과 함께 집에 오기까지를 걸어 보며 겪었어요. 시간과 순서는 학교마다 달라요. 우리 학교 안내문으로 확인해 주세요.</p>
          <ul className="mt-2 flex flex-col gap-3">
            {simDone.map((d) => (
              <li key={d.id} className="rounded-xl bg-violet-50 p-3">
                <strong>
                  {d.emoji} {d.title}
                </strong>
                <span className="mt-1 block">{d.home}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {tales.length > 0 && (
        <section className="report-card rounded-2xl bg-white p-4 shadow-sm">
          <h2 className="text-lg font-bold">⭐ 아이가 찾은 처음 별</h2>
          <p className="mt-1 text-sm text-stone-600">기차 여행 이야기마다 1학년에 처음 해 볼 일이 하나씩 들어 있어요. 집에서는 이렇게 이어 보세요.</p>
          <ul className="mt-2 flex flex-col gap-3">
            {tales.slice(0, 3).map((t) => (
              <li key={t.key} className="rounded-xl bg-amber-50 p-3">
                <strong>
                  {t.emoji} {t.title}
                </strong>
                <span className="block text-sm text-stone-600">{t.heart}</span>
                <span className="mt-1 block">{t.home}</span>
              </li>
            ))}
          </ul>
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
