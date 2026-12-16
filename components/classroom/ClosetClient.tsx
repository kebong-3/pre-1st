"use client";

import { motion } from "motion/react";
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import GameShell from "@/components/game/GameShell";
import { Pager } from "@/components/game/HomeClient";
import Pet from "@/components/game/Pet";
import { useDecorSnapshot, usePetLook } from "@/components/game/usePetLook";
import { SpeakButton, Speakable } from "@/components/ui";
import { COLOR_NEED, COLOR_ORDER, DECOR, earnedIds, isEarned, meetsNeed, needHint, needText, PARTS, type DecorItem, type DecorPart, type PetLook } from "@/lib/decor";
import { eul, euro, iGa } from "@/lib/josa";
import { PALETTES, type PetColor, type Stage } from "@/lib/pet";
import { playSfx } from "@/lib/sfx";
import { SPECIES, SPECIES_ORDER, type Species } from "@/lib/species";
import { stopSpeaking } from "@/lib/tts";
import { useAppStore, useHydrated } from "@/lib/store";

const PAGE = 3;

type Tab = { key: "species" | "color" | DecorPart; label: string; emoji: string };
const TABS: Tab[] = [{ key: "species", label: "동물", emoji: "🐾" }, { key: "color", label: "색", emoji: "🎨" }, ...PARTS.map((p) => ({ key: p.part, label: p.label, emoji: p.emoji }))];

type Choice = { id: string; node: ReactNode; label: string; on: boolean; earned: boolean; fresh: boolean; pick: () => void };

