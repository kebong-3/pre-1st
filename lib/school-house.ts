/**
 * 새싹 초등학교 안(3층). 층마다 남쪽에 긴 복도, 북쪽에 교실이 늘어서고 양 끝에 계단이 있다.
 * 1층 방송실·급식실·현관·보건실·교무실·마음 쉼터 / 2층 컴퓨터실·과학실·미술실·음악실·도서실·영화방 / 3층 옆 반·우리 반·돌봄교실·방과후 교실·강당·놀이방. 화장실은 층마다.
 * 실제 학교의 이름이나 위치는 담지 않는다. 하루 이야기는 lib/school-sim.ts.
 */
import { put, type Floor, type Npc, type P3, type Part, type Solid, type Stage, type Thing, type Zone } from "./stage";
import * as K from "./stage-kit";

export type FloorNo = 1 | 2 | 3;
export const FLOORS: readonly FloorNo[] = [1, 2, 3];
export type Side = "w" | "e";
/** 시작 자리: 계단 쪽, 현관문, 또는 좌표 */
export type Start = Side | "door" | [number, number];

const HW = 32;
const HD = 8;
/** 교실 앞벽(복도와의 경계) */
const FRONT = 1.5;
/** 계단실 안쪽 끝 */
const WELL = 28;

type Box = { hw: number; hd: number; top: number };
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const C = K.RAINBOW;
const floor = (x0: number, z0: number, x1: number, z1: number, kind: Floor["kind"], color: string, y = 0.02): Floor => ({ x: (x0 + x1) / 2, z: (z0 + z1) / 2, w: x1 - x0, d: z1 - z0, kind, color, y });
const item = (id: string, label: string, emoji: string, x: number, z: number, parts: Part[], solid: Box | undefined, line: string, sfx: Thing["sfx"], more: Partial<Thing> = {}): Thing => ({ id, label, emoji, x, z, parts, solid, line, sfx, act: { t: "say" }, ...more });
const npc = (who: Npc["who"], x: number, z: number, ...lines: string[]): Npc => ({ who, x, z, lines });

type Room = { name: string; emoji: string; x0: number; x1: number; wall: string; door?: number; floor: [Floor["kind"], string]; hall?: boolean };

const ROOMS: Record<FloorNo, Room[]> = {
  1: [
    { name: "방송실", emoji: "🎙️", x0: -28, x1: -22, wall: "#D0BFFF", door: -25, floor: ["carpet", "#E5DBFF"] },
    { name: "급식실", emoji: "🍱", x0: -22, x1: -8, wall: "#FFD8A8", door: -12, floor: ["tile", "#FFF3BF"] },
    { name: "현관", emoji: "👟", x0: -8, x1: 4, wall: "#B2F2BB", floor: ["tile", "#E6FCF5"], hall: true },
    { name: "보건실", emoji: "🩹", x0: 4, x1: 11, wall: "#FFDEEB", door: 7.5, floor: ["tile", "#FFF0F6"] },
    { name: "교무실", emoji: "🗂️", x0: 11, x1: 17, wall: "#D0EBFF", door: 14, floor: ["wood", "#E9BE84"] },
    { name: "화장실", emoji: "🚻", x0: 17, x1: 22, wall: "#C5F6FA", door: 19.5, floor: ["tile", "#D0EBFF"] },
    { name: "마음 쉼터", emoji: "💗", x0: 22, x1: 28, wall: "#FFC9C9", door: 25, floor: ["carpet", "#FFDEEB"] },
  ],
  2: [
    { name: "컴퓨터실", emoji: "💻", x0: -28, x1: -22, wall: "#A5D8FF", door: -25, floor: ["tile", "#E7F5FF"] },
    { name: "과학실", emoji: "🔬", x0: -22, x1: -12, wall: "#D0BFFF", door: -17, floor: ["tile", "#E5DBFF"] },
    { name: "미술실", emoji: "🎨", x0: -12, x1: -2, wall: "#FFC9C9", door: -7, floor: ["wood", "#F3D3A2"] },
    { name: "음악실", emoji: "🎵", x0: -2, x1: 7, wall: "#FFEC99", door: 2.5, floor: ["carpet", "#FFD8A8"] },
    { name: "도서실", emoji: "📚", x0: 7, x1: 17, wall: "#B2F2BB", door: 12, floor: ["carpet", "#C3FAE8"] },
    { name: "화장실", emoji: "🚻", x0: 17, x1: 22, wall: "#C5F6FA", door: 19.5, floor: ["tile", "#D0EBFF"] },
    { name: "영화방", emoji: "🎬", x0: 22, x1: 28, wall: "#B197FC", door: 25, floor: ["carpet", "#9775FA"] },
  ],
  3: [
    { name: "옆 반", emoji: "🐤", x0: -28, x1: -22, wall: "#FFEC99", door: -25, floor: ["wood", "#F3D3A2"] },
    { name: "우리 반", emoji: "🪑", x0: -22, x1: -12, wall: "#FFE3B3", door: -13.8, floor: ["wood", "#E9BE84"] },
    { name: "돌봄교실", emoji: "🧸", x0: -12, x1: -3, wall: "#FCC2D7", door: -7.5, floor: ["carpet", "#FFDEEB"] },
    { name: "방과후 교실", emoji: "🧑‍🍳", x0: -3, x1: 6, wall: "#99E9F2", door: 1.5, floor: ["tile", "#FFF9DB"] },
    { name: "강당", emoji: "🤸", x0: 6, x1: 17, wall: "#A5D8FF", door: 11.5, floor: ["wood", "#F2C98A"] },
    { name: "화장실", emoji: "🚻", x0: 17, x1: 22, wall: "#C5F6FA", door: 19.5, floor: ["tile", "#D0EBFF"] },
    { name: "놀이방", emoji: "♟️", x0: 22, x1: 28, wall: "#C0EB75", door: 25, floor: ["wood", "#FFE8CC"] },
  ],
};
export const roomsOf = (f: FloorNo) => ROOMS[f];
export const TINT: Record<FloorNo, string> = { 1: "#69DB7C", 2: "#4DABF7", 3: "#FFA94D" };

