/** 건물 7채의 걸어 다니는 실내. 물건 이름·말·활동은 lib/inside.ts(그림책 같은 2D 실내와 같은 데이터)를 그대로 쓴다 */
import { INSIDE_IDS, INSIDES, type InsideId } from "./inside";
import { put, type Act, type Floor, type Npc, type P3, type Part, type Quest, type Stage, type Thing } from "./stage";
import * as K from "./stage-kit";
import type { Sfx } from "./sfx";

type Box = { hw: number; hd: number; top: number };
type More = { burst?: string; act?: Act; stand?: [number, number]; y?: number; ry?: number; reach?: number };

/** inside.ts의 물건을 3D 자리에 놓는다 */
function spot(room: InsideId, id: string, x: number, z: number, parts: Part[], solid?: Box, more: More = {}): Thing {
  const s = INSIDES[room].spots.find((q) => q.id === id)!;
  return { id, label: s.label, emoji: s.emoji, x, z, parts, solid, line: s.line, sfx: s.sfx, act: s.kind === "go" ? { t: "go", href: s.href! } : { t: "say" }, tag: s.kind === "go", ...more };
}
/** 새로 놓는 물건 */
function item(id: string, label: string, emoji: string, x: number, z: number, parts: Part[], solid: Box | undefined, line: string, sfx: Sfx, more: More = {}): Thing {
  return { id, label, emoji, x, z, parts, solid, line, sfx, act: { t: "say" }, ...more };
}
const seat = (x: number, z: number, y: number, ry = 0): Act => ({ t: "sit", at: [x, y, z], ry });
const floor = (x0: number, z0: number, x1: number, z1: number, kind: Floor["kind"], color: string, y = 0.01): Floor => ({ x: (x0 + x1) / 2, z: (z0 + z1) / 2, w: x1 - x0, d: z1 - z0, kind, color, y });
/** 바깥벽: 북쪽·양옆은 높게, 남쪽은 낮은 턱(안이 보이게) */
const shell = (hw: number, hd: number, c: string): [number, number, number, number, number, string][] => [
  [-hw, -hd, hw, -hd, 4, c],
  [-hw, -hd, -hw, hd, 3.2, c],
  [hw, -hd, hw, hd, 3.2, c],
  [-hw, hd, -1.4, hd, 0.35, c],
  [1.4, hd, hw, hd, 0.35, c],
];
const mat = (hd: number): Part[] => [["b", 0, 0.03, hd - 0.8, 2.4, 0.05, 1.1, "#F783AC"], ["b", 0, 0.05, hd - 0.8, 2, 0.05, 0.8, "#FFDEEB"]];
const pickAt = (emoji: string, list: P3[]) => list.map(([x, y, z], i) => ({ id: `i${i}`, emoji, x, y, z }));
const npc = (who: Npc["who"], x: number, z: number, lines: string[], id?: string, ry = 0): Npc => ({ who, x, z, lines, id, ry });

function room(id: InsideId, s: Omit<Stage, "id" | "name" | "emoji" | "mode" | "hello">): Stage {
  return { id, name: INSIDES[id].place, emoji: "🚪", mode: "room", hello: { who: INSIDES[id].host, text: INSIDES[id].hello }, ...s };
}

/* ---------- 학교: 교실·급식실·보건실·화장실·복도 ---------- */

