"use client";

import Link from "next/link";
import { useLayoutEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import { hasVoiceFor, isTtsSupported, speak, stopSpeaking, toSpeakable, type TtsLang } from "@/lib/tts";
import { subscribePulip } from "@/lib/pulip";
import { useAppStore, useHydrated } from "@/lib/store";

function subscribeVoices(cb: () => void) {
  const synth = "speechSynthesis" in window ? window.speechSynthesis : undefined;
  synth?.addEventListener?.("voiceschanged", cb);
  const off = subscribePulip(cb);
  return () => {
    synth?.removeEventListener?.("voiceschanged", cb);
    off();
  };
}

/**
 * 읽어주기를 쓸 수 있는지. 서버 렌더·첫 하이드레이션에서는 true로 맞추고,
 * 브라우저에 Web Speech가 없거나 해당 언어 음성이 없다고 확인되면 false.
 * (음성 목록이 아직 비어 있으면 일단 시도할 수 있게 true)
 */
/** 이 기기에서 읽어 주기(해당 언어 목소리)를 쓸 수 있는지 */
export function useTtsAvailable(lang: TtsLang) {
  return useSyncExternalStore(
    subscribeVoices,
    () => isTtsSupported() && hasVoiceFor(lang) !== false,
    () => true,
  );
}

type BigButtonProps = {
  children: ReactNode;
  onClick?: () => void;
  href?: string;
  color?: string;
  disabled?: boolean;
  className?: string;
  ariaLabel?: string;
};

const bigBase =
  "chunky font-display flex min-h-16 w-full items-center gap-3 rounded-[26px] px-5 py-4 text-left text-2xl leading-snug text-slate-700 " +
  "transition focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-amber-500 disabled:opacity-50";

export function BigButton({ children, onClick, href, color = "bg-white", disabled, className = "", ariaLabel }: BigButtonProps) {
  const justify = className.includes("justify-") ? "" : "justify-center";
  const cls = `${bigBase} ${justify} ${color} ${className}`;
  if (href) {
    return (
      <Link href={href} className={cls} aria-label={ariaLabel}>
        {children}
      </Link>
    );
  }
  return (
    <button type="button" onClick={onClick} disabled={disabled} className={cls} aria-label={ariaLabel}>
      {children}
    </button>
  );
}

/** 읽어주기 버튼. TTS가 없으면 눌러도 아무 일 없이 비활성 표시 */
export function SpeakButton({ text, lang = "ko-KR", label = "읽어주기", who }: { text: string; lang?: TtsLang; label?: string; who?: string }) {
  const supported = useTtsAvailable(lang);
  const unavailable = lang === "en-US" ? "이 기기에서는 영어 읽어주기를 쓸 수 없어요" : "이 기기에서는 읽어주기를 쓸 수 없어요";
  const [speaking, setSpeaking] = useState(false);

  // 화면이 숨겨지거나(Activity) 사라질 때 읽기를 멈춘다
  useLayoutEffect(() => () => stopSpeaking(), []);

  const onClick = () => {
    if (speaking) {
      stopSpeaking();
      setSpeaking(false);
      return;
    }
    const ok = speak(toSpeakable(text), lang, { onEnd: () => setSpeaking(false) }, who);
    setSpeaking(ok);
  };

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={!supported}
      aria-label={supported ? (speaking ? "읽기 멈추기" : label) : unavailable}
      title={supported ? label : unavailable}
      className={
        "inline-flex size-14 shrink-0 items-center justify-center rounded-full border-2 text-2xl transition " +
        (speaking ? "border-amber-500 bg-amber-200" : "border-amber-300 bg-white") +
        " disabled:opacity-40 focus-visible:outline-4 focus-visible:outline-amber-500"
      }
    >
      <span aria-hidden>{supported ? (speaking ? "⏹️" : "🔊") : "🔇"}</span>
    </button>
  );
}

/** 텍스트 + 읽어주기 버튼 */
export function Speakable({
  text,
  speakText,
  lang,
  className = "",
  as: Tag = "p",
}: {
  text: string;
  speakText?: string;
  lang?: TtsLang;
  className?: string;
  as?: "p" | "h1" | "h2" | "h3";
}) {
  return (
    <div className="flex items-start gap-3">
      <Tag className={`flex-1 ${className}`}>{text}</Tag>
      <SpeakButton text={speakText ?? text} lang={lang} />
    </div>
  );
}

export function StarCount() {
  const hydrated = useHydrated();
  const stars = useAppStore((s) => s.progress.stars);
  return (
    <span className="inline-flex min-h-14 items-center gap-2 rounded-full bg-white px-4 text-2xl font-bold shadow-sm" role="img" aria-label={`모은 별 ${hydrated ? stars : 0}개`}>
      <span aria-hidden>⭐</span>
      {hydrated ? stars : "·"}
    </span>
  );
}

export function TopBar({ backHref = "/", backLabel = "처음으로" }: { backHref?: string; backLabel?: string }) {
  return (
    <header className="flex items-center justify-between gap-3 p-4 print:hidden">
      <Link
        href={backHref}
        className="inline-flex min-h-14 items-center gap-2 rounded-full bg-white px-5 text-xl font-bold shadow-sm focus-visible:outline-4 focus-visible:outline-amber-500"
      >
        <span aria-hidden>🏠</span> {backLabel}
      </Link>
      <StarCount />
    </header>
  );
}

export function StarBurst({ earned }: { earned: number }) {
  return (
    <div className="flex flex-col items-center gap-2" role="status">
      <span className="star-pop text-7xl" aria-hidden>
        ⭐
      </span>
      <p className="text-2xl font-bold">{earned > 0 ? `별 ${earned}개를 받았어!` : "또 해냈어!"}</p>
    </div>
  );
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  const bg = className.includes("bg-") ? "" : "glass";
  return <section className={`rounded-[28px] p-5 shadow-[0_8px_24px_rgba(40,30,90,0.12)] ${bg} ${className}`}>{children}</section>;
}