/** 계단: 칸칸이 북쪽으로 올라가거나(up) 아래로 내려가는 어두운 구멍(down) */
function stairs(up: boolean, w: number): Part[] {
  const rail: Part[] = [-1, 1].flatMap((s): Part[] => [["c", (s * w) / 2, 0.6, 2.3, 0.14, 1.2, 0.14, "#FFFFFF"], ["b", (s * w) / 2, up ? 1.9 : 0.95, 0, 0.1, 0.1, 5, "#FF922B", up ? 0.5 : 0]]);
  if (up) return [...range(8).map((i): Part => ["b", 0, 0.17 + i * 0.17, 2.2 - i * 0.62, w, 0.34 + i * 0.34, 0.62, i % 2 ? "#FFE8CC" : "#FFD8A8"]), ...rail];
  return [["b", 0, 0.03, 0, w, 0.04, 5, "#5C4B6B"], ...range(6).map((i): Part => ["b", 0, 0.06, 2.1 - i * 0.7, w - 0.1, 0.05, 0.42 - i * 0.04, ["#FFE8CC", "#F3D3A2", "#D9B382", "#B08968", "#8A6A52", "#6B5344"][i]]), ...rail];
}
export const stairsId = (dir: "up" | "down", side: Side) => `${dir}-${side}`;
function wells(f: FloorNo): Thing[] {
  return (["w", "e"] as const).flatMap((side) => {
    const cx = side === "w" ? -30 : 30;
    const both = f === 2;
    const one = (dir: "up" | "down"): Thing => {
      const x = both ? cx + (dir === "up" ? -0.95 : 0.95) : cx;
      const to = (dir === "up" ? f + 1 : f - 1) as FloorNo;
      return item(stairsId(dir, side), `${to}층으로`, dir === "up" ? "⏫" : "⏬", x, -2.6, stairs(dir === "up", both ? 1.6 : 3), { hw: both ? 0.85 : 1.55, hd: 2.6, top: dir === "up" ? 2.9 : 1 }, `한 칸씩 사뿐사뿐, ${to}층으로!`, "step", { act: { t: "floor", to }, stand: [x, 1.1], tag: true });
    };
    return [...(f < 3 ? [one("up")] : []), ...(f > 1 ? [one("down")] : [])];
  });
}
/** 계단을 막 올라왔거나 내려왔을 때 서는 자리 */
export const landing = (side: Side): [number, number] => [side === "w" ? -30 : 30, 3.2];

function shell(f: FloorNo): { parts: Part[]; solids: Solid[]; floors: Floor[]; zones: Zone[] } {
  const rooms = ROOMS[f];
  const list: [number, number, number, number, number, string][] = [
    [-HW, -HD, HW, -HD, 4, "#FFF0D0"], [-HW, -HD, -HW, HD, 3.2, "#FFF0D0"], [HW, -HD, HW, HD, 3.2, "#FFF0D0"],
    ...(f === 1 ? ([[-HW, HD, -1.4, HD, 0.35, "#FFF0D0"], [1.4, HD, HW, HD, 0.35, "#FFF0D0"]] as [number, number, number, number, number, string][]) : ([[-HW, HD, HW, HD, 0.35, "#FFF0D0"]] as [number, number, number, number, number, string][])),
    [-WELL, -HD, -WELL, FRONT, 2.4, rooms[0].wall],
  ];
  for (const r of rooms) {
    list.push([r.x1, -HD, r.x1, FRONT, 2.4, r.wall]);
    if (r.door === undefined) continue;
    list.push([r.x0, FRONT, r.door - 1.2, FRONT, 1.1, r.wall], [r.door + 1.2, FRONT, r.x1, FRONT, 1.1, r.wall]);
  }
  const w = K.walls(list);
  return {
    parts: [
      ...w.parts,
      // 교실마다 창문과 등, 문 옆 이름표
      ...rooms.flatMap((r) => {
        const wide = r.x1 - r.x0;
        return [
          ...range(Math.max(1, Math.round(wide / 5))).flatMap((i) => put(K.windowed(2.1, 1.3, r.wall), r.x0 + (wide * (i + 0.5)) / Math.max(1, Math.round(wide / 5)), 2.75, -HD + 0.2)),
          ...(r.door === undefined ? [] : ([-1.3, 1.3].flatMap((o): Part[] => [["b", r.door! + o, 0.8, FRONT, 0.2, 1.6, 0.24, "#FFFFFF"], ["s", r.door! + o, 1.72, FRONT, 0.34, 0.34, 0.34, r.wall]]) as Part[])),
        ];
      }),
      // 복도: 가운데 노란 길잡이 선, 남쪽 창턱 화분
      ["b", 0, 0.05, 4.7, HW * 2 - 7, 0.02, 0.12, "#FFD43B"],
      ...[-20, -10, 10, 20].flatMap((x) => put(K.plant(0.8), x, 0, 7.3)),
    ],
    solids: [...w.solids, ...[-20, -10, 10, 20].map((x): Solid => ({ x, z: 7.3, r: 0.4, top: 1.2 }))],
    floors: [
      floor(-HW, -HD, HW, HD, "wood", "#F3D3A2", 0.01),
      ...rooms.map((r) => floor(r.x0, -HD, r.x1, r.hall ? HD : FRONT, r.floor[0], r.floor[1], 0.02)),
      ...[-1, 1].map((s) => floor(s * 30 - 2, -HD, s * 30 + 2, FRONT, "tile", TINT[f], 0.02)),
    ],
    zones: [
      ...rooms.map((r): Zone => ({ name: r.name, emoji: r.emoji, x0: r.x0, x1: r.x1, z0: -HD, z1: r.hall ? HD : FRONT, ...(r.door === undefined ? {} : { sign: [r.door, 2.7, FRONT] as P3 }) })),
      { name: `${f}층 복도`, emoji: "🚶", x0: -HW, x1: HW, z0: FRONT, z1: HD },
      { name: "계단", emoji: "🪜", x0: -HW, x1: HW, z0: -HD, z1: FRONT },
    ],
  };
}

/* ---------- 함께 쓰는 물건 ---------- */

const restroom = (): { things: Thing[]; decor: Part[] } => ({
  things: [
    item("toilet", "화장실", "🚽", 18.2, -6.6, K.toilet(), { hw: 0.4, hd: 0.55, top: 0.7 }, "똑똑! 아무도 없네. 휴, 시원하다!", "flush", { burst: "🧻", stand: [18.3, -5.2] }),
    item("toilet2", "옆 칸", "🚪", 20.8, -6.6, [...K.toilet(), ...put(K.door("#74C0FC"), 0, 0, 0.9, 0, 0.75)], { hw: 0.65, hd: 1, top: 1.9 }, "똑똑! 안에서 똑똑, 대답이 왔어. 기다리자!", "knock", { stand: [20.7, -4.8] }),
    item("wash", "손 씻는 곳", "🫧", 21.2, -1.6, put(K.sink("#A5D8FF"), 0, 0, 0, -Math.PI / 2), { hw: 0.4, hd: 0.6, top: 1 }, "뽀글뽀글! 손가락 사이도 쏙쏙!", "bubble", { burst: "🫧", stand: [20, -1.6] }),
  ],
  decor: [["b", 19.5, 0.8, -6.8, 0.1, 1.6, 2, "#FFFFFF"], ["b", 21.8, 1.9, -1.6, 0.06, 0.9, 1.1, "*#E7F5FF"]],
});
const desk = (c: string): Part[] => [...K.table(1.7, 0.9, 0.85, "#FFE8CC"), ...put(K.chair(c), 0, 0, 0.95, Math.PI)];
const frames = (x: number, z: number, n: number, y = 1.9): Part[] => range(n).flatMap((i): Part[] => [["b", x + i * 1.25, y, z, 1.05, 0.85, 0.06, "#FFFFFF"], [(["s", "b", "k"] as const)[i % 3], x + i * 1.25, y, z + 0.05, 0.45, 0.45, 0.05, C[(i * 2) % 7]]]);
const jar = (x: number, y: number, z: number, c: string, k = 1): Part[] => [["c", x, y + 0.16 * k, z, 0.3 * k, 0.32 * k, 0.3 * k, c], ["c", x, y + 0.42 * k, z, 0.13 * k, 0.26 * k, 0.13 * k, "#E7F5FF"]];

