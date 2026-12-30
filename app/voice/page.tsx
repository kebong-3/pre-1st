import type { Metadata } from "next";
import VoiceClient from "@/components/voice/VoiceClient";

export const metadata: Metadata = { title: "목소리 놀이 | 내일은 1학년" };

export default function Page() {
  return <VoiceClient />;
}
