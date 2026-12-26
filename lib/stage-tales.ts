/**
 * 여섯 나라의 둘째·셋째 이야기. 나라 모양은 그대로 쓰고, 할 일과 만나는 이만 바꾼다.
 * 이야기마다 1학년에 처음 해 보는 일이 하나씩 들어 있다(heart: 아이에게, home: 보호자에게).
 */
import type { CastId } from "./cast";
import { LAND_IDS, landKey, taleId, TALES, type LandId } from "./land-stars";
import type { PetColor } from "./pet";
import type { Species } from "./species";
import type { Npc, Part, Pick, Quest, Stage, Step, Thing } from "./stage";
import { npcAt } from "./stage-campus";
import * as K from "./stage-kit";
import { landStage } from "./stage-lands";

type Say = { who: CastId | "pet"; text: string };
type Tale = {
  title: string;
  emoji: string;
  /** 이 이야기에서 처음 해 보는 일 */
  heart: string;
  /** 집에서 해 볼 만한 한 가지(보호자용) */
  home: string;
  intro: Say[];
  quest: Quest;
  npcs?: Npc[];
  things?: Thing[];
  /** 이 이야기에서는 없는 물건 */
  hide?: string[];
  /** 축구 시합이 없는 이야기 */
  noPitch?: boolean;
};

const say = (who: Say["who"], text: string): Say => ({ who, text });
const pal = (species: Species, color: PetColor) => ({ species, color });
const PALS = [pal("dino", "peach"), pal("puppy", "lemon"), pal("cat", "mint"), pal("bunny", "sky"), pal("bear", "lavender")];
const step = (to: string, emoji: string, tip: string, who: Say["who"], text: string): Step => ({ to, emoji, tip, who, text });
/** 한 줄로 데려갈 친구들: [이모지, x, 발밑 높이, z, 만나면 하는 말] */
const friends = (list: [string, number, number, number, string][]): Pick[] => list.map(([emoji, x, y, z, text], i) => ({ id: `f${i}`, emoji, x, y: y + 0.6, z, who: PALS[i % PALS.length], say: text }));
const run = (emoji: string, list: [number, number][]): Pick[] => list.map(([x, z], i) => ({ id: `r${i}`, emoji, x, y: 0.6, z }));
type Owner = [emoji: string, x: number, y: number, z: number, to: string, toName: string, thanks: string];
const own = (list: Owner[]): Pick[] => list.map(([emoji, x, y, z, to, toName, thanks], i) => ({ id: `o${i}`, emoji, x, y, z, to, toName, thanks }));
const item = (id: string, label: string, emoji: string, x: number, z: number, parts: Part[], line: string, sfx: Thing["sfx"], more: Partial<Thing> = {}): Thing => ({ id, label, emoji, x, z, parts, line, sfx, act: { t: "say" }, tag: true, ...more });
const cloud = (x: number, z: number, line: string): Thing => item("cloud", "아기 구름 깜빡이", "☁️", x, z, K.cloudy(), line, "bubble", { solid: { hw: 0.8, hd: 0.5, top: 1.8 }, burst: "☁️✨" });
const basket = (c: string): Part[] => [["c", 0, 0.45, 0, 1.7, 0.9, 1.7, c], ["t", 0, 0.9, 0, 1.7, 1.7, 0.9, "#FFFFFF", Math.PI / 2]];

