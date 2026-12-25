/** 마을 밖의 새 세상: 놀이 대공원·축구장·달나라·바닷속·과자 나라. 모두 걷고 뛰고 타고 튕기며 논다 */
import type { CastId } from "./cast";
import { pathAt, put, type Act, type Floor, type Npc, type P3, type Part, type Quest, type Solid, type Stage, type Thing } from "./stage";
import * as K from "./stage-kit";
import { slideParts } from "./stage-rooms";
import type { Sfx } from "./sfx";

export const LAND_IDS = ["park", "soccer", "moon", "sea", "candy"] as const;
export type LandId = (typeof LAND_IDS)[number];
export const isLandId = (v: string): v is LandId => (LAND_IDS as readonly string[]).includes(v);
export const landKey = (id: string) => `land-${id}`;

const C = K.RAINBOW;
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
/** 늘 같은 자리에 흩뿌리기 */
const rnd = (i: number, k: number) => {
  const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return v - Math.floor(v);
};
/** 둘레 장식 가운데 카메라 앞(남쪽)을 가리지 않는 것만 */
const open = (i: number, step: number, from = 0) => Math.sin(i * step + from) < 0.3;
const npc = (who: Npc["who"], x: number, z: number, lines: string[], y = 0, ry = 0): Npc => ({ who, x, z, y, ry, lines });
const thing = (id: string, label: string, emoji: string, x: number, z: number, parts: Part[], line: string, sfx: Sfx, more: Partial<Thing> = {}): Thing => ({ id, label, emoji, x, z, parts, line, sfx, act: { t: "say" } as Act, ...more });
const items = (emoji: string, list: P3[]): Quest["items"] => list.map(([x, y, z], i) => ({ id: `i${i}`, emoji, x, y, z }));
const floor = (x: number, z: number, w: number, d: number, kind: Floor["kind"], color: string, y = 0.02): Floor => ({ x, z, w, d, kind, color, y });

/** 네모 발판 */
const block = (x: number, z: number, w: number, d: number, top: number, c: string, more: Partial<Solid> & { thick?: number } = {}): Solid => {
  const h = more.thick ?? top;
  return { x, z, hw: w / 2, hd: d / 2, top, y0: top - h, parts: [["b", 0, top - h / 2, 0, w, h, d, c], ["b", 0, top - 0.06, 0, w + 0.1, 0.14, d + 0.1, "#FFFFFF"]], ...more };
};
/** 둥근 발판 */
const disc = (x: number, z: number, r: number, top: number, c: string, more: Partial<Solid> & { thick?: number } = {}): Solid => {
  const h = more.thick ?? top;
  return { x, z, r, top, y0: top - h, parts: [["c", 0, top - h / 2, 0, r * 2, h, r * 2, c], ["c", 0, top - 0.05, 0, r * 2.06, 0.12, r * 2.06, "#FFFFFF"]], ...more };
};
/** 밟으면 튕기는 버섯·젤리 */
const mushroom = (x: number, z: number, r: number, top: number, c: string, bounce: number): Solid => ({
  x,
  z,
  r,
  top,
  y0: top - 0.7,
  bounce,
  parts: [["c", 0, top / 2 - 0.2, 0, r * 0.8, top, r * 0.8, "#FFF3E0"], ["s", 0, top - 0.42, 0, r * 2.2, 1.1, r * 2.2, c], ...range(6).map((i): Part => ["s", Math.cos(i * 1.05) * r * 0.62, top - 0.06, Math.sin(i * 1.05) * r * 0.62, 0.36, 0.16, 0.36, "#FFFFFF"])],
});
/** 비탈길(계단처럼 줄무늬) */
const slope = (x: number, z: number, w: number, d: number, dir: "x+" | "x-" | "z+" | "z-", low: number, top: number, c: string): Solid => {
  const along = dir[0] === "x" ? w : d;
  const n = Math.round(along / 0.7);
  const s = dir[1] === "+" ? 1 : -1;
  return {
    x,
    z,
    hw: w / 2,
    hd: d / 2,
    top,
    ramp: { dir, low },
    parts: range(n).map((i): Part => {
      const k = (i + 0.5) / n;
      const h = low + (top - low) * k;
      const at = (k - 0.5) * along * s;
      return dir[0] === "x" ? ["h", at, h / 2, 0, along / n, h, w === along ? d : w, i % 2 ? c : "#FFF3BF"] : ["h", 0, h / 2, at, w, h, along / n, i % 2 ? c : "#FFF3BF"];
    }),
  };
};
/** 철길: 길을 따라 두 줄 레일과 기둥 */
const track = (path: P3[], c: string, n: number): Part[] =>
  range(n).flatMap((i): Part[] => {
    const a = pathAt(path, i / n);
    const b = pathAt(path, (i + 1) / n);
    const m = [0, 1, 2].map((k) => (a[k] + b[k]) / 2);
    const flat = Math.hypot(b[0] - a[0], b[2] - a[2]);
    const ry = Math.atan2(b[0] - a[0], b[2] - a[2]);
    const rx = -Math.atan2(b[1] - a[1], flat);
    const len = Math.hypot(flat, b[1] - a[1]) + 0.1;
    const sx = Math.cos(ry) * 0.6;
    const sz = -Math.sin(ry) * 0.6;
    const out: Part[] = [["h", m[0] + sx, m[1] - 0.1, m[2] + sz, 0.14, 0.14, len, c, rx, ry], ["h", m[0] - sx, m[1] - 0.1, m[2] - sz, 0.14, 0.14, len, c, rx, ry], ["h", a[0], a[1] - 0.16, a[2], 1.4, 0.08, 0.26, "#FFFFFF", rx, ry]];
    if (i % 5 === 0 && a[1] > 1) out.push(["c", a[0], a[1] / 2 - 0.1, a[2], 0.22, a[1] - 0.2, 0.22, "#CED4DA"]);
    return out;
  });
const swingFrame = (c: string): Part[] => [...[-1.5, 1.5].flatMap((x): Part[] => [["c", x, 1.8, 0.7, 0.18, 3.8, 0.18, c, -0.36], ["c", x, 1.8, -0.7, 0.18, 3.8, 0.18, c, 0.36]]), ["c", 0, 3.55, 0, 0.18, 3.4, 0.18, c, 0, 0, Math.PI / 2]];
const q = (name: string, emoji: string, ask: string, to: string, toName: string, list: Quest["items"], done: Quest["done"]): Quest => ({ name, emoji, ask, to, toName, items: list, done });
const line = (who: CastId | "pet", text: string) => ({ who, text });

/* ---------- 1. 놀이 대공원 ---------- */

