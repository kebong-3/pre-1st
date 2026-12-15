/** 급식 놀이: 판마다 바뀌는 오늘의 메뉴(국·반찬·한 입 도전 채소). 밥은 늘 있다 */

import { iGa } from "./josa";

export type Food = { id: string; name: string; emoji: string };
export type Soup = { id: string; name: string; broth: string; bits: string[] };
export type Menu = { soup: Soup; side: Food; veg: Food };

export const SIDES: Food[] = [
  { id: "chicken", name: "닭고기 구이", emoji: "🍗" },
  { id: "fish", name: "생선구이", emoji: "🐟" },
  { id: "egg", name: "달걀부침", emoji: "🍳" },
  { id: "bulgogi", name: "불고기", emoji: "🍖" },
  { id: "shrimp", name: "새우튀김", emoji: "🍤" },
];

export const SOUPS: Soup[] = [
  { id: "seaweed", name: "미역국", broth: "#9CC69B", bits: ["#2B8A3E", "#2F9E44"] },
  { id: "doenjang", name: "된장국", broth: "#E8A05A", bits: ["#FFF9DB", "#8CE99A"] },
  { id: "eggsoup", name: "달걀국", broth: "#FFE8A3", bits: ["#FFD43B", "#8CE99A"] },
  { id: "potato", name: "감잣국", broth: "#FFE3C2", bits: ["#FFF3BF", "#FFA94D"] },
];

/** 한 입 도전(안 먹어도 괜찮다) */
export const VEGS: Food[] = [
  { id: "broccoli", name: "브로콜리", emoji: "🥦" },
  { id: "carrot", name: "당근", emoji: "🥕" },
  { id: "eggplant", name: "가지", emoji: "🍆" },
  { id: "pepper", name: "피망", emoji: "🫑" },
  { id: "spinach", name: "시금치", emoji: "🥬" },
];

const pick = <T>(xs: T[], rnd: () => number): T => xs[Math.floor(rnd() * xs.length) % xs.length];

/** 새 판 메뉴. 바로 전 판과 반찬·채소가 같지 않게(다시 해도 다르게) */
export function makeMenu(rnd: () => number = Math.random, prev?: Menu | null): Menu {
  const other = <T extends { id: string }>(xs: T[], not?: string) => {
    const list = not ? xs.filter((x) => x.id !== not) : xs;
    return pick(list, rnd);
  };
  return { soup: other(SOUPS, prev?.soup.id), side: other(SIDES, prev?.side.id), veg: other(VEGS, prev?.veg.id) };
}

/** "…이야 / …야" */
const ya = (w: string) => (iGa(w).endsWith("이") ? `${w}이야` : `${w}야`);

/** 식단표를 누르면 읽어 주는 말 */
export function menuLine(m: Menu): string {
  return `오늘 급식은 밥, ${m.soup.name}, ${m.side.name}, 그리고 한 입 도전 ${ya(m.veg.name)}.`;
}

/** 채소를 처음 한 입 먹었을 때 */
export function vegCheer(m: Menu): string {
  return `우와, ${m.veg.name} 한 입 도전! 맛본 용기가 정말 멋져!`;
}

/** 지난 판 메뉴(같은 화면에서 "한 번 더" 할 때 겹치지 않게) */
let last: Menu | null = null;
export function nextMenu(rnd: () => number = Math.random): Menu {
  last = makeMenu(rnd, last);
  return last;
}
