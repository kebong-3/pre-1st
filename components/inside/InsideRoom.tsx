"use client";

/** 건물 안: 걸어 다니는 3D 방. 3D가 안 되는 기기에서는 예전 그림 방을 보여 준다 */
import { useSyncExternalStore } from "react";
import SchoolClient from "@/components/school/SchoolClient";
import StageClient from "@/components/stage/StageClient";
import type { InsideId } from "@/lib/inside";
import { roomStage } from "@/lib/stage-rooms";
import InsideClient from "./InsideClient";

let ok: boolean | null = null;
function has3D() {
  if (ok === null) {
    try {
      const c = document.createElement("canvas");
      ok = Boolean(c.getContext("webgl2"));
    } catch {
      ok = false;
    }
  }
  return ok;
}
const never = () => () => {};

export default function InsideRoom({ id }: { id: InsideId }) {
  const can = useSyncExternalStore(never, has3D, () => true);
  // 학교는 세 층짜리 건물이라 따로(계단·안내도·하루)
  if (can && id === "school") return <SchoolClient roam />;
  return can ? <StageClient key={id} st={roomStage(id)} land={false} /> : <InsideClient id={id} />;
}