/* ---------- 1층 ---------- */

function first(): Pick<Stage, "decor" | "solids" | "things" | "npcs"> {
  const tables = [-3.6, -0.9];
  return {
    decor: [
      // 급식실: 조리대와 긴 식탁 둘
      ...put(K.kitchen(5, "#FFA94D"), -19, 0, -7.3),
      ...tables.flatMap((z) => [...put(K.table(7.2, 1.1, 0.9, "#FFC078"), -17.6, 0, z), ...range(4).flatMap((i) => put(K.stool(C[i]), -20.3 + i * 1.8, 0, z + 1))]),
      ...tables.flatMap((z) => [-20.4, -18.6, -16.8, -15].flatMap((x, i): Part[] => [["b", x, 0.94, z, 0.9, 0.06, 0.6, "#CED4DA"], ["s", x - 0.2, 1, z, 0.3, 0.2, 0.3, "#FFFFFF"], ["s", x + 0.2, 1, z - 0.1, 0.24, 0.18, 0.24, C[i]]])),
      // 현관: 상장과 그림
      ...frames(-5.6, -7.8, 3, 1.3),
      ["b", -2, 0.02, 6.7, 2.6, 0.05, 1, "#F783AC"], ["b", 0, 0.05, 6.9, 2.4, 0.05, 1.1, "#F783AC"],
      // 보건실
      ...put(K.kitchen(2.2, "#FFDEEB"), 8.2, 0, -7.4), ...put(K.bed("#A5D8FF"), 10, 0, -5.4),
      // 교무실: 책상 넷과 달력
      ...[[12.4, -5.6], [15.4, -5.6], [12.4, -2.6]].flatMap(([x, z], i) => [...put(desk(C[i + 3]), x, 0, z), ["b", x, 1.05, z - 0.1, 0.6, 0.4, 0.06, "#343A40"] as Part]),
      ...restroom().decor,
    ],
    solids: [
      ...tables.map((z): Solid => ({ x: -17.6, z, hw: 3.6, hd: 0.55, top: 0.95 })), { x: -19, z: -7.3, hw: 2.5, hd: 0.5, top: 1.1 },
      { x: 8.2, z: -7.4, hw: 1.1, hd: 0.45, top: 1.1 }, { x: 10, z: -5.4, hw: 1, hd: 1.55, top: 0.7 },
      ...[[12.4, -5.6], [15.4, -5.6], [12.4, -2.6]].map(([x, z]): Solid => ({ x, z, hw: 0.9, hd: 0.5, top: 0.86 })),
    ],
    things: [
      item("lunch", "급식 받는 곳", "🍚", -13.6, -6.9, [["b", 0, 0.5, 0, 3.4, 1, 0.9, "#FFD8A8"], ...range(4).map((i): Part => ["c", -1.2 + i * 0.8, 1.1, 0, 0.66, 0.3, 0.66, i === 0 ? "#FFFFFF" : C[i]])], { hw: 1.7, hd: 0.45, top: 1.1 }, "킁킁! 오늘은 무슨 반찬일까?", "nom", { burst: "🍚", tag: true }),
      item("seat1", "밥 먹는 자리", "🥄", -9.6, -1.6, [...K.table(1.5, 1, 0.9, "#FFD43B"), ["b", 0, 0.94, 0, 0.9, 0.06, 0.6, "#CED4DA"]], { hw: 0.75, hd: 0.5, top: 0.95 }, "잘 먹겠습니다! 꼭꼭 냠냠.", "nom", { burst: "😋", stand: [-9.6, -0.4] }),
      item("tray", "식판 내는 곳", "🍽️", -9.1, -5.6, [["b", 0, 0.5, 0, 1.1, 1, 1.8, "#74C0FC"], ...range(4).map((i): Part => ["b", 0, 1.05 + i * 0.09, 0, 0.8, 0.06, 1.1, i % 2 ? "#ADB5BD" : "#CED4DA"])], { hw: 0.55, hd: 0.9, top: 1.3 }, "달그락! 식판도 제자리로.", "tray", { stand: [-10.4, -5.4] }),
      item("shoes", "내 신발장", "🩴", -4.6, -6.9, K.shoeRack(8), { hw: 2.4, hd: 0.35, top: 1.1 }, "운동화는 쏙, 실내화는 쓱!", "shelf", { burst: "👟", tag: true }),
      item("trophy", "상장 진열장", "🏆", 0.4, -7.3, [["b", 0, 0.9, 0, 3, 1.8, 0.7, "#D9A05B"], ["b", 0, 1, 0.3, 2.8, 1.4, 0.14, "#E7F5FF"], ...range(3).flatMap((i): Part[] => [["c", -0.9 + i * 0.9, 0.75, 0.44, 0.2, 0.3, 0.14, "#FFD43B"], ["s", -0.9 + i * 0.9, 1.1, 0.44, 0.5, 0.44, 0.16, "*#FFE066"]])], { hw: 1.5, hd: 0.4, top: 1.9 }, "「밥 두 그릇 상」! 호떡이가 받은 거래.", "sparkle", { burst: "🏆" }),
      item("map", "학교 안내도", "🗺️", 3, -3.4, [["b", 0, 1.3, 0, 0.14, 2.6, 0.14, "#8A5A3C"], ...range(3).map((i): Part => ["b", 0, 1.1 + i * 0.55, 0.1, 1.7, 0.46, 0.1, [TINT[1], TINT[2], TINT[3]][i]])], { hw: 0.5, hd: 0.2, top: 2.4 }, "1층은 밥, 2층은 놀라운 방, 3층은 우리 반!", "page", { stand: [2.6, -2.2] }),
      item("gate", "집에 가는 문", "🏡", 3, 7.1, [["c", 0, 0.8, 0, 0.14, 1.6, 0.14, "#8A5A3C"], ["b", 0, 1.6, 0, 1.3, 0.7, 0.12, "#FFD43B"], ["s", 0, 1.6, 0.08, 0.4, 0.4, 0.06, "#FF6B6B"]], { hw: 0.2, hd: 0.2, top: 1.8 }, "집에 갈 때는 어른 손을 꼭 잡고!", "door", { stand: [1.9, 6.2], burst: "💖" }),
      item("height", "키 재기", "📏", 5, -7.3, [["b", 0, 1.2, 0, 0.6, 2.4, 0.12, "#FFF3BF"], ...range(7).map((i): Part => ["b", 0.12, 0.3 + i * 0.3, 0.07, 0.3, 0.04, 0.02, "#FF6B6B"]), ["b", 0, 0.05, 0.4, 0.8, 0.1, 0.8, "#4DABF7"]], { hw: 0.4, hd: 0.2, top: 2.4 }, "쑥쑥! 머리 위 새싹까지 재면 더 커!", "levelup", { burst: "🌱" }),
      item("nurse", "보건실 의자", "🩹", 6.8, -3.4, K.stool("#FF8787"), undefined, "아프면 언제든 여기 와서 말하면 돼.", "ding", { stand: [6.8, -2.2], burst: "🩹" }),
      item("mic", "방송 마이크", "🎙️", -25, -5.4, [...K.table(1.5, 0.9, 0.9, "#845EF7"), ["c", 0, 1.1, 0, 0.08, 0.5, 0.08, "#343A40"], ["s", 0, 1.45, 0, 0.3, 0.34, 0.3, "#FFD43B"]], { hw: 0.75, hd: 0.45, top: 1 }, "아아! 마이크 시험… 뿌웅! 앗, 내 배꼽 소리!", "toot", { burst: "🎙️", tag: true }),
      item("songs", "노래 상자", "📻", -23.2, -6.4, [["b", 0, 0.6, 0, 1.2, 1.2, 0.8, "#5F3DC4"], ["c", -0.28, 0.8, 0.42, 0.4, 0.06, 0.4, "#FFD43B", Math.PI / 2], ["c", 0.28, 0.8, 0.42, 0.4, 0.06, 0.4, "#FF8787", Math.PI / 2], ["b", 0, 0.3, 0.42, 0.8, 0.16, 0.04, "#E5DBFF"]], { hw: 0.6, hd: 0.45, top: 1.3 }, "점심시간 노래를 틀었어! 온 학교가 들썩들썩!", "song", { burst: "🎶" }),
      item("printer", "교장실 도장", "🔖", 15.6, -2.8, [...K.table(1.5, 0.9, 0.9, "#FFD8A8"), ["c", 0, 1.1, 0, 0.4, 0.36, 0.4, "#FA5252"], ["s", 0, 1.38, 0, 0.3, 0.3, 0.3, "#8A5A3C"]], { hw: 0.75, hd: 0.45, top: 1 }, "쾅! 참 잘 왔어요 도장을 이마에 찍어 줬어!", "knock", { burst: "💮" }),
      item("heartsofa", "마음 소파", "💗", 24, -5.6, K.sofa(2.4, "#FFA8A8"), { hw: 1.2, hd: 0.55, top: 0.6 }, "속상할 때 여기 앉으면 폭 안아 주는 것 같아.", "bounce", { act: { t: "sit", at: [24, 0.6, -5.4] }, stand: [24, -4.1], reach: 2, tag: true }),
      item("feelbox", "마음 우체통", "💌", 27, -4.4, [["c", 0, 0.5, 0, 0.16, 1, 0.16, "#8A5A3C"], ["b", 0, 1.2, 0, 0.9, 0.7, 0.6, "#FF6B6B"], ["b", 0, 1.3, 0.31, 0.5, 0.08, 0.04, "#343A40"]], { hw: 0.45, hd: 0.3, top: 1.6 }, "말하기 어려우면 그림으로 그려 쏙 넣어도 돼.", "page", { burst: "💌" }),
      ...restroom().things,
    ],
    npcs: [npc("nabi", -16.4, -6.2, "냐옹! 먹고 싶은 만큼 말해 주렴.", "꼬르륵 소리가 부엌까지 들렸단다!"), npc("nuri", -3.6, 5, "허허, 복도에서는 사뿐사뿐 걷자꾸나.", "길을 모르면 언제든 물어보렴."), npc("somi", 8.2, -5.2, "어디가 아픈지 손가락으로 짚어도 돼요.", "마음이 콩닥거려도 와도 돼요."), npc("banjjak", -26.9, -5.2, "방송실 전구도 반짝반짝 닦았지!", "온 학교에 네 목소리가 들린단다."), npc("neuti", 14, -6.9, "교무실에는 선생님들이 있어요. 똑똑, 하고 들어와요.", "내 갈기에 새집이 생겼어요. 쉿!")],
  };
}