function school(): Stage {
  const w = K.walls([...shell(15, 9, "#FFF0D0"), [-3, -9, -3, 2, 2.3, "#FFE3B3"], [6, -9, 6, 2, 2.3, "#D3F0E0"], [-15, 2, -7.4, 2, 1.2, "#FFE3B3"], [-5.4, 2, 0.3, 2, 1.2, "#FFE3B3"], [2.6, 2, 8.6, 2, 1.2, "#D3F0E0"], [10.8, 2, 15, 2, 1.2, "#D3F0E0"], [6, -3.4, 11, -3.4, 1.2, "#D0EBFF"], [13, -3.4, 15, -3.4, 1.2, "#D0EBFF"]]);
  const desks: [number, number][] = [[-12.4, -4], [-9, -4], [-5.6, -4], [-12.4, -1.2], [-5.6, -1.2]];
  const classmates: Npc[] = [npc("popo", -12.4, 0.2, ["삐약! 내 짝꿍 할래?", "내 자리는 창가야. 햇살이 따뜻해!"]), npc("tori", 5, 5.2, ["깡총! 복도에서는 걸어 다녀. 나처럼… 앗, 뛰었다!"])];
  return room("school", {
    hw: 15,
    hd: 9,
    start: [0, 7],
    floors: [floor(-15, -9, -3, 2, "wood", "#E9BE84"), floor(-3, -9, 6, 2, "tile", "#FFF3BF"), floor(6, -9, 15, -3.4, "tile", "#D3F9D8"), floor(6, -3.4, 15, 2, "tile", "#D0EBFF"), floor(-15, 2, 15, 9, "wood", "#F3D3A2")],
    decor: [
      ...w.parts,
      ...mat(9),
      ...desks.flatMap(([x, z]) => [...put(K.table(1.7, 0.9, 0.85, "#FFE8CC"), x, 0, z), ...put(K.chair(K.RAINBOW[Math.abs(Math.round(x + z)) % 7]), x, 0, z + 0.95, Math.PI)]),
      ...put(K.windowed(2.2, 1.6, "#B2F2BB"), -5.2, 2.2, -8.8),
      ...put(K.windowed(2.4, 1.5, "#FFE066"), 3.6, 2.2, -8.8),
      ...put(K.windowed(2.4, 1.5, "#A5D8FF"), 10.4, 2.2, -8.8),
      ...put(K.bunting(11), -9, 3.7, -8.6),
      ...put(K.table(6, 1.1, 0.9, "#FFC078"), 1.5, 0, -3),
      ...put(K.table(6, 1.1, 0.9, "#FFC078"), 1.5, 0, -0.4),
      ...[-0.6, 1.5, 3.6].flatMap((x) => [["c", x, 0.94, -3, 0.6, 0.06, 0.6, "#FFFFFF"], ["s", x, 1, -3, 0.3, 0.2, 0.3, "#FF922B"], ["c", x, 0.94, -0.4, 0.6, 0.06, 0.6, "#FFFFFF"], ["s", x, 1, -0.4, 0.3, 0.2, 0.3, "#51CF66"]] as Part[]),
      ...put(K.kitchen(4.5, "#FFA94D"), 0.4, 0, -8.2),
      ...put(K.pendant("#FF922B"), 1.5, 2.8, -3),
      ...put(K.pendant("#845EF7"), -9, 2.9, -3),
      ...put(K.plant(0.9), 14.2, 0, 8),
      ...put(K.plant(0.9), -14.2, 0, 8),
      ...put(K.board(3.4, 1.3, "#FFF9DB"), 10, 2, -3.2),
      // 복도 그림 전시
      ...[-13, -11.6, -10.2].flatMap((x, i): Part[] => [["b", x, 0.75, 2.14, 1, 0.7, 0.04, "#FFFFFF"], ["s", x, 0.75, 2.17, 0.4, 0.4, 0.03, K.RAINBOW[i * 2]]]),
    ],
    solids: [...w.solids, ...desks.map(([x, z]) => ({ x, z, hw: 0.9, hd: 0.5, top: 0.86 })), { x: 1.5, z: -3, hw: 3, hd: 0.55, top: 0.92 }, { x: 1.5, z: -0.4, hw: 3, hd: 0.55, top: 0.92 }, { x: 0.4, z: -8.2, hw: 2.3, hd: 0.5, top: 1.1 }],
    things: [
      spot("school", "board", -9, -8.8, put([...K.board(5, 1.9), ["b", -1.2, 0.3, 0.1, 1.4, 0.07, 0.02, "#FFFFFF"], ["b", 0.9, 0.1, 0.1, 1.8, 0.07, 0.02, "#FFD43B"], ["b", -1, -0.3, 0.1, 1, 0.07, 0.02, "#FFC9C9"]], 0, 2, 0), { hw: 2.6, hd: 0.2, top: 3 }, { stand: [-9, -7.4], reach: 2.6 }),
      spot("school", "desk", -9, -1.2, [...K.table(1.8, 1, 0.85, "#FFD8A8"), ["b", -0.3, 0.88, 0, 0.5, 0.05, 0.6, "#4DABF7"], ["b", 0.4, 0.9, 0.1, 0.4, 0.04, 0.06, "#FFD43B"]], { hw: 0.9, hd: 0.5, top: 0.86 }),
      spot("school", "timetable", -12.8, -8.8, put([["b", 0, 0, 0, 1.3, 1.6, 0.08, "#FFFFFF"], ...[0, 1, 2, 3, 4].flatMap((c) => [0, 1, 2, 3].map((r): Part => ["b", -0.46 + c * 0.23, 0.5 - r * 0.32, 0.06, 0.19, 0.26, 0.02, K.RAINBOW[(c + r * 2) % 7]]))], 0, 2, 0), { hw: 0.7, hd: 0.15, top: 2.8 }, { stand: [-12.8, -7.4] }),
      spot("school", "locker", -2.6, 2.55, K.locker(6), { hw: 2.5, hd: 0.35, top: 1.9 }, { burst: "🎒" }),
      spot("school", "shoes", -8.6, 6.4, K.shoeRack(4), { hw: 1.25, hd: 0.35, top: 1.1 }, { burst: "👟" }),
      spot("school", "plant", -14, -7.2, K.plant(1.1), { hw: 0.4, hd: 0.4, top: 1.4 }, { burst: "💧" }),
      item("blocks", "의자", "🪑", -9, 0.1, K.chair("#FF8787"), undefined, "의자를 당겨 앉으면 선생님이 잘 보여!", "click", { act: seat(-9, 0.15, 0.55, Math.PI), ry: Math.PI, stand: [-7.7, 0.4] }),
      item("tray", "급식판", "🍛", 4.4, -7.6, [...K.table(1.6, 1, 0.95, "#FFFFFF"), ["b", 0, 1, 0, 1, 0.08, 0.7, "#ADB5BD"], ["s", -0.25, 1.06, 0, 0.36, 0.22, 0.36, "#FFFFFF"], ["s", 0.22, 1.06, -0.1, 0.3, 0.2, 0.3, "#FF922B"], ["s", 0.22, 1.06, 0.18, 0.26, 0.18, 0.26, "#51CF66"]], { hw: 0.8, hd: 0.5, top: 1 }, "냠냠! 먹고 싶은 만큼만 달라고 말해도 돼.", "nom", { burst: "🍚" }),
      item("nursebed", "보건실 침대", "🩹", 13.2, -6.4, K.bed("#A5D8FF"), { hw: 1, hd: 1.5, top: 0.7 }, "배가 아프면 여기 누워서 쉬어요.", "pop", { act: { t: "sit", at: [13.2, 0.9, -6], sleep: true }, stand: [11.6, -5.6], reach: 2 }),
      item("height", "키 재기", "📏", 7.4, -8.4, [["b", 0, 1.2, 0, 0.6, 2.4, 0.12, "#FFF3BF"], ...[0, 1, 2, 3, 4, 5, 6].map((i): Part => ["b", 0.12, 0.3 + i * 0.3, 0.07, 0.3, 0.04, 0.02, "#FF6B6B"]), ["b", 0, 0.05, 0.4, 0.8, 0.1, 0.8, "#4DABF7"]], { hw: 0.4, hd: 0.2, top: 2.4 }, "쑥쑥! 어제보다 조금 더 자랐나 봐!", "levelup", { burst: "🌱" }),
      item("toilet", "화장실", "🚽", 13.6, -2.2, K.toilet(), { hw: 0.4, hd: 0.5, top: 0.7 }, "급할 땐 손 들고 화장실 가고 싶어요!", "pour", { act: seat(13.6, -2, 0.6), stand: [12.4, -1.2], burst: "🧻", reach: 2 }),
      item("sink", "세면대", "🫧", 8, -2.8, K.sink("#74C0FC"), { hw: 0.5, hd: 0.35, top: 1 }, "뽀득뽀득, 손가락 사이도 씻어요.", "bubble", { burst: "🫧" }),
      item("bell", "학교 종", "🔔", 4.6, 2.6, [["c", 0, 0.9, 0, 0.1, 1.8, 0.1, "#8A5A3C"], ["k", 0, 1.9, 0, 0.7, 0.6, 0.7, "#FFD43B"], ["s", 0, 1.62, 0, 0.2, 0.2, 0.2, "#E67700"]], { hw: 0.3, hd: 0.3, top: 2 }, "땡땡땡! 쉬는 시간이다!", "bell", { burst: "🎵" }),
    ],
    npcs: [npc("bori", -6.8, -7, ["천천히 둘러봐요. 급할 것 없어요.", "모르는 건 손을 들고 물어보면 돼요."]), npc("nabi", 1.4, -6.6, ["냐옹! 오늘 반찬은 내가 만들었어!", "조금만 주세요, 하면 조금만 줄게."]), ...classmates],
    quest: q("흩어진 책", "📕", "복도랑 교실에 책이 흩어졌어요. 사물함에 넣어 줄래요?", "locker", "사물함", pickAt("📕", [[-13, 0.6, -2.6], [4.8, 0.6, -5], [11, 0.6, 6], [9.4, 0.6, -6]]), "bori", "와, 복도가 반짝반짝해요! 정리를 정말 잘하네요."),
  });
}
function q(name: string, emoji: string, ask: string, to: string, toName: string, items: Quest["items"], who: Quest["done"][number]["who"], text: string): Quest {
  return { name, emoji, ask, to, toName, items, done: [{ who, text }] };
}

/* ---------- 우리 집: 침실·욕실·부엌·거실 ---------- */

