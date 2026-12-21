/** 등장인물 이름 + 역할 꼬리표: 「보리 선생님 · 담임 선생님」 */
import { CHARACTERS, type CastId } from "@/lib/cast";

export default function CastTag({ id, className = "", tone = "violet" }: { id: CastId; className?: string; tone?: "violet" | "amber" | "white" }) {
  const c = CHARACTERS[id];
  const color = tone === "amber" ? "text-amber-700" : tone === "white" ? "text-white" : "text-violet-600";
  return (
    <span className={`font-display inline-flex flex-wrap items-baseline gap-x-1 break-keep ${color} ${className}`}>
      <span>{c.name}</span>
      <span className="text-[0.8em] opacity-80">· {c.tag}</span>
    </span>
  );
}
