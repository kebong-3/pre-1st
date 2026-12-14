import type { Metadata } from "next";
import NotebookClient from "@/components/notebook/NotebookClient";

export const metadata: Metadata = { title: "탐험 수첩 | 내일은 1학년" };

export default function NotebookPage() {
  return <NotebookClient />;
}
