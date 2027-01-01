import type { Metadata } from "next";
import SchoolClient from "@/components/school/SchoolClient";

export const metadata: Metadata = { title: "학교의 하루 | 내일은 1학년" };

export default function SchoolPage() {
  return <SchoolClient />;
}
