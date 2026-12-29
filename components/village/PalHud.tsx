"use client";

/** 놀이터 친구들 화면: 같이 놀자 카드, 놀이 안내, 잡은 친구 얼굴, 친구들의 한마디 */
import { AnimatePresence, motion } from "motion/react";
import Pet from "@/components/game/Pet";
import { SpeakButton } from "@/components/ui";
import { CHARACTERS } from "@/lib/cast";
import { PLAY_BY_ID } from "@/lib/minigames-village";
import { playSfx } from "@/lib/sfx";
import { PAL_IDS, type PalGame } from "@/lib/yard-pals";
import { dist } from "@/lib/village";
import { ASK, CUT, pals, PLAY_OF, usePalUi } from "./palUi";
import { player, useVillageUi, useYardUi } from "./playerState";

const GAMES: { id: PalGame; name: string; cls: string }[] = [
  { id: "tag", name: "잡기 놀이", cls: "from-orange-300 to-orange-500 [--chunky:#d9480f]" },
  { id: "freeze", name: "무궁화 꽃", cls: "from-pink-300 to-pink-500 [--chunky:#c2255c]" },
  { id: "turns", name: "차례차례 미끄럼", cls: "from-lime-300 to-emerald-500 [--chunky:#2b8a3e]" },
];
const WHITE = "chunky font-display min-h-14 rounded-2xl bg-white px-4 text-lg text-slate-600 [--chunky:#e2e8f0]";

function Face({ who, size, dim = false }: { who: (typeof PAL_IDS)[number]; size: number; dim?: boolean }) {
  const c = CHARACTERS[who];
  return <Pet color={c.color} species={c.species} stage={2} size={size} animate={false} look={c.look} silhouette={dim} />;
}

export function PalTop() {
  const { game, caught, say } = usePalUi();
  return (
    <div className="pointer-events-none mx-auto mt-2 max-w-md px-3" aria-live="polite">
      {game === "tag" && (
        <div className="mx-auto flex w-fit items-center gap-1 rounded-full bg-white/90 px-4 py-1 shadow-md" role="img" aria-label={`잡은 친구 ${caught.length}명, 모두 3명`}>
          {PAL_IDS.map((id) => (
            <Face key={id} who={id} size={46} dim={!caught.includes(id)} />
          ))}
        </div>
      )}
      <AnimatePresence>
        {say && (
          <motion.div key={say.at} initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ opacity: 0 }} className="mx-auto mt-3 flex w-fit items-center gap-2 rounded-3xl bg-white px-4 py-2 shadow-xl">
            <Face who={say.who} size={52} />
            <p className="font-display text-xl leading-snug break-keep text-slate-800">
              <span className="block text-sm text-violet-600">{CHARACTERS[say.who].name}</span>
              {say.text}
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/** 놀이터 안에서 늘 보이는 단추: 뛰어다니는 친구를 톡 맞히기 어려울 때도 가장 가까운 친구에게 말을 건다 */
export function PalInvite() {
  const inside = useYardUi((s) => s.pad !== null);
  if (!inside) return null;
  const call = () => {
    useVillageUi.getState().markWalked();
    const d = (id: (typeof PAL_IDS)[number]) => dist(player.pos, [pals.sim.pals[id].x, pals.sim.pals[id].z]);
    usePalUi.getState().ask([...PAL_IDS].sort((a, b) => d(a) - d(b))[0]);
  };
  return (
    <motion.button type="button" onClick={call} initial={{ scale: 0 }} animate={{ scale: 1 }} className="chunky btn-shine font-display mb-2 flex min-h-16 items-center gap-2 rounded-[24px] bg-gradient-to-b from-amber-300 to-orange-400 px-4 text-xl text-white text-outline [--chunky:#d9771c]">
      <span className="text-3xl" aria-hidden>
        🙌
      </span>
      같이 놀자!
    </motion.button>
  );
}

export function PalBar() {
  const { asking, cutting, line, mine, won, game } = usePalUi();
  const { start, stop, close, choose, slide } = usePalUi.getState();
  if (asking)
    return (
      <Card label="같이 놀자">
        <div className="flex items-center gap-2">
          <Face who={asking} size={64} />
          <p className="font-display flex-1 text-xl leading-snug break-keep text-slate-700">{ASK[asking]}</p>
          <SpeakButton text={ASK[asking]} who={asking} />
        </div>
        <div className="mt-2 grid grid-cols-3 gap-2">
          {GAMES.map((g) => (
            <button key={g.id} type="button" onClick={() => start(g.id)} className={`chunky btn-shine font-display flex min-h-24 flex-col items-center justify-center rounded-2xl bg-gradient-to-b px-1 text-lg leading-tight break-keep text-white text-outline ${g.cls}`}>
              <span className="text-4xl" aria-hidden>
                {PLAY_BY_ID.get(PLAY_OF[g.id])!.emoji}
              </span>
              {g.name}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => {
            playSfx("pop");
            close();
          }}
          className={`${WHITE} mt-2 w-full`}
        >
          다음에 놀자!
        </button>
      </Card>
    );
  return (
    <Card label="친구들과 놀기">
      <div className="flex items-center gap-3">
        <p className="font-display flex-1 text-xl leading-snug break-keep text-slate-700">{line}</p>
        <SpeakButton text={line} />
        {!won && !cutting && (
          <button
            type="button"
            onClick={() => {
              playSfx("pop");
              stop();
            }}
            className={WHITE}
          >
            그만
          </button>
        )}
      </div>
      {cutting && (
        <div className="mt-2 flex flex-col gap-2">
          {CUT.map((c, i) => (
            <button key={c.label} type="button" onClick={() => choose(i)} className="chunky font-display min-h-16 rounded-2xl bg-white text-xl text-slate-700 [--chunky:#e2e8f0]">
              {c.label}
            </button>
          ))}
        </div>
      )}
      {mine && (
        <button type="button" onClick={slide} className="chunky btn-shine font-display mt-2 min-h-20 w-full rounded-2xl bg-gradient-to-b from-lime-300 to-emerald-500 text-2xl text-white [--chunky:#2b8a3e]">
          🐉 내 차례! 출발!
        </button>
      )}
      {won && (
        <div className="mt-2 grid grid-cols-2 gap-2">
          <button type="button" onClick={() => game && start(game)} className="chunky btn-shine font-display min-h-16 rounded-2xl bg-gradient-to-b from-lime-300 to-emerald-500 text-xl text-white [--chunky:#2b8a3e]">
            🔁 또 하자!
          </button>
          <button type="button" onClick={stop} className="chunky font-display min-h-16 rounded-2xl bg-white text-xl break-keep text-slate-600 [--chunky:#e2e8f0]">
            이제 그만할래
          </button>
        </div>
      )}
    </Card>
  );
}

function Card({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <motion.div initial={{ y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 30, opacity: 0 }} className="glass-strong rounded-[28px] p-3 shadow-lg" role="dialog" aria-label={label}>
      {children}
    </motion.div>
  );
}
