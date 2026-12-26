/**
 * 학교 한 주: 새싹 초등학교 안을 직접 걸어 다니며 보내는 월~금 다섯 하루.
 * 하루는 네 교시, 교시마다 할 일 하나. 학교 모양은 「처음 학교 가는 길」(stage-campus)을 그대로 쓴다.
 * 주말 동안 같은 반이 된 아기 구름 깜빡이와 함께 지내는 이야기다.
 */
import type { CastId } from "./cast";
import type { PetColor } from "./pet";
import type { Species } from "./species";
import type { Npc, Part, Pick, Quest, Stage, Step, Thing } from "./stage";
import { npcAt } from "./stage-campus";
import * as K from "./stage-kit";
import { landStage } from "./stage-lands";

type Say = { who: CastId | "pet"; text: string };
export type Period = {
  /** 시계(정각·30분만: 1학년이 읽는 시각) */
  time: { hour: number; minute: number };
  title: string;
  emoji: string;
  start: [number, number];
  intro: Say[];
  quest: Quest;
  npcs: Npc[];
  things?: Thing[];
};
export type SchoolDay = {
  id: string;
  day: string;
  title: string;
  emoji: string;
  color: string;
  tease: string;
  /** 하루를 마치고 듣는 말 */
  bye: string;
  heart: string;
  home: string;
  periods: Period[];
};

const say = (who: Say["who"], text: string): Say => ({ who, text });
const step = (to: string, emoji: string, tip: string, who: Say["who"], text: string): Step => ({ to, emoji, tip, who, text });
const pal = (species: Species, color: PetColor) => ({ species, color });
const PALS = [pal("puppy", "lemon"), pal("cat", "mint"), pal("bunny", "sky"), pal("dino", "peach"), pal("bear", "lavender")];
const friends = (list: [emoji: string, x: number, y: number, z: number, text: string][]): Pick[] => list.map(([emoji, x, y, z, text], i) => ({ id: `f${i}`, emoji, x, y: y + 0.6, z, who: PALS[i % PALS.length], say: text }));
const bits = (list: [emoji: string, x: number, y: number, z: number, text?: string][]): Pick[] => list.map(([emoji, x, y, z, text], i) => ({ id: `b${i}`, emoji, x, y: y + 0.6, z, say: text }));
const own = (list: [emoji: string, x: number, z: number, to: string, toName: string, thanks: string][]): Pick[] => list.map(([emoji, x, z, to, toName, thanks], i) => ({ id: `o${i}`, emoji, x, y: 0.7, z, to, toName, thanks }));
const item = (id: string, label: string, emoji: string, x: number, z: number, parts: Part[], line: string, sfx: Thing["sfx"], more: Partial<Thing> = {}): Thing => ({ id, label, emoji, x, z, parts, line, sfx, act: { t: "say" }, tag: true, ...more });
const bin = (c: string): Part[] => [["c", 0, 0.45, 0, 1.5, 0.9, 1.5, c], ["t", 0, 0.9, 0, 1.5, 1.5, 0.8, "#FFFFFF", Math.PI / 2]];

/** 날마다 있는 것: 화장실·세면대·물·가방 고리·칠판 */
const DAILY = (): Thing[] => [
  item("toilet", "화장실", "🚽", -1.9, -32.6, K.toilet(), "휴, 시원하다! 물도 쏴아!", "splash", { solid: { hw: 0.35, hd: 0.5, top: 0.9 }, burst: "💧" }),
  item("wash", "손 씻는 곳", "🫧", 1.9, -32.8, K.sink("#A5D8FF"), "뽀글뽀글! 손가락 사이도 쏙쏙!", "bubble", { solid: { hw: 0.5, hd: 0.4, top: 1 }, burst: "🫧" }),
  item("water", "물 마시는 곳", "🚰", 2.3, -25.6, [["b", 0, 0.6, 0, 0.7, 1.2, 0.6, "#E7F5FF"], ["b", 0, 1.3, -0.1, 0.6, 0.3, 0.4, "#4DABF7"], ["c", 0, 1.1, 0.34, 0.1, 0.2, 0.1, "#868E96"]], "꿀꺽꿀꺽! 아, 시원해.", "splash", { solid: { hw: 0.35, hd: 0.35, top: 1.4 }, stand: [1.5, -24.8], burst: "💦" }),
  item("hook", "가방 고리", "🎒", -4.6, -22.9, [["b", 0, 1.3, -0.3, 2, 0.2, 0.12, "#D9A05B"], ...[-0.7, 0, 0.7].flatMap((x, i): Part[] => [["b", x, 0.85, -0.12, 0.5, 0.7, 0.3, ["#FF6B6B", "#4DABF7", "#51CF66"][i]], ["b", x, 0.75, 0.06, 0.34, 0.3, 0.1, "#FFF3BF"]])], "가방이 대롱대롱! 제자리 쏙!", "zip", { solid: { hw: 1, hd: 0.3, top: 1.4 }, burst: "🎒" }),
  item("board", "칠판 앞", "🖍️", -9.5, -22.7, [["b", 0, 0.08, 0, 3, 0.16, 0.8, "#D9A05B"], ["b", 0.9, 0.24, 0, 0.3, 0.12, 0.2, "#FFFFFF"]], "여기 서니까 우리 반이 다 보여!", "chime", { stand: [-9.5, -22], burst: "🖍️" }),
];
const cloud = (x: number, z: number, line: string, stand?: [number, number]): Thing => item("cloud", "깜빡이", "☁️", x, z, K.cloudy(), line, "bubble", { solid: { hw: 0.8, hd: 0.5, top: 1.8 }, stand, burst: "☁️✨" });

