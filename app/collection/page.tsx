import type { Metadata } from "next";
import CollectionClient from "@/components/game/CollectionClient";

export const metadata: Metadata = { title: "도감 | 내일은 1학년" };

export default function CollectionPage() {
  return <CollectionClient />;
}
