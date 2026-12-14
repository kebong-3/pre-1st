"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { Hud, TabBar } from "@/components/game/GameShell";
import { useDayPart } from "@/components/game/useDayPart";
import { SpeakButton } from "@/components/ui";
import { playSfx } from "@/lib/sfx";
import { BUILDING_BY_ID, BUILDINGS } from "@/lib/village";
import { useVillageUi } from "./playerState";
import { goToBuilding } from "./World";

const VillageCanvas = dynamic(() => import("./VillageCanvas"), {
  ssr: false,
  loading: () => (
    <div className="grid h-full place-items-center bg-sky-200">
      <p className="font-display animate-pulse text-2xl text-slate-600">마을로 가는 중…</p>
    </div>
  ),
});

let webgl: boolean | null = null;
function hasWebGL() {
  if (webgl === null) {
    try {
      const c = document.createElement("canvas");
      webgl = Boolean(c.getContext("webgl2") || c.getContext("webgl"));
    } catch {
      webgl = false;
    }
  }
  return webgl;
}
const noop = () => () => {};

/** 홈: 펫이 되어 걸어 다니는 3D 새싹 마을 */
export default function VillageScreen() {
  const ok = useSyncExternalStore(noop, hasWebGL, () => true);
  const part = useDayPart();
  const reduce = Boolean(useReducedMotion());
  const near = useVillageUi((s) => s.near);
  const walked = useVillageUi((s) => s.walked);
  const [mapOpen, setMapOpen] = useState(false);
  const b = near ? BUILDING_BY_ID.get(near) : undefined;

  if (!ok) {
    return (
      <div className="relative flex min-h-dvh flex-col items-center justify-center gap-4 bg-sky-100 p-6 text-center">
        <p className="font-display text-2xl text-slate-700">이 기기에서는 3D 마을을 볼 수 없어요.</p>
        <Link href="/room" className="chunky font-display min-h-16 rounded-3xl bg-amber-300 px-8 py-4 text-2xl [--chunky:#d9771c]">
          🛋️ 펫 방으로 가기
        </Link>
      </div>
    );
  }

  const hint = walked ? "" : "가고 싶은 곳을 톡 눌러 봐! 펫이 걸어가. 건물을 누르면 문 앞까지 가.";

  return (
    <div className="fixed inset-0 overflow-hidden bg-sky-200">
      <div className="absolute inset-0">
        <VillageCanvas part={part} reduce={reduce} />
      </div>

      <div className="pointer-events-none absolute inset-x-0 top-0 z-30">
        <div className="pointer-events-auto">
          <Hud />
        </div>
        <AnimatePresence>
          {hint && (
            <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="pointer-events-auto mx-auto mt-2 flex max-w-md items-center gap-2 px-3">
              <p className="glass font-display flex-1 rounded-3xl px-4 py-3 text-lg leading-snug text-slate-700 shadow">{hint}</p>
              <SpeakButton text={hint} />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="pointer-events-none absolute inset-x-0 bottom-[calc(104px+env(safe-area-inset-bottom))] z-30 px-3">
        <div className="pointer-events-auto mx-auto max-w-md">
          <AnimatePresence mode="wait">
            {b ? (
              <motion.div key={b.id} initial={{ y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 30, opacity: 0 }} className="glass-strong rounded-[28px] p-3 shadow-lg" role="dialog" aria-label={b.label}>
                <div className="flex items-start gap-2">
                  <span className="text-4xl" aria-hidden>
                    {b.emoji}
                  </span>
                  <p className="font-display flex-1 text-lg leading-snug text-slate-700">{b.say}</p>
                  <SpeakButton text={b.say} />
                </div>
                <div className="mt-2 grid grid-cols-3 gap-2">
                  {b.actions.map((a) => (
                    <Link
                      key={a.href}
                      href={a.href}
                      onClick={() => {
                        playSfx("pop");
                        // 돌아왔을 때 같은 안내가 다시 뜨지 않게
                        useVillageUi.getState().dismiss();
                      }}
                      className="chunky btn-shine font-display flex min-h-16 flex-col items-center justify-center rounded-2xl bg-gradient-to-b from-amber-300 to-orange-400 text-base text-white [--chunky:#d9771c]"
                    >
                      <span className="text-2xl" aria-hidden>
                        {a.emoji}
                      </span>
                      {a.label}
                    </Link>
                  ))}
                  <button
                    type="button"
                    onClick={() => useVillageUi.getState().dismiss()}
                    className={`chunky font-display min-h-16 rounded-2xl bg-white text-lg text-slate-600 [--chunky:#e2e8f0] ${b.actions.length === 1 ? "col-span-2" : ""}`}
                  >
                    그만
                  </button>
                </div>
              </motion.div>
            ) : (
              <motion.div key="bar" initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 20, opacity: 0 }} className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setMapOpen(true)}
                  className="chunky font-display flex min-h-16 items-center justify-center gap-2 rounded-3xl bg-white text-xl text-slate-700 [--chunky:#e2e8f0]"
                >
                  <span className="text-3xl" aria-hidden>
                    🗺️
                  </span>
                  지도
                </button>
                <button
                  type="button"
                  onClick={() => {
                    goToBuilding(BUILDING_BY_ID.get("home")!);
                    useVillageUi.getState().markWalked();
                  }}
                  className="chunky font-display flex min-h-16 items-center justify-center gap-2 rounded-3xl bg-white text-xl text-slate-700 [--chunky:#e2e8f0]"
                >
                  <span className="text-3xl" aria-hidden>
                    🏠
                  </span>
                  우리 집
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {mapOpen && <MapSheet onClose={() => setMapOpen(false)} />}
      <TabBar />
    </div>
  );
}

const PER = 3;

function MapSheet({ onClose }: { onClose: () => void }) {
  const [page, setPage] = useState(0);
  const pages = Math.ceil(BUILDINGS.length / PER);
  const shown = BUILDINGS.slice(page * PER, page * PER + PER);
  const say = "어디로 갈까? 고르면 펫이 걸어가.";
  return (
    <div className="absolute inset-0 z-40 grid place-items-end bg-slate-900/30 p-3 pb-[calc(12px+env(safe-area-inset-bottom))]" onClick={onClose}>
      <motion.div
        initial={{ y: 60, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="glass-strong mx-auto w-full max-w-md rounded-[28px] p-4 shadow-xl"
        role="dialog"
        aria-label="마을 지도"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2">
          <p className="font-display flex-1 text-xl text-slate-700">🗺️ {say}</p>
          <SpeakButton text={say} />
        </div>
        <ul className="mt-3 grid grid-cols-3 gap-2">
          {shown.map((b) => (
            <li key={b.id}>
              <button
                type="button"
                onClick={() => {
                  goToBuilding(b);
                  useVillageUi.getState().markWalked();
                  playSfx("pop");
                  onClose();
                }}
                className="chunky font-display flex min-h-28 w-full flex-col items-center justify-center gap-1 rounded-3xl bg-white px-1 text-base text-slate-700 [--chunky:#e2e8f0]"
              >
                <span className="text-4xl" aria-hidden>
                  {b.emoji}
                </span>
                {b.label}
              </button>
            </li>
          ))}
        </ul>
        <div className="mt-3 flex items-center justify-between gap-2">
          <button type="button" onClick={() => setPage((page + pages - 1) % pages)} className="chunky font-display min-h-14 rounded-2xl bg-white px-5 text-lg [--chunky:#e2e8f0]">
            ◀ 앞
          </button>
          <span className="font-display text-slate-600">
            {page + 1} / {pages}
          </span>
          <button type="button" onClick={() => setPage((page + 1) % pages)} className="chunky font-display min-h-14 rounded-2xl bg-white px-5 text-lg [--chunky:#e2e8f0]">
            다음 ▶
          </button>
        </div>
        <button type="button" onClick={onClose} className="font-display mt-2 min-h-14 w-full rounded-2xl text-lg text-slate-500">
          닫기
        </button>
      </motion.div>
    </div>
  );
}
