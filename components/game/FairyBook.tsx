"use client";

/**
 * 도감: 새싹 요정 12. 만난 요정은 색과 얼굴이, 아직이면 실루엣과 "어디서 만날까?"가 보인다.
 * 요정을 누르면 아래에 크게: 지켜 주는 습관, 요정의 한마디(읽어 주기), 못 만났으면 만나러 가는 길.
 */

import { motion, useReducedMotion } from "motion/react";
import { useState } from "react";
import { BigButton, Speakable } from "@/components/ui";
import { FAIRIES, fairyFound, type Fairy } from "@/lib/fairy";
import { useAppStore } from "@/lib/store";

export default function FairyBook() {
  const lifeDone = useAppStore((s) => s.lifeDone);
  const daysDone = useAppStore((s) => s.daysDone);
  const taleDone = useAppStore((s) => s.taleDone);
  const progress = { lifeDone, daysDone, taleDone };
  const found = FAIRIES.filter((f) => fairyFound(f, progress));
  const [pick, setPick] = useState<Fairy | null>(null);
  const sel = pick ?? found[0] ?? FAIRIES[0];
  const selFound = fairyFound(sel, progress);
  return (
    <section className="glass mt-3 rounded-[28px] p-4 shadow-[0_8px_24px_rgba(40,30,90,.12)]">
      <h2 className="font-display text-xl text-slate-700">
        🧚 새싹 요정 <span className="text-violet-600">{found.length}</span>/{FAIRIES.length}
      </h2>
      <p className="text-sm text-slate-600">좋은 습관을 하나 해낼 때마다 요정을 만나요</p>
      <ul className="mt-3 grid grid-cols-4 gap-2">
        {FAIRIES.map((f) => {
          const got = fairyFound(f, progress);
          const on = sel.id === f.id;
          return (
            <li key={f.id}>
              <button
                type="button"
                onClick={() => setPick(f)}
                aria-pressed={on}
                aria-label={got ? `${f.name}, ${f.habit}` : `아직 못 만난 요정, ${f.where}`}
                className={`flex min-h-[84px] w-full flex-col items-center justify-center rounded-2xl p-1 transition ${on ? "bg-amber-100 ring-2 ring-amber-300" : "bg-white/60"}`}
              >
                <FairyFigure f={f} found={got} size={56} />
                <span className="font-display text-center text-[12px] leading-tight text-slate-700">{got ? f.name : "???"}</span>
              </button>
            </li>
          );
        })}
      </ul>
      <div className="mt-3 flex items-center gap-3 rounded-3xl bg-white/80 p-3">
        <FairyFigure f={sel} found={selFound} size={96} />
        <div className="min-w-0 flex-1">
          {selFound ? (
            <>
              <p className="font-display text-lg text-violet-700">
                {sel.emoji} {sel.name} · {sel.habit}
              </p>
              <Speakable text={sel.says} className="font-display text-lg leading-snug text-slate-700" />
            </>
          ) : (
            <>
              <Speakable text={`아직 못 만났어. ${sel.where}에서 만날 수 있어!`} className="font-display text-lg leading-snug text-slate-700" />
              {sel.href !== "/" && (
                <BigButton href={sel.href} color="bg-gradient-to-b from-violet-400 to-violet-600 text-white" className="mt-2 w-full">
                  만나러 가기 ▶
                </BigButton>
              )}
            </>
          )}
        </div>
      </div>
    </section>
  );
}

/** 새싹 요정 그림: 동그란 몸 + 머리 위 새싹 + 반짝 날개 + 습관 배지(못 만났으면 실루엣과 ?) */
export function FairyFigure({ f, found, size }: { f: Fairy; found: boolean; size: number }) {
  const reduce = useReducedMotion();
  const body = found ? f.color : "#CBD5E1";
  const leaf = found ? "#51CF66" : "#B8C2CC";
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" aria-hidden>
      {/* 날개(살랑) */}
      <motion.g
        style={{ transformOrigin: "60px 62px" }}
        animate={found && !reduce ? { rotate: [-4, 4, -4] } : undefined}
        transition={{ duration: 1.6, repeat: Infinity, ease: "easeInOut" }}
        fill={found ? "#FFFFFF" : "#E2E8F0"}
        opacity={found ? 0.85 : 0.7}
      >
        <ellipse cx="26" cy="56" rx="18" ry="26" transform="rotate(-25 26 56)" />
        <ellipse cx="94" cy="56" rx="18" ry="26" transform="rotate(25 94 56)" />
      </motion.g>
      {/* 새싹 */}
      <path d="M60 34 V20" stroke={leaf} strokeWidth="4" strokeLinecap="round" />
      <path d="M60 22 C50 10 38 16 40 24 C46 28 56 26 60 22Z" fill={leaf} />
      <path d="M60 22 C70 10 82 16 80 24 C74 28 64 26 60 22Z" fill={leaf} />
      {/* 몸 */}
      <circle cx="60" cy="68" r="34" fill={body} stroke="rgba(59,47,92,.15)" strokeWidth="3" />
      {found ? (
        <>
          <ellipse cx="60" cy="56" rx="20" ry="9" fill="#FFFFFF" opacity="0.35" />
          {f.id === "sleep" ? (
            <>
              <path d="M44 68 q6 5 12 0" stroke="#3B2F5C" strokeWidth="3.5" fill="none" strokeLinecap="round" />
              <path d="M64 68 q6 5 12 0" stroke="#3B2F5C" strokeWidth="3.5" fill="none" strokeLinecap="round" />
            </>
          ) : (
            <>
              <circle cx="49" cy="67" r="4.5" fill="#3B2F5C" />
              <circle cx="71" cy="67" r="4.5" fill="#3B2F5C" />
              <circle cx="50.5" cy="65.5" r="1.5" fill="#FFFFFF" />
              <circle cx="72.5" cy="65.5" r="1.5" fill="#FFFFFF" />
            </>
          )}
          <path d="M53 78 q7 7 14 0" stroke="#3B2F5C" strokeWidth="3.5" fill="none" strokeLinecap="round" />
          <circle cx="40" cy="78" r="5" fill={f.cheek} opacity="0.8" />
          <circle cx="80" cy="78" r="5" fill={f.cheek} opacity="0.8" />
          <circle cx="92" cy="94" r="15" fill="#FFFFFF" stroke="rgba(59,47,92,.15)" strokeWidth="2" />
          <text x="92" y="100" fontSize="17" textAnchor="middle">
            {f.emoji}
          </text>
        </>
      ) : (
        <text x="60" y="80" fontSize="34" textAnchor="middle" fill="#FFFFFF" fontWeight="bold">
          ?
        </text>
      )}
    </svg>
  );
}
