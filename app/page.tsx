import Link from "next/link";
import { BigButton, Speakable } from "@/components/ui";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center gap-8 p-6">
      <div className="flex flex-col items-center gap-3 text-center">
        <span className="text-8xl" aria-hidden>
          🎒
        </span>
        <h1 className="text-5xl font-extrabold tracking-tight">내일은 1학년</h1>
      </div>
      <Speakable
        text="학교에서 생기는 일을 미리 놀이로 해 보는 곳이야. 천천히, 편하게 골라 봐!"
        className="text-2xl leading-relaxed"
      />
      <div className="flex flex-col gap-4">
        <BigButton href="/play" color="bg-amber-300" className="min-h-20 justify-center text-3xl">
          <span aria-hidden>▶</span> 바로 시작하기
        </BigButton>
        <BigButton href="/quest" color="bg-sky-200" className="min-h-20 justify-center">
          <span aria-hidden>🔤</span> 한글·수·영어 놀이
        </BigButton>
      </div>
      <footer className="mt-4 flex flex-col items-center gap-3 text-center text-base text-gray-600">
        <p className="rounded-2xl bg-white/70 px-4 py-3">
          🔒 개인정보를 수집하지 않습니다. 이름·사진·학교명을 묻지 않고, 기록은 이 기기에만 저장돼요.
        </p>
        <Link href="/parent" className="inline-flex min-h-14 items-center px-4 underline underline-offset-4">
          보호자 메뉴
        </Link>
      </footer>
    </main>
  );
}
