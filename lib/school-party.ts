/**
 * 네 주를 마치고 여는 토요일 「무지개 잔치」(docs/STORY-BIBLE.md §13).
 * 구름 깜빡이가 잔칫거리(별·잎·풍선·방울)를 꿀꺽 삼키고 → 딸꾹질로 튕겨 내고 → 주인에게 돌려주고 → 일곱 색 방귀로 무지개를 띄운다.
 */
import { TREE_IDS } from "./life";
import { palmParts } from "./palm-tree";
import { bits, item, own, say, type SchoolDay } from "./school-kit";
import { at, BY_TREE2, bori, DOOR, HALL } from "./school-week2";
import { rack } from "./school-week4";
import type { Npc, Part, Solid, Stage, Thing } from "./stage";

const COLORS = ["#FF6B6B", "#FF922B", "#FFD43B", "#51CF66", "#4DABF7", "#4C6EF5", "#9775FA"];

/** 깜빡이: fat만큼 배가 부르고, dots만큼 삼킨 색이 배에 비친다 */
function puffy(fat: number, dots = 0): Part[] {
  const w = 1.7 + fat * 1.1;
  const h = 1.3 + fat * 0.7;
  const y = 0.45 + h / 2;
  const f = (w * 0.65) / 2;
  return [
    ["s", 0, y, 0, w, h, w * 0.65, "#FFFFFF"], ["s", -w * 0.44, y - 0.1, 0, 1.1, 0.9, 0.9, "#F1F8FF"], ["s", w * 0.44, y - 0.1, 0, 1.1, 0.9, 0.9, "#F1F8FF"], ["s", 0.2, y + h * 0.42, 0, 0.9, 0.8, 0.8, "#FFFFFF"],
    ["s", -0.28, y + h * 0.16, f * 0.93, 0.15, 0.22, 0.1, "#343A40"], ["s", 0.28, y + h * 0.16, f * 0.93, 0.15, 0.22, 0.1, "#343A40"], ["s", -0.54, y + 0.02, f * 0.86, 0.32, 0.2, 0.14, "#FFC9D9"], ["s", 0.54, y + 0.02, f * 0.86, 0.32, 0.2, 0.14, "#FFC9D9"],
    ["s", 0, y + 0.02, f * 0.98, fat ? 0.2 : 0.12, fat ? 0.18 : 0.08, 0.08, "#F783AC"],
    ...COLORS.slice(0, dots).map((c, i): Part => {
      const x = (i - (dots - 1) / 2) * (w / (dots + 2));
      return ["s", x, y - h * 0.24 - (i % 2) * 0.12, f * Math.sqrt(Math.max(0.1, 0.72 - (x / (w / 2)) ** 2)) * 0.98, 0.24, 0.24, 0.12, c];
    }),
  ];
}
/** 학교 위에 걸린 무지개(아래쪽 반은 땅속) */
const RAINBOW: Part[] = COLORS.map((c, i) => ["t", 0, 0, -1.6, 11 - i * 0.62, 11 - i * 0.62, 1, c]);

const cloud = (line: string, parts: Part[], burst: string, sfx: Thing["sfx"] = "bubble"): Thing => item("cloud", "깜빡이", "☁️", 1.4, -4.6, parts, line, sfx, { solid: { hw: 1.2, hd: 0.7, top: 1.8 }, stand: [2.5, -2.2], burst });
const tree = (line: string): Thing => item("palm", "손바닥 나무", "🌳", 6.4, -3.2, palmParts(TREE_IDS.length, { top: true, bloom: true }), line, "rustle", { solid: { hw: 0.55, hd: 0.55, top: 2 }, burst: "🌸✨" });
const up = (n: Npc, float: number): Npc => ({ ...n, float });

/** 잔칫날 풍선 기둥 */
const pole = (x: number, z: number, i: number): Solid => ({
  x, z, r: 0.14, top: 1.9,
  parts: [["c", 0, 0.95, 0, 0.12, 1.9, 0.12, "#FFFFFF"], ["s", -0.26, 2.2, 0, 0.56, 0.66, 0.56, COLORS[i]], ["s", 0.28, 2.3, 0, 0.56, 0.66, 0.56, COLORS[i + 2]], ["s", 0, 2.66, 0.05, 0.56, 0.66, 0.56, COLORS[i + 3]]],
});
const DECKED: Solid[] = [rack(5), pole(-7.8, -2.6, 0), pole(-2.6, 6, 1), pole(4.6, 6.2, 2), pole(9.6, 1, 3)];

