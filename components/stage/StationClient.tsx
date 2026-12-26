"use client";

/** 새싹 기차역: 차표를 한 장씩 넘겨 보고 떠난다. 나라마다 처음 별이 세 개씩 숨어 있다 */
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import MyPet from "@/components/game/MyPet";
import { SpeakButton } from "@/components/ui";
import { playBgm } from "@/lib/bgm";
import { playSfx } from "@/lib/sfx";
import { isLandId, landKey, STAR_LANDS, starsFound, talesDone } from "@/lib/land-stars";
import { LANDS } from "@/lib/stage-lands";
import { useAppStore, useHydrated } from "@/lib/store";
import { speakAs, stopSpeaking } from "@/lib/tts";

const ALL = landKey("all");
const ALL_STARS = landKey("stars");
/** 차표: 여섯 나라 + 썰매 언덕 */
const TICKETS = [...LANDS.map((l) => ({ ...l, href: `/land/${l.id}` })), { id: "sled", name: "썰매 언덕", emoji: "🛷", tease: "친구를 태우고 씽씽!", color: "#4DABF7", href: "/sled" }];
const been = (seen: string[], id: string) => (id === "sled" ? seen.some((k) => k.startsWith("sled:")) : seen.includes(landKey(id)));

export default function StationClient() {
  const router = useRouter();
  const hydrated = useHydrated();
  const seen = useAppStore((s) => s.storySeen);
  const finishFun = useAppStore((s) => s.finishFun);
  const reduce = Boolean(useReducedMotion());
  const [i, setI] = useState(0);
  const [dir, setDir] = useState(1);
  const [leaving, setLeaving] = useState(false);
  const land = TICKETS[i];
  const all = hydrated && LANDS.every((l) => seen.includes(landKey(l.id)));
  const stars = hydrated ? starsFound(seen) : 0;
  const full = stars === STAR_LANDS.length;
  const hello = full ? "땡그랑! 처음 별을 모두 찾았어! 학교 가는 길이 반짝반짝해!" : stars ? "땡! 나라마다 처음 별이 세 개! 또 찾아볼까?" : "땡! 새싹 기차역이야. 어느 나라로 떠나 볼까?";

  useEffect(() => {
    playBgm("tour");
    if (!hydrated) return;
    const t = setTimeout(() => speakAs("ttaeng", hello), 600);
    if (all && finishFun(ALL)) playSfx("fanfare");
    if (full && finishFun(ALL_STARS)) playSfx("fanfare");
    return () => {
      clearTimeout(t);
      stopSpeaking();
    };
  }, [hydrated, hello, all, full, finishFun]);

  const turn = (d: number) => {
    playSfx("page");
    setDir(d);
    const n = (i + d + TICKETS.length) % TICKETS.length;
    setI(n);
    speakAs("ttaeng", `${TICKETS[n].name}. ${TICKETS[n].tease}`);
  };
  const leave = () => {
    if (leaving) return;
    setLeaving(true);
    playSfx("whistle");
    stopSpeaking();
    setTimeout(() => router.push(land.href), reduce ? 200 : 1300);
  };

  return (
    <main className="fixed inset-0 flex flex-col overflow-hidden bg-gradient-to-b from-sky-300 via-sky-100 to-lime-200">
      <header className="z-10 mx-auto flex w-full max-w-md items-center justify-between gap-2 px-3 pt-[max(10px,env(safe-area-inset-top))]">
        <Link href="/" onClick={() => playSfx("door")} className="chunky font-display inline-flex min-h-16 items-center gap-1.5 rounded-[22px] bg-white px-4 text-xl text-slate-700 [--chunky:#e2e8f0]">
          🏡 마을로
        </Link>
        <h1 className="font-display text-2xl text-slate-800">🚉 새싹 기차역</h1>
      </header>

      <div className="mx-auto mt-3 flex w-full max-w-md items-center gap-2 px-3">
        <p className="font-display glass-strong flex-1 rounded-[24px] p-3 text-xl leading-snug break-keep text-slate-800">{hello}</p>
        <SpeakButton text={hello} who="ttaeng" />
      </div>

      <div className="relative mx-auto flex w-full min-h-0 max-w-md flex-1 items-center justify-center px-3 py-2">
        <AnimatePresence mode="popLayout" custom={dir} initial={false}>
          <motion.section
            key={land.id}
            initial={reduce ? { opacity: 0 } : { x: dir * 260, rotate: dir * 8, opacity: 0 }}
            animate={{ x: 0, rotate: 0, opacity: 1 }}
            exit={reduce ? { opacity: 0 } : { x: -dir * 260, rotate: -dir * 8, opacity: 0 }}
            transition={{ type: "spring", stiffness: 260, damping: 26 }}
            className="relative w-[72%] rounded-[34px] border-[6px] border-white p-3 text-center text-white shadow-2xl"
            style={{ background: `linear-gradient(170deg, ${land.color}, ${land.color}cc 55%, #ffffff55)`, backgroundColor: land.color }}
          >
            <motion.span aria-hidden animate={reduce ? undefined : { y: [0, -10, 0], rotate: [-4, 4, -4] }} transition={{ repeat: Infinity, duration: 3 }} className="block text-[clamp(48px,11dvh,110px)] leading-tight drop-shadow-lg">
              {land.emoji}
            </motion.span>
            <h2 className="font-display rounded-2xl bg-white/95 px-2 py-1 text-2xl break-keep text-slate-800">{land.name}</h2>
            <p className="font-display mt-2 rounded-2xl bg-black/25 px-2 py-1 text-lg break-keep">{land.tease}</p>
            {isLandId(land.id) && (
              <p className="mt-2 text-3xl" role="img" aria-label={`찾은 처음 별 ${hydrated ? talesDone(seen, land.id).filter(Boolean).length : 0}개`}>
                {talesDone(hydrated ? seen : [], land.id).map((ok, k) => (
                  <span key={k} className={ok ? "" : "opacity-35 grayscale"}>
                    ⭐
                  </span>
                ))}
              </p>
            )}
            {hydrated && !isLandId(land.id) && been(seen, land.id) && (
              <span className="font-display absolute -top-4 -right-4 grid size-20 rotate-12 place-items-center rounded-full border-4 border-red-500 bg-white text-lg leading-none text-red-500">다녀왔어!</span>
            )}
          </motion.section>
        </AnimatePresence>
        {[-1, 1].map((d) => (
          <button key={d} type="button" onClick={() => turn(d)} aria-label={d < 0 ? "이전 나라" : "다음 나라"} className={`chunky absolute top-1/2 grid size-16 -translate-y-1/2 place-items-center rounded-full bg-white text-3xl text-slate-600 [--chunky:#e2e8f0] ${d < 0 ? "left-2" : "right-2"}`}>
            {d < 0 ? "◀" : "▶"}
          </button>
        ))}
      </div>
      <p className="text-center text-2xl" role="img" aria-label={`찾은 처음 별 ${stars}개`}>
        {TICKETS.map((l) => (
          <span key={l.id} className={`mx-1 inline-block ${hydrated && been(seen, l.id) ? "" : "opacity-30 grayscale"} ${l.id === land.id ? "scale-125" : ""}`}>
            {l.emoji}
          </span>
        ))}
      </p>

      {/* 기차 */}
      <div className="relative mt-1 h-26 shrink-0">
        <div aria-hidden className="absolute inset-x-0 bottom-2 h-3 bg-[repeating-linear-gradient(90deg,#8a5a3c_0_10px,transparent_10px_24px)]" />
        <div aria-hidden className="absolute inset-x-0 bottom-5 h-1.5 bg-slate-400" />
        <motion.div className="absolute bottom-5 left-[10%] flex items-end" animate={leaving && !reduce ? { x: 700 } : { x: 0 }} transition={{ duration: 1.3, ease: "easeIn" }}>
          <div className="-mr-1 flex h-16 w-28 items-end justify-center overflow-hidden rounded-t-[26px] rounded-b-xl border-4 border-white bg-rose-400 shadow-lg">{hydrated && <MyPet size={74} mood="cheer" minStage={1} />}</div>
          <span aria-hidden className="-scale-x-100 text-[84px] leading-none">
            🚂
          </span>
        </motion.div>
      </div>
      <div className="mx-auto w-full max-w-md px-3 pb-[max(16px,env(safe-area-inset-bottom))]">
        <button type="button" onClick={leave} className="chunky font-display btn-shine flex min-h-20 w-full items-center justify-center gap-2 rounded-[28px] bg-gradient-to-b from-lime-300 to-emerald-500 px-4 text-2xl text-white [--chunky:#2b8a3e]">
          {leaving ? "칙칙폭폭!" : `🚂 ${land.name} 출발!`}
        </button>
      </div>
    </main>
  );
}
