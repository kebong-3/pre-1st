import type { Metadata } from "next";
import ParentShell from "@/components/parent/ParentShell";

export const metadata: Metadata = { title: "보호자 | 내일은 1학년" };

export default function ParentLayout({ children }: LayoutProps<"/parent">) {
  return <ParentShell>{children}</ParentShell>;
}
