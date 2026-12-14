import type { Metadata } from "next";
import BookClient from "@/components/feelings/BookClient";

export const metadata: Metadata = { title: "그림책 | 내일은 1학년" };

export default function Page() {
  return <BookClient />;
}