function home(): Stage {
  const w = K.walls([...shell(11, 8, "#FFE3D3"), [-3.4, -8, -3.4, -2.6, 2.2, "#D0EBFF"], [2.2, -8, 2.2, -2.6, 2.2, "#D0EBFF"], [-11, -0.8, -6.6, -0.8, 1.1, "#FFD8E4"], [-3.4, -2.6, -1.8, -2.6, 1.1, "#D0EBFF"], [0.6, -2.6, 2.2, -2.6, 1.1, "#D0EBFF"]]);
  return room("home", {
    hw: 11,
    hd: 8,
    start: [0, 6],
    floors: [floor(-11, -8, 11, 8, "wood", "#EBC391"), floor(-3.4, -8, 2.2, -2.6, "tile", "#C5F6FA", 0.02), floor(2.2, -8, 11, -2.6, "tile", "#FFF3BF", 0.02), floor(-9.6, -6.6, -4.4, -2, "carpet", "#FFDEEB", 0.03), floor(3, 0.6, 9, 5, "carpet", "#D0EBFF", 0.03)],
    decor: [
      ...w.parts,
      ...mat(8),
      ...put(K.windowed(2.2, 1.6, "#A5D8FF"), 6.6, 2.4, -7.8),
      ...put(K.pendant("#FF8787"), 6.4, 2.8, -3.6),
      ...put(K.roundTable(1, 0.85, "#FFC078"), 6.4, 0, -4),
      ...put(K.chair("#FF8787"), 4.9, 0, -4, Math.PI / 2),
      ...put(K.chair("#51CF66"), 7.9, 0, -4, -Math.PI / 2),
      ["c", 6.4, 0.95, -4, 0.5, 0.14, 0.5, "#FFFFFF"],
      ["s", 6.3, 1.05, -4, 0.22, 0.22, 0.22, "#FF6B6B"],
      ["s", 6.5, 1.05, -3.9, 0.22, 0.22, 0.22, "#FFD43B"],
      ...put(K.kitchen(4.4), 7, 0, -7.4),
      ...put(K.table(1.8, 1, 0.5), 5.8, 0, 2.6),
      ...put(K.plant(), 10.2, 0, 7),
      ...put(K.plant(0.8), -10.3, 0, 7.2),
      ["b", -9.9, 1.6, -7.85, 0.8, 0.9, 0.05, "#FFFFFF"],
      ["s", -9.9, 1.6, -7.8, 0.5, 0.5, 0.04, "#FFD43B"],
    ],
    solids: [...w.solids, { x: 6.4, z: -4, r: 1, top: 0.86 }, { x: 7, z: -7.4, hw: 2.2, hd: 0.45, top: 1.1 }, { x: 5.8, z: 2.6, hw: 0.9, hd: 0.5, top: 0.5 }],
    things: [
      spot("home", "bed", -8.2, -5.6, K.bed("#74C0FC"), { hw: 1, hd: 1.55, top: 0.8 }, { stand: [-6.6, -4], reach: 2.2 }),
      spot("home", "closet", -4.6, -7.4, K.wardrobe(), { hw: 1, hd: 0.45, top: 2.7 }),
      spot("home", "toys", -9.4, 1.6, K.toyBox(), { hw: 0.75, hd: 0.5, top: 0.8 }, { burst: "🧸" }),
      spot("home", "clock", 0, -7.8, put(K.clock(), 0, 2.9, 0), undefined, { stand: [0.2, -5.6], reach: 2.6 }),
      spot("home", "curtain", -8.4, -7.8, put(K.windowed(2, 1.4, "#FFC9DE"), 0, 2.6, 0), undefined, { stand: [-10, -6.4], reach: 2.4, burst: "🍃" }),
      item("nap", "낮잠", "💤", -5.4, 1.8, K.beanbag("#B197FC"), { hw: 0.6, hd: 0.5, top: 0.4 }, "새근새근… 딱 십 초만 잘게.", "chime", { act: { t: "sit", at: [-5.4, 0.55, 1.9], sleep: true }, reach: 2 }),
      item("sofa", "소파", "🛋️", 6, 5.8, put(K.sofa(3.4, "#FF8787"), 0, 0, 0, Math.PI), { hw: 1.7, hd: 0.5, top: 0.6 }, "푹신푹신! 여기가 제일 좋아.", "bounce", { act: seat(6, 5.6, 0.62, Math.PI), stand: [6, 4.4], reach: 2 }),
      item("tv", "텔레비전", "📺", 6, -1.6, K.tv(), { hw: 1.2, hd: 0.3, top: 1 }, "펫 만화가 나온다! 조금만 보고 끄자.", "song", { burst: "🎵" }),
      item("fridge", "냉장고", "🧊", 10.1, -7.3, K.fridge(), { hw: 0.6, hd: 0.5, top: 2.3 }, "우유 하나, 딸기 둘! 뭐 먹을까?", "open", { burst: "🍓" }),
      item("tub", "욕조", "🛁", -0.9, -7, K.bathtub(), { hw: 1.1, hd: 0.6, top: 0.8 }, "첨벙! 오리랑 같이 목욕하자.", "splash", { act: seat(-0.9, -6.9, 0.5), stand: [-1, -5.5], burst: "🫧", reach: 2 }),
      item("brush", "양치하기", "🪥", 1.5, -4.2, K.sink("#96F2D7"), { hw: 0.5, hd: 0.35, top: 1 }, "치카치카! 앞니 어금니 모두 반짝!", "bubble", { burst: "✨", stand: [0.6, -4] }),
      item("lamp", "불 켜기", "💡", -6.6, -7.4, K.lamp("#FFD43B"), { hw: 0.3, hd: 0.3, top: 2 }, "딸깍! 불을 껐다 켰다.", "click", { act: { t: "lamp" } }),
      item("piano", "피아노", "🎹", 1, 1.4, K.piano(), { hw: 1, hd: 0.5, top: 1.2 }, "딩동댕! 멋진 연주야.", "piano", { burst: "🎶" }),
    ],
    npcs: [],
    quest: q("장난감", "🧸", "앗, 장난감이 온 집에 흩어졌네! 주워서 장난감 상자에 넣자.", "toys", "장난감 상자", ["🧸", "🚗", "🪀", "🦖", "⚽"].map((emoji, i) => ({ id: `i${i}`, emoji, x: [-8.6, 0.4, 8.8, 9.6, -2][i], y: 0.6, z: [-1.8, -3.6, -1.2, 3, 4.6][i] })), "pet", "정리 끝! 우리 집이 넓어졌어. 이제 또 놀 수 있다!"),
  });
}

/* ---------- 도서관: 2층 다락 + 책 미끄럼틀 ---------- */

