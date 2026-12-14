import type { Metadata } from "next";
import RadioClient from "@/components/radio/RadioClient";

export const metadata: Metadata = { title: "펫 라디오 | 내일은 1학년" };

export default function Page() {
  return <RadioClient />;
}
