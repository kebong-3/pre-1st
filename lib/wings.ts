/**
 * 바람의 날개 신발: 먼 길을 눈 깜짝할 새 가는 까닭.
 * 처음 "가기"를 누르면 바람이 신발을 선물한다. 그다음부터 먼 길을 갈 때마다
 * 숨을 모으고(마법진) → 날개가 펼쳐지고 → 빛 꼬리를 끌며 달리고 → 깃털을 흩날리며 내려선다.
 * 여기에는 그리기와 상관없는 규칙만 둔다.
 */
export const WINGS_KEY = "wings";

/** 숨 모으는 시간(ms). 움직임을 줄인 기기에서는 짧게 */
export const CHARGE_MS = 760;
export const CHARGE_CALM_MS = 220;
/** 도착한 뒤 남는 효과 */
export const LAND_MS = 900;

/** 이 길에 날개를 쓸지: 단추로 가는 길은 조금만 멀어도, 땅을 톡 한 길은 아주 멀 때만 */
export const wingTrip = (len: number, quick: boolean): boolean => len > (quick ? 8 : 30);

/** 신발이 아직 없을 때의 빠르기: 까닭 없이 빨라지지 않게 총총걸음까지만 */
export const noWingSpeed = (speed: number, walk: number): number => Math.min(speed, walk * 1.5);

export type WingPhase = "rest" | "charge" | "dash" | "land";
export type WingView = { phase: WingPhase; /** 그 단계가 얼마나 지났는지 0~1(dash는 달린 초) */ k: number; /** 날개가 펼쳐진 만큼 0~1 */ open: number };

export type WingTrip = { at: number; goAt: number } | null;

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

/** 지금 날개가 어떤 모습인지 */
export function wingView(trip: WingTrip, landAt: number, now: number): WingView {
  if (trip && now < trip.goAt) {
    const k = clamp01((now - trip.at) / Math.max(1, trip.goAt - trip.at));
    // 처음에는 오므렸다가 끝에 활짝
    return { phase: "charge", k, open: k < 0.55 ? 0 : clamp01((k - 0.55) / 0.45) ** 0.6 };
  }
  if (trip) return { phase: "dash", k: (now - trip.goAt) / 1000, open: 1 };
  const l = (now - landAt) / LAND_MS;
  if (landAt > 0 && l < 1) return { phase: "land", k: l, open: 1 - clamp01(l * 1.4) };
  return { phase: "rest", k: 0, open: 0 };
}

/** 출발하자마자 튀어 나가지 않고 짧게 가속한다 */
export const rampUp = (sec: number): number => 0.3 + 0.7 * clamp01(sec / 0.22);

/* ---------- 선물 받는 장면 ---------- */

/** fall: 상자가 내려온다 / chase: 신발이 혼자 뛰어다닌다 / focus: 꾹 눌러 숨 모으기 / open: 날개 활짝 */
export type GiftStep = "fall" | "chase" | "focus" | "open";
export const SHOES = 2;
export const GIFT_LINES: Record<GiftStep, { who: "narrator" | "pet"; text: string }> = {
  fall: { who: "narrator", text: "후우우… 나는 이 마을의 바람이야. 새 길을 떠나는 너에게 줄 선물이 있어!" },
  chase: { who: "pet", text: "앗! 신발이 혼자 뛰어간다! 톡 눌러서 잡아 줘!" },
  focus: { who: "narrator", text: "바람의 날개 신발이란다. 가고 싶은 곳을 마음에 그리고, 꾹 눌러서 숨을 모아 봐." },
  open: { who: "pet", text: "펄럭! 날개가 나왔다! 이제 「가기」를 누르면 바람처럼 달릴 수 있어!" },
};
/** 한 짝 잡았을 때 */
export const ONE_MORE = "잡았다! 으하하, 간지러워! 한 짝 더!";

/** 꾹 누르는 동안 차오르고, 떼면 아주 천천히 줄어든다(떼어도 거의 그대로라 여러 번 나눠 눌러도 된다) */
export const focusStep = (k: number, holding: boolean, dt: number): number => clamp01(k + (holding ? dt / 1.5 : -dt / 12));