/* ---------- 2층 ---------- */

function second(): Pick<Stage, "decor" | "solids" | "things" | "npcs"> {
  const labs: [number, number][] = [[-20, -2.4], [-14.2, -2.4]];
  return {
    decor: [
      ...labs.flatMap(([x, z]) => [...put(K.table(2.4, 1.1, 0.9, "#845EF7"), x, 0, z), ...jar(x - 0.6, 0.9, z, "#FF6B6B"), ...jar(x, 0.9, z, "#4DABF7"), ...jar(x + 0.6, 0.9, z, "#51CF66"), ...put(K.stool("#FFD43B"), x, 0, z + 1)]),
      ...put(K.bookshelf(2.6, 3, "#B197FC"), -13.8, 0, -7.5),
      // 미술실: 이젤 셋, 벽 그림
      ...[-10.6, -3.4].flatMap((x, i): Part[] => [["b", x - 0.4, 0.9, -2.2, 0.08, 1.9, 0.08, "#8A5A3C", 0, 0, 0.16], ["b", x + 0.4, 0.9, -2.2, 0.08, 1.9, 0.08, "#8A5A3C", 0, 0, -0.16], ["b", x, 1.25, -2.1, 1.2, 1, 0.07, "#FFFFFF"], ["s", x, 1.25, -2.04, 0.6, 0.5, 0.05, C[i * 3]]]),
      ...frames(-10.8, -7.8, 2, 1.1),
      // 음악실: 음표 벽
      ...range(5).flatMap((i): Part[] => [["s", -0.9 + i * 1.5, 1.25 + Math.sin(i * 1.7) * 0.25, -7.8, 0.36, 0.3, 0.06, C[i]], ["b", -0.74 + i * 1.5, 1.6 + Math.sin(i * 1.7) * 0.25, -7.8, 0.07, 0.7, 0.05, C[i]]]),
      // 도서실: 책장 넷과 둥근 책상
      ...[8.8, 11.9, 15].flatMap((x, i) => put(K.bookshelf(2.8, 4, "#D9A05B", i + 2), x, 0, -7.5)),
      ...put(K.roundTable(1, 0.8, "#FFC078"), 9.4, 0, -2.6), ["b", 9.2, 0.84, -2.6, 0.5, 0.06, 0.4, "#FF6B6B"], ["b", 9.8, 0.84, -2.4, 0.5, 0.06, 0.4, "#4DABF7"],
      ...restroom().decor,
    ],
    solids: [
      ...labs.map(([x, z]): Solid => ({ x, z, hw: 1.2, hd: 0.55, top: 0.95 })), { x: -13.8, z: -7.5, hw: 1.3, hd: 0.35, top: 2.2 },
      ...[-10.6, -3.4].map((x): Solid => ({ x, z: -2.2, hw: 0.6, hd: 0.25, top: 1.8 })),
      ...[8.8, 11.9, 15].map((x): Solid => ({ x, z: -7.5, hw: 1.4, hd: 0.35, top: 2.8 })), { x: 9.4, z: -2.6, r: 1, top: 0.85 },
    ],
    things: [
      item("lab", "부글부글 실험대", "🌋", -17, -5.6, [...K.table(2.8, 1.3, 0.9, "#5F3DC4"), ["k", 0, 1.5, 0, 1.5, 1.2, 1.3, "#A0714F"], ["s", 0, 2.1, 0, 0.5, 0.24, 0.5, "*#FF6B6B"]], { hw: 1.4, hd: 0.65, top: 1 }, "화산 모형이야! 안에서 꼬르륵 소리가 나.", "bubble", { burst: "🫧", tag: true, reach: 1.9 }),
      item("pc", "그림 컴퓨터", "💻", -25, -5.4, [...K.table(1.8, 0.9, 0.85, "#FFFFFF"), ["b", 0, 1.35, -0.1, 1.1, 0.75, 0.08, "#343A40"], ["b", 0, 1.35, -0.04, 1, 0.64, 0.04, "*#74C0FC"], ["b", 0, 0.9, 0.24, 0.8, 0.05, 0.26, "#CED4DA"]], { hw: 0.9, hd: 0.45, top: 1 }, "마우스를 딸깍! 고양이가 튀어나와 야옹 했어!", "click", { burst: "🖱️🐱", tag: true }),
      item("keys", "통통 글자판", "⌨️", -23.1, -2.6, [["b", 0, 0.16, 0, 1.1, 0.32, 1.7, "#495057"], ...range(8).map((i): Part => ["b", -0.25 + (i % 2) * 0.5, 0.36, -0.6 + Math.floor(i / 2) * 0.4, 0.4, 0.14, 0.32, C[i % 7]])], { hw: 0.5, hd: 0.8, top: 0.4 }, "발로 콩콩! 가나다라… 방귀라고 써졌어!", "xylo", { burst: "🔤", stand: [-24.3, -2.4] }),
      item("film", "커다란 영화", "🎬", 25, -7.5, [["b", 0, 1.7, 0, 4.4, 2.2, 0.12, "#343A40"], ["b", 0, 1.7, 0.07, 4.1, 1.9, 0.04, "*#FFF3BF"], ["s", -0.8, 1.6, 0.1, 0.9, 0.8, 0.06, "#FF922B"], ["s", 0.9, 1.5, 0.1, 0.7, 0.6, 0.06, "#51CF66"]], { hw: 2.2, hd: 0.15, top: 2.8 }, "주인공이 화면 밖으로 손을 흔들었어! 안녕?", "chime", { burst: "🍿", stand: [25, -5.9], reach: 2 }),
      item("beanfilm", "영화 자루", "🍿", 24, -3.4, K.beanbag("#FFD43B"), { hw: 0.6, hd: 0.5, top: 0.4 }, "푹 앉아서 보니까 팝콘이 저절로 날아와!", "nom", { act: { t: "sit", at: [24, 0.5, -3.3], ry: Math.PI }, reach: 2, stand: [24, -2] }),
      item("bones", "뼈다귀 씨", "🦴", -21, -6.8, [["c", 0, 0.1, 0, 0.8, 0.2, 0.8, "#495057"], ["c", 0, 1.1, 0, 0.12, 1.5, 0.12, "#FFFFFF"], ["s", 0, 2.15, 0, 0.62, 0.6, 0.56, "#FFFFFF"], ["s", -0.13, 2.2, 0.24, 0.16, 0.18, 0.1, "#343A40"], ["s", 0.13, 2.2, 0.24, 0.16, 0.18, 0.1, "#343A40"], ...range(4).map((i): Part => ["b", 0, 1.65 - i * 0.2, 0.04, 0.8 - i * 0.1, 0.08, 0.2, "#F1F3F5"]), ["c", -0.5, 1.3, 0, 0.09, 0.9, 0.09, "#FFFFFF", 0, 0, 0.5], ["c", 0.5, 1.3, 0, 0.09, 0.9, 0.09, "#FFFFFF", 0, 0, -0.5]], { hw: 0.4, hd: 0.4, top: 2.4 }, "달그락달그락! 뼈다귀 씨가 간지럼을 탔어!", "xylo", { burst: "🦴", stand: [-20.4, -5.4] }),
      item("scope", "현미경", "🔬", -19, -6.9, [...K.table(1.2, 0.8, 0.9, "#845EF7"), ["b", 0, 1, 0, 0.4, 0.1, 0.4, "#343A40"], ["c", 0, 1.35, 0, 0.16, 0.6, 0.16, "#495057", 0.3], ["c", 0, 1.1, 0.06, 0.34, 0.05, 0.34, "#74C0FC"]], { hw: 0.6, hd: 0.4, top: 1 }, "개미 콧구멍이 수박만 하게 보여!", "discover", { burst: "🐜" }),
      item("paint", "물감 탁자", "🎨", -7, -5.4, [...K.table(3, 1.4, 0.85, "#FFF3BF"), ...range(5).map((i): Part => ["c", -1.1 + i * 0.55, 0.98, 0, 0.4, 0.24, 0.4, C[i]]), ["b", 0, 0.9, 0.4, 1.6, 0.03, 0.5, "#FFFFFF"]], { hw: 1.5, hd: 0.7, top: 0.9 }, "빨강이랑 노랑이 만나면 뭐가 될까?", "pour", { burst: "🎨", tag: true, reach: 1.9 }),
      item("clay", "찰흙 물레", "🏺", -4, -6.4, [["c", 0, 0.35, 0, 1, 0.7, 1, "#8A5A3C"], ["c", 0, 0.75, 0, 0.9, 0.1, 0.9, "#CED4DA"], ["s", 0, 1.05, 0, 0.6, 0.6, 0.6, "#C98F5C"]], { hw: 0.5, hd: 0.5, top: 1 }, "빙글빙글… 꽃병이 아니라 똥이 됐다!", "squirt", { burst: "💩" }),
      item("band", "지휘대", "🪄", 2.5, -3.2, [["b", 0, 0.14, 0, 1.6, 0.28, 1.2, "#D9A05B"], ["b", 0, 0.9, -0.5, 0.1, 1.5, 0.1, "#343A40"], ["b", 0, 1.6, -0.4, 0.9, 0.6, 0.06, "#FFFFFF", -0.3]], { hw: 0.8, hd: 0.6, top: 0.3 }, "막대를 휘두르면 악기들이 깨어나!", "magic", { burst: "🎵", tag: true, stand: [2.5, -1.8], reach: 1.9 }),
      item("piano", "피아노", "🎹", -0.4, -6.4, K.piano(), { hw: 1, hd: 0.5, top: 1.2 }, "딩동댕! 발가락으로도 쳐 볼까?", "piano", { burst: "🎶" }),
      item("drum", "큰북", "🥁", 5.4, -6, [["c", 0, 0.9, 0, 1.6, 0.8, 1.6, "#FF6B6B", Math.PI / 2], ["c", 0, 0.9, 0.42, 1.5, 0.04, 1.5, "#FFF9DB", Math.PI / 2], ["b", 0, 0.1, 0, 1.2, 0.2, 0.9, "#8A5A3C"]], { hw: 0.85, hd: 0.45, top: 1.7 }, "둥! 배꼽까지 울렸어!", "drum", { burst: "💥" }),
      item("books", "이야기 책장", "📚", 15.4, -4, [["b", 0, 0.5, 0, 1.6, 1, 0.8, "#845EF7"], ["b", -0.3, 1.1, 0, 0.7, 0.14, 0.5, "#FFFFFF"], ["b", 0.35, 1.15, 0, 0.14, 0.5, 0.5, "#FF922B"]], { hw: 0.8, hd: 0.4, top: 1.1 }, "책을 펼치니 공룡이 하품을 했어!", "page", { burst: "🦖", tag: true }),
      item("bean", "책 읽는 자루", "🫘", 12.4, -3, K.beanbag("#FFA94D"), { hw: 0.6, hd: 0.5, top: 0.4 }, "푹! 자루가 나를 삼켰다. 나른해…", "bounce", { act: { t: "sit", at: [12.4, 0.5, -2.9] }, reach: 2 }),
      item("globe", "지구본", "🌍", 8.4, -5, [["c", 0, 0.5, 0, 0.14, 1, 0.14, "#8A5A3C"], ["s", 0, 1.3, 0, 0.9, 0.9, 0.9, "#4DABF7"], ["s", 0.14, 1.4, 0.2, 0.5, 0.4, 0.5, "#51CF66"]], { hw: 0.4, hd: 0.4, top: 1.7 }, "빙그르르! 북극곰이 어지럽대!", "whoosh", { burst: "🌍", stand: [9.5, -4.7] }),
      ...restroom().things,
    ],
    npcs: [npc("sagak", 13.8, -1.6, "쉿… 지금 아주 중요한 쪽이야.", "천천히 읽으면 그림이 움직여."), npc("tori", -26.7, -3, "깡총! 모르는 건 물어보면 금방이야.", "6학년 타자 대장이 바로 나야!"), npc("dahae", -9, -3.8, "에헴! 내가 다 칠해… 아니, 같이 칠하자!", "내 방망이도 물감 범벅이야!")],
  };
}

