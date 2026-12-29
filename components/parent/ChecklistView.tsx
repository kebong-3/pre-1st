"use client";

import Link from "next/link";
import { useMemo } from "react";
import { checklist, scenarioById } from "@/lib/content";
import { matchesConditions } from "@/lib/conditions";
import { CATEGORY_LABELS_CHECKLIST } from "./labels";
import { PHASE_META, PHASE_ORDER } from "@/lib/profile";
import { useAppStore } from "@/lib/store";
import { XP } from "@/lib/pet";
import { gameForCheck, leafOut, playHref } from "@/lib/palm-tree";
import { PRACTICE, practiceFor } from "@/lib/practice";
import { usePracticeWeek } from "./usePractice";

export default function ChecklistView() {
  const profile = useAppStore((s) => s.profile);
  const doneIds = useAppStore((s) => s.progress.checklistDoneIds);
  const toggle = useAppStore((s) => s.toggleChecklist);
  const xpIds = useAppStore((s) => s.checklistXpIds);
  const pet = useAppStore((s) => s.pet);
  const lifeDone = useAppStore((s) => s.lifeDone);

  const items = useMemo(() => checklist.filter((c) => matchesConditions(c.conditions, profile)), [profile]);
  /** 이번 주 놀이에서 여러 번 막힌 영역(보호자 화면에만) */
  const { practice } = usePracticeWeek();
  const doneCount = items.filter((c) => doneIds.includes(c.id)).length;
  const pct = items.length ? Math.round((doneCount / items.length) * 100) : 0;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold">입학 준비 체크리스트</h1>
          <p className="mt-1 text-stone-600">
            모두 할 필요는 없어요. 아이가 편해질 것 같은 것부터 하나씩 골라 보세요.
          </p>
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          className="min-h-14 rounded-xl bg-white px-4 font-semibold shadow-sm print:hidden"
        >
          🖨️ 인쇄하기
        </button>
      </div>

      <div className="rounded-2xl bg-white p-4 shadow-sm print:hidden">
        <div className="flex items-center justify-between font-semibold">
          <span>진행</span>
          <span>
            {doneCount} / {items.length} ({pct}%)
          </span>
        </div>
        <div className="mt-2 h-3 overflow-hidden rounded-full bg-stone-200" role="progressbar" aria-label="체크리스트 진행" aria-valuemin={0} aria-valuemax={items.length} aria-valuenow={doneCount}>
          <div className="h-full rounded-full bg-amber-400 transition-all" style={{ width: `${pct}%` }} />
        </div>
        {!profile && (
          <p className="mt-3 text-sm text-stone-600">
            <Link href="/parent/profile" className="underline underline-offset-4">
              아이 설정
            </Link>
            을 저장하면 등하교·방과 후 상황에 맞는 항목이 더 보여요.
          </p>
        )}
      </div>

      {PHASE_ORDER.map((phase) => {
        const list = items.filter((c) => c.phase === phase);
        if (list.length === 0) return null;
        return (
          <section key={phase} className="checklist-phase flex flex-col gap-3">
            <h2 className="text-xl font-bold">
              <span className="mr-2 rounded-lg bg-amber-200 px-2 py-0.5 text-base">{PHASE_META[phase].short}</span>
              {PHASE_META[phase].label}
            </h2>
            <ul className="flex flex-col gap-3">
              {list.map((c) => {
                const done = doneIds.includes(c.id);
                const linked = c.linkedScenarioId ? scenarioById.get(c.linkedScenarioId) : undefined;
                const game = gameForCheck(c.id);
                const pa = done ? null : practiceFor(c.id, practice);
                return (
                  <li key={c.id} className={`checklist-item rounded-2xl bg-white p-4 shadow-sm ${done ? "opacity-70" : ""}`}>
                    <label className="flex cursor-pointer items-start gap-3">
                      <input
                        type="checkbox"
                        checked={done}
                        onChange={() => toggle(c.id)}
                        className="mt-1 size-7 shrink-0 accent-amber-500"
                      />
                      <span className="flex-1">
                        <span className="flex flex-wrap items-center gap-2">
                          <span className={`text-lg font-bold ${done ? "line-through" : ""}`}>{c.title}</span>
                          <span className="rounded-md bg-stone-100 px-2 text-sm text-stone-600">{CATEGORY_LABELS_CHECKLIST[c.category]}</span>
                          {!xpIds.includes(c.id) && (
                            <span className="rounded-md bg-emerald-100 px-2 text-sm font-semibold text-emerald-700 print:hidden">
                              🌱 {pet ? pet.name : "펫"} +{XP.checklist}
                            </span>
                          )}
                        </span>
                        <span className="mt-2 block text-stone-700">
                          <b className="font-semibold">왜?</b> {c.why}
                        </span>
                        <span className="mt-1 block text-stone-700">
                          <b className="font-semibold">이렇게</b> {c.howTo}
                        </span>
                        {pa && (
                          <span className="mt-2 block rounded-xl bg-sky-50 p-2 text-sky-900">
                            <b className="font-semibold">🏠 집에서 연습해 보세요</b> · 이번 주 {PRACTICE[pa].label} 놀이에서 몇 번 다시 해 봤어요. {PRACTICE[pa].tip}
                          </span>
                        )}
                        {linked && (
                          <span className="mt-2 block text-sm text-amber-800">
                            🎮 아이와 함께: 「{linked.title}」 이야기를 놀이로 해 보세요
                          </span>
                        )}
                      </span>
                    </label>
                    {game && (
                      <Link href={playHref(game.id)} className="mt-3 ml-10 flex min-h-14 items-center gap-2 rounded-xl bg-lime-50 px-3 font-semibold text-lime-900 print:hidden">
                        <span aria-hidden className="text-2xl">
                          {game.emoji}
                        </span>
                        <span className="flex-1">놀이로 해 보기 · {game.title}</span>
                        {leafOut(lifeDone, game.id) ? <span className="text-sm">🌿 해 봤어요</span> : <span aria-hidden>▶</span>}
                      </Link>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