function park(): Stage {
  const tower = 5.6;
  const zip: P3[] = [[-18, tower + 0.5, -13], [-10, 4.6, -8], [-2, 3.6, -3], [5, 2.6, 2], [9, 1.2, 6]];
  const coaster: P3[] = [[14, 1, -14], [20, 1.4, -14], [28, 5, -15], [32, 9, -20], [26, 3, -24], [18, 7.5, -25], [8, 2, -24], [0, 8, -25], [-7, 2.4, -23], [-6, 1.4, -18], [2, 4.4, -16.5], [9, 1.2, -15], [14, 1, -14]];
  const wheel: P3[] = range(17).map((i) => [27, 6.4 - Math.cos((i / 16) * Math.PI * 2) * 5.4, 6 + Math.sin((i / 16) * Math.PI * 2) * 5.4]);
  const s1: P3[] = [[-17.8, tower, -17], [-15, 4.2, -17.4], [-12.5, 2.4, -16.4], [-10, 0.8, -15], [-8, 0.2, -13.4]];
  const s2: P3[] = [[-25, tower, -12.4], [-28, 4.8, -10.6], [-29.6, 3.8, -7.4], [-27.4, 2.8, -4.6], [-25.4, 1.9, -2.6], [-27.6, 1, 0], [-29, 0.2, 2.4]];
  const trees = range(46).filter((i) => open(i, 0.1366)).map((i) => {
    const a = (i / 46) * Math.PI * 2;
    return put(K.tree(i % 3 ? "#51CF66" : "#94D82D", i % 2 ? "#8CE99A" : "#C0EB75"), Math.cos(a) * (37.5 + rnd(i, 1) * 5), 0, Math.sin(a) * (30 + rnd(i, 2) * 5), rnd(i, 3) * 6, 1 + rnd(i, 4) * 0.5);
  });
  const hedge = (x: number, z: number, w: number, d: number): Solid => ({ x, z, hw: w / 2, hd: d / 2, top: 1.5, parts: [["b", 0, 0.7, 0, w, 1.4, d, "#40C057"], ...range(Math.round(Math.max(w, d))).map((i): Part => ["s", w > d ? -w / 2 + 0.5 + i : 0, 1.4, w > d ? 0 : -d / 2 + 0.5 + i, 0.8, 0.5, 0.8, "#69DB7C"])] });
  const horses = range(6).flatMap((i): Part[] => {
    const a = (i / 6) * Math.PI * 2;
    return put([["c", 0, 1.6, 0, 0.1, 3, 0.1, "#FFD43B"], ["s", 0, 1.1, 0, 0.7, 0.7, 1.2, i % 2 ? "#FFFFFF" : "#FFDEEB"], ["s", 0, 1.6, 0.6, 0.42, 0.7, 0.42, i % 2 ? "#FFFFFF" : "#FFDEEB"], ["s", 0, 1.7, 0.35, 0.2, 0.7, 0.3, C[i]], ["b", 0, 1.42, 0, 0.62, 0.14, 0.5, C[(i + 2) % 7]]], Math.cos(a) * 2.7, 0.35, Math.sin(a) * 2.7, -a);
  });
  return {
    id: "park",
    name: "놀이 대공원",
    emoji: "🎡",
    mode: "park",
    hw: 36,
    hd: 28,
    start: [0, 23],
    bgm: "celebrate",
    hello: { who: "tori", text: "깡총! 놀이 대공원이 열렸어! 미끄럼틀, 관람차, 롤러코스터까지 다 있어!" },
    intro: [line("tori", "깡총! 놀이 대공원에 온 걸 환영해!"), line("kkokkal", "포항항! 그런데 불꽃놀이 풍선이 여기저기 날아가 버렸어."), line("tori", "높은 데도, 뒤쪽에도 있어. 뛰고 타면서 찾아보자!")],
    floors: [floor(0, 0, 90, 76, "grass", "#9BE08A", 0), floor(0, 10, 5, 32, "road", "#FFE8B8"), floor(0, 4, 60, 4.4, "road", "#FFE8B8", 0.025), floor(-20, -4, 4.4, 14, "road", "#FFE8B8", 0.03), floor(16, 0, 4.4, 26, "road", "#FFE8B8", 0.035)],
    decor: [
      ...trees.flat(),
      ...range(60).flatMap((i) => put(K.flower(C[i % 7]), (rnd(i, 5) - 0.5) * 66, 0, (rnd(i, 6) - 0.5) * 50, 0, 1.3)),
      // 정문
      ...[-3.6, 3.6].flatMap((x): Part[] => [["c", x, 2.4, 26, 1, 4.8, 1, "#F783AC"], ["k", x, 5.4, 26, 1.6, 1.4, 1.6, "#FFD43B"]]),
      ...put(K.bunting(7), 0, 4.8, 26),
      ...track(coaster, "#FF6B6B", 90),
      ...slideParts(range(16).map((i) => pathAt(s1, i / 15)), "#FFD43B", 1.8),
      ...slideParts(range(26).map((i) => pathAt(s2, i / 25)), "#4DABF7", 1.7),
      // 성 지붕
      ...[[-25.4, -19.4], [-18.6, -19.4]].flatMap(([x, z]): Part[] => [["c", x, tower + 1.4, z, 1.6, 2.8, 1.6, "#FFDEEB"], ["k", x, tower + 3.6, z, 2.3, 2, 2.3, "#9775FA"], ["b", x + 0.5, tower + 5, z, 0.8, 0.5, 0.05, "#FFD43B"]]),
      ...range(4).flatMap((i): Part[] => [["b", -22, 1 + i * 1.3, -11.96, 5 - (i % 2), 0.2, 0.1, C[i]], ["s", -24 + i * 1.3, 2.9, -11.95, 0.8, 0.8, 0.1, C[i + 3]]]),
      // 집라인 줄
      ["c", -4.5, 5.8, -3.5, 0.06, 33.4, 0.06, "#868E96", 1.718, 0.957, 0],
      // 관람차
      ...[25.4, 28.6].flatMap((x): Part[] => [["c", x, 3.2, 4, 0.3, 7, 0.3, "#CED4DA", 0.32], ["c", x, 3.2, 8, 0.3, 7, 0.3, "#CED4DA", -0.32]]),
      // 회전목마 지붕
      ["c", 17, 2.4, 14, 0.8, 4.4, 0.8, "#FFD43B"],
      ["k", 17, 5.2, 14, 9.4, 2.2, 9.4, "#FF8787"],
      ["c", 17, 4.1, 14, 9.2, 0.3, 9.2, "#FFFFFF"],
      // 공 풀장 둘레
      ...[[0, -4.4, 9.6, 0.7], [0, 4.4, 9.6, 0.7], [-4.6, 0, 0.7, 9], [4.6, 0, 0.7, 9]].map(([x, z, w, d], i): Part => ["b", -22 + x, 0.25, 14 + z, w, 0.5, d, C[i]]),
    ],
    wheel: { x: 27, y: 6.4, z: 6, r: 5.4 },
    pit: { x: -22, z: 14, hw: 4.1, hd: 3.9, n: 170 },
    solids: [
      // 미끄럼틀 성
      block(-22, -16, 8, 8, tower, "#FFC9DE"),
      slope(-22, -6.5, 3, 11, "z-", 0, tower, "#F783AC"),
      ...[[-25.4, -19.4], [-18.6, -19.4]].map(([x, z]): Solid => ({ x, z, r: 0.8, y0: tower, top: tower + 3 })),
      // 무지개 산
      ...range(5).map((i) => disc(0, -7, 6.2 - i * 1.15, 1.25 * (i + 1), C[i])),
      // 버섯 퐁퐁
      mushroom(-9.5, -1, 1.7, 1.1, "#FF6B6B", 12.5),
      mushroom(-13, 1.2, 1.5, 0.9, "#9775FA", 13),
      mushroom(-8, 11, 1.8, 0.9, "#FF922B", 14.5),
      mushroom(9, 6.4, 1.9, 1, "#4DABF7", 14),
      // 구름 발판(버섯에서 뛰어오르기)
      disc(-11, 14, 1.8, 3.4, "#E7F5FF", { thick: 0.6 }),
      disc(-8, 18, 1.8, 4.4, "#E7F5FF", { thick: 0.6 }),
      block(12, 9.4, 2.8, 2.8, 3.2, "#FFD43B", { thick: 0.5, move: { dx: 0, dy: 2.4, period: 7 } }),
      // 공 풀장 위 움직이는 다리
      block(-26, 14, 2.4, 2.4, 1.5, "#69DB7C", { thick: 0.5, move: { dx: 8, period: 9 } }),
      block(-29, 14, 2.4, 3, 1.1, "#4DABF7"),
      // 회전목마
      { ...disc(17, 14, 4.4, 0.45, "#FFDEEB", { spin: 0.55 }), parts: [["c", 0, 0.22, 0, 8.8, 0.44, 8.8, "#FFDEEB"], ["t", 0, 0.42, 0, 8.4, 8.4, 0.6, "#FFD43B", Math.PI / 2], ...horses] },
      { x: 17, z: 14, r: 0.5, top: 4 },
      // 풀숲 미로
      hedge(-3.5, 15, 1, 6),
      hedge(5.5, 15, 1, 6),
      hedge(8, 20.6, 6, 1),
      hedge(-12.5, 23, 8, 1),
      { x: -3.6, z: 26, r: 0.6, top: 5 },
      { x: 3.6, z: 26, r: 0.6, top: 5 },
    ],
    things: [
      thing("slide1", "노란 물결 미끄럼틀", "🛝", -18.6, -16.8, [["t", 0, 1.2, 0.2, 2.2, 2.2, 0.8, "#FFD43B", 0, Math.PI / 2]], "슈우우웅! 배가 간질간질!", "slide", { y: tower, stand: [-19.4, -16.8], tag: true, act: { t: "ride", ride: { path: s1.map(([x, y, z]) => [x, y + 0.15, z]), dur: 2.2, pop: 5 } } }),
      thing("slide2", "빙글 파란 미끄럼틀", "🌀", -25, -13, [["t", 0, 1.2, 0, 2.2, 2.2, 0.8, "#4DABF7", 0, 0.7]], "빙글빙글빙글! 어디가 앞이지?", "slide", { y: tower, stand: [-24.2, -13.4], tag: true, act: { t: "ride", ride: { path: s2.map(([x, y, z]) => [x, y + 0.15, z]), dur: 3.6, twirl: true, pop: 6 } } }),
      thing("zip", "하늘 줄타기", "🪂", -18.8, -13, [["c", 0, 1.3, 0, 0.16, 2.6, 0.16, "#868E96"], ["b", 0, 2.5, 0, 1, 0.16, 0.16, "#FFD43B"]], "이야아아! 새처럼 난다!", "whoosh", { y: tower, stand: [-19.8, -13.4], tag: true, act: { t: "ride", ride: { path: zip, dur: 4, pop: 8, vehicle: [["c", 0, 1.9, 0, 0.08, 1.6, 0.08, "#868E96"], ["b", 0, 1.3, 0, 1, 0.1, 0.1, "#FF6B6B"]] } } }),
      thing("coaster", "콩닥 롤러코스터", "🎢", 14, -11.6, [["b", 0, 0.2, 0, 5, 0.4, 2.6, "#FFA8A8"], ...put(K.bunting(5), 0, 3.4, 0), ["c", -2.4, 1.8, 0, 0.16, 3.6, 0.16, "#FFFFFF"], ["c", 2.4, 1.8, 0, 0.16, 3.6, 0.16, "#FFFFFF"]], "꽉 잡아! 출바아아알!", "whistle", { reach: 2.8, stand: [14, -9.2], tag: true, act: { t: "ride", ride: { path: coaster, dur: 15, chase: true, vehicle: K.car("#FF6B6B") } } }),
      thing("wheel", "구름 관람차", "🎡", 27, 9, [["b", 0, 0.2, 0, 4, 0.4, 2, "#D0BFFF"]], "우와, 마을이 콩알만 해!", "chime", { reach: 2.8, stand: [25, 11], tag: true, act: { t: "ride", ride: { path: wheel, dur: 14, vehicle: [["c", 0, -0.1, 0, 1.9, 0.5, 1.9, "#FFD43B"], ["k", 0, 2.3, 0, 2.2, 0.8, 2.2, "#FF8787"], ["c", 0.8, 1.1, 0, 0.1, 2, 0.1, "#FFFFFF"], ["c", -0.8, 1.1, 0, 0.1, 2, 0.1, "#FFFFFF"]] } } }),
      thing("swing1", "큰 그네", "🎠", 10, 15.4, swingFrame("#845EF7"), "더 높이, 더 높이!", "swing", { reach: 2, act: { t: "swing" } }),
      thing("swing2", "쌍둥이 그네", "🎐", 14, 21.6, swingFrame("#20C997"), "발을 쭉 뻗으면 높이 올라가!", "swing", { reach: 2, act: { t: "swing" } }),
      thing("whale", "고래 분수", "🐳", 7, -1.6, [["s", 0, 0.8, 0, 3, 1.8, 2.2, "#4DABF7"], ["s", 0, 0.5, 0.2, 2.6, 1.1, 2.1, "#D0EBFF"], ["s", 1.7, 1.4, 0, 0.9, 0.3, 1.2, "#4DABF7", 0, 0, 0.6], ["s", -1, 1.1, 0.9, 0.2, 0.26, 0.14, "#1C2B4A"], ["c", 0, 2.3, 0, 0.3, 1.4, 0.3, "*#D0EBFF"], ...range(6).map((i): Part => ["s", Math.cos(i) * 0.5, 3, Math.sin(i) * 0.5, 0.34, 0.34, 0.34, "*#E7F5FF"])], "푸우우! 고래가 하늘로 뿜었다!", "splash", { solid: { hw: 1.4, hd: 1, top: 1.5 }, burst: "💦", reach: 2.2, act: { t: "launch", v: [-3, 17, 5] } }),
      thing("cannon", "대포 발사", "🎪", 5, 9.6, [["c", 0, 1, 0, 1.4, 2.6, 1.4, "#FF6B6B", 0.8], ["t", 0, 1.9, 0.92, 1.6, 1.6, 0.9, "#FFD43B", -0.76], ["c", -0.8, 0.5, 0, 1.1, 0.24, 1.1, "#343A40", 0, 0, Math.PI / 2], ["c", 0.8, 0.5, 0, 1.1, 0.24, 1.1, "#343A40", 0, 0, Math.PI / 2]], "셋, 둘, 하나… 뻥!", "drum", { solid: { hw: 0.8, hd: 0.9, top: 2 }, burst: "💥", reach: 2, act: { t: "launch", v: [-19, 14, 2.4] } }),
      thing("icecream", "아이스크림 수레", "🍦", -6, 21.4, [["b", 0, 0.8, 0, 2, 1.1, 1.1, "#FFDEEB"], ["c", -0.6, 0.35, 0.6, 0.7, 0.12, 0.7, "#495057", Math.PI / 2], ["c", 0.6, 0.35, 0.6, 0.7, 0.12, 0.7, "#495057", Math.PI / 2], ["k", 0, 2.9, 0, 2.8, 0.8, 2.6, "#74C0FC"], ["c", 0, 1.9, 0, 0.1, 1.6, 0.1, "#FFFFFF"], ["s", -0.4, 1.5, 0, 0.4, 0.4, 0.4, "#FF8787"], ["s", 0.4, 1.5, 0, 0.4, 0.4, 0.4, "#FFF3BF"]], "할짝! 딸기 맛이랑 별 맛이야.", "nom", { solid: { hw: 1, hd: 0.55, top: 1.4 }, burst: "🍦" }),
      thing("fireworks", "불꽃 버튼", "🎉", 0, 13, [["c", 0, 0.4, 0, 1.6, 0.8, 1.6, "#845EF7"], ["s", 0, 0.9, 0, 1, 0.6, 1, "*#FF6B6B"]], "파바방! 하늘에 꽃이 피었다!", "fanfare", { solid: { hw: 0.7, hd: 0.7, top: 1 }, burst: "🎉" }),
    ],
    npcs: [npc("tori", 2.2, 17, ["깡총! 성 꼭대기에서 하늘 줄타기를 타 봐!", "버섯을 밟으면 하늘까지 뛸 수 있어!"]), npc("kkokkal", -2.4, 12, ["포항항! 대포에 들어가 볼 용기가 있나?", "내 모자도 롤러코스터를 탔지. 못 찾았지만!"]), npc("popo", -15.6, 16, ["삐약! 공 풀장에 빠졌는데 재밌어!"]), npc("hotteok", -7, 23.4, ["어흥! 아이스크림 한 입만… 아니 세 입만!"])],
    quest: q("불꽃 풍선", "🎈", "불꽃놀이 풍선 일곱 개를 찾아서 불꽃 버튼에 가져오자!", "fireworks", "불꽃 버튼", items("🎈", [[-22, tower + 1, -17], [0, 7.4, -7], [-8, 5.4, 18], [-22, 1, 13], [17, 1.5, 11.2], [8, 1, 23], [31, 1, -6]]), [line("kkokkal", "포항항! 풍선을 다 찾았어? 그럼… 발사!"), line("tori", "와아아! 하늘이 온통 꽃밭이야!"), line("pet", "우리 또 오자! 오늘은 최고로 신난 날이야!")]),
  };
}