export const SCHOOL_PARTY: SchoolDay[] = [
  {
    id: "party-sat", day: "토요일", title: "무지개 잔치", emoji: "🌈", color: "#9775FA", tease: "깜빡이가 잔칫상을 꿀꺽?!",
    bye: "뿌우웅! 무지개 잔치 끝! 배꼽이 빠질 뻔했어!",
    heart: "해낸 것 돌아보기 · 실수도 같이 웃어넘기기",
    home: "저녁에 하나씩 나눠 보세요. 요즘 '처음 해 본 것', '내 손으로 해낸 것', '꺼낸 말', '끝까지 들은 말'. 어른도 하나씩요.",
    periods: [
      {
        time: { hour: 9, minute: 0 }, title: "잔칫상 차리기", emoji: "🍰", start: [0, 0], bgm: "bloom", solids: DECKED,
        intro: [say("ttaeng", "땡그랑! 네 주를 보낸 기념으로 온 학교 잔치야!"), say("bori", "별이랑 잎, 풍선, 방울을 운동장에 모아 주세요."), say("pet", "여섯 개를 모아서 깜빡이에게 맡기자!")],
        npcs: [bori("교실은 제가 꾸밀게요. 색종이는 조심조심."), at("kkokkal", [-5.4, 0.4], "포항항! 나는 웃음 담당이야. 준비 끝!"), at("popo", [-1.6, -4.4], "깜빡이가 입맛을 다시는 것 같은데… 아니겠지?"), at("dahae", BY_TREE2, "나는 양말 장식을 가져왔지! 물론 짝짝이로!")],
        things: [cloud("몽실몽실. 어디서 맛있는 냄새가 나나 봐.", puffy(0), "☁️✨"), tree("나무도 꽃을 달고 잔치에 왔네!")],
        quest: { name: "잔칫거리", emoji: "🎁", ask: "잔칫거리 여섯 개를 모아 깜빡이에게 맡기자!", to: "cloud", toName: "깜빡이", go: "잘 맡아 줘!", items: bits([["⭐", -11.2, 0, -19.4, "반짝! 첫째 주에 처음 받은 별이야."], ["🌿", 0, 0, -18, "내 손으로 해낸 날 돋은 잎이네!"], ["🎈", 0, 0, -26, "꺼낸 말이 든 풍선이다. 둥실!"], ["🔔", 6, 0, -14, "끝까지 들은 말 방울! 딸랑!"], ["🍰", 0, 0, -10, "딸기 케이크! 깜빡이가 침을 꼴깍?"], ["🍭", -8, 0, -9.6, "솜사탕이네. 깜빡이 사촌 아니야?"]]), done: [say("popo", "어? 어어? 깜빡아, 그거 먹는 거 아니야!"), say("ttaeng", "땡! 꿀꺽! 다 삼켰대. 솜사탕인 줄 알았대!"), say("kkokkal", "포항항항! 배가 산만 해졌어! 굴러가겠다!"), say("pet", "깜빡아, 괜찮아? 배에서 방울 소리가 나!")] },
      },
      {
        time: { hour: 10, minute: 0 }, title: "딸꾹! 튀어나온다", emoji: "💫", start: [0, 0], bgm: "playground", solids: DECKED,
        intro: [say("ttaeng", "땡! 깜빡이가 딸꾹질을 해! 다들 머리 조심!"), say("kkokkal", "딸꾹! 하더니 별이 내 고깔을 쏙 벗겨 갔어!"), say("pet", "튀어나온 것들이 통통 도망간다! 잡으러 가자!")],
        npcs: [at("bori", [-1.6, -4.4], "잡은 건 저에게 주세요. 앗, 방울이 콧등에 콩!"), at("kkokkal", [-5.4, 0.4], "포항항! 별아, 내 고깔 돌려줘!"), at("dahae", BY_TREE2, "딸꾹질엔 깜짝 놀래 주기지! 왁! …내가 놀랐네.")],
        things: [cloud("딸꾹! 미안하대. 딸꾹! 그런데 재밌대.", puffy(1, 4), "⭐🌿🎈🔔", "boing"), tree("잎 사이에 솜사탕이 걸렸어!")],
        quest: { kind: "chase", name: "튀어나온 것", emoji: "💫", ask: "통통 도망가는 네 가지를 잡아 보리 선생님께 가자!", to: "npc:0", toName: "보리 선생님", items: bits([["⭐", 0, 0, 2.6, "별 잡았다! 고깔까지 쓰고 있었네!"], ["🌿", -6, 0, -4.6, "잎이 간질간질! 구름 침이 묻었어."], ["🎈", 8, 0, 7.4, "풍선이 '뿌웅' 하고 약 올렸어!"], ["🔔", 4.4, 0, 1.4, "방울이 딸랑딸랑 웃으면서 잡혔어!"]]), done: [say("bori", "네 가지 다 찾았네요. 그런데… 좀 끈적끈적해요."), say("ttaeng", "땡! 구름 침이야. 솜사탕 맛이래!"), say("pet", "으아, 끈적끈적! 닦아서 주인에게 돌려주자.")] },
      },
      {
        time: { hour: 11, minute: 0 }, title: "이건 누구 거게?", emoji: "🎁", start: [0, -14], bgm: "tree", solids: DECKED,
        intro: [say("bori", "반짝반짝 닦아 뒀어요. 하나씩 전해 줄래요?"), say("dahae", "내 잎! 내 잎은 어디 갔어? 양말보다 아끼는 건데!"), say("pet", "하나 들고, 주인에게 가고. 넷 다 돌려주자!")],
        npcs: [at("popo", HALL, "내 별… 처음 '안녕' 한 날에 받은 거야."), at("dahae", [-1.6, -4.4], "내 손으로 양말 신은 날! 그날 돋은 잎이라고!"), at("kongi", [-5.4, 0.4], "있잖아! 풍선에 내 말이 들어 있어! 새면 어떡해?"), at("tori", DOOR, "내 방울은 '신발 끈!' 하고 울린다고. 깡총!")],
        things: [cloud("배가 아직도 빵빵해. 꾸르륵… 꾸르르륵?", puffy(1.3, 7), "🌈❓"), tree("꾸르륵 소리에 꽃잎이 파르르.")],
        quest: { kind: "carry", name: "주인 찾기", emoji: "🎁", ask: "하나씩 들고 주인에게 돌려주자!", to: "", toName: "주인", items: own([["⭐", 0, -18, "npc:0", "포포", "내 별이다! 떨렸지만 인사했던 날이야. 삐약!"], ["🌿", 0, -10, "npc:1", "다해", "내 잎! 이 손으로 해냈지. 어때, 멋진 손이지?"], ["🎈", 5, 0.6, "npc:2", "콩이", "'같이 찾아 주세요!' 봐, 말이 그대로 있어!"], ["🔔", -11.2, -19.4, "npc:3", "토리 선배", "끝까지 들은 방울! 신발 끈도 꽉 묶었지!"]]), done: [say("kongi", "있잖아있잖아! 깜빡이 배는 왜 아직도 빵빵해?"), say("ttaeng", "땡! 색깔이 뱃속에 남았대. 일곱 가지나!"), say("pet", "꾸르르르륵… 이 소리는… 설마?")] },
      },
      {
        time: { hour: 12, minute: 30 }, title: "무지개 방귀", emoji: "🌈", start: [0, 0], bgm: "bloom", solids: DECKED, air: true,
        intro: [say("ttaeng", "땡! 깜빡이가 힘을 준대. 으으으… 뿌우우우웅!"), say("kkokkal", "포항항항! 방귀가 일곱 색깔이야! 우리도 떴어!"), say("pet", "'둥실'로 떠올라서 색깔 방귀를 다 모으자!")],
        npcs: [at("neuti", BY_TREE2, "호호호! 백 년 학교에 방귀 무지개는 처음이구나."), up(at("kkokkal", [-5.4, 0.4], "포항항! 코를 막아도 웃음은 못 막아!"), 1.7), up(at("dahae", [-1.6, -4.4], "내 방귀 아니야! 이번엔 진짜 아니야!"), 1.1), at("bori", [2.2, -9.4], "선생님도… 푸흡! 웃음이 안 멈춰요!")],
        things: [cloud("휴우. 시원하대! 볼이 발그레해졌어.", puffy(0.6, 0), "🌈💨", "toot"), tree("꽃잎이 방귀 바람에 빙글빙글!")],
        quest: { name: "색깔 방귀", emoji: "💨", ask: "하늘에 뜬 일곱 색을 모아 깜빡이에게 가자!", to: "cloud", toName: "깜빡이", go: "무지개 펴기!", items: bits([["🔴", 0, 3, -1, "빨강! 킁킁, 딸기 냄새 방귀네?"], ["🟠", -9.6, 5, -3, "주황은 귤 냄새! 새콤해!"], ["🟡", -7, 4, -10, "노랑! 바나나 냄새가 솔솔."], ["🟢", 7, 5, -10, "초록은 오이 냄새! 아삭?"], ["🔵", 9.4, 3.6, 3, "파랑! 시원한 바다 냄새야."], ["🫐", 4, 4.4, 4.6, "남색은 블루베리 냄새!"], ["🟣", -4, 3.4, 4, "보라! 포도 냄새. 마지막이다!"]]), done: [say("ttaeng", "땡! 마지막 한 방! 하나, 둘, 셋… 뿌우우웅!"), say("neuti", "별, 잎, 풍선, 방울. 다 모이니 무지개가 되는구나."), say("bori", "첫날보다 많이 웃게 됐네요. 저도요!"), say("pet", "어느 학교에 가도 이 무지개는 우리 거야!")] },
      },
    ],
  },
];

/** 교시를 마친 순간: 첫 교시 끝에는 배가 불룩, 마지막 교시 끝에는 학교 위에 무지개 */
export function afterParty(st: Stage, n: number): Stage | undefined {
  const parts = n === 0 ? puffy(1.3, 4) : n === 3 ? [...puffy(0), ...RAINBOW] : null;
  return parts ? { ...st, things: st.things.map((t) => (t.id === "cloud" ? { ...t, parts } : t)) } : undefined;
}
