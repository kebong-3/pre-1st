"use client";

import { useState } from "react";
import { HAND_GAMES, LIFE_GAMES } from "@/lib/life";
import { HEAR_GAMES } from "@/lib/life-hear";
import { SAY_GAMES } from "@/lib/life-say";
import { treeReport } from "@/lib/palm-tree";
import { localDateKey } from "@/lib/pet";
import { storyPos } from "@/lib/story";
import { useAppStore, useHydrated } from "@/lib/store";
import { nextTale, TALE } from "@/lib/tale";

const PART2 = TALE.filter((c) => c.part === 2);
import { useTaleOpen } from "@/components/village/taleState";

/** 보호자용: 이야기 진행·지금 장의 집에서 해 보기 팁·생활 놀이별 실전 연습 팁(비교·평가 없음) */
export default function ParentStoryCard() {
  const hydrated = useHydrated();
  const chapterDone = useAppStore((s) => s.chapterDone);
  const storyStep = useAppStore((s) => s.storyStep);
  const lifeDone = useAppStore((s) => s.lifeDone);
  const taleDone = useAppStore((s) => s.taleDone);
  const taleOpen = useTaleOpen();
  const [open, setOpen] = useState(false);
  const [leafList, setLeafList] = useState(false);
  const [sayList, setSayList] = useState(false);
  const [hearList, setHearList] = useState(false);
  const [taleList, setTaleList] = useState(false);
  if (!hydrated) return null;
  const tale = taleOpen ? nextTale(taleDone) : null;
  const pos = storyPos(chapterDone, storyStep);
  const tree = treeReport(lifeDone, Number(localDateKey().slice(-2)));
  const tried = LIFE_GAMES.filter((g) => (lifeDone[g.id] ?? 0) > 0);

  return (
    <section className="rounded-2xl bg-white p-4 shadow-sm">
      <h2 className="text-lg font-bold">🌱 새싹 탐험 이야기</h2>
      <p className="mt-1 text-base text-stone-600">
        아이는 수줍은 병아리 친구 &lsquo;포포&rsquo;에게 학교생활을 알려 주는 역할을 해요. 게임을 잘하는 것이 목표가 아니라, 학교에서 서툴러도 &ldquo;선생님께 말하면 돼&rdquo;를 아는 것으로 충분해요.
        &ldquo;포포에게 어떻게 알려 줬어?&rdquo; 하고 물어봐 주세요.
      </p>
      <div className="mt-3 flex items-center gap-1 text-xl" role="img" aria-label={`새싹 잎 8장 중 ${pos.leaves}장`}>
        {Array.from({ length: 8 }, (_, i) => (
          <span key={i} className={i < pos.leaves ? "" : "opacity-25 grayscale"} aria-hidden>
            🌱
          </span>
        ))}
        <span className="ml-2 text-base text-stone-600">{pos.chapter ? `지금 ${pos.chapter.no}장 「${pos.chapter.title}」` : "이야기를 모두 마쳤어요 🌸"}</span>
      </div>
      {pos.chapter && (
        <p className="mt-2 rounded-xl bg-amber-50 p-3 text-base leading-relaxed text-stone-700">
          <b>집에서 해 보기</b> · {pos.chapter.parentTip}
        </p>
      )}
      {taleOpen && (
        <div className="mt-3 rounded-xl bg-orange-50 p-3 text-base leading-relaxed text-stone-700">
          <p>
            <b>🐯 2부 「배고픈 호떡이와 열두 그릇 떡국」</b> · 몰래 먹던 아기 호랑이가 허락 구하기·사과·아플 때 말하기·나누기·고마워 표현을 배우는 이야기예요.{" "}
            {tale && tale.part === 2 ? `지금 ${tale.no}장 「${tale.title}」` : "2부를 모두 마쳤어요. 꿈 숲 섬 놀이터가 열렸어요 🌳"}
          </p>
          {tale && tale.part === 3 && (
            <p className="mt-1">
              <b>⭐ 3부 「빨간 실과 별빛 기차」</b> · 입학식까지 남은 밤을 기다리며 걱정을 말하고, 입학식 아침을 미리 겪어 보는 이야기예요. 지금 {tale.no}장 「{tale.title}」
            </p>
          )}
          {tale && (
            <p className="mt-1">
              <b>집에서 해 보기</b> · {tale.parentTip}
            </p>
          )}
          <button type="button" onClick={() => setTaleList(!taleList)} className="mt-2 min-h-12 w-full rounded-xl bg-white px-3 text-left text-base font-bold text-stone-700" aria-expanded={taleList}>
            2부 6장 주제 · 집에서 해 보기 {taleList ? "▲" : "▼"}
          </button>
          {taleList && (
            <ul className="mt-2 flex flex-col gap-2">
              {PART2.map((c) => (
                <li key={c.id} className="rounded-xl border border-orange-200 bg-white p-3">
                  <b>
                    {c.emoji} {c.no}장 {c.title}
                  </b>{" "}
                  — {c.parentTip}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
      {tried.length > 0 && <p className="mt-2 text-base text-stone-600">게임에서 연습해 본 것: {tried.map((g) => `${g.emoji} ${g.title}`).join(", ")}</p>}
      <div className="mt-3 rounded-xl bg-lime-50 p-3 text-base leading-relaxed text-stone-700">
        <p>
          <b>🌳 학교 둘째 주 「손바닥 나무」</b> · 무엇이든 대신 해 주던 다해 도깨비가 옆에서 기다리는 법을 배우는 이야기예요. 아이가 제 손으로 해 본 일마다 잎이 한 장 돋아요.
        </p>
        {tree.tried.length > 0 && <p className="mt-2">손으로 해 본 것: {tree.tried.map((g) => `${g.emoji} ${g.title}`).join(", ")}</p>}
        {tree.home && (
          <p className="mt-2">
            <b>집에서 해 볼 한 가지</b> · {tree.home.emoji} {tree.home.parentTip}
          </p>
        )}
        <button type="button" onClick={() => setLeafList(!leafList)} className="mt-2 min-h-14 w-full rounded-xl bg-white px-3 text-left text-base font-bold text-stone-700" aria-expanded={leafList}>
          손놀이마다 집에서 진짜로 해 보기 {leafList ? "▲" : "▼"}
        </button>
        {leafList && (
          <ul className="mt-2 flex flex-col gap-2">
            {HAND_GAMES.map((g) => (
              <li key={g.id} className="rounded-xl border border-lime-200 bg-white p-3">
                <b>
                  {g.emoji} {g.title}
                </b>{" "}
                — {g.parentTip}
                {g.vary && <span className="mt-1 block text-stone-500">※ {g.vary}</span>}
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className="mt-3 rounded-xl bg-sky-50 p-3 text-base leading-relaxed text-stone-700">
        <p>
          <b>🎈 학교 셋째 주 「꿀꺽 삼킨 말」</b> · 하고 싶은 말을 삼키면 배가 풍선처럼 부풀어 둥둥 떠요. 말을 꺼내면 뿌우웅 내려앉지요. 학교에서 자주 삼키게 되는 다섯 마디를 이야기로 먼저 꺼내 봐요.
        </p>
        <button type="button" onClick={() => setSayList(!sayList)} className="mt-2 min-h-14 w-full rounded-xl bg-white px-3 text-left text-base font-bold text-stone-700" aria-expanded={sayList}>
          다섯 마디, 집에서 꺼내 보기 {sayList ? "▲" : "▼"}
        </button>
        {sayList && (
          <ul className="mt-2 flex flex-col gap-2">
            {SAY_GAMES.map((g) => (
              <li key={g.id} className="rounded-xl border border-sky-200 bg-white p-3">
                <b>
                  {g.emoji} {g.title}
                </b>{" "}
                — {g.parentTip}
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className="mt-3 rounded-xl bg-rose-50 p-3 text-base leading-relaxed text-stone-700">
        <p>
          <b>👂 학교 넷째 주 「산책 나간 귀」</b> · 듣다 만 귀가 심심해서 산책을 나가고, ‘가위’가 ‘거위’로 들려요. 엉뚱하게 들려도 다 같이 웃고, 끝까지 듣기·다시 묻기를 놀이로 해 봐요.
        </p>
        <button type="button" onClick={() => setHearList(!hearList)} className="mt-2 min-h-14 w-full rounded-xl bg-white px-3 text-left text-base font-bold text-stone-700" aria-expanded={hearList}>
          듣기 놀이 다섯, 집에서 해 보기 {hearList ? "▲" : "▼"}
        </button>
        {hearList && (
          <ul className="mt-2 flex flex-col gap-2">
            {HEAR_GAMES.map((g) => (
              <li key={g.id} className="rounded-xl border border-rose-200 bg-white p-3">
                <b>
                  {g.emoji} {g.title}
                </b>{" "}
                — {g.parentTip}
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className="mt-3 rounded-xl bg-violet-50 p-3 text-base leading-relaxed text-stone-700">
        <p>
          <b>🌈 토요일 「무지개 잔치」</b> · 네 주 동안 모은 별(처음 해 본 마음)·잎(내 손으로 해낸 것)·풍선(꺼낸 말)·방울(끝까지 들은 말)이 한자리에 모여요. 저녁에 가족이 하나씩 나눠 보세요. 어른도 하나씩이요.
        </p>
      </div>
      <button type="button" onClick={() => setOpen(!open)} className="mt-3 min-h-12 w-full rounded-xl bg-stone-100 px-3 text-left text-base font-bold text-stone-700" aria-expanded={open}>
        생활 놀이 8가지 · 집에서 진짜로 연습하는 법 {open ? "▲" : "▼"}
      </button>
      {open && (
        <ul className="mt-2 flex flex-col gap-2">
          {LIFE_GAMES.map((g) => (
            <li key={g.id} className="rounded-xl border border-stone-200 p-3 text-base leading-relaxed text-stone-700">
              <b>
                {g.emoji} {g.title}
              </b>{" "}
              — {g.parentTip}
              {g.vary && <span className="mt-1 block text-stone-500">※ {g.vary}</span>}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