/* ---------- 2. 축구장 ---------- */

function soccer(): Stage {
  const stands = [-1, 1].flatMap((s) => range(3).map((r) => block(0, s * (13 + r * 1.6), 30, 1.6, 0.6 * (r + 1), C[(r * 2 + (s > 0 ? 1 : 4)) % 7])));
  const fans = [-1, 1].flatMap((s) => range(33).flatMap((i): Part[] => {
    const r = i % 3;
    return put([["s", 0, 0.45, 0, 0.8, 0.9, 0.7, C[(i * 3) % 7]], ["s", 0, 1.1, 0, 0.7, 0.66, 0.66, C[(i * 3) % 7]], ["s", -0.14, 1.16, 0.3, 0.1, 0.14, 0.06, "#343A40"], ["s", 0.14, 1.16, 0.3, 0.1, 0.14, 0.06, "#343A40"]], -14 + i * 0.88, 0.6 * (r + 1), s * (13 + r * 1.6), s > 0 ? Math.PI : 0);
  }));
  const goal = (x: number, s: number): Part[] => [
    ...[-3, 3].map((z): Part => ["c", x, 1.3, z, 0.2, 2.6, 0.2, "#FFFFFF"]),
    ["c", x, 2.6, 0, 0.2, 6.2, 0.2, "#FFFFFF", Math.PI / 2],
    ...range(9).map((i): Part => ["h", x + s * 1.5, 1.2, -3 + i * 0.75, 0.05, 2.4, 0.05, "#E9ECEF"]),
    ...range(5).map((i): Part => ["h", x + s * 1.5, 0.3 + i * 0.52, 0, 0.05, 0.05, 6, "#E9ECEF"]),
    ...range(6).map((i): Part => ["h", x + s * 0.75, 2.5, -3 + i * 1.2, 1.5, 0.05, 0.05, "#E9ECEF"]),
  ];
  return {
    id: "soccer",
    name: "통통 축구장",
    emoji: "⚽",
    mode: "park",
    hw: 19,
    hd: 12.4,
    start: [-9, 3],
    east: true,
    bgm: "minigame",
    hello: { who: "hotteok", text: "어흥! 내가 문지기야. 공을 몰고 와서 뻥 차 봐!" },
    intro: [line("hotteok", "어흥! 통통 축구장에 잘 왔다! 문지기는 나, 호떡이!"), line("popo", "삐약! 달리면 공이 굴러가. 골대 앞에서 뻥 차 봐!")],
    floors: [
      floor(0, 0, 90, 70, "grass", "#A9E09A", 0),
      ...range(8).map((i) => floor(-14 + i * 4, 0, 4, 20, "plain", i % 2 ? "#6FCF6A" : "#7EDB78", 0.02)),
      ...[[-16, 0, 0.18, 20], [16, 0, 0.18, 20], [0, -10, 32, 0.18], [0, 10, 32, 0.18], [0, 0, 0.18, 20], [12, -5, 8, 0.16], [12, 5, 8, 0.16], [8, 0, 0.16, 10]].map(([x, z, w, d]) => floor(x, z, w, d, "plain", "#FFFFFF", 0.03)),
    ],
    decor: [...fans, ...goal(16, 1), ...goal(-16, -1), ["t", 0, 0.03, 0, 6, 6, 0.2, "#FFFFFF", Math.PI / 2], ...range(26).filter((i) => open(i, 0.24)).flatMap((i) => put(K.tree(), Math.cos(i * 0.24) * 32, 0, Math.sin(i * 0.24) * 25, i)), ...put(K.bunting(30), 0, 4.4, -17), ...put([["b", 0, 0, 0, 8, 2.6, 0.3, "#364FC7"], ["b", 0, 0, 0.16, 7.4, 2, 0.06, "*#74C0FC"], ["s", -2, 0, 0.2, 1.2, 1.2, 0.1, "*#FFFFFF"], ["s", 2, 0, 0.2, 1.2, 1.2, 0.1, "*#FFD43B"]], 24.5, 6.4, 0, -Math.PI / 2),
      // 골대 뒤 응원석
      ...range(3).map((r): Part => ["b", 20.6 + r * 1.6, 0.5 * (r + 1), 0, 1.6, r + 1, 22, C[(r * 3) % 7]]),
      ...range(27).flatMap((i): Part[] => put([["s", 0, 0.45, 0, 0.9, 0.9, 0.8, C[(i * 2) % 7]], ["s", 0, 1.1, 0, 0.8, 0.7, 0.7, C[(i * 2) % 7]], ["s", -0.15, 1.16, 0.32, 0.1, 0.14, 0.06, "#343A40"], ["s", 0.15, 1.16, 0.32, 0.1, 0.14, 0.06, "#343A40"], ["b", 0.5, 1.2, 0, 0.3, 0.7, 0.05, C[(i * 5) % 7]]], 20.6 + (i % 3) * 1.6, (i % 3) + 1, -10 + i * 0.77, -Math.PI / 2))],
    solids: stands,
    pitch: { x: 0, z: 0, hw: 16, hd: 10, goalW: 6, keeper: "hotteok" },
    things: [thing("drum", "응원 북", "🥁", -11, -10.9, [["c", 0, 0.7, 0, 1.6, 1.4, 1.6, "#FF6B6B"], ["c", 0, 1.42, 0, 1.5, 0.08, 1.5, "#FFFFFF"]], "둥둥둥! 이겨라 이겨라!", "drum", { solid: { hw: 0.7, hd: 0.6, top: 1.4 }, burst: "📣" }), thing("water", "물 마시기", "🥤", 10, 10.9, [["b", 0, 0.7, 0, 1.4, 1.4, 0.8, "#74C0FC"], ["c", 0, 1.8, 0, 0.8, 0.8, 0.8, "*#D0EBFF"]], "꿀꺽꿀꺽! 다시 힘이 난다!", "pour", { solid: { hw: 0.7, hd: 0.4, top: 1.4 }, burst: "💧", stand: [10, 9.4] })],
    npcs: [npc("popo", -13.6, 8.6, ["삐약! 옆에서 차면 문지기가 헷갈려해!", "골을 넣을 때마다 공이 이상해져!"])],
    quest: q("골", "⚽", "공을 몰고 가서 골을 다섯 번 넣어 보자! 넣을 때마다 놀라운 일이 생겨.", "", "골대", [], [line("hotteok", "어흥… 멋진 골이었어! 나 배꼽 빠지게 웃었다."), line("popo", "삐약! 응원석이 난리 났어! 최고의 경기야!"), line("pet", "호떡이도 진짜 잘 막았어! 또 같이 하자!")]),
  };
}

