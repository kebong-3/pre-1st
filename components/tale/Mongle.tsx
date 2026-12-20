"use client";

/**
 * 몽글이(입학 전날 밤의 걱정 구름). 걱정을 하나 들어 줄 때마다 calm이 오른다:
 * 0 회색 먹구름(처진 눈썹, 눈물 한 방울) → 3 작고 하얀 솜구름(웃는 눈, 볼 터치).
 * 둥실둥실 떠 있다(움직임 줄이기면 멈춤).
 */

import { motion, useReducedMotion } from "motion/react";

const GREY = [154, 165, 177];
const WHITE = [255, 255, 255];

export default function Mongle({ calm = 0, size }: { calm?: number; size: number }) {
  const reduce = useReducedMotion();
  const k = Math.max(0, Math.min(3, calm)) / 3;
  const c = GREY.map((g, i) => Math.round(g + (WHITE[i] - g) * k));
  const fill = `rgb(${c.join(",")})`;
  const scale = 1 - k * 0.28;
  const happy = k >= 0.66;
  return (
    <motion.svg
      width={size}
      height={size}
      viewBox="0 0 200 200"
      role="img"
      aria-label={happy ? "하얀 솜구름 몽글이" : "회색 구름 몽글이"}
      animate={reduce ? undefined : { y: [0, -8, 0] }}
      transition={{ duration: 2.6, repeat: Infinity, ease: "easeInOut" }}
    >
      <g transform={`translate(100 108) scale(${scale}) translate(-100 -108)`}>
        {/* 몽글몽글 구름 몸 */}
        <g fill={fill} stroke="rgba(59,47,92,.18)" strokeWidth="4">
          <circle cx="62" cy="112" r="38" />
          <circle cx="100" cy="88" r="48" />
          <circle cx="140" cy="108" r="40" />
          <ellipse cx="100" cy="128" rx="70" ry="34" />
        </g>
        <ellipse cx="100" cy="128" rx="66" ry="30" fill={fill} />
        {/* 얼굴 */}
        {happy ? (
          <>
            <path d="M74 108 q8 -10 16 0" stroke="#3B2F5C" strokeWidth="5" fill="none" strokeLinecap="round" />
            <path d="M110 108 q8 -10 16 0" stroke="#3B2F5C" strokeWidth="5" fill="none" strokeLinecap="round" />
            <path d="M88 124 q12 12 24 0" stroke="#3B2F5C" strokeWidth="5" fill="none" strokeLinecap="round" />
            <circle cx="66" cy="124" r="8" fill="#FFB3C7" opacity=".8" />
            <circle cx="134" cy="124" r="8" fill="#FFB3C7" opacity=".8" />
          </>
        ) : (
          <>
            <path d="M70 102 l18 -7" stroke="#3B2F5C" strokeWidth="4" strokeLinecap="round" />
            <path d="M130 102 l-18 -7" stroke="#3B2F5C" strokeWidth="4" strokeLinecap="round" />
            <circle cx="82" cy="110" r="6" fill="#3B2F5C" />
            <circle cx="118" cy="110" r="6" fill="#3B2F5C" />
            <path d={k > 0.2 ? "M90 130 h20" : "M88 132 q12 -8 24 0"} stroke="#3B2F5C" strokeWidth="5" fill="none" strokeLinecap="round" />
            {k < 0.2 && <path d="M124 118 q4 8 0 12 q-4 -4 0 -12z" fill="#74C0FC" />}
          </>
        )}
      </g>
      {/* 다 풀리면 반짝 */}
      {happy && (
        <g fill="#FFE066">
          <path d="M34 50 l4 10 l10 4 l-10 4 l-4 10 l-4 -10 l-10 -4 l10 -4z" />
          <path d="M166 40 l3 7 l7 3 l-7 3 l-3 7 l-3 -7 l-7 -3 l7 -3z" />
        </g>
      )}
    </motion.svg>
  );
}
