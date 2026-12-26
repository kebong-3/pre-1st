import type { Metadata } from "next";
import WeekClient from "@/components/week/WeekClient";

export const metadata: Metadata = { title: "학교 한 주 | 내일은 1학년" };

export default function WeekPage() {
  return <WeekClient />;
}
