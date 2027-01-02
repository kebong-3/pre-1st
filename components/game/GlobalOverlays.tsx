"use client";

import { AnimatePresence, motion } from "motion/react";
import { usePathname } from "next/navigation";
import { stopSpeaking } from "@/lib/tts";
import { playBgm, stopBgm } from "@/lib/bgm";
import { startPulip } from "@/lib/pulip";
import { loadRecorded } from "@/lib/recorded";
import { useEffect, useState, useSyncExternalStore } from "react";
import MyPet from "./MyPet";
import { EvolutionOverlay } from "./Evolution";
import { rewardPanelOpen, subscribeRewardPanel } from "@/lib/rewards";
import { useAppStore, useHydrated } from "@/lib/store";

export default function GlobalOverlays() {
  const hydrated = useHydrated();
  if (!hydrated) return <StopSpeechOnRouteChange />;
  return (
    <>
      <StopSpeechOnRouteChange />
      <VoiceStarter />
      <BgmRouter />
      <XpToast />
      <EvolutionOverlay />
    </>
  );
}

/** 화면이 바뀌면 읽어 주던 소리를 멈춘다(모든 화면 공통) */
function StopSpeechOnRouteChange() {
  const pathname = usePathname();
  useEffect(() => {
    stopSpeaking();
  }, [pathname]);
  return null;
}

/** 첫 화면을 다 그린 뒤, 한가할 때 풀잎 목소리를 준비한다 */
function VoiceStarter() {
  useEffect(() => {
    let idle = 0;
    const t = setTimeout(() => {
      loadRecorded();
      if (typeof requestIdleCallback === "function") idle = requestIdleCallback(() => startPulip(true), { timeout: 4000 });
      else startPulip(true);
    }, 900);
    return () => {
      clearTimeout(t);
      if (idle) cancelIdleCallback(idle);
    };
  }, []);
  return null;
}

/** 화면마다 배경 음악(마을·생활 놀이 화면은 스스로 고른다) */
function BgmRouter() {
  const pathname = usePathname();
  useEffect(() => {
    if (pathname === "/" || pathname.startsWith("/life")) return;
    // 보호자 화면·라디오(긴 읽어 주기)에서는 음악을 쉰다
    if (pathname.startsWith("/parent") || /^\/(radio|voice|show)/.test(pathname)) stopBgm();
    else if (/^\/inside\/(school|bus)/.test(pathname)) playBgm("school");
    else if (/^\/inside\/(library|heart)/.test(pathname)) playBgm("story");
    else if (pathname === "/inside/quest") playBgm("minigame");
    else if (/^\/(play|classroom|day)/.test(pathname)) playBgm("school");
    else if (/^\/(book|heart|feelings)/.test(pathname)) playBgm("story");
    else if (pathname.startsWith("/quest")) playBgm("minigame");
    else if (pathname.startsWith("/ending")) playBgm("ending");
    else playBgm("village-day");
  }, [pathname]);
  return null;
}

function XpToast() {
  const gain = useAppStore((s) => s.lastGain);
  const pet = useAppStore((s) => s.pet);
  // 보상 패널이 떠 있으면 같은 소식을 위에 또 띄우지 않는다(lib/rewards.ts)
  const panel = useSyncExternalStore(subscribeRewardPanel, rewardPanelOpen, () => false);
  const [hiddenKey, setHiddenKey] = useState<number | null>(null);

  useEffect(() => {
    if (!gain) return;
    const t = setTimeout(() => setHiddenKey(gain.key), 2400);
    return () => clearTimeout(t);
  }, [gain]);

  const show = gain && gain.key !== hiddenKey && !panel;
  return (
    <div className="pointer-events-none fixed inset-x-0 top-24 z-50 flex justify-center px-4" aria-live="polite">
      <AnimatePresence>
        {show && (
          <motion.div
            key={gain.key}
            initial={{ y: -30, opacity: 0, scale: 0.8 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: -20, opacity: 0, scale: 0.9 }}
            transition={{ type: "spring", stiffness: 420, damping: 24 }}
            className="glass flex items-center gap-3 rounded-full py-1.5 pr-5 pl-1.5 shadow-[0_10px_30px_rgba(60,40,120,0.25)]"
          >
            <span className="grid size-11 place-items-center rounded-full bg-gradient-to-b from-lime-200 to-emerald-300">
              {pet ? <MyPet size={40} animate={false} /> : "🌱"}
            </span>
            {/* 성장은 숫자 없이(lib/rewards.ts) */}
            <span className="font-display text-xl whitespace-nowrap text-emerald-600">쑥 자랐어!</span>
            <span className="font-display text-base text-slate-600">{gain.label}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