/* ---------- 3층 ---------- */

function third(): Pick<Stage, "decor" | "solids" | "things" | "npcs"> {
  const desks: [number, number][] = [[-20.2, -3.4], [-17.4, -3.4], [-14.6, -3.4]];
  return {
    decor: [
      ...desks.flatMap(([x, z], i) => put(desk(C[i % 7]), x, 0, z)),
      ...put(K.bunting(8), -17, 3.9, -7.5),
      // 돌봄교실: 폭신 매트와 낮은 책장
      ...put(K.bookshelf(2.6, 2, "#F783AC", 3), -5, 0, -7.5), ...frames(-10.9, -7.8, 2, 1.1),
      ["c", -7.6, 0.04, -4.4, 5, 0.06, 4, "#B2F2BB"],
      // 방과후 교실
      ...put(K.kitchen(3.4, "#FFD43B"), -0.8, 0, -7.4), ...put(K.fridge(), -2.3, 0, -4.9, Math.PI / 2, 0.8),
      // 강당: 무대와 막
      ["b", 11.5, 0.3, -7, 9, 0.6, 1.6, "#C98F5C"], ["b", 7.6, 1.9, -7.5, 1, 2.8, 0.3, "#FA5252"], ["b", 15.4, 1.9, -7.5, 1, 2.8, 0.3, "#FA5252"], ["b", 11.5, 3.4, -7.5, 9, 0.6, 0.3, "#FA5252"],
      ["t", 11.5, 0.05, -2.2, 3.4, 3.4, 0.16, "#FFFFFF", Math.PI / 2],
      ...restroom().decor,
    ],
    solids: [
      ...desks.map(([x, z]): Solid => ({ x, z, hw: 0.9, hd: 0.5, top: 0.86 })), { x: -5, z: -7.5, hw: 1.3, hd: 0.35, top: 1.6 },
      { x: -0.8, z: -7.4, hw: 1.7, hd: 0.5, top: 1.1 }, { x: -2.3, z: -4.9, hw: 0.5, hd: 0.6, top: 1.9 },
      { x: 11.5, z: -7, hw: 4.5, hd: 0.8, top: 0.6 },
      // 통통 매트 둘
      ...[8.4, 14.8].map((x, i): Solid => ({ x, z: -4, r: 1.1, top: 0.5, bounce: 11 + i * 2, parts: [["c", 0, 0.3, 0, 2.2, 0.4, 2.2, C[i * 3]], ["c", 0, 0.5, 0, 1.8, 0.06, 1.8, "#343A40"]] })),
    ],
    things: [
      item("board", "칠판", "🖍️", -17, -7.7, put(K.board(4.6, 1.3), 0, 1.5, 0), { hw: 2.4, hd: 0.2, top: 2.4 }, "칠판에 내 얼굴을 그려 봤어. 헤헤!", "chalk", { act: { t: "go", href: "/play" }, label: "학교 탐험", stand: [-17, -6.4], reach: 2.2 }),
      item("seat", "내 자리", "🪑", -17.4, 0.1, [...put(K.table(1.8, 1, 0.85, "#FFD8A8"), 0, 0, -0.95), ["b", -0.3, 0.89, -0.95, 0.5, 0.05, 0.5, "#FF6B6B"], ...K.chair("#FF8787").map((p): Part => p)], undefined, "여기가 내 자리! 폭신!", "bounce", { act: { t: "sit", at: [-17.4, 0.58, 0], ry: Math.PI }, stand: [-16, 0.2], tag: true }),
      item("desk", "자유 교실", "🖍️", -20.2, -0.8, [...K.table(1.7, 0.9, 0.85, "#FFE8CC"), ["b", -0.3, 0.88, 0, 0.5, 0.05, 0.5, "#4DABF7"], ["b", 0.35, 0.9, 0.1, 0.4, 0.04, 0.06, "#FFD43B"]], { hw: 0.9, hd: 0.5, top: 0.86 }, "자유 교실에서 마음껏 그리고 놀아 볼까?", "click", { act: { t: "go", href: "/classroom" }, stand: [-20.2, 0.5], tag: true }),
      item("timetable", "시간표", "🗓️", -13.6, -7.7, put([["b", 0, 0, 0, 1.3, 1.5, 0.08, "#FFFFFF"], ...range(20).map((i): Part => ["b", -0.46 + (i % 5) * 0.23, 0.48 - Math.floor(i / 5) * 0.3, 0.06, 0.19, 0.25, 0.02, C[(i * 3) % 7]])], 0, 1.7, 0), { hw: 0.7, hd: 0.15, top: 2.5 }, "국어, 수학, 그리고 즐거운 생활! 밥은 어디 있지?", "page", { stand: [-14, -6.5] }),
      item("plant", "교실 화분", "🪴", -12.7, -2.1, K.plant(1), { hw: 0.4, hd: 0.4, top: 1.3 }, "꿀꺽꿀꺽! 화분이 트림을 했어. 꺼억!", "burp", { burst: "💧", stand: [-12.9, -0.9] }),
      item("hook", "가방 고리", "🎒", -21.3, -5.6, put([["b", 0, 1.3, -0.3, 2, 0.2, 0.12, "#D9A05B"], ...[-0.7, 0, 0.7].flatMap((x, i): Part[] => [["b", x, 0.85, -0.12, 0.5, 0.7, 0.3, C[i * 2]], ["b", x, 0.75, 0.06, 0.34, 0.3, 0.1, "#FFF3BF"]])], 0, 0, 0, Math.PI / 2), { hw: 0.3, hd: 1, top: 1.4 }, "가방이 대롱대롱! 제자리 쏙!", "zip", { stand: [-20, -5.4], burst: "🎒" }),
      item("locker", "사물함", "🗄️", -13, -5.4, put(K.locker(3), 0, 0, 0, -Math.PI / 2), { hw: 0.35, hd: 1.3, top: 1.9 }, "끼익! 작년 양말이 인사를 했어. 안녕?", "shelf", { stand: [-14.3, -5.4], burst: "🧦" }),
      item("hamster", "옆 반 햄스터", "🐹", -25, -6, [["b", 0, 0.45, 0, 2, 0.9, 0.9, "#D9A05B"], ["b", 0, 1.3, 0, 1.8, 0.8, 0.8, "#E7F5FF"], ["t", 0.4, 1.3, 0.42, 0.6, 0.6, 0.16, "#FF922B"], ["s", -0.3, 1.1, 0.42, 0.34, 0.3, 0.2, "#FFC078"]], { hw: 1, hd: 0.45, top: 1.8 }, "쳇바퀴가 너무 빨라! 햄스터가 프로펠러가 됐어!", "squeak", { burst: "🐹💨", tag: true }),
      item("cushion", "옆 반 방석", "🟡", -23.2, -2.8, [["c", 0, 0.14, 0, 1.3, 0.28, 1.3, "#FFD43B"], ["s", 0, 0.3, 0, 0.3, 0.1, 0.3, "#F59F00"]], undefined, "뿌웅! 방귀 방석이었잖아! 으하하!", "toot", { burst: "💨" }),
      item("baduk", "알까기 탁자", "⚫", 25, -5, [...K.table(2.2, 1.4, 0.7, "#E8B468"), ...range(7).map((i): Part => ["c", -0.75 + (i % 4) * 0.5, 0.78, -0.3 + Math.floor(i / 4) * 0.6, 0.28, 0.1, 0.28, i % 2 ? "#343A40" : "#FFFFFF"])], { hw: 1.1, hd: 0.7, top: 0.8 }, "톡! 까만 돌이 데굴데굴, 어디까지 가니?", "tick", { burst: "⚪", tag: true, reach: 1.9 }),
      item("top", "거인 팽이", "🌀", 27, -2, [["k", 0, 0.5, 0, 1, 0.9, 1, "#845EF7", Math.PI], ["c", 0, 1, 0, 1.1, 0.14, 1.1, "#FFD43B"], ["c", 0, 1.2, 0, 0.14, 0.4, 0.14, "#FF6B6B"]], { hw: 0.5, hd: 0.5, top: 1.3 }, "빙글빙글빙글! 학교가 도는 거야, 내가 도는 거야?", "whoosh", { burst: "🌀", stand: [25.8, -1.4] }),
      item("care", "출석 나무", "🌳", -11.2, -5, [["c", 0, 0.8, 0, 0.3, 1.6, 0.3, "#8A5A3C"], ["s", 0, 1.9, 0, 1.3, 1.1, 0.7, "#51CF66"], ...range(5).map((i): Part => ["s", Math.cos(i * 1.3) * 0.42, 1.9 + Math.sin(i * 1.3) * 0.34, 0.34, 0.22, 0.22, 0.12, C[i]])], { hw: 0.35, hd: 0.35, top: 2.3 }, "내 열매를 나무에 콕! 나 왔어요!", "ding", { burst: "🍎", tag: true, stand: [-10, -4.6] }),
      item("tower", "블록 놀이", "🧱", -6, -5, K.blocks(), { hw: 0.9, hd: 0.6, top: 0.9 }, "높이높이! 천장까지 쌓아 보자!", "click", { burst: "🧱", tag: true }),
      item("snack", "간식 탁자", "🍪", -9.2, -2, [...K.roundTable(0.9, 0.6, "#FFD8A8"), ["c", 0, 0.66, 0, 0.7, 0.08, 0.7, "#FFFFFF"], ["s", -0.14, 0.74, 0, 0.26, 0.14, 0.26, "#C98F5C"], ["s", 0.16, 0.74, 0.06, 0.26, 0.14, 0.26, "#8A5A3C"]], { hw: 0.9, hd: 0.9, top: 0.65 }, "바사삭! 과자가 노래를 해.", "crunch", { burst: "🍪" }),
      item("sofa", "폭신 소파", "🛋️", -4.1, -2.4, put(K.sofa(2.4, "#B197FC"), 0, 0, 0, -Math.PI / 2), { hw: 0.55, hd: 1.2, top: 0.6 }, "잠깐만 누울게… 쿠울.", "bounce", { act: { t: "sit", at: [-4.2, 0.6, -2.4], ry: -Math.PI / 2, sleep: true }, stand: [-5.6, -2.2], reach: 2 }),
      item("cook", "주먹밥 탁자", "🍙", 1.6, -5, [...K.table(2.6, 1.2, 0.9, "#FFFFFF"), ["s", -0.5, 1.1, 0, 0.6, 0.5, 0.5, "#FFFFFF"], ["b", -0.5, 0.98, 0.2, 0.3, 0.24, 0.1, "#343A40"], ["c", 0.6, 1, 0, 0.7, 0.2, 0.7, "#FF922B"]], { hw: 1.3, hd: 0.6, top: 0.95 }, "밥알이 데굴데굴 굴러가고 싶대!", "nom", { burst: "🍙", tag: true, reach: 1.9 }),
      item("robot", "꼬마 로봇", "🤖", 4.8, -5.4, [["b", 0, 0.7, 0, 0.8, 0.8, 0.6, "#4DABF7"], ["b", 0, 1.4, 0, 0.7, 0.5, 0.5, "#E7F5FF"], ["s", -0.16, 1.42, 0.25, 0.14, 0.14, 0.08, "*#FFD43B"], ["s", 0.16, 1.42, 0.25, 0.14, 0.14, 0.08, "*#FFD43B"], ["c", 0, 1.8, 0, 0.05, 0.3, 0.05, "#343A40"], ["s", 0, 1.98, 0, 0.16, 0.16, 0.16, "*#FF6B6B"], ["b", -0.2, 0.15, 0, 0.24, 0.3, 0.4, "#343A40"], ["b", 0.2, 0.15, 0, 0.24, 0.3, 0.4, "#343A40"]], { hw: 0.45, hd: 0.4, top: 1.9 }, "삐빅! 나는 방귀 소리도 낼 수 있다. 뿌웅!", "toot", { burst: "🤖" }),
      item("jump", "하늘 뜀틀", "🚀", 11.5, -2.2, [["c", 0, 0.12, 0, 1.7, 0.24, 1.7, "#FFD43B"], ["k", 0, 0.28, 0, 0.9, 0.1, 0.9, "#FF6B6B"]], undefined, "하나, 둘, 셋, 슈웅!", "jump", { act: { t: "launch", v: [0, 15, 0] }, burst: "⭐", tag: true, stand: [11.5, -2], reach: 1.6 }),
      item("ball", "커다란 공", "🏐", 16, -1, [["s", 0, 0.9, 0, 1.8, 1.8, 1.8, "#FF922B"], ["t", 0, 0.9, 0, 1.84, 1.84, 0.3, "#FFFFFF"]], { hw: 0.85, hd: 0.85, top: 1.7 }, "데구르르… 공이 재채기를 했다. 에취!", "boing", { burst: "💨", stand: [14.4, -0.4] }),
      ...restroom().things,
    ],
    npcs: [npc("bori", -19, -6.4, "어서 와요. 우리 반은 3층 첫 번째 교실이에요.", "모르는 건 손을 들고 물어봐요."), npc("maekom", -26.8, -3.4, "에취! 앗, 옆 반 칠판이 따끈해졌어.", "여기는 2반이야. 놀러 와도 돼!"), npc("bangah", -8, -6.6, "돌봄교실 이야기 할머니란다. 편히 쉬렴.", "오늘은 누가 낮잠을 잤게? 바로 나란다!"), npc("kkokkal", 3.6, -2.6, "포항항! 오늘 모자는 요리사 모자야!", "내 모자 속에 밥풀이 있어. 쉿!"), npc("hotteok", 9.4, -1.2, "어흥! 강당에서는 마음껏 뛰어도 돼!", "내가 뛰면 학교가 쿵쿵 울려!")],
  };
}

