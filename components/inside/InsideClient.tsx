"use client";

/**
 * 건물 안: 문이 열리고 → 테마 방이 보이고 → 인물이 인사(읽어 줌) → 물건을 눌러 놀거나 활동 시작.
 * 큰 선택은 "마을로 나가기" + 반짝이는 활동 물건 1~2개(모두 3개 이하). 아래 메뉴 막대는 없다(집중 화면).
 */
import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import Pet from "@/components/game/Pet";
import MyPet from "@/components/game/MyPet";
import CastTag from "@/components/game/CastTag";
import { SpeakButton } from "@/components/ui";
import { CHARACTERS, castLook } from "@/lib/cast";
import { INSIDES, insideHref, SCENE_H, SCENE_W, type InsideId, type InsideSpot } from "@/lib/inside";
import { localDateKey } from "@/lib/pet";
import { playSfx } from "@/lib/sfx";
import { useAppStore, useHydrated } from "@/lib/store";
import { speak, stopSpeaking } from "@/lib/tts";
import { BUILDING_BY_ID } from "@/lib/village";
import { anim as s, type Poke } from "./parts";
import { forgetInside, rememberInside } from "./returnStore";
import { ROOM_ART, type Stand } from "./rooms";

const pct = (v: number, of: number) => `${(v / of) * 100}%`;

