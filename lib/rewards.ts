/**
 * 보상 보이기 규칙(한 곳에서 정한다).
 *
 * 아이가 화면에서 구분하는 보상은 두 가지뿐:
 *  - ⭐ 별: 활동을 처음 끝까지 했을 때(학교 탐험·공부 놀이·생활 놀이·이야기)
 *  - 💗 하트: 펫과 마음을 나눌 때(쓰다듬기·오늘의 보물상자)
 * 성장(xp)은 숫자로 보여 주지 않고 "펫이 쑥 자랐어"처럼 펫의 변화로만 보여 준다(게이지·진화).
 * 도장·스티커·요정·잎·보물·별자리·자연 기록은 모으는 것(수집)이라 수첩·도감에서만 본다.
 * 저장 데이터는 그대로 두고 "보이는 것"만 정리한다.
 */
import { eul, iGa } from "./josa";

export type KidReward = "star" | "heart";

export const KID_REWARDS: Record<KidReward, { emoji: string; name: string }> = {
  star: { emoji: "⭐", name: "별" },
  heart: { emoji: "💗", name: "하트" },
};

/** 수첩·도감에서만 보이는 모음(보상 팝업·위 HUD에는 나오지 않는다) */
export const COLLECTION_ONLY = ["도장", "스티커", "요정", "새싹 잎", "보물", "별자리", "자연 기록", "모자"] as const;

export type RewardChip = { kind: KidReward; emoji: string; text: string };

/** 보상 패널에 보일 칩: 별·하트만, 0이면 빼고 */
export function rewardChips(r: { stars?: number; hearts?: number }): RewardChip[] {
  const out: RewardChip[] = [];
  if ((r.stars ?? 0) > 0) out.push({ kind: "star", emoji: "⭐", text: `별 ${r.stars}개` });
  if ((r.hearts ?? 0) > 0) out.push({ kind: "heart", emoji: "💗", text: `하트 ${r.hearts}개` });
  return out;
}

/** 보상 패널의 큰 한 줄 */
export function rewardTitle(r: { stars?: number; hearts?: number }): string {
  const chips = rewardChips(r);
  if (chips.length === 0) return "또 해냈어!";
  return `${eul(chips.map((c) => c.text).join(", "))} 받았어!`;
}

/** 성장은 숫자 없이: 펫이 자란 만큼의 말 */
export function growLine(petName: string | null | undefined, grew: boolean): string | null {
  if (!grew) return null;
  return petName ? `${petName}도 쑥 자랐어!` : "펫도 쑥 자랐어!";
}

/** 성장 게이지 글자(숫자 대신) */
export function growthGaugeText(ratio: number, remain: number): string {
  if (remain <= 0) return "다 자랐어!";
  if (ratio >= 0.75) return "곧 새 모습!";
  return "쑥쑥 자라는 중";
}

/** 모은 것 한 줄(보상 패널 아래 작게, 하나만): "도감에 「손 씻기」 스티커를 붙였어" */
export function collectLine(c: { what: (typeof COLLECTION_ONLY)[number]; name: string; where: "도감" | "수첩" }): string {
  if (c.what === "스티커") return `${c.where}에 「${c.name}」 ${eul(c.what)} 붙였어`;
  if (c.what === "도장") return `${c.where}에 「${c.name}」 ${eul(c.what)} 찍었어`;
  return `${c.where}에 「${c.name}」 ${iGa(c.what)} 들어갔어`;
}

/* ---------- 보상 팝업 겹침 막기 ---------- */

/**
 * 화면에 보상 패널이 떠 있는 동안에는 위쪽 "쑥 자랐어" 알림을 띄우지 않는다
 * (패널이 이미 같은 내용을 한 번에 보여 준다).
 */
let panels = 0;
const subs = new Set<() => void>();
export function openRewardPanel(): () => void {
  panels++;
  subs.forEach((f) => f());
  let done = false;
  return () => {
    if (done) return;
    done = true;
    panels = Math.max(0, panels - 1);
    subs.forEach((f) => f());
  };
}
export const rewardPanelOpen = () => panels > 0;
export function subscribeRewardPanel(cb: () => void) {
  subs.add(cb);
  return () => void subs.delete(cb);
}
