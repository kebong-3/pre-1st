"use client";

import { useEffect, useRef, useState } from "react";
import { BigButton } from "@/components/ui";

/** 따라 쓴 길이가 이만큼(캔버스 크기 대비) 넘으면 "다 썼어" 버튼이 켜진다 */
const ENOUGH = 0.7;

/**
 * 손가락 따라쓰기. 정답 판정은 하지 않는다: 충분히 그으면 반짝임.
 * 터치 대상: 캔버스, 지우기, 다 썼어(3개).
 */
export default function TraceCanvas({ glyph, done, onDone }: { glyph: string; done: boolean; onDone: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  /** 지금 긋고 있는 손가락 하나만 따라간다(다른 손가락은 무시) */
  const drawing = useRef<{ x: number; y: number; id: number } | null>(null);
  const [length, setLength] = useState(0);
  const [size, setSize] = useState(280);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const w = wrapRef.current?.clientWidth ?? 280;
    setSize(Math.min(320, w));
  }, []);

  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    const dpr = window.devicePixelRatio || 1;
    c.width = size * dpr;
    c.height = size * dpr;
    const ctx = c.getContext("2d");
    ctx?.scale(dpr, dpr);
  }, [size]);

  const pos = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  const onDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (done || drawing.current) return;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // 일부 브라우저·합성 이벤트에서는 캡처 불가: 그려지는 데는 문제없음
    }
    drawing.current = { ...pos(e), id: e.pointerId };
  };
  const onMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawing.current || e.pointerId !== drawing.current.id) return;
    const ctx = canvasRef.current?.getContext("2d");
    const p = pos(e);
    if (ctx) {
      ctx.strokeStyle = "#8b5cf6";
      ctx.lineWidth = 14;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.beginPath();
      ctx.moveTo(drawing.current.x, drawing.current.y);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
    }
    const d = Math.hypot(p.x - drawing.current.x, p.y - drawing.current.y);
    setLength((l) => l + d);
    drawing.current = { ...p, id: e.pointerId };
  };
  const onUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (drawing.current && e.pointerId === drawing.current.id) drawing.current = null;
  };

  const clear = () => {
    const c = canvasRef.current;
    c?.getContext("2d")?.clearRect(0, 0, c.width, c.height);
    setLength(0);
  };

  const enough = length >= size * ENOUGH;
  const fontSize = glyph.length > 2 ? size * 0.32 : glyph.length === 2 ? size * 0.45 : size * 0.7;

  return (
    <div className="flex flex-col gap-3">
      <div ref={wrapRef} className="flex justify-center">
        <div className={`relative rounded-[28px] bg-white shadow-inner ring-4 ${done ? "ring-amber-300" : "ring-violet-100"}`} style={{ width: size, height: size }}>
          <span
            className="font-display pointer-events-none absolute inset-0 grid select-none place-items-center text-slate-200"
            style={{ fontSize, lineHeight: 1 }}
            aria-hidden
          >
            {glyph}
          </span>
          <canvas
            ref={canvasRef}
            className="absolute inset-0 touch-none rounded-[28px]"
            style={{ width: size, height: size }}
            onPointerDown={onDown}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={onUp}
            aria-label={`${glyph} 따라 쓰는 곳`}
          />
          {done && <span className="star-pop absolute -top-4 -right-3 text-5xl" aria-hidden>✨</span>}
        </div>
      </div>
      {!done && (
        <div className="grid grid-cols-2 gap-3">
          <BigButton onClick={clear} className="justify-center text-xl">
            🧽 지우기
          </BigButton>
          <BigButton color={enough ? "bg-amber-300" : "bg-white"} disabled={!enough} onClick={onDone} className="justify-center text-xl">
            {enough ? "다 썼어! ✨" : "끝까지 써 봐"}
          </BigButton>
        </div>
      )}
    </div>
  );
}
