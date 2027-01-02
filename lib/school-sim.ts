/**
 * 1학년의 하루 시뮬레이션: 등교 → 교실 수업 → 특별실 → 급식 → 돌봄교실 → 방과후 → 간식·정리 → 어른과 함께 집으로.
 * 층(1~3)을 계단으로 오가며 스스로 찾아간다. 시각은 이야기일 뿐 시간 제한이 아니고, 길을 벗어나 아무 방에나 들어가 놀아도 된다.
 * 학교마다 시간과 순서가 다르다는 말은 보호자 안내에 적는다.
 */
import type { CastId } from "./cast";
import { say, type Say } from "./school-kit";
import { floorStage, roomOf, sideOf, stairsId, type FloorNo, type Side, type Start } from "./school-house";
import type { Npc, Part, Stage, Step, Thing } from "./stage";

/** to는 물건 id 또는 "npc:누구" */
export type SimStep = Step & { f: FloorNo };
export type Gag = { f: FloorNo; x: number; z: number; line: string; stand?: [number, number] };
export type Phase = {
  time: { hour: number; minute: number };
  title: string;
  emoji: string;
  intro: Say[];
  steps: SimStep[];
  done: Say[];
  /** 이 시간에만 여기 있는 이(원래 자리의 같은 이는 잠시 자리를 비운다) */
  npcs?: { f: FloorNo; n: Npc }[];
  gag?: Gag;
};
export type ClubId = "cook" | "art" | "gym" | "pc" | "board";
export type SimDay = {
  id: string;
  title: string;
  emoji: string;
  color: string;
  tease: string;
  /** 하루 종일 따라다니며 점점 커지는 말썽꾸러기 */
  imp: { name: string; emoji: string };
  /** "club"은 방과후 교실 고르는 자리 */
  phases: (Phase | "club")[];
  bye: string;
  home: string;
};

const go = (f: FloorNo, to: string, emoji: string, tip: string, who: Say["who"], text: string, play?: Step["play"]): SimStep => ({ f, to, emoji, tip, who, text, ...(play ? { play } : {}) });
const at = (f: FloorNo, who: CastId, x: number, z: number, ...lines: string[]): { f: FloorNo; n: Npc } => ({ f, n: { who, x, z, lines } });
const T = (hour: number, minute = 0) => ({ hour, minute });

/* ---------- 방과후 교실 다섯(하루에 셋씩) ---------- */

