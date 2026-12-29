import type { Metadata } from "next";
import TreeClient from "@/components/tree/TreeClient";

export const metadata: Metadata = { title: "손바닥 나무 | 내일은 1학년" };

export default function TreePage() {
  return <TreeClient />;
}
