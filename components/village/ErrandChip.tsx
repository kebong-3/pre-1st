"use client";

import { useMemo } from "react";
import { CHARACTERS } from "@/lib/cast";
import { errandIcon, errandMet, errandOf, errandShort, errandToday } from "@/lib/errand";
import { eul } from "@/lib/josa";
import { localDateKey } from "@/lib/pet";
import { playSfx } from "@/lib/sfx";
import { metPopo, npcBuilding, storyPos } from "@/lib/story";
import { useAppStore } from "@/lib/store";
import { speak } from "@/lib/tts";
import { useNatureUi } from "./natureUi";
import { player } from "./playerState";
import { useStoryUi } from "./storyUi";
import { walkToNpc } from "./StoryWorld";

/** 오늘의 부탁을 한 이웃에게 걸어가기(소식판에서도 쓴다) */
export function goErrand(line: string) {
  if (player.act || useNatureUi.getState().busy || useStoryUi.getState().talk) return;
  playSfx("pop");
  speak(line);
  const { chapterDone, storyStep } = useAppStore.getState();
  const e = errandOf(localDateKey(), metPopo(chapterDone));
  const at = npcBuilding(e.who, storyPos(chapterDone, storyStep));
  if (at) walkToNpc(e.who, at, true);
}

/** 메뉴 단추에 점을 찍을지: 오늘의 부탁을 다 해서 알려 주러 갈 차례 */
export function useErrandReady(): boolean {
  const chapterDone = useAppStore((s) => s.chapterDone);
  const errand = useAppStore((s) => s.errand);
  const nature = useAppStore((s) => s.nature);
  const garden = useAppStore((s) => s.garden);
  const today = localDateKey();
  const e = useMemo(() => errandOf(today, metPopo(chapterDone)), [today, chapterDone]);
  const es = errandToday(errand, today);
  return !es.done && errandMet(e, es, nature, garden, today);
}

/** 마을 화면 "오늘의 부탁" 칩: 톡 하면 읽어 주고 그 이웃에게 걸어간다. 다 들어주면 사라진다 */
export default function ErrandChip() {
  const chapterDone = useAppStore((s) => s.chapterDone);
  const errand = useAppStore((s) => s.errand);
  const nature = useAppStore((s) => s.nature);
  const garden = useAppStore((s) => s.garden);
  const today = localDateKey();
  const e = useMemo(() => errandOf(today, metPopo(chapterDone)), [today, chapterDone]);
  const es = errandToday(errand, today);
  if (es.done) return null;
  const met = errandMet(e, es, nature, garden, today);
  const name = CHARACTERS[e.who].name;
  const line = met
    ? `다 했어! ${name}에게 알려 주러 가자.`
    : es.asked
      ? `${errandShort(e)}. 다 하면 ${name}에게 알려 주자!`
      : `${name}에게 부탁이 있대. ${eul(name)} 만나러 가 볼까?`;
  const go = () => goErrand(line);
  return (
    <button
      type="button"
      onClick={go}
      aria-label={line}
      className={`font-display flex min-h-14 items-center gap-1.5 rounded-full px-4 text-lg shadow ${met ? "bg-emerald-100 text-emerald-800 ring-2 ring-emerald-300" : "glass text-slate-700"}`}
    >
      <span className="text-2xl" aria-hidden>
        {met ? "✅" : "📮"}
      </span>
      <span aria-hidden>{es.asked || met ? name.split(" ")[0] : "부탁"}</span>
      {(es.asked || met) && (
        <span className="text-2xl" aria-hidden>
          {errandIcon(e.want)}
        </span>
      )}
    </button>
  );
}