function library(): Stage {
  const w = K.walls(shell(12, 9, "#DDE9FF"));
  const loft = 2.4;
  return room("library", {
    hw: 12,
    hd: 9,
    start: [0, 7],
    floors: [floor(-12, -9, 12, 9, "wood", "#C98F5C"), floor(-4, 0.4, 4, 5.2, "carpet", "#B2F2BB", 0.03)],
    decor: [
      ...w.parts,
      ...mat(9),
      // 다락
      ["b", -2, loft - 0.12, -7, 20, 0.24, 4, "#E8B27A"],
      ...[-11, -6, -1, 4, 7.6].map((x): Part => ["c", x, loft / 2 - 0.1, -5.2, 0.28, loft - 0.2, 0.28, "#8A5A3C"]),
      ...Array.from({ length: 13 }, (_, i): Part => ["c", -8 + i * 1.1, loft + 0.4, -5.1, 0.1, 0.8, 0.1, "#FFFFFF"]),
      ["b", -1.4, loft + 0.8, -5.1, 13.4, 0.1, 0.14, "#FFFFFF"],
      // 계단
      ...Array.from({ length: 8 }, (_, i): Part => ["b", -10.4, (i + 0.5) * 0.15, 0.1 - i * 0.68, 2.2, (i + 1) * 0.3, 0.7, i % 2 ? "#E8B27A" : "#D9A05B"]),
      ...put(K.bookshelf(3.4, 2, "#E8B27A", 4), -8, loft, -8.6),
      ...put(K.bookshelf(3.4, 2, "#E8B27A", 2), 1.4, loft, -8.6),
      ...put(K.bookshelf(3.6, 3, "#D9A05B", 7), -4.6, 0, -8.6),
      ...put(K.bookshelf(3.6, 3, "#D9A05B", 3), 2, 0, -8.6),
      ...put(K.windowed(2, 1.4, "#74C0FC"), -3.2, loft + 1, -8.8),
      ...put(K.bookshelf(4, 2, "#FFC078", 5), 8.6, 0, 0),
      ...put(K.bookshelf(4, 2, "#FFC078", 9), 8.6, 0, 3),
      ...put(K.pendant("#5B8DEF"), 0, 3, 2.6),
      ...put(K.plant(), -11, 0, 7.8),
      ...put(K.roundTable(1.1, 0.8), -7.2, 0, 5),
      ...put(K.stool("#FF8787"), -8.8, 0, 5),
      ...put(K.stool("#4DABF7"), -5.6, 0, 5),
      ["b", -7.4, 0.84, 5, 0.6, 0.08, 0.44, "#FF6B6B", 0, 0.3],
    ],
    solids: [
      ...w.solids,
      { x: -2, z: -7, hw: 10, hd: 2, y0: loft - 0.3, top: loft },
      { x: -10.4, z: -2.4, hw: 1.1, hd: 2.8, top: loft, ramp: { dir: "z-", low: 0 } },
      ...[-4.6, 2].map((x) => ({ x, z: -8.6, hw: 1.8, hd: 0.3, top: 2.3 })),
      { x: -8, z: -8.6, hw: 1.7, hd: 0.3, y0: loft, top: loft + 1.6 },
      { x: 1.4, z: -8.6, hw: 1.7, hd: 0.3, y0: loft, top: loft + 1.6 },
      { x: 8.6, z: 0, hw: 2, hd: 0.3, top: 1.6 },
      { x: 8.6, z: 3, hw: 2, hd: 0.3, top: 1.6 },
      { x: -7.2, z: 5, r: 1.1, top: 0.8 },
    ],
    things: [
      spot("library", "book", 0, 1, [...K.table(1.6, 1, 0.7, "#FFE8CC"), ["b", -0.32, 0.8, 0, 0.62, 0.06, 0.76, "#FFFFFF", 0, 0, 0.12], ["b", 0.32, 0.8, 0, 0.62, 0.06, 0.76, "#FFFFFF", 0, 0, -0.12], ["s", 0.32, 0.86, 0, 0.3, 0.05, 0.3, "#FF6B6B"]], { hw: 0.8, hd: 0.5, top: 0.72 }),
      spot("library", "shelf", -10, -8.5, K.bookshelf(2.8, 3, "#5B8DEF", 1), { hw: 1.4, hd: 0.3, top: 2.3 }, { burst: "📚" }),
      spot("library", "ladder", 5.6, -8.3, [...[-0.3, 0.3].map((x): Part => ["b", x, 1.1, 0, 0.1, 2.2, 0.12, "#FFD43B"]), ...[0, 1, 2, 3, 4].map((i): Part => ["b", 0, 0.3 + i * 0.42, 0, 0.6, 0.08, 0.1, "#E67700"])], { hw: 0.4, hd: 0.3, top: 1.6 }),
      spot("library", "quiet", 3.6, 6.6, [["c", 0, 0.6, 0, 0.09, 1.2, 0.09, "#8A5A3C"], ["c", 0, 1.4, 0, 1, 0.1, 1, "#FFFFFF", Math.PI / 2], ["s", -0.16, 1.5, 0.07, 0.12, 0.12, 0.06, "#343A40"], ["s", 0.16, 1.5, 0.07, 0.12, 0.12, 0.06, "#343A40"], ["b", 0, 1.26, 0.08, 0.1, 0.34, 0.06, "#FF8787"]], { hw: 0.3, hd: 0.2, top: 1.4 }, { burst: "🤫" }),
      spot("library", "cushion", -3, 3.4, K.beanbag("#9775FA"), undefined, { act: seat(-3, 3.4, 0.45), reach: 1.8 }),
      item("slide", "책 미끄럼틀", "🛝", 7, -5.6, put([["b", 0, 0.1, 0, 1.6, 0.16, 3, "#FF6B6B"]], 0, 0, 0), undefined, "슈웅! 책 미끄럼틀이다!", "slide", { y: loft, stand: [7, -6.4], reach: 1.8, act: { t: "ride", ride: { path: [[7, loft + 0.15, -5.4], [7.2, loft - 0.3, -3.6], [6, 1.4, -2], [5, 0.5, -0.4], [4.6, 0.1, 1.6]], dur: 1.6, pop: 3 } } }),
      item("return", "책 돌려주는 곳", "📮", 10.6, -6.6, [["b", 0, 0.6, 0, 1.1, 1.2, 0.9, "#4DABF7"], ["b", 0, 0.85, 0.47, 0.8, 0.12, 0.04, "#1C2B4A"], ["b", 0, 1.26, 0, 1.3, 0.14, 1.05, "#FFD43B"]], { hw: 0.6, hd: 0.45, top: 1.3 }, "다 읽은 책은 여기로 쏙!", "shelf", { burst: "📖" }),
      item("globe", "지구본", "🌍", -5, 1.2, [["c", 0, 0.3, 0, 0.5, 0.6, 0.5, "#8A5A3C"], ["s", 0, 1, 0, 0.9, 0.9, 0.9, "#4DABF7"], ["s", 0.16, 1.08, 0.16, 0.62, 0.5, 0.62, "#51CF66"], ["t", 0, 1, 0, 1.06, 1.06, 0.2, "#FFD43B"]], { hw: 0.4, hd: 0.4, top: 1.2 }, "빙글빙글! 우리 마을은 어디 있을까?", "swing", { burst: "✈️" }),
    ],
    npcs: [npc("bangah", 2.4, 0.2, ["옛날 옛날, 달에서 떡 찧던 토끼 이야기 들어 볼래?", "계단을 올라가면 다락방이 있단다."]), npc("popo", -4.2, 6.6, ["삐약… 쉿, 재미있는 데 읽는 중이야!"])],
    quest: q("잃어버린 책", "📗", "그림책 네 권이 자리를 잃었구나. 책 돌려주는 곳에 넣어 주렴.", "return", "책 돌려주는 곳", pickAt("📗", [[-8, 3, -7], [4, 3, -7.2], [10.4, 0.6, 1.6], [-10.6, 0.6, 3]]), "bangah", "고맙구나! 책들이 집에 돌아와서 좋아하네."),
  });
}
// 미끄럼틀 몸체(다락에서 바닥까지)
export const slideParts = (path: P3[], c: string, w = 1.5): Part[] =>
  path.slice(1).flatMap((b, i): Part[] => {
    const a = path[i];
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const dz = b[2] - a[2];
    const flat = Math.hypot(dx, dz);
    const len = Math.hypot(flat, dy) + 0.35;
    const mid: P3 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 0.1, (a[2] + b[2]) / 2];
    const ry = Math.atan2(dx, dz);
    const rx = -Math.atan2(dy, flat);
    const sx = Math.cos(ry) * (w / 2);
    const sz = -Math.sin(ry) * (w / 2);
    return [
      ["h", ...mid, w, 0.14, len, c, rx, ry],
      ["h", mid[0] + sx, mid[1] + 0.2, mid[2] + sz, 0.14, 0.42, len, "#FFFFFF", rx, ry],
      ["h", mid[0] - sx, mid[1] + 0.2, mid[2] - sz, 0.14, 0.42, len, "#FFFFFF", rx, ry],
    ];
  });