export default function InsideClient({ id }: { id: InsideId }) {
  const room = INSIDES[id];
  const art = ROOM_ART[id];
  const b = BUILDING_BY_ID.get(id);
  const hydrated = useHydrated();
  const pet = useAppStore((st) => st.pet);
  const wrap = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0);
  const [poke, setPoke] = useState<Poke>(null);
  const [said, setSaid] = useState<string>(room.hello);
  const who = room.host;
  const hostName = who === "pet" ? (pet ? `${pet.name} · 내 단짝 펫` : "우리 집") : null;

  // 장면 크기(인물 그림 크기를 맞춘다)
  useLayoutEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const fit = () => setScale(el.clientWidth / SCENE_W);
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // 들어오면 문 여는 소리 → 인사
  useEffect(() => {
    playSfx("door");
    const t = setTimeout(() => speak(room.hello, "ko-KR", {}, who), 900);
    return () => {
      clearTimeout(t);
      stopSpeaking();
    };
  }, [room.hello, who]);

  const tapFun = (spot: InsideSpot) => {
    setPoke((p) => ({ id: spot.id, n: (p?.n ?? 0) + 1 }));
    playSfx(spot.sfx, spot.sfx === "xylo" ? 4 : 0);
    setSaid(spot.line);
    speak(spot.line, "ko-KR", {}, who);
  };

  const go = (spot: InsideSpot) => {
    setPoke((p) => ({ id: spot.id, n: (p?.n ?? 0) + 1 }));
    playSfx("open");
    stopSpeaking();
    rememberInside(id);
  };

  const bigCount = room.spots.filter((x) => x.kind === "go").length;

  return (
    <main className="relative flex min-h-dvh flex-1 flex-col" style={{ background: `linear-gradient(180deg, ${b?.wall ?? "#FFF4E0"} 0%, #fff 60%, ${b?.wall ?? "#FFF4E0"} 100%)` }}>
      {/* 위: 마을로 나가기 + 건물 이름 */}
      <header className="z-20 mx-auto flex w-full max-w-md items-center gap-2 px-3 pt-[max(10px,env(safe-area-inset-top))] pb-2">
        <Link
          href="/"
          onClick={() => {
            forgetInside();
            playSfx("door");
          }}
          className="chunky font-display inline-flex min-h-16 shrink-0 items-center gap-1.5 rounded-[22px] bg-white px-3 text-lg min-[380px]:px-4 min-[380px]:text-xl text-slate-700 [--chunky:#e2e8f0] focus-visible:outline-4 focus-visible:outline-amber-500"
        >
          <span aria-hidden className="text-2xl">
            🚪
          </span>
          마을로 나가기
        </Link>
        <div className="min-w-0 flex-1 text-right">
          <p className={`font-display text-lg leading-tight text-slate-700 min-[380px]:text-xl ${s.keep}`}>
            <span aria-hidden>{b?.emoji}</span> {b?.label}
          </p>
          <p className="font-display truncate text-sm text-slate-500">{room.place}</p>
        </div>
      </header>

      {/* 장면 */}
      <div ref={wrap} className="relative mx-auto w-full max-w-md overflow-hidden shadow-[0_10px_30px_rgba(40,30,90,0.18)] sm:rounded-[28px]" style={{ aspectRatio: `${SCENE_W} / ${SCENE_H}`, maxHeight: "calc(100dvh - 236px)", maxWidth: `min(28rem, calc((100dvh - 236px) * ${SCENE_W / SCENE_H}))` }}>
        <svg viewBox={`0 0 ${SCENE_W} ${SCENE_H}`} className="absolute inset-0 h-full w-full" role="img" aria-label={`${b?.label ?? ""} 안, ${room.place}`}>
          <art.Art poke={poke} />
        </svg>

        {/* 인물: 내 펫(왼쪽)과 인사하는 사람(오른쪽) */}
        {scale > 0 && (
          <>
            {art.pet && hydrated && pet && (
              <Figure stand={art.pet} scale={scale}>
                <MyPet size={art.pet.size * scale} mood="happy" minStage={1} />
              </Figure>
            )}
            <Figure stand={art.host} scale={scale}>
              {who === "pet" ? (
                hydrated && pet ? <MyPet size={art.host.size * scale} mood="cheer" minStage={1} /> : null
              ) : (
                <Pet color={CHARACTERS[who].color} species={CHARACTERS[who].species} stage={3} look={castLook(who, localDateKey())} size={art.host.size * scale} mood="happy" />
              )}
            </Figure>
          </>
        )}

        {/* 누를 수 있는 물건 */}
        {room.spots.map((spot) => {
          const [x, y, w, h] = spot.box;
          const style = { left: pct(x, SCENE_W), top: pct(y, SCENE_H), width: pct(w, SCENE_W), height: pct(h, SCENE_H) };
          if (spot.kind === "go" && spot.href) {
            return (
              <Link
                key={spot.id}
                href={insideHref(spot.href, id)}
                onClick={() => go(spot)}
                aria-label={`${spot.label} 시작하기`}
                className={`absolute z-10 rounded-[22px] border-[3px] border-white/90 bg-yellow-200/10 focus-visible:outline-4 focus-visible:outline-amber-500 ${s.glow}`}
                style={style}
              >
                <span className={`font-display absolute -bottom-4 left-1/2 flex min-h-9 -translate-x-1/2 items-center gap-1 rounded-full bg-gradient-to-b from-amber-300 to-orange-400 px-3 text-base whitespace-nowrap text-white shadow-lg ${bigCount > 1 ? "" : "text-lg"}`}>
                  <span aria-hidden>{spot.emoji}</span>
                  {spot.label} ▶
                </span>
              </Link>
            );
          }
          return (
            <button key={spot.id} type="button" onClick={() => tapFun(spot)} aria-label={spot.label} className="absolute z-10 rounded-[18px] focus-visible:outline-4 focus-visible:outline-amber-500 active:bg-white/20" style={style}>
              <span aria-hidden className={`absolute -top-1 -right-1 grid size-6 place-items-center rounded-full bg-white/85 text-sm shadow ${s.pulseDot}`}>
                ✨
              </span>
            </button>
          );
        })}

        {/* 문이 열린다 */}
        <div aria-hidden className="pointer-events-none absolute inset-0 z-30 flex">
          <div className={`relative h-full w-1/2 border-r-4 border-black/10 ${s.doorL}`} style={{ background: `linear-gradient(90deg, ${b?.roof ?? "#FF8C7A"}, ${b?.wall ?? "#FFF4E0"})` }}>
            <span className="absolute top-1/2 right-3 size-4 rounded-full bg-amber-300 shadow" />
          </div>
          <div className={`relative h-full w-1/2 ${s.doorR}`} style={{ background: `linear-gradient(270deg, ${b?.roof ?? "#FF8C7A"}, ${b?.wall ?? "#FFF4E0"})` }}>
            <span className="absolute top-1/2 left-3 size-4 rounded-full bg-amber-300 shadow" />
          </div>
        </div>
      </div>

      {/* 아래: 인사·말풍선 */}
      <section className="z-20 mx-auto w-full max-w-md px-3 pt-3 pb-[max(16px,env(safe-area-inset-bottom))]" aria-live="polite">
        <div className="glass-strong relative flex items-center gap-2 rounded-[26px] p-3 pl-4 shadow-lg">
          <span aria-hidden className="absolute -top-2 right-16 size-5 rotate-45 rounded-sm bg-white" />
          <div className="min-w-0 flex-1">
            {who === "pet" ? <span className="font-display text-sm text-violet-600 break-keep">{hostName}</span> : <CastTag id={who} className="text-sm" />}
            <p className={`font-display mt-0.5 text-lg leading-snug min-[380px]:text-xl text-slate-700 ${s.keep}`}>{said}</p>
          </div>
          <SpeakButton text={said} who={who} />
        </div>
        <p className={`font-display mt-2 text-center text-base text-slate-500 [@media(max-height:720px)]:hidden ${s.keep}`}>✨ 반짝이는 물건을 눌러 봐!</p>
      </section>
    </main>
  );
}

/** 장면 좌표에 인물 세우기(누르는 데 방해되지 않게) */
function Figure({ stand, scale, children }: { stand: Stand; scale: number; children: React.ReactNode }) {
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute z-[5]"
      style={{ left: (stand.x - stand.size / 2) * scale, top: (stand.y - stand.size) * scale, width: stand.size * scale, height: stand.size * scale }}
    >
      {children}
    </div>
  );
}