export const CLUBS: { id: ClubId; name: string; emoji: string; text: string; color: string }[] = [
  { id: "cook", name: "꼬마 요리 교실", emoji: "🍙", text: "주먹밥이 점점 커진대!", color: "from-amber-300 to-orange-400 [--chunky:#d9771c]" },
  { id: "art", name: "물감 교실", emoji: "🎨", text: "다해랑 마음껏 철퍽!", color: "from-pink-400 to-rose-500 [--chunky:#c2255c]" },
  { id: "gym", name: "통통 체육 교실", emoji: "🤸", text: "강당 천장까지 슈웅!", color: "from-sky-400 to-blue-500 [--chunky:#1c5fb8]" },
  { id: "pc", name: "딸깍 컴퓨터 교실", emoji: "💻", text: "화면에서 고양이가 튀어나와!", color: "from-violet-400 to-indigo-500 [--chunky:#4c3bb0]" },
  { id: "board", name: "통통 알까기 교실", emoji: "⚫", text: "돌을 쓱 밀어 판 밖으로 통!", color: "from-lime-400 to-green-600 [--chunky:#2b8a3e]" },
];
const TODAY: Record<string, ClubId[]> = { "sim-science": ["cook", "art", "gym"], "sim-art": ["board", "pc", "gym"], "sim-music": ["pc", "board", "cook"] };
/** 요일마다 열리는 교실이 다르다 */
export const clubsOf = (day: SimDay) => TODAY[day.id].map((id) => CLUBS.find((c) => c.id === id)!);
const CLUB_PHASE: Record<ClubId, Phase> = {
  pc: {
    time: T(3), title: "방과후 컴퓨터 교실", emoji: "💻",
    intro: [say("tori", "깡총! 컴퓨터실은 2층 맨 끝이야. 내가 먼저 가 있을게!"), say("pet", "딸깍딸깍! 나도 눌러 볼래!")],
    steps: [
      go(2, "npc:tori", "🙋", "2층 컴퓨터실에서 토리에게 나 왔어, 말하자!", "tori", "깡총, 어서 와! 마우스는 달걀 쥐듯 살살 잡아."),
      go(2, "pc", "💻", "그림 컴퓨터를 딸깍 눌러 보자!", "pet", "으악! 고양이가 화면 밖으로 뛰쳐나왔어!"),
      go(2, "keys", "⌨️", "통통 글자판 위에서 콩콩! 고양이 이름을 써 주자.", "tori", "깡총! 네 발자국이 글자가 됐어. 뿡뿡이라고!"),
      go(2, "pc", "🐱", "고양이를 다시 화면 속으로 데려다주자. 딸깍!", "tori", "야옹, 안녕! 컴퓨터를 끌 때도 인사하면 좋지."),
    ],
    done: [say("tori", "깡총! 오늘 그림은 내가 저장해 둘게."), say("pet", "끝나면 다시 3층 돌봄교실로 가면 돼.")],
  },
  board: {
    time: T(3), title: "방과후 알까기 교실", emoji: "⚫",
    intro: [say("nuri", "허허, 3층 놀이방에서 기다리마. 오늘은 알까기란다."), say("pet", "알을 까? 병아리가 나오는 거야?")],
    steps: [
      go(3, "npc:nuri", "🙋", "3층 놀이방에서 누리 할아버지께 저 왔어요, 말하자!", "nuri", "허허, 잘 왔다. 이름표에 동그라미를 쳐 두었단다."),
      go(3, "baduk", "⚫", "알까기 탁자에서 돌을 쓱 밀어 통 튕기자!", "nuri", "허허허! 내 수염까지 돌이 날아왔구나!", "flick"),
      go(3, "top", "🌀", "거인 팽이를 휙 돌려 보자!", "pet", "어질어질… 팽이는 섰는데 내가 돌아!"),
    ],
    done: [say("nuri", "허허, 흩어진 돌은 같이 주워 담자꾸나."), say("pet", "끝나면 다시 돌봄교실로 가면 돼.")],
    npcs: [at(3, "nuri", 22.9, -5.4, "허허, 돌은 살살 밀어도 멀리 간단다.", "판 밖으로 떨어져도 다시 놓으면 돼.")],
  },
  cook: {
    time: T(3), title: "방과후 요리 교실", emoji: "🍙",
    intro: [say("kkokkal", "포항항! 요리 교실에 온 걸 환영해. 모자부터 쓰고!"), say("pet", "출석하고, 손 씻고, 주먹밥 굴리기다!")],
    steps: [
      go(3, "npc:kkokkal", "🙋", "방과후 교실에서 꼬깔이에게 나 왔어요, 말하자!", "kkokkal", "왔구나! 이름표에 동그라미 쳤어. 손부터 씻고 와!"),
      go(3, "wash", "🫧", "3층 화장실에서 손을 뽀득뽀득 씻자!", "pet", "손 반짝! 이제 밥알을 굴리러 가자."),
      go(3, "cook", "🍙", "주먹밥 탁자에서 밥을 데굴데굴 굴리자!", "kkokkal", "포항항! 주먹밥이 내 모자보다 커졌어!", "riceball"),
    ],
    done: [say("kkokkal", "포항항! 남은 밥풀은 내 모자 속에 저장!"), say("pet", "끝나면 다시 돌봄교실로 가면 돼.")],
  },
  art: {
    time: T(3), title: "방과후 물감 교실", emoji: "🎨",
    intro: [say("dahae", "에헴! 물감 교실은 2층 미술실이야. 철퍽철퍽!"), say("pet", "앞치마를 입으면 마음껏 튀겨도 되지!")],
    steps: [
      go(2, "npc:dahae", "🙋", "2층 미술실에서 다해에게 나 왔어요, 말하자!", "dahae", "왔구나! 오늘은 색을 막 섞어 볼 거야."),
      go(2, "paint", "🎨", "물감 탁자에서 색을 섞어 철퍽 튀기자!", "dahae", "에헴! 내 뿔까지 무지개가 됐네. 마음에 들어!", "paint"),
      go(2, "wash", "🫧", "물감 묻은 손을 화장실에서 씻자!", "pet", "물이 알록달록! 깨끗해졌다."),
    ],
    done: [say("dahae", "에헴! 다 마르면 복도에 걸어 줄게."), say("pet", "끝나면 다시 3층 돌봄교실로 가면 돼.")],
  },
  gym: {
    time: T(3), title: "방과후 체육 교실", emoji: "🤸",
    intro: [say("hotteok", "어흥! 체육 교실은 강당이야. 쿵쿵 뛰어 보자!"), say("pet", "출석하고 몸부터 풀자. 하나둘, 하나둘!")],
    steps: [
      go(3, "npc:hotteok", "🙋", "강당에서 호떡이에게 나 왔어, 말하자!", "hotteok", "어흥, 왔다! 저 노란 뜀틀을 밟아 봐!"),
      go(3, "jump", "🚀", "하늘 뜀틀에 올라 천장까지 슈웅!", "pet", "우와아! 천장에 머리 쿵 할 뻔했어!"),
      go(3, "ball", "🏐", "커다란 공을 통 건드려 보자!", "hotteok", "어흥! 공이 재채기했어. 으하하!"),
      go(3, "jump", "🚀", "한 번 더! 이번엔 두 팔을 쫙!", "hotteok", "어흥! 이번엔 네가 나보다 높이 날았어!"),
    ],
    done: [say("hotteok", "어흥, 배고파! 간식은 돌봄교실에서 먹자."), say("pet", "숨이 헉헉! 그래도 신난다!")],
  },
};

