"use client";

import { useState } from "react";
import { LIFE_GAMES } from "@/lib/life";
import { storyPos } from "@/lib/story";
import { useAppStore, useHydrated } from "@/lib/store";

/** 보호자용: 이야기 진행·지금 장의 집에서 해 보기 팁·생활 놀이별 실전 연습 팁(비교·평가 없음) */
export default function ParentStoryCard() {
  const hydrated = useHydrated();
  const chapterDone = useAppStore((s) => s.chapterDone);
  const storyStep = useAppStore((s) => s.storyStep);
  const lifeDone = useAppStore((s) => s.lifeDone);
  const [open, setOpen] = useState(false);
  if (!hydrated) return null;
  const pos = storyPos(chapterDone, storyStep);
  const tried = LIFE_GAMES.filter((g) => (lifeDone[g.id] ?? 0) > 0);

  return (
    <section className="rounded-2xl bg-white p-4 shadow-sm">
      <h2 className="text-lg font-bold">🌱 새싹 탐험 이야기</h2>
      <p className="mt-1 text-base text-stone-600">
        아이는 수줍은 병아리 친구 &lsquo;포포&rsquo;에게 학교생활을 알려 주는 역할을 해요. 게임을 잘하는 것이 목표가 아니라, 학교에서 서툴러도 &ldquo;선생님께 말하면 돼&rdquo;를 아는 것으로 충분해요.
        &ldquo;포포에게 어떻게 알려 줬어?&rdquo; 하고 물어봐 주세요.
      </p>
      <div className="mt-3 flex items-center gap-1 text-xl" role="img" aria-label={`새싹 잎 8장 중 ${pos.leaves}장`}>
        {Array.from({ length: 8 }, (_, i) => (
          <span key={i} className={i < pos.leaves ? "" : "opacity-25 grayscale"} aria-hidden>
            🌱
          </span>
        ))}
        <span className="ml-2 text-base text-stone-600">{pos.chapter ? `지금 ${pos.chapter.no}장 「${pos.chapter.title}」` : "이야기를 모두 마쳤어요 🌸"}</span>
      </div>
      {pos.chapter && (
        <p className="mt-2 rounded-xl bg-amber-50 p-3 text-base leading-relaxed text-stone-700">
          <b>집에서 해 보기</b> · {pos.chapter.parentTip}
        </p>
      )}
      {tried.length > 0 && <p className="mt-2 text-base text-stone-600">게임에서 연습해 본 것: {tried.map((g) => `${g.emoji} ${g.title}`).join(", ")}</p>}
      <button type="button" onClick={() => setOpen(!open)} className="mt-3 min-h-12 w-full rounded-xl bg-stone-100 px-3 text-left text-base font-bold text-stone-700" aria-expanded={open}>
        생활 놀이 8가지 · 집에서 진짜로 연습하는 법 {open ? "▲" : "▼"}
      </button>
      {open && (
        <ul className="mt-2 flex flex-col gap-2">
          {LIFE_GAMES.map((g) => (
            <li key={g.id} className="rounded-xl border border-stone-200 p-3 text-base leading-relaxed text-stone-700">
              <b>
                {g.emoji} {g.title}
              </b>{" "}
              — {g.parentTip}
              {g.vary && <span className="mt-1 block text-stone-500">※ {g.vary}</span>}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
