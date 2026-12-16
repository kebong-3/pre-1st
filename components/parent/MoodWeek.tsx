import { lastDays } from "@/lib/pet";
import type { Mood, MoodEntry } from "@/lib/store";

const MOOD_ICON: Record<Mood, string> = { good: "😊", okay: "😐", worried: "😟" };

/** 최근 7일 기분: 아이 화면에는 보이지 않고 여기서만 */
export default function MoodWeek({ moods }: { moods: MoodEntry[] }) {
  const days = lastDays(7);
  const byDate = new Map(moods.map((m) => [m.date, m.mood]));
  const worried = days.filter((d) => byDate.get(d) === "worried").length;
  return (
    <section className="report-card rounded-2xl bg-white p-4 shadow-sm">
      <h2 className="text-lg font-bold">최근 7일 기분</h2>
      <ol className="mt-2 grid grid-cols-7 gap-1 text-center">
        {days.map((d) => (
          <li key={d} className="flex flex-col items-center rounded-xl bg-stone-50 py-1">
            <span className="text-xs text-stone-500">{Number(d.slice(8))}일</span>
            <span className="text-2xl" role="img" aria-label={byDate.get(d) ?? "기록 없음"}>
              {byDate.has(d) ? MOOD_ICON[byDate.get(d)!] : "·"}
            </span>
          </li>
        ))}
      </ol>
      <p className="mt-2 text-sm text-stone-600">
        {worried > 0
          ? "\"걱정돼요\"를 고른 날이 있어요. 캐묻기보다 \"오늘 어떤 순간이 제일 괜찮았어?\"처럼 편한 질문으로 이야기를 열어 주세요."
          : "기분 기록은 아이 화면에는 보이지 않아요. 대화의 실마리로만 써 주세요."}
      </p>
    </section>
  );
}

