import type { Stage } from "./pet";
import { SPECIES, type Species } from "./species";
import { newlyEarnedAtStage } from "./decor";

export type Gain = { emoji: string; label: string };

/** 단계마다 몸에 새로 생기는 것(꾸미기 선물과 별개) */
function bodyGains(stage: Stage, species: Species): Gain[] {
  switch (stage) {
    case 1:
      return [{ emoji: "👀", label: "반짝이는 눈" }];
    case 2:
      return [{ emoji: "🌱", label: "머리 위 새싹" }, SPECIES[species].grown];
    case 3:
      return [
        { emoji: "🧢", label: "노란 모자" },
        { emoji: "🎒", label: "책가방" },
      ];
    case 4:
      return [{ emoji: "✨", label: "반짝반짝 빛" }];
    default:
      return [];
  }
}

/** from 다음 단계부터 to까지 새로 생긴 것: 몸의 변화 + 꾸미기 선물. 이름 겹침 없이 */
export function gainsBetween(from: Stage, to: Stage, species: Species): Gain[] {
  const out: Gain[] = [];
  for (let s = from + 1; s <= to; s++) {
    const st = s as Stage;
    out.push(...bodyGains(st, species), ...newlyEarnedAtStage(st).map((d) => ({ emoji: d.icon, label: d.label })));
  }
  const seen = new Set<string>();
  return out.filter((g) => (seen.has(g.label) ? false : (seen.add(g.label), true)));
}
