"use client";

import { landStage, type LandId } from "@/lib/stage-lands";
import StageClient from "./StageClient";

export default function LandClient({ id }: { id: LandId }) {
  return <StageClient key={id} st={landStage(id)} land />;
}