const BASE: Record<FloorNo, () => Pick<Stage, "decor" | "solids" | "things" | "npcs">> = { 1: first, 2: second, 3: third };

/** 그 층의 모습(할 일 없이 자유롭게 둘러볼 때) */
export function floorStage(f: FloorNo, side: Start = f === 1 ? "door" : "w"): Stage {
  const s = shell(f);
  const b = BASE[f]();
  return {
    id: `school-${f}`,
    name: `새싹 초등학교 ${f}층`,
    emoji: "🏫",
    mode: "room",
    hw: HW,
    hd: HD,
    start: typeof side !== "string" ? side : side === "door" ? [0, 5.4] : landing(side),
    noExit: f !== 1,
    home: "school",
    floors: s.floors,
    decor: [...s.parts, ...b.decor],
    solids: [...s.solids, ...b.solids],
    things: [...b.things, ...wells(f)],
    npcs: b.npcs,
    zones: s.zones,
    kids: KIDS[f],
    hello: { who: "pet", text: f === 1 ? "1층이다! 밥 냄새가 솔솔 나." : f === 2 ? "2층이다! 신기한 방이 줄줄이 있어." : "3층이다! 우리 반이 있는 곳이야." },
    quest: { name: "둘러보기", emoji: "👀", ask: "가고 싶은 방에 들어가 보자!", to: "", toName: "", items: [], done: [] },
  };
}

