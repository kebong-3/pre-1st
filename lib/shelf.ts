/**
 * 펫 방 선반: 마을에서 모은 것이 저절로 놓인다(내 기록만, 비교 없음).
 * 칸은 늘 8개 같은 자리. 빈 칸을 누르면 어디서 얻는지 알려 준다.
 * 곤충·물고기는 놓아줬으니 "그림 카드"로 둔다.
 */

import { CHARACTERS } from "./cast";
import type { ErrandState } from "./errand";
import type { GardenState } from "./garden";
import { eul } from "./josa";
import { LETTER_BY_ID } from "./letters";
import { NATURE_ITEMS, type NatureKind, type NatureState } from "./nature";
import { CONSTELLATION_BY_ID } from "./stars";

export type ShelfSlot = "sunflower" | "stars" | "letter" | "shell" | "treasure" | "bug" | "fish" | "errand";
export const SHELF_ORDER: ShelfSlot[] = ["sunflower", "stars", "letter", "shell", "treasure", "bug", "fish", "errand"];

export type ShelfItem = { slot: ShelfSlot; filled: boolean; emoji: string; label: string; line: string };

const HINT: Record<ShelfSlot, { emoji: string; label: string; line: string }> = {
  sunflower: { emoji: "🌻", label: "해바라기", line: "학교 텃밭에서 해바라기를 피우면 여기에 꽃병이 놓여." },
  stars: { emoji: "🔭", label: "별자리", line: "바닷가 망원경으로 별자리를 이으면 여기에 그림이 걸려." },
  letter: { emoji: "💌", label: "편지", line: "우리 집 우체통에서 편지를 읽으면 여기에 꽂혀." },
  shell: { emoji: "🐚", label: "바닷가 보물", line: "바닷가에서 조개를 주우면 여기에 놓여." },
  treasure: { emoji: "✨", label: "땅속 보물", line: "반짝이는 땅을 파서 보물을 찾으면 여기에 놓여." },
  bug: { emoji: "🦋", label: "곤충 그림", line: "돋보기로 작은 친구를 보면 여기에 그림 카드가 생겨." },
  fish: { emoji: "🐟", label: "물고기 그림", line: "물가에서 물속 친구를 보면 여기에 그림 카드가 생겨." },
  errand: { emoji: "💐", label: "고마워 카드", line: "이웃의 부탁을 들어주면 여기에 고마워 카드가 놓여." },
};

export type ShelfSource = { garden: GardenState; nature: NatureState; errand: ErrandState; starsFound: string[]; lettersRead: string[] };

/** 그 종류에서 가장 많이 찾은 것(같으면 먼저 나온 것) */
function topOf(found: Record<string, number>, kind: NatureKind) {
  let best: (typeof NATURE_ITEMS)[number] | undefined;
  let n = 0;
  for (const it of NATURE_ITEMS) {
    if (it.kind !== kind) continue;
    const c = found[it.id] ?? 0;
    if (c > n) {
      best = it;
      n = c;
    }
  }
  return best;
}

function filledOf(slot: ShelfSlot, s: ShelfSource): Omit<ShelfItem, "slot" | "filled"> | null {
  switch (slot) {
    case "sunflower":
      if (!s.garden.bloomed) return null;
      return { emoji: "🌻", label: `해바라기 ${s.garden.bloomed}송이`, line: `텃밭에서 피운 해바라기야. 지금까지 ${s.garden.bloomed}송이! 방이 환해졌어.` };
    case "stars": {
      const c = CONSTELLATION_BY_ID.get(s.starsFound.at(-1) ?? "");
      if (!c) return null;
      return { emoji: c.emoji, label: `${c.name} 별자리`, line: `망원경으로 이은 ${c.name} 별자리 그림이야. 별자리를 ${s.starsFound.length}개 이었어.` };
    }
    case "letter": {
      const l = LETTER_BY_ID.get(s.lettersRead.at(-1) ?? "");
      if (!l) return null;
      const name = CHARACTERS[l.from].name;
      return { emoji: "💌", label: `편지 ${s.lettersRead.length}통`, line: `${name}의 편지야. 다시 읽어 줄게. ${l.text}` };
    }
    case "shell":
    case "treasure": {
      const it = topOf(s.nature.found, slot);
      if (!it) return null;
      return { emoji: it.emoji, label: it.name, line: `${it.name}. ${it.fact}` };
    }
    case "bug":
    case "fish": {
      const it = topOf(s.nature.found, slot);
      if (!it) return null;
      return { emoji: it.emoji, label: `${it.name} 그림`, line: `${slot === "bug" ? "돋보기로 본" : "물가에서 본"} ${eul(it.name)} 그림으로 그려 뒀어. ${it.fact}` };
    }
    case "errand":
      if (!s.errand.total) return null;
      return { emoji: "💐", label: `고마워 카드 ${s.errand.total}장`, line: `이웃의 부탁을 ${s.errand.total}번 들어줘서 받은 고마워 카드야.` };
  }
}

export function shelfItems(s: ShelfSource): ShelfItem[] {
  return SHELF_ORDER.map((slot) => {
    const f = filledOf(slot, s);
    return f ? { slot, filled: true, ...f } : { slot, filled: false, ...HINT[slot] };
  });
}

/** 선반 제목 줄 */
export function shelfIntro(items: ShelfItem[], petName: string): string {
  const n = items.filter((i) => i.filled).length;
  if (!n) return `${petName}의 선반이 비어 있어. 마을에서 찾은 것들이 여기에 놓여.`;
  if (n === items.length) return "선반이 꽉 찼어! 마을 친구들과 함께 만든 멋진 방이야.";
  return `마을에서 모은 것 ${n}가지가 놓여 있어. 톡 누르면 이야기해 줄게.`;
}
