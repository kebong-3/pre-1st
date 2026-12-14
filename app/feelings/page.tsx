import type { Metadata } from "next";
import FeelingsClient from "@/components/feelings/FeelingsClient";

export const metadata: Metadata = { title: "마음 카드 | 내일은 1학년" };

export default function Page() {
  return <FeelingsClient />;
}
