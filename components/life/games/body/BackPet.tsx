"use client";

import { PALETTES } from "@/lib/pet";
import { useAppStore } from "@/lib/store";
import { Bob, Face } from "./parts";

/**
 * 뒷모습 내 펫(옷은 늘 입은 채). (x, y)는 발밑 가운데.
 * 셔츠에는 병아리 얼굴이 있어서, 바지를 너무 내리려 하면 깜짝 놀라 날개로 바지를 붙잡는다.
 */
export default function BackPet({ x, y, k = 1, grab = false, humming = false, mood = "smile" }: { x: number; y: number; k?: number; grab?: boolean; humming?: boolean; mood?: "smile" | "wow" | "giggle" | "sleepy" }) {
  const pet = useAppStore((st) => st.pet);
  const p = PALETTES[pet?.color ?? "mint"];
  const sp = pet?.species ?? "cat";
  const ear =
    sp === "bunny" ? (
      <path d="M-34 -222q-16 -70 6 -72q20 4 12 70ZM34 -222q16 -70 -6 -72q-20 4 -12 70Z" />
    ) : sp === "cat" || sp === "tiger" || (sp as string) === "fox" ? (
      <path d="M-48 -212L-46 -262L-12 -240ZM48 -212L46 -262L12 -240Z" strokeLinejoin="round" />
    ) : (
      <>
        <circle cx={-38} cy={-232} r={18} />
        <circle cx={38} cy={-232} r={18} />
      </>
    );
  return (
    <g transform={`translate(${x} ${y}) scale(${k})`} pointerEvents="none">
      <ellipse cx={0} cy={0} rx={62} ry={9} fill="#0002" />
      {/* 신발·바지 */}
      <rect x={-42} y={-16} width={36} height={17} rx={8} fill="#FF8787" />
      <rect x={6} y={-16} width={36} height={17} rx={8} fill="#FF8787" />
      <path d="M-46 -92H46L42 -12H6L0 -48L-6 -12H-42Z" fill="#4C6EF5" stroke="#364FC7" strokeWidth={3} strokeLinejoin="round" />
      <path d="M-34 -64h22v18h-22ZM12 -64h22v18h-22Z" fill="none" stroke="#91A7FF" strokeWidth={2.5} strokeDasharray="4 3" />
      {/* 팔 */}
      <path d="M-50 -140Q-74 -116 -58 -96M50 -140Q74 -116 58 -96" stroke={p.dark} strokeWidth={24} fill="none" strokeLinecap="round" />
      <path d="M-50 -140Q-74 -116 -58 -96M50 -140Q74 -116 58 -96" stroke={p.base} strokeWidth={18} fill="none" strokeLinecap="round" />
      {/* 셔츠 */}
      <path d="M-44 -160Q0 -174 44 -160Q58 -120 52 -80Q0 -70 -52 -80Q-58 -120 -44 -160Z" fill="#FFE066" stroke="#F2B705" strokeWidth={3} />
      {/* 머리(뒤통수) */}
      <Bob rotate={humming ? 5 : 1.2} dur={humming ? 0.8 : 2.4} origin={[0, -165]}>
        <g fill={p.base} stroke={p.dark} strokeWidth={4}>
          {ear}
          <circle cx={0} cy={-200} r={52} />
        </g>
        <path d="M-10 -246q4 -14 10 0q8 -12 12 2" stroke={p.dark} strokeWidth={4} fill="none" strokeLinecap="round" />
      </Bob>
      {/* 셔츠 병아리 */}
      <Face x={0} y={-124} k={1.15} mood={grab ? "wow" : mood} ink="#5C3D00" />
      <path d="M-5 -118L0 -110L5 -118Z" fill="#FF922B" />
      {grab ? (
        <Bob x={2} dur={0.2}>
          <path d="M-46 -100q-14 26 6 26M46 -100q14 26 -6 26" stroke="#FFC107" strokeWidth={15} fill="none" strokeLinecap="round" />
          <path d="M-44 -74l10 2M44 -74l-10 2" stroke="#FF922B" strokeWidth={6} strokeLinecap="round" />
        </Bob>
      ) : (
        <path d="M-42 -126q-10 12 2 20M42 -126q10 12 -2 20" stroke="#FFC107" strokeWidth={9} fill="none" strokeLinecap="round" />
      )}
    </g>
  );
}
