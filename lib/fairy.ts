/**
 * 새싹 요정 12: 생활 습관 하나 = 요정 하나.
 * 이미 하고 있는 놀이·하루·이야기를 마치면 그 습관의 요정을 만난다(뽑기·한정 없음, 하면 모두 모인다).
 */

export type FairyId =
  | "handwash"
  | "shoes"
  | "bag"
  | "locker"
  | "lunch"
  | "raisehand"
  | "crosswalk"
  | "milk"
  | "notice"
  | "umbrella"
  | "speakup"
  | "sleep";

/** 무엇을 하면 만나는지 */
export type FairyNeed = { life: string } | { day: string } | { tale: string };

export type Fairy = {
  id: FairyId;
  name: string;
  /** 지켜 주는 습관(한 줄) */
  habit: string;
  emoji: string;
  /** 몸 색 · 볼 색 */
  color: string;
  cheek: string;
  need: FairyNeed;
  /** 아직 못 만났을 때: 어디서 만날 수 있는지 */
  where: string;
  href: string;
  /** 만나면 하는 말 */
  says: string;
};

export const FAIRIES: Fairy[] = [
  { id: "handwash", name: "뽀득 요정", habit: "비누로 손 씻기", emoji: "🫧", color: "#A5D8FF", cheek: "#FFC9DE", need: { life: "handwash" }, where: "손 씻기 놀이", href: "/life/handwash", says: "뽀득뽀득! 손바닥, 손등, 손가락 사이까지 깨끗하게!" },
  { id: "shoes", name: "콩콩 요정", habit: "실내화 갈아신기", emoji: "👟", color: "#B2F2BB", cheek: "#FFC9DE", need: { life: "shoes" }, where: "실내화 놀이", href: "/life/shoes", says: "콩콩! 신발은 신발장에 쏙, 실내화로 갈아신자!" },
  { id: "bag", name: "차곡 요정", habit: "가방 스스로 챙기기", emoji: "🎒", color: "#FFD8A8", cheek: "#FFA8A8", need: { life: "bag" }, where: "책가방 놀이", href: "/life/bag", says: "차곡차곡! 내 가방은 내가 챙기면 마음이 든든해." },
  { id: "locker", name: "반듯 요정", habit: "내 자리 정리하기", emoji: "🗄️", color: "#D0BFFF", cheek: "#FFC9DE", need: { life: "locker" }, where: "사물함 놀이", href: "/life/locker", says: "반듯반듯! 쓴 물건은 제자리에 두면 금방 찾아." },
  { id: "lunch", name: "기다림 요정", habit: "차례 기다리기", emoji: "⏳", color: "#FFEC99", cheek: "#FFA8A8", need: { life: "lunch" }, where: "급식 줄 놀이", href: "/life/lunch", says: "하나, 둘, 셋… 차례를 기다리면 모두가 즐거워." },
  { id: "raisehand", name: "번쩍 요정", habit: "손 들고 말하기", emoji: "🙋", color: "#FFC9C9", cheek: "#FF8FAB", need: { life: "raisehand" }, where: "손 들기 놀이", href: "/life/raisehand", says: "번쩍! 궁금할 땐 손을 들고 말해도 괜찮아." },
  { id: "crosswalk", name: "초록 요정", habit: "초록불에 손 들고 건너기", emoji: "🚦", color: "#96F2D7", cheek: "#FFC9DE", need: { life: "crosswalk" }, where: "건널목 놀이", href: "/life/crosswalk", says: "멈추고, 보고, 손 들고! 초록불에 천천히 건너자." },
  { id: "milk", name: "꿀꺽 요정", habit: "우유·물 꿀꺽 마시기", emoji: "🥛", color: "#E7F5FF", cheek: "#FFC9DE", need: { life: "milk" }, where: "우유팩 놀이", href: "/life/milk", says: "꿀꺽꿀꺽! 우유팩은 내 손으로 퐁 열 수 있어." },
  { id: "notice", name: "알림 요정", habit: "알림장 보여 드리기", emoji: "📒", color: "#FFE066", cheek: "#FFA8A8", need: { day: "day-1" }, where: "1학년의 하루", href: "/day", says: "오늘 알림장에 뭐가 있지? 집에 가면 꼭 보여 드리자!" },
  { id: "umbrella", name: "우산 요정", habit: "우산 접어 꽂기", emoji: "☂️", color: "#99E9F2", cheek: "#FFC9DE", need: { day: "day-rain" }, where: "비 오는 날의 하루", href: "/day", says: "톡톡 물 털고 돌돌 접어서 우산꽂이에 쏙!" },
  { id: "speakup", name: "말해요 요정", habit: "아플 때 말하기", emoji: "💬", color: "#FCC2D7", cheek: "#FF8FAB", need: { tale: "t4" }, where: "2부 4장 「배가 아파요」", href: "/", says: "아프거나 불편하면 선생님께 말해도 돼. 말하는 건 용기야!" },
  { id: "sleep", name: "쿨쿨 요정", habit: "일찍 자기", emoji: "🌙", color: "#BAC8FF", cheek: "#FFC9DE", need: { tale: "t8" }, where: "3부 2장 「내일 준비, 오늘 밤에」", href: "/", says: "쿨쿨… 일찍 자면 내일 아침이 상쾌해!" },
];

export const FAIRY_BY_ID = new Map(FAIRIES.map((f) => [f.id, f]));

export type FairyProgress = { lifeDone: Record<string, number>; daysDone: string[]; taleDone: string[] };

export function fairyFound(f: Fairy, p: FairyProgress): boolean {
  const n = f.need;
  if ("life" in n) return (p.lifeDone[n.life] ?? 0) > 0;
  if ("day" in n) return p.daysDone.includes(n.day);
  return p.taleDone.includes(n.tale);
}

/** 만난 요정 id(도감 순서대로) */
export function foundFairies(p: FairyProgress): FairyId[] {
  return FAIRIES.filter((f) => fairyFound(f, p)).map((f) => f.id);
}
