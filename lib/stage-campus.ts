/** 처음 학교 가는 길: 집 앞 → 찻길 → 교문 → 운동장 → 신발장 → 교실·급식실·보건실·책방까지 한 번에 걷는 곳 */
import { put, type Floor, type Npc, type Part, type Solid, type Stage, type Thing } from "./stage";
import * as K from "./stage-kit";

const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const C = K.RAINBOW;
const floor = (x0: number, z0: number, x1: number, z1: number, kind: Floor["kind"], color: string, y = 0.02): Floor => ({ x: (x0 + x1) / 2, z: (z0 + z1) / 2, w: x1 - x0, d: z1 - z0, kind, color, y });
const item = (id: string, label: string, emoji: string, x: number, z: number, parts: Part[], line: string, sfx: Thing["sfx"], more: Partial<Thing> = {}): Thing => ({ id, label, emoji, x, z, parts, line, sfx, act: { t: "say" }, ...more });
export const npcAt = (who: Npc["who"], x: number, z: number, lines: string[]): Npc => ({ who, x, z, lines });

const house = (x: number, z: number, c: string, roof: string): { parts: Part[]; solid: Solid } => ({
  parts: put([["b", 0, 1.7, 0, 5, 3.4, 4.4, c], ["k", 0, 4.4, 0, 7.6, 2.2, 7, roof], ["b", 0, 1.1, 2.22, 1.2, 2.2, 0.12, "#8A5A3C"], ["b", -1.6, 1.9, 2.22, 0.9, 0.9, 0.12, "*#FFF3BF"], ["b", 1.6, 1.9, 2.22, 0.9, 0.9, 0.12, "*#FFF3BF"]], x, 0, z),
  solid: { x, z, hw: 2.5, hd: 2.2, top: 3.4 },
});
const stump = (x: number, z: number, r: number, top: number, c: string): Solid => ({ x, z, r, top, parts: [["c", 0, top / 2, 0, r * 2, top, r * 2, "#A9713F"], ["c", 0, top - 0.04, 0, r * 2.04, 0.12, r * 2.04, c]] });

export const DESKS: [number, number][] = [-13, -9.5, -6].flatMap((x) => [-20.6, -18, -15.4].map((z): [number, number] => [x, z]));
const MY: [number, number] = [-9.5, -18];

