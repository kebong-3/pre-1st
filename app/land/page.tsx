import type { Metadata } from "next";
import StationClient from "@/components/stage/StationClient";

export const metadata: Metadata = { title: "새싹 기차역 | 내일은 1학년" };

export default function StationPage() {
  return <StationClient />;
}
