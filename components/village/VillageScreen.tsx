"use client";

import { HideBar, HideTop } from "./HideHud";
import { useHideUi } from "./hideUi";
import { goCloud } from "./CloudRide";
import InvitePlane from "./InvitePlane";
import { TheaterInvite, useTheaterUi } from "./Theater";
import { FlyBar, FlyInvite, FlyTop } from "./FlyHud";
import { useCloudHere, useFlyUi } from "./flyUi";
import { SoundBar, SoundInvite, SoundTop } from "./SoundHud";
import { useSoundUi, useToktok } from "./soundUi";
import { PalBar, PalInvite, PalTop } from "./PalHud";
import { usePalUi } from "./palUi";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import { playBgm, stopBgm } from "@/lib/bgm";
import { LIFE_BY_ID } from "@/lib/life";
import { localDateKey } from "@/lib/pet";
import { rainLine } from "@/lib/garden";
import { weatherOf } from "@/lib/nature";
import { precipOf, SEASON_LINE, seasonOf } from "@/lib/season";
import { storyPos } from "@/lib/story";
import { useAppStore } from "@/lib/store";
import { ChapterReward, FairyWatcher, QuestToastView, QuestTracker, StoryDialog, TaleCelebrate, useStoryAutoStart } from "./StoryHud";
import Prologue from "./Prologue";
import { useStoryUi } from "./storyUi";
import { useDayPart } from "@/components/game/useDayPart";
import { SpeakButton } from "@/components/ui";
import { playSfx } from "@/lib/sfx";
import { BUILDING_BY_ID, BUILDINGS, COTTAGE_STAND, DREAM_STAND, findPath, GATES, gateStand, isDreamOpen, PLACES, type Building, type Place } from "@/lib/village";
import RegionBanner from "./RegionBanner";
import { ALL_REGIONS } from "@/lib/regions";
import { VillageMenu, VillageTopBar } from "./VillageMenu";
import CinemaOverlay from "./CinemaOverlay";
import WingHud from "./WingHud";
import { useWingUi } from "./wingUi";
import TreasureCard from "./TreasureCard";
import { useCinema } from "./cinema";
import { useRegionNow } from "./regionUi";
import { SEEK } from "@/lib/yard-pals";
import StarSky from "./StarSky";
import LetterCard from "./LetterCard";
import NewsSheet from "./NewsSheet";
import { goNewsBoard } from "./NewsBoard";
import { goMailbox } from "./Mailbox";
import DragWalk from "./DragWalk";
import YardPad from "./YardPad";
import GateCard from "./GateCard";
import { useGateUi } from "./gateUi";
import FoundCard from "./FoundCard";
import { useNatureUi } from "./natureUi";
import { player, useTravelUi, useVillageUi, useYardUi, walkTo } from "./playerState";
import { goToBuilding } from "./World";
import ErrandTracker from "./ErrandTracker";
import PlayPanel, { PlayToast, TravelPill } from "./PlayPanel";
import { usePlayUi } from "./playUi";

const VillageCanvas = dynamic(() => import("./VillageCanvas"), {
  ssr: false,
  loading: () => (
    <div className="grid h-full place-items-center bg-sky-200">
      <p className="font-display animate-pulse text-2xl text-slate-600">마을로 가는 중…</p>
    </div>
  ),
});

let webgl: boolean | null = null;
function hasWebGL() {
  if (webgl === null) {
    try {
      const c = document.createElement("canvas");
      webgl = Boolean(c.getContext("webgl2") || c.getContext("webgl"));
    } catch {
      webgl = false;
    }
  }
  return webgl;
}
const noop = () => () => {};
/** 계절 인사는 마을에 처음 들어올 때 한 번(15초) */
let seasonGreeted = false;
/** 오늘 하늘이 텃밭에 물을 준 소식(한 번만 알려 준다) */
let rainNews: { day: string; n: number; shown: boolean } | null = null;