/* ---------- 방송국: 무대·녹음 부스·악기 ---------- */

function radio(): Stage {
  const w = K.walls([...shell(11, 8, "#E5DBFF"), [3.4, -8, 3.4, -3, 2.4, "#C0A9F5"], [3.4, -3, 6.2, -3, 1.1, "#C0A9F5"], [8.4, -3, 11, -3, 1.1, "#C0A9F5"]]);
  const drums: Part[] = [["c", 0, 0.5, 0, 1.2, 0.9, 1, "#FF6B6B", Math.PI / 2], ["c", 0, 0.5, 0.48, 1.05, 0.06, 1.05, "#FFFFFF", Math.PI / 2], ["c", -0.7, 1, 0.1, 0.6, 0.34, 0.6, "#FFD43B"], ["c", 0.7, 1, 0.1, 0.6, 0.34, 0.6, "#4DABF7"], ["c", -1.2, 1.5, -0.2, 0.9, 0.04, 0.9, "#FFE066", 0.2], ["c", 1.2, 1.5, -0.2, 0.9, 0.04, 0.9, "#FFE066", 0.2], ["c", -1.2, 0.75, -0.2, 0.05, 1.5, 0.05, "#868E96"], ["c", 1.2, 0.75, -0.2, 0.05, 1.5, 0.05, "#868E96"]];
  return room("radio", {
    hw: 11,
    hd: 8,
    start: [0, 6],
    floors: [floor(-11, -8, 11, 8, "wood", "#B8A1E3"), floor(3.4, -8, 11, -3, "carpet", "#FFD8A8", 0.02), floor(-3, 0.4, 3, 4.6, "carpet", "#FCC2D7", 0.03)],
    decor: [
      ...w.parts,
      ...mat(8),
      ["b", -5, 0.18, -5.4, 9, 0.36, 4.6, "#845EF7"],
      ...Array.from({ length: 9 }, (_, i): Part => ["s", -9 + i, 0.3, -3.05, 0.2, 0.2, 0.14, `*${K.RAINBOW[i % 7]}`]),
      ["b", -5, 2.3, -7.8, 7, 2.6, 0.08, "#5F3DC4"],
      ...[["#FFD43B", -7.4, 2.8], ["#FF8787", -5.6, 2.2], ["#69DB7C", -3.4, 2.9], ["#74C0FC", -2.4, 1.9]].map(([c, x, y]): Part => ["s", x as number, y as number, -7.7, 0.4, 0.4, 0.06, `*${c}`]),
      ...put(K.windowed(2.2, 1.4, "#FFD8A8"), 7.2, 2.4, -7.8),
      ...put(K.pendant("#F783AC"), 0, 3, 2),
      ...put(K.plant(), 10.2, 0, 7),
    ],
    solids: [...w.solids, { x: -5, z: -5.4, hw: 4.5, hd: 2.3, top: 0.36 }],
    things: [
      spot("radio", "mic", 0, 2, [...K.roundTable(1, 0.85, "#FF8FB1"), ["c", 0, 1.1, 0, 0.07, 0.5, 0.07, "#868E96"], ["s", 0, 1.45, 0, 0.42, 0.5, 0.42, "#495057"], ["t", 0, 1.35, 0, 0.5, 0.5, 0.3, "#FFD43B", Math.PI / 2]], { hw: 0.9, hd: 0.9, top: 0.86 }),
      spot("radio", "onair", 1.2, -7.8, put([["b", 0, 0, 0, 2, 0.8, 0.16, "#FFFFFF"], ["b", 0, 0, 0.09, 1.8, 0.62, 0.04, "*#FF6B6B"], ["s", -0.6, 0, 0.12, 0.26, 0.26, 0.05, "*#FFFFFF"], ["b", 0.2, 0, 0.12, 0.9, 0.16, 0.03, "*#FFFFFF"]], 0, 2.9, 0), undefined, { stand: [1.2, -5.8], reach: 2.6, burst: "🔴" }),
      spot("radio", "booth", 7.2, -6.2, [...put(K.table(2, 0.9, 0.9, "#E8B27A"), 0, 0, 0), ["c", 0, 1.3, 0, 0.06, 0.8, 0.06, "#343A40"], ["s", 0, 1.75, 0, 0.36, 0.42, 0.36, "#FF922B"], ["t", 0.6, 1, 0, 0.6, 0.6, 0.6, "#4DABF7", 1.2]], { hw: 1, hd: 0.45, top: 0.9 }, { burst: "🎧" }),
      spot("radio", "speaker", -10, -1.4, K.speakerBox(), { hw: 0.55, hd: 0.4, top: 2 }, { burst: "🎵" }),
      spot("radio", "mixer", -6.6, 2, [["b", 0, 0.45, 0, 2.6, 0.9, 1, "#5F3DC4"], ["b", 0, 0.98, 0, 2.7, 0.12, 1.1, "#343A40", 0.12], ...[0, 1, 2, 3, 4, 5].map((i): Part => ["b", -1 + i * 0.4, 1.08, 0.1 - (i % 3) * 0.16, 0.18, 0.1, 0.12, K.RAINBOW[i]])], { hw: 1.3, hd: 0.5, top: 1 }),
      item("drums", "북 치기", "🥁", -6.6, -6, drums, { hw: 1.2, hd: 0.5, top: 0.9 }, "쿵쿵 딱! 신나는 북소리야!", "drum", { y: 0.36, burst: "🥁", reach: 2 }),
      item("piano", "피아노", "🎹", -3, -6.4, K.piano(), { hw: 1, hd: 0.5, top: 1.2 }, "또로롱! 노래를 만들자!", "piano", { y: 0.36, burst: "🎶", reach: 2 }),
      item("sofa", "기다리는 소파", "🛋️", 7, 3, K.sofa(3, "#4DABF7"), { hw: 1.5, hd: 0.5, top: 0.6 }, "다음은 내 차례! 두근두근.", "bounce", { act: seat(7, 3.1, 0.62), reach: 2 }),
    ],
    npcs: [npc("kkokkal", 2.2, 0.6, ["포항항! 무대에 올라가서 북을 쳐 봐!", "마이크 테스트! 하나, 둘, 야옹!"]), npc("ttaeng", 4.4, -5.6, ["땡! 녹음 중에는 쉿이야."])],
    quest: q("노래판", "💿", "방송에 틀 노래판이 데굴데굴 굴러갔어! 소리 버튼 책상으로 가져와 줘.", "mixer", "소리 버튼 책상", pickAt("💿", [[-9.4, 1, -4], [9.8, 0.6, -6], [9.6, 0.6, 5.4], [-9.6, 0.6, 6]]), "kkokkal", "포항항! 이 노래야! 오늘 방송은 최고로 신날 거야!"),
  });
}

