"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { useHydrated } from "@/lib/store";

const GATE_KEY = "tfg-parent-gate";

/** 받아올림이 있는 두 자리 덧셈 — 아이가 우연히 맞히기 어렵게 */
function makeProblem() {
  const pick = (lo: number, hi: number) => lo + Math.floor(Math.random() * (hi - lo + 1));
  const au = pick(2, 9);
  const bu = pick(10 - au, 9); // 일의 자리 합이 10 이상
  return { a: pick(2, 7) * 10 + au, b: pick(1, 3) * 10 + bu };
}

function readGate() {
  try {
    return typeof window !== "undefined" && window.sessionStorage.getItem(GATE_KEY) === "1";
  } catch {
    return false;
  }
}

function writeGate(open: boolean) {
  try {
    if (open) window.sessionStorage.setItem(GATE_KEY, "1");
    else window.sessionStorage.removeItem(GATE_KEY);
  } catch {
    /* 저장이 막혀 있으면 이번 화면에서만 열린다 */
  }
}

function Gate({ onPass }: { onPass: () => void }) {
  // 하이드레이션 후에만 마운트되므로 랜덤 값이 서버와 어긋나지 않는다
  const [problem, setProblem] = useState(makeProblem);
  const [value, setValue] = useState("");
  const [wrong, setWrong] = useState(false);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (Number(value) === problem.a + problem.b) {
      onPass();
      return;
    }
    setWrong(true);
    setValue("");
    setProblem(makeProblem());
  };

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-6 p-6">
      <div className="text-center">
        <p className="text-5xl" aria-hidden>
          🔐
        </p>
        <h1 className="mt-2 text-3xl font-extrabold">보호자 확인</h1>
        <p className="mt-2 text-lg text-gray-600">보호자 메뉴는 어른만 들어갈 수 있어요. 아래 덧셈의 답을 입력해 주세요. 한 번 열면 브라우저를 닫을 때까지 다시 묻지 않아요.</p>
      </div>
      <form onSubmit={submit} className="flex flex-col gap-4 rounded-3xl bg-white p-6 shadow-sm">
        <label htmlFor="gate" className="text-center text-4xl font-bold tabular-nums">
          {problem.a} + {problem.b} = ?
        </label>
        <input
          id="gate"
          inputMode="numeric"
          pattern="[0-9]*"
          autoComplete="off"
          value={value}
          onChange={(e) => setValue(e.target.value.replace(/\D/g, "").slice(0, 3))}
          className="min-h-16 rounded-2xl border-2 border-amber-300 px-4 text-center text-3xl font-bold focus:border-amber-500 focus:outline-none"
          aria-describedby={wrong ? "gate-msg" : undefined}
        />
        {wrong && (
          <p id="gate-msg" className="text-center text-base text-gray-600" role="status">
            새 문제로 바뀌었어요. 다시 계산해 주세요.
          </p>
        )}
        <button type="submit" disabled={!value} className="min-h-16 rounded-2xl bg-amber-300 text-2xl font-bold disabled:opacity-50">
          확인
        </button>
      </form>
      <Link href="/" className="inline-flex min-h-14 items-center justify-center text-lg underline underline-offset-4">
        아이 화면으로 돌아가기
      </Link>
    </main>
  );
}

const NAV = [
  { href: "/parent", label: "홈" },
  { href: "/parent/report", label: "리포트" },
  { href: "/parent/checklist", label: "체크리스트" },
  { href: "/parent/profile", label: "아이 설정" },
];

export default function ParentShell({ children }: { children: ReactNode }) {
  const hydrated = useHydrated();
  const pathname = usePathname();
  // 같은 탭(세션) 안에서는 한 번 통과하면 유지된다. 탭을 닫으면 다시 잠긴다.
  const [unlocked, setUnlocked] = useState(readGate);
  const unlock = () => {
    writeGate(true);
    setUnlocked(true);
  };
  const lock = () => {
    writeGate(false);
    setUnlocked(false);
  };

  if (!hydrated) {
    return <main className="flex flex-1 items-center justify-center p-6 text-xl">불러오는 중…</main>;
  }
  if (!unlocked) return <Gate onPass={unlock} />;

  return (
    <div className="flex flex-1 flex-col bg-stone-50 text-[1.0625rem]">
      <header className="sticky top-0 z-10 border-b border-stone-200 bg-white/95 backdrop-blur print:hidden">
        <div className="mx-auto flex max-w-3xl flex-wrap items-center gap-2 px-4 py-2">
          <Link href="/" className="mr-auto inline-flex min-h-14 items-center gap-2 px-2 text-lg font-bold">
            <span aria-hidden>🎒</span> 내일은 1학년 · 보호자
          </Link>
          <nav className="flex flex-wrap gap-1" aria-label="보호자 메뉴">
            {NAV.map((n) => {
              const active = pathname === n.href;
              return (
                <Link
                  key={n.href}
                  href={n.href}
                  aria-current={active ? "page" : undefined}
                  className={`inline-flex min-h-14 items-center rounded-xl px-3 text-base font-semibold ${active ? "bg-amber-200" : "hover:bg-stone-100"}`}
                >
                  {n.label}
                </Link>
              );
            })}
            <button
              type="button"
              onClick={lock}
              className="inline-flex min-h-14 items-center rounded-xl px-3 text-base font-semibold text-stone-600 hover:bg-stone-100"
            >
              🔒 잠그기
            </button>
          </nav>
        </div>
      </header>
      <div className="mx-auto w-full max-w-3xl flex-1 p-4">{children}</div>
    </div>
  );
}