/* ---------- 여러 날이 함께 쓰는 시간 ---------- */

const home = (gag: Gag, last: Say[]): Phase => ({
  time: T(4, 30), title: "집에 가는 시간", emoji: "🏡",
  intro: [say("bangah", "이제 정리하고 집에 갈 시간이란다."), say("pet", "가방, 인사, 신발! 그리고 어른이랑 같이 가기!")],
  steps: [
    go(3, "tower", "🧱", "가지고 놀던 블록을 제자리에 정리하자!", "pet", "달그락 쏙! 블록도 잘 자."),
    go(3, "hook", "🎒", "우리 반에서 내 가방을 메자!", "pet", "가방 메기 끝! 할머니께 인사하자."),
    go(3, "npc:bangah", "👋", "돌봄교실 방아 할머니께 안녕히 계세요, 인사하자!", "bangah", "조심히 가렴. 1층에서 가족이 기다린다는구나!"),
    go(1, "shoes", "👟", "1층 신발장에서 운동화로 갈아신자!", "pet", "운동화로 쏙! 가족은 어디 있지?"),
    go(1, "gate", "💖", "기다리는 가족에게 가서 손을 꼭 잡자!", "pet", "나 왔어! 오늘 진짜 재미있는 일이 있었어!"),
  ],
  done: last,
  gag,
});
const care = (gag: Gag, read: SimStep[]): Phase => ({
  time: T(2), title: "돌봄교실", emoji: "🧸",
  intro: [say("bori", "수업이 모두 끝났어요. 이제 돌봄교실로 가요."), say("pet", "돌봄교실은 3층 우리 반 바로 옆이야!")],
  steps: [go(3, "npc:bangah", "👵", "3층 돌봄교실 방아 할머니께 인사하자!", "bangah", "어서 오렴! 출석 나무에 열매를 달아 볼까?"), go(3, "care", "🍎", "출석 나무에 내 열매를 콕 달자!", "pet", "나 왔어요! 내 열매는 반짝이는 거!"), ...read],
  done: [say("bangah", "푹 쉬었니? 이제 방과후 교실에 갈 시간이구나."), say("pet", "방과후 교실이 끝나면 여기로 다시 오면 돼!")],
  gag,
});
const snack = (gag: Gag, more: SimStep[], done: Say[]): Phase => ({
  time: T(4), title: "돌봄교실 간식", emoji: "🍪",
  intro: [say("pet", "방과후 끝! 돌봄교실로 돌아왔다고 꼭 말하자.")],
  steps: [go(3, "npc:bangah", "🙋", "돌봄교실 할머니께 다녀왔습니다, 말하자!", "bangah", "잘 다녀왔구나! 바삭한 간식이 기다린단다."), go(3, "snack", "🍪", "간식 탁자에서 바사삭 먹자!", "pet", "바사삭! 과자가 노래를 하네."), ...more],
  done,
  gag,
});

/* ---------- 세 가지 하루 ---------- */