/* ---------- 공부 놀이터: 블록 산·공 풀장 ---------- */

function quest(): Stage {
  const w = K.walls(shell(12, 9, "#FFF3BF"));
  const colors = K.RAINBOW;
  return room("quest", {
    hw: 12,
    hd: 9,
    start: [0, 7],
    floors: [floor(-12, -9, 12, 9, "plain", "#FFE8CC"), ...Array.from({ length: 24 }, (_, i) => floor(-6 + (i % 6) * 2, -2 + Math.floor(i / 6) * 2, -4 + (i % 6) * 2, Math.floor(i / 6) * 2, "carpet", ["#FFC9C9", "#D0EBFF", "#FFF3BF", "#D3F9D8"][(i + Math.floor(i / 6)) % 4], 0.03))],
    decor: [
      ...w.parts,
      ...mat(9),
      ...put(K.windowed(2.2, 1.5, "#FFA8A8"), 2.6, 2.4, -8.8),
      ...put(K.bunting(12), 0, 3.8, -8.6),
      // 블록 산
      ["b", -9, 0.4, -6.2, 5, 0.8, 4.4, colors[4]],
      ["b", -9.6, 1.2, -6.8, 3.6, 0.8, 3, colors[2]],
      ["b", -10.2, 2, -7.4, 2.2, 0.8, 1.8, colors[0]],
      // 공 풀장 둘레
      ["c", 8.6, 0.25, 0.75, 0.5, 7.4, 0.5, colors[6], 0, 0, Math.PI / 2],
      ["c", 8.6, 0.25, 6.25, 0.5, 7.4, 0.5, colors[6], 0, 0, Math.PI / 2],
      ["c", 5, 0.25, 3.5, 0.5, 5.6, 0.5, colors[5], Math.PI / 2],
      ...put(K.stool(colors[1]), -1.6, 0, 1.6),
      ...put(K.stool(colors[3]), 1.6, 0, 1.6),
    ],
    solids: [
      ...w.solids,
      { x: -9, z: -6.2, hw: 2.5, hd: 2.2, top: 0.8 },
      { x: -9.6, z: -6.8, hw: 1.8, hd: 1.5, top: 1.6 },
      { x: -10.2, z: -7.4, hw: 1.1, hd: 0.9, top: 2.4 },
      { x: 8.6, z: 0.75, hw: 3.6, hd: 0.22, top: 0.45 },
      { x: 8.6, z: 6.25, hw: 3.6, hd: 0.22, top: 0.45 },
      { x: 5, z: 3.5, hw: 0.22, hd: 2.7, top: 0.45 },
    ],
    pit: { x: 8.6, z: 3.5, hw: 3.2, hd: 2.4, n: 90 },
    things: [
      spot("quest", "table", 0, 1.2, [...K.roundTable(1.1, 0.75, "#FFE066"), ["b", -0.3, 0.8, 0, 0.6, 0.06, 0.8, "#FFFFFF", 0, 0.2], ["c", 0.5, 0.82, 0.1, 0.09, 0.7, 0.09, "#FF6B6B", Math.PI / 2]], { hw: 1, hd: 1, top: 0.76 }),
      spot("quest", "abc", -3.4, -8.8, put([...K.board(3.6, 1.7), ...[-1, 0, 1].map((x, i): Part => ["b", x, 0, 0.1, 0.6, 0.6, 0.04, colors[i * 2]])], 0, 2, 0), undefined, { stand: [-3.4, -7.4], reach: 2.4 }),
      spot("quest", "blocks", -5.4, -4.6, K.blocks(), { hw: 0.8, hd: 0.5, top: 1.4 }, { burst: "🧱" }),
      spot("quest", "abacus", 8, -7.8, [["b", 0, 1.1, 0, 2.4, 2.2, 0.14, "#E8B27A"], ["b", 0, 1.1, 0.04, 2.1, 1.9, 0.1, "#FFF9DB"], ...[0, 1, 2, 3].flatMap((r): Part[] => [["c", 0, 0.45 + r * 0.45, 0.16, 0.04, 2.1, 0.04, "#8A5A3C", 0, 0, Math.PI / 2], ...[0, 1, 2, 3, 4].map((i): Part => ["s", -0.85 + i * 0.3 + (r % 2) * 0.35, 0.45 + r * 0.45, 0.16, 0.28, 0.34, 0.28, colors[r]])])], { hw: 1.2, hd: 0.25, top: 2 }),
      spot("quest", "basket", 3.6, -7.6, [["c", 0, 0.35, 0, 1.1, 0.7, 1.1, "#E8B27A"], ["t", 0, 0.72, 0, 1.15, 1.15, 0.5, "#D9A05B", Math.PI / 2], ["s", -0.2, 0.85, 0, 0.5, 0.4, 0.5, "#74C0FC"], ["b", 0.25, 1, 0, 0.1, 0.7, 0.1, "#FF8787", 0, 0, 0.3]], { hw: 0.5, hd: 0.5, top: 0.8 }, { burst: "🧦" }),
      item("jump", "퐁퐁 매트", "🤸", -8.6, 3.6, [["c", 0, 0.2, 0, 3, 0.4, 3, "#4DABF7"], ["c", 0, 0.42, 0, 2.5, 0.05, 2.5, "#343A40"]], undefined, "퐁퐁! 하나, 둘, 셋!", "bounce", { reach: 2.4, act: { t: "launch", v: [0, 11, 0] } }),
    ],
    npcs: [npc("tori", 2.6, 0, ["깡총! 블록 산 꼭대기까지 올라가 볼래?", "공 풀장에서 헤엄치자!"]), npc("hotteok", -4, 5, ["어흥! 나는 글자보다 간식이 더 좋아."])],
    quest: q("글자 블록", "🅰️", "글자 블록 네 개가 숨었어! 찾아서 한글 블록 탑에 올려 줘.", "blocks", "한글 블록 탑", pickAt("🧩", [[-10.2, 3, -7.4], [9, 0.8, 3.6], [10.8, 0.6, -5], [-10.6, 0.6, 7]]), "tori", "깡총! 탑이 완성됐다! 너 진짜 잘 찾는다!"),
  });
}

