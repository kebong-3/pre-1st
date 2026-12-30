"use client";
/**
 * 지역에 들어서면 위쪽에 "📍 학교 언덕"이 잠깐 뜬다.
 * 처음 가 본 곳이면 "새로운 곳 발견! (3/15)"으로 크게, 이름과 한 줄을 읽어 준다.
 */
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { nextRegion, REGION_BY_ID, REGION_TOTAL, regionAt, type Region } from "@/lib/regions";
import { playSfx } from "@/lib/sfx";
import { useAppStore } from "@/lib/store";
import { speakWhenFree } from "@/lib/tts";
import { player } from "./playerState";
import { useRegionNow } from "./regionUi";
import { useStoryUi } from "./storyUi";

type Shown = { region: Region; found: number | null; at: number };

export default function RegionBanner() {
  const reduce = useReducedMotion();
  // 이야기 창이 열리면 비켜 준다(글이 겹치지 않게)
  const talking = useStoryUi((s) => s.talk !== null);
  const [shown, setShown] = useState<Shown | null>(null);
  const cur = useRef<string | null>(null);

  useEffect(() => {
    // 처음 자리(보통 우리 집 마당)는 조용히 기록만
    const first = regionAt(player.pos);
    cur.current = first?.id ?? null;
    useRegionNow.setState({ id: cur.current });
    if (first) useAppStore.getState().seeRegion(first.id);
    let stopSpeak: (() => void) | null = null;
    const id = setInterval(() => {
      // 하늘에서 내려다본 것은 가 본 것으로 치지 않는다(걸어서 찾는 재미)
      if (player.fly) return;
      const next = nextRegion(cur.current, player.pos);
      if (!next || next === cur.current) return;
      cur.current = next;
      useRegionNow.setState({ id: next });
      const region = REGION_BY_ID.get(next);
      if (!region) return;
      const found = useAppStore.getState().seeRegion(next);
      // 이야기 중이거나 퀘스트 알림이 막 떴으면 이름 띠는 건너뛴다(발견 기록은 남김)
      const ui = useStoryUi.getState();
      const busyToast = ui.toast && Date.now() - ui.toast.at < 4500;
      // 꿈 숲 섬은 섬이 직접 환영 인사를 띄운다
      if (ui.talk || next === "dream" || (busyToast && found === null)) return;
      setShown({ region, found, at: Date.now() });
      if (found !== null) {
        playSfx("discover");
        stopSpeak?.();
        stopSpeak = speakWhenFree(`새로운 곳 발견! ${region.name}. ${region.line}`);
      }
    }, 400);
    return () => {
      clearInterval(id);
      stopSpeak?.();
    };
  }, []);

  useEffect(() => {
    if (!shown) return;
    const t = setTimeout(() => setShown(null), shown.found !== null ? 4200 : 2400);
    return () => clearTimeout(t);
  }, [shown]);

  return (
    <AnimatePresence>
      {shown && !talking && (
        <motion.div
          key={shown.at}
          role="status"
          initial={reduce ? { opacity: 0 } : { y: -24, opacity: 0, scale: 0.92 }}
          animate={{ y: 0, opacity: 1, scale: 1 }}
          exit={{ opacity: 0, y: reduce ? 0 : -16 }}
          transition={{ type: "spring", stiffness: 300, damping: 22 }}
          className="pointer-events-none fixed inset-x-3 top-44 z-40 mx-auto flex max-w-sm justify-center"
        >
          {shown.found !== null ? (
            <span className="flex items-center gap-3 rounded-[26px] bg-gradient-to-b from-sky-100 to-emerald-200 p-3 pr-5 shadow-2xl ring-4 ring-white">
              <span aria-hidden className="grid size-14 shrink-0 place-items-center rounded-2xl bg-white text-4xl">
                {shown.region.emoji}
              </span>
              <span className="min-w-0">
                <span className="font-display block text-base text-emerald-700">
                  🗺️ 새로운 곳 발견! ({shown.found}/{REGION_TOTAL})
                </span>
                <span className="font-display block text-2xl leading-snug text-slate-800">{shown.region.name}</span>
                <span className="block text-base leading-snug text-slate-600">{shown.region.line}</span>
              </span>
            </span>
          ) : (
            <span className="font-display flex items-center gap-2 rounded-full bg-white/90 px-5 py-2 text-xl text-slate-700 shadow-lg ring-2 ring-amber-200">
              <span aria-hidden>📍</span>
              {shown.region.emoji} {shown.region.name}
            </span>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
