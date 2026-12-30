import Link from "next/link";
import ParentPetCard from "@/components/parent/ParentPetCard";
import ParentStoryCard from "@/components/parent/ParentStoryCard";
import RecordBackup from "@/components/parent/RecordBackup";
import VoiceCard from "@/components/parent/VoiceCard";

// 보호자 확인(덧셈)을 통과해야 그려지므로 즉시 이동 검사에서 뺀다
export const instant = false;

const MENU = [
  { href: "/parent/report", emoji: "📋", title: "리포트", desc: "오늘·이번 주 해 본 것, 기분 흐름, 대화 질문과 다음 주 준비" },
  { href: "/parent/checklist", emoji: "✅", title: "입학 준비 체크리스트", desc: "시기별로 하나씩, 인쇄도 할 수 있어요" },
  { href: "/parent/profile", emoji: "⚙️", title: "아이 설정", desc: "등하교·방과 후·생활 자립 정도를 1분 만에" },
];

export default function ParentHome() {
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-extrabold">보호자 메뉴</h1>
      <p className="text-stone-600">
        완벽하게 준비하지 않아도 괜찮아요. 아이가 학교를 편하고 자신 있게 느끼도록 작은 것부터 함께해요.
      </p>
      <ParentPetCard />
      <ParentStoryCard />
      <ul className="grid gap-3 sm:grid-cols-3">
        {MENU.map((m) => (
          <li key={m.href}>
            <Link href={m.href} className="flex h-full min-h-28 flex-col gap-1 rounded-2xl bg-white p-4 shadow-sm hover:bg-amber-50">
              <span className="text-3xl" aria-hidden>
                {m.emoji}
              </span>
              <span className="text-lg font-bold">{m.title}</span>
              <span className="text-sm text-stone-600">{m.desc}</span>
            </Link>
          </li>
        ))}
      </ul>
      <VoiceCard />
      <RecordBackup />
      <p className="rounded-2xl bg-white p-4 text-sm text-stone-600 shadow-sm">
        🔒 이 앱은 개인정보를 수집하지 않아요. 모든 기록은 이 기기의 브라우저(localStorage)에만 저장되고, 서버로 보내지 않아요.
      </p>
    </div>
  );
}