/* ---------- 버스 안: 달리는 창밖 ---------- */

function bus(): Stage {
  const w = K.walls([[-5, -10, 5, -10, 1.2, "#20C997"], [-5, -10, -5, 10, 1.2, "#20C997"], [5, -10, 5, 10, 1.2, "#20C997"], [-5, 10, 5, 10, 0.35, "#20C997"]]);
  const rows = [-5, -2, 1, 4];
  const chairAt = (x: number, z: number, i: number): Part[] => put([["b", 0, 0.45, 0, 1.6, 0.4, 1, K.RAINBOW[i % 7]], ["b", 0, 1.05, 0.42, 1.6, 1, 0.24, K.RAINBOW[i % 7]], ["b", 0, 1.6, 0.42, 1.2, 0.2, 0.26, "#FFFFFF"]], x, 0, z);
  return room("bus", {
    hw: 5,
    hd: 10,
    start: [0, 8.6],
    drive: true,
    floors: [floor(-5, -10, 5, 10, "tile", "#CED4DA"), floor(-0.8, -9, 0.8, 9.6, "carpet", "#96F2D7", 0.02)],
    decor: [
      ...w.parts,
      ...[-5, 5].flatMap((x) => [-10, -5, 0, 5, 10].map((z): Part => ["b", x, 2, z, 0.2, 1.8, 0.24, "#FFFFFF"])),
      ...[-5, 5].map((x): Part => ["b", x, 2.9, 0, 0.3, 0.3, 20, "#20C997"]),
      ["b", 0, 2.9, -10, 10, 0.3, 0.3, "#20C997"],
      ...rows.flatMap((z, i) => [...(i === 1 ? [] : chairAt(-3.4, z, i * 2)), ...chairAt(3.4, z, i * 2 + 1)]),
      // 운전석
      ["b", -2.6, 0.6, -9.2, 3.4, 1.1, 0.9, "#12B886"],
      ["t", -2.6, 1.5, -8.6, 1, 1, 0.7, "#343A40", 1],
      ["b", 2.4, 0.9, -9.3, 1.8, 0.2, 0.5, "#FFFFFF"],
    ],
    solids: [...w.solids, ...rows.flatMap((z, i) => [...(i === 1 ? [] : [{ x: -3.4, z, hw: 0.8, hd: 0.55, top: 0.66 }]), { x: 3.4, z, hw: 0.8, hd: 0.55, top: 0.66 }]), { x: -2.6, z: -9.2, hw: 1.7, hd: 0.45, top: 1.2 }],
    things: [
      spot("bus", "bag", 0, -5.4, [["b", 0, 0.7, 0, 1.1, 1.2, 0.7, "#FF6B6B"], ["b", 0, 0.5, 0.38, 0.8, 0.5, 0.16, "#FFD43B"], ["t", 0, 1.35, 0, 0.4, 0.4, 0.4, "#C92A2A"]], { hw: 0.55, hd: 0.4, top: 1.3 }),
      spot("bus", "bell", 4.6, 2.5, [["b", 0, 1.6, 0, 0.3, 0.5, 0.4, "#FFFFFF"], ["s", -0.16, 1.62, 0, 0.16, 0.26, 0.26, "*#FF6B6B"]], undefined, { stand: [2, 2.5], reach: 2.8, burst: "🔔" }),
      spot("bus", "straps", 0, 0.2, [["b", 0, 3, 0, 8, 0.08, 0.08, "#868E96"], ...[-2, -1, 1, 2].flatMap((x): Part[] => [["b", x, 2.7, 0, 0.08, 0.6, 0.05, "#495057"], ["t", x, 2.3, 0, 0.44, 0.44, 0.4, "#FFD43B"]])], undefined, { reach: 1.6 }),
      spot("bus", "window", -4.8, -7, [["b", 0, 1.9, 0, 0.08, 1.3, 2, "*#D0EBFF"]], undefined, { stand: [-3.2, -7], reach: 2, burst: "🌳" }),
      spot("bus", "seat", -3.4, -2, [["b", 0, 0.45, 0, 1.6, 0.4, 1, "#FFD43B"], ["b", 0, 1.05, 0.42, 1.6, 1, 0.24, "#FFD43B"]], { hw: 0.8, hd: 0.55, top: 0.66 }, { act: seat(-3.4, -2.05, 0.66, Math.PI), stand: [-1.8, -2], reach: 2 }),
      item("box", "잃어버린 물건 상자", "📦", 2.4, 8.4, [["b", 0, 0.45, 0, 1.5, 0.9, 0.9, "#E8B27A"], ["b", 0, 0.92, 0, 1.3, 0.04, 0.7, "#8A5A3C"], ["b", 0, 0.5, 0.46, 0.7, 0.4, 0.03, "#FFFFFF"]], { hw: 0.75, hd: 0.45, top: 0.9 }, "두고 내린 물건을 모아 두는 상자야.", "shelf", { stand: [0.9, 8.4], reach: 2.2 }),
    ],
    npcs: [npc("nuri", -2.2, -7.6, ["허허, 다음 정류장은 새싹 초등학교란다!", "버스가 멈추면 천천히 내리렴."]), npc("popo", 3.7, 6.3, ["삐약! 창밖에 나무가 막 달려가!"])],
    quest: q("두고 내린 물건", "🧤", "누가 물건을 두고 내렸구나. 뒤쪽 상자에 모아 주겠니?", "box", "뒤쪽 상자", ["🧤", "☂️", "🧢"].map((emoji, i) => ({ id: `i${i}`, emoji, x: [-1.6, 1.6, -3.6][i], y: 0.7, z: [-3.6, 5.6, 6.4][i] })), "nuri", "허허, 고맙구나! 주인이 찾으러 오면 무척 기뻐할 게다."),
  });
}

/* ---------- 마음 온실 ---------- */

