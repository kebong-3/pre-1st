"use client";

import { motion } from "motion/react";
import { useLayoutEffect, useState, type ReactNode } from "react";
import GameShell from "@/components/game/GameShell";
import { Pager } from "@/components/game/HomeClient";
import Pet from "@/components/game/Pet";
import { useDecorSnapshot, usePetLook } from "@/components/game/usePetLook";
import { SpeakButton, Speakable } from "@/components/ui";
import { COLOR_NEED, COLOR_ORDER, DECOR, isEarned, meetsNeed, needHint, needText, PARTS, type DecorItem, type DecorPart } from "@/lib/decor";
import { eul, euro, iGa } from "@/lib/josa";
import { PALETTES, type PetColor, type Stage } from "@/lib/pet";
import { playSfx } from "@/lib/sfx";
import { SPECIES, SPECIES_ORDER, type Species } from "@/lib/species";
import { stopSpeaking } from "@/lib/tts";
import { useAppStore, useHydrated } from "@/lib/store";

const PAGE = 3;

type Tab = { key: "species" | "color" | DecorPart; label: string; emoji: string };
const TABS: Tab[] = [{ key: "species", label: "동물", emoji: "🐾" }, { key: "color", label: "색", emoji: "🎨" }, ...PARTS.map((p) => ({ key: p.part, label: p.label, emoji: p.emoji }))];

type Choice = { id: string; node: ReactNode; label: string; on: boolean; earned: boolean; pick: () => void };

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

  useLayoutEffect(() => () => stopSpeaking(), []);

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
          pick: () => pickSpecies(sp),
        }))
      : tab === "color"
        ? COLOR_ORDER.map((c) => ({
            id: c,
            node: <Pet color={c} species={pet.species} stage={shownStage} mood="happy" size={72} animate={false} />,
            label: `${PALETTES[c].label}색`,
            on: pet.color === c,
            earned: meetsNeed(COLOR_NEED[c], snap),
            pick: () => pickColor(c),
          }))
        : DECOR.filter((d) => d.part === tab).map((d) => ({
            id: d.id,
            node: <ItemIcon d={d} />,
            label: d.label,
            on: outfit[d.part] === d.id,
            earned: isEarned(d, snap),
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
        <div className="grid grid-cols-4 gap-2" role="tablist" aria-label="꾸밀 곳">
          {tabsShown.map((t) => (
            <button
              key={t.key}
              type="button"
              role="tab"
              aria-selected={tab === t.key}
              onClick={() => {
                setTab(t.key);
                setPage(0);
              }}
              className={`font-display flex min-h-16 flex-col items-center justify-center rounded-2xl text-base leading-tight ${tab === t.key ? "bg-violet-500 text-white shadow" : "bg-white/80 text-slate-600"}`}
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
              aria-label={`${it.label}${it.earned ? (it.on ? ", 하고 있어요" : "") : ", 아직이에요"}`}
              className={`chunky flex min-h-28 flex-col items-center justify-center gap-1 rounded-3xl px-1 [--chunky:#e2e8f0] ${it.on ? "bg-amber-100 ring-4 ring-amber-300" : "bg-white"} ${it.earned ? "" : "opacity-50 grayscale"}`}
            >
              <span className="grid h-[72px] place-items-center" aria-hidden>
                {it.node}
              </span>
              <span className="font-display text-sm leading-tight text-slate-700">{it.earned ? it.label : "🌱 아직"}</span>
            </button>
          ))}
        </div>
        <Pager page={page} pages={pages} setPage={setPage} />
      </div>
    </GameShell>
  );
}

function ItemIcon({ d }: { d: DecorItem }) {
  if (d.hat && (d.hat.shape ?? "cap") === "cap" && d.hat.top) return <HatSwatch top={d.hat.top} rim={d.hat.rim ?? "#FFB000"} />;
  return <span className="text-4xl">{d.icon}</span>;
}

function HatSwatch({ top, rim }: { top: string; rim: string }) {
  return (
    <svg viewBox="0 0 60 40" width="56" height="38" aria-hidden>
      <path d="M10 28 C10 4 50 4 50 28 C42 24 18 24 10 28Z" fill={top} />
      <path d="M4 30 C20 22 40 22 56 30 C56 34 52 36 48 35 C36 30 24 30 12 35 C8 36 4 34 4 30Z" fill={rim} />
    </svg>
  );
}
