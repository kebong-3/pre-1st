"use client";

import Link from "next/link";
import Pet from "@/components/game/Pet";
import { STAGES, XP, stageProgress } from "@/lib/pet";
import { useAppStore } from "@/lib/store";

export default function ParentPetCard() {
  const pet = useAppStore((s) => s.pet);
  const xp = useAppStore((s) => s.xp);
  const prog = stageProgress(xp);
  if (!pet) {
    return (
      <div className="rounded-2xl bg-gradient-to-r from-violet-100 to-sky-100 p-4">
        <p className="font-semibold">아직 아이가 펫 알을 고르지 않았어요.</p>
        <p className="text-sm text-stone-600">아이 화면 첫 페이지에서 알을 고르면, 보호자 체크로도 함께 키울 수 있어요.</p>
      </div>
    );
  }
  return (
    <div className="flex items-center gap-4 rounded-2xl bg-gradient-to-r from-violet-100 to-sky-100 p-4">
      <Pet color={pet.color} species={pet.species} stage={prog.stage} size={88} />
      <div className="min-w-0 flex-1">
        <p className="text-lg font-bold">
          함께 키우는 {pet.name} · {STAGES[prog.stage].title}
        </p>
        <div className="mt-1 h-3 overflow-hidden rounded-full bg-white/80">
          <div className="h-full rounded-full bg-gradient-to-r from-lime-300 to-teal-400" style={{ width: `${Math.max(4, prog.ratio * 100)}%` }} />
        </div>
        <p className="mt-1 text-sm text-stone-600">
          체크리스트 1개를 처음 완료할 때마다 +{XP.checklist} 성장. 아이가 보는 펫이 함께 자라요.
          {prog.remain > 0 ? ` 다음 모습까지 ${prog.remain}.` : " 최고 단계예요!"}
        </p>
        <Link href="/parent/checklist" className="mt-1 inline-flex min-h-11 items-center text-sm font-semibold underline underline-offset-4">
          체크리스트로 키우기 →
        </Link>
      </div>
    </div>
  );
}
