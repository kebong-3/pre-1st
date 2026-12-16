"use client";

import { useRef, useState } from "react";
import { makeBackup, parseBackup } from "@/lib/backup";
import { STAGES, stageFromXp } from "@/lib/pet";
import { useAppStore, type PersistedState } from "@/lib/store";

type Pending = { state: PersistedState; summary: string };

function summarize(s: PersistedState): string {
  const pet = s.pet ? `${s.pet.name}(${STAGES[stageFromXp(s.xp)].title})` : "펫 없음";
  const village = [
    s.garden.bloomed ? `해바라기 ${s.garden.bloomed}송이` : "",
    s.errand.total ? `부탁 ${s.errand.total}번` : "",
    s.starsFound.length ? `별자리 ${s.starsFound.length}개` : "",
    s.lettersRead.length ? `편지 ${s.lettersRead.length}통` : "",
  ].filter(Boolean);
  return [`${pet} · 별 ${s.progress.stars}개 · 해 본 이야기 ${s.progress.completedScenarioIds.length}개`, ...village].join(" · ");
}

/** 기록 저장·불러오기: 기기를 바꾸거나 브라우저를 정리하기 전에 파일로 옮긴다 */
export default function RecordBackup() {
  const fileRef = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<Pending | null>(null);
  const [note, setNote] = useState("");

  const current = (): PersistedState => {
    const { partialize } = useAppStore.persist.getOptions();
    return partialize!(useAppStore.getState()) as PersistedState;
  };

  const save = () => {
    const now = new Date();
    const blob = new Blob([makeBackup(current(), now.toISOString())], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `내일은1학년-기록-${now.toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setNote("기록 파일을 저장했어요. 다른 기기에서 '불러오기'로 이어서 할 수 있어요.");
  };

  const pick = async (file: File | undefined) => {
    if (!file) return;
    const r = parseBackup(await file.text());
    if (fileRef.current) fileRef.current.value = "";
    if (!r.ok) {
      setPending(null);
      setNote(r.reason);
      return;
    }
    setNote("");
    setPending({ state: r.state, summary: summarize(r.state) });
  };

  const apply = () => {
    if (!pending) return;
    useAppStore.setState({ ...pending.state, lastGain: null });
    setPending(null);
    setNote("불러온 기록으로 바꿨어요.");
  };

  return (
    <section className="rounded-2xl bg-white p-4 shadow-sm">
      <h2 className="text-lg font-bold">💾 기록 저장·불러오기</h2>
      <p className="mt-1 text-sm text-stone-600">기기를 바꾸거나 브라우저 기록을 지우기 전에 파일로 저장해 두세요. 파일은 이 기기에만 만들어지고 어디에도 보내지 않아요.</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" onClick={save} className="min-h-14 rounded-2xl bg-amber-300 px-5 text-lg font-bold">
          파일로 저장
        </button>
        <label className="inline-flex min-h-14 cursor-pointer items-center rounded-2xl bg-stone-100 px-5 text-lg font-bold">
          불러오기
          <input ref={fileRef} type="file" accept="application/json,.json" className="sr-only" onChange={(e) => pick(e.target.files?.[0])} />
        </label>
      </div>
      {pending && (
        <div className="mt-3 rounded-2xl bg-amber-50 p-3" role="alertdialog" aria-label="불러오기 확인">
          <p className="font-bold">지금 기록을 이 파일의 기록으로 바꿀까요?</p>
          <p className="mt-1 text-sm text-stone-600">{pending.summary}</p>
          <p className="mt-1 text-sm text-stone-600">지금 기록은 사라지니, 필요하면 먼저 &apos;파일로 저장&apos;을 눌러 주세요.</p>
          <div className="mt-2 flex gap-2">
            <button type="button" onClick={apply} className="min-h-14 rounded-2xl bg-amber-300 px-5 font-bold">
              바꾸기
            </button>
            <button type="button" onClick={() => setPending(null)} className="min-h-14 rounded-2xl bg-stone-100 px-5 font-bold">
              그만두기
            </button>
          </div>
        </div>
      )}
      {note && (
        <p className="mt-2 text-sm text-stone-700" role="status">
          {note}
        </p>
      )}
    </section>
  );
}
