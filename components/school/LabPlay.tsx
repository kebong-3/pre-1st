"use client";

/** 학교 특별실 손놀이의 공통 틀: 누가 무엇을 하자는지 말해 주고, 다 하면 "다 했다!" 단추가 나온다. 시간 제한·실패 없음 */
import { motion } from "motion/react";
import { useCallback, useEffect, useRef, useState, type ComponentType } from "react";
import TalkFace from "@/components/game/TalkFace";
import { SpeakButton } from "@/components/ui";
import { playBgm } from "@/lib/bgm";
import { CHARACTERS, type CastId } from "@/lib/cast";
import type { LabId } from "@/lib/labs";
import { playSfx } from "@/lib/sfx";
import { speakAs, stopSpeaking } from "@/lib/tts";
import BandPlay from "./plays/BandPlay";
import FlickPlay from "./plays/FlickPlay";
import PaintPlay from "./plays/PaintPlay";
import RicePlay from "./plays/RicePlay";
import TowerPlay from "./plays/TowerPlay";
import VolcanoPlay from "./plays/VolcanoPlay";

export type LabProps = {
  /** 이끄는 이가 한마디 */
  tell: (text: string, who?: CastId) => void;
  /** 충분히 놀았다: 나가기 단추를 보여 준다(더 놀아도 된다) */
  enough: () => void;
};
const LABS: Record<LabId, { title: string; who: CastId; hello: string; look: string; Play: ComponentType<LabProps> }> = {
  volcano: { title: "🌋 부글부글 화산", who: "bori", hello: "하얀 가루를 콕콕 넣고, 식초를 꾹 눌러 부어요!", look: "from-violet-300 via-indigo-100 to-amber-100", Play: VolcanoPlay },
  paint: { title: "🎨 물감 섞어 철퍽", who: "dahae", hello: "물감을 골라 섞고, 종이를 톡톡 눌러 튀겨 봐!", look: "from-pink-200 via-rose-50 to-amber-100", Play: PaintPlay },
  band: { title: "🪄 지휘자 되기", who: "kongi", hello: "손가락으로 휘휘 저어 봐! 악기가 따라 놀아!", look: "from-amber-300 via-amber-50 to-orange-200", Play: BandPlay },
  riceball: { title: "🍙 데굴데굴 주먹밥", who: "kkokkal", hello: "주먹밥을 끌어서 굴려 봐! 작은 것부터 착착 붙어!", look: "from-sky-200 via-cyan-50 to-amber-100", Play: RicePlay },
  tower: { title: "🧱 높이높이 블록탑", who: "bangah", hello: "블록이 가운데 오면 톡! 떨어뜨려 보렴.", look: "from-pink-200 via-amber-50 to-lime-200", Play: TowerPlay },
  flick: { title: "⚫ 통통 알까기", who: "nuri", hello: "하얀 돌을 누른 채 까만 돌 쪽으로 쓱 밀어 보렴!", look: "from-lime-300 via-amber-50 to-orange-200", Play: FlickPlay },
};

export default function LabPlay({ id, onExit }: { id: LabId; onExit: (done: boolean) => void }) {
  const { title, who: host, hello, look, Play } = LABS[id];
  const [say, setSay] = useState<{ who: CastId; text: string }>({ who: host, text: hello });
  const [ready, setReady] = useState(false);
  const left = useRef(false);
  const tell = useCallback((text: string, who: CastId = host) => {
    setSay({ who, text });
    speakAs(who, text);
  }, [host]);
  const enough = useCallback(() => setReady(true), []);
  useEffect(() => {
    playBgm("minigame");
    const t = setTimeout(() => speakAs(host, hello), 500);
    return () => {
      clearTimeout(t);
      stopSpeaking();
    };
  }, [host, hello]);
  const leave = (done: boolean) => {
    if (left.current) return;
    left.current = true;
    playSfx(done ? "yay" : "page");
    onExit(done);
  };
  return (
    <main className={`fixed inset-0 flex flex-col overflow-hidden bg-gradient-to-b select-none ${look}`}>
      <header className="mx-auto flex w-full max-w-lg items-center justify-between gap-2 px-3 pt-[max(10px,env(safe-area-inset-top))]">
        <button type="button" onClick={() => leave(false)} className="chunky font-display min-h-14 rounded-[20px] bg-white px-4 text-lg text-slate-600 [--chunky:#e2e8f0]">
          ◀ 그만
        </button>
        <h1 className="font-display text-xl break-keep text-slate-800 min-[400px]:text-2xl">{title}</h1>
      </header>
      <div className="mx-auto mt-2 flex w-full max-w-lg items-center gap-2 px-3" aria-live="polite">
        <span className="shrink-0">
          <TalkFace who={say.who} text={say.text} size={64} own />
        </span>
        <div className="glass-strong min-w-0 flex-1 rounded-[22px] px-3 py-2">
          <p className="font-display text-sm text-violet-600">{CHARACTERS[say.who].name}</p>
          <p className="font-display text-lg leading-snug break-keep text-slate-800">{say.text}</p>
        </div>
        <SpeakButton text={say.text} who={say.who} />
      </div>
      <div className="relative mx-auto mt-2 min-h-0 w-full max-w-lg flex-1 px-3">
        <Play tell={tell} enough={enough} />
      </div>
      <div className="mx-auto flex min-h-[92px] w-full max-w-lg items-center px-3 pb-[max(12px,env(safe-area-inset-bottom))]">
        {ready && (
          <motion.button type="button" initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} onClick={() => leave(true)} className="chunky font-display btn-shine min-h-16 w-full rounded-[26px] bg-gradient-to-b from-lime-300 to-emerald-500 text-2xl text-white [--chunky:#2b8a3e]">
            🎉 다 했다! ▶
          </motion.button>
        )}
      </div>
    </main>
  );
}
