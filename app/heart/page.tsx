import type { Metadata } from "next";
import HeartHub from "@/components/feelings/HeartHub";

export const metadata: Metadata = { title: "마음 놀이터 | 내일은 1학년" };

export default function Page() {
  return <HeartHub />;
}