/* ---------- 3. 달나라 ---------- */

function moon(): Stage {
  const rocket: P3[] = [[-16, 1, -10], [-16, 6, -10], [-13, 14, -6], [0, 18, 4], [14, 14, 0], [14, 9, -12], [0, 11, -16], [-14, 10, -14], [-16, 5, -10], [-16, 1, -10]];
  const buggy: P3[] = [[14, 0.3, 10], [8, 0.3, 14], [-6, 0.3, 13], [-16, 0.3, 7], [-19, 0.3, -2], [-8, 0.3, 3], [4, 0.3, 5], [14, 0.3, 4], [14, 0.3, 10]];
  const rocks = [[4, -9, 2, 2], [8, -12, 1.8, 4.2], [12.6, -10.6, 1.9, 6.4], [16.4, -7, 2.2, 8.4]] as const;
  return {
    id: "moon",
    name: "달나라 떡방앗간",
    emoji: "🌙",
    mode: "moon",
    hw: 23,
    hd: 20,
    round: true,
    start: [0, 15],
    gravity: 5.5,
    jump: 6.2,
    bgm: "dream",
    hello: { who: "bangah", text: "어서 오렴. 달에서는 몸이 가벼워서 높이높이 뛸 수 있단다." },
    intro: [line("bangah", "호호, 여기까지 왔구나! 달나라 떡방앗간이란다."), line("ttaeng", "땡! 달에서는 폴짝 뛰면 둥실둥실 떠올라!"), line("bangah", "별떡을 만들어야 하는데 별 조각이 바위 위로 날아갔지 뭐니.")],
    floors: [{ ...floor(0, 0, 0, 0, "plain", "#D9D5F2", 0) }],
    decor: [
      ...[[-9, -2, 2.6], [9, 6, 2], [2, 10, 1.5], [-13, 11, 2], [-3, -13, 2.2], [19, 2, 1.6]].flatMap(([x, z, r]) => put(K.crater(r), x, 0, z)),
      ...range(26).filter((i) => open(i, 0.2417)).map((i): Part => {
        const a = i * 0.2417;
        return ["s", Math.cos(a) * (24 + rnd(i, 2) * 3), 0.3, Math.sin(a) * (21 + rnd(i, 3) * 3), 2 + rnd(i, 4) * 2.4, 1.4 + rnd(i, 5) * 2, 2 + rnd(i, 6) * 2, i % 2 ? "#B9B4DD" : "#CBC7EA"];
      }),
      // 방앗간
      ...put([["c", 0, 1.6, 0, 6.4, 3.2, 6.4, "#FFF3BF"], ["s", 0, 3.2, 0, 7, 4, 7, "#FFD8A8"], ["b", 0, 1.2, 3.1, 1.6, 2.4, 0.4, "#E8793A"], ["s", 1.9, 2, 2.6, 0.9, 0.9, 0.3, "*#FFF3BF"], ["s", -1.9, 2, 2.6, 0.9, 0.9, 0.3, "*#FFF3BF"], ["c", 0, 5.6, 0, 0.16, 1.6, 0.16, "#FFFFFF"], ["s", 0, 6.4, 0, 0.6, 0.6, 0.6, "*#FFD43B"]], -4, 0, -6.6),
      // 지구
      ["s", 26, 24, -58, 17, 17, 17, "*#4DABF7"],
      ["s", 23, 27, -51, 7, 6, 4, "*#69DB7C"],
      ["s", 29, 20, -51, 5, 4, 3, "*#69DB7C"],
      ...range(9).flatMap((i): Part[] => put([["c", 0, 0.5, 0, 0.16, 1, 0.16, "#96F2D7"], ["s", 0, 1.15, 0, 0.7, 0.6, 0.7, `*${["#96F2D7", "#FCC2D7", "#D0BFFF"][i % 3]}`]], (rnd(i, 8) - 0.5) * 34, 0, (rnd(i, 9) - 0.5) * 28)),
    ],
    solids: [
      { x: -4, z: -6.6, r: 3.3, top: 4.6 },
      ...rocks.map(([x, z, r, top], i) => disc(x, z, r, top, i % 2 ? "#B9B4DD" : "#A9A3D6", { thick: 1.2 })),
      disc(-13, 4, 2, 3, "#D0BFFF", { thick: 0.8, move: { dy: 3.4, period: 9 } }),
      mushroom(-18, 1, 1.6, 1.1, "#B197FC", 9.5),
      disc(3, 1, 1.8, 2.4, "#C0BAE8", { thick: 1, move: { dx: 6, period: 11 } }),
    ],
    things: [
      thing("rocket", "떡 로켓", "🚀", -16, -10, [["c", 0, 2, 0, 1.8, 2.8, 1.8, "#FFFFFF"], ["k", 0, 4.2, 0, 1.9, 1.7, 1.9, "#FF6B6B"], ["s", 0, 2.4, 0.86, 0.8, 0.8, 0.2, "*#74C0FC"], ...[0, 1, 2].map((i): Part => ["b", Math.sin(i * 2.1) * 1, 0.8, Math.cos(i * 2.1) * 1, 0.24, 1.4, 1, "#FF6B6B", 0, i * 2.1])], "셋, 둘, 하나, 발사아아!", "whoosh", { solid: { hw: 0.9, hd: 0.9, top: 4 }, reach: 2.4, tag: true, act: { t: "ride", ride: { path: rocket, dur: 13, chase: true, vehicle: [["c", 0, 0.4, 0, 1.5, 1.4, 1.5, "#FFFFFF"], ["s", 0, 0.5, 0.7, 0.6, 0.6, 0.16, "*#FFD43B"], ["k", 0, -0.7, 0, 0.9, 1.4, 0.9, "*#FF922B", Math.PI], ["b", 0.9, 0.1, 0, 0.7, 0.9, 0.16, "#FF6B6B"], ["b", -0.9, 0.1, 0, 0.7, 0.9, 0.16, "#FF6B6B"]] } } }),
      thing("buggy", "달 자동차", "🚙", 14, 10, K.car("#FFD43B"), "덜컹덜컹! 구덩이 조심!", "zip", { solid: { hw: 0.7, hd: 0.9, top: 1 }, reach: 2.2, tag: true, act: { t: "ride", ride: { path: buggy, dur: 10, chase: true, vehicle: K.car("#FFD43B") } } }),
      thing("mortar", "떡 절구", "🍡", 0.6, -2.4, [["c", 0, 0.6, 0, 1.8, 1.2, 1.8, "#C98F5C"], ["s", 0, 1.2, 0, 1.4, 0.7, 1.4, "#FFFFFF"], ["b", 0.8, 1.9, 0, 0.24, 2.2, 0.24, "#8A5A3C", 0, 0, -0.6], ["c", 0.1, 2.5, 0, 0.7, 1.1, 0.7, "#E8B27A", 0, 0, 1]], "쿵덕! 쿵덕! 떡이 늘어난다 쭈우욱!", "drum", { solid: { hw: 0.9, hd: 0.9, top: 1.2 }, burst: "🍡" }),
      thing("telescope", "큰 망원경", "🔭", 17.5, -7, [["c", 0, 0.7, 0, 0.16, 1.4, 0.16, "#868E96"], ["c", 0, 1.6, 0, 0.5, 1.8, 0.5, "#845EF7", 1.1]], "저기 우리 마을이 보여! 손 흔들자!", "sparkle", { y: 8.4, burst: "🌍", stand: [16.4, -6.4] }),
      thing("alien", "말랑 외계인", "👽", 8.6, 13, [["s", 0, 0.7, 0, 1.4, 1.3, 1.3, "#96F2D7"], ["s", 0, 0.95, 0.55, 0.5, 0.5, 0.24, "#FFFFFF"], ["s", 0, 0.95, 0.68, 0.24, 0.26, 0.12, "#343A40"], ["c", 0, 1.5, 0, 0.07, 0.5, 0.07, "#38D9A9"], ["s", 0, 1.8, 0, 0.26, 0.26, 0.26, "*#FFD43B"]], "뽀뽀롱? 뽀롱! 친구 하자는 말 같아.", "bubble", { solid: { hw: 0.6, hd: 0.6, top: 1.2 }, burst: "💚" }),
    ],
    npcs: [npc("bangah", 2.4, -5.4, ["바위를 하나씩 밟고 올라가 보렴. 떨어져도 폭신하단다.", "떡은 혼자 먹을 때보다 나눠 먹을 때 더 맛있지."]), npc("ttaeng", -2, 8, ["땡! 로켓 타 봤어? 어지러운데 또 타고 싶어!"])],
    quest: q("별 조각", "⭐", "별 조각 여섯 개를 모아서 떡 절구에 넣어 주렴!", "mortar", "떡 절구", items("⭐", [[8, 5.4, -12], [16, 9.6, -7.6], [-13, 7.4, 4], [-9, 1, -2], [3, 4, 1], [18.6, 1, 2]]), [line("bangah", "쿵덕쿵덕… 짜잔! 반짝반짝 별떡이 되었구나!"), line("ttaeng", "땡! 먹으니까 배 속이 반짝거려!"), line("bangah", "학교에 가면 친구랑 나눠 먹으렴. 참 잘했다.")]),
  };
}

