import type { Metadata } from "next";
import ClassroomClient from "@/components/classroom/ClassroomClient";

export const metadata: Metadata = { title: "자유 교실 | 내일은 1학년" };

export default function Page() {
  return <ClassroomClient />;
}
