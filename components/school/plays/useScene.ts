import { useEffect, useRef, type RefObject } from "react";

/** 캔버스 한 장을 크기에 맞춰 매 프레임 그린다. 좌표는 CSS 픽셀 */
export function useScene(ref: RefObject<HTMLCanvasElement | null>, draw: (c: CanvasRenderingContext2D, w: number, h: number, dt: number, t: number) => void): void {
  const fn = useRef(draw);
  useEffect(() => {
    fn.current = draw;
  });
  useEffect(() => {
    const el = ref.current;
    const c = el?.getContext("2d");
    if (!el || !c) return;
    const k = Math.min(2, window.devicePixelRatio || 1);
    const fit = () => {
      el.width = Math.max(1, Math.round(el.clientWidth * k));
      el.height = Math.max(1, Math.round(el.clientHeight * k));
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    let last = performance.now();
    let raf = requestAnimationFrame(function loop(now: number) {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      c.setTransform(k, 0, 0, k, 0, 0);
      c.clearRect(0, 0, el.clientWidth, el.clientHeight);
      fn.current(c, el.clientWidth, el.clientHeight, dt, now / 1000);
      raf = requestAnimationFrame(loop);
    });
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [ref]);
}
/** 누른 자리(캔버스 안 CSS 픽셀) */
export function spotIn(e: React.PointerEvent<HTMLElement>): { x: number; y: number } {
  const r = e.currentTarget.getBoundingClientRect();
  return { x: e.clientX - r.left, y: e.clientY - r.top };
}
export function emojiAt(c: CanvasRenderingContext2D, e: string, x: number, y: number, size: number, turn = 0): void {
  c.save();
  c.translate(x, y);
  c.rotate(turn);
  c.font = `${size}px "Apple Color Emoji","Noto Color Emoji",sans-serif`;
  // 앞서 쓴 반투명 색이 그림 글자까지 옅게 만들지 않게
  c.fillStyle = "#000000";
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillText(e, 0, 0);
  c.restore();
}
export function ball(c: CanvasRenderingContext2D, x: number, y: number, r: number, fill: string, line?: string): void {
  c.beginPath();
  c.arc(x, y, Math.max(0.1, r), 0, Math.PI * 2);
  c.fillStyle = fill;
  c.fill();
  if (line) {
    c.strokeStyle = line;
    c.lineWidth = 3;
    c.stroke();
  }
}
export const CANVAS = "h-full w-full rounded-[30px] border-4 border-white bg-white/50 shadow-xl";
