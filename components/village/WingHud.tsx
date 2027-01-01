"use client";

/** 날개 신발 화면: 달릴 때 가장자리 바람 줄무늬, 처음 신발을 받는 장면(상자 → 신발 잡기 → 꾹 눌러 숨 모으기 → 날개 활짝) */

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useRef } from "react";
import { SpeakButton } from "@/components/ui";
import { playSfx } from "@/lib/sfx";
import { stopSpeaking } from "@/lib/tts";
import { GIFT_LINES, ONE_MORE, SHOES } from "@/lib/wings";
import { dropGift, useWingUi, wingFx } from "./wingUi";

export default function WingHud() {
  const step = useWingUi((s) => s.step);
  const dash = useWingUi((s) => s.dash);
  const reduce = useReducedMotion() ?? false;
  useEffect(() => dropGift, []);
  return (
    <>
      <AnimatePresence>
        {dash && !reduce && (
          <motion.div key="dash" aria-hidden initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.16 }} className="wind-lines pointer-events-none fixed inset-0 z-20" />
        )}
      </AnimatePresence>
      <AnimatePresence>{step && <GiftCard key="gift" />}</AnimatePresence>
    </>
  );
}

function GiftCard() {
  const step = useWingUi((s) => s.step) ?? "open";
  const caught = useWingUi((s) => s.caught);
  const line = step === "chase" && caught.length ? { who: "pet" as const, text: ONE_MORE } : GIFT_LINES[step];
  const ui = useWingUi.getState;
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} role="dialog" aria-label="바람의 선물" className="fixed inset-0 z-[55] touch-none">
      <button
        type="button"
        onClick={() => {
          playSfx("tick");
          ui().finish();
        }}
        className="font-display absolute top-3 right-3 z-10 min-h-14 rounded-full bg-black/45 px-5 text-lg text-white"
      >
        건너뛰기 ⏭
      </button>
      {step === "chase" && Array.from({ length: SHOES }, (_, i) => !caught.includes(i) && <ShoeTarget key={i} i={i} />)}
      <div className="absolute inset-x-3 bottom-3 mx-auto max-w-md">
        <motion.div key={step} initial={{ y: 24, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="rounded-[28px] bg-white/95 p-4 shadow-2xl ring-4 ring-amber-200">
          <div className="flex items-start gap-2">
            <p className="font-display min-w-0 flex-1 text-xl leading-snug break-keep text-slate-800" role="status">
              <span className={`mb-1 block text-base ${line.who === "pet" ? "text-rose-600" : "text-sky-700"}`}>{line.who === "pet" ? "🐾 내 펫" : "🍃 바람"}</span>
              {line.text}
            </p>
            <SpeakButton text={line.text} who={line.who} />
          </div>
          <div className="mt-3 grid place-items-center">
            {step === "fall" && (
              <BigButton
                label="🎁 상자 열기"
                onClick={() => {
                  playSfx("chest");
                  ui().go("chase");
                }}
              />
            )}
            {step === "chase" && (
              <button
                type="button"
                onClick={() => {
                  playSfx("whistle");
                  ui().grab([0, 1].find((i) => !ui().caught.includes(i)) ?? 0);
                }}
                className="chunky font-display min-h-14 rounded-3xl bg-sky-100 px-5 text-lg text-sky-900 [--chunky:#a5d8ff]"
              >
                휘익! 휘파람으로 부르기
              </button>
            )}
            {step === "focus" && <HoldButton />}
            {step === "open" && (
              <BigButton
                label="출발! 🪽"
                onClick={() => {
                  stopSpeaking();
                  ui().finish();
                }}
              />
            )}
          </div>
        </motion.div>
      </div>
    </motion.div>
  );
}

function BigButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="chunky btn-shine font-display min-h-16 w-full rounded-3xl bg-gradient-to-b from-amber-300 to-orange-400 text-2xl text-white text-outline [--chunky:#d9771c]">
      {label}
    </button>
  );
}

/** 뛰어다니는 신발 위에 겹쳐 둔 투명하고 큰 단추(3D 신발 자리를 매 프레임 따라간다) */
function ShoeTarget({ i }: { i: number }) {
  const el = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    let id = 0;
    const tick = () => {
      const [x, y] = wingFx.shoe[i];
      if (el.current) el.current.style.transform = `translate(${x - 52}px, ${y - 52}px)`;
      id = requestAnimationFrame(tick);
    };
    tick();
    return () => cancelAnimationFrame(id);
  }, [i]);
  return (
    <button
      ref={el}
      type="button"
      aria-label={i ? "오른쪽 신발 잡기" : "왼쪽 신발 잡기"}
      // 움직이는 것이라 떼는 때가 아니라 닿는 때 잡는다
      onPointerDown={() => useWingUi.getState().grab(i)}
      onClick={() => useWingUi.getState().grab(i)}
      className="absolute top-0 left-0 size-[104px] touch-none rounded-full border-4 border-dashed border-amber-400/80"
    />
  );
}

/** 꾹 누르면 고리가 차오른다. 손을 떼어도 거의 그대로다 */
function HoldButton() {
  const ring = useRef<SVGCircleElement>(null);
  useEffect(() => {
    let id = 0;
    const up = () => (wingFx.holding = false);
    const tick = () => {
      ring.current?.style.setProperty("stroke-dashoffset", String(1 - wingFx.focus));
      id = requestAnimationFrame(tick);
    };
    tick();
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", up);
    return () => {
      up();
      cancelAnimationFrame(id);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", up);
    };
  }, []);
  const down = () => {
    if (!wingFx.holding) playSfx("magic");
    wingFx.holding = true;
  };
  return (
    <button
      type="button"
      aria-label="꾹 눌러서 숨 모으기"
      onPointerDown={down}
      onKeyDown={(e) => {
        if (e.key === " " || e.key === "Enter") down();
      }}
      onContextMenu={(e) => e.preventDefault()}
      className="font-display relative grid size-32 touch-none place-items-center rounded-full bg-gradient-to-b from-amber-200 to-orange-300 text-2xl text-amber-950 shadow-lg select-none active:scale-95"
    >
      <svg viewBox="0 0 100 100" aria-hidden className="absolute inset-0 h-full w-full -rotate-90">
        <circle cx="50" cy="50" r="45" fill="none" stroke="#fff" strokeWidth="9" />
        <circle ref={ring} cx="50" cy="50" r="45" fill="none" stroke="#f76707" strokeWidth="9" strokeLinecap="round" pathLength={1} strokeDasharray="1 1" style={{ strokeDashoffset: 1 }} />
      </svg>
      <span className="relative text-center leading-tight">
        <span className="block text-4xl" aria-hidden>
          👆
        </span>
        꾹!
      </span>
    </button>
  );
}
