/**
 * 종이비행기 초대장: 마을에 조금 머물면 친구가 "나랑 놀래?" 하고 비행기를 접어 보낸다.
 * 놀이가 많아져서 아이가 못 찾는 것을 친구가 알려 주는 것이다. 안 가도 되고, 그냥 두면 비행기는 날아간다.
 * 하루에 셋까지. 아직 안 해 본 놀이부터, 보낸 적 없는 것으로.
 */
import type { CastId } from "./cast";
import { landKey, talesDone, type LandId } from "./land-stars";

export type InviteSource = { daysDone: readonly string[]; storySeen: readonly string[]; lifeDone: Readonly<Record<string, number>>; schoolDays: readonly string[] };
export type Invite = {
  id: string;
  who: CastId;
  emoji: string;
  title: string;
  /** 친구가 제 목소리로 읽는 말 */
  text: string;
  /** 마을 지도의 자리(걸어간다) 또는 바로 여는 화면 */
  spot?: string;
  href?: string;
  /** 지금 할 수 있는 놀이인지 */
  ready?: (s: InviteSource) => boolean;
  done: (s: InviteSource) => boolean;
};

const seen = (key: string) => (s: InviteSource) => s.storySeen.includes(key);
const land = (id: LandId, who: CastId, emoji: string, title: string, text: string): Invite => ({
  id: landKey(id),
  who,
  emoji,
  title,
  text,
  href: `/land/${id}`,
  done: (s) => talesDone(s.storySeen, id).every(Boolean),
});

export const INVITES: Invite[] = [
  { id: "show", who: "kkokkal", emoji: "🎪", title: "엉터리 인형극", text: "포항항! 인형극을 하는데 배우가 모자라! 네가 와서 목소리를 골라 줄래?", spot: "show", done: (s) => ["talk", "lunch", "shoe", "tooth", "shh", "rain", "race", "picnic", "radio"].every((k) => s.storySeen.includes(`show:${k}`)) },
  { id: "cloud", who: "popo", emoji: "☁️", title: "구름 타기", text: "삐약! 깜빡이가 풀밭에서 기다려. 우리 같이 하늘을 날아 볼까?", spot: "cloud", ready: (s) => s.daysDone.includes("week-mon") || s.daysDone.includes("party-sat"), done: seen("cloud") },
  { id: "hide", who: "hotteok", emoji: "🙈", title: "숨바꼭질", text: "어흥! 나 엄청 잘 숨는다? 꼬르륵 소리만 안 나면 말이야. 찾아봐!", spot: "hide", done: seen("hide") },
  { id: "sound", who: "nabi", emoji: "🐣", title: "소리 찾기", text: "냐옹! 톡톡이가 무슨 소리를 들었대. 귀 쫑긋하고 같이 찾아볼래?", spot: "sound", ready: (s) => s.daysDone.includes("week4-fri") || Boolean(s.lifeDone["hear-tiny"]), done: seen("sound") },
  { id: "pals", who: "kongi", emoji: "🛝", title: "놀이터 친구들", text: "야호! 놀이터에 다 모였어! 너만 오면 딱 맞아. 빨리 와!", spot: "pals", done: (s) => s.storySeen.some((k) => k.startsWith("pal-")) },
  { id: "voice", who: "tori", emoji: "🎭", title: "목소리 놀이", text: "깡총! 내가 커튼 뒤에 숨으면, 목소리만 듣고 맞힐 수 있어?", href: "/voice", done: seen("voice:guess") },
  { id: "sim", who: "ttaeng", emoji: "🌋", title: "3층 학교", text: "땡! 학교가 3층이 됐어! 과학실에서 뭔가 부글부글거려. 가 볼래?", href: "/school", done: (s) => s.daysDone.some((d) => d.startsWith("sim-")) },
  { id: "school", who: "bori", emoji: "🏫", title: "학교 가기", text: "오늘 교실에서 무슨 일이 생길까요? 같이 가 봐요. 선생님이 기다릴게요.", href: "/week", done: (s) => s.schoolDays.every((d) => s.daysDone.includes(d)) },
  land("candy", "maekom", "🍭", "과자 나라", "킁킁! 달콤한 냄새가 나! 나랑 과자 나라에 가 볼래?"),
  land("sea", "sagak", "🐠", "바닷속 나라", "천천히, 꼬르륵… 바닷속은 조용해서 좋아. 같이 갈래?"),
  land("moon", "ttaeng", "🚀", "달나라", "땡! 달에서는 한 번 뛰면 구름까지 올라간대! 해 볼래?"),
  land("park", "dahae", "🎡", "놀이 대공원", "으하하! 롤러코스터 맨 앞자리를 맡아 놨어! 얼른 타러 가자!"),
  land("soccer", "hotteok", "⚽", "통통 축구장", "어흥! 내가 문지기야. 내 배에 맞으면 공이 튕겨 나갈걸?"),
];

export const PER_DAY = 3;
/** 오늘 보낸 초대장 */
export type InviteLog = { day: string; sent: string[] };

/** 다음 초대장. 오늘 셋을 다 보냈으면 없음 */
export function nextInvite(s: InviteSource, log: InviteLog | null, today: string, rand: () => number = Math.random): Invite | null {
  const sent = log?.day === today ? log.sent : [];
  if (sent.length >= PER_DAY) return null;
  const can = INVITES.filter((i) => !sent.includes(i.id) && (!i.ready || i.ready(s)));
  // 같은 친구가 하루에 두 번 보내지 않는다
  const who = INVITES.filter((i) => sent.includes(i.id)).map((i) => i.who);
  const pool = can.filter((i) => !who.includes(i.who));
  const fresh = pool.filter((i) => !i.done(s));
  const from = fresh.length ? fresh : pool;
  return from.length ? from[Math.floor(rand() * from.length)] : null;
}
export const logInvite = (log: InviteLog | null, today: string, id: string): InviteLog => ({ day: today, sent: [...(log?.day === today ? log.sent : []), id] });
