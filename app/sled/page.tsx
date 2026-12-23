import type { Metadata } from "next";
import SledClient from "@/components/sled/SledClient";

export const metadata: Metadata = { title: "썰매 대소동 | 내일은 1학년" };

export default function SledPage() {
  return <SledClient />;
}
