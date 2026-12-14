import type { Metadata } from "next";
import PlayClient from "@/components/play/PlayClient";

export const metadata: Metadata = { title: "학교 놀이 | 내일은 1학년" };

export default function PlayPage() {
  return <PlayClient />;
}