export const TALE_LIST: Record<LandId, [Tale, Tale]> = {
  park: [
    {
      title: "우리는 꼬마 기차",
      emoji: "🚃",
      heart: "한 줄로 서서 차례 기다리기",
      home: "놀이터에서 '다음은 네 차례, 그다음은 내 차례' 하고 순서를 말로 짚어 보세요.",
      intro: [say("tori", "깡총! 관람차를 타야 하는데 반 친구들이 흩어졌어."), say("popo", "삐약! 우리가 기차가 되면 어때? 네가 기관사야!"), say("tori", "좋아! 친구를 만나면 뒤로 한 줄. 칙칙폭폭!")],
      quest: {
        kind: "line", name: "친구", emoji: "🚃", ask: "친구 다섯을 만나 한 줄 기차로 관람차까지 가자!", to: "wheel", toName: "관람차",
        items: friends([["🍦", -8.4, 0, 21.6, "아이스크림 구경했어! 칙칙!"], ["🌈", -6.6, 0, -9.6, "무지개 산 뒤에 있었지! 폭폭!"], ["🎪", 5, 0, 12.6, "대포가 궁금했어. 나도 탈래!"], ["🐳", 9.6, 0, -2.4, "고래한테 물 맞았어! 히히!"], ["🏰", -22, 5.6, -16, "성 꼭대기까지 와 줬구나!"]]),
        done: [say("tori", "깡총! 한 줄로 서니까 다섯 명 모두 탔어!"), say("popo", "삐약! 기다리는 동안 노래하니까 금방이었어."), say("ttaeng", "땡그랑! 처음 줄 서 본 별이 떴어!")],
      },
    },
    {
      title: "솜사탕이 도망갔다",
      emoji: "🍥",
      heart: "신나도 안전하게, 같이 웃기",
      home: "뛰어도 되는 곳과 걷는 곳을 아이와 함께 정해 보세요.",
      intro: [say("kkokkal", "포항항! 큰일이야, 솜사탕에 발이 생겼어!"), say("kkokkal", "가까이 가면 데굴데굴 도망간다니까!"), say("tori", "한참 달리면 헥헥 지쳐. 그때 살짝 잡아!")],
      things: [cloud(-3.4, 8, "뭉게? 솜사탕인 줄 알았지? 나는 깜빡이!")],
      quest: {
        kind: "chase", name: "솜사탕", emoji: "🍥", ask: "도망가는 솜사탕 여섯 개를 잡아서 수레로 데려가자!", to: "icecream", toName: "아이스크림 수레",
        items: run("🍥", [[-12, 6], [-3, 3], [12, 4], [10, 19], [-16, 21], [23, -6]]),
        done: [say("kkokkal", "포항항! 다 잡았다! 솜사탕들이 간지럽다고 웃네!"), say("tori", "넘어질 뻔할 때마다 멈췄다 갔구나. 멋져!"), say("ttaeng", "땡그랑! 신나게 달린 별이 떴어!")],
      },
    },
  ],
  soccer: [
    {
      title: "공이 너무 많아!",
      emoji: "🧺",
      heart: "다 쓴 것은 제자리에",
      home: "놀이가 끝나면 '하나만 같이 치우자'로 시작해 보세요.",
      noPitch: true,
      intro: [say("hotteok", "어흥! 공 창고 문을 열었더니 와르르르!"), say("popo", "삐약! 공들이 신나서 막 굴러다녀!"), say("hotteok", "공은 한참 구르면 지쳐. 그때 잡으면 돼!")],
      npcs: [npcAt("popo", -13.6, 8.6, ["삐약! 공이 내 배를 통통 쳤어!"]), npcAt("hotteok", 11, -7, ["어흥! 큰일 났다. 히히, 근데 웃겨."])],
      things: [item("ballbox", "공 바구니", "🧺", -6, -10.9, basket("#4DABF7"), "공들아, 여기가 너희 집이야!", "bounce", { solid: { hw: 0.9, hd: 0.8, top: 1 } })],
      quest: {
        kind: "chase", name: "공", emoji: "⚽", ask: "굴러다니는 공 일곱 개를 잡아서 바구니에 넣자!", to: "ballbox", toName: "공 바구니",
        items: run("⚽", [[-4, 4], [3, -3], [9, 5], [13, -2], [-11, -5], [0, 8], [6, 0]]),
        done: [say("hotteok", "어흥! 창고가 반짝반짝! 내일도 바로 놀 수 있겠다."), say("popo", "삐약! 치우기도 놀이 같았어."), say("ttaeng", "땡그랑! 처음 정리해 본 별이 떴어!")],
      },
    },
    {
      title: "모두의 응원",
      emoji: "📣",
      heart: "친구에게 무엇이 필요한지 듣기",
      home: "'뭐가 필요해?' 하고 먼저 묻는 말을 집에서도 써 보세요.",
      noPitch: true,
      intro: [say("popo", "삐약… 오늘 응원하는 날인데 준비물이 다 섞였어."), say("hotteok", "어흥, 내 장갑이 없으면 손이 허전해!"), say("popo", "누구 것인지 보고 하나씩 가져다주자!")],
      npcs: [npcAt("popo", -13.6, 8.6, ["삐약! 나는 나팔을 불고 싶어."]), npcAt("hotteok", 14, 0, ["어흥! 나는 문지기 장갑이 필요해."]), npcAt("nuri", 0, -9.6, ["허허, 햇볕이 따뜻하구나. 모자가 어디 갔을꼬."]), npcAt("tori", 11, 8.6, ["깡총! 뛰었더니 목이 말라. 물이 필요해."])],
      quest: {
        kind: "carry", name: "준비물", emoji: "📣", ask: "준비물 네 개를 하나씩 들고, 필요한 친구에게 주자!", to: "", toName: "친구",
        items: own([["🎺", 8, 0.7, -8, "npc:0", "포포", "삐약! 내 나팔이다! 뿌우우!"], ["🧤", -8, 0.7, 3, "npc:1", "호떡이", "어흥! 손이 든든해! 고마워!"], ["👒", 5, 0.7, 5, "npc:2", "누리 할아버지", "허허, 고맙구나. 그늘이 생겼네."], ["🥤", -14, 0.7, -6, "npc:3", "토리 선배", "꿀꺽꿀꺽! 살았다! 고마워!"]]),
        done: [say("popo", "삐약! 모두 모였어! 다 같이 이겨라, 이겨라!"), say("hotteok", "어흥! 네가 물어봐 줘서 좋았어."), say("ttaeng", "땡그랑! 처음 도와준 별이 떴어!")],
      },
    },
  ],
  candy: [
    {
      title: "길 잃은 젤리 아기들",
      emoji: "🍬",
      heart: "길을 잃으면 그 자리에서 도움 청하기",
      home: "'길을 잃으면 멈추고, 가까운 어른에게 말하기'를 놀이처럼 연습해 보세요.",
      intro: [say("hotteok", "어흥! 젤리 곰 아줌마가 울먹울먹하셔."), say("kkokkal", "젤리 아기들이 소풍 갔다가 길을 잃었대!"), say("hotteok", "아기들은 그 자리에 가만히 있대. 똑똑하지?")],
      quest: {
        kind: "line", name: "젤리 아기", emoji: "🍬", ask: "젤리 아기 다섯을 찾아 젤리 곰 아줌마께 데려다주자!", to: "gummy", toName: "젤리 곰 아줌마",
        items: friends([["🍓", -17, 0, 13, "멈춰서 기다렸어. 와 줘서 고마워!"], ["🍊", 18, 0, 8, "도와주세요! 하고 크게 말했어!"], ["🍋", -18, 0, -4, "무서웠는데 노래를 불렀어."], ["🍇", 17, 0, -13, "반짝이 옷이라 잘 보였지?"], ["🍏", 0, 1.3, -6, "케이크 위에서 손 흔들었어!"]]),
        done: [say("hotteok", "어흥! 다섯 아기가 모두 돌아왔어! 아줌마가 웃는다!"), say("kkokkal", "포항항! 멈춰서 기다린 덕분에 금방 찾았네."), say("ttaeng", "땡그랑! 도움을 청한 별이 떴어!")],
      },
    },
    {
      title: "달콤 급식 시간",
      emoji: "🍽️",
      heart: "급식 먹는 차례 익히기",
      home: "저녁을 식판에 담아 한 번 먹어 보세요. '조금만 주세요'도 함께요.",
      intro: [say("nabi", "냐옹! 과자 나라에도 급식 시간이 있단다."), say("hotteok", "어흥! 배고파앙! 바로 먹으면 안 돼?"), say("nabi", "손 씻고, 식판 들고, 차례차례! 같이 해 보자.")],
      npcs: [npcAt("nabi", -8.6, -3.4, ["냐옹! 싫어하는 건 조금만 달라고 해도 돼."]), npcAt("hotteok", 3, 10.6, ["어흥! 젤리로 손 씻으면 끈적끈적해."]), npcAt("kkokkal", 9.4, -7.4, ["포항항! 내 옆자리 비었어!"])],
      things: [
        item("wash", "방울 손 씻기", "🫧", -3, 9, [["c", 0, 0.5, 0, 1.4, 1, 1.4, "#74C0FC"], ["c", 0, 1, 0, 1.2, 0.1, 1.2, "*#D0EBFF"], ["t", 0, 1.5, -0.4, 0.7, 0.7, 0.8, "#ADB5BD"]], "뽀글뽀글, 손가락 사이도 쏙쏙!", "bubble", { solid: { hw: 0.7, hd: 0.7, top: 1.1 }, burst: "🫧" }),
        item("tray", "식판 탑", "🍽️", -17, 8, [["b", 0, 0.45, 0, 1.6, 0.9, 1, "#FFC078"], ...[0, 1, 2, 3].map((i): Part => ["b", 0, 1 + i * 0.12, 0, 1.2, 0.08, 0.8, i % 2 ? "#FFFFFF" : "#A5D8FF"])], "식판은 두 손으로 꼭!", "click", { solid: { hw: 0.8, hd: 0.5, top: 1.4 }, burst: "🍽️" }),
        item("table", "급식 자리", "🪑", 6, -4.2, [...K.roundTable(0.9, 0.9, "#FFD8A8")], "냠냠 꼭꼭! 천천히 먹자.", "nom", { solid: { hw: 0.7, hd: 0.7, top: 0.95 }, stand: [6, -2.6], burst: "🍪🍓" }),
        item("return", "식판 돌려주는 곳", "♻️", 18, 9, [["b", 0, 0.5, 0, 2, 1, 1, "#69DB7C"], ["b", 0, 1.04, 0, 1.4, 0.08, 0.6, "#2B8A3E"]], "남은 건 여기에, 식판은 차곡차곡!", "shelf", { solid: { hw: 1, hd: 0.5, top: 1.1 }, burst: "✨" }),
      ],
      quest: {
        kind: "steps", name: "급식", emoji: "🍽️", ask: "먼저 방울 샘에서 손을 씻자!", to: "", toName: "", items: [],
        steps: [
          step("wash", "🫧", "먼저 방울 샘에서 손을 씻자!", "pet", "보글보글 깨끗! 이제 식판을 들자."),
          step("tray", "🍽️", "식판 탑에서 식판을 두 손으로 들자!", "pet", "두 손으로 꼭! 나비 언니께 가 보자."),
          step("npc:0", "🙏", "나비 언니께 말해 보자. 조금만 주세요!", "nabi", "냐옹! 잘 말해 줬어. 먹을 만큼만 담았단다."),
          step("table", "🥄", "급식 자리로 가서 냠냠 먹자!", "pet", "냠냠 꼭꼭! 다 먹었으니 정리하러 가자."),
          step("return", "♻️", "식판을 돌려주는 곳에 가져다 놓자!", "pet", "차곡차곡! 급식 끝!"),
        ],
        done: [say("nabi", "냐옹! 처음부터 끝까지 네가 해냈구나!"), say("hotteok", "어흥! 차례를 아니까 급식이 하나도 안 떨려."), say("ttaeng", "땡그랑! 처음 급식 별이 떴어!")],
      },
    },
  ],
  sea: [
    {
      title: "꼬마 물고기 유치원",
      emoji: "🐟",
      heart: "선생님 뒤를 잘 따라가기",
      home: "나들이 갈 때 '앞사람 보고 걷기' 놀이를 해 보세요.",
      intro: [say("nabi", "냐옹! 거북이 버스가 떠날 시간이야."), say("popo", "삐약보글! 그런데 꼬마 물고기들이 구경하느라 흩어졌어."), say("nabi", "네가 앞장서면 졸졸 따라올 거야!")],
      quest: {
        kind: "line", name: "꼬마 물고기", emoji: "🐠", ask: "꼬마 물고기 여섯 마리를 데리고 거북이 버스로 가자!", to: "turtle", toName: "거북이 버스",
        items: [["🐠", 10, 1, -2], ["🐟", 15, 1, 8], ["🐡", -17, 1, 1], ["🐠", 8, 3.4, -8.4], ["🐟", -7, 1, -8], ["🐡", 4, 1, -13]].map(([emoji, x, y, z], i) => ({ id: `s${i}`, emoji: emoji as string, x: x as number, y: y as number, z: z as number, say: ["같이 가자, 뻐끔!", "산호 구경하느라 깜빡했어!", "나는 놀라면 동그래져. 뿅!", "보물 구경했어, 뻐끔!", "선생님 뒤에 꼭 붙을게!", "뻐끔뻐끔, 출발!"][i] })),
        done: [say("nabi", "냐옹! 여섯 마리 모두 버스에 탔어!"), say("popo", "삐약보글! 앞사람을 보고 가니까 안 헤매네."), say("ttaeng", "땡그랑! 앞장서 본 별이 떴어!")],
      },
    },
    {
      title: "문어 선생님의 심부름",
      emoji: "🐙",
      heart: "심부름 듣고 전해 주기",
      home: "'할머니께 이것 좀 전해 줄래?' 같은 작은 심부름을 부탁해 보세요.",
      intro: [say("popo", "삐약보글! 문어 선생님은 손이 여덟 개인데도 바쁘대."), say("nabi", "물건 네 개를 주인에게 전해 달라고 하셔."), say("popo", "하나씩 들고 가자. 잊어버리면 다시 물어봐도 돼!")],
      quest: {
        kind: "carry", name: "심부름", emoji: "📦", ask: "물건 네 개를 하나씩 들고 주인에게 전해 주자!", to: "", toName: "주인",
        items: own([["👑", 14, 1, 8, "shell", "조개 여왕님", "여왕님 머리에 딱! 여왕님이 방긋 웃으셔!"], ["🥁", -17, 1, 3, "octopus", "문어 악단", "둥둥둥! 문어 악단이 신났어!"], ["🥄", 8, 1, -13, "npc:0", "나비 언니", "냐옹! 내 국자! 미역국을 끓여야지."], ["🧣", 13, 1, -5, "npc:1", "포포", "삐약보글! 목도리를 하니 따뜻해!"]]),
        done: [say("nabi", "냐옹! 네 개 모두 주인을 찾았어!"), say("popo", "삐약! 다시 물어보니까 하나도 안 어려웠지?"), say("ttaeng", "땡그랑! 처음 심부름 별이 떴어!")],
      },
    },
  ],
  moon: [
    {
      title: "잠 안 자는 별들",
      emoji: "🌟",
      heart: "신나는 마음을 살살 가라앉히기",
      home: "자기 전 10분은 불을 낮추고 조용한 놀이로 바꿔 보세요.",
      intro: [say("bangah", "호호, 아기별들이 잠을 안 자고 뛰어다니는구나."), say("ttaeng", "땡! 살금살금 가서 별 침대에 데려다주자!"), say("bangah", "한참 뛰면 하품을 한단다. 그때 폭 안아 주렴.")],
      things: [item("starbed", "별 침대", "🛌", -9, 4, K.bed("#B197FC"), "토닥토닥, 잘 자렴 아기별들아.", "chime", { solid: { hw: 1, hd: 1.5, top: 0.9 }, stand: [-9, 6.6], burst: "💤⭐" }), cloud(12.5, 4.6, "뭉게… 나도 졸려. 하아암.")],
      quest: {
        kind: "chase", name: "아기별", emoji: "🌟", ask: "뛰어다니는 아기별 여섯을 안아서 별 침대로 가자!", to: "starbed", toName: "별 침대",
        items: run("🌟", [[5, 10], [-6, 11], [10, 0], [-14, -3], [7, -5], [16, 6]]),
        done: [say("bangah", "호호, 모두 새근새근 잠들었구나."), say("ttaeng", "땡… 나도 졸려… 하암."), say("ttaeng", "땡그랑! 일찍 잠든 별이 떴어!")],
      },
    },
    {
      title: "내일을 준비하는 밤",
      emoji: "🌙",
      heart: "자기 전에 내일 준비하기",
      home: "가방 챙기기, 양치, 잠옷, 알람을 그림으로 그려 붙여 두면 아이가 스스로 따라 해요.",
      intro: [say("bangah", "내일은 달나라 학교에 처음 가는 날이란다."), say("ttaeng", "땡! 두근두근해서 잠이 안 올 것 같아."), say("bangah", "미리 준비해 두면 마음이 편해지지. 같이 해 볼까?")],
      things: [
        item("bag", "책가방 챙기기", "🎒", -7, 9, [["b", 0, 0.7, 0, 1.3, 1.4, 0.7, "#FF6B6B"], ["b", 0, 0.5, 0.4, 0.9, 0.6, 0.2, "#FFD43B"], ["t", 0, 1.45, 0, 0.5, 0.5, 0.6, "#C92A2A"]], "공책, 필통, 물통! 지퍼 쭈욱!", "zip", { solid: { hw: 0.7, hd: 0.5, top: 1.4 }, burst: "✏️📒" }),
        item("brush", "별빛 양치", "🪥", 7, 10, K.sink("#D0BFFF"), "윗니 아랫니, 치카치카!", "bubble", { solid: { hw: 0.5, hd: 0.4, top: 1 }, burst: "🫧" }),
        item("closet", "내일 입을 옷", "👕", 14, 3, K.wardrobe(), "내일은 이 옷! 잠옷으로 쏙 갈아입자.", "rustle", { solid: { hw: 1, hd: 0.5, top: 2.6 }, burst: "👕🧦" }),
        item("alarm", "꼬꼬 알람 시계", "⏰", 8, -4, [["c", 0, 0.8, 0, 1.4, 0.4, 1.4, "#FF8787", Math.PI / 2], ["c", 0, 0.8, 0.12, 1.1, 0.3, 1.1, "#FFFFFF", Math.PI / 2], ["b", 0, 1, 0.3, 0.09, 0.4, 0.05, "#343A40"], ["b", 0.14, 0.8, 0.3, 0.3, 0.09, 0.05, "#343A40"], ["s", -0.45, 1.5, 0, 0.44, 0.4, 0.44, "#FFD43B"], ["s", 0.45, 1.5, 0, 0.44, 0.4, 0.44, "#FFD43B"]], "내일 아침에 꼬끼오! 맞춰 놨어.", "bell", { solid: { hw: 0.7, hd: 0.3, top: 1.6 }, burst: "⏰" }),
        item("sleep", "폭신 달 침대", "🛏️", -9, 3.4, K.bed("#74C0FC"), "포근해… 잘 자, 내일 만나!", "chime", { solid: { hw: 1, hd: 1.5, top: 0.9 }, stand: [-7.2, 4], act: { t: "sit", at: [-9, 0.85, 3.8], sleep: true }, burst: "💤" }),
      ],
      quest: {
        kind: "steps", name: "준비", emoji: "🌙", ask: "먼저 책가방을 챙기자!", to: "", toName: "", items: [],
        steps: [
          step("bag", "🎒", "먼저 책가방을 챙기자!", "pet", "다 넣었다! 이제 별빛 샘에서 양치하자."),
          step("brush", "🪥", "별빛 샘에서 치카치카 양치하자!", "pet", "반짝반짝! 내일 입을 옷을 골라 볼까?"),
          step("closet", "👕", "내일 입을 옷을 꺼내 두자!", "pet", "이 옷이 좋아! 알람도 맞춰야지."),
          step("alarm", "⏰", "꼬꼬 알람 시계를 맞추자!", "pet", "꼬끼오 준비 끝! 이제 침대로 폭!"),
          step("sleep", "🛏️", "폭신한 달 침대에 누워 보자!", "pet", "준비를 다 하니까 마음이 편해…"),
        ],
        done: [say("bangah", "호호, 네 손으로 내일을 다 준비했구나."), say("ttaeng", "땡… 두근두근이 포근포근으로 바뀌었어."), say("ttaeng", "땡그랑! 내일을 준비한 별이 떴어!")],
      },
    },
  ],
  campus: [
    {
      title: "밥 먹으러 가는 한 줄 기차",
      emoji: "🍱",
      heart: "학교 안 곳곳을 알고 친구와 함께 가기",
      home: "예비 소집일에 화장실, 보건실, 급식실을 아이와 한 번씩 들러 보세요.",
      intro: [say("bori", "곧 점심시간이에요. 그런데 다섯 친구가 안 보여요."), say("pet", "학교 여기저기에 있나 봐. 우리가 찾아오자!"), say("bori", "고마워요. 뒤로 한 줄, 걸어서 오면 돼요.")],
      npcs: [npcAt("bori", -4.6, -13.6, ["책방, 보건실, 운동장도 살펴봐요.", "복도는 살살 걸어요."]), npcAt("nabi", 8, -23.1, ["냐옹! 따끈따끈한 밥이 기다려!"])],
      quest: {
        kind: "line", name: "반 친구", emoji: "🍱", ask: "반 친구 다섯을 찾아서 급식 받는 곳까지 한 줄로 가자!", to: "lunch", toName: "급식 받는 곳",
        items: friends([["📖", 11.4, 0, -30, "책 속에 푹 빠져 있었어!"], ["🩹", -10, 0, -29, "무릎에 반창고 붙였어. 이제 괜찮아!"], ["🛝", -9.6, 1.9, -1.6, "전망대에서 구름을 보고 있었어!"], ["🌷", 13, 0, 8.6, "꽃에 인사하고 있었어!"], ["🧦", 12.6, 0, -9.4, "양말을 고쳐 신느라 늦었어!"]]),
        done: [say("nabi", "냐옹! 다섯 명 다 왔구나! 차례차례 받아 가렴."), say("bori", "책방도 보건실도 이제 어디인지 알겠지요?"), say("ttaeng", "땡그랑! 학교를 탐험한 별이 떴어!")],
      },
    },
    {
      title: "깜빡이의 첫날",
      emoji: "☁️",
      heart: "처음 온 친구를 맞아 주기",
      home: "'처음엔 누구나 낯설어' 하고 부모님의 첫날 이야기를 들려주세요.",
      intro: [say("ttaeng", "땡! 별을 흩어 놓은 깜빡이가 교문 앞에 왔어."), say("ttaeng", "학교에 처음 가려니 떨려서 하품이 나왔대."), say("pet", "그랬구나! 떨어뜨린 물건을 제자리에 놓아 주자.")],
      things: [cloud(-6.6, 4.6, "뭉게뭉게… 나도 같이 가도 돼?")],
      quest: {
        kind: "carry", name: "깜빡이 물건", emoji: "🎒", ask: "깜빡이 물건 다섯 개를 하나씩 제자리에 놓아 주자!", to: "", toName: "제자리",
        items: own([["🩴", 6.6, 0.7, 1, "shoes", "신발장", "실내화 쏙! 깜빡이 자리가 생겼어."], ["☂️", 10, 0.7, 7.8, "umbrella", "우산 꽂이", "우산도 톡톡 털어서 쏙!"], ["✏️", 0, 0.7, -14, "seat", "교실 책상", "필통은 책상 위에! 내 짝꿍 자리야."], ["📗", -11, 0.7, -27, "books", "책 꽂는 곳", "책은 책방에! 다음에 같이 읽자."], ["🥄", 0, 0.7, -29, "lunch", "급식 받는 곳", "숟가락도 준비 끝! 같이 밥 먹자."]]),
        done: [say("bori", "깜빡이도 우리 반이에요. 만나서 반가워요!"), say("ttaeng", "땡! 뭉게뭉게는 '고마워, 같이 가자'라는 뜻이야."), say("ttaeng", "땡그랑! 새 친구를 맞이한 별이 떴어!")],
      },
    },
  ],
};

