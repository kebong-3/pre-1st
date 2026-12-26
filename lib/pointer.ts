/**
 * 손가락 하나를 끝까지 따라가기.
 * 누른 그림이 도중에 사라지거나 다시 그려져도 신호를 놓치지 않게, 요소가 아니라 창(window)에서 받는다.
 * 끄는 동안에는 브라우저의 스크롤·길게 누르기 메뉴가 손가락을 빼앗지 못하게 막는다.
 */
export type Point = { clientX: number; clientY: number };

export function trackPointer(id: number, on: { move: (p: Point) => void; up: (p: Point) => void; cancel: () => void }): () => void {
  const move = (e: PointerEvent) => {
    if (e.pointerId === id) on.move(e);
  };
  const up = (e: PointerEvent) => {
    if (e.pointerId !== id) return;
    stop();
    on.up(e);
  };
  const lost = () => {
    stop();
    on.cancel();
  };
  const cancel = (e: PointerEvent) => {
    if (e.pointerId === id) lost();
  };
  const hidden = () => {
    if (document.visibilityState === "hidden") lost();
  };
  const block = (e: Event) => {
    if (e.cancelable) e.preventDefault();
  };
  function stop() {
    window.removeEventListener("pointermove", move);
    window.removeEventListener("pointerup", up);
    window.removeEventListener("pointercancel", cancel);
    window.removeEventListener("touchmove", block);
    window.removeEventListener("contextmenu", block);
    document.removeEventListener("visibilitychange", hidden);
  }
  window.addEventListener("pointermove", move);
  window.addEventListener("pointerup", up);
  window.addEventListener("pointercancel", cancel);
  window.addEventListener("touchmove", block, { passive: false });
  window.addEventListener("contextmenu", block);
  document.addEventListener("visibilitychange", hidden);
  return stop;
}

/** 한 방향 밀기: 얼마나 밀었나(반대로 밀면 음수) */
export type SwipeDir = "left" | "right" | "up" | "down";
export const swipeAmount = (dir: SwipeDir, length: number, d: { dx: number; dy: number }) => (dir === "left" ? -d.dx : dir === "right" ? d.dx : dir === "up" ? -d.dy : d.dy) / length;
/** 미는 중에 이만큼이면 바로 성공, 손을 뗐을 때는 이만큼이면 성공 */
export const SWIPE_NOW = 0.85;
export const SWIPE_END = 0.4;
