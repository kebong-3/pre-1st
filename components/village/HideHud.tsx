"use client";

/** 숨바꼭질 화면: 찾은 친구 얼굴 줄, 킥킥 소리 나는 쪽 화살표, 들킨 친구의 한마디, 다 찾았을 때 */

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import Pet from "@/components/game/Pet";
import { SpeakButton } from "@/components/ui";
import { castLook, CHARACTERS } from "@/lib/cast";
import { nearestHider, warmth } from "@/lib/hide";
import { localDateKey } from "@/lib/pet";
import { playSfx } from "@/lib/sfx";
import { dist } from "@/lib/village";
import { useHideUi } from "./hideUi";
import { player } from "./playerState";

export function HideTop() {
  const { list, found, say } = useHideUi();
  return (
    <div className="mx-auto mt-2 max-w-md px-3">
      <div className="flex items-center justify-center gap-1 rounded-full bg-white/90 px-3 py-1 shadow-md" role="img" aria-label={`찾은 친구 ${found.length}명, 모두 ${list.length}명`}>
        {list.map((h) => {
          const c = CHARACTERS[h.who];
          return <Pet key={h.who} color={c.color} species={c.species} stage={2} size={46} animate={false} silhouette={!found.includes(h.who)} look={castLook(h.who, localDateKey())} />;
        })}
      </div>
      <AnimatePresence>
        {say && (
          <motion.p key={say.at} initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ opacity: 0 }} className="font-display mx-auto mt-3 w-fit rounded-3xl bg-white px-5 py-3 text-center text-2xl text-slate-800 shadow-xl">
            {say.text}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}

export function HideBar() {
  const won = useHideUi((s) => s.won);
  const { start, stop } = useHideUi.getState();
  const arrow = useRef<HTMLSpanElement>(null);
  const [text, setText] = useState("꼭꼭 숨어라! 수상한 걸 톡!");
  useEffect(() => {
    if (won) return;
    const t = setInterval(() => {
      const { list, found } = useHideUi.getState();
      const h = nearestHider(player.pos, list, found);
      if (!h) return;
      // 카메라가 늘 남쪽에서 보므로 오른쪽 = +x, 아래 = +z
      const a = Math.atan2(h.pos[0] - player.pos[0], -(h.pos[1] - player.pos[1]));
      if (arrow.current) arrow.current.style.transform = `rotate(${a}rad)`;
      setText(warmth(dist(player.pos, h.pos)));
    }, 350);
    return () => clearInterval(t);
  }, [won]);
  const line = won ? "다 찾았다! 정말 잘 찾는다!" : text;
  return (
    <div className="glass-strong rounded-[28px] p-3 shadow-lg" role="dialog" aria-label="숨바꼭질">
      <div className="flex items-center gap-3">
        {won ? (
          <span className="text-5xl" aria-hidden>
            🎉
          </span>
        ) : (
          <span className="grid size-14 shrink-0 place-items-center rounded-full bg-amber-300 shadow-inner" aria-hidden>
            <span ref={arrow} className="font-display text-4xl leading-none text-white transition-transform duration-300">
              ⬆
            </span>
          </span>
        )}
        <p className="font-display flex-1 text-xl leading-snug text-slate-700">{line}</p>
        {won ? (
          <SpeakButton text={line} />
        ) : (
          <button
            type="button"
            onClick={() => {
              playSfx("pop");
              stop();
            }}
            className="chunky font-display min-h-14 rounded-2xl bg-white px-4 text-lg text-slate-600 [--chunky:#e2e8f0]"
          >
            그만
          </button>
        )}
      </div>
      {won && (
        <div className="mt-2 grid grid-cols-2 gap-2">
          <button type="button" onClick={start} className="chunky btn-shine font-display min-h-16 rounded-2xl bg-gradient-to-b from-lime-300 to-emerald-500 text-xl text-white [--chunky:#2b8a3e]">
            🙈 또 숨어!
          </button>
          <button type="button" onClick={stop} className="chunky font-display min-h-16 rounded-2xl bg-white text-xl text-slate-600 [--chunky:#e2e8f0]">
            그만
          </button>
        </div>
      )}
    </div>
  );
}
