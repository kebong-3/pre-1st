"use client";

/**
 * 오늘의 부탁 추적 카드(화면 위, 이야기 줄 아래): 부탁을 들은 뒤에만.
 * [아이콘 0/1] 할 일 → 이웃(어디) 🔊 가기 ▶ — "가기"는 할 곳(과수원·운동장·바닷가…)이나 그 이웃에게 빨리 데려다준다.
 */

import { useMemo } from "react";
import { BUILDING_BY_ID, findPath, PLACES, reachablePoint, type Vec2 } from "@/lib/village";
import { CHARACTERS } from "@/lib/cast";
import { eun } from "@/lib/josa";
import { errandMet, errandOf, errandProgress, errandToday } from "@/lib/errand";
import { fruitLeft } from "@/lib/garden";
import { spotsFor, takenToday } from "@/lib/nature";
import { localDateKey } from "@/lib/pet";
import { playSfx } from "@/lib/sfx";
import { metPopo, npcBuilding, storyPos } from "@/lib/story";
import { useAppStore } from "@/lib/store";
import { dayPartOf } from "@/lib/daypart";
import { SpeakButton } from "@/components/ui";
import { goErrand } from "./ErrandChip";
import { player, useVillageUi, walkTo } from "./playerState";

export default function ErrandTracker() {
  const chapterDone = useAppStore((s) => s.chapterDone);
  const storyStep = useAppStore((s) => s.storyStep);
  const errand = useAppStore((s) => s.errand);
  const nature = useAppStore((s) => s.nature);
  const garden = useAppStore((s) => s.garden);
  const today = localDateKey();
  const e = useMemo(() => errandOf(today, metPopo(chapterDone)), [today, chapterDone]);
  const es = errandToday(errand, today);
  const met = errandMet(e, es, nature, garden, today);
  if (es.done || (!es.asked && !met)) return null;
  const inBasket = e.want.kind === "fruit" ? fruitLeft(nature, garden, e.want.item) : 0;
  const p = errandProgress(e, met, inBasket);
  const at = npcBuilding(e.who, storyPos(chapterDone, storyStep));
  const where = at ? BUILDING_BY_ID.get(at)?.label : undefined;
  const name = CHARACTERS[e.who].name;
  const say = `오늘의 부탁. ${p.text}${where && p.goal.kind === "npc" ? `. ${eun(name)} ${where} 앞에 있어` : ""}.`;
  const go = () => {
    playSfx("tick");
    useVillageUi.getState().markWalked();
    useVillageUi.getState().setNear(null);
    const g = p.goal;
    if (g.kind === "npc") return goErrand(met ? `${name}에게 알려 주러 가자!` : `${name}에게 가자!`);
    if (g.kind === "place") {
      const stand = PLACES.find((q) => q.id === g.place)?.stand;
      if (stand) walkTo(findPath(player.pos, stand), null, { quick: true });
      return;
    }
    // 찾을 것: 아직 안 가져간 것 가운데 가장 가까운 곳 바로 앞까지(마지막 톡은 아이가)
    const taken = takenToday(nature, today);
    const left = spotsFor(today, dayPartOf(new Date().getHours())).filter((s) => s.id.startsWith(g.prefix) && !taken.has(s.id));
    if (!left.length) return;
    const near = left.reduce((a, b) => (dist2(player.pos, a.pos) < dist2(player.pos, b.pos) ? a : b)).pos;
    const d = Math.sqrt(dist2(player.pos, near));
    const t = d > 1.8 ? 1 - 1.6 / d : 0;
    const stop: Vec2 = [player.pos[0] + (near[0] - player.pos[0]) * t, player.pos[1] + (near[1] - player.pos[1]) * t];
    walkTo(findPath(player.pos, reachablePoint(player.pos, stop)), null, { quick: true });
  };
  return (
    <div className="mx-auto mt-1.5 max-w-md px-3">
      <div className={`flex items-center gap-2 rounded-[22px] p-1.5 shadow-lg ring-2 ${met ? "bg-emerald-50 ring-emerald-300" : "bg-white ring-sky-200"}`} role="group" aria-label="오늘의 부탁">
        <span className="relative grid size-14 shrink-0 place-items-center rounded-2xl bg-sky-100 text-3xl" role="img" aria-label={`${p.have} / ${p.need}`}>
          <span aria-hidden>{p.icon}</span>
          <span className="font-display absolute -top-1 -left-1 rounded-full bg-sky-500 px-1.5 text-xs text-white" aria-hidden>
            부탁
          </span>
          <span className="font-display absolute -right-1 -bottom-1 rounded-full bg-white px-1.5 text-sm text-sky-700 shadow" aria-hidden>
            {p.have}/{p.need}
          </span>
        </span>
        <p className="font-display line-clamp-2 min-w-0 flex-1 text-base leading-snug text-slate-700">
          {p.text}
          {where && p.goal.kind === "npc" && <span className="text-slate-500"> ({where})</span>}
        </p>
        <SpeakButton text={say} />
        <button
          type="button"
          onClick={go}
          className="chunky btn-shine font-display min-h-14 shrink-0 rounded-2xl bg-gradient-to-b from-sky-300 to-blue-500 px-3 text-lg text-white [--chunky:#1c5fd9]"
        >
          가기 ▶
        </button>
      </div>
    </div>
  );
}

const dist2 = (a: Vec2, b: Vec2) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2;
