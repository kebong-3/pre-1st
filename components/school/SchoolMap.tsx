"use client";

/** 학교 안내도(건물을 반으로 자른 그림). 방을 누르면 그 방 앞으로 간다. 반짝이는 별은 지금 할 일이 있는 방 */
import { motion, useReducedMotion } from "motion/react";
import { useEffect, useRef } from "react";
import MyPet from "@/components/game/MyPet";
import { playSfx } from "@/lib/sfx";
import { FLOORS, roomsOf, TINT, type FloorNo } from "@/lib/school-house";
import { speakAs } from "@/lib/tts";

export default function SchoolMap({ here, goal, onGo, onClose }: { here: FloorNo; goal: { f: FloorNo; room: number } | null; onGo: (f: FloorNo, room: number) => void; onClose: () => void }) {
  const reduce = Boolean(useReducedMotion());
  const text = goal ? "별이 반짝이는 방으로 가면 돼!" : "어느 방으로 가 볼까?";
  const look = useRef<HTMLElement>(null);
  useEffect(() => {
    playSfx("page");
    speakAs("pet", text);
    // 갈 층(없으면 지금 있는 층)이 화면 밖에 숨지 않게
    look.current?.scrollIntoView({ block: "center" });
  }, [text]);
  return (
    <div className="fixed inset-0 z-40 flex flex-col overflow-y-auto bg-gradient-to-b from-sky-300 via-sky-100 to-lime-200 px-3 pt-[max(10px,env(safe-area-inset-top))] pb-[max(16px,env(safe-area-inset-bottom))]" role="dialog" aria-modal="true" aria-label="학교 안내도">
      <div className="mx-auto flex w-full max-w-lg items-center justify-between gap-2">
        <h2 className="font-display text-2xl text-slate-800">🗺️ 학교 안내도</h2>
        <button type="button" onClick={onClose} className="chunky font-display min-h-14 rounded-[20px] bg-white px-5 text-xl text-slate-700 [--chunky:#e2e8f0]">
          닫기
        </button>
      </div>
      <p className="font-display mx-auto mt-2 w-full max-w-lg text-xl break-keep text-slate-700">{text}</p>
      <div className="mx-auto my-auto w-full max-w-lg py-3">
        <div aria-hidden className="mx-auto h-0 w-[92%] border-x-[30px] border-b-[34px] border-x-transparent border-b-rose-400" />
        {[...FLOORS].reverse().map((f) => (
          <section key={f} ref={f === (goal?.f ?? here) ? look : undefined} aria-label={`${f}층`} className="border-x-8 border-b-8 border-white p-1.5 shadow-lg" style={{ backgroundColor: TINT[f] }}>
            <div className="mb-1 flex items-center gap-2">
              <span className="font-display rounded-full bg-white px-3 text-lg text-slate-700">{f}층</span>
              {here === f && (
                <span className="flex items-center gap-1">
                  <MyPet size={34} animate={false} />
                  <span className="font-display rounded-full bg-amber-300 px-2 text-base text-amber-950">나 여기!</span>
                </span>
              )}
            </div>
            <ul className="grid grid-cols-4 gap-1">
              {roomsOf(f).map((r, i) => {
                const star = goal?.f === f && goal.room === i;
                return (
                  <li key={r.name}>
                    <motion.button
                      type="button"
                      animate={star && !reduce ? { scale: [1, 1.07, 1] } : undefined}
                      transition={{ repeat: Infinity, duration: 1 }}
                      onClick={() => onGo(f, i)}
                      aria-label={`${f}층 ${r.name}${star ? ", 지금 갈 곳" : ""}`}
                      className={`font-display relative flex min-h-[62px] w-full flex-col items-center justify-center rounded-2xl px-0.5 text-[15px] leading-tight break-keep text-slate-800 ${star ? "ring-4 ring-amber-400" : ""}`}
                      style={{ backgroundColor: "#FFFDF5", borderBottom: `7px solid ${r.wall}` }}
                    >
                      <span className="text-2xl" aria-hidden>
                        {r.emoji}
                      </span>
                      {r.name}
                      {star && (
                        <span aria-hidden className="absolute -top-3 -right-1 text-2xl">
                          ⭐
                        </span>
                      )}
                    </motion.button>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
