import type { Metadata } from "next";
import DayClient from "@/components/day/DayClient";

export const metadata: Metadata = { title: "1학년의 하루 | 내일은 1학년" };

export default function DayPage() {
  return <DayClient />;
}