/** 펫 꾸미기: 칸(탭)도 3개씩, 고를 것도 3개씩 */
export default function ClosetClient() {
  const hydrated = useHydrated();
  const pet = useAppStore((s) => s.pet);
  const outfit = useAppStore((s) => s.outfit);
  const setOutfit = useAppStore((s) => s.setOutfit);
  const setPetForm = useAppStore((s) => s.setPetForm);
  const snap = useDecorSnapshot();
  const look = usePetLook();
  const [tab, setTab] = useState<Tab["key"]>("hat");
  const [tabPage, setTabPage] = useState(() => Math.floor(TABS.findIndex((t) => t.key === "hat") / PAGE));
  const [page, setPage] = useState(0);
  const [line, setLine] = useState("무엇을 꾸며 볼까? 한 번 더 누르면 벗을 수 있어.");
  const [bump, setBump] = useState(0);
  const seenDecor = useAppStore((s) => s.seenDecor);
  const markDecorSeen = useAppStore((s) => s.markDecorSeen);
  // "새것"은 화면에 있는 동안 계속 보이고, 꾸미기 화면을 나갈 때 본 것으로 기록
  const fresh = (id: string) => !seenDecor.includes(id);
  const earnedRef = useRef<string[]>([]);
  useEffect(() => {
    earnedRef.current = earnedIds(snap);
  }, [snap]);

  useLayoutEffect(() => () => stopSpeaking(), []);
  useEffect(() => () => markDecorSeen(earnedRef.current), [markDecorSeen]);

  if (!hydrated || !pet) {
    return (
      <GameShell>
        <div className="font-display flex flex-1 items-center justify-center text-2xl text-slate-600">{hydrated ? "먼저 홈에서 알을 골라 줘!" : "준비하고 있어요…"}</div>
      </GameShell>
    );
  }

  const tabPages = Math.ceil(TABS.length / PAGE);
  const tabsShown = TABS.slice(tabPage * PAGE, tabPage * PAGE + PAGE);
  const shownStage = Math.max(1, snap.stage) as Stage;

  const say = (t: string) => {
    stopSpeaking();
    setLine(t);
  };
  const celebrate = (sfx: "pop" | "chime") => {
    playSfx(sfx);
    setBump((b) => b + 1);
  };

  const pickSpecies = (sp: Species) => {
    if (sp === pet.species) return say(`지금도 ${SPECIES[sp].label} 모습이야!`);
    setPetForm(sp, pet.color);
    celebrate("chime");
    say(`${iGa(pet.name)} ${SPECIES[sp].label} 모습이 됐어! ${SPECIES[sp].sound}!`);
  };
  const pickColor = (c: PetColor) => {
    if (!meetsNeed(COLOR_NEED[c], snap)) return say(`${PALETTES[c].label}색: ${needText(COLOR_NEED[c], pet.name)}`);
    if (c === pet.color) return say(`지금도 ${PALETTES[c].label}색이야!`);
    setPetForm(pet.species, c);
    celebrate("chime");
    say(`${euro(`${PALETTES[c].label}색`)} 바꿨어! 잘 어울려!`);
  };
  const pickItem = (d: DecorItem) => {
    if (!isEarned(d, snap)) return say(`${d.label}: ${needHint(d, pet.name)}`);
    const wearing = outfit[d.part] === d.id;
    setOutfit(d.part, wearing ? null : d.id);
    celebrate(wearing ? "pop" : "chime");
    say(wearing ? `${eul(d.label)} 벗었어.` : `${eul(d.label)} 해 봤어! 잘 어울려!`);
  };

  const list: Choice[] =
    tab === "species"
      ? SPECIES_ORDER.map((sp) => ({
          id: sp,
          node: <Pet color={pet.color} species={sp} stage={shownStage} mood="happy" size={72} animate={false} />,
          label: SPECIES[sp].label,
          on: pet.species === sp,
          earned: true,
          fresh: false,
          pick: () => pickSpecies(sp),
        }))
      : tab === "color"
        ? COLOR_ORDER.map((c) => ({
            id: c,
            node: <Pet color={c} species={pet.species} stage={shownStage} mood="happy" size={72} animate={false} />,
            label: `${PALETTES[c].label}색`,
            on: pet.color === c,
            earned: meetsNeed(COLOR_NEED[c], snap),
            fresh: fresh(`color-${c}`),
            pick: () => pickColor(c),
          }))
        : DECOR.filter((d) => d.part === tab).map((d) => ({
            id: d.id,
            node: <ItemIcon d={d} pet={pet} stage={Math.min(3, shownStage) as Stage} />,
            label: d.label,
            on: outfit[d.part] === d.id,
            earned: isEarned(d, snap),
            fresh: fresh(d.id),
            pick: () => pickItem(d),
          }));
  const pages = Math.ceil(list.length / PAGE);
  const shown = list.slice(page * PAGE, page * PAGE + PAGE);

  return (
    <GameShell>
      <div className="flex flex-1 flex-col gap-3">
        <Speakable as="h1" text={`🎨 ${pet.name} 꾸미기`} className="font-display text-3xl text-slate-700" />
        <div className="relative flex justify-center">
          <motion.div key={bump} animate={bump ? { scale: [1, 1.08, 1], rotate: [0, -4, 4, 0] } : {}} transition={{ duration: 0.45 }}>
            <Pet color={pet.color} species={pet.species} stage={snap.stage} mood={bump ? "cheer" : "happy"} size={200} look={look} backdrop />
          </motion.div>
        </div>
        <div className="glass flex items-start gap-2 rounded-3xl p-3" aria-live="polite">
          <p className="font-display flex-1 text-lg leading-snug text-slate-700">{line}</p>
          <SpeakButton text={line} />
        </div>

        {/* 칸: 3개 + 더 보기 */}
        <div className="grid grid-cols-4 gap-2" role="group" aria-label="꾸밀 곳">
          {tabsShown.map((t) => (
            <button
              key={t.key}
              type="button"
              aria-pressed={tab === t.key}
              onClick={() => {
                setTab(t.key);
                setPage(0);
              }}
              className={`font-display flex min-h-16 flex-col items-center justify-center rounded-2xl text-base leading-tight ${tab === t.key ? "bg-violet-600 text-white shadow" : "bg-white/80 text-slate-600"}`}
            >
              <span className="text-2xl" aria-hidden>
                {t.emoji}
              </span>
              {t.label}
            </button>
          ))}
          {Array.from({ length: PAGE - tabsShown.length }, (_, i) => (
            <span key={i} aria-hidden />
          ))}
          <button
            type="button"
            onClick={() => setTabPage((p) => (p + 1) % tabPages)}
            className="font-display flex min-h-16 flex-col items-center justify-center rounded-2xl bg-amber-100 text-base leading-tight text-amber-700"
            aria-label={`다른 꾸밀 곳 보기 (${tabPage + 1}/${tabPages})`}
          >
            <span className="text-xl" aria-hidden>
              ▶
            </span>
            더 보기
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2" role="group" aria-label="고르기">
          {shown.map((it) => (
            <button
              key={it.id}
              type="button"
              onClick={it.pick}
              aria-pressed={it.on}
              aria-label={`${it.label}${it.earned ? (it.on ? ", 하고 있어요" : it.fresh ? ", 새로 받았어요" : "") : ", 아직이에요"}`}
              className={`chunky relative flex min-h-28 flex-col items-center justify-center gap-1 rounded-3xl px-1 [--chunky:#e2e8f0] ${it.on ? "bg-amber-100 ring-4 ring-amber-300" : it.earned ? "bg-white" : "bg-slate-50"}`}
            >
              {it.fresh && it.earned && (
                <span className="font-display absolute -top-2 -right-1 rounded-full bg-pink-600 px-2 text-xs text-white shadow" aria-hidden>
                  새것!
                </span>
              )}
              <span className={`grid h-[72px] place-items-center ${it.earned ? "" : "opacity-40 grayscale"}`} aria-hidden>
                {it.node}
              </span>
              <span className={`font-display text-sm leading-tight ${it.earned ? "text-slate-700" : "text-slate-600"}`}>{it.earned ? it.label : "🌱 아직"}</span>
            </button>
          ))}
        </div>
        <Pager page={page} pages={pages} setPage={setPage} />
      </div>
    </GameShell>
  );
}

function ItemIcon({ d, pet, stage }: { d: DecorItem; pet: { color: PetColor; species: Species }; stage: Stage }) {
  if (d.sticker) return <span className="text-4xl">{d.icon}</span>;
  const look: PetLook = { hat: d.hat, bag: d.bag, glasses: d.glasses, neck: d.neck, bg: d.bg };
  return <Pet color={pet.color} species={pet.species} stage={stage} mood="happy" size={72} animate={false} look={look} backdrop={Boolean(d.bg)} />;
}
