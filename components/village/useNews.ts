"use client";

import { useMemo } from "react";
import { errandMet, errandOf, errandToday } from "@/lib/errand";
import { newsItems, type NewsItem } from "@/lib/news";
import { localDateKey } from "@/lib/pet";
import { metPopo } from "@/lib/story";
import { useAppStore } from "@/lib/store";

/** 오늘 마을 소식 세 칸 */
export function useNews(): NewsItem[] {
  const chapterDone = useAppStore((s) => s.chapterDone);
  const errand = useAppStore((s) => s.errand);
  const nature = useAppStore((s) => s.nature);
  const garden = useAppStore((s) => s.garden);
  const letter = useAppStore((s) => s.letter);
  const lettersRead = useAppStore((s) => s.lettersRead);
  const today = localDateKey();
  const e = useMemo(() => errandOf(today, metPopo(chapterDone)), [today, chapterDone]);
  const es = errandToday(errand, today);
  return newsItems({ today, letter, lettersRead, errand: e, errandState: es, errandReady: errandMet(e, es, nature, garden, today), garden, nature });
}