function heart(): Stage {
  const w = K.walls([[-11, -9, 11, -9, 1.1, "#F3D9FA"], [-11, -9, -11, 9, 1.1, "#F3D9FA"], [11, -9, 11, 9, 1.1, "#F3D9FA"], [-11, 9, -1.4, 9, 0.35, "#F3D9FA"], [1.4, 9, 11, 9, 0.35, "#F3D9FA"]]);
  const cards: Part[] = Array.from({ length: 12 }, (_, i) => {
    const a = i * 0.9;
    return ["b", Math.cos(a) * 1.9, 3 + (i % 4) * 0.62, Math.sin(a) * 1.2 + 0.7, 0.44, 0.56, 0.06, K.RAINBOW[i % 7], 0, 0, 0.2 - (i % 3) * 0.2];
  });
  return room("heart", {
    hw: 11,
    hd: 9,
    start: [0, 7],
    floors: [floor(-11, -9, 11, 9, "grass", "#A9E09A"), floor(-1.2, -2, 1.2, 9, "road", "#F1DDB8", 0.02), floor(-9, 0.6, 9, 2.6, "road", "#F1DDB8", 0.025)],
    decor: [
      ...w.parts,
      ...mat(9),
      // 유리 온실 뼈대
      ...[-11, -5.5, 0, 5.5, 11].flatMap((x): Part[] => [["c", x, 2.5, -9, 0.16, 3, 0.16, "#FFFFFF"], ["c", x, 4.8, -6.4, 0.14, 5.7, 0.14, "#FFFFFF", 1.15]]),
      ["b", 0, 4, -9, 22, 0.16, 0.16, "#FFFFFF"],
      ["b", 0, 5.8, -3.9, 22, 0.16, 0.16, "#FFFFFF"],
      ...Array.from({ length: 30 }, (_, i) => put(K.flower(K.RAINBOW[i % 7]), -10 + ((i * 37) % 60) / 10 + (i % 2 ? 13.5 : 0), 0, -7.6 + ((i * 53) % 70) / 11, 0, 1.2)).flat(),
      ...put(K.plant(1.4), -9.8, 0, 7.4),
      ...put(K.plant(1.4), 9.8, 0, 7.4),
      ["c", 7.6, 0.25, 5.4, 4, 0.5, 3, "#CED4DA"],
      ["c", 7.6, 0.48, 5.4, 3.5, 0.08, 2.5, "#74C0FC"],
      ...[0, 1, 2].map((i): Part => ["c", 6.8 + i * 0.8, 0.54, 5.2 + (i % 2) * 0.6, 0.6, 0.05, 0.6, "#51CF66"]),
    ],
    solids: [...w.solids, { x: 7.6, z: 5.4, r: 1.7, top: 0.5 }],
    things: [
      spot("heart", "tree", 0, -5.6, [["c", 0, 1.2, 0, 1, 2.6, 1, "#8A5A3C"], ["s", 0, 4, -0.2, 4.6, 3.6, 3.6, "#69DB7C"], ["s", -1.6, 3.2, 0.2, 2.4, 2, 2.2, "#8CE99A"], ["s", 1.6, 3.3, 0.2, 2.4, 2, 2.2, "#8CE99A"], ...cards], { hw: 0.6, hd: 0.6, top: 3 }, { reach: 2.2 }),
      spot("heart", "can", 4.4, 3.8, [["c", 0, 0.45, 0, 0.8, 0.8, 0.8, "#4DABF7"], ["c", 0.6, 0.6, 0, 0.14, 0.9, 0.14, "#4DABF7", 0, 0, -0.9], ["t", -0.45, 0.6, 0, 0.6, 0.6, 0.5, "#1C7ED6"]], { hw: 0.4, hd: 0.4, top: 0.8 }, { burst: "💧" }),
      spot("heart", "butterfly", 6.2, -3.6, [["s", 0, 1.8, 0, 0.14, 0.14, 0.6, "#5F3DC4"], ["s", -0.4, 1.95, 0, 0.7, 0.08, 0.6, "#F783AC", 0, 0, -0.5], ["s", 0.4, 1.95, 0, 0.7, 0.08, 0.6, "#F783AC", 0, 0, 0.5]], undefined, { burst: "🦋", reach: 2 }),
      spot("heart", "flowers", -6, -2.6, [["b", 0, 0.2, 0, 3.2, 0.4, 1.2, "#B5835A"], ...Array.from({ length: 7 }, (_, i) => put(K.flower(K.RAINBOW[i]), -1.3 + i * 0.44, 0.35, (i % 2) * 0.4 - 0.2, 0, 1.3)).flat()], { hw: 1.6, hd: 0.6, top: 0.45 }, { burst: "🌸" }),
      spot("heart", "bench", -5.4, 4.4, [["b", 0, 0.5, 0, 2.6, 0.14, 0.8, "#E8B27A"], ["b", 0, 1, -0.36, 2.6, 0.6, 0.12, "#E8B27A"], ["b", -1, 0.25, 0, 0.14, 0.5, 0.7, "#FFFFFF"], ["b", 1, 0.25, 0, 0.14, 0.5, 0.7, "#FFFFFF"]], { hw: 1.3, hd: 0.4, top: 0.58 }, { act: seat(-5.4, 4.45, 0.58), reach: 1.9 }),
      item("hug", "안아 주는 곰", "🧸", 4.6, -1.4, [["s", 0, 0.8, 0, 1.7, 1.6, 1.4, "#D9A05B"], ["s", 0, 1.9, 0, 1.3, 1.2, 1.2, "#D9A05B"], ["s", -0.5, 2.45, 0, 0.44, 0.44, 0.3, "#B5835A"], ["s", 0.5, 2.45, 0, 0.44, 0.44, 0.3, "#B5835A"], ["s", 0, 1.75, 0.55, 0.5, 0.36, 0.3, "#FFE8CC"], ["s", -0.24, 2.05, 0.54, 0.13, 0.13, 0.1, "#343A40"], ["s", 0.24, 2.05, 0.54, 0.13, 0.13, 0.1, "#343A40"], ["s", 0, 0.8, 0.6, 0.9, 0.9, 0.3, "#FFE8CC"]], { hw: 0.8, hd: 0.6, top: 1.8 }, "꼬옥! 안아 주면 마음이 따뜻해져.", "pop", { burst: "💗" }),
    ],
    npcs: [npc("ttaeng", 2, -3, ["땡! 연못에서 폴짝 뛰어 볼래?", "슬픈 마음도 물을 주면 자라서 괜찮아져."])],
    quest: q("마음 물방울", "💧", "꽃들이 목이 말라. 물방울을 모아서 마음 나무에게 줘!", "tree", "마음 나무", pickAt("💧", [[-9, 0.6, 1.6], [9.4, 0.6, 1.6], [7.6, 1.1, 5.4], [-3, 0.6, -7.4], [9, 0.6, -7]]), "ttaeng", "땡! 나무가 활짝 웃었어. 네 마음도 반짝여!"),
  });
}

const MAKE: Record<InsideId, () => Stage> = { school, home, library, radio, quest, bus, heart };
const made = new Map<InsideId, Stage>();
export function roomStage(id: InsideId): Stage {
  if (!made.has(id)) {
    const st = MAKE[id]();
    // 미끄럼틀은 길을 따라 몸체를 만든다
    for (const t of st.things) if (t.act.t === "ride" && t.id.startsWith("slide")) st.decor.push(...slideParts(t.act.ride.path, "#FF8787"));
    made.set(id, st);
  }
  return made.get(id)!;
}
export const ROOM_STAGES = INSIDE_IDS;