/** 홈: 펫이 되어 걸어 다니는 3D 새싹 마을 */
export default function VillageScreen() {
  const ok = useSyncExternalStore(noop, hasWebGL, () => true);
  const part = useDayPart();
  const reduce = Boolean(useReducedMotion());
  const near = useVillageUi((s) => s.near);
  const walked = useVillageUi((s) => s.walked);
  const [mapOpen, setMapOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const gifting = useWingUi((s) => s.step !== null);
  const travelling = useTravelUi((s) => s.on);
  const touring = useCinema((s) => s.shot !== null) || gifting;
  const panel = usePlayUi((s) => s.panel);
  const hideOn = useHideUi((s) => s.on);
  const seeking = useSoundUi((s) => s.on);
  const flying = useFlyUi((s) => s.on);
  /** 찾기 놀이 중(숨바꼭질·소리 찾기·구름 타기) */
  const hiding = hideOn || seeking || flying;
  const byCloud = useFlyUi((s) => s.near);
  const byTheater = useTheaterUi((s) => s.near);
  const pal = usePalUi((s) => s.asking || s.game !== null);
  const inYardNow = useYardUi((s) => s.pad !== null);
  const palCard = usePalUi((s) => s.asking !== null || s.cutting || s.mine || s.won);
  const palGame = usePalUi((s) => s.game !== null);
  const gate = useGateUi((s) => s.near);
  const found = useNatureUi((s) => s.found);
  const foundAny = useAppStore((s) => Object.keys(s.nature.found).length > 0);
  const bNear = near && !found ? BUILDING_BY_ID.get(near) : undefined;
  const chapterDone = useAppStore((s) => s.chapterDone);
  const storyStep = useAppStore((s) => s.storyStep);
  const talking = useStoryUi((s) => s.talk !== null);
  // 이야기 창이 열려 있는 동안엔 건물 안내를 겹쳐 띄우지 않는다
  const b = bNear && !talking ? bNear : undefined;
  const pos = storyPos(chapterDone, storyStep);
  // 맨 처음 온 아이: 첫 이야기를 들을 때까지 큰 단추는 접어 둔다(할 일 하나만 보이게)
  const daysDone = useAppStore((s) => s.daysDone.length);
  const newcomer = chapterDone.length === 0 && storyStep === 0 && daysDone === 0;
  const storyGame = pos.step?.type === "play" && b && pos.step.at === b.id ? LIFE_BY_ID.get(pos.step.game) : undefined;
  // 선택지는 3개까지: 이야기가 있으면 [이야기 / 다른 놀이 / 그만], "다른 놀이"를 누르면 원래 버튼들
  const more = useVillageUi((s) => s.more);
  const storyPlay = storyGame && !more ? storyGame : undefined;
  useStoryAutoStart();
  const [seasonHint, setSeasonHint] = useState<string | null>(null);
  useEffect(() => {
    // 비·눈 오는 날은 하늘이 텃밭에 물을 준다(하루 한 번이라 여러 번 불러도 같다)
    const today = localDateKey();
    const sky = precipOf(seasonOf(today), weatherOf(today));
    const rained = sky ? useAppStore.getState().rainWater() : 0;
    if (rained) rainNews = { day: today, n: rained, shown: false };
    const news = rainNews && rainNews.day === today && !rainNews.shown ? rainNews : null;
    if (seasonGreeted && !news) return;
    const show = setTimeout(() => {
      seasonGreeted = true;
      if (news) news.shown = true;
      setSeasonHint(sky && news ? rainLine(sky, news.n) : SEASON_LINE[seasonOf(today)]);
    }, 400);
    const hide = setTimeout(() => setSeasonHint(null), 15400);
    return () => {
      clearTimeout(show);
      clearTimeout(hide);
    };
  }, []);

  // 마을 음악: 둘러보기 → 지역(바닷가·꿈 숲) → 시간대 순으로(대화 중에는 이야기 음악)
  const regionNow = useRegionNow((s) => s.id);
  useEffect(() => {
    if (talking) return;
    // 귀로 찾는 동안에는 음악을 쉰다
    if (seeking) return stopBgm();
    if (touring) playBgm("tour");
    else if (flying) playBgm("bloom");
    else if (regionNow === "beach") playBgm("beach");
    else if (regionNow === "dream") playBgm("dream");
    else if (inYardNow) playBgm("playground");
    else playBgm(part === "night" ? "village-night" : part === "evening" ? "village-evening" : "village-day");
  }, [part, talking, touring, regionNow, inYardNow, seeking, flying]);

  // 이야기 목표 "○○에 가 보기": 문 앞에 도착하면 진행
  useEffect(() => {
    if (!near) return;
    const st = useAppStore.getState();
    const p = storyPos(st.chapterDone, st.storyStep);
    if (p.step?.type !== "visit" || p.step.building !== near) return;
    const key = `visit:${near}`;
    playSfx("chime");
    if (p.step.lines?.length) useStoryUi.getState().open({ lines: p.step.lines, key });
    else st.advanceStory(key);
  }, [near]);

  if (!ok) {
    return (
      <div className="relative flex min-h-dvh flex-col items-center justify-center gap-4 bg-sky-100 p-6 text-center">
        <p className="font-display text-2xl text-slate-700">이 기기에서는 3D 마을을 볼 수 없어요.</p>
        <Link href="/room" className="chunky font-display min-h-16 rounded-3xl bg-amber-300 px-8 py-4 text-2xl [--chunky:#d9771c]">
          🛋️ 펫 방으로 가기
        </Link>
      </div>
    );
  }

  const hint = !walked ? "👆 화면을 끌거나 땅을 톡! 펫이 걸어가!" : !foundAny ? "🍎 열매 달린 나무나 ✨ 반짝이는 걸 톡 눌러 봐!" : (seasonHint ?? "");

  return (
    <div className="fixed inset-0 overflow-hidden bg-sky-200">
      <DragWalk>
        <VillageCanvas part={part} reduce={reduce} />
      </DragWalk>

      {!touring && (
      <>
      <div className="pointer-events-none absolute inset-x-0 top-0 z-30">
        <div className="pointer-events-auto">
          <VillageTopBar onMenu={() => setMenuOpen(true)} />
        </div>
        <div className="pointer-events-auto">
          {!hiding && !palGame && <QuestTracker />}
        </div>
        <div className="pointer-events-auto">{!hiding && !palGame && <ErrandTracker />}</div>
        {hideOn && <HideTop />}
        {seeking && <SoundTop />}
        {flying && <FlyTop />}
        <PalTop />
      </div>

      <div className="pointer-events-none absolute inset-x-0 bottom-[calc(14px+env(safe-area-inset-bottom))] z-30 px-3">
        {/* 카드·단추만 손가락을 받고, 사이 빈 곳은 마을로 통과시킨다 */}
        <div className="mx-auto max-w-md [&>*]:pointer-events-auto">
          <TravelPill />
          {!b && !gate && !found && !panel && !hiding && !pal && !talking && (inYardNow ? <PalInvite /> : byCloud ? <FlyInvite /> : byTheater ? <TheaterInvite /> : <SoundInvite />)}
          <AnimatePresence>
            {hint && !inYardNow && !b && !gate && !found && !panel && !hiding && !pal && (
              <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="pointer-events-none! mb-2 flex items-center justify-center gap-2 [&>button]:pointer-events-auto">
                <p className="font-display rounded-full bg-white px-4 py-2 text-base leading-snug text-slate-700 shadow-lg">{hint}</p>
                <SpeakButton text={hint} />
              </motion.div>
            )}
          </AnimatePresence>
          <AnimatePresence mode="wait">
            {found ? (
              <FoundCard key="found" />
            ) : panel ? (
              <PlayPanel key="play" />
            ) : hideOn ? (
              <HideBar key="hide" />
            ) : seeking ? (
              <SoundBar key="sound" />
            ) : flying ? (
              <FlyBar key="fly" />
            ) : pal ? (
              <PalBar key="pal" />
            ) : gate && !b && !talking ? (
              <GateCard key={`gate-${gate}`} id={gate} />
            ) : b ? (
              <motion.div key={b.id} initial={{ y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 30, opacity: 0 }} className="glass-strong rounded-[28px] p-3 shadow-lg" role="dialog" aria-label={b.label}>
                <div className="flex items-start gap-2">
                  <span className="text-4xl" aria-hidden>
                    {b.emoji}
                  </span>
                  <p className="font-display flex-1 text-lg leading-snug text-slate-700">{b.say}</p>
                  <SpeakButton text={b.say} />
                </div>
                {storyPlay && (
                  <Link
                    href={`/life/${storyPlay.id}`}
                    onClick={() => {
                      playSfx("pop");
                      useVillageUi.getState().dismiss();
                    }}
                    className="chunky btn-shine font-display mt-2 flex min-h-16 items-center justify-center gap-2 rounded-2xl bg-gradient-to-b from-lime-300 to-emerald-500 text-xl text-white [--chunky:#2b8a3e]"
                  >
                    <span className="text-3xl" aria-hidden>
                      {storyPlay.emoji}
                    </span>
                    {storyPlay.title}, 해 볼래? ▶
                  </Link>
                )}
                <div className="mt-2 grid grid-cols-3 gap-2">
                  {storyPlay && (
                    <button
                      type="button"
                      onClick={() => {
                        playSfx("pop");
                        useVillageUi.getState().showMore();
                      }}
                      className="chunky font-display col-span-2 min-h-16 rounded-2xl bg-gradient-to-b from-amber-300 to-orange-400 text-lg text-white [--chunky:#d9771c]"
                    >
                      🧸 다른 놀이
                    </button>
                  )}
                  {!storyPlay && (
                    <Link
                      href={`/inside/${b.id}`}
                      onClick={() => {
                        // 돌아왔을 때 같은 안내가 다시 뜨지 않게(문 소리는 건물 안 화면이 낸다)
                        useVillageUi.getState().dismiss();
                      }}
                      className="chunky btn-shine font-display col-span-2 flex min-h-16 flex-col items-center justify-center rounded-2xl bg-gradient-to-b from-amber-300 to-orange-400 text-lg text-white [--chunky:#d9771c]"
                    >
                      <span className="text-2xl" aria-hidden>
                        🚪
                      </span>
                      들어가기
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={() => useVillageUi.getState().dismiss()}
                    className={`chunky font-display min-h-16 rounded-2xl bg-white text-lg text-slate-600 [--chunky:#e2e8f0] `}
                  >
                    그만
                  </button>
                </div>
              </motion.div>
            ) : newcomer ? null : (
              <motion.div key="bar" initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 20, opacity: 0 }} className="pointer-events-none! flex items-end justify-between [&>*]:pointer-events-auto">
                {/* 바로 놀고 싶을 때: 세 층짜리 학교의 하루(학교 한 주로도 이어진다), 새 나라로 가는 기차. 숨바꼭질은 지도 안에 */}
                <Link href="/school" onClick={() => playSfx("bell")} className={`${PLAY_NOW} from-lime-400 to-emerald-600 [--chunky:#2b8a3e]`}>
                  <span className="text-4xl" aria-hidden>
                    🏫
                  </span>
                  학교 가기
                </Link>
                <Link href="/land" onClick={() => playSfx("whistle")} className={`${PLAY_NOW} from-rose-400 to-red-500 [--chunky:#b02a37]`}>
                  <span className="text-4xl" aria-hidden>
                    🚂
                  </span>
                  기차 여행
                </Link>
                {/* 화면에는 지도 하나만: 나머지는 ☰ 메뉴 안에 */}
                <button
                  type="button"
                  onClick={() => {
                    playSfx("pop");
                    setMapOpen(true);
                  }}
                  className="chunky font-display flex size-20 flex-col items-center justify-center rounded-full bg-white text-base leading-none text-slate-700 [--chunky:#cbd5e1]"
                >
                  <span className="text-4xl" aria-hidden>
                    🏘️
                  </span>
                  마을 지도
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      </>
      )}
      {!touring && !talking && !panel && !hiding && !b && !found && !palCard && <YardPad />}
      {!touring && !pal && <PlayToast />}
      <InvitePlane
        calm={!newcomer && !travelling && !touring && !talking && !panel && !hiding && !b && !gate && !found && !pal && !inYardNow && !mapOpen && !menuOpen && !byCloud && !byTheater}
        onSpot={(id) => MAP_SPOTS.find((s) => s.id === id)?.go()}
      />
      {mapOpen && <MapSheet onClose={() => setMapOpen(false)} />}
      <CinemaOverlay />
      <WingHud />
      <TreasureCard />
      <VillageMenu open={menuOpen} onClose={() => setMenuOpen(false)} />
      <StoryDialog />
      <QuestToastView />
      <RegionBanner />
      <FairyWatcher />
      <TaleCelebrate />
      <Prologue />
      <StarSky />
      <LetterCard />
      <NewsSheet />
      <ChapterReward />
    </div>
  );
}

const PLAY_NOW = "chunky btn-shine font-display flex h-20 min-w-24 flex-col items-center justify-center rounded-[26px] bg-gradient-to-b px-3 text-lg leading-none text-white text-outline";
const PER = 3;

/** 지도에 나오는 곳: 건물 다음에 놀이 장소(텃밭·과수원·골대…) */
type MapSpot = { id: string; emoji: string; label: string; go: () => void };
const MAP_SPOTS: MapSpot[] = [
  { id: "hide", emoji: "🙈", label: "숨바꼭질", go: () => useHideUi.getState().start() },
  { id: "sound", emoji: "🐣", label: "소리 찾기", go: () => useSoundUi.getState().start() },
  { id: "cloud", emoji: "☁️", label: "구름 타기", go: () => goCloud(true) },
  { id: "pals", emoji: "🙌", label: "놀이터 친구들", go: () => walkTo(findPath(player.pos, SEEK.from), null, { quick: true }) },
  ...BUILDINGS.map((b: Building) => ({ id: b.id, emoji: b.emoji, label: b.label, go: () => goToBuilding(b, true) })),
  ...GATES.map((g) => ({
    id: `gate-${g.id}`,
    emoji: g.emoji,
    label: g.label,
    go: () => {
      walkTo(findPath(player.pos, gateStand(g)), null, { quick: true });
      useVillageUi.getState().setNear(null);
    },
  })),
  ...PLACES.map((p: Place) => ({
    id: p.id,
    emoji: p.emoji,
    label: p.label,
    go:
      p.id === "news"
        ? goNewsBoard
        : p.id === "mailbox"
          ? goMailbox
          : () => {
            walkTo(findPath(player.pos, p.stand), null, { quick: true });
            useVillageUi.getState().setNear(null);
          },
  })),
  {
    id: "cottage",
    emoji: "❄️",
    label: "눈꽃 언덕 오두막",
    go: () => {
      walkTo(findPath(player.pos, COTTAGE_STAND), null, { quick: true });
      useVillageUi.getState().setNear(null);
    },
  },
  {
    id: "dream",
    emoji: "🌳",
    label: "꿈 숲 놀이터",
    go: () => {
      walkTo(findPath(player.pos, DREAM_STAND), null, { quick: true });
      useVillageUi.getState().setNear(null);
    },
  },
];

/** 지도 위: 가 본 지역 모음(아직 못 가 본 곳은 ❔) */
function RegionsFound() {
  const seen = useAppStore((s) => s.regionsSeen);
  const n = ALL_REGIONS.filter((r) => seen.includes(r.id)).length;
  const label = `가 본 곳 ${n}개, 모두 ${ALL_REGIONS.length}개`;
  return (
    <div className="mt-2 rounded-2xl bg-white/70 px-3 py-2" role="img" aria-label={label}>
      <p className="font-display text-base text-emerald-700" aria-hidden>
        🧭 가 본 곳 {n} / {ALL_REGIONS.length}
      </p>
      <p className="mt-1 flex flex-wrap gap-1 text-2xl" aria-hidden>
        {ALL_REGIONS.map((r) => (
          <span key={r.id} title={seen.includes(r.id) ? r.name : "아직 몰라"} className={seen.includes(r.id) ? "" : "opacity-40 grayscale"}>
            {seen.includes(r.id) ? r.emoji : "❔"}
          </span>
        ))}
      </p>
    </div>
  );
}

function MapSheet({ onClose }: { onClose: () => void }) {
  const [page, setPage] = useState(0);
  // 꿈 숲 놀이터는 무지개 다리가 놓인 뒤에만
  // 톡톡이는 넷째 주에 깨어난 뒤에
  const awake = useToktok();
  // 깜빡이는 학교 첫날 만난 뒤에
  const cloudHere = useCloudHere();
  const spots = MAP_SPOTS.filter((s) => (s.id !== "dream" || isDreamOpen()) && (s.id !== "sound" || awake) && (s.id !== "cloud" || cloudHere));
  const pages = Math.ceil(spots.length / PER);
  const shown = spots.slice(page * PER, page * PER + PER);
  const say = "어디로 갈까? 고르면 펫이 걸어가.";
  return (
    <div className="absolute inset-0 z-40 grid place-items-end bg-slate-900/30 p-3 pb-[calc(12px+env(safe-area-inset-bottom))]" onClick={onClose}>
      <motion.div
        initial={{ y: 60, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="glass-strong mx-auto w-full max-w-md rounded-[28px] p-4 shadow-xl"
        role="dialog"
        aria-label="마을 지도"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2">
          <p className="font-display flex-1 text-xl text-slate-700">🏘️ {say}</p>
          <SpeakButton text={say} />
        </div>
        <RegionsFound />
        <ul className="mt-3 grid grid-cols-3 gap-2">
          {shown.map((b) => (
            <li key={b.id}>
              <button
                type="button"
                onClick={() => {
                  b.go();
                  useVillageUi.getState().markWalked();
                  playSfx("pop");
                  onClose();
                }}
                className="chunky font-display flex min-h-28 w-full flex-col items-center justify-center gap-1 rounded-3xl bg-white px-1 text-base text-slate-700 [--chunky:#e2e8f0]"
              >
                <span className="text-4xl" aria-hidden>
                  {b.emoji}
                </span>
                {b.label}
              </button>
            </li>
          ))}
        </ul>
        <div className="mt-3 flex items-center justify-between gap-2">
          <button type="button" onClick={() => setPage((page + pages - 1) % pages)} className="chunky font-display min-h-16 flex-1 rounded-2xl bg-amber-100 px-4 text-xl text-slate-700 [--chunky:#f5d48a]">
            ◀ 앞
          </button>
          <span className="font-display text-slate-600">
            {page + 1} / {pages}
          </span>
          <button type="button" onClick={() => setPage((page + 1) % pages)} className="chunky font-display min-h-16 flex-1 rounded-2xl bg-amber-100 px-4 text-xl text-slate-700 [--chunky:#f5d48a]">
            다음 ▶
          </button>
        </div>
        <button type="button" onClick={onClose} className="font-display mt-2 min-h-14 w-full rounded-2xl text-lg text-slate-500">
          닫기
        </button>
      </motion.div>
    </div>
  );
}