const bori = (...lines: string[]) => npcAt("bori", -7.6, -21.9, lines);
const nuri = npcAt("nuri", -4.4, 2.6, ["허허, 오늘도 신나게 놀았느냐?", "조심히 가거라. 내일 또 보자!"]);
const nabi = npcAt("nabi", 8.6, -22.6, ["냐옹! 오늘 밥도 맛있단다.", "먹을 만큼만 담아 줄게."]);

export const SCHOOL_WEEK: SchoolDay[] = [
  {
    id: "week-mon", day: "월요일", title: "안녕, 우리 반!", emoji: "🎒", color: "#FF922B", tease: "새 친구 깜빡이가 왔어!",
    bye: "처음 만난 월요일, 끝! 내일도 만나자.",
    heart: "아침 준비하고 친구에게 인사하기",
    home: "집에 오면 '가방은 여기!' 자리를 하나 정해 주세요. 학교에서도 똑같이 할 수 있어요.",
    periods: [
      {
        time: { hour: 8, minute: 30 }, title: "아침 시간", emoji: "👟", start: [0, 1],
        intro: [say("ttaeng", "땡그랑! 월요일이야. 오늘은 깜빡이도 같이 학교에 가."), say("pet", "깜빡이가 두근두근한대. 우리가 먼저 보여 주자!")],
        npcs: [bori("안녕하세요! 어서 와요.", "천천히 해도 괜찮아요."), npcAt("tori", 2.2, -9.4, ["깡총! 복도에서는 살살 걸어."])],
        things: [cloud(-1.9, -9.6, "뭉게뭉게! 나도 실내화 신을래!")],
        quest: {
          kind: "steps", name: "아침 준비", emoji: "👟", ask: "먼저 신발장에서 실내화로 갈아신자!", to: "", toName: "", items: [],
          steps: [
            step("shoes", "🩴", "먼저 신발장에서 실내화로 갈아신자!", "pet", "실내화로 쏙! 교실에 가방을 걸러 가자."),
            step("hook", "🎒", "교실로 가서 가방 고리에 가방을 걸자!", "pet", "가방이 대롱대롱! 선생님께 인사할까?"),
            step("npc:0", "🙇", "보리 선생님께 안녕하세요, 인사하자!", "bori", "안녕하세요! 인사해 줘서 고마워요. 자리에 앉아 볼까요?"),
            step("seat", "🪑", "내 자리에 앉아 보자!", "pet", "아침 준비 끝! 폭신하다."),
          ],
          done: [say("bori", "스스로 다 했네요! 이제 수업을 시작해 볼까요?"), say("pet", "봐, 깜빡이 발에도 실내화가 신겨 있어. 여덟 짝이나!")],
        },
      },
      {
        time: { hour: 9, minute: 0 }, title: "1교시 친구 알기", emoji: "👋", start: [-7.7, -13.4],
        intro: [say("bori", "우리 반 친구들을 만나 봐요. 먼저 안녕, 하면 돼요."), say("pet", "넷을 만나서 칠판 앞에 모이자!")],
        npcs: [bori("먼저 인사하면 친구가 웃어요.", "부끄러우면 손만 흔들어도 좋아요.")],
        things: [cloud(-14.2, -14, "뭉게! 나는 비 내리기를 좋아해!", [-12.7, -13.8])],
        quest: {
          kind: "line", name: "친구", emoji: "👋", ask: "교실에서 친구 넷에게 인사하고 칠판 앞에 모이자!", to: "board", toName: "칠판 앞",
          items: friends([["✂️", -14.4, 0, -20.4, "안녕! 나는 종이접기를 좋아해."], ["🦖", -11.2, 0, -13.6, "안녕! 나는 공룡이 좋아. 크앙!"], ["🎨", -4.3, 0, -18.4, "안녕! 나는 그림 그리기가 좋아."], ["🎵", -11.2, 0, -19, "안녕! 나는 노래할래. 랄라라!"]]),
          done: [say("bori", "좋아하는 게 저마다 달라서 더 재미있지요?"), say("pet", "나는 너랑 노는 게 제일 좋아!")],
        },
      },
      {
        time: { hour: 10, minute: 0 }, title: "쉬는 시간", emoji: "🚽", start: [-4.2, -18.4],
        intro: [say("tori", "깡총! 쉬는 시간이야. 화장실부터 다녀오면 편해!"), say("pet", "좋아! 복도 끝까지 살살 걸어가자.")],
        npcs: [bori("수업 중에도 급하면 말해 주세요."), npcAt("tori", -1.8, -21, ["깡총! 화장실은 복도 끝이야.", "안에 누가 있는지 똑똑 두드려 봐."])],
        quest: {
          kind: "steps", name: "쉬는 시간", emoji: "🚽", ask: "복도 끝 화장실에 다녀오자!", to: "", toName: "", items: [],
          steps: [
            step("toilet", "🚽", "복도 끝 화장실에 다녀오자. 똑똑!", "pet", "휴, 편하다! 이제 손을 씻자."),
            step("wash", "🫧", "바로 옆에서 손을 뽀글뽀글 씻자!", "pet", "깨끗해졌다! 물도 한 모금 마실까?"),
            step("water", "🚰", "복도에서 물을 한 모금 마시자!", "pet", "꿀꺽! 종이 울리기 전에 자리로 가자."),
            step("seat", "🪑", "교실로 돌아가 내 자리에 앉자!", "pet", "딱 맞게 돌아왔다!"),
          ],
          done: [say("tori", "깡총! 순서를 아니까 쉬는 시간이 넉넉하지?"), say("ttaeng", "땡! 깜빡이는 물을 너무 마셔서 두 배가 됐어!")],
        },
      },
      {
        time: { hour: 12, minute: 30 }, title: "집에 가는 시간", emoji: "🏠", start: [-7.7, -14],
        intro: [say("bori", "오늘 수업은 여기까지예요. 집에 갈 준비를 해요."), say("pet", "가방, 신발, 인사! 거꾸로 하면 되네?")],
        npcs: [bori("오늘 만나서 정말 반가웠어요."), nuri],
        quest: {
          kind: "steps", name: "하교", emoji: "🏠", ask: "가방 고리에서 가방을 메자!", to: "", toName: "", items: [],
          steps: [
            step("hook", "🎒", "가방 고리에서 가방을 메자!", "pet", "가방 메기 끝! 선생님께 인사하자."),
            step("npc:0", "👋", "보리 선생님께 인사하자. 안녕히 계세요!", "bori", "잘 가요! 내일 또 만나요."),
            step("shoes", "👟", "신발장에서 운동화로 갈아신자!", "pet", "운동화로 쏙! 교문까지 가 보자."),
            step("bell", "🔔", "교문 종을 땡그랑 울리자!", "pet", "땡그랑! 월요일 끝!"),
          ],
          done: [say("nuri", "허허, 첫날을 잘 보냈구나. 얼굴이 환하네!"), say("ttaeng", "땡! 깜빡이가 내일도 오고 싶대. 뭉게뭉게!")],
        },
      },
    ],
  },
  {
    id: "week-tue", day: "화요일", title: "교실에 비가 내려요", emoji: "☔", color: "#4DABF7", tease: "깜빡이가 에취! 어떡하지?",
    bye: "비가 와도 괜찮은 화요일이었어!",
    heart: "곤란할 때 도와달라고 말하기",
    home: "'선생님, 도와주세요' 한마디를 인형 놀이로 번갈아 말해 보세요.",
    periods: [
      {
        time: { hour: 9, minute: 0 }, title: "1교시 물방울 소동", emoji: "💧", start: [-7.7, -13.4],
        intro: [say("ttaeng", "땡! 깜빡이가 재채기를 했어. 에, 에, 에취이!"), say("bori", "어머나, 교실에 물방울이 통통 뛰어다녀요!"), say("pet", "한참 뛰면 지칠 거야. 그때 폭 잡자!")],
        npcs: [bori("바닥이 미끄러우니 살살 걸어요.", "괜찮아요. 닦으면 되지요.")],
        things: [item("bucket", "물통", "🪣", -14, -13.4, bin("#74C0FC"), "퐁당퐁당! 다 모였다.", "splash", { solid: { hw: 0.8, hd: 0.8, top: 1 }, stand: [-12.6, -13.4] }), cloud(-4.4, -13.2, "뭉게… 미안해. 코가 간질간질했어.", [-5.9, -13.2])],
        quest: { kind: "chase", name: "물방울", emoji: "💧", ask: "뛰어다니는 물방울 다섯 개를 잡아 물통에 담자!", to: "bucket", toName: "물통", items: bits([["💧", -11.2, 0, -19.4], ["💧", -4.4, 0, -19], ["💧", -7.7, 0, -17], ["💧", 0, 0, -19], ["💧", 0, 0, -26]]), done: [say("bori", "모두 힘을 모으니 금방 말랐네요. 고마워요!"), say("ttaeng", "땡! 물통에 물고기 구름이 생겼어. 뻐끔!")] },
      },
      {
        time: { hour: 10, minute: 0 }, title: "2교시 뽀송뽀송 배달", emoji: "🧺", start: [0, -13.4],
        intro: [say("popo", "삐약… 물방울을 맞아서 깃털이 축축해."), say("pet", "젖은 친구들에게 필요한 걸 하나씩 가져다주자!")],
        npcs: [npcAt("popo", -11.2, -13.6, ["삐약! 수건이 있으면 좋겠어."]), npcAt("tori", 7.4, -13.6, ["깡총! 양말이 젖어서 발이 시려."]), npcAt("hotteok", 11.4, -26.4, ["어흥! 머리가 물미역이 됐어. 빗이 필요해."])],
        quest: { kind: "carry", name: "배달", emoji: "🧺", ask: "수건, 양말, 빗을 하나씩 들고 친구에게 주자!", to: "", toName: "친구", items: own([["🧦", -10, -29, "npc:1", "토리 선배", "깡총! 발이 뽀송뽀송해! 고마워."], ["🪮", 13.6, -14, "npc:2", "호떡이", "어흥! 빗으니까 멋쟁이가 됐다!"], ["🧣", 1.6, -20, "npc:0", "포포", "삐약! 따뜻해. 네가 와서 좋아!"]]), done: [say("popo", "삐약! 필요하다고 말하니까 네가 와 줬어."), say("hotteok", "어흥! 말 안 했으면 아직도 물미역이었을 거야.")] },
      },
      {
        time: { hour: 11, minute: 0 }, title: "3교시 무릎이 콩!", emoji: "🩹", start: [0, -20],
        intro: [say("hotteok", "어흐응! 미끌해서 무릎을 콩 했어."), say("pet", "괜찮아? 선생님께 말하고 보건실에 가자!")],
        npcs: [bori("말해 줘서 고마워요."), npcAt("hotteok", 1.6, -16.4, ["어흥… 조금 아파.", "네가 옆에 있으니까 덜 아파."])],
        quest: {
          kind: "steps", name: "도움", emoji: "🩹", ask: "호떡이에게 괜찮은지 물어보자!", to: "", toName: "", items: [],
          steps: [
            step("npc:1", "💬", "복도의 호떡이에게 괜찮아? 물어보자!", "hotteok", "어흥, 무릎이 따끔해. 같이 가 줄래?"),
            step("npc:0", "🙋", "교실 선생님께 말하자. 도와주세요!", "bori", "잘 말해 줬어요. 보건실에서 약을 발라요."),
            step("nurse", "🩹", "복도 안쪽 보건실로 가자!", "pet", "반창고 하나 얻었다! 호떡이에게 가자."),
            step("npc:1", "💛", "호떡이에게 반창고를 붙여 주자!", "hotteok", "어흥! 하나도 안 아파! 뛰어, 아니, 걸을래!"),
          ],
          done: [say("hotteok", "어흥! 곰돌이 반창고다! 자랑해야지!"), say("bori", "다치면 언제든 어른에게 말해요. 잘했어요.")],
        },
      },
      {
        time: { hour: 12, minute: 30 }, title: "우산 쓰고 집으로", emoji: "🌂", start: [0, -10],
        intro: [say("ttaeng", "땡! 깜빡이가 웃다가 바깥에도 비를 내렸어!"), say("pet", "친구들을 모아서 교문까지 한 줄로 가자!")],
        npcs: [nuri, npcAt("kkokkal", 2.6, -4, ["포항항! 비 맞은 고깔이 물컵이 됐네!"])],
        things: [cloud(4.4, 1, "뭉게뭉게! 간지러워서 비가 나왔어!")],
        quest: { kind: "line", name: "우산 친구", emoji: "🌂", ask: "우산 쓴 친구 셋과 한 줄로 교문 종까지 가자!", to: "bell", toName: "교문 종", items: friends([["☂️", 10, 0, -9.6, "우산은 앞을 보고 써야 해!"], ["🌂", -12, 0, -9.6, "우산끼리 콩! 히히, 조금 떨어지자."], ["🐸", 14, 0, 0, "물웅덩이다! 첨벙첨벙!"]]), done: [say("nuri", "허허, 우산 기차가 알록달록하구나."), say("ttaeng", "땡그랑! 비가 그치고 무지개가 떴어!")] },
      },
    ],
  },
  {
    id: "week-wed", day: "수요일", title: "운동장이 들썩들썩", emoji: "🏃", color: "#51CF66", tease: "뛰고 폴짝! 밥도 냠냠!",
    bye: "땀 뻘뻘 신나는 수요일이었어!",
    heart: "약속을 지키며 신나게 놀기",
    home: "놀이터에서 '여기까지만!' 하는 선을 아이와 함께 정하고 놀아 보세요.",
    periods: [
      {
        time: { hour: 9, minute: 0 }, title: "1교시 체육 준비", emoji: "🚩", start: [0, 4],
        intro: [say("tori", "깡총! 오늘은 운동장에서 체육을 해."), say("tori", "깃발 다섯 개를 모아 줘. 높은 데도 있어!")],
        npcs: [npcAt("tori", 2.4, -1, ["깡총! 타이어를 밟으면 하늘까지 뛰어!", "통나무는 낮은 것부터 폴짝!"])],
        things: [cloud(6.6, -3.4, "뭉게! 나는 그늘을 만들어 줄게.")],
        quest: { name: "깃발", emoji: "🚩", ask: "운동장에서 깃발 다섯 개를 찾아 토리 선배에게 주자!", to: "npc:0", toName: "토리 선배", items: bits([["🚩", 14.6, 0, -3.6], ["🚩", 8, 0.7, 3.4], ["🚩", -14.8, 0, 6], ["🚩", -11.4, 0.9, 1.2], ["🚩", -6, 0, -4.6]]), done: [say("tori", "깡총! 높은 깃발까지 다 찾았네!"), say("pet", "낮은 데부터 하나씩 밟으니까 올라가졌어.")] },
      },
      {
        time: { hour: 10, minute: 0 }, title: "2교시 콩주머니 잡기", emoji: "🫘", start: [0, 2],
        intro: [say("hotteok", "어흥! 콩주머니가 콩콩 뛰어서 도망간다!"), say("tori", "약속! 앞을 보고 뛰기. 부딪히면 괜찮아? 묻기."), say("pet", "좋아, 잡으러 가자!")],
        npcs: [npcAt("tori", 5, -5.6, ["깡총! 지칠 때까지 기다려도 돼."]), npcAt("hotteok", -4.6, 3.6, ["어흥! 내 꼬리에 하나 붙었는데? 히히."])],
        things: [item("basket", "콩주머니 바구니", "🧺", 0, -4.6, bin("#FFA94D"), "콩콩콩! 모두 쏙 들어갔다!", "bounce", { solid: { hw: 0.8, hd: 0.8, top: 1 } })],
        quest: { kind: "chase", name: "콩주머니", emoji: "🫘", ask: "도망가는 콩주머니 여섯 개를 바구니에 넣자!", to: "basket", toName: "바구니", items: bits([["🫘", 5, 0, 0.4], ["🫘", -5.4, 0, -0.4], ["🫘", 12, 0, -3.6], ["🫘", -14.6, 0, -4], ["🫘", 9, 0, 8.4], ["🫘", -9, 0, 7]]), done: [say("hotteok", "어흥! 헥헥, 콩주머니보다 내가 먼저 지쳤어."), say("tori", "깡총! 약속을 지키니까 아무도 안 다쳤네!")] },
      },
      {
        time: { hour: 11, minute: 0 }, title: "3교시 물 마시러 가자", emoji: "💦", start: [0, -3],
        intro: [say("tori", "깡총! 모두 땀이 뻘뻘이야. 물을 마시러 가자."), say("pet", "뒤로 한 줄! 물 마시는 곳은 복도 안쪽이야.")],
        npcs: [npcAt("tori", 2, -9.6, ["깡총! 새치기 없이 한 명씩!"])],
        quest: { kind: "line", name: "목마른 친구", emoji: "💦", ask: "목마른 친구 넷과 한 줄로 물 마시는 곳에 가자!", to: "water", toName: "물 마시는 곳", items: friends([["🥵", 6, 0, 1, "헥헥, 나도 끼워 줘!"], ["😆", -14.6, 0, -4.6, "더 뛰고 싶지만 물이 먼저야!"], ["🌳", 14, 0, -4.6, "그늘에서 쉬고 있었어."], ["🧢", -6, 0, 1.6, "모자를 쓰니까 덜 더워!"]]), done: [say("tori", "깡총! 기다리는 동안 손뼉 놀이 재밌었지?"), say("ttaeng", "땡! 깜빡이는 물통째로 마셨어. 꿀꺽!")] },
      },
      {
        time: { hour: 12, minute: 0 }, title: "급식 시간", emoji: "🍱", start: [0, -20],
        intro: [say("nabi", "냐옹! 오늘은 카레란다. 냄새가 솔솔."), say("pet", "꼬르륵! 손부터 씻고 가자.")],
        npcs: [nabi, npcAt("hotteok", 13.8, -18.4, ["어흥! 카레는 두 그릇도 거뜬해!"])],
        things: [
          item("eat", "급식 자리", "🥄", 7, -18.9, [["b", 0, 0.98, -1.3, 0.8, 0.06, 0.5, "#A5D8FF"], ["s", 0, 1.03, -1.3, 0.4, 0.14, 0.3, "#FFA94D"]], "냠냠 꼭꼭! 카레가 달콤해.", "nom", { stand: [5.2, -18.4], burst: "🍛" }),
          item("return", "식판 돌려주는 곳", "♻️", 14.4, -14, [["b", 0, 0.5, 0, 1.8, 1, 0.9, "#69DB7C"], ["b", 0, 1.04, 0, 1.3, 0.08, 0.6, "#2B8A3E"]], "식판을 차곡차곡!", "shelf", { solid: { hw: 0.9, hd: 0.45, top: 1.1 }, stand: [12.8, -13.6], burst: "✨" }),
        ],
        quest: {
          kind: "steps", name: "급식", emoji: "🍱", ask: "복도 끝에서 손을 씻자!", to: "", toName: "", items: [],
          steps: [
            step("wash", "🫧", "복도 끝에서 손을 씻자!", "pet", "깨끗! 이제 급식실로 가자."),
            step("lunch", "🍱", "급식 받는 곳에서 식판을 받자!", "pet", "두 손으로 꼭 들고, 살살 걷자."),
            step("eat", "🥄", "빈자리에 앉아 냠냠 먹자!", "pet", "아, 배부르다! 정리하러 가자."),
            step("return", "♻️", "식판을 돌려주는 곳에 놓자!", "pet", "차곡차곡! 급식 끝!"),
          ],
          done: [say("nabi", "냐옹! 처음 먹는 것도 한 입 먹어 봤구나."), say("hotteok", "어흥! 내 수염에 카레 묻은 거 말하지 마!")],
        },
      },
    ],
  },
  {
    id: "week-thu", day: "목요일", title: "글자가 도망갔다!", emoji: "📖", color: "#9775FA", tease: "책에서 ㄱㄴㄷ이 폴짝!",
    bye: "글자랑 친해진 목요일이었어!",
    heart: "글자와 놀고, 앞에서 말해 보기",
    home: "과자 봉지나 간판에서 '나비의 ㄴ'을 함께 찾아보세요. 다 읽지 않아도 괜찮아요.",
    periods: [
      {
        time: { hour: 9, minute: 0 }, title: "1교시 글자 잡기", emoji: "📖", start: [0, -27],
        intro: [say("bori", "깜빡이가 책을 후, 불었더니 글자가 날아갔어요!"), say("pet", "기역이 뛰어간다! 거기 서어!")],
        npcs: [npcAt("bori", 6, -28, ["글자마다 소리가 있어요. 들어 봐요.", "책은 살살 넘겨요."])],
        things: [cloud(14.2, -26, "뭉게! 책장을 넘기려고 했는데…")],
        quest: { kind: "chase", name: "글자", emoji: "🔤", ask: "도망간 글자 다섯을 잡아 책에 돌려주자!", to: "books", toName: "책 꽂는 곳", items: bits([["ㄱ", 7, 0, -26, "기역! 가방의 기역이야."], ["ㄴ", 12, 0, -29.4, "니은! 나비의 니은이야."], ["ㄷ", 0, 0, -22, "디귿! 다람쥐의 디귿이야."], ["ㄹ", 0, 0, -15, "리을! 라면의 리을이야."], ["ㅁ", -8, 0, -28.4, "미음! 문어의 미음이야."]]), done: [say("bori", "글자가 모두 돌아왔어요. 책이 다시 말을 해요!"), say("ttaeng", "땡! 그런데 리을이 거꾸로 꽂혔어. 히히!")] },
      },
      {
        time: { hour: 10, minute: 0 }, title: "2교시 첫 글자 편지", emoji: "💌", start: [0, -14],
        intro: [say("bori", "이름의 첫 소리를 찾아 주는 놀이예요."), say("pet", "포포는 피읖! 토리는 티읕! 가져다주자.")],
        npcs: [npcAt("popo", -11.2, -13.8, ["삐약! 내 이름은 포, 포!"]), npcAt("tori", 1.8, -26.8, ["깡총! 내 이름은 토, 리!"]), nabi, npcAt("hotteok", 8, -9.4, ["어흥! 내 이름은 호, 떡, 이!"])],
        quest: { kind: "carry", name: "첫 글자", emoji: "💌", ask: "글자를 하나씩 들고 이름이 맞는 친구에게 주자!", to: "", toName: "친구", items: own([["ㅍ", 0, -18, "npc:0", "포포", "삐약! 포포의 피읖! 꼭 안아 줄래."], ["ㅌ", -9, -30, "npc:1", "토리 선배", "깡총! 토리의 티읕! 토끼도 티읕!"], ["ㄴ", 7, -13.6, "npc:2", "나비 언니", "냐옹! 나비의 니은! 냄비에도 있지."], ["ㅎ", -13, -9.4, "npc:3", "호떡이", "어흥! 호떡의 히읗! 배고파졌다."]]), done: [say("bori", "이름마다 첫 소리가 숨어 있었네요!"), say("pet", "네 이름은 어떤 소리로 시작해? 말해 봐!")] },
      },
      {
        time: { hour: 11, minute: 0 }, title: "3교시 두근두근 발표", emoji: "🎤", start: [-7.7, -13.4],
        intro: [say("popo", "삐약… 앞에 나가면 다리가 덜덜 떨려."), say("pet", "나도 떨려! 우리 같이 숨을 후우, 해 보자.")],
        npcs: [bori("작은 목소리도 괜찮아요. 다 들려요.", "떨리는 건 자연스러운 거예요."), npcAt("popo", -4.4, -14.2, ["삐약! 후우, 하니까 조금 낫다.", "네가 말하면 내가 손뼉 칠게!"])],
        quest: {
          kind: "steps", name: "발표", emoji: "🎤", ask: "포포랑 같이 숨을 후우, 쉬어 보자!", to: "", toName: "", items: [],
          steps: [
            step("npc:1", "🌬️", "포포랑 같이 숨을 후우, 쉬어 보자!", "popo", "후우… 삐약! 다리가 덜 떨려. 너 먼저 해 볼래?"),
            step("water", "🚰", "물 한 모금 마시고 오자!", "pet", "꿀꺽! 목소리가 반짝반짝해졌어."),
            step("board", "🎤", "칠판 앞에 서서 좋아하는 걸 말해 봐!", "pet", "짝짝짝! 네 말을 모두 들었어!"),
            step("seat", "👏", "자리로 돌아가 포포에게 손뼉을 쳐 주자!", "pet", "짝짝짝! 포포도 해냈다!"),
          ],
          done: [say("popo", "삐약! 떨렸는데, 해 보니까 재밌었어!"), say("ttaeng", "땡! 깜빡이도 발표했어. 뭉게뭉게뭉게. 끝!")],
        },
      },
      {
        time: { hour: 12, minute: 0 }, title: "4교시 숫자 찾기", emoji: "🔢", start: [-7.7, -14],
        intro: [say("bori", "숫자 카드 다섯 장이 학교에 숨었어요."), say("pet", "하나, 둘, 셋… 세면서 찾아보자!")],
        npcs: [bori("순서대로 안 찾아도 괜찮아요.", "손가락으로 세어도 좋아요.")],
        quest: { name: "숫자 카드", emoji: "🔢", ask: "숫자 카드 다섯 장을 찾아 칠판 앞으로 가자!", to: "board", toName: "칠판 앞", items: bits([["1", -14.4, 0, -20.4, "일! 해님은 하나."], ["2", 0, 0, -30, "이! 토끼 귀는 둘."], ["3", 14, 0, -14, "삼! 세발자전거 바퀴는 셋."], ["4", 6, 0, -26, "사! 강아지 다리는 넷."], ["5", -12, 0, -9.4, "오! 손가락은 다섯."]]), done: [say("bori", "하나부터 다섯까지 다 모였어요!"), say("hotteok", "어흥! 내 발가락도 세 줄래? 간지러워!")] },
      },
    ],
  },
  {
    id: "week-fri", day: "금요일", title: "우리 반 잔칫날", emoji: "🎉", color: "#F06595", tease: "꾸미고, 부르고, 같이 치우고!",
    bye: "한 주를 다 보냈어! 우리 반 최고!",
    heart: "함께 준비하고 함께 정리하기",
    home: "저녁상 차리기에서 '숟가락 담당'처럼 작은 일을 하나 맡겨 보세요.",
    periods: [
      {
        time: { hour: 9, minute: 0 }, title: "1교시 교실 꾸미기", emoji: "🎈", start: [0, -9.4],
        intro: [say("bori", "한 주를 잘 보낸 우리 반, 잔치를 열어요!"), say("pet", "꾸밀 것 여섯 개를 찾아오자!")],
        npcs: [bori("어디에 달면 예쁠까요?"), npcAt("kkokkal", 6, -9.4, ["포항항! 내 고깔도 달아도 돼!"])],
        quest: { name: "꾸미기", emoji: "🎈", ask: "꾸밀 것 여섯 개를 찾아 칠판 앞으로 가자!", to: "board", toName: "칠판 앞", items: bits([["🎈", -13, 0, -9.4], ["🎀", 14, 0, -9.4], ["🌸", 7, 0, -27], ["⭐", -9, 0, -29], ["🎏", 6.4, 0, -14], ["🎈", 0, 0, -29.6]]), done: [say("kkokkal", "포항항! 교실이 반짝반짝하네!"), say("ttaeng", "땡! 풍선이 깜빡이를 달고 떠올랐어!")] },
      },
      {
        time: { hour: 10, minute: 0 }, title: "2교시 초대장 배달", emoji: "✉️", start: [-7.7, -14],
        intro: [say("bori", "고마운 분들께 초대장을 드려요."), say("pet", "두 손으로 드리고, 와 주세요! 하자.")],
        npcs: [npcAt("nuri", -4.4, 2.6, ["허허, 날마다 이 길을 지키고 있단다."]), nabi, npcAt("bangah", 8, -28, ["호호, 책을 읽어 주러 왔단다."])],
        quest: { kind: "carry", name: "초대장", emoji: "✉️", ask: "초대장 세 장을 하나씩 전해 드리자!", to: "", toName: "고마운 분", items: own([["✉️", -4.4, -14, "npc:0", "누리 할아버지", "허허! 나를 불러 주다니. 꼭 가마!"], ["💌", 0, -22, "npc:1", "나비 언니", "냐옹! 맛있는 걸 들고 갈게."], ["📩", -9, -28, "npc:2", "방아 할머니", "호호, 떡을 넉넉히 찧어 가마."]]), done: [say("nuri", "허허, 두 손으로 주니 마음이 따뜻하구나."), say("pet", "부르러 가는 것도 잔치 같아!")] },
      },
      {
        time: { hour: 11, minute: 0 }, title: "3교시 잔치 시작!", emoji: "🎉", start: [0, -20],
        intro: [say("kkokkal", "포항항! 잔치 시작! 그런데 친구들은 어디 갔지?"), say("pet", "다섯 친구를 데리고 깜빡이에게 가자!")],
        npcs: [bori("모두 모이면 시작해요!"), npcAt("kkokkal", -4.4, -14.2, ["포항항! 고깔은 많을수록 좋아!"])],
        things: [cloud(-14.2, -14, "뭉게뭉게! 다 모이면 보여 줄 게 있어!", [-12.7, -13.8])],
        quest: { kind: "line", name: "친구", emoji: "🎉", ask: "친구 다섯을 만나 한 줄로 깜빡이에게 가자!", to: "cloud", toName: "깜빡이", items: friends([["🍰", 7, 0, -14, "케이크 냄새 맡고 있었어!"], ["📚", 12, 0, -29.4, "이 책만 읽고 가려고 했지!"], ["🫧", 0, 0, -30, "손 씻고 왔어. 반짝!"], ["🩹", -8, 0, -28.4, "무릎 다 나았어! 봐 봐!"], ["🎺", 10, 0, -9.4, "뿌우우! 노래 연습했어!"]]), done: [say("ttaeng", "땡! 깜빡이가 교실에 무지개를 만들었어!"), say("kkokkal", "포항항! 춤추자! 엉덩이 실룩실룩!"), say("bori", "우리 반이라서 참 좋아요.")] },
      },
      {
        time: { hour: 12, minute: 30 }, title: "같이 치우고 안녕", emoji: "🧹", start: [-7.7, -14],
        intro: [say("bori", "신나게 놀았으니 함께 치워 볼까요?"), say("pet", "같이 하면 금방이야. 시작!")],
        npcs: [bori("한 주 동안 정말 즐거웠어요."), nuri],
        things: [item("trash", "쓰레기통", "🗑️", -14.2, -13.6, bin("#ADB5BD"), "종이는 종이끼리, 쏙!", "shelf", { solid: { hw: 0.8, hd: 0.8, top: 1 }, stand: [-12.7, -13.6], burst: "✨" })],
        quest: {
          kind: "steps", name: "정리", emoji: "🧹", ask: "떨어진 종이를 쓰레기통에 쏙 넣자!", to: "", toName: "", items: [],
          steps: [
            step("trash", "🗑️", "떨어진 종이를 쓰레기통에 쏙 넣자!", "pet", "바닥이 반짝! 책도 꽂으러 가자."),
            step("books", "📚", "읽던 책을 책 꽂는 곳에 꽂자!", "pet", "제자리에 쏙! 선생님께 인사할까?"),
            step("npc:0", "👋", "보리 선생님께 고맙습니다, 인사하자!", "bori", "나도 고마워요! 주말 잘 보내고 만나요."),
            step("bell", "🔔", "교문 종을 울리고 주말로 가자!", "pet", "땡그랑! 한 주 끝!"),
          ],
          done: [say("nuri", "허허, 월요일보다 키가 한 뼘 자란 것 같구나."), say("ttaeng", "땡! 깜빡이가 월요일이 기다려진대. 뭉게뭉게!")],
        },
      },
    ],
  },
];