export const SIM_DAYS: SimDay[] = [
  {
    id: "sim-science", title: "부글이가 태어난 날", emoji: "🌋", color: "#7950F2", tease: "과학실 거품이 자꾸 따라와!", imp: { name: "부글이", emoji: "🫧" },
    bye: "부글이는 비눗방울이 되어 하늘로 퐁퐁! 내일 또 만나자.",
    home: "오늘 학교에서 어디 어디를 다녔는지 손가락으로 층을 꼽으며 이야기해 보세요. 낯선 건물도 길을 그려 보면 덜 떨려요.",
    phases: [
      {
        time: T(8, 30), title: "학교에 왔어요", emoji: "👟",
        intro: [say("nuri", "허허, 어서 오너라. 학교가 아주 크지?"), say("pet", "3층까지 있대! 우리 반은 어디일까?")],
        steps: [
          go(1, "shoes", "🩴", "신발장에서 실내화로 갈아신자!", "pet", "실내화로 쏙! 안내도를 볼까?"),
          go(1, "map", "🗺️", "안내도에서 우리 반이 몇 층인지 보자!", "nuri", "1학년은 3층이란다. 계단을 두 번 올라가렴!"),
          go(3, "hook", "🎒", "우리 반 가방 고리에 가방을 걸자!", "pet", "가방이 대롱대롱! 선생님께 인사하자."),
          go(3, "npc:bori", "🙇", "보리 선생님께 안녕하세요, 인사하자!", "bori", "3층까지 스스로 찾아왔군요! 자리에 앉아요."),
          go(3, "seat", "🪑", "내 자리에 앉아 보자!", "pet", "찾았다, 내 자리! 이제 시작이야."),
        ],
        done: [say("bori", "길을 몰라도 괜찮아요. 안내도를 보거나 물어보면 돼요.")],
      },
      {
        time: T(9), title: "1교시 우리 반", emoji: "🙋",
        intro: [say("bori", "오늘은 2층 과학실에도 갈 거예요. 질문 있나요?"), say("pet", "궁금한 게 있으면 손을 번쩍!")],
        steps: [go(3, "npc:bori", "🙋", "보리 선생님께 가서 손을 들고 말해 보자!", "bori", "또박또박 잘 들렸어요. 화산이 왜 부글거리냐고요?", "raisehand"), go(3, "locker", "🗄️", "사물함에서 과학 공책을 꺼내자!", "pet", "으악, 작년 양말이 인사했어! 공책도 찾았다.")],
        done: [say("bori", "직접 보러 갈까요? 모두 2층 과학실로!")],
      },
      {
        time: T(10, 30), title: "과학실에서 부글부글", emoji: "🌋",
        intro: [say("pet", "과학실은 2층이지? 계단으로 가 보자!")],
        steps: [go(2, "bones", "🦴", "2층 과학실 뼈다귀 씨에게 인사하자!", "pet", "으하하, 간지럼을 타네! 달그락달그락."), go(2, "lab", "🌋", "실험대에서 화산을 부글부글 터뜨리자!", "bori", "어머나! 거품에… 눈이 달렸네요?", "volcano")],
        npcs: [at(2, "bori", -14.2, -4.2, "실험할 때는 얼굴을 조금 멀리!", "거품은 먹지 않아요. 눈으로만 냠냠."), at(2, "popo", -12.9, -5.8, "삐약! 거품이 내 머리에 앉았어!")],
        done: [say("ttaeng", "땡! 거품이 살아났어! 이름은 부글이래!"), say("pet", "안녕, 부글이! 어? 나를 따라온다!")],
        gag: { f: 2, x: -15.6, z: -5, line: "부글? 부글부글! 나 방금 태어났어!" },
      },
      {
        time: T(12), title: "급식 시간", emoji: "🍱",
        intro: [say("bori", "점심시간이에요. 손 씻고 1층 급식실로 가요."), say("pet", "꼬르륵! 부글이 배에서도 소리가 나!")],
        steps: [
          go(1, "wash", "🫧", "1층 화장실에서 손을 씻자!", "pet", "뽀득뽀득! 부글이가 물을 먹고 커졌어!", "handwash"),
          go(1, "lunch", "🍱", "급식실에서 밥을 받아 보자!", "nabi", "냐옹! 먹고 싶은 만큼 말해 줘서 고마워.", "lunch"),
          go(1, "tray", "🍽️", "다 먹은 식판을 제자리에 내자!", "nabi", "달그락, 깔끔하네! 잘 먹었니?"),
        ],
        npcs: [at(1, "hotteok", -13.3, -2.6, "어흥! 여기 앉아! 밥이 꿀맛이야.")],
        done: [say("hotteok", "어흥! 부글이가 국을 다 마셨어!"), say("pet", "부글이가 수박만 해졌다!")],
        gag: { f: 1, x: -10.2, z: 3.2, line: "부글! 국물이 제일 맛있어. 한 그릇 더!" },
      },
      care({ f: 3, x: -9.4, z: 4, line: "부글부글! 나도 돌봄교실 갈래. 문이 좁네!" }, [go(3, "sofa", "🛋️", "폭신 소파에서 잠깐 쉬자!", "pet", "푹 쉬니까 다시 힘이 난다!")]),
      "club",
      snack({ f: 3, x: -5.6, z: 4, line: "부글! 과자 부스러기는 모두 내 거!" }, [go(3, "tower", "🧱", "블록 놀이에서 탑을 높이 쌓자!", "bangah", "에취! 아이고, 내 재채기에 탑이 와르르!", "tower")], [say("bangah", "저런, 부글이가 소파보다 커졌구나!")]),
      home({ f: 1, x: 2.4, z: 2.4, line: "부글부글… 나 이제 둥실 뜰 것 같아!" }, [say("ttaeng", "땡! 부글이가 퐁! 비눗방울 백 개가 됐어!"), say("nuri", "허허, 가족과 손잡고 조심히 가거라.")]),
    ],
  },
  {
    id: "sim-art", title: "알록이의 발자국", emoji: "🎨", color: "#F06595", tease: "색깔 발자국이 콩콩 찍혔어!", imp: { name: "알록이", emoji: "🎨" },
    bye: "알록이는 무지개 그림 속으로 쏙! 복도가 환해졌어.",
    home: "학교에서 도움이 필요할 때 누구에게 말하면 좋을지 층마다 한 사람씩 떠올려 보세요.",
    phases: [
      {
        time: T(8, 30), title: "발자국을 따라", emoji: "🐾",
        intro: [say("banjjak", "이상하네. 누가 복도에 빨간 발자국을 콩콩 찍었지?"), say("pet", "내가 찾아볼게! 먼저 실내화부터.")],
        steps: [
          go(1, "shoes", "🩴", "신발장에서 실내화로 갈아신자!", "pet", "앗, 내 실내화 옆에도 발자국이!"),
          go(1, "npc:neuti", "🦁", "교무실 교장 선생님께 여쭤보자. 똑똑!", "neuti", "빨간 발자국이요? 위로 콩콩 올라갔어요!"),
          go(3, "locker", "🗄️", "3층 우리 반 사물함을 살짝 열어 보자!", "pet", "으악! 사물함이 온통 알록달록해!", "locker"),
          go(3, "npc:bori", "🙇", "보리 선생님께 아침 인사하자!", "bori", "안녕하세요! 사물함 정리도 해 줬군요."),
        ],
        npcs: [at(1, "banjjak", -0.6, 2.8, "반짝반짝 닦아 놨는데, 이게 무슨 일이지?")],
        done: [say("bori", "그 발자국, 2층 미술실로 이어져 있대요!")],
      },
      {
        time: T(10), title: "미술실 물감 소동", emoji: "🎨",
        intro: [say("dahae", "에헴! 물감이 도망갔다고? 내가 다 잡아… 아니, 같이 잡자!")],
        steps: [go(2, "clay", "🏺", "2층 미술실 물레를 빙글 돌려 보자!", "pet", "꽃병을 만들려고 했는데… 똥이 됐다!"), go(2, "paint", "🎨", "물감 탁자에서 색을 섞어 튀기자!", "dahae", "에헴! 무지개가 여기 있었네!", "paint")],
        npcs: [at(2, "maekom", -3.3, -3.8, "에, 에… 취! 앗, 물감이 구워졌다!")],
        done: [say("ttaeng", "땡! 물감 방울에 발이 달렸어. 알록이래!"), say("pet", "발자국은 너였구나! 같이 놀자.")],
        gag: { f: 2, x: -8.6, z: 3.4, line: "콩콩! 나는 알록이! 발 도장 찍는 게 좋아!" },
      },
      {
        time: T(11), title: "앗, 손이 따끔!", emoji: "🩹",
        intro: [say("pet", "종이에 손가락이 살짝 스쳤어. 따끔!"), say("bori", "말해 줘서 고마워요. 1층 보건실에 다녀올까요?")],
        steps: [go(1, "npc:somi", "🩹", "1층 보건실 소미 선생님께 말하자!", "somi", "꼭꼭 씻고 착! 이제 괜찮아요.", "hurt"), go(1, "height", "📏", "온 김에 키도 재 보자!", "somi", "새싹까지 재니까 나보다 크네요!")],
        done: [say("somi", "작은 상처도 말하면 돼요. 알록이도 밴드를 붙였네요!")],
        gag: { f: 1, x: 5.6, z: 3.4, line: "나도 밴드! 배꼽에 붙일래. 콩콩!" },
      },
      {
        time: T(12), title: "급식 시간", emoji: "🥢",
        intro: [say("nabi", "냐옹! 오늘은 알록달록 비빔밥이란다."), say("pet", "알록이랑 똑같은 색이네!")],
        steps: [
          go(1, "wash", "🫧", "밥 먹기 전에 손을 씻자!", "pet", "세면대가 무지개 물이 됐어!"),
          go(1, "lunch", "🍚", "급식실에서 밥을 받자!", "nabi", "색깔마다 다른 맛이 난단다. 냐옹!"),
          go(1, "seat1", "🥢", "자리에 앉아 젓가락으로 콕 집어 보자!", "pet", "집었다! 미끌미끌 도망가도 또 집으면 돼.", "chopstick"),
          go(1, "tray", "🍽️", "식판을 제자리에 내자!", "nabi", "고맙구나! 접시에 발자국이 찍혔네?"),
        ],
        npcs: [at(1, "maekom", -13.3, -2.6, "에취! 내 밥이 볶음밥이 됐어!")],
        done: [say("maekom", "내 재채기는 요리사야! 헤헤.")],
        gag: { f: 1, x: -10.2, z: 3.2, line: "콩콩! 비빔밥에서 수영했어!" },
      },
      care({ f: 3, x: -9.4, z: 4, line: "콩콩! 벽이 너무 하얘. 찍어도 돼?" }, [go(3, "tower", "🧱", "블록 놀이에서 탑을 높이 쌓자!", "bangah", "에취! 아이고, 내 재채기에 탑이 와르르!", "tower")]),
      "club",
      snack({ f: 3, x: -5.6, z: 4, line: "콩콩! 과자에도 발자국 콩!" }, [go(3, "sofa", "🛋️", "폭신 소파에 폭 안겨 쉬자!", "pet", "알록이가 이불처럼 덮어 줬어!")], [say("bangah", "알록이가 문보다 커졌네! 집에 보내 줘야겠구나.")]),
      home({ f: 1, x: 2.4, z: 2.4, line: "콩콩… 커다란 그림 속에서 자고 싶어." }, [say("ttaeng", "땡! 알록이가 벽에 쏙! 커다란 무지개 그림이 됐어!"), say("banjjak", "반짝반짝, 이건 안 지울게. 잘 가렴!")]),
    ],
  },
  {
    id: "sim-music", title: "딸꾹질하는 나팔", emoji: "🎺", color: "#F59F00", tease: "누가 자꾸 딸꾹! 하는 거야?", imp: { name: "딸꾹이", emoji: "🎺" },
    bye: "딸꾹이의 딸꾹질이 드디어 멈췄어! …딸꾹?",
    home: "학교 시간은 학교마다 조금씩 달라요. 우리 학교의 하루 시간표를 받으면 아이와 그림으로 그려 붙여 보세요.",
    phases: [
      {
        time: T(8, 30), title: "딸꾹! 누구지?", emoji: "👂",
        intro: [say("tori", "깡총! 아침부터 학교에서 딸꾹, 소리가 나."), say("pet", "쉿, 들어 봐. …딸꾹! 위에서 난다!")],
        steps: [
          go(1, "shoes", "🩴", "신발장에서 실내화로 갈아신자!", "pet", "딸꾹! 신발장이 들썩했어."),
          go(3, "hook", "🎒", "3층 우리 반에 가방을 걸자!", "pet", "딸꾹! 이번엔 아래에서 나네?"),
          go(3, "seat", "✏️", "내 자리에 앉아 필통을 챙기자!", "pet", "필통 준비 끝! 소리를 찾으러 가자.", "pencilcase"),
        ],
        npcs: [at(1, "tori", 1.6, 2.6, "깡총! 나는 6학년이라 1층부터 다 알아.")],
        done: [say("bori", "오늘은 음악실에 가요. 혹시 거기서 나는 소리일까요?")],
      },
      {
        time: T(9, 30), title: "음악실 대작전", emoji: "🎵",
        intro: [say("pet", "음악실은 2층! 살금살금 가 보자.")],
        steps: [go(2, "drum", "🥁", "2층 음악실 큰북을 둥 쳐 보자!", "pet", "둥! …딸꾹! 나팔 속에서 소리가 나!"), go(2, "band", "🪄", "지휘대에서 악기들을 깨우자!", "kongi", "빠르게 빠르게! 나팔이 춤춘다!", "band")],
        npcs: [at(2, "kongi", 4.6, -3.4, "빨리빨리! 나는 탬버린이야. 찰찰찰!")],
        done: [say("ttaeng", "땡! 나팔이 딸꾹질을 하네. 이름은 딸꾹이!"), say("pet", "물을 마시면 멈출까? 같이 가자!")],
        gag: { f: 2, x: 0.6, z: 3.4, line: "딸꾹! 미안, 딸꾹! 멈추지 않아!" },
      },
      {
        time: T(11), title: "도서실에서 찾아보기", emoji: "📚",
        intro: [say("sagak", "음… 딸꾹질 멈추는 법은 책에 있을 거야."), say("pet", "도서실에서는 작은 목소리로!")],
        steps: [go(2, "books", "📚", "도서실 이야기 책장을 펼쳐 보자!", "sagak", "여기 있다. 「깜짝 놀라면 멈춘다.」"), go(2, "bean", "🫘", "책 읽는 자루에 푹 앉아 보자!", "pet", "푹! 딸꾹이가 깜짝 놀랐… 딸꾹!"), go(2, "npc:sagak", "🤫", "사각이에게 고맙다고 작게 말하자!", "sagak", "천천히 찾으면 꼭 나와. 쉿.")],
        done: [say("sagak", "밥을 꼭꼭 씹어도 멈춘대. 점심시간이네.")],
        gag: { f: 2, x: 10, z: 3.4, line: "쉿, 도서실… 딸꾹! 아이고!" },
      },
      {
        time: T(12), title: "급식 시간", emoji: "🥛",
        intro: [say("nabi", "냐옹! 오늘은 고소한 우유가 나왔단다."), say("pet", "딸꾹이도 꼭꼭 씹어 보자!")],
        steps: [
          go(1, "wash", "🫧", "1층에서 손부터 씻자!", "pet", "뽀글뽀글! 나팔에서 비눗방울이 나와!"),
          go(1, "lunch", "🍚", "급식실에서 밥을 받자!", "nabi", "꼭꼭 서른 번 씹어 보렴. 냐옹!"),
          go(1, "seat1", "🥛", "자리에서 우유를 열어 보자!", "pet", "꿀꺽꿀꺽! 딸꾹이는… 딸꾹! 아직이네.", "milk"),
          go(1, "tray", "🍽️", "식판을 제자리에 내자!", "nabi", "고맙구나! 나팔이 국자를 물고 갔네?"),
        ],
        npcs: [at(1, "kongi", -13.3, -2.6, "나 벌써 다 먹… 딸꾹! 옮았다!")],
        done: [say("kongi", "딸꾹! 이제 우리 반이 다 딸꾹거려!")],
        gag: { f: 1, x: -10.2, z: 3.2, line: "딸꾹! 국자가 코에 끼었어!" },
      },
      care({ f: 3, x: -9.4, z: 4, line: "딸꾹! 낮잠 자면 멈출까? 딸꾹!" }, [go(3, "sofa", "😴", "폭신 소파에서 잠깐 눈을 감자!", "bangah", "자장자장… 딸꾹. 아이고, 나도 옮았구나!")]),
      "club",
      snack({ f: 3, x: -5.6, z: 4, line: "딸꾹! 내가 커질수록 소리도 커져!" }, [go(3, "tower", "🧱", "블록 놀이에서 탑을 높이 쌓자!", "pet", "와르르! 딸꾹이가 깜짝 놀랐다!", "tower")], [say("bangah", "어머나, 조용해졌네. 드디어 멈췄나 보다!")]),
      home({ f: 1, x: 2.4, z: 2.4, line: "멈췄다! 고마워! 이제 노래할 수 있어!" }, [say("ttaeng", "땡! 딸꾹이가 멋지게 뿌우우… 딸꾹!"), say("nuri", "허허허! 가족과 손잡고 조심히 가거라.")]),
    ],
  },
];

