import type { Metadata } from "next";
import QuestClient from "@/components/quest/QuestClient";

export const metadata: Metadata = { title: "한글·수·영어 놀이 | 내일은 1학년" };

export default function QuestPage() {
  return <QuestClient />;
}
