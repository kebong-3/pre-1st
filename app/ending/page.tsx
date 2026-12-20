import type { Metadata } from "next";
import EndingClient from "@/components/tale/EndingClient";

export const metadata: Metadata = { title: "엔딩 | 내일은 1학년" };

export default function EndingPage() {
  return <EndingClient />;
}