/* ---------- 4. 바닷속 ---------- */

function sea(): Stage {
  const turtle: P3[] = [[-12, 1, 6], [-16, 3, 0], [-14, 5, -9], [-4, 6.5, -14], [8, 5, -13], [16, 6, -4], [12, 3.6, 8], [0, 4.6, 11], [-9, 2, 10], [-12, 1, 6]];
  const jelly = (x: number, z: number, top: number, c: string, p: number): Solid => ({ ...mushroom(x, z, 1.7, top, c, 8.5), y0: top - 0.8, move: { dy: 1.2, period: 5, phase: p }, parts: [["s", 0, top - 0.5, 0, 3.6, 1.5, 3.6, c], ["c", 0, top - 0.85, 0, 3.4, 0.2, 3.4, "#FFFFFF"], ...range(7).map((i): Part => ["s", Math.cos(i * 0.9) * 1.1, top - 1.7, Math.sin(i * 0.9) * 1.1, 0.2, 1.7, 0.2, c]), ["s", -0.5, top - 0.5, 1.6, 0.24, 0.3, 0.14, "#343A40"], ["s", 0.5, top - 0.5, 1.6, 0.24, 0.3, 0.14, "#343A40"]] });
  return {
    id: "sea",
    name: "바닷속 보물 마을",
    emoji: "🐠",
    mode: "sea",
    hw: 22,
    hd: 18,
    round: true,
    start: [0, 14],
    gravity: 5,
    jump: 5,
    swim: true,
    bgm: "beach",
    hello: { who: "nabi", text: "냐옹! 물속에서도 숨 쉬는 방울을 불었어. 폴짝폴짝 누르면 헤엄친다!" },
    intro: [line("nabi", "냐옹! 요술 방울 덕분에 물속에서도 숨을 쉴 수 있어!"), line("popo", "삐약보글보글! 폴짝을 여러 번 누르면 위로 헤엄쳐!"), line("nabi", "잠꾸러기 조개 여왕님이 진주를 잃어버렸대. 같이 찾자!")],
    floors: [{ ...floor(0, 0, 0, 0, "plain", "#F5E3B0", 0) }],
    decor: [
      ...range(34).filter((i) => open(i, 0.185)).flatMap((i) => put(i % 3 ? K.weed(2 + rnd(i, 1) * 2) : K.coral(C[i % 7]), Math.cos(i * 0.185) * (19 + rnd(i, 2) * 6), 0, Math.sin(i * 0.185) * (16 + rnd(i, 3) * 5), i, 1.1 + rnd(i, 4))),
      ...range(16).flatMap((i) => put(i % 2 ? K.coral(C[(i + 3) % 7]) : K.weed(1.6), (rnd(i, 6) - 0.5) * 30, 0, (rnd(i, 7) - 0.5) * 22, i, 0.8)),
      // 가라앉은 배
      ...put([["s", 0, 1.4, 0, 9, 3.4, 4, "#A9713F"], ["b", 0, 2.6, 0, 7.4, 0.24, 3.2, "#D9A05B"], ["c", 0.4, 5, 0, 0.26, 5, 0.26, "#8A5A3C", 0, 0, 0.1], ["b", 0.8, 5.6, 0, 2.6, 2, 0.08, "#FFF3E0", 0, 0, 0.1], ["s", 0.8, 5.6, 0.06, 0.9, 0.9, 0.05, "#FF8787"], ...[-2.4, 0, 2.4].map((x): Part => ["c", x, 1.6, 1.92, 0.8, 0.12, 0.8, "*#FFE066", Math.PI / 2])], 8, 0, -8, -0.3),
      // 바위 집들
      ...[[-10, -9, "#FFA8A8"], [-14, -5, "#B197FC"]].flatMap(([x, z, c]): Part[] => put([["s", 0, 1.3, 0, 3.6, 3.4, 3.6, c as string], ["c", 0, 0.8, 1.6, 1, 1.5, 0.3, "#5F3DC4"], ["s", -0.8, 2, 1.4, 0.5, 0.5, 0.2, "*#FFF3BF"], ["s", 0.8, 2, 1.4, 0.5, 0.5, 0.2, "*#FFF3BF"]], x as number, 0, z as number, 0.3)),
      ...range(14).map((i): Part => ["s", (rnd(i, 11) - 0.5) * 34, 0.05, (rnd(i, 12) - 0.5) * 28, 0.5, 0.2, 0.5, "#FFC9C9"]),
    ],
    solids: [
      { x: 8, z: -8, hw: 3.4, hd: 1.5, top: 2.72 },
      { x: -10, z: -9, r: 1.6, top: 2.6 },
      { x: -14, z: -5, r: 1.6, top: 2.6 },
      jelly(-5, 1, 3, "#FCC2D7", 0),
      jelly(2, -5, 4.4, "#D0BFFF", 2),
      jelly(13, 3, 3.6, "#99E9F2", 4),
      disc(-3, -12, 2.2, 5, "#FF8787", { thick: 1 }),
      disc(15, -4, 1.9, 6, "#FFA94D", { thick: 0.8 }),
    ],
    things: [
      thing("turtle", "거북이 택시", "🐢", -12, 6, [["s", 0, 0.7, 0, 2, 1.1, 2.4, "#51CF66"], ["s", 0, 0.45, 0, 2.2, 0.6, 2.6, "#FFE8B8"], ["s", 0, 0.7, 1.5, 0.8, 0.7, 0.8, "#8CE99A"], ["s", -0.2, 0.85, 1.84, 0.14, 0.18, 0.1, "#343A40"], ["s", 0.2, 0.85, 1.84, 0.14, 0.18, 0.1, "#343A40"]], "느릿느릿… 이 아니라 쌩쌩 거북이!", "bubble", { solid: { hw: 1, hd: 1.2, top: 1.1 }, reach: 2.4, tag: true, act: { t: "ride", ride: { path: turtle, dur: 14, chase: true, vehicle: [["s", 0, -0.35, 0, 2, 1, 2.4, "#51CF66"], ["s", 0, -0.55, 0, 2.2, 0.6, 2.6, "#FFE8B8"], ["s", 0, -0.2, 1.5, 0.8, 0.7, 0.8, "#8CE99A"], ["s", 1.3, -0.5, 0.6, 1.2, 0.2, 0.7, "#8CE99A"], ["s", -1.3, -0.5, 0.6, 1.2, 0.2, 0.7, "#8CE99A"]] } } }),
      thing("shell", "조개 여왕님", "🐚", 0, 2.4, [["s", 0, 0.4, 0, 2.6, 0.8, 2, "#FCC2D7"], ["s", 0, 1.3, -0.7, 2.6, 2, 0.6, "#F783AC", -0.3], ...range(5).map((i): Part => ["s", -0.9 + i * 0.45, 1.4, -0.4, 0.16, 1.7, 0.3, "#FFDEEB", -0.3]), ["s", -0.4, 0.8, 0.7, 0.18, 0.24, 0.12, "#343A40"], ["s", 0.4, 0.8, 0.7, 0.18, 0.24, 0.12, "#343A40"], ["k", 0, 2.6, -0.8, 0.8, 0.6, 0.8, "#FFD43B"]], "아함… 내 진주를 봤니? 데굴데굴 굴러갔단다.", "chime", { solid: { hw: 1.2, hd: 0.9, top: 1.2 }, burst: "🫧", tag: true }),
      thing("chest", "보물 상자", "🪙", 8, -7.6, [["b", 0, 0.4, 0, 1.4, 0.8, 0.9, "#8A5A3C"], ["b", 0, 0.95, -0.35, 1.4, 0.2, 0.9, "#A9713F", -1], ["s", 0, 0.8, 0, 1.1, 0.4, 0.6, "*#FFD43B"]], "번쩍번쩍! 초콜릿 동전이 가득해!", "chest", { y: 2.72, burst: "🪙", stand: [8, -6.8] }),
      thing("volcano", "방울 화산", "🌋", -4, 9, [["k", 0, 0.8, 0, 2.8, 1.8, 2.8, "#B5835A"], ["c", 0, 1.62, 0, 0.9, 0.2, 0.9, "*#99E9F2"]], "뽀글뽀글 푸슝! 방울을 타고 올라간다!", "bubble", { solid: { hw: 0.9, hd: 0.9, top: 1.5 }, burst: "🫧", reach: 2.2, act: { t: "launch", v: [2, 10, -3] } }),
      thing("octopus", "문어 북 치는 악단", "🐙", 5, 9, [["s", 0, 1.2, 0, 1.6, 1.8, 1.6, "#FF8787"], ...range(8).map((i): Part => ["s", Math.cos(i * 0.785) * 1, 0.3, Math.sin(i * 0.785) * 1, 0.9, 0.4, 0.4, "#FF8787", 0, -i * 0.785]), ["s", -0.3, 1.4, 0.7, 0.3, 0.36, 0.2, "#FFFFFF"], ["s", 0.3, 1.4, 0.7, 0.3, 0.36, 0.2, "#FFFFFF"], ["s", -0.3, 1.4, 0.8, 0.14, 0.2, 0.1, "#343A40"], ["s", 0.3, 1.4, 0.8, 0.14, 0.2, 0.1, "#343A40"]], "둥둥 탁! 다리가 여덟 개라 북도 여덟 개!", "drum", { solid: { hw: 1, hd: 1, top: 1.8 }, burst: "🥁" }),
    ],
    npcs: [npc("nabi", 2.6, 6, ["냐옹! 해파리를 밟으면 뿅 튀어 올라!", "물고기 친구들은… 안 먹어. 진짜야!"]), npc("popo", -7.4, -5, ["삐약보글! 배 위에 보물 상자가 있어!"])],
    quest: q("진주", "🔮", "조개 여왕님의 진주 여섯 개를 찾아 돌려주자!", "shell", "조개 여왕님", items("🔮", [[-3, 6.2, -12], [15, 7.2, -4], [10, 3.8, -8.4], [-10, 3.7, -9], [-17, 1, 3], [13, 6.4, 3]]), [line("nabi", "냐옹! 진주를 모두 찾았어요, 여왕님!"), line("popo", "삐약보글! 여왕님이 웃으니까 바다가 반짝여!"), line("pet", "무서울 줄 알았는데, 해 보니까 정말 재밌었어!")]),
  };
}

