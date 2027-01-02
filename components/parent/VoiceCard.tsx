"use client";

import { useLayoutEffect, useState, useSyncExternalStore } from "react";
import { CHARACTERS, type CastId } from "@/lib/cast";
import { guideId, GUIDES, PACES, paceId, setGuide, setPace, subscribeGuide } from "@/lib/guide-voice";
import { pulipState, setVoiceChoice, subscribePulip, voiceChoice } from "@/lib/pulip";
import { speak, stopSpeaking } from "@/lib/tts";
import { VOICES } from "@/lib/voices";

const NOTE: Record<ReturnType<typeof pulipState>, string> = {
  off: "처음 한 번 목소리 파일(약 10MB)을 받아 이 기기에 담아 둬요.",
  loading: "목소리를 받는 중이에요. 그동안은 기기 목소리로 읽어 줘요.",
  soon: "담아 둔 목소리를 펴는 중이에요.",
  ready: "준비됐어요. 인터넷이 끊겨도 말할 수 있어요.",
  failed: "이 기기에서는 쓰기 어려워서 기기 목소리로 읽어 줘요.",
};

/** 읽어 주는 목소리 고르기 + 인물마다 미리 듣기 */
export default function VoiceCard() {
  const state = useSyncExternalStore(subscribePulip, pulipState, () => "off" as const);
  const choice = useSyncExternalStore(subscribePulip, voiceChoice, () => "pulip" as const);
  const guide = useSyncExternalStore(subscribeGuide, guideId, () => "clear" as const);
  const pace = useSyncExternalStore(subscribeGuide, paceId, () => "normal" as const);
  const [who, setWho] = useState<CastId | null>(null);
  useLayoutEffect(() => () => stopSpeaking(), []);
  const hear = (id: CastId) => {
    setWho(id);
    speak(CHARACTERS[id].idle[0], "ko-KR", {}, id);
  };
  return (
    <section className="rounded-2xl bg-white p-4 shadow-sm">
      <h2 className="text-lg font-bold">🔊 읽어 주는 목소리</h2>
      <div className="mt-2 grid grid-cols-2 gap-2" role="radiogroup" aria-label="읽어 주는 목소리">
        {(
          [
            ["pulip", "풀잎 목소리", "인물마다 달라요"],
            ["device", "기기 목소리", "이 기기에 있는 음성"],
          ] as const
        ).map(([id, name, desc]) => (
          <button
            key={id}
            type="button"
            role="radio"
            aria-checked={choice === id}
            onClick={() => setVoiceChoice(id)}
            className={`min-h-14 rounded-xl border-2 px-3 py-2 text-left ${choice === id ? "border-amber-400 bg-amber-50" : "border-stone-200"}`}
          >
            <span className="block font-bold">{name}</span>
            <span className="block text-sm text-stone-600">{desc}</span>
          </button>
        ))}
      </div>
      {choice === "pulip" && (
        <p className="mt-2 text-sm text-stone-600" role="status">
          {NOTE[state]}
        </p>
      )}
      <p className="mt-3 text-sm font-bold text-stone-700">놀이를 설명해 주는 목소리</p>
      <div className="mt-1 grid grid-cols-2 gap-2" role="radiogroup" aria-label="놀이를 설명해 주는 목소리">
        {GUIDES.map((g) => (
          <button
            key={g.id}
            type="button"
            role="radio"
            aria-checked={guide === g.id}
            onClick={() => {
              setGuide(g.id);
              speak("이제부터 이 목소리로 읽어 줄게요.");
            }}
            className={`min-h-14 rounded-xl border-2 px-3 py-2 text-left ${guide === g.id ? "border-amber-400 bg-amber-50" : "border-stone-200"}`}
          >
            <span className="block font-bold">
              {g.emoji} {g.name}
            </span>
            <span className="block text-sm text-stone-600">{g.about}</span>
          </button>
        ))}
      </div>
      <p className="mt-1 text-sm text-stone-600">아이는 방송국의 「목소리 오디션」에서 직접 고를 수 있어요.</p>
      <p className="mt-3 text-sm font-bold text-stone-700">읽는 빠르기</p>
      <div className="mt-1 grid grid-cols-3 gap-2" role="radiogroup" aria-label="읽는 빠르기">
        {PACES.map((p) => (
          <button
            key={p.id}
            type="button"
            role="radio"
            aria-checked={pace === p.id}
            onClick={() => {
              setPace(p.id);
              speak("이만큼 빠르게 읽어 줄게요.");
            }}
            className={`min-h-14 rounded-xl border-2 px-2 font-bold ${pace === p.id ? "border-amber-400 bg-amber-50" : "border-stone-200"}`}
          >
            {p.name}
          </button>
        ))}
      </div>
      <p className="mt-3 text-sm font-bold text-stone-700">인물 목소리 들어 보기</p>
      <div className="mt-1 flex flex-wrap gap-2">
        {(Object.keys(CHARACTERS) as CastId[]).map((id) => (
          <button
            key={id}
            type="button"
            onClick={() => hear(id)}
            aria-pressed={who === id}
            className={`min-h-14 rounded-xl px-3 text-base ${who === id ? "bg-amber-200" : "bg-stone-100"}`}
          >
            {CHARACTERS[id].name}
          </button>
        ))}
      </div>
      {who && <p className="mt-2 text-sm text-stone-600">{VOICES[who].about}</p>}
      <p className="mt-3 text-xs text-stone-500">
        읽는 글은 이 기기 안에서 소리로 바뀌고 밖으로 나가지 않아요. 목소리: 풀잎TTS(PulipTTS), Qwen3-TTS(이상 Apache License 2.0), Supertonic 3(OpenRAIL-M). 모두 진짜 사람의 녹음이 아닌 합성 목소리예요. 「천천히」나 「조금 빨리」를 고르면 친구들도 풀잎TTS 목소리로 읽어요.
      </p>
    </section>
  );
}