export const simDay = (id: string): SimDay | undefined => SIM_DAYS.find((d) => d.id === id);
/** 몇 번째 시간의 내용. 방과후 자리는 고른 교실로 바뀐다 */
export function phaseOf(day: SimDay, n: number, club: ClubId): Phase {
  const p = day.phases[n];
  return p === "club" ? CLUB_PHASE[club] : p;
}
export const isClubTime = (day: SimDay, n: number) => day.phases[n] === "club";

/* ---------- 이어 하기 열쇠(dayProgress에 저장) ---------- */
/** 예: sim-art:5:gym */
export const simKey = (day: SimDay, n: number, club: ClubId) => `${day.id}:${n}:${club}`;
export function resumeSim(p: { dayId: string; sceneId: string } | null | undefined): { day: SimDay; n: number; club: ClubId } | null {
  const day = p && simDay(p.dayId);
  if (!day) return null;
  const [id, n, club] = p.sceneId.split(":");
  const k = Number(n);
  if (id !== day.id || !Number.isInteger(k) || k < 0 || k >= day.phases.length) return null;
  return { day, n: k, club: clubsOf(day).find((c) => c.id === club)?.id ?? clubsOf(day)[0].id };
}
export const isSimId = (id: string | undefined | null) => Boolean(id && simDay(id));
/** 다음에 보낼 하루: 아직 안 해 본 첫날, 다 했으면 처음부터 돌아가며 */
export const nextSim = (done: readonly string[]): number => Math.max(0, SIM_DAYS.findIndex((d) => !done.includes(d.id)));