export const WEEK_BY_ID = new Map(SCHOOL_WEEK.map((d) => [d.id, d]));
export const isWeekId = (id: string | undefined): boolean => Boolean(id && WEEK_BY_ID.has(id));
export const periodKey = (d: SchoolDay, n: number) => `${d.id}-${n + 1}`;
/** 하던 교시(0부터). 이 하루가 아니면 처음부터 */
export function resumePeriod(d: SchoolDay, p: { dayId: string; sceneId: string } | null | undefined): number {
  if (p?.dayId !== d.id) return 0;
  return Math.max(0, d.periods.findIndex((_, n) => periodKey(d, n) === p.sceneId));
}
/** 다음에 해 볼 요일: 하던 하루 → 아직 안 해 본 첫 요일 → 월요일 */
export function nextDayIndex(done: readonly string[], p: { dayId: string } | null | undefined): number {
  const now = SCHOOL_WEEK.findIndex((d) => d.id === p?.dayId);
  return now >= 0 ? now : Math.max(0, SCHOOL_WEEK.findIndex((d) => !done.includes(d.id)));
}

const made = new Map<string, Stage>();
export function periodStage(d: SchoolDay, n: number): Stage {
  const key = periodKey(d, n);
  const hit = made.get(key);
  if (hit) return hit;
  const base = landStage("campus");
  const p = d.periods[n];
  const used = new Set([p.quest.to, ...(p.quest.steps ?? []).map((s) => s.to), ...p.quest.items.map((i) => i.to)]);
  const st: Stage = {
    ...base,
    id: key,
    name: p.title,
    emoji: p.emoji,
    start: p.start,
    hello: p.intro[p.intro.length - 1],
    intro: p.intro,
    npcs: p.npcs,
    // 이름표는 이번 교시에 쓰는 것에만(한꺼번에 다 보이면 어수선하다)
    things: [...base.things, ...DAILY(), ...(p.things ?? [])].map((g) => ({ ...g, tag: used.has(g.id) })),
    quest: p.quest,
  };
  made.set(key, st);
  return st;
}
