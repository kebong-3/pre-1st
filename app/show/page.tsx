import type { Metadata } from "next";
import PuppetClient from "@/components/puppet/PuppetClient";

export const metadata: Metadata = { title: "엉터리 인형극 | 내일은 1학년" };

export default function Page() {
  return <PuppetClient />;
}