/* ---------- 무대 만들기 ---------- */

/** 말썽꾸러기의 모습. k가 클수록 크다 */
function impParts(day: SimDay, k: number): Part[] {
  const eyes = (y: number, z: number): Part[] => [-1, 1].flatMap((s): Part[] => [["s", s * 0.17 * k, y * k, z * k, 0.2 * k, 0.24 * k, 0.1 * k, "#2B2140"], ["s", s * 0.14 * k, (y + 0.05) * k, (z + 0.05) * k, 0.07 * k, 0.07 * k, 0.04 * k, "#FFFFFF"]]);
  if (day.id === "sim-science") return [["s", 0, 0.5 * k, 0, 1 * k, 0.95 * k, 0.9 * k, "#E5DBFF"], ["s", -0.42 * k, 0.3 * k, 0.1 * k, 0.5 * k, 0.5 * k, 0.5 * k, "#D0EBFF"], ["s", 0.44 * k, 0.34 * k, 0, 0.54 * k, 0.54 * k, 0.5 * k, "#FFDEEB"], ["s", 0.1 * k, 1 * k, 0, 0.5 * k, 0.5 * k, 0.5 * k, "#FFFFFF"], ...eyes(0.6, 0.42)];
  if (day.id === "sim-art") return [["s", 0, 0.55 * k, 0, 0.95 * k, 0.9 * k, 0.9 * k, "#FF6B6B"], ["k", 0, 1.1 * k, 0, 0.6 * k, 0.7 * k, 0.6 * k, "#FFD43B"], ["s", -0.25 * k, 0.08 * k, 0.16 * k, 0.34 * k, 0.18 * k, 0.5 * k, "#4DABF7"], ["s", 0.25 * k, 0.08 * k, 0.16 * k, 0.34 * k, 0.18 * k, 0.5 * k, "#51CF66"], ["s", 0.3 * k, 0.8 * k, 0.24 * k, 0.26 * k, 0.26 * k, 0.2 * k, "#9775FA"], ...eyes(0.6, 0.42)];
  return [["c", 0, 0.75 * k, 0, 0.3 * k, 1 * k, 0.3 * k, "#FFD43B"], ["k", 0, 1.35 * k, 0, 1 * k, 0.6 * k, 1 * k, "#FFC078", Math.PI], ["t", 0.3 * k, 0.6 * k, 0, 0.55 * k, 0.55 * k, 0.5 * k, "#F59F00"], ["s", 0, 0.75 * k, 0.06 * k, 0.62 * k, 0.56 * k, 0.5 * k, "#FFE066"], ["s", -0.18 * k, 0.1 * k, 0.1 * k, 0.26 * k, 0.2 * k, 0.4 * k, "#E8590C"], ["s", 0.18 * k, 0.1 * k, 0.1 * k, 0.26 * k, 0.2 * k, 0.4 * k, "#E8590C"], ...eyes(0.82, 0.28)];
}
function impThing(day: SimDay, n: number, g: Gag): Thing {
  const k = 0.7 + n * 0.22;
  return { id: "imp", label: day.imp.name, emoji: day.imp.emoji, x: g.x, z: g.z, parts: impParts(day, k), solid: { hw: 0.5 * k, hd: 0.45 * k, top: 1.1 * k }, stand: g.stand ?? [g.x, g.z + 0.5 * k + 0.7], act: { t: "say" }, line: g.line, sfx: day.id === "sim-science" ? "bubble" : day.id === "sim-art" ? "boing" : "squeak", burst: day.id === "sim-science" ? "🫧" : day.id === "sim-art" ? "🎨🐾" : "🎵", tag: true, reach: 1.8 };
}