export function campus(): Stage {
  const homes = [house(-10.5, 26, "#FFE3E3", "#FF8787"), house(10.5, 26.5, "#E7F5FF", "#4DABF7"), house(-13.5, 21.6, "#F3F0FF", "#9775FA"), house(13.4, 22.1, "#EBFBEE", "#51CF66")];
  const walls = K.walls([
    [-16, -7, -2.4, -7, 1.1, "#FFE3B3"], [2.4, -7, 16, -7, 1.1, "#FFE3B3"],
    [-16, -33.6, -16, -7, 2.8, "#FFF0D0"], [16, -33.6, 16, -7, 2.8, "#FFF0D0"], [-16, -33.6, 16, -33.6, 4, "#FFF0D0"],
    [-16, -12, -3, -12, 1.1, "#FFD8A8"], [3, -12, 16, -12, 1.1, "#B2F2BB"],
    [-16, -24, -3, -24, 1.1, "#FFC9C9"], [3, -24, 16, -24, 1.1, "#A5D8FF"],
    [-3, -24, -3, -20, 2.2, "#FFD8A8"], [-3, -16.6, -3, -12, 2.2, "#FFD8A8"], [3, -24, 3, -20, 2.2, "#B2F2BB"], [3, -16.6, 3, -12, 2.2, "#B2F2BB"],
    [-3, -33.6, -3, -31, 2.2, "#FFC9C9"], [-3, -27.4, -3, -24, 2.2, "#FFC9C9"], [3, -33.6, 3, -31, 2.2, "#A5D8FF"], [3, -27.4, 3, -24, 2.2, "#A5D8FF"],
  ]);
  const fence = (x: number, z: number, w: number): Solid => ({ x, z, hw: w / 2, hd: 0.16, top: 1.9, parts: range(Math.round(w / 0.9)).flatMap((i): Part[] => [["b", -w / 2 + 0.45 + i * 0.9, 0.55, 0, 0.16, 1.1, 0.16, "#FFFFFF"], ["b", -w / 2 + 0.45 + i * 0.9, 0.8, 0, 0.92, 0.14, 0.1, C[i % 7]]]) });
  const row = (z: number) => [fence(-10.2, z, 13.4), fence(10.2, z, 13.4)];
  return {
    id: "campus",
    name: "처음 학교 가는 길",
    emoji: "🏫",
    mode: "park",
    hw: 17,
    hd: 34,
    start: [0, 27],
    hello: { who: "ttaeng", text: "땡! 여기는 처음 학교 가는 길이야. 천천히 걸어 보자!" },
    floors: [
      floor(-45, -45, 45, 45, "grass", "#9BE08A", 0),
      floor(-2.6, 17.8, 2.6, 33, "road", "#FFE8B8"),
      floor(-45, 12.4, 45, 17.6, "plain", "#8A94A6", 0.025),
      ...range(6).map((i) => floor(-2.7, 12.62 + i * 0.86, 2.7, 13.06 + i * 0.86, "plain", "#FFFFFF", 0.04)),
      ...range(12).filter((i) => Math.abs(-33 + i * 6 + 1) > 5).map((i) => floor(-33 + i * 6, 14.92, -31 + i * 6, 15.08, "plain", "#FFF3BF", 0.035)),
      floor(-2.4, 17.75, 2.4, 18.2, "plain", "#FFD43B", 0.045),
      floor(-2.4, 11.8, 2.4, 12.25, "plain", "#FFD43B", 0.045),
      floor(-2.6, -7, 2.6, 12.4, "road", "#FFE8B8"),
      floor(-15.6, -5.6, -5, 5, "road", "#F2C98A", 0.03),
      floor(-16, -12, 16, -7, "wood", "#F3D3A2", 0.05),
      floor(-3, -33.6, 3, -12, "wood", "#F3D3A2", 0.05),
      floor(-16, -24, -3, -12, "wood", "#E9BE84", 0.05),
      floor(3, -24, 16, -12, "tile", "#FFF3BF", 0.05),
      floor(-16, -33.6, -3, -24, "tile", "#FFE3E3", 0.05),
      floor(3, -33.6, 16, -24, "carpet", "#BAC8FF", 0.05),
    ],
    posts: range(18).map((i): [number, number] => [i % 2 ? 3.3 : -3.3, [30, 27, 24, 21, 10.4, 8.6, 5.4, 2.4, -0.6][Math.floor(i / 2)]]),
    light: { z: 15, hd: 2.7 },
    decor: [
      ...homes.flatMap((h) => h.parts),
      ...walls.parts,
      ...range(22).flatMap((i) => put(K.tree(i % 3 ? "#51CF66" : "#94D82D"), (i % 2 ? 1 : -1) * (20 + (i % 3) * 2.4), 0, 30 - i * 3, i)),
      ...range(26).flatMap((i) => put(K.flower(C[i % 7]), (i % 2 ? 1 : -1) * (4.4 + ((i * 7) % 11)), 0, 7.6 + ((i * 5) % 4), 0, 1.2)),
      // 교문
      ...[-3.9, 3.9].flatMap((x): Part[] => [["b", x, 1.6, 7, 1, 3.2, 1, "#FFFFFF"], ["s", x, 3.5, 7, 0.9, 0.9, 0.9, "#51CF66"]]),
      ["b", 0, 4.3, 7, 8.6, 0.9, 0.3, "#51CF66"],
      ...put(K.bunting(8), 0, 3.8, 7),
      // 새싹 종탑(북쪽 끝)
      ["b", 0, 5.4, -34.2, 5, 2.6, 1, "#FFE3B3"], ["k", 0, 7.8, -34.2, 6.4, 2.2, 3, "#FF8787"], ["s", 0, 5.6, -33.6, 1.3, 1.3, 0.7, "*#FFD43B"],
      // 복도
      ...put(K.windowed(2.4, 1.4, "#B2F2BB"), 0, 2.4, -33.4),
      ...put(K.plant(1), 14.9, 0, -8), ...put(K.plant(1), -14.9, 0, -8),
      // 교실
      ...DESKS.flatMap(([x, z], i) => [...put(K.table(1.7, 0.9, 0.85, "#FFE8CC"), x, 0, z), ...put(K.chair(C[i % 7]), x, 0, z + 0.95, Math.PI)]),
      ...put(K.board(6, 1.25), -9.5, 1.75, -23.7),
      ...put(K.locker(3), -14.2, 0, -23.4),
      // 급식실
      ...[-20.2, -16.4].flatMap((z) => [...put(K.table(7, 1.1, 0.9, "#FFC078"), 9.6, 0, z), ...range(4).flatMap((i) => put(K.stool(C[i]), 7 + i * 1.75, 0, z + 1.1))]),
      ...put(K.kitchen(4.4, "#FFA94D"), 13.4, 0, -23.2),
      // 보건실·책방
      ...put(K.bed("#FFC9D9"), -14.7, 0, -31.9),
      ...put(K.kitchen(2.2, "#FFDEEB"), -8, 0, -33),
      ...put(K.bookshelf(3.6, 3), 13.4, 0, -33.1), ...put(K.bookshelf(3.6, 3, "#D9A05B", 4), 9.4, 0, -33.1),
      ...put(K.beanbag("#FFA94D"), 13.4, 0, -28),
      ...put(K.sink("#A5D8FF"), 5, 0, -33),
    ],
    solids: [
      ...homes.map((h) => h.solid),
      ...walls.solids,
      // 건물 옆 산울타리(벽과 땅끝 사이에 끼지 않게 메운다)
      ...[-1, 1].map((k): Solid => ({ x: k * 16.6, z: -20.2, hw: 0.5, hd: 13.3, top: 2.9, parts: [["b", 0, 1.45, 0, 1, 2.9, 26.6, "#69C46D"], ...range(9).map((i): Part => ["s", 0, 2.8, -12 + i * 3, 1.2, 0.7, 2.6, "#82D886"])] })),
      // 교문 위 초록 보(머리 위에 떠 있다: 아래로 지나가고, 카메라가 가리지 않게 비킨다)
      { x: 0, z: 7, hw: 4.4, hd: 0.5, y0: 3.2, top: 4.8 },
      ...row(18.4),
      ...row(11.6),
      { x: -3.9, z: 7, hw: 0.5, hd: 0.5, top: 3.4 }, { x: 3.9, z: 7, hw: 0.5, hd: 0.5, top: 3.4 },
      ...DESKS.map(([x, z]): Solid => ({ x, z, hw: 0.8, hd: 0.4, top: 0.9 })),
      ...[-20.2, -16.4].map((z): Solid => ({ x: 9.6, z, hw: 3.5, hd: 0.5, top: 0.95 })),
      { x: 13.4, z: -23.2, hw: 2.2, hd: 0.5, top: 1.1 }, { x: -14.2, z: -23.4, hw: 1.3, hd: 0.35, top: 1.9 },
      { x: -14.7, z: -31.9, hw: 1.05, hd: 1.5, top: 0.95 }, { x: -8, z: -33, hw: 1.1, hd: 0.5, top: 1.1 },
      { x: 13.4, z: -33.1, hw: 1.9, hd: 0.35, top: 2.2 }, { x: 9.4, z: -33.1, hw: 1.9, hd: 0.35, top: 2.2 }, { x: 5, z: -33, hw: 0.5, hd: 0.4, top: 1 },
      // 운동장: 통나무 계단과 전망대, 폭신 타이어
      stump(-13, 3, 1, 0.45, "#8CE99A"), stump(-11.4, 1.2, 1, 0.9, "#FFD43B"), stump(-13, -0.8, 1, 1.4, "#FFA94D"),
      { x: -9.6, z: -2.4, hw: 1.7, hd: 1.7, top: 1.9, parts: [["b", 0, 1.8, 0, 3.4, 0.2, 3.4, "#D9A05B"], ...[-1.4, 1.4].flatMap((x) => [-1.4, 1.4].map((z): Part => ["c", x, 0.9, z, 0.24, 1.8, 0.24, "#FF8787"])), ...[-1.5, 1.5].flatMap((x): Part[] => [["c", x, 2.6, -1.5, 0.12, 1.6, 0.12, "#FF8787"], ["b", x + 0.3, 3.15, -1.5, 0.6, 0.4, 0.05, "#9775FA"]])] },
      ...[[8, 3.4], [11, 1], [13.6, 3.8]].map(([x, z], i): Solid => ({ x, z, r: 1.1, top: 0.7, bounce: 11 + i, parts: [["t", 0, 0.4, 0, 2.2, 2.2, 1.6, C[i + 3], Math.PI / 2], ["c", 0, 0.6, 0, 1.6, 0.16, 1.6, "#343A40"]] })),
    ],
    things: [
      item("home", "우리 집 문", "🏠", -6.2, 27.6, [["b", 0, 0.05, 0, 1.6, 0.1, 1, "#F783AC"], ["c", 0.9, 0.7, 0, 0.12, 1.4, 0.12, "#8A5A3C"], ["b", 0.9, 1.4, 0.1, 0.8, 0.6, 0.5, "#FF6B6B"]], "다녀오겠습니다! 손 흔들흔들!", "door", { stand: [-5, 28], burst: "👋" }),
      item("shoes", "내 신발장", "🩴", -8, -11.3, K.shoeRack(6), "운동화를 넣고 실내화로 쏙!", "shelf", { solid: { hw: 1.8, hd: 0.35, top: 1.1 }, stand: [-8, -10.2], tag: true, burst: "👟" }),
      item("umbrella", "우산 꽂이", "☂️", 7, -11.2, [["c", 0, 0.45, 0, 1, 0.9, 1, "#4DABF7"], ["c", -0.2, 1, 0, 0.09, 1, 0.09, "#FF6B6B", 0, 0, 0.2], ["c", 0.25, 1, 0.1, 0.09, 1, 0.09, "#FFD43B", 0, 0, -0.2]], "젖은 우산은 톡톡 털어서 쏙!", "click", { solid: { hw: 0.5, hd: 0.5, top: 1 }, stand: [7, -10] }),
      item("seat", "내 자리", "🪑", MY[0], MY[1] + 1, [["b", 0, 0.99, -1, 0.5, 0.06, 0.36, "#FF6B6B"], ["s", 0.45, 1.05, -1, 0.24, 0.2, 0.24, "#FFD43B"]], "여기가 내 자리야. 폭신!", "bounce", { stand: [MY[0] + 1.2, MY[1] + 1.4], tag: true, act: { t: "sit", at: [MY[0], 0.6, MY[1] + 0.95], ry: Math.PI } }),
      item("lunch", "급식 받는 곳", "🍱", 4.9, -22.8, [["b", 0, 0.5, 0, 2.6, 1, 0.8, "#FFD8A8"], ["c", -0.7, 1.1, 0, 0.7, 0.3, 0.7, "#ADB5BD"], ["c", 0.2, 1.1, 0, 0.7, 0.3, 0.7, "#FF922B"], ["c", 0.95, 1.08, 0, 0.5, 0.2, 0.5, "#51CF66"]], "킁킁, 맛있는 냄새!", "nom", { solid: { hw: 1.3, hd: 0.4, top: 1.05 }, tag: true, burst: "🍚" }),
      item("nurse", "보건실 의자", "🩹", -5.6, -30.6, K.stool("#FF8787"), "아프면 언제든 말하고 여기로 와!", "ding", { stand: [-5.6, -29.4], burst: "🩹" }),
      item("books", "책 꽂는 곳", "📚", 9.4, -30.2, [["b", 0, 0.5, 0, 1.6, 1, 0.8, "#845EF7"], ["b", 0, 1.05, 0, 1.2, 0.14, 0.5, "#FFFFFF"]], "책은 살살 넘기고 제자리에!", "page", { solid: { hw: 0.8, hd: 0.4, top: 1.1 }, tag: true, burst: "📖" }),
      item("bell", "교문 종", "🔔", 5.6, 5.4, [["c", 0, 1.1, 0, 0.16, 2.2, 0.16, "#8A5A3C"], ["s", 0, 2.2, 0, 0.8, 0.8, 0.8, "*#FFD43B"]], "땡그랑! 학교에 온 걸 환영해!", "bell", { solid: { hw: 0.2, hd: 0.2, top: 2 }, burst: "🔔" }),
      item("tower", "전망대 종이비행기", "✈️", -9.6, -3.4, [["k", 0, 0.7, 0, 0.7, 0.9, 0.24, "#FFFFFF", 1.3]], "슝! 종이비행기야, 멀리멀리!", "whoosh", { y: 1.9, stand: [-9.6, -2.4], burst: "✈️" }),
    ],
    npcs: [npcAt("nuri", -3.6, 19.8, ["멈추고, 보고, 건너자. 서두를 것 없단다.", "초록불이 켜지면 손을 번쩍!"]), npcAt("bori", 2.7, 5.2, ["안녕하세요! 와 줘서 반가워요.", "모르는 건 물어보면 돼요."])],
    intro: [
      { who: "ttaeng", text: "땡! 하늘의 「처음 별」 이야기 들어 봤어?" },
      { who: "ttaeng", text: "처음 해 본 일마다 별이 하나씩 태어난대." },
      { who: "ttaeng", text: "아기 구름 깜빡이가 하품을 후우! 별들이 흩어졌어." },
      { who: "pet", text: "학교 가는 길에도 하나 있대. 같이 걸어 보자!" },
    ],
    quest: {
      kind: "steps",
      name: "등굣길",
      emoji: "🎒",
      ask: "처음 가는 등굣길이야. 우리 집 문부터 가 보자!",
      to: "",
      toName: "내 자리",
      items: [],
      steps: [
        { to: "home", emoji: "👋", tip: "우리 집 문 앞에서 다녀오겠습니다, 인사하자!", who: "pet", text: "다녀오겠습니다! 이제 찻길 앞 할아버지께 가자." },
        { to: "npc:0", emoji: "🚦", tip: "찻길 앞 누리 할아버지께 가 보자!", who: "nuri", text: "멈추고, 보고, 초록불에 건너자. 서두를 것 없단다." },
        { to: "npc:1", emoji: "🙋", tip: "초록불에 길을 건너서 보리 선생님께 인사하자!", who: "bori", text: "안녕하세요! 저기 신발장에서 실내화로 갈아신어요." },
        { to: "shoes", emoji: "🩴", tip: "학교 안 신발장에서 실내화로 갈아신자!", who: "pet", text: "실내화로 쏙! 이제 교실에서 내 자리를 찾자." },
        { to: "seat", emoji: "🪑", tip: "왼쪽 교실로 들어가서 내 자리에 앉아 보자!", who: "pet", text: "찾았다! 여기가 내 자리야!" },
      ],
      done: [
        { who: "bori", text: "여기까지 혼자 걸어왔군요! 처음 가는 길이었는데요." },
        { who: "ttaeng", text: "땡그랑! 봐, 처음 별이 떴어! 가로등도 켜졌지?" },
        { who: "ttaeng", text: "별은 모두 열여덟 개야. 여섯 나라에 숨어 있어!" },
      ],
    },
  };
}
