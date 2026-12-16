"use client";

import { useState } from "react";
import { useAppStore } from "@/lib/store";
import { suggestEntry } from "@/lib/countdown";
import { localDateKey } from "@/lib/pet";
import { DEFAULT_PROFILE, ENUM_LABELS, ENUM_OPTIONS, SELF_CARE_LABELS, SOCIAL_LABELS } from "@/lib/profile";
import type { OptionProfile } from "@/lib/schema";

type EnumKey = keyof typeof ENUM_OPTIONS;

export default function ProfileForm() {
  const saved = useAppStore((s) => s.profile);
  const setProfile = useAppStore((s) => s.setProfile);
  const [draft, setDraft] = useState<OptionProfile>(saved ?? DEFAULT_PROFILE);
  const [status, setStatus] = useState<"idle" | "saved">("idle");
  const savedEntry = useAppStore((s) => s.entryDate);
  const setEntryDate = useAppStore((s) => s.setEntryDate);
  const [entry, setEntry] = useState<string>(savedEntry ?? "");

  const update = (next: OptionProfile) => {
    setDraft(next);
    setStatus("idle");
  };

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    setProfile(draft);
    setEntryDate(entry || null);
    setStatus("saved");
  };

  return (
    <form onSubmit={save} className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-extrabold">아이 설정</h1>
        <p className="mt-1 text-stone-600">
          1분이면 끝나요. 설정에 맞춰 아이 놀이 이야기와 체크리스트가 달라져요. 이름·학교 같은 정보는 묻지 않아요.
        </p>
      </div>

      {(Object.keys(ENUM_OPTIONS) as EnumKey[]).map((key) => (
        <fieldset key={key} className="rounded-2xl bg-white p-4 shadow-sm">
          <legend className="px-1 text-lg font-bold">{ENUM_LABELS[key]}</legend>
          <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {ENUM_OPTIONS[key].map((opt) => {
              const checked = draft[key] === opt.value;
              return (
                <label
                  key={opt.value}
                  className={`flex min-h-14 cursor-pointer items-center justify-center rounded-xl border-2 px-2 text-center font-semibold has-focus-visible:outline-4 has-focus-visible:outline-amber-500 ${
                    checked ? "border-amber-500 bg-amber-100" : "border-stone-200 bg-white"
                  }`}
                >
                  <input
                    type="radio"
                    name={key}
                    value={opt.value}
                    checked={checked}
                    onChange={() => update({ ...draft, [key]: opt.value } as OptionProfile)}
                    className="sr-only"
                  />
                  {opt.label}
                </label>
              );
            })}
          </div>
        </fieldset>
      ))}

      <fieldset className="rounded-2xl bg-white p-4 shadow-sm">
        <legend className="px-1 text-lg font-bold">지금 혼자 할 수 있는 것</legend>
        <div className="mt-2 flex flex-col gap-2">
          {(Object.keys(SELF_CARE_LABELS) as (keyof OptionProfile["selfCare"])[]).map((k) => (
            <Toggle
              key={k}
              label={SELF_CARE_LABELS[k]}
              checked={draft.selfCare[k]}
              onChange={(v) => update({ ...draft, selfCare: { ...draft.selfCare, [k]: v } })}
            />
          ))}
        </div>
      </fieldset>

      <fieldset className="rounded-2xl bg-white p-4 shadow-sm">
        <legend className="px-1 text-lg font-bold">아이 성향</legend>
        <div className="mt-2 flex flex-col gap-2">
          {(Object.keys(SOCIAL_LABELS) as (keyof OptionProfile["social"])[]).map((k) => (
            <Toggle
              key={k}
              label={SOCIAL_LABELS[k]}
              checked={draft.social[k]}
              onChange={(v) => update({ ...draft, social: { ...draft.social, [k]: v } })}
            />
          ))}
        </div>
      </fieldset>

      <fieldset className="rounded-2xl bg-white p-4 shadow-sm">
        <legend className="px-1 text-lg font-bold">입학일 (선택)</legend>
        <p className="text-stone-600">고르면 펫 방에 &ldquo;입학까지 N밤&rdquo;이 나와요. 아이와 밤마다 스티커를 붙이며 기다려요. 비워 두면 나오지 않아요.</p>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <input
            type="date"
            value={entry}
            onChange={(e) => {
              setEntry(e.target.value);
              setStatus("idle");
            }}
            aria-label="입학일"
            className="min-h-14 rounded-xl border-2 border-stone-200 px-3 text-lg"
          />
          {!entry && (
            <button
              type="button"
              onClick={() => {
                setEntry(suggestEntry(localDateKey()));
                setStatus("idle");
              }}
              className="min-h-14 rounded-xl bg-amber-100 px-4 font-semibold"
            >
              3월 2일로 넣기
            </button>
          )}
          {entry && (
            <button
              type="button"
              onClick={() => {
                setEntry("");
                setStatus("idle");
              }}
              className="min-h-14 rounded-xl bg-stone-100 px-4 font-semibold"
            >
              비우기
            </button>
          )}
        </div>
      </fieldset>

      <div className="sticky bottom-0 -mx-4 flex items-center gap-3 border-t border-stone-200 bg-stone-50/95 p-4">
        <button type="submit" className="min-h-14 flex-1 rounded-2xl bg-amber-300 text-xl font-bold">
          저장하기
        </button>
        <p className="min-w-32 text-stone-600" role="status">
          {status === "saved" ? "✅ 저장했어요" : saved ? "" : "아직 저장 전"}
        </p>
      </div>
    </form>
  );
}

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex min-h-14 cursor-pointer items-center justify-between gap-3 rounded-xl border-2 border-stone-200 px-4 has-focus-visible:outline-4 has-focus-visible:outline-amber-500">
      <span className="font-medium">{label}</span>
      <input type="checkbox" role="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} className="peer sr-only" />
      <span
        aria-hidden
        className="relative h-8 w-14 shrink-0 rounded-full bg-stone-300 transition peer-checked:bg-amber-400 after:absolute after:top-1 after:left-1 after:size-6 after:rounded-full after:bg-white after:transition peer-checked:after:translate-x-6"
      />
    </label>
  );
}