const FLOOR_NAME: Record<FloorNo, string> = { 1: "1층", 2: "2층", 3: "3층" };

/**
 * 지금 층의 무대. from번째 할 일부터, 이 층에서 이어서 할 수 있는 것까지만 담고
 * 다음 할 일이 다른 층에 있으면 마지막에 "계단으로"를 붙인다.
 */
export function simStage(day: SimDay, n: number, club: ClubId, from: number, f: FloorNo, side: Start): Stage {
  const p = phaseOf(day, n, club);
  const base = floorStage(f, side);
  const extra = (p.npcs ?? []).filter((e) => e.f === f).map((e) => e.n);
  const away = new Set((p.npcs ?? []).map((e) => e.n.who));
  const npcs = [...base.npcs.filter((q) => !away.has(q.who)), ...extra];
  // 하루를 보내는 동안에는 칠판·책상을 눌러도 다른 활동으로 나가지 않는다
  const calm = base.things.map((t): Thing => (t.act.t === "go" ? { ...t, act: { t: "say" }, tag: false, label: t.id === "board" ? "칠판" : "책상" } : t));
  const things = p.gag?.f === f ? [...calm, impThing(day, n, p.gag)] : calm;
  const ref = (to: string) => (to.startsWith("npc:") ? `npc:${npcs.findIndex((q) => q.who === to.slice(4))}` : to);
  const list: Step[] = [];
  let i = from;
  while (i < p.steps.length && p.steps[i].f === f) {
    const { f: _f, ...s } = p.steps[i];
    void _f;
    list.push({ ...s, to: ref(s.to) });
    i++;
  }
  const next = p.steps[i];
  if (next) {
    const up = next.f > f;
    const near = sideOf(next.f, next.to);
    const one = (up ? f + 1 : f - 1) as FloorNo;
    list.push({ to: stairsId(up ? "up" : "down", near), emoji: up ? "⏫" : "⏬", tip: `${next.tip.startsWith(FLOOR_NAME[next.f]) ? "" : `${FLOOR_NAME[next.f]}으로 가자. `}${up ? "올라가는" : "내려가는"} 계단을 찾아보자!`, who: "pet", text: `${FLOOR_NAME[one]}으로 사뿐사뿐!` });
  }
  const tip = list[0]?.tip ?? p.title;
  return {
    ...base,
    id: `${day.id}-${n}-${f}-${from}`,
    npcs,
    things,
    hello: { who: "pet", text: tip },
    intro: from === 0 ? p.intro : undefined,
    bgm: p.emoji === "🍱" || p.title.includes("급식") ? "lunchroom" : undefined,
    quest: { kind: "steps", name: p.title, emoji: p.emoji, ask: tip, to: "", toName: "", items: [], steps: list, done: p.done },
  };
}
/** 지금 할 일이 있는 방(안내도의 별). 방 밖이면 room이 -1 */
export function goalRoom(day: SimDay, n: number, club: ClubId, i: number): { f: FloorNo; room: number } | null {
  const s = phaseOf(day, n, club).steps[i];
  if (!s) return null;
  const st = simStage(day, n, club, i, s.f, "w");
  const to = st.quest.steps![0].to;
  const at = to.startsWith("npc:") ? st.npcs[Number(to.slice(4))] : st.things.find((t) => t.id === to)!;
  return { f: s.f, room: roomOf(s.f, at.x, at.z) };
}
/** 이 시간을 시작하는 층과 자리 */
export function startOf(day: SimDay, n: number, club: ClubId): { f: FloorNo; side: Side | "door" } {
  if (n === 0) return { f: 1, side: "door" };
  const prev = phaseOf(day, n - 1, club).steps.at(-1)!;
  return { f: prev.f, side: sideOf(prev.f, prev.to) };
}
