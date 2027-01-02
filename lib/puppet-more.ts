/** 엉터리 인형극 둘째·셋째 묶음. 대본 규칙은 lib/puppet.ts와 같다: 여는 장면에 흔들어 깨우기 한 번, 가운데에서 한 번 고르기, 끝은 꾸벅 */
import type { Beat, Story } from "./puppet";

const BOW: Beat = { who: "tell", say: "끝! 모두 나와서 꾸벅!", act: { a: "bow", b: "bow", t: "hop" }, sfx: "fanfare", put: "mid", big: 1 };

export const MORE_STORIES: Story[] = [
  {
    id: "tooth",
    emoji: "🦷",
    title: "흔들흔들 앞니 소동",
    back: ["#FFDEEB", "#FAA2C1"],
    open: [
      { who: "tell", say: "아침부터 {a|이} 입을 꾹 다물고 있어요.", act: { a: "freeze" } },
      { who: "b", say: "왜 말을 안 해? 혹시 사탕 먹어?", act: { b: "peek" } },
      { who: "a", say: "으응… 앞니가 흔들흔들해!", act: { a: "shake" }, sfx: "squeak" },
      { who: "b", say: "어디 보자. 아, 해 봐. 아아!", act: { b: "peek" } },
      { who: "t", say: "{cry}", put: "a", act: { t: "fly", b: "fly" }, sfx: "pop" },
      { who: "tell", say: "입에서 {t|이} 나왔어요! {b|이} 놀라서 꽁꽁 굳었네. 흔들어 주세요!", act: { b: "freeze" }, wake: "b" },
      { who: "b", say: "푸하! 너 입안에 뭘 키우는 거야?", act: { b: "hop" } },
    ],
    ask: "흔들리는 이를 어떻게 할까?",
    picks: [
      {
        emoji: "🍎",
        label: "사과를 아삭!",
        beats: [
          { who: "a", say: "사과를 한 입 먹어 볼게. 아삭!", act: { a: "hop" }, sfx: "crunch" },
          { who: "tell", say: "그러자 사과에 앞니가 콕 박혔어요!", act: { t: "hop" }, sfx: "pop" },
          { who: "t", say: "사과가 나를 보고 웃는다!", put: "mid", big: 1.6, act: { t: "spin" }, sfx: "squeak" },
          { who: "b", say: "사과한테 이가 생겼다! 도망가!", act: { b: "fly", a: "fly" }, sfx: "boing" },
        ],
      },
      {
        emoji: "🤧",
        label: "에취! 재채기",
        beats: [
          { who: "a", say: "코가 간질간질… 에, 에…", act: { a: "shake" } },
          { who: "a", say: "에취이!", put: "sky", act: { a: "flip", b: "fly", t: "spin" }, sfx: "whoosh" },
          { who: "tell", say: "앞니가 로켓처럼 슈웅! 달님 이마에 톡!", big: 0.6, act: { t: "fly" }, sfx: "ding" },
          { who: "b", say: "달님도 앞니가 하나 생겼네!", act: { b: "spin" }, sfx: "chime" },
        ],
      },
      {
        emoji: "👩‍⚕️",
        label: "어른에게 말한다",
        beats: [
          { who: "a", say: "저, 이가 흔들려요. 봐 주세요!", act: { a: "hop" } },
          { who: "tell", say: "보건 선생님이 살살 살펴보고 말했어요. 어른 이가 나오려나 봐!", sfx: "chime" },
          { who: "t", say: "그럼 나도 어른이다! 에헴!", big: 2.2, act: { t: "shake" }, sfx: "magic" },
          { who: "b", say: "어른이라더니 왜 내 무릎에 앉아!", put: "b", act: { b: "fall" }, sfx: "bounce" },
        ],
      },
    ],
    end: [{ who: "a", say: "이히히! 앞니 빠진 자리로 바람이 슝슝 들어온다!", put: "mid", big: 1, act: { a: "hop" }, sfx: "whoosh" }, BOW],
  },
  {
    id: "shh",
    emoji: "📚",
    title: "쉿! 도서관 코골이",
    back: ["#E5DBFF", "#B197FC"],
    open: [
      { who: "tell", say: "쉿! 여기는 조용한 도서관이에요.", act: { a: "peek", b: "peek" }, sfx: "page" },
      { who: "a", say: "살금살금… 살금살금…", act: { a: "hop" } },
      { who: "tell", say: "드르렁! 드르르렁!", sfx: "drum", act: { a: "fly", b: "fly" } },
      { who: "b", say: "누, 누가 책 속에서 코를 골아?", act: { b: "shake" } },
      { who: "t", say: "{cry}", put: "mid", act: { t: "shake" }, sfx: "page" },
      { who: "tell", say: "코 고는 소리에 {a|이} 스르르 잠들었어요. 흔들어 깨워 주세요!", act: { a: "sleep" }, wake: "a" },
      { who: "a", say: "음냐… 앗! 쉿, 작은 소리로 말하자.", act: { a: "hop" } },
    ],
    ask: "{t|을} 어떻게 조용히 시킬까?",
    picks: [
      {
        emoji: "📖",
        label: "책을 읽어 준다",
        beats: [
          { who: "b", say: "옛날 옛날에, 방귀쟁이 호랑이가 살았는데…", act: { b: "hop" }, sfx: "page" },
          { who: "t", say: "뿌웅! 이렇게 말이지?", act: { t: "fly" }, sfx: "toot" },
          { who: "a", say: "크, 크크… 웃음이 새어 나와!", act: { a: "shake" }, sfx: "squeak" },
          { who: "tell", say: "참다 참다 책꽂이까지 다 같이 푸하하하!", act: { a: "fall", b: "fall", t: "fall" }, sfx: "cheer" },
        ],
      },
      {
        emoji: "🧸",
        label: "베개를 준다",
        beats: [
          { who: "a", say: "폭신한 베개야. 이리 와서 누워!", act: { a: "hop" } },
          { who: "t", say: "아이, 포근해. 너희도 누워!", big: 2.3, act: { t: "shake" }, sfx: "bounce" },
          { who: "b", say: "아함… 나도 졸려…", act: { b: "sleep", a: "sleep" } },
          { who: "tell", say: "이제 셋이서 코를 골아요. 드르렁, 푸우!", act: { a: "sleep", b: "sleep", t: "hop" }, sfx: "drum" },
        ],
      },
      {
        emoji: "🤫",
        label: "몸으로 말한다",
        beats: [
          { who: "tell", say: "{a|이} 말없이 두 팔을 휘휘 저었어요.", act: { a: "spin" }, sfx: "whoosh" },
          { who: "b", say: "새? 바람개비? 아, 헤엄치는 문어!", act: { b: "hop" } },
          { who: "t", say: "나는 알겠다! 춤추자는 거지?", put: "a", act: { t: "spin", a: "spin" }, sfx: "slide" },
          { who: "a", say: "조용히 하자는 거였는데…", act: { a: "fall" }, sfx: "boing" },
        ],
      },
    ],
    end: [{ who: "b", say: "책은 제자리에 쏙! 내일 또 읽으러 오자.", put: "mid", big: 1, act: { b: "hop" }, sfx: "shelf" }, BOW],
  },
  {
    id: "rain",
    emoji: "☔",
    title: "우산 타고 슈웅",
    back: ["#C5F6FA", "#3BC9DB"],
    open: [
      { who: "tell", say: "주룩주룩! 비 오는 날 집에 가는 길이에요.", sfx: "pour", act: { a: "hop", b: "hop" } },
      { who: "b", say: "웅덩이다! 참방참방!", act: { b: "hop" }, sfx: "splash" },
      { who: "a", say: "내 우산을 펴 볼까? 하나, 둘, 셋!", act: { a: "shake" }, sfx: "click" },
      { who: "t", say: "{cry}", put: "a", act: { t: "fly" }, sfx: "pop" },
      { who: "a", say: "우산에서 {t|이} 나왔잖아!", act: { a: "fly" }, sfx: "boing" },
      { who: "tell", say: "바람이 휘이잉! {b|이} 뒤집혔어요. 흔들어서 세워 주세요!", act: { b: "flip" }, sfx: "whoosh", wake: "b" },
      { who: "b", say: "어이쿠! 양말까지 다 젖었네.", act: { b: "shake" } },
    ],
    ask: "비바람 속에서 어떻게 할까?",
    picks: [
      {
        emoji: "🪂",
        label: "우산을 타고 난다",
        beats: [
          { who: "a", say: "꽉 잡아! 바람 타고 출발!", put: "sky", act: { a: "fly", b: "fly", t: "spin" }, sfx: "whoosh" },
          { who: "b", say: "우리 집 지붕이 콩알만 해!", act: { b: "spin" } },
          { who: "t", say: "구름 맛 좀 볼래? 냠!", big: 1.8, act: { t: "shake" }, sfx: "nom" },
          { who: "tell", say: "배부른 구름이 꺼억! 셋은 우리 집 마당에 쿵!", put: "mid", act: { a: "fall", b: "fall", t: "fall" }, sfx: "burp" },
        ],
      },
      {
        emoji: "👭",
        label: "같이 쓰고 간다",
        beats: [
          { who: "a", say: "이리 들어와. 같이 쓰자!", act: { a: "hop", b: "hop" } },
          { who: "t", say: "나도, 나도! 내 친구들도!", big: 2.4, act: { t: "shake" }, sfx: "squeak" },
          { who: "b", say: "우산 속이 만두 속 같아!", act: { a: "shake", b: "shake" }, sfx: "squirt" },
          { who: "tell", say: "꽉 끼어서 셋이 한 몸처럼 뒤뚱뒤뚱 걸었대요.", act: { a: "hop", b: "hop", t: "hop" }, sfx: "step" },
        ],
      },
      {
        emoji: "🐸",
        label: "개구리가 된다",
        beats: [
          { who: "b", say: "어차피 젖었는데, 개굴개굴!", act: { b: "hop" }, sfx: "splash" },
          { who: "a", say: "개굴! 누가 더 높이 뛰나 보자!", act: { a: "fly" }, sfx: "jump" },
          { who: "t", say: "내가 개구리 대장이다! 개골!", big: 1.9, act: { t: "fly" }, sfx: "boing" },
          { who: "tell", say: "진짜 개구리들이 몰려와서 짝짝짝 손뼉을 쳤어요.", act: { a: "bow", b: "bow" }, sfx: "clap" },
        ],
      },
    ],
    end: [{ who: "a", say: "집에 왔다! 젖은 우산은 탁탁 털어서 세워 두기!", put: "mid", big: 1, act: { a: "shake" }, sfx: "splash" }, BOW],
  },
  {
    id: "race",
    emoji: "🏁",
    title: "이상한 운동회",
    back: ["#FFF3BF", "#FFD43B"],
    open: [
      { who: "tell", say: "와아! 오늘은 기다리던 운동회 날!", sfx: "cheer", act: { a: "hop", b: "hop" } },
      { who: "a", say: "이번엔 이어달리기야. 막대를 받아 줘!", act: { a: "shake" } },
      { who: "b", say: "좋아! 막대 이리 줘!", act: { b: "hop" } },
      { who: "t", say: "{cry}", put: "mid", act: { t: "spin" }, sfx: "whistle" },
      { who: "b", say: "이건 막대가 아니라 {t|이}잖아!", act: { b: "fly" }, sfx: "boing" },
      { who: "tell", say: "삐익! 출발인데 {a|이} 긴장해서 얼음! 흔들어 주세요!", act: { a: "freeze" }, sfx: "whistle", wake: "a" },
      { who: "a", say: "고마워! 두근두근, 이제 달릴 수 있어!", act: { a: "hop" } },
    ],
    ask: "어떻게 달릴까?",
    picks: [
      {
        emoji: "🔙",
        label: "거꾸로 달린다",
        beats: [
          { who: "a", say: "뒤로, 뒤로! 엉덩이가 앞이다!", act: { a: "flip" }, sfx: "slide" },
          { who: "b", say: "어? 나무한테 인사했어. 쿵!", act: { b: "fall" }, sfx: "knock" },
          { who: "t", say: "나는 옆으로 달린다! 게처럼!", put: "b", act: { t: "shake" }, sfx: "step" },
          { who: "tell", say: "모두 엉뚱한 데로 달려서 점심밥 앞에 도착했어요!", act: { a: "spin", b: "spin" }, sfx: "goal" },
        ],
      },
      {
        emoji: "🤝",
        label: "손잡고 달린다",
        beats: [
          { who: "a", say: "손 꼭 잡아. 하나둘, 하나둘!", act: { a: "hop", b: "hop" }, sfx: "step" },
          { who: "t", say: "기다려! 내 다리가 꼬였어!", act: { t: "fall" }, sfx: "squeak" },
          { who: "b", say: "그럼 업어 줄게. 영차!", put: "b", big: 1.6, act: { b: "shake" } },
          { who: "tell", say: "셋이 한꺼번에 데굴데굴! 공처럼 굴러서 도착!", put: "mid", act: { a: "flip", b: "flip", t: "spin" }, sfx: "goal" },
        ],
      },
      {
        emoji: "🐌",
        label: "달팽이처럼 간다",
        beats: [
          { who: "b", say: "꼬오물… 꼬오물…", act: { b: "peek" } },
          { who: "a", say: "앗, 진짜 달팽이가 우리를 앞질렀어!", act: { a: "fly" }, sfx: "slide" },
          { who: "t", say: "달팽이야, 나 좀 태워 줘!", put: "sky", big: 0.7, act: { t: "fly" }, sfx: "whoosh" },
          { who: "tell", say: "그날 밤까지 꼬물꼬물! 별님이 손뼉을 쳤대요.", act: { a: "sleep", b: "sleep" }, sfx: "sparkle" },
        ],
      },
    ],
    end: [{ who: "b", say: "누가 몇 번째인지 아무도 몰라! 그래도 배꼽 빠지게 재밌었어!", put: "mid", big: 1, act: { b: "spin" }, sfx: "cheer" }, BOW],
  },
  {
    id: "picnic",
    emoji: "🍱",
    title: "도망친 소풍 도시락",
    back: ["#D8F5A2", "#94D82D"],
    open: [
      { who: "tell", say: "짹짹! 모두 숲으로 소풍을 왔어요.", sfx: "xylo", act: { a: "hop", b: "hop" } },
      { who: "a", say: "꼬르륵! 도시락부터 열어 볼까?", act: { a: "peek" }, sfx: "click" },
      { who: "t", say: "{cry}", put: "mid", act: { t: "hop" }, sfx: "pop" },
      { who: "b", say: "도시락에서 {t|이} 튀어나왔어!", act: { b: "fly" }, sfx: "boing" },
      { who: "a", say: "앗, 내 김밥을 몽땅 들고 간다!", put: "sky", act: { a: "shake" }, sfx: "whoosh" },
      { who: "tell", say: "{b|은} 배가 고파서 풀썩! 흔들어서 힘을 주세요!", act: { b: "sleep" }, wake: "b" },
      { who: "b", say: "김밥… 내 김밥 어디 갔어!", act: { b: "hop" } },
    ],
    ask: "김밥을 어떻게 찾을까?",
    picks: [
      {
        emoji: "🐜",
        label: "개미에게 묻는다",
        beats: [
          { who: "a", say: "개미야, 김밥 봤니?", act: { a: "peek" } },
          { who: "tell", say: "개미 천 마리가 한꺼번에 말했어요. 저어기!", sfx: "squeak" },
          { who: "b", say: "어디? 내 머리 위라고?", put: "b", act: { b: "spin" }, sfx: "boing" },
          { who: "t", say: "들켰다! 너무 맛있어서 그만!", act: { t: "shake" }, sfx: "nom" },
        ],
      },
      {
        emoji: "🎵",
        label: "노래로 부른다",
        beats: [
          { who: "a", say: "김밥아, 김밥아! 돌돌 말린 김밥아!", act: { a: "spin" }, sfx: "song" },
          { who: "t", say: "못 참겠다! 나도 돌돌 말릴래!", put: "mid", act: { t: "spin" }, sfx: "slide" },
          { who: "b", say: "{t|이} 커다란 김밥이 됐어!", big: 2.3, act: { b: "fall" }, sfx: "magic" },
          { who: "tell", say: "숲속 동물들이 모두 모여 한 입씩 냠냠!", big: 1.3, act: { a: "hop", b: "hop" }, sfx: "crunch" },
        ],
      },
      {
        emoji: "🍙",
        label: "나눠 먹자고 한다",
        beats: [
          { who: "b", say: "혼자 먹으면 목말라. 같이 먹자!", act: { b: "hop" } },
          { who: "t", say: "정말? 그럼 내 간식도 줄게. 짠!", put: "mid", act: { t: "hop" }, sfx: "chest" },
          { who: "a", say: "와, 수박이다! 씨 멀리 뱉기 하자. 퉤퉤퉤!", act: { a: "shake" }, sfx: "squirt" },
          { who: "tell", say: "퉤퉤 뱉은 씨에서 수박이 펑펑 자랐어요!", big: 2, act: { a: "fly", b: "fly" }, sfx: "pop" },
        ],
      },
    ],
    end: [{ who: "a", say: "아, 배부르다! 쓰레기는 봉투에 쏙! 숲아, 안녕!", put: "mid", big: 1, act: { a: "hop" }, sfx: "rustle" }, BOW],
  },
  {
    id: "radio",
    emoji: "📢",
    title: "방송실이 이상해",
    back: ["#FFE3E3", "#FF8787"],
    open: [
      { who: "tell", say: "딩동댕! 점심 방송 시간이에요.", sfx: "bell", act: { a: "hop", b: "hop" } },
      { who: "a", say: "아, 아! 마이크 시험. 하나, 둘!", act: { a: "peek" }, sfx: "click" },
      { who: "b", say: "오늘의 날씨를 말씀드리겠습니다. 에헴!", act: { b: "hop" } },
      { who: "t", say: "{cry}", put: "mid", act: { t: "fly" }, sfx: "pop" },
      { who: "b", say: "으악, 온 학교에 다 들렸어!", act: { b: "fall" }, sfx: "boing" },
      { who: "tell", say: "놀란 {a|이} 거꾸로 섰어요. 흔들어서 세워 주세요!", act: { a: "flip" }, wake: "a" },
      { who: "a", say: "휴! 모두 우리 방송을 기다리고 있어.", act: { a: "hop" } },
    ],
    ask: "무슨 방송을 할까?",
    picks: [
      {
        emoji: "🎶",
        label: "노래를 튼다",
        beats: [
          { who: "a", say: "신나는 노래 나갑니다! 짜잔!", act: { a: "spin" }, sfx: "drum" },
          { who: "t", say: "내가 노래할래! {cry}", act: { t: "spin" }, sfx: "song" },
          { who: "b", say: "교장실에서도 쿵짝쿵짝 소리가 나!", act: { b: "spin" }, sfx: "drum" },
          { who: "tell", say: "학교가 통째로 들썩들썩 춤을 췄대요!", big: 1.8, act: { a: "fly", b: "fly", t: "hop" }, sfx: "cheer" },
        ],
      },
      {
        emoji: "🌦️",
        label: "날씨를 말한다",
        beats: [
          { who: "b", say: "오늘은 하늘에서 떡볶이가 내리겠습니다!", act: { b: "hop" }, sfx: "chime" },
          { who: "tell", say: "그러자 창밖에서 진짜로 후두두두!", put: "sky", act: { a: "fly", t: "spin" }, sfx: "splash" },
          { who: "a", say: "어묵도 내린다! 입 벌려!", act: { a: "hop", b: "hop" }, sfx: "nom" },
          { who: "t", say: "앗, 매워! 물, 물!", put: "mid", big: 1.7, act: { t: "shake" }, sfx: "gulp" },
        ],
      },
      {
        emoji: "💌",
        label: "마음을 전한다",
        beats: [
          { who: "a", say: "{b}! 오늘 나랑 놀아 줘서 고마워!", act: { a: "hop" }, sfx: "sparkle" },
          { who: "b", say: "온 학교가 다 듣잖아! 귀가 빨개졌어!", act: { b: "spin" }, sfx: "squeak" },
          { who: "t", say: "나는? 나는? 내 이름도 불러 줘!", big: 2.2, act: { t: "shake" }, sfx: "bounce" },
          { who: "tell", say: "모든 친구가 창문을 열고 외쳤어요. 고마워!", big: 1.2, act: { a: "bow", b: "bow", t: "hop" }, sfx: "clap" },
        ],
      },
    ],
    end: [{ who: "b", say: "이상으로 방송을 마칩니다. 앗, 마이크를 안 껐다!", put: "mid", big: 1, act: { b: "fly" }, sfx: "toot" }, BOW],
  },
];
