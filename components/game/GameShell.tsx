"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import GameScene from "./GameScene";
import { usePetLook } from "@/components/game/usePetLook";
import Pet from "./Pet";
import { STAGES, stageProgress } from "@/lib/pet";
import { useAppStore, useHydrated } from "@/lib/store";
import { useInsideReturn } from "@/components/inside/returnStore";
import { growthGaugeText } from "@/lib/rewards";

const TABS = [
  { href: "/", label: "홈", icon: "🏠", color: "from-amber-300 to-orange-400" },
  { href: "/play", label: "학교 탐험", icon: "🏫", color: "from-sky-300 to-blue-500" },
  { href: "/notebook", label: "탐험 수첩", icon: "📒", color: "from-lime-300 to-emerald-500" },
  { href: "/collection", label: "도감", icon: "📖", color: "from-violet-300 to-purple-500" },
];

export function Hud() {
  const hydrated = useHydrated();
  const pet = useAppStore((s) => s.pet);
  const xp = useAppStore((s) => s.xp);
  const stars = useAppStore((s) => s.progress.stars);
  const hearts = useAppStore((s) => s.hearts);
  const prog = stageProgress(xp);
  const stage = STAGES[prog.stage];
  const look = usePetLook();
  // 건물 안에서 고른 활동이면 펫 배지는 그 건물로 돌아간다
  const back = useInsideReturn(usePathname());

  return (
    <header className="sticky top-0 z-30 px-3 pt-3 print:hidden">
      <div className="glass mx-auto flex max-w-md items-center gap-2 rounded-[26px] p-2 pr-3 shadow-[0_8px_24px_rgba(40,30,90,0.12)]">
        <Link href={back?.href ?? "/"} aria-label={back ? `${back.label} 안으로 돌아가기` : "홈으로"} className="relative grid size-14 shrink-0 place-items-center rounded-2xl bg-gradient-to-b from-white to-amber-50 shadow-inner">
          {hydrated && pet ? <Pet color={pet.color} species={pet.species} stage={prog.stage} size={52} animate={false} look={look} /> : <span className="text-2xl">🥚</span>}
          <span className="font-display absolute -bottom-1.5 -left-1.5 grid size-7 place-items-center rounded-full border-2 border-white bg-gradient-to-b from-violet-400 to-violet-600 text-sm text-white shadow">
            {hydrated ? prog.stage + 1 : 1}
          </span>
        </Link>
        <div className="min-w-0 flex-1">
          <p className="font-display truncate text-lg leading-tight text-slate-700">
            {hydrated && pet ? `${pet.name} · ${stage.title}` : "내일은 1학년"}
          </p>
          <div className="relative mt-1 h-4 overflow-hidden rounded-full bg-slate-200/80 shadow-inner" role="progressbar" aria-label="성장 게이지" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(prog.ratio * 100)}>
            <div
              className="btn-shine h-full rounded-full bg-gradient-to-r from-lime-300 via-emerald-400 to-teal-400 transition-[width] duration-700"
              style={{ width: `${hydrated ? Math.max(6, prog.ratio * 100) : 6}%` }}
            />
            <span className="font-display absolute inset-0 grid place-items-center text-[11px] text-slate-700">
              {hydrated ? growthGaugeText(prog.ratio, prog.remain) : ""}
            </span>
          </div>
        </div>
        <div className="flex shrink-0 flex-col gap-1">
          <span className="font-display flex items-center gap-1 rounded-full bg-amber-100 px-2 text-base text-amber-700" role="img" aria-label={`별 ${stars}개`}>
            ⭐ {hydrated ? stars : 0}
          </span>
          <span className="font-display flex items-center gap-1 rounded-full bg-pink-100 px-2 text-base text-pink-700" role="img" aria-label={`하트 ${hearts}개`}>
            💗 {hydrated ? hearts : 0}
          </span>
        </div>
      </div>
    </header>
  );
}

export function TabBar() {
  const pathname = usePathname();
  const back = useInsideReturn(pathname);
  // 건물 안에서 고른 활동이면 첫 칸이 "그 건물로 돌아가기"
  const tabs = back ? [{ href: back.href, label: "돌아가기", icon: back.emoji, color: TABS[0].color }, ...TABS.slice(1)] : TABS;
  return (
    <nav aria-label="게임 메뉴" className="fixed inset-x-0 bottom-0 z-30 px-3 pb-[max(12px,env(safe-area-inset-bottom))] print:hidden">
      <ul className="glass-strong mx-auto grid max-w-md grid-cols-4 gap-1 rounded-[28px] p-2 shadow-[0_-4px_30px_rgba(40,30,90,0.15)]">
        {tabs.map((t) => {
          const active = t.href === "/" || t.href.startsWith("/inside/") ? pathname === t.href : pathname.startsWith(t.href);
          return (
            <li key={t.href}>
              <Link
                href={t.href}
                aria-current={active ? "page" : undefined}
                className="flex min-h-16 flex-col items-center justify-center gap-0.5 rounded-2xl transition active:scale-95"
              >
                <span
                  className={`grid size-11 place-items-center rounded-2xl text-2xl transition-all ${
                    active ? `-translate-y-2 scale-110 bg-gradient-to-b ${t.color} shadow-lg` : "bg-white/70"
                  }`}
                  aria-hidden
                >
                  {t.icon}
                </span>
                <span className={`font-display text-[13px] ${active ? "text-slate-800" : "text-slate-500"}`}>{t.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/**
 * focus: 활동 중(문항·장면·이야기 진행). 아래 메뉴 막대를 숨겨 다음 버튼·피드백이 가려지지 않게 한다.
 * 나가기는 위 펫 배지(홈으로)로.
 */
export default function GameShell({ children, hud = true, scene = "day", focus = false }: { children: ReactNode; hud?: boolean; scene?: "day" | "sunset" | "rain"; focus?: boolean }) {
  return (
    <div className="relative flex min-h-dvh flex-1 flex-col">
      <GameScene variant={scene} />
      {hud && <Hud />}
      <div className={`mx-auto flex w-full max-w-md flex-1 flex-col px-4 pt-3 ${focus ? "pb-[max(28px,calc(env(safe-area-inset-bottom)+20px))]" : "pb-[calc(8rem+env(safe-area-inset-bottom))]"}`}>{children}</div>
      {!focus && <TabBar />}
    </div>
  );
}
