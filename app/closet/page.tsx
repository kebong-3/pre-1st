import type { Metadata } from "next";
import ClosetClient from "@/components/classroom/ClosetClient";

export const metadata: Metadata = { title: "펫 꾸미기 | 내일은 1학년" };

export default function Page() {
  return <ClosetClient />;
}