/** 첫 편(나라 소개)의 이름과 마음 */
export const FIRST: Record<LandId, { title: string; emoji: string; heart: string; home: string }> = {
  campus: { title: "처음 걷는 등굣길", emoji: "🎒", heart: "집에서 내 자리까지 걸어 보기", home: "입학 전에 등굣길을 아이가 앞장서서 걸어 보게 해 주세요." },
  park: { title: "불꽃놀이 풍선", emoji: "🎈", heart: "높은 곳도 한 걸음씩", home: "'어디까지 해 볼까?' 하고 아이가 스스로 정하게 해 주세요." },
  soccer: { title: "문지기 호떡이", emoji: "⚽", heart: "막혀도 웃으며 다시 해 보기", home: "안 됐을 때 '다시 해 볼까?' 한마디면 충분해요." },
  candy: { title: "생일 케이크 산", emoji: "🎂", heart: "참았다가 나눠 먹기", home: "간식을 아이가 직접 나누어 담게 해 보세요." },
  sea: { title: "조개 여왕님의 진주", emoji: "🔮", heart: "낯선 곳에서 용기 내 보기", home: "새로운 곳에 갈 때 무엇이 궁금한지 먼저 물어봐 주세요." },
  moon: { title: "별떡 만들기", emoji: "🍡", heart: "여럿이 함께 만들기", home: "요리할 때 아이에게 한 가지 일을 맡겨 보세요." },
};