/** 복도를 오가는 친구들 */
const KIDS: Record<FloorNo, NonNullable<Stage["kids"]>> = {
  1: [{ species: "puppy", color: "lemon", from: [-18, 3.4], to: [-8, 3.6], pace: 1.5 }, { species: "cat", color: "mint", from: [16, 5.8], to: [6, 5.9], pace: 1.2 }],
  2: [{ species: "bunny", color: "sky", from: [-16, 3.6], to: [-5, 3.5], pace: 1.3 }, { species: "bear", color: "lavender", from: [14, 5.9], to: [3, 5.8], pace: 1.1 }],
  3: [{ species: "dino", color: "peach", from: [-12, 3.5], to: [-2, 3.6], pace: 1.4 }, { species: "puppy", color: "mint", from: [15, 5.8], to: [5, 5.9], pace: 1.6 }],
};

/** 안내도에서 고른 방 앞(복도) */
export const roomDoor = (f: FloorNo, i: number): [number, number] => {
  const r = ROOMS[f][i];
  return [r.door ?? (r.x0 + r.x1) / 2, 3.2];
};
/** 물건이나 인물이 있는 방 번호(복도면 -1) */
export function roomOf(f: FloorNo, x: number, z: number): number {
  return z > FRONT ? -1 : ROOMS[f].findIndex((r) => x >= r.x0 && x <= r.x1);
}
/** 물건이나 인물이 있는 쪽 계단 */
export function sideOf(f: FloorNo, id: string): Side {
  const st = BASE[f]();
  const x = id.startsWith("npc:") ? (st.npcs.find((n) => n.who === id.slice(4))?.x ?? 0) : (st.things.find((t) => t.id === id)?.x ?? 0);
  return x < 0 ? "w" : "e";
}
