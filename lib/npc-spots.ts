/**
 * 이웃이 서는 자리. 저마다 그 자리에 있을 까닭이 있고, 이름표가 겹치지 않게 떨어져 선다.
 * 보리 선생님은 현관 맞이, 누리 할아버지는 횡단보도 지킴이, 나비 언니는 급식에 쓸 채소를 따는 텃밭,
 * 토리 선배는 놀이터 쪽, 땡글이는 마음 정원, 포포는 지금 아이가 갈 곳에서 기다린다.
 */
import type { VillageId } from "./cast";
import { BANGAH_SPOT, blocked, BUILDING_BY_ID, doorOf, GARDEN, HOTTEOK_SPOT, KKOKKAL_PARTY, KKOKKAL_SPOT, off, type Vec2 } from "./village";

/** 문 기준 (x, z). 건물 이름이 있으면 그 건물에서만 */
type Spots = Partial<Record<string, [number, number]>> & { any: [number, number] };
const SPOTS: Partial<Record<VillageId, Spots>> = {
  bori: { any: [-2.9, -0.1] },
  popo: { any: [2.8, 0.7], heart: [3.4, 1.2] },
  tori: { any: [-3.4, 0.4], school: [7, 2.2] },
  nuri: { any: [-3.6, 1], school: [-5.4, 4.6] },
  nabi: { any: [-3.4, 0.6] },
  ttaeng: { any: [-3, 1.6], school: [3.4, 5.6] },
};

export function spotOf(id: VillageId, building: string, party: boolean): Vec2 {
  if (id === "kkokkal") return party ? KKOKKAL_PARTY : KKOKKAL_SPOT;
  if (id === "bangah") return BANGAH_SPOT;
  if (id === "hotteok") return HOTTEOK_SPOT;
  if (id === "nabi" && building === "school") return off(GARDEN.pos, 4.2, 1);
  const b = BUILDING_BY_ID.get(building);
  if (!b) return [0, 0];
  const d = doorOf(b);
  const s = SPOTS[id]!;
  const [ox, oz] = s[building] ?? s.any;
  // 막혀 있으면 가까운 빈자리로
  for (const r of [0, 0.8, 1.6, 2.4])
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const p: Vec2 = [d[0] + ox + Math.cos(a) * r, d[1] + oz + Math.sin(a) * r];
      if (!blocked(p[0], p[1])) return p;
    }
  return [d[0] + ox, d[1] + 1.2];
}