export const taleInfo = (id: LandId, n: number) => (n ? TALE_LIST[id][n - 1] : FIRST[id]);

/** 최근에 마친 이야기부터(보호자 화면) */
export const talesFinished = (seen: readonly string[]) =>
  LAND_IDS.flatMap((id) => Array.from({ length: TALES }, (_, n) => ({ ...taleInfo(id, n), key: landKey(taleId(id, n)) })))
    .filter((t) => seen.includes(t.key))
    .sort((a, b) => seen.lastIndexOf(b.key) - seen.lastIndexOf(a.key));

const made = new Map<string, Stage>();
/** 나라 id의 n번째 이야기(0부터) */
export function taleStage(id: LandId, n: number): Stage {
  const base = landStage(id);
  if (!n) return base;
  const key = taleId(id, n);
  const hit = made.get(key);
  if (hit) return hit;
  const t = TALE_LIST[id][n - 1];
  const st: Stage = {
    ...base,
    id: key,
    hello: t.intro[t.intro.length - 1],
    intro: t.intro,
    npcs: t.npcs ?? base.npcs,
    things: [...base.things.filter((g) => !t.hide?.includes(g.id)), ...(t.things ?? [])],
    pitch: t.noPitch ? undefined : base.pitch,
    quest: t.quest,
  };
  made.set(key, st);
  return st;
}
