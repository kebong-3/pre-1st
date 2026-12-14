import type { Metadata } from "next";
import RoomClient from "@/components/game/RoomClient";

export const metadata: Metadata = { title: "펫 방 | 내일은 1학년" };

export default function RoomPage() {
  return <RoomClient />;
}