/* ---------- 5. 과자 나라 ---------- */

function candy(): Stage {
  const cookie = (x: number, z: number, r: number, top: number, more: Partial<Solid> = {}): Solid => ({ ...disc(x, z, r, top, "#E8B27A", { thick: 0.6, ...more }), parts: [["c", 0, top - 0.3, 0, r * 2, 0.6, r * 2, "#DDA15E"], ...range(8).map((i): Part => ["s", Math.cos(i * 2.4) * r * 0.24 * (1 + (i % 3)), top, Math.sin(i * 2.4) * r * 0.24 * (1 + (i % 3)), 0.3, 0.16, 0.3, "#6B3F1D"])] });
  const cane = (x: number, z: number, k = 1): Part[] => put([...range(6).map((i): Part => ["c", 0, 0.35 + i * 0.7, 0, 0.44, 0.72, 0.44, i % 2 ? "#FFFFFF" : "#FF6B6B"]), ["t", 0.6, 4.2, 0, 1.6, 1.6, 1.8, "#FF6B6B"]], x, 0, z, 0, k);
  const lolly = (x: number, z: number, c: string, k = 1): Part[] => put([["c", 0, 1.4, 0, 0.18, 2.8, 0.18, "#FFFFFF"], ["c", 0, 3.4, 0, 2.2, 0.4, 2.2, c, Math.PI / 2], ["t", 0, 3.4, 0.16, 1.4, 1.4, 0.9, "#FFFFFF"], ["s", 0, 3.4, 0.18, 0.5, 0.5, 0.2, "#FFFFFF"]], x, 0, z, 0, k);
  const boat: P3[] = [[-15, 0.4, 3], [-9, 0.4, 2.2], [-3, 0.4, 3.6], [4, 0.4, 2.4], [10, 0.4, 3.4], [16, 0.4, 3], [20, 0.4, 3]];
  const cake = [["#FFC9DE", 6, 1.3], ["#FFF3BF", 4.6, 2.6], ["#FFA8C5", 3.2, 3.9], ["#FFFFFF", 1.9, 5.2]] as const;
  return {
    id: "candy",
    name: "말랑 과자 나라",
    emoji: "🍭",
    mode: "park",
    hw: 23,
    hd: 19,
    start: [0, 15],
    bgm: "minigame",
    hello: { who: "hotteok", text: "어흥! 여기는 과자 나라! 젤리는 말랑말랑, 케이크 산은 높디높아!" },
    intro: [line("hotteok", "어흥… 킁킁. 온 세상이 과자야! 꿈인가?"), line("kkokkal", "포항항! 케이크 산에 촛불을 켜면 생일잔치가 열려!"), line("hotteok", "촛불용 딸기를 모으자. 내가 먹기 전에 빨리!")],
    floors: [floor(0, 0, 90, 76, "plain", "#FFE3EC", 0), floor(0, 3, 90, 5, "plain", "#8B5A34", 0.03), floor(0, 11, 4, 12, "road", "#FFF3BF"), floor(0, -5, 4, 12, "road", "#FFF3BF")],
    decor: [
      ...range(16).filter((i) => open(i, 0.393)).flatMap((i) => cane(Math.cos(i * 0.393) * 27, Math.sin(i * 0.393) * 22.5, 1.2 + rnd(i, 1) * 0.5)),
      ...range(18).filter((i) => open(i, 0.349, 0.2)).flatMap((i) => lolly(Math.cos(i * 0.349 + 0.2) * 25, Math.sin(i * 0.349 + 0.2) * 21, C[i % 7], 0.9 + rnd(i, 2) * 0.6)),
      ...range(24).map((i): Part => ["s", (rnd(i, 3) - 0.5) * 42, 0.25, 7 + rnd(i, 4) * 10, 0.8, 0.6, 0.8, C[i % 7]]),
      ...range(14).map((i): Part => ["s", -21 + i * 3.2, 0.06, 2 + rnd(i, 7) * 2, 1.5, 0.08, 0.5, "#A9713F"]),
      // 케이크 산 장식
      ...cake.flatMap(([, r, top], t) => range(Math.round(r * 4)).map((i): Part => ["s", Math.cos((i / Math.round(r * 4)) * Math.PI * 2) * r, top - 0.1, -11 + Math.sin((i / Math.round(r * 4)) * Math.PI * 2) * r, 0.7, 0.46, 0.7, t % 2 ? "#FF8787" : "#FFFFFF"])),
      // 과자 집
      ...put([["b", 0, 1.6, 0, 4.4, 3.2, 3.6, "#DDA15E"], ["k", 0, 4.2, 0, 6.6, 2.4, 6, "#FF8787"], ["b", 0, 1.1, 1.84, 1.2, 2.2, 0.16, "#6B3F1D"], ...[-1.4, 1.4].map((x): Part => ["b", x, 1.8, 1.84, 0.8, 0.8, 0.12, "*#FFF3BF"]), ...range(9).map((i): Part => ["s", -2.2 + i * 0.55, 3.2, 1.9, 0.5, 0.5, 0.4, C[i % 7]])], -14, 0, -9, 0.4),
    ],
    solids: [
      ...cake.map(([c, r, top]) => ({ ...disc(0, -11, r, top, c) })),
      { x: -14, z: -9, hw: 2.4, hd: 2.1, top: 3.4 },
      cookie(-5, 3, 1.6, 0.8, { move: { dz: 0, dx: -3, period: 6 } }),
      cookie(5, 3, 1.6, 0.8, { move: { dx: 3, period: 7 } }),
      mushroom(-9, 9, 1.8, 0.9, "#69DB7C", 13),
      mushroom(9, 9.6, 1.8, 0.9, "#FF6B6B", 14),
      mushroom(12, -4, 1.8, 0.9, "#9775FA", 14.5),
      cookie(-13, 11, 1.8, 3.2),
      cookie(13.6, 11.4, 1.8, 3.8),
      cookie(15.6, -8, 2, 4),
      cookie(12.2, -11.6, 1.8, 4.6),
      cookie(7.4, -12, 1.5, 5, { move: { dy: 0.6, period: 5 } }),
      disc(-16, 3, 1.4, 0.4, "#FFD43B"),
    ],
    things: [
      thing("cake", "소원 촛불", "🎂", 0, -11, [["c", 0, 0.6, 0, 0.44, 1.2, 0.44, "#74C0FC"], ["s", 0, 1.45, 0, 0.36, 0.56, 0.36, "*#FFD43B"]], "후우! 소원을 빌어 봐!", "sparkle", { y: 5.2, stand: [0, -10], tag: true, burst: "🎂" }),
      thing("boat", "초코 강 와플 배", "🧇", -16, 4.4, [["b", 0, 0.5, 0, 1.6, 0.3, 2, "#E8B27A"], ["c", 0, 1.4, 0, 0.1, 1.8, 0.1, "#FFFFFF"], ["b", 0.5, 1.8, 0, 1, 0.8, 0.06, "#FF8787"]], "초코 강을 따라 둥실둥실! 찍어 먹자!", "splash", { reach: 2.4, stand: [-16, 6.4], tag: true, act: { t: "ride", ride: { path: boat, dur: 8, pop: 5, vehicle: [["b", 0, -0.1, 0, 1.6, 0.3, 2.2, "#E8B27A"], ["c", 0, 1.2, -0.9, 0.1, 2, 0.1, "#FFFFFF"], ["b", 0, 1.7, -0.9, 1.4, 0.8, 0.06, "#FF8787"]] } } }),
      thing("gummy", "젤리 곰", "🧸", 6.4, 13, [["s", 0, 0.8, 0, 1.4, 1.5, 1.2, "#FF6B6B"], ["s", 0, 1.8, 0, 1.2, 1.1, 1.1, "#FF6B6B"], ["s", -0.45, 2.3, 0, 0.4, 0.4, 0.3, "#FF6B6B"], ["s", 0.45, 2.3, 0, 0.4, 0.4, 0.3, "#FF6B6B"], ["s", -0.22, 1.9, 0.5, 0.13, 0.16, 0.1, "#343A40"], ["s", 0.22, 1.9, 0.5, 0.13, 0.16, 0.1, "#343A40"]], "말랑말랑! 배를 누르면 통 튕겨!", "boing", { solid: { hw: 0.7, hd: 0.6, top: 1.8 }, burst: "🍬", act: { t: "launch", v: [-4, 13, 2] } }),
      thing("popcorn", "팝콘 기계", "🍿", -6.4, 13, [["b", 0, 0.7, 0, 1.6, 1.4, 1.2, "#FF6B6B"], ["b", 0, 2, 0, 1.5, 1.2, 1.1, "*#FFF3BF"], ["b", 0, 2.7, 0, 1.8, 0.2, 1.4, "#FFD43B"]], "팡! 파바방! 팝콘 비가 내린다!", "pop", { solid: { hw: 0.8, hd: 0.6, top: 2.6 }, burst: "🍿" }),
      thing("house", "과자 집 초인종", "🍪", -13.2, -6.6, [["s", 0, 1, 0, 0.5, 0.5, 0.24, "#FFD43B"]], "똑똑! 문을 한 입만 먹으면 안 될까?", "knock", { burst: "🍪" }),
    ],
    npcs: [npc("hotteok", 3, 10.6, ["어흥! 이 돌멩이… 사탕이었어. 냠.", "젤리 버섯을 밟고 쿠키 위로 뛰어 봐!"]), npc("kkokkal", 3.4, -3.4, ["포항항! 케이크 산은 한 층씩 폴짝 뛰어올라!"])],
    quest: q("촛불 딸기", "🍓", "촛불 딸기 여섯 개를 모아서 케이크 산 꼭대기로!", "cake", "케이크 꼭대기", items("🍓", [[-13, 4.3, 11], [13.6, 4.9, 11.4], [15.6, 5.1, -8], [-18, 1, -12], [19, 1, 0], [12.2, 5.7, -11.6]]), [line("kkokkal", "포항항! 촛불이 켜졌다! 오늘은 모두의 생일이야!"), line("hotteok", "어흥! 딸기를 안 먹고 참았어. 나 대단하지?"), line("pet", "나눠 먹으니까 더 달콤해! 다음엔 친구들도 데려오자.")]),
  };
}

const MAKE: Record<LandId, () => Stage> = { park, soccer, moon, sea, candy };
const made = new Map<LandId, Stage>();
export function landStage(id: LandId): Stage {
  if (!made.has(id)) made.set(id, MAKE[id]());
  return made.get(id)!;
}

/** 새싹 기차역에서 보이는 여행지 */
export const LANDS: { id: LandId; name: string; emoji: string; tease: string; color: string }[] = [
  { id: "park", name: "놀이 대공원", emoji: "🎡", tease: "미끄럼틀 성과 롤러코스터!", color: "#F783AC" },
  { id: "soccer", name: "통통 축구장", emoji: "⚽", tease: "직접 몰고 뻥!", color: "#51CF66" },
  { id: "candy", name: "말랑 과자 나라", emoji: "🍭", tease: "케이크 산에 올라가자", color: "#FF922B" },
  { id: "sea", name: "바닷속 보물 마을", emoji: "🐠", tease: "거북이를 타고 헤엄쳐", color: "#22B8CF" },
  { id: "moon", name: "달나라 떡방앗간", emoji: "🌙", tease: "높이높이 둥실둥실", color: "#845EF7" },
];
