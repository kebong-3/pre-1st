import ChecklistView from "@/components/parent/ChecklistView";

// 보호자 확인(덧셈)을 통과해야 그려지므로 즉시 이동 검사에서 뺀다
export const instant = false;

export default function ChecklistPage() {
  return <ChecklistView />;
}
